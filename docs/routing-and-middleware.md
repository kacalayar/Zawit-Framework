# Routing & Middleware

## Programmatic Routing

```js
app.get('/users', (ctx) => ctx.json({ users: [] }));
app.get('/users/:id', (ctx) => ctx.json({ id: ctx.params.id }));
app.get('/files/*', (ctx) => ctx.text(ctx.params['*']));
```

### Route Groups

```js
app.group('/api/v1', (api) => {
  api.use(async (ctx, next) => {
    ctx.state.apiVersion = 'v1';
    await next();
  });

  api.get('/status', (ctx) => ctx.json({ ok: true, version: ctx.state.apiVersion }));
});
```

## File-Based Routing (Next.js-style)

Call `await app.routesDir('./routes')`:

| File Path | Route |
|---|---|
| `routes/index.js` | `/` |
| `routes/about.js` | `/about` |
| `routes/users/[id].js` | `/users/:id` |
| `routes/docs/[...slug].js` | `/docs/*` |

Export named HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) or `default`:

```js
// routes/users/[id].js
export function GET(ctx) {
  return ctx.json({ userId: ctx.params.id });
}
```

## Middleware Pipeline (Onion Model)

```js
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  ctx.res?.headers.set('X-Response-Time', `${Date.now() - start}ms`);
});
```
