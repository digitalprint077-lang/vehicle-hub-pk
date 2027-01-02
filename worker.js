const STATIC_PREFIX = '/_next/static/';

// Retired pages from the old sitemap, mapped to the closest live page.
const MOVED_PAGES = new Map(Object.entries({
  '/disclaimer': '/about',
  '/official-sources': '/guides/provinces',
  '/guides': '/guides/provinces',
  '/tools': '/guides/cost-calculator',
  '/tools/buyer-checklist': '/guides/buyer-checklist',
  '/tools/engine-tax-guide': '/guides/token-tax',
  '/tools/number-plate-guide': '/guides/districts',
  '/tools/document-reminder': '/guides/vehicle-documents',
  '/tools/used-car-value': '/guides/buyer-checklist',
  '/tools/car-finance': '/guides/cost-calculator',
  '/tools/expenses': '/guides/cost-calculator',
  '/tools/fuel-cost': '/guides/cost-calculator',
  '/tools/maintenance-reminder': '/guides/cost-calculator',
  '/tools/mileage': '/guides/cost-calculator',
  '/tools/motorway-toll': '/guides/cost-calculator',
  '/tools/trip-cost': '/guides/cost-calculator',
}));

function movedPage(pathname) {
  const key = pathname.toLowerCase().replace(/\/+$/, '').replace(/\.html$/, '').replace(/\/index$/, '');
  return MOVED_PAGES.get(key);
}

function missingStaticAsset() {
  return new Response('Not found', {
    status: 404,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const insecure = url.protocol === 'http:' && (url.hostname === 'vehiclehubpk.com' || url.hostname === 'www.vehiclehubpk.com');
    const moved = movedPage(url.pathname);
    if (insecure || moved) {
      if (insecure) url.protocol = 'https:';
      if (moved) url.pathname = moved;
      return Response.redirect(url.toString(), 301);
    }
    const response = await env.ASSETS.fetch(request);
    // Cloudflare normalizes .html and trailing slashes with a temporary 307.
    if (response.status === 307 && (request.method === 'GET' || request.method === 'HEAD')) {
      return new Response(null, { status: 301, headers: response.headers });
    }
    if (!url.pathname.startsWith(STATIC_PREFIX)) return response;

    const type = response.headers.get('content-type') || '';
    if (response.status === 404 || type.includes('text/html')) {
      return missingStaticAsset();
    }
    return response;
  },
};
