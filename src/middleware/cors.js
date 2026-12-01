/**
 * Security-hardened CORS middleware.
 * Prevents wildcard '*' + credentials: true and rejects 'null' origin by default.
 *
 * @param {{
 *   origin?: string | string[] | ((origin: string, ctx: any) => boolean),
 *   methods?: string[],
 *   allowedHeaders?: string[],
 *   credentials?: boolean,
 *   maxAge?: number
 * }} [options]
 */
export function cors(options = {}) {
  const {
    origin = '*',
    methods = ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    allowedHeaders = ['Content-Type', 'Authorization'],
    credentials = false,
    maxAge = 86400
  } = options;

  if (origin === '*' && credentials) {
    throw new Error('CORS security error: origin "*" cannot be combined with credentials: true');
  }

  return async (ctx, next) => {
    const reqOrigin = ctx.header('origin');
    const allowedOrigin = resolveOrigin(origin, reqOrigin, ctx);

    if (ctx.method === 'OPTIONS') {
      const headers = new Headers();
      if (allowedOrigin) {
        headers.set('Access-Control-Allow-Origin', allowedOrigin);
        if (allowedOrigin !== '*') headers.set('Vary', 'Origin');
      }
      if (credentials && allowedOrigin && allowedOrigin !== '*') {
        headers.set('Access-Control-Allow-Credentials', 'true');
      }
      headers.set('Access-Control-Allow-Methods', methods.join(', '));
      headers.set('Access-Control-Allow-Headers', allowedHeaders.join(', '));
      headers.set('Access-Control-Max-Age', String(maxAge));
      ctx.res = new Response(null, { status: 204, headers });
      return;
    }

    await next();

    if (ctx.res && allowedOrigin) {
      ctx.res.headers.set('Access-Control-Allow-Origin', allowedOrigin);
      if (allowedOrigin !== '*') ctx.res.headers.set('Vary', 'Origin');
      if (credentials && allowedOrigin !== '*') {
        ctx.res.headers.set('Access-Control-Allow-Credentials', 'true');
      }
    }
  };
}

function resolveOrigin(configOrigin, reqOrigin, ctx) {
  if (configOrigin === '*') return '*';
  if (!reqOrigin || reqOrigin === 'null') return null;

  if (typeof configOrigin === 'string') {
    return reqOrigin === configOrigin ? reqOrigin : null;
  }
  if (Array.isArray(configOrigin)) {
    return configOrigin.includes(reqOrigin) ? reqOrigin : null;
  }
  if (typeof configOrigin === 'function') {
    return configOrigin(reqOrigin, ctx) ? reqOrigin : null;
  }
  return null;
}
