// Quality gate used by CI and by contributors: `npm run check`.
// - every JavaScript file parses
// - JSON config files parse
// - the version is identical in package.json, tauri.conf.json, Cargo.toml, Cargo.lock and sw.js
// - CHANGELOG.md has a section for the current version
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

let failed = false;
const fail = (msg) => { console.error('✗ ' + msg); failed = true; };
const ok = (msg) => console.log('✓ ' + msg);

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
for (const f of walk('app').filter((f) => f.endsWith('.js'))) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); ok('parses ' + f); } catch (e) { fail(`${f} has a syntax error:\n${e.stderr}`); }
}

const json = {};
for (const f of ['package.json', 'src-tauri/tauri.conf.json', 'app/manifest.webmanifest', 'src-tauri/capabilities/default.json']) {
  try { json[f] = JSON.parse(readFileSync(f, 'utf8')); ok('valid JSON ' + f); } catch (e) { fail(`${f} is not valid JSON: ${e.message}`); }
}

const versions = {
  'package.json': json['package.json']?.version,
  'src-tauri/tauri.conf.json': json['src-tauri/tauri.conf.json']?.version,
  'src-tauri/Cargo.toml': (readFileSync('src-tauri/Cargo.toml', 'utf8').match(/^version\s*=\s*"([^"]+)"/m) || [])[1],
  'src-tauri/Cargo.lock': (readFileSync('src-tauri/Cargo.lock', 'utf8').match(/name = "journal-tracker"\r?\nversion = "([^"]+)"/) || [])[1],
  'app/sw.js': (readFileSync('app/sw.js', 'utf8').match(/const VERSION = 'jt-v([^']+)'/) || [])[1]
};
const v = versions['package.json'];
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(v || '')) fail(`package.json version "${v}" is not Semantic Versioning (MAJOR.MINOR.PATCH)`);
for (const [f, fv] of Object.entries(versions)) { if (fv !== v) fail(`${f} has version "${fv}", expected "${v}". Run: npm run version:sync -- ${v}`); }
if (!failed) ok('version ' + v + ' is consistent everywhere');

const changelog = readFileSync('CHANGELOG.md', 'utf8');
if (!changelog.includes(`## [${v}]`)) fail(`CHANGELOG.md has no "## [${v}]" section`); else ok('CHANGELOG.md has a section for ' + v);

// When CI runs for a tag, the tag must match the version.
const ref = process.env.GITHUB_REF || '';
if (ref.startsWith('refs/tags/')) {
  const tag = ref.slice('refs/tags/'.length);
  if (tag !== 'v' + v) fail(`tag ${tag} does not match version v${v}`); else ok('tag matches version');
}

if (failed) { console.error('\nChecks failed.'); process.exit(1); }
console.log('\nAll checks passed.');
