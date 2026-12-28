// Everything the admin page reads and saves. Every request needs a signed-in admin.
import { randomBytes } from 'node:crypto';
import { purgeCache } from '@netlify/cache';
import { json, missing, ownPage, ready, signOut, signedIn } from '../lib/auth.mjs';
import { changes, clean, defaults, store } from '../lib/content.mjs';

const KEY = /^\d{13}-[a-f0-9]{12}$/, NEWEST = 200;

// The first bytes say what a file really is
const kind = b => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' ? 'image/webp' : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg' : '';

export default async req => {
  if (req.method !== 'GET' && !ownPage(req)) return json({ error: 'Not allowed.' }, 403);
  if (!ready()) return json({ error: missing() }, 503);
  if (!await signedIn(req)) return json({ error: 'Please sign in.' }, 401);
  const [, what, id] = new URL(req.url).pathname.match(/^\/api\/admin\/(\w+)(?:\/([\w-]+))?$/) ?? [], act = `${req.method} ${what}`;

  if (act === 'GET content') { const { data, etag } = await changes(); return json({ defaults: defaults(), changes: data, etag }); }

  if (act === 'PUT content') {
    const body = await req.json().catch(() => null);
    let next; try { next = clean(body?.changes); } catch (e) { return json({ error: e.message }, 400); }
    // Saved from another phone or tab since this page was opened: do not write over it
    const done = await store('content').setJSON('site', next, body.etag ? { onlyIfMatch: String(body.etag) } : { onlyIfNew: true });
    if (!done.modified) return json({ error: 'The site was changed from another device. Reload this page, then make your change again.' }, 409);
    let live = true; try { await purgeCache({ tags: ['site'] }); } catch (e) { console.error(e); live = false; }
    return json({ changes: next, etag: done.etag, live });
  }

  if (act === 'POST photo') {
    const body = await req.json().catch(() => null), files = ['p', 'c'].map(k => Buffer.from(String(body?.[k] ?? ''), 'base64'));
    if (files.some(f => !kind(f) || f.length > 2e6)) return json({ error: 'That photo could not be read. Try a JPG or PNG.' }, 400);
    const name = randomBytes(12).toString('hex');
    await Promise.all(files.map((f, i) => store('media').set(`${name}-${'pc'[i]}`, new Blob([f]), { metadata: { type: kind(f) } })));
    return json({ img: name });
  }

  if (act === 'GET enquiries') {
    const s = store('enquiries'), { blobs } = await s.list(), keys = blobs.map(b => b.key).sort().reverse();
    const list = await Promise.all(keys.slice(0, NEWEST).map(async key => ({ key, ...await s.get(key, { type: 'json' }) })));
    return json({ list: list.filter(x => x.at), total: keys.length });
  }
  if (what === 'enquiries' && KEY.test(id ?? '')) {
    const s = store('enquiries');
    if (req.method === 'DELETE') { await s.delete(id); return json({ ok: true }); }
    const was = req.method === 'PATCH' && await s.get(id, { type: 'json' });
    if (was) { await s.setJSON(id, { ...was, done: !!(await req.json().catch(() => ({}))).done }); return json({ ok: true }); }
  }

  if (act === 'POST logout') return json({ ok: true }, 200, { 'Set-Cookie': signOut() });
  return json({ error: 'Not found.' }, 404);
};

export const config = { path: '/api/admin/*' };
