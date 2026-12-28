// Sign-in for the admin page. The password is the ADMIN_PASSWORD environment variable in Netlify, never a file here.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { store } from './content.mjs';

const DAYS = 14, NAME = 'ce_admin', SHORTEST = 10;
const password = () => (globalThis.Netlify?.env?.get('ADMIN_PASSWORD') ?? process.env.ADMIN_PASSWORD ?? '').trim();
export const ready = () => password().length >= SHORTEST;
// Tells the sign-in page which step is missing. Nobody can sign in while either is true
export const missing = () => password() ? 'short' : 'setup';
export const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });

const hash = v => createHash('sha256').update(v).digest();
const same = (a, b) => timingSafeEqual(hash(a), hash(b));

// A random secret made on first use, mixed with the password: a new password signs everyone out
async function sign(text) {
  const s = store('auth');
  let secret = await s.get('secret');
  if (!secret) { await s.set('secret', randomBytes(32).toString('hex'), { onlyIfNew: true }); secret = await s.get('secret'); }
  if (!secret) throw new Error('No signing secret');
  return createHmac('sha256', secret).update(`${text}.${password()}`).digest('hex');
}
const cookie = (value, age) => `${NAME}=${value}; Path=/api; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
export const signOut = () => cookie('', 0);

// Changes are only taken from this site's own pages
export const ownPage = req => { try { return new URL(req.headers.get('origin')).host === (req.headers.get('host') ?? new URL(req.url).host); } catch { return false; } };

export async function signedIn(req) {
  if (!ready()) return false;
  const [until, mark] = (req.headers.get('cookie') ?? '').match(new RegExp(`(?:^|; *)${NAME}=(\\d+)\\.([a-f0-9]{64})(?:;|$)`))?.slice(1) ?? [];
  return !!mark && Number(until) > Date.now() && same(mark, await sign(until));
}

// Eight wrong passwords from one address close the door to it for 15 minutes
export async function signIn(given, ip) {
  const s = store('auth'), key = `tries/${hash(ip || 'unknown').toString('hex').slice(0, 32)}`;
  const was = await s.get(key, { type: 'json' }), now = Date.now(), tries = was && was.until > now ? was.n : 0;
  if (tries >= 8) return { status: 429, error: 'Too many wrong passwords. Wait 15 minutes and try again.' };
  if (typeof given !== 'string' || given.length > 200 || !same(given.trim(), password())) {
    await s.setJSON(key, { n: tries + 1, until: now + 15 * 6e4 });
    return { status: 401, error: 'That password is not right.' };
  }
  if (was) await s.delete(key);
  const until = now + DAYS * 864e5;
  return { cookie: cookie(`${until}.${await sign(String(until))}`, DAYS * 86400) };
}
