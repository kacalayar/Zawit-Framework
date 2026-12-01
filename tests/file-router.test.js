import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Zawit, filePathToRoute } from '../src/index.js';

describe('File-Based Routing', () => {
  it('maps file paths to Next.js-style routes', () => {
    assert.equal(filePathToRoute('index.js'), '/');
    assert.equal(filePathToRoute(path.join('users', '[id].js')), '/users/:id');
    assert.equal(filePathToRoute(path.join('docs', '[...slug].js')), '/docs/*');
  });

  it('loads route modules from a directory', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'zawit-routes-'));
    try {
      await fs.mkdir(path.join(tmpDir, 'users'), { recursive: true });
      await fs.writeFile(path.join(tmpDir, 'index.js'), 'export function GET(ctx) { return ctx.text("home"); }');
      await fs.writeFile(
        path.join(tmpDir, 'users', '[id].js'),
        'export function GET(ctx) { return ctx.json({ id: ctx.params.id }); }'
      );

      const app = new Zawit();
      await app.routesDir(tmpDir);

      const home = await app.fetch(new Request('http://localhost/'));
      assert.equal(await home.text(), 'home');

      const user = await app.fetch(new Request('http://localhost/users/77'));
      assert.deepEqual(await user.json(), { id: '77' });
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
