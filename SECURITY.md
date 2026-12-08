# Security policy

## Supported versions

Only the latest release receives fixes.

## Reporting a vulnerability

Please **do not open a public issue**. Report it privately through
[GitHub Security Advisories](https://github.com/rajenderreddykallem/journal-tracker/security/advisories/new).
You'll get a response within 7 days.

## How the app handles your data

- Journal entries, settings and your AI API key are stored only on your device (IndexedDB in the browser or desktop app's web view).
- The app makes **no network requests** except to the AI provider you configure, and only when you use an AI feature.
- Backups exported from the app never contain your API key.
- Anyone with access to your computer account can read browser storage. Use your operating system's account security accordingly.
- If you use an API key, set a spending limit for it with your provider.
