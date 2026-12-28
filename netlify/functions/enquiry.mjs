// Keeps a copy of an enquiry when a visitor opens it in WhatsApp or email.
import { randomBytes } from 'node:crypto';
import { json, ownPage } from '../lib/auth.mjs';
import { store } from '../lib/content.mjs';

const text = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, max) : '';

export default async req => {
  if (req.method !== 'POST' || !ownPage(req)) return json({ error: 'Not allowed.' }, 403);
  const raw = await req.text(); if (raw.length > 12000) return json({ error: 'Too long.' }, 413);
  let v; try { v = JSON.parse(raw); } catch { v = null; }
  const body = text(v?.text, 4000); if (!body) return json({ error: 'Empty.' }, 400);
  const at = Date.now();
  await store('enquiries').setJSON(`${at}-${randomBytes(6).toString('hex')}`, { at, way: v.way === 'Email' ? 'Email' : 'WhatsApp', text: body, name: text(v.name, 80), place: text(v.place, 120), phone: text(v.phone, 20), done: false });
  return json({ ok: true });
};

export const config = { path: '/api/enquiry', rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
