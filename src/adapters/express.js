/**
 * Adapt a classic Express/Connect `(req, res, next)` npm middleware to Zawit.
 * Works both under Node HTTP (`app.listen`) and Web Standard (`app.fetch`).
 *
 * @param {(req: any, res: any, next: (err?: any) => void) => void} middleware
 * @returns {(ctx: import('../core/context.js').Context, next: () => Promise<void>) => Promise<void>}
 */
export function adaptExpress(middleware) {
  return async (ctx, next) => {
    const reqHeaders = Object.fromEntries(ctx.req.headers.entries());
    const req = {
      method: ctx.method,
      url: ctx.url.pathname + ctx.url.search,
      originalUrl: ctx.url.pathname + ctx.url.search,
      path: ctx.path,
      query: ctx.query,
      params: ctx.params,
      headers: reqHeaders,
      get(name) {
        return ctx.header(name) ?? undefined;
      }
    };

    const resHeaders = new Headers();
    let ended = false;
    let statusCode = 200;
    let endedBody = null;

    const res = {
      get statusCode() {
        return statusCode;
      },
      set statusCode(code) {
        statusCode = code;
      },
      status(code) {
        statusCode = code;
        return res;
      },
      setHeader(name, value) {
        resHeaders.set(name, String(value));
      },
      getHeader(name) {
        return resHeaders.get(name) ?? undefined;
      },
      removeHeader(name) {
        resHeaders.delete(name);
      },
      set(name, value) {
        resHeaders.set(name, String(value));
        return res;
      },
      json(data) {
        resHeaders.set('Content-Type', 'application/json; charset=utf-8');
        ended = true;
        endedBody = JSON.stringify(data);
        return res;
      },
      send(body) {
        if (typeof body === 'object' && body !== null && !(body instanceof Uint8Array)) {
          return res.json(body);
        }
        ended = true;
        endedBody = body ?? '';
        return res;
      },
      end(body) {
        ended = true;
        endedBody = body ?? null;
      }
    };

    await new Promise((resolve, reject) => {
      let settled = false;
      const done = (err) => {
        if (settled) return;
        settled = true;
        if (err) reject(err);
        else resolve(undefined);
      };

      // Intercept res.end / json / send when middleware short-circuits without calling next()
      const origEnd = res.end;
      res.end = (body) => {
        origEnd(body);
        done();
      };
      const origJson = res.json;
      res.json = (data) => {
        origJson(data);
        done();
        return res;
      };
      const origSend = res.send;
      res.send = (body) => {
        origSend(body);
        done();
        return res;
      };

      try {
        middleware(req, res, done);
      } catch (err) {
        done(err);
      }
    });

    if (ended) {
      ctx.res = new Response(endedBody, { status: statusCode, headers: resHeaders });
      return;
    }

    await next();

    if (ctx.res) {
      resHeaders.forEach((value, key) => {
        if (!ctx.res.headers.has(key)) ctx.res.headers.set(key, value);
      });
    }
  };
}
