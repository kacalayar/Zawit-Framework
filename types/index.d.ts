import type { Server } from 'node:http';

export interface SeoOptions {
  title?: string;
  description?: string;
  canonical?: string;
  robots?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogType?: string;
  ogImage?: string;
  ogUrl?: string;
  twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player';
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

export interface HtmlOptions {
  status?: number;
  seo?: SeoOptions;
  lang?: string;
  headExtra?: string;
}

export class HttpError extends Error {
  status: number;
  expose: boolean;
  constructor(status: number, message: string);
}

export class Context {
  req: Request;
  url: URL;
  method: string;
  path: string;
  params: Record<string, string>;
  state: Record<string, any>;
  res: Response | null;
  readonly query: Record<string, string>;

  header(name: string): string | null;
  status(code: number): this;
  set(name: string, value: string): this;
  textBody(): Promise<string>;
  body<T = any>(): Promise<T>;
  json(data: unknown, status?: number): Response;
  text(text: string, status?: number): Response;
  html(html: string, statusOrOptions?: number | HtmlOptions): Response;
  redirect(url: string, status?: number): Response;
}

export type Handler = (ctx: Context) => Response | unknown | Promise<Response | unknown>;
export type Middleware = (ctx: Context, next: () => Promise<void>) => Promise<void> | void;
export type ErrorHandler = (err: Error, ctx: Context) => Response | Promise<Response>;

export interface RouteGroup {
  on(method: string, path: string, handler: Handler): Zawit;
  get(path: string, handler: Handler): Zawit;
  post(path: string, handler: Handler): Zawit;
  put(path: string, handler: Handler): Zawit;
  patch(path: string, handler: Handler): Zawit;
  delete(path: string, handler: Handler): Zawit;
  all(path: string, handler: Handler): Zawit;
  use(fn: Middleware): Zawit;
}

export class Zawit {
  constructor(options?: { maxBodyBytes?: number });
  use(fn: Middleware): this;
  use(path: string, fn: Middleware): this;
  on(method: string, path: string, handler: Handler): this;
  get(path: string, handler: Handler): this;
  post(path: string, handler: Handler): this;
  put(path: string, handler: Handler): this;
  patch(path: string, handler: Handler): this;
  delete(path: string, handler: Handler): this;
  options(path: string, handler: Handler): this;
  all(path: string, handler: Handler): this;
  group(prefix: string, callback: (group: RouteGroup) => void): this;
  routesDir(dir: string): Promise<this>;
  notFound(handler: Handler): this;
  onError(handler: ErrorHandler): this;
  fetch(request: Request): Promise<Response>;
  listen(port?: number, hostOrCallback?: string | (() => void), callback?: () => void): Server;
}

export class Router {
  add(method: string, path: string, handler: Handler): void;
  match(method: string, pathname: string): { handler: Handler; params: Record<string, string> } | null;
}

export function compose(middlewares: Middleware[]): (ctx: Context, finalHandler?: () => Promise<any>) => Promise<any>;
export function loadFileRoutes(app: Zawit, dir: string): Promise<void>;
export function filePathToRoute(relPath: string): string;

export function logger(): Middleware;
export function cors(options?: {
  origin?: string | string[] | ((origin: string, ctx: Context) => boolean);
  methods?: string[];
  allowedHeaders?: string[];
  credentials?: boolean;
  maxAge?: number;
}): Middleware;
export function serveStatic(rootDir: string, options?: { prefix?: string; allowDotfiles?: boolean }): Middleware;
export function securityHeaders(options?: {
  frameOptions?: 'DENY' | 'SAMEORIGIN' | false;
  referrerPolicy?: string;
  coop?: string;
}): Middleware;

export function adaptExpress(middleware: (req: any, res: any, next: (err?: any) => void) => void): Middleware;
export function createNodeServer(app: Zawit): Server;

export function escapeHtml(value: unknown): string;
export function renderHead(seo?: SeoOptions): string;
export function renderDocument(options: { seo?: SeoOptions; body: string; lang?: string; headExtra?: string }): string;
export function sitemap(entries?: Array<string | { url: string; lastmod?: string; changefreq?: string; priority?: number }>): string;
export function robotsTxt(options?: { userAgent?: string; allow?: string[]; disallow?: string[]; sitemap?: string | string[] }): string;
