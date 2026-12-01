import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

export function resolveEntry(entryArg, cwd = process.cwd()) {
  if (entryArg) return path.resolve(cwd, entryArg);
  for (const candidate of ['server.js', 'src/index.js', 'index.js']) {
    const full = path.resolve(cwd, candidate);
    if (fs.existsSync(full)) return full;
  }
  throw new Error('No entry file found (tried server.js, src/index.js, index.js).');
}

export function runNodeEntry(entryArg, { watch = false } = {}) {
  const entry = resolveEntry(entryArg);
  const args = watch ? ['--watch', entry] : [entry];
  const child = spawn(process.execPath, args, { stdio: 'inherit' });
  child.on('exit', (code) => process.exit(code ?? 0));
  return child;
}
