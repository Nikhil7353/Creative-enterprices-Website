// The site's content: js/data.js with the admin's changes laid over it. Changes are kept in Netlify Blobs.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { getStore } from '@netlify/blobs';

// The files listed under included_files in netlify.toml sit next to the function
const bases = [process.cwd(), process.env.LAMBDA_TASK_ROOT].filter(Boolean);
export const read = f => fs.readFileSync(path.join(bases.find(b => fs.existsSync(path.join(b, f))) ?? bases[0], f), 'utf8');

export const store = name => getStore({ name, consistency: 'strong' });

let first;
export const defaults = () => first ??= JSON.parse(vm.runInNewContext(`${read('js/data.js')}\nJSON.stringify({ RANGES, PRODUCTS, REVIEWS, QUESTIONS, INFO })`));

export async function changes() {
  const hit = await store('content').getWithMetadata('site', { type: 'json' });
  return { data: hit?.data ?? {}, etag: hit?.etag ?? '' };
}

export function merge({ products = {}, reviews, questions, notice, info } = {}) {
  const { RANGES, PRODUCTS, REVIEWS, QUESTIONS, INFO } = defaults(), known = new Set(PRODUCTS.map(p => p.id));
  const list = [...PRODUCTS.map(p => products[p.id] ? { id: p.id, ...products[p.id] } : p), ...Object.entries(products).filter(([id]) => !known.has(id)).map(([id, p]) => ({ id, ...p }))]
    .filter(p => !p.hidden).sort((a, b) => !!b.first - !!a.first);
  return { RANGES, PRODUCTS: list, REVIEWS: reviews ?? REVIEWS, QUESTIONS: questions ?? QUESTIONS, INFO: { ...INFO, ...info }, NOTICE: notice?.on ? notice.text : '' };
}

export const script = all => Object.entries({ ...all, LIVE: true }).map(([k, v]) => `const ${k} = ${JSON.stringify(v)};`).join('\n');

// The page templates put these texts straight into HTML, so nothing that could open a tag or close an attribute is kept
export const plain = (v, max) => String(v ?? '').replace(/[<>`\u0000-\u001f\u2028\u2029]/g, ' ').replace(/"/g, '”').replace(/ {2,}/g, ' ').trim().slice(0, max);
const MEDIA = /^[a-f0-9]{24}$/, ID = /^[a-z0-9][a-z0-9-]{1,79}$/;

// Business details, checked one by one so that the message says what to correct
const SITES = { facebook: /(^|\.)(facebook\.com|fb\.com)$/, instagram: /(^|\.)instagram\.com$/, linkedin: /(^|\.)linkedin\.com$/, youtube: /(^|\.)(youtube\.com|youtu\.be)$/ };
function details(v) {
  const fail = t => { throw new Error(t); };
  const number = (x, name, must) => { let d = String(x ?? '').replace(/\D/g, '').replace(/^0+/, ''); if (!d && !must) return ''; if (d.length === 10) d = `91${d}`; return d.length > 10 && d.length < 16 ? d : fail(`Check the ${name}. Write 10 digits, or start with the country code.`); };
  const time = x => /^([01]\d|2[0-3]):[0-5]\d$/.test(x) ? x : fail('Check the opening hours.');
  const link = ([k, host]) => { const t = String(v[k] ?? '').trim(); if (!t) return [k, '']; let u; try { u = new URL(/^https?:/i.test(t) ? t : `https://${t}`); } catch { u = null; } return u && host.test(u.hostname) ? [k, plain(u.href.replace(/^http:/, 'https:'), 300)] : fail(`The ${k} link should be a ${k}.com address.`); };
  const at = String(v.map ?? '').match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? String(v.map ?? '').match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
  const email = plain(v.email, 100), address = plain(v.address, 240), about = (Array.isArray(v.about) ? v.about : []).map(t => plain(t, 700)).filter(Boolean).slice(0, 5), closed = [...new Set((v.closed ?? []).map(Number))].filter(d => Number.isInteger(d) && d >= 0 && d < 7).sort();
  if (!/^[^\s@&?=]+@[^\s@&?=]+\.[a-z]{2,}$/i.test(email)) fail('Check the email address.');
  if (!address) fail('Write the address.'); if (!about.length) fail('Write a few words about the business.'); if (closed.length > 6) fail('Keep at least one day open.');
  if (!at || Math.abs(at[1]) > 90 || Math.abs(at[2]) > 180) fail('Check the map location. Copy the two numbers from Google Maps, such as 18.67753, 73.79987.');
  if (time(v.open) >= time(v.close)) fail('The closing time should be after the opening time.');
  return { person: plain(v.person, 60), role: plain(v.role, 60), phone: number(v.phone, 'phone number', true), phone2: number(v.phone2, 'second phone number'), whatsapp: number(v.whatsapp, 'WhatsApp number'), email, address, map: `${at[1]},${at[2]}`, open: v.open, close: v.close, closed, ...Object.fromEntries(Object.entries(SITES).map(link)), gst: plain(v.gst, 20).toUpperCase(), payment: plain(v.payment, 120), about };
}

// Keeps only known fields, in the right shape. Throws a sentence for the person when something is missing
export function clean(input) {
  const { RANGES } = defaults(), range = v => { if (!RANGES.some(r => r[0] === v)) throw new Error('Choose a range for every product and review.'); return v; };
  const out = { products: {} };
  for (const [id, p] of Object.entries(input?.products ?? {}).slice(0, 500)) {
    if (!ID.test(id) || ['constructor', 'prototype'].includes(id)) throw new Error('A product has an address that cannot be used.');
    const name = plain(p.name, 80); if (!name) throw new Error('Every product needs a name.');
    const price = p.price === null || p.price === '' || p.price === undefined ? null : Number(p.price);
    if (price !== null && !(Number.isInteger(price) && price > 0 && price < 1e8)) throw new Error(`Write the price of ${name} as a whole number.`);
    const spec = Object.fromEntries(Object.entries(p.spec ?? {}).slice(0, 20).map(([k, v]) => [plain(k, 40), plain(v, 120)]).filter(([k, v]) => k && v && k !== '__proto__'));
    out.products[id] = { range: range(p.range), name, price, text: plain(p.text, 300), spec, ...(p.photo && { photo: true }), ...(MEDIA.test(p.img) && { img: p.img }), ...(p.hidden && { hidden: true }), ...(p.first && { first: true }) };
  }
  if (Array.isArray(input?.reviews)) {
    out.reviews = input.reviews.slice(0, 40).map(r => {
      const name = plain(r.name, 60), text = plain(r.text, 400), mark = plain(r.mark, 200);
      if (!name || !text) throw new Error('Every review needs a name and the words.');
      const own = String(r.img ?? '').match(/^(?:img\/r\/\d+\.webp|\/media\/[a-f0-9]{24}-c)$/)?.[0];
      return { name, text, mark: text.includes(mark) ? mark : '', see: range(r.see), ...(own && { img: own }), ...(own && r.photo && { photo: true }) };
    });
    if (!out.reviews.length) throw new Error('Keep at least one review.');
  }
  if (Array.isArray(input?.questions)) {
    out.questions = input.questions.slice(0, 40).map(x => ({ q: plain(x.q, 160), a: plain(x.a, 800) }));
    if (!out.questions.length || out.questions.some(x => !x.q || !x.a)) throw new Error('Every question needs an answer. Keep at least one question.');
  }
  if (input?.info) out.info = details(input.info);
  if (input?.notice) out.notice = { on: !!input.notice.on && !!plain(input.notice.text, 160), text: plain(input.notice.text, 160) };
  return out;
}
