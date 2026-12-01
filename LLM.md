# LLM.md — Guide for AI Agents & Contributors

This file gives coding agents and human contributors a fast, accurate map of **Zawit** (`zawit`), its design rules, security invariants, and development workflow.

## 1. Core Principles

- **Zero Runtime & Test Dependencies**: Never add packages to `dependencies` or `devDependencies` in `package.json`. Use Node.js built-ins (`node:http`, `node:fs/promises`, `node:path`, `node:test`, `node:assert/strict`).
- **Pure ESM (`"type": "module"`)**: Target `Node.js >= 18.11.0`. All internal imports must include `.js` file extensions.
- **Minimal & Modular (Ponytail Style)**: Keep each module small and single-purpose. Avoid unnecessary abstractions or boilerplate.
- **Keep Type Declarations Synced**: Any public API change in `src/` must be reflected in `types/index.d.ts` and `package.json` `"exports"`.

## 2. Modular Architecture

```text
bin/zawit.js                 # Thin CLI binary entry
src/
├── index.js                 # Public barrel exports
├── core/
│   ├── app.js               # Zawit class (.get/.post/.use/.group/.routesDir/.fetch/.listen)
│   ├── context.js           # Context wrapper + HttpError (body limit, JSON parse, safe redirect)
│   ├── router.js            # Segment-based router (static, :param, * wildcard)
│   └── compose.js           # Async onion-model middleware composer
├── routing/
│   └── file-router.js       # Next.js-style routes/ scanner ([id].js, [...slug].js)
├── middleware/
│   ├── index.js             # Re-exports built-in middlewares
│   ├── logger.js            # Request/response timing logger
│   ├── cors.js              # Hardened CORS middleware
│   ├── static.js            # Hardened static file server
│   └── security-headers.js  # Security response headers
├── seo/
│   └── index.js             # renderHead, renderDocument, sitemap, robotsTxt, escapeHtml
├── adapters/
│   ├── node.js              # Node http.IncomingMessage/ServerResponse <-> Web Request/Response
│   └── express.js           # adaptExpress() for Express/Connect (req, res, next) npm packages
└── cli/
    ├── index.js             # CLI dispatcher (create, dev, start)
    ├── commands/            # create.js, dev.js, start.js
    └── templates/starter.js # Starter template for `zawit create`
types/index.d.ts             # TypeScript declarations
tests/                       # node:test suites
```

## 3. Security Invariants (Never Break These)

1. **No Stack Trace Leaks**: Default `_errorHandler` in `src/core/app.js` only exposes `err.message` for `HttpError` (`err.expose === true`). Unknown errors must return `500 Internal Server Error` with no stack or file paths.
2. **CORS (`src/middleware/cors.js`)**: Never allow `origin: '*'` combined with `credentials: true`. Never reflect `Origin: null` by default.
3. **Static Files (`src/middleware/static.js`)**: Always decode URI safely, reject `\0` null bytes, enforce `path.resolve` + `path.sep` boundary checks, and block dotfiles (`.env`, `.git`) by default.
4. **Redirects (`src/core/context.js`)**: Reject CRLF (`\r`, `\n`) and dangerous schemes (`javascript:`, `data:`, `vbscript:`).
5. **SEO / JSON-LD (`src/seo/index.js`)**: Always HTML-escape meta values and escape `<` as `\u003c` inside JSON-LD `<script>` tags.
6. **Security Headers (`src/middleware/security-headers.js`)**: Set headers on `ctx._headers` *before* `await next()` so error responses also inherit them.

## 4. Development & Contribution Workflow

1. Run the full test suite before and after every change:
   ```bash
   npm test
   ```
2. Add tests in `tests/*.test.js` for any new feature, parser, middleware, or bug fix.
3. Keep `README.md`, `docs/`, and `types/index.d.ts` updated if public behavior changes.
4. Submit focused Pull Requests with passing `npm test` output.
