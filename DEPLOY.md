# Mounir Archive — how to put this online (free)

The site is a plain static folder. No build step, no server code, no database.
`index.html` + `styles.css` + `app.js` + `data.json` / `data.js` + `assets/`.

| | |
|---|---|
| pages | 1 |
| data | 753 tracks · 130 albums · 1977–2026 |
| covers | 119 jpgs at native resolution (up to 3000 px) + 119 thumbs |
| total size | **71 MB** (thumbs alone would be ~5 MB) |
| dependencies | none — no CDN, no framework, no tracking |

## Fastest: Netlify Drop (≈30 seconds, no account needed to try)

1. Go to **https://app.netlify.com/drop**
2. Drag the whole `site` folder onto the page.
3. You get a live URL like `https://calm-nubian-1234.netlify.app` immediately.
4. Free plan: 100 GB bandwidth/month. Free HTTPS. Optional custom domain.

## Cloudflare Pages (unlimited bandwidth, free)

1. **https://dash.cloudflare.com** → Workers & Pages → Create → Pages → **Upload assets**
2. Project name `mounir-archive`, drag the `site` folder, Deploy.
3. Live at `https://mounir-archive.pages.dev`.

## GitHub Pages (best if you want version history)

```bash
cd site
git init -b main
git add -A && git commit -m "Mounir archive"
gh repo create mounir-archive --public --source=. --push   # or create it on github.com
```
Then: repo → **Settings → Pages → Source: Deploy from a branch → main / (root) → Save.**
Live at `https://<user>.github.io/mounir-archive/` in ~1 minute.
(71 MB is fine — the limit is 1 GB per repo.)

## Vercel (free)

```bash
cd site && npx vercel --prod
```

## Run it locally first

```bash
cd site && python3 -m http.server 8080
# open http://localhost:8080
```
You can also just double-click `index.html` — `data.js` exists so the page works
straight off disk. Audio embeds still need an internet connection.

## Things worth knowing

- **Playback is embedded, not hosted.** SoundCloud, YouTube and Spotify load in an
  iframe from their own servers. Nothing is downloaded or re-hosted here, so all the
  normal platform rules apply (region locks, removed videos, adverts).
- **Embeds need a real browser over http(s).** If you preview this inside a sandboxed
  iframe (e.g. an app preview pane) the player will stay blank — that is the sandbox,
  not the site. Deployed, or opened normally, it plays.
- **11 albums have no artwork** in the source data; they get a generated Nubian-pattern
  placeholder instead of a broken image.
- **5 albums have no release year** (`Collection`, `اجمل الاغاني`, `الملك`,
  `حفل نادر لمحمد منير`, and the singles bucket). They sort last under "السنة".
- Years come from `album_year_verified` in the dataset, not from the streaming services'
  reissue dates (which would have dated شبابيك to 2026 instead of 1981).
- **9 albums are labelled «نسخة مترجمة»** — these are the leftover tracks of a
  transliterated album twin whose Arabic counterpart already exists.
- Want it lighter? Point the grid at `assets/thumbs/*` (already used) and drop
  `assets/covers/*` down to 1200 px — that takes the site from 71 MB to about 12 MB.
