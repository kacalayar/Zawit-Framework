import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Zawit, cors, serveStatic, securityHeaders } from '../src/index.js';

describe('Security Hardening', () => {
  it('rejects unsafe CORS wildcard + credentials combination', () => {
    assert.throws(() => cors({ origin: '*', credentials: true }), /CORS security error/);
  });

  it('rejects null origin and untrusted origins when using allowlist CORS', async () => {
    const app = new Zawit();
    app.use(cors({ origin: ['https://app.example.com'], credentials: true }));
    app.get('/data', (ctx) => ctx.json({ secret: 1 }));

    const nullOrigin = await app.fetch(new Request('http://localhost/data', { headers: { Origin: 'null' } }));
    assert.equal(nullOrigin.headers.get('Access-Control-Allow-Origin'), null);

    const evilOrigin = await app.fetch(
      new Request('http://localhost/data', { headers: { Origin: 'https://evil.com' } })
    );
    assert.equal(evilOrigin.headers.get('Access-Control-Allow-Origin'), null);

    const goodOrigin = await app.fetch(
      new Request('http://localhost/data', { headers: { Origin: 'https://app.example.com' } })
    );
    assert.equal(goodOrigin.headers.get('Access-Control-Allow-Origin'), 'https://app.example.com');
    assert.equal(goodOrigin.headers.get('Access-Control-Allow-Credentials'), 'true');
  });

  it('blocks path traversal and dotfiles in serveStatic', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'zawit-static-'));
    try {
      await fs.writeFile(path.join(tmpDir, 'hello.txt'), 'safe');
      await fs.writeFile(path.join(tmpDir, '.env'), 'SECRET=123');

      const app = new Zawit();
      app.use(serveStatic(tmpDir));

      const ok = await app.fetch(new Request('http://localhost/hello.txt'));
      assert.equal(ok.status, 200);
      assert.equal(await ok.text(), 'safe');

      const traversal = await app.fetch(new Request('http://localhost/..%2fpackage.json'));
      assert.equal(traversal.status, 403);

      const dotfile = await app.fetch(new Request('http://localhost/.env'));
      assert.equal(dotfile.status, 403);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('handles malformed JSON, oversized body, unsafe redirects, and never leaks stack traces', async () => {
    const app = new Zawit({ maxBodyBytes: 16 });
    app.use(securityHeaders());
    app.post('/parse', async (ctx) => ctx.json(await ctx.body()));
    app.get('/redir', (ctx) => ctx.redirect(ctx.query.to));
    app.get('/crash', () => {
      throw new Error('DB password at /srv/secret.js:42');
    });

    const badJson = await app.fetch(
      new Request('http://localhost/parse', { method: 'POST', body: '{broken' })
    );
    assert.equal(badJson.status, 400);
    assert.equal(badJson.headers.get('X-Content-Type-Options'), 'nosniff');

    const tooBig = await app.fetch(
      new Request('http://localhost/parse', { method: 'POST', body: JSON.stringify({ long: 'x'.repeat(50) }) })
    );
    assert.equal(tooBig.status, 413);

    const xssRedir = await app.fetch(new Request('http://localhost/redir?to=javascript:alert(1)'));
    assert.equal(xssRedir.status, 400);

    const crash = await app.fetch(new Request('http://localhost/crash'));
    assert.equal(crash.status, 500);
    const crashBody = await crash.text();
    assert.doesNotMatch(crashBody, /DB password|secret\.js/);
  });
});
