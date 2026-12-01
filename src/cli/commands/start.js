import { runNodeEntry } from './dev.js';

export function devCommand(entryArg) {
  console.log('Starting Zawit dev server (watch mode)...');
  return runNodeEntry(entryArg, { watch: true });
}

export function startCommand(entryArg) {
  console.log('Starting Zawit production server...');
  return runNodeEntry(entryArg, { watch: false });
}
