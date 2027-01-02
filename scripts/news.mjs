// Builds the news section from content/news/*.json. One file is one article.
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://vehiclehubpk.com';

const CATEGORIES = {
  prices: 'Price changes',
  launches: 'New launches',
  fuel: 'Fuel prices',
  policy: 'Auto policy and duties',
};

const BRANDS = [
  ['Toyota', 'Toyota Indus', 'https://toyota-indus.com/'],
  ['Honda', 'Honda Atlas', 'https://www.honda.com.pk/'],
  ['Suzuki', 'Pak Suzuki', 'https://suzukipakistan.com/all-prices'],
  ['Kia', 'Kia Lucky Motors', 'https://kia-luckymotorcorp.com/'],
  ['Hyundai', 'Hyundai Nishat', 'https://hyundai-nishat.com/'],
];

const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ext = (href, label) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const day = (value) => value.slice(0, 10);
const longDate = (value) =>
  new Date(`${day(value)}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const time = (value) => `<time datetime="${day(value)}">${longDate(value)}</time>`;
const jsonLd = (data) => JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c');

function fail(file, message) {
  console.error(`news: ${file}: ${message}`);
  process.exit(1);
}

export function loadNews(root) {
  const dir = path.join(root, 'content', 'news');
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .map((file) => {
      const item = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      for (const key of ['slug', 'category', 'title', 'seoTitle', 'description', 'lead', 'announced', 'published', 'updated']) {
        if (!item[key]) fail(file, `missing ${key}`);
      }
      if (`${item.slug}.json` !== file || !/^[a-z0-9-]+$/.test(item.slug)) fail(file, 'slug must match the file name');
      if (!CATEGORIES[item.category]) fail(file, `unknown category ${item.category}`);
      if (!item.body?.length) fail(file, 'missing body');
      if (!item.sources?.length) fail(file, 'at least one source is required');
      for (const key of ['announced', 'published', 'updated']) {
        if (Number.isNaN(Date.parse(item[key]))) fail(file, `bad date in ${key}`);
      }
      const image = item.image || `/assets/news/${item.slug}.jpg`;
      return {
        ...item,
        brands: item.brands || [],
        route: `/news/${item.slug}`,
        image: fs.existsSync(path.join(root, image)) ? image : '',
      };
    })
    .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated) || Date.parse(b.announced) - Date.parse(a.announced));
}

const label = (item) => [CATEGORIES[item.category], ...item.brands].join(' · ');

function rows(items) {
  return `<div class="guide-list">
${items.map((item) => `        <a class="guide-row" href="${item.route}"><span>${esc(label(item))} · ${time(item.updated)}</span><strong>${esc(item.title)}</strong><span>${esc(item.description)}</span></a>`).join('\n')}
      </div>`;
}

export function homeNews(items) {
  return `<section class="home-section" aria-labelledby="news-title">
      <div class="section-heading">
        <p class="page-kicker">News</p>
        <h2 id="news-title">Latest auto news</h2>
        <p>Car price changes, new launches, fuel prices, and auto policy updates in Pakistan.</p>
      </div>
      ${rows(items.slice(0, 3))}
      <p class="section-more"><a href="/news">See all auto news</a></p>
    </section>`;
}

function shell(template, main, side) {
  const chrome = template.replace(/\b(href|src|action)="(?!https?:|\/|#|mailto:|tel:)(?:\.\/)?/g, '$1="/');
  return chrome.replace(
    /<main id="main">[\s\S]*<\/main>/,
    () => `<main id="main">
  <p class="lang-note" id="lang-legal-note" hidden>Guide text about fees, tax, and legal steps stays in English until a verified Urdu version is published.</p>
  <div class="ad-slot ad-top" data-ad="top">Advertisement</div>
  <div class="page-wrap">
    <article class="article">
${main}
    </article>
    <aside class="sidebar">
      <div class="ad-slot ad-sidebar" data-ad="sidebar">Advertisement</div>
${side}
      <div class="side-panel">
        <h3>Official price sources</h3>
        ${BRANDS.map(([, name, href]) => ext(href, name)).join('\n        ')}
        ${ext('https://www.ogra.org.pk/', 'OGRA fuel prices')}
        ${ext('https://www.fbr.gov.pk/', 'FBR taxes and duties')}
      </div>
      <div class="side-panel">
        <h3>Useful guides</h3>
        <a href="/guides/cost-calculator">Cost calculator</a>
        <a href="/guides/token-tax">Token tax</a>
        <a href="/guides/vehicle-documents">Vehicle documents</a>
        <a href="/guides/buyer-checklist">Buyer checklist</a>
      </div>
    </aside>
  </div>
  <div class="ad-slot ad-footer" data-ad="footer">Advertisement</div>
  </main>`,
  );
}

const crumbs = (list) =>
  jsonLd({
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'], ['Auto news', '/news'], ...list].map(([name, route], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: SITE + route,
    })),
  });

const robots = { index: true, follow: true, 'max-image-preview': 'large' };

export function newsPages(items, template) {
  const used = Object.keys(CATEGORIES).filter((key) => items.some((item) => item.category === key));
  const index = {
    slug: 'news',
    route: '/news',
    title: 'Pakistan Auto News 2027: Car Prices and Launches',
    description: 'Latest car price changes, new launches, petrol prices, and auto policy news in Pakistan, covering Toyota, Honda, Suzuki, Kia, and Hyundai.',
    canonical: `${SITE}/news`,
    robots,
    jsonLd: [crumbs([])],
    body: shell(
      template,
      `      <p class="page-kicker">Auto news</p>
      <h1>Pakistan auto news</h1>
      <p class="lead">Price changes, new models, fuel rates, and policy updates that affect what you pay for a vehicle in Pakistan. Each story links to its sources.</p>
      <p>Jump to: ${used.map((key) => `<a href="#${key}">${CATEGORIES[key]}</a>`).join(' · ')}</p>
      <div class="ad-slot ad-inarticle" data-ad="inarticle">Advertisement</div>
${used.map((key) => `      <section class="notice-block">
      <h2 id="${key}">${CATEGORIES[key]}</h2>
      ${rows(items.filter((item) => item.category === key))}
      </section>`).join('\n')}
      <p>Prices can change without notice. Confirm the final amount with the manufacturer, an authorised dealer, or the official authority before you pay. Spotted an error? <a href="/contact">Tell us</a>.</p>`,
      '',
    ),
  };

  const org = { '@type': 'Organization', name: 'Vehicle Hub PK', url: `${SITE}/` };
  const articles = items.map((item, i) => {
    const url = SITE + item.route;
    // Rotate so every story, including older ones, is linked from its neighbours.
    const others = [...items.slice(i + 1), ...items.slice(0, i)].slice(0, 3);
    const updated = day(item.updated) !== day(item.published) ? ` · Updated ${time(item.updated)}` : '';
    return {
      slug: `news/${item.slug}`,
      route: item.route,
      title: item.seoTitle,
      description: item.description,
      canonical: url,
      robots,
      image: item.image ? SITE + item.image : '',
      article: { publishedTime: item.published, modifiedTime: item.updated },
      jsonLd: [
        jsonLd({
          '@type': 'NewsArticle',
          headline: item.title,
          description: item.description,
          articleSection: CATEGORIES[item.category],
          datePublished: item.published,
          dateModified: item.updated,
          mainEntityOfPage: url,
          inLanguage: 'en',
          ...(item.image ? { image: [SITE + item.image] } : {}),
          author: org,
          publisher: { ...org, logo: { '@type': 'ImageObject', url: `${SITE}/assets/logo-192.png` } },
          citation: item.sources.map(([, href]) => href),
        }),
        crumbs([[item.title, item.route]]),
      ],
      body: shell(
        template,
        `      <p class="page-kicker"><a href="/news">Auto news</a> · ${esc(label(item))}</p>
      <h1>${esc(item.title)}</h1>
      <p class="verified-note">By Vehicle Hub PK · Published ${time(item.published)}${updated} · Announcement dated ${time(item.announced)}</p>
      <p class="lead">${esc(item.lead)}</p>
      ${item.image ? `<img src="${item.image}" width="1200" height="675" alt="${esc(item.title)}" style="display:block;width:100%;height:auto;border-radius:14px;margin:16px 0">` : ''}
      ${item.body.join('\n      ')}
      <div class="ad-slot ad-inarticle" data-ad="inarticle">Advertisement</div>
      <h2>Sources</h2>
      <ul>
        ${item.sources.map(([name, href]) => `<li>${ext(href, name)}</li>`).join('\n        ')}
      </ul>
      <p>This is an independent summary. Confirm current prices and terms before you pay. Spotted an error? <a href="/contact">Tell us</a>.</p>
      <h2>More auto news</h2>
      ${rows(others)}
      <p><a href="/news">See all auto news</a></p>`,
        `      <div class="side-panel">
        <h3>More auto news</h3>
        ${others.map((other) => `<a href="${other.route}">${esc(other.title)}</a>`).join('\n        ')}
        <a href="/news">All auto news</a>
      </div>`,
      ),
    };
  });
  return [index, ...articles];
}

export function newsSitemap(xml, items) {
  const entry = (route, date, priority) =>
    `  <url><loc>${SITE}${route}</loc><lastmod>${day(date)}</lastmod><changefreq>weekly</changefreq><priority>${priority}</priority></url>\n`;
  const added = entry('/news', items[0].updated, '0.8') + items.map((item) => entry(item.route, item.updated, '0.7')).join('');
  return xml.replace('</urlset>', `${added}</urlset>`);
}
