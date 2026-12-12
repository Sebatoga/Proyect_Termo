#!/usr/bin/env bash
# Build the game and publish dist/ to the gh-pages branch (GitHub Pages source).
# Usage: bash tools/publish-gh-pages.sh   (run from the repository root)
set -euo pipefail

root=$(git rev-parse --show-toplevel)
remote=$(git -C "$root" remote get-url origin)
source_commit=$(git -C "$root" rev-parse --short HEAD)

cd "$root"
npm test
npm run build

site=$(mktemp -d)
trap 'rm -rf "$site"' EXIT
cp -r dist/. "$site"/
touch "$site/.nojekyll"

git -C "$site" init -q -b gh-pages
git -C "$site" add -A
git -C "$site" -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" \
  commit -q -m "deploy: publish game from ${source_commit}"
git -C "$site" push -q --force "$remote" gh-pages
echo "Published ${source_commit} to gh-pages. The site updates in about a minute."
