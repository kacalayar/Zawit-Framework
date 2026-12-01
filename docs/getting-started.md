# Getting Started

## Requirements

- **Node.js `>= 18.11.0`** (uses native ESM, `Request`/`Response`, `node --watch`, and `node:test`).

## 1. Create a Project

```bash
npx zawit create my-app
cd my-app
npm install
npm run dev
```

This generates:

```text
my-app/
├── package.json
├── server.js
└── routes/
    ├── index.js        # GET /
    └── api/
        └── hello.js    # GET, POST /api/hello
```

## 2. CLI Commands

- `zawit create <dir>` — Scaffold a new project.
- `zawit dev [entry]` — Run with Node's native `--watch` auto-reload (defaults to `server.js` or `src/index.js`).
- `zawit start [entry]` — Run in production mode.

## 3. Working with Context (`ctx`)

Every handler receives a `Context` (`ctx`) object:

```js
app.post('/items', async (ctx) => {
  const payload = await ctx.body(); // Safely parses JSON (400 on invalid JSON, 413 if > 1MB)
  return ctx.json({ created: payload }, 201);
});
```

### Common Helpers

- `ctx.params` — Route parameters (`/users/:id` -> `ctx.params.id`)
- `ctx.query` — Query string object (`?page=2` -> `ctx.query.page`)
- `ctx.header(name)` — Read request header
- `await ctx.body()` — Parse JSON body safely
- `ctx.status(code).json(data)` — Send JSON response
- `ctx.text(str)` — Send plain text response
- `ctx.html(html, { seo })` — Send HTML (optionally wrapped with SEO tags)
- `ctx.redirect(url)` — Safe HTTP redirect
