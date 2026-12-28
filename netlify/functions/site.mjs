// Answers with the latest content: the product list, the product pages, the sitemap and photos added on the admin page.
// Netlify keeps each answer close to visitors until the admin saves a change.
import make from '../../tools/page.js';
import { changes, merge, read, script, store } from '../lib/content.mjs';

const send = (body, type, status = 200, seconds = 600) => new Response(body, { status, headers: {
  'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': `public, durable, s-maxage=${seconds}, stale-while-revalidate=60`, 'Netlify-Cache-Tag': 'site' } });

export default async req => {
  const at = new URL(req.url).pathname;

  const photo = at.match(/^\/media\/([a-f0-9]{24}-[pc])$/)?.[1];
  if (photo) {
    const hit = await store('media').getWithMetadata(photo, { type: 'arrayBuffer' });
    if (hit) return new Response(hit.data, { headers: { 'Content-Type': hit.metadata.type === 'image/webp' ? 'image/webp' : 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable', 'Netlify-CDN-Cache-Control': 'public, durable, max-age=31536000, immutable' } });
  }

  // If the saved changes cannot be read, the site still opens with its starting content, for a few seconds
  let all, seconds = 600;
  try { all = merge((await changes()).data); } catch (e) { console.error(e); all = merge(); seconds = 10; }
  if (at === '/js/data.js') return send(script(all), 'text/javascript', 200, seconds);

  const site = make(read, script(all));
  if (at === '/sitemap.xml') return send(site.sitemap, 'application/xml', 200, seconds);
  const p = site.PRODUCTS.find(x => x.id === at.match(/^\/product\/([a-z0-9-]+?)(?:\.html|\/)?$/)?.[1]);
  return p ? send(site.html(p), 'text/html', 200, seconds) : send(read('404.html'), 'text/html', 404, 10);
};

export const config = { path: ['/js/data.js', '/sitemap.xml', '/product/*', '/media/*'] };
