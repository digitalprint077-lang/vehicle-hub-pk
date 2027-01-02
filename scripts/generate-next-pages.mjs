#!/usr/bin/env node
// Turn the current static HTML pages into Next.js routes.
// The HTML files stay the content source. Generated routes are rebuilt on every site build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { homeNews, loadNews, newsPages, newsSitemap } from './news.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'content', 'generated');

const pages = [
  ['index.html', 'home', '/'],
  ['about.html', 'about', '/about'],
  ['contact.html', 'contact', '/contact'],
  ['how-it-works.html', 'how-it-works', '/how-it-works'],
  ['notifications.html', 'notifications', '/notifications'],
  ['privacy.html', 'privacy', '/privacy'],
  ['guides/balochistan-excise.html', 'guides/balochistan-excise', '/guides/balochistan-excise'],
  ['guides/buyer-checklist.html', 'guides/buyer-checklist', '/guides/buyer-checklist'],
  ['guides/cost-calculator.html', 'guides/cost-calculator', '/guides/cost-calculator'],
  ['guides/districts.html', 'guides/districts', '/guides/districts'],
  ['guides/driving-licence.html', 'guides/driving-licence', '/guides/driving-licence'],
  ['guides/e-challan.html', 'guides/e-challan', '/guides/e-challan'],
  ['guides/gilgit-excise.html', 'guides/gilgit-excise', '/guides/gilgit-excise'],
  ['guides/islamabad-excise.html', 'guides/islamabad-excise', '/guides/islamabad-excise'],
  ['guides/kpk-excise.html', 'guides/kpk-excise', '/guides/kpk-excise'],
  ['guides/ownership-transfer.html', 'guides/ownership-transfer', '/guides/ownership-transfer'],
  ['guides/provinces.html', 'guides/provinces', '/guides/provinces'],
  ['guides/punjab-excise.html', 'guides/punjab-excise', '/guides/punjab-excise'],
  ['guides/sindh-excise.html', 'guides/sindh-excise', '/guides/sindh-excise'],
  ['guides/smart-card.html', 'guides/smart-card', '/guides/smart-card'],
  ['guides/token-tax.html', 'guides/token-tax', '/guides/token-tax'],
  ['guides/vehicle-documents.html', 'guides/vehicle-documents', '/guides/vehicle-documents'],
  ['guides/vehicle-verification.html', 'guides/vehicle-verification', '/guides/vehicle-verification'],
  ['404.html', 'not-found', null],
];

const moon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-moon icon-moon" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
const sun = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sun icon-sun" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';

function fail(message) {
  console.error(`generate-next-pages: ${message}`);
  process.exit(1);
}

function meta(html, name) {
  const match = html.match(new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]*)"`, 'i'));
  return match ? match[1] : '';
}

function attr(html, pattern) {
  const match = html.match(pattern);
  return match ? match[1] : '';
}

function absoluteScript(src, pageFile) {
  const clean = src.split('?')[0];
  if (clean.startsWith('../')) return `/${clean.slice(3)}`;
  if (clean.startsWith('/')) return clean;
  if (pageFile.includes('/')) return `/${clean}`;
  return `/${clean}`;
}

function extract(pageFile, source) {
  const html = source ?? fs.readFileSync(path.join(root, pageFile), 'utf8');
  const title = attr(html, /<title>([^<]*)<\/title>/i);
  const description = meta(html, 'description');
  const robots = meta(html, 'robots');
  const canonical = attr(html, /<link\s+rel="canonical"\s+href="([^"]*)"/i);
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((match) => match[1].trim());
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (!bodyMatch) fail(`missing body in ${pageFile}`);
  let body = bodyMatch[1];
  const scripts = [...body.matchAll(/<script\s+src="([^"]+)"[^>]*><\/script>/gi)].map((match) => absoluteScript(match[1], pageFile) + (match[1].includes('js/site.js') ? '?v=20270102news' : ''));
  body = body.replace(/<script\s+src="[^"]+"[^>]*><\/script>/gi, '');
  body = body.replace('<!-- latest-news -->', () => homeNews(news));
  body = body.replace(/<svg class="icon-moon"[\s\S]*?<\/svg>/i, moon);
  body = body.replace(/<svg class="icon-sun"[\s\S]*?<\/svg>/i, sun);
  if (!body.includes('lucide-moon') || !body.includes('lucide-sun')) {
    fail(`theme icons were not replaced in ${pageFile}`);
  }
  const hero = html.includes('hero-truck.webp');
  return { title, description, robots, canonical, jsonLd, body: body.trim(), scripts, hero };
}

