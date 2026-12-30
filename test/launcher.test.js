import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { currentPlatform, cacheRoot } from '../lib/platform.js';

const LAUNCHER = new URL('../bin/trespasscheck.js', import.meta.url).pathname;
const SCRIPT = '#!/bin/sh\nprintf "args:%s\\n" "$*"\nprintf "oops\\n" >&2\nexit 3\n';
const hash = (text) => createHash('sha256').update(text).digest('hex');
const posix = process.platform !== 'win32';

let server;
let base;
let hits = 0;
let body = SCRIPT;

before(async () => {
  server = createServer((req, res) => {
    hits += 1;
    res.end(body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function run(args, { sha = hash(SCRIPT), url = base } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'va-launcher-'));
  const { key } = currentPlatform();
  const release = join(dir, 'release.json');
  writeFileSync(release, JSON.stringify({ version: '9.9.9', baseUrl: '', files: { [key]: { sha256: sha } } }));
  return { dir, ...(await runIn(dir, args, url)) };
}

function runIn(dir, args, url = base) {
  const stub = join(dir, 'stub.mjs');
  writeFileSync(
    stub,
    `import { ensureBinary, loadRelease, start } from ${JSON.stringify(new URL('../lib/run.js', import.meta.url).href)};
const release = await loadRelease(new URL(${JSON.stringify(`file://${join(dir, 'release.json')}`)}));
try { process.exitCode = await start(await ensureBinary({ release, log: (m) => process.stderr.write(m + '\\n') }), process.argv.slice(2)); }
catch (e) { process.stderr.write(e.message + '\\n'); process.exitCode = 2; }`,
  );
  const child = spawn(process.execPath, [stub, ...args], {
    env: { ...process.env, TRESPASSCHECK_CACHE: join(dir, 'cache'), TRESPASSCHECK_RELEASE_URL: url },
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => (stdout += d));
  child.stderr.on('data', (d) => (stderr += d));
  return new Promise((resolve) => child.on('close', (status) => resolve({ status, stdout, stderr })));
}

test('picks the right file per platform and rejects others', () => {
  assert.equal(currentPlatform('linux', 'x64').file, 'trespasscheck-linux-x64');
  assert.equal(currentPlatform('win32', 'x64').file, 'trespasscheck-win32-x64.exe');
  assert.throws(() => currentPlatform('linux', 'arm64'), /not supported/);
});

test('cache folder follows the engine', () => {
  assert.equal(cacheRoot({ TRESPASSCHECK_CACHE: '/x' }, 'linux'), '/x');
  assert.equal(cacheRoot({ HOME: '/h' }, 'linux'), '/h/.cache/trespasscheck');
  assert.equal(cacheRoot({ HOME: '/h' }, 'darwin'), '/h/Library/Caches/trespasscheck');
});

test('downloads once, checks, passes arguments, keeps streams and exit code', { skip: !posix }, async () => {
  hits = 0;
  const first = await run(['scan', '--json']);
  assert.equal(first.status, 3);
  assert.equal(first.stdout, 'args:scan --json\n');
  assert.match(first.stderr, /Downloading/);
  assert.match(first.stderr, /oops/);
  assert.equal(hits, 1);

  const second = await runIn(first.dir, ['scan']);
  assert.equal(second.status, 3);
  assert.doesNotMatch(second.stderr, /Downloading/);
  assert.equal(hits, 1, 'a cached binary must not be downloaded again');
});

test('a file with the wrong checksum is refused and not kept', { skip: !posix }, async () => {
  const result = await run(['scan'], { sha: hash('something else') });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /does not match the expected checksum/);
  assert.equal(result.stdout, '');
  assert.equal(existsSync(join(result.dir, 'cache', 'bin', '9.9.9')), true);
  assert.equal(existsSync(join(result.dir, 'cache', 'bin', '9.9.9', currentPlatform().file)), false);
});

test('a tampered cached binary is replaced, not run', { skip: !posix }, async () => {
  const first = await run(['x']);
  writeFileSync(join(first.dir, 'cache', 'bin', '9.9.9', currentPlatform().file), '#!/bin/sh\necho hacked\n', { mode: 0o755 });
  const again = await runIn(first.dir, ['x']);
  assert.doesNotMatch(again.stdout, /hacked/);
  assert.equal(again.stdout, 'args:x\n');
});

test('plain http to a remote host is refused', async () => {
  const result = await run(['scan'], { url: 'http://example.com' });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /refusing to download over http/);
});

test('an unreachable server gives a readable message', async () => {
  const result = await run(['scan'], { url: 'http://127.0.0.1:1' });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /cannot reach http:\/\/127\.0\.0\.1:1 .*try again/);
});

test('an empty release explains itself', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'va-launcher-'));
  writeFileSync(join(dir, 'release.json'), JSON.stringify({ version: '1.0.0', baseUrl: '', files: {} }));
  const result = await runIn(dir, []);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /no verified .* binary/);
});

test('package has no install scripts and cannot be published by accident', async () => {
  const pkg = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../package.json', import.meta.url), 'utf8'));
  for (const name of ['preinstall', 'install', 'postinstall', 'prepare']) {
    assert.equal(pkg.scripts[name], undefined, name);
  }
  assert.equal(pkg.private, true);
  assert.deepEqual(pkg.dependencies ?? {}, {});
});
