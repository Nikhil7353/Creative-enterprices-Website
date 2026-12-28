// Used by the home page and by every product page: prices, cards, the enquiry basket, header and footer.
const Shop = (() => {
  const live = typeof document !== 'undefined'; // false while tools/build.js writes the product pages
  const $ = id => document.getElementById(id);
  const root = live ? document.documentElement.dataset.root || '' : '../';
  const calm = live && matchMedia('(prefers-reduced-motion:reduce)').matches;
  const PHONE = INFO.whatsapp || INFO.phone; // the number that WhatsApp opens
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const phone = n => /^91\d{10}$/.test(n) ? `+91 ${n.slice(2, 7)} ${n.slice(7)}` : `+${n}`;
  const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`; };
  // "Friday to Wednesday" when the open days follow each other, otherwise their names
  const openDays = () => {
    const open = DAYS.map((_, i) => !INFO.closed.includes(i)), starts = open.flatMap((o, i) => o && !open[(i + 6) % 7] ? [i] : []), n = open.filter(Boolean).length;
    if (n === 7) return 'Every day'; const names = open.flatMap((o, i) => o ? [DAYS[i]] : []);
    return starts.length === 1 && n > 2 ? `${DAYS[starts[0]]} to ${DAYS[(starts[0] + n - 1) % 7]}` : names.join(', ');
  };
  const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  const store = { // remembers the enquiry on this device; the site works without it
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage is off */ } },
  };
  const basket = Object.fromEntries(Object.entries(live ? store.get('ce-enquiry', {}) : {}).filter(([id, n]) => byId[id] && n > 0));
  const FACTS = [['Load capacity', v => 'Carries ' + v], ['Capacity', v => 'Holds ' + v], ['Seats', v => `Seats ${v}`], ['Cylinders', v => v === '1' ? 'One cylinder' : `${v} cylinders`], ['Shelves', v => `${v} shelves`], ['Drawers', v => `${v} drawers`], ['Platform', v => v], ['Mount', v => `${v} mounted`.replace('Floor or wall mounted', 'Floor or wall')], ['Material', v => v], ['Build', v => v], ['Size', v => v]];

  const S = {
    byId, store, basket, calm, PHONE, DAYS, phone, clock, listeners: [],
    draft: live ? store.get('ce-draft', {}) : {},
    // Photos added on the admin page live at /media/
    pic: id => byId[id]?.img ? `/media/${byId[id].img}-p` : `${root}img/p/${id}.webp`, thumb: id => byId[id]?.img ? `/media/${byId[id].img}-c` : `${root}img/c/${id}.webp`,
    page: id => `${root}product/${id}.html`,
    home: hash => `${root}index.html#${hash}`,
    price: p => p.price ? `<span class="price">₹${p.price.toLocaleString('en-IN')}</span>` : '<span class="price askp">Ask for price</span>',
    wa: text => `https://wa.me/${PHONE}${text ? '?text=' + encodeURIComponent(text) : ''}`,
    // Two facts for the card, the most useful first
    brief: p => FACTS.filter(([k]) => p.spec[k]).slice(0, 2).map(([k, f], i) => i ? f(p.spec[k]).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()) : f(p.spec[k])).join(', '),
    addBtn: id => `<button class="add ${basket[id] ? 'in' : ''}" data-add="${id}" aria-label="${basket[id] ? 'Remove' : 'Add'} ${byId[id].name} ${basket[id] ? 'from' : 'to'} enquiry">${basket[id] ? 'Added' : 'Add'}</button>`,
    card: p => `<article class="card" style="--n:p-${p.id}"><a class="pic${p.photo ? ' full' : ''}" href="${S.page(p.id)}" tabindex="-1" aria-hidden="true"><img src="${S.thumb(p.id)}" alt="" loading="lazy"></a><h3><a href="${S.page(p.id)}">${p.name}</a></h3><p>${S.brief(p)}</p><footer>${S.price(p)}${S.addBtn(p.id)}</footer></article>`,
    set(id, n) { if (n > 0) basket[id] = n; else delete basket[id]; S.save(id); },
    save(id) { store.set('ce-enquiry', basket); const n = Object.keys(basket).length; $('count').textContent = n; $('count').hidden = !n; S.listeners.forEach(f => f(id)); },
    // A custom size becomes one line of the enquiry; the same product again replaces its line
    addBuild(kind, text) {
      const d = S.draft, rest = (d.need || '').split('\n').filter(l => l.trim() && !l.startsWith(kind));
      d.need = [text, ...rest].join('\n'); d.pick = [...new Set([...(d.pick || []), 'Custom size'])]; store.set('ce-draft', d);
    },
    // A copy of the photo flies to the enquiry button
    fly(img) {
      const to = document.querySelector('.enq'); if (calm || !img) return;
      const a = img.getBoundingClientRect(), b = to.getBoundingClientRect(), g = img.cloneNode();
      g.removeAttribute('style'); g.className = 'ghost'; g.alt = '';
      Object.assign(g.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
      document.body.append(g);
      const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2, s = 40 / a.width;
      g.animate([{ transform: 'none' }, { transform: `translate(${dx * .35}px,${dy * .35 - 90}px) scale(${.45 + s / 2}) rotate(-8deg)`, offset: .45 }, { transform: `translate(${dx}px,${dy}px) scale(${s}) rotate(6deg)`, opacity: .4 }], { duration: 750, easing: 'cubic-bezier(.4,0,.3,1)' }).onfinish = () => {
        g.remove(); to.classList.remove('bump'); void to.offsetWidth; to.classList.add('bump');
      };
    },
  };
  if (!live) return S;

  if (NOTICE) { const n = document.createElement('p'); n.className = 'notice'; n.textContent = NOTICE; document.querySelector('header').before(n); }

  // Business details from the admin page. Every place that shows one is marked with data-info
  const hours = `${openDays()}, ${clock(INFO.open)} to ${clock(INFO.close)}`, show = { ...INFO, hours, closed: INFO.closed.map(i => DAYS[i]).join(', '), person: [INFO.person, INFO.role].filter(Boolean).join(', ') };
  document.querySelectorAll('a[href^="tel:"]').forEach(a => { a.href = `tel:+${INFO.phone}`; });
  document.querySelectorAll('a[href^="mailto:"]').forEach(a => { a.href = `mailto:${INFO.email}`; });
  document.querySelectorAll('[data-info]').forEach(e => {
    const k = e.dataset.info, v = show[k];
    if (k === 'about') return e.replaceChildren(...v.map(t => Object.assign(document.createElement('p'), { textContent: t })));
    (e.closest('dl>div') && k !== 'phone2' ? e.closest('dl>div') : e).hidden = !v; if (!v) return;
    if (e.classList.contains('soc')) e.href = v;
    else if (k === 'phone' || k === 'phone2') { e.textContent = phone(v); if (e.tagName === 'A') e.href = `tel:+${v}`; }
    else if (k === 'email') e.replaceChildren(...v.split(/(?=\d+@|@)/).flatMap((t, i) => i ? [document.createElement('wbr'), t] : [t]));
    else e.textContent = v;
  });
  const map = document.querySelector('.where iframe');
  if (map && !map.src.includes(`!2d${INFO.map.split(',')[1]}!3d${INFO.map.split(',')[0]}!`)) { map.src = `https://www.google.com/maps?q=${INFO.map}&z=16&output=embed`; }
  document.querySelectorAll('a[href*="google.com/maps/"]').forEach(a => { a.href = a.href.replace(/(destination|query)=[^&]*/, `$1=${INFO.map}`); });
  const facts = [...document.querySelectorAll('script[type="application/ld+json"]')].find(s => s.textContent.includes('LocalBusiness'));
  if (facts) { const f = JSON.parse(facts.textContent); Object.assign(f, { telephone: `+${INFO.phone}`, email: INFO.email, sameAs: [INFO.facebook, INFO.instagram, INFO.linkedin, INFO.youtube].filter(Boolean) });
    Object.assign(f.openingHoursSpecification, { dayOfWeek: DAYS.filter((_, i) => !INFO.closed.includes(i)), opens: INFO.open, closes: INFO.close }); if (LIVE) f.address = INFO.address; facts.textContent = JSON.stringify(f); }

  $('menu').onclick = () => $('menu').setAttribute('aria-expanded', $('nav').classList.toggle('open'));
  document.querySelectorAll('[data-wa]').forEach(a => { a.href = S.wa('Hello Creative Enterprises, I have an enquiry.'); a.target = '_blank'; a.rel = 'noopener'; });
  $('yr').textContent = new Date().getFullYear();
  addEventListener('click', e => {
    if (e.target.closest('#nav a')) { $('nav').classList.remove('open'); $('menu').setAttribute('aria-expanded', false); }
    const b = e.target.closest('[data-add]'), link = e.target.closest('.card a');
    if (b) { const id = b.dataset.add, on = basket[id]; if (!on) S.fly(b.closest('.card').querySelector('img')); S.set(id, on ? 0 : 1); document.querySelector(`.card [data-add="${id}"]`)?.focus({ preventScroll: true }); }
    // The card photo grows into the photo on the product page, where the browser can do it
    if (link) { document.querySelectorAll('.card img').forEach(i => { i.style.viewTransitionName = ''; }); link.closest('.card').querySelector('img').style.viewTransitionName = 'photo'; }
  });
  S.save();
  return S;
})();
