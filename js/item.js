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
    <div class="order"><div class="count" role="group" aria-label="Quantity"><button type="button" id="less" aria-label="One less">−</button><output id="many">1</output><button type="button" id="plus" aria-label="One more">+</button></div><a class="btn go" id="put" role="button" href="${Shop.home('contact')}">Add to enquiry</a><a class="btn line" id="chat" target="_blank" rel="noopener" href="${Shop.wa(quote(p, 1))}">Ask on WhatsApp</a></div>
    <p class="done" id="done" aria-live="polite"></p>
  </div>
</div>
<div id="slot">${maker}</div>
<section class="band next"><div class="top-line"><h2>More ${range(p)[1].toLowerCase()}</h2><p><a href="${Shop.home('products')}">See all ${PRODUCTS.length} products</a></p></div><div class="grid" id="more">${more.map(Shop.card).join('')}</div></section>
<section class="band help"><h2>Not sure which one fits?</h2><p>Tell us what you move and how much it weighs. We will suggest a trolley or build one for you.</p><p class="acts"><a class="btn ink" href="tel:+${Shop.PHONE}">Call +91 85304 42227</a><a class="btn ink2" href="${Shop.wa(`Hello Creative Enterprises, I need help choosing. I am looking at: ${p.name}.`)}" target="_blank" rel="noopener">WhatsApp us</a></p></section>`;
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
