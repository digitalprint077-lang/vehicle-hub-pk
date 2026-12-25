#!/usr/bin/env node
// Keep the hashed Next.js files that the currently live pages still request.
// A new deploy otherwise replaces those files, and an open tab or a mixed
// HTML/asset response can fail with a client-side exception.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const origin = (process.env.VH_ASSET_ORIGIN || 'https://vehiclehubpk.com').replace(/\/$/, '');
const manifestName = '_next/retained-assets.txt';
const pages = [
  '/',
  '/about',
  '/contact',
  '/how-it-works',
  '/notifications',
  '/privacy',
  '/guides/provinces',
  '/guides/driving-licence',
  '/guides/punjab-excise',
];

const assetPattern = /\/_next\/static\/[A-Za-z0-9._\/-]+/g;
const nestedPattern = /(?:\/_next\/)?static\/(?:chunks|css|media)\/[A-Za-z0-9._\/-]+/g;

function localPath(assetPath) {
  const clean = assetPath.split('?')[0];
  if (!clean.startsWith('/_next/static/') || clean.includes('..')) return null;
  return path.join(dist, clean.slice(1));
}

function collect(text, into) {
  for (const match of text.matchAll(assetPattern)) into.add(match[0].split('?')[0]);
  for (const match of text.matchAll(nestedPattern)) {
    const value = match[0].split('?')[0];
    into.add(value.startsWith('/_next/') ? value : `/_next/${value.replace(/^\/?/, '')}`);
  }
}

async function download(assetPath) {
  const response = await fetch(origin + assetPath, {
    headers: { 'user-agent': 'vehicle-hub-pk-build' },
    redirect: 'follow',
  });
  if (!response.ok) return null;
  const type = response.headers.get('content-type') || '';
  if (type.includes('text/html')) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length) return null;
  return buffer;
}

async function main() {
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    throw new Error('dist/index.html is missing');
  }

  const wanted = new Set();
  try {
    const manifest = await fetch(origin + '/' + manifestName, {
      headers: { 'user-agent': 'vehicle-hub-pk-build' },
    });
    if (manifest.ok) {
      const text = await manifest.text();
      if (!text.includes('<html')) {
        for (const line of text.split('\n')) {
          const assetPath = line.trim();
          if (assetPath.startsWith('/_next/static/')) wanted.add(assetPath);
        }
      }
    }
  } catch (error) {
    console.warn('retain-live-next-assets: manifest unavailable:', error.message);
  }

  for (const page of pages) {
    try {
      const response = await fetch(origin + page, {
        headers: { 'user-agent': 'vehicle-hub-pk-build' },
      });
      if (!response.ok) continue;
      collect(await response.text(), wanted);
    } catch (error) {
      console.warn('retain-live-next-assets: page unavailable', page, error.message);
    }
  }

  const queue = [...wanted];
  const kept = [];
  while (queue.length) {
    const assetPath = queue.pop();
    const destination = localPath(assetPath);
    if (!destination) continue;

    let body = null;
    if (fs.existsSync(destination)) {
      body = fs.readFileSync(destination);
    } else {
      try {
        body = await download(assetPath);
      } catch (error) {
        console.warn('retain-live-next-assets: download failed', assetPath, error.message);
        continue;
      }
      if (!body) continue;
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, body);
    }

    kept.push(assetPath);
    if (/\.(?:js|css|txt|json)$/i.test(assetPath)) {
      const nested = new Set();
      collect(body.toString('utf8'), nested);
      for (const next of nested) {
        if (!wanted.has(next)) {
          wanted.add(next);
          queue.push(next);
        }
      }
    }
  }

  const current = [];
  const staticRoot = path.join(dist, '_next', 'static');
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else current.push('/' + path.relative(dist, full).split(path.sep).join('/'));
    }
  };
  walk(staticRoot);

  const published = [...new Set([...current, ...kept])].sort();
  fs.mkdirSync(path.join(dist, '_next'), { recursive: true });
  fs.writeFileSync(path.join(dist, manifestName), published.join('\n') + '\n');
  console.log(`Retained ${kept.length} live Next.js assets; published ${published.length} asset paths.`);
}

main().catch((error) => {
  console.warn('retain-live-next-assets: skipped:', error.message);
});
