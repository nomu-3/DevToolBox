// Build a portable file for local use. Run with node scripts/bundle.js [output.html].
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const target = path.resolve(process.argv[2] || path.join(root, 'DevToolBox.html'));
if (target === path.join(root, 'index.html')) throw new Error('Do not overwrite index.html');

const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + read('style.css') + '</style>')
  .replace(/  <script defer src="([a-z]+\.js)"><\/script>\n/g, '')
  .replace('</body>', () => ['core.js', 'strings.js', 'app.js']
    .map(file => '<script>\n' + read(file).replace(/<\/script/gi, '<\\/script') + '</script>')
    .join('\n') + '\n</body>')
  .replace('</html>', () => '<!--\n' + read('LICENSE') + '\n-->\n</html>');

fs.writeFileSync(target, html, 'utf8');
console.log('Built ' + path.basename(target));
