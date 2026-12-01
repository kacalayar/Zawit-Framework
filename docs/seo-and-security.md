# SEO & Security

## Built-in SEO (`zawit/seo`)

### 1. SEO-Ready HTML Responses

Pass `{ seo }` to `ctx.html()` to automatically wrap your markup in a semantic HTML5 document with escaped `<title>`, meta description, canonical link, Open Graph, Twitter Cards, and XSS-safe JSON-LD:

```js
app.get('/blog/hello-world', (ctx) =>
  ctx.html('<article><h1>Hello World</h1></article>', {
    lang: 'en',
    seo: {
      title: 'Hello World — My Blog',
      description: 'First post powered by Zawit.',
      canonical: 'https://example.com/blog/hello-world',
      ogImage: 'https://example.com/og/hello.png',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: 'Hello World'
      }
    }
  })
);
```

### 2. `sitemap.xml` & `robots.txt`

```js
import { sitemap, robotsTxt } from 'zawit/seo';

app.get('/robots.txt', (ctx) =>
  ctx.text(robotsTxt({ allow: ['/'], disallow: ['/admin'], sitemap: 'https://example.com/sitemap.xml' }))
);

app.get('/sitemap.xml', (ctx) =>
  ctx
    .set('Content-Type', 'application/xml; charset=utf-8')
    .text(sitemap([{ url: 'https://example.com/', changefreq: 'daily', priority: 1.0 }]))
);
```

---

## Security by Default

- **Safe Error Handling**: Unhandled errors return `{ "error": "Internal Server Error" }` (`500`) without leaking stack traces or internal file paths.
- **Safe Body Parsing**: `ctx.body()` enforces a `1MB` default limit (`413 Payload Too Large`) and returns `400 Invalid JSON body` on malformed JSON.
- **Hardened Static Serving (`serveStatic`)**: Enforces `path.resolve` + `path.sep` boundary checks against path traversal (`../`, `%2e%2e`, `\0`) and blocks dotfiles (`.env`, `.git`) by default.
- **Hardened CORS (`cors`)**: Prevents combining `origin: '*'` with `credentials: true` and rejects `Origin: null` by default.
- **Security Headers (`securityHeaders`)**: Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Cross-Origin-Opener-Policy: same-origin`.
