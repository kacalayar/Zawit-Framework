# Integrating npm Packages

Zawit is standard ESM JavaScript, so any npm package works out of the box.

## 1. Using Express / Connect Middlewares (`adaptExpress`)

Many popular npm packages (`helmet`, `cors`, `morgan`, `express-rate-limit`) use the `(req, res, next)` signature. Wrap them with `adaptExpress`:

```js
import { Zawit, adaptExpress } from 'zawit';
import helmet from 'helmet';

const app = new Zawit();
app.use(adaptExpress(helmet()));
```

## 2. Schema Validation (e.g. `zod`)

Write a 5-line reusable validation middleware:

```js
import { z } from 'zod';

const validate = (schema) => async (ctx, next) => {
  const parsed = schema.safeParse(await ctx.body());
  if (!parsed.success) {
    return ctx.json({ error: 'Validation failed', issues: parsed.error.issues }, 400);
  }
  ctx.state.input = parsed.data;
  await next();
};

const UserSchema = z.object({ email: z.string().email() });
app.post('/users', async (ctx) => {
  // run validation or use route-level middleware
});
```

## 3. Databases (`prisma`, `drizzle-orm`, `pg`)

Attach your database client via `ctx.state` in a lightweight middleware:

```js
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

app.use(async (ctx, next) => {
  ctx.state.db = prisma;
  await next();
});

app.get('/posts', async (ctx) => {
  const posts = await ctx.state.db.post.findMany();
  return ctx.json(posts);
});
```
