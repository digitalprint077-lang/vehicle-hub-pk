const STATIC_PREFIX = '/_next/static/';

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
    if (url.protocol === 'http:' && (url.hostname === 'vehiclehubpk.com' || url.hostname === 'www.vehiclehubpk.com')) {
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    const response = await env.ASSETS.fetch(request);
    if (!url.pathname.startsWith(STATIC_PREFIX)) return response;

    const type = response.headers.get('content-type') || '';
    if (response.status === 404 || type.includes('text/html')) {
      return missingStaticAsset();
    }
    return response;
  },
};
