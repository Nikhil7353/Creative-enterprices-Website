// The size maker: which products it covers, their controls, and the text it writes into the enquiry.
// scenes.js draws the 3D model from Maker.now whenever Maker.draw is called.
const Maker = (() => {
  const $ = id => document.getElementById(id);
  // Each size: label, smallest, largest, step, start, unit. Order is length, width, height (or load).
  const TYPES = [
    { id: 'platform', name: 'Platform trolley', img: 'double-handle-platform-trolley', sizes: [['Length', 600, 1500, 50, 1100, 'mm'], ['Width', 400, 900, 50, 700, 'mm'], ['Load', 100, 1000, 50, 400, 'kg']], opts: [[1, 'One handle'], [2, 'Two handles']] },
    { id: 'shelf', name: 'Shelf trolley', img: 'ms-material-handling-trolley', sizes: [['Length', 600, 1500, 50, 1000, 'mm'], ['Width', 400, 900, 50, 600, 'mm'], ['Height', 700, 1600, 50, 1000, 'mm']], opts: [[2, '2 shelves'], [3, '3 shelves'], [4, '4 shelves']], on: 1 },
    { id: 'cage', name: 'Cage trolley', img: 'color-coated-wire-mesh-trolley', sizes: [['Length', 600, 1400, 50, 950, 'mm'], ['Width', 400, 900, 50, 600, 'mm'], ['Height', 1000, 1800, 50, 1500, 'mm']], opts: [[1, '1 shelf'], [2, '2 shelves'], [3, '3 shelves']], on: 1 },
    { id: 'cylinder', name: 'Cylinder trolley', img: 'ms-double-gas-cylinder-trolley', sizes: [['Width', 350, 900, 10, 640, 'mm'], ['Depth', 220, 450, 10, 320, 'mm'], ['Height', 900, 1500, 50, 1250, 'mm']], opts: [[1, 'One cylinder'], [2, 'Two cylinders']], on: 1 },
    { id: 'tool', name: 'Tool trolley', img: 'ms-tool-trolley', sizes: [['Width', 500, 1100, 50, 700, 'mm'], ['Depth', 350, 600, 50, 450, 'mm'], ['Height', 700, 1200, 50, 950, 'mm']], opts: [[3, '3 drawers'], [4, '4 drawers'], [5, '5 drawers'], [6, '6 drawers']], on: 2 },
    { id: 'shoe', name: 'Shoe rack', img: 'shoe-rack-for-home', sizes: [['Width', 500, 1000, 10, 710, 'mm'], ['Depth', 130, 250, 10, 180, 'mm'], ['Height', 700, 1800, 10, 1470, 'mm']], opts: [[2, '2 doors'], [3, '3 doors'], [4, '4 doors']], on: 2 },
    { id: 'bench', name: 'School bench', img: 'ss-school-bench', sizes: [['Length', 600, 1500, 50, 1100, 'mm'], ['Depth', 700, 1000, 50, 800, 'mm'], ['Height', 600, 800, 10, 750, 'mm']], opts: [[1, '1 seat'], [2, '2 seats'], [3, '3 seats']], on: 1 },
  ];
  const COATS = [['Yellow', '#ffc400'], ['Red', '#d8232a'], ['Blue', '#1f86e8'], ['Green', '#1f9a55'], ['White', '#f1f1ee']];
  // Products whose shape matches one of the models
  const RANGE = { platform: 'platform', mesh: 'cage', cylinder: 'cylinder', tool: 'tool', shoe: 'shoe' };
  const ONLY = { 'ms-material-handling-trolley': 'shelf', 'material-handling-trolleys-generic': 'shelf', 'material-handling-table-trolley': 'shelf', 'color-coated-material-handling-trolley': 'shelf', 'creative-enterprise-table-trolley': 'shelf', 'ss-school-bench': 'bench', 'heavy-duty-trolley': '', 'stair-climbing-cylinder-trolley': '' };
  const typeFor = p => ONLY[p.id] ?? RANGE[p.range] ?? '';
  const kept = Object.fromEntries(TYPES.map(t => [t.id, { v: t.sizes.map(s => s[4]), o: t.opts[t.on || 0][0] }])); // each product remembers its sizes
  const api = { TYPES, COATS, typeFor, now: null, draw: () => {}, show, fit };
  let type = TYPES[0], coat = COATS[0];

  $('kinds').innerHTML = TYPES.map(t => `<button type="button" data-kind="${t.id}"><img src="${Shop.thumb(t.img)}" alt="">${t.name}</button>`).join('');
  $('kinds').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.kind); };
  $('mC').innerHTML = COATS.map(([n, c]) => `<button type="button" style="--c:${c}" aria-label="${n}" title="${n}"></button>`).join('');
  $('mC').onclick = e => { const i = [...$('mC').children].indexOf(e.target.closest('button')); if (i >= 0) { coat = COATS[i]; read(); } };
  $('mH').onclick = e => { const b = e.target.closest('button'); if (b) { kept[type.id].o = +b.value; read(); } };
  $('sizes').oninput = () => { kept[type.id].v = [...$('sizes').querySelectorAll('input')].map(i => +i.value); read(); };

  function show(id) {
    type = TYPES.find(t => t.id === id) || TYPES[0];
    $('sizes').innerHTML = type.sizes.map(([n, a, b, s], i) => `<label for="m${i}">${n} <output id="o${i}"></output></label><input id="m${i}" type="range" min="${a}" max="${b}" step="${s}" value="${kept[type.id].v[i]}">`).join('');
    $('mH').innerHTML = type.opts.map(([v, n]) => `<button type="button" value="${v}">${n}</button>`).join('');
    for (const b of $('kinds').querySelectorAll('button')) {
      const on = b.dataset.kind === type.id; b.setAttribute('aria-pressed', on);
      if (on) $('kinds').scrollTo({ left: b.offsetLeft - ($('kinds').clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    }
    read();
  }
  // Start from the sizes of one product
  function fit(p) {
    const t = TYPES.find(x => x.id === typeFor(p)), k = kept[t.id], s = p.spec, put = (i, n) => { if (n) k.v[i] = Math.min(t.sizes[i][2], Math.max(t.sizes[i][1], Math.round(n / t.sizes[i][3]) * t.sizes[i][3])); };
    const nums = v => (v || '').match(/[\d.]+/g)?.map(Number) || [];
    if (t.id === 'platform') { const [w, l] = nums(s.Platform); put(0, l); put(1, w); put(2, Math.max(0, ...nums(s['Load capacity']))); k.o = /double/i.test(p.name) ? 2 : 1; }
    if (t.id === 'shoe') { const f = / in$/.test(s.Size || '') ? 25.4 : 1; nums(s.Size).forEach((n, i) => put(i, n * f)); }
    if (t.id === 'tool') put(0, nums(s.Length)[0]);
    const n = +(s.Shelves || s.Drawers || s.Cylinders || s.Seats); if (t.opts.some(o => o[0] === n)) k.o = n;
    show(t.id);
  }
  function read() {
    const { v, o } = kept[type.id];
    type.sizes.forEach(([, a, b, , , u], i) => { $('m' + i).style.setProperty('--f', (v[i] - a) / (b - a) * 100 + '%'); $('o' + i).textContent = `${v[i]} ${u}`; });
    for (const b of $('mH').children) b.setAttribute('aria-pressed', +b.value === o);
    [...$('mC').children].forEach((b, i) => b.setAttribute('aria-pressed', COATS[i] === coat));
    const size = type.sizes.map(([n, , , , , u], i) => `${n.toLowerCase()} ${v[i]} ${u}`).join(', ');
    api.now = { id: type.id, v, o, colour: coat[1], tags: type.sizes.map((s, i) => s[5] === 'mm' ? `${v[i]} mm` : '') };
    $('make').dataset.kind = `Custom ${type.name.toLowerCase()}:`;
    $('make').dataset.text = `Custom ${type.name.toLowerCase()}: ${size}, ${type.opts.find(x => x[0] === o)[1].toLowerCase()}, ${coat[0].toLowerCase()} powder coat.`;
    api.draw();
  }
  show('platform');
  return api;
})();
