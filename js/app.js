{
  const $ = id => document.getElementById(id);
  const { byId, basket, calm, thumb: pic, wa, store, draft } = Shop, MAIL = 'creativeenterprises1992@gmail.com';

  // Client logos
  const CLIENTS = ['Godrej', 'Bharat Forge', 'Client logo', 'Blumuno', 'Adler Pelzer Group', 'Wissen Baum', 'Dali & Samir Engineering', 'Gensol', 'Jyoti', 'Avtech', 'Prommada'];
  $('logos').innerHTML = CLIENTS.map((n, i) => `<img src="img/client${i + 1}.webp" alt="${n.replace('&', '&amp;')}">`).join('');

  // Catalogue
  let range = '', all = false;
  $('ranges').innerHTML = RANGES.map(([k, n, img]) => `<button data-range="${k}" aria-pressed="false"><img src="${pic(img)}" alt="">${n}<small>${PRODUCTS.filter(p => p.range === k).length} products</small></button>`).join('');

  function draw() {
    const words = $('q').value.toLowerCase().split(/\s+/).filter(Boolean);
    let list = PRODUCTS.filter(p => {
      const hay = [p.name, p.text, RANGES.find(r => r[0] === p.range)[1], ...Object.entries(p.spec).flat()].join(' ').toLowerCase();
      return (!range || p.range === range) && words.every(w => hay.includes(w));
    });
    const dir = $('sort').value;
    if (dir) list = [...list].sort((a, b) => !a.price - !b.price || (dir === 'up' ? a.price - b.price : b.price - a.price));
    const few = innerWidth <= 560 ? 8 : 12;
    const short = !range && !words.length && !all;
    const total = list.length;
    if (short && !dir) { const two = RANGES.map(r => PRODUCTS.filter(p => p.range === r[0])); list = few < 12 ? [0, 1].flatMap(i => two.map(t => t[i])).slice(0, few) : two.flatMap(t => t.slice(0, 2)).slice(0, few); }
    else if (short) list = list.slice(0, few);
    $('found').textContent = short ? `Showing ${list.length} of ${total}` : `${total} ${total === 1 ? 'product' : 'products'}`;
    $('all').parentElement.hidden = !short;
    $('all').textContent = `Show all ${PRODUCTS.length} products`;
    $('grid').innerHTML = list.map(Shop.card).join('')
      || '<p class="none">Nothing matches that search. Try a shorter word, or ask us to make it for you.</p>';
    document.querySelectorAll('[data-range]').forEach(b => b.setAttribute('aria-pressed', b.dataset.range === range));
  }
  // Cards glide to their new places where the browser can do it
  function glide(change, cls) {
    if (calm || !document.startViewTransition) return change();
    document.documentElement.classList.toggle('vt-grid', cls === 'vt-grid');
    const t = document.startViewTransition(change);
    t.ready.catch(() => {}); t.finished.finally(() => document.documentElement.classList.remove('vt-grid'));
    return t;
  }
  $('q').oninput = draw;
  $('sort').onchange = () => glide(draw, 'vt-grid');
  $('all').onclick = () => glide(() => { all = true; draw(); }, 'vt-grid');

  // Enquiry
  let fresh = '';
  const fields = ['name', 'place', 'need'];
  const picks = [...RANGES.map(([, n, img]) => [n, img]), ['Custom size', 'double-handle-platform-trolley']];
  $('picks').innerHTML = picks.map(([n, img]) => `<label><input type="checkbox" name="pick" value="${n}"><img src="${pic(img)}" alt="" loading="lazy"><span>${n}</span></label>`).join('');
  const checked = name => [...document.querySelectorAll(`#form [name=${name}]:checked`)].map(i => i.value);
  const fill = () => {
    fields.forEach(f => { $(f).value = draft[f] || ''; });
    document.querySelectorAll('#form [name=pick],#form [name=qty]').forEach(i => { i.checked = (draft[i.name] || []).includes(i.value); });
  };
  fill();
  function message() {
    const items = Object.entries(basket).map(([id, n]) => `- ${byId[id].name} x ${n}`);
    const v = Object.fromEntries(fields.map(f => [f, $(f).value.trim()]));
    const kinds = checked('pick'), qty = checked('qty')[0];
    if (!items.length && !kinds.length && !qty && !fields.some(f => v[f])) return '';
    return ['Hello Creative Enterprises, I would like a quote.', items.join('\n'), [kinds.length && `Looking for: ${kinds.join(', ')}`, qty && `Quantity: ${qty}`].filter(Boolean).join('\n'), v.need, [v.name, v.place].filter(Boolean).join(', ')].filter(Boolean).join('\n\n');
  }
  function links() {
    const m = message() || 'Hello Creative Enterprises, I would like a quote.';
    $('sendwa').href = wa(m);
    $('sendmail').href = `mailto:${MAIL}?subject=${encodeURIComponent('Enquiry from the website')}&body=${encodeURIComponent(m)}`;
    const text = m;
    if ($('msg').textContent !== text) {
      const grew = Math.abs($('msg').textContent.length - text.length) > 12;
      $('msg').textContent = text;
      if (grew && !calm) $('msg').animate([{ transform: 'scale(.9)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    }
    store.set('ce-draft', Object.assign(draft, Object.fromEntries(fields.map(f => [f, $(f).value])), { pick: checked('pick'), qty: checked('qty') }));
  }
  function drawBasket() {
    const ids = Object.keys(basket);
    $('basket').innerHTML = ids.length
      ? `<ul class="basket">${ids.map(id => `<li${id === fresh ? ' class="new"' : ''}><img src="${pic(id)}" alt=""><span>${byId[id].name}</span><button type="button" data-step="-1" data-id="${id}" aria-label="One less ${byId[id].name}">−</button><output>${basket[id]}</output><button type="button" data-step="1" data-id="${id}" aria-label="One more ${byId[id].name}">+</button></li>`).join('')}</ul>`
      : '';
    fresh = '';
    links();
  }
  let typing = 0;
  $('form').oninput = e => {
    links();
    if (calm || !e.target.matches('#name,#place,#need')) return;
    const chat = document.querySelector('.chat'); chat.classList.add('typing');
    clearTimeout(typing); typing = setTimeout(() => chat.classList.remove('typing'), 900);
  };
  // Opening hours in Pune: 9 am to 5:30 pm, closed on Thursday
  const pune = new Date(Date.now() + 330 * 6e4), day = pune.getUTCDay(), mins = pune.getUTCHours() * 60 + pune.getUTCMinutes();
  let next = mins < 540 ? 0 : 1; if ((day + next) % 7 === 4) next++;
  $('hours').textContent = day !== 4 && mins >= 540 && mins < 1050 ? 'Open now, until 5:30 pm'
    : `Opens ${next === 0 ? 'today' : next === 1 ? 'tomorrow' : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][(day + next) % 7]} at 9 am`;
  $('form').onsubmit = e => { e.preventDefault(); $('sendwa').click(); };
  $('askcustom').onclick = () => { Shop.addBuild($('make').dataset.kind, $('make').dataset.text); fill(); links(); };

  Shop.listeners.push(id => { if (basket[id] === 1) fresh = id; draw(); drawBasket(); });
  addEventListener('click', e => {
    const d = e.target.closest('[data-range],[data-step],[data-see]')?.dataset; if (!d) return;
    if (d.see) { e.preventDefault(); see(d.see); }
    if (d.range) { range = range === d.range ? '' : d.range; glide(draw, 'vt-grid'); }
    if (d.step) { Shop.set(d.id, basket[d.id] + +d.step); document.querySelector(`[data-id="${d.id}"][data-step="${d.step}"]`)?.focus(); }
  });
  function see(k) { range = k; draw(); $('products').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }
  // Product pages link back to one range with #products-shoe
  const route = () => { const k = location.hash.match(/^#products-(\w+)$/)?.[1]; if (RANGES.some(r => r[0] === k)) see(k); };
  addEventListener('hashchange', route);

  draw(); drawBasket(); route();
}
