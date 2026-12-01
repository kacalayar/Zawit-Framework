import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createCommand } from '../src/cli/commands/create.js';
import { runCli } from '../src/cli/index.js';

describe('Zawit CLI', () => {
  it('scaffolds a complete starter project with zawit create', async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'zawit-cli-'));
    try {
      const { targetDir } = await createCommand('my-app', { cwd: tmpRoot });

      const pkg = JSON.parse(await fs.readFile(path.join(targetDir, 'package.json'), 'utf8'));
      assert.equal(pkg.name, 'my-app');
      assert.equal(pkg.dependencies.zawit, '^0.1.0');

      const serverJs = await fs.readFile(path.join(targetDir, 'server.js'), 'utf8');
      assert.match(serverJs, /routesDir/);
      assert.match(serverJs, /sitemap/);
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });

  it('throws on unknown CLI command', async () => {
    await assert.rejects(() => runCli(['unknown-cmd']), /Unknown command/);
  });
});
