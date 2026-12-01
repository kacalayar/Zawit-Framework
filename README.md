```text
        __ _.--..--._ __
     .-' _/   _/\_   \_'-.
    |__ /   _/\__/\_   \__|
       |___/\_\__/  \___|
              \__/
              \__/
               \__/
                \__/
             ____\__/____
       . - '             ' -.
      /                      \
~~~~~~~~~~  Z A W I T  ~~~~~~~~~~
```

# 🌴 Zawit

A lightweight, **zero-dependency**, **security-hardened**, and **SEO-ready** JavaScript web & API framework built on Web Standards (`Request` / `Response`) and Node.js.

- **Zero Runtime Dependencies**: Pure modern ESM JavaScript (`Node.js >= 18.11.0`).
- **Next.js-style Setup & File Routing**: `npx zawit create my-app`, `zawit dev` (auto-reload), and optional `routes/` directory (`[id].js`, `[...slug].js`).
- **Seamless npm Integration**: Works natively with any npm package (`zod`, `prisma`, `drizzle-orm`, etc.) plus `adaptExpress()` for Express/Connect middlewares (`helmet`, `cors`, `morgan`).
- **SEO Built-in**: `ctx.html(body, { seo })` with Open Graph, Twitter Cards, canonical URLs, XSS-safe JSON-LD, `sitemap()`, and `robotsTxt()`.
- **Secure by Default**: Safe error responses (no stack trace leaks), strict static path-traversal & dotfile protection, hardened CORS, and `securityHeaders()`.
- **TypeScript IntelliSense**: Ships with `types/index.d.ts` out of the box.

---

## Quick Start (Next.js-style CLI)

```bash
npx zawit create my-app
cd my-app
npm install
npm run dev
```

Or install directly in an existing project:

```bash
npm install zawit
```

### Minimal Example

```js
import { Zawit, logger, securityHeaders } from 'zawit';

const app = new Zawit();

app.use(logger());
app.use(securityHeaders());

app.get('/', (ctx) =>
  ctx.html('<h1>Hello Zawit</h1>', {
    seo: {
      title: 'Home — My App',
      description: 'Fast, secure, and SEO-ready app built with Zawit.',
      canonical: 'https://example.com/'
    }
  })
);

app.get('/api/users/:id', (ctx) => {
  return ctx.json({ id: ctx.params.id, filter: ctx.query.filter ?? null });
});

app.listen(3000, () => console.log('Listening on http://localhost:3000'));
```

---

## Modular Architecture

Zawit exposes modular subpath imports so you only load what you need:

| Import Path | Contents |
|---|---|
| `zawit` | Full framework (`Zawit`, `Context`, `Router`, middlewares, SEO, adapters) |
| `zawit/router` | Standalone `Router` |
| `zawit/middleware` | `logger`, `cors`, `serveStatic`, `securityHeaders` |
| `zawit/seo` | `renderHead`, `renderDocument`, `sitemap`, `robotsTxt`, `escapeHtml` |
| `zawit/adapters/express` | `adaptExpress` for Express/Connect npm middlewares |
| `zawit/adapters/node` | `createNodeServer`, `toWebRequest`, `sendNodeResponse` |

---

## Documentation

- [Getting Started](docs/getting-started.md) — CLI setup, routes, request/response context
- [Routing & Middleware](docs/routing-and-middleware.md) — Programmatic routes, groups, file-based `routes/`, onion middleware
- [Integrating npm Packages](docs/npm-integration.md) — Using `zod`, `prisma`, `drizzle-orm`, and Express middlewares via `adaptExpress()`
- [SEO & Security](docs/seo-and-security.md) — Meta tags, JSON-LD, sitemaps, CORS, static serving, and error handling
- [LLM & Contributor Architecture Guide](LLM.md) — Map for AI coding agents and contributors

## Examples

- [examples/basic-api/server.js](examples/basic-api/server.js) — In-memory REST API with route groups & validation
- [examples/express-adapter/server.js](examples/express-adapter/server.js) — Running Express-style `(req, res, next)` middleware inside Zawit

## Running Tests

```bash
npm test
```

## License

[MIT](LICENSE)
