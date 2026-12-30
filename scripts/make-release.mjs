#!/usr/bin/env node
// Usage: node scripts/make-release.mjs <folder-with-binaries> <version> <base-url>
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const [dir, version, baseUrl] = process.argv.slice(2);
if (!dir || !version || !baseUrl) {
  console.error('usage: make-release.mjs <folder> <version> <base-url>');
  process.exit(2);
}
const names = {
  'trespasscheck-linux-x64': 'linux-x64',
  'trespasscheck-darwin-arm64': 'darwin-arm64',
  'trespasscheck-win32-x64.exe': 'win32-x64',
};
const files = {};
for (const name of await readdir(dir)) {
  if (!names[name]) continue;
  const bytes = await readFile(join(dir, name));
  files[names[name]] = { sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length };
}
if (!Object.keys(files).length) {
  console.error('no binaries found with the expected names');
  process.exit(2);
}
const out = new URL('../release.json', import.meta.url);
await writeFile(out, `${JSON.stringify({ version, baseUrl, files }, null, 2)}\n`);
console.log(`release.json written for ${Object.keys(files).join(', ')}`);
