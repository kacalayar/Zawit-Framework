import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];

/**
 * Convert a relative file path (e.g. "users/[id].js") into a Zawit route path ("/users/:id").
 * @param {string} relPath
 * @returns {string}
 */
export function filePathToRoute(relPath) {
  const withoutExt = relPath.replace(/\.(mjs|js)$/, '');
  const segments = withoutExt.split(path.sep).filter(Boolean);

  if (segments[segments.length - 1] === 'index') {
    segments.pop();
  }

  const mapped = segments.map((seg) => {
    if (seg.startsWith('[...') && seg.endsWith(']')) return '*';
    if (seg.startsWith('[') && seg.endsWith(']')) return `:${seg.slice(1, -1)}`;
    return seg;
  });

  return mapped.length === 0 ? '/' : `/${mapped.join('/')}`;
}

async function scanDir(dir, base = dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await scanDir(fullPath, base)));
    } else if (entry.isFile() && /\.(mjs|js)$/.test(entry.name)) {
      files.push({ fullPath, relPath: path.relative(base, fullPath) });
    }
  }

  return files;
}

/**
 * Load Next.js-style route modules from a directory and register them on a Zawit app.
 * @param {import('../core/app.js').Zawit} app
 * @param {string} dir
 */
export async function loadFileRoutes(app, dir) {
  const absDir = path.resolve(dir);
  const files = await scanDir(absDir);

  // Register static routes before dynamic/wildcard routes
  files.sort((a, b) => routeScore(a.relPath) - routeScore(b.relPath));

  for (const { fullPath, relPath } of files) {
    const routePath = filePathToRoute(relPath);
    const mod = await import(pathToFileURL(fullPath).href);

    let registered = false;
    for (const method of HTTP_METHODS) {
      if (typeof mod[method] === 'function') {
        app.on(method, routePath, mod[method]);
        registered = true;
      }
    }

    if (!registered && typeof mod.default === 'function') {
      app.all(routePath, mod.default);
    }
  }
}

function routeScore(relPath) {
  if (relPath.includes('[...')) return 2;
  if (relPath.includes('[')) return 1;
  return 0;
}
