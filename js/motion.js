// Page motion: entrances, headline, logo belt, card tilt, shutter, sparks and the current menu item.
// With "reduce motion" switched on, or without JavaScript, everything is simply visible.
{
  const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // Menu underline follows the section in view
  const menu = Object.fromEntries(all('#nav a').map(a => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver(es => es.forEach(e => menu[e.target.id].classList.toggle('here', e.isIntersecting)), { rootMargin: '-45% 0px -50%' });
  Object.keys(menu).forEach(id => spy.observe($(id)));

  // Reviews: swipe, arrows, faces, or a tap on the next card. The marker draws itself as a review arrives
  const list = $('rlist'), slides = [...list.children]; if (!calm) document.documentElement.classList.add('motion');
  $('rwho').innerHTML = slides.map(s => `<button type="button"><img class="${s.querySelector('.photo') ? 'photo' : ''}" src="${s.querySelector('img').src}" alt=""><span>${s.querySelector('figcaption').textContent}</span></button>`).join('');
  const names = [...$('rwho').children]; let at = 0, met = false;
  const show = i => list.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: calm ? 'auto' : 'smooth' });
  const slide = () => {
    const step = slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : list.clientWidth, pos = list.scrollLeft / step; at = Math.max(0, Math.min(slides.length - 1, Math.round(pos)));
    names.forEach((n, i) => n.setAttribute('aria-current', i === at)); $('rprev').disabled = at === 0; $('rnext').disabled = at === slides.length - 1;
    slides.forEach((s, i) => { s.classList.toggle('on', met && i === at); if (calm) return; const o = Math.max(-1, Math.min(1, i - pos)); s.style.setProperty('--o', o.toFixed(3)); s.style.setProperty('--a', Math.abs(o).toFixed(3)); });
  };
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { met = true; io.disconnect(); slide(); } }, { threshold: .5 }).observe(list);
  slides.forEach((s, i) => s.addEventListener('click', e => { if (i !== at) { e.preventDefault(); e.stopPropagation(); show(i); } }));
  list.addEventListener('scroll', slide, { passive: true }); addEventListener('resize', slide); slide();
  $('rprev').onclick = () => show(Math.max(0, at - 1)); $('rnext').onclick = () => show(Math.min(slides.length - 1, at + 1));
  names.forEach((n, i) => { n.onclick = () => show(i); });
  list.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(Math.max(0, Math.min(slides.length - 1, at + d))); } };

  // Sideways rows (ranges, size maker, videos): arrows and a faded edge show there is more, and the row nudges once
  for (const row of all('#ranges,#kinds,.films>div')) {
    const box = row.parentElement; if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    const arrow = d => { const b = document.createElement('button'); b.type = 'button'; b.className = 'more-x'; b.dataset.d = d; b.setAttribute('aria-label', d > 0 ? 'Show more' : 'Go back'); b.textContent = d > 0 ? '→' : '←'; b.hidden = true;
      b.onclick = () => row.scrollBy({ left: d * row.clientWidth * .7, behavior: calm ? 'auto' : 'smooth' }); row.after(b); return b; };
    const next = arrow(1), back = arrow(-1);
    const look = () => { const left = row.scrollLeft > 12, right = row.scrollWidth - row.clientWidth - row.scrollLeft > 12;
      row.classList.toggle('cut-r', right); row.classList.toggle('cut-l', left); next.hidden = !right; back.hidden = !left;
      next.style.top = back.style.top = row.offsetTop + row.offsetHeight / 2 + 'px'; };
    row.addEventListener('scroll', look, { passive: true }); new ResizeObserver(look).observe(row); addEventListener('load', look); look();
    if (!calm) new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); look(); if (next.hidden || row.scrollLeft) return;
      setTimeout(() => { if (row.scrollLeft < 2) row.animate([{ transform: 'none' }, { transform: 'translateX(-46px)' }, { transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.5,0,.2,1)' }); }, 700); }, { threshold: .8 }).observe(row);
  }

  if (!calm) {
    // Headline rises word by word
    const h = $('h1'); let n = 0;
    h.setAttribute('aria-label', h.textContent);
    h.querySelectorAll('.ln').forEach(l => { l.setAttribute('aria-hidden', 'true'); l.innerHTML = l.textContent.split(' ').map(w => `<span class="w"><span style="--i:${n++}">${w}</span></span>`).join(' '); });

    // Logo belt: two copies, so it loops without a gap
    const row = $('logos'); row.parentElement.classList.add('run');
    [...row.children].forEach(i => { const c = i.cloneNode(); c.alt = ''; c.setAttribute('aria-hidden', 'true'); row.append(c); });

    // Entrances: only for things still below the screen
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px' });
    const rise = list => list.forEach((el, i) => { if (el.getBoundingClientRect().top < innerHeight) return; el.classList.add('rise'); el.style.setProperty('--i', i); seen.observe(el);
      el.addEventListener('transitionend', e => { if (e.target === el && e.propertyName === 'transform') el.classList.remove('rise', 'in'); }); });
    for (const g of ['.head', '.ranges button', '.weld>div>*', '.custom form>*', '.words>*', '.shed figure:not(.gate)', '.top-line,#rlist', '.films h2,.films a', '.ask h2,.ask details', ...(location.hash === '#contact' ? [] : ['.contact form>*', '.side>*']), 'address>*', '.cols>*']) rise(all(g));
    for (let i = 0, c = all('.grid .card'); i < c.length; i += 4) rise(c.slice(i, i + 4));

    // Cards lean towards the pointer
    if (matchMedia('(hover:hover)').matches) {
      $('grid').addEventListener('pointermove', e => { const b = e.target.closest('.pic'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 22 + 'deg'); b.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 22 + 'deg'); });
      $('grid').addEventListener('pointerout', e => { const b = e.target.closest('.pic'); if (b) { b.style.removeProperty('--rx'); b.style.removeProperty('--ry'); } });
    }

    // Factory shutter opens with the scroll
    const gate = document.querySelector('.gate');
    const lift = () => { const r = gate.getBoundingClientRect(), t = (innerHeight * .92 - r.top) / (innerHeight * .55); gate.style.setProperty('--up', Math.min(1, Math.max(.06, t)).toFixed(4)); };
    addEventListener('scroll', lift, { passive: true }); addEventListener('resize', lift); lift();

    // Sparks fly off the weld
    const cv = $('sparks'), cx = cv.getContext('2d'), img = document.querySelector('.weld img'), bits = [];
    let run = 0, last = 0;
    const spark = now => {
      const dt = Math.min(.04, (now - last) / 1000); last = now;
      const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, devicePixelRatio);
      if (cv.width !== W * d) { cv.width = W * d; cv.height = H * d; }
      const k = Math.max(img.clientWidth / 3, img.clientHeight / 4), iw = 3 * k, ih = 4 * k; // the photo is 3:4, shown with object-fit cover
      const ox = img.offsetLeft + (img.clientWidth - iw) * .5 + iw * .415, oy = img.offsetTop + (img.clientHeight - ih) * .6 + ih * .72;
      const flicker = Math.sin(now / 90) + Math.sin(now / 37) > -.6;
      if (flicker) for (let i = 0; i < 4 && bits.length < 220; i++) { const a = -Math.PI * Math.random(), v = 120 + Math.random() * 520; bits.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, t: 0, l: .5 + Math.random() * .9 }); }
      cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
      if (flicker) { const g = cx.createRadialGradient(ox, oy, 0, ox, oy, 130); g.addColorStop(0, 'rgba(255,240,200,.75)'); g.addColorStop(.15, 'rgba(255,170,70,.35)'); g.addColorStop(1, 'rgba(255,120,30,0)'); cx.fillStyle = g; cx.fillRect(ox - 130, oy - 130, 260, 260); }
      for (let i = bits.length; i--;) {
        const b = bits[i]; b.t += dt; if (b.t > b.l) { bits.splice(i, 1); continue; }
        b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        const f = 1 - b.t / b.l; cx.strokeStyle = `rgba(255,${120 + 120 * f | 0},${60 + 120 * f * f | 0},${f})`; cx.lineWidth = 1 + f;
        cx.beginPath(); cx.moveTo(b.x, b.y); cx.lineTo(b.x - b.vx * .022, b.y - b.vy * .022); cx.stroke();
      }
      run = requestAnimationFrame(spark);
    };
    const near = new IntersectionObserver(([e]) => { cancelAnimationFrame(run); if (e.isIntersecting) { last = performance.now(); run = requestAnimationFrame(spark); } }); near.observe(cv);
  }
}