function pageSource(data, routeImport) {
  const metadata = {
    title: data.title,
    description: data.description || undefined,
    robots: data.robots || { index: true, follow: true, 'max-image-preview': 'large' },
    alternates: data.canonical ? { canonical: data.canonical } : undefined,
    openGraph: data.canonical
      ? {
          type: data.article ? 'article' : 'website',
          ...data.article,
          title: data.title,
          description: data.description || undefined,
          url: data.canonical,
          images: data.image ? [{ url: data.image, width: 1200, height: 675 }] : ['https://vehiclehubpk.com/assets/logo-192.png'],
        }
      : undefined,
    twitter: data.image ? { card: 'summary_large_image', title: data.title, description: data.description, images: [data.image] } : undefined,
  };
  const jsonLd = data.jsonLd
    .map((block) => `      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ${JSON.stringify(block)} }} />`)
    .join('\n');
  const hero = data.hero
    ? `      <link rel="preload" href="/assets/hero-truck.webp" as="image" type="image/webp" fetchPriority="high" />\n`
    : '';
  return `import { HtmlBody } from '@/components/HtmlBody';
import { PageScripts } from '@/components/PageScripts';
import data from '${routeImport}';

export const metadata = ${JSON.stringify(metadata, null, 2)};

export default function Page() {
  return (
    <>
${hero}${jsonLd ? `${jsonLd}\n` : ''}      <HtmlBody html={data.body} />
      <PageScripts scripts={data.scripts} />
    </>
  );
}
`;
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.rmSync(path.join(root, 'app', 'news'), { recursive: true, force: true });

const news = loadNews(root);
const generated = new Map();
for (const { slug, route, body, ...fields } of newsPages(news, fs.readFileSync(path.join(root, 'notifications.html'), 'utf8'))) {
  generated.set(route, { ...extract(slug, body), ...fields, hero: false });
  pages.push([slug, slug, route]);
}
fs.writeFileSync(path.join(outDir, 'sitemap.xml'), newsSitemap(fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8'), news));

for (const [file, slug, route] of pages) {
  const data = generated.get(route) ?? extract(file);
  const jsonName = `${slug.replaceAll('/', '__')}.json`;
  fs.writeFileSync(path.join(outDir, jsonName), JSON.stringify(data));
  if (slug === 'not-found') {
    const target = path.join(root, 'app', 'not-found.tsx');
    fs.writeFileSync(
      target,
      `import { HtmlBody } from '@/components/HtmlBody';
import { PageScripts } from '@/components/PageScripts';
import data from '@/content/generated/not-found.json';

export const metadata = ${JSON.stringify({ title: data.title, description: data.description, robots: data.robots }, null, 2)};

export default function NotFound() {
  return (
    <>
      <HtmlBody html={data.body} />
      <PageScripts scripts={data.scripts} />
    </>
  );
}
`,
    );
    continue;
  }
  const dir = slug === 'home' ? path.join(root, 'app') : path.join(root, 'app', slug);
  fs.mkdirSync(dir, { recursive: true });
  const depth = slug === 'home' ? 1 : slug.split('/').length + 1;
  const routeImport = `${'../'.repeat(depth)}content/generated/${jsonName}`;
  fs.writeFileSync(path.join(dir, 'page.tsx'), pageSource(data, routeImport));
  if (!route) fail(`missing route for ${file}`);
}

console.log(`Generated ${pages.length} Next.js routes.`);
