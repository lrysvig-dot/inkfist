/* Drawing, input and menus. Reads the match from Sim and changes it only through Sim.command(). */
(function () {
  'use strict';
  const S = window.Sim, T = window.THREE, $ = id => document.getElementById(id);
  const ME = 0, GAP = .72;
  const wx = (s, x) => s === 0 ? x - S.FIELD.w - GAP / 2 : S.FIELD.w + GAP / 2 - x;   // field -> world
  const wz = z => z - S.FIELD.d / 2;

  // ---------- scene ----------
  const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  /* The view: a flat camera looking down at TILT. fit() stretches the picture upwards so the
     ground is exactly as seen from straight above, while frogs and bugs still show their faces. */
  const TILT = 58 * Math.PI / 180;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 100);
  camera.position.set(0, Math.sin(TILT) * 40, Math.cos(TILT) * 40); camera.lookAt(0, 0, 0);
  const lights = () => { const h = new T.HemisphereLight(0xffffff, 0x9db58a, 2.3), d = new T.DirectionalLight(0xfff3d6, 1.9); d.position.set(-7, 22, 5); return [h, d]; };
  const [sky, sun] = lights(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 50 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sky, sun);

  const mats = {}, mat = c => mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c }));
  const ball = new T.SphereGeometry(1, 20, 14), box = new T.BoxGeometry(1, 1, 1), disc = new T.CylinderGeometry(1, 1, 1, 28);
  function mesh(geo, color, sx, sy, sz, x, y, z, parent) {
    const m = new T.Mesh(geo, mat(color)); m.scale.set(sx, sy, sz); m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = m.receiveShadow = true; (parent || scene).add(m); return m;
  }

  /* Merge a model's shapes into one coloured mesh plus one dark, slightly larger copy behind it (the outline). */
  const modelMat = new T.MeshLambertMaterial({ vertexColors: true }), edgeMat = new T.MeshBasicMaterial({ color: 0x14261c, side: T.BackSide });
  const EDGE = .055, ringGeo = new T.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2);
  function bake(group) {
    const pos = [], nor = [], col = [], edge = [], v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
    group.updateMatrixWorld(true);
    group.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry.toNonIndexed(), p = g.attributes.position, q = g.attributes.normal, c = o.material.color; nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); n.copy(v).normalize().applyMatrix3(nm).normalize(); v.applyMatrix4(o.matrixWorld);
        pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); edge.push(v.x + n.x * EDGE, v.y + n.y * EDGE, v.z + n.z * EDGE);
        n.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z);
      }
      g.dispose();
    });
    const a = new T.BufferGeometry(), b = new T.BufferGeometry(), f = x => new T.Float32BufferAttribute(x, 3);
    a.setAttribute('position', f(pos)); a.setAttribute('normal', f(nor)); a.setAttribute('color', f(col)); b.setAttribute('position', f(edge));
    return () => { const g = new T.Group(), m = new T.Mesh(a, modelMat); m.castShadow = true; g.add(m, new T.Mesh(b, edgeMat)); return g; };
  }
  const baked = {}, model = (key, build) => (baked[key] || (baked[key] = bake(build())))();

  // ---------- the map on screen ----------
  const flat = new T.PlaneGeometry(S.FIELD.w, S.FIELD.d), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shown = null, mapGroup = null, drift = [], ripples = [];
  const PROPS = {
    rock: g => { mesh(ball, 0x8d968c, 1, .75, .85, 0, .3, 0, g); mesh(ball, 0xaab3a6, .62, .5, .5, -.2, .72, .1, g); mesh(ball, 0x7a8379, .45, .35, .4, .85, .15, .45, g); },
    stump: g => { mesh(disc, 0x7a4d28, .85, .75, .85, 0, .35, 0, g); mesh(disc, 0xe0b878, .7, .08, .7, 0, .76, 0, g); mesh(disc, 0xb98548, .38, .1, .38, 0, .78, 0, g); for (const a of [.4, 2.3, 4.4]) mesh(ball, 0x7a4d28, .35, .22, .35, Math.cos(a) * .85, .1, Math.sin(a) * .85, g); },
    mushroom: (g, glow) => { mesh(disc, 0xf3e6cf, .3, 1.1, .3, 0, .5, 0, g); mesh(ball, glow ? 0x46e6c3 : 0xe0432f, .95, .6, .95, 0, 1.1, 0, g); for (const [x, z, q] of [[.05, .35, .26], [-.55, .25, .18], [.6, .1, .19], [-.15, -.35, .2]]) mesh(ball, 0xffffff, q, .12, q, x, 1.1 + .6 * Math.sqrt(1 - (x * x + z * z) / .9), z, g); mesh(disc, 0xf3e6cf, .18, .6, .18, 1, .3, .4, g); mesh(ball, glow ? 0x46e6c3 : 0xe0432f, .5, .34, .5, 1, .65, .4, g); },
    reeds: g => { for (const [x, z, h] of [[-.6, 0, 3.4], [.1, .3, 4.2], [.8, -.1, 3]]) { mesh(disc, 0x5e9a3a, .09, h, .09, x, h / 2, z, g); mesh(disc, 0x7b4a25, .24, 1.1, .24, x, h, z, g); } }
  };
  function showMap(map) {
    if (shown === map) return; shown = map;
    const th = MapArt.THEMES[map.id], css = document.documentElement.style; ['--wood', '--wood2', '--rim'].forEach((k, i) => css.setProperty(k, th.frame[i]));
    if (mapGroup) { scene.remove(mapGroup); mapGroup.traverse(o => { if (o.userData.own) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
    mapGroup = new T.Group(); scene.add(mapGroup); drift = []; ripples = [];
    const own = (geo, m) => { const o = new T.Mesh(geo, m); o.userData.own = true; mapGroup.add(o); return o; };
    for (const s of [0, 1]) {
      const tex = new T.CanvasTexture(MapArt.canvas(map)); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      if (s) { tex.wrapS = T.RepeatWrapping; tex.repeat.x = -1; }
      // painted colours as they are, with shadows laid over the top
      const top = own(flat, new T.MeshBasicMaterial({ map: tex })), shade = own(flat, new T.ShadowMaterial({ opacity: th.shadow }));
      for (const m of [top, shade]) { m.rotation.x = -Math.PI / 2; m.position.set(wx(s, S.FIELD.w / 2), 0, 0); }
      shade.position.y = .01; shade.receiveShadow = true;
      for (const [kind, x, z, size] of map.props) {
        const glow = map.id === 'marsh', o = model('prop-' + kind + (glow ? '-glow' : '') + size, () => { const g = new T.Group(); PROPS[kind](g, glow); g.scale.setScalar(size); return g; });
        o.position.set(wx(s, x), 0, wz(z)); mapGroup.add(o);
      }
      const eggs = model('eggs' + s, () => {
        const g = new T.Group();
        for (const [x, z] of [[-.5, .05], [.5, .05], [0, -.35], [0, .42], [-.72, -.42], [.72, -.42]]) { mesh(ball, s ? 0xffc2ae : 0xe4fbd4, .36, .36, .36, x, .3, z, g); mesh(ball, 0x1d3a2c, .15, .15, .15, x, .57, z + .12, g); }
        return g;
      });
      eggs.position.set(wx(s, map.nest[0]), 0, wz(map.nest[1])); mapGroup.add(eggs);
      if (calm) continue;
      for (const [x, z, rx, rz] of map.water) for (let i = 0; i < 3; i++) { const o = own(ringGeo, new T.MeshBasicMaterial({ color: th.water[3], transparent: true, depthWrite: false })); ripples.push({ o, s, x, z, rx, rz, t: i / 3, px: 0, pz: 0 }); }
      for (let i = 0; i < 9; i++) { const o = own(ball, new T.MeshBasicMaterial({ color: th.drift, transparent: true })); drift.push({ o, s, x: Math.random() * 13, z: Math.random() * 16.8, a: Math.random() * 6, v: .25 + Math.random() * .3 }); }
    }
    if (!$('hud').hidden || !$('menu').hidden) requestAnimationFrame(fit);
  }
  function ambient(dt) {
    const kind = shown.id;
    for (const q of ripples) {
      if ((q.t += dt * .35) >= 1) { q.t -= 1; q.px = (Math.random() - .5) * q.rx; q.pz = (Math.random() - .5) * q.rz; }
      q.o.position.set(wx(q.s, q.x + q.px), .02, wz(q.z + q.pz)); q.o.scale.set(.1 + q.t * .6, 1, .1 + q.t * .45); q.o.material.opacity = .55 * (1 - q.t);
    }
    for (const q of drift) {
      q.a += dt; q.x += (kind === 'bog' ? -.8 : Math.sin(q.a) * .4) * q.v * dt * 1.6; q.z += (kind === 'bog' ? 1.6 : Math.cos(q.a * .7) * .5) * q.v * dt * 1.6;
      if (q.z > 17) q.z = -.3; if (q.x < -.3) q.x = 13; if (q.x > 13.3) q.x = 0; if (q.z < -.5) q.z = 16.8;
      q.o.position.set(wx(q.s, q.x), 2.2, wz(q.z) + 1.3);
      if (kind === 'bog') { q.o.scale.set(.2, .03, .11); q.o.rotation.set(Math.sin(q.a * 2) * .7, q.a, 0); } else q.o.scale.setScalar(kind === 'marsh' ? .075 : .05);
      q.o.material.opacity = kind === 'bog' ? .9 : kind === 'marsh' ? .35 + .65 * Math.max(0, Math.sin(q.a * 2.2)) : .55;
      if (q.x < .15 || q.x > 12.85) q.o.material.opacity = 0;
    }
  }

  // ---------- placeholder frogs and bugs ----------
  function frogModel(type) {
    const g = new T.Group(), b = model('frog-' + type, () => frogShape(type)); g.add(b); g.userData.body = b; return g;
  }
  function frogShape(type) {
    const c = S.FROGS[type].color, fat = type === 'toad' ? 1.2 : 1, b = new T.Group(); b.scale.setScalar(1.5);
    mesh(ball, c, .46 * fat, .38, .46, 0, .42, 0, b);
    for (const i of [-1, 1]) {
      mesh(ball, c, .2, .14, .28, i * .42 * fat, .2, .12, b);
      mesh(ball, 0xffffff, .16, .16, .16, i * .23, .8, .16, b);
      mesh(ball, 0x14211a, .085, .085, .085, i * .23, .86, .28, b);
    }
    if (type === 'tongue') mesh(ball, 0xff6f91, .22, .07, .1, 0, .45, .42, b);
    if (type === 'dart') { const t = mesh(disc, 0xffc928, .09, .6, .09, 0, .5, .6, b); t.rotation.x = Math.PI / 2; }
    if (type === 'toad') mesh(disc, 0x5c3b1e, .24, .3, .24, 0, .82, -.22, b);
    if (type === 'ice') for (const i of [-1, 0, 1]) mesh(box, 0xffffff, .13, .4, .13, i * .2, .82, -.25, b).rotation.z = -i * .4;
    const holder = new T.Group(); holder.add(b); return holder;
  }
  const bugModel = type => model('bug-' + type, () => bugShape(type));
  function bugShape(type) {
    const g = new T.Group(), d = S.BUGS[type], r = d.size;
    const dark = type === 'beetle' ? 0xff8a3c : 0x1c2027;
    if (type === 'snail') {
      mesh(ball, 0xe9d3a4, r * .5, r * .3, r * 1.15, 0, r * .3, 0, g); mesh(ball, d.color, r * .62, r * .75, r * .75, 0, r * .85, -r * .15, g);
    } else {
      mesh(ball, d.color, r * .82, r * .72, r, 0, r * .75, 0, g);
      mesh(ball, dark, r * .5, r * .48, r * .45, 0, r * .7, r * .95, g);
      mesh(box, dark, r * .1, r * .1, r * 1.6, 0, r * 1.43, -r * .05, g);
    }
    for (const i of [-1, 1]) mesh(ball, 0xffffff, r * .2, r * .2, r * .2, i * r * .28, r * (type === 'snail' ? .75 : 1), r * 1.15, g);
    if (type === 'wasp') for (const i of [-1, 1]) mesh(ball, 0xe8fbff, r * .7, r * .08, r * .35, i * r * .8, r * 1.4, -r * .1, g);
    if (type === 'beetle') mesh(box, dark, r * .2, r * .9, r * .2, 0, r * 1.25, r * 1.3, g).rotation.x = .5;
    return g;
  }

  // ---------- match state ----------
  let game = null, bots = [], skill = 'easy', mapIndex = 0, running = false, playing = false, clock = 0, last = 0;
  let placing = null, pointer = null, selected = null;
  const actors = new Map(), pool = {}, fx = [];

  function start(level) {
    clearScene(); game = S.createGame(mapIndex); showMap(game.map); playing = !!level; skill = level || skill; pointer = null; running = true; clock = 0;
    bots = [playing ? null : S.createBot('normal'), S.createBot(level || 'normal')];
    placing = selected = null;
    $('hud').hidden = !playing; $('menu').hidden = playing; $('paused').hidden = $('end').hidden = true;
    fit(); if (playing) { updateHud(); hint('Pick a frog below, then place it on the left map', 5); }
  }
  function clearScene() {
    for (const a of actors.values()) scene.remove(a.obj); actors.clear();
    for (const f of fx) scene.remove(f.obj); fx.length = 0;
  }
  function release(id, a) { scene.remove(a.obj); if (a.kind) (pool[a.kind] = pool[a.kind] || []).push(a.obj); actors.delete(id); }
  function actor(id, kind, make) {
    let a = actors.get(id);
    if (!a) { const p = pool[kind]; a = { obj: p && p.length ? p.pop() : make(), kind, kick: 0 }; scene.add(a.obj); actors.set(id, a); }
    a.seen = true; return a;
  }

  const onWater = (x, z) => game.map.water.some(w => Math.hypot((x - w[0]) / w[2], (z - w[1]) / w[3]) < .98);
  const padModel = () => model('pad', () => { const g = new T.Group(); mesh(disc, 0x3f9a35, .85, .1, .85, 0, .04, 0, g); mesh(disc, 0x5cbb47, .62, .12, .62, 0, .05, 0, g); return g; });
  function draw(dt, ahead) {
    ambient(dt);
    for (const a of actors.values()) a.seen = false;
    for (let s = 0; s < 2; s++) {
      const p = game.sides[s];
      for (const f of p.frogs) {
        const a = actor(f.id, 'frog-' + f.type, () => frogModel(f.type)), k = 1 + f.level * .08;
        a.obj.position.set(wx(s, f.x), 0, wz(f.z)); a.obj.scale.setScalar(k);
        if (onWater(f.x, f.z)) actor('pad' + f.id, 'pad', padModel).obj.position.set(wx(s, f.x), 0, wz(f.z));
        a.kick = Math.max(0, a.kick - dt * 5);
        const b = a.obj.userData.body; b.scale.set(1 + a.kick * .18, 1 - a.kick * .25, 1 + a.kick * .18); b.rotation.y = a.face || 0;
      }
      for (const b of p.bugs) {
        const a = actor(b.id, 'bug-' + b.type, () => bugModel(b.type)), v = b.v;
        const d = b.d + v * ahead, q = S.pathAt(game.map, d), n = S.pathAt(game.map, d + .15), x = wx(s, q[0]), z = wz(q[1]);
        a.obj.position.set(x, (b.type === 'wasp' ? .1 : 0) + Math.abs(Math.sin(d * 5)) * .07, z);
        if (d + .15 < game.map.track.length && d > 0) a.obj.rotation.y = Math.atan2(wx(s, n[0]) - x, wz(n[1]) - z);
        
      }
      for (const q of p.shots) {
        const mud = q.kind === 'mud';
        const a = actor(q.id, q.kind, () => { const g = new T.Group(); mud ? mesh(ball, 0x6b4423, .34, .34, .34, 0, 0, 0, g) : mesh(ball, 0xffe14d, .12, .12, .4, 0, 0, 0, g); return g; });
        a.obj.position.set(wx(s, q.x), mud ? .7 + Math.sin(Math.min(1, q.t / q.T) * Math.PI) * 1.8 : .55, wz(q.z));
        if (!mud) a.obj.rotation.y = Math.atan2(s ? -q.vx : q.vx, q.vz);
      }
    }
    for (const [id, a] of actors) if (!a.seen) release(id, a);
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; if (f.t >= f.life) { scene.remove(f.obj); if (f.own) f.own.dispose(); fx.splice(i, 1); } else f.run(f.t / f.life, f.obj); }
  }

  const areaGeo = new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
  function ring(x, z, r, color, life) {
    const m = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }), o = new T.Mesh(ringGeo, m);
    o.position.set(x, .12, z); scene.add(o); fx.push({ obj: o, own: m, t: 0, life, run: k => { o.scale.setScalar(.01 + r * Math.sqrt(k)); m.opacity = 1 - k; } });
  }
  function handle(ev) {
    const x = wx(ev.s, ev.x), z = wz(ev.z);
    if (ev.e === 'fire') {
      const a = actors.get(ev.id), tx = wx(ev.s, ev.tx), tz = wz(ev.tz);
      if (a) { a.kick = 1; a.face = Math.atan2(tx - x, tz - z); }
      if (ev.type === 'tongue') {
        const g = new T.Group(), len = Math.hypot(tx - x, tz - z); g.position.set(x, .5, z); g.rotation.y = Math.atan2(tx - x, tz - z);
        mesh(box, 0xff5c8a, .2, .14, 1, 0, 0, .5, g); scene.add(g);
        fx.push({ obj: g, t: 0, life: .16, run: k => { g.scale.z = Math.max(.01, len * Math.sin(k * Math.PI)); } }); g.scale.z = .01;
      }
      if (ev.type === 'ice') ring(x, z, 2.9, 0xffffff, .4);
    } else if (ev.e === 'pop') {
      if (fx.length > 150) return;
      for (let i = 0; i < (ev.big ? 9 : 3); i++) {
        const o = mesh(ball, ev.color, .18, .18, .18, x, .5, z), a = Math.random() * 6.3, v = .5 + Math.random() * (ev.big ? 1.6 : .8);
        fx.push({ obj: o, t: 0, life: .35, run: k => { o.position.set(x + Math.cos(a) * v * k, .5 + Math.sin(k * Math.PI) * .6, z + Math.sin(a) * v * k); o.scale.setScalar(.2 * (1 - k)); } });
      }
    } else if (ev.e === 'boom') ring(x, z, ev.r, 0x6b4423, .3);
    else if (ev.e === 'leak') { ring(wx(ev.s, game.map.nest[0]), wz(game.map.nest[1]), 2, 0xff4b3a, .45); const el = $('lives' + ev.s).parentNode; el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); }
    else if (ev.e === 'round' && playing) { const d = S.SENDS.find(q => q.round === ev.n && ev.n > 1); if (d) hint(d.name + ' unlocked: you can send them now', 3); }
    else if (ev.e === 'end') finish();
  }
  function finish() {
    if (!playing) { start(null); return; }
    running = false; stopPlacing(); select(null); $('paused').hidden = true;
    const [a, b] = game.sides, m = Math.floor(game.t / 60), s = String(Math.floor(game.t % 60)).padStart(2, '0');
    $('result').textContent = game.winner === ME ? 'You win' : game.winner === -1 ? 'Draw' : 'You lose';
    $('when').textContent = `${game.map.name}, round ${game.round}, ${m}:${s}`;
    $('stats').innerHTML = '<tr><th></th><th>You</th><th>Bot</th></tr>' + [['Eggs left', a.lives, b.lives], ['Bugs popped', a.popped, b.popped], ['Bugs sent', a.sent, b.sent], ['Income', a.income, b.income]].map(q => `<tr>${q.map(v => `<td>${v}</td>`).join('')}</tr>`).join('');
    $('end').hidden = false;
  }

  // ---------- layout: strip on the left, bars on top, both maps filling the rest ----------
  const view = { p: 1, x: 0, y: 0 };
  function fit() {
    const W = innerWidth, H = innerHeight, mw = S.FIELD.w * 2 + GAP, md = S.FIELD.d, rim = 6;
    const top = Math.max(28, H * .05), room = H - top - rim * 2;
    const side = Math.max(H * .135, 74, Math.min(H * .22, (W - room / md * mw) / 2 - rim * 2));
    const p = Math.min(room / md, (W - side - rim * 3) / mw), w = p * mw, h = p * md;
    const x = Math.max(side + rim * 1.5, (W - w) / 2), y = top + rim + Math.max(0, (room - h) / 2);
    const cx = x + w / 2, cy = y + h / 2, k = Math.sin(TILT);
    Object.assign(view, { p, x: cx, y: cy });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(W, H, false);
    Object.assign(camera, { left: -cx / p, right: (W - cx) / p, top: cy / p * k, bottom: -(H - cy) / p * k }); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.setScissorTest(false); renderer.clear(); renderer.setScissor(x, H - y - h, w, h); renderer.setScissorTest(true);
    const box = (el, l, t, bw, bh) => Object.assign(el.style, { left: l + 'px', top: t + 'px', width: bw + 'px', height: bh + 'px' });
    box($('frame'), x - 4, y - 4, w + 8, h + 8); box($('divider'), cx - GAP * p / 2, y, GAP * p, h);
    Object.assign($('pause').style, { left: cx + 'px', top: y + h - Math.max(28, H * .05) + 'px' });
    const css = document.documentElement.style; css.setProperty('--top', top + 'px'); css.setProperty('--side', side + 'px'); css.setProperty('--u', Math.min(side / 14, (H - top) / 82) + 'px');
    placePanel();
  }
  addEventListener('resize', fit);

  // ---------- buying, placing, selecting ----------
  const ghost = new T.Group(); ghost.visible = false; scene.add(ghost);
  const rangeMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .3, depthWrite: false });
  const range = new T.Mesh(areaGeo, rangeMat); range.position.y = .06; range.visible = false; scene.add(range);
  const ray = new T.Raycaster(), floor = new T.Plane(new T.Vector3(0, 1, 0), 0), hitPoint = new T.Vector3();
  function toField(e) {
    ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
    return ray.ray.intersectPlane(floor, hitPoint) ? { x: hitPoint.x + S.FIELD.w + GAP / 2, z: hitPoint.z + S.FIELD.d / 2 } : null;
  }
  function beginPlacing(type) {
    select(null); placing = type; ghost.clear(); ghost.add(frogModel(type)); ghost.visible = false; pointer = null; updateHud();
  }
  function stopPlacing() { placing = null; ghost.visible = false; range.visible = false; if (playing) updateHud(); }
  function moveGhost(e) {
    pointer = toField(e); if (!pointer) return;
    ghost.visible = range.visible = pointer.x < S.FIELD.w + 1;
    ghost.position.set(wx(ME, pointer.x), 0, wz(pointer.z)); range.position.set(ghost.position.x, .06, ghost.position.z);
    range.scale.setScalar(S.FROGS[placing].levels[0].range);
    rangeMat.color.set(S.canPlace(game, ME, pointer.x, pointer.z) ? 0xffffff : 0xff3b2f);
  }
  function drop(e) {
    const p = toField(e), type = placing; if (!p) return;
    if (S.command(game, ME, { do: 'place', type, x: p.x, z: p.z })) stopPlacing();
    else hint(game.sides[ME].cash < S.FROGS[type].levels[0].cost ? 'Not enough cash' : p.x > S.FIELD.w ? 'Your side is on the left' : 'No room there', 1.5);
  }
  const live = () => playing && running;
  let dragStart = null;
  addEventListener('pointermove', e => { if (live() && placing) moveGhost(e); });
  addEventListener('pointerup', e => {                                // drag a card straight onto the field
    if (live() && placing && dragStart && Math.hypot(e.clientX - dragStart[0], e.clientY - dragStart[1]) > 30) {
      if (e.clientX > $('side').getBoundingClientRect().right) drop(e); else stopPlacing();
    }
    dragStart = null;
  });
  addEventListener('pointercancel', () => { dragStart = null; if (placing) stopPlacing(); });
  $('view').addEventListener('pointerdown', e => {
    if (!live()) return;
    if (e.button === 2) { stopPlacing(); return; }
    if (placing) { moveGhost(e); drop(e); return; }
    const p = toField(e); if (!p) return;
    const f = game.sides[ME].frogs.map(f => [f, Math.hypot(f.x - p.x, f.z - p.z - .3)]).filter(q => q[1] < 1.1).sort((a, b) => a[1] - b[1])[0];
    select(f ? f[0].id : null);
  });
  $('view').addEventListener('contextmenu', e => e.preventDefault());

  const chosen = () => selected && game.sides[ME].frogs.find(f => f.id === selected);
  function select(id) { selected = id; range.visible = false; $('frogPanel').hidden = !id; if (id) { buildPanel(); placePanel(); } }
  function buildPanel() {
    const f = chosen(); if (!f) return select(null);
    const def = S.FROGS[f.type], next = def.levels[f.level + 1], coin = '<svg><use href="#i-coin"/></svg> ', after = next ? Object.assign({}, f.st, next) : f.st;
    // bars: yellow is now, green is what the next upgrade adds
    const bar = (name, now, then, max) => `<span>${name}</span><u><i class="next" style="width:${Math.min(100, then / max * 100)}%"></i><i style="width:${Math.min(100, now / max * 100)}%"></i></u>`;
    $('frogPanel').innerHTML = `<div class="p-head"><img alt="" src="${pics[f.type]}"><div><b>${def.name}</b><span class="pips">${def.levels.map((_, i) => `<i class="${i <= f.level ? 'got' : ''}"></i>`).join('')}</span></div><button class="x" data-a="close" aria-label="Close">X</button></div>` +
      `<div class="stats">${bar('Damage', f.st.dmg * (f.st.targets || f.st.shots || 1), after.dmg * (after.targets || after.shots || 1), 20)}${bar('Speed', 1 / f.st.rate, 1 / after.rate, 3)}${bar('Range', f.st.range, after.range, 5.5)}</div>` +
      `<div class="ups">${def.levels.slice(1).map((u, i) => i < f.level ? `<div class="done"><span>${u.name}</span><span>Owned</span></div>` : i === f.level ? `<button data-a="upgrade"><span>${u.name}</span><span>${coin}${u.cost}</span></button>` : `<div class="lock"><span>${u.name}</span><span>${coin}${u.cost}</span></div>`).join('')}</div>` +
      `<button class="sell" data-a="sell">Sell for ${coin}${Math.floor(f.spent * .7)}</button>`;
    range.visible = true; rangeMat.color.set(0xffffff); range.position.set(wx(ME, f.x), .06, wz(f.z)); range.scale.setScalar(f.st.range);
    updateHud();
  }
  function placePanel() {
    if (!selected) return; const el = $('frogPanel'), top = document.querySelector('header').offsetHeight + 12;
    el.style.left = view.x + GAP * view.p / 2 + 14 + 'px'; el.style.top = Math.max(top, Math.min(view.y, (innerHeight + top) / 2) - el.offsetHeight / 2) + 'px';
  }
  $('frogPanel').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !live()) return;
    if (b.dataset.a === 'close') return select(null);
    if (S.command(game, ME, { do: b.dataset.a, frog: selected })) { if (b.dataset.a === 'sell') select(null); else buildPanel(); updateHud(); }
    else hint('Not enough cash', 1.5);
  });

  // ---------- panels ----------
  // Card pictures are the real models, drawn once.
  const picture = (function () {
    const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 100), size = new T.Vector2(); cam.position.set(0, Math.sin(.75) * 20, Math.cos(.75) * 20);
    sc.add(...lights()); renderer.setPixelRatio(1); renderer.setSize(160, 160, false); renderer.setScissorTest(false);
    return obj => {
      sc.add(obj); const b = new T.Box3().setFromObject(obj), m = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() * .4;
      Object.assign(cam, { left: -r, right: r, top: r, bottom: -r }); cam.position.set(m.x, m.y + Math.sin(.75) * 20, m.z + Math.cos(.75) * 20); cam.lookAt(m); cam.updateProjectionMatrix();
      renderer.render(sc, cam); sc.remove(obj); return renderer.domElement.toDataURL();
    };
  })();
  const pics = {}; for (const t in S.FROGS) pics[t] = picture(frogModel(t)); for (const t of S.ENABLED.bugs) { const m = bugModel(t); m.rotation.y = .6; const g = new T.Group(); g.add(m); pics[t] = picture(g); }
  function card(parent, img, html, title) { const b = document.createElement('button'); b.className = 'card'; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = (img ? `<img alt="" src="${img}">` : '') + `<span class="num">${html}</span>`; $(parent).append(b); return b; }
  const short = n => n >= 1000 ? (n / 1000).toFixed(1) + 'K' : n;
  const frogCards = Object.entries(S.FROGS).map(([type, d], i) => {
    const cost = d.levels[0].cost, b = card('frogs', pics[type], `<span class="cost"><svg><use href="#i-coin"/></svg>${cost}</span>`, `${d.name}, $${cost}. ${d.info} (key ${i + 1})`);
    const pick = () => { if (!live()) return; if (placing === type) stopPlacing(); else if (game.sides[ME].cash < cost) hint('Not enough cash', 1.5); else { beginPlacing(type); hint(`${d.name}: ${d.info}`, 2.5); } };
    b.addEventListener('pointerdown', e => { if (e.button) return; if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); dragStart = [e.clientX, e.clientY]; pick(); });
    b.addEventListener('click', e => { if (e.detail === 0) pick(); });     // keyboard press
    return { b, type, cost, pick };
  });
  const boostCards = [['bugBoost', 'red', 'Bug boost: your sent bugs run faster for 10 seconds'], ['frogBoost', 'tongue', 'Frog boost: your frogs attack faster for 10 seconds']].map(([id, pic, info]) => {
    const b = card('boosts', pics[pic], '<span></span>', info);
    b.addEventListener('click', () => { if (!live()) return; const me = game.sides[ME]; if (S.command(game, ME, { do: id })) { hint(info, 2.5); updateHud(); } else hint(me[id + 'T'] > 0 ? 'Already boosted' : 'No boosts left', 1.5); });
    return { b, id, n: b.querySelector('.num span') };
  });
  const sendCards = S.SENDS.map(d => {
    const b = card('sends', pics[d.id], `<span>x${d.count}</span><span class="up"><svg><use href="#i-up"/></svg><i style="font-style:normal"></i></span><span class="cost"><svg><use href="#i-coin"/></svg>${short(d.cost)}</span>`, `${d.name} x${d.count}, $${d.cost}` + (d.income ? `, +$${d.income} income` : ', no income'));
    b.addEventListener('click', () => {
      if (!live()) return; const me = game.sides[ME];
      if (S.command(game, ME, { do: 'send', id: d.id })) updateHud();
      else hint(game.round < d.round ? `${d.name} unlock in round ${d.round}` : me.sends.length >= S.MAX_QUEUE ? 'Send queue is full' : 'Not enough cash', 1.5);
    });
    return { b, d, note: b.querySelector('.up i') };
  });
  // empty places for frogs and bugs still to come
  for (const [id, n] of [['frogs', 4], ['sends', 6]]) while ($(id).children.length < n) { const e = document.createElement('div'); e.className = 'empty'; e.innerHTML = '<svg><use href="#i-lock"/></svg>'; $(id).append(e); }
  let queueKey = '';
  const text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  function updateHud() {
    if (!game || !playing) return; const me = game.sides[ME];
    for (const s of [0, 1]) { const n = game.sides[s].lives; text($('lives' + s), String(n)); $('bar' + s).style.clipPath = `inset(0 ${100 - n / S.START_LIVES * 100}% 0 0)`; }
    text($('round'), game.round ? 'Round ' + game.round : 'Starts in ' + Math.ceil(game.roundT)); text($('cash'), Math.floor(me.cash).toLocaleString('en')); text($('income'), me.income.toLocaleString('en'));
    $('ring').style.background = `conic-gradient(var(--up) ${(1 - game.payT / S.PAY_EVERY) * 360}deg, #0008 0)`;
    for (const c of boostCards) { const on = me[c.id + 'T'] > 0; text(c.n, on ? Math.ceil(me[c.id + 'T']) + 's' : String(me[c.id + 's'])); c.b.classList.toggle('live', on); c.b.classList.toggle('off', !on && !me[c.id + 's']); }
    const key = me.sends.map(q => q.type).join(); if (key !== queueKey) { queueKey = key; $('queue').innerHTML = me.sends.map(q => `<img alt="" src="${pics[q.type]}">`).join(''); }
    for (const c of frogCards) { c.b.classList.toggle('off', me.cash < c.cost); c.b.classList.toggle('on', placing === c.type); }
    for (const c of sendCards) { const locked = game.round < c.d.round; c.b.classList.toggle('off', locked || me.cash < c.d.cost || me.sends.length >= S.MAX_QUEUE); text(c.note, locked ? 'R' + c.d.round : String(c.d.income)); }
    const f = chosen(), up = $('frogPanel').querySelector('[data-a=upgrade]'); if (f && up) up.classList.toggle('off', me.cash < S.FROGS[f.type].levels[f.level + 1].cost);
  }
  let hintT = 0;
  function hint(t, sec) { text($('hint'), t); $('hint').classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => $('hint').classList.remove('on'), sec * 1000); }

  function pause(on) { if (!playing || game.winner !== null) return; running = !on; $('paused').hidden = !on; if (on) stopPlacing(); if (selected) buildPanel(); }
  $('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false);
  $('quit').onclick = $('toMenu').onclick = () => { select(null); start(null); };
  $('again').onclick = () => { select(null); start(skill); };
  // menu: the match behind it plays on whichever map is picked
  S.MAPS.forEach((m, i) => { const b = document.createElement('button'), c = document.createElement('canvas'), src = MapArt.canvas(m); c.width = 520; c.height = 520 * src.height / src.width; c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); b.setAttribute('role', 'radio'); b.innerHTML = `<img alt="" src="${c.toDataURL('image/jpeg', .85)}"><b>${m.name}</b><small>${m.info}</small>`; b.onclick = () => { mapIndex = i; menuState(); start(null); }; $('maps').append(b); });
  document.querySelectorAll('[data-skill]').forEach(b => b.onclick = () => { skill = b.dataset.skill; menuState(); });
  function menuState() { [...$('maps').children].forEach((b, i) => b.setAttribute('aria-checked', i === mapIndex)); document.querySelectorAll('[data-skill]').forEach(b => b.setAttribute('aria-checked', b.dataset.skill === skill)); }
  menuState(); $('play').onclick = () => start(skill);
  addEventListener('keydown', e => {
    if (!playing) return;
    if (e.key === 'Escape') { if (placing) stopPlacing(); else if (selected) select(null); else pause(running); }
    else if (live() && frogCards[+e.key - 1]) frogCards[+e.key - 1].pick();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

  // ---------- main loop ----------
  let hudT = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    if (running) {
      clock += dt;
      while (clock >= S.DT && running) {
        clock -= S.DT; bots.forEach((b, s) => b && b(game, s)); S.step(game);
        const evs = game.events; game.events = []; evs.forEach(handle);
      }
      draw(dt, running ? clock : 0);
      if ((hudT += dt) > .1) { hudT = 0; updateHud(); }
    }
    renderer.render(scene, camera);
  }
  start(null); requestAnimationFrame(frame);
  window.__game = { get state() { return game; }, screen(x, z) { const v = new T.Vector3(wx(ME, x), 0, wz(z)).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; } };
})();
