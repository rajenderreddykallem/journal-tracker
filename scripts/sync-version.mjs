// Sets one version everywhere: npm run version:sync -- 1.2.0
import { readFileSync, writeFileSync } from 'node:fs';

const v = process.argv[2];
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(v || '')) { console.error('Usage: npm run version:sync -- MAJOR.MINOR.PATCH'); process.exit(1); }
const edit = (f, fn) => { writeFileSync(f, fn(readFileSync(f, 'utf8'))); console.log('updated ' + f); };

edit('package.json', (s) => s.replace(/"version":\s*"[^"]+"/, `"version": "${v}"`));
edit('src-tauri/tauri.conf.json', (s) => s.replace(/"version":\s*"[^"]+"/, `"version": "${v}"`));
edit('src-tauri/Cargo.toml', (s) => s.replace(/^version\s*=\s*"[^"]+"/m, `version = "${v}"`));
// Cargo.lock records the app's own version too, and CI builds with --locked.
edit('src-tauri/Cargo.lock', (s) => s.replace(/(name = "journal-tracker"\r?\nversion = ")[^"]+/, (_, head) => head + v));
edit('app/sw.js',(s) => s.replace(/const VERSION = 'jt-v[^']+'/, `const VERSION = 'jt-v${v}'`));
console.log(`\nNow add a "## [${v}]" section to CHANGELOG.md, then commit: chore(release): v${v}`);
