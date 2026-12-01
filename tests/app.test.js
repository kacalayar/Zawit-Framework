import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Zawit } from '../src/index.js';

describe('Zawit App', () => {
  it('executes onion-model middlewares in order and supports route groups', async () => {
    const app = new Zawit();
    const trace = [];

    app.use(async (ctx, next) => {
      trace.push('m1-in');
      await next();
      trace.push('m1-out');
    });

    app.group('/api', (api) => {
      api.use(async (ctx, next) => {
        ctx.state.role = 'admin';
        trace.push('api-in');
        await next();
        trace.push('api-out');
      });

      api.get('/me', (ctx) => {
        trace.push('handler');
        return ctx.json({ role: ctx.state.role });
      });
    });

    const res = await app.fetch(new Request('http://localhost/api/me'));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { role: 'admin' });
    assert.deepEqual(trace, ['m1-in', 'api-in', 'handler', 'api-out', 'm1-out']);
  });

  it('supports custom notFound and onError handlers', async () => {
    const app = new Zawit();
    app.notFound((ctx) => ctx.json({ missing: ctx.path }, 404));
    app.onError((err, ctx) => ctx.json({ handled: err.message }, 502));
    app.get('/boom', () => {
      throw new Error('upstream down');
    });

    const nf = await app.fetch(new Request('http://localhost/nope'));
    assert.equal(nf.status, 404);
    assert.deepEqual(await nf.json(), { missing: '/nope' });

    const errRes = await app.fetch(new Request('http://localhost/boom'));
    assert.equal(errRes.status, 502);
    assert.deepEqual(await errRes.json(), { handled: 'upstream down' });
  });
});
