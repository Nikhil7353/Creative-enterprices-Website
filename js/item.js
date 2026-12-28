// A product page. html() writes it, start() makes it work.
const Item = (() => {
  const BIG = ['Load capacity', 'Capacity', 'Platform', 'Size', 'Seats', 'Cylinders', 'Shelves', 'Drawers', 'Weight', 'Length', 'Width', 'Wheels'];
  const range = p => RANGES.find(r => r[0] === p.range);
  const quote = (p, n) => `Hello Creative Enterprises, please send me a quote for: ${p.name}, ${n} ${n === 1 ? 'piece' : 'pieces'}.`;

  function html(p, maker = '') {
    // Up to three short facts in large type, everything else in the list
    let big = BIG.filter(k => p.spec[k] && p.spec[k].length <= 15).slice(0, 3); if (big[0] === 'Wheels') big = [];
    const rest = Object.entries(p.spec).filter(([k]) => !big.includes(k));
    const same = PRODUCTS.filter(x => x.range === p.range && x !== p), i = same.findIndex(x => PRODUCTS.indexOf(x) > PRODUCTS.indexOf(p));
    const more = [...same.slice(Math.max(0, i)), ...same.slice(0, Math.max(0, i))].slice(0, 4);
    return `<div class="buy">
  <div class="shot"><img src="${Shop.pic(p.id)}" alt="${p.name}"></div>
  <div class="info">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="${Shop.home('products')}">Products</a><a href="${Shop.home('products-' + p.range)}">${range(p)[1]}</a></nav>
    <h1>${p.name}</h1>
    <p class="lead">${p.text}</p>
    ${big.length ? `<ul class="facts">${big.map(k => `<li><b>${p.spec[k]}</b> ${k}</li>`).join('')}</ul>` : ''}
    ${rest.length ? `<dl>${rest.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
    <p class="cost">${Shop.price(p)}${p.price ? '<small>Price for one piece. We confirm it in your quote.</small>' : '<small>We send the price for your size and quantity.</small>'}</p>
    <div class="order"><div class="count" role="group" aria-label="Quantity"><button type="button" id="less" aria-label="One less">−</button><output id="many">1</output><button type="button" id="plus" aria-label="One more">+</button></div><a class="btn go" id="put" role="button" href="${Shop.home('contact')}">Add to enquiry</a><a class="btn line" id="chat" target="_blank" rel="noopener" href="${Shop.wa(quote(p, 1))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>Ask on WhatsApp</a></div>
    <p class="done" id="done" aria-live="polite"></p>
  </div>
</div>
<div id="slot">${maker}</div>
<section class="band next"><div class="top-line"><h2>More ${range(p)[1].toLowerCase()}</h2><p><a href="${Shop.home('products')}">See all ${PRODUCTS.length} products</a></p></div><div class="grid" id="more">${more.map(Shop.card).join('')}</div></section>
<section class="band help"><h2>Not sure which one fits?</h2><p>Tell us what you move and how much it weighs. We will suggest a trolley or build one for you.</p><p class="acts"><a class="btn ink" href="tel:+${INFO.phone}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>Call ${Shop.phone(INFO.phone)}</a><a class="btn ink2" href="${Shop.wa(`Hello Creative Enterprises, I need help choosing. I am looking at: ${p.name}.`)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>WhatsApp us</a></p></section>`;
  }

  function start(p) {
    const $ = id => document.getElementById(id), B = Shop.basket; let n = B[p.id] || 1;
    const read = () => {
      const on = B[p.id]; if (on) n = on;
      $('many').textContent = n; $('less').disabled = n === 1; $('chat').href = Shop.wa(quote(p, n));
      $('put').textContent = on ? 'Go to my enquiry' : 'Add to enquiry';
      $('done').innerHTML = on ? `${on} in your enquiry. <button type="button" id="undo">Remove</button>` : '';
      if (on) $('undo').onclick = () => { Shop.set(p.id, 0); $('put').focus(); };
      document.querySelectorAll('#more .card').forEach(c => { const b = c.querySelector('[data-add]'); b.outerHTML = Shop.addBtn(b.dataset.add); });
    };
    const step = d => () => { n = Math.max(1, n + d); if (B[p.id]) Shop.set(p.id, n); else read(); };
    $('less').onclick = step(-1); $('plus').onclick = step(1);
    $('put').onclick = e => { if (B[p.id]) return; e.preventDefault(); Shop.fly(document.querySelector('.shot img')); Shop.set(p.id, n); };
    if (!Shop.calm && matchMedia('(hover:hover)').matches) { // move over the photo to look closer
      const s = document.querySelector('.shot'), im = s.querySelector('img');
      s.onpointermove = e => { const r = s.getBoundingClientRect(); im.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; im.style.transform = 'scale(1.7)'; };
      s.onpointerleave = () => { im.style.transform = ''; };
    }
    read(); Shop.listeners.push(read);
    return () => Shop.listeners.splice(Shop.listeners.indexOf(read), 1);
  }

  if (typeof document !== 'undefined' && document.body.dataset.item) {
    const p = Shop.byId[document.body.dataset.item]; start(p);
    if (document.getElementById('make')) { Maker.fit(p); document.getElementById('askcustom').onclick = () => Shop.addBuild(document.getElementById('make').dataset.kind, document.getElementById('make').dataset.text); }
  }
  return { html, start };
})();
if (typeof module !== 'undefined') module.exports = Item;
