import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { download, isValid } from './download.js';
import { cacheRoot, currentPlatform } from './platform.js';

export async function loadRelease(url = new URL('../release.json', import.meta.url)) {
  return JSON.parse(await readFile(url, 'utf8'));
}

export async function ensureBinary({ release, env = process.env, log }) {
  const { key, file } = currentPlatform();
  const expected = release.files?.[key]?.sha256;
  if (!expected) {
    throw new Error(`this launcher has no verified ${key} binary for version ${release.version}`);
  }
  const target = join(cacheRoot(env), 'bin', release.version, file);
  if (await isValid(target, expected)) return target;

  const base = (env.TRESPASSCHECK_RELEASE_URL || release.baseUrl || '').replace(/\/+$/, '');
  if (!base) throw new Error('this launcher has no download address; no release has been published yet');
  await download(`${base}/v${release.version}/${file}`, target, expected, log);
  return target;
}

export function start(binary, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { stdio: 'inherit' });
    const pass = (signal) => () => child.kill(signal);
    const handlers = ['SIGINT', 'SIGTERM'].map((s) => [s, pass(s)]);
    handlers.forEach(([s, h]) => process.on(s, h));
    child.on('error', reject);
    child.on('close', (code, signal) => {
      handlers.forEach(([s, h]) => process.off(s, h));
      resolve(code ?? (signal ? 128 + (signal === 'SIGINT' ? 2 : 15) : 1));
    });
  });
}
