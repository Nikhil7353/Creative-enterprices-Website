// The admin page. Everything is edited here first and goes to the website when Save is pressed.
// Text from visitors and from the catalogue is always added as text, never as HTML.
{
  const $ = id => document.getElementById(id);
  const h = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith('on') || (k in e && k !== 'list')) e[k] = v; else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
    e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false)); return e;
  };
  const copy = v => JSON.parse(JSON.stringify(v)), text = v => JSON.stringify(v);
  let base, original = {}, work, saved, etag = '', asks = { list: [], total: 0 }, tab = 'products', find = '', kind = '', oldAsks = false, page = 1, askPage = 1;

  async function call(path, method = 'GET', body) {
    let r; try { r = await fetch(`/api/${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) }); } catch { throw new Error('No connection. Check the internet and try again.'); }
    const out = await r.json().catch(() => ({}));
    if (r.ok) return out;
    if (r.status === 401 && path !== 'login') { door(); if (work && dirty()) $('why').textContent = 'You were signed out. Sign in again to save your changes.'; }
    throw Object.assign(new Error(r.status === 429 && !out.error ? 'Too many tries. Wait a minute.' : out.error || 'Something went wrong. Try again.'), { status: r.status });
  }
  let hide = 0;
  const say = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(hide); hide = setTimeout(() => $('toast').classList.remove('on'), 4500); };

  // Sign in
  const NEEDS = { setup: 'One step is left: choose your password.', short: 'Your password is too short. Make it at least 10 characters, then deploy again.' };
  function door(why) {
    $('edit').close(); $('app').hidden = $('bar').hidden = true; $('door').hidden = false;
    $('ask').hidden = !!why; $('setup').hidden = !NEEDS[why]; $('step').textContent = NEEDS[why] || ''; $('broken').hidden = !why || !!NEEDS[why]; $('broken').textContent = why || '';
    if (!why) $('password').focus();
  }
  $('login').onsubmit = async e => {
    e.preventDefault(); $('why').textContent = '';
    try { await call('login', 'POST', { password: $('password').value }); $('password').value = ''; if (work) { $('door').hidden = true; $('app').hidden = false; bar(); } else await open(); }
    catch (x) { NEEDS[x.message] ? door(x.message) : ($('why').textContent = x.message, $('password').select()); }
  };
  $('leave').onclick = async () => { if (dirty() && !$('leave').dataset.sure) { $('leave').dataset.sure = 1; $('leave').textContent = 'Leave without saving?'; return; } saved = text(work); await call('admin/logout', 'POST').catch(() => {}); location.reload(); };

  async function open() {
    try { take(await call('admin/content')); }
    catch (e) { return e.status === 401 ? door() : door(NEEDS[e.message] ? e.message : 'The admin page could not start. It works on the Netlify website, not on a copy opened from a folder.'); }
    $('door').hidden = true; $('app').hidden = false; draw();
    call('admin/enquiries').then(a => { asks = a; tabs(); if (tab === 'asks') draw(); }).catch(e => say(e.message));
  }
  function take({ defaults, changes, etag: tag }) {
    if (defaults) { base = defaults; original = Object.fromEntries(base.PRODUCTS.map(p => [p.id, p])); }
    const ch = changes.products || {};
    work = {
      products: [...Object.keys(ch).filter(id => !original[id]).map(id => ({ id, ...ch[id] })), ...base.PRODUCTS.map(p => copy(ch[p.id] ? { id: p.id, ...ch[p.id] } : p))],
      reviews: copy(changes.reviews || base.REVIEWS), questions: copy(changes.questions || base.QUESTIONS), notice: copy(changes.notice || { on: false, text: '' }),
    };
    etag = tag; saved = text(work);
    $('keys').replaceChildren(...[...new Set(base.PRODUCTS.flatMap(p => Object.keys(p.spec)))].sort().map(k => h('option', { value: k })));
  }

  // Saving: only what differs from the starting content is sent
  const alike = (a, b) => { const flat = p => text([p.name, p.range, p.price ?? null, p.text, Object.entries(p.spec), !!p.photo, p.img || '', !!p.hidden, !!p.first]); return flat(a) === flat(b); };
  const changesNow = () => ({
    products: Object.fromEntries(work.products.filter(p => !original[p.id] || !alike(p, original[p.id])).map(({ id, ...p }) => [id, p])),
    ...(text(work.reviews) !== text(base.REVIEWS) && { reviews: work.reviews }), ...(text(work.questions) !== text(base.QUESTIONS) && { questions: work.questions }), notice: work.notice,
  });
  const dirty = () => text(work) !== saved;
  const bar = () => {
    const was = JSON.parse(saved), old = Object.fromEntries(was.products.map(p => [p.id, text(p)]));
    const n = work.products.filter(p => old[p.id] !== text(p)).length + was.products.filter(p => !work.products.some(x => x.id === p.id)).length + ['reviews', 'questions', 'notice'].filter(k => text(was[k]) !== text(work[k])).length;
    $('bar').hidden = !dirty(); $('count').textContent = `${n} ${n === 1 ? 'change' : 'changes'} not saved`;
  };
  async function save() {
    $('save').disabled = true;
    try { const r = await call('admin/content', 'PUT', { changes: changesNow(), etag }); take(r); draw(); say(r.live ? 'Saved. The website is updated.' : 'Saved. The website will show it within 10 minutes.'); }
    finally { $('save').disabled = false; bar(); }
  }
  $('save').onclick = () => save().catch(e => say(e.message));
  $('undo').onclick = () => { work = JSON.parse(saved); draw(); };
  addEventListener('beforeunload', e => { if (work && dirty()) e.preventDefault(); });
  // Saves from the side panel; when it fails, the work goes back to what it was and the panel stays open
  async function tryWith(change, why) { const before = { ...work, products: [...work.products], reviews: [...work.reviews], questions: [...work.questions] }; change(); try { await save(); $('edit').close(); } catch (e) { work = before; why.textContent = e.message; bar(); } }

  // Pages
  const ICON = { products: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', asks: 'M4 5h16v11H9l-5 4z', reviews: 'M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 17l-5.6 3 1.3-6.2L3 9.5l6.3-.7z', questions: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.1M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19z', notice: 'M4 10v4h3l8 5V5L7 10zM18.5 9a4 4 0 0 1 0 6' };
  const NAMES = { products: 'Products', asks: 'Enquiries', reviews: 'Reviews', questions: 'Questions', notice: 'Notice' };
  function icon(d) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; }
  function tabs() {
    const fresh = asks.list.filter(a => !a.done).length;
    $('tabs').replaceChildren(...Object.keys(NAMES).map(k => h('button', { type: 'button', 'aria-current': k === tab && 'page', onclick: () => { tab = k; draw(); scrollTo(0, 0); $('view').focus({ preventScroll: true }); } }, icon(ICON[k]), NAMES[k], k === 'asks' && fresh ? h('b', { 'aria-label': `${fresh} open` }, String(fresh)) : null)));
  }
  const head = (title, about, ...more) => h('div', { className: 'head' }, h('h1', {}, title), ...more, h('p', {}, about));
  function draw() { tabs(); $('view').replaceChildren(...PAGES[tab]()); bar(); }

  const rangeName = k => base.RANGES.find(r => r[0] === k)?.[1] || k;
  const thumb = p => p.img ? `/media/${p.img}-c` : original[p.id] ? `/img/c/${p.id}.webp` : '/img/logo.webp';
  const toggle = (label, on, set) => h('label', { className: 'switch' }, h('input', { type: 'checkbox', checked: on, 'aria-label': label, onchange: e => set(e.target.checked) }), h('span', {}, label));
  const priceOf = v => { const t = v.replace(/[₹,\s]/g, ''); return t === '' ? null : /^\d+$/.test(t) && +t > 0 ? +t : NaN; };

  // Ten at a time, with page numbers below. A page that no longer exists falls back to the last one
  const SIZE = 10;
  function pages(list, at, go) {
    const last = Math.max(1, Math.ceil(list.length / SIZE)), now = Math.min(at, last), from = (now - 1) * SIZE;
    const b = (t, to, label, more = {}) => h('button', { type: 'button', 'aria-label': label, onclick: () => { go(to); scrollTo(0, 0); document.querySelector('.pages [aria-current]')?.focus({ preventScroll: true }); }, ...more }, t);
    const near = [...Array(last).keys()].map(i => i + 1).filter(i => last < 8 || i === 1 || i === last || Math.abs(i - now) < 2);
    return { now, part: list.slice(from, from + SIZE), text: list.length ? `${from + 1} to ${Math.min(from + SIZE, list.length)} of ${list.length}` : 'None',
      nav: last > 1 ? h('nav', { className: 'pages', 'aria-label': 'Pages' }, b('Back', now - 1, 'Previous page', { disabled: now === 1 }), ...near.flatMap((i, k) => [k && i - near[k - 1] > 1 ? h('span', {}, '…') : null, b(String(i), i, `Page ${i}`, { 'aria-current': i === now && 'page' })]), b('Next', now + 1, 'Next page', { disabled: now === last })) : '' };
  }

  const PAGES = {
    products() {
      const list = h('ul', { className: 'rows' }), empty = h('p', { className: 'none' }, 'No product matches that.'), total = h('p', {}), foot = h('div', {});
      const fill = () => {
        const words = find.toLowerCase().split(/\s+/).filter(Boolean);
        const show = work.products.filter(p => (!kind || (kind === 'hidden' ? p.hidden : kind === 'ask' ? !p.price : p.range === kind)) && words.every(w => `${p.name} ${rangeName(p.range)} ${Object.values(p.spec).join(' ')}`.toLowerCase().includes(w)));
        const pg = pages(show, page, to => { page = to; fill(); }); page = pg.now; foot.replaceChildren(pg.nav);
        total.textContent = `Showing ${pg.text} products. Leave a price empty to show "Ask for price".`;
        list.hidden = !show.length; empty.hidden = !!show.length;
        list.replaceChildren(...pg.part.map(p => {
          const row = h('li', { className: p.hidden ? 'off' : '' },
            h('img', { src: thumb(p), alt: '', loading: 'lazy' }),
            h('div', { className: 'name' }, h('b', {}, p.name), h('small', {}, rangeName(p.range)), !original[p.id] && h('span', { className: 'tag' }, 'Added by you'), p.first && h('span', { className: 'tag' }, 'Shown first')),
            h('div', { className: 'money' }, h('input', { inputMode: 'numeric', value: p.price ? p.price.toLocaleString('en-IN') : '', placeholder: 'Ask', 'aria-label': `Price of ${p.name}`,
              onchange: e => { const v = priceOf(e.target.value); if (Number.isNaN(v)) { say('Write the price as a whole number, such as 4500.'); e.target.value = p.price ? p.price.toLocaleString('en-IN') : ''; return; } p.price = v; e.target.value = v ? v.toLocaleString('en-IN') : ''; bar(); } })),
            toggle('Shown', !p.hidden, on => { if (on) delete p.hidden; else p.hidden = true; row.classList.toggle('off', !on); bar(); }),
            h('button', { type: 'button', className: 'btn line', 'aria-label': `Edit ${p.name}`, onclick: () => editProduct(p) }, 'Edit'));
          row.querySelector('.switch input').setAttribute('aria-label', `Show ${p.name} on the website`);
          return row;
        }));
      };
      const search = h('input', { type: 'search', placeholder: 'Search products', 'aria-label': 'Search products', value: find, oninput: e => { find = e.target.value; page = 1; fill(); } });
      const pick = h('select', { 'aria-label': 'Range', onchange: e => { kind = e.target.value; page = 1; fill(); } }, ...[['', 'All ranges'], ...base.RANGES, ['hidden', 'Hidden products'], ['ask', 'No price yet']].map(([v, n]) => h('option', { value: v, selected: v === kind }, n)));
      fill();
      const top = head('Products', '', h('button', { type: 'button', className: 'btn go', onclick: () => editProduct() }, 'Add a product')); top.lastChild.replaceWith(total);
      return [top, h('div', { className: 'tools' }, search, pick), list, empty, foot];
    },

    asks() {
      const show = asks.list.filter(a => !!a.done === oldAsks), when = t => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
      const pg = pages(show, askPage, to => { askPage = to; draw(); }); askPage = pg.now;
      const mark = async (a, done) => { try { await call(`admin/enquiries/${a.key}`, 'PATCH', { done }); a.done = done; draw(); } catch (e) { say(e.message); } };
      return [head('Enquiries', 'A copy is kept when a visitor opens their enquiry in WhatsApp or email. They may not have pressed send there, so check your WhatsApp too.'),
        h('div', { className: 'pick' }, ...[[false, 'Open'], [true, 'Done']].map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v === oldAsks), onclick: () => { oldAsks = v; askPage = 1; draw(); } }, `${n} (${asks.list.filter(a => !!a.done === v).length})`))),
        show.length ? h('ul', { className: 'asks' }, ...pg.part.map(a => {
          const digits = (a.phone || '').replace(/\D/g, ''), full = digits.length === 10 ? '91' + digits : digits;
          return h('li', { className: a.done ? 'old' : '' }, h('header', {}, h('b', {}, a.name || 'No name given'), h('small', {}, `${when(a.at)}, opened in ${a.way}`)), h('small', {}, [a.place, a.phone].filter(Boolean).join(', ') || 'No place or phone number given'), h('pre', {}, a.text),
            h('div', { className: 'acts' }, full.length > 9 && h('a', { className: 'btn go', href: `https://wa.me/${full}`, target: '_blank', rel: 'noopener' }, 'WhatsApp'), full.length > 9 && h('a', { className: 'btn line', href: `tel:+${full}` }, 'Call'),
              h('button', { type: 'button', className: 'btn line', onclick: () => mark(a, !a.done) }, a.done ? 'Move back to open' : 'Mark as done'),
              h('button', { type: 'button', className: 'quiet', onclick: e => sure(e.target, 'Delete', async () => { try { await call(`admin/enquiries/${a.key}`, 'DELETE'); asks.list = asks.list.filter(x => x !== a); asks.total--; draw(); } catch (x) { say(x.message); } }) }, 'Delete')));
        })) : h('p', { className: 'none' }, oldAsks ? 'Nothing is marked as done yet.' : 'No open enquiries.'),
        pg.nav || null,
        asks.total > asks.list.length && h('p', {}, `Showing the newest ${asks.list.length} of ${asks.total}. Delete old ones to see the rest.`)].filter(Boolean);
    },

    reviews: () => [head('Reviews', 'Shown on the home page in this order. Add only what a real customer said.', h('button', { type: 'button', className: 'btn go', onclick: () => editReview() }, 'Add a review')),
      ordered(work.reviews, r => [h('img', { src: r.img ? (r.img[0] === '/' ? r.img : `/${r.img}`) : `/img/c/${base.RANGES.find(x => x[0] === r.see)[2]}.webp`, alt: '' }), h('div', {}, h('b', {}, r.name), h('p', {}, r.text))], editReview, 'rows words pics')],
    questions: () => [head('Questions', 'Common questions on the home page, in this order.', h('button', { type: 'button', className: 'btn go', onclick: () => editQuestion() }, 'Add a question')),
      ordered(work.questions, x => [h('div', {}, h('b', {}, x.q), h('p', {}, x.a))], editQuestion, 'rows words')],

    notice() {
      const n = work.notice, sample = h('p', { className: 'sample' }), see = () => { sample.textContent = n.text || 'Your notice shows here'; bar(); };
      const box = h('textarea', { id: 'ntext', rows: 2, maxLength: 160, value: n.text, placeholder: 'Example: We are closed from 8 to 12 November for Diwali.', oninput: e => { n.text = e.target.value; see(); } });
      see();
      return [head('Notice', 'One line above the menu on every page, for holidays or offers.'), h('div', { className: 'panel' }, h('label', { htmlFor: 'ntext' }, 'Notice text'), box, toggle('Show it on the website', n.on, on => { n.on = on; bar(); }), sample)];
    },
  };

  // Lists with an order: move up, move down, edit
  const ordered = (list, body, edit, cls) => h('ul', { className: cls }, ...list.map((x, i) => {
    const move = d => () => { [list[i], list[i + d]] = [list[i + d], list[i]]; draw(); };
    return h('li', {}, ...body(x), h('div', { className: 'acts' }, h('button', { type: 'button', className: 'up', 'aria-label': 'Move up', disabled: !i, onclick: move(-1) }, '↑'), h('button', { type: 'button', className: 'up', 'aria-label': 'Move down', disabled: i === list.length - 1, onclick: move(1) }, '↓'), h('button', { type: 'button', className: 'btn line', onclick: () => edit(x) }, 'Edit')));
  }));
  // The first press asks, the second does it
  function sure(b, word, go) { if (b.dataset.sure) return go(); b.dataset.sure = 1; b.textContent = `${word} for good?`; setTimeout(() => { delete b.dataset.sure; b.textContent = word; }, 4000); }

  // Side panel
  function panel(title, body, onsave, extra) {
    const why = h('p', { className: 'bad', role: 'alert' }), go = h('button', { className: 'btn go' }, 'Save to website');
    const f = h('form', { onsubmit: async e => { e.preventDefault(); if (go.disabled) return; why.textContent = ''; go.disabled = true; await onsave(why); go.disabled = false; } },
      h('div', { className: 'top' }, h('h2', {}, title), h('button', { type: 'button', className: 'x', 'aria-label': 'Close', onclick: () => $('edit').close() }, '×')), ...body,
      h('div', { className: 'feet' }, why, go, h('button', { type: 'button', className: 'btn line', onclick: () => $('edit').close() }, 'Cancel'), extra?.(why)));
    $('edit').replaceChildren(f); $('edit').showModal(); $('edit').scrollTop = 0; return go;
  }
  let n = 0;
  const field = (label, make, hint) => { const id = `f${++n}`, e = make(id); return [h('label', { htmlFor: id }, label, hint ? h('small', {}, ` ${hint}`) : null), e]; };
  const rangePick = (v, set) => id => h('select', { id, onchange: e => set(e.target.value) }, ...base.RANGES.map(([k, t]) => h('option', { value: k, selected: k === v }, t)));

  // A photo is made smaller in the browser before it is sent, so a phone photo uploads quickly
  async function shrink(file) {
    let img; try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('This photo type cannot be opened here. Use a JPG or PNG.'); }
    const at = async (max, q) => { const s = Math.min(1, max / Math.max(img.width, img.height)), c = h('canvas', { width: Math.round(img.width * s), height: Math.round(img.height * s) }), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      let b = await new Promise(r => c.toBlob(r, 'image/webp', q)); if (b?.type !== 'image/webp') b = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
      return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); }); };
    const [p, c] = await Promise.all([at(1200, .84), at(640, .82)]);
    return (await call('admin/photo', 'POST', { p, c })).img;
  }
  function photoBox(src, d, done) {
    const img = h('img', { src, alt: 'Photo now', className: d.photo ? 'full' : '' }), why = h('small', {}, 'JPG or PNG. A clear photo from your phone is fine.');
    const input = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'Choose a photo', onchange: async () => { const f = input.files[0]; if (!f) return; const go = $('edit').querySelector('.go'); go.disabled = true; why.textContent = 'Uploading the photo…';
      try { const name = await shrink(f); done(name); d.photo = true; full.querySelector('input').checked = true; img.src = `/media/${name}-c`; img.className = 'full'; why.textContent = 'Photo ready. Press Save to website.'; } catch (e) { why.textContent = e.message; } go.disabled = false; input.value = ''; } });
    const full = toggle('Photo fills its box', !!d.photo, on => { if (on) d.photo = true; else delete d.photo; img.className = on ? 'full' : ''; });
    return h('div', { className: 'shot' }, img, h('div', {}, h('button', { type: 'button', className: 'btn line', onclick: () => input.click() }, 'Choose a photo'), input, full, why));
  }

  function editProduct(p) {
    const d = copy(p || { id: '', range: kind && base.RANGES.some(r => r[0] === kind) ? kind : 'platform', name: '', price: null, text: '', spec: {} }), rows = Object.entries(d.spec); if (!p) rows.push(['Load capacity', ''], ['Size', ''], ['Material', '']);
    let price = d.price ? String(d.price) : '';
    const specs = h('div'), drawSpecs = () => specs.replaceChildren(...rows.map((r, i) => h('div', { className: 'spec' }, h('input', { value: r[0], maxLength: 40, placeholder: 'Name', 'aria-label': 'Detail name', list: 'keys', oninput: e => { r[0] = e.target.value; } }), h('input', { value: r[1], maxLength: 120, placeholder: 'Value', 'aria-label': `Value of ${r[0] || 'detail'}`, oninput: e => { r[1] = e.target.value; } }), h('button', { type: 'button', className: 'x', 'aria-label': `Remove ${r[0] || 'detail'}`, onclick: () => { rows.splice(i, 1); drawSpecs(); } }, '×'))));
    drawSpecs();
    panel(p ? 'Edit product' : 'Add a product', [
      photoBox(thumb(d), d, img => { d.img = img; }),
      ...field('Name', id => h('input', { id, value: d.name, maxLength: 80, required: true, oninput: e => { d.name = e.target.value; } })),
      h('div', { className: 'two' }, h('div', {}, ...field('Range', rangePick(d.range, v => { d.range = v; }))), h('div', {}, ...field('Price in ₹', id => h('input', { id, value: price, inputMode: 'numeric', placeholder: 'Empty: Ask for price', oninput: e => { price = e.target.value; } })))),
      ...field('Short description', id => h('textarea', { id, rows: 3, maxLength: 300, value: d.text, oninput: e => { d.text = e.target.value; } }), 'What it is for, in one or two sentences'),
      h('p', { className: 'lab' }, 'Details'), specs, h('p', {}, h('button', { type: 'button', className: 'quiet', onclick: () => { rows.push(['', '']); drawSpecs(); specs.lastChild.firstChild.focus(); } }, 'Add a detail')),
      toggle('Show it on the website', !d.hidden, on => { if (on) delete d.hidden; else d.hidden = true; }), toggle('Show it first in its range', !!d.first, on => { if (on) d.first = true; else delete d.first; }),
    ], async why => {
      const v = priceOf(price); if (Number.isNaN(v)) { why.textContent = 'Write the price as a whole number, such as 4500.'; return; }
      if (!d.name.trim()) { why.textContent = 'Give the product a name.'; return; }
      if (!p && !d.img) { why.textContent = 'Choose a photo first.'; return; }
      d.price = v; d.spec = Object.fromEntries(rows.map(r => r.map(x => x.trim())).filter(([k, x]) => k && x));
      if (!p) { const slug = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'product'; let id = slug.length > 1 ? slug : `product-${slug}`, i = 2; const start = id; while (work.products.some(x => x.id === id)) id = `${start}-${i++}`; d.id = id; }
      if (!p) { find = kind = ''; page = 1; }
      await tryWith(() => { if (p) work.products[work.products.indexOf(p)] = d; else work.products.unshift(d); }, why);
    }, why => p && (original[p.id]
      ? !alike(p, original[p.id]) && h('button', { type: 'button', className: 'quiet', onclick: () => tryWith(() => { work.products[work.products.indexOf(p)] = copy(original[p.id]); }, why) }, 'Put back the original')
      : h('button', { type: 'button', className: 'quiet', onclick: e => sure(e.target, 'Delete', () => tryWith(() => { work.products = work.products.filter(x => x !== p); }, why)) }, 'Delete')));
  }
  const remove = (key, x) => why => x && work[key].length > 1 && h('button', { type: 'button', className: 'quiet', onclick: e => sure(e.target, 'Delete', () => tryWith(() => { work[key] = work[key].filter(y => y !== x); }, why)) }, 'Delete');
  const put = (key, x, d) => () => { if (x) work[key][work[key].indexOf(x)] = d; else work[key].push(d); };

  function editReview(r) {
    const d = copy(r || { name: '', text: '', mark: '', see: 'platform' });
    panel(r ? 'Edit review' : 'Add a review', [
      photoBox(d.img ? (d.img[0] === '/' ? d.img : `/${d.img}`) : '/img/logo.webp', d, img => { d.img = `/media/${img}-c`; }),
      ...field('Customer name', id => h('input', { id, value: d.name, maxLength: 60, required: true, oninput: e => { d.name = e.target.value; } })),
      ...field('What they said', id => h('textarea', { id, rows: 5, maxLength: 400, required: true, value: d.text, oninput: e => { d.text = e.target.value; } })),
      ...field('Words to highlight', id => h('input', { id, value: d.mark, maxLength: 200, oninput: e => { d.mark = e.target.value; } }), 'Copy a few words exactly from the review, or leave empty'),
      ...field('Which products is it about?', rangePick(d.see, v => { d.see = v; })),
    ], async why => { if (d.mark && !d.text.includes(d.mark.trim())) { why.textContent = 'The highlighted words are not in the review. Copy them exactly.'; return; } d.mark = d.mark.trim(); await tryWith(put('reviews', r, d), why); }, remove('reviews', r));
  }
  function editQuestion(x) {
    const d = copy(x || { q: '', a: '' });
    panel(x ? 'Edit question' : 'Add a question', [
      ...field('Question', id => h('input', { id, value: d.q, maxLength: 160, required: true, oninput: e => { d.q = e.target.value; } })),
      ...field('Answer', id => h('textarea', { id, rows: 6, maxLength: 800, required: true, value: d.a, oninput: e => { d.a = e.target.value; } })),
    ], why => tryWith(put('questions', x, d), why), remove('questions', x));
  }

  open();
}
