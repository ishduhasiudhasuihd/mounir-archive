# أرشيف محمد منير — Mounir Archive

A single-page, static archive of Mohamed Mounir's catalogue: **85 albums and 657 songs,
1977–2026**, browsable by year, with playback embedded from SoundCloud, YouTube, Spotify
and Deezer, and lyrics that follow the song as it plays.

Plain HTML, CSS and JavaScript. No build step, no dependencies, no tracking.

## What is in here

| path | what |
|---|---|
| `index.html` | the page |
| `styles.css` | Nubian palette (Nile teal, saffron ochre, terracotta, sand), patterns, responsive layout |
| `app.js` | album wall, filters, album sheet, player dock, lyrics panel |
| `data.json` | the archive payload (albums → songs → sources) |
| `data.js` | the same payload as `window.ARCHIVE`, so the page also opens from `file://` |
| `assets/covers/` | album artwork, one file per album |
| `assets/thumbs/` | 640 px copies used by the wall |
| `DEPLOY.md` | hosting notes |

## The players

Each song lists every source it was actually found on. The buttons inside a track row
play in place; the `↗` opens the page on a service that cannot be embedded.

* **SoundCloud** and **YouTube** are the everyday players.
* **YouTube links exist only for his own channel.** Every link was opened and its owner
  checked one by one; anything from the auto-generated topic channel, a label channel or
  a fan re-upload was removed rather than labelled.
* **Spotify** and **Deezer** embed where available; **Apple Music** and **Anghami** link out.

## The lyrics panel

Lyrics appear in the dock while a song plays, on any platform.
When the source provides line timings the current line is highlighted and the panel
follows the playback clock (YouTube also reports its own position, which keeps it exact).
When only plain text exists it is shown as text. Nothing is invented: if no lyrics were
found, the panel says so.

## How the catalogue was built

The dataset went through several passes, and the rules are applied to the whole archive,
not to individual examples:

* **One album, one entry.** Two releases are the same album when their artwork is the
  same picture (compared by perceptual hash, not by file hash), when their names fold
  together after splitting any `Arabic = English` form, when their names transliterate to
  the same consonant skeleton, or when they share most of their tracklist. This is what
  collapses `West El Dayra` / `وسط الدايرة` and `Fi 3esh2 El Banat` / `في عشق البنات`.
* **One song, one entry.** A song is a duplicate when it shares a platform track page, or
  when its title matches in skeleton — Arabic and transliteration compare equal, so
  `El Bahr Beyedhak` matches `البحر بيضحك ليه` — and its length agrees. Live takes and
  remixes are kept apart from studio recordings by design.
* **The dead source is gone.** One platform turned out to serve nothing playable; its
  links and columns were removed from the data and it appears nowhere in the site.
* **Advertisements are one album.** Every jingle in the catalogue is collected into
  «إعلانات منير» instead of pretending to be a release.
* **Releases that are not his are not here.** A few albums carried another singer's
  photograph, or another artist's songs — the covers were inspected one by one, and those
  releases are gone. Where the songs were genuinely his but the release was a re-upsell
  with someone else's artwork, the release was dissolved and the songs stayed.

`MOUNIR_FINAL.csv` is the flat version of the same data: one row per song, with every
source URL, duration and match status.

## Running locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Deploying

Any static host works — GitHub Pages, Netlify, Cloudflare Pages, Surge. Upload the whole
folder; `data.json` and `assets/` must keep their relative paths. See `DEPLOY.md`.

## أرفف لا تُخلط بالإصدارات
- **إعلانات منير** — كل الإعلانات في مكان واحد.
- **نسخ لايف وريمكس** — النسخ الحيّة والريمكسات التي سُجّلت بعد الإصدار الأصلي بسنوات؛ لا تُوضع داخل ألبوم قديم.
- **أغانٍ منفردة** — الأغاني التي لم تصدر داخل ألبوم.

## عن روابط يوتيوب
كل رابط يوتيوب معروض على أغنية هو فيديو لتلك الأغنية بعينها من قنواته الرسمية فقط، وقد طابقتُ عنوان كل فيديو مع عنوان الأغنية.
الفيديوهات التي تكون ألبومًا كاملًا في فيديو واحد لا تُوضع على الأغاني (لأنها ستبدأ من أول الألبوم)؛ تُعرض بدلًا من ذلك كرابط «الألبوم كامل» في رأس صفحة الألبوم حيث توفّرها المنصّة.

## إصدارات ليست له
- ألبوم/إصدار **كداب** لأنوشكا: كل أغانيه مسجّلة باسمها على Apple؛ أُزيل بالكامل.
- أغنية **مدينة في مصر** صدرت كحملة لـ«مدينة مصر» (Madinet Masr) فهي إعلان داخل «إعلانات منير».
- أي «ألبوم» من أغنية واحدة تكرّر أغنية موجودة داخل ألبوم آخر يُدمج ولا يبقى إصدارًا مستقلًا.
