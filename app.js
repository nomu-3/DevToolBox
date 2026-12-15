(() => {
  'use strict';
  const core = globalThis.DevToolsCore;
  const strings = globalThis.DevToolsStrings;
  const $ = id => document.getElementById(id);
  const paths = {
    json: 'M9 3H7Q5.5 3 5.5 5V9Q5.5 12 2 12Q5.5 12 5.5 15V19Q5.5 21 7 21H9M15 3H17Q18.5 3 18.5 5V9Q18.5 12 22 12Q18.5 12 18.5 15V19Q18.5 21 17 21H15',
    base64: 'm12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
    url: 'M10 13a4.5 4.5 0 0 0 6.6.2l4-4a4.5 4.5 0 0 0-6.4-6.4l-2.4 2.4M14 11a4.5 4.5 0 0 0-6.6-.2l-4 4a4.5 4.5 0 0 0 6.4 6.4l2.4-2.4',
    uuid: 'M4 9h16M4 15h16M10 3 7 21M17 3l-3 18',
    hash: 'M12 2 3.5 5.5V11Q3.5 18 12 22Q20.5 18 20.5 11V5.5zM8.5 12l2.5 2.5 5-5',
    time: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
    stats: 'M3 6V4h18v2M12 4v16M8 20h8',
    box: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
    external: 'M14 4h6v6m0-6L10 14M9 5H4v15h15v-5',
    shield: 'M12 2 4 5.5V11Q4 18 12 22Q20 18 20 11V5.5zM9 12l2 2 4-4',
    language: 'M2 5h12M8 2v3m3 0Q10 13 3 16M5 9q2 4 6 6m1 6 5-12 5 12m-8-4h6',
    dark: 'M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11z',
    light: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19',
    edit: 'M14 5H5Q3 5 3 7V19Q3 21 5 21H17Q19 21 19 19V12M17 3a2.8 2.8 0 0 1 4 4l-9 9-5 1 1-5zM15 5l4 4',
    output: 'M13 3H6Q4 3 4 5V19Q4 21 6 21H18Q20 21 20 19V10L13 3v7h7M8 15l2.5 2.5L16 12',
    sample: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h6m-6 4h4',
    clear: 'M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    upload: 'M12 15V3M7 8l5-5 5 5M4 15v5h16v-5',
    copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
    pretty: 'M3 5h18M8 10h13M8 15h9M3 20h18',
    minify: 'M3 3v6h6m6 0h6V3M3 21v-6h6m6 0h6v6',
    ok: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7.5 12l3 3 6-6',
    error: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7v6m0 4v.1',
    swap: 'M3 7h17l-4-4M21 17H4l4 4',
    wrap: 'M3 5h18M3 11h14a4 4 0 0 1 0 8h-5m3-3-3 3 3 3M3 17h4',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    refresh: 'M4 4v6h6m10 10v-6h-6M4 10a8 8 0 0 1 15-2M20 14a8 8 0 0 1-15 2'
  };

  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const path = document.createElementNS(ns, 'path');
    for (const [attr, value] of Object.entries({
      class: 'icon', 'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none',
      stroke: 'currentColor', 'stroke-width': 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    })) svg.setAttribute(attr, value);
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
  }

  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  const groups = { convert: ['json', 'base64', 'url'], generate: ['uuid', 'hash'], utility: ['time', 'stats'] };
  const samples = {
    json: '{\n  "name": "DevToolBox",\n  "offline": true,\n  "indent": [2, 4],\n  "ui": {"lang": "ja"}\n}',
    base64: 'こんにちは、世界！ 🌏', url: '東京 & Kyoto + 2026', hash: 'abc',
    stats: 'こんにちは、世界！🌏\nHello, developer.'
  };
  // User input only lives in this page. Never put it in the URL or storage.
  const states = {
    json: { value: samples.json, mode: 'pretty', indent: 'two', wrap: false },
    base64: { value: '', mode: 'encode', format: 'standard' },
    url: { value: '', mode: 'encode', spaces: 'percent' },
    uuid: { value: '', mode: 'lower', count: 5, ids: '' },
    hash: { value: '', mode: 'text', file: null },
    time: { value: '', mode: 's' },
    stats: { value: '' }
  };

  const input = $('input');
  const output = $('output');
  let lang = 'ja';
  let dark = false;
  try {
    if (localStorage.getItem('dtb.language') === 'en') lang = 'en';
    dark = localStorage.getItem('dtb.theme') === 'dark';
  } catch { /* Preferences are optional, including on file:// URLs. */ }
  let tool;
  let state;
  let result = '';
  let revision = 0;
  let timer;
  let toastTimer;
  const t = key => strings[lang][key];
  const isFile = () => tool === 'hash' && state.mode === 'file';

  function preferences() {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const action = dark ? 'light' : 'dark';
    labelButton($('theme'), action, action, false);
    try {
      localStorage.setItem('dtb.theme', document.documentElement.dataset.theme);
      localStorage.setItem('dtb.language', lang);
    } catch { /* Storage may be disabled. */ }
  }

  function labelButton(button, label, glyph, show = true) {
    button.replaceChildren();
    if (glyph) button.append(icon(glyph));
    if (show) button.append(t(label));
    else {
      button.title = t(label);
      button.setAttribute('aria-label', t(label));
    }
    return button;
  }

  function button(label, glyph, action, className = 'subtle', show = true) {
    const b = labelButton(element('button', className), label, glyph, show);
    b.addEventListener('click', action);
    return b;
  }

  function renderPage() {
    const key = location.hash.slice(1);
    tool = Object.hasOwn(states, key) ? key : 'json';
    state = states[tool];
    document.documentElement.lang = lang;
    document.title = t(tool + 'Title') + ' · DevToolBox';
    document.querySelectorAll('[data-t]').forEach(node => { node.textContent = t(node.dataset.t); });
    preferences();
    for (const key of ['language', 'copy', 'sample', 'clear', 'download']) {
      labelButton($(key), key, key, key !== 'clear' && key !== 'download');
    }

    const nav = $('nav');
    labelButton($('menu'), 'nav', 'grid', false);
    $('menu').setAttribute('aria-expanded', 'false');
    nav.classList.remove('expanded');
    nav.replaceChildren();
    nav.setAttribute('aria-label', t('nav'));
    for (const [group, tools] of Object.entries(groups)) {
      nav.append(element('h2', '', t(group)));
      for (const id of tools) {
        const a = element('a');
        a.href = '#' + id;
        a.append(icon(id), t(id));
        if (id === tool) a.setAttribute('aria-current', 'page');
        nav.append(a);
      }
    }
    const current = nav.querySelector('[aria-current]');
    if (nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
    }
    $('title').textContent = t(tool + 'Title');
    $('description').textContent = t(tool + 'Desc');
    $('workspace').classList.toggle('single', tool === 'uuid');
    $('workspace').classList.toggle('wrap', !!state.wrap || !['json', 'uuid'].includes(tool));
    $('inputPanel').hidden = tool === 'uuid';
    $('file').value = '';
    input.value = state.value;
    input.scrollTop = input.scrollLeft = 0;
    output.scrollTop = output.scrollLeft = 0;
    controls();
    update();
  }

  function segments(keys) {
    const group = element('div', 'segments');
    for (const mode of keys) {
      const b = button(mode, ['pretty', 'minify'].includes(mode) ? mode : '', () => {
        if (state.mode === mode) return;
        state.mode = mode;
        controls();
        $('controls').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
        update();
      }, '');
      b.setAttribute('aria-pressed', String(state.mode === mode));
      group.append(b);
    }
    $('controls').append(group);
  }

  function setting(name, values, disabled = false) {
    const label = element('label', 'setting', t(name));
    const select = element('select');
    for (const key of values) select.add(new Option(t(key), key));
    select.disabled = disabled;
    select.value = state[name];
    select.addEventListener('change', () => {
      state[name] = select.value;
      update();
    });
    label.append(select);
    $('controls').append(label);
  }

  function controls() {
    const bar = $('controls');
    bar.replaceChildren();
    $('inputBody').hidden = isFile();
    $('fileBody').hidden = !isFile();
    $('sample').hidden = isFile();
    $('inputLabel').htmlFor = isFile() ? 'file' : 'input';
    sampleLabel();
    input.placeholder = t('placeholder');
    switch (tool) {
      case 'json': {
        segments(['pretty', 'minify']);
        setting('indent', ['two', 'four', 'tab'], state.mode === 'minify');
        const wrap = button('wrap', 'wrap', () => {
          state.wrap = !state.wrap;
          wrap.setAttribute('aria-pressed', String(state.wrap));
          $('workspace').classList.toggle('wrap', state.wrap);
          for (const id of ['input', 'output']) $(id + 'Lines').scrollTop = $(id).scrollTop;
        }, 'subtle square', false);
        wrap.id = 'wrap';
        wrap.setAttribute('aria-pressed', String(state.wrap));
        bar.append(wrap);
        input.placeholder = t('jsonPlaceholder');
        break;
      }
      case 'base64':
      case 'url': {
        segments(['encode', 'decode']);
        if (tool === 'base64') setting('format', ['standard', 'urlSafe']);
        else setting('spaces', ['percent', 'plus']);
        const swap = button('swap', 'swap', () => {
          if (!result) return;
          state.mode = state.mode === 'encode' ? 'decode' : 'encode';
          controls();
          setInput(result);
          $('swap').focus();
        }, 'subtle square', false);
        swap.id = 'swap';
        bar.append(swap);
        if (state.mode === 'decode') input.placeholder = t(tool + 'Placeholder');
        break;
      }
      case 'uuid': {
        const label = element('label', 'setting', t('count'));
        const count = element('input');
        Object.assign(count, { type: 'number', min: '1', max: '100',
          value: Number.isNaN(state.count) ? '' : state.count });
        count.addEventListener('input', () => {
          state.count = count.valueAsNumber;
          state.ids = '';
          update();
        });
        label.append(count);
        bar.append(label);
        segments(['lower', 'upper']);
        bar.append(button('newIds', 'refresh', () => {
          state.ids = '';
          update();
        }, 'primary'));
        break;
      }
      case 'hash':
        segments(['text', 'file']);
        bar.append(element('span', 'hint', t(isFile() ? 'fileInfo' : 'textInfo')));
        break;
      case 'time':
        segments(['s', 'ms', 'iso']);
        input.placeholder = t(state.mode === 's' ? 'epochPlaceholder' : state.mode + 'Placeholder');
        break;
      case 'stats':
        bar.append(element('span', 'hint', t('statsHint')));
        break;
    }
  }

  function setInput(value) {
    delete state.previous;
    sampleLabel();
    input.value = value;
    input.scrollTop = input.scrollLeft = 0;
    state.value = input.value;
    update();
  }

  function sampleLabel() {
    if (state.previous !== undefined) labelButton($('sample'), 'restore', 'refresh');
    else labelButton($('sample'), tool === 'time' ? 'now' : 'sample', tool === 'time' ? 'time' : 'sample');
  }

  function useSample() {
    if (state.previous !== undefined) {
      setInput(state.previous);
      input.focus({ preventScroll: true });
      return;
    }
    const previous = state.value;
    let value = samples[tool];
    if (tool === 'time') {
      const now = Date.now();
      value = { s: String(Math.floor(now / 1000)), ms: String(now), iso: new Date(now).toISOString() }[state.mode];
    }
    if (state.mode === 'decode') {
      value = tool === 'base64' ? core.encodeBase64(value, state.format === 'urlSafe') :
        core.convertURL(value, false, state.spaces === 'plus');
    }
    setInput(value);
    if (previous && previous !== value) {
      state.previous = previous;
      sampleLabel();
    }
    input.focus({ preventScroll: true });
    input.select();
  }

  function showRows(rows) {
    const list = $('results');
    list.classList.toggle('stats', tool === 'stats');
    list.replaceChildren();
    for (const [key, value] of rows) {
      const row = element('div', 'result');
      const cell = element('div');
      const code = element('code', '', String(value));
      cell.append(element('small', '', t(key)), code);
      const b = button('copy', 'copy', () => copy(String(value), code), 'subtle square', false);
      b.setAttribute('aria-label', t('copy') + ' · ' + t(key));
      row.append(cell, b);
      list.append(row);
    }
    return rows.map(([key, value]) => t(key) + '\t' + value).join('\n');
  }

  function calculate() {
    const text = state.value;
    switch (tool) {
      case 'json':
        return core.formatJSON(text, state.mode === 'minify' ? '' :
          { two: '  ', four: '    ', tab: '\t' }[state.indent]);
      case 'base64':
        return (state.mode === 'decode' ? core.decodeBase64 : core.encodeBase64)(text, state.format === 'urlSafe');
      case 'url':
        return core.convertURL(text, state.mode === 'decode', state.spaces === 'plus');
      case 'uuid':
        if (!state.ids) state.ids = core.uuids(state.count);
        return state.mode === 'lower' ? state.ids : state.ids.toUpperCase();
      case 'hash':
        if (!isFile()) return core.sha256(text);
        if (state.file.size > core.MAX_FILE) throw new core.ToolError('fileSize');
        return state.file.arrayBuffer().then(core.sha256);
      case 'time': {
        const { ms, seconds, iso, local } = core.timestamp(text, state.mode);
        return showRows([['seconds', seconds], ['millis', ms], ['utc', iso], ['zone', local]]);
      }
      case 'stats':
        return showRows(Object.entries(core.textStats(text)));
    }
  }

  function highlightJSON(value) {
    // Bound the number of rendered nodes and never interpret user input as HTML.
    if (value.length > 40_000) {
      output.textContent = value;
      return;
    }
    const fragment = document.createDocumentFragment();
    const tokens = /"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g;
    let pos = 0;
    for (const match of value.matchAll(tokens)) {
      fragment.append(value.slice(pos, match.index));
      const raw = match[0];
      pos = match.index + raw.length;
      const type = raw.startsWith('"') ? (value[pos] === ':' ? 'key' : 'string') :
        /^[-\d]/.test(raw) ? 'number' : 'literal';
      fragment.append(element('span', type, raw));
    }
    fragment.append(value.slice(pos));
    output.replaceChildren(fragment);
  }

  function updateGutter(id, value) {
    const gutter = $(id + 'Lines');
    const count = (value.match(/\n/g)?.length || 0) + 1;
    // Avoid building huge gutters for large pasted documents.
    gutter.hidden = count > 10000 || !['json', 'uuid'].includes(tool);
    if (!gutter.hidden && gutter.dataset.count !== String(count)) {
      gutter.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n');
      gutter.dataset.count = count;
    }
    gutter.scrollTop = $(id).scrollTop;
    return count;
  }

  function size(n) {
    return n.toLocaleString(lang) + ' B';
  }

  function lineInfo(count) {
    return count.toLocaleString(lang) + (lang === 'ja' ? ' 行' : count === 1 ? ' line' : ' lines');
  }

  function status(type, key) {
    const node = $('status');
    node.dataset.type = type;
    node.replaceChildren();
    if (paths[type]) node.append(icon(type));
    node.append(t(key));
  }

  function notice(message, error = false) {
    $('notice').hidden = false;
    $('notice').classList.toggle('error', error);
    $('notice').replaceChildren(icon(error ? 'error' : 'output'), element('span', '', message));
    $('results').hidden = $('outputBody').hidden = true;
    status(error ? 'error' : 'waiting', error ? 'error' : 'waiting');
  }

  function lockResult() {
    result = '';
    $('copy').disabled = $('download').disabled = true;
    if ($('swap')) $('swap').disabled = true;
    $('outputMeta').textContent = '';
  }

  async function update() {
    clearTimeout(timer);
    const version = ++revision;
    lockResult();
    const text = state.value;
    const rows = tool === 'time' || tool === 'stats';
    $('notice').hidden = true;
    $('outputBody').hidden = rows;
    $('results').hidden = !rows;
    output.replaceChildren();
    $('results').replaceChildren();
    $('outputLines').hidden = true;
    $('clear').disabled = isFile() ? !state.file : text.length === 0;
    $('fileName').textContent = state.file?.name || t('filePrompt');
    $('inputInfo').textContent = isFile() ? t('file') : lineInfo(updateGutter('input', text));
    $('inputMeta').textContent = isFile() ? size(state.file?.size || 0) : size(core.byteLength(text));

    if (isFile() ? !state.file : !text && !['uuid', 'stats', 'hash'].includes(tool)) {
      notice(t(isFile() ? 'emptyFile' : 'empty'));
      return;
    }
    status('busy', 'busy');
    try {
      if (!isFile()) core.checkText(text);
      const value = await calculate();
      // A file read or crypto operation may finish after another edit or tool change.
      if (version !== revision) return;
      result = value;
      if (!rows) {
        if (tool === 'json') highlightJSON(value);
        else output.textContent = value;
        updateGutter('output', value);
      }
      status('ok', tool === 'json' ? 'valid' : 'ready');
      $('outputMeta').textContent = tool === 'uuid' ? state.count + ' ' + t('items') : size(core.byteLength(value));
      $('copy').disabled = $('download').disabled = !result;
      if ($('swap')) $('swap').disabled = !result || result.length > core.MAX_TEXT;
    } catch (error) {
      if (version !== revision) return;
      const details = error.details || {};
      let message = t('err_' + error.message) || t('err_generic');
      if (details.line) {
        message += lang === 'ja' ? '（' + details.line + '行 ' + details.column + '列）' :
          ' (line ' + details.line + ', column ' + details.column + ')';
      }
      notice(message, true);
    }
  }

  function toast(key) {
    $('toast').textContent = t(key);
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2300);
  }

  async function copy(value, source) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast('copied');
    } catch {
      // Browsers may disable clipboard access on file://. Keep a selectable fallback.
      if (!source.isConnected) return;
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      toast('manual');
    }
  }

  function fileSelected(file) {
    if (!file || !isFile()) return;
    state.file = file;
    update();
  }

  $('file').addEventListener('change', e => fileSelected(e.target.files[0]));
  const drop = $('fileDrop');
  drop.addEventListener('dragover', e => {
    e.preventDefault();
    drop.classList.add('drag');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
  drop.addEventListener('drop', e => {
    e.preventDefault();
    drop.classList.remove('drag');
    fileSelected(e.dataTransfer.files[0]);
  });

  $('language').addEventListener('click', () => {
    lang = lang === 'ja' ? 'en' : 'ja';
    renderPage();
  });
  $('menu').addEventListener('click', () => {
    const expanded = $('nav').classList.toggle('expanded');
    $('menu').setAttribute('aria-expanded', String(expanded));
    if (!expanded) $('nav').querySelector('[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  });
  $('nav').addEventListener('click', event => {
    if (event.target.closest('a[aria-current]') && $('nav').classList.contains('expanded')) $('menu').click();
  });
  $('theme').addEventListener('click', () => { dark = !dark; preferences(); });
  $('sample').addEventListener('click', useSample);
  $('clear').addEventListener('click', () => {
    if (isFile()) {
      state.file = null;
      $('file').value = '';
      update();
    } else {
      setInput('');
      input.focus();
    }
  });

  $('copy').addEventListener('click', () => copy(result, $('results').hidden ? output : $('results')));
  $('download').addEventListener('click', () => {
    if (!result) return;
    const link = document.createElement('a');
    const type = tool === 'json' ? 'application/json' : 'text/plain';
    link.href = URL.createObjectURL(new Blob([result], { type: type + ';charset=utf-8' }));
    link.download = 'devtoolbox-' + tool + (tool === 'json' ? '.json' : '.txt');
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });

  input.addEventListener('input', () => {
    if (state.previous !== undefined) {
      delete state.previous;
      sampleLabel();
    }
    state.value = input.value;
    revision++;
    clearTimeout(timer);
    lockResult();
    status('busy', 'busy');
    timer = setTimeout(update, state.value.length > 30000 ? 230 : 90);
  });
  for (const id of ['input', 'output']) {
    $(id).addEventListener('scroll', () => { $(id + 'Lines').scrollTop = $(id).scrollTop; });
  }
  window.addEventListener('hashchange', renderPage);
  document.addEventListener('keydown', async e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      if (!result && $('status').dataset.type === 'busy') await update();
      if (result) $('copy').click();
    }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform)) $('mod').textContent = '⌘';
  document.querySelectorAll('[data-icon]').forEach(node => node.append(icon(node.dataset.icon)));
  renderPage();
})();
