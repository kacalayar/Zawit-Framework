import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCommand } from './commands/create.js';
import { devCommand, startCommand } from './commands/start.js';

const HELP_TEXT = `Zawit CLI — Lightweight, secure & SEO-ready JS framework

Usage:
  zawit create <dir>    Create a new Zawit project
  zawit dev [entry]     Start development server with auto-reload
  zawit start [entry]   Start production server
  zawit --version       Show version
  zawit --help          Show this help message
`;

async function getVersion() {
  const pkgPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../package.json');
  const pkg = JSON.parse(await fs.readFile(pkgPath, 'utf8'));
  return pkg.version;
}

/**
 * Dispatch CLI arguments.
 * @param {string[]} argv
 */
export async function runCli(argv) {
  const [command, ...rest] = argv;

  if (!command || command === '--help' || command === '-h') {
    console.log(HELP_TEXT);
    return;
  }

  if (command === '--version' || command === '-v') {
    console.log(await getVersion());
    return;
  }

  if (command === 'create') {
    await createCommand(rest[0]);
    return;
  }

  if (command === 'dev') {
    devCommand(rest[0]);
    return;
  }

  if (command === 'start') {
    startCommand(rest[0]);
    return;
  }

  throw new Error(`Unknown command "${command}". Run "zawit --help" for usage.`);
}
