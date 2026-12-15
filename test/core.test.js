'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const core = require('../core.js');

function error(code) {
  return e => e instanceof core.ToolError && e.message === code;
}

test('JSON changes only whitespace between tokens, including with duplicate keys', () => {
  const compact = '{"12":9.80e-5,"2":9007199254740993,"2":-0,"a":[{},[],null,false,true]}';
  const pretty = core.formatJSON(compact);
  assert.equal(core.formatJSON(pretty, ''), compact);
  assert.equal(core.formatJSON(pretty), pretty);
  assert.deepEqual(JSON.parse(pretty), JSON.parse(compact));
  assert.equal(core.formatJSON('[{},[]]', '\t'), '[\n\t{},\n\t[]\n]');
  assert.equal(core.formatJSON('{ "a" : [] }', '    '), '{\n    "a": []\n}');
});

test('JSON preserves escapes and punctuation in strings', () => {
  const data = '{"hello world":"\\"a,b:{  }\\",\\\\\\t\\n\\u3000","a":"🌟"}';
  assert.equal(core.formatJSON(core.formatJSON(data), ''), data);
  for (const raw of ['{}', '[]', '1e3000', 'true', 'null', '"a  b"']) {
    assert.equal(core.formatJSON(' \n' + raw + '  '), raw);
  }
});

test('JSON rejects malformed and overly deep input with actionable errors', () => {
  for (const text of ['', '[1,]', '{"a":2', '{\n"b": 1,\n}']) {
    assert.throws(() => core.formatJSON(text), error('json'));
  }
  assert.throws(() => core.formatJSON('{}', '--'), error('indent'));
  const nested = '['.repeat(129) + ']'.repeat(129);
  assert.throws(() => core.formatJSON(nested), error('expanded'));
  assert.equal(core.formatJSON(nested, ''), nested);
});

test('standard and URL-safe Base64 match independent UTF-8 encoders', () => {
  for (const raw of ['', 'a', 'ab', 'abc', 'こんにちは🍁', '\uFEFFhello', '\0\r\n', '字'.repeat(10000)]) {
    for (const safe of [false, true]) {
      const value = core.encodeBase64(raw, safe);
      assert.equal(value, Buffer.from(raw).toString(safe ? 'base64url' : 'base64'));
      assert.equal(core.decodeBase64(value, safe), raw);
    }
  }
  assert.equal(core.decodeBase64(' YQ \n'), 'a');
});

test('Base64 distinguishes padding, alphabet and binary data errors', () => {
  for (const value of ['a', 'a===', 'YT==', 'YWJ=', 'YQ=', 'YQ===', '_w==', '🚫']) {
    assert.throws(() => core.decodeBase64(value), error('base64'));
  }
  assert.throws(() => core.decodeBase64('/w==', true), error('base64'));
  assert.throws(() => core.decodeBase64('/w=='), error('utf8'));
});

test('URL component and form encoding handle spaces, plus signs and non-ASCII', () => {
  const text = "A +/&~!'()*あ";
  assert.equal(core.convertURL(text), "A%20%2B%2F%26~!'()*%E3%81%82");
  const form = new URLSearchParams({ q: text }).toString().slice(2);
  assert.equal(core.convertURL(text, false, true), form);
  assert.equal(core.convertURL(form, true, true), text);
  assert.equal(core.convertURL('a+b', true), 'a+b');
  for (const value of ['%', '%EF', '%zx']) {
    assert.throws(() => core.convertURL(value, true), error('url'));
  }
});

test('UUID v4 uses the correct version, variant, case and count', () => {
  const ids = core.uuids(100, true).split('\n');
  assert.equal(new Set(ids).size, 100);
  for (const id of ids) assert.match(id, /^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/);
  for (const n of [0, 1.5, -1, 101, NaN]) assert.throws(() => core.uuids(n), error('count'));
});

test('SHA-256 matches known empty and abc vectors and handles binary input', async () => {
  assert.equal(await core.sha256(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(await core.sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const raw = Uint8Array.from([255, 0, 13, 10, 128]);
  assert.equal(await core.sha256(raw.buffer), createHash('sha256').update(raw).digest('hex'));
  await assert.rejects(core.sha256(new ArrayBuffer(core.MAX_FILE + 1)), error('fileSize'));
});

test('Unix timestamps preserve negative fractions, offsets and leap days', () => {
  assert.equal(core.timestamp('0').iso, '1970-01-01T00:00:00.000Z');
  assert.equal(core.timestamp('-0.001').ms, -1);
  assert.equal(core.timestamp('0001.010').ms, 1010);
  assert.equal(core.timestamp('1704067200000', 'ms').seconds, 1704067200);
  assert.equal(core.timestamp('2024-01-01T09:00+09:00', 'iso').ms, 1704067200000);
  assert.equal(core.timestamp('2024-02-29T18:02:13.1-02:30', 'iso').iso, '2024-02-29T20:32:13.100Z');
});

test('invalid calendar dates, ambiguous inputs and out-of-range values fail', () => {
  for (const value of ['2023-02-29T00:00Z', '2025-11-01T12:00', '2024-01-01T24:00Z', '2024-13-01T00:00Z']) {
    assert.throws(() => core.timestamp(value, 'iso'), error('iso'));
  }
  for (const value of ['1.2345', '1e2', '0xFF', '']) assert.throws(() => core.timestamp(value), error('epoch'));
  assert.throws(() => core.timestamp('0.1', 'ms'), error('epoch'));
  assert.throws(() => core.timestamp('8640000000000001', 'ms'), error('range'));
});

test('statistics distinguish graphemes, code points and UTF-16 units', () => {
  const s = core.textStats('👨‍👩‍👧‍👦e\u0301\r\n');
  assert.deepEqual(s, { characters: 3, words: 1, lines: 2, bytes: 30, codePoints: 11, units: 15 });
  assert.equal(core.textStats('').lines, 0);
  assert.equal(core.textStats('one two three').words, 3);
});

test('limits and malformed Unicode are explicit', () => {
  assert.doesNotThrow(() => core.checkText('a'.repeat(core.MAX_TEXT)));
  assert.throws(() => core.checkText('a'.repeat(core.MAX_TEXT + 1)), error('long'));
  assert.throws(() => core.checkText('a\uD800'), error('unicode'));
});

test('Japanese and English have the same non-empty strings', () => {
  require('../strings.js');
  const { ja, en } = globalThis.DevToolsStrings;
  assert.deepEqual(Object.keys(ja).sort(), Object.keys(en).sort());
  for (const value of [...Object.values(ja), ...Object.values(en)]) assert.ok(value.trim());
});
