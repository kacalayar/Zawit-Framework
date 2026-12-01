import { Router } from './router.js';
import { Context, HttpError } from './context.js';
import { compose } from './compose.js';
import { createNodeServer } from '../adapters/node.js';
import { loadFileRoutes } from '../routing/file-router.js';

/**
 * Zawit Web & API Framework.
 */
export class Zawit {
  /**
   * @param {{ maxBodyBytes?: number }} [options]
   */
  constructor(options = {}) {
    this.router = new Router();
    /** @type {Array<{ prefix: string | null, fn: Function }>} */
    this.middlewares = [];
    this.options = options;

    this._notFoundHandler = (ctx) => ctx.json({ error: 'Not Found' }, 404);
    this._errorHandler = (err, ctx) => {
      if (err instanceof HttpError && err.expose) {
        return ctx.json({ error: err.message }, err.status);
      }
      return ctx.json({ error: 'Internal Server Error' }, 500);
    };
  }

  /**
   * Register middleware globally or scoped to a path prefix.
   * @param {string | Function} pathOrFn
   * @param {Function} [fn]
   * @returns {this}
   */
  use(pathOrFn, fn) {
    if (typeof pathOrFn === 'function') {
      this.middlewares.push({ prefix: null, fn: pathOrFn });
    } else if (typeof pathOrFn === 'string' && typeof fn === 'function') {
      const prefix = pathOrFn.endsWith('/') && pathOrFn.length > 1 ? pathOrFn.slice(0, -1) : pathOrFn;
      this.middlewares.push({ prefix, fn });
    }
    return this;
  }

  /**
   * Register a route for a given HTTP method.
   * @param {string} method
   * @param {string} path
   * @param {Function} handler
   * @returns {this}
   */
  on(method, path, handler) {
    this.router.add(method, path, handler);
    return this;
  }

  get(path, handler) { return this.on('GET', path, handler); }
  post(path, handler) { return this.on('POST', path, handler); }
  put(path, handler) { return this.on('PUT', path, handler); }
  patch(path, handler) { return this.on('PATCH', path, handler); }
  delete(path, handler) { return this.on('DELETE', path, handler); }
  options(path, handler) { return this.on('OPTIONS', path, handler); }
  all(path, handler) { return this.on('ALL', path, handler); }

  /**
   * Group routes under a shared path prefix.
   * @param {string} prefix
   * @param {(group: object) => void} callback
   * @returns {this}
   */
  group(prefix, callback) {
    const cleanPrefix = prefix.endsWith('/') && prefix.length > 1 ? prefix.slice(0, -1) : prefix;
    const join = (p) => (p === '/' ? cleanPrefix : `${cleanPrefix}${p.startsWith('/') ? p : `/${p}`}`);

    const scoped = {
      on: (m, p, h) => this.on(m, join(p), h),
      get: (p, h) => this.get(join(p), h),
      post: (p, h) => this.post(join(p), h),
      put: (p, h) => this.put(join(p), h),
      patch: (p, h) => this.patch(join(p), h),
      delete: (p, h) => this.delete(join(p), h),
      all: (p, h) => this.all(join(p), h),
      use: (fn) => this.use(cleanPrefix, fn)
    };

    callback(scoped);
    return this;
  }

  /**
   * Auto-register Next.js-style file-based routes from a directory.
   * @param {string} dir
   * @returns {Promise<this>}
   */
  async routesDir(dir) {
    await loadFileRoutes(this, dir);
    return this;
  }

  /**
   * Customize 404 Not Found handler.
   * @param {(ctx: Context) => Response | Promise<Response>} handler
   * @returns {this}
   */
  notFound(handler) {
    this._notFoundHandler = handler;
    return this;
  }

  /**
   * Customize error handler.
   * @param {(err: Error, ctx: Context) => Response | Promise<Response>} handler
   * @returns {this}
   */
  onError(handler) {
    this._errorHandler = handler;
    return this;
  }

  /**
   * Web-Standard fetch handler: (Request) => Promise<Response>.
   * @param {Request} request
   * @param {{ rawReq?: any, rawRes?: any }} [meta]
   * @returns {Promise<Response>}
   */
  async fetch(request, meta = {}) {
    const ctx = new Context(request, {
      maxBodyBytes: this.options.maxBodyBytes,
      rawReq: meta.rawReq,
      rawRes: meta.rawRes
    });

    const activeMiddlewares = this.middlewares
      .filter((m) => !m.prefix || ctx.path === m.prefix || ctx.path.startsWith(`${m.prefix}/`))
      .map((m) => m.fn);

    const runPipeline = compose(activeMiddlewares);

    try {
      await runPipeline(ctx, async () => {
        const matched = this.router.match(ctx.method, ctx.path);
        if (!matched) {
          const nf = await this._notFoundHandler(ctx);
          if (nf instanceof Response) ctx.res = nf;
          return;
        }

        ctx.params = matched.params;
        const result = await matched.handler(ctx);
        if (result instanceof Response) {
          ctx.res = result;
        } else if (!ctx.res && result !== undefined) {
          if (typeof result === 'string') ctx.text(result);
          else ctx.json(result);
        }
      });

      return ctx.res ?? (await this._notFoundHandler(ctx));
    } catch (err) {
      const handled = await this._errorHandler(err, ctx);
      return handled instanceof Response ? handled : ctx.json({ error: 'Internal Server Error' }, 500);
    }
  }

  /**
   * Start a Node.js HTTP server.
   * @param {number} [port=3000]
   * @param {string | (() => void)} [hostOrCallback]
   * @param {() => void} [callback]
   * @returns {import('node:http').Server}
   */
  listen(port = 3000, hostOrCallback, callback) {
    const host = typeof hostOrCallback === 'string' ? hostOrCallback : undefined;
    const cb = typeof hostOrCallback === 'function' ? hostOrCallback : callback;
    const server = createNodeServer(this);
    server.listen(port, host, cb);
    return server;
  }
}
