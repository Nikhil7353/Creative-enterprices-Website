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
export const defaults = () => first ??= JSON.parse(vm.runInNewContext(`${read('js/data.js')}\nJSON.stringify({ RANGES, PRODUCTS, REVIEWS, QUESTIONS })`));

export async function changes() {
  const hit = await store('content').getWithMetadata('site', { type: 'json' });
  return { data: hit?.data ?? {}, etag: hit?.etag ?? '' };
}

export function merge({ products = {}, reviews, questions, notice } = {}) {
  const { RANGES, PRODUCTS, REVIEWS, QUESTIONS } = defaults(), known = new Set(PRODUCTS.map(p => p.id));
  const list = [...PRODUCTS.map(p => products[p.id] ? { id: p.id, ...products[p.id] } : p), ...Object.entries(products).filter(([id]) => !known.has(id)).map(([id, p]) => ({ id, ...p }))]
    .filter(p => !p.hidden).sort((a, b) => !!b.first - !!a.first);
  return { RANGES, PRODUCTS: list, REVIEWS: reviews ?? REVIEWS, QUESTIONS: questions ?? QUESTIONS, NOTICE: notice?.on ? notice.text : '' };
}

export const script = all => Object.entries({ ...all, LIVE: true }).map(([k, v]) => `const ${k} = ${JSON.stringify(v)};`).join('\n');

// The page templates put these texts straight into HTML, so nothing that could open a tag or close an attribute is kept
export const plain = (v, max) => String(v ?? '').replace(/[<>`\u0000-\u001f\u2028\u2029]/g, ' ').replace(/"/g, '”').replace(/ {2,}/g, ' ').trim().slice(0, max);
const MEDIA = /^[a-f0-9]{24}$/, ID = /^[a-z0-9][a-z0-9-]{1,79}$/;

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
  if (input?.notice) out.notice = { on: !!input.notice.on && !!plain(input.notice.text, 160), text: plain(input.notice.text, 160) };
  return out;
}
