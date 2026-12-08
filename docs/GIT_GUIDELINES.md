# Git guidelines

How changes get into Journal Tracker, from branch to release. These rules apply to maintainers and contributors alike, and CI enforces the parts it can.

## 1. Branching model: GitHub Flow

- **`main`** is always releasable and is what GitHub Pages serves. Nobody pushes to it directly; every change arrives through a pull request.
- Work happens on **short-lived branches** created from the latest `main`, one topic per branch, ideally merged within a few days.

### Branch names

`<type>/<short-kebab-description>`, optionally with an issue number:

| Prefix | Use for | Example |
|---|---|---|
| `feat/` | New features | `feat/csv-export` |
| `fix/` | Bug fixes | `fix/42-streak-off-by-one` |
| `docs/` | Documentation only | `docs/ollama-setup` |
| `refactor/` | Code changes with no behaviour change | `refactor/split-insights` |
| `chore/` | Tooling, dependencies, housekeeping | `chore/bump-tauri` |
| `ci/` | Workflow changes | `ci/cache-rust` |
| `release/` | Version bump for a release | `release/v1.1.0` |
| `hotfix/` | Urgent fix to the latest release | `hotfix/v1.0.1` |

Keep your branch current with `git pull --rebase origin main` (or GitHub's "Update branch" button) rather than merging `main` into it repeatedly.

## 2. Commit messages: Conventional Commits

```
<type>(<optional scope>): <summary in the imperative, lower case, no full stop>

<optional body: what and why, wrapped at ~72 characters>

<optional footer: Closes #12, BREAKING CHANGE: …>
```

- **Types:** `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`
- **Scopes** (optional): `today`, `insights`, `coach`, `customize`, `ai`, `storage`, `desktop`, `pwa`, `presets`
- **Breaking changes:** add `!` after the type (`feat(storage)!: …`) and a `BREAKING CHANGE:` footer explaining how to migrate.

Examples:

```
feat(insights): add monthly category breakdown
fix(today): keep doodle when switching dates quickly
docs: explain how to use Gemini via the OpenAI-compatible endpoint
chore(release): v1.1.0
```

Small, focused commits are encouraged on your branch. They are squashed on merge, so history on `main` stays clean.

## 3. Pull requests (merge requests)

1. **Open early.** A draft PR is a fine way to ask for feedback.
2. **Title = Conventional Commit.** We squash-merge, so the PR title becomes the commit on `main`. The *PR title* workflow checks it.
3. **Fill in the template:** what and why, how to test, screenshots for UI changes, and the checklist.
4. **Link the issue** with `Closes #123` so it closes automatically.
5. **Update `CHANGELOG.md`** under `## [Unreleased]` for anything users will notice (`Added`, `Changed`, `Fixed`, `Removed`, `Security`).
6. **CI must be green.** *Checks* and *Desktop build* run on every PR.
7. **Review:** at least one approval from a code owner (see `.github/CODEOWNERS`). Resolve every conversation before merging.
8. **Merge with "Squash and merge"**, then delete the branch.

Keep PRs small (ideally under ~400 changed lines). Split large work into several PRs.

## 4. Versioning: Semantic Versioning

Versions are `MAJOR.MINOR.PATCH` ([semver.org](https://semver.org)):

| Bump | When | Example |
|---|---|---|
| **MAJOR** | Breaking change: old backups or data no longer load, or a feature is removed | `1.4.2 → 2.0.0` |
| **MINOR** | New, backwards-compatible features | `1.4.2 → 1.5.0` |
| **PATCH** | Backwards-compatible bug fixes | `1.4.2 → 1.4.3` |

Pre-releases use a suffix: `1.5.0-beta.1`. They are published as GitHub pre-releases.

The version lives in five files. Change them together with `npm run version:sync -- X.Y.Z` (package.json, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, and the `app/sw.js` cache name). `npm run check` fails if they disagree, or if `CHANGELOG.md` lacks a section for the version.

## 5. Tags

- Every release has an **annotated** tag named `v` + version: `v1.2.0`.
- Tags are created **on `main`**, on the merged release commit, and are never moved or deleted after they are pushed. If a release is wrong, ship a new patch version.
- Signed tags (`git tag -s`) are welcome when you have a signing key set up.

## 6. Release process

1. Create `release/vX.Y.Z` from `main`.
2. Run `npm run version:sync -- X.Y.Z`.
3. In `CHANGELOG.md`, rename `## [Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD`, add a fresh empty `## [Unreleased]` above it, and update the compare links at the bottom.
4. Commit `chore(release): vX.Y.Z`, open a PR, get it reviewed, and squash-merge it.
5. Tag the merge commit and push the tag:
   ```bash
   git checkout main && git pull
   git tag -a vX.Y.Z -m "Journal Tracker vX.Y.Z"
   git push origin vX.Y.Z
   ```
6. The **Release** workflow checks that the tag matches the code version, then builds Windows, macOS (Apple Silicon + Intel) and Linux installers and attaches them to a **draft** GitHub Release.
7. Review the draft, paste in the changelog section, and press **Publish release**.

**Hotfix:** branch `hotfix/vX.Y.(Z+1)` from `main`, fix, then follow steps 2–7 with a PATCH bump.

## 7. Repository settings (maintainer, one-time)

These are set in GitHub, not in code:

- **Settings → General → Pull Requests:** allow *Squash merging* only (default message: *Pull request title*); turn on *Always suggest updating pull request branches* and *Automatically delete head branches*.
- **Settings → Rules → Rulesets → New branch ruleset** for `main`: restrict deletions, block force pushes, require a pull request with 1 approval and code-owner review, require conversation resolution, and require the status checks **Checks**, **Desktop build (Linux smoke test)** and **conventional-title**.
- **Settings → Rules → Rulesets → New tag ruleset** for `v*`: restrict updates and deletions, so tags can't be moved.
- **Settings → Pages:** Source = **GitHub Actions**.
- **Settings → Code security:** turn on Dependabot alerts and security updates. Version updates are configured in `.github/dependabot.yml`.

## 8. Don'ts

- Don't push to `main`, force-push shared branches, or rewrite published tags.
- Don't commit secrets, API keys, `.env` files, real journal data or personal screenshots. If one slips in, rotate the key immediately; deleting the commit is not enough.
- Don't mix unrelated changes in one PR.
