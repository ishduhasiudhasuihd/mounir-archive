# Publishing to GitHub Pages

The site is already a git repo with one commit — nothing left to prepare.

## Option A — run it yourself (2 minutes, no token shared)

1. Create an **empty** repo at <https://github.com/new> named `mounir-archive`
   (no README, no .gitignore, no licence — it must start empty).
2. From the folder containing `index.html`:

```bash
cd site
git remote add origin https://github.com/<YOUR-USER>/mounir-archive.git
git push -u origin main
```

3. Repo → **Settings → Pages → Build and deployment**
   → Source: **Deploy from a branch** → Branch: **main**, folder **/(root)** → **Save**.
4. It goes live in about a minute at `https://<YOUR-USER>.github.io/mounir-archive/`

## Option B — let me publish it

I need a **classic personal access token with the `repo` scope**:

<https://github.com/settings/tokens/new?scopes=repo&description=mounir-archive>

Then I run:

```bash
cd site
GITHUB_TOKEN=ghp_xxx ./push_to_github.sh mounir-archive
```

That script creates the repo, pushes, turns on Pages, and prints the URL when it answers 200.
Paste the token in chat and I'll do it. **Set the expiry to 7 days and revoke it right after** —
Settings → Developer settings → Tokens → Delete. I won't write it to any file.

Never use an account-wide token for this kind of task, and never paste a token you also use
for anything else.

## What GitHub Pages does and doesn't mind here

| | |
|---|---|
| files | 244 — fine |
| largest file | 2.8 MB `assets/covers/alb-d6cc774518.png` (limit 100 MB) |
| repo size | 72 MB (soft limit 1 GB, hard push limit 2 GB) |
| `.nojekyll` | included, so Jekyll never touches the folder |
| build step | none — static files are served as-is |
| HTTPS | automatic on `*.github.io` |
| bandwidth | 100 GB/month soft limit |

A project site lives under a subpath (`/mounir-archive/`), and every link in the site is
relative, so it works without changes. If you later attach a custom domain, put it in
Settings → Pages → Custom domain; a `CNAME` file is generated for you.

## Relative paths & the subpath

`index.html`, `styles.css`, `app.js`, `data.js` and `assets/…` are all referenced relatively,
so the site works at `https://user.github.io/repo/`, at a domain root, or off a local disk.

## If you'd rather shave the repo down

`assets/covers/` is 63 MB of native-resolution artwork; the grid already uses
`assets/thumbs/` (8 MB). Regenerating covers at 1200 px would take the whole repo to
about 12 MB with no visible loss on a retina screen.
