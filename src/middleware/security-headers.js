/**
 * Built-in security headers middleware.
 * @param {{
 *   frameOptions?: 'DENY' | 'SAMEORIGIN' | false,
 *   referrerPolicy?: string,
 *   coop?: string
 * }} [options]
 */
export function securityHeaders(options = {}) {
  const {
    frameOptions = 'DENY',
    referrerPolicy = 'no-referrer',
    coop = 'same-origin'
  } = options;

  return async (ctx, next) => {
    // Apply to ctx._headers before next() so error responses via ctx.json/text inherit them
    ctx.set('X-Content-Type-Options', 'nosniff');
    ctx.set('X-XSS-Protection', '0');
    if (frameOptions) ctx.set('X-Frame-Options', frameOptions);
    if (referrerPolicy) ctx.set('Referrer-Policy', referrerPolicy);
    if (coop) ctx.set('Cross-Origin-Opener-Policy', coop);

    await next();
    if (!ctx.res) return;

    if (!ctx.res.headers.has('X-Content-Type-Options')) ctx.res.headers.set('X-Content-Type-Options', 'nosniff');
    if (!ctx.res.headers.has('X-XSS-Protection')) ctx.res.headers.set('X-XSS-Protection', '0');
    if (frameOptions && !ctx.res.headers.has('X-Frame-Options')) ctx.res.headers.set('X-Frame-Options', frameOptions);
    if (referrerPolicy && !ctx.res.headers.has('Referrer-Policy')) ctx.res.headers.set('Referrer-Policy', referrerPolicy);
    if (coop && !ctx.res.headers.has('Cross-Origin-Opener-Policy')) ctx.res.headers.set('Cross-Origin-Opener-Policy', coop);
  };
}
