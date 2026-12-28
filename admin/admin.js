// The admin page. Everything is edited here first and goes to the website when Save is pressed.
// Text from visitors and from the catalogue is always added as text, never as HTML.
{
  const $ = id => document.getElementById(id);
  const h = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith('on') || k in e) e[k] = v; else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
    e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false)); return e;
  };
  const copy = v => JSON.parse(JSON.stringify(v)), text = v => JSON.stringify(v);
  let base, original = {}, work, saved, etag = '', asks = { list: [], total: 0 }, tab = location.hash.slice(1), find = '', kind = '', oldAsks = false, page = 1, askPage = 1, keys = [];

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
    e.preventDefault(); $('why').textContent = ''; if ($('password').type === 'text') $('peek').click();
    try { await call('login', 'POST', { password: $('password').value }); $('password').value = ''; if (work) { $('door').hidden = true; $('app').hidden = false; bar(); } else await open(); }
    catch (x) { NEEDS[x.message] ? door(x.message) : ($('why').textContent = x.message, $('password').select()); }
  };
  $('peek').onclick = () => { const on = $('password').type === 'password'; $('password').type = on ? 'text' : 'password'; $('peek').textContent = on ? 'Hide' : 'Show'; $('peek').setAttribute('aria-pressed', on); $('password').focus(); };
  $('leave').onclick = async () => { if (dirty() && !$('leave').dataset.sure) { $('leave').dataset.sure = 1; $('leave').lastChild.textContent = 'Leave unsaved?'; return; } saved = text(work); await call('admin/logout', 'POST').catch(() => {}); location.reload(); };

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
      reviews: copy(changes.reviews || base.REVIEWS), questions: copy(changes.questions || base.QUESTIONS), notice: copy(changes.notice || { on: false, text: '' }), info: copy({ ...base.INFO, ...changes.info }),
    };
    etag = tag; saved = text(work);
    keys = [...new Set(base.PRODUCTS.flatMap(p => Object.keys(p.spec)))].sort();
  }

  // Saving: only what differs from the starting content is sent
  const alike = (a, b) => { const flat = p => text([p.name, p.range, p.price ?? null, p.text, Object.entries(p.spec), !!p.photo, p.img || '', !!p.hidden, !!p.first]); return flat(a) === flat(b); };
  const changesNow = () => ({
    products: Object.fromEntries(work.products.filter(p => !original[p.id] || !alike(p, original[p.id])).map(({ id, ...p }) => [id, p])),
    ...(text(work.reviews) !== text(base.REVIEWS) && { reviews: work.reviews }), ...(text(work.questions) !== text(base.QUESTIONS) && { questions: work.questions }), ...(text(work.info) !== text(base.INFO) && { info: work.info }), notice: work.notice,
  });
  const dirty = () => text(work) !== saved;
  const bar = () => {
    const was = JSON.parse(saved), old = Object.fromEntries(was.products.map(p => [p.id, text(p)]));
    const n = work.products.filter(p => old[p.id] !== text(p)).length + was.products.filter(p => !work.products.some(x => x.id === p.id)).length + ['reviews', 'questions', 'notice', 'info'].filter(k => text(was[k]) !== text(work[k])).length;
    delete $('leave').dataset.sure; $('leave').lastChild.textContent = 'Sign out';
    $('bar').hidden = !dirty(); $('count').textContent = `${n} ${n === 1 ? 'change' : 'changes'} not saved`;
  };
  async function save() {
    if (work.notice.on && /\[(date|festival)\]/.test(work.notice.text)) throw new Error('Fill in the words in [ ] in your notice first.');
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
  const ICON = { products: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', asks: 'M4 5h16v11H9l-5 4z', reviews: 'M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 17l-5.6 3 1.3-6.2L3 9.5l6.3-.7z', questions: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.1M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19z', notice: 'M4 10v4h3l8 5V5L7 10zM18.5 9a4 4 0 0 1 0 6', info: 'M4 21V6l8-3 8 3v15M9 21v-4h6v4M8.500 9h1M14.500 9h1M8.500 13h1M14.500 13h1M2.500 21h19' };
  const NAMES = { products: 'Products', asks: 'Enquiries', reviews: 'Reviews', questions: 'Questions', notice: 'Notice', info: 'Details' };
  if (!NAMES[tab]) tab = 'products';
  const goTo = k => { tab = k; history.replaceState(null, '', `#${k}`); draw(); scrollTo(0, 0); $('view').focus({ preventScroll: true }); };
  function icon(d) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; }
  function tabs() {
    const fresh = asks.list.filter(a => !a.done).length;
    $('tabs').replaceChildren(...Object.keys(NAMES).map(k => h('button', { type: 'button', 'aria-current': k === tab && 'page', onclick: () => goTo(k) }, icon(ICON[k]), NAMES[k], k === 'asks' && fresh ? h('b', { 'aria-label': `${fresh} open` }, String(fresh)) : null)));
  }
  const head = (title, about, ...more) => h('div', { className: 'head' }, h('h1', {}, title), ...more, h('p', {}, about));
  function draw() { document.title = `${NAMES[tab]} | Website admin`; tabs(); $('view').replaceChildren(...PAGES[tab]()); bar(); }

  const empty = (i, title, about, more) => h('div', { className: 'none' }, h('i', {}, icon(ICON[i])), h('h2', {}, title), h('p', {}, about), more);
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

  const marked = r => { const i = r.mark ? r.text.indexOf(r.mark) : -1; return i < 0 ? [r.text] : [r.text.slice(0, i), h('mark', {}, r.mark), r.text.slice(i + r.mark.length)]; };

  const PAGES = {
    products() {
      const list = h('ul', { className: 'rows' }), nothing = h('p', { className: 'none' }, 'No product matches that. Try a shorter word, or choose All ranges.'), total = h('p', {}), foot = h('div', {});
      const fill = () => {
        const words = find.toLowerCase().split(/\s+/).filter(Boolean);
        const show = work.products.filter(p => (!kind || (kind === 'hidden' ? p.hidden : kind === 'ask' ? !p.price : p.range === kind)) && words.every(w => `${p.name} ${rangeName(p.range)} ${Object.values(p.spec).join(' ')}`.toLowerCase().includes(w)));
        const pg = pages(show, page, to => { page = to; fill(); }); page = pg.now; foot.replaceChildren(pg.nav);
        total.textContent = `Showing ${pg.text} products. Leave a price empty to show "Ask for price".`;
        list.hidden = !show.length; nothing.hidden = !!show.length;
        list.replaceChildren(...pg.part.map(p => {
          const row = h('li', { className: p.hidden ? 'off' : '' },
            h('img', { src: thumb(p), alt: '', loading: 'lazy', className: p.photo ? 'full' : '' }),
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
      const count = v => work.products.filter(p => !v || (v === 'hidden' ? p.hidden : v === 'ask' ? !p.price : p.range === v)).length;
      const pick = Pick(h('select', { 'aria-label': 'Range', onchange: e => { kind = e.target.value; page = 1; fill(); } }, ...[['', 'All ranges'], ...base.RANGES, ['hidden', 'Hidden products'], ['ask', 'No price yet']].map(([v, n]) => h('option', { value: v, selected: v === kind, 'data-note': String(count(v)) }, n))));
      fill();
      const top = head('Products', '', h('button', { type: 'button', className: 'btn go', onclick: () => editProduct() }, 'Add a product')); top.lastChild.replaceWith(total);
      return [top, h('div', { className: 'tools' }, search, pick), list, nothing, foot];
    },

    asks() {
      const show = asks.list.filter(a => !!a.done === oldAsks), when = t => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
      const pg = pages(show, askPage, to => { askPage = to; draw(); }); askPage = pg.now;
      const mark = async (a, done) => { try { await call(`admin/enquiries/${a.key}`, 'PATCH', { done }); a.done = done; draw(); } catch (e) { say(e.message); } };
      return [head('Enquiries', 'A copy is kept when a visitor opens their enquiry in WhatsApp or email. They may not have pressed send there, so check your WhatsApp too.'),
        h('div', { className: 'views' }, ...[[false, 'New'], [true, 'Done']].map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v === oldAsks), onclick: () => { oldAsks = v; askPage = 1; draw(); } }, `${n} (${asks.list.filter(a => !!a.done === v).length})`))),
        show.length ? h('ul', { className: 'asks' }, ...pg.part.map(a => {
          const digits = (a.phone || '').replace(/\D/g, ''), full = digits.length === 10 ? '91' + digits : digits;
          return h('li', { className: a.done ? 'old' : '' }, h('header', {}, h('b', {}, a.name || 'No name given'), h('small', {}, `${when(a.at)}, opened in ${a.way}`)), h('small', {}, [a.place, a.phone].filter(Boolean).join(', ') || 'No place or phone number given'), h('pre', {}, a.text),
            h('div', { className: 'acts' }, full.length > 9 && h('a', { className: 'btn go', href: `https://wa.me/${full}`, target: '_blank', rel: 'noopener' }, 'WhatsApp'), full.length > 9 && h('a', { className: 'btn line', href: `tel:+${full}` }, 'Call'),
              h('button', { type: 'button', className: 'btn line', onclick: () => mark(a, !a.done) }, a.done ? 'Move back to new' : 'Mark as done'),
              h('button', { type: 'button', className: 'quiet', onclick: e => sure(e.target, 'Delete', async () => { try { await call(`admin/enquiries/${a.key}`, 'DELETE'); asks.list = asks.list.filter(x => x !== a); asks.total--; draw(); } catch (x) { say(x.message); } }) }, 'Delete')));
        })) : oldAsks ? empty('asks', 'Nothing marked as done yet', 'When you have answered a customer, press Mark as done and the enquiry moves here.')
          : empty('asks', asks.total ? 'You are up to date' : 'No enquiries yet', 'When a visitor fills in the enquiry form and opens WhatsApp or email, their message and phone number show here. To see how it works, send yourself a test.', h('a', { className: 'btn line', href: '/#contact', target: '_blank', rel: 'noopener' }, 'Open the enquiry form')),
        pg.nav || null,
        asks.total > asks.list.length && h('p', {}, `Showing the newest ${asks.list.length} of ${asks.total}. Delete old ones to see the rest.`)].filter(Boolean);
    },

    reviews: () => [head('Reviews', `${work.reviews.length} on the home page, in this order. The shaded words are highlighted on the website.`, h('button', { type: 'button', className: 'btn go', onclick: () => editReview() }, 'Add a review')),
      ordered(work.reviews, r => [h('img', { src: r.img ? (r.img[0] === '/' ? r.img : `/${r.img}`) : `/img/c/${base.RANGES.find(x => x[0] === r.see)[2]}.webp`, alt: '', className: r.photo ? 'full' : '' }), h('div', {}, h('b', {}, r.name), h('span', { className: 'tag' }, rangeName(r.see)), h('p', {}, ...marked(r)))], editReview, 'rows words pics')],
    questions: () => [head('Questions', `${work.questions.length} on the home page, in this order. The first one is open when the page loads.`, h('button', { type: 'button', className: 'btn go', onclick: () => editQuestion() }, 'Add a question')),
      ordered(work.questions, x => [h('div', {}, h('b', {}, x.q), h('p', {}, x.a))], editQuestion, 'rows words')],

    notice() {
      const n = work.notice, strip = h('p', { className: 'strip' }), left = h('small', {}), state = h('p', { className: 'state' }), was = JSON.parse(saved).notice;
      const see = () => {
        strip.textContent = n.text || 'Your notice shows here'; strip.classList.toggle('dim', !n.on || !n.text.trim()); left.textContent = `${n.text.length} of 160 letters`;
        const live = was.on && was.text; state.textContent = live ? 'Showing on the website now' : 'Not showing on the website'; state.classList.toggle('on', !!live); bar();
      };
      const box = h('textarea', { id: 'ntext', rows: 3, maxLength: 160, value: n.text, placeholder: 'Write one short line', oninput: e => { n.text = e.target.value; see(); } });
      const on = toggle('Show it on the website', n.on, v => { n.on = v; see(); });
      const ready = ['We are closed on [date] for [festival].', 'We are open on Thursday this week, 9 am to 5:30 pm.', 'New products added. See them in Products.'].map(t => h('button', { type: 'button', onclick: () => { n.text = box.value = t; n.on = on.querySelector('input').checked = true; see(); box.focus(); const i = t.indexOf('['); if (i > -1) box.setSelectionRange(i, t.indexOf(']') + 1); } }, t));
      see();
      return [head('Notice', 'One line above the menu on every page, for holidays or offers.'), h('div', { className: 'pair' },
        h('div', { className: 'panel' }, state, h('label', { htmlFor: 'ntext' }, 'Notice text'), box, left, on, h('p', { className: 'lab' }, 'Start from a ready line'), h('div', { className: 'ready' }, ...ready)),
        h('div', { className: 'panel' }, h('p', { className: 'lab' }, 'How it looks'), h('div', { className: 'mock', 'aria-hidden': 'true' }, strip, h('div', {}, h('img', { src: '/img/logo.webp', alt: '' }), h('b', {}, 'Creative Enterprises'), h('i'), h('i'), h('i')), h('p', {}, 'Trolleys, racks and carts, built in Pune')), h('p', { className: 'tip' }, 'Visitors see it after you turn it on and press Save to website.')))];
    },

    info() {
      const d = work.info, set = (k, v) => { d[k] = v; bar(); };
      const line = (k, label, hint, more = {}) => field(label, id => h('input', { id, value: d[k], maxLength: 300, oninput: e => set(k, e.target.value), ...more }), hint);
      const shown = n => /^91\d{10}$/.test(n) ? `+91 ${n.slice(2, 7)} ${n.slice(7)}` : n && /^\d+$/.test(n) ? `+${n}` : n;
      const tel = (k, label, hint, holder = '') => line(k, label, hint, { type: 'tel', value: shown(d[k]), placeholder: holder });
      const times = [...Array(48).keys()].map(i => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`), say12 = t => `${+t.slice(0, 2) % 12 || 12}:${t.slice(3)} ${t < '12' ? 'am' : 'pm'}`;
      const clock = (k, label) => h('div', {}, ...field(label, id => h('select', { id, onchange: e => set(k, e.target.value) }, ...[...new Set([...times, d[k]])].sort().map(t => h('option', { value: t, selected: t === d[k] }, say12(t))))));
      const days = h('div', { className: 'days', role: 'group', 'aria-label': 'Closed on' }, ...['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((n, i) => h('button', { type: 'button', 'aria-pressed': String(d.closed.includes(i)), onclick: e => { const on = !d.closed.includes(i); set('closed', on ? [...d.closed, i].sort() : d.closed.filter(x => x !== i)); e.target.setAttribute('aria-pressed', on); } }, n)));
      const look = h('a', { target: '_blank', rel: 'noopener', href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.map)}` }, 'See this place on Google Maps');
      const part = (title, about, ...body) => h('section', { className: 'panel' }, h('h2', {}, title), about && h('small', {}, about), ...body.flat());
      const page = h('div', { className: 'info' },
        part('Contact', 'Used by every Call, WhatsApp and email button.', tel('phone', 'Phone number'), tel('phone2', 'Second phone number', 'Optional'), tel('whatsapp', 'WhatsApp number', 'Only if it is different', 'Same as the phone number'), line('email', 'Email', '', { type: 'email', maxLength: 100 })),
        part('Contact person', 'Optional. Shown beside the address. Leave it empty to hide it.', line('person', 'Name', '', { maxLength: 60 }), line('role', 'Role', 'Such as Owner or Sales', { maxLength: 60 }), h('h2', {}, 'Opening hours'), h('div', { className: 'two' }, clock('open', 'Opens'), clock('close', 'Closes')), h('p', { className: 'lab' }, 'Closed on'), days),
        part('Address and map', '', field('Address', id => h('textarea', { id, rows: 3, maxLength: 240, value: d.address, oninput: e => set('address', e.target.value) })), line('map', 'Map location', '', { oninput: e => { set('map', e.target.value); look.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.target.value)}`; } }), h('small', {}, 'In Google Maps on a laptop, right click your building and click the two numbers to copy them. Paste them here.'), h('p', {}, look)),
        part('Social links', 'Leave one empty to hide its icon.', line('facebook', 'Facebook'), line('instagram', 'Instagram'), line('linkedin', 'LinkedIn'), line('youtube', 'YouTube', 'Your channel')),
        h('section', { className: 'panel wide' }, h('h2', {}, 'About the business'), ...field('About text', id => h('textarea', { id, rows: 6, maxLength: 2400, value: d.about.join('\n\n'), oninput: e => set('about', e.target.value.split(/\n\s*\n/).map(t => t.trim()).filter(Boolean)) }), 'Leave an empty line to start a new paragraph'), h('div', { className: 'two' }, h('div', {}, ...line('gst', 'GST number', '', { maxLength: 20 })), h('div', {}, ...line('payment', 'Payment', 'Ways to pay', { maxLength: 120 })))));
      page.querySelectorAll('select').forEach(Pick);
      return [head('Details', 'Your phone number, address, opening hours and links. Change anything, then press Save to website at the bottom.'), page];
    },
  };

  // Lists with an order: move up, move down, edit
  const ordered = (list, body, edit, cls) => h('ul', { className: cls }, ...list.map((x, i) => {
    const move = d => () => { [list[i], list[i + d]] = [list[i + d], list[i]]; draw(); };
    return h('li', {}, h('span', { className: 'no' }, String(i + 1)), ...body(x), h('div', { className: 'acts' }, h('div', { className: 'move' }, h('button', { type: 'button', className: 'up', title: 'Move up', 'aria-label': 'Move up', disabled: !i, onclick: move(-1) }, '↑'), h('button', { type: 'button', className: 'up', title: 'Move down', 'aria-label': 'Move down', disabled: i === list.length - 1, onclick: move(1) }, '↓')), h('button', { type: 'button', className: 'btn line', onclick: () => edit(x) }, 'Edit')));
  }));
  // The first press asks, the second does it
  function sure(b, word, go) { if (b.dataset.sure) return go(); b.dataset.sure = 1; b.textContent = `${word} for good?`; setTimeout(() => { delete b.dataset.sure; b.textContent = word; }, 4000); }

  // Side panel
  function panel(title, body, onsave, extra) {
    const why = h('p', { className: 'bad', role: 'alert' }), go = h('button', { className: 'btn go' }, 'Save to website');
    const f = h('form', { onsubmit: async e => { e.preventDefault(); if (go.disabled) return; why.textContent = ''; go.disabled = true; await onsave(why); go.disabled = false; } },
      h('div', { className: 'top' }, h('h2', {}, title), h('button', { type: 'button', className: 'x', 'aria-label': 'Close', onclick: () => $('edit').close() }, '×')), ...body,
      h('div', { className: 'feet' }, why, go, h('button', { type: 'button', className: 'btn line', onclick: () => $('edit').close() }, 'Cancel'), extra?.(why)));
    $('edit').replaceChildren(f); f.querySelectorAll('select').forEach(Pick); $('edit').showModal(); $('edit').scrollTop = 0; return go;
  }
  let n = 0;
  const field = (label, make, hint) => { const id = `f${++n}`, e = make(id); return [h('label', { htmlFor: id }, label, hint ? h('small', {}, ` ${hint}`) : null), e]; };
  const rangePick = (v, set) => id => h('select', { id, onchange: e => set(e.target.value) }, ...base.RANGES.map(([k, t, img]) => h('option', { value: k, selected: k === v, 'data-img': `/img/c/${img}.webp` }, t)));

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
    const specs = h('div'), drawSpecs = () => specs.replaceChildren(...rows.map((r, i) => h('div', { className: 'spec' }, Pick.suggest(h('input', { value: r[0], maxLength: 40, placeholder: 'Name', 'aria-label': 'Detail name', oninput: e => { r[0] = e.target.value; } }), keys), h('input', { value: r[1], maxLength: 120, placeholder: 'Value', 'aria-label': `Value of ${r[0] || 'detail'}`, oninput: e => { r[1] = e.target.value; } }), h('button', { type: 'button', className: 'x', 'aria-label': `Remove ${r[0] || 'detail'}`, onclick: () => { rows.splice(i, 1); drawSpecs(); } }, '×'))));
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
