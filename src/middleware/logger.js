/**
 * Minimal request logger middleware.
 * @returns {(ctx: import('../core/context.js').Context, next: () => Promise<void>) => Promise<void>}
 */
export function logger() {
  return async (ctx, next) => {
    const start = performance.now();
    await next();
    const ms = (performance.now() - start).toFixed(1);
    const status = ctx.res?.status ?? 404;
    console.log(`${ctx.method} ${ctx.path} -> ${status} (${ms}ms)`);
  };
}
