import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { chmod, mkdir, rename, rm, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const LIMIT = 200 * 1024 * 1024;

export class VerifyError extends Error {}

export async function sha256(file) {
  const hash = createHash('sha256');
  await pipeline(createReadStream(file), hash);
  return hash.digest('hex');
}

export async function isValid(file, expected) {
  try {
    await stat(file);
  } catch {
    return false;
  }
  return (await sha256(file)) === expected;
}

function requireSafeUrl(url) {
  const parsed = new URL(url);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && loopback)) {
    throw new Error(`refusing to download over ${parsed.protocol.replace(':', '')}: ${parsed.origin}`);
  }
}

/** Downloads to a temporary file, checks the hash, and only then moves it into place. */
export async function download(url, target, expected, log = () => {}) {
  requireSafeUrl(url);
  const response = await fetch(url, { redirect: 'follow' }).catch((error) => {
    const reason = error.cause?.code ?? error.cause?.message ?? error.message;
    throw new Error(`cannot reach ${new URL(url).origin} (${reason}); check your connection and try again`);
  });
  requireSafeUrl(response.url);
  if (!response.ok || !response.body) {
    throw new Error(`download failed: HTTP ${response.status} for ${new URL(url).origin}`);
  }
  const size = Number(response.headers.get('content-length')) || 0;
  if (size > LIMIT) throw new Error('the file is larger than expected');
  log(`Downloading ${(size / 1048576).toFixed(1)} MB from ${new URL(url).origin} ...`);

  await mkdir(dirname(target), { recursive: true });
  const partial = `${target}.${process.pid}.part`;
  const hash = createHash('sha256');
  let received = 0;
  const meter = new Transform({
    transform(chunk, _encoding, done) {
      received += chunk.length;
      if (received > LIMIT) return done(new Error('the file is larger than expected'));
      hash.update(chunk);
      done(null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(response.body), meter, createWriteStream(partial, { mode: 0o755 }));
    if (hash.digest('hex') !== expected) {
      throw new VerifyError('the downloaded file does not match the expected checksum; it was discarded');
    }
    await chmod(partial, 0o755);
    await rename(partial, target);
  } finally {
    await rm(partial, { force: true });
  }
}
