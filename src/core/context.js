import { renderDocument } from '../seo/index.js';

const DEFAULT_MAX_BODY_BYTES = 1024 * 1024; // 1MB
const UNSAFE_REDIRECT_SCHEME = /^\s*(javascript|data|vbscript):/i;

/**
 * HTTP-aware error for clean client-safe status responses.
 */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.expose = true;
  }
}

/**
 * Request/Response context passed to every route handler and middleware.
 */
export class Context {
  /**
   * @param {Request} request
   * @param {{ maxBodyBytes?: number, rawReq?: any, rawRes?: any }} [options]
   */
  constructor(request, options = {}) {
    this.req = request;
    this.url = new URL(request.url);
    this.method = request.method.toUpperCase();
    this.path = this.url.pathname;
    this.params = {};
    this.state = {};
    this.res = null;

    this._status = 200;
    this._headers = new Headers();
    this._maxBodyBytes = options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;
    this._bodyText = undefined;
    this._rawReq = options.rawReq ?? null;
    this._rawRes = options.rawRes ?? null;
  }

  /**
   * Parsed URL query parameters as a plain object.
   * @returns {Record<string, string>}
   */
  get query() {
    return Object.fromEntries(this.url.searchParams.entries());
  }

  /**
   * Read a request header (case-insensitive).
   * @param {string} name
   * @returns {string | null}
   */
  header(name) {
    return this.req.headers.get(name);
  }

  /**
   * Set the response HTTP status code (chainable).
   * @param {number} code
   * @returns {this}
   */
  status(code) {
    this._status = code;
    return this;
  }

  /**
   * Set a response header (chainable).
   * @param {string} name
   * @param {string} value
   * @returns {this}
   */
  set(name, value) {
    this._headers.set(name, value);
    return this;
  }

  /**
   * Read request body as UTF-8 text with size limit enforcement.
   * @returns {Promise<string>}
   */
  async textBody() {
    if (this._bodyText !== undefined) return this._bodyText;
    const buf = await this.req.arrayBuffer();
    if (buf.byteLength > this._maxBodyBytes) {
      throw new HttpError(413, 'Payload Too Large');
    }
    this._bodyText = new TextDecoder().decode(buf);
    return this._bodyText;
  }

  /**
   * Parse request body as JSON. Rejects malformed JSON with 400 Bad Request.
   * @returns {Promise<any>}
   */
  async body() {
    const raw = await this.textBody();
    if (!raw.trim()) return {};
    try {
      return JSON.parse(raw);
    } catch {
      throw new HttpError(400, 'Invalid JSON body');
    }
  }

  /**
   * Send a JSON response.
   * @param {unknown} data
   * @param {number} [status]
   * @returns {Response}
   */
  json(data, status = this._status) {
    this._headers.set('Content-Type', 'application/json; charset=utf-8');
    this.res = new Response(JSON.stringify(data), {
      status,
      headers: this._headers
    });
    return this.res;
  }

  /**
   * Send a plain text response.
   * @param {string} text
   * @param {number} [status]
   * @returns {Response}
   */
  text(text, status = this._status) {
    if (!this._headers.has('Content-Type')) {
      this._headers.set('Content-Type', 'text/plain; charset=utf-8');
    }
    this.res = new Response(String(text), {
      status,
      headers: this._headers
    });
    return this.res;
  }

  /**
   * Send an HTML response, optionally wrapping in an SEO-ready HTML5 document.
   * @param {string} html
   * @param {number | { status?: number, seo?: object, lang?: string, headExtra?: string }} [statusOrOptions]
   * @returns {Response}
   */
  html(html, statusOrOptions = this._status) {
    let status = this._status;
    let output = String(html);

    if (typeof statusOrOptions === 'number') {
      status = statusOrOptions;
    } else if (statusOrOptions && typeof statusOrOptions === 'object') {
      status = statusOrOptions.status ?? this._status;
      if (statusOrOptions.seo) {
        output = renderDocument({
          seo: statusOrOptions.seo,
          body: output,
          lang: statusOrOptions.lang,
          headExtra: statusOrOptions.headExtra
        });
      }
    }

    this._headers.set('Content-Type', 'text/html; charset=utf-8');
    this.res = new Response(output, {
      status,
      headers: this._headers
    });
    return this.res;
  }

  /**
   * Redirect safely, rejecting CRLF injection and dangerous URI schemes.
   * @param {string} url
   * @param {number} [status]
   * @returns {Response}
   */
  redirect(url, status = 302) {
    const target = String(url);
    if (/[\r\n]/.test(target) || UNSAFE_REDIRECT_SCHEME.test(target)) {
      throw new HttpError(400, 'Invalid redirect URL');
    }
    this._headers.set('Location', target);
    this.res = new Response(null, { status, headers: this._headers });
    return this.res;
  }
}
