import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Zawit, adaptExpress } from '../src/index.js';

describe('adaptExpress', () => {
  it('runs Express (req, res, next) middleware and preserves headers', async () => {
    const app = new Zawit();

    app.use(
      adaptExpress((req, res, next) => {
        res.setHeader('X-Express-Compat', 'true');
        next();
      })
    );

    app.get('/ping', (ctx) => ctx.json({ pong: true }));

    const res = await app.fetch(new Request('http://localhost/ping'));
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('X-Express-Compat'), 'true');
    assert.deepEqual(await res.json(), { pong: true });
  });

  it('allows Express middleware to short-circuit response', async () => {
    const app = new Zawit();

    app.use(
      adaptExpress((req, res) => {
        res.status(401).json({ error: 'Blocked by Express middleware' });
      })
    );

    app.get('/secret', (ctx) => ctx.text('should not reach'));

    const res = await app.fetch(new Request('http://localhost/secret'));
    assert.equal(res.status, 401);
    assert.deepEqual(await res.json(), { error: 'Blocked by Express middleware' });
  });
});
