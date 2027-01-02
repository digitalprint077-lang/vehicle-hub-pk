# Vehicle Hub PK

Public guides and official Excise portal links for Pakistan.

The public site is a Next.js 15.5.31 static export. Pages are generated from the HTML content files, then styled with Tailwind CSS and the existing site stylesheet. The opening advertisement uses Framer Motion and Lucide icons. Outfit and Noto Naskh Arabic load from the Google Fonts API.

## Deploy (Cloudflare Workers)

Publish `dist/` only. Do not set the Worker assets directory to the repository root.

1. In the Worker **Settings → Build**, set:
   - Build command: `bash scripts/build-public-site.sh`
   - Deploy command: `npx wrangler deploy`
   - Root directory: `/` or leave empty
2. `wrangler.jsonc` already points `assets.directory` at `./dist`.
3. The build installs dependencies when needed, exports the Next.js site, and copies CSS, JavaScript, images, fonts, `ads.txt`, `robots.txt`, `sitemap.xml`, `_headers`, and `_redirects` into `dist/`. The Cloudflare build image needs Node.js.
4. Git metadata, `README.md`, `SITE.txt`, and `wrangler.jsonc` stay outside `dist/` and must not be uploaded.

Workers Builds does not use the Wrangler `build.command` as its dashboard build command. Keep the dashboard build command set, or the deploy will fail because `dist/` is generated and not committed.

## Related

Staff login / route permits stay in a separate repository:

- https://github.com/digitalprint077-lang/punjab-route-permit
- https://pdtg-transport-punjab.com/admin.html

## Internal links and redirects

When you add a page, link to it from the body of two or three related, established pages (for example the homepage, `guides/provinces.html`, and the matching province guide), and add it to `sitemap.xml`. When you retire a page, map its old path in `MOVED_PAGES` in `worker.js`. Keep links on `404.html` root-relative, because that page is served at any depth.
