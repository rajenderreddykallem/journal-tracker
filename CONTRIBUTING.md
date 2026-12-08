# Contributing

Thanks for helping improve Journal Tracker! Contributions of all sizes are welcome: bug reports, new activity sets, docs, and features.

## Quick start

```bash
git clone https://github.com/rajenderreddykallem/journal-tracker.git
cd journal-tracker
npm install          # only needed for the desktop app tooling
npm start            # web app at http://localhost:5173
npm run check        # the same checks CI runs
npm run desktop:dev  # desktop app (needs Rust; see README)
```

The app itself is plain HTML, CSS and JavaScript in [`app/`](app/), with no build step.

| File | What it holds |
|---|---|
| `app/index.html` | Page structure |
| `app/css/app.css` | All styles |
| `app/js/app.js` | App logic: storage, views, AI, settings |
| `app/js/presets.js` | Built-in activity sets and fallback affirmations |
| `app/sw.js` | Offline cache for the web app |
| `src-tauri/` | Desktop wrapper (Tauri 2) |

## How we work with Git

All rules (branches, commit messages, pull requests, versions, tags and releases) are in **[docs/GIT_GUIDELINES.md](docs/GIT_GUIDELINES.md)**. In short:

1. Open or pick an issue, then branch from `main`: `feat/short-name`, `fix/short-name`, `docs/…`, `chore/…`
2. Commit using [Conventional Commits](https://www.conventionalcommits.org/): `feat(insights): add monthly view`
3. Add a line under **[Unreleased]** in `CHANGELOG.md`
4. Open a pull request with a Conventional Commit title, fill in the template, and make sure CI is green
5. A maintainer reviews it and **squash-merges** it

## Adding an activity set

Add an entry to `window.JT_PRESETS` in `app/js/presets.js`. Use ids that are unique across the set (prefix them, e.g. `fit-run`) and never rename an id after release, because logged minutes are stored by id.

## Ground rules

- Keep it private by design: no analytics, no tracking, no network calls except the user-configured AI provider.
- Keep it dependency-free in `app/`. If something needs a library, discuss it in an issue first.
- Never commit API keys, real journal data, or personal information (including in screenshots).
- Be kind: see the [Code of conduct](CODE_OF_CONDUCT.md).
