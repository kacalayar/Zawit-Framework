/**
 * Generate starter project files for `zawit create <name>`.
 * @param {string} projectName
 * @returns {Record<string, string>}
 */
export function getStarterFiles(projectName) {
  return {
    'package.json': JSON.stringify(
      {
        name: projectName,
        version: '0.1.0',
        private: true,
        type: 'module',
        scripts: {
          dev: 'zawit dev',
          start: 'zawit start'
        },
        dependencies: {
          zawit: '^0.1.0'
        }
      },
      null,
      2
    ) + '\n',

    '.gitignore': `node_modules/\n.env\n.env.*\n*.log\n`,

    'README.md': `# ${projectName}

Built with **Zawit** — zero-dependency, security-hardened & SEO-ready JavaScript framework.

## Getting Started

\`\`\`bash
npm install
npm run dev
\`\`\`

Open http://localhost:3000
`,

    'server.js': `import { Zawit, logger, securityHeaders, sitemap, robotsTxt } from 'zawit';

const app = new Zawit();

app.use(logger());
app.use(securityHeaders());

// Auto-load Next.js-style routes from ./routes
await app.routesDir('./routes');

// Built-in SEO endpoints
app.get('/robots.txt', (ctx) =>
  ctx.text(robotsTxt({ allow: ['/'], sitemap: 'http://localhost:3000/sitemap.xml' }))
);

app.get('/sitemap.xml', (ctx) =>
  ctx
    .set('Content-Type', 'application/xml; charset=utf-8')
    .text(sitemap([{ url: 'http://localhost:3000/', changefreq: 'weekly', priority: 1.0 }]))
);

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(\`Zawit server running at http://localhost:\${port}\`);
});
`,

    'routes/index.js': `export function GET(ctx) {
  return ctx.html(
    \`<main style="font-family:system-ui,sans-serif;max-width:640px;margin:4rem auto;padding:0 1rem">
      <h1>Welcome to ${projectName}</h1>
      <p>Powered by <strong>Zawit</strong> — pure JS, zero dependencies, SEO-ready.</p>
      <p>Try <a href="/api/hello">/api/hello</a> or <a href="/sitemap.xml">/sitemap.xml</a>.</p>
    </main>\`,
    {
      seo: {
        title: '${projectName} — Powered by Zawit',
        description: 'Fast, secure, and SEO-ready web app built with Zawit.',
        canonical: 'http://localhost:3000/'
      }
    }
  );
}
`,

    'routes/api/hello.js': `export function GET(ctx) {
  const name = ctx.query.name || 'World';
  return ctx.json({ message: \`Hello, \${name}!\`, framework: 'zawit' });
}

export async function POST(ctx) {
  const data = await ctx.body();
  return ctx.json({ received: data }, 201);
}
`
  };
}
