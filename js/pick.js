// Dropdowns in the site's own style. Pick(select) puts a button and a list in front of a normal <select>, which keeps the value
// and still sends "change". Pick.suggest(input, words) offers a list while typing. Mouse, touch, keyboard and screen readers all work.
const Pick = (() => {
  let shut = null, n = 0;
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  // One list at a time, above everything else (also above a side panel), below or over its button
  function show(anchor, rows, at, choose, label) {
    shut?.();
    const list = make('ul', 'pick-list'), id = `pick${++n}`; list.id = id; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', label); list.popover = 'manual';
    const items = rows.map((r, i) => {
      const li = make('li'); li.id = `${id}-${i}`; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', !!r.on);
      if (r.img) { const im = make('img'); im.src = r.img; im.alt = ''; li.append(im); }
      li.append(make('span', '', r.text)); if (r.note) li.append(make('small', '', r.note));
      li.onpointermove = () => mark(i, false); li.onclick = () => choose(i); return li;
    });
    list.append(...items); list.onpointerdown = e => { if (e.pointerType === 'mouse') e.preventDefault(); };
    (anchor.closest('dialog') || document.body).append(list); list.showPopover();
    const b = anchor.getBoundingClientRect(), gap = 6, below = innerHeight - b.bottom - gap - 10, above = b.top - gap - 10, tall = list.scrollHeight + 2, up = below < Math.min(tall, 240) && above > below;
    const wide = Math.min(Math.max(b.width, list.offsetWidth), innerWidth - 16);
    Object.assign(list.style, { width: `${wide}px`, left: `${Math.max(8, Math.min(b.left, innerWidth - wide - 8))}px`, maxHeight: `${Math.min(tall, up ? above : below, 490)}px`, ...(up ? { bottom: `${innerHeight - b.top + gap}px`, top: 'auto' } : { top: `${b.bottom + gap}px` }) });
    list.classList.toggle('up', up);
    function mark(i, move = true) { items[at]?.classList.remove('at'); at = i; items[i]?.classList.add('at'); if (items[i]) anchor.setAttribute('aria-activedescendant', items[i].id); if (move) items[i]?.scrollIntoView({ block: 'nearest' }); }
    const outside = e => { if (!list.contains(e.target) && !anchor.contains(e.target)) shut?.(); }, moved = e => { if (e.target !== list) shut?.(); };
    addEventListener('pointerdown', outside, true); addEventListener('scroll', moved, true); addEventListener('resize', moved);
    anchor.setAttribute('aria-expanded', true); anchor.setAttribute('aria-controls', id); mark(at);
    shut = () => { shut = null; list.remove(); removeEventListener('pointerdown', outside, true); removeEventListener('scroll', moved, true); removeEventListener('resize', moved); anchor.setAttribute('aria-expanded', false); anchor.removeAttribute('aria-activedescendant'); anchor.removeAttribute('aria-controls'); };
    return { mark, get at() { return at; }, step: d => mark((at + d + items.length) % items.length), last: items.length - 1 };
  }

  function Pick(select) {
    const box = make('span', 'pick-box'), b = make('button', 'pick'), text = make('span'); let open = null, typed = '', wait = 0;
    const label = select.getAttribute('aria-label') || document.querySelector(`label[for="${select.id}"]`)?.textContent || '', all = () => [...select.options];
    b.type = 'button'; b.setAttribute('role', 'combobox'); b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', false); b.append(text);
    const read = () => { const o = select.selectedOptions[0]; text.textContent = o?.text || ''; b.setAttribute('aria-label', `${label}: ${o?.text || ''}`); };
    const close = () => { open = null; shut?.(); };
    const choose = i => { close(); b.focus({ preventScroll: true }); if (i === select.selectedIndex) return; select.selectedIndex = i; read(); select.dispatchEvent(new Event('change', { bubbles: true })); };
    const isOpen = () => open && b.getAttribute('aria-expanded') === 'true';
    const start = () => { open = show(b, all().map(o => ({ text: o.text, note: o.dataset.note, img: o.dataset.img, on: o.selected })), Math.max(0, select.selectedIndex), choose, label); };
    b.onclick = () => isOpen() ? close() : start();
    b.onblur = () => setTimeout(() => { if (isOpen() && document.activeElement !== b) close(); });
    b.onkeydown = e => {
      const k = e.key, letter = k.length === 1 && k !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (!isOpen()) { if (['ArrowDown', 'ArrowUp'].includes(k) || letter) { e.preventDefault(); start(); if (!letter) return; } else return; }
      if (k === 'Tab') return close();
      if (letter) { clearTimeout(wait); wait = setTimeout(() => { typed = ''; }, 700); typed += k.toLowerCase(); const i = all().findIndex(o => o.text.toLowerCase().startsWith(typed)); if (i > -1) open.mark(i); return; }
      const go = { ArrowDown: () => open.step(1), ArrowUp: () => open.step(-1), Home: () => open.mark(0), End: () => open.mark(open.last), Enter: () => choose(open.at), ' ': () => choose(open.at), Escape: close }[k];
      if (go) { e.preventDefault(); e.stopPropagation(); go(); }
    };
    document.querySelectorAll(`label[for="${select.id}"]`).forEach(l => { l.onclick = e => { e.preventDefault(); b.focus(); }; });
    select.addEventListener('change', read); select.hidden = true;
    if (select.parentNode) select.replaceWith(box); box.append(select, b); read(); return box;
  }

  Pick.suggest = (input, words) => {
    let open = null, found = []; const isOpen = () => open && input.getAttribute('aria-expanded') === 'true', close = () => { open = null; shut?.(); };
    input.autocomplete = 'off'; input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', false);
    const choose = i => { close(); if (!found[i]) return; input.value = found[i]; input.dispatchEvent(new Event('input')); close(); };
    const look = () => { const t = input.value.trim().toLowerCase(); found = words.filter(w => w.toLowerCase().includes(t) && w.toLowerCase() !== t); if (!found.length) return close(); open = show(input, found.map(w => ({ text: w })), -1, choose, input.getAttribute('aria-label')); };
    input.addEventListener('input', () => { if (document.activeElement === input) look(); }); input.onclick = () => isOpen() || look(); input.onblur = () => setTimeout(() => { if (isOpen()) close(); }, 150);
    input.onkeydown = e => { if (e.key === 'ArrowDown' && !isOpen()) { e.preventDefault(); look(); return; } if (!isOpen()) return; const go = { ArrowDown: () => open.step(1), ArrowUp: () => open.step(open.at < 0 ? 0 : -1), Escape: close, ...(open.at > -1 && { Enter: () => choose(open.at) }) }[e.key]; if (go) { e.preventDefault(); e.stopPropagation(); go(); } };
    return input;
  };
  return Pick;
})();
