// Optional end-to-end checks. Requires Playwright and a Chromium browser.
'use strict';

const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

async function verify(browser, filename) {
  const page = await browser.newPage({ locale: 'ja-JP', viewport: { width: 1280, height: 800 } });
  const errors = [];
  const requests = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()); });
  await page.context().setOffline(true);
  // Keep the operating system clipboard untouched.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.copied = text; } }
    });
  });
  await page.goto(pathToFileURL(resolve(filename)).href);
  const get = id => page.locator('#' + id);
  const read = () => get('output').textContent();
  const status = (type = 'ok') => page.locator('#status[data-type="' + type + '"]').waitFor();
  const fill = async (value, type) => {
    await get('input').fill(value);
    await status(type);
  };
  const open = async key => {
    await page.locator('nav a[href="#' + key + '"]').click();
    await page.locator('nav a[href="#' + key + '"][aria-current]').waitFor();
  };
  const mode = async n => page.locator('.segments button').nth(n).click();
  await status();
  assert.match(await read(), /DevToolBox/);
  await get('clear').click();
  await status('waiting');
  await fill('{"k":}', 'error');
  assert.ok(await get('copy').isDisabled());
  await get('sample').click();
  await status();
  const raw = '{"value":9007199254740993,"string":"<b>日本語</b>","value":2}';
  await fill(raw);
  await get('sample').click();
  assert.notEqual(await get('input').inputValue(), raw);
  await get('sample').click();
  assert.equal(await get('input').inputValue(), raw);
  await page.locator('select').selectOption('four');
  assert.ok((await read()).includes('\n    "value"'));
  assert.equal(await page.locator('#output b').count(), 0);
  await mode(1);
  assert.equal(await read(), raw);
  await get('wrap').click();
  assert.equal(await get('outputLines').isVisible(), false);
  await page.keyboard.press('Control+Enter');
  assert.equal(await page.evaluate(() => window.copied), raw);
  const pendingDownload = page.waitForEvent('download');
  await get('download').click();
  const download = await pendingDownload;
  assert.equal(download.suggestedFilename(), 'devtoolbox-json.json');
  assert.equal(readFileSync(await download.path(), 'utf8'), raw);
  await download.delete();

  await open('base64');
  await fill('寿司🍣');
  assert.equal(await read(), Buffer.from('寿司🍣').toString('base64'));
  await get('swap').click();
  assert.equal(await read(), '寿司🍣');
  await fill('%%%bad', 'error');
  await get('sample').click();
  await status();
  await open('url');
  await fill('a b+c');
  assert.equal(await read(), 'a%20b%2Bc');
  await page.locator('select').selectOption('plus');
  assert.equal(await read(), 'a+b%2Bc');
  await get('swap').click();
  assert.equal(await read(), 'a b+c');

  await open('uuid');
  await page.locator('input[type=number]').fill('0');
  await status('error');
  await page.locator('input[type=number]').fill('100');
  await status();
  const ids = await read();
  assert.equal(ids.split('\n').length, 100);
  await mode(1);
  assert.equal(await read(), ids.toUpperCase());
  await page.locator('#controls .primary').click();
  assert.notEqual(await read(), ids.toUpperCase());

  await open('hash');
  await fill('abc');
  const digest = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
  assert.equal(await read(), digest);
  await mode(1);
  await status('waiting');
  await get('file').setInputFiles({ name: '日本語.txt', mimeType: 'text/plain', buffer: Buffer.from('abc') });
  await status();
  assert.equal(await read(), digest);
  await get('clear').click();
  await status('waiting');
  await mode(0);
  await status();
  assert.equal(await read(), digest);

  // A delayed file read must never replace the result of the next tool.
  await mode(1);
  await page.evaluate(() => {
    const original = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = function () {
      File.prototype.arrayBuffer = original;
      return new Promise(resolve => { window.finishRead = () => resolve(new ArrayBuffer(0)); });
    };
  });
  await get('file').setInputFiles({ name: 'slow.txt', mimeType: 'text/plain', buffer: Buffer.from('') });
  await status('busy');
  await open('time');
  await fill('0');
  await page.evaluate(async () => {
    window.finishRead();
    await new Promise(resolve => setTimeout(resolve, 50));
  });
  assert.equal(await get('outputBody').isVisible(), false);
  assert.equal(await read(), '');
  assert.match(await get('results').textContent(), /1970-01-01T00:00:00.000Z/);
  await mode(2);
  await fill('2024-01-01T09:00:00+09:00');
  assert.match(await get('results').textContent(), /1704067200000/);
  await page.locator('#results button').first().click();
  assert.equal(await page.evaluate(() => window.copied), '1704067200');
  await get('sample').click();
  await status();
  await open('stats');
  await fill('👨‍👩‍👧‍👦');
  assert.equal(await page.locator('#results code').first().textContent(), '1');
  await open('json');
  assert.equal(await get('input').inputValue(), raw);
  await get('theme').click();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await get('language').click();
  assert.equal(await get('title').textContent(), 'JSON formatter');
  assert.equal(await read(), raw);
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).sort()), ['dtb.language', 'dtb.theme']);
  await page.reload();
  await status();
  assert.notEqual(await get('input').inputValue(), raw);
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new Error('Clipboard unavailable'); };
  });
  await get('copy').click();
  await get('toast').waitFor();
  assert.equal(await page.evaluate(() => getSelection().toString()), await read());

  for (const width of [320, 390, 768, 981, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    if (width <= 980) {
      await get('menu').click();
      assert.equal(await get('menu').getAttribute('aria-expanded'), 'true');
    }
    for (const key of ['base64', 'url', 'uuid', 'hash', 'time', 'stats', 'json']) {
      await open(key);
      const overflow = await page.evaluate(() => document.body.scrollWidth - window.innerWidth);
      assert.equal(overflow, 0, key + ' at ' + width + 'px');
      assert.ok(await get('title').textContent());
    }
  }
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Passed browser checks for ' + filename);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  try {
    const files = process.argv.slice(2);
    for (const file of files.length ? files : [resolve(__dirname, '../index.html')]) await verify(browser, file);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
