#!/usr/bin/env node
// build.js — inlines engine, templates and catalog into src/ui.html -> ./index.html (repo root, served by GitHub Pages) (one self-contained file).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const src = p => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');
const safe = js => js.replace(/<\/script/gi, '<\\/script');
const parts = ['engine.js', 'templates-einf.js', 'templates-akustik.js', 'templates-sonne.js'].map(f => '<script>/* ' + f + ' */\n' + safe(src(f)) + '\n</script>');
const catalog = JSON.parse(src('catalog.json'));
parts.push('<script>globalThis.PhysikEngine.CATALOG = ' + safe(JSON.stringify(catalog)) + ';</script>');
const html = src('ui.html');
if (!html.includes('<!--__SCRIPTS__-->')) throw new Error('placeholder missing');
const out = html.replace('<!--__SCRIPTS__-->', () => parts.join('\n'));
fs.mkdirSync(path.join(__dirname, '.'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'index.html'), out);
console.log('index.html', (out.length / 1024).toFixed(1), 'KB');
