import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Zawit } from '../src/index.js';

describe('Node HTTP Server', () => {
  it('serves live HTTP requests via app.listen()', async () => {
    const app = new Zawit();
    app.post('/items/:id', async (ctx) => {
      const body = await ctx.body();
      return ctx.json({ id: ctx.params.id, body }, 201);
    });

    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));

    try {
      const { port } = server.address();
      const res = await fetch(`http://127.0.0.1:${port}/items/99`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'test' })
      });
      assert.equal(res.status, 201);
      assert.deepEqual(await res.json(), { id: '99', body: { name: 'test' } });
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
