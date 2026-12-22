#!/usr/bin/env bash
# Copy only the public website into dist/. Cloudflare Workers must publish
# dist/, not the repository root, so Git metadata and deploy notes stay private.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$ROOT/dist"

PUBLIC_FILES=(
  404.html
  about.html
  ads.txt
  contact.html
  _headers
  how-it-works.html
  index.html
  notifications.html
  privacy.html
  _redirects
  robots.txt
  sitemap.xml
)

PUBLIC_DIRS=(
  assets
  css
  guides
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
)

fail() {
  echo "build-public-site: $*" >&2
  exit 1
}

for name in "${PUBLIC_FILES[@]}"; do
  [[ -f "$ROOT/$name" ]] || fail "missing public file: $name"
done

for name in "${PUBLIC_DIRS[@]}"; do
  [[ -d "$ROOT/$name" ]] || fail "missing public directory: $name"
done

rm -rf "$DIST"
mkdir -p "$DIST"

for name in "${PUBLIC_FILES[@]}"; do
  cp -a "$ROOT/$name" "$DIST/$name"
done

for name in "${PUBLIC_DIRS[@]}"; do
  cp -a "$ROOT/$name" "$DIST/$name"
done

# Drop local clutter that must never be published, even if it appears under assets.
find "$DIST" \( -name '.DS_Store' -o -name 'Thumbs.db' -o -name '.git' -o -name '.env' -o -name '.dev.vars' \) -exec rm -rf {} +

for name in "${FORBIDDEN_NAMES[@]}"; do
  if [[ -e "$DIST/$name" ]]; then
    fail "forbidden path was copied into dist: $name"
  fi
done

if find "$DIST" \( -name '.git' -o -name '.env' -o -name '.dev.vars' -o -name 'README.md' -o -name 'SITE.txt' -o -name 'wrangler.jsonc' \) | grep -q .; then
  fail "dist contains a private path"
fi

# The published tree must match the allowlist and nothing else at the top level.
expected="$(printf '%s\n' "${PUBLIC_FILES[@]}" "${PUBLIC_DIRS[@]}" | sort)"
actual="$(find "$DIST" -mindepth 1 -maxdepth 1 -printf '%f\n' | sort)"
if [[ "$expected" != "$actual" ]]; then
  echo "build-public-site: dist top level does not match the public allowlist" >&2
  echo "expected:" >&2
  echo "$expected" >&2
  echo "actual:" >&2
  echo "$actual" >&2
  exit 1
fi

for name in "${PUBLIC_FILES[@]}"; do
  cmp -s "$ROOT/$name" "$DIST/$name" || fail "copied file differs from source: $name"
done

echo "Built $DIST with public website files only."
