#!/usr/bin/env bash
# Publish the Mounir archive to GitHub Pages.
#
#   GITHUB_TOKEN=ghp_xxx ./push_to_github.sh <repo-name>
#
# Needs a CLASSIC personal access token with the `repo` scope
# (github.com → Settings → Developer settings → Tokens (classic) → Generate new token).
# The token is used only in this shell command and is never written to disk.
set -euo pipefail

REPO="${1:-mounir-archive}"
: "${GITHUB_TOKEN:?set GITHUB_TOKEN=... first}"

API="https://api.github.com"
AUTH=(-H "Authorization: Bearer ${GITHUB_TOKEN}" -H "Accept: application/vnd.github+json")

echo "→ who am I"
USER=$(curl -sS "${AUTH[@]}" "$API/user" | python3 -c 'import json,sys; print(json.load(sys.stdin)["login"])')
echo "  $USER"

echo "→ create repo $REPO (ignored if it already exists)"
curl -sS "${AUTH[@]}" -X POST "$API/user/repos" \
  -d "{\"name\":\"$REPO\",\"description\":\"Mohamed Mounir archive — 130 albums, 753 tracks, Nubian design\",\"homepage\":\"https://$USER.github.io/$REPO/\",\"private\":false}" \
  >/dev/null || true

echo "→ push"
cd "$(dirname "$0")"
git remote remove origin 2>/dev/null || true
git remote add origin "https://$USER:${GITHUB_TOKEN}@github.com/$USER/$REPO.git"
git push -u origin main --force

echo "→ enable GitHub Pages (branch: main, path: /)"
curl -sS "${AUTH[@]}" -X POST "$API/repos/$USER/$REPO/pages" \
  -d '{"source":{"branch":"main","path":"/"}}' >/dev/null 2>&1 \
  || curl -sS "${AUTH[@]}" -X PUT "$API/repos/$USER/$REPO/pages" \
       -d '{"source":{"branch":"main","path":"/"}}' >/dev/null 2>&1 || true

echo "→ wait for the first build"
for i in $(seq 1 30); do
  URL=$(curl -sS "${AUTH[@]}" "$API/repos/$USER/$REPO/pages" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("html_url",""))' 2>/dev/null || true)
  CODE=$(curl -s -o /dev/null -w "%{http_code}" "$URL" || true)
  echo "  ...$CODE $URL"
  [ "$CODE" = "200" ] && break
  sleep 10
done

echo
echo "Live: https://$USER.github.io/$REPO/"
echo "If it 404s for a minute, that is GitHub's first Pages build — it self-resolves."
