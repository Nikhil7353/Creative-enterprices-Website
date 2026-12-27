// The three 3D scenes: hero trolley, steel sheet to trolley, and the custom size maker. Units are metres.
{
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const COATS = Maker.COATS;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const part = (p, a, b) => clamp((p - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3;
  const near = (v, to, step) => Math.abs(to - v) <= step ? to : v + Math.sign(to - v) * step;
  const TOP = .205; // height of the platform
  const can = (() => { try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; } })();

  // Renderer, light and a frame loop that only runs while something moves
  function Stage(canvas, { dist, wide, look, lift = .42, shift = () => 0, shadow = 1024 }) {
    const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    gl.setPixelRatio(Math.min(devicePixelRatio, 2));
    gl.outputEncoding = THREE.sRGBEncoding;
    gl.toneMapping = THREE.LinearToneMapping; gl.toneMappingExposure = .72;
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.localClippingEnabled = true;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 30), room = new THREE.Scene();
    const panel = (c, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.background = new THREE.Color(.05, .055, .12);
    panel(5, 4, 2, 0, 5, 1); panel(3, 1.2, 4, -5, 2, 2); panel(2, 1, 4, 5, 2, -1);
    scene.environment = new THREE.PMREMGenerator(gl).fromScene(room, .03).texture;
    const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(-1.6, 3.2, 2);
    sun.castShadow = true; sun.shadow.mapSize.set(shadow, shadow); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .008;
    Object.assign(sun.shadow.camera, { left: -1.9, right: 1.9, top: 1.9, bottom: -1.9, near: .5, far: 8 });
    scene.add(sun, new THREE.HemisphereLight(0xdfe3ff, 0x2c2f86, .35));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .42, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const st = { gl, scene, cam, seen: false, tick: () => false };
    let raf = 0, last = 0;
    st.draw = () => gl.render(scene, cam);
    const frame = now => { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; raf = 0; if (!st.seen) return; const more = st.tick(dt, now / 1000); st.draw(); if (more) raf = requestAnimationFrame(frame); };
    st.kick = () => { if (!raf && st.seen) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    st.aim = (a, b, c) => { [dist, wide, look] = [a, b, c]; aim(); };
    const aim = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      const d = Math.max(dist, wide / Math.max(.4, cam.aspect)); cam.position.set(0, d * lift, d); cam.lookAt(0, look, 0);
      const [sx, sy] = shift(w, h) || [0, 0]; cam.setViewOffset(w, h, sx, sy, w, h);
    };
    const ro = new ResizeObserver(() => {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      gl.setSize(w, h, false); cam.aspect = w / h; aim();
      st.tick(0, performance.now() / 1000); st.draw();
    }); ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { st.seen = e.isIntersecting; st.kick(); }); io.observe(canvas);
    return st;
  }

  const mat = (color, roughness = .5, metalness = 0, more) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const Mats = colour => ({ coat: mat(colour, .32, .05), rubber: mat('#17171a', .85), tyre: mat('#2a2a2e', .7), zinc: mat('#c9ccd2', .3, .9), hub: mat('#3d45c4', .45), card: mat('#c79a63', .9), tape: mat('#e4cfa4', .6) });
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const slab = (w, d, h, r, bevel) => {
    const s = new THREE.Shape(), a = w / 2 - bevel, b = d / 2 - bevel;
    s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
    return new THREE.ExtrudeGeometry(s, { depth: h - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 8 }).rotateX(-Math.PI / 2).translate(0, bevel, 0);
  };
  const matting = (L, W, M) => {
    const g = new THREE.Group(); add(g, slab(L - .1, W - .07, .008, .03, .002), M.rubber);
    const n = Math.floor((W - .1) / .02), ribs = new THREE.InstancedMesh(new THREE.BoxGeometry(L - .12, .004, .006), M.rubber, n), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) ribs.setMatrixAt(i, m4.makeTranslation(0, .009, (i - (n - 1) / 2) * .02));
    ribs.receiveShadow = true; g.add(ribs); return g;
  };
  const castor = M => {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(.1, .008, .08), M.zinc, 0, .148); add(g, new THREE.CylinderGeometry(.028, .028, .02, 24), M.zinc, 0, .135);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(.045, .085, .005), M.zinc, .012, .092, s * .024).rotation.z = .25;
    const w = g.userData.wheel = new THREE.Group(); w.position.set(.02, .062, 0); g.add(w);
    add(w, new THREE.TorusGeometry(.046, .016, 14, 36), M.tyre); add(w, new THREE.CylinderGeometry(.044, .044, .026, 32).rotateX(Math.PI / 2), M.hub); add(w, new THREE.CylinderGeometry(.012, .012, .056, 16).rotateX(Math.PI / 2), M.zinc);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; add(w, new THREE.CylinderGeometry(.006, .006, .03, 8).rotateX(Math.PI / 2), M.zinc, Math.cos(a) * .028, Math.sin(a) * .028); }
    return g;
  };
  const handleBar = (W, M, H = .74) => {
    const g = new THREE.Group(), w = W / 2 - .07, R = .07, V = (y, z) => new THREE.Vector3(0, y, z), p = new THREE.CurvePath();
    p.add(new THREE.LineCurve3(V(0, -w), V(H - R, -w))); p.add(new THREE.QuadraticBezierCurve3(V(H - R, -w), V(H, -w), V(H, -w + R))); p.add(new THREE.LineCurve3(V(H, -w + R), V(H, w - R))); p.add(new THREE.QuadraticBezierCurve3(V(H, w - R), V(H, w), V(H - R, w))); p.add(new THREE.LineCurve3(V(H - R, w), V(0, w)));
    add(g, new THREE.TubeGeometry(p, 160, .015, 14), M.coat); add(g, new THREE.CylinderGeometry(.011, .011, w * 2, 14).rotateX(Math.PI / 2), M.coat, 0, .3); add(g, new THREE.CylinderGeometry(.021, .021, .2, 20).rotateX(Math.PI / 2), M.rubber, 0, H);
    return g;
  };
  const brackets = (W, M) => {
    const g = new THREE.Group(), w = W / 2 - .07;
    for (const s of [-1, 1]) { for (const o of [.021, -.021]) add(g, new THREE.BoxGeometry(.05, .06, .006), M.zinc, 0, -.005, s * (w + o)); add(g, new THREE.CylinderGeometry(.009, .009, .07, 14).rotateX(Math.PI / 2), M.zinc, 0, 0, s * w); }
    return g;
  };
  const carton = (w, h, d, M) => { const g = new THREE.Group(); add(g, new THREE.BoxGeometry(w, h, d), M.card); add(g, new THREE.BoxGeometry(.045, h + .003, d + .003), M.tape); return g; };
  const corners = (L, W) => [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [a * (L / 2 - .11), b * (W / 2 - .08)]);

  const swatches = (box, pick, on) => {
    box.innerHTML = COATS.map(([n, c], i) => `<button type="button" style="--c:${c}" aria-label="${n}" title="${n}" aria-pressed="${i === on}"></button>`).join('');
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const list = [...box.children]; list.forEach(x => x.setAttribute('aria-pressed', x === b)); pick(COATS[list.indexOf(b)]); };
  };
  const turn = (canvas, get, set) => { // drag to turn
    let grab = null;
    canvas.addEventListener('pointerdown', e => { grab = [e.clientX, get()]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (grab) set(grab[1] + (e.clientX - grab[0]) * .009); });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { grab = null; });
  };
  const soon = (el, fn) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: '900px' }); io.observe(el); };
  const dot = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.4, '#ffffffaa'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); };
  let chosen = COATS[0][1]; const listeners = [];

  function hero() {
    const canvas = $('trolley'), M = Mats(chosen);
    const st = Stage(canvas, { dist: 3.05, wide: 3.7, look: .33, shadow: 2048 });
    const bay = new THREE.Group(), t = new THREE.Group(); st.scene.add(bay); bay.add(t);
    add(t, slab(.9, .6, .05, .05, .012), M.coat, 0, TOP - .05);
    const m = matting(.9, .6, M); m.position.set(.025, TOP, 0); m.scale.x = .97; t.add(m);
    const wheels = corners(.9, .6).map(([x, z]) => { const c = castor(M); c.position.set(x, 0, z); t.add(c); return c.userData.wheel; });
    const h = handleBar(.6, M), k = brackets(.6, M); h.position.set(-.405, TOP + .03, 0); k.position.copy(h.position); t.add(h, k);
    const boxes = [[.36, .26, .42, -.14, 0, 0, 0], [.34, .22, .4, .23, 0, 0, .03], [.3, .2, .34, -.1, .26, .02, -.08], [.22, .16, .26, .22, .22, -.03, .16]].map(([w, hh, d, x, y, z, r]) => { const g = carton(w, hh, d, M); g.position.set(x, 0, z); g.rotation.y = r; g.userData.y = TOP + .012 + y + hh / 2; t.add(g); return g; });
    const paint = new THREE.MeshBasicMaterial({ color: '#8f94ea', transparent: true, opacity: .55, toneMapped: false });
    for (const [w, d, x, z] of [[1.24, .022, 0, .42], [1.24, .022, 0, -.42], [.022, .82, -.609, 0], [.022, .82, .609, 0]]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, d), paint); l.rotation.x = -Math.PI / 2; l.position.set(x, .001, z); bay.add(l); }

    // Opening: rolls in folded, brakes, unfolds, gets loaded
    let intro = calm ? 9 : 0, yaw = -.62, want = -.62, lean = 0, leanTo = 0, fold = calm ? 0 : 1, foldTo = 0, load = 0, loadTo = 0, dip = 0, landed = 0;
    st.tick = dt => {
      intro += dt;
      const roll = out(clamp((intro - .05) / 1.9)), x = (1 - roll) * 3.4;
      t.position.x = x; wheels.forEach(w => { w.rotation.z = x / .062 + yaw * 2; });
      const brake = intro > 1.7 && intro < 2.9 ? Math.sin((intro - 1.7) * 11) * Math.exp(-(intro - 1.7) * 4) * .035 : 0;
      if (intro > 2.1 && intro < 9 && !st.touched) { foldTo = 0; if (intro > 3.1 && !loadTo) { loadTo = 1; label(); } }
      yaw += (want - yaw) * Math.min(1, dt * 7); lean += (leanTo - lean) * Math.min(1, dt * 4);
      load = calm ? loadTo : near(load, loadTo, dt * (loadTo ? .8 : 2));
      if (intro > 2.1 && !(foldTo && load > 0)) fold = calm ? foldTo : near(fold, foldTo, dt * 1.5);
      h.rotation.z = -smooth(fold) * Math.PI / 2;
      let now = 0;
      boxes.forEach((b, i) => { const q = clamp(load * 1.9 - i * .3), y = q < .55 ? (1 - (q / .55) ** 2) * .9 : Math.sin((q - .55) / .45 * Math.PI) * .045 * (1 - q); if (q >= .55) now++; b.visible = q > 0; b.position.y = b.userData.y + y; b.scale.setScalar(clamp(q * 5, .01, 1)); });
      if (now > landed) dip = 1; landed = now; dip = Math.max(0, dip - dt * 3.5);
      t.position.y = -Math.sin(dip * Math.PI) * .012; t.rotation.z = brake;
      bay.rotation.y = yaw + lean;
      return intro < 4 || Math.abs(want - yaw) > .0005 || Math.abs(leanTo - lean) > .0005 || fold !== foldTo || load !== loadTo || dip > 0;
    };
    const label = () => { $('fold').textContent = foldTo ? 'Open the handle' : 'Fold the handle'; $('fold').setAttribute('aria-pressed', !!foldTo); $('load').textContent = loadTo ? 'Unload it' : 'Load it'; $('load').setAttribute('aria-pressed', !!loadTo); st.kick(); };
    $('fold').onclick = () => { st.touched = 1; foldTo = foldTo ? 0 : 1; if (foldTo) loadTo = 0; label(); };
    $('load').onclick = () => { st.touched = 1; loadTo = loadTo ? 0 : 1; if (loadTo) foldTo = 0; label(); };
    turn(canvas, () => want, v => { want = v; st.kick(); });
    canvas.onkeydown = e => { const d = { ArrowLeft: -.3, ArrowRight: .3 }[e.key]; if (d) { want += d; e.preventDefault(); st.kick(); } };
    if (!calm) $('home').addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { leanTo = (e.clientX / innerWidth - .5) * .28; st.kick(); } });
    swatches($('sw'), ([, c]) => { chosen = c; M.coat.color.set(c); listeners.forEach(f => f(c)); st.kick(); }, 0);
  }

  function build() {
    const canvas = $('build'), track = $('track'), items = [...$('steps').children], M = Mats(chosen);
    const NAMES = ['Cut', 'Bend', 'Coat', 'Assemble'], EDGE = [0, .3, .53, .76, 1];
    $('rail').innerHTML = NAMES.map(n => `<button type="button">${n}</button>`).join('');
    const bars = [...$('rail').children];
    const goal = () => { const r = track.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
    bars.forEach((b, i) => { b.onclick = () => { const top = track.getBoundingClientRect().top + scrollY; scrollTo({ top: top + (EDGE[i] + (EDGE[i + 1] - EDGE[i]) * (i === 3 ? 1 : .5)) * (track.offsetHeight - innerHeight), behavior: 'smooth' }); }; });
    const st = Stage(canvas, { dist: 3.5, wide: 4.3, look: .3, lift: .5, shift: (w, h) => w > 800 ? [-w * .15, 0] : [0, h * .12] });
    const G = new THREE.Group(); st.scene.add(G);
    const L = .9, W = .6, F = .05, T = .006, PL = 1.16, PW = .86;
    const cutS = new THREE.Plane(), cutC = new THREE.Plane();
    const steel = mat('#cdd2da', .42, .55, { clippingPlanes: [cutS], clipShadows: true }), scrapM = mat('#cdd2da', .42, .55, { transparent: true }), coat = M.coat.clone(); coat.clippingPlanes = [cutC]; coat.clipShadows = true;
    listeners.push(c => { M.coat.color.set(c); coat.color.set(c); mist.material.color.set(c); st.kick(); });

    // The blank: deck and four flanges, each in raw steel and in powder coat
    const pan = new THREE.Group(); G.add(pan); const steels = [], coats = [];
    const both = (parent, geo, x, y, z) => { steels.push(add(parent, geo, steel, x, y, z)); coats.push(add(parent, geo, coat, x, y, z)); };
    both(pan, new THREE.BoxGeometry(L, T, W), 0, -T / 2, 0);
    const flaps = [[0, W / 2, 0], [0, -W / 2, Math.PI], [L / 2, 0, Math.PI / 2], [-L / 2, 0, -Math.PI / 2]].map(([x, z, r], i) => { const o = new THREE.Group(), f = new THREE.Group(); o.position.set(x, 0, z); o.rotation.y = r; o.add(f); pan.add(o); both(f, new THREE.BoxGeometry(i < 2 ? L : W, T, F), 0, -T / 2, F / 2); return f; });
    const a = L / 2, b = W / 2, poly = [[-a, -b - F], [a, -b - F], [a, -b], [a + F, -b], [a + F, b], [a, b], [a, b + F], [-a, b + F], [-a, b], [-a - F, b], [-a - F, -b], [-a, -b]];
    const plate = new THREE.Shape([[-PL / 2, -PW / 2], [PL / 2, -PW / 2], [PL / 2, PW / 2], [-PL / 2, PW / 2]].map(p => new THREE.Vector2(...p))); plate.holes.push(new THREE.Path(poly.map(p => new THREE.Vector2(...p))));
    const scrap = add(G, new THREE.ExtrudeGeometry(plate, { depth: T, bevelEnabled: false }).rotateX(Math.PI / 2), scrapM);

    // Cut line, laser head and cutting bed
    const pts = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .006); for (let j = 0; j < n; j++) pts.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); });
    const kerf = new THREE.InstancedMesh(new THREE.BoxGeometry(.008, .003, .008), new THREE.MeshBasicMaterial({ color: '#ff8a1f', toneMapped: false }), pts.length), m4 = new THREE.Matrix4(); pts.forEach((p, i) => kerf.setMatrixAt(i, m4.makeTranslation(p[0], .001, p[1]))); kerf.frustumCulled = false; G.add(kerf);
    const dark = mat('#2b2e45', .5, .4), blue = mat('#3d45c4', .4, .1);
    const bed = new THREE.Group(); G.add(bed); for (let i = 0; i < 15; i++) add(bed, new THREE.BoxGeometry(.008, .1, PW + .06), dark, (i - 7) * .08, -.06); for (const s of [-1, 1]) add(bed, new THREE.BoxGeometry(PL + .1, .13, .03), blue, 0, -.07, s * (PW / 2 + .05)); for (const x of [-.55, .55]) for (const z of [-.44, .44]) add(bed, new THREE.BoxGeometry(.05, .3, .05), dark, x, -.25, z);
    const head = new THREE.Group(), gantry = new THREE.Group(); G.add(head, gantry); add(gantry, new THREE.BoxGeometry(.07, .08, PW + .3), blue, -.06, .27);
    add(head, new THREE.BoxGeometry(.09, .16, .1), dark, 0, .23); add(head, new THREE.CylinderGeometry(.03, .012, .1, 20), M.zinc, 0, .1); add(head, new THREE.BoxGeometry(.092, .02, .102), M.hub, 0, .19);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .05, 8), new THREE.MeshBasicMaterial({ color: '#fff3c8', toneMapped: false })); beam.position.y = .025; head.add(beam);
    const glow = new THREE.PointLight('#ff9a3c', 0, 1.2, 2); glow.position.y = .05; head.add(glow);

    // Press brake punches, spray gun
    const punch = (len, turnY, x, z) => { const o = new THREE.Group(); o.rotation.y = turnY; o.position.set(x, 0, z); add(o, new THREE.BoxGeometry(len, .22, .05), blue, 0, .21); add(o, new THREE.CylinderGeometry(.03, .004, .1, 4).rotateY(Math.PI / 4).scale(len / .042, 1, .6), M.zinc, 0, .05); G.add(o); return o; };
    const press = [punch(1, 0, 0, W / 2 - .012), punch(1, 0, 0, -W / 2 + .012), punch(.62, Math.PI / 2, L / 2 - .012, 0), punch(.62, Math.PI / 2, -L / 2 + .012, 0)];
    const gun = new THREE.Group(); G.add(gun); add(gun, new THREE.CylinderGeometry(.022, .03, .2, 20), dark, 0, .34); add(gun, new THREE.CylinderGeometry(.045, .02, .05, 20), M.hub, 0, .22); add(gun, new THREE.BoxGeometry(.04, .035, .16), dark, 0, .38, .07);

    // Sparks and powder
    const puffs = (n, size, color, blending) => { const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3).fill(-9); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ size, color, map: dot(), transparent: true, depthWrite: false, blending, opacity: .8, toneMapped: false })); o.frustumCulled = false; o.userData = Array.from({ length: n }, () => ({ t: 9, l: 1, p: [0, -9, 0], v: [0, 0, 0] })); G.add(o); return o; };
    const sparks = puffs(170, .022, '#ffb347', THREE.AdditiveBlending), mist = puffs(200, .085, chosen, THREE.NormalBlending); mist.material.opacity = .3;
    const blow = (o, dt, on, fresh, g) => { let live = false; const q = o.geometry.attributes.position; o.userData.forEach((s, i) => { s.t += dt; if (s.t > s.l && on && Math.random() < dt * 9) fresh(s); if (s.t < s.l) { live = true; s.v[1] -= g * dt; for (let j = 0; j < 3; j++) s.p[j] += s.v[j] * dt; } q.setXYZ(i, s.p[0], s.t < s.l ? s.p[1] : -9, s.p[2]); }); q.needsUpdate = true; return live; };

    // Parts for assembly
    const mt = matting(L, W, M), hb = handleBar(W, M), br = brackets(W, M), feet = corners(L, W).map(([x, z]) => { const c = castor(M); c.position.set(x, 0, z); G.add(c); return c; }); mt.scale.x = .95; G.add(mt, hb, br);
    const load = [[.36, .26, .42, -.14, 0], [.34, .22, .4, .24, 0], [.3, .2, .34, -.1, .26]].map(([w, h, d, x, y]) => { const g = carton(w, h, d, M); g.position.x = x; g.userData.y = TOP + .012 + y + h / 2; G.add(g); return g; });

    let p = goal(), step = -1;
    track.classList.add('pinned'); p = goal();
    addEventListener('scroll', st.kick, { passive: true });
    st.tick = (dt, now) => {
      const to = goal(); p += (to - p) * Math.min(1, dt * 6); if (Math.abs(to - p) < .0004 || !dt) p = to;
      const s = p >= .76 ? 3 : p >= .53 ? 2 : p >= .3 ? 1 : 0;
      if (s !== step) { step = s; items.forEach((li, i) => { li.classList.toggle('on', i === s); li.classList.toggle('past', i < s); }); bars.forEach((x, i) => x.setAttribute('aria-current', i === s ? 'step' : 'false')); }
      bars.forEach((x, i) => x.style.setProperty('--p', part(p, EDGE[i], EDGE[i + 1]).toFixed(3)));
      const c = part(p, .02, .235), drop = part(p, .24, .3), Y = .42 - (.42 - TOP) * smooth(part(p, .8, .9)) + .06 * smooth(part(p, .26, .32)) * (1 - part(p, .8, .9));
      G.rotation.y = -.55 + 1.0 * smooth(part(p, .28, .78)) - 1.05 * smooth(part(p, .78, .97));
      pan.position.y = Y;
      // cut
      const cutting = c > 0 && c < 1, i = Math.min(pts.length - 1, Math.floor(c * pts.length)), [hx, hz] = pts[i], away = smooth(part(p, .235, .3));
      kerf.position.y = Y; kerf.count = Math.floor(c * pts.length); kerf.visible = drop < .5; kerf.material.color.set('#ff8a1f').lerp(new THREE.Color('#1c1d2c'), part(p, .235, .262));
      head.position.set(hx, .42 + away * 1.6, hz); gantry.position.set(hx, .42 + away * 1.6, 0); head.visible = gantry.visible = away < 1;
      beam.visible = cutting; glow.intensity = cutting ? 2.5 + Math.sin(now * 60) : 0;
      scrap.position.y = .42 - drop * .02; scrap.position.x = bed.position.x = smooth(drop) * 4; bed.position.y = .42; scrap.visible = bed.visible = drop < 1; scrapM.opacity = 1 - part(drop, .6, 1); 
      // bend
      const bend = k => smooth(part(p, .36 + k * .08, .4 + k * .08)); flaps.forEach((f, j) => { f.rotation.x = bend(j >> 1) * Math.PI / 2; });
      press.forEach((o, j) => { const k = .32 + (j >> 1) * .08, d = smooth(part(p, k, k + .035)) - smooth(part(p, k + .075, k + .105)); o.visible = d > .001; o.position.y = Y + (1 - d) * 1.3; });
      // coat
      const v = part(p, .56, .74), sx = -.62 + v * 1.24, on = v > 0 && v < 1; G.updateMatrixWorld();
      cutS.set(new THREE.Vector3(1, 0, 0), -sx).applyMatrix4(G.matrixWorld); cutC.set(new THREE.Vector3(-1, 0, 0), sx).applyMatrix4(G.matrixWorld);
      steels.forEach(m => { m.visible = v < 1; }); coats.forEach(m => { m.visible = v > 0; });
      const g1 = smooth(part(p, .53, .56)) - smooth(part(p, .74, .77)); gun.visible = g1 > .001; gun.position.set(sx, Y + (1 - g1) * 1.3, Math.sin(v * Math.PI * 14) * .24); gun.rotation.x = Math.cos(v * Math.PI * 14) * .15;
      // assemble
      const m = part(p, .78, .84), hd = part(p, .85, .92); mt.visible = m > 0; mt.position.y = Y + (1 - out(m)) * .9;
      feet.forEach((f, j) => { const q = out(part(p, .79 + j * .012, .87 + j * .012)); f.visible = q > 0; f.position.y = -(1 - q) * .02; const [x, z] = corners(L, W)[j]; f.position.x = x * (1 + (1 - q) * 1.1); f.position.z = z * (1 + (1 - q) * 1.4); f.userData.wheel.rotation.z = Math.sign(x) * (1 - q) * 14; });
      hb.visible = br.visible = hd > 0; hb.position.set(-.405, Y + .03 + (1 - out(hd)) * 1, 0); br.position.set(-.405, Y + .03 + (1 - out(hd)) * 1, 0);
      load.forEach((o, j) => { const q = part(p, .915 + j * .018, .955 + j * .018); o.visible = q > 0; o.position.y = o.userData.y + (1 - q * q) * .9; o.scale.setScalar(clamp(q * 5, .01, 1)); });
      const live = [blow(sparks, dt, cutting, o => { const r = Math.random() * 6.283, u = Math.random(); o.t = 0; o.l = .25 + Math.random() * .5; o.p = [hx, .43, hz]; o.v = [Math.cos(r) * u * .9, .3 + Math.random() * 1.1, Math.sin(r) * u * .9]; }, 4), blow(mist, dt, on, o => { o.t = 0; o.l = .35 + Math.random() * .4; o.p = [gun.position.x, Y + .2, gun.position.z]; o.v = [(Math.random() - .5) * .5, -.45 - Math.random() * .3, (Math.random() - .5) * .5]; }, .2)];
      return p !== to || cutting || on || live[0] || live[1];
    };
    st.kick();
  }

  // The models in the size maker. Each returns { x, z } for its footprint and an optional go(t) that plays once, from 0 to 1.
  const box = (g, m, w, h, d, x = 0, y = 0, z = 0) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const rod = (g, m, a, b, r = .012) => {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), o = add(g, new THREE.CylinderGeometry(r, r, d.length(), 12), m);
    o.position.copy(p).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o;
  };
  const pipe = (g, m, pts, r = .015, bend = .07) => { // a tube through the points with rounded corners
    const P = pts.map(p => new THREE.Vector3(...p)), c = new THREE.CurvePath(); let from = P[0];
    for (let i = 1; i < P.length - 1; i++) { const a = P[i].clone().add(P[i - 1].clone().sub(P[i]).setLength(bend)), b = P[i].clone().add(P[i + 1].clone().sub(P[i]).setLength(bend)); c.add(new THREE.LineCurve3(from, a)); c.add(new THREE.QuadraticBezierCurve3(a, P[i], b)); from = b; }
    c.add(new THREE.LineCurve3(from, P[P.length - 1])); return add(g, new THREE.TubeGeometry(c, 90, r, 10), m);
  };
  const wires = (g, m, w, h, x, y, z, side) => { // a wire mesh panel, centred on x, y, z
    const gap = .055, nx = Math.max(2, Math.round(w / gap)), ny = Math.max(2, Math.round(h / gap)), o = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, nx + ny), m4 = new THREE.Matrix4(), T = .005;
    for (let i = 0; i < nx; i++) m4.makeScale(T, h, T).setPosition((i + .5) / nx * w - w / 2, 0, 0) && o.setMatrixAt(i, m4);
    for (let i = 0; i < ny; i++) m4.makeScale(w, T, T).setPosition(0, (i + .5) / ny * h - h / 2, 0) && o.setMatrixAt(nx + i, m4);
    o.position.set(x, y, z); if (side) o.rotation.y = Math.PI / 2; o.castShadow = true; g.add(o);
  };
  const wheels = (g, L, W, M) => corners(L, W).forEach(([x, z]) => { const c = castor(M); c.position.set(x, 0, z); g.add(c); });
  const drop = (t, i, n) => { const q = clamp(t * (1 + n * .25) - i * .25); return q < .7 ? (1 - (q / .7) ** 2) * .5 : Math.sin((q - .7) / .3 * Math.PI) * .02; };
  const swing = t => t >= 1 ? 1 : 1 - Math.exp(-5 * t) * Math.cos(9 * t);
  const MODELS = {
    platform(g, M, L, W, K, o, two) {
      add(g, slab(L, W, .05, .05, .012), M.coat, 0, TOP - .05); const m = matting(L, W, M); m.position.y = TOP; m.scale.x = .95; g.add(m); wheels(g, L, W, M);
      for (const s of two > .01 ? [-1, 1] : [-1]) { const h = handleBar(W, M), b = brackets(W, M); h.position.set(s * (L / 2 - .045), TOP + .03, 0); b.position.copy(h.position); if (s > 0) h.rotation.z = (1 - smooth(two)) * Math.PI / 2; g.add(h, b); }
      // One carton for about every 50 kg, packed in rows that fit the platform
      const kg = K * 1000, nx = Math.max(1, Math.floor((L - .16) / .3)), nz = Math.max(1, Math.floor((W - .06) / .3)), n = kg / 50, w = (L - .2) / nx, d = (W - .1) / nz, hh = Math.min(.24, .72 / Math.ceil(20 / (nx * nz)));
      for (let i = 0; i < Math.ceil(n); i++) { const f = Math.min(1, n - i), layer = Math.floor(i / (nx * nz)), j = i % (nx * nz), x = j % nx, z = Math.floor(j / nx), c = carton(w - .012, hh - .004, d - .012, M); c.position.set((x - (nx - 1) / 2) * w, TOP + .012 + hh * (layer + .5) + (1 - f) * .25, (z - (nz - 1) / 2) * d); c.rotation.y = ((i * 7) % 5 - 2) * .008; c.scale.setScalar(clamp(f * 1.5, .01, 1)); g.add(c); }
      return { x: L, z: W };
    },
    shelf(g, M, L, W, H, n) {
      wheels(g, L, W, M);
      for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, M.coat, .035, H - .152, .035, x * (L / 2 - .018), (H + .152) / 2, z * (W / 2 - .018));
      const gap = (H - .24) / (n - 1), load = [];
      for (let i = 0; i < n; i++) {
        const y = .2 + i * gap;
        for (const z of [-1, 1]) box(g, M.coat, L - .07, .05, .025, 0, y, z * (W / 2 - .018)); for (const x of [-1, 1]) box(g, M.coat, .025, .05, W - .07, x * (L / 2 - .018), y, 0);
        box(g, M.wood, L - .05, .016, W - .05, 0, y + .012, 0);
        const room = i < n - 1 ? gap - .09 : .22, h = Math.min(.2, room * .8);
        if (h > .05) for (const [x, w] of i % 2 ? [[-.2, .3]] : [[-.24, .34], [.2, .3]]) { const c = carton(L * w, h, W * .6, M); c.position.set(x * L, 0, 0); c.userData = { y: y + .02 + h / 2, max: i < n - 1 ? Math.max(0, room - h) : 1 }; g.add(c); load.push(c); }
      }
      pipe(g, M.coat, [[-L / 2 + .02, H - .12, -W / 2 + .06], [-L / 2 - .1, H - .02, -W / 2 + .06], [-L / 2 - .1, H - .02, W / 2 - .06], [-L / 2 + .02, H - .12, W / 2 - .06]], .014, .04);
      return { x: L, z: W, go: t => load.forEach((c, i) => { c.position.y = c.userData.y + Math.min(c.userData.max, drop(t, i, load.length)); }) };
    },
    cage(g, M, L, W, H, n) {
      wheels(g, L, W, M); add(g, slab(L, W, .045, .03, .008), M.coat, 0, .158); box(g, M.wood, L - .05, .012, W - .05, 0, .207, 0);
      const a = L / 2 - .02, b = W / 2 - .02;
      for (const s of [-1, 1]) { pipe(g, M.coat, [[s * a, .18, -b], [s * a, H, -b], [s * a, H, b], [s * a, .18, b]], .016, .08); wires(g, M.coat, W - .06, H - .3, s * a, (H + .18) / 2 - .02, 0, true); }
      rod(g, M.coat, [-a, H - .06, -b], [a, H - .06, -b], .013); wires(g, M.coat, L - .06, H - .3, 0, (H + .18) / 2 - .02, -b);
      const load = [], gap = (H - .3) / (n + 1);
      for (let i = 0; i <= n; i++) {
        const y = .213 + i * gap;
        if (i) { box(g, M.wood, L - .06, .018, W - .06, 0, y - .01, 0); rod(g, M.coat, [-a, y - .01, b], [a, y - .01, b], .012); }
        const h = Math.min(.24, gap * .6), w = L * (i % 2 ? .34 : .4); for (const s of i % 2 ? [-1] : [-1, 1]) { const c = carton(w, h, W * .62, M); c.position.set(s * L * .225, 0, 0); c.userData = { y: y + h / 2, max: gap - h - .04 }; g.add(c); load.push(c); }
      }
      const y = Math.min(1, H - .3); pipe(g, M.coat, [[a, y, -b + .06], [a + .1, y, -b + .06], [a + .1, y, b - .06], [a, y, b - .06]], .013, .04);
      return { x: L + .1, z: W, go: t => load.forEach((c, i) => { c.position.y = c.userData.y + Math.min(c.userData.max, drop(t, i, load.length)); }) };
    },
    cylinder(g, M, W, D, H, n) {
      const back = -D / 2 + .02, front = D / 2, ux = W * .3, R = Math.min(.125, D * .4, W * .92 / (2 * n)), tall = Math.min(1.15, H * .86);
      for (const s of [-1, 1]) { pipe(g, M.coat, [[s * ux, .06, back], [s * ux, H * .82, back], [s * ux, H, back - .2]], .017, .1); rod(g, M.rubber, [s * ux, H - .055, back - .14], [s * ux, H + .006, back - .206], .022); }
      for (const z of [back, front]) rod(g, M.coat, [-W / 2, .05, z], [W / 2, .05, z], .014); for (const x of [-.5, -.17, .17, .5]) rod(g, M.coat, [x * W, .05, back], [x * W, .05, front], .012);
      rod(g, M.zinc, [-W / 2 - .03, .13, back - .07], [W / 2 + .03, .13, back - .07], .011);
      for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * (W / 2 + .035), .13, back - .07); w.rotation.y = Math.PI / 2; g.add(w); add(w, new THREE.TorusGeometry(.098, .032, 14, 40), M.tyre); add(w, new THREE.CylinderGeometry(.09, .09, .035, 32).rotateX(Math.PI / 2), M.hub); add(w, new THREE.CylinderGeometry(.022, .022, .07, 20).rotateX(Math.PI / 2), M.zinc); rod(g, M.coat, [s * ux, .13, back], [s * ux, .13, back - .07], .012); }
      const hy = tall * .62; for (const y of [hy, .34]) rod(g, M.coat, [-W / 2, y, back], [W / 2, y, back], .013);
      for (const s of [-1, 1]) rod(g, M.coat, [s * W / 2, hy, back], [s * W / 2, hy, back + D * .55], .012);
      const tanks = Array.from({ length: n }, (_, i) => {
        const c = new THREE.Group(), x = (i - (n - 1) / 2) * W / n, nk = tall - R * .8 - .1; c.position.set(x, 0, back + .025 + R); g.add(c);
        add(c, new THREE.CylinderGeometry(R, R, nk, 40), i ? M.gas2 : M.gas1, 0, .065 + nk / 2); add(c, new THREE.SphereGeometry(R, 36, 16, 0, 6.2832, 0, Math.PI / 2).scale(1, .8, 1), M.cap, 0, .065 + nk); add(c, new THREE.CylinderGeometry(.026, .03, .06, 20), M.zinc, 0, .065 + nk + R * .8 + .02); box(c, M.zinc, .085, .02, .02, 0, .065 + nk + R * .8 + .055);
        const chain = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x - W / n / 2, hy, back + (n === 1 || !i ? D * .55 : .02)), new THREE.Vector3(x, hy - .14, back + 4 * R), new THREE.Vector3(x + W / n / 2, hy, back + (n === 1 || i ? D * .55 : .02))), k = Math.ceil(chain.getLength() / .022);
        for (let j = 0; j <= k; j++) { const p = chain.getPoint(j / k), l = add(g, new THREE.TorusGeometry(.012, .0035, 6, 12), M.zinc, p.x, p.y, p.z); l.rotation.set(j % 2 ? 1.57 : 0, 0, 0); }
        return c;
      });
      return { x: W + .13, z: D + .1, go: t => tanks.forEach((c, i) => { c.position.y = drop(t, i, n) * .5; }) };
    },
    tool(g, M, W, D, H, n) {
      wheels(g, W, D, M); const y0 = .16, h = H - y0 - .03;
      add(g, slab(W, D, .03, .02, .006), M.coat, 0, H - .03); box(g, M.rubber, W - .06, .006, D - .06, 0, H + .003, 0);
      box(g, M.coat, W, .03, D, 0, y0 + .015, 0); box(g, M.coat, W, h, .02, 0, y0 + h / 2, -D / 2 + .01); for (const s of [-1, 1]) box(g, M.coat, .02, h, D, s * (W / 2 - .01), y0 + h / 2, 0);
      box(g, M.dark, W - .04, h - .03, D * .3, 0, y0 + h / 2, -D * .33);
      pipe(g, M.coat, [[W / 2, H - .1, -D / 2 + .06], [W / 2 + .09, H - .06, -D / 2 + .06], [W / 2 + .09, H - .06, D / 2 - .06], [W / 2, H - .1, D / 2 - .06]], .013, .035);
      const dh = (h - .05) / n, ds = Array.from({ length: n }, (_, i) => {
        const d = new THREE.Group(); d.position.y = H - .045 - dh * (i + .5); g.add(d);
        box(d, M.coat, W - .05, dh - .012, .018, 0, 0, D / 2 - .009); box(d, M.zinc, W - .09, .014, .02, 0, dh / 2 - .025, D / 2 + .008);
        box(d, M.dark, W - .07, .008, D - .06, 0, -dh / 2 + .02, -.01); for (const s of [-1, 1]) box(d, M.zinc, .006, dh * .6, D - .06, s * (W / 2 - .04), -dh * .15, -.01); box(d, M.zinc, W - .07, dh * .6, .006, 0, -dh * .15, -D / 2 + .05);
        if (i > n - 3) for (let k = 0; k < 4; k++) rod(d, k % 2 ? M.hub : M.zinc, [(k - 1.5) * W * .18, -dh / 2 + .036, D * .05], [(k - 1.5) * W * .18 + .02, -dh / 2 + .036, D * .38], .011);
        return d;
      });
      return { x: W + .09, z: D, go: t => ds.forEach((d, i) => { const k = i - (n - 3); d.position.z = k < 0 ? 0 : D * [.14, .3, .46][k] * out(clamp(t * 1.8 - (2 - k) * .35)); }) };
    },
    shoe(g, M, W, D, H, n) {
      const T = .018; for (const s of [-1, 1]) box(g, M.grey, T, H, D, s * (W / 2 - T / 2), H / 2, 0); for (const y of [T / 2, H - T / 2]) box(g, M.grey, W - 2 * T, T, D, 0, y, 0); box(g, M.dark, W - 2 * T, H - 2 * T, .006, 0, H / 2, -D / 2 + .003);
      const dh = (H - 2 * T) / n, doors = Array.from({ length: n }, (_, i) => {
        const d = new THREE.Group(), y = H - T - dh * (i + 1); d.position.set(0, y + .006, D / 2 - .012); g.add(d);
        box(g, M.grey, W - 2 * T, .008, .02, 0, y, D / 2 - .012); box(d, M.coat, W - 2 * T - .006, dh - .012, .016, 0, dh / 2, 0);
        for (const x of [-.32, 0, .32]) for (const k of [-1, 0, 1]) box(d, M.dark, .006, k ? .05 : .075, .002, x * W + k * .013, dh * .52, .009);
        box(d, M.coat, W - 2 * T - .03, .02, .026, 0, dh - .04, .012);
        // A pair of shoes on the tray behind each door
        box(d, M.zinc, W - .06, dh * .42, .006, 0, dh * .3, -Math.min(D * .5, .075)); const pairs = Math.max(1, Math.floor((W - .06) / .24));
        for (let k = 0; k < pairs * 2; k++) { const s = add(d, new THREE.SphereGeometry(1, 20, 14).scale(.04, .13, .03), k >> 1 & 1 ? M.wood : M.gas1, ((k >> 1) - (pairs - 1) / 2) * .22 + (k % 2 ? .045 : -.045), dh * .62, -.045); s.rotation.x = -.1; }
        return d;
      });
      add(g, new THREE.CylinderGeometry(.013, .013, .02, 20).rotateX(Math.PI / 2), M.zinc, 0, H - .06, D / 2 + .012);
      return { x: W, z: D, go: t => doors.forEach((d, i) => { d.rotation.x = i === 1 ? .62 * swing(clamp(t * 1.2 - .2) ) : 0; }) };
    },
    bench(g, M, L, D, H, n) {
      const x = L / 2 - .05, zd = D / 2 - .17, zs = -D / 2 + .2, sy = H * .6;
      add(g, slab(L, .34, .03, .02, .006), M.coat, 0, H - .03, zd); box(g, M.coat, L - .12, .012, .26, 0, H - .14, zd); add(g, slab(L, .28, .028, .02, .006), M.coat, 0, sy - .028, zs + .02);
      const rest = add(g, slab(L, .17, .02, .02, .004), M.coat, 0, H + .07, zs - .16); rest.rotation.x = Math.PI / 2 - .12;
      for (const s of [-1, 1]) {
        for (const z of [zd - .13, zd + .13]) rod(g, M.coat, [s * x, 0, z], [s * x, H - .02, z], .014); for (const z of [zs - .09, zs + .13]) rod(g, M.coat, [s * x, 0, z], [s * x, sy - .02, z], .014);
        rod(g, M.coat, [s * x, .1, zs - .09], [s * x, .1, zd + .13], .013); rod(g, M.coat, [s * x, sy - .03, zs - .09], [s * x, H + .15, zs - .17], .013); rod(g, M.coat, [s * x, H - .14, zd - .13], [s * x, H - .14, zd + .13], .011);
      }
      rod(g, M.coat, [-x, .1, zd + .13], [x, .1, zd + .13], .012);
      const books = Array.from({ length: n }, (_, i) => { const b = new THREE.Group(); b.position.set((i - (n - 1) / 2) * L / n, 0, zd); b.rotation.y = [.12, -.08, .2][i]; g.add(b); box(b, [M.hub, M.gas2, M.tape][i], .16, .022, .21, 0, .011, 0); box(b, M.cap, .15, .014, .2, .006, .011, .002); rod(b, M.dark, [.11, .006, -.07], [.12, .006, .08], .005); return b; });
      return { x: L, z: D, go: t => books.forEach((b, i) => { b.position.y = H + drop(t, i, n); }) };
    },
  };

  function maker() {
    const M = Object.assign(Mats(Maker.now.colour), { wood: mat('#76513c', .7), dark: mat('#23253a', .7, .1), grey: mat('#565c74', .5, .1), gas1: mat('#2a2d38', .35, .2), gas2: mat('#2c56b8', .35, .1), cap: mat('#f2f2ee', .4) });
    const st = Stage($('maker'), { dist: 4.1, wide: 4.6, look: .34 }), spin = new THREE.Group(); st.scene.add(spin); let body = null, info = {};
    let id = Maker.now.id, now = null, two = 0, yaw = -.6, want = -.6, sig = '', pop = 1, play = 0;
    const lineM = new THREE.MeshBasicMaterial({ color: '#2c2f86', toneMapped: false }), rule = [0, 1, 2].map(() => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), lineM)); spin.add(g); return g; });
    const v = new THREE.Vector3(), tags = ['dimL', 'dimW', 'dimH'].map($);
    const pin = (el, x, y, z) => { v.set(x, y, z).applyMatrix4(spin.matrixWorld).project(st.cam); const c = st.gl.domElement; const px = clamp((v.x + 1) / 2 * c.clientWidth, 48, c.clientWidth - 48), py = clamp((1 - v.y) / 2 * c.clientHeight, 20, c.clientHeight - 20); el.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%)`; el.at = [px, py]; };
    // Small models: slide the two floor labels apart so both stay readable
    const part = (a, b) => { if (a.hidden || b.hidden || !a.at || !b.at) return; const need = (a.offsetWidth + b.offsetWidth) / 2 + 6, dx = b.at[0] - a.at[0], gap = need - Math.abs(dx); if (gap <= 0 || Math.abs(b.at[1] - a.at[1]) > a.offsetHeight + 4) return; const d = dx < 0 ? -gap / 2 : gap / 2; a.style.transform = `translate(${a.at[0] - d}px,${a.at[1]}px) translate(-50%,-50%)`; b.style.transform = `translate(${b.at[0] + d}px,${b.at[1]}px) translate(-50%,-50%)`; };
    // The rulers stay on the sides that face the viewer, however the model is turned
    const sides = () => { const c = Math.cos(yaw) < 0 ? -1 : 1, n = Math.sin(yaw) > 0 ? -1 : 1; return { L: c, W: n, Hx: -c, Hz: n }; }; let at = sides();
    const goal = () => Maker.now.v.map(n => n / 1000);
    now = goal();
    function rebuild() {
      if (body) { spin.remove(body); body.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
      body = new THREE.Group(); spin.add(body); info = MODELS[id](body, M, ...now, Maker.now.o, two); info.go?.(play);
      const tall = id === 'platform' ? 0 : now[2], x = info.x / 2 + .16, z = info.z / 2 + .16;
      const bar = (g, len, axis, px, py, pz) => { g.position.set(px, py, pz); g.children.forEach((o, i) => { const s = [.008, .008, .008], e = [0, 0, 0]; if (i) { s[axis === 0 ? 2 : 0] = .07; s[axis] = .008; e[axis] = (i === 1 ? -1 : 1) * len / 2; } else s[axis] = len; o.scale.set(...s); o.position.set(...e); }); };
      bar(rule[0], now[0], 0, 0, .004, z * at.L); bar(rule[1], now[1], 2, x * at.W, .004, 0); rule[2].visible = tall > 0; if (tall) bar(rule[2], tall, 1, x * at.Hx, tall / 2, info.z / 2 * at.Hz);
      const k = Math.max(1, (tall + .75) / 1.55); st.aim(4.1 * k, Math.min(4.6 * Math.max(1, k * .85), 2.7 + info.x + info.z), tall ? tall * .38 : .3);
    }
    st.tick = dt => {
      const n = Maker.now, k = calm || !dt ? 1 : Math.min(1, dt * 9); let move = false;
      if (id !== n.id) { pop = calm || !dt ? 0 : near(pop, 0, dt * 6); if (!pop) { id = n.id; now = goal(); two = n.o === 2 ? 1 : 0; play = calm ? 1 : 0; sig = ''; } move = true; }
      else {
        if (pop < 1) { pop = calm || !dt ? 1 : near(pop, 1, dt * 2.6); move = true; }
        goal().forEach((g, i) => { now[i] += (g - now[i]) * k; if (Math.abs(g - now[i]) < .001) now[i] = g; else move = true; });
        const t = n.o === 2 ? 1 : 0; two = calm || id !== 'platform' ? t : near(two, t, dt * 2.2); if (two !== t) move = true;
        if (play < 1 && pop > .5) { play = calm || !dt ? 1 : near(play, 1, dt * .8); } if (play < 1) move = true;
      }
      yaw += (want - yaw) * Math.min(1, dt * 7 || 1); if (Math.abs(want - yaw) < .0005) yaw = want;
      at = sides(); const s = [id, now, id === n.id && n.o, two, at.L, at.W].join(); if (s !== sig && id === n.id) { sig = s; rebuild(); } info.go?.(play);
      M.coat.color.set(n.colour);
      const grow = id !== n.id ? pop : pop < 1 ? 1 + 2.2 * (pop - 1) ** 3 + 1.2 * (pop - 1) ** 2 : 1; spin.scale.setScalar(Math.max(.01, grow));
      spin.rotation.y = yaw - (1 - pop) * (id !== n.id ? -1.2 : 1.2); spin.updateMatrixWorld(); st.cam.updateMatrixWorld();
      pin(tags[0], 0, .02, (info.z / 2 + .16) * at.L); pin(tags[1], (info.x / 2 + .16) * at.W, .02, 0); pin(tags[2], (info.x / 2 + .16) * at.Hx, now[2] / 2, info.z / 2 * at.Hz); part(tags[0], tags[1]);
      tags.forEach((el, i) => { el.textContent = n.tags[i]; el.style.opacity = n.tags[i] && pop > .8 && id === n.id ? 1 : 0; });
      return move || yaw !== want;
    };
    turn($('maker'), () => want, a => { want = a; st.kick(); });
    Maker.draw = st.kick; st.kick();
  }

  // Without 3D: the photo in the hero, the four steps as a plain row, and the sliders still write the enquiry
  if (!can) {
    if ($('trolley')) { $('trolley').parentElement.remove(); $('still').hidden = false; $('rig').querySelector('.ctl').remove(); $('rig').querySelector('span').textContent = '600 × 900 mm, carries 300 kg.'; }
    if ($('make')) {
    document.querySelector('.custom').style.gridTemplateColumns = 'minmax(0,1fr)'; document.querySelector('.custom .view').remove(); $('make').style.paddingLeft = 'max(var(--x),calc((100vw - 1240px)/2))'; }
  } else {
    if ('enabled' in THREE.ColorManagement) THREE.ColorManagement.enabled = true; else THREE.ColorManagement.legacyMode = false;
    if ($('trolley')) hero();
    if (!calm && $('track')) { $('track').classList.add('pinned'); $('steps').children[0].classList.add('on'); soon($('track'), build); }
    if ($('custom')) soon($('custom'), maker);
  }
}
