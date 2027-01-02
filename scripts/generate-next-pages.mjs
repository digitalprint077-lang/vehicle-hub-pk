#!/usr/bin/env node
// Turn the current static HTML pages into Next.js routes.
// The HTML files stay the content source. Generated routes are rebuilt on every site build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as lucide from 'lucide-react';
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
  // Header, footer, theme and language now come from shared React components.
  const scripts = [...body.matchAll(/<script\s+src="([^"]+)"[^>]*><\/script>/gi)]
    .map((match) => absoluteScript(match[1], pageFile))
    .filter((src) => src !== '/js/site.js' && src !== '/js/lang.js');
  const fields = { title, description, robots, canonical, jsonLd, scripts };
  if (pageFile === 'index.html') return { ...fields, home: true, news: homeNews(news) };
  return { ...fields, body: reshape(body, pageFile) };
}

const esc = (text) => text.replace(/<[^>]+>/g, '').trim();

function crumbs(pageFile, heading) {
  if (pageFile === '404.html') return '';
  const sep = '<svg class="flip" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  const trail = [['/', 'Home']];
  if (pageFile.startsWith('news/')) trail.push(['/news', 'Auto news']);
  else if (pageFile.startsWith('guides/') && pageFile !== 'guides/provinces.html') trail.push(['/guides/provinces', 'Vehicle services']);
  return `<nav aria-label="Breadcrumb"><ol class="crumbs">${trail.map(([href, name]) => `<li><a href="${href}">${name}</a>${sep}</li>`).join('')}<li aria-current="page">${esc(heading)}</li></ol></nav>`;
}

const categoryIcons = {
  biometric: 'Fingerprint', calc: 'Calculator', challan: 'TriangleAlert', checklist: 'ClipboardCheck', cnic: 'Contact',
  license: 'IdCard', pay: 'Wallet', plate: 'RectangleHorizontal', portal: 'Landmark', queue: 'Users', register: 'FilePlus',
  renew: 'RefreshCw', smartcard: 'CreditCard', tax: 'Receipt', track: 'MapPin', transfer: 'ArrowLeftRight', verify: 'ShieldCheck',
};

function categoryIcon(match, name) {
  const Icon = lucide[categoryIcons[name]];
  if (!Icon) return match;
  return `<span class="icon-box" aria-hidden="true">${renderToStaticMarkup(createElement(Icon, { size: 23 }))}</span>`;
}

// Keeps the page content and lifts its heading into the shared page banner.
function reshape(body, pageFile) {
  let main = attr(body, /<main id="main">([\s\S]*)<\/main>/i);
  if (!main) fail(`missing <main> in ${pageFile}`);
  main = main.replace(/<p class="lang-note"[^>]*>[\s\S]*?<\/p>/, '');
  const head = main.match(/<article class="article">\s*((?:<p class="page-kicker">[\s\S]*?<\/p>\s*)?(?:<div class="category-hero">[\s\S]*?<\/div>|<h1>[\s\S]*?<\/h1>)\s*(?:<p class="verified-note">[\s\S]*?<\/p>\s*)?<p class="lead">[\s\S]*?<\/p>)/);
  if (!head) fail(`unexpected heading markup in ${pageFile}`);
  const single = main.includes('class="page-wrap single"') ? ' single' : '';
  const banner = `<div class="page-hero${single}"><div class="wrap">${crumbs(pageFile, attr(head[1], /<h1>([\s\S]*?)<\/h1>/))}${head[1]}</div></div>\n  `;
  main = main.replace(head[0], '<article class="article">');
  const topAd = attr(main, /(<div class="ad-slot ad-top"[\s\S]*?<\/div>)/);
  main = main.replace(topAd, '');
  main = main.replace(/<div class="page-wrap/, (m) => banner + topAd + m);
  main = main.replace(/<img class="category-card-icon" src="[^"]*categories\/([a-z]+)\.svg"[^>]*>/g, categoryIcon);
  main = main.replace(/(<div class="table-scroll">\s*)?(<table[\s\S]*?<\/table>)/g, (m, wrapped, table) => (wrapped ? m : `<div class="table-scroll">${table}</div>`));
  main = main.replace(/<a ([^>]*target="_blank"[^>]*)>/g, (m, attrs) => {
    let next = attrs;
    if (!/\brel=/.test(next)) next += ' rel="noopener noreferrer"';
    if (!/\btitle=/.test(next)) next += ' title="Opens in a new tab"';
    return `<a ${next}>`;
  });
  return `<main id="main" tabindex="-1">${main.trim()}</main>`;
}

function frame(content, route) {
  return `      <Header route=${JSON.stringify(route)} />
      ${content}
      <Footer />
      <PageScripts scripts={data.scripts} />`;
}

const imports = (name, file = name) => `import { ${name} } from '@/components/${file}';`;
const shared = [imports('Header'), imports('Footer'), imports('PageScripts')].join('\n');

function pageSource(data, routeImport, route) {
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
  const hero = data.home
    ? `      <link rel="preload" href="/assets/photos/hero-car.webp" imageSrcSet="/assets/photos/hero-car-720.webp 720w, /assets/photos/hero-car.webp 1152w" imageSizes="(max-width: 1023px) 100vw, 580px" as="image" type="image/webp" fetchPriority="high" />
`
    : '';
  const content = data.home ? '<Home news={data.news} />' : '<HtmlBody html={data.body} />';
  return `${imports(data.home ? 'Home' : 'HtmlBody')}
${shared}
import data from '${routeImport}';

export const metadata = ${JSON.stringify(metadata, null, 2)};

export default function Page() {
  return (
    <>
${hero}${jsonLd ? `${jsonLd}
` : ''}${frame(content, route)}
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
  generated.set(route, { ...extract(slug, body), ...fields });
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
      `${imports('HtmlBody')}
${shared}
import data from '@/content/generated/not-found.json';

export const metadata = ${JSON.stringify({ title: data.title, description: data.description, robots: data.robots }, null, 2)};

export default function NotFound() {
  return (
    <>
${frame('<HtmlBody html={data.body} />', '')}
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
  fs.writeFileSync(path.join(dir, 'page.tsx'), pageSource(data, routeImport, route));
  if (!route) fail(`missing route for ${file}`);
}

console.log(`Generated ${pages.length} Next.js routes.`);
