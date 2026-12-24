/* Drawing, input and menus. Reads the match from Sim and changes it only through Sim.command(). */
(function () {
  'use strict';
  const S = window.Sim, T = window.THREE, $ = id => document.getElementById(id);
  // ME is this player's seat in the rules (0 or 1). Whichever seat you have, your own map is drawn on the left.
  const GAP = .72, seat = new URLSearchParams(location.search).get('seat') === '2' ? 1 : 0;
  let ME = 0;
  const spot = s => s === ME ? 0 : 1;   // seat -> 0 left, 1 right
  const at = (left0right1, x) => left0right1 === 0 ? x - S.FIELD.w - GAP / 2 : S.FIELD.w + GAP / 2 - x;   // field -> world
  const wx = (s, x) => at(spot(s), x);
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
  const ball = new T.SphereGeometry(1, 20, 14), box = new T.BoxGeometry(1, 1, 1), disc = new T.CylinderGeometry(1, 1, 1, 28), gem = new T.OctahedronGeometry(1);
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
  const card3d = new T.PlaneGeometry(1, 1);
  let shown = null, mapGroup = null, drift = [], ripples = [], life = [];
  function showMap(map) {
    if (shown === map) return; shown = map;
    const th = MapArt.THEMES[map.id], css = document.documentElement.style; css.setProperty('--planks', `url(${MapArt.planks(map)})`); ['--wood', '--wood2', '--rim'].forEach((k, i) => css.setProperty(k, th.frame[i]));
    if (mapGroup) { scene.remove(mapGroup); mapGroup.traverse(o => { if (o.userData.own) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
    mapGroup = new T.Group(); scene.add(mapGroup); drift = []; ripples = []; life = [];
    const own = (geo, m) => { const o = new T.Mesh(geo, m); o.userData.own = true; mapGroup.add(o); return o; };
    for (const s of [0, 1]) {
      const tex = new T.CanvasTexture(MapArt.canvas(map)); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      if (s) { tex.wrapS = T.RepeatWrapping; tex.repeat.x = -1; }
      // painted colours as they are, with shadows laid over the top
      const top = own(flat, new T.MeshBasicMaterial({ map: tex })), shade = own(flat, new T.ShadowMaterial({ opacity: th.shadow }));
      for (const m of [top, shade]) { m.rotation.x = -Math.PI / 2; m.position.set(at(s, S.FIELD.w / 2), 0, 0); }
      shade.position.y = .01; shade.receiveShadow = true;
      // props are flat pictures facing the camera, standing on their spot
      for (const [kind, x, z, size] of map.props) {
        const F = MapArt.FRAME, w = (F.l + F.r) * size, h = (F.up + F.down) * size, k = Math.sin(TILT), art = new T.CanvasTexture(MapArt.sprite(kind, map)); art.colorSpace = T.SRGBColorSpace; art.anisotropy = 4;
        const o = own(card3d, new T.MeshBasicMaterial({ map: art, alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide })), up = (F.up - F.down) / 2 * size * k, front = kind === 'log' ? .95 : 0;
        o.quaternion.copy(camera.quaternion); o.scale.set(s ? -w : w, h * k, 1); o.position.set(at(s, x), 0, wz(z + front)).addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), up).addScaledVector(new T.Vector3(0, 0, 1).applyQuaternion(camera.quaternion), kind === 'log' || kind === 'gate' ? 1.6 : size * .6);
      }
      const eggs = model('eggs' + s, () => {
        const g = new T.Group();
        for (const [x, z] of [[-.5, .05], [.5, .05], [0, -.35], [0, .42], [-.72, -.42], [.72, -.42]]) { mesh(ball, s ? 0xffc2ae : 0xe4fbd4, .36, .36, .36, x, .3, z, g); mesh(ball, 0x1d3a2c, .15, .15, .15, x, .57, z + .12, g); }
        return g;
      });
      eggs.position.set(at(s, map.nest[0]), 0, wz(map.nest[1])); mapGroup.add(eggs);
      if (calm) continue;
      if (map.id === 'pond') {
        for (let i = 0; i < 4; i++) { const o = own(ball, new T.MeshBasicMaterial({ color: i % 2 ? 0xff8a3c : 0x0b5f86, transparent: true, opacity: i % 2 ? .75 : .5 })); o.scale.set(.09, .01, .24); life.push({ kind: 'fish', o, s, a: i * 1.7, r: 1.35 + i * .28, v: (i % 2 ? 1 : -1) * (.28 + i * .05) }); }
        for (let i = 0; i < 2; i++) { const o = dragonfly(i); mapGroup.add(o); life.push({ kind: 'fly', o, s, a: i * 3 + s, x: 6.5, z: 7.6 }); }
      }
      if (map.id === 'bog') {
        for (let i = 0; i < 2; i++) { const o = model('duck', () => { const g = new T.Group(); mesh(ball, 0xf5f0e0, .3, .22, .42, 0, .16, 0, g); mesh(ball, 0x2f8a4a, .18, .18, .18, 0, .46, .3, g); mesh(ball, 0xffa32c, .1, .05, .13, 0, .42, .5, g); mesh(ball, 0xd8c9a8, .32, .13, .28, 0, .22, -.08, g); return g; }); mapGroup.add(o); life.push({ kind: 'duck', o, s, a: i * 3.1, r: .75 }); }
        for (let i = 0; i < 5; i++) { const o = own(ball, new T.MeshBasicMaterial({ color: 0xfff4e4, transparent: true, depthWrite: false })); life.push({ kind: 'smoke', o, s, t: i / 5 }); }
      }
      if (map.id === 'marsh') for (let i = 0; i < 4; i++) { const o = own(flat, new T.MeshBasicMaterial({ map: mist, transparent: true, depthWrite: false, opacity: .3 })); o.rotation.x = -Math.PI / 2; o.scale.set(.5, .16, 1); life.push({ kind: 'mist', o, s, x: i * 4, z: 2.5 + i * 4.1, v: .25 + i * .07, a: i * 2 }); }
      if (map.stream) for (let i = 0; i < 6; i++) { const o = own(ball, new T.MeshBasicMaterial({ color: th.water[3], transparent: true })); o.scale.set(.16, .01, .035); life.push({ kind: 'flow', o, s, t: i / 6, off: (i % 3 - 1) * .24 }); }
      for (const [x, z, rx, rz] of map.water) for (let i = 0; i < 3; i++) { const o = own(ringGeo, new T.MeshBasicMaterial({ color: th.water[3], transparent: true, depthWrite: false })); ripples.push({ o, s, x, z, rx, rz, t: i / 3, px: 0, pz: 0 }); }
      for (let i = 0; i < 9; i++) { const o = own(ball, new T.MeshBasicMaterial({ color: th.drift, transparent: true })); drift.push({ o, s, x: Math.random() * 13, z: Math.random() * 16.8, a: Math.random() * 6, v: .25 + Math.random() * .3 }); }
    }
    if (!$('hud').hidden || !$('menu').hidden) requestAnimationFrame(fit);
  }
  const mist = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, '#dff4ffcc'); q.addColorStop(.5, '#cfe8ff55'); q.addColorStop(1, '#cfe8ff00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  function dragonfly(i) {
    const c = i ? 0xff5fa2 : 0x2f7df0, g = model('dragonfly' + i, () => { const g = new T.Group(); mesh(ball, c, .07, .07, .34, 0, 0, -.1, g); mesh(ball, c, .11, .1, .11, 0, 0, .26, g); return g; }), w = new T.Group();
    for (const [x, z] of [[-1, .1], [1, .1], [-1, -.1], [1, -.1]]) { const q = mesh(ball, 0xeafcff, .3, .015, .08, x * .3, .05, z, w); q.rotation.y = x * z * 2; q.castShadow = false; }
    const o = new T.Group(); o.add(g, w); o.userData.wings = w; return o;
  }
  function ambient(dt) {
    const kind = shown.id;
    for (const q of life) {
      const m = q.s ? -1 : 1;
      if (q.kind === 'fish') { q.a += q.v * dt; const r = q.r + Math.sin(q.a * 3) * .12; q.o.position.set(at(q.s, 6.5 + Math.cos(q.a) * r), .015, wz(7.6 + Math.sin(q.a) * r)); q.o.rotation.y = Math.atan2(-Math.sin(q.a) * m * q.v, Math.cos(q.a) * q.v) + Math.sin(q.a * 22) * .18; }
      else if (q.kind === 'fly') { q.a += dt; const x = 6.5 + Math.sin(q.a * .7) * 4.2 + Math.sin(q.a * 2.3) * .6, z = 7 + Math.cos(q.a * .53) * 4.4, px = at(q.s, x), pz = wz(z); q.o.rotation.y = Math.atan2(px - q.o.position.x, pz - q.o.position.z); q.o.position.set(px, 2 + Math.sin(q.a * 3) * .15, pz); q.o.userData.wings.scale.y = 1; q.o.userData.wings.rotation.z = Math.sin(q.a * 60) * .5; }
      else if (q.kind === 'duck') { q.a += dt * .3; const [cx, cz, rx, rz] = shown.water[0], f = a => [at(q.s, cx + Math.cos(a) * rx * .6), wz(cz + Math.sin(a) * rz * .55)], [px, pz] = f(q.a), [nx, nz] = f(q.a + .05); q.o.position.set(px, Math.sin(q.a * 9) * .02, pz); q.o.rotation.y = Math.atan2(nx - px, nz - pz); }
      else if (q.kind === 'smoke') { if ((q.t += dt * .28) >= 1) q.t -= 1; const h = shown.props.find(p => p[0] === 'house'); q.o.position.set(at(q.s, h[1] + .84) + q.t * .5, 5.6 + q.t * 1.8, wz(h[2])); q.o.scale.setScalar(.12 + q.t * .28); q.o.material.opacity = .75 * (1 - q.t); }
      else if (q.kind === 'mist') { q.a += dt; q.x += q.v * dt; if (q.x > 12.9) q.x = 0; q.o.position.set(at(q.s, q.x), .9, wz(q.z + Math.sin(q.a * .3) * .6)); q.o.material.opacity = .5 * Math.sin(Math.min(1, q.x / 12.9) * Math.PI); }
      else { const p = shown.stream.pts; if ((q.t += dt * .22) >= 1) q.t -= 1; const k = q.t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(k)), f = k - i, dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1]; q.o.position.set(at(q.s, p[i][0] + dx * f), .012, wz(p[i][1] + dz * f)); { const l = Math.hypot(dx, dz); q.o.position.x -= dz / l * q.off * m; q.o.position.z += dx / l * q.off; } q.o.rotation.y = -Math.atan2(dz, dx * m); q.o.material.opacity = .8 * Math.sin(q.t * Math.PI) * (Math.hypot(p[i][0] + dx * f - shown.bridge[0], p[i][1] + dz * f - shown.bridge[1]) < 1.15 ? 0 : 1); }
    }
    for (const q of ripples) {
      if ((q.t += dt * .35) >= 1) { q.t -= 1; q.px = (Math.random() - .5) * q.rx; q.pz = (Math.random() - .5) * q.rz; }
      q.o.position.set(at(q.s, q.x + q.px), .02, wz(q.z + q.pz)); q.o.scale.set(.1 + q.t * .6, 1, .1 + q.t * .45); q.o.material.opacity = .55 * (1 - q.t);
    }
    for (const q of drift) {
      q.a += dt; q.x += (kind !== 'marsh' ? -.8 : Math.sin(q.a) * .4) * q.v * dt * 1.6; q.z += (kind !== 'marsh' ? 1.6 : Math.cos(q.a * .7) * .5) * q.v * dt * 1.6;
      if (q.z > 17) q.z = -.3; if (q.x < -.3) q.x = 13; if (q.x > 13.3) q.x = 0; if (q.z < -.5) q.z = 16.8;
      q.o.position.set(at(q.s, q.x), 2.2, wz(q.z) + 1.3);
      if (kind !== 'marsh') { q.o.scale.set(kind === 'bog' ? .2 : .12, .03, kind === 'bog' ? .11 : .08); q.o.rotation.set(Math.sin(q.a * 2) * .7, q.a, 0); } else q.o.scale.setScalar(.075);
      q.o.material.opacity = kind !== 'marsh' ? .9 : .35 + .65 * Math.max(0, Math.sin(q.a * 2.2));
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
    clearScene(); ME = level ? seat : 0; game = S.createGame(mapIndex); showMap(game.map); playing = !!level; skill = level || skill; pointer = null; running = true; clock = 0;
    bots = [0, 1].map(s => playing && s === ME ? null : S.createBot(level || 'normal'));
    placing = selected = null;
    $('hud').hidden = !playing; $('menu').hidden = playing; $('paused').hidden = $('end').hidden = $('vs').hidden = $('tip').hidden = true; clearTimeout(introT);
    fit(); if (playing) { lastPay = game.payT; updateHud(); versus(); }
  }
  // both players slide in, then the match starts
  let introT = 0, lastPay = 0;
  function versus() {
    running = false; $('vs').hidden = false; $('vsMap').textContent = game.map.name; $('vsBot').textContent = skill === 'easy' ? 'Easy bot' : 'Normal bot'; draw(0, 0);
    clearTimeout(introT); introT = setTimeout(endVersus, 1900);
  }
  function endVersus() { if ($('vs').hidden) return; clearTimeout(introT); $('vs').hidden = true; running = true; last = performance.now(); if (document.hidden) pause(true); else hint('Pick a frog, then place it on the left map', 5); }
  $('vs').addEventListener('pointerdown', endVersus);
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

  const onWater = (x, z) => S.inWater(game.map, x, z);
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
        if (!mud) a.obj.rotation.y = Math.atan2(spot(s) ? -q.vx : q.vx, q.vz);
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
    else if (ev.e === 'leak') { ring(wx(ev.s, game.map.nest[0]), wz(game.map.nest[1]), 2, 0xff4b3a, .45); const el = $('lives' + spot(ev.s)).parentNode; el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); if (ev.s === ME && playing) { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } }
    else if (ev.e === 'round' && playing) { const d = S.SENDS.find(q => q.round === ev.n && ev.n > 1); if (d) hint(d.name + ' unlocked: you can send them now', 3); }
    else if (ev.e === 'end') finish();
  }
  function finish() {
    if (!playing) { start(null); return; }
    running = false; stopPlacing(); select(null); $('paused').hidden = true;
    const [a, b] = game.sides, m = Math.floor(game.t / 60), s = String(Math.floor(game.t % 60)).padStart(2, '0');
    $('end').className = 'screen ' + (game.winner === ME ? 'won' : game.winner === -1 ? 'drawn' : 'lost'); $('endPic').src = game.winner === ME ? pics.tongue : pics.red;
    $('confetti').innerHTML = game.winner === ME ? Array.from({ length: 60 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#ffd84a', '#69c847', '#ff6d52', '#49b2e0', '#ffb3d1'][i % 5]};animation-delay:${Math.random() * 2.5}s;animation-duration:${2.2 + Math.random() * 2}s"></i>`).join('') : '';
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
    box($('frame'), x - 4, y - 4, w + 8, h + 8); box($('flash'), x, y, w / 2 - GAP * p / 2, h); box($('divider'), cx - GAP * p / 2, y, GAP * p, h);
    $('badge').style.left = cx + 'px';
    const by = y + h - Math.max(28, H * .05), step = Math.max(46, H * .07); Object.assign($('pause').style, { left: cx + 'px', top: by + 'px' }); Object.assign($('chat').style, { left: cx + 'px', top: by - step + 'px' }); Object.assign($('chatMenu').style, { left: cx + 'px', bottom: H - by + step * 1.6 + 'px' });
    for (const i of [0, 1]) Object.assign($('say' + i).style, { left: x + w * (i ? .75 : .25) + 'px', top: y + 14 + 'px' });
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
  function select(id) { selected = id; range.visible = false; $('frogPanel').hidden = !id; if (id) { $('hint').classList.remove('on'); buildPanel(); placePanel(); } }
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
  function card(parent, img, html, title) { const b = document.createElement('button'); b.className = 'card'; b.setAttribute('aria-label', title); b.innerHTML = (img ? `<img alt="" src="${img}">` : '') + `<span class="num">${html}</span>`; $(parent).append(b); return b; }
  $('face0').src = $('vsYou').src = pics.tongue; $('face1').src = $('vsFoe').src = pics.tongue; $('logoFrog').src = pics.tongue; $('logoBug').src = pics.red;
  // tooltip beside a card, for a mouse or keyboard
  function tip(b, title, lines) {
    const show = () => { if (!live()) return; const el = $('tip'), q = b.getBoundingClientRect(); el.innerHTML = `<b>${title}</b>${lines.map(l => `<span>${l}</span>`).join('')}`; el.hidden = false; el.style.left = $('side').getBoundingClientRect().right + 10 + 'px'; el.style.top = Math.min(innerHeight - el.offsetHeight - 8, q.top) + 'px'; }, hide = () => { $('tip').hidden = true; };
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); }); b.addEventListener('pointerleave', hide); b.addEventListener('pointerdown', hide); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(); }); b.addEventListener('blur', hide);
  }
  const short = n => n >= 1000 ? (n / 1000).toFixed(1) + 'K' : n;
  const frogCards = Object.entries(S.FROGS).map(([type, d], i) => {
    const cost = d.levels[0].cost, b = card('frogs', pics[type], `<span class="cost"><svg><use href="#i-coin"/></svg>${cost}</span>`, `${d.name}, $${cost}. ${d.info} (key ${i + 1})`);
    const pick = () => { if (!live()) return; if (placing === type) stopPlacing(); else if (game.sides[ME].cash < cost) hint('Not enough cash', 1.5); else { beginPlacing(type); hint(`${d.name}: ${d.info}`, 2.5); } };
    b.addEventListener('pointerdown', e => { if (e.button) return; if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); dragStart = [e.clientX, e.clientY]; pick(); });
    b.addEventListener('click', e => { if (e.detail === 0) pick(); });     // keyboard press
    tip(b, d.name, [d.info, `Costs ${cost}, key ${i + 1}`]);
    return { b, type, cost, pick };
  });
  const boostCards = [['bugBoost', 'red', 'Bug boost: your sent bugs run faster for 10 seconds'], ['frogBoost', 'tongue', 'Frog boost: your frogs attack faster for 10 seconds']].map(([id, pic, info]) => {
    const b = card('boosts', pics[pic], '<span></span>', info);
    b.addEventListener('click', () => { if (!live()) return; const me = game.sides[ME]; if (S.command(game, ME, { do: id })) { hint(info, 2.5); updateHud(); } else hint(me[id + 'T'] > 0 ? 'Already boosted' : 'No boosts left', 1.5); });
    b.classList.add(id); tip(b, info.split(':')[0], [info.split(': ')[1].replace(/^./, c => c.toUpperCase()), 'Three uses each match']);
    return { b, id, n: b.querySelector('.num span') };
  });
  const sendCards = S.SENDS.map(d => {
    const b = card('sends', pics[d.id], `<span>x${d.count}</span><span class="up"><svg><use href="#i-up"/></svg><i style="font-style:normal"></i></span><span class="cost"><svg><use href="#i-coin"/></svg>${short(d.cost)}</span>`, `${d.name} x${d.count}, $${d.cost}` + (d.income ? `, +$${d.income} income` : ', no income'));
    b.addEventListener('click', () => {
      if (!live()) return; const me = game.sides[ME];
      if (S.command(game, ME, { do: 'send', id: d.id })) updateHud();
      else hint(game.round < d.round ? `${d.name} unlock in round ${d.round}` : me.sends.length >= S.MAX_QUEUE ? 'Send queue is full' : 'Not enough cash', 1.5);
    });
    tip(b, `${d.name} x${d.count}`, [`Costs ${d.cost}`, d.income ? `Raises your income by ${d.income}` : 'No income']);
    return { b, d, note: b.querySelector('.up i') };
  });
  // empty places for frogs and bugs still to come
  for (const [id, n] of [['frogs', 4], ['sends', 6]]) while ($(id).children.length < n) { const e = document.createElement('div'); e.className = 'empty'; e.innerHTML = '<svg><use href="#i-lock"/></svg>'; $(id).append(e); }
  let queueKey = '';
  const text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  function updateHud() {
    if (!game || !playing) return; const me = game.sides[ME];
    for (const s of [0, 1]) { const n = game.sides[s].lives; text($('lives' + spot(s)), String(n)); $('bar' + spot(s)).style.clipPath = `inset(0 ${100 - n / S.START_LIVES * 100}% 0 0)`; }
    text($('roundWord'), game.round ? 'Round' : 'Starts in'); text($('round'), String(game.round || Math.ceil(game.roundT)));
    text($('cash'), Math.floor(me.cash).toLocaleString('en')); text($('income'), me.income.toLocaleString('en'));
    $('ring').style.background = `conic-gradient(var(--up) ${(1 - game.payT / S.PAY_EVERY) * 360}deg, #0008 0)`;
    for (const c of boostCards) { const on = me[c.id + 'T'] > 0; text(c.n, on ? Math.ceil(me[c.id + 'T']) + 's' : String(me[c.id + 's'])); c.b.classList.toggle('live', on); c.b.classList.toggle('off', !on && !me[c.id + 's']); }
    const key = me.sends.map(q => q.type).join(); if (key !== queueKey) { queueKey = key; $('queue').innerHTML = me.sends.map(q => `<img alt="" src="${pics[q.type]}">`).join(''); }
    for (const c of frogCards) { c.b.classList.toggle('off', me.cash < c.cost); c.b.classList.toggle('on', placing === c.type); }
    for (const c of sendCards) { const locked = game.round < c.d.round; c.b.classList.toggle('off', locked || me.cash < c.d.cost || me.sends.length >= S.MAX_QUEUE); text(c.note, locked ? 'R' + c.d.round : String(c.d.income)); }
    const f = chosen(), up = $('frogPanel').querySelector('[data-a=upgrade]'); if (f && up) up.classList.toggle('off', me.cash < S.FROGS[f.type].levels[f.level + 1].cost);
  }
  let hintT = 0;
  function hint(t, sec) { text($('hint'), t); $('hint').classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => $('hint').classList.remove('on'), sec * 1000); }

  function pause(on) { if (!$('vs').hidden) return; if (!playing || game.winner !== null) return; running = !on; $('paused').hidden = !on; $('tip').hidden = true; if (on) $('pauseInfo').textContent = `${game.map.name}, ${game.round ? 'round ' + game.round : 'getting ready'}, ${skill} bot`; if (on) stopPlacing(); if (selected) buildPanel(); }
  $('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false);
  $('quit').onclick = $('toMenu').onclick = () => { select(null); start(null); };
  // quick messages between the players
  const SAY = ['Good luck!', 'Nice!', 'Oops!', 'Ha ha!'], sayT = [0, 0];
  function say(side, i) { const el = $('say' + side); text(el, SAY[i]); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(sayT[side]); sayT[side] = setTimeout(() => el.classList.remove('on'), 2400); }
  const chatOpen = on => { $('chatMenu').hidden = !on; $('chat').setAttribute('aria-expanded', on); };
  $('chat').onclick = () => chatOpen($('chatMenu').hidden);
  SAY.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { chatOpen(false); if (!live()) return; say(0, i); const now = game; setTimeout(() => { if (game === now && live()) say(1, i ? 1 + Math.floor(Math.random() * 3) : 0); }, 1300); }; $('chatMenu').append(b); });
  addEventListener('pointerdown', e => { if (!e.target.closest('#chat,#chatMenu')) chatOpen(false); });
  $('restart').onclick = $('again').onclick = () => { select(null); start(skill); };
  // menu: the match behind it plays on whichever map is picked
  S.MAPS.forEach((m, i) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.className = 'map-' + m.id; b.innerHTML = `<b>${m.name}</b><img alt="" src="${MapArt.preview(m, 620).toDataURL('image/jpeg', .88)}"><small>${m.info}</small>`; b.onclick = () => { mapIndex = i; menuState(); start(null); }; $('maps').append(b); });
  document.querySelectorAll('[data-skill]').forEach(b => b.onclick = () => { skill = b.dataset.skill; menuState(); });
  function menuState() { [...$('maps').children].forEach((b, i) => b.setAttribute('aria-checked', i === mapIndex)); document.querySelectorAll('[data-skill]').forEach(b => b.setAttribute('aria-checked', b.dataset.skill === skill)); }
  menuState(); $('play').onclick = () => start(skill);
  addEventListener('keydown', e => {
    if (!playing) return;
    if (!$('vs').hidden) { if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') endVersus(); return; }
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
        if (playing) { if (game.payT > lastPay) { const f = $('paid'); text(f, '+' + game.sides[ME].income); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } lastPay = game.payT; }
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
