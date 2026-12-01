import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Zawit, renderHead, sitemap, robotsTxt } from '../src/index.js';

describe('SEO Support', () => {
  it('escapes meta tags and JSON-LD against XSS', () => {
    const head = renderHead({
      title: 'Hello <script>alert(1)</script>',
      description: 'Desc "quoted"',
      canonical: 'https://example.com/',
      jsonLd: { name: '</script><script>alert(1)</script>' }
    });

    assert.match(head, /<title>Hello &lt;script&gt;alert\(1\)&lt;\/script&gt;<\/title>/);
    assert.match(head, /content="Desc &quot;quoted&quot;"/);
    assert.doesNotMatch(head, /<\/script><script>/);
    assert.match(head, /\\u003c\/script>/);
  });

  it('renders SEO-ready HTML via ctx.html(body, { seo })', async () => {
    const app = new Zawit();
    app.get('/', (ctx) =>
      ctx.html('<h1>Home</h1>', {
        seo: { title: 'My Site', description: 'Welcome' }
      })
    );

    const res = await app.fetch(new Request('http://localhost/'));
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /<!doctype html>/i);
    assert.match(html, /<title>My Site<\/title>/);
    assert.match(html, /<meta property="og:title" content="My Site">/);
  });

  it('generates valid sitemap.xml and robots.txt', () => {
    const xml = sitemap([{ url: 'https://example.com/', priority: 1.0 }]);
    assert.match(xml, /<loc>https:\/\/example\.com\/<\/loc>/);
    assert.match(xml, /<priority>1<\/priority>/);

    const robots = robotsTxt({ allow: ['/'], disallow: ['/admin'], sitemap: 'https://example.com/sitemap.xml' });
    assert.match(robots, /User-agent: \*/);
    assert.match(robots, /Disallow: \/admin/);
    assert.match(robots, /Sitemap: https:\/\/example\.com\/sitemap\.xml/);
  });
});
