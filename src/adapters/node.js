import http from 'node:http';
import { Readable } from 'node:stream';

/**
 * Convert a Node.js IncomingMessage into a Web Standard Request.
 * @param {http.IncomingMessage} req
 * @returns {Request}
 */
export function toWebRequest(req) {
  const proto = req.socket?.encrypted ? 'https' : 'http';
  const host = req.headers.host || 'localhost';
  const url = new URL(req.url || '/', `${proto}://${host}`);

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v);
    } else {
      headers.set(key, value);
    }
  }

  const method = (req.method || 'GET').toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';

  /** @type {RequestInit} */
  const init = {
    method,
    headers
  };

  if (hasBody) {
    init.body = Readable.toWeb(req);
    // @ts-ignore - required by Node fetch Request for streaming bodies
    init.duplex = 'half';
  }

  return new Request(url, init);
}

/**
 * Write a Web Standard Response back to a Node.js ServerResponse.
 * @param {Response} response
 * @param {http.ServerResponse} res
 */
export async function sendNodeResponse(response, res) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });

  if (!response.body) {
    res.end();
    return;
  }

  const buf = Buffer.from(await response.arrayBuffer());
  res.end(buf);
}

/**
 * Create a Node.js http.Server bound to a Zawit app.
 * @param {import('../core/app.js').Zawit} app
 * @returns {http.Server}
 */
export function createNodeServer(app) {
  return http.createServer(async (req, res) => {
    try {
      const webReq = toWebRequest(req);
      const webRes = await app.fetch(webReq, { rawReq: req, rawRes: res });
      await sendNodeResponse(webRes, res);
    } catch {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Internal Server Error' }));
      }
    }
  });
}
