// Shared by the browser and the Node.js test suite. No DOM or network access.
(function (root) {
  'use strict';

  const encoder = new TextEncoder();
  const MAX_TEXT = 500_000;
  const MAX_FILE = 32 * 1024 * 1024;
  const MAX_OUTPUT = 2_000_000;

  class ToolError extends Error {
    constructor(code, details = {}) {
      super(code);
      this.details = details;
    }
  }

  function byteLength(text) {
    return encoder.encode(text).byteLength;
  }

  function checkText(text) {
    if (text.length > MAX_TEXT) throw new ToolError('long');
    if (/[\uD800-\uDFFF]/u.test(text)) throw new ToolError('unicode');
  }

  // Only tokenize validated JSON. Re-serializing the parsed object would round
  // large integers, drop duplicate keys and change the order of integer keys.
  function formatJSON(text, indent = '  ') {
    checkText(text);
    if (!['', '  ', '    ', '\t'].includes(indent)) throw new ToolError('indent');
    try {
      JSON.parse(text);
    } catch (error) {
      const match = /position (\d+)/i.exec(error.message);
      const position = match ? Number(match[1]) :
        /end of JSON/i.test(error.message) ? text.length : null;
      const details = {};
      if (position !== null) {
        const lines = text.slice(0, position).split(/\r\n?|\n/);
        details.line = lines.length;
        details.column = lines.at(-1).length + 1;
      }
      throw new ToolError('json', details);
    }

    const token = /"(?:[^"\\]|\\.)*"|[^\s{}\[\],:"]+|[{}\[\],:]/g;
    if (!indent) return text.match(token).join('');
    let depth = 0;
    let previous = '';
    let result = '';
    const newline = () => '\n' + indent.repeat(depth);
    for (const [value] of text.matchAll(token)) {
      if (value === '}' || value === ']') {
        depth--;
        if (previous !== '{' && previous !== '[') result += newline();
      } else if (previous === '{' || previous === '[' || previous === ',') {
        result += newline();
      }
      result += value === ':' ? ': ' : value;
      if (value === '{' || value === '[') depth++;
      if (depth > 128 || result.length > MAX_OUTPUT) throw new ToolError('expanded');
      previous = value;
    }
    return result;
  }

  function encodeBase64(text, urlSafe = false) {
    checkText(text);
    const bytes = encoder.encode(text);
    let raw = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    const value = btoa(raw);
    return urlSafe ? value.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : value;
  }

  function decodeBase64(text, urlSafe = false) {
    checkText(text);
    let value = text.replace(/[ \t\r\n]/g, '');
    if (urlSafe) {
      if (/[+/]/.test(value)) throw new ToolError('base64');
      value = value.replace(/-/g, '+').replace(/_/g, '/');
    }
    if (!/^[a-zA-Z0-9+/]*={0,2}$/.test(value) || value.length % 4 === 1 ||
        (value.includes('=') && value.length % 4 !== 0)) throw new ToolError('base64');
    const raw = atob(value);
    if (btoa(raw).replace(/=+$/, '') !== value.replace(/=+$/, '')) throw new ToolError('base64');
    try {
      const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
      return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      throw new ToolError('utf8');
    }
  }

  // Transform one component, never parse a full URL or navigate to it.
  function convertURL(text, decode = false, form = false) {
    checkText(text);
    if (decode) {
      try {
        return decodeURIComponent(form ? text.replace(/\+/g, ' ') : text);
      } catch {
        throw new ToolError('url');
      }
    }
    const encoded = encodeURIComponent(text);
    if (!form) return encoded;
    return encoded.replace(/[!'()~]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
      .replace(/%20/g, '+');
  }

  function uuids(count = 1, upper = false) {
    if (!Number.isInteger(count) || count < 1 || count > 100) throw new ToolError('count');
    if (!root.crypto?.getRandomValues) throw new ToolError('crypto');
    const ids = [];
    for (let i = 0; i < count; i++) {
      const bytes = root.crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      const hex = toHex(bytes);
      ids.push([hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16),
        hex.slice(16, 20), hex.slice(20)].join('-'));
    }
    return ids.join('\n')[upper ? 'toUpperCase' : 'toLowerCase']();
  }

  function toHex(bytes) {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async function sha256(input) {
    if (!root.crypto?.subtle) throw new ToolError('crypto');
    if (typeof input === 'string') {
      checkText(input);
      input = encoder.encode(input);
    }
    if (input.byteLength > MAX_FILE) throw new ToolError('fileSize');
    const digest = await root.crypto.subtle.digest('SHA-256', input);
    return toHex(new Uint8Array(digest));
  }

  function timestamp(input, unit = 's') {
    const value = input.trim();
    let ms;
    if (unit === 'iso') {
      // Require an explicit time zone. Reject invalid dates before Date.parse
      // can silently normalize them (e.g. February 30).
      const parts = /^(\d{4})-(\d\d)-(\d\d)T([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i.exec(value);
      if (!parts) throw new ToolError('iso');
      const calendar = new Date(value.slice(0, 10) + 'T00:00:00Z');
      if (Number.isNaN(calendar.valueOf()) || calendar.getUTCDate() !== Number(parts[3])) {
        throw new ToolError('iso');
      }
      ms = Date.parse(value);
    } else {
      if (unit === 's' && /^-?\d+(?:\.\d{1,3})?$/.test(value)) {
        const [whole, fraction = ''] = value.replace(/^-/, '').split('.');
        ms = Number(whole + fraction.padEnd(3, '0')) * (value.startsWith('-') ? -1 : 1);
      } else if (unit === 'ms' && /^-?\d+$/.test(value)) {
        ms = Number(value);
      } else throw new ToolError('epoch');
    }
    if (!Number.isSafeInteger(ms) || Math.abs(ms) > 8_640_000_000_000_000) {
      throw new ToolError('range');
    }
    if (ms === 0) ms = 0; // normalize negative zero
    const date = new Date(ms);
    return { ms, seconds: ms / 1000, iso: date.toISOString(), local: date.toString() };
  }

  function textStats(text) {
    checkText(text);
    let characters = 0;
    let words = 0;
    const graphemes = new Intl.Segmenter('ja', { granularity: 'grapheme' });
    const wordBreaks = new Intl.Segmenter('ja', { granularity: 'word' });
    for (const entry of graphemes.segment(text)) characters++;
    for (const entry of wordBreaks.segment(text)) if (entry.isWordLike) words++;
    return {
      characters, words,
      lines: text ? text.split(/\r\n?|\n/).length : 0,
      bytes: byteLength(text),
      codePoints: Array.from(text).length,
      units: text.length
    };
  }

  const api = Object.freeze({
    MAX_TEXT, MAX_FILE, ToolError, byteLength, checkText, formatJSON,
    encodeBase64, decodeBase64, convertURL, uuids, sha256, timestamp, textStats
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DevToolsCore = api;
})(globalThis);
