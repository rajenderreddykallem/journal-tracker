<!-- PR title must follow Conventional Commits, e.g. "feat: add CSV export" or "fix(insights): streak off by one".
     It becomes the squash-merge commit message on main. -->

## What and why

<!-- What does this change, and what problem does it solve? Link the issue: "Closes #123". -->

## How to test

1.
2.

## Screenshots (for UI changes)

## Checklist

- [ ] Branch is named `type/short-description` (e.g. `feat/csv-export`) and is up to date with `main`
- [ ] `npm run check` passes
- [ ] Tested in a browser (`npm start`), and in the desktop app if relevant (`npm run desktop:dev`)
- [ ] `CHANGELOG.md` has an entry under **[Unreleased]** (skip for docs/chore-only changes)
- [ ] No personal data, API keys or secrets in the code, screenshots or test files
- [ ] README/docs updated if behaviour changed
