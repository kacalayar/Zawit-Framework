import { Zawit, adaptExpress } from '../../src/index.js';

const app = new Zawit();

// Example third-party Express/Connect style middleware: (req, res, next)
function expressPoweredBy(req, res, next) {
  res.setHeader('X-Powered-By', 'Zawit + Express Adapter');
  next();
}

app.use(adaptExpress(expressPoweredBy));

app.get('/', (ctx) => ctx.json({ ok: true, adapter: 'express' }));

app.listen(3001, () => {
  console.log('Express adapter example running at http://localhost:3001');
});
