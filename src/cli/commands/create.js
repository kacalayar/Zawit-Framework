import fs from 'node:fs/promises';
import path from 'node:path';
import { getStarterFiles } from '../templates/starter.js';

/**
 * Scaffold a new Zawit project in targetDir.
 * @param {string} targetArg
 * @param {{ cwd?: string }} [options]
 * @returns {Promise<{ targetDir: string, projectName: string }>}
 */
export async function createCommand(targetArg, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const dirName = targetArg || 'zawit-app';
  const targetDir = path.resolve(cwd, dirName);
  const projectName = path.basename(targetDir).toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'zawit-app';

  try {
    const existing = await fs.readdir(targetDir);
    if (existing.length > 0) {
      throw new Error(`Directory "${dirName}" already exists and is not empty.`);
    }
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  const files = getStarterFiles(projectName);
  for (const [relPath, content] of Object.entries(files)) {
    const fullPath = path.join(targetDir, relPath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, 'utf8');
  }

  console.log(`\nCreated Zawit app in ${targetDir}\n`);
  console.log('Next steps:');
  console.log(`  cd ${dirName}`);
  console.log('  npm install');
  console.log('  npm run dev\n');

  return { targetDir, projectName };
}
