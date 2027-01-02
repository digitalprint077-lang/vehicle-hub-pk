#!/usr/bin/env bash
# Build the Next.js public site and copy only publishable files into dist/.
# Cloudflare Workers must publish dist/, not the repository root.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$ROOT/dist"
OUT="$ROOT/out"

PUBLIC_STATIC_FILES=(
  ads.txt
  _headers
  _redirects
  robots.txt
  sitemap.xml
  llms.txt
)

PUBLIC_STATIC_DIRS=(
  assets
  css
  js
)

FORBIDDEN_NAMES=(
  .git
  .gitignore
  .deploy-trigger
  README.md
  SITE.txt
  wrangler.jsonc
  scripts
  dist
  node_modules
  .wrangler
  .dev.vars
  .env
  .next
  app
  content
  package.json
  package-lock.json
)

fail() {
  echo "build-public-site: $*" >&2
  exit 1
}

cd "$ROOT"

if [[ ! -d "$ROOT/node_modules/next" ]]; then
  if [[ -f "$ROOT/package-lock.json" ]]; then
    npm ci
  else
    npm install
  fi
fi

npm run build

[[ -f "$OUT/index.html" ]] || fail "Next.js export did not write out/index.html"
[[ -f "$OUT/404.html" ]] || fail "Next.js export did not write out/404.html"
[[ -d "$OUT/_next" ]] || fail "Next.js export did not write out/_next"

for name in "${PUBLIC_STATIC_FILES[@]}"; do
  [[ -f "$ROOT/$name" ]] || fail "missing public file: $name"
done

for name in "${PUBLIC_STATIC_DIRS[@]}"; do
  [[ -d "$ROOT/$name" ]] || fail "missing public directory: $name"
done

rm -rf "$DIST"
mkdir -p "$DIST"
cp -a "$OUT"/. "$DIST"/

for name in "${PUBLIC_STATIC_FILES[@]}"; do
  cp -a "$ROOT/$name" "$DIST/$name"
done

cp "$ROOT/content/generated/sitemap.xml" "$DIST/sitemap.xml"

for name in "${PUBLIC_STATIC_DIRS[@]}"; do
  cp -a "$ROOT/$name" "$DIST/$name"
done

find "$DIST" \( -name '.DS_Store' -o -name 'Thumbs.db' -o -name '.git' -o -name '.env' -o -name '.dev.vars' \) -exec rm -rf {} +

for name in "${FORBIDDEN_NAMES[@]}"; do
  if [[ -e "$DIST/$name" ]]; then
    fail "forbidden path was copied into dist: $name"
  fi
done

if find "$DIST" \( -name '.git' -o -name '.env' -o -name '.dev.vars' -o -name 'README.md' -o -name 'SITE.txt' -o -name 'wrangler.jsonc' \) | grep -q .; then
  fail "dist contains a private path"
fi

if ! grep -q '/_next/static/' "$DIST/index.html"; then
  fail "homepage is missing the Next.js asset fingerprint"
fi

if ! grep -q 'fonts.googleapis.com' "$DIST/index.html"; then
  fail "homepage is missing the Google Fonts stylesheet"
fi

node "$ROOT/scripts/retain-live-next-assets.mjs"

if ! grep -q '/_next/static/' "$DIST/index.html"; then
  fail "homepage lost the Next.js asset fingerprint after asset retention"
fi

node "$ROOT/scripts/escape-astral-html.mjs" "$DIST"

node -e '
const fs = require("fs");
const path = require("path");
const astral = /[\u{10000}-\u{10FFFF}]/u;
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".html") && astral.test(fs.readFileSync(full, "utf8"))) {
      console.error("published HTML still contains 4-byte characters: " + full);
      process.exit(1);
    }
  }
};
walk(process.argv[1]);
' "$DIST"

echo "Built $DIST with the Next.js public website."
