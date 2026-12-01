function normalizePath(path) {
  if (!path || path === '/') return '/';
  const cleaned = path.startsWith('/') ? path : `/${path}`;
  return cleaned.length > 1 && cleaned.endsWith('/') ? cleaned.slice(0, -1) : cleaned;
}

function splitSegments(path) {
  const normalized = normalizePath(path);
  return normalized === '/' ? [] : normalized.slice(1).split('/');
}

/**
 * Lightweight segment-based HTTP router supporting static, :param, and * wildcard routes.
 */
export class Router {
  constructor() {
    /** @type {Array<{ method: string, path: string, segments: string[], handler: Function }>} */
    this.routes = [];
  }

  /**
   * Register a route.
   * @param {string} method
   * @param {string} path
   * @param {Function} handler
   */
  add(method, path, handler) {
    const normalized = normalizePath(path);
    this.routes.push({
      method: method.toUpperCase(),
      path: normalized,
      segments: splitSegments(normalized),
      handler
    });
  }

  /**
   * Match an incoming method + pathname against registered routes.
   * @param {string} method
   * @param {string} pathname
   * @returns {{ handler: Function, params: Record<string, string> } | null}
   */
  match(method, pathname) {
    const upperMethod = method.toUpperCase();
    const reqSegments = splitSegments(pathname);

    for (const route of this.routes) {
      if (route.method !== 'ALL' && route.method !== upperMethod) continue;

      const params = matchSegments(route.segments, reqSegments);
      if (params !== null) {
        return { handler: route.handler, params };
      }
    }

    return null;
  }
}

function matchSegments(routeSegs, reqSegs) {
  const params = {};

  for (let i = 0; i < routeSegs.length; i++) {
    const seg = routeSegs[i];

    if (seg === '*') {
      params['*'] = reqSegs.slice(i).map(safeDecode).join('/');
      return params;
    }

    if (i >= reqSegs.length) return null;

    if (seg.startsWith(':')) {
      params[seg.slice(1)] = safeDecode(reqSegs[i]);
    } else if (seg !== reqSegs[i]) {
      return null;
    }
  }

  return routeSegs.length === reqSegs.length ? params : null;
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
