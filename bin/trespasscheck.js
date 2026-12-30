#!/usr/bin/env node
import { ensureBinary, loadRelease, start } from '../lib/run.js';

const log = (message) => process.stderr.write(`trespasscheck: ${message}\n`);

try {
  const binary = await ensureBinary({ release: await loadRelease(), log });
  process.exitCode = await start(binary, process.argv.slice(2));
} catch (error) {
  log(error.message);
  process.exitCode = 2;
}
