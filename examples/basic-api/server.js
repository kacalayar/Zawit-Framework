import { Zawit, logger, securityHeaders, cors } from '../../src/index.js';

const app = new Zawit();
const items = [{ id: '1', name: 'Zawit Core' }];

app.use(logger());
app.use(securityHeaders());
app.use(cors({ origin: '*' }));

app.group('/api/items', (api) => {
  api.get('/', (ctx) => ctx.json({ items }));

  api.get('/:id', (ctx) => {
    const item = items.find((i) => i.id === ctx.params.id);
    if (!item) return ctx.json({ error: 'Item not found' }, 404);
    return ctx.json({ item });
  });

  api.post('/', async (ctx) => {
    const body = await ctx.body();
    if (!body?.name) return ctx.json({ error: 'name is required' }, 400);
    const created = { id: String(items.length + 1), name: String(body.name) };
    items.push(created);
    return ctx.json({ item: created }, 201);
  });
});

app.listen(3000, () => {
  console.log('Basic API example running at http://localhost:3000');
});
