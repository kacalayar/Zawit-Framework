import fs from 'node:fs/promises';
import path from 'node:path';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

/**
 * Serve static files safely with path-traversal and dotfile protection.
 * @param {string} rootDir
 * @param {{ prefix?: string, allowDotfiles?: boolean }} [options]
 */
export function serveStatic(rootDir, options = {}) {
  const resolvedRoot = path.resolve(rootDir);
  const { prefix = '', allowDotfiles = false } = options;

  return async (ctx, next) => {
    if (ctx.method !== 'GET' && ctx.method !== 'HEAD') return next();
    if (prefix && !ctx.path.startsWith(prefix)) return next();

    const rawSubPath = prefix ? ctx.path.slice(prefix.length) : ctx.path;
    if (rawSubPath.includes('\0')) return ctx.text('Bad Request', 400);

    let decoded;
    try {
      decoded = decodeURIComponent(rawSubPath);
    } catch {
      return ctx.text('Bad Request', 400);
    }

    if (decoded.includes('\0')) return ctx.text('Bad Request', 400);

    const relativePath = decoded.replace(/^\/+/, '') || 'index.html';
    const segments = relativePath.split(/[\\/]/);

    if (!allowDotfiles && segments.some((s) => s.startsWith('.'))) {
      return ctx.text('Forbidden', 403);
    }

    const targetPath = path.resolve(resolvedRoot, relativePath);
    if (targetPath !== resolvedRoot && !targetPath.startsWith(resolvedRoot + path.sep)) {
      return ctx.text('Forbidden', 403);
    }

    try {
      const stat = await fs.stat(targetPath);
      const filePath = stat.isDirectory() ? path.join(targetPath, 'index.html') : targetPath;
      const data = await fs.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      ctx.res = new Response(ctx.method === 'HEAD' ? null : data, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(data.byteLength)
        }
      });
    } catch {
      return next();
    }
  };
}
