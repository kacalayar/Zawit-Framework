import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Router } from '../src/index.js';

describe('Router', () => {
  it('matches static routes and respects HTTP method', () => {
    const router = new Router();
    const handler = () => 'ok';
    router.add('GET', '/users/profile', handler);

    assert.equal(router.match('GET', '/users/profile')?.handler, handler);
    assert.equal(router.match('GET', '/users/profile/')?.handler, handler);
    assert.equal(router.match('POST', '/users/profile'), null);
  });

  it('extracts :param and * wildcard parameters', () => {
    const router = new Router();
    router.add('GET', '/users/:id/posts/:postId', () => {});
    router.add('GET', '/files/*', () => {});

    const userMatch = router.match('GET', '/users/42/posts/hello%20world');
    assert.deepEqual(userMatch?.params, { id: '42', postId: 'hello world' });

    const fileMatch = router.match('GET', '/files/docs/2026/guide.pdf');
    assert.deepEqual(fileMatch?.params, { '*': 'docs/2026/guide.pdf' });
  });

  it('returns null when route does not match', () => {
    const router = new Router();
    router.add('GET', '/a/b', () => {});
    assert.equal(router.match('GET', '/a'), null);
    assert.equal(router.match('GET', '/a/b/c'), null);
  });
});
