#!/usr/bin/env node
import { runCli } from '../src/lib.mjs';

runCli(process.argv.slice(2), { packageBin: 'nano-banana-3-mcp' })
  .then((code) => {
    if (typeof code === 'number' && code !== 0) process.exitCode = code;
  })
  .catch((err) => {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 1;
  });
