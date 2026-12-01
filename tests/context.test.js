import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Zawit } from '../src/index.js';

describe('Context', () => {
  it('parses query, JSON body, headers, and sends text/json/redirect responses', async () => {
    const app = new Zawit();

    app.post('/echo', async (ctx) => {
      const body = await ctx.body();
      return ctx.status(201).set('X-Tag', 'ok').json({ q: ctx.query.q, body });
    });

    app.get('/go', (ctx) => ctx.redirect('/dest', 301));

    const res = await app.fetch(
      new Request('http://localhost/echo?q=search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hello: 'zawit' })
      })
    );

    assert.equal(res.status, 201);
    assert.equal(res.headers.get('X-Tag'), 'ok');
    assert.deepEqual(await res.json(), { q: 'search', body: { hello: 'zawit' } });

    const redir = await app.fetch(new Request('http://localhost/go'));
    assert.equal(redir.status, 301);
    assert.equal(redir.headers.get('Location'), '/dest');
  });
});
