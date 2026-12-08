# Journal Tracker

[![CI](https://github.com/rajenderreddykallem/journal-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/rajenderreddykallem/journal-tracker/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/rajenderreddykallem/journal-tracker?include_prereleases&sort=semver)](https://github.com/rajenderreddykallem/journal-tracker/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A private daily journal and habit tracker. Log what you did across your life's categories (Work, Self Care, Family, or your own), reflect at the end of the day, see what's working, and optionally get coaching from the AI provider of your choice using **your own API key**.

Everything stays on your device. No account, no server, no tracking.

**[▶ Try it in your browser](https://rajenderreddykallem.github.io/journal-tracker/)** · **[⬇ Download for Windows / macOS / Linux](https://github.com/rajenderreddykallem/journal-tracker/releases/latest)**

![Today page](docs/screenshot-today.png)

## Features

- **Daily log by category:** tick an activity done in one tap, or log partial minutes. Each category and the whole day get a score.
- **End-of-day reflection:** Highlights of the day · Notes (what I learned) · How could I have made it better today? · Grateful to · Thoughts-Feelings-Doodles with a drawing pad.
- **Daily affirmation:** a fresh AI-written one each day, or one from a built-in list when you're offline or have no AI key.
- **Insights:** streak, 7-day average, hours logged, a 30-day score trend, a 28-day heatmap per activity, what's working, what needs attention, and your best days.
- **Coach (optional):** "I'm stuck today, what worked before?", 7- and 30-day reviews, and free-form questions, all answered from your own entries.
- **Fully customizable:** rename, add, remove and reorder categories and activities, set daily targets, choose colours. Start from **4 built-in activity sets** and save as many of your own as you like.
- **Your data, your control:** stored locally, with backup download/copy, import, and erase.
- **Runs anywhere:** in the browser, as an installable offline web app, or as a native desktop app.

![Insights page](docs/screenshot-insights.png)

## Install

### Option 1: Web app (no install needed)

Open **https://rajenderreddykallem.github.io/journal-tracker/**. To pin it like an app, click **Install app** in the header (Chrome and Edge), or use the browser menu: *Install Journal Tracker* (Chrome/Edge) or *File → Add to Dock* (Safari on macOS). It then opens in its own window and works offline.

Data is stored in that browser's storage for that site, so use the same browser each time. Use **Customize → Your data → Download backup** to move between browsers or computers.

### Option 2: Desktop app

Download the installer for your system from the [latest release](https://github.com/rajenderreddykallem/journal-tracker/releases/latest):

| System | File |
|---|---|
| Windows | `Journal.Tracker_x.y.z_x64-setup.exe` or `.msi` |
| macOS (Apple Silicon M1–M4) | `Journal.Tracker_x.y.z_aarch64.dmg` |
| macOS (Intel) | `Journal.Tracker_x.y.z_x64.dmg` |
| Linux | `.AppImage`, `.deb` (Debian/Ubuntu) or `.rpm` (Fedora) |

The installers are **not code-signed yet**, so your system will warn the first time:

- **Windows:** on "Windows protected your PC", click **More info → Run anyway**.
- **macOS:** right-click the app in Applications → **Open** → **Open**. If macOS says the app "is damaged", run `xattr -dr com.apple.quarantine "/Applications/Journal Tracker.app"` in Terminal.
- **Linux (AppImage):** `chmod +x Journal*.AppImage` and run it.

### Option 3: Run from source

```bash
git clone https://github.com/rajenderreddykallem/journal-tracker.git
cd journal-tracker
npm start        # serves app/ at http://localhost:5173
```

You can also open `app/index.html` directly from disk. Everything works except offline caching and the install button.

## AI features (optional, bring your own key)

The daily AI affirmation and the Coach need an AI provider. Open **Customize → AI assistant**, choose a provider, enter a model and your API key, and press **Test connection**.

| Provider | Setting | Model example | Base URL | Get a key |
|---|---|---|---|---|
| Anthropic (Claude) | *Anthropic* | `claude-sonnet-5-5` | n/a | [console.anthropic.com](https://console.anthropic.com/) |
| OpenAI | *OpenAI* | any chat model on your account | n/a | [platform.openai.com](https://platform.openai.com/api-keys) |
| Google Gemini | *OpenAI-compatible* | `gemini-2.5-flash` | `https://generativelanguage.googleapis.com/v1beta/openai` | [aistudio.google.com](https://aistudio.google.com/apikey) |
| OpenRouter (many models) | *OpenAI-compatible* | e.g. `anthropic/claude-sonnet-5-5` | `https://openrouter.ai/api/v1` | [openrouter.ai](https://openrouter.ai/keys) |
| Ollama (local, free, offline) | *OpenAI-compatible* | `llama3.1` | `http://localhost:11434/v1` | no key needed |
| LM Studio (local) | *OpenAI-compatible* | the loaded model's name | `http://localhost:1234/v1` | no key needed |

Model names change over time; use any current model your account offers.

**How your key is handled**

- It's stored **only on your device** (in the app's local storage) and sent **only** to the provider you selected, directly from the app.
- It is **never** included in backups, never sent anywhere else, and never committed to this repository. The project ships with **no keys**.
- Set a monthly spending limit with your provider. Each affirmation or coach answer is one small request.
- **Remove key** in the same panel deletes it from the device.

**Notes**

- Anthropic calls are made from the browser with the `anthropic-dangerous-direct-browser-access` header, which is designed for bring-your-own-key apps like this.
- **Ollama:** allow the app's origin, e.g. `OLLAMA_ORIGINS="https://rajenderreddykallem.github.io,tauri://localhost,http://tauri.localhost" ollama serve`.
- If **Test connection** reports a network or CORS error, that provider doesn't accept requests from web pages. Try another provider, or a gateway such as OpenRouter.
- Want to add a provider? See `askAI()` in [`app/js/app.js`](app/js/app.js). It's about 25 lines.

## Customizing

**In the app:** go to **Customize**.

- **Activity sets:** load one of the built-in sets into the editor, or save your current setup as a named set to switch between later.
  - *Career growth & family balance:* Work · Self Care · Family
  - *Student & exam prep:* Study · Health · Life
  - *Wellness & mindfulness:* Body · Mind · Connection
  - *Creator & freelancer:* Deep Work · Energy · Personal
- **Editor:** rename categories and activities, change colours and daily targets, reorder, add or remove. Logged minutes are kept by activity, so switching sets never deletes history.

**In code:** add or change built-in sets in [`app/js/presets.js`](app/js/presets.js), and fallback affirmations in the same file. Styles are in [`app/css/app.css`](app/css/app.css). Pull requests with new sets are welcome.

![Customize page](docs/screenshot-customize.png)

## Privacy

- No accounts, analytics, cookies, ads or tracking.
- Journal data never leaves your device unless you export it, or send a summary to your own AI provider by using an AI feature.
- See [SECURITY.md](SECURITY.md) for details and how to report a vulnerability.

## Build the desktop app yourself

Prerequisites: [Node.js 20+](https://nodejs.org/), [Rust](https://rustup.rs/), and your platform's [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) (WebView2 on Windows, Xcode Command Line Tools on macOS, `libwebkit2gtk-4.1-dev` and friends on Linux).

```bash
npm install
npm run desktop:dev     # run with live reload
npm run desktop:build   # installers in src-tauri/target/release/bundle/
```

## Project structure

```
app/                    the web app (plain HTML/CSS/JS, no build step)
  index.html
  css/app.css
  js/app.js             storage, views, AI, settings
  js/presets.js         built-in activity sets + affirmations
  sw.js                 offline cache
  manifest.webmanifest  installable-app metadata
src-tauri/              desktop wrapper (Tauri 2)
scripts/                check.mjs (CI checks), sync-version.mjs
.github/workflows/      ci.yml, pr-title.yml, pages.yml, release.yml
docs/                   GIT_GUIDELINES.md, screenshots
```

## Contributing, Git workflow and releases

Contributions are welcome. Please read:

- **[CONTRIBUTING.md](CONTRIBUTING.md):** setup and ground rules
- **[docs/GIT_GUIDELINES.md](docs/GIT_GUIDELINES.md):** branching (GitHub Flow), Conventional Commits, pull request rules, Semantic Versioning, tags and the release process

In short: branch from `main` as `type/short-name`, use Conventional Commit messages, open a pull request with a Conventional Commit title, pass CI, get a review, and squash-merge. Releases are cut by pushing an annotated `vX.Y.Z` tag, which builds the installers automatically. All changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © 2026 Kallem Rajender Reddy
