#!/usr/bin/env node
// Google's AdSense preview renderer replaces 4-byte characters with "??".
// Next.js flight data records UTF-8 byte lengths, so that replacement shifts
// the stream and the preview dies with a client-side exception. Escaping
// those characters keeps the rendered page the same for visitors.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'dist');
const astral = /[\u{10000}-\u{10FFFF}]/gu;

function toJsEscape(ch) {
  const cp = ch.codePointAt(0) - 0x10000;
  const hi = (0xd800 + (cp >> 10)).toString(16).toUpperCase();
  const lo = (0xdc00 + (cp & 0x3ff)).toString(16).toUpperCase();
  return `\\u${hi}\\u${lo}`;
}

function toEntity(ch) {
  return `&#x${ch.codePointAt(0).toString(16).toUpperCase()};`;
}

function escapeHtml(html) {
  let out = '';
  let last = 0;
  const block = /<(script|style)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi;
  let match;
  while ((match = block.exec(html))) {
    out += html.slice(last, match.index).replace(astral, toEntity);
    out += match[1].toLowerCase() === 'script' ? match[0].replace(astral, toJsEscape) : match[0];
    last = match.index + match[0].length;
  }
  return out + html.slice(last).replace(astral, toEntity);
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

if (!fs.existsSync(root)) {
  console.error(`escape-astral-html: missing ${root}`);
  process.exit(1);
}

let changed = 0;
let escaped = 0;
for (const file of walk(root)) {
  const before = fs.readFileSync(file, 'utf8');
  const count = [...before.matchAll(astral)].length;
  if (!count) continue;
  const after = escapeHtml(before);
  if (astral.test(after)) {
    console.error(`escape-astral-html: astral characters remain in ${file}`);
    process.exit(1);
  }
  fs.writeFileSync(file, after);
  changed += 1;
  escaped += count;
}

console.log(`Escaped ${escaped} astral characters in ${changed} HTML files.`);
