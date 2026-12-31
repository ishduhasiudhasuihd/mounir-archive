# أرشيف محمد منير — Mounir Archive

A single-page static archive of Mohamed Mounir's discography: **130 albums, 753 tracks, 1977–2026**,
browsable by year, with playback embedded from SoundCloud, YouTube and Spotify.

**Live:** https://\<your-user\>.github.io/\<repo-name\>/

## Why it looks like this

The design borrows from Nubian house painting — Nile teal, saffron ochre, terracotta and sand,
with the triangular gable frieze and woven colour bands found on Nubian doors and facades.

## Files

| path | what |
|---|---|
| `index.html` | the whole page |
| `styles.css` | Nubian palette, patterns, responsive layout |
| `app.js` | renders albums, filtering, album sheet, embed player |
| `data.json` / `data.js` | the dataset (same payload; `data.js` lets the page work from `file://`) |
| `assets/covers/` | 119 album covers at native resolution (up to 3000 px) |
| `assets/thumbs/` | 640 px copies used by the grid |
| `DEPLOY.md` | hosting notes for Netlify / Cloudflare / GitHub Pages |

No build step, no dependencies, no tracking. Plain HTML/CSS/JS.

## Source data

Built from `MOUNIR_FINAL.csv` (753 rows × 38 columns) — a deduplicated, cross-referenced
catalogue (845 → 828 → 753 rows after two duplicate passes). Album years come from a
verified column, not from streaming reissue dates.

## Notes

- Audio is **embedded** from its original platforms; nothing is re-hosted here.
- 11 albums have no artwork in the source data and get a generated Nubian placeholder.
- 9 albums are labelled «نسخة مترجمة» — leftovers of a transliterated twin whose Arabic
  counterpart already exists.
