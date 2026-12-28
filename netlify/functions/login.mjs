// Sign in to the admin page.
import { json, missing, ownPage, ready, signIn } from '../lib/auth.mjs';

export default async (req, context) => {
  if (req.method !== 'POST' || !ownPage(req)) return json({ error: 'Not allowed.' }, 403);
  if (!ready()) return json({ error: missing() }, 503);
  const { password } = await req.json().catch(() => ({}));
  const r = await signIn(password, context.ip);
  return r.cookie ? json({ ok: true }, 200, { 'Set-Cookie': r.cookie }) : json({ error: r.error }, r.status);
};

export const config = { path: '/api/login', rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
