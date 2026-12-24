#!/bin/sh
# Publishes dist/ to the gh-pages branch.
set -e
npm run build
url=$(git remote get-url origin); tmp=$(mktemp -d)
git clone -q --depth 1 --branch gh-pages "$url" "$tmp"
git -C "$tmp" rm -rqf . ; cp -r dist/. "$tmp"; touch "$tmp/.nojekyll"
git -C "$tmp" add -A
git -C "$tmp" -c user.name="$(git config user.name || echo deploy)" -c user.email="$(git config user.email || echo deploy@localhost)" commit -qm "Publish ${1:-site}" || echo "Nothing new to publish"
git -C "$tmp" push -q origin gh-pages; rm -rf "$tmp"
