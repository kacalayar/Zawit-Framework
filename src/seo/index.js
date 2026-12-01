const HTML_ESCAPE = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

/**
 * Escape HTML special characters to prevent XSS in meta tags and titles.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE[ch]);
}

/**
 * Serialize JSON-LD safely for inline <script type="application/ld+json">.
 * Escaping '<' prevents '</script>' breakout XSS.
 * @param {object} data
 * @returns {string}
 */
function safeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * Render SEO <head> tags: title, description, canonical, robots, Open Graph, Twitter, and JSON-LD.
 * @param {object} [seo]
 * @returns {string}
 */
export function renderHead(seo = {}) {
  if (!seo || typeof seo !== 'object') return '';
  const tags = [];

  if (seo.title) tags.push(`<title>${escapeHtml(seo.title)}</title>`);
  if (seo.description) tags.push(`<meta name="description" content="${escapeHtml(seo.description)}">`);
  if (seo.robots) tags.push(`<meta name="robots" content="${escapeHtml(seo.robots)}">`);
  if (seo.canonical) tags.push(`<link rel="canonical" href="${escapeHtml(seo.canonical)}">`);

  const ogTitle = seo.ogTitle ?? seo.title;
  const ogDesc = seo.ogDescription ?? seo.description;
  const ogType = seo.ogType ?? (ogTitle ? 'website' : undefined);
  if (ogTitle) tags.push(`<meta property="og:title" content="${escapeHtml(ogTitle)}">`);
  if (ogDesc) tags.push(`<meta property="og:description" content="${escapeHtml(ogDesc)}">`);
  if (ogType) tags.push(`<meta property="og:type" content="${escapeHtml(ogType)}">`);
  if (seo.ogImage) tags.push(`<meta property="og:image" content="${escapeHtml(seo.ogImage)}">`);
  if (seo.ogUrl ?? seo.canonical) {
    tags.push(`<meta property="og:url" content="${escapeHtml(seo.ogUrl ?? seo.canonical)}">`);
  }

  const twitterCard = seo.twitterCard ?? (seo.ogImage ? 'summary_large_image' : ogTitle ? 'summary' : undefined);
  if (twitterCard) tags.push(`<meta name="twitter:card" content="${escapeHtml(twitterCard)}">`);
  if (seo.twitterTitle ?? ogTitle) {
    tags.push(`<meta name="twitter:title" content="${escapeHtml(seo.twitterTitle ?? ogTitle)}">`);
  }
  if (seo.twitterDescription ?? ogDesc) {
    tags.push(`<meta name="twitter:description" content="${escapeHtml(seo.twitterDescription ?? ogDesc)}">`);
  }
  if (seo.twitterImage ?? seo.ogImage) {
    tags.push(`<meta name="twitter:image" content="${escapeHtml(seo.twitterImage ?? seo.ogImage)}">`);
  }

  if (seo.jsonLd) {
    const items = Array.isArray(seo.jsonLd) ? seo.jsonLd : [seo.jsonLd];
    for (const item of items) {
      tags.push(`<script type="application/ld+json">${safeJsonLd(item)}</script>`);
    }
  }

  return tags.join('\n  ');
}

/**
 * Wrap body HTML in a semantic, mobile-friendly HTML5 document with SEO head tags.
 * @param {{ seo?: object, body: string, lang?: string, headExtra?: string }} options
 * @returns {string}
 */
export function renderDocument({ seo, body, lang = 'en', headExtra = '' }) {
  const headTags = renderHead(seo);
  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${headTags}${headExtra ? `\n  ${headExtra}` : ''}
</head>
<body>
${body}
</body>
</html>`;
}

/**
 * Generate an XML sitemap string from URLs or { url, lastmod, changefreq, priority } entries.
 * @param {Array<string | { url: string, lastmod?: string, changefreq?: string, priority?: number }>} entries
 * @returns {string}
 */
export function sitemap(entries = []) {
  const urls = entries.map((entry) => {
    const item = typeof entry === 'string' ? { url: entry } : entry;
    const parts = [`<loc>${escapeHtml(item.url)}</loc>`];
    if (item.lastmod) parts.push(`<lastmod>${escapeHtml(item.lastmod)}</lastmod>`);
    if (item.changefreq) parts.push(`<changefreq>${escapeHtml(item.changefreq)}</changefreq>`);
    if (item.priority !== undefined) parts.push(`<priority>${escapeHtml(item.priority)}</priority>`);
    return `  <url>${parts.join('')}</url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;
}

/**
 * Generate a robots.txt string.
 * @param {{ userAgent?: string, allow?: string[], disallow?: string[], sitemap?: string | string[] }} [options]
 * @returns {string}
 */
export function robotsTxt(options = {}) {
  const { userAgent = '*', allow = ['/'], disallow = [], sitemap: sitemapUrls } = options;
  const lines = [`User-agent: ${userAgent}`];

  for (const path of allow) lines.push(`Allow: ${path}`);
  for (const path of disallow) lines.push(`Disallow: ${path}`);

  if (sitemapUrls) {
    const list = Array.isArray(sitemapUrls) ? sitemapUrls : [sitemapUrls];
    for (const url of list) lines.push(`Sitemap: ${url}`);
  }

  return lines.join('\n') + '\n';
}
