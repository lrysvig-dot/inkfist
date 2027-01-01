/* Drawing, input and menus. Reads the match from Sim and changes it only through Sim.command(). */
setTimeout(function () {                    // a moment later, so the loading screen is painted first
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
  const scene = new T.Scene();
  /* The view: a flat camera looking down at TILT. fit() stretches the picture upwards so the
     ground is exactly as seen from straight above, while frogs and bugs still show their faces. */
  const TILT = 58 * Math.PI / 180;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 100);
  camera.position.set(0, Math.sin(TILT) * 40, Math.cos(TILT) * 40); camera.lookAt(0, 0, 0);
  const lights = () => { const h = new T.HemisphereLight(0xffffff, 0x9db58a, 2.3), d = new T.DirectionalLight(0xfff3d6, 1.9); d.position.set(-7, 22, 5); return [h, d]; };
  scene.add(...lights());

  /* Drawing in bulk. Everything that comes in numbers (frogs, ants, tongues, sparks) is a `bit`: a place in the scene that only
     names its shapes. Once a frame gather() collects all bits with the same shape into one draw, however many there are. */
  const sorts = new Map(), buckets = [];
  const sort = (geo, material, order) => { const k = geo.id + '|' + material.id + '|' + (order || 0); let q = sorts.get(k); if (!q) sorts.set(k, q = { geo, material, order: order || 0, by: {} }); return q; };
  const holder = parts => { const o = new T.Object3D(); o.parts = parts; return o; }, bit = (geo, material, order) => holder([sort(geo, material, order)]);
  function bucket(q, mask) { const b = q.by[mask] = { q, mask, n: 0, room: 0, mesh: null }; buckets.push(b); return b; }
  function room(b) {
    const old = b.mesh, m = new T.InstancedMesh(b.q.geo, b.q.material, b.room = b.room * 2 || 16); m.instanceMatrix.setUsage(T.DynamicDrawUsage); if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array); scene.remove(old); old.dispose(); }
    m.frustumCulled = m.matrixAutoUpdate = false; m.renderOrder = b.q.order; m.layers.mask = b.mask; scene.add(b.mesh = m);
  }
  function gather() {
    for (const b of buckets) b.n = 0;
    scene.updateMatrixWorld();
    scene.traverseVisible(o => { if (o.parts) for (const q of o.parts) { const b = q.by[o.layers.mask] || bucket(q, o.layers.mask); if (b.n === b.room) room(b); o.matrixWorld.toArray(b.mesh.instanceMatrix.array, b.n++ * 16); } });
    for (const b of buckets) if (b.mesh) { b.mesh.visible = b.n > 0; b.mesh.count = b.n; b.mesh.instanceMatrix.needsUpdate = b.n > 0; }
  }
  scene.matrixWorldAutoUpdate = false;   // gather() has done it, and the picture is drawn twice
  // the same thing as ordinary meshes, for card pictures; returns the way to undo it
  function solid(obj) { const made = []; obj.traverse(o => { if (o.parts) made.push([o, o.parts.map(q => new T.Mesh(q.geo, q.material))]); }); for (const [o, ms] of made) o.add(...ms); return () => { for (const [o, ms] of made) o.remove(...ms); }; }

  const bloom = Glow.bloom(renderer), shine = o => { o.traverse(q => q.layers.enable(Glow.LAYER)); return o; };
  // light with no body: only the bloom sees it
  const lampGeo = new T.SphereGeometry(1, 10, 8), lampMats = {}, lamp = (color, r) => { const o = bit(lampGeo, lampMats[color] || (lampMats[color] = new T.MeshBasicMaterial({ color }))); o.scale.setScalar(r); o.layers.set(Glow.LAYER); return o; };
  $('view').addEventListener('webglcontextlost', e => { e.preventDefault(); pause(true); });
  /* A slow device gets a lighter picture instead of a slow game: first fewer pixels, then no bloom, then fewer pixels still. ?quality=high keeps everything. */
  let quality = 0, slowT = 0, slowN = 0; const keep = new URLSearchParams(location.search).get('quality') === 'high';
  function pace(dt) {
    if (keep || quality > 2 || dt > 1) return; slowT += dt; if (++slowN < 90 && slowT < 3) return;
    const each = slowT / slowN;
    if (each > .037 || quality < 2 && each > .0215 && each < .031) {   // under 27 a second, or stuck between 32 and 46; a phone saving power draws 30 on purpose, and that is fine
      quality++; fit(); if (quality === 2) bloom.on = false; } slowT = slowN = 0;
  }

  // where a sound comes from: across the screen, and softer from the other player's map
  const snd = (name, s, x, much, vol) => Sound.play(name, { x: (x || 0) / S.FIELD.w, much, vol: (s === undefined || s === ME ? 1 : .3) * (vol || 1) });
  const mats = {}, mat = c => mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c }));
  const ball = new T.SphereGeometry(1, 20, 14), box = new T.BoxGeometry(1, 1, 1), disc = new T.CylinderGeometry(1, 1, 1, 28), gem = new T.OctahedronGeometry(1), coneGeo = new T.ConeGeometry(1, 1, 14);
  function mesh(geo, color, sx, sy, sz, x, y, z, parent) {
    const m = new T.Mesh(geo, mat(color)); m.scale.set(sx, sy, sz); m.position.set(x || 0, y || 0, z || 0);
    (parent || scene).add(m); return m;
  }

  /* Merge a model's shapes into one coloured mesh plus one dark, slightly larger copy behind it (the outline). */
  const steps = new T.DataTexture(new Uint8Array([120, 120, 175, 255, 255]), 5, 1, T.RedFormat); steps.needsUpdate = true;   // cartoon shading: shade, half tone, light
  const modelMat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: T.DoubleSide }), edgeMat = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 24000 }), boldMat = edgeMat.clone();   // pushed back, so outlines never poke through
  const troopEdge = edgeMat.clone(); troopEdge.polygonOffsetUnits = 17000; boldMat.polygonOffsetUnits = 9000;   // small pale things that must stand out: nearly black, and not so far back that the ground swallows it
  // a soft shade underneath, light along the upper rim and one round shine on every curve (never on flat faces)
  const polish = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
    { vec3 N = normalize(normal), E = isOrthographic ? vec3(0., 0., 1.) : normalize(vViewPosition), U = (viewMatrix * vec4(0., 1., 0., 0.)).xyz;
      outgoingLight *= mix(vec3(.74, .72, .86), vec3(1.), smoothstep(-.6, .3, dot(N, U)));
      float bend = step(.0004, length(fwidth(N))), rim = pow(1. - max(dot(N, E), 0.), 2.5) * smoothstep(.1, .8, dot(N, normalize(vec3(-.5, .85, .1))));
      outgoingLight += diffuseColor.rgb * rim * .45 + vec3(.1) * rim;
      outgoingLight = mix(outgoingLight, vec3(1.), bend * .34 * smoothstep(.958, .974, dot(N, normalize(vec3(-.44, .6, .67))))); }
    #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'polish'; return m; };
  polish(modelMat);
  const ringGeo = new T.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2);
  // shapes without shared corners get them: the same picture for a fraction of the work
  const welded = new WeakMap();
  function weld(g) {
    let w = welded.get(g); if (w) return w; const P = g.attributes.position.array, N = g.attributes.normal.array;
    if (g.index) w = { P, N, I: g.index.array }; else {
      const seenAt = new Map(), p = [], n = [], I = [], r = x => Math.round(x * 2e3);
      for (let i = 0; i < P.length; i += 3) { const k = r(P[i]) + ',' + r(P[i + 1]) + ',' + r(P[i + 2]) + ',' + Math.round(N[i] * 50) + ',' + Math.round(N[i + 1] * 50) + ',' + Math.round(N[i + 2] * 50); let q = seenAt.get(k); if (q === undefined) { seenAt.set(k, q = p.length / 3); p.push(P[i], P[i + 1], P[i + 2]); n.push(N[i], N[i + 1], N[i + 2]); } I.push(q); }
      w = { P: p, N: n, I };
    }
    welded.set(g, w); return w;
  }
  /* Details of a pixel or two cost as much to draw as big ones and nobody sees them: points of one shape that lie that close become one.
     The place is shared by all points in a little cell, so nothing tears; the light direction only by those facing the same way. */
  const fine = () => Math.max(.4, Math.min(1.15, 62 / ((window.innerWidth || 1366) / 27 * Math.min(2, window.devicePixelRatio || 1))));
  function thin(P, N, I, m, cell) {
    const n = P.length / 3, W = new Float32Array(P.length), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], v = new T.Vector3(); if (n < 30) return null;
    for (let i = 0; i < n; i++) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(m); v.toArray(W, i * 3); [v.x, v.y, v.z].forEach((q, k) => { if (q < lo[k]) lo[k] = q; if (q > hi[k]) hi[k] = q; }); }
    const size = [0, 1, 2].map(k => hi[k] - lo[k]).sort((a, b) => a - b), c = Math.min(cell, size[1] * .13), spots = new Map(), at = new Int32Array(n), sum = [];
    if (!(c > .004)) return null;
    for (let i = 0; i < n; i++) { const k = Math.floor((W[i * 3] - lo[0]) / c) + 1024 * (Math.floor((W[i * 3 + 1] - lo[1]) / c) + 1024 * Math.floor((W[i * 3 + 2] - lo[2]) / c)); let s = spots.get(k); if (s === undefined) { spots.set(k, s = sum.length); sum.push([0, 0, 0, 0]); } at[i] = s; for (let j = 0; j < 3; j++) sum[s][j] += P[i * 3 + j]; sum[s][3]++; }
    if (sum.length > n * .9) return null;
    const ways = new Map(), p = [], q = [], to = new Int32Array(n), idx = [];
    for (let i = 0; i < n; i++) { const f = x => Math.round(N[i * 3 + x] * 1.3) + 2, k = at[i] * 125 + f(0) + 5 * f(1) + 25 * f(2); let w = ways.get(k); if (w === undefined) { ways.set(k, w = p.length / 3); const s = sum[at[i]]; p.push(s[0] / s[3], s[1] / s[3], s[2] / s[3]); q.push(0, 0, 0); } to[i] = w; for (let j = 0; j < 3; j++) q[w * 3 + j] += N[i * 3 + j]; }
    for (let i = 0; i < q.length; i += 3) { const l = Math.hypot(q[i], q[i + 1], q[i + 2]) || 1; q[i] /= l; q[i + 1] /= l; q[i + 2] /= l; }
    for (let i = 0; i < I.length; i += 3) { const a = at[I[i]], b = at[I[i + 1]], d = at[I[i + 2]]; if (a !== b && b !== d && a !== d) idx.push(to[I[i]], to[I[i + 1]], to[I[i + 2]]); }
    return { P: p, N: q, I: idx };
  }
  function bake(group, cell, level) {
    const EDGE = group.userData.edge || .055, bold = group.userData.bold, pos = [], nor = [], col = [], idx = [], edge = [], ecol = [], eidx = [], ink = new T.Color(0x0d1c10), tint = new T.Color(), v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
    group.updateMatrixWorld(true);
    group.traverse(o => {
      if (!o.isMesh) return;
      const w = weld(o.geometry), c = o.material.color, own = o.geometry.userData.smooth, M = o.matrixWorld, size = cell || .045 * fine(); nm.getNormalMatrix(M);
      tint.set(o.userData.edge === undefined ? c : o.userData.edge).multiplyScalar(.2).lerp(ink, bold ? .9 : .3 + .5 * Math.min(c.r, c.g, c.b));
      const q = !o.userData.flat && thin(w.P, w.N, w.I, M, size) || w, { P, N, I } = q, a = pos.length / 3;
      for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(M); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); n.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z); }
      // what always looks at the ground is never seen (walkers stay level); of the outline, that is what looks up
      for (let i = 0; i < I.length; i += 3) { const [x, y, z] = [a + I[i], a + I[i + 1], a + I[i + 2]]; if (!level || o.userData.flat || Math.max(nor[x * 3 + 1], nor[y * 3 + 1], nor[z * 3 + 1]) > -.7) idx.push(x, y, z); }
      if (o.userData.flat) return;
      const b = edge.length / 3, high = [];
      for (let i = 0; i < q.P.length; i += 3) { v.set(q.P[i], q.P[i + 1], q.P[i + 2]); (own ? n.set(q.N[i], q.N[i + 1], q.N[i + 2]) : n.copy(v).normalize()).applyMatrix3(nm).normalize(); v.applyMatrix4(M); edge.push(v.x + n.x * EDGE, v.y + n.y * EDGE, v.z + n.z * EDGE); ecol.push(tint.r, tint.g, tint.b); high.push(own ? n.y : 0); }
      for (let i = 0; i < q.I.length; i += 3) { const [x, y, z] = [q.I[i], q.I[i + 1], q.I[i + 2]]; if (!level || Math.min(high[x], high[y], high[z]) < .7) eidx.push(b + x, b + y, b + z); }
    });
    const a = new T.BufferGeometry(), b = new T.BufferGeometry(), f = x => new T.Float32BufferAttribute(x, 3);
    a.setAttribute('position', f(pos)); a.setAttribute('normal', f(nor)); a.setAttribute('color', f(col)); a.setIndex(idx); b.setAttribute('position', f(edge)); b.setAttribute('color', f(ecol)); b.setIndex(eidx);
    const parts = [sort(a, modelMat), sort(b, bold > 2 ? troopEdge : bold > 1 ? boldMat : edgeMat)]; return () => holder(parts);
  }
  const baked = {}, model = (key, build) => (baked[key] || (baked[key] = bake(build(), (key.startsWith('ant') || key.startsWith('troop') ? .062 : .045) * fine(), key.startsWith('ant'))))();

  // round shadows on the ground, all of them in one draw; higher things throw theirs further from the sun
  const blobMat = new T.MeshBasicMaterial({ color: 0x06120a, transparent: true, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.86, '#fff'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })() });
  const blobs = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), blobMat, 500), bm = new T.Matrix4(), bq = new T.Quaternion(), bp = new T.Vector3(), bs = new T.Vector3(1, 1, 1); blobs.frustumCulled = false; blobs.renderOrder = -9; blobs.count = 0; scene.add(blobs);
  const blob = (x, z, yaw, rx, rz, y) => { if (blobs.count < 500) blobs.setMatrixAt(blobs.count++, bm.compose(bp.set(x + y * .32, .02, z - y * .23), bq.setFromAxisAngle(T.Object3D.DEFAULT_UP, yaw), bs.set(rx, 1, rz))); };

  // ---------- the map on screen ----------
  const flat = new T.PlaneGeometry(S.FIELD.w, S.FIELD.d), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const card3d = new T.PlaneGeometry(1, 1);
  const LAMPS = [['lantern', 0xffa63a, .42, 2.05, .3], ['crystal', 0x9a4dff, 0, .9, .5], ['mushroom', 0x1fb8c4, 0, .7, .32], ['house', 0xff9a30, 0, .5, .16]];   // prop, colour, across, up, size
  let shown = null, mapGroup = null, drift = [], ripples = [], life = [];
  function showMap(map) {
    if (shown === map) return; shown = map;
    const th = MapArt.THEMES[map.id], css = document.documentElement.style; css.setProperty('--planks', `url(${MapArt.planks(map)})`); css.setProperty('--frame', UIArt.frame(map.id, th.frame[2])); css.setProperty('--vine', UIArt.vine(map.id)); css.setProperty('--scene', UIArt.scene(map.id)); ['--wood', '--wood2', '--rim'].forEach((k, i) => css.setProperty(k, th.frame[i]));
    if (mapGroup) { scene.remove(mapGroup); mapGroup.traverse(o => { if (o.userData.own) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
    mapGroup = new T.Group(); scene.add(mapGroup); drift = []; ripples = []; life = [];
    const own = (geo, m) => { const o = new T.Mesh(geo, m); o.userData.own = true; mapGroup.add(o); return o; };
    for (const s of [0, 1]) {
      const tex = new T.CanvasTexture(MapArt.canvas(map)); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      if (s) { tex.wrapS = T.RepeatWrapping; tex.repeat.x = -1; }
      const top = own(flat, new T.MeshBasicMaterial({ map: tex, depthWrite: false }));
      top.rotation.x = -Math.PI / 2; top.position.set(at(s, S.FIELD.w / 2), 0, 0); blobMat.opacity = th.shadow; top.renderOrder = -10;   // the ground is always behind, so it can't cut into outlines
      // props are flat pictures facing the camera, standing on their spot
      for (const [kind, x, z, size] of map.props) {
        const F = MapArt.FRAME, w = (F.l + F.r) * size, h = (F.up + F.down) * size, k = Math.sin(TILT), art = new T.CanvasTexture(MapArt.sprite(kind, map)); art.colorSpace = T.SRGBColorSpace; art.anisotropy = 4;
        const o = own(card3d, new T.MeshBasicMaterial({ map: art, alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide })), up = (F.up - F.down) / 2 * size * k, front = kind === 'log' ? .95 : 0;
        o.quaternion.copy(camera.quaternion); o.scale.set(s ? -w : w, h * k, 1); o.position.set(at(s, x), 0, wz(z + front)).addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), up).addScaledVector(new T.Vector3(0, 0, 1).applyQuaternion(camera.quaternion), kind === 'log' || kind === 'gate' ? 1.6 : size * .6);
        if (kind === 'reeds' && !calm) life.push({ kind: 'sway', o, s, a: x + z, at: o.position.clone(), up: new T.Vector3(), tall: up });   // they bend in the wind
      }
      const eggs = model('eggs' + s, () => {
        const g = new T.Group();
        for (const [x, z] of [[-.5, .05], [.5, .05], [0, -.35], [0, .42], [-.72, -.42], [.72, -.42]]) { mesh(ball, s ? 0xffc2ae : 0xe4fbd4, .36, .36, .36, x, .3, z, g); mesh(ball, 0x1d3a2c, .15, .15, .15, x, .57, z + .12, g); }
        return g;
      });
      eggs.position.set(at(s, map.nest[0]), 0, wz(map.nest[1])); mapGroup.add(eggs); nests[s] = { o: eggs, t: 0 };
      for (const [kind, x, z, size] of map.props) for (const [k, c, dx, up, r] of LAMPS) if (k === kind && (map.id === 'marsh' || kind === 'house')) { const o = lamp(c, r * size); o.position.set(at(s, x + dx * size), 0, wz(z)).addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), up * size); mapGroup.add(o); }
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
      for (const w of map.water) for (let i = 0; i < 4; i++) { const o = own(card3d, new T.MeshBasicMaterial({ map: glintTex, color: map.id === 'marsh' ? 0xbfe4ff : 0xffffff, transparent: true, opacity: 0, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.scale.setScalar(.01); life.push({ kind: 'glint', o, s, w, t: i / 4 }); }
      for (const [x, z, rx, rz] of map.water) for (let i = 0; i < 3; i++) { const o = own(ringGeo, new T.MeshBasicMaterial({ color: th.water[3], transparent: true, depthWrite: false })); ripples.push({ o, s, x, z, rx, rz, t: i / 3, px: 0, pz: 0 }); }
      for (let i = 0; i < 9; i++) { const o = own(ball, new T.MeshBasicMaterial({ color: th.drift, transparent: true })); if (map.id === 'marsh') shine(o); drift.push({ o, s, x: Math.random() * 13, z: Math.random() * 16.8, a: Math.random() * 6, v: .25 + Math.random() * .3 }); }
    }
    if (!$('hud').hidden || !$('menu').hidden) requestAnimationFrame(fit);
  }
  const mist = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, '#dff4ffcc'); q.addColorStop(.5, '#cfe8ff55'); q.addColorStop(1, '#cfe8ff00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  // the glint of the sun on water
  const glintTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 5 : 30; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.fill(); return new T.CanvasTexture(c); })();
  // a slim body in rings, and four thin glassy wings
  function dragonfly(i) {
    const c = i ? 0xff6aa8 : 0x2f8df0, dark = i ? 0xa31c5c : 0x14489c, g = model('dragonfly' + i, () => { const g = new T.Group(); for (let k = 0; k < 6; k++) mesh(ball, k % 2 ? dark : c, .042 - k * .003, .042, .06, 0, 0, -.02 - k * .085, g); mesh(ball, c, .075, .07, .1, 0, .01, .1, g); mesh(ball, dark, .07, .065, .06, 0, .01, .23, g); for (const e of [-1, 1]) mesh(ball, 0xffffff, .035, .035, .035, e * .045, .035, .26, g); return g; }), w = new T.Group();
    const m = new T.MeshBasicMaterial({ color: i ? 0xffe2ef : 0xd8f4ff, transparent: true, opacity: .62, depthWrite: false }); for (const e of [-1, 1]) for (const [z, turn, l] of [[.12, .22, .26], [0, -.3, .22]]) { const q = new T.Mesh(ball, m), h = new T.Group(); q.scale.set(l, .008, .06); q.position.x = e * l; h.position.set(e * .04, .06, z); h.rotation.y = -e * turn; q.userData.own = true; h.add(q); w.add(h); }
    const o = new T.Group(); o.add(g, w); o.scale.setScalar(.92); o.userData.wings = w; return o;
  }
  const SPIN = new T.Quaternion(), OUT = new T.Vector3(0, 0, 1);
  function ambient(dt) {
    const kind = shown.id;
    for (const q of life) {
      const m = q.s ? -1 : 1;
      if (q.kind === 'fish') { q.a += q.v * dt; const r = q.r + Math.sin(q.a * 3) * .12; q.o.position.set(at(q.s, 6.5 + Math.cos(q.a) * r), .015, wz(7.6 + Math.sin(q.a) * r)); q.o.rotation.y = Math.atan2(-Math.sin(q.a) * m * q.v, Math.cos(q.a) * q.v) + Math.sin(q.a * 22) * .18; }
      else if (q.kind === 'fly') { q.a += dt; const x = 6.5 + Math.sin(q.a * .7) * 1.7 + Math.sin(q.a * 2.3) * .3, z = 7.7 + Math.cos(q.a * .53) * 1.6, px = at(q.s, x), pz = wz(z); q.o.rotation.y = Math.atan2(px - q.o.position.x, pz - q.o.position.z); q.o.position.set(px, 1 + Math.sin(q.a * 3) * .12, pz); blob(px, pz, q.o.rotation.y, .07, .24, 1); q.o.userData.wings.rotation.z = Math.sin(q.a * 60) * .5; }
      else if (q.kind === 'sway') { q.a += dt; const w = Math.sin(q.a * 1.3) * .05 + Math.sin(q.a * 3.1) * .018; q.o.quaternion.copy(camera.quaternion).multiply(SPIN.setFromAxisAngle(OUT, w)); q.o.position.copy(q.at).addScaledVector(q.up.set(-Math.sin(w), Math.cos(w) - 1, 0).applyQuaternion(camera.quaternion), q.tall); }
      else if (q.kind === 'glint') { if ((q.t += dt * .55) >= 1) { q.t -= 1; const a = Math.random() * 6.283, r = .3 + Math.random() * .55, [x, z, rx, rz] = q.w; q.o.position.set(at(q.s, x + Math.cos(a) * rx * r), .03, wz(z + Math.sin(a) * rz * r)); } const k = Math.max(0, Math.sin(q.t * Math.PI * 2)); q.o.scale.setScalar(.01 + k * .5); q.o.rotation.z = q.t * 1.2; q.o.material.opacity = k * .9; }
      else if (q.kind === 'duck') { q.a += dt * .3; const [cx, cz, rx, rz] = shown.water[0], f = a => [at(q.s, cx + Math.cos(a) * rx * .6), wz(cz + Math.sin(a) * rz * .55)], [px, pz] = f(q.a), [nx, nz] = f(q.a + .05); q.o.position.set(px, Math.sin(q.a * 9) * .02, pz); q.o.rotation.y = Math.atan2(nx - px, nz - pz); blob(px, pz, q.o.rotation.y, .32, .46, .1); }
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

  // ---------- frogs and bugs ----------
  // The Tongue Frog in moving parts; the look changes with its level. Other frogs are still placeholders.
  const FROG_SIZE = .78, PLAIN = [0, 0, 0];
  function tongueFrog(tiers, team) {
    const g = new T.Group(), b = new T.Group(), key = `tongue${tiers.join('')}${team || ''}-`, P = FrogArt.PIVOT, big = FROG_SIZE * [1, 1, 1, 1.02, 1.06, 1.12][Math.max(...tiers)]; let made = null;
    const part = (name, pick, parent, at) => { const m = model(key + name, () => { const q = pick(made || (made = FrogArt.parts(tiers, team))); q.userData.edge = .064; return q; }); m.position.set(...at); parent.add(m); return m; };
    part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i]));
    b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, big, blink: Math.random() * 5 }; return g;
  }
  // The Farmer: his farm stands still while he works beside it
  function farmerFrog(tiers, team) {
    const g = new T.Group(), b = new T.Group(), top = Math.max(...tiers), look = [FrogArt.lead(tiers), top === 5, top > 2, top > 0].join(''), key = `farmer${look}${team || ''}-`, P = FrogArt.PIVOT, big = FarmArt.SIZE; let made = null;
    const part = (name, pick, parent, at) => { const m = model(key + name, () => { const q = pick(made || (made = FarmArt.parts(tiers, team))); q.userData.edge = .075; return q; }); m.position.set(...at); parent.add(m); return m; };
    const plot = model('farm' + tiers.join(''), () => { const q = FarmArt.farm(tiers); q.userData.edge = .035; return q; }); g.add(plot);
    part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i]));
    b.position.set(...FarmArt.AT); b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, big, plot, blink: Math.random() * 5 }; return g;
  }
  function bubbleFrog(tiers, team) {
    const g = new T.Group(), b = new T.Group(), key = `bubble${tiers.join('')}${team || ''}-`, P = FrogArt.PIVOT, big = FROG_SIZE * [1, 1, 1, 1.02, 1.06, 1.12][Math.max(...tiers)]; let made = null;
    const part = (name, pick, parent, at) => { const m = model(key + name, () => { const q = pick(made || (made = BubbleArt.parts(tiers, team))); q.userData.edge = .064; return q; }); m.position.set(...at); parent.add(m); return m; };
    part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i]));
    b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, big, blink: Math.random() * 5 }; return g;
  }
  function dartFrog(tiers, team) {
    const g = new T.Group(), b = new T.Group(), key = `dart${tiers.join('')}${team || ''}-`, P = FrogArt.PIVOT, big = FROG_SIZE * [1, 1, 1, 1.02, 1.06, 1.12][Math.max(...tiers)]; let made = null;
    const part = (name, pick, parent, at) => { const m = model(key + name, () => { const q = pick(made || (made = DartArt.parts(tiers, team))); q.userData.edge = .064; return q; }); m.position.set(...at); parent.add(m); return m; };
    part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i]));
    b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, big, blink: Math.random() * 5 }; return g;
  }
  // The Drummer: his drum bounces and his sticks fly, so they are parts of their own
  function drumFrog(tiers, team) {
    const g = new T.Group(), b = new T.Group(), key = `drum${tiers.join('')}${team || ''}-`, P = FrogArt.PIVOT, Q = DrumArt.PIVOT, big = FROG_SIZE * [1, 1, 1, 1.02, 1.06, 1.12][Math.max(...tiers)]; let made = null;
    const part = (name, pick, parent, at) => { const m = model(key + name, () => { const q = pick(made || (made = DrumArt.parts(tiers, team))); q.userData.edge = .058; return q; }); m.position.set(...at); parent.add(m); return m; };
    part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i])), drum = part('drum', p => p.drum, b, Q.drum), sticks = [0, 1].map(i => part('stick' + i, p => p.sticks[i], b, Q.stick[i])); jaw.visible = false;
    b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, drum, sticks, big, blink: Math.random() * 5 }; return g;
  }
  // The General: the arm with the baton, the moustache and what stands around him move by themselves; up in the air he hangs on two flames
  function generalFrog(tiers, team) {
    const g = new T.Group(), b = new T.Group(), key = `gen${tiers.join('')}${team || ''}-`, P = FrogArt.PIVOT, Q = GeneralArt.PIVOT, big = FROG_SIZE * [1, 1, 1, 1.02, 1.05, 1.1][Math.max(...tiers)] * (GeneralArt.seat(tiers) ? .86 : 1), seat = GeneralArt.seat(tiers); let made = null;
    const part = (name, pick, parent, at) => { const m = model(key + name, () => { const q = pick(made || (made = GeneralArt.parts(tiers, team))); q.userData.edge = .058; return q; }); m.position.set(...at); parent.add(m); return m; }, him = new T.Group(); him.position.y = seat; b.add(him);
    part('body', p => p.body, him, [0, 0, 0]); const head = part('head', p => p.head, him, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i])), arm = part('arm', p => p.arm, him, Q.arm), tash = part('tash', p => p.tash, head, Q.tash), stand = part('stand', p => p.stand, b, Q.stand), fires = jetFires(GeneralArt.jets(tiers), him); jaw.visible = false; arm.rotation.order = 'YXZ';
    b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, arm, tash, stand, him, fires, seat, big, blink: Math.random() * 5 }; return g;
  }
  const jetFires = (at, to) => at.map(([x, y, z]) => { const o = new T.Group(); for (const [k, q] of [[1, 0xff7a1c], [.6, 0xffe27a]]) { const m = new T.Mesh(fireGeo, fireMat(q)); m.scale.set(.14 * k, .14 * k, .6 * k); m.renderOrder = 4; o.add(m); } o.rotation.x = -Math.PI / 2 - .12; o.position.set(x, y, z); to.add(o); return o; });
  // The Saboteur: the arm with the bomb in it, the tails of his coat and whatever he has on his back
  function saboFrog(tiers, team) {
    const g = new T.Group(), b = new T.Group(), key = `sab${tiers.join('')}${team || ''}-`, P = FrogArt.PIVOT, Q = SaboArt.PIVOT, big = FROG_SIZE * [1, 1, 1, 1.02, 1.06, 1.12][Math.max(...tiers)]; let made = null;
    const part = (name, pick, parent, at) => { const m = model(key + name, () => { const q = pick(made || (made = SaboArt.parts(tiers, team))); q.userData.edge = .058; return q; }); m.position.set(...at); parent.add(m); return m; };
    part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i])), arm = part('arm', p => p.arm, b, Q.arm), bomb = part('bomb', p => p.bomb, arm, [-.22, .36, .2]), tail = part('tail', p => p.tail, b, Q.tail), gear = part('gear', p => p.gear, b, Q.gear); jaw.visible = false; arm.rotation.order = 'YXZ';
    b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, arm, bomb, tail, gear, way: FrogArt.lead(tiers), top: Math.max(...tiers), big, blink: Math.random() * 5 }; return g;
  }
  /* The Chopper Frog: the hull, his head in it, and rotors that turn. The whole of `ship` leans and climbs; the pad stays behind. */
  const discMats = {}, discMat = c => discMats[c] || (discMats[c] = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide })), spinGeo = new T.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
  function chopperFrog(tiers, team) {
    const A = ChopperArt, key = `chop${tiers.join('')}${team || ''}-`, g = new T.Group(), b = new T.Group(), hull = model(key + 'hull', () => { const q = A.hull(tiers); q.userData.edge = .055; return q; }), head = model(key + 'head', () => { const q = A.pilot(tiers, team); q.userData.edge = .075; return q; }), [hx, hy, hz, hk] = A.seat(tiers), spin = [];
    head.position.set(hx, hy, hz); head.scale.setScalar(hk); b.add(hull, head);
    for (const [x, y, z, r, n, c, kind, tip] of A.rotors(tiers)) { const o = new T.Group(), w = model(['blades', n, c, kind, tip].join(), () => { const q = A.blades(n, c, tip, kind === 2); q.userData.edge = .04; return q; }), d = new T.Mesh(spinGeo, discMat(kind === 2 ? tip : 0xffffff)); w.scale.set(r, kind ? 1 : 1.2, r); d.scale.setScalar(r * 1.02); d.position.y = -.03; d.renderOrder = 3; o.add(w, d); o.position.set(x, y, z); if (kind === 1) o.rotation.z = Math.PI / 2; b.add(o); spin.push([w, d, kind]); }
    b.scale.setScalar(A.size(tiers)); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, pilot: head, spin, big: A.size(tiers) }; return g;
  }
  /* The Fighter Jet Frog: the aircraft, his head in it, propellers if it has them, and fire behind its engines. */
  const fireMats = {}, fireMat = c => fireMats[c] || (fireMats[c] = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, depthWrite: false })), fireGeo = new T.ConeGeometry(1, 1, 12, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -.5);
  const gyroGeo = {};
  function jetFrog(tiers, team) {
    const A = JetArt, key = `jet${tiers.join('')}${team || ''}-`, g = new T.Group(), b = new T.Group(), hull = model(key + 'hull', () => { const q = A.hull(tiers); q.userData.edge = .05; return q; }), head = model(key + 'head', () => { const q = A.pilot(tiers, team); q.userData.edge = .075; return q; }), [hx, hy, hz, hk] = A.seat(tiers), big = A.size(tiers), spin = [], fires = [];
    head.position.set(hx, hy, hz); head.scale.setScalar(hk); b.add(hull, head);
    for (const [x, y, z, r] of A.props(tiers)) { const o = new T.Group(), w = model('jetprop', () => { const q = ChopperArt.blades(3, 0x3a4468, 0xffc12e, false); q.userData.edge = .04; return q; }), d = new T.Mesh(spinGeo, discMat(0xffffff)); w.scale.setScalar(r); d.scale.setScalar(r * 1.05); d.renderOrder = 3; o.add(w, d); o.position.set(x, y, z); o.rotation.x = Math.PI / 2; b.add(o); spin.push(w); }
    for (const [x, y, z, r, c] of A.jets(tiers)) { const o = new T.Group(); for (const [k, q] of [[1, c], [.6, c === 0xff7a1c ? 0xffd23a : 0xffffff]]) { const m = new T.Mesh(fireGeo, fireMat(q)); m.scale.set(r * k, r * k, r * 4.6 * k); m.renderOrder = 4; o.add(m); } o.position.set(x, y, z); b.add(o); fires.push(o); }
    if (A.rim(tiers)) { const o = model(key + 'rim', () => { const q = A.edgeOf(tiers); q.userData.edge = .05; return q; }); b.add(o); g.userData.rim = o; }
    const turns = A.gyros(tiers).map(([r, w, tilt, v], i) => { const o = new T.Group(), q = new T.Group(); for (const [k, c] of [[1, i ? 0x6ff2ff : 0xff5ad0], [.45, 0xffffff]]) { const m = new T.Mesh(gyroGeo[k] || (gyroGeo[k] = new T.TorusGeometry(1, .034 * k, 8, 56).rotateX(Math.PI / 2)), fireMat(c)); m.renderOrder = 4; shine(m); q.add(m); } for (const n of [0, 1]) { const m = new T.Mesh(ball, fireMat(i ? 0xd0fbff : 0xffd0f4)); m.scale.setScalar(.085); m.position.set(n ? -1 : 1, 0, 0); shine(m); q.add(m); } q.scale.setScalar(r); o.rotation.set(tilt * .55, 0, tilt); o.position.set(0, .1, -.12); o.add(q); b.add(o); return [q, v]; });
    b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); Object.assign(g.userData, { body: b, pilot: head, spin, fires, turns, big }); return g;
  }
  // The Ninja: both arms and the tails of his headband are parts of their own
  function ninjaFrog(tiers, team) {
    const g = new T.Group(), b = new T.Group(), key = `ninja${tiers.join('')}${team || ''}-`, P = FrogArt.PIVOT, Q = NinjaArt.PIVOT, big = FROG_SIZE * [1, 1, 1, 1.03, 1.08, 1.13][Math.max(...tiers)]; let made = null;
    const part = (name, pick, parent, at) => { const m = model(key + name, () => { const q = pick(made || (made = NinjaArt.parts(tiers, team))); q.userData.edge = .055; return q; }); m.position.set(...at); parent.add(m); return m; };
    part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i])), hands = [0, 1].map(i => part('arm' + i, p => p.arms[i], b, Q.arm[i])), tails = [0, 1].map(i => part('tail' + i, p => p.tails[i], head, Q.tail[i])); jaw.visible = false; hands[1].rotation.order = 'YXZ';
    b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, hands, tails, big, blink: Math.random() * 5 }; return g;
  }
  // A hero: the same frog underneath, with a sword arm and a shield arm
  const HERO_SIZE = .86;
  function heroModel(worn, n, team) {                                // 'croaks', or 'croaks@pirate' in a costume
    const type = worn.split('@')[0], g = new T.Group(), b = new T.Group(), key = `${worn}${n}${team || ''}-`, P = HeroArt.PIVOT, big = HERO_SIZE * [1, 1.02, 1.07, 1.13][n]; let made = null;
    const part = (name, pick, parent, at) => { const m = model(key + name, () => { const q = pick(made || (made = HeroArt.parts(worn, n, team))); q.userData.edge = .06; return q; }); m.position.set(...at); parent.add(m); return m; };
    if (type === 'rocky') { part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i])), guitar = part('guitar', p => p.guitar, b, P.guitar), hand = part('hand', p => p.hand, b, P.hand); jaw.visible = false; b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, guitar, hand, big, blink: Math.random() * 5 }; return g; }
    if (type === 'mort') { part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i])), staff = part('staff', p => p.staff, b, P.staff), palm = part('palm', p => p.hand, b, P.palm); jaw.visible = false; b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b);
      const cloak = part('cloak', p => p.cloak, b, P.cloak), gaze = n > 1 ? shine(part('gaze', p => p.gaze, head, [0, 0, 0])) : null, wisps = n > 1 ? shine(part('wisp', p => p.wisp, b, [0, .04, 0])) : null, ghosts = Array.from({ length: n }, (_, i) => { const o = part('ghost', p => p.ghost, g, [0, 0, 0]); NecroArt.orbit(o, i, n, .6, 0, big); return o; }); if (n > 1) b.position.y = .16;
      g.userData = { body: b, head, jaw, lids, staff, palm, cloak, gaze, wisps, ghosts, n, big, blink: Math.random() * 5 }; return g; }
    if (type === 'robo') {
      part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i])), L = P.armL, R = P.armR, arms = [['gunL', L], ['gunR', R], ['coilL', L], ['coilR', R], ['cannon', P.cannon], ['fistL', L], ['fistR', R]].map(([k, at]) => { const o = part(k, p => p[k], b, at); o.home = at; return o; });
      jaw.visible = false; arms.forEach((o, i) => { o.visible = i < 2; }); b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, arms: [arms.slice(0, 2), arms.slice(2, 4), arms.slice(4, 5), arms.slice(5)], big, blink: Math.random() * 5 }; return g;
    }
    part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i])), sword = part('sword', p => p.sword, b, P.sword), shield = part('shield', p => p.shield, b, P.shield);
    jaw.visible = false; b.scale.setScalar(big); b.rotation.order = 'YXZ'; sword.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, sword, shield, big, blink: Math.random() * 5 }; return g;
  }
  /* Movement. kick runs 1 -> 0 through one attack: a snap forward with the mouth open, then a springy return.
     In between frogs breathe, blink and croak. born and up run 1 -> 0 after being placed or upgraded. */
  /* The Drummer keeps time all the while a round is on: right, left, right, left, nodding along. A real beat (a.kick) brings both sticks
     down at once, and the drum gives under them. */
  function moveDrum(a, u, dt, t, f, on) {
    const hit = a.kick; a.kick = 0; moveFrog(a, u, dt, t); a.kick = hit; a.jam = (a.jam || 0) + ((on ? 1 : 0) - (a.jam || 0)) * Math.min(1, dt * 4); const roll = f.st && a.roll ? 1 : 0, w = (a.time = (a.time || 0) + dt * (roll ? 19 : 6.4 * Math.min(1.7, 1.4 / f.st.rate + .15))), p = 1 - hit, j = calm ? 0 : a.jam;
    u.sticks.forEach((s, i) => { const e = i ? 1 : -1, tap = Math.max(0, Math.sin(w + i * Math.PI)) * (roll ? .75 : .55) * j, big = hit ? p < .25 ? -.12 : p < .8 ? Math.sin((p - .25) / .55 * Math.PI) * 1.25 : 0 : tap; s.rotation.x = -big; s.rotation.z = e * big * .2; });
    const give = hit && p < .4 ? Math.sin(p / .4 * Math.PI) * .16 : Math.max(0, Math.sin(w * 2 - 1.9)) * .035 * j; u.drum.scale.set(1 + give * .7, 1 - give, 1 + give * .7);
    if (!calm) { u.head.rotation.x += Math.sin(w * 2) * .05 * j + (hit ? (p < .3 ? .16 : -.1 * (1 - p)) : 0); u.head.rotation.z = Math.sin(w) * .07 * j; if (roll) u.body.position.y += Math.abs(Math.sin(w * .5)) * .12; } else u.head.rotation.z = 0;
  }
  /* The General: he beats time with his baton while his troops are out, swings it up and points when a new one comes (a.call), and for an ability he
     holds it high and shouts so that his moustache flies (a.cast). */
  function moveGeneral(a, u, dt, t, f, on) {
    const shot = a.kick; a.kick = 0; moveFrog(a, u, dt, t); a.kick = shot; a.call = Math.max(0, (a.call || 0) - dt * 1.7); a.cast = Math.max(0, (a.cast || 0) - dt * .62); a.jam = (a.jam || 0) + ((on ? 1 : 0) - (a.jam || 0)) * Math.min(1, dt * 4);
    const w = calm ? 0 : t * 5.6 + u.blink, j = calm ? 0 : a.jam, p = 1 - a.call, up = a.call ? p < .3 ? Math.sin(p / .3 * Math.PI / 2) : p < .5 ? 1 - (p - .3) / .2 * 1.9 : -.9 * (1 - (p - .5) / .5) : 0, c = 1 - a.cast, high = a.cast ? Math.min(1, c * 7, a.cast * 4) : 0, idle = calm ? 0 : Math.sin(t * 2.2 + u.blink) * .06;
    u.arm.rotation.set(idle + Math.sin(w) * .24 * j * (1 - high) - up * 1.05 - high * (.65 + (calm ? 0 : Math.sin(t * 17) * .13)), up < 0 ? .3 * -up : 0, -.1 * j * Math.cos(w * .5) - high * .5); u.arm.position.y = GeneralArt.PIVOT.arm[1] + high * .06 + Math.max(0, up) * .05;
    const loud = Math.max(high, a.call ? Math.sin(Math.min(1, p * 2.2) * Math.PI) : 0); if (loud > .05) { u.jaw.visible = true; u.jaw.rotation.x = Math.max(u.jaw.rotation.x, loud * (.45 + (calm ? 0 : Math.sin(t * 26) * .12))); u.head.rotation.x -= loud * .16; }
    u.tash.rotation.set(0, 0, calm ? 0 : Math.sin(t * 1.9 + u.blink) * .05 + loud * Math.sin(t * 31) * .13); u.tash.scale.set(1 + loud * .12, 1 + loud * .1, 1); u.tash.position.y = GeneralArt.PIVOT.tash[1] + loud * .05;
    if (!calm) { u.head.rotation.z = Math.sin(w * .5) * .055 * j; u.him.position.y = u.seat + Math.abs(Math.sin(w * .5)) * .035 * j + high * .05; if (u.seat) { a.gun = Math.max(0, (a.gun || 0) - dt * 3); u.stand.position.z = -Math.sin(a.gun * Math.PI) * .14; u.stand.rotation.x = -Math.sin(a.gun * Math.PI) * .05; } }
    if (u.fires.length) { u.him.position.y += .3 + (calm ? 0 : Math.sin(t * 2.4 + u.blink) * .07); u.him.rotation.set(calm ? 0 : .05 + Math.sin(t * 1.7) * .04, 0, calm ? 0 : Math.sin(t * 1.35 + u.blink) * .08); u.fires.forEach((q, i) => q.scale.set(1, 1, calm ? 1 : .85 + Math.sin(t * 39 + i * 2) * .17 + high * .5)); }
  }
  /* The Saboteur: the arm goes back, whips over his head and the bomb is gone; a new one pops up in his hand. Between throws he leans from foot to foot
     and peeps left and right like somebody who should not be here. a.trick: he has just done something on the other side. */
  function moveSabo(a, u, dt, t) {
    const hit = a.throw = Math.max(0, (a.throw || 0) - dt * 2.7), was = a.kick; a.kick = 0; moveFrog(a, u, dt, t); a.kick = was; a.trick = Math.max(0, (a.trick || 0) - dt * .8); const p = 1 - hit, q = calm ? 0 : 1;
    const r = !hit ? 0 : p < .16 ? -p / .16 * .8 : p < .36 ? -.8 + (p - .16) / .2 * 2.7 : 1.9 * Math.pow(1 - (p - .36) / .64, 2), sly = q * Math.sin(t * .9 + u.blink), peep = q * Math.sign(sly) * Math.min(1, Math.max(0, Math.abs(sly) * 3 - 1.4)) * (hit ? 0 : 1);
    u.arm.rotation.set(r + q * Math.sin(t * 2.3 + u.blink) * .08 * (1 - hit), hit ? -.25 * Math.sin(p * Math.PI) : 0, peep * .06 - a.trick * .25); const fresh = hit ? Math.max(0, (p - .5) / .5) : 1; u.bomb.visible = !hit || p < .2 || p > .5; u.bomb.scale.setScalar(hit && p > .5 ? Math.max(.01, 1 + Math.sin(fresh * Math.PI) * .35 - (1 - fresh)) : 1); u.bomb.rotation.y = q * t * .7;
    a.flow = (a.flow || 0) + ((hit ? r * .32 : 0) - (a.flow || 0)) * Math.min(1, dt * 9); u.tail.rotation.set(.05 + a.flow + q * Math.sin(t * 2.1 + u.blink) * .035, 0, q * Math.sin(t * 1.4 + u.blink) * .05); u.head.rotation.y = peep * .5; u.head.rotation.x += Math.abs(peep) * .06 - Math.sin(a.trick * Math.PI) * .2;
    if (q) { u.body.rotation.x += hit ? r * .1 : 0; u.body.rotation.z += peep * .05; u.body.position.y += Math.abs(Math.sin(a.trick * Math.PI * 4)) * .16 * a.trick; u.twist = hit ? Math.sin(Math.min(1, p * 1.6) * Math.PI) * -.3 : 0; if (a.trick > .3) { u.jaw.visible = true; u.jaw.rotation.x = Math.max(u.jaw.rotation.x, .22 + Math.abs(Math.sin(t * 19)) * .2); } }
    if (u.way === 1 && u.top > 2) { if (u.gear) u.gear.rotation.y = u.top === 5 || !q ? 0 : Math.sin(t * 1.3) * .9; } else u.gear.rotation.set(q * (Math.sin(t * 2.6 + u.blink) * .03 + a.flow * .3), 0, q * Math.sin(t * 1.7 + u.blink) * .05);
  }
  function moveFrog(a, u, dt, t) {
    const p = 1 - a.kick, open = !a.kick ? 0 : p < .18 ? p / .18 : 1 - (p - .18) / .82, back = a.kick && p > .5 ? -Math.sin((p - .5) * 2 * Math.PI) * .22 : 0, lunge = open * open + back;
    u.croak = (u.croak === undefined ? 2 + Math.random() * 6 : u.croak) - dt; if (u.croak < 0) u.croak = 5 + Math.random() * 7;
    const croak = calm || a.kick || u.croak > .5 ? 0 : Math.abs(Math.sin(u.croak * 4 * Math.PI)), breath = calm ? 0 : Math.sin(t * 2.6 + u.blink);
    u.head.position.set(0, FrogArt.PIVOT.head[1] + breath * .014 + lunge * .02 + croak * .03, FrogArt.PIVOT.head[2] + lunge * .17); u.head.rotation.x = -lunge * .3 - croak * .06; u.jaw.rotation.x = open * .62 + croak * .16; u.jaw.visible = open + croak > .02;
    u.wait = (u.wait === undefined ? 1 + Math.random() * 4 : u.wait) - dt; if (u.wait < 0) u.wait = 2.5 + Math.random() * 3.5;
    const shut = calm ? 0 : Math.max(0, 1 - Math.abs(u.wait - .09) / .09); for (const l of u.lids) l.rotation.x = shut * 1.5 - open * .25;
    // whole body: stretch while falling in, squash on landing, pop on an upgrade
    a.born = Math.max(0, (a.born || 0) - dt * 2.6); a.up = Math.max(0, (a.up || 0) - dt * 2.4);
    const f = 1 - a.born, fall = a.born > .62 ? (a.born - .62) / .38 : 0, land = a.born && !fall ? Math.sin((f - .38) / .62 * Math.PI * 2.5) * a.born : 0, pop = Math.sin(a.up * Math.PI * 3) * a.up;
    const tallness = 1 + (calm ? 0 : fall * .18 - land * .42 + pop * .2 - lunge * .05), wide = 1 + (calm ? 0 : -fall * .1 + land * .3 + pop * .16 + lunge * .05);
    // now and then a little hop; quick bouncing during a rush, one happy hop when picked
    u.hop = (u.hop === undefined ? 4 + Math.random() * 9 : u.hop) - dt; if (u.hop < 0) u.hop = 7 + Math.random() * 9;
    a.pick = Math.max(0, (a.pick || 0) - dt * 2.6); const h = a.rush ? Math.abs(Math.sin(t * 11 + u.blink)) * .16 : a.pick ? Math.sin(a.pick * Math.PI) * .3 : u.hop < .42 && !a.kick ? Math.sin(u.hop / .42 * Math.PI) * .2 : 0, tall = calm ? 1 : 1 + h * .35, thin = calm ? 1 : 1 - h * .18;
    u.body.scale.set(u.big * wide * thin, u.big * tallness * tall, u.big * wide * thin); u.body.position.y = calm ? 0 : fall * fall * 1.7 + h; u.body.rotation.x = calm ? 0 : lunge * .12; u.body.rotation.z = calm ? 0 : Math.sin(t * 1.3 + u.blink * 2) * .025;
  }
  // The Wizard: his arms swing on their own, and the dragon in him flaps its wings
  function wizardFrog(tiers, team) {
    const g = new T.Group(), b = new T.Group(), key = `wizard${tiers.join('')}${team || ''}-`, P = FrogArt.PIVOT, Q = WizardArt.PIVOT, big = FROG_SIZE * [1, 1, 1, 1, 1.05, 1.1][Math.max(...tiers)]; let made = null;
    const all = () => made || (made = WizardArt.parts(tiers, team)), part = (name, pick, parent, at) => { const m = model(key + name, () => { const q = pick(all()); q.userData.edge = .055; return q; }); m.position.set(...at); parent.add(m); return m; };
    part('body', p => p.body, b, [0, 0, 0]); const head = part('head', p => p.head, b, P.head), jaw = part('jaw', p => p.jaw, head, P.jaw), lids = [0, 1].map(i => part('lid' + i, p => p.lids[i], head, P.lid[i])), wands = [0, 1].map(i => part('arm' + i, p => p.arms[i], b, Q.arm[i])), wings = tiers[0] === 5 ? [0, 1].map(i => part('wing' + i, p => p.wings[i], b, Q.wing[i])) : []; jaw.visible = false;
    b.scale.setScalar(big); b.rotation.order = 'YXZ'; g.add(b); g.userData = { body: b, head, jaw, lids, wands, wings, breath: tiers[0] > 2, big, blink: Math.random() * 5 }; return g;
  }
  /* He lifts his free hand and throws; the staff goes up when he does something big (cast). Breathing fire he leans in with his mouth open. */
  function moveWizard(a, u, dt, t) {
    const hit = a.kick, fire = u.breath && hit > 0; if (!u.breath) a.kick = 0; else a.kick = 0; moveFrog(a, u, dt, t); a.kick = hit; a.cast = Math.max(0, (a.cast || 0) - dt * 1.2);
    const p = 1 - hit, go = hit && !fire ? Math.sin(Math.min(1, p * 1.7) * Math.PI) : 0, up = Math.min(1, a.cast * 3), idle = calm ? 0 : Math.sin(t * 2.3 + u.blink) * .06, blow = a.blow = (a.blow || 0) + ((fire ? 1 : 0) - (a.blow || 0)) * Math.min(1, dt * 12);
    u.wands[0].rotation.set(idle - go * 1.1 - up * .9 - blow * .3, -go * .25, 0); u.wands[1].rotation.set(-idle - up * .75 + go * .25, 0, up * .3); u.wands[1].position.y = WizardArt.PIVOT.arm[1][1] + up * .16;
    u.jaw.visible = blow > .1; if (blow > .1) u.jaw.rotation.x = blow * .6; if (calm) return; u.body.rotation.x += go * .1 + blow * .12 - up * .1; u.body.position.y += up * (.14 + Math.sin(t * 7) * .04); u.head.rotation.x -= blow * .18;
    u.wings.forEach((w, i) => { const f = Math.sin(t * (4 + up * 9) + .4) * (.3 + up * .25); w.rotation.set(0, (i ? 1 : -1) * (.45 + f), 0); });
  }
  const casterHue = t => { const m = FrogArt.lead(t), top = t[m]; return top > 2 ? [0xff7a1e, 0x7fe0ff, top === 5 ? 0xffd84a : 0xf67ad8][m] : [top ? 0xff9a3a : 0x9fd8ff, 0x9fe4ff, 0xe08aff][m]; };
  // his little dragon goes round him, and looks at whatever he looks at
  function drawDrake(a, s, f, dt) {
    const o = actor('drake' + f.id, 'drake', () => { const g = new T.Group(), b = model('drake', () => { const q = WizardArt.drake(); q.userData.edge = .04; return q; }), w = [-1, 1].map(e => { const m = model('drakewing' + e, () => { const q = WizardArt.wing(e, 0, .62); q.userData.edge = .035; return q; }); m.position.set(e * .16, .16, -.08); g.add(m); return m; }); g.add(b); g.userData.w = w; return g; }), g = o.obj, t = calm ? .8 : seen * .9 + f.id, x = wx(s, f.x) + Math.cos(t) * 1.05, z = wz(f.z) + Math.sin(t) * .62 - .1, y = 1.15 + (calm ? 0 : Math.sin(seen * 3.1 + f.id) * .1);
    o.spit = Math.max(0, (o.spit || 0) - dt * 4); g.position.set(x, y, z); g.rotation.set(-o.spit * .3, a.turn || 0, 0); g.scale.setScalar(f.tiers[0] === 5 ? 1.25 : 1.05); const q = calm ? .2 : Math.sin(seen * 15 + f.id) * .7; g.userData.w.forEach((m, i) => m.rotation.set(0, (i ? 1 : -1) * .3, (i ? 1 : -1) * q)); blob(x, z, 0, .24, .24, .7); o.at = [x, y, z];
  }
  /* The Ninja: the sword sweeps from one side to the other and back with the next cut, the free hand flicks a star, and the tails stream
     behind him. The last cut of a chain turns him right round. */
  function moveNinja(a, u, dt, t) {
    const hit = a.kick; a.kick = 0; moveFrog(a, u, dt, t); a.kick = hit; u.jaw.visible = false; const p = 1 - hit, e = a.side || 1, go = hit ? 1 - Math.pow(1 - Math.min(1, p * 1.9), 3) : 0, back = hit ? p < .55 ? 1 : (1 - p) / .45 : 0, run = a.dash > 0 ? 1 : 0, idle = calm ? 0 : Math.sin(t * 2.6 + u.blink) * .05;
    u.hands[1].rotation.set(-idle + back * .55, hit ? (e > 0 ? .9 - go * 2.5 : -1.5 + go * 2.5) * back : 0, 0); u.hands[0].rotation.set(idle - Math.sin(Math.min(1, p * 2) * Math.PI) * (hit ? .9 : 0), hit ? -.35 * back : 0, 0);
    a.stream = (a.stream || 0) + ((run || hit > .3 ? 1 : 0) - (a.stream || 0)) * Math.min(1, dt * 9); u.tails.forEach((q, i) => { const w = calm ? 0 : Math.sin(t * (4 + a.stream * 16) + i * 1.4); q.rotation.set(-.42 * (1 - a.stream) + w * .12, (i ? -.24 : .24) + w * .16, 0); });
    u.twist = calm ? 0 : a.whirl > 0 ? (1 - Math.pow(a.whirl, 2)) * Math.PI * 2 : hit ? (e > 0 ? .5 - go : -.5 + go) * back * .7 : 0; if (!calm) u.body.rotation.x += run * .34 + back * .14;
  }
  // where he is: on his mat, beside the bug he has just cut, or in the air between two of them
  function drawNinja(a, s, f, dt) {
    const u = a.obj.userData, hx = wx(s, f.x), hz = wz(f.z), out = f.chain > 0, X = out ? wx(s, f.hx) : hx, Z = out ? wz(f.hz) : hz, c = NinjaArt.hue(f.tiers), wet = onWater(f.x, f.z), m = actor('mat' + f.id, 'mat' + c, () => model('mat' + c, () => { const q = NinjaArt.mat(c); q.userData.edge = .035; return q; })).obj; m.position.set(hx, wet ? .09 : .01, hz); m.rotation.y = .12; m.scale.setScalar(.95);
    if (a.px === undefined) { a.px = X; a.pz = Z; } a.dash = Math.max(0, (a.dash || 0) - dt / (calm ? .02 : .09)); a.whirl = Math.max(0, (a.whirl || 0) - dt * 3.2); a.kick = Math.max(0, a.kick - dt * 4.6); let y = out ? 0 : .09;
    if (a.dash > 0 && a.from) { const k = 1 - a.dash; a.px = a.from[0] + (X - a.from[0]) * k; a.pz = a.from[1] + (Z - a.from[1]) * k; y += Math.sin(k * Math.PI) * .55; } else { a.px = X; a.pz = Z; } if (a.whirl > 0) y += Math.sin(a.whirl * Math.PI) * .5;
    if (!out && !a.kick) { let near = f.st.range * 1.5, q = null; for (const b of game.sides[s].bugs) { const l = Math.hypot(b.x - f.x, b.z - f.z); if (l < near && b.d > .5) { near = l; q = b; } } if (q) a.face = Math.atan2(wx(s, q.x) - hx, wz(q.z) - hz); }
    moveNinja(a, u, dt, seen); a.obj.position.set(a.px, y, a.pz); a.obj.visible = !(a.gone > 0); a.gone = Math.max(0, (a.gone || 0) - dt);
    a.turn = a.turn === undefined ? a.face || 0 : a.turn + Math.atan2(Math.sin((a.face || 0) - a.turn), Math.cos((a.face || 0) - a.turn)) * Math.min(1, dt * (a.kick ? 40 : 7)); u.body.rotation.y = a.turn + (u.twist || 0);
    const top = Math.max(...f.tiers); if (top > 3 && a.obj.visible) { const n = FrogArt.lead(f.tiers), o = actor('halo' + f.id, 'haloN' + n, () => lamp([0x5a1ec0, 0x7a2410, 0x0a6a5a][n], 1)).obj; o.position.set(a.px, y + .45, a.pz); o.scale.setScalar((top - 3) * .27 * (1 + Math.sin(seen * 3 + f.id) * .12)); }
    if (a.obj.visible) blob(a.px, a.pz, a.turn, .5, .5, .5 + y);
  }
  // the knight's arms: the sword swings across in front, the shield is thrust out for a bash and held up on the charge
  function moveHero(a, u, dt, t) {
    const swing = a.kick; a.kick = 0; moveFrog(a, u, dt, t); a.kick = swing;
    a.bash = Math.max(0, (a.bash || 0) - dt * 2.2); const p = 1 - swing, wind = swing ? p < .18 ? p / .18 : 0 : 0, cut = swing ? p < .18 ? 0 : p < .5 ? (p - .18) / .32 : 1 - (p - .5) / .5 : 0, idle = calm ? 0 : Math.sin(t * 2.6 + u.blink) * .05, b = a.bash ? Math.sin(Math.min(1, (1 - a.bash) * 3) * Math.PI / 2) * Math.min(1, a.bash * 3) : 0;
    u.sword.rotation.set(cut * 1.35 - wind * .4 + idle + (a.run ? 1.25 : 0), cut * 1.9 - wind * .8 + (a.run ? .35 : 0), 0); u.sword.position.x = HeroArt.PIVOT.sword[0] + cut * .22;
    u.shield.position.set(HeroArt.PIVOT.shield[0] - b * .34, HeroArt.PIVOT.shield[1] + b * .06, HeroArt.PIVOT.shield[2] + b * .42); u.shield.rotation.set(-idle, b * -.25 - (a.run ? .3 : 0), 0);
    if (calm) return; u.body.rotation.y += 0; u.lean = (cut - wind * .5) * .16 + b * .3 + (a.run ? .28 : 0); u.body.rotation.x += u.lean; u.twist = (wind * .35 - cut * .4); if (a.run) u.body.position.y += Math.abs(Math.sin(t * 13)) * .3;
  }
  // the rock star: his head bangs to a beat, a riff throws the guitar up, and in a solo he jumps and spins with it
  function moveRocky(a, u, dt, t) {
    const hit = a.kick; a.kick = 0; moveFrog(a, u, dt, t); a.kick = hit; a.party = Math.max(0, (a.party || 0) - dt * .9);
    const live = a.run || a.party, p = 1 - hit, riff = hit ? Math.sin(Math.min(1, p * 2.4) * Math.PI) : 0, beat = calm ? 0 : Math.sin(t * (live ? 15 : 6) + u.blink), G = HeroArt.PIVOT.guitar, D = HeroArt.PIVOT.hand;
    u.guitar.position.set(G[0], G[1] + riff * .14 + (live ? .08 : 0), G[2] + riff * .08); u.guitar.rotation.set(-riff * .2, 0, riff * .34 + beat * .035 + (live ? .22 + beat * .12 : 0)); u.hand.position.set(D[0], D[1], D[2]); u.hand.rotation.set((hit ? Math.sin(p * 22) * .45 * hit : live ? Math.sin(t * 34) * .35 : beat * .05), riff * .25, 0);
    if (calm) return; u.head.rotation.x += Math.max(0, beat) * (live ? .3 : .09) - riff * .16; u.jaw.visible = u.jaw.visible || live || riff > .1; if (live || riff > .1) u.jaw.rotation.x = Math.max(u.jaw.rotation.x, .3 + riff * .25); u.body.rotation.x -= riff * .16; u.twist = a.run ? (a.spin = (a.spin || 0) + dt * 5.4) : 0; if (!a.run) a.spin = 0; if (live) u.body.position.y += Math.abs(Math.sin(t * 7.5)) * (a.run ? .5 : .24);
  }
  /* The robot. One pair of arms shows at a time; on a change he spins once while the old pair folds away and the new one snaps out.
     A shot kicks the arm that fired back, the coils shake, and as the giant he punches left and right in turn. */
  function moveRobot(a, u, dt, t, form) {
    const hit = a.kick; a.kick = 0; moveFrog(a, u, dt, t); a.kick = hit; if (a.form === undefined) a.form = a.was = form; if (form !== a.form) { a.was = a.form; a.form = form; a.shift = calm ? .01 : 1; a.hand = 0; } a.shift = Math.max(0, (a.shift || 0) - dt * 2.6);
    const q = 1 - a.shift, old = a.shift > .6, show = old ? a.was : form, size = !a.shift ? 1 : old ? (a.shift - .6) / .4 : 1 + Math.sin(Math.min(1, q / .6 * 1 - .66) * Math.PI) * .3, p = 1 - hit, giant = form === 3;
    u.arms.forEach((g, i) => g.forEach((o, j) => { const on = i === show; o.visible = on; if (!on) return; const mine = i === 1 || i === 2 || (a.hand || 0) % 2 === j, back = hit && mine ? hit * hit : 0; o.scale.setScalar(Math.max(.02, size)); o.position.set(o.home[0], o.home[1], o.home[2]); o.rotation.set(0, 0, 0);
      if (giant) { const go = hit && mine ? p < .3 ? Math.sin(p / .3 * Math.PI / 2) : 1 - (p - .3) / .7 : 0; o.position.z += go * .5; o.position.y += go * .05; o.rotation.set(-.15 + go * .3 + (calm ? 0 : Math.sin(t * 5 + j * 3) * .06), (j ? -1 : 1) * go * .45, 0); }
      else if (i === 1) { o.rotation.set(-.5 - back * .5 + (calm ? 0 : Math.sin(t * 3 + j) * .05), 0, (j ? -1 : 1) * back * .3); } else { o.position.z -= back * (i === 2 ? .36 : .2); o.rotation.x = -back * (i === 2 ? .3 : .22) + (calm ? 0 : Math.sin(t * 2.6 + u.blink) * .03); } }));
    if (calm) return; u.twist = a.shift ? (1 - (1 - q) * (1 - q)) * Math.PI * 2 : 0; if (form === 2 && hit) u.body.rotation.x -= hit * hit * .22; if (form === 1 && hit) u.body.position.x = Math.sin(t * 60) * .03 * hit; else u.body.position.x = 0; if (giant) { u.head.rotation.x += .08; u.body.position.y += Math.abs(Math.sin(t * 5)) * .05; }
  }
  // the giant on his way: up from his own place, down on the one that was picked, and back at the end
  const BIG = 2.15;
  function flyGiant(a, s, f, q, ahead) {
    const F = S.FLIGHT, gone = q.time + F * 2 - q.d + ahead, left = q.d - ahead, k = gone < F ? gone / F : left < F ? Math.max(0, left / F) : 1, x = f.x + (q.x - f.x) * k, z = f.z + (q.z - f.z) * k; a.obj.position.set(wx(s, x), k < 1 ? Math.sin(k * Math.PI) * 3.4 : 0, wz(z)); a.obj.scale.setScalar(1 + (BIG - 1) * Math.min(1, k * 1.25));
    if (k < 1) { a.face = Math.atan2(wx(s, q.x) - wx(s, f.x), q.z - f.z) + (gone < F ? 0 : Math.PI); if (!calm && fx.length < 200) { const p = a.obj.position, X = p.x, Y = p.y, Z = p.z, o = bit(starGeo, starMat([0xff8a1f, 0xffc83a, 0xffffff][Math.floor(Math.random() * 3)]), 3); o.quaternion.copy(camera.quaternion); shine(o); scene.add(o); fx.push({ obj: o, t: 0, life: .4, run: k => { o.position.set(X, Y - k * .6, Z); o.scale.setScalar(.01 + .55 * (1 - k)); } }); } }
    else blob(wx(s, x), wz(z), 0, 1.05, .95, .1);
  }
  // rings that close in on him: the magnet
  const drawIn = (x, z, r, color, life, late) => finals.wait(late, () => { const m = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }), o = shine(new T.Mesh(ringGeo, m)); o.position.set(x, .12, z); scene.add(o); fx.push({ obj: o, own: m, t: 0, life, run: k => { o.scale.setScalar(.02 + r * Math.pow(1 - k, 1.6)); m.opacity = Math.min(1, k * 5) * .8; } }); });
  const GLOW = [0xffe14a, 0xffe14a, 0x4fe8ff, 0x38e0ff];
  // his three ways to shoot
  function robotShot(ev, a, x, z, tx, tz) {
    const f = S.heroOf(game.sides[ev.s]), n = f ? HeroArt.look(f.level) : 0, w = Math.atan2(tx - x, tz - z), c = GLOW[n], out = (l, side, y) => new T.Vector3(x + Math.sin(w) * l + Math.cos(w) * side, y, z + Math.cos(w) * l - Math.sin(w) * side), full = fx.length > 170, at = ev.at.map(q => [wx(ev.s, q[0]), wz(q[1])]);
    if (a) a.hand = (a.hand || 0) + 1;
    if (ev.form === 0) { snd('pew', ev.s, x); const e = (a ? a.hand : 0) % 2 ? 1 : -1; at.slice(0, 6).forEach(([X, Z], i) => { const m = out(.72, .4 * (i % 2 ? -e : e), .42); tracer(m, new T.Vector3(X, .5, Z), c, .12 + n * .02, .15); if (!full) { burst(X, .5, Z, .5 + n * .08, .13, [0xff8a1f, c, 0xffffff]); if (i < 2) burst(m.x, m.y, m.z, .38, .08, [0xff9a1f, 0xffffff]); } }); }
    else if (ev.form === 1) { snd('shock', ev.s, x); const R = f ? f.st.range : 2.3; ring(x, z, R, 0x5fd8ff, .3); at.slice(0, full ? 3 : 8).forEach(([X, Z], i) => { finals.zigzag([out(.55, i % 2 ? .45 : -.45, .75), new T.Vector3(X, .5, Z)], 0x3fb8ff, .13 + n * .02, .24); if (!full) burst(X, .5, Z, .45, .12, [0x2f8cf0, 0xb8f8ff, 0xffffff]); }); }
    else { snd('cannon2', ev.s, x); const m = out(1, 0, .55), big = f && f.st.blast; tracer(m, new T.Vector3(tx, .5, tz), 0xffa02a, .24 + n * .03, .2); burst(m.x, m.y, m.z, .95, .13, [0xe03a10, 0xffb02a, 0xffffff]); puffs(m.x, m.z, 4, .5, 0xe8edf4, .5, .4); burst(tx, .6, tz, big ? 1.5 : 1.05, .22, [0xc2300c, 0xffa02a, 0xfff0a0]); ring(tx, tz, big ? big * 1.1 : .9, 0xffc05a, .28); if (big) { puffs(tx, tz, 6, big * .8, 0x6a6472, .3, .7); if (ev.s === ME) shake = Math.max(shake, .3); } }
    if (ev.snap) { ring(x, z, 1.5, c, .32); at.slice(0, 5).forEach(([X, Z]) => { ring(X, Z, 1, 0xffffff, .26); burst(X, .7, Z, 1.05, .2, [0xb8330f, 0xffd23a, 0xffffff]); }); }
  }
  /* The necromancer. A bolt: he draws the staff back and throws it forward. A raising: both arms go up, he lifts off, then the staff comes
     down hard. His cloak trails behind all of it and the skulls circle faster the more he is up to. */
  function moveNecro(a, u, dt, t) {
    const hit = a.kick; a.kick = 0; moveFrog(a, u, dt, t); a.kick = hit; a.cast = Math.max(0, (a.cast || 0) - dt * 1.1); const was = a.call || 0; a.call = Math.max(0, was - dt * 1.9);
    const p = 1 - hit, wind = hit && p < .16 ? p / .16 : 0, cut = !hit || p < .16 ? 0 : p < .36 ? (p - .16) / .2 : 1 - (p - .36) / .64, c = 1 - a.call, lift = a.call ? c < .5 ? Math.sin(c * Math.PI) : c < .62 ? 1 - (c - .5) / .12 : 0 : 0, slam = a.call && c >= .5 ? c < .62 ? (c - .5) / .12 : 1 - (c - .62) / .38 : 0;
    const up = Math.min(1, Math.max(a.run ? 1 : 0, a.cast * 3) + lift), sway = calm ? 0 : Math.sin(t * 2.1 + u.blink), P = HeroArt.PIVOT, float = u.n > 1; if (was > .5 && a.call <= .5 && !calm && fx.length < 160) { const q = a.obj.position; ring(q.x - .3, q.z + .3, .7, 0x9cff3a, .28); }
    u.staff.position.set(P.staff[0] + cut * .06, P.staff[1] + up * .34 - slam * .1 + wind * .1, P.staff[2] + cut * .22 - wind * .12); u.staff.rotation.set(cut * 1.05 - wind * .6 + sway * .04 - up * .35 + slam * .2, cut * -.25, up * -.42 + sway * .03 + slam * .3);
    u.palm.position.set(P.palm[0], P.palm[1] + up * .38 + sway * .02 - slam * .06, P.palm[2] + wind * .1 - cut * .1); u.palm.rotation.set(-up * .7 + sway * .06 + slam * .3, 0, up * .45);
    u.act = (u.act || 0) + (Math.max(up, cut * .7) - (u.act || 0)) * Math.min(1, dt * 7); u.orbit = (u.orbit || 0) + dt * (calm ? 0 : 1.1 + u.act * 5);
    u.ghosts.forEach((o, i) => NecroArt.orbit(o, i, u.n, u.orbit, calm ? 0 : t, u.big, u.act));
    if (u.gaze) { const f = calm ? 1 : 1 + Math.sin(t * 17) * .1 + Math.sin(t * 29) * .06 + u.act * .35; u.gaze.scale.set(1, 1, 1); u.gaze.position.y = (f - 1) * .1; u.gaze.visible = u.act > .08; }
    if (u.wisps) { u.wisps.scale.set(1, calm ? 1 : 1 + Math.sin(t * 9) * .16 + u.act * .4, 1); u.wisps.rotation.y = calm ? 0 : Math.sin(t * 1.7) * .3; }
    u.wave = (u.wave || 0) + ((up * .55 - slam * .5 + cut * .35) - (u.wave || 0)) * Math.min(1, dt * 6); u.cloak.rotation.set(.04 + u.wave + sway * .06 + (calm ? 0 : Math.sin(t * 5.3) * .03), 0, calm ? 0 : Math.sin(t * 1.6) * .07);
    if (calm) { if (float) u.body.position.y = .16; return; } u.body.position.y += (float ? .16 + Math.sin(t * 1.9 + u.blink) * .05 : 0) + up * (.2 + Math.sin(t * 6) * .04) - slam * .06; u.body.rotation.x += cut * .2 - wind * .1 - up * .14 + slam * .16; u.body.rotation.y = wind * -.25 + cut * .3; u.head.rotation.x -= up * .2; if (up > .3) { u.jaw.visible = true; u.jaw.rotation.x = Math.max(u.jaw.rotation.x, .45 * up); }
  }
  // a skeleton: a puppet of small pieces (bones.js moves it); every piece is one draw for all of them
  let graveMat = null; const bonePiece = (kind, rank) => name => { const o = model('bone-' + (BoneArt.SHARED[name] ? name : name + kind + rank), () => BoneArt.part(name, kind, rank)); return name === 'spark' || name === 'crystal' ? shine(o) : o; };
  function boneModel(kind, rank) { const r = BoneArt.rig(kind, rank, bonePiece(kind, rank)), g = new T.Group(); g.add(r.g); g.userData = { rig: r }; return g; }
  const dragonBit = (k, e) => model('dragon-' + k + (e || ''), () => { const q = BoneArt.dragon[k](e); q.userData.edge = .045; return q; });
  /* Which way a soldier or a skeleton looks: always where he walks, even with his back to us; at his bug while he fights it, however
     much he shuffles about; and round to us once he has had nothing to do for a while. fights: seconds he still has his mind on that bug. */
  function lookAhead(a, u, dx, dz, dt, speed, fights) {
    const v = Math.hypot(dx, dz) / Math.max(dt, .001); a.idle = v > .25 || fights > 0 || u.cd > 0 ? 0 : (a.idle || 0) + dt;
    if (v > (fights > 0 ? speed * .6 : .25)) a.face = Math.atan2(dx, dz); else if (fights > 0 && a.aim !== undefined) a.face = a.aim; else if (a.idle > 1.8) a.face = (u.id % 5 - 2) * .2;
    if (a.face === undefined) a.face = 0; a.turn = a.turn === undefined ? a.face : a.turn + angle(a.turn, a.face) * Math.min(1, dt * (a.idle ? 5 : 12));
  }
  function drawArmy(s, f, dt, ahead) {
    const rank = BoneArt.rank(f.level), move = Math.min(1, dt * 12);
    for (const u of f.army) {
      const a = actor(u.id, 'bone-' + u.k + rank, () => boneModel(u.k, rank)), X = wx(s, u.x), Z = wz(u.z), o = a.obj, size = BoneArt.SIZE[u.k], rise = Math.max(0, u.up - ahead) / .6; if (a.px === undefined) { a.px = X; a.pz = Z; a.step = u.id % 7; }
      const dx = (X - a.px) * move, dz = (Z - a.pz) * move, went = Math.hypot(dx, dz); a.px += dx; a.pz += dz; a.step += went * (u.k === 'giant' ? 4 : u.k === 'rider' ? 2.6 : u.k === 'bomber' ? 5.4 : 6); a.kick = Math.max(0, a.kick - dt * (u.k === 'giant' ? 2 : 3.4));
      if (a.kick) { a.fight = .45; a.aim = a.face; } a.fight = Math.max(0, (a.fight || 0) - dt); if (!a.kick) lookAhead(a, u, dx, dz, dt, S.BONES[u.k].speed, a.fight); else a.turn = a.turn === undefined ? a.face : a.turn + angle(a.turn, a.face) * Math.min(1, dt * 14);
      const r = o.userData.rig, big = u.k === 'giant', runs = went > dt * .35; if (!r.seed) r.seed = 1 + u.id % 17 * .7; if (a.kick) a.struck = 1; else if (a.struck) { a.struck = 0; r.blow++; }
      a.go = (a.go || 0) + ((runs && !a.kick ? 1 : 0) - (a.go || 0)) * Math.min(1, dt * 12); const q = 1 - rise, out = rise ? q * q * (3 - 2 * q) : 1, land = a.risen === undefined ? 0 : a.risen; if (rise) a.risen = 1; else if (land) a.risen = Math.max(0, land - dt * 3);
      if (!a.kick) a.own = !runs && u.cd > 0 && u.sp <= u.cd + .02 && u.k !== 'bones' && S.learned(f.st, u.k); BoneArt.move(r, { dt, t: seen, go: a.go, step: a.step, own: a.own, wind: !runs && u.cd > 0 && u.cd < (big ? .5 : .3) ? 1 : 0, p: a.kick ? 1 - a.kick : -1, rise, shake: u.t < 1.5 ? 1 - u.t / 1.5 : 0, calm });
      // out of the ground: a shove, a hop over the edge, then a squash on landing
      const bounce = calm || rise || !land ? 0 : Math.sin((1 - land) * Math.PI * 2.2) * land; r.g.scale.set(size * (1 + bounce * .12), size * (1 - bounce * .2), size * (1 + bounce * .12));
      o.position.set(a.px, (out - 1) * size * 1.35 + (rise && !calm ? Math.sin(Math.min(1, q * 1.25) * Math.PI) * .12 * size : 0), a.pz); o.rotation.set(0, a.turn, 0, 'YXZ'); if (!rise) blob(a.px, a.pz, a.turn, .3 * size * 1.25, .3 * size * 1.25 * (u.k === 'rider' ? 1.9 : 1), .1);
      if (rise) { const h = actor('grave' + u.id, 'grave', () => { const m = new T.Mesh(labelGeo, graveMat || (graveMat = new T.MeshBasicMaterial({ map: finals.graveTex(), transparent: true, depthWrite: false }))); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m; }).obj; h.position.set(a.px, .066, a.pz); h.scale.setScalar(size * 1.5 * Math.min(1, q * 5, .35 + rise * 3)); if (!calm) { a.dig = (a.dig || 0) + dt; if (a.dig > .13) { a.dig = 0; finals.dirt(a.px, a.pz, 2, size * .7); } } }
      if (big && runs && !calm) { const beat = Math.floor(a.step / Math.PI); if (beat !== a.beat) { a.beat = beat; if (fx.length < 150) puffs(a.px, a.pz, 3, .7, 0xcbb894, .1, .3); } }
      if (u.k === 'rider' && !calm && !rise) { a.ash = (a.ash || 0) + dt; if (a.ash > .06 && fx.length < 150) { a.ash = 0; wisp(a.px, .25, a.pz, .3, .4); } }
    }
  }
  /* He falls apart into the very pieces he was made of: they fly up, bounce, lie still for a moment and sink. Returns false if he was not on screen. */
  function fallApart(a, x, z, big) {
    const r = a && a.obj.userData.rig; if (!r || calm || fx.length > 175) return false; const g = new T.Group(), bits = [], size = BoneArt.SIZE[r.kind]; a.obj.updateMatrixWorld(true);
    for (const o of r.all) { if (!o.visible || !o.parts) continue; const c = holder(o.parts), way = Math.random() * 6.283, v = (.5 + Math.random() * 1.1) * big; c.layers.mask = o.layers.mask; o.matrixWorld.decompose(c.position, c.quaternion, c.scale); g.add(c); const skull = o === r.skull || o.parent === r.skull; if (skull) { if (o === r.skull) g.userData.top = c; else { c.userData.on = g.userData.top; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); g.userData.top.add(c); continue; } }
      bits.push({ o: c, x: Math.cos(way) * v, z: Math.sin(way) * v, y: (skull ? 4.2 : 1.6 + Math.random() * 2.2) * Math.sqrt(big), floor: (o === r.skull ? .24 : .07) * size, spin: new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), w: 5 + Math.random() * 9, big: c.scale.clone() }); }
    scene.add(g); let was = 0; const life = .95; fx.push({ obj: g, t: 0, life, run: k => { const dt = Math.min(.05, (k - was) * life); was = k; for (const b of bits) { b.y -= 15 * dt; b.o.position.x += b.x * dt; b.o.position.z += b.z * dt; b.o.position.y += b.y * dt; if (b.o.position.y < b.floor && b.y < 0) { b.o.position.y = b.floor; b.y *= -.42; b.x *= .55; b.z *= .55; b.w *= .5; } b.o.rotateOnWorldAxis(b.spin, b.w * dt); if (k > .76) b.o.scale.copy(b.big).multiplyScalar(Math.max(.001, (1 - k) / .24)); } } }); void x; void z; return true;
  }
  // the moves some skeletons have of their own: a volley, a shield bash, a freeze, a leap that ends in a slam
  function ownMove(ev, x, z, at, w) {
    const some = at.slice(0, 6), busy = fx.length > 170;
    if (ev.k === 'archer') { snd('arrow', ev.s, x); some.forEach(([X, Z], i) => { if (!busy) finals.arrow(new T.Vector3(x + (i - 2) * .12, 1, z), new T.Vector3(X, .45, Z)); }); ring(x, z, .8, 0x9cff3a, .25); }
    else if (ev.k === 'knight') { snd('bonk', ev.s, x, 1); const X = x + Math.sin(w) * .7, Z = z + Math.cos(w) * .7; ring(X, Z, 1.2, 0xe8b84a, .25); if (!busy) { finals.cut(X, Z, w, 1.4, '#ffc12e'); puffs(X, Z, 5, 1, 0xd8c8a8, .15, .35); } }
    else if (ev.k === 'mage') { snd('ice', ev.s, x, 1); ring(x, z, 2.1, 0xd8f8ff, .4); if (!busy) { finals.frost(x, z, 2.1); some.slice(0, 5).forEach(([X, Z]) => burst(X, .5, Z, .45, .14, [0x2f9ad8, 0x8fd8f4, 0xd8f8ff])); } }
    else { snd('smash', ev.s, x, 1); if (ev.s === ME) shake = Math.max(shake, .7); cracks(x, z, 2.6, 0x2f9a1c); ring(x, z, 2.7, 0xf6eed6, .4); ring(x, z, 1.9, 0x9cff3a, .45); if (!busy) { finals.dirt(x, z, 12, 2); puffs(x, z, 10, 2.3, 0xd8c8a8, .2, .5); } }
  }
  // a puff of soul fire that rises and goes out
  function wisp(x, y, z, big, life) { const o = bit(ball, starMat([0x2fa81e, 0x8ff02e, 0xe4ff8a][Math.floor(Math.random() * 3)])); shine(o); scene.add(o); fx.push({ obj: o, t: 0, life, run: k => { o.position.set(x, y + k * .7, z); const w = big * .5 * (1 - k) + .002; o.scale.set(w, w * 1.4, w); } }); }
  // a popped bug's soul, on its way to the necromancer
  let souls = 0;
  function soul(s, x, z) {
    const f = S.heroOf(game.sides[s]); if (calm || !f || !f.army || souls > 9 || fx.length > 130) return; const X = wx(s, f.x), Z = wz(f.z), side = Math.random() - .5, o = bit(ball, starMat(0xa8ff3e)), c = bit(ball, starMat(0xffffff)); shine(o); shine(c); scene.add(o); scene.add(c); souls++;
    fx.push({ obj: c, t: 0, life: .6, run: () => {} }); fx.push({ obj: o, t: 0, life: .6, run: k => { const q = k * k, px = x + (X - x) * q + side * Math.sin(k * Math.PI) * 1.6, pz = z + (Z - z) * q, py = .5 + Math.sin(k * Math.PI) * 1.2 + q * .6; o.position.set(px, py, pz); c.position.set(px, py + .02, pz + .06); o.scale.setScalar(.15 * (1 - k * .4)); c.scale.setScalar(.075 * (1 - k * .4)); if (Math.random() < .3 && fx.length < 120) wisp(px, py, pz, .16, .3); }, end: () => { souls--; } });
  }
  /* The dragon bends along the path: every piece hangs where the head was a moment before. */
  function drawDragon(s, f, at, dt, ahead, nth) {
    const L = game.map.track.length, A = Math.max(0, at - 7.5 * ahead), place = d => { const o = Math.max(0, d - L), p = S.pathAt(game.map, Math.max(0, Math.min(L, d))); return [wx(s, p[0]), wz(p[1]), o]; }, grow = Math.min(1, (L - A) / 4 + .15, A / 2 + .1), flap = calm ? .3 : Math.sin(seen * 8.5), big = f.level >= 17 ? 1.08 : .94;
    const put = (id, make, back, y, k) => { const o = actor('drg' + id + nth + '-' + f.id, 'drg' + id.replace(/[0-9]/g, ''), make), p = place(A + back), q = place(A + back + .55); const h = y + p[2] * .5 + (calm ? 0 : Math.sin(seen * 3.4 - back * 1.1) * .13); if (o.gx === undefined) { o.gx = p[0]; o.gz = p[1]; } const m = Math.min(1, dt * 14); o.gx += (p[0] - o.gx) * m; o.gz += (p[1] - o.gz) * m; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .05) { const w = Math.atan2(p[0] - q[0], p[1] - q[1]); o.yaw = o.yaw === undefined ? w : o.yaw + angle(o.yaw, w) * Math.min(1, dt * 9); } o.obj.position.set(o.gx, h, o.gz); o.obj.rotation.set(0, o.yaw || 0, 0, 'YXZ'); o.obj.scale.setScalar(Math.max(.02, k * grow * big)); blob(o.gx, o.gz, o.yaw || 0, .42 * k, .5 * k, h * .5); return o; };
    const head = put('h', () => dragonBit('head'), 0, 2.15, 1.25); head.obj.rotation.x = .12 + (calm ? 0 : Math.sin(seen * 5) * .08); { const j = actor('drj' + nth + '-' + f.id, 'drj', () => dragonBit('jaw')).obj, open = calm ? .5 : .5 + Math.sin(seen * 7.3) * .1 + Math.sin(seen * 23) * .03; head.obj.updateMatrix(); j.position.set(0, -.16, .12).applyMatrix4(head.obj.matrix); j.rotation.copy(head.obj.rotation); j.rotation.x += open; j.scale.copy(head.obj.scale); } for (let i = 0; i < 3; i++) put('r' + i, () => dragonBit('ring'), .85 + i * .42, 2.2 + i * .06, 1 + i * .08); const c = put('c', () => dragonBit('chest'), 2.75, 2.35, 1.12);
    for (const e of [-1, 1]) { const w = actor('drw' + e + nth + '-' + f.id, 'drw' + e, () => dragonBit('wing', e)).obj; w.position.copy(c.obj.position); w.position.y += .22; w.rotation.set(calm ? 0 : -Math.cos(seen * 8.5) * .22, c.yaw || 0, e * ((flap > 0 ? flap * .62 : flap * .42) + .2), 'YXZ'); w.scale.setScalar(Math.max(.02, 1.35 * grow * big)); }
    for (let i = 0; i < 9; i++) put('t' + i, () => dragonBit('ring', 1), 3.75 + i * .4, 2.35 - i * .05, 1.35 - i * .11);
    if (!calm) { head.gas = (head.gas || 0) + dt; const p = head.obj.position, w = head.yaw || 0; while (head.gas > .03) { head.gas -= .03; if (fx.length > 260) break; const a = w + (Math.random() - .5) * .9, l = 1.1 + Math.random() * 1.5, x = p.x + Math.sin(w) * .9, y = p.y - .2, z = p.z + Math.cos(w) * .9, g = .26 + Math.random() * .3, c = Math.floor(Math.random() * 5), o = bit(ball, starMat([0x1f8a1c, 0x2fb81e, 0x5fd822, 0x9cf03a, 0xe4ff8a][c])); if (!c) shine(o); scene.add(o); fx.push({ obj: o, t: 0, life: .5, run: k => { o.position.set(x + Math.sin(a) * l * k, y * (1 - k) * (1 - k) + .12, z + Math.cos(a) * l * k); o.scale.setScalar(.03 + g * Math.sin(Math.min(1, k * 1.15) * Math.PI)); } }); } }
    head.hot = (head.hot || 0) - dt; if (head.hot < 0 && A > 1) { head.hot = .14; const p = head.obj.position; finals.floor(finals.scorchTex(), p.x, p.z, 1.6, (k, o, m) => { o.scale.setScalar(3 * Math.min(1, .5 + k * 3)); m.opacity = .7 * (1 - k); }, true); snd('soulfire', s, p.x); }
  }
  /* The General's troops (troops.js moves the pieces). They hop out from his feet, drop from the sky under a parachute or come down on two flames;
     guns point at the bug, and those who are done hop away. */
  const troopPiece = (kind, best) => name => model(['troop', name, kind, best].join('-'), () => TroopArt.part(name, kind, best)), troopModel = (kind, best) => { const r = TroopArt.rig(kind, best, troopPiece(kind, best)), g = new T.Group(); if (kind === 'jetpack') { r.fires = jetFires([[-.13, -.12, -.25], [.13, -.12, -.25]], r.body); r.fires.forEach(q => q.children.forEach((m, i) => m.scale.set(i ? .055 : .09, i ? .055 : .09, i ? .26 : .42))); } g.add(r.g); g.userData = { rig: r }; return g; };
  const chuteModel = () => model('chute', () => { const o = ChopperArt.parachute(); o.userData.edge = .04; return o; });
  function drawTroops(s, f, dt, ahead) {
    const best = Math.max(...f.tiers) === 5 ? 1 : 0, move = Math.min(1, dt * 12), gx = wx(s, f.x), gz = wz(f.z);
    for (const u of f.army) {
      const tank = TroopArt.isTank(u.k), a = actor(u.id, 'troop-' + u.k + best, () => troopModel(u.k, best)), X = wx(s, u.x), Z = wz(u.z), o = a.obj, r = o.userData.rig, size = TroopArt.size(u.k, f.tiers), K = S.TROOPS[u.k], jet = u.k === 'jetpack', T0 = K.drop ? S.FALL : .6, out = Math.max(0, u.up - ahead) / T0; if (a.px === undefined) { a.px = X; a.pz = Z; a.step = u.id % 7; a.dist = 0; a.far = Math.hypot(X - gx, Z - gz) > 3.4; r.seed = u.id % 17 * .7; r.kick = r.vel = 0; r.turn = 0; r.aim = 0; if (r.blow) r.blow = 0; }
      a.size = size; const dx = (X - a.px) * move, dz = (Z - a.pz) * move, went = Math.hypot(dx, dz); a.px += dx; a.pz += dz; a.step += went * 6.2; a.busy = Math.max(0, (a.busy || 0) - dt); const runs = went > dt * .3;
      if (tank) {                                                     // the hull goes where it drives, the turret where it shoots
        if (runs) { const w = Math.atan2(dx, dz); a.way = a.way === undefined ? w : a.way; const d = angle(a.way, w); a.dist += went * Math.cos(d); a.way += d * Math.min(1, dt * 6); } if (a.way === undefined) a.way = Math.atan2(X - gx, Z - gz) || 0; a.turn = a.way;
      } else {
        lookAhead(a, u, dx, dz, dt, K.speed, a.busy);
      }
      a.go = (a.go || 0) + ((runs && !out ? 1 : 0) - (a.go || 0)) * Math.min(1, dt * 10); const q = 1 - out, land = a.risen === undefined ? 0 : a.risen; if (out) a.risen = 1; else if (land) { if (land === 1) { puffs(a.px, a.pz, tank ? 7 : 3, tank ? .8 : .4, 0xf3ead2, .1, .3); if (tank) { ring(a.px, a.pz, 1.2, 0xffffff, .25); if (s === ME) shake = Math.max(shake, .25); } if (K.drop && !jet && !calm && fx.length < 190) { const c = chuteModel(), x = a.px, z = a.pz, e = u.id % 2 ? 1 : -1; scene.add(c); fx.push({ obj: c, t: 0, life: .7, run: k => { c.position.set(x + e * k * 1.1, .3 - k * .35, z - k * .4); c.rotation.z = -e * k * 1.5; c.scale.set(1.15 * (1 + k * .3), Math.max(.01, 1.15 * (1 - k)), 1.15 * (1 + k * .3)); } }); } } a.risen = Math.max(0, land - dt * 3.2); }
      let y = jet ? .42 + (calm ? 0 : Math.sin(seen * 3.3 + u.id) * .06) : 0, x = a.px, z = a.pz, sway = 0;
      if (out && K.drop && !jet) { y = calm ? 0 : 6 * out * (.45 + .55 * out); sway = calm ? 0 : Math.sin(q * 9 + u.id) * .24; const c = actor('tc' + u.id, 'chute', chuteModel).obj; c.position.set(x + sway * .5, y + .3 * size, z); c.rotation.z = -sway; c.scale.setScalar(1.15 * Math.min(1, q * 5 + .1)); }
      else if (out && jet) y += calm ? 0 : 6 * out * out; else if (out && a.far) y = calm ? 0 : 5 * out * out; else if (out && !tank) { const e = q * q * (3 - 2 * q); x = gx + (X - gx) * e; z = gz + .25 + (Z - gz - .25) * e; y = Math.sin(q * Math.PI) * 1.1; }
      if (a.hop > 0) { a.hop = Math.max(0, a.hop - dt * 2.6); if (!calm && !tank && a.hop < 1) y += Math.sin(a.hop * Math.PI) * .42; }
      if (f.stance === 2 && !calm && !tank && !jet && a.go > .6 && (a.dust = (a.dust || 0) + dt) > .2 && fx.length < 140) { a.dust = 0; puffs(a.px - Math.sin(a.turn) * .3, a.pz - Math.cos(a.turn) * .3, 1, .1, 0xe6d6b4, .1, .4); }
      const got = a.shot ? 1 : 0; a.shot = 0; if (got && a.aim !== undefined) a.busy = tank ? 1.6 : .75;
      TroopArt.move(r, { dt, t: seen, go: a.go, step: a.step, dist: a.dist, aim: a.busy ? 1 : 0, shot: got, fly: jet || out ? 1 : 0, turn: a.busy && tank ? angle(a.way, a.aim) : 0, calm });
      const bounce = calm || out || !land ? 0 : Math.sin((1 - land) * Math.PI * 2.2) * land, k = tank && out ? Math.max(.05, Math.sin(Math.min(1, q * 1.15) * Math.PI / 2) * (1 + Math.sin(q * Math.PI) * .12)) : out && !K.drop && !a.far ? .5 + q * .5 : 1; r.g.scale.set(size * k * (1 + bounce * .14), size * k * (1 - bounce * .24), size * k * (1 + bounce * .14));
      o.position.set(x + sway * .5, y, z); o.rotation.set(0, a.turn, sway, 'YXZ'); if (r.fires) r.fires.forEach((w, i) => w.scale.set(1, 1, calm ? 1 : .85 + Math.sin(seen * 43 + i * 2 + u.id) * .2 + a.go * .35 + out));
      if (tank) { blob(x, z, a.turn, .62 * size * k, .74 * size * k, .12); if (!calm && a.go > .5 && (a.soot = (a.soot || 0) + dt) > .16 && fx.length < 150) { a.soot = 0; puffs(x - Math.sin(a.turn) * .75 * size, z - Math.cos(a.turn) * .75 * size, 1, .12, 0x8a8494, .5 * size, .8); } } else blob(x, z, a.turn, .27 * size * (1 - out * .4), .24 * size * (1 - out * .4), .05 + y * .5);
    }
    if (f.flag && s === ME) {                                         // the flag they gather round: it drops in, sticks, and waves
      const p = S.pathAt(game.map, f.flag), a = actor('rally' + f.id, 'rally', () => { const g = new T.Group(), pole = model('rally-pole', () => TroopArt.banner('pole')); g.add(pole); const cloth = [0, 1, 2, 3].map(i => { const o = model('rally-cloth' + i, () => TroopArt.banner(i)), h = new T.Group(); h.add(o); return h; }); cloth.forEach((h, i) => { h.position.set(i ? .2 : .05, i ? 0 : 1.42, 0); (i ? cloth[i - 1] : g).add(h); }); g.userData = { cloth }; return g; }), X = wx(s, p[0]), Z = wz(p[1]);
      if (a.spot !== f.flag) { a.spot = f.flag; a.fall = 1; } a.fall = Math.max(0, a.fall - dt * 3.4); const land = 1 - a.fall, hit = a.fall ? 0 : a.wob = Math.max(0, (a.wob === undefined ? 1 : a.wob) - dt * 1.6); if (a.fall) a.wob = 1;
      a.obj.position.set(X, calm ? 0 : a.fall * a.fall * 3.4, Z); a.obj.rotation.z = calm ? 0 : Math.sin(hit * 19) * .16 * hit + Math.sin(land * 3) * .12 * a.fall; a.obj.scale.setScalar(f.id === selected ? 1.12 : 1); a.obj.userData.cloth.forEach((h, i) => { h.rotation.y = calm ? .12 : Math.sin(seen * 5.2 - i * .95 + f.id) * (.16 + i * .07); }); blob(X, Z, 0, .2, .16, .05);
    }
    if (f.tiers[2] === 5) {                                           // his airship: round and round above him, the fans always turning
      const a = actor('ship' + f.id, 'airship', () => { const g = new T.Group(), b = new T.Group(); b.rotation.order = 'YXZ'; b.add(model('ship-balloon', () => TroopArt.ship('balloon'))); const c = model('ship-cabin', () => TroopArt.ship('cabin')); c.position.y = -1.12; b.add(c); const fans = [-1, 1].map(e => { const o = model('ship-fan', () => TroopArt.ship('fan')); o.position.set(e * .54, -1.1, -.56); b.add(o); return o; }); g.add(b); g.userData = { b, fans }; return g; }), u = a.obj.userData, w = calm ? .6 : seen * .32 + f.id, x = gx + Math.cos(w) * .75, z = gz - 1.15 + Math.sin(w) * .3, y = 3.1 + (calm ? 0 : Math.sin(seen * 1.3) * .14);
      a.drop = Math.max(0, (a.drop || 0) - dt * 2); a.obj.position.set(x, y + Math.sin(a.drop * Math.PI) * .18, z); u.b.scale.setScalar(.6); u.b.rotation.set(calm ? 0 : Math.sin(seen * 1.1) * .03, .75 + (calm ? 0 : Math.sin(w) * .35), calm ? 0 : Math.sin(seen * .9) * .05); u.fans.forEach((q, i) => { q.rotation.z = calm ? 0 : seen * (i ? 23 : -23); }); a.at = [x, y - .8, z]; blob(x + .3, z + 1.1, .75, .5, .75, 0);
    }
  }
  // one of them shoots. at: where the bugs are, in the scene
  function troopShot(ev, a, x, z, at) {
    const [X, Z] = at[0], w = Math.atan2(X - x, Z - z), K = S.TROOPS[ev.k], full = fx.length > 175, size = a && a.size || TroopArt.SIZE[ev.k], y0 = a ? a.obj.position.y : 0, l = Math.hypot(X - x, Z - z); if (a) { a.aim = w; a.shot = 1; a.busy = .75; }
    const from = (fwd, up, side = 0) => new T.Vector3(x + Math.sin(w) * fwd * size + Math.cos(w) * side * size, y0 + up * size, z + Math.cos(w) * fwd * size - Math.sin(w) * side * size), flash = (p, r) => { if (!full) burst(p.x, p.y, p.z, r, .09, [0xff7a1a, 0xffe27a, 0xffffff]); };
    if (ev.k === 'guard') { snd('bonk', ev.s, x, 0, .8); if (!full) finals.wait(.1, () => { finals.cut(X, Z, w, 1.1, '#ffd84a'); burst(X, .5, Z, .55, .13, [0xffffff, 0xffd84a]); }); return; }
    if (ev.k === 'trooper' || ev.k === 'para') { const p = from(.8, .48); snd('rifle', ev.s, x); flash(p, .26); at.forEach(q => { if (!full) { tracer(p, new T.Vector3(q[0], .45, q[1]), 0xffe45c, .055, .1); burst(q[0], .5, q[1], .36, .1, [0xffc12e, 0xffffff]); } }); return; }
    const boom = (r, strong) => { if (fx.length > 205) return; burst(X, .5, Z, r, .22, [0xe0400f, 0xffa21a, 0xfff2a0]); ring(X, Z, r * 1.15, 0xffb04a, .26); puffs(X, Z, strong ? 6 : 3, r * .7, 0x5a5464, .3, .8); };
    if (ev.k === 'bazooka' || ev.k === 'jetpack') {
      snd('bazooka', ev.s, x); const life = Math.min(.26, .06 + l * .05); for (const e of ev.k === 'jetpack' ? [-1, 1] : [1]) { const p = from(.8, ev.k === 'jetpack' ? .3 : .52, ev.k === 'jetpack' ? e * .2 : .17); flash(p, .3); if (full) continue; const o = model('rocketfalse', () => { const g = ChopperArt.rocket(false); g.userData.edge = .035; return g; }), to = new T.Vector3(X, .4, Z); scene.add(o); o.position.copy(p); o.lookAt(to); fx.push({ obj: o, t: 0, life, run: k => { o.position.lerpVectors(p, to, k); o.position.y += Math.sin(k * Math.PI) * .18; o.scale.setScalar(.85); if (!calm && fx.length < 170) puffs(o.position.x, o.position.z, 1, .04, k < .4 ? 0xffb04a : 0xe8e8ee, o.position.y, 0); } }); }
      if (ev.k === 'bazooka' && !full) puffs(x - Math.sin(w) * .4, z - Math.cos(w) * .4, 2, .2, 0xe8e8ee, .5, .3); finals.wait(life, () => boom(K.blast * .95)); return;
    }
    const big = ev.k === 'titan'; snd('tank', ev.s, x, big ? 1 : 0); for (const e of big ? [-.1, .1] : [0]) { const p = from(1.22, .67, e); flash(p, big ? .8 : .55); if (!full) { tracer(p, new T.Vector3(X, .4, Z), 0xffd23a, big ? .16 : .11, .13); puffs(p.x, p.z, 2, .22, 0xe8e2ee, p.y, .5); } }
    finals.wait(.09, () => { boom(K.blast * (big ? .85 : .95), 1); if (big && !full) { cracks(X, Z, 1.5, 0x3a2418); if (ev.s === ME) shake = Math.max(shake, .3); } });
  }
  // the coins that change hands, from one side of the screen to the other
  function stolen(ev, x, z) {
    const a = actors.get(ev.by), from = wx(ev.s, S.FIELD.w / 2), Z0 = wz(1.2), n = [4, 6, 16][ev.how], me = ev.s === ME; if (a) a.trick = 1; if (me || !me && 1 - ev.s === ME) snd(ev.how > 1 ? 'heist' : 'steal', me ? ME : 1 - ev.s, x);
    if (!calm) for (let i = 0; i < n && fx.length < 200; i++) { const o = goldCoin(), X = from + (Math.random() - .5) * 5, Z = Z0 + Math.random() * 3, late = i * .035 / (1 + n * .03), h = 1.6 + Math.random() * 1.6; scene.add(o); fx.push({ obj: o, t: 0, life: .95, run: k => { const q = Math.max(0, Math.min(1, (k - late) / (1 - late))), e = q * q * (3 - 2 * q); o.position.set(X + (x - X) * e, .4 + Math.sin(q * Math.PI) * h, Z + (z - Z) * e); o.rotation.set(q * 9, q * 7, 0); o.scale.setScalar(k <= late ? .01 : .2 * (q > .85 ? (1 - q) / .15 + .02 : Math.min(1, q * 6))); } }); }
    finals.wait(calm ? 0 : .85, () => { money(x, z, ev.n, ev.how > 1); if (fx.length < 200) { burst(x, .8, z, ev.how > 1 ? 1.2 : .6, .16, [0xffc12e, 0xffffff]); if (ev.how > 1) { sparkles(x, z, 14); shower(1 - ev.s, 20, goldCoin, .24); } } });
    if (me && playing) { const el = $('cash') && $('cash').parentNode; if (el) { el.classList.remove('robbed'); void el.offsetWidth; el.classList.add('robbed'); } if (ev.how > 1 || seen - (robbedAt || -99) > 40) hint(`${$('foeName').textContent} stole $${ev.n.toLocaleString('en')} from you!`, 2.4); robbedAt = seen; }
  }
  let robbedAt = -99;
  // a wooden box hops out where the bugs come from and breaks open
  function smuggled(s) { const p = S.pathAt(game.map, .6), x = wx(s, p[0]), z = wz(p[1]), o = model('crate3', SaboArt.crate); if (fx.length > 190) return; scene.add(o); fx.push({ obj: o, t: 0, life: calm ? .1 : .42, run: k => { o.position.set(x, .3 + Math.sin(k * Math.PI) * .9, z); o.rotation.set(k * 2.4, k * 1.6, 0); o.scale.setScalar(.62 * Math.min(1, k * 6 + .1)); }, end: () => planks(x, z, 6, .8) }); }
  function planks(x, z, n, r, color) { for (let i = 0; i < n && fx.length < 210 && !calm; i++) { const o = bit(box, mat([0xc4823e, 0x8c5424, 0xe8b468][i % 3])), a = i * 6.283 / n + Math.random() * .5, d = r * (.7 + Math.random() * .7), h = .6 + Math.random() * .7, w = Math.random() * 6; scene.add(o); fx.push({ obj: o, t: 0, life: .5 + Math.random() * .2, run: k => { o.position.set(x + Math.cos(a) * d * k, .15 + Math.sin(k * Math.PI) * h, z + Math.sin(a) * d * k); o.rotation.set(w + k * 9, a, k * 6); const q = Math.min(1, (1 - k) * 4); o.scale.set(.42 * q, .07 * q, .14 * q); } }); } puffs(x, z, 5, r * .8, 0xe8d2a8, .3, .5); }
  function trojanModel() { const g = new T.Group(), b = new T.Group(); b.add(model('trojan-body', () => SaboArt.trojan.body())); const wheels = []; for (const e of [-1, 1]) for (const z of [-.5, .46]) { const w = model('trojan-wheel', () => SaboArt.trojan.wheel()); w.position.set(e * .62, .22, z); b.add(w); wheels.push(w); } const hatch = model('trojan-hatch', () => SaboArt.trojan.hatch()); hatch.position.set(0, 1.02, -.12); b.add(hatch); b.scale.setScalar(.92); g.add(b); g.userData = { wheels, hatch }; return g; }
  function frogModel(type, tiers, n) {
    if (S.HEROES[type.split('@')[0]]) return heroModel(type, n || 0);
    if (type === 'tongue') return tongueFrog(tiers || PLAIN); if (type === 'farmer') return farmerFrog(tiers || PLAIN); if (type === 'bubble') return bubbleFrog(tiers || PLAIN); if (type === 'dart') return dartFrog(tiers || PLAIN); if (type === 'chopper') return chopperFrog(tiers || PLAIN); if (type === 'drum') return drumFrog(tiers || PLAIN); if (type === 'jet') return jetFrog(tiers || PLAIN); if (type === 'ninja') return ninjaFrog(tiers || PLAIN); if (type === 'wizard') return wizardFrog(tiers || PLAIN); if (type === 'general') return generalFrog(tiers || PLAIN); if (type === 'sabo') return saboFrog(tiers || PLAIN);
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
    if (type === 'toad') mesh(disc, 0x5c3b1e, .24, .3, .24, 0, .82, -.22, b);
    if (type === 'ice') for (const i of [-1, 0, 1]) mesh(box, 0xffffff, .13, .4, .13, i * .2, .82, -.25, b).rotation.z = -i * .4;
    const holder = new T.Group(); holder.add(b); return holder;
  }
  /* The ant is one mesh whose shape is swapped for the next step of its walk, so a crowd of them stays cheap. */
  const ANT_SIZE = .56, flashMat = polish(modelMat.clone()); flashMat.emissive.set(0xffffff); flashMat.emissiveIntensity = .38;
  const antStep = (n, f) => { const p = model('ant' + n + '-' + f, () => AntArt.build(n, f)).parts; return [p, [sort(p[0].geo, flashMat), p[1]]]; }, antSteps = [];
  const kingStep = (n, f, skin) => { const p = model('antking' + skin + '-' + n + '-' + f, () => BossArt.build(skin, n, f)).parts; return [p, [sort(p[0].geo, flashMat), p[1]]]; };
  function antModel(n, lit, skin) {
    const worn = n - BeetleArt.FIRST > 1, key = skin === undefined ? n : 'k' + skin + '-' + worn, steps = antSteps[key] || (antSteps[key] = Array.from({ length: AntArt.FRAMES }, (_, f) => skin === undefined ? antStep(n, f) : kingStep(worn, f, skin))), g = new T.Group(), b = holder(steps[0][0]); let at = 0, hot = 0; b.scale.setScalar(ANT_SIZE * AntArt.LOOKS[n].size * (skin === undefined ? 1 : 1.3)); g.add(b);
    if (lit && n > 4 && n < WaspArt.FIRST) { const o = lamp(n === 5 ? 0x8a5200 : 0x7a28e0, .3); o.position.y = .4; g.add(o); }
    g.userData = { flash: on => { b.parts = steps[at][hot = on ? 1 : 0]; }, walk: f => { b.parts = steps[at = f][hot]; } }; return g;
  }
  const isBoss = type => type === 'beetle' || type === 'king';
  const isAnt = type => type === 'red' || isBoss(type) || type === 'wasp', lookOf = b => b.type === 'wasp' ? WaspArt.look(b.hp, b.full) : isBoss(b.type) ? BeetleArt.look(b.hp, b.full) : AntArt.look(b.hp, b.mod), bugModel = (type, n, lit, skin) => type === 'king' ? antModel(n || BeetleArt.FIRST, lit, skin || 0) : isAnt(type) ? antModel(n || 0, lit) : type === 'trojan' ? trojanModel() : model('bug-' + type, () => bugShape(type));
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
    if (type === 'beetle') mesh(box, dark, r * .2, r * .9, r * .2, 0, r * 1.25, r * 1.3, g).rotation.x = .5;
    return g;
  }

  // ---------- match state ----------
  let game = null, bots = [], skill = 'easy', online = false, mapIndex = 0, running = false, playing = false, clock = 0, last = 0;
  let placing = null, pointer = null, selected = null;
  const actors = new Map(), pool = {}, fx = [];
  // an effect takes its first pose the moment it is made, or it would flash full size in the middle of the screen for one frame
  fx.push = f => { f.run(0, f.obj); return Array.prototype.push.call(fx, f); };

  // every move this player makes goes through here: straight into the match, or booked with the other browser
  const order = c => online ? Net.order(game, c) : S.command(game, ME, c);
  let hero = 'croaks', heroes = [], teams = null;                              // my hero; online: both players' by seat
  // the costumes in this match, by seat; `worn` is what I would wear now
  let skins = ['', '']; const dressed = (s, type) => skins[s] && S.HEROES[type] ? type + '@' + skins[s] : type, worn = type => { const k = Unlocks.skin(type); return k ? type + '@' + k : type; };
  const from = (D, k) => 'From level ' + (D.levels.findIndex(l => l.set && l.set[k]) + 2);
  const rivalHero = () => { const all = Object.keys(S.HEROES); return all[Math.floor(Math.random() * all.length)]; };   // the bot brings any hero
  function start(level) {
    clearScene(); online = level === 'online'; if (!online) Net.leave(); ME = online ? Net.seat : level ? seat : 0; stalled = 0; $('wait').hidden = true; game = S.createGame(mapIndex, online ? heroes : seat === 1 && level ? [rivalHero(), hero] : [hero, rivalHero()], online ? teams : [team.slice(1), S.botTeam()]); skins = [0, 1].map(s => { const t = game.sides[s].hero.type; return !level ? '' : s === ME ? Unlocks.skin(t) : online ? Unlocks.clean(Net.rivalLook, t).skin : Unlocks.bot(t); }); for (const c of frogCards) { const n = game.sides[ME].team.indexOf(c.type); c.b.hidden = n < 0; c.b.style.order = n + 1; } showMap(game.map); playing = !!level; skill = online ? skill : level || skill; pointer = null; running = playing; clock = 0;
    eggs[0] = eggs[1] = S.START_LIVES;
    bots = [0, 1].map(s => online || playing && s === ME ? null : S.createBot(level || 'normal'));
    placing = selected = null;
    $('hud').hidden = !playing; $('menu').hidden = playing; $('paused').hidden = $('end').hidden = $('vs').hidden = $('tip').hidden = true; clearTimeout(introT); Sound.quiet(false); Sound.heat(playing ? 0 : .3); Sound.music(game.map.id);
    fit(); if (playing) { lastPay = game.payT; cashShown = game.sides[ME].cash; updateHud(); versus(); }
  }
  // both players slide in, then the match starts
  let introT = 0, lastPay = 0; const antAt = r => AntArt.look(Math.round(S.toughness(r)));   // the ants' armour in a round
  function versus() {
    running = false; $('vs').hidden = false; $('vsMap').textContent = game.map.name; $('vsYou').src = heroPic(dressed(ME, game.sides[ME].hero.type)); $('vsFoe').src = heroPic(dressed(1 - ME, game.sides[1 - ME].hero.type), 'orange'); snd('start'); const foe = online ? Net.rival : skill === 'easy' ? 'Easy bot' : 'Normal bot'; $('vsBot').textContent = foe; $('foeName').textContent = $('endName').textContent = online ? foe : 'Bot'; $('youName').textContent = $('vsName').textContent = $('endMe').textContent = online ? myName : 'You'; $('signal').hidden = !online; draw(0, 0);
    clearTimeout(introT); introT = setTimeout(endVersus, 1900);
  }
  function endVersus() { if ($('vs').hidden) return; clearTimeout(introT); $('vs').hidden = true; running = true; last = performance.now(); if (document.hidden && !online) pause(true); else hint('Pick your hero or a frog, then place it on the left map', 5); }
  $('vs').addEventListener('pointerdown', () => { if (!online) endVersus(); });
  function clearScene() {
    for (const a of actors.values()) scene.remove(a.obj); actors.clear();
    for (const f of fx) scene.remove(f.obj); fx.length = 0;
  }
  function release(id, a) { scene.remove(a.obj); if (a.kind) (pool[a.kind] = pool[a.kind] || []).push(a.obj); actors.delete(id); }
  function actor(id, kind, make) {
    let a = actors.get(id);
    if (a && a.kind !== kind) { const old = a; scene.remove(old.obj); (pool[old.kind] = pool[old.kind] || []).push(old.obj); a = Object.assign({}, old, { obj: null, kind }); const p = pool[kind]; a.obj = p && p.length ? p.pop() : make(); a.obj.visible = true; scene.add(a.obj); actors.set(id, a); }
    if (!a) { const p = pool[kind]; a = { obj: p && p.length ? p.pop() : make(), kind, kick: 0 }; a.obj.visible = true;   // it may have been hidden when it was put away
      scene.add(a.obj); actors.set(id, a); }
    a.seen = true; return a;
  }

  const onWater = (x, z) => S.inWater(game.map, x, z);
  const padModel = () => model('pad', () => { const g = new T.Group(); mesh(disc, 0x14694f, .7, .1, .7, 0, .04, 0, g); mesh(disc, 0x23875f, .54, .12, .54, 0, .05, 0, g); return g; });
  const rushModel = () => { const g = new T.Group(); for (const [r, c] of [[1, 0xffd84a], [.72, 0xffffff]]) { const m = new T.Mesh(starGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .75, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.scale.setScalar(r * 1.05); m.position.y = r === 1 ? 0 : .01; shine(m); g.add(m); } return g; };
  // Royal charge: a leap to the eggs, the run up the path towards the bugs, a leap home
  function runAlong(a, s, f, q, ahead) {
    const M = game.map, far = M.track.length, hop = (from, to, k) => { a.obj.position.set(wx(s, from[0] + (to[0] - from[0]) * k), Math.sin(k * Math.PI) * 1.9, wz(from[1] + (to[1] - from[1]) * k)); a.face = Math.atan2(wx(s, to[0]) - wx(s, from[0]), to[1] - from[1]); };
    if (q.lead > 0) hop([f.x, f.z], S.pathAt(M, far), Math.min(1, 1 - (q.lead - ahead) / S.LEAP));
    else if (q.d > .3) {
      const d = Math.max(.3, q.d - ahead * S.CHARGE), at = S.pathAt(M, d), to = S.pathAt(M, Math.max(0, d - .5)), x = wx(s, at[0]), z = wz(at[1]); a.obj.position.set(x, 0, z); a.face = Math.atan2(wx(s, to[0]) - x, wz(to[1]) - z);
      if (!calm) { const top = HeroArt.look(f.level) === 3; let k = Math.min(far, a.trail === undefined || a.trail < d ? d : a.trail); for (; k > d + .32 && fx.length < 190; k -= .32) { const b = S.pathAt(M, k); streak(wx(s, b[0]), wz(b[1]), top ? 0xffe27a : 0x8fd8ff); if (Math.random() < .5) puffs(wx(s, b[0]), wz(b[1]), 1, .5, 0xf3e6c4, .15, .4); } a.trail = k;
        if (seen - (a.dust || 0) > .13) { a.dust = seen; burst(x + Math.sin(a.face) * .75, .7, z + Math.cos(a.face) * .75, .62, .16, [0xff7a1f, 0xffe768, 0xffffff]); } }
    } else { a.trail = undefined; hop(S.pathAt(M, .3), [f.x, f.z], Math.min(1, (q.back + ahead) / S.LEAP)); }
  }
  // a fading light left behind on the path
  const streak = (x, z, color) => { const m = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, }), o = shine(new T.Mesh(slabGeo, m)); o.position.set(x, .06, z); scene.add(o); fx.push({ obj: o, own: m, t: 0, life: .6, run: k => { o.scale.setScalar(.6 * (1 - k * .75)); m.opacity = .75 * (1 - k); } }); };
  const slabGeo = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  // the mark a sword swing leaves in the air: a crescent that opens from one side to the other, thin at both ends
  const slashGeo = (() => { const p = [], I = [], N = 22; for (let i = 0; i <= N; i++) { const a = (i / N - .5) * 2.5, w = Math.sin(i / N * Math.PI) * .42; for (const r of [1, 1 - w]) p.push(Math.sin(a) * r, 0, Math.cos(a) * r); if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(I); return g; })();
  function slash(x, z, face, reach, look) {
    for (const [color, k, up] of look === 3 ? [[0x35c8ff, 1, .5], [0xffffff, .9, .52]] : [[0x6fb4ff, 1, .5], [0xffffff, .93, .52]]) {
      const m = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: T.DoubleSide }), o = shine(new T.Mesh(slashGeo, m)); o.position.set(x, up, z); scene.add(o);
      fx.push({ obj: o, own: m, t: 0, life: .24, run: q => { const e = 1 - (1 - q) * (1 - q); o.rotation.y = face - 1.1 + e * 1.3; o.scale.setScalar(reach * k * (.72 + e * .28)); m.opacity = q < .45 ? .95 : .95 * (1 - (q - .45) / .55); } });
    }
  }
  // bubbles are painted pictures that face the camera, a little in front of what they hold
  let zedMat = null; const poisMats = {}, POIS = { acid: 0xa8ee38, gold: 0xffd02e, plague: 0xa65cf0 }, poisKind = q => q.spread > 2 ? 'plague' : q.dmg > 30 ? 'gold' : 'acid';
  const noteMats = [], buzzed = []; let foamMat = null, dizzyMat = null; const bubbleMats = {}, bubbleKind = q => q.soft >= 1.5 ? 'acid' : q.spikes ? 'spiky' : 'plain';
  function bubbleSprite(kind) { const m = new T.Mesh(labelGeo, bubbleMats[kind] || (bubbleMats[kind] = new T.MeshBasicMaterial({ map: BubbleArt.texture(kind), transparent: true, depthWrite: false }))); m.renderOrder = 4; return m; }
  const bubbleAt = (o, x, y, z, size, wob) => { o.quaternion.copy(camera.quaternion); o.position.set(x, y, z).addScaledVector(TOWARDS, .55); o.scale.set(size * (1 + wob), size * (1 - wob), 1); };
  const TOWARDS = new T.Vector3(0, Math.sin(58 * Math.PI / 180), Math.cos(58 * Math.PI / 180));
  // a loose bubble: from the wand to a bug, or drifting up when something pops
  function floating(x, y, z, X, Y, Z, size, life, grow) { if (fx.length > 150) return; const o = bubbleSprite('plain'); scene.add(o); fx.push({ obj: o, t: 0, life, run: k => bubbleAt(o, x + (X - x) * k, y + (Y - y) * k, z + (Z - z) * k, size * (grow ? .4 + k * .6 : k < .7 ? 1 : 1 + (k - .7) * .8), 0) }); }
  const wet = (x, z, n, r) => { for (let i = 0; i < n && fx.length < 140; i++) { const a = i / n * 6.283 + Math.random(), o = bit(ball, dustMat(i % 2 ? 0xffffff : 0x9be4ff)); scene.add(o); fx.push({ obj: o, t: 0, life: .34, run: k => { o.position.set(x + Math.cos(a) * r * k, .6 + Math.sin(k * Math.PI) * .45 - k * .3, z + Math.sin(a) * r * k); o.scale.setScalar(.01 + .1 * (1 - k)); } }); } };
  // a farm: he hops when something comes up, and a coin hangs over a bank that is full
  function drawFarm(a, s, f, dt) {
    const u = a.obj.userData, x = wx(s, f.x), z = wz(f.z); a.kick = 0; a.rush = false; a.face = 0; u.body.rotation.y = .12; moveFrog(a, u, dt, seen);
    const q = calm ? 0 : a.up ? Math.sin(a.up * Math.PI * 3) * a.up * .12 : a.pick ? Math.sin(a.pick * Math.PI) * .05 : 0, born = calm ? 1 : 1 - Math.pow(a.born || 0, 2); u.plot.scale.set((1 - q * .5) * born, Math.max(.01, (1 + q) * born), (1 - q * .5) * born);
    drawHands(s, f, dt);
    if (f.st.bank) {                                                  // coins drop into the bank as it fills, and it swells a little with what is in it
      if (f.bank > (a.had || 0) && a.had !== undefined && !calm && fx.length < 150) { const o = goldCoin(), h = 2.6; scene.add(o); a.gulp = 1; fx.push({ obj: o, t: 0, life: .5, run: k => { o.position.set(x - .15, .9 + h * (1 - k * k), z - .1); o.rotation.set(1.2, k * 9, 0); o.scale.setScalar(.2 * Math.min(1, (1 - k) * 6 + .01)); } }); } a.had = f.bank; a.gulp = Math.max(0, (a.gulp || 0) - dt * 1.6);
      const v = calm ? 0 : Math.min(1, f.bank / f.st.bank) * .07 + (a.gulp > 0 && a.gulp < .6 ? Math.sin(a.gulp / .6 * Math.PI) * .07 : 0); u.plot.scale.multiplyScalar(1 + v);
    }
    if (f.tiers[0] === 5 && !calm && playing && fx.length < 120 && Math.random() < dt * 2.4) { const w = Math.random() * 6.283; sparkles(x - .1 + Math.cos(w) * .5, z - .3 + Math.sin(w) * .35, 1); }
    blob(x - .1, z - .15, 0, .98, .82, .3); if (f.st.bank && f.bank >= f.st.bank) { const o = actor('full' + f.id, 'fullbank', () => model('fullbank', () => { const g = new T.Group(); mesh(disc, 0xffc12e, .34, .1, .34, 0, 0, 0, g); mesh(disc, 0xffe678, .23, .12, .23, 0, 0, 0, g).userData.flat = true; return g; })).obj; o.position.set(x - .15, 2.5 + (calm ? 0 : Math.sin(seen * 4) * .1), z); o.rotation.set(1.1, 0, calm ? 0 : Math.sin(seen * 3) * .3); }
  }
  // ---------- what works on the farms: ducks, and the tractors ----------
  const farmPart = (kind, name, make, edge) => model(kind + name, () => make());
  function duckModel() { const g = new T.Group(), b = new T.Group(), P = (n, x, y, z, to) => { const o = farmPart('troop-duck-', n, () => FarmArt.duckPart(n)); o.position.set(x, y, z); to.add(o); return o; }; g.add(b); P('body', 0, .27, 0, b); const head = P('head', 0, .36, .19, b), wings = [-1, 1].map(e => P('wing', e * .19, .31, -.02, b)), feet = [-1, 1].map(e => P('foot', e * .09, .02, 0, g)); g.userData = { b, head, wings, feet }; return g; }
  function rigModel(n) {
    const g = new T.Group(), b = new T.Group(), Q = FarmArt.RIGS[n], P = (k, at, to) => { const o = farmPart('troop-rig' + n + '-', k, () => FarmArt.rigPart(k, n)); o.position.set(...at); to.add(o); return o; }; g.add(b); P('hull', [0, 0, 0], b); const driver = P('driver', Q.seat, b), reel = P('reel', [0, Q.reel[0] + .1, Q.reel[1]], g), wheels = [];
    for (const k of ['big', 'small']) for (const e of [-1, 1]) wheels.push([P(k, [e * Q[k][2], Q[k][0], Q[k][1]], g), Q[k][0]]); g.userData = { b, driver, reel, wheels, Q }; return g;
  }
  function drawHands(s, f, dt) {
    const move = Math.min(1, dt * 12);
    for (const u of f.ducks) {                                        // they waddle, flap when they have got one, and peck about when there is nothing to do
      const a = actor(u.id, 'duck', duckModel), X = wx(s, u.x), Z = wz(u.z), o = a.obj, U = o.userData; if (a.px === undefined) { a.px = X; a.pz = Z; a.face = 0; a.step = u.id; a.go = 0; a.born = 1; }
      const dx = (X - a.px) * move, dz = (Z - a.pz) * move, went = Math.hypot(dx, dz), runs = went > dt * .4; a.px += dx; a.pz += dz; a.step += went * 9; a.go += ((runs ? 1 : 0) - a.go) * Math.min(1, dt * 9); if (runs) a.face += angle(a.face, Math.atan2(dx, dz)) * Math.min(1, dt * 9);
      a.flap = Math.max(0, (a.flap || 0) - dt * 1.7); a.born = Math.max(0, a.born - dt * 2); const w = calm ? 0 : Math.sin(a.step) * a.go, idle = calm ? 0 : Math.max(0, Math.sin(seen * 1.3 + u.id * 2)) * (1 - a.go), peck = idle > .8 ? Math.abs(Math.sin(seen * 9)) * .9 : 0, up = calm ? 0 : Math.sin(a.flap * Math.PI) * .4;
      U.b.rotation.set(peck * .25 - a.go * .08, 0, w * .2); U.b.position.y = Math.abs(w) * .035; U.head.rotation.set(peck * .9 - a.go * .1, calm ? 0 : Math.sin(seen * .9 + u.id) * .4 * (1 - a.go), -w * .15); U.head.position.z = .19 + (calm ? 0 : Math.abs(Math.sin(a.step)) * .05 * a.go);
      U.wings.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * (a.flap ? .3 + Math.abs(Math.sin(a.flap * 22)) * 1.2 : a.go * .12); }); U.feet.forEach((q, i) => { const k = (i ? 1 : -1) * Math.sin(a.step) * a.go; q.position.set((i ? 1 : -1) * .09, .02 + Math.max(0, k) * .08, k * .11); q.rotation.x = k > 0 ? k * .6 : 0; });
      o.position.set(a.px, up, a.pz); o.rotation.y = a.face; o.scale.setScalar(1.36 * (1 - a.born * a.born)); blob(a.px, a.pz, a.face, .2, .26, .06 + up);
    }
    const u = f.rig; if (!u || !f.st.mow || !u.x) return;
    const n = Math.min(2, f.tiers[2] - 3), a = actor(u.id, 'rig' + n, () => rigModel(n)), o = a.obj, U = o.userData, Q = U.Q, X = wx(s, u.x), Z = wz(u.z);
    if (a.px === undefined) { a.px = X; a.pz = Z; a.dist = 0; a.turnR = 0; a.go = 0; a.puff = 0; } if (a.n !== n) { a.n = n; a.up = 1; if (playing) { puffs(X, Z, 9, .9, 0xf3ead2, .2, .5); ring(X, Z, 1.6, n === 2 ? 0xffd84a : 0xffffff, .4); } }
    const dx = (X - a.px) * move, dz = (Z - a.pz) * move, went = Math.hypot(dx, dz); a.px += dx; a.pz += dz; a.dist += went; a.go += ((went > dt * .25 ? 1 : 0) - a.go) * Math.min(1, dt * 6);
    const p = S.pathAt(game.map, u.d), q = S.pathAt(game.map, Math.max(0, Math.min(game.map.track.length, u.d + u.way * .5))), to = Math.atan2(wx(s, q[0]) - wx(s, p[0]), wz(q[1]) - wz(p[1])); a.turn = a.turn === undefined ? to : a.turn + angle(a.turn, to) * Math.min(1, dt * 5);
    a.up = Math.max(0, (a.up || 0) - dt * 1.8); a.cut = Math.max(0, (a.cut || 0) - dt * 2.5); a.turnR += dt * (calm ? 0 : 2 + a.go * 5 + a.cut * 14); const shakeIt = calm ? 0 : Math.sin(seen * 31 + u.id) * (.008 + a.cut * .02), roll = calm ? 0 : Math.sin(a.dist * 6) * .025 * a.go, pop = calm ? 0 : Math.sin(a.up * Math.PI * 3) * a.up, k = Q.size;
    U.b.position.y = shakeIt + Math.abs(roll) * .5; U.b.rotation.set(-a.cut * .05 + roll * .6, 0, roll); U.reel.rotation.x = a.turnR; for (const [w, rr] of U.wheels) w.rotation.x = a.dist / k / rr;
    U.driver.rotation.set(roll * 2, calm ? 0 : Math.sin(seen * 1.1 + u.id) * .35, -roll * 3); U.driver.position.y = Q.seat[1] + (calm ? 0 : Math.abs(Math.sin(a.dist * 6)) * .04 * a.go + a.cut * Math.abs(Math.sin(seen * 14)) * .05);
    o.position.set(a.px, 0, a.pz); o.rotation.set(0, a.turn, 0); o.scale.set(k * (1 + pop * .16), k * (1 - pop * .2), k * (1 + pop * .16)); blob(a.px, a.pz, a.turn, .55 * k, .85 * k, .16);
    if (calm || !playing || fx.length > 130) return; a.puff += dt * (.6 + a.go + a.cut * 1.5); const S1 = Math.sin(a.turn), C1 = Math.cos(a.turn);
    if (a.puff > .3) { a.puff = 0; const [x, y, z] = Q.pipe; puffs(a.px + (x * C1 + z * S1) * k, a.pz + (z * C1 - x * S1) * k, 1, .08, a.cut ? 0x8a8494 : 0xe8edf4, y * k, .8); if (a.go > .5) puffs(a.px - S1 * .7 * k, a.pz - C1 * .7 * k, 1, .16, 0xe6d6b4, .08, .5); }
    if (a.cut > .3 && Math.random() < dt * 26) straws(a.px + S1 * Q.reel[1] * k, a.pz + C1 * Q.reel[1] * k, 1, S1, C1);
  }
  // bits of straw thrown up and back by the blades
  function straws(x, z, n, dx, dz) { for (let i = 0; i < n && fx.length < 160; i++) { const o = bit(box, dustMat(i % 3 ? 0xffd84a : 0x9be04a)), a = Math.random() * 6.283, v = .3 + Math.random() * .5; scene.add(o); fx.push({ obj: o, t: 0, life: .65, run: k => { o.position.set(x + Math.cos(a) * v * k - dx * k * .5, .25 + Math.sin(k * Math.PI) * (.7 + v), z + Math.sin(a) * v * k - dz * k * .5); o.rotation.set(k * 11, a, k * 8); const q = 1 - k * k; o.scale.set(.05 * q + .001, .05 * q + .001, .26 * q + .001); } }); } }
  // a coin flips up out of a picked lily; in a long streak it flies higher and there is more of it
  function flip(x, z, n) { if (calm) return; for (let i = 0; i < n && fx.length < 170; i++) { const o = goldCoin(), w = (Math.random() - .5) * (.3 + n * .3), h = 1.1 + n * .25 + Math.random() * .3; scene.add(o); fx.push({ obj: o, t: 0, life: .55 + i * .06, run: k => { o.position.set(x + w * k, .3 + Math.sin(k * 2.3) * h, z - k * .5); o.rotation.set(1.2 + k * 13, 0, w); o.scale.setScalar(.17 * (k < .75 ? 1 : (1 - k) * 4) + .001); } }); } }
  const RAINBOW = [0xff5a48, 0xffa62c, 0xffe04a, 0x5fd63c, 0x3cb8ff, 0xc070ff];
  // while the Golden touch lasts every small bug is a bug of gold
  function drawGold(b, s, ahead) {
    const h = actors.get(b.id); h.obj.visible = false; h.snail = 1; h.hit = Math.max(0, (h.hit || 0) - .12); const d = b.d + b.v * ahead * (b.turn > 0 ? -1 : 1), q = S.pathAt(game.map, d), to = S.pathAt(game.map, d + .15), x = wx(s, q[0]), z = wz(q[1]), i = calm ? 0 : Math.floor(d * 5) & 1, a = actor('gold' + b.id, 'goldbug' + i, () => model('goldbug' + i, () => FarmArt.goldBug3(i))), o = a.obj;
    if (!a.k) burst(x, .5, z, .6, .14, [0xffd84a, 0xffffff]); a.k = Math.min(1, (a.k || 0) + .08); const k = Math.min(1, d / .7) * (calm ? 1 : 1 + Math.sin(a.k * Math.PI) * .4); o.position.set(x, calm ? 0 : Math.abs(Math.sin(d * 9.4)) * .05, z); o.rotation.set(0, d + .15 < game.map.track.length ? Math.atan2(wx(s, to[0]) - x, wz(to[1]) - z) : 0, h.hit * .2); o.scale.setScalar(Math.max(.01, k * (1 + h.hit * .2))); blob(x, z, 0, .3, .32, .2); if (!calm && Math.random() < .006) sparkles(x, z, 1);
  }
  // what I have reached for but the match has not given me yet (online that takes a moment), and when
  const grabbed = new Map();
  /* Picking lilies up: moving the mouse over them is enough, as in Battles 2; on a touch screen tap them or swipe across. */
  function sweep(e, reach) {
    const p = toField(e); if (!p || !game.sides[ME].lilies.length) return 0; const ids = game.sides[ME].lilies.filter(q => q.life - q.t > .3 && !(seen - grabbed.get(q.id) < 1.5) && Math.hypot(q.x - p.x, q.z - p.z - .15) < reach).map(q => q.id).slice(0, 50);
    if (!ids.length || !order({ do: 'grab', ids })) return 0; if (online) for (const id of ids) grabbed.set(id, seen); if (grabbed.size > 200) grabbed.clear(); picked += ids.length; return ids.length;
  }
  let picked = 0, told = 0;
  // money floating up from where it was made
  const labels = {}, labelGeo = new T.PlaneGeometry(1, 1), label = (t, c1) => labels[t] || (labels[t] = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d'); g.font = '58px Lilita, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#1b2016'; g.strokeText(t, 128, 42); g.fillStyle = c1 || '#ffe14d'; g.fillText(t, 128, 42); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return x; })());
  // how many eggs went, over the nest; bits of shell fly
  const eggs = [0, 0];
  function lost(s) {
    const n = eggs[s] - game.sides[s].lives, x = wx(s, game.map.nest[0]), z = wz(game.map.nest[1]); eggs[s] = game.sides[s].lives; if (n <= 0) return;
    for (let i = 0; i < 6 && !calm && fx.length < 150; i++) { const o = bit(chip, dustMat(i % 2 ? 0xfffbe6 : 0xe8dcb8)), a = i * 1.05 + Math.random(), v = .8 + Math.random() * .5; scene.add(o); fx.push({ obj: o, t: 0, life: .5, run: k => { o.position.set(x + Math.cos(a) * v * k, .5 + Math.sin(k * Math.PI) * 1 - k * .3, z + Math.sin(a) * v * k); o.rotation.set(k * 9, a, k * 7); o.scale.setScalar(.01 + .2 * (1 - k * k)); } }); }
    const m = new T.MeshBasicMaterial({ map: label('-' + n, '#ff5a48'), transparent: true, depthTest: false }), o = new T.Mesh(labelGeo, m); o.renderOrder = 9; o.quaternion.copy(camera.quaternion); scene.add(o);
    fx.push({ obj: o, own: m, t: 0, life: .9, run: q => { const k = q < .15 ? .6 + q / .15 * .7 : 1.3 - Math.min(.3, (q - .15) * 2); o.scale.set(3 * k, .94 * k, 1); o.position.set(x, 1.1 + (calm ? .5 : 1 - (1 - q) * (1 - q)) * .8, z - .5); m.opacity = q < .7 ? 1 : (1 - q) / .3; } });
  }
  function money(x, z, n, big) {
    if (fx.length > 170) return; const m = new T.MeshBasicMaterial({ map: label('+$' + n.toLocaleString('en')), transparent: true, depthTest: false }), o = new T.Mesh(labelGeo, m), k = big ? 1.5 : 1; o.renderOrder = 9; o.quaternion.copy(camera.quaternion); o.scale.set(2 * k, .625 * k, 1); scene.add(o);
    fx.push({ obj: o, own: m, t: 0, life: big ? 1.5 : .9, run: q => { o.position.set(x, 1 + (calm ? .5 : 1 - (1 - q) * (1 - q)) * (big ? 1.5 : .9), z); m.opacity = q < .7 ? 1 : (1 - q) / .3; } });
  }
  /* He climbs off his pad when there is something to do, leans into every turn, and keeps his nose on the bug he shoots. */
  const angle = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const held3 = f => carried && carried.on && carried.id === f.id;
  const side1 = s => wx(s, 1) > wx(s, 0) ? 1 : -1;                    // one of the two fields is the other's mirror image
  // which colour the jet's shots and trails have
  const jetColor = t => { const L = JetArt.look(t); return L > 30 ? [0x4be8ff, 0x9a7aff, 0xff6ad8][L - 33] : L > 20 ? L === 25 ? 0x7ad0ff : 0xffb03a : L === 15 ? 0xff5a3a : 0xffe45c; };
  /* The jet: he follows his nose, leans into his turns and leaves two white lines in the air behind his wings. */
  function drawJet(a, s, f, dt, ahead) {
    const A = JetArt, u = a.obj.userData, L = A.look(f.tiers), kind = L / 10 | 0, top = Math.max(...f.tiers), X = wx(s, f.hx + (f.st.hover ? 0 : f.ux * f.st.flies * ahead)), Z = wz(f.hz + (f.st.hover ? 0 : f.uz * f.st.flies * ahead));
    { const o = actor('deck' + f.id, 'strip' + kind, () => model('runway' + kind, () => { const q = A.runway(kind); q.userData.edge = .045; return q; })).obj; o.position.set(wx(s, f.x), 0, wz(f.z)); blob(o.position.x, o.position.z, 0, .62, .9, .1); }
    if (a.px === undefined) { a.px = X; a.pz = Z; a.yaw = Math.atan2(f.ux * side1(s), f.uz); a.rate = 0; a.lift = 0; }
    const k = Math.min(1, dt * 16), was = a.yaw; a.px += (X - a.px) * k; a.pz += (Z - a.pz) * k; a.yaw += angle(a.yaw, Math.atan2(f.ux * side1(s), f.uz)) * Math.min(1, dt * 14); if (dt > 0) a.rate += (Math.max(-5, Math.min(5, angle(was, a.yaw) / dt)) - a.rate) * Math.min(1, dt * 9);
    a.lift += (1 - a.lift) * Math.min(1, dt * 1.8); a.kick = Math.max(0, a.kick - dt * 6); a.up = Math.max(0, (a.up || 0) - dt * 1.3); a.pick = Math.max(0, (a.pick || 0) - dt * 2.6); a.flash = Math.max(0, (a.flash || 0) - dt * 3);
    const bank = calm ? 0 : -a.rate * .2, h = .4 + a.lift * 1.55 + (calm ? 0 : Math.sin(seen * 2.2 + f.id) * .05 + Math.abs(a.rate) * .06), b = u.body; a.h = h; a.obj.position.set(a.px, 0, a.pz); b.position.set(0, h, 0);
    if (f.st.hover) return drawSaucer(a, s, f, dt, u, X, Z, kind, top);
    // a new upgrade is worth a full roll
    b.rotation.set(calm ? 0 : -(1 - a.lift) * .4 - a.kick * .03, a.yaw, bank + (calm ? 0 : a.up * a.up * 6.283)); b.scale.setScalar(u.big * (1 + Math.sin(a.pick * Math.PI) * .12) * (a.flash ? 1 - Math.sin(a.flash * Math.PI) * .8 : 1));
    u.pilot.rotation.y = calm ? 0 : Math.max(-.6, Math.min(.6, a.rate * .22)); u.pilot.rotation.z = -bank * .35;
    u.spin.forEach((q, i) => { q.rotation.y = seen * (i % 2 ? -26 : 26); }); if (!calm) u.turns.forEach(([q, v]) => { q.rotation.y = seen * v; }); u.fires.forEach((q, i) => q.scale.set(1, 1, calm ? 1 : (.8 + Math.sin(seen * 41 + i * 2) * .16 + Math.sin(seen * 23) * .1) * (1 + (f.st.flies > 6 ? .35 : 0))));
    blob(a.px + .25, a.pz + .3, a.yaw, .82 * u.big, .95 * u.big, h * .42);
    if (top > 3) { const o = actor('halo' + f.id, 'halo' + FrogArt.lead(f.tiers), () => lamp([0xc2500c, 0x6b4200, 0x6a2ad0][FrogArt.lead(f.tiers)], 1)).obj; o.position.set(a.px, h, a.pz); o.scale.setScalar((top - 3) * .3); }
    // the lines behind his wing tips
    if (!calm) { const w = [L > 10 && L < 15 ? 1.45 : 1.1][0] * u.big, c = Math.cos(a.yaw), n = Math.sin(a.yaw), tips = [-1, 1].map(e => [a.px - n * .45 + c * w * e * Math.cos(bank), h + w * e * Math.sin(bank) * .9, a.pz - c * .45 - n * w * e * Math.cos(bank)]); a.tr = (a.tr || 0) + dt; if (!a.tips) a.tips = tips; else if (a.tr > .045) { a.tr = 0; if (fx.length < 170 && Math.abs(a.rate) > (top > 2 ? .25 : 1.2)) tips.forEach((p, i) => trail(a.tips[i], p, top > 2 ? jetColor(f.tiers) : 0xffffff, top === 5 ? .2 : top > 2 ? .11 : .06, top === 5 ? .85 : .5)); a.tips = tips; } }
    // his wingmen: two small interceptors that hang behind his wing tips and turn a moment after him
    if (f.st.mates) for (const e of [-1, 1]) {
      const o = actor('wing' + f.id + e, 'wingman' + top, () => jetFrog([0, top === 5 ? 4 : 3, 0])), q = o.obj.userData, back = .95, wide = 1.12 * e, n = Math.sin(a.yaw), c = Math.cos(a.yaw), tx = a.px - n * back + c * wide, tz = a.pz - c * back - n * wide; if (o.px === undefined) { o.px = tx; o.pz = tz; o.yaw = a.yaw; } const g = Math.min(1, dt * 9); o.px += (tx - o.px) * g; o.pz += (tz - o.pz) * g; o.yaw += angle(o.yaw, a.yaw) * Math.min(1, dt * 8); a['m' + e] = [o.px, o.pz, o.yaw];
      o.obj.position.set(o.px, 0, o.pz); q.body.position.set(0, h - .25 + (calm ? 0 : Math.sin(seen * 3 + e) * .07), 0); q.body.rotation.set(0, o.yaw, bank * 1.1); q.body.scale.setScalar(.42); q.fires.forEach((w, i) => w.scale.set(1, 1, .9 + Math.sin(seen * 37 + i + e) * .2)); blob(o.px + .2, o.pz + .25, o.yaw, .42, .5, h * .4);
    }
    if (s === ME && f.id === selected || held3(f)) drawRun(a, s, f);
  }
  // the saucer: it leans the way it glides, its edge turns, and he always looks at you. Under it stands a cone of light while there is something to burn
  const coneGeo2 = new T.CylinderGeometry(.34, 1, 1, 30, 1, true).translate(0, .5, 0), coneMats = {}, coneMat = (c, o) => coneMats[c + o] || (coneMats[c + o] = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
  const coneOf = c => { const g = new T.Group(); for (const [k, q, o] of [[1, c, .3], [.6, c, .2]]) { const m = new T.Mesh(coneGeo2, coneMat(q, o)); m.scale.set(k, 1, k); m.renderOrder = 4; g.add(m); } const f = new T.Mesh(gyroGeo.low || (gyroGeo.low = new T.TorusGeometry(1, .05, 6, 44).rotateX(Math.PI / 2)), fireMat(c)); f.position.y = .1; f.renderOrder = 3; shine(f); g.add(f); const d = new T.Mesh(disc, coneMat(c, .28)); d.scale.set(1, .01, 1); d.position.y = .08; d.renderOrder = 2; g.add(d); return g; };
  function drawSaucer(a, s, f, dt, u, X, Z, kind, top) {
    const h = .5 + a.lift * 1.35 + (calm ? 0 : Math.sin(seen * 2.4 + f.id) * .08), b = u.body, r = f.st.beam.r + (f.st.range - 1.3) * .5, c = jetColor(f.tiers), vx = (X - a.px) * 1.1, vz = (Z - a.pz) * 1.1; a.h = h; a.yaw = 0;
    a.tx2 = (a.tx2 || 0) + (Math.max(-.4, Math.min(.4, vx)) - (a.tx2 || 0)) * Math.min(1, dt * 8); a.tz2 = (a.tz2 || 0) + (Math.max(-.4, Math.min(.4, vz)) - (a.tz2 || 0)) * Math.min(1, dt * 8);
    b.position.set(0, h, 0); b.rotation.set(calm ? 0 : a.tz2 + Math.sin(seen * 1.7) * .03, calm ? 0 : Math.sin(seen * .8 + f.id) * .14 + a.up * a.up * 6.283, calm ? 0 : -a.tx2 + Math.cos(seen * 1.9) * .03); b.scale.setScalar(u.big * (1 + Math.sin(a.pick * Math.PI) * .12) * (a.flash ? 1 - Math.sin(a.flash * Math.PI) * .8 : 1)); u.rim.rotation.y = calm ? 0 : seen * (1.6 + top * .3);
    a.beam = Math.max(0, Math.min(1, (a.beam || 0) + dt * (game.sides[s].bugs.some(q => Math.hypot(q.x - f.hx, q.z - f.hz) < r + .2) ? 6 : -5)));
    if (a.beam > .01) { const o = actor('light' + f.id, 'light' + c, () => coneOf(c)).obj, k = r * a.beam * (1 + (calm ? 0 : Math.sin(seen * 17) * .025)); o.position.set(a.px, .02, a.pz); o.scale.set(k, h - .2, k); if (!calm) { a.tr = (a.tr || 0) + dt; if (a.tr > .07 && fx.length < 160) { a.tr = 0; const w = Math.random() * 6.283, l = Math.sqrt(Math.random()) * r * .8, x = a.px + Math.cos(w) * l, z = a.pz + Math.sin(w) * l, q = bit(starGeo, starMat(Math.random() < .5 ? c : 0xffffff), 6); q.quaternion.copy(camera.quaternion); shine(q); scene.add(q); fx.push({ obj: q, t: 0, life: .55, run: k => { q.position.set(x + (a.px - x) * k * .7, .1 + k * (h - .3), z + (a.pz - z) * k * .7); q.scale.setScalar(.01 + .16 * (1 - k)); } }); } } }
    blob(a.px, a.pz + .1, 0, 1.0 * u.big, 1.0 * u.big, h * .3); if (top > 3) { const o = actor('halo' + f.id, 'haloU', () => lamp(0x6a2ad0, 1)).obj; o.position.set(a.px, h, a.pz); o.scale.setScalar((top - 3) * .4); }
    if (s === ME && f.id === selected || held3(f)) { const held = held3(f) && carried.to, q = held || f.park; if (q) { const o = actor('stay' + f.id, 'stay', finals.aim).obj; o.position.set(wx(s, q.x), .1, wz(q.z)); o.rotation.z = calm ? 0 : seen; o.scale.setScalar(r * 2.9); } }
  }
  function trail(p, q, color, wide, life) { const m = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }), o = new T.Mesh(box, m), from = new T.Vector3(...p), d = new T.Vector3(...q).sub(from), l = d.length(); if (l < .01 || l > 2) { m.dispose(); return; } o.position.copy(from).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d.normalize()); shine(o); scene.add(o); fx.push({ obj: o, own: m, t: 0, life, run: k => { o.scale.set(wide * (1 - k), .02, l * 1.15); m.opacity = .6 * (1 - k); } }); }
  // the line he attacks along: a row of arrows on the ground, while he is picked or being told
  const arrowGeo = new T.ShapeGeometry(new T.Shape([[0, .34], [.3, -.04], [.12, -.04], [.12, -.3], [-.12, -.3], [-.12, -.04], [-.3, -.04]].map(q => new T.Vector2(...q)))).rotateX(-Math.PI / 2).rotateY(Math.PI);
  function drawRun(a, s, f) {
    const held = held3(f) && carried.to, q = held ? lineOf(carried) : f.park || f.go; if (!q) return; const M = side1(s), X = wx(s, q.x), Z = wz(q.z), n = Math.atan2(q.ux * M, q.uz), fixed = held || f.park;
    for (let i = -3; i <= 3; i++) { const o = actor('run' + f.id + i, 'run' + !!fixed, () => { const m = new T.Mesh(arrowGeo, starMat(fixed ? 0xffd84a : 0xffffff)); m.renderOrder = 2; return m; }).obj, k = i + (calm ? 0 : (seen * 2.4) % 1) - .5; o.position.set(X + q.ux * M * k * .85, .09, Z + q.uz * k * .85); o.rotation.y = n; o.scale.setScalar((fixed ? 1.15 : .7) * Math.max(.01, Math.cos(k / 3.6 * 1.5))); }
  }
  // his run while it is being told: the line that was drawn, or, if he is only dragged or a place tapped, along the path there
  const lineOf = c => { const to = c.to, l = c.draw ? Math.hypot(to.x - c.from.x, to.z - c.from.z) : 0; if (l > .5) return { x: (to.x + c.from.x) / 2, z: (to.z + c.from.z) / 2, ux: (to.x - c.from.x) / l, uz: (to.z - c.from.z) / l }; const q = S.along(game.map, S.nearestD(game.map, to.x, to.z)); return { x: to.x, z: to.z, ux: q[0], uz: q[1] }; };
  function drawChopper(a, s, f, dt, ahead) {
    const A = ChopperArt, u = a.obj.userData, L = A.look(f.tiers), kind = L / 10 | 0, X = wx(s, f.hx), Z = wz(f.hz), home = !f.park && Math.hypot(f.hx - f.x, f.hz - f.z) < .05 && !game.sides[s].bugs.length;
    { const o = actor('deck' + f.id, 'deck' + kind, () => model('helipad' + kind, () => { const q = A.helipad(kind); q.userData.edge = .045; return q; })).obj; o.position.set(wx(s, f.x), 0, wz(f.z)); o.scale.setScalar(1.12); blob(o.position.x, o.position.z, 0, .9, .83, .1); }
    if (a.px === undefined) { a.px = X; a.pz = Z; a.vx = a.vz = a.lift = 0; a.yaw = s ? 2.6 : -2.6; }
    const k = Math.min(1, dt * 11), ox = a.px, oz = a.pz; a.px += (X - a.px) * k; a.pz += (Z - a.pz) * k; if (dt > 0) { a.vx += ((a.px - ox) / dt - a.vx) * Math.min(1, dt * 6); a.vz += ((a.pz - oz) / dt - a.vz) * Math.min(1, dt * 6); }
    a.lift += ((home ? 0 : 1) - a.lift) * Math.min(1, dt * 2.6); a.kick = Math.max(0, a.kick - dt * 6); a.born = Math.max(0, (a.born || 0) - dt * 2); a.up = Math.max(0, (a.up || 0) - dt * 2.4); a.pick = Math.max(0, (a.pick || 0) - dt * 2.6);
    const v = Math.hypot(a.vx, a.vz); a.aimT = Math.max(0, (a.aimT || 0) - dt); if (a.face !== undefined && a.aimT > 0) a.want = a.face; else if (v > .35) a.want = Math.atan2(a.vx, a.vz);
    if (a.want !== undefined) a.yaw += angle(a.yaw, a.want) * Math.min(1, dt * 7); a.rate = ((a.rate || 0) * .8 + (a.want === undefined ? 0 : angle(a.yaw, a.want)) * .2);
    // forwards and sideways speed, as he sees it: nose down when he hurries, over on his side when he slides
    const sn = Math.sin(a.yaw), cs = Math.cos(a.yaw), ahead2 = a.vx * sn + a.vz * cs, across = a.vx * cs - a.vz * sn, w = calm ? 0 : a.lift, bob = w * (Math.sin(seen * 2.6 + f.id) * .07 + Math.sin(seen * 1.7) * .03), pop = Math.sin(a.up * Math.PI * 3) * a.up * .2, h = .42 + a.lift * 1.25 + bob + (calm ? 0 : a.born * a.born * 2.4) + Math.sin(a.pick * Math.PI) * .25;
    a.h = h; a.obj.position.set(a.px, 0, a.pz); const b = u.body; b.position.set(0, h, 0); b.rotation.set(calm ? 0 : Math.max(-.3, Math.min(.42, ahead2 * .13)) - a.kick * .07, a.yaw, calm ? 0 : -Math.max(-.5, Math.min(.5, across * .15 + a.rate * .35))); b.scale.setScalar(u.big * (1 + pop));
    u.pilot.rotation.y = calm ? 0 : Math.max(-.7, Math.min(.7, a.rate * 1.2)) + Math.sin(seen * .9 + f.id) * .12; u.pilot.rotation.z = calm ? 0 : Math.sin(seen * 2.1) * .03;
    a.spin = (a.spin || 0) + dt * (calm ? 3 : 7 + 21 * a.lift); u.spin.forEach(([q, d, kind], i) => { q.rotation.y = a.spin * (i % 2 ? -1 : 1) * (kind ? 1.3 : 1); d.visible = a.lift > .3; });
    blob(a.px, a.pz, a.yaw, .5 * u.big * 1.3, .95 * u.big * 1.15, h * .5); const top = Math.max(...f.tiers); if (top > 3) { const o = actor('halo' + f.id, 'halo' + FrogArt.lead(f.tiers), () => lamp([0xc2500c, 0x6b4200, 0x6a2ad0][FrogArt.lead(f.tiers)], 1)).obj; o.position.set(a.px, h, a.pz); o.scale.setScalar((top - 3) * .3 * (1 + Math.sin(seen * 3 + f.id) * .12)); }
    if (f.rushT > 0) { const r = actor('rush' + f.id, 'rush', rushModel).obj; r.position.set(a.px, .07, a.pz); r.rotation.y = seen * 3; }
    if (L === 25 && !calm) { a.puff = (a.puff || 0) + dt; if (a.puff > .16 && fx.length < 120) { a.puff = 0; ring(a.px, a.pz, 1.5, 0xbfe6ff, .5); } }
    if (held3(f)) { if (!range.visible) showRange(flagAt.x, flagAt.z, f.st.range, false, 0xffe25a); range.position.set(flagAt.x, .06, flagAt.z); } else if (s === ME && f.id === selected && range.visible) range.position.set(a.px, .06, a.pz);
    if (s === ME && (f.park && (f.id === selected || sending) || held3(f))) { const held = held3(f); const o = actor('flag' + f.id, 'flag', () => { const q = new T.Group(); for (const r of [.55, .3]) { const m = new T.Mesh(ringGeo, starMat(0xffd84a)); m.scale.setScalar(r); q.add(m); } return q; }).obj; if (held) o.position.set(flagAt.x, .1, flagAt.z); else o.position.set(wx(s, f.park.x), .1, wz(f.park.z)); o.scale.setScalar(1 + (calm ? 0 : Math.sin(seen * 5) * .12)); }
    f.wing.forEach((q, i) => { const best = f.wing.length > 2, o = actor('wing' + f.id + '-' + i, 'wing' + best, () => { const m = model('wing' + best, () => { const m = A.wing(best); m.userData.edge = .04; return m; }), h = new T.Group(); h.add(m); return h; }), X = wx(s, q.x), Z = wz(q.z), k = Math.min(1, dt * 10); if (o.px === undefined) { o.px = a.px; o.pz = a.pz; o.yaw = 0; } const dx = (X - o.px) * k, dz = (Z - o.pz) * k; o.px += dx; o.pz += dz; if (dt > 0 && Math.hypot(dx, dz) > .4 * dt) o.yaw += angle(o.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
      o.h = 1.2 + (calm ? 0 : Math.sin(seen * 4 + i * 2) * .08); o.obj.position.set(o.px, o.h, o.pz); o.obj.rotation.set(calm ? 0 : .16, o.yaw, calm ? 0 : Math.sin(seen * 3 + i) * .1, 'YXZ'); o.obj.scale.setScalar(.95); blob(o.px, o.pz, o.yaw, .34, .22, .7); });
  }
  // a shot you can see: a bright streak in the air, from gun to bug
  const streakGeo = new T.BoxGeometry(1, 1, 1).translate(0, 0, .5);
  function tracer(from, to, color, thick, life, whole) { const d = to.clone().sub(from), l = d.length(), o = new T.Mesh(streakGeo, starMat(color)); o.renderOrder = 6; o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d.normalize()); shine(o); scene.add(o); fx.push({ obj: o, t: 0, life, run: k => { const a = whole ? 0 : k * .75, b = whole ? 1 : Math.min(1, k * 1.6 + .25); o.position.copy(from).addScaledVector(d, l * a); o.scale.set(thick * (whole ? 1 - k : 1), thick * (whole ? 1 - k : 1), Math.max(.01, l * (b - a))); } }); }
  // a bug as a snail: it stretches and pulls itself together again, and leaves the bug's own actor hidden until it is back
  function drawSnail(b, s, ahead) {
    const h = actors.get(b.id); h.obj.visible = false; h.snail = 1; h.hit = Math.max(0, (h.hit || 0) - .12);
    const v = b.turn > 0 ? -b.v : b.v, d = b.d + v * ahead, q = S.pathAt(game.map, d), to = S.pathAt(game.map, d + .15), x = wx(s, q[0]), z = wz(q[1]), i = b.id % 4, a = actor('snail' + b.id, 'snail' + i, () => model('snail' + i, () => { const g = WizardArt.snail(i); g.userData.edge = .045; return g; })), o = a.obj, w = calm ? 0 : Math.sin(d * 11), yaw = d + .15 < game.map.track.length ? Math.atan2(wx(s, to[0]) - x, wz(to[1]) - z) : 0;
    a.k = Math.min(1, (a.k || 0) + .07); const k = (calm ? 1 : 1 + Math.sin(a.k * Math.PI) * .45) * .92; o.position.set(x, 0, z); o.rotation.set(0, yaw + w * .06, h.hit * .18); o.scale.set(k * (1 + h.hit * .15), k * (1 - w * .06), k * (1 + w * .13)); blob(x, z, yaw, .24, .5, .3);
  }
  // how much of the boss is left, over its back
  const barMats = [0x1b2016, 0x5a1a1a, 0x7be03a, 0xffc12e, 0xff4b3a].map(color => new T.MeshBasicMaterial({ color, depthTest: false, transparent: true }));
  function lifeBar() { const g = new T.Group(); [[2.08, .34, 0], [1.9, .19, 1], [1.9, .19, 2]].forEach(([w, h, c], i) => { const m = new T.Mesh(labelGeo, barMats[c]); m.scale.set(w, h, 1); m.renderOrder = 7 + i; g.add(m); g.userData.fill = m; }); return g; }
  let seen = 0, shake = 0; const nests = [];
  function draw(dt, ahead) {
    seen += dt;
    blobs.count = 0; ambient(dt); for (const n of nests) blob(n.o.position.x, n.o.position.z, 0, 1.08, .8, .3);
    for (const a of actors.values()) a.seen = false;
    for (let s = 0; s < 2; s++) {
      const p = game.sides[s];
      for (const f of p.frogs) try {
        const n = f.level ? HeroArt.look(f.level) : 0, t = dressed(s, f.type), a = actor(f.id, 'frog-' + t + (f.level ? n : f.tiers.join('')), () => frogModel(t, f.tiers, n)), k = 1, run = f.level && p.hero.run;
        a.obj.position.set(wx(s, f.x), 0, wz(f.z)); a.obj.scale.setScalar(k); a.run = !!run;
        if (run && run.solo) { a.song = (a.song || 0) + dt; if (a.song > .16) { a.song = 0; finals.notes(wx(s, f.x), 1.1, wz(f.z), 1, 2); } }
        else if (run && run.mega) flyGiant(a, s, f, run, ahead);
        else if (run && run.dragon) { if (run.d > .4) drawDragon(s, f, run.d, dt, ahead, ''); if (run.two && run.d + S.APART < game.map.track.length + 3) drawDragon(s, f, run.d + S.APART, dt, ahead, 'b'); }
        else if (run) { runAlong(a, s, f, run, ahead);                      // a tail of golden fire behind him
          a.tail = (a.tail || 0) + dt; if (!calm && a.tail > .035 && fx.length < 190 && a.obj.visible) { a.tail = 0; const p = a.obj.position, X = p.x, Y = p.y + .35, Z = p.z, r = f.level >= 17 ? .62 : .46, o = bit(starGeo, starMat([0xff8a1f, 0xffc83a, 0xfff0a0][Math.floor(Math.random() * 3)]), 3); o.quaternion.copy(camera.quaternion); shine(o); scene.add(o); fx.push({ obj: o, t: 0, life: .5, run: k => { o.position.set(X, Y + k * .7, Z); o.scale.setScalar(.01 + r * (1 - k)); } }); } }
        if (f.level && n > 1) { const o = actor('halo' + f.id, 'haloH' + f.type + n, () => lamp(f.type === 'robo' ? n === 3 ? 0x0a5a8a : 0x8a2a10 : f.type === 'mort' ? n === 3 ? 0x0f7a4a : 0x2f6a12 : f.type === 'rocky' ? n === 3 ? 0x0a5a8a : 0x7a1250 : n === 3 ? 0x8a5a00 : 0x1c3f8a, 1)).obj; o.position.copy(a.obj.position); o.position.y += .45; o.scale.setScalar((n === 3 ? .5 : .3) * (1 + Math.sin(seen * 3) * .12)); }
        if (onWater(f.x, f.z)) { const o = actor('pad' + f.id, 'pad', padModel).obj; o.position.set(wx(s, f.x), 0, wz(f.z)); o.scale.setScalar(f.st.grows ? 1.6 : 1); }
        if (f.level >= S.TOP_LEVEL && !(run && (run.hit || run.mega))) circle(f, wx(s, f.x), wz(f.z), 1.75);
        if (!f.level) circle(f, f.st.flies && actors.get(f.id).px !== undefined ? actors.get(f.id).px : wx(s, f.x), f.st.flies && actors.get(f.id).pz !== undefined ? actors.get(f.id).pz : wz(f.z), f.st.grows ? 2.5 : f.st.flies ? 1.9 : 1.65);
        if (s === ME && selected && f.id !== selected) { const d = p.frogs.find(q => q.id === selected); if (d && d.st.fast && S.helped(d, f)) aided('aid' + f.id, wx(s, f.x), wz(f.z)); }
        if (f.st.grows) { drawFarm(a, s, f, dt); continue; }
        if (f.st.flies) { (f.st.jet ? drawJet : drawChopper)(a, s, f, dt, ahead); continue; }
        if (f.rushT > 0) { const r = actor('rush' + f.id, 'rush', rushModel).obj; r.position.set(wx(s, f.x), .07, wz(f.z)); r.rotation.y = seen * 3; r.scale.setScalar(1 + Math.sin(seen * 9) * .06); a.ember = (a.ember || Math.random() * .1) + dt; if (!calm && a.ember > .13 && fx.length < 110) { a.ember = 0; const an = Math.random() * 6.283, X = wx(s, f.x) + Math.cos(an) * .55, Z = wz(f.z) + Math.sin(an) * .55, o = glint(f.rush && f.rush.dmg ? 0xffe678 : 0xff9a3a)(); scene.add(o); fx.push({ obj: o, t: 0, life: .6, run: k => { o.position.set(X, .3 + k * 1.5, Z); o.scale.setScalar(.01 + .2 * Math.sin(k * Math.PI)); } }); } }
        // what a drummer does for the others: a note jumps off them now and then, and a ring shows who is in reach while he is picked
        if (f.aid || p.rollT > 0) { a.tune = (a.tune === undefined ? Math.random() * 3 : a.tune) + dt * (p.rollT > 0 ? 4 : 1); if (a.tune > 3.4) { a.tune = 0; if (!calm && p.bugs.length && fx.length < 90) finals.notes(a.px === undefined ? wx(s, f.x) : a.px, 1.1, a.pz === undefined ? wz(f.z) : a.pz, 1, .45); } }
        if (p.chillT > 0 && !calm && Math.random() < dt * 5 && fx.length < 160) puffs(wx(s, f.x), wz(f.z), 1, .6, 0xd8f6ff, 1, -.5);
        // the scorpion got him: stars go round over his head and he sways
        if (f.stun > 0) for (let i = 0; i < 3; i++) { const w = (calm ? 0 : seen * 4.5) + i * 2.094, o = actor('dizzy' + f.id + i, 'dizzy', () => { const m = new T.Mesh(labelGeo, dizzyMat || (dizzyMat = new T.MeshBasicMaterial({ map: nameTex('\u2605', '#ffd23a', 192), transparent: true, depthWrite: false }))); m.renderOrder = 5; return m; }).obj; bubbleAt(o, wx(s, f.x) + Math.cos(w) * .5, 1.55 + Math.sin(w) * .12, wz(f.z), .42, 0); }
        if (f.stun > 0 && a.jammed > seen && !calm && fx.length < 150 && Math.random() < dt * 7) { const X = wx(s, f.x), Z = wz(f.z), w = Math.random() * 6.283; finals.zigzag([new T.Vector3(X + Math.cos(w) * .5, .3, Z + Math.sin(w) * .4), new T.Vector3(X - Math.cos(w) * .35, 1.2, Z - Math.sin(w) * .3)], 0xffe04a, .05, .15); }
        if (f.st.hops) { drawNinja(a, s, f, dt); continue; }
        if (f.st.foam) { const o = actor('foam' + f.id, 'foam', () => { const m = new T.Mesh(labelGeo, foamMat || (foamMat = new T.MeshBasicMaterial({ map: BubbleArt.foam(), transparent: true, depthWrite: false, opacity: .8 }))); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m; }).obj; o.position.set(wx(s, f.x), .06, wz(f.z)); o.rotation.z = calm ? 0 : seen * .12; o.scale.setScalar(f.st.range * 2.28 * (1 + (calm ? 0 : Math.sin(seen * 2 + f.id) * .015))); }
        a.kick = Math.max(0, a.kick - dt * 4); a.rush = f.rushT > 0;
        const top = Math.max(...f.tiers); if (top > 3) { const o = actor('halo' + f.id, 'halo' + FrogArt.lead(f.tiers), () => lamp([0xc2500c, 0x6b4200, 0x6a2ad0][FrogArt.lead(f.tiers)], 1)).obj; o.position.set(wx(s, f.x), .45, wz(f.z)); o.scale.setScalar((top - 3) * .27 * (1 + Math.sin(seen * 3 + f.id) * .12)); }
        // between licks it keeps its eyes on the nearest bug
        if (!a.kick && !run) { let near = f.st.range * 1.5, q = null; for (const b of p.bugs) { const l = Math.hypot(b.x - f.x, b.z - f.z); if (l < near && b.d > .5) { near = l; q = b; } } a.rest = q ? 0 : (a.rest || 0) + dt; if (q) a.face = Math.atan2(wx(s, q.x) - wx(s, f.x), q.z - f.z); else if (a.rest > 1.4) a.face = (f.id % 5 - 2) * .16; }   // nothing to do: he turns back to us
        const u = a.obj.userData, b = u.body; if (u.staff) { moveNecro(a, u, dt, seen); if (f.army) { drawArmy(s, f, dt, ahead); if (n > 1 && !calm) { a.soot = (a.soot || 0) + dt; if (a.soot > (n === 3 ? .13 : .24) && fx.length < 110) { a.soot = 0; const w = Math.random() * 6.283; wisp(wx(s, f.x) + Math.cos(w) * .6, .1, wz(f.z) + Math.sin(w) * .5, .3, .8); } } } } else if (u.arms) moveRobot(a, u, dt, seen, run && run.mega ? 3 : f.form); else if (u.guitar) moveRocky(a, u, dt, seen); else if (u.sword) moveHero(a, u, dt, seen); else if (u.wands) { moveWizard(a, u, dt, seen); if (f.st.drake) drawDrake(a, s, f, dt); } else if (u.tash) { moveGeneral(a, u, dt, seen, f, p.bugs.length > 0); drawTroops(s, f, dt, ahead); } else if (u.gear) { moveSabo(a, u, dt, seen); if (u.way === 1 && u.top > 2 && !calm && !(f.stun > 0) && fx.length < 120 && Math.random() < dt * (u.top - 1)) { const y = u.top === 5 ? 1.35 : 1.25, x0 = a.obj.position.x - Math.sin(a.turn || 0) * .5, z0 = a.obj.position.z - Math.cos(a.turn || 0) * .5, w = Math.random() * 6.283; finals.zigzag([new T.Vector3(x0, y, z0), new T.Vector3(x0 + Math.cos(w) * .5, y + .1 + Math.random() * .4, z0 + Math.sin(w) * .4)], u.top === 5 ? 0x5fe6ff : 0xffe04a, .045, .14); } } else if (u.sticks) { a.roll = p.rollT > 0; moveDrum(a, u, dt, seen, f, p.bugs.length > 0); } else if (u.head) moveFrog(a, u, dt, seen); else b.scale.set(1 + a.kick * .2, 1 - a.kick * .2, 1 + a.kick * .2);
        a.turn = a.turn === undefined ? a.face || 0 : a.turn + Math.atan2(Math.sin((a.face || 0) - a.turn), Math.cos((a.face || 0) - a.turn)) * Math.min(1, dt * (a.kick ? u.breath ? 11 : 30 : run ? 20 : 6)); b.rotation.y = a.turn + (u.twist || 0);
        if (a.blow > .06 && u.breath) finals.stream(actor('stream' + f.id, 'stream', finals.streamMake).obj, a.obj.position.x, .85 * u.big / FROG_SIZE, a.obj.position.z, a.turn, a.reach || 3, a.blow, seen);
        blob(a.obj.position.x, a.obj.position.z, a.turn, .56, .54, .5 + a.obj.position.y);
      } catch (e) { slip(e); }
      for (const q of p.lilies) {
        const mine = s === ME, age = q.life - q.t, k = Math.min(1, age / .5), kind = q.crate ? 'crate' : q.bursts ? 'bowlily' : 'lily', a = actor(q.id, kind, () => model(kind, () => { const o = q.bursts ? FarmArt.bowLily() : FarmArt.lily(q.crate); o.userData.edge = .045; return o; })), x = wx(s, q.fx + (q.x - q.fx) * k), z = wz(q.fz + (q.z - q.fz) * k), t = grabbed.get(q.id);
        if (q.sky === 2 && age < .7) {                                // the golden rain: each one comes down spinning and splashes
          const j = age / .7, o = a.obj; o.visible = age > 0; if (age <= 0) continue; o.position.set(x, calm ? 0 : 7 * (1 - j * j), z); o.rotation.set(0, calm ? 0 : j * 9, 0); o.scale.setScalar(.8); blob(x, z, 0, .3 * j, .26 * j, .1); if (j > .8 && !a.fell) { a.fell = 1; if (fx.length < 170) { ring(x, z, .8, 0xffd84a, .3); sparkles(x, z, 2); } } continue;
        }
        if (q.sky === 1 && age < 1.1 && !(mine && t && seen - t < 1.5)) { const j = age / 1.1, y = 5.5 * (1 - j) * (1 - j * .3), c = actor('chute' + q.id, 'chute', () => model('chute', () => { const o = ChopperArt.parachute(); o.userData.edge = .04; return o; })).obj; a.obj.visible = true; a.obj.scale.setScalar(1.15); a.obj.position.set(x, y, z); a.obj.rotation.z = c.rotation.z = calm ? 0 : Math.sin(age * 7) * .16; c.position.set(x, y + .2, z); blob(x, z, 0, .4, .36, .1); continue; } a.obj.rotation.z = 0;
        // thrown out of the farm, then it bobs; it blinks faster and faster before it wilts
        const pulse = calm || q.t > 4 ? 1 : 1 - .3 * Math.max(0, Math.sin(q.t * (q.t < 2 ? 22 : 12))), land = calm || k < 1 ? 0 : Math.max(0, 1 - (age - .5) * 4) * Math.sin(age * 22) * .2;
        a.obj.visible = !(mine && t && seen - t < 1.5); const big = q.seed ? .82 : 1; if (q.bursts && !calm && a.obj.visible && fx.length < 130 && Math.random() < dt * 1.6) sparkles(x, z, 1); a.obj.position.set(x, Math.sin(k * Math.PI) * 1.3 + (calm ? 0 : Math.max(0, Math.sin(seen * 3 + q.id)) * .05), z); a.obj.rotation.y = calm ? .3 : Math.sin(seen * 1.4 + q.id) * .35; a.obj.scale.set((1 + land) * big * pulse * (.35 + k * .65), (1 - land) * big * pulse * (.35 + k * .65), (1 + land) * big * pulse * (.35 + k * .65)); if (a.obj.visible) blob(x, z, 0, .34 * pulse, .3 * pulse, .1 + a.obj.position.y);
      }
      for (const b of p.bugs) try {
        const ant = isAnt(b.type), boss = isBoss(b.type), king = b.type === 'king', skin = king ? b.king || 0 : 0, flies = b.type === 'wasp', moth = king && S.KINGS[skin].does === 'dust', big = king ? 2.7 : boss ? 2.1 : 1, n = ant ? lookOf(b) : 0, was = actors.get(b.id), old = was ? was.look : n, a = actor(b.id, 'bug-' + b.type + n + (king ? 'k' + skin : ''), () => bugModel(b.type, n, true, skin)), v = b.turn > 0 ? -b.v : b.v; a.look = n; a.skin = skin;
        if (b.hex > 0 && !boss) { drawSnail(b, s, ahead); continue; } if (p.gold.t > 0 && p.gold.left > 0 && !boss && b.type !== 'trojan') { drawGold(b, s, ahead); continue; } if (a.snail) { a.snail = 0; a.obj.visible = true; puffs(wx(s, b.x), wz(b.z), 4, .5, 0xe6d4ff, .5, .5); }
        const d = b.d + v * ahead, q = S.pathAt(game.map, d), to = S.pathAt(game.map, d + .15), x = wx(s, q[0]), z = wz(q[1]);
        if (boss && !was) { snd('boss', s, x); if (s === ME && playing) { shake = Math.max(shake, .8); hint(king ? `${b.sent ? $('foeName').textContent + ' sent a boss' : 'Boss'}! ${S.KINGS[skin].name}: ${S.KINGS[skin].info}` : b.sent ? `${$('foeName').textContent} sent a Beetle!` : 'A Beetle! Set some frogs to Strong', 3.5); } }
        if (king && !was) { light(s, BossArt.KINGS[skin][2], .22, .8); for (const [r, l] of [[3.2, .55], [2.2, .45], [1.3, .35]]) ring(x, z, r, BossArt.KINGS[skin][2], l); cracks(x, z, 2.2, BossArt.KINGS[skin][1]); puffs(x, z, 12, 1.8, 0xf3ead2, .2, .5); }
        if (flies && !was && seen - (buzzed[s] || 0) > 1.6) { buzzed[s] = seen; snd('buzz', s, x); }
        if (flies && n > old && b.d > .3) { snd('angry', s, x); burst(x, 1.3, z, .75, .18, [0xd8101c, 0xffb02e, 0xffffff]); for (let i = 0; i < 4 && !calm && fx.length < 150; i++) puffs(x, z, 1, .5, 0xffffff, 1.3, .5); }
        if (n < old || boss && n > old) { shed(x, z, old, boss, king && BossArt.KINGS[skin]); snd('crack', s, x); if (boss) { puffs(x, z, 6, 1, 0xf3ead2, .15); ring(x, z, 1.5, 0xffffff, .25); } }
        if (ant) { const u = a.obj.userData; u.walk(moth && !calm ? Math.floor(seen * 13) % AntArt.FRAMES : flies ? calm || b.daze > 0 ? 1 : Math.floor(seen * 32 + b.id * 3) % AntArt.FRAMES : Math.floor(d * (boss ? 1.05 : 1.5) * AntArt.FRAMES) % AntArt.FRAMES); a.calm = Math.max(0, (a.calm || 0) - dt); if (a.hit > .75 && !a.calm) a.calm = .35; u.flash(a.calm > .27); }
        a.hit = Math.max(0, (a.hit || 0) - dt * 7); { const k = Math.max(.05, Math.min(1, d / .7)); const h = a.hit / big / big; a.obj.scale.set((1 + h * .22) * k, (1 - h * .25) * k, (1 + h * .16) * k); }   // grows as it crawls out
        if (b.sent && b.v > b.speed * 1.2 && Math.random() < dt * 9 && fx.length < 150) puffs(x, z, 1, .3, 0xe8dcc0, .12);
        a.obj.position.set(x, flies ? calm ? .5 : .5 + Math.sin(seen * 5 + b.id * 1.7) * .1 : Math.abs(Math.sin(d * 9.42)) * .045, z); if (flies && !calm) a.obj.position.x += Math.sin(seen * 3.3 + b.id * 2.4) * .12;
        if (d + .15 < game.map.track.length && d > 0) {
          // waddles as it walks; a hit knocks it back and makes it rear up
          // lost in smoke: it turns round on the spot, and back when it has found its way
          a.lost = Math.max(0, Math.min(1, (a.lost || 0) + dt * (b.turn > 0 ? 6 : -6))); const yaw = Math.atan2(wx(s, to[0]) - x, wz(to[1]) - z) + a.lost * Math.PI, j = calm ? 0 : a.hit / big / big; a.obj.rotation.set(flies ? .16 - j * .5 : -j * .4, yaw + (calm ? 0 : Math.sin(d * 9.42) * .06), calm ? 0 : Math.sin(d * 9.42) * .08, 'YXZ');
          a.obj.position.x -= Math.sin(yaw) * j * .13; a.obj.position.z -= Math.cos(yaw) * j * .13; a.obj.position.y += j * .06;
        }
        // poisoned: it walks in a sickly cloud, and drips; asleep: it stands with a Z over it
        if (b.pois) {
          const kind = poisKind(b.pois), w = calm ? 0 : seen * 3 + b.id, o = actor('ill' + b.id, 'ill' + kind, () => { const m = new T.Mesh(labelGeo, poisMats[kind] || (poisMats[kind] = new T.MeshBasicMaterial({ map: DartArt.cloud(kind), transparent: true, depthWrite: false, opacity: .6 }))); m.renderOrder = 3; return m; }).obj;
          bubbleAt(o, x, .5 * big + a.obj.position.y, z, 1.5 * (boss ? 1.7 : 1) * (.6 + .4 * Math.min(1, b.pois.left * 2)), Math.sin(w) * .06); o.rotateZ(Math.sin(w * .6) * .14);
          if (!calm && Math.random() < dt * 1.6 && fx.length < 110) { const g = bit(ball, dustMat(POIS[kind])); scene.add(g); const X = x + (Math.random() - .5) * .7; fx.push({ obj: g, t: 0, life: .7, run: k => { g.position.set(X, .5 + k * 1.1, z); g.scale.setScalar(.01 + .1 * Math.sin(k * Math.PI)); } }); }
        }
        if (b.daze > 0 && b.dance) { const i = b.id % 4, w = calm ? .3 : (seen * 1.3 + b.id * .37) % 1; bubbleAt(actor('zed' + b.id, 'note' + i, () => { const m = new T.Mesh(labelGeo, noteMats[i] || (noteMats[i] = new T.MeshBasicMaterial({ map: finals.noteTex(i), transparent: true, depthWrite: false }))); m.renderOrder = 5; return m; }).obj, x + Math.sin(w * 6) * .15, 1 + w * .6, z, .62 * (.7 + w * .4), 0); if (!calm) { a.obj.rotation.z += Math.sin(seen * 13 + b.id) * .34; a.obj.rotation.y += Math.sin(seen * 6.5 + b.id) * .5; a.obj.position.y += Math.abs(Math.sin(seen * 13 + b.id)) * .26; } }
        else if (b.daze > 0 && !p.shots.some(q => q.kind === 'cuts' || q.kind === 'stop')) { const o = actor('zed' + b.id, 'zed', () => { const m = new T.Mesh(labelGeo, zedMat || (zedMat = new T.MeshBasicMaterial({ map: nameTex('Z', '#5a78ff', 192), transparent: true, depthWrite: false }))); m.renderOrder = 5; return m; }).obj, w = calm ? 0 : (seen * 1.4 + b.id * .37) % 1; bubbleAt(o, x + .35 + w * .2, 1 + w * .5, z, .75 * (.7 + w * .4), 0); }
        if (king) { const o = actor('life' + b.id, 'kinglife', lifeBar).obj, k = Math.max(0, b.hp / b.full); bubbleAt(o, x, 2.9, z, 1, 0); o.userData.fill.scale.x = 1.9 * k + .001; o.userData.fill.position.x = -.95 * (1 - k); o.userData.fill.material = k > .5 ? barMats[2] : k > .2 ? barMats[3] : barMats[4]; }
        if (king) {
          // winding up: he rears and shakes. Then what each of them does: rolled up in a ball, under the ground, or nowhere to be seen
          a.obj.visible = true; if (moth) a.obj.position.y += .4 + (calm ? 0 : Math.sin(seen * 3) * .12);
          if (b.tell > 0 && !calm) { const k = 1 - b.tell / .9; a.obj.rotation.x -= Math.sin(k * 2.2) * .42; a.obj.rotation.z += Math.sin(seen * 46) * .05; a.obj.position.y += Math.sin(k * 2.2) * .35; }
          if (b.rush > 0) { const o = actor('ball' + b.id, 'boulder', () => model('boulder', BossArt.boulder)).obj; a.obj.visible = false; o.position.set(x, 1.05, z); o.rotation.set(d * 1.6, Math.atan2(wx(s, to[0]) - x, wz(to[1]) - z), 0, 'YXZ'); o.scale.setScalar(1.15); if (!calm && Math.random() < dt * 26 && fx.length < 170) puffs(x, z, 1, .7, 0xf3ead2, .15, .4); }
          if (b.under > 0) { const k = Math.min(1, (1.2 - b.under) * 5, b.under * 5); a.obj.position.y -= k * 2.2; a.obj.visible = k < .95; if (Math.random() < dt * 34 && fx.length < 190) puffs(x, z, 1, .55, Math.random() < .5 ? 0x8a5a34 : 0x6a4426, .25, .5); }
          if (b.gone > 0) { a.obj.visible = false; if (Math.random() < dt * 12 && fx.length < 150) puffs(x, z, 1, .8, 0xa8ffe0, .7, .5); }
          if (!calm && b.hp < b.full / 2 && !(b.gone > 0) && Math.random() < dt * 4 && fx.length < 130) puffs(x, z, 1, .5, 0xff4a3a, 1.6, .7);
        }
        if (b.guard > 0) { const o = actor('guard' + b.id, 'kingguard', () => { const m = new T.Mesh(ball, new T.MeshBasicMaterial({ color: 0xcfe2ff, transparent: true, opacity: .34, depthWrite: false })); m.renderOrder = 4; return m; }).obj, k = Math.min(1, (2.4 - b.guard) * 6, b.guard * 6); o.position.set(x, .7, z); o.scale.setScalar(1.75 * k + .01); }
        if (b.type === 'trojan') { const u = a.obj.userData; u.wheels.forEach(w => { w.rotation.x = d / .2; }); a.obj.position.y = calm ? 0 : Math.abs(Math.sin(d * 5)) * .03; a.obj.rotation.z = calm ? 0 : Math.sin(d * 5) * .035; u.hatch.rotation.x = calm ? 0 : -Math.max(0, Math.sin(seen * 2.3 + b.id) - .55) * 1.1; blob(x, z, a.obj.rotation.y, .62, .72, .1); if (!calm && Math.random() < dt * 7 && fx.length < 150) puffs(x, z, 1, .5, 0xe8d2a8, .08, .2); }
        // caught: it lifts off the ground and tumbles slowly inside its bubble
        a.air = Math.max(0, Math.min(1, (a.air || 0) + dt * (b.trap > 0 ? 6 : -9)));
        if (a.air > 0) {
          const k = a.air, w = calm ? 0 : seen * 2.2 + b.id; a.obj.position.y += k * (.42 + Math.sin(w) * .07); if (!calm) { a.obj.rotation.x += Math.sin(w * .7) * .35 * k; a.obj.rotation.z += Math.cos(w * .9) * .4 * k; }
          if (b.trap > 0) { const q = b.bubble, last = b.trap < .25 && !calm ? 1 + (.25 - b.trap) * .8 : 1, wob = calm ? 0 : Math.sin(w * 2.6) * .03; bubbleAt(actor('bub' + b.id, bubbleKind(q), () => bubbleSprite(bubbleKind(q))).obj, x, .52 + a.obj.position.y * .55, z, (ant ? 1.62 * AntArt.LOOKS[n].size : 1.8) * (.35 + .65 * k) * last, wob); }
        }
        if (flies) blob(a.obj.position.x + .12, a.obj.position.z + .1, a.obj.rotation.y, .26, .42, .55); else if (ant) blob(a.obj.position.x, a.obj.position.z, a.obj.rotation.y, .25 * big * 1.3, .56 * big, .3 + a.air * .4);
      } catch (e) { slip(e); }
      for (const q of p.shots) try {
        if (q.kind === 'bubble') { const k = Math.min(1, (q.t + ahead) / q.T); bubbleAt(actor(q.id, bubbleKind(q.st), () => bubbleSprite(bubbleKind(q.st))).obj, wx(s, q.sx + (q.tx - q.sx) * k), .7 + Math.sin(k * Math.PI) * .5, wz(q.sz + (q.tz - q.sz) * k), q.big * 1.25 * (.5 + .5 * Math.min(1, k * 4)), 0); continue; }
        if (q.kind === 'dart') {
          const k = Math.min(1, (q.t + ahead) / q.T), x0 = wx(s, q.sx), z0 = wz(q.sz), x1 = wx(s, q.tx), z1 = wz(q.tz), turn = Math.atan2(x1 - x0, z1 - z0), big = !!q.st.heavy, gold = q.st.dmg > 40 || q.st.pois > 30, key = 'dart' + big + gold;
          const o = actor(q.id, key, () => model(key, () => { const g = DartArt.shot(big, gold); g.userData.edge = .04; return g; })).obj; { const way = Math.hypot(x1 - x0, z1 - z0) - .9, l = Math.min(1.6, way * k), far = .9 + way * k, w = actor('streak' + q.id, 'streak' + gold, () => { const m = new T.Mesh(trailGeo, new T.MeshBasicMaterial({ color: gold ? 0xffc83a : 0xe6ff5a, map: beamTex, transparent: true, depthWrite: false })); return m; }).obj; w.position.set(x0 + Math.sin(turn) * far, .76 - k * .3, z0 + Math.cos(turn) * far); w.rotation.y = turn; w.scale.set(big ? .34 : .24, 1, Math.max(.01, l)); } o.position.set(x0 + Math.sin(turn) * .9 + (x1 - x0 - Math.sin(turn) * .9) * k, .8 - k * .3, z0 + Math.cos(turn) * .9 + (z1 - z0 - Math.cos(turn) * .9) * k); o.rotation.y = turn; continue;
        }
        if (q.kind === 'bomb') {
          const k = Math.min(1, (q.t + ahead) / q.T), n = q.big, x = wx(s, q.tx), z = wz(q.tz), top = n === 2 ? 13 : n ? 9 : 1.9; if (n && !calm && fx.length < 215) puffs(x, z, 1, .06, n === 2 ? 0xff9a3a : 0xffc06a, .6 + top * (1 - k * k), .3); const o = actor(q.id, 'shell' + n, () => model('shell' + n, () => { const g = JetArt.shell(n); g.userData.edge = .035; return g; })).obj; o.position.set(x, .2 + top * (1 - k * k), z); o.rotation.set(1.571, 0, k * 3); o.scale.setScalar(n === 2 ? 3.4 : n ? 1.6 : 1.15); if (n) blob(x, z, 0, (n === 2 ? 2.4 : .6) * k, (n === 2 ? 2.4 : .6) * k, 0); if (n === 2) { finals.target(actor('aim' + q.id, 'aimnuke', finals.aim), x, z, k, seen); const g = actor('aim2' + q.id, 'aimnuke', finals.aim); finals.target(g, x, z, k, -seen * .7); g.obj.scale.multiplyScalar(1.7); } continue;
        }
        if (q.kind === 'fire') { finals.burning(actor(q.id, 'fire', finals.fireSpot).obj, wx(s, q.tx), wz(q.tz), q.r, Math.min(1, (q.t + ahead) / q.T), seen, q.id); continue; }
        if (q.kind === 'squad') {                                     // rows of jets with ribbons of colour behind them; the third time it is the eagle of fire
          const k = (q.t + ahead) / q.T; if (k <= 0) continue; const f = p.frogs.find(o => o.id === q.by), t = f ? f.tiers : [0, 4, 0], F = S.FIELD, M = side1(s), turn = q.way === 0 ? Math.PI : M * (q.way === 1 ? 1 : -1) * Math.PI / 2, line = back => q.way === 0 ? F.d + 2 - (F.d + 5) * k + back : q.way === 1 ? -2 + (F.w + 4) * k - back : F.w + 2 - (F.w + 4) * k + back;
          if (q.way === 2) {
            const a = actor(q.id, 'eagle', finals.eagleCard), o = a.obj, l = line(1.5), X = wx(s, l), Z = wz(F.d / 2), flap = calm ? 1 : 1 - Math.abs(Math.sin(seen * 7)) * .13; o.position.set(X, 2.2, Z); o.rotation.y = turn + Math.PI; o.children[0].scale.set(F.d * .72 * flap, 7.4, 1);
            a.tr = (a.tr || 0) + dt; if (a.tr > .05 && !calm) { a.tr = 0; const N = Z + (Math.random() - .5) * F.d * .85; if (fx.length < 230) { finals.pillar(X, N, 1.1, .6); burst(X + (Math.random() - .5) * 2, .5, Z + (Math.random() - .5) * F.d * .8, .9, .22, [0xe8380c, 0xffb02a, 0xffffff]); } finals.embers(X, N, 1.2, 3, 1.6); } continue;
          }
          for (let i = -2; i <= 2; i++) {
            const back = Math.abs(i) * 1.1, wide = i * (q.way ? 3.1 : 2.5), l = line(back), X = wx(s, q.way ? l : F.w / 2 + wide), Z = wz(q.way ? F.d / 2 + wide : l), a = actor(q.id + '-' + i, 'mate' + Math.max(...t), () => jetFrog(t)), o = a.obj, u = o.userData, c = [0xff4a3a, 0xffffff, 0xffc12e, 0xffffff, 0x3f9cff][i + 2];
            o.position.set(X, 0, Z); u.body.position.y = 2.1; u.body.rotation.set(0, turn, calm ? 0 : Math.sin(seen * 5 + i) * .12); u.body.scale.setScalar(i ? .64 : .82); u.fires.forEach(q => q.scale.set(1.2, 1.2, 1.7 + Math.sin(seen * 40 + i) * .2)); blob(X + .3, Z + .35, turn, .9, .95, .8);
            a.tr = (a.tr || 0) + dt; if (a.tr > .05) { a.tr = 0; const g = [X, 1.9, Z]; if (a.last && fx.length < 235) { trail(a.last, g, c, .52, .95); if (Math.random() < .5) { const n = Math.sin(turn), m = Math.cos(turn), A = X + n * 2.6 + (Math.random() - .5) * 1.8, B = Z + m * 2.6 + (Math.random() - .5) * 1.8; tracer(new T.Vector3(X, 1.9, Z), new T.Vector3(A, .3, B), 0xffe08a, .1, .12); burst(A, .4, B, .85, .22, [0xff5a1a, 0xffb02a, 0xfff0a0]); ring(A, B, .9, 0xffd08a, .25); } } a.last = g; }
          }
          continue;
        }
        if (q.kind === 'hole') { finals.hole(q, k => actor(q.id + k, 'hole' + k, () => finals.holePart(k)), wx(s, q.tx), wz(q.tz), q.t + ahead, seen, dt); continue; }
        if (q.kind === 'swarm' || q.kind === 'cuts' || q.kind === 'echo') continue;
        if (q.kind === 'wall') { const at = S.pathAt(game.map, q.d), to = S.pathAt(game.map, q.d + .2); finals.wall(actor(q.id, 'firewall', finals.wallMake).obj, wx(s, q.tx), wz(q.tz), q.r, Math.atan2(wx(s, to[0]) - wx(s, at[0]), wz(to[1]) - wz(at[1])), Math.min(1, (q.t + ahead) / q.T), seen); continue; }
        if (q.kind === 'zone') { finals.zone(actor(q.id, 'timezone', finals.zoneMake).obj, wx(s, q.tx), wz(q.tz), q.r, q.t + ahead, q.T); continue; }
        if (q.kind === 'stop') { finals.stopped(actor(q.id, 'stopclock', finals.stopMake).obj, s, q.t + ahead, q.T); continue; }
        if (q.kind === 'meteor') { const k = Math.min(1, (q.t + ahead) / q.T), h = (1 - k) * q.T * 11, x = wx(s, q.tx), z = wz(q.tz), o = actor(q.id, 'meteor', finals.rockMake).obj; o.visible = h < 10; finals.rockFall(o, x, z, h, q.r > 2.5 ? 1.7 : q.r > 1.8 ? 1.15 : .95, seen + q.id); blob(x, z, 0, q.r * .55 * k, q.r * .55 * k, 0); continue; }
        if (q.kind === 'moon') {                                      // it runs up the path on its edge, with light behind it
          const d = Math.max(.3, q.d - ahead * S.MOON), at = S.pathAt(game.map, d), to = S.pathAt(game.map, Math.max(0, d - .5)), x = wx(s, at[0]), z = wz(at[1]), turn = Math.atan2(wx(s, to[0]) - x, wz(to[1]) - z), a = actor(q.id, 'moonblade', finals.moonBlade), o = a.obj; o.position.set(x, .75, z); o.rotation.y = turn; o.scale.setScalar(1.75 * (1 + (calm ? 0 : Math.sin(seen * 30) * .04)));
          a.tr = (a.tr || 0) + dt; if (a.tr > .03 && !calm && fx.length < 230) { a.tr = 0; streak(x, z, 0x8fe4ff); slash(x - Math.sin(turn) * .4, z - Math.cos(turn) * .4, turn, 1.5, 3); if (Math.random() < .5) burst(x + (Math.random() - .5), .5, z + (Math.random() - .5), .55, .2, [0x2a8ae0, 0xb8f2ff, 0xffffff]); } continue;
        }
        if (q.kind === 'rocket') {
          const k = Math.min(1, (q.t + ahead) / q.T), best = q.dmg > 20, e = q.n % 2 ? 1 : -1, x0 = wx(s, q.sx), z0 = wz(q.sz), x1 = wx(s, q.tx), z1 = wz(q.tz), l = Math.hypot(x1 - x0, z1 - z0) || 1, bend = k => Math.sin(k * Math.PI) * e * (.5 + (q.n >> 1) * .35), pos = k => bp.set(x0 + (x1 - x0) * k + (z1 - z0) / l * bend(k), 1.5 - k * k * 1.2 + Math.sin(k * Math.PI) * .5, z0 + (z1 - z0) * k - (x1 - x0) / l * bend(k)).clone(), p = pos(k), o = actor(q.id, 'rocket' + best, () => model('rocket' + best, () => { const g = ChopperArt.rocket(best); g.userData.edge = .035; return g; })).obj;
          o.position.copy(p); o.lookAt(pos(Math.min(1.05, k + .06))); o.scale.setScalar(best ? 1.35 : 1.1); if (!calm && fx.length < 150) puffs(p.x, p.z, 1, .05, k < .4 ? 0xffb04a : 0xe8e8ee, p.y, 0); continue;
        }
        if (q.kind === 'sticky') {                                    // through the air, spinning; then on the bug's back, blinking faster and faster
          const t = q.t + ahead, f = p.frogs.find(o => o.id === q.by), t3 = f ? f.tiers : PLAIN, c = SaboArt.color(t3), glow = c === 0xa4e82a && t3[1] === 5 ? 0x5fe6ff : 0xff4a3a, o = actor(q.id, 'stick' + c, () => { const g = model('stick' + c, () => SaboArt.bomb(c, glow)), l = lamp(0xff3a2a, .1); l.position.y = .22; const w = new T.Group(); w.add(g, l); w.userData.l = l; return w; }), on = actors.get(q.to), big = Math.min(1.5, .85 + q.splash * .22), O = o.obj, X = on ? on.obj.position.x : wx(s, q.tx), Z = on ? on.obj.position.z : wz(q.tz), H = on ? on.obj.position.y + (on.kind.startsWith('bug-beetle') || on.kind.startsWith('bug-king') || on.kind.startsWith('bug-trojan') ? 1.35 : .62) : .2;
          if (t < S.STICK) { const k = Math.min(1, t / S.STICK), x0 = wx(s, q.sx), z0 = wz(q.sz), x = x0 + (X - x0) * k, z = z0 + (Z - z0) * k; O.position.set(x, 1.1 + (H - 1.1) * k + Math.sin(k * Math.PI) * (.5 + Math.hypot(X - x0, Z - z0) * .16), z); O.rotation.set(k * 9, k * 4, 0); O.scale.setScalar(big); O.userData.l.scale.setScalar(.01); blob(x, z, 0, .12, .12, .3); }
          else { const k = Math.min(1, (t - S.STICK) / (q.T - S.STICK)), hit = Math.max(0, 1 - k * 7), on2 = Math.sin(k * k * 34) > 0; O.position.set(X, H - hit * .06, Z); O.rotation.set(calm ? 0 : Math.sin(seen * 9 + q.id) * .1, q.id, 0); O.scale.set(big * (1 + hit * .35 + k * k * .3), big * (1 - hit * .35 + k * k * .3), big * (1 + hit * .35 + k * k * .3)); O.userData.l.scale.setScalar(on2 ? .16 : .01); if (!o.stuck) { o.stuck = 1; if (fx.length < 120) puffs(X, Z, 2, .2, 0x9af04a, H, .1); } }
          continue;
        }
        const a = actor(q.id, q.kind, () => { const g = new T.Group(); mesh(ball, 0x6b4423, .34, .34, .34, 0, 0, 0, g); return g; }); a.obj.position.set(wx(s, q.x), .7 + Math.sin(Math.min(1, q.t / q.T) * Math.PI) * 1.8, wz(q.z));
      } catch (e) { slip(e); }
    }
    for (const n of nests) if (n && n.t) { n.t = Math.max(0, n.t - dt * 2.2); const q = calm ? 0 : Math.sin(n.t * 20) * n.t * .13; n.o.scale.set(1 + q, 1 - q, 1 + q); n.o.rotation.z = q * .7; }
    { const u = range.userData.u; u.t.value += dt; rangeOpen = Math.min(1, rangeOpen + dt * 3.4); const k = rangeOpen - 1, q = calm ? 1 : 1 + 2.7 * k * k * k + 1.7 * k * k; range.scale.setScalar(Math.max(.01, u.r.value * q)); }
    if (ghost.visible) { hoverGhost(dt); blob(ghost.position.x, ghost.position.z, 0, .5, .48, .45); }
    blobs.instanceMatrix.needsUpdate = true;
    for (const [id, a] of actors) if (!a.seen) release(id, a);
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; if (f.t >= f.life) { scene.remove(f.obj); if (f.own) f.own.dispose(); fx.splice(i, 1); if (f.end) f.end(); } else f.run(f.t / f.life, f.obj); }
  }

  function tongueTip(look) {
    const o = new T.Group();
    if (look === 'plain') { mesh(ball, 0xff5c8a, .17, .12, .19, 0, 0, 0, o); mesh(ball, 0xffb0c6, .08, .03, .09, -.03, .11, .02, o).userData.flat = true; }
    else if (look === 'harpoon') { const c = mesh(coneGeo, 0xe9eff5, .17, .42, .1, 0, 0, .2, o); c.rotation.x = Math.PI / 2; mesh(disc, 0xffc12e, .11, .1, .11, 0, 0, -.04, o).rotation.x = Math.PI / 2; }
    else { const c = look === 'gold' ? 0xffc12e : 0x8d99a6; mesh(ball, c, .25, .23, .25, 0, 0, 0, o); for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [.7, .5, .7], [-.7, .5, .7], [.7, .5, -.7], [-.7, .5, -.7]]) { const k = mesh(coneGeo, 0xfff3d8, .075, .2, .075, x * .27, y * .27, z * .27, o); k.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, y, z).normalize()); } }
    return o;
  }
  function ring(x, z, r, color, life) {
    const m = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }), o = new T.Mesh(ringGeo, m);
    const thin = Math.max(.25, 1 - fx.length / 110);   // many at once would whiten the whole path
    o.position.set(x, .12, z); if (thin > .5) shine(o); scene.add(o); fx.push({ obj: o, own: m, t: 0, life, run: k => { o.scale.setScalar(.01 + r * (1 - Math.pow(1 - k, 3))); m.opacity = (1 - k) * Math.min(.9, 1.5 / r) * thin; } });
  }
  // flat jagged star, used for pops, big hits and sparkles; it always faces the camera
  const starGeo = (() => { const h = new T.Shape(); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, r = i % 2 ? .6 : 1; h[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new T.ShapeGeometry(h); })();
  const glintGeo = (() => { const h = new T.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? .28 : 1; h[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new T.ShapeGeometry(h); })();
  const starMats = {}, starMat = c => starMats[c] || (starMats[c] = new T.MeshBasicMaterial({ color: c, depthTest: false }));
  const dustMats = {}, dustMat = c => dustMats[c] || (dustMats[c] = new T.MeshBasicMaterial({ color: c }));   // hidden behind frogs, unlike the stars
  function burst(x, y, z, r, life, colors) {
    const g = new T.Group(), spin = Math.random() * 6.3; g.quaternion.copy(camera.quaternion); g.position.set(x, y, z); g.renderOrder = 5; scene.add(g);
    colors.forEach((c, i) => { const m = bit(starGeo, starMat(c), 5 + i); m.scale.setScalar(1 - i * .24); m.position.z = i * .01; m.rotation.z = spin; if (c !== 0x1b2016 && c !== 0xffffff) shine(m); g.add(m); });
    fx.push({ obj: g, t: 0, life, run: k => g.scale.setScalar(Math.max(.01, r * (k < .35 ? .45 + k / .35 * .55 : 1 - Math.pow((k - .35) / .65, 2)))) });
  }
  function puffs(x, z, n, r, color, y, up) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .4, o = bit(ball, dustMat(color)); scene.add(o); fx.push({ obj: o, t: 0, life: .4, run: k => { const e = 1 - (1 - k) * (1 - k); o.position.set(x + Math.cos(a) * r * (.45 + e * .55), y + e * (up || 0), z + Math.sin(a) * r * (.45 + e * .55)); o.scale.setScalar(.01 + .17 * (1 - k)); } }); }
  }
  function leave(id, life, run) {
    const a = actors.get(id); if (!a || calm || fx.length > 170) return false; actors.delete(id); const o = a.obj, y = o.rotation.y; if (o.userData.flash) o.userData.flash(false);
    fx.push({ obj: o, t: 0, life, run: k => run(k, o, y), end: () => { o.rotation.set(0, 0, 0); o.scale.setScalar(1); (pool[a.kind] = pool[a.kind] || []).push(o); } }); return true;
  }
  // a drawn picture that faces the camera and steps through a few frames, as cartoons do: a splat for a pop, a spark for a hit
  const filmMats = {}, filmMat = (key, draw) => filmMats[key] || (filmMats[key] = (() => { const t = new T.CanvasTexture(draw()); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false }); })());
  function film(x, y, z, size, life, steps, key, draw) {
    const m = Array.from({ length: steps }, (_, i) => filmMat(key + i, () => draw(i))), o = new T.Mesh(labelGeo, m[0]), side = Math.random() < .5 ? -1 : 1; o.renderOrder = 6; o.quaternion.copy(camera.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.random() * 6.3)); o.position.set(x, y, z); scene.add(o);
    fx.push({ obj: o, t: 0, life, run: k => { o.material = m[Math.min(steps - 1, Math.floor(k * steps))]; const q = size * (.72 + .34 * (1 - (1 - k) * (1 - k))); o.scale.set(q * side, q, 1); } });
  }
  const splat = (x, y, z, size, color) => film(x, y, z, size, .24, PopArt.STEPS, 's' + color, i => PopArt.splat(color, i));
  const beamTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#fff0'); q.addColorStop(1, '#ffff'); g.fillStyle = q; g.fillRect(0, 0, 4, 64); return new T.CanvasTexture(c); })(), trailGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -.5), beamGeo = new T.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, .5, 0);
  function beam(x, z, color, tall) {
    const m = new T.MeshBasicMaterial({ color, map: beamTex, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), o = shine(new T.Mesh(beamGeo, m)); o.position.set(x, .05, z); scene.add(o);
    fx.push({ obj: o, own: m, t: 0, life: .55, run: k => { const e = 1 - Math.pow(1 - k, 3); o.scale.set(.75 + e * .25, .3 + tall * e, .75 + e * .25); m.opacity = .55 * (1 - k); } });
  }
  // armour breaking off an ant: chunks in its colours
  const chip = new T.TetrahedronGeometry(1);
  function shed(x, z, n, big, own) {
    if (fx.length > 150) return; const L = own ? { shell: own[0], trim: own[2] } : AntArt.LOOKS[n]; if (fx.length < 45) burst(x, .6, z, .6, .14, [0xffffff]);
    for (let i = 0; i < (big ? 11 : 5); i++) { const o = bit(chip, mat(i % 2 ? L.trim : L.shell)), a = i * 1.257 + Math.random(), v = (.55 + Math.random() * .6) * (big ? 1.7 : 1), r = (.13 + Math.random() * .07) * (big ? 1.5 : 1); scene.add(o); fx.push({ obj: o, t: 0, life: .45, run: k => { o.position.set(x + Math.cos(a) * v * k, .55 + Math.sin(k * Math.PI) * .8 - k * .4, z + Math.sin(a) * v * k); o.rotation.set(k * 9, a, k * 7); o.scale.setScalar(.01 + r * (1 - k * k)); } }); }
  }
  function sparkles(x, z, n) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = .35 + Math.random() * .5, h = .9 + Math.random() * 1.1, o = bit(glintGeo, starMat(i % 3 ? 0xffe768 : 0xffffff), 7); o.quaternion.copy(camera.quaternion); o.scale.setScalar(.001); shine(o); scene.add(o); const late = Math.random() * .3; fx.push({ obj: o, t: 0, life: .75, run: k => { const q = Math.max(0, (k - late) / (1 - late)); o.position.set(x + Math.cos(a) * r, .3 + q * h, z + Math.sin(a) * r); o.scale.setScalar(.001 + .2 * Math.sin(q * Math.PI)); } }); }
  }
  /* The show an ability puts on, over the side of whoever used it: the ground lights up, its picture slams in with its name, and
     something fitting falls, rises or spreads. `best` is for the strongest version: gold, more of everything, and longer. */
  const pictures = {}, pictureMat = url => pictures[url] || (pictures[url] = (() => { const t = new T.TextureLoader().load(url); t.colorSpace = T.SRGBColorSpace; return t; })());
  const nameTex = (text, color, wide) => pictures[text] || (pictures[text] = (() => { const c = document.createElement('canvas'); const W = c.width = wide || 1024; c.height = 192; const g = c.getContext('2d'); g.font = '124px Lilita, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = '#1b2016'; g.strokeText(text, W / 2, 100); g.lineWidth = 14; g.strokeStyle = color; g.strokeText(text, W / 2, 98); g.fillStyle = '#fff'; g.fillText(text, W / 2, 98); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })());
  function light(s, color, strong, life) { const m = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }), o = new T.Mesh(labelGeo, m); o.rotation.x = -Math.PI / 2; o.position.set(wx(s, S.FIELD.w / 2), .05, wz(S.FIELD.d / 2)); o.scale.set(S.FIELD.w, S.FIELD.d, 1); scene.add(o); fx.push({ obj: o, own: m, t: 0, life, run: k => { m.opacity = strong * (k < .12 ? k / .12 : Math.pow(1 - (k - .12) / .88, 1.4)); } }); }
  // an ability goes off: a wash of its colour over that side and a shake, nothing in the way of the game
  function showcase(s, color, best) { light(s, color, best ? .3 : .22, best ? .8 : .6); if (s === ME) shake = Math.max(shake, best ? 1.1 : .8); }
  // things raining on (or, with up, rising from) one side of the map
  function shower(s, n, make, size, up, life) {
    if (calm) return; for (let i = 0; i < n && fx.length < 210; i++) { const o = make(i), x = wx(s, .6 + Math.random() * (S.FIELD.w - 1.2)), z = wz(.8 + Math.random() * (S.FIELD.d - 1.6)), late = Math.random() * .55, spin = Math.random() * 6, r = size * (.7 + Math.random() * .6); o.scale.setScalar(.001); o.visible = false; scene.add(o);
      fx.push({ obj: o, t: 0, life: life || 1.5, run: k => { const q = (k - late) / .45; o.visible = q > 0 && q < 1; if (!o.visible) return; const y = up ? .3 + q * 4.5 : 7 * (1 - q * q) + .2; if (o.isMesh) bubbleAt(o, x + Math.sin(q * 7 + spin) * .25, y, z, r * (q > .85 ? 1.25 : .5 + q * .6), 0); else { o.position.set(x, y, z); if (o.flat) o.scale.setScalar(r * (1 - Math.max(0, q - .8) * 4)); else { o.rotation.set(spin + q * 9, spin, q * 7); o.scale.setScalar(r); } } } }); }
  }
  const goldCoin = () => { const g = model('fallcoin', () => { const g = new T.Group(); mesh(disc, 0xffc12e, 1, .22, 1, 0, 0, 0, g); mesh(disc, 0xffe678, .66, .26, .66, 0, 0, 0, g).userData.flat = true; return g; }); return g; }, glint = c => () => { const o = bit(glintGeo, starMat(c), 7); o.quaternion.copy(camera.quaternion); o.flat = true; shine(o); return o; };
  const rainDrop = best => i => model('raindrop' + (best && i % 2), () => { const g = new T.Group(), c = best && i % 2 ? 0xb060ff : 0x9be62e; mesh(ball, c, .34, .5, .34, 0, 0, 0, g); mesh(coneGeo, c, .26, .6, .26, 0, .55, 0, g); return g; });
  puffs.mat = dustMat; const finals = Finals({ T, scene, fx, camera, calm, ring, burst, puffs, cracks, beam, tracer, shower, bit, shine, glint, coin: goldCoin, light, snd: (...a) => snd(...a), quake: v => { shake = Math.max(shake, v); }, wx, wz, model, mesh, bubble: bubbleSprite, bubbleAt, jetFrog, planks: (...q) => planks(...q), geo: { ball, box, disc, cone: coneGeo } });
  // a frog's own circle of light, once it has its final upgrade
  const CIRCLE = [0xff7a2a, 0xffd24a, 0x5fe8ff, 0x9cff3a];
  function circle(f, x, z, size) { if (!f.level && Math.max(...f.tiers) < 5) return; const i = f.level ? f.type === 'mort' ? 3 : f.type === 'rocky' || f.type === 'robo' ? 2 : 1 : FrogArt.lead(f.tiers), o = actor('rune' + f.id, 'rune' + i, () => finals.circle(CIRCLE[i])).obj; o.position.set(x, .065, z); o.rotation.z = calm ? 0 : seen * .7; o.scale.setScalar(size * (1 + (calm ? 0 : Math.sin(seen * 2.4) * .04))); }
  const aided = (id, x, z) => { const o = actor(id, 'aided', () => { const m = new T.Mesh(ringGeo, starMat(0xffd84a)); m.renderOrder = 2; return m; }).obj; o.position.set(x, .08, z); o.scale.setScalar(.82 * (1 + (calm ? 0 : Math.sin(seen * 5) * .06))); };
  const waves = (x, z, list) => list.forEach(([r, c, l]) => ring(x, z, r, c, l));
  // a streak of light from the frog who called to one who answers
  function link(x, z, X, Z, color) { const m = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), o = shine(new T.Mesh(box, m)), l = Math.hypot(X - x, Z - z); o.position.set((x + X) / 2, .7, (z + Z) / 2); o.rotation.y = Math.atan2(X - x, Z - z); scene.add(o); fx.push({ obj: o, own: m, t: 0, life: .45, run: k => { const q = Math.min(1, k * 4); o.scale.set(.16 * (1 - k), .05, Math.max(.01, l * q)); m.opacity = 1 - k; } }); }
  function abilityShow(ev, x, z) {
    const f = game.sides[ev.s].frogs.find(q => q.id === ev.id); if (!f || f.level) return; const tier = f.tiers[1], best = tier === 5, q = f.st.ability;
    if (q.crate) {                                                 // the drop, or the storm: everything on this side is blown back up the path
      showcase(ev.s, q.storm ? 0x4fb0ff : 0xffb81f, best); shower(ev.s, q.storm ? 30 : 22, goldCoin, .26); waves(x, z, q.storm ? [[9, 0x8fd4ff, .8], [6.5, 0xffffff, .65], [4, 0x4fb0ff, .5]] : [[4, 0xffb04a, .5], [2.5, 0xffffff, .4]]);
      if (q.storm && !calm) for (let i = 0; i < 54 && fx.length < 230; i++) { const o = bit(ball, dustMat(i % 3 ? 0xffffff : 0x9fd8ff)), a0 = i * 2.4, r0 = .8 + (i % 9) * .72, y0 = .3 + (i % 5) * .5, cx = wx(ev.s, S.FIELD.w / 2), cz = wz(S.FIELD.d / 2); shine(o); scene.add(o); fx.push({ obj: o, t: 0, life: 1.4, run: k => { const an = a0 + k * 9, r = r0 * (.5 + k * .8); o.position.set(cx + Math.cos(an) * r, y0 + k * 1.6, cz + Math.sin(an) * r); o.scale.set(.2, .07, .07).multiplyScalar(.01 + Math.sin(k * Math.PI) * 1.9); o.rotation.y = -an + Math.PI / 2; } }); } if (q.storm && ev.s === ME) shake = 1.3;
    } else if (q.roll) {                                                  // the drum roll: a wave of sound runs over his whole side, and everybody starts to bounce
      const c = best ? 0xffc83a : 0xff4fb8; showcase(ev.s, c, best); (best ? [10, 8, 6, 4] : [8, 6, 4]).forEach((r, i) => finals.wait(i * .1, () => ring(x, z, r, [c, 0xffffff, 0x4fc4ff, 0xffd84a][i], .7))); finals.notes(x, 1.1, z, best ? 26 : 16, 5);
      game.sides[ev.s].frogs.forEach(o => { const X = wx(ev.s, o.x), Z = wz(o.z), a = actors.get(o.id); if (a) a.up = 1; ring(X, Z, 1.4, c, .5); if (o !== f && !calm) finals.notes(X, 1.1, Z, 2, .6); }); if (ev.s === ME) shake = best ? 1 : .7;
    } else if (q.hold) {                                                  // giant bubble: it swells over the whole side, small ones rise everywhere
      showcase(ev.s, best ? 0xffc83a : 0x4fc4ff, best); const cx = wx(ev.s, S.FIELD.w / 2), cz = wz(S.FIELD.d / 2);
      for (const d of best ? [0, .16] : [0]) { const o = bubbleSprite(best ? 'gold' : 'plain'), m = o.material.clone(); o.material = m; o.scale.setScalar(.001); scene.add(o); fx.push({ obj: o, own: m, t: 0, life: calm ? .5 : 1.3, run: k => { const e = 1 - Math.pow(1 - Math.max(0, (k - d) / (1 - d)), 3); bubbleAt(o, x + (cx - x) * e, 1.5, z + (cz - z) * e, .01 + 15 * e, calm ? 0 : Math.sin(k * 24) * .03 * (1 - k)); m.opacity = .9 * (1 - Math.max(0, (k - .55) / .45)); } }); }
      shower(ev.s, best ? 46 : 26, i => bubbleSprite(best && i % 2 ? 'gold' : 'plain'), .8, true); waves(x, z, [[6, 0x8fe4ff, .6], [4, 0xffffff, .45]]); if (best) shower(ev.s, 20, glint(0xffe678), .4, true);
    } else if (q.rain) {                                           // toxic rain: green drops hammer down on the whole side
      const c = best ? 0xb060ff : 0x8fe02c; showcase(ev.s, c, best); shower(ev.s, best ? 70 : 42, rainDrop(best), .5, false, 1.6); waves(x, z, best ? [[8, 0xb060ff, .7], [5.5, 0xa8ee38, .55], [3, 0xffffff, .4]] : [[5.5, 0xa8ee38, .55], [3.500, 0xffffff, .4]]); if (best) shower(ev.s, 22, glint(0xd8a0ff), .42, true);
    } else if (q.pour) {                                           // the golden rain: the lotus shoots its light up, and lilies come down
      snd('rainbow', ev.s, x); showcase(ev.s, 0xffd84a, best); beam(x, z, 0xffe27a, 6); waves(x, z, [[7, 0xffd84a, .7], [5, 0xffffff, .55], [3, 0xff8ad8, .4]]); if (!calm) for (let i = 0; i < 10; i++) finals.wait(i * .07, () => { const o = goldCoin(), w = i * .628; if (fx.length > 190) return; scene.add(o); fx.push({ obj: o, t: 0, life: .7, run: k => { o.position.set(x + Math.cos(w) * k * 1.6, 1 + k * 7, z + Math.sin(w) * k); o.rotation.set(k * 12, w, 0); o.scale.setScalar(.24); } }); });
    } else if (q.loan) {                                           // the loan: it rains money
      if (q.touch) { beam(x, z, 0xffe27a, 6); waves(x, z, [[9, 0xffc12e, .8], [6.5, 0xfff3b4, .65]]); }
      showcase(ev.s, 0xffc12e, best); shower(ev.s, best ? 60 : 36, goldCoin, .3); if (best) shower(ev.s, 24, glint(0xffffff), .4, true); waves(x, z, [[4, 0xffd84a, .5], [2.500, 0xffffff, .4]]);
    } else {                                                       // the dinner bell: every frog that answers lights up
      const c = best ? 0xffc21f : 0xff7a2a; showcase(ev.s, c, best); waves(x, z, best ? [[9, 0xffd84a, .8], [6.5, 0xffffff, .65], [4, 0xff7a2a, .5]] : [[5.5, 0xffe9a0, .6], [4, 0xff7a2a, .5]]);
      game.sides[ev.s].frogs.filter(o => o.rushT > 0).forEach(o => { const X = wx(ev.s, o.x), Z = wz(o.z), a = actors.get(o.id); if (a) a.up = 1; beam(X, Z, c, best ? 5 : 3.4); ring(X, Z, 1.6, 0xffffff, .5); if (o !== f) link(x, z, X, Z, 0xffd84a); }); shower(ev.s, best ? 50 : 26, i => glint(i % 3 ? 0xffd84a : 0xff8a1f)(), best ? .5 : .38, true); if (best) shower(ev.s, 18, goldCoin, .24);
    }
  }
  // cracks shooting out over the ground from where the knight's shield lands
  function cracks(x, z, r, color) { for (let i = 0; i < 9 && !calm; i++) { let a = i * .698 + Math.random() * .3, px = x, pz = z; for (let j = 0; j < 3; j++) { const l = r / 3 * (1 - j * .12), X = px + Math.sin(a) * l, Z = pz + Math.cos(a) * l, m = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }), o = new T.Mesh(box, m), late = j * .09, w = .17 - j * .045; o.position.set((px + X) / 2, .07, (pz + Z) / 2); o.rotation.y = a; o.scale.setScalar(.001); scene.add(o); fx.push({ obj: o, own: m, t: 0, life: .75, run: k => { const q = Math.max(.001, Math.min(1, (k - late) * 12)); o.scale.set(w, .02, l * q); m.opacity = k > .5 ? 2 - k * 2 : 1; } }); px = X; pz = Z; a += (Math.random() - .5) * 1; } } }
  function handle(ev) {
    const x = wx(ev.s, ev.x), z = wz(ev.z);
    if (ev.e === 'fire') {
      const a = actors.get(ev.id), tx = wx(ev.s, ev.tx), tz = wz(ev.tz);
      if (a && (a.kick < 1 || a.face === undefined)) { a.kick = 1; a.face = Math.atan2(tx - x, tz - z); }
      if (ev.type === 'tongue') {
        snd(ev.crit ? 'crit' : ev.splash ? 'smash' : 'lick', ev.s, x, ev.splash);
        const f = game.sides[ev.s].frogs.find(q => q.id === ev.id), t = f ? f.tiers : PLAIN, main = FrogArt.lead(t), lv = t[main], look = lv < 3 ? 'plain' : main === 0 ? lv === 5 ? 'gold' : 'stone' : main === 2 ? 'harpoon' : 'plain';
        const face = Math.atan2(tx - x, tz - z), from = .46, len = Math.max(.3, Math.hypot(tx - x, tz - z) - from), g = new T.Group(); g.position.set(x + Math.sin(face) * from, .6, z + Math.cos(face) * from); g.rotation.set(.1, face, 0, 'YXZ');
        const strip = model('tongue-strip', () => { const o = new T.Group(); mesh(disc, 0xff5c8a, .085, 1, .065, 0, 0, .5, o).rotation.x = Math.PI / 2; return o; }), tip = model('tongue-' + look, () => tongueTip(look));
        tip.scale.setScalar(lv > 3 ? 1.25 : 1); g.add(strip, tip); scene.add(g);
        // out in a flash, a short hold on the bug, then back in
        const put = k => { const l = Math.max(.02, len * (k < .3 ? Math.sin(k / .3 * Math.PI / 2) : k < .45 ? 1 : 1 - Math.pow((k - .45) / .55, 2))); strip.scale.set(1, 1, l); tip.position.z = l; }; put(0);
        fx.push({ obj: g, t: 0, life: .22, run: put });
        if (ev.splash) { ring(tx, tz, ev.splash, lv === 5 ? 0xffc12e : 0xffffff, .28); puffs(tx, tz, 6, ev.splash * .8, 0xd9cdb4, .15); if (lv === 5 && ev.s === ME) shake = Math.max(shake, .55); }
        if (ev.crit) burst(tx, .9, tz, 1.05, .3, [0x7a1010, 0xff8a1f, 0xffe768]);
      }
      if (ev.type === 'robo') robotShot(ev, a, x, z, tx, tz);
      else if (ev.type === 'mort') { const a = Math.atan2(tx - x, tz - z), f = S.heroOf(game.sides[ev.s]), n = f ? HeroArt.look(f.level) : 0, from = new T.Vector3(x + Math.sin(a) * .7, 1.1, z + Math.cos(a) * .7); snd('soul', ev.s, x); ev.at.forEach(q => { const X = wx(ev.s, q[0]), Z = wz(q[1]); tracer(from, new T.Vector3(X, .5, Z), 0x72e022, .15 + n * .03, .24); burst(X, .5, Z, .6 + n * .12, .16, [0x2fa81e, 0xb8ff4a, 0xffffff]); }); if (!calm) for (let i = 0; i < 2 + n; i++) wisp(from.x, 1.2, from.z, .35, .35); }
      else if (ev.type === 'rocky') { const f = S.heroOf(game.sides[ev.s]), n = f ? HeroArt.look(f.level) : 0, A = Math.atan2(tx - x, tz - z), p = ev.at.map(q => new T.Vector3(wx(ev.s, q[0]), .6, wz(q[1]))); snd('riff', ev.s, x); finals.zigzag([new T.Vector3(x + Math.sin(A) * .7, .75, z + Math.cos(A) * .7), ...p], [0xff3d9a, 0xffb81f, 0xff4fc8, 0x2fc8ff][n], .15 + n * .015, .34); p.slice(0, fx.length > 150 ? 2 : 8).forEach(q => burst(q.x, .7, q.z, .5 + n * .06, .13, [[0xff3d9a, 0xffb81f, 0xff4fc8, 0x2fc8ff][n], 0xffffff])); if (Math.random() < .6) finals.notes(x, 1.1, z, 1, .9); }
      else if (S.HEROES[ev.type]) { const f = S.heroOf(game.sides[ev.s]); snd('sword', ev.s, x); slash(x, z, Math.atan2(tx - x, tz - z), ev.reach, f ? HeroArt.look(f.level) : 0); }
      if (ev.type === 'dart') { const f = Math.atan2(tx - x, tz - z), st = (game.sides[ev.s].frogs.find(q => q.id === ev.id) || { st: {} }).st, r = st.heavy ? 1.5 : 1.35; snd(st.heavy ? 'pipe' : 'puff', ev.s, x); puffs(x + Math.sin(f) * r, z + Math.cos(f) * r, st.heavy ? 5 : 3, st.heavy ? .5 : .3, 0xffffff, .8, .26); }
      if (ev.type === 'jet' && a && a.px !== undefined) {
        const f = game.sides[ev.s].frogs.find(q => q.id === ev.id), t = f ? f.tiers : PLAIN, L = JetArt.look(t), c = jetColor(t), n = Math.sin(a.yaw), k = Math.cos(a.yaw), g = e => new T.Vector3(a.px + n * .95 + k * .34 * e, a.h - .1, a.pz + k * .95 - n * .34 * e); a.kick = 1; snd(L > 30 ? 'laser' : 'guns', ev.s, x);
        if (L > 30) { if (fx.length < 170) ev.at.slice(0, 5).forEach(q => burst(wx(ev.s, q[0]), .45, wz(q[1]), .55, .15, [c, 0xffffff])); }
        else if (fx.length < 170) ev.at.slice(0, 3).forEach((q, i) => { const from = g(i % 2 ? 1 : -1), to = new T.Vector3(wx(ev.s, q[0]), .4, wz(q[1])); tracer(from, to, c, t[0] ? .085 : .065, .1); if (i < 2) burst(from.x, from.y, from.z, .3, .07, [0xff8a1f, 0xfff0a0]); if (!i) burst(to.x, .4, to.z, .4, .1, [c, 0xffffff]); }); if (f && f.st.mates && fx.length < 170) for (const e of [-1, 1]) { const m = a['m' + e], q = ev.at[(ev.at.length - 1) * (e > 0 ? 1 : 0)]; if (m && q) tracer(new T.Vector3(m[0] + Math.sin(m[2]) * .6, a.h - .3, m[1] + Math.cos(m[2]) * .6), new T.Vector3(wx(ev.s, q[0]), .4, wz(q[1])), 0xffe45c, .05, .1); }
      }
      if (ev.type === 'chopper' && a && a.px !== undefined) {
        const f = game.sides[ev.s].frogs.find(q => q.id === ev.id), kind = f ? ChopperArt.look(f.tiers) / 10 | 0 : 0, best = f && Math.max(...f.tiers) === 5, c = kind === 3 ? [0x4be8ff, 0x8cf03c, 0xff6ad8][Math.max(...f.tiers) - 3] : kind === 1 ? 0xff9a2a : 0xffe45c; a.face = Math.atan2(tx - a.px, tz - a.pz); a.aimT = .7; snd(kind === 3 ? 'laser' : 'guns', ev.s, x);
        if (fx.length < 170) ev.at.forEach(([X, Z], i) => { const e = i % 2 ? 1 : -1, from = new T.Vector3(a.px + Math.sin(a.face) * .69 + Math.cos(a.face) * .33 * e, a.h - .1, a.pz + Math.cos(a.face) * .69 - Math.sin(a.face) * .33 * e), to = new T.Vector3(wx(ev.s, X), .4, wz(Z)); if (kind === 3) { tracer(from, to, c, best ? .15 : .1, .16, true); if (i < 3) burst(to.x, .45, to.z, .45, .14, [c, 0xffffff]); } else tracer(from, to, c, best ? .09 : .065, .1); if (i < 2 && kind !== 3) burst(from.x, from.y, from.z, best ? .42 : .3, .07, [0xff8a1f, 0xfff0a0]); });
      }
      if (ev.type === 'bubble') {
        snd(ev.ids ? 'blow' : 'cannon', ev.s, x); const face = Math.atan2(tx - x, tz - z), mx = x + Math.sin(face) * .6, mz = z + Math.cos(face) * .6;
        if (ev.ids) game.sides[ev.s].bugs.filter(b => ev.ids.includes(b.id)).slice(0, 8).forEach((b, i) => floating(mx, .9, mz, wx(ev.s, b.x), .7, wz(b.z), .8, .16 + i * .015, true)); else { puffs(mx, mz, 4, .3, 0xffffff, .7); floating(mx, 1, mz, mx + .2, 1.6, mz - .2, .3, .4); }
      }
      if (ev.type === 'wizard') {
        const f = game.sides[ev.s].frogs.find(q => q.id === ev.id), t = f ? f.tiers : PLAIN, m = FrogArt.lead(t), top = t[m], c = casterHue(t), an = Math.atan2(tx - x, tz - z);
        if (ev.breath) { if (a) { a.kick = 1; a.face = an; } if (!a || !a.puff || seen - a.puff > .55) { snd('breath', ev.s, x); if (a) a.puff = seen; } if (a) a.reach = ev.breath; if (!calm && fx.length < 190 && Math.random() < .5) { finals.embers(x + Math.sin(an) * ev.breath * .75, z + Math.cos(an) * ev.breath * .75, .7, 2, 1.1); burst(tx, .5, tz, .5, .13, [0xff8a1f, 0xfff0a0]); } return; }
        snd('spell', ev.s, x); const X = x - Math.cos(an) * .3 + Math.sin(an) * .5, Z = z + Math.sin(an) * .3 + Math.cos(an) * .5;
        ev.at.forEach((q, i) => finals.bolt(X, .75, Z, wx(ev.s, q[0]), wz(q[1]), c, [t[0] && t[0] >= t[2] ? 1 : 0, 0][0], .24 + top * .035, i)); if (ev.r && fx.length < 190) finals.wait(.1, () => { burst(tx, .5, tz, ev.r * .8, .2, [0xe03a10, 0xff9a1f, 0xfff0a0]); ring(tx, tz, ev.r, 0xffb04a, .25); }); return;
      }
      if (ev.type === 'ninja') {
        const a = actors.get(ev.id), f = game.sides[ev.s].frogs.find(q => q.id === ev.id), t = f ? f.tiers : PLAIN, m = FrogArt.lead(t), top = t[m], c = top > 2 ? [top === 5 ? '#e0a8ff' : '#b06aff', top === 5 ? '#ffd84a' : top === 4 ? '#8fe4ff' : '#ff6a5a', top === 5 ? '#ffb04a' : '#4fe8d8'][m] : '#8fb4ff', hue = parseInt(c.slice(1), 16), n = ev.n % 2 ? -1 : 1, an = Math.atan2(tx - x, tz - z);
        snd(ev.fin ? 'crit' : 'sword', ev.s, tx); if (a) { a.from = [a.px === undefined ? x : a.px, a.pz === undefined ? z : a.pz]; a.dash = 1; a.kick = 1; a.side = n; a.face = an; if (ev.fin) a.whirl = 1; const l = Math.hypot(tx - a.from[0], tz - a.from[1]); if (l > .8 && fx.length < 190) { bp.set(a.from[0], .7, a.from[1]); tracer(bp.clone(), new T.Vector3(tx, .7, tz), hue, .13, .24); } }
        if (fx.length < 210) { finals.cut(tx, tz, an + n * .9, ev.fin ? 2.2 : 1.35, c); burst(tx, .6, tz, ev.fin ? 1.2 : .6, .14, [hue, 0xffffff]); } if (ev.fin) { slash(tx, tz, an, ev.fin + .5, top > 3 ? 3 : 0); ring(tx, tz, ev.fin * 1.3, hue, .3); }
        ev.at.forEach((q, i) => { if (fx.length > 200) return; const X = wx(ev.s, q[0]), Z = wz(q[1]), e = i % 2 ? 1 : -1; if (i) finals.cut(X, Z, e, 1.1, '#b06aff'); else finals.double(t, X, Z, e, .24, 1.25, true); });   // one shadow of him at a time; the other cuts are only cuts
        for (const q of ev.stars) if (fx.length < 200) finals.toss(tx, tz, wx(ev.s, q[0]), wz(q[1]), m === 2 && top === 5); return;
      }
      if (ev.type === 'drum') {
        const f = game.sides[ev.s].frogs.find(q => q.id === ev.id), t = f ? f.tiers : PLAIN, m = FrogArt.lead(t), top = t[m], R = f ? f.st.range : 2.9, c = m === 0 && top > 2 ? top === 5 ? 0x5fd0ff : 0xffb04a : m === 2 && top > 2 ? top === 5 ? 0x6cf5d2 : 0xffd84a : 0xd69aff; snd(ev.boom ? 'boom' : m === 0 && top > 2 ? 'taiko' : m === 1 && top > 2 ? 'kit' : 'drum', ev.s, x);
        if (m === 0 && top > 2) { ring(x, z, R, c, .34); if (ev.boom) { ring(x, z, R * .8, 0xffffff, .28); cracks(x, z, R * .8, c); if (ev.s === ME) shake = Math.max(shake, top === 5 ? .5 : .3); } } else ring(x, z, 1.5, c, .3);
        if (fx.length < 170) ev.at.slice(0, top > 2 ? 8 : 5).forEach(([X, Z]) => burst(wx(ev.s, X), .5, wz(Z), ev.boom ? .8 : .5, .14, [c, 0xffffff])); if (fx.length < 130 && Math.random() < .4) finals.notes(x, 1.1, z, 1, .8);
      }
      if (ev.type === 'sabo') { snd('toss', ev.s, x); if (a) { a.throw = 1; a.kick = 0; a.face = Math.atan2(tx - x, tz - z); } }
      if (ev.type === 'ice') ring(x, z, 2.9, 0xffffff, .4);
    } else if (ev.e === 'tell') { const b = game.sides[ev.s].bugs.find(q => q.id === ev.id); snd('angry', ev.s, x); ring(x, z, 1.7, BossArt.KINGS[b && b.king || 0][2], .7);
    } else if (ev.e === 'king') {
      const mine = ev.s === ME, big = v => { if (mine) shake = Math.max(shake, v); };
      if (ev.kind === 'sting') { snd('boss', ev.s, x); big(.9); for (const [r, c, l] of [[ev.r, 0xff5a2a, .55], [ev.r * .6, 0xffb02e, .45]]) ring(x, z, r, c, l); puffs(x, z, 9, 1.6, 0xffb02e, .6, .6); for (const [X, Z] of ev.at) { burst(wx(ev.s, X), .9, wz(Z), .7, .18, [0xff5a2a, 0xffd23a, 0xffe9a0]); tracer(new T.Vector3(x, 1.9, z), new T.Vector3(wx(ev.s, X), .8, wz(Z)), 0xffa02a, .2, .22); } }
      else if (ev.kind === 'roll') { snd('smash', ev.s, x, 1); big(.6); cracks(x, z, 1.9, 0x3a2a1a); puffs(x, z, 12, 1.5, 0xf3ead2, .2, .5); ring(x, z, 2, 0xffd23a, .35); }
      else if (ev.kind === 'hatch') { snd('crack', ev.s, x); puffs(x, z, 12, 1.4, 0xb4ff8a, .5, .6); ring(x, z, 1.9, 0x8dff6a, .4); }
      else if (ev.kind === 'iron') { snd('tink', ev.s, x); ring(x, z, 1.9, 0xcfe2ff, .4); }
      else if (ev.kind === 'steal') { snd('pay', ev.s, x); for (let i = 0; i < 9 && fx.length < 190; i++) { const o = goldCoin(), X = x + (Math.random() - .5) * 4.4, Z = z + (Math.random() - .5) * 4.4, late = i * .04; scene.add(o); fx.push({ obj: o, t: 0, life: .75, run: k => { const q = Math.max(0, (k - late) / (1 - late)); o.position.set(X + (x - X) * q * q, .4 + Math.sin(q * Math.PI) * 1.8 + q, Z + (z - Z) * q * q); o.rotation.y = q * 12; o.scale.setScalar(k < late ? .01 : .3 - q * .1); } }); } if (mine && playing && ev.n) hint(`Pickpocket took ${ev.n.toLocaleString('en')}! Beat him to get it back`, 2.5); }
      else if (ev.kind === 'dust') { snd('pay', ev.s, x); ring(x, z, 3, 0xffd86a, .6); sparkles(x, z, 10); for (const [X, Z] of ev.at) if (fx.length < 200) { sparkles(wx(ev.s, X), wz(Z), 2); ring(wx(ev.s, X), wz(Z), .8, 0x9cff6a, .45); } }
      else if (ev.kind === 'frost') { snd('tink', ev.s, x); light(ev.s, 0x7ad0ff, .16, 1.2); ring(x, z, 5, 0xd8f6ff, .7); ring(x, z, 3.2, 0x7ad0ff, .55); for (const f of game.sides[ev.s].frogs) if (fx.length < 200) puffs(wx(ev.s, f.x), wz(f.z), 3, .7, 0xd8f6ff, .5, .4); }
      else if (ev.kind === 'dig') { snd('smash', ev.s, x, 1); big(.5); puffs(x, z, 14, 1.3, 0x8a5a34, .3, .8); cracks(x, z, 1.7, 0x4a2e18); }
      else if (ev.kind === 'ghost') { snd('puff', ev.s, x); puffs(x, z, 16, 1.4, 0xa8ffe0, .8, .7); ring(x, z, 1.8, 0xd8fff0, .4); }
      else if (ev.kind === 'doom') { snd('cannon', ev.s, x); const q = S.pathAt(game.map, game.map.track.length), X = wx(ev.s, q[0]), Z = wz(q[1]), o = bit(ball, mat(0xff3a5a), 5), l = Math.hypot(X - x, Z - z); scene.add(o); ring(x, z, 1.6, 0xff3a5a, .35); fx.push({ obj: o, t: 0, life: .55 + l * .03, run: k => { o.position.set(x + (X - x) * k, 1.2 + Math.sin(k * Math.PI) * (1.5 + l * .15), z + (Z - z) * k); o.scale.setScalar(.36); if (k > .96 && !o.userData.hit) { o.userData.hit = 1; burst(X, .7, Z, 1, .2, [0x160a26, 0xff3a5a, 0xffc81e]); if (mine) shake = Math.max(shake, .8); snd('leak', ev.s, X); } } }); }
    } else if (ev.e === 'pop') { soul(ev.s, x, z);
      { const w = actors.get(ev.id); if (w && w.kind.startsWith('bug-trojan')) { snd('crate', ev.s, x); planks(x, z, 14, 1.7); burst(x, .8, z, 1.6, .22, [0x8c5424, 0xffc12e, 0xffffff]); ring(x, z, 2, 0xffc12e, .4); if (ev.s === ME) shake = Math.max(shake, .6); } }
      { const w = actors.get(ev.id); if (w && w.kind.startsWith('bug-king')) { const c = BossArt.KINGS[w.skin || 0]; light(ev.s, c[2], .3, .9); cracks(x, z, 3, c[1]); for (const [r, l] of [[4.2, .7], [3.4, .55]]) ring(x, z, r, c[2], l); burst(x, 1, z, 2.2, .26, [c[1], c[0], c[2]]); if (fx.length < 200) puffs(x, z, 14, 2.8, c[2], .5, 1); if (ev.s === ME) { shake = Math.max(shake, 1.3); if (playing) hint(`${S.KINGS[w.skin || 0].name} is down!`, 2.5); } } }
      { const w = actors.get(ev.id); if (w && w.look >= BeetleArt.FIRST && w.look < WaspArt.FIRST) {      // the boss goes down: everything on the ground feels it
        snd('bossdown', ev.s, x); shed(x, z, w.look, true); shed(x, z, w.look, true); for (const [r, c, l] of [[3, 0xffffff, .4], [2.3, 0xff8a1f, .5], [1.5, 0xffe27a, .35]]) ring(x, z, r, c, l); burst(x, .8, z, 2.3, .26, [0x1b2c63, 0xff8a1f, 0xffffff]); puffs(x, z, 16, 2.2, 0xf3ead2, .2, .5); if (ev.s === ME) shake = Math.max(shake, 1);
      } }
      snd('pop', ev.s, x); if (fx.length > 220) return;
      const was = actors.get(ev.id), color = was && was.look ? AntArt.LOOKS[was.look].shell : ev.color;
      if (ev.big) { const a = Math.random() * 6.28, v = .5 + Math.random() * .7, spin = Math.random() < .5 ? 1 : -1; leave(ev.id, .42, (k, o, y) => { o.position.set(x + Math.cos(a) * v * k, .1 + Math.sin(k * Math.PI * .8) * 1.15, z + Math.sin(a) * v * k); o.rotation.set(-k * 8, y + k * 3 * spin, k * 2 * spin); const q = k < .15 ? 1 + k * 1.6 : 1.24 * (1 - Math.pow((k - .15) / .85, 2)); o.scale.setScalar(Math.max(.01, q)); }); }
      splat(x, .55, z, ev.big ? 3.2 : 1.9, color);
      for (let i = 0; i < (ev.big ? 9 : fx.length > 120 ? 1 : 3); i++) {
        const o = bit(ball, mat(i ? color : ev.color)); scene.add(o); const a = Math.random() * 6.3, v = .6 + Math.random() * (ev.big ? 1.6 : .7);
        fx.push({ obj: o, t: 0, life: .36, run: k => { o.position.set(x + Math.cos(a) * v * k, .5 + Math.sin(k * Math.PI) * .5, z + Math.sin(a) * v * k); o.scale.setScalar(.01 + .14 * (1 - k)); } });
      }
    } else if (ev.e === 'super') { const a = actors.get(ev.id), X = wx(ev.s, ev.tx), Z = wz(ev.tz); if (a) { a.kick = 1; a.face = Math.atan2(X - x, Z - z); a.aimT = .9; a.pick = 1; if (ev.kind === 'loot' || ev.kind === 'emp' || ev.kind === 'crates') a.trick = 1; if (ev.kind === 'volley' || ev.kind === 'airship') a.call = 1; }
      if (ev.kind === 'volley' || ev.kind === 'cannon') { const f = game.sides[ev.s].frogs.find(q => q.id === ev.id); ev.guns = []; if (f && f.army) for (const u of f.army) { const o = actors.get(u.id); if (!o || o.px === undefined || ev.kind === 'cannon' && u.k !== 'titan') continue; o.aim = Math.atan2(X - o.px, Z - o.pz); o.shot = 1; o.busy = 1; ev.guns.push([o.px, o.pz]); } } if (ev.kind === 'airship') { const o = actors.get('ship' + ev.id); if (o) { o.drop = 1; ev.from = o.at; } }
      finals.play(ev, a && a.px !== undefined ? a.px : x, a && a.pz !== undefined ? a.pz : z, ev.at.map(q => [wx(ev.s, q[0]), wz(q[1])]), X, Z);
    } else if (ev.e === 'home') { const a = actors.get(ev.id), f = game.sides[ev.s].frogs.find(q => q.id === ev.id); if (!f) return; const X = wx(ev.s, f.x), Z = wz(f.z); snd('poof', ev.s, x); if (fx.length < 170) { puffs(x, z, 5, .5, 0xe4def4, .35, .5); puffs(X, Z, 5, .55, 0xe4def4, .3, .5); } if (a) { a.dash = 0; a.up = Math.max(a.up || 0, .45); a.kick = 0; }
    } else if (ev.e === 'smoke') { const f = game.sides[ev.s].frogs.find(q => q.id === ev.id); snd('smoke', ev.s, x); finals.smoke(x, z, ev.r, f && f.tiers[2] === 5);
    } else if (ev.e === 'nin') { const a = actors.get(ev.id), f = game.sides[ev.s].frogs.find(q => q.id === ev.id), t = f ? f.tiers : PLAIN; if (a) { a.pick = 1; a.up = .6; } finals.nin(ev, a && a.px !== undefined ? a.px : x, a && a.pz !== undefined ? a.pz : z, ev.at.map(q => [wx(ev.s, q[0]), wz(q[1])]), t, game.sides[ev.s].bugs.filter(b => b.d > .5).map(b => [wx(ev.s, b.x), wz(b.z)])); if (a && ev.kind === 'cuts') a.gone = S.CUTS; if (ev.s === ME) shake = Math.max(shake, .4);
    } else if (ev.e === 'echo') { if (fx.length < 170) { burst(x, .7, z, .75, .16, [0x2b93cc, 0x9fe8ff, 0xffffff]); ring(x, z, .75, 0x9fe8ff, .3); } if (Math.random() < .4) snd('echo', ev.s, x);
    } else if (ev.e === 'wall') { const a = actors.get(ev.id); if (a) a.cast = .6; snd('flare', ev.s, x); finals.embers(x, z, 1.1, 5, 1.3);
    } else if (ev.e === 'zone') { const a = actors.get(ev.id); if (a) a.cast = .6; snd('slowtime', ev.s, x); ring(x, z, ev.r * 1.2, 0x9fe8ff, .5);
    } else if (ev.e === 'hex') { const a = actors.get(ev.id); if (a) a.cast = .6; snd('hex', ev.s, x); for (const q of ev.at) { const X = wx(ev.s, q[0]), Z = wz(q[1]); tracer(new T.Vector3(x, 1.2, z), new T.Vector3(X, .5, Z), 0xf67ad8, .12, .2); finals.hexed(X, Z); }
    } else if (ev.e === 'drake') { const o = actors.get('drake' + ev.id); if (o) o.spit = 1; const X = wx(ev.s, ev.tx), Z = wz(ev.tz), at = o && o.at || [x, 1.2, z]; snd('spit', ev.s, x); finals.bolt(at[0], at[1], at[2], X, Z, 0xff7a1e, 1, .4, 0); if (fx.length < 190) finals.wait(.1, () => { burst(X, .5, Z, ev.r, .22, [0xe03a10, 0xff9a1f, 0xfff0a0]); ring(X, Z, ev.r, 0xffb04a, .25); });
    } else if (ev.e === 'wiz') { const a = actors.get(ev.id), f = game.sides[ev.s].frogs.find(q => q.id === ev.id); if (a) { a.cast = 1.2; a.up = .5; } finals.wiz(ev, x, z, ev.at.map(q => [wx(ev.s, q[0]), wz(q[1])])); if (ev.s === ME) shake = Math.max(shake, .4);
    } else if (ev.e === 'meteor') { snd('smash', ev.s, x, 1); finals.blast(x, z, ev.r * .8); if (ev.s === ME) shake = Math.max(shake, ev.r > 2.5 ? 1.2 : .6);
    } else if (ev.e === 'tick') { finals.tick(ev.s, ev.big, ev.at.map(q => [wx(ev.s, q[0]), wz(q[1])])); if (ev.big && ev.s === ME) shake = 1;
    } else if (ev.e === 'sheath') { finals.sheath(ev.s, ev.at.map(q => [wx(ev.s, q[0]), wz(q[1])])); if (ev.s === ME) shake = 1.3;
    } else if (ev.e === 'rockets') { const a = actors.get(ev.id); if (a) a.kick = 1; snd('rockets', ev.s, x);
    } else if (ev.e === 'air') { const a = actors.get(ev.id); if (a) { a.kick = 1; if (ev.kind === 'warp') a.flash = 1; } const c = { carpet: 0xff8a2a, nuke: 0xff3a2a, squad: 0x8fd0ff, warp: 0x6ff2ff, hole: 0xc060ff }[ev.kind]; light(ev.s, c, .2, .6); { const f = game.sides[ev.s].frogs.find(q => q.id === ev.id); if (ev.kind === 'carpet') finals.carpet(ev.s, f ? f.tiers : [4, 0, 0], x, z); if (ev.kind === 'nuke') { finals.dark(ev.s, 1.55, .5, 0x2a0406); finals.flight(ev.s, [5, 0, 0], [x + side1(ev.s) * -7, z + 13], [x + side1(ev.s) * 7, z - 13], 1.2, 1.5); } if (ev.kind === 'hole') finals.dark(ev.s, 4.1, .5, 0x0a0224); if (ev.kind === 'squad') finals.dark(ev.s, .8 * ev.waves + 1, .22, 0x0a1a3a); } snd({ carpet: 'flyby', nuke: 'siren', squad: 'flyby', warp: 'warp', hole: 'hole' }[ev.kind], ev.s, x); if (ev.kind === 'squad') for (let i = 1; i < ev.waves; i++) finals.wait(i * .8, () => snd('flyby', ev.s, x)); if (ev.s === ME) shake = Math.max(shake, .5);
    } else if (ev.e === 'arcs') { if (fx.length > 185) return; const c = jetColor((game.sides[ev.s].frogs.find(q => q.id === ev.id) || { tiers: [0, 0, 4] }).tiers); for (const q of ev.at) { finals.zigzag([new T.Vector3(wx(ev.s, q[0]), .6, wz(q[1])), new T.Vector3(wx(ev.s, q[2]), .6, wz(q[3]))], c, .11, .2); burst(wx(ev.s, q[2]), .6, wz(q[3]), .5, .13, [c, 0xffffff]); }
    } else if (ev.e === 'nuke') { finals.nuke(ev.s, x, z); if (ev.s === ME) shake = 1.5;
    } else if (ev.e === 'collapse') { finals.collapse(ev.s, x, z, ev.r); if (ev.s === ME) shake = Math.max(shake, 1);
    } else if (ev.e === 'blast' && ev.stick) {
      snd('pop2', ev.s, x); const f = game.sides[ev.s].frogs.filter(q => q.type === 'sabo').sort((p, q) => q.spent - p.spent)[0], c = f ? SaboArt.color(f.tiers) : 0; if (fx.length < 170) { const C = c === 0xa4e82a ? [0x3f8a10, 0xa4e82a, 0xf4ffb0] : c === 0xffc12e ? [0xc87a10, 0xffc12e, 0xffffff] : [0xe0400f, 0xffa21a, 0xfff2a0]; burst(x, .6, z, ev.r * .85, .22, C); ring(x, z, ev.r * 1.1, C[1], .28); puffs(x, z, 4, ev.r * .7, c === 0xa4e82a ? 0xa4e82a : 0x6a6472, .35, .7); if (c === 0xffc12e && Math.random() < .5) sparkles(x, z, 3); }
    } else if (ev.e === 'blast') { snd('smash', ev.s, x, 1); if (fx.length < 170) { burst(x, .55, z, ev.r * .6, .24, [0xe03a10, 0xff9a1f, 0xfff0a0]); ring(x, z, ev.r * 1.1, 0xffb04a, .3); puffs(x, z, 5, ev.r * .8, 0x6a6472, .3, .7); } if (ev.big) { finals.pillar(x, z, 1.3, .6); finals.embers(x, z, 1.3, 4, 1.8); } if (ev.r > 1.3 && ev.s === ME) shake = Math.max(shake, .45);
    } else if (ev.e === 'gust') { snd('gust', ev.s, x); for (const [r, l] of [[1.25, .5], [.95, .4], [.6, .3]]) ring(x, z, ev.r * r, l > .4 ? 0xbfe6ff : 0xffffff, l); puffs(x, z, 10, ev.r, 0xf3ead2, .1, .3);
    } else if (ev.e === 'zap') { if (fx.length > 160) return; const f = game.sides[ev.s].frogs.find(q => q.id === ev.id), best = f && f.wing.length > 2; snd('laser', ev.s, x); tracer(new T.Vector3(x, 1.15, z), new T.Vector3(wx(ev.s, ev.tx), .4, wz(ev.tz)), best ? 0xff6ad8 : 0x8cf03c, .07, .13, true);
    } else if (ev.e === 'drop') { const a = actors.get(ev.id); if (a) a.up = 1; snd('ability', ev.s, x); abilityShow(ev, x, z);
    } else if (ev.e === 'hit') { const a = actors.get(ev.id); if (a && !(a.hit > 0)) { a.hit = 1; if (!calm && fx.length < 80) film(a.obj.position.x + Math.random() * .3 - .15, .75, a.obj.position.z + Math.random() * .3 - .15, .95, .13, 2, 'h', PopArt.spark); } }   // fast licks don't freeze it in the flinch
    else if (ev.e === 'bounce') { snd('tink', ev.s, x); if (fx.length < 60) burst(x, .8, z, .5, .1, [0xffffff, 0xffd84a]); }
    else if (ev.e === 'place') { const f = game.sides[ev.s].frogs.find(f => f.id === ev.id); if (!f) return; const n = f.level ? HeroArt.look(f.level) : 0, t = dressed(ev.s, f.type), a = actors.get(ev.id) || actor(ev.id, 'frog-' + t + (f.level ? n : PLAIN.join('')), () => frogModel(t, PLAIN, n)); a.born = 1; if (f.level) { snd('hero', ev.s, x); beam(x, z, 0xffd84a, 3); sparkles(x, z, 14); if (ev.s === ME) hint(S.HEROES[f.type].name + ' is here! He levels up by himself', 3); } snd('place', ev.s, x); fx.push({ obj: new T.Object3D(), t: 0, life: .15, run: () => {}, end: () => { const k = S.sizeOf(f.type) / S.FROG_R; puffs(x, z, 9, .95 * k, 0xf3ead2, .1); ring(x, z, 1.15 * k, 0xffffff, .3); if (onWater(f.x, f.z)) { wet(x, z, 12, 1.5 * k); ring(x, z, 1.7 * k, 0xbfeaff, .5); } } }); }
    else if (ev.e === 'upgrade') { const a = actors.get(ev.id); if (a) a.up = 1; { const f = game.sides[ev.s].frogs.find(q => q.id === ev.id), lv = f ? Math.max(...f.tiers) : 1, c = f ? [0xff8a4a, 0xffd24a, 0x5fe8ff][FrogArt.lead(f.tiers)] : 0xffe768; snd('upgrade', ev.s, x, lv / 5); beam(x, z, c, 1.6 + lv * .5); ring(x, z, 1.1 + lv * .25, c, .45); if (lv > 3) { ring(x, z, 3, 0xffffff, .6); if (ev.s === ME) shake = .8; } sparkles(x, z, 10 + lv * 3); burst(x, .7, z, 1.15, .16, [0xffffff]); if (lv === 5 && f) { const i = FrogArt.lead(f.tiers), c5 = CIRCLE[i]; showcase(ev.s, c5, true); beam(x, z, c5, 7); waves(x, z, [[2.6, 0xffffff, .5], [4, c5, .7], [5.5, 0xffffff, .85]]); shower(ev.s, 34, glint(c5), .5, true); snd('ability', ev.s, x); } } }
    else if (ev.e === 'level') {
      const a = actors.get(ev.id), f = S.heroOf(game.sides[ev.s]), mine = ev.s === ME && playing; if (!f) return; if (a) a.up = 1; const D = S.HEROES[f.type], big = D.abilities.find(q => q.level === ev.n), top = big || ev.n === S.TOP_LEVEL;
      snd('level', ev.s, x, top ? 1 : 0); beam(x, z, 0xffd84a, top ? 4.2 : 2.4); ring(x, z, top ? 2.4 : 1.4, 0xffd84a, .5); sparkles(x, z, top ? 24 : 12); burst(x, .7, z, 1.15, .16, [0xffffff]); if (top && ev.s === ME) shake = .7;
      if (mine) { hint(big ? `${D.name} learned ${big.name}!` : `${D.name} is level ${ev.n}: ${D.levels[ev.n - 2].info.replace(/^./, c => c.toLowerCase())}`, big ? 4 : 2.6); ready(f); if (selected === f.id && !booked) buildPanel(); }
    } else if (ev.e === 'grow') {
      const a = actors.get(ev.id); if (a) a.pick = 1; if (ev.s === ME && playing && !picked && told < 3 && ++told) hint(matchMedia('(pointer: coarse)').matches ? 'Swipe over many gold lilies in one go for extra cash!' : 'Sweep the mouse over many gold lilies in one go for extra cash!', 4);
    } else if (ev.e === 'earn') {
      const big = ev.how === 'bank' || ev.how === 'loan' || ev.how === 'bonus'; if (ev.s === ME || big) money(x, z, ev.n, big); if (big && ev.how === 'bonus') { shower(ev.s, 26, goldCoin, .28); waves(x, z, [[2.4, 0xffd84a, .5], [1.6, 0xffffff, .4]]); } if (ev.how === 'loan') abilityShow(ev, x, z); if (big) { snd('sell', ev.s, x); sparkles(x, z, 14); beam(x, z, 0xffd84a, 3); } else {                                                         // a lily: a coin for each, and a longer streak sounds and looks richer
        const run = ev.run || 0, duck = ev.how === 'duck'; if (duck) { let l = 1e9, best = null; const f = game.sides[ev.s].frogs.find(q => q.id === ev.by); for (const u of f && f.ducks || []) { const d = Math.hypot(u.x - ev.x, u.z - ev.z); if (d < l) { l = d; best = actors.get(u.id); } } if (best) best.flap = 1; snd('quack', ev.s, x, 0, .6); }
        snd(run > 1 ? 'streak' : 'coin', ev.s, x, run); flip(x, z, run > 7 ? 3 : run > 3 ? 2 : 1); if (ev.s === ME) { burst(x, .5, z, .5 + Math.min(10, run) * .05, .16, [0xffc12e, 0xffffff]); if (run === 11) { ring(x, z, 2.2, 0xffd84a, .4); sparkles(x, z, 8); } } if (run === 6) { const a = actors.get(ev.by); if (a) a.up = Math.max(a.up || 0, .8); }
        if (ev.bursts) { snd('rainbow', ev.s, x); RAINBOW.slice(0, calm ? 1 : 6).forEach((c, i) => ring(x, z, .8 + i * .26, c, .3 + i * .05)); burst(x, .5, z, 1.2, .2, [RAINBOW[0], RAINBOW[3], RAINBOW[4]]); sparkles(x, z, 6); }
      }
      if (big && ev.s === ME && selected === ev.id && !booked) buildPanel();
    } else if (ev.e === 'mow') {                                       // the blades bite: straw flies, and now and then the money is shown in one sum
      const a = actors.get(ev.id); if (a) { a.cut = 1; a.sum = (a.sum || 0) + ev.n; if (ev.n) flip(x, z, 1); if (a.sum && seen - (a.said || 0) > .9) { if (ev.s === ME) money(x, z, a.sum); a.sum = 0; a.said = seen; } } snd('mow', ev.s, x); const w = a && a.turn || 0; straws(x + Math.sin(w) * .8, z + Math.cos(w) * .8, calm ? 0 : 4, Math.sin(w), Math.cos(w));
    } else if (ev.e === 'touch') {
      if (fx.length < 170) { flip(x, z, 2); burst(x, .5, z, .7, .18, [0xffc12e, 0xfff3b4, 0xffffff]); if (ev.s === ME && !(seen - (labels.gold || 0) < .12)) { labels.gold = seen; money(x, z, ev.n); } } snd('coin', ev.s, x);
    } else if (ev.e === 'pour') { abilityShow(ev, x, z);
    } else if (ev.e === 'bash') {
      const a = actors.get(ev.id), near = game.sides[ev.s].bugs.map(b => [b, Math.hypot(b.x - ev.x, b.z - ev.z)]).sort((p, q) => p[1] - q[1])[0]; if (a) { a.bash = 1; if (near) a.face = Math.atan2(wx(ev.s, near[0].x) - x, wz(near[0].z) - z); }
      snd('bash', ev.s, x); for (const [r, c, l] of [[3.3, 0xffffff, .34], [2.7, 0x7fd0ff, .42], [1.6, 0xffd84a, .3]]) ring(x, z, r * ((S.heroOf(game.sides[ev.s]) || {}).level >= 6 ? 1.3 : 1), c, l); puffs(x, z, 14, 2.6, 0xf3ead2, .15, .4); burst(x, .8, z, 1.7, .2, [0x1b3f8a, 0x7fd0ff, 0xffffff]); if (ev.s === ME) shake = .95;
      { const h = S.heroOf(game.sides[ev.s]), best = h && h.level >= 13; showcase(ev.s, 0x5fb4ff, best); cracks(x, z, best ? 4.4 : 3.4, 0x1c3f6a); cracks(x, z, best ? 4 : 3, 0xbfe6ff); beam(x, z, 0x7fd0ff, best ? 5 : 3.5); if (best) waves(x, z, [[5, 0x7fd0ff, .6], [6.5, 0xffffff, .75]]); }
    } else if (ev.e === 'form') {
      snd('shift', ev.s, x); ring(x, z, 1.7, GLOW[2], .35); burst(x, .8, z, 1.2, .16, [0x4fe8ff, 0xffffff]); puffs(x, z, 7, .9, 0xe8edf4, .15, .4); if (ev.s === ME && playing && selected === ev.id && !booked) buildPanel();
    } else if (ev.e === 'magnet') { const h = S.heroOf(game.sides[ev.s]), best = h && h.level >= 13; snd('magnet', ev.s, x); light(ev.s, 0x2f8cf0, best ? .3 : .2, .7); for (let i = 0; i < 4; i++) drawIn(x, z, 5, i % 2 ? 0xff5a4a : 0x5fd8ff, .55, i * .13); beam(x, z, 0x5fd8ff, 3.5); if (!calm) for (const b of game.sides[ev.s].bugs.filter(b => !b.dead && Math.hypot(b.x - ev.x, b.z - ev.z) < 4.6).slice(0, 7)) finals.zigzag([new T.Vector3(x, .9, z), new T.Vector3(wx(ev.s, b.x), .5, wz(b.z))], 0x5fd8ff, .1, .4); if (best) shed(x, z, 1, true); if (ev.s === ME) shake = .6;
    } else if (ev.e === 'mega') { const q = game.sides[ev.s].hero.run; snd('shift', ev.s, x); snd('rockets', ev.s, x); beam(x, z, 0xffa02a, 5); ring(x, z, 2, 0xffffff, .4); puffs(x, z, 12, 1.4, 0xe8edf4, .15, .5); if (q) { const X = wx(ev.s, q.x), Z = wz(q.z); for (let i = 0; i < 3; i++) drawIn(X, Z, S.GIANT, i % 2 ? 0xffffff : 0xff5a2a, .5, i * .1); }
    } else if (ev.e === 'crash') { snd('stomp', ev.s, x); light(ev.s, 0xff7a2a, .3, .7); cracks(x, z, 3.4, 0x3a2418); cracks(x, z, 2.8, 0xffb04a); waves(x, z, [[S.GIANT, 0xffb04a, .5], [S.GIANT * .75, 0xffffff, .4], [4.4, 0xffffff, .65]]); puffs(x, z, 18, 2.8, 0xf3ead2, .2, .6); for (let i = 0; i < 6; i++) { const w = i * 1.047 + .3; burst(x + Math.cos(w) * 2.3, .4, z + Math.sin(w) * 2, .85, .22, [0xc2300c, 0xffa02a, 0xffffff]); } if (ev.s === ME) shake = 1.3;
    } else if (ev.e === 'punch') {                                    // a fist into the ground, and his chest light burns the toughest of them
      const a = actors.get(ev.id), X = wx(ev.s, ev.at[0][0]), Z = wz(ev.at[0][1]), w = Math.atan2(X - x, Z - z), h = S.heroOf(game.sides[ev.s]), c = GLOW[h ? HeroArt.look(h.level) : 2]; if (a) { a.kick = 1; a.hand = (a.hand || 0) + 1; a.face = w; } snd('smash', ev.s, x, 1); snd('laser', ev.s, x);
      const px = x + Math.sin(w) * 2.1, pz = z + Math.cos(w) * 2.1; ring(px, pz, 1.7, 0xffc05a, .3); ring(x, z, S.GIANT, 0xffffff, .4); puffs(px, pz, 6, 1.1, 0xf3ead2, .15, .4); if (fx.length < 170) { burst(px, .4, pz, 1, .16, [0xc2300c, 0xffa02a, 0xffffff]); const from = new T.Vector3(x + Math.sin(w) * .85, .85, z + Math.cos(w) * .85); ev.at.slice(0, 3).forEach(q => { const t = new T.Vector3(wx(ev.s, q[0]), .4, wz(q[1])); finals.pole(from, t, c, .22, k => .13 * (1 - k)); burst(t.x, .5, t.z, .8, .16, [0x1484d8, c, 0xffffff]); }); } if (ev.s === ME) shake = Math.max(shake, .35);
    } else if (ev.e === 'raise' && S.TROOPS[ev.k]) {
      const a = actors.get(ev.by), K = S.TROOPS[ev.k]; if (a && !(a.cast > 0)) a.call = 1; snd(K.drop ? 'chute' : K.mid ? 'roller' : 'whistle', ev.s, x, 0, a && a.cast > 0 ? .4 : .8); if (!K.drop && a && fx.length < 150) puffs(wx(ev.s, S.FIELD.w) ? a.obj.position.x : x, a.obj.position.z + .3, 2, .4, 0xf3ead2, .1, .3); if (ev.k === 'titan') { ring(x, z, 2, 0xffc12e, .45); beam(x, z, 0xffc12e, 3); }
    } else if (ev.e === 'crumble' && S.TROOPS[ev.k]) {                 // out of shells, or time to go home: a hop, and away
      const w = Math.random() < .5 ? 1 : -1, tank = TroopArt.isTank(ev.k), jet = ev.k === 'jetpack'; if (fx.length < 190) leave(ev.id, tank ? .6 : .5, (k, o, y) => { if (jet) { o.position.set(x + w * k * .8, .42 + k * k * 6, z); o.rotation.set(0, y, -w * k * .3); o.scale.setScalar(Math.max(.01, 1 - k * .5)); } else if (tank) { o.position.set(x, 0, z); o.scale.set(1 + Math.sin(k * 9) * .06 * (1 - k), Math.max(.01, 1 - k * k), 1 + Math.sin(k * 9) * .06 * (1 - k)); } else { o.position.set(x + w * k * .9, Math.sin(Math.min(1, k * 1.25) * Math.PI) * .8, z + k * .2); o.rotation.set(0, y + w * k * 6, 0); o.scale.setScalar(k < .55 ? 1 : Math.max(.01, 1 - (k - .55) / .45)); } }); if (fx.length < 170) puffs(x, z, tank ? 6 : 2, tank ? .7 : .3, tank ? 0x8a8494 : 0xf3ead2, .2, .6);
    } else if (ev.e === 'order') { const a = actors.get(ev.id), f = game.sides[ev.s].frogs.find(q => q.id === ev.id); if (a) a.cast = 1; snd('whistle', ev.s, x); if (f) f.army.forEach((u, i) => { const o = actors.get(u.id); if (o) { o.hop = 1 + i % 5 * .16; if (!calm && fx.length < 170) sparkles(o.obj.position.x, o.obj.position.z, 2); } });
    } else if (ev.e === 'rally') { const a = actors.get(ev.id); if (a) a.cast = 1; if (ev.s === ME) { snd('whistle', ev.s, x); if (!ev.home) { finals.wait(.2, () => snd('crate', ev.s, x)); finals.wait(.22, () => { ring(x, z, 1, 0xffffff, .3); puffs(x, z, 6, .6, 0xf3ead2, .1, .3); }); } }
    } else if (ev.e === 'call') {
      const a = actors.get(ev.id), f = game.sides[ev.s].frogs.find(q => q.id === ev.id), best = f && Math.max(...f.tiers) === 5; if (a) { a.cast = 1; if (ev.guns) a.gun = 1; } snd(ev.guns ? 'barrage' : 'bugle', ev.s, x); showcase(ev.s, ev.guns ? 0xff7a2a : ev.wide ? 0x5fb4ff : 0xffc12e, best); waves(x, z, best ? [[6, 0xffd84a, .6], [4, 0xffffff, .5]] : [[4, 0xffd84a, .5]]); if (ev.wide && !calm) for (let i = 0; i < 2; i++) finals.wait(i * .25, () => finals.flight(ev.s, [i ? 3 : 4, 0, 0], [wx(ev.s, S.FIELD.w / 2) - 9, wz(4 + i * 6)], [wx(ev.s, S.FIELD.w / 2) + 9, wz(3 + i * 6)], .85, 1.1));
    } else if (ev.e === 'rob') { stolen(ev, wx(1 - ev.s, ev.x), z);
    } else if (ev.e === 'jam') {
      const a = actors.get(ev.by), X = wx(1 - ev.s, ev.x); if (a) a.trick = 1; snd('jam', ev.s, x); burst(X, 1.3, z, .7, .16, [0xffb01a, 0xffee6a, 0xffffff]);
      ev.at.forEach((q, i) => { const A = wx(ev.s, q[0]), B = wz(q[1]), t = actors.get(ev.ids[i]); if (t) t.jammed = seen + ev.time; finals.wait(calm ? 0 : i * .09, () => { if (fx.length > 205) return; const m = (X + A) / 2; finals.zigzag([new T.Vector3(X, 1.3, z), new T.Vector3(m, 2.1, (z + B) / 2 - .3), new T.Vector3(A, .8, B)], 0xffe04a, .1, .3); burst(A, .8, B, 1, .18, [0xffb01a, 0xffee6a, 0xffffff]); ring(A, B, 1.2, 0xffe04a, .4); puffs(A, B, 4, .5, 0x6a6472, .9, .8); }); });
      if (ev.s === ME && playing && !told2.jam) { told2.jam = 1; hint('Jammed! Your best frog is out for a moment', 2.6); }
    } else if (ev.e === 'ship') { const a = actors.get(ev.by), X = wx(1 - ev.s, ev.x); if (a) a.trick = 1; puffs(X, z, 4, .5, 0xe8d2a8, .5, .5); snd('crate', ev.s, x); smuggled(ev.s); if (ev.s === ME && playing && !told2.ship) { told2.ship = 1; hint('Their Saboteur smuggles bugs onto your path!', 2.6); }
    } else if (ev.e === 'dark') { const a = actors.get(ev.by), X = wx(1 - ev.s, ev.x), C = wx(ev.s, S.FIELD.w / 2); if (a) a.trick = 1; snd('dark', ev.s, x); finals.dark(ev.s, ev.time, .42, 0x060a24); if (!calm) { for (let i = 0; i < 5; i++) finals.wait(i * .07, () => finals.zigzag([new T.Vector3(X, 1.4, z), new T.Vector3((X + C) / 2, 3 + i * .2, z - 1), new T.Vector3(C + (i - 2) * 2.2, .4, wz(2.5 + i * 2.6))], i % 2 ? 0xffffff : 0xffe04a, .12, .32)); for (const f of game.sides[ev.s].frogs) if (fx.length < 190) puffs(wx(ev.s, f.x), wz(f.z), 2, .4, 0x6a6472, 1, .7); } if (ev.s === ME) { shake = Math.max(shake, .7); if (playing) hint(`Lights out! Your frogs work at half speed for ${ev.time} s`, 3); }
    } else if (ev.e === 'trojan') { const a = actors.get(ev.by), X = wx(1 - ev.s, ev.x), p = S.pathAt(game.map, .6); if (a) a.trick = 1; snd('trojan', ev.s, x); planks(X, z, 8, 1); beam(X, z, 0xffc12e, 3); ring(wx(ev.s, p[0]), wz(p[1]), 1.8, 0xffc12e, .5); if (playing) hint(ev.s === ME ? 'A wooden frog rolls your way, and it is full of ants!' : 'Your wooden frog is on its way', 3);
    } else if (ev.e === 'raise') {
      const a = actors.get(ev.by), big = ev.k === 'giant' || ev.k === 'rider'; if (a) a.call = 1; snd('raise', ev.s, x, big ? 1 : 0); if (fx.length < 170) { ring(x, z, big ? 1.8 : 1.15, 0x9cff3a, .4); puffs(x, z, big ? 9 : 4, big ? 1 : .5, 0x7a5a48, .15, .4); finals.dirt(x, z, big ? 8 : 5, big ? 1.3 : .9); } if (big && ev.k === 'giant') { cracks(x, z, 1.6, 0x9cff3a); beam(x, z, 0x9cff3a, 3); if (ev.s === ME) shake = Math.max(shake, .4); }
    } else if (ev.e === 'again') { snd('crumble', ev.s, x); const a = actors.get(ev.id); fallApart(a, x, z, .8); if (a) { a.kick = 0; a.risen = 1; } if (!calm && fx.length < 170) for (let i = 0; i < 3; i++) wisp(x + (Math.random() - .5) * .5, .2, z, .45, .7);
    } else if (ev.e === 'crumble') { snd('crumble', ev.s, x); if (ev.k !== 'bomber' && fx.length < 180) { if (!fallApart(actors.get(ev.id), x, z, ev.k === 'giant' ? 1.5 : 1)) finals.fall(x, z, ev.k === 'giant' ? 1.6 : .8, ev.k === 'giant' ? 8 : 4); if (!calm) for (let i = 0; i < 3; i++) wisp(x + (Math.random() - .5) * .4, .3, z, .5, .7); }
    } else if (ev.e === 'bone') {
      const a = actors.get(ev.id), at = ev.at.map(q => [wx(ev.s, q[0]), wz(q[1])]), [X, Z] = at[0], w = Math.atan2(X - x, Z - z), full = fx.length > 170; if (S.TROOPS[ev.k]) { troopShot(ev, a, x, z, at); return; } if (a) { a.kick = 1; a.own = !!ev.sp; if (Math.hypot(X - x, Z - z) > .1) a.face = w; } if (ev.sp) { ownMove(ev, x, z, at, w); return; }
      if (ev.k === 'archer') { snd('arrow', ev.s, x); at.forEach(([X, Z]) => { if (fx.length < 190) finals.arrow(new T.Vector3(x + Math.sin(w) * .4, .5, z + Math.cos(w) * .4), new T.Vector3(X, .45, Z)); }); }
      else if (ev.k === 'mage') { snd('ice', ev.s, X); if (full) return; tracer(new T.Vector3(x + Math.sin(w) * .4, .8, z + Math.cos(w) * .4), new T.Vector3(X, .45, Z), 0x7fe8ff, .17, .22); finals.frost(X, Z, 1.4); }
      else if (ev.k === 'bomber') { snd('smash', ev.s, x); ring(X, Z, 1.7, 0xffffff, .22); ring(X, Z, 1.35, 0xffa21a, .3); burst(X, .5, Z, 1.55, .26, [0xc2330c, 0xffa21a, 0xfff2a0]); puffs(X, Z, 6, 1.1, 0x4a4456, .35, 1); }
      else if (ev.k === 'giant') { snd('smash', ev.s, X, 1); if (ev.s === ME) shake = Math.max(shake, .45); ring(X, Z, 2, 0xf6eed6, .3); cracks(X, Z, 1.7, 0x2f9a1c); burst(X, .4, Z, 1.6, .2, [0x2f9a1c, 0x9cff3a, 0xffffff]); puffs(X, Z, 8, 1.7, 0xd8c8a8, .15, .4); finals.dirt(X, Z, 7, 1.4); }
      else if (ev.k === 'rider') { snd('bonk', ev.s, x); if (!full) burst(X, .5, Z, .9, .16, [0x2f9a1c, 0xd8ff62, 0xffffff]); }
      else { snd(ev.k === 'knight' ? 'sword' : 'bonk', ev.s, x, 0, .7); if (!full) { finals.cut(X, Z, w, ev.k === 'knight' ? 1.5 : .95, ev.k === 'knight' ? '#ffd84a' : '#9cff3a'); burst(X, .5, Z, .55, .13, [0xffffff, 0xd8ff62]); } }
    } else if (ev.e === 'horde') { const h = S.heroOf(game.sides[ev.s]), best = h && h.level >= 13, a = actors.get(ev.id); if (a) a.cast = 1; snd('horde', ev.s, x); beam(x, z, 0x9cff3a, best ? 6 : 4); ring(x, z, 2.4, 0x9cff3a, .5); light(ev.s, 0x3fae2a, .3, .7); if (!calm) for (let i = 0; i < 14; i++) { const w = i * .45; wisp(x + Math.cos(w) * 1.2, .1 + i * .06, z + Math.sin(w) * 1.2, .6, .9); } if (best) waves(x, z, [[4, 0x9cff3a, .5], [6, 0xffffff, .7]]); if (ev.s === ME) shake = .8;
    } else if (ev.e === 'dragon') { snd('dragon', ev.s, x); beam(x, z, 0x9cff3a, 6); light(ev.s, 0x3fae2a, .35, 1.1); const e = game.map.nest, X = wx(ev.s, e[0]), Z = wz(e[1]); waves(x, z, [[3, 0x9cff3a, .5], [5.5, 0xffffff, .7]]); cracks(X, Z, 3, 0x9cff3a); beam(X, Z, 0x9cff3a, 7); finals.dirt(X, Z, 12, 2.4); puffs(X, Z, 12, 1.8, 0x7a5a48, .2, .7); if (ev.s === ME) shake = 1.1;
    } else if (ev.e === 'party') {
      const h = S.heroOf(game.sides[ev.s]), best = h && h.level >= 13, a = actors.get(ev.id), R = h && h.level >= 6 ? 5 : 3.9; if (a) a.party = 1; snd('party', ev.s, x); finals.floorShow(x, z, R, best ? 2.6 : 2.1); finals.DISCO.forEach((c, i) => finals.wait(i * .09, () => ring(x, z, R * (1.05 - i * .12), c, .6))); finals.notes(x, .9, z, best ? 18 : 12, R); burst(x, .9, z, 1.6, .2, [0xff3d9a, 0xffd23a, 0xffffff]); if (ev.s === ME) shake = .7; if (best) waves(x, z, [[5, 0xff6ab8, .6], [6.5, 0x4fe4ff, .75]]);
    } else if (ev.e === 'solo') { snd('solo', ev.s, x); finals.stage(ev.s, game.sides[ev.s].hero.run ? game.sides[ev.s].hero.run.d : 6, x, z); beam(x, z, 0xff6ab8, 5); finals.notes(x, 1, z, 12, 3); if (ev.s === ME) shake = .8; waves(x, z, [[4, 0xff3d9a, .5], [6.5, 0x4fe4ff, .7]]);
    } else if (ev.e === 'strike') { snd('thunder', ev.s, x); const a = actors.get(ev.id); if (a) a.kick = Math.max(a.kick, .5); ev.at.forEach((q, i) => { const X = wx(ev.s, q[0]), Z = wz(q[1]), c = finals.DISCO[(i + Math.floor(seen * 3)) % 5]; if (fx.length > 210) return; finals.zigzag([new T.Vector3(X + Math.random() * 1.6 - .8, 5.5, Z - 3.4), new T.Vector3(X, .5, Z)], c, .13, .28); burst(X, .6, Z, .85, .17, [c, 0xffffff]); });
    } else if (ev.e === 'charge') { snd('charge', ev.s, x); beam(x, z, 0xffd84a, 4); ring(x, z, 2, 0xffffff, .4); puffs(x, z, 10, 1, 0xf3ead2, .1); if (ev.s === ME) shake = .8; const h = S.heroOf(game.sides[ev.s]), best = h && h.level >= 17; showcase(ev.s, 0xffb81f, best); shower(ev.s, best ? 44 : 24, glint(0xffe678), .4, true); if (best) waves(x, z, [[4, 0xffd84a, .5], [6, 0xffffff, .7]]); }
    else if (ev.e === 'sell') { snd('sell', ev.s, x); leave(ev.id, .32, (k, o) => { o.position.y = Math.sin(k * Math.PI * .5) * .9; o.rotation.y = k * 7; o.scale.setScalar(Math.max(.01, k < .25 ? 1 + k * .6 : 1.15 * (1 - (k - .25) / .75))); }); puffs(x, z, 10, .8, 0xffffff, .3, .5); sparkles(x, z, 7); }
    else if (ev.e === 'ability') { { const f = game.sides[ev.s].frogs.find(q => q.id === ev.id); snd(f && f.st.fast ? 'roll' : 'ability', ev.s, x); } beam(x, z, 0xffd84a, 4.5); sparkles(x, z, 16); abilityShow(ev, x, z); }
    else if (ev.e === 'popb') { snd(ev.r ? 'burst' : 'popb', ev.s, x); if (fx.length < 110) { ring(x, z, ev.r || .7, ev.r ? 0x8fe4ff : 0xffffff, .2); wet(x, z, ev.r ? 6 : 4, ev.r || .6); } }
    else if (ev.e === 'spread') { if (fx.length > 150) return; const X = wx(ev.s, ev.tx), Z = wz(ev.tz), o = bit(ball, mat(0xa8ee38)); snd('catch', ev.s, x); scene.add(o); fx.push({ obj: o, t: 0, life: .26, run: k => { o.position.set(x + (X - x) * k, .5 + Math.sin(k * Math.PI) * .9, z + (Z - z) * k); o.scale.setScalar(.2 - k * .06); } }); ring(x, z, 1, 0xa8ee38, .25); }
    else if (ev.e === 'rain') { snd('rain', ev.s, x); const a = actors.get(ev.id); if (a) a.up = 1; beam(x, z, 0xa8ee38, 4.5); abilityShow(ev, x, z); }
    else if (ev.e === 'splash') { snd('burst', ev.s, x); ring(x, z, ev.r, 0x8fe4ff, .28); wet(x, z, 7, ev.r); }
    else if (ev.e === 'giant') {
      snd('giant', ev.s, x); const a = actors.get(ev.id); if (a) a.up = 1; beam(x, z, 0x8fe4ff, 4.5); abilityShow(ev, x, z);
    }
    else if (ev.e === 'boom') ring(x, z, ev.r, 0x6b4423, .3);
    else if (ev.e === 'leak') { snd('leak', ev.s, wx(ev.s, game.map.nest[0])); const n = nests[spot(ev.s)]; if (n) n.t = 1; if (ev.s === ME) shake = 1; { const nx = wx(ev.s, game.map.nest[0]), nz = wz(game.map.nest[1]), q = actors.get(ev.id), from = q && q.obj.position.clone(); leave(ev.id, .35, (k, o) => { o.position.set(from.x + (nx - from.x) * k, Math.sin(k * Math.PI) * .9, from.z + (nz - from.z) * k); o.scale.setScalar(1.01 - k * .8); }); } ring(wx(ev.s, game.map.nest[0]), wz(game.map.nest[1]), 2, 0xff4b3a, .45); lost(ev.s); const el = $('lives' + spot(ev.s)).parentNode; el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); if (ev.s === ME && playing) { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } }
    else if (ev.e === 'round' && playing) { if (selected && chosen() && chosen().level && !booked) buildPanel(); Sound.heat(ev.n / 70); if (ev.n % S.KING_EVERY === S.KING_EVERY - 4) warmKing(ev.n + 4); snd('round', undefined, 0, ev.n === S.ROUNDS || antAt(ev.n) > antAt(ev.n - 1) ? 1 : 0); const d = S.SENDS.find(q => q.round === ev.n && ev.n > 1), b = $('badge'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); if (ev.n === S.ROUNDS) hint('Last round! Most eggs left wins', 4); else if (ev.n === 1) hint(`Survive ${S.ROUNDS} rounds, or outlast the other side`, 3.5); else if (NEWS[ev.n]) hint(NEWS[ev.n], 4.5); else if (d) hint(d.id === 'king' ? 'You can send a boss now! Save up for it' : d.name + ' unlocked: you can send them now', 3); else if (antAt(ev.n) > antAt(ev.n - 1)) hint(AntArt.LOOKS[antAt(ev.n)].name + '! Hit them to break their armour off', 3); }
    else if (ev.e === 'warn' && playing) { warmKing(0, ev.king); if (ev.s === ME) { snd('warn'); warn(ev.king); } else { snd('send'); hint(`Your boss is on its way to ${$('foeName').textContent}`, 2.6); } }
    else if (ev.e === 'sudden' && playing) hint('Sudden death! No more income, and the first leak loses', 5);
    else if (ev.e === 'end') finish();
  }
  const told2 = {}; let warmed = -1; const warmKing = (r, which) => { const k = which === undefined ? S.kingAt(r) : which; if (k === warmed) return; warmed = k; const jobs = [false, true].flatMap(w => Array.from({ length: AntArt.FRAMES }, (_, f) => () => kingStep(w, f, k))), go = () => { const j = jobs.shift(); if (!j) return; j(); setTimeout(go, 260); }; setTimeout(go, which === undefined ? 800 : 0); };
  // a boss from the other player: a small sign at the top of my map, with the time until it is here
  const warn = k => { $('warnPic').src = UpgradeArt.king(k); text($('warnName'), S.KINGS[k].name); const el = $('warn'); $('hint').classList.remove('on'); el.hidden = true; void el.offsetWidth; el.hidden = false; };
  const NEWS = { [S.WASP_FROM - 2]: 'Wasps soon! They fly fast, and soap cannot slow them', [S.WASP_FROM]: 'Wasps! Finish them off: a hurt one gets angry and even faster', [S.CAMO_FROM - 2]: 'Camo ants soon! Only frogs with an eye upgrade or Slippery soap can aim at them', [S.ARMOUR_FROM - 2]: 'Armoured ants soon! A Forked tongue or Slippery soap breaks them, and poison soaks through', [S.CAMO_FROM]: 'Camo ants!', [S.ARMOUR_FROM]: 'Armoured ants!', [S.KING_EVERY - 2]: 'A boss soon! One comes every 10 rounds: slow, but very tough', [S.BOSS_FROM - 2]: 'A Beetle soon! Slow but very tough: tap a frog and set it to Strong', [S.BOTH_FROM]: 'Armoured camo ants! One frog has to see camo and break armour' };
  const best = side => side.frogs.filter(f => f.type === 'tongue').map(f => f.tiers).sort((a, b) => Math.max(...b) - Math.max(...a))[0] || PLAIN;   // the winner poses as their best frog
  /* What this win unlocked, or how far the next thing is. */
  const prizePic = q => q.kind === 'skin' ? `<img alt="" src="${HeroArt.portrait(q.hero + '@' + q.id, 1)}">` : q.kind === 'say' && q.pic ? q.pic() : `<svg><use href="#i-crown"/></svg>`;
  function prize(won) {
    const got = won ? Unlocks.win() : [], next = Unlocks.next(), n = next ? next.wins - Unlocks.wins : 0, el = $('prize'); el.className = got.length ? 'got' : ''; el.hidden = !got.length && !next;
    el.innerHTML = got.length ? got.map(q => `${prizePic(q)}<span>Unlocked: <b>${q.name}</b></span>`).join('') : next ? `${prizePic(next)}<span>${n} more win${n > 1 ? 's' : ''} for <b>${next.name}</b></span>` : ''; if (got.length) snd('hero');
  }
  const readyMark = (i, on) => $('stand' + i).classList.toggle('set', on);
  function finish(how, rival) {
    if (!playing) { start(null); return; }
    running = false; stopPlacing(); select(null); $('paused').hidden = true; Sound.music(null); snd(game.winner === ME ? 'win' : 'lose');
    const m = Math.floor(game.t / 60), s = String(Math.floor(game.t % 60)).padStart(2, '0');
    $('end').className = 'screen ' + (game.winner === ME ? 'won' : game.winner === -1 ? 'drawn' : 'lost'); const won = game.winner === ME; $('endYou').src = UpgradeArt.portrait(won ? best(game.sides[ME]) : PLAIN); $('endFoe').src = $('face1').src; $('stand0').className = won ? 'best' : ''; $('stand1').className = game.winner === 1 - ME ? 'best' : '';
    { const c = $('confetti'), theirs = online && game.winner === 1 - ME && how !== 'lost'; c.innerHTML = ''; if (!calm && (won || theirs)) Unlocks.celebrate(c, theirs ? Unlocks.clean(Net.rivalLook, 'croaks').party : Unlocks.party, theirs); }
    prize(won); if (online) Net.done(); $('again').disabled = false; $('againWord').textContent = 'Rematch';
    $('result').textContent = how === 'lost' ? 'Match over' : game.winner === ME ? 'You win' : game.winner === -1 ? 'Draw' : 'You lose';
    { const why = how === 'lost' ? 'Connection lost' : how === 'left' ? `${rival} left` : game.quit && online ? (game.winner === ME ? `${Net.rival} gave up` : 'You gave up') : game.sudden ? 'Sudden death' : '';
      const box = $('when'), lines = [why, game.map.name, `Round ${Math.min(game.round, S.ROUNDS)} of ${S.ROUNDS}`, `${m}:${s}`].filter(Boolean); box.replaceChildren(...lines.map((t, i) => { const p = document.createElement(why && !i ? 'b' : 'span'); p.textContent = t; return p; })); }
    readyMark(0, false); readyMark(1, false); $('again').classList.remove('beat');
    // each row: your number and bar, what it is, their bar and number
    $('stats').innerHTML = [['egg', 'Eggs left', 'lives'], ['pop', 'Bugs popped', 'popped'], ['swords', 'Bugs sent', 'sent'], ['up', 'Income', 'income']].map(([icon, name, k]) => { const [u, v] = [game.sides[ME][k], game.sides[1 - ME][k]], top = Math.max(u, v, 1); return `<div><b>${u}</b><u><i style="width:${u / top * 100}%"></i></u><span><svg><use href="#i-${icon}"/></svg>${name}</span><u><i style="width:${v / top * 100}%"></i></u><b>${v}</b></div>`; }).join('');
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
    renderer.setPixelRatio(Math.min([2, 1.4, 1, .75][quality], window.devicePixelRatio || 1)); renderer.setSize(W, H, false); bloom.size();
    Object.assign(camera, { left: -cx / p, right: (W - cx) / p, top: cy / p * k, bottom: -(H - cy) / p * k }); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.setScissorTest(false); renderer.clear(); renderer.setScissor(x, H - y - h, w, h); renderer.setScissorTest(true);
    const box = (el, l, t, bw, bh) => Object.assign(el.style, { left: l + 'px', top: t + 'px', width: bw + 'px', height: bh + 'px' });
    box($('frame'), x - 4, y - 4, w + 8, h + 8); box($('flash'), x, y, w / 2 - GAP * p / 2, h); box($('divider'), cx - GAP * p / 2, y, GAP * p, h);
    $('badge').style.left = cx + 'px';
    const by = y + h - Math.max(28, H * .05), step = Math.max(46, H * .07); Object.assign($('pause').style, { left: cx + 'px', top: by + 'px' }); Object.assign($('chat').style, { left: cx + 'px', top: by - step + 'px' }); Object.assign($('chatMenu').style, { left: cx + 'px', bottom: H - by + step * 1.6 + 'px' });
    Object.assign($('abilities').style, { left: x + 12 + 'px', bottom: H - y - h + 12 + 'px' });
    for (const i of [0, 1]) Object.assign($('say' + i).style, { left: x + w * (i ? .75 : .25) + 'px', top: y + 14 + 'px' }); Object.assign($('warn').style, { left: x + w * .25 + 'px', top: y + 10 + 'px' });
    const css = document.documentElement.style; css.setProperty('--top', top + 'px'); css.setProperty('--side', side + 'px'); css.setProperty('--u', Math.min(side / 14, (H - top) / 82) + 'px');
    // cash and income sit either side of the badge, so your bar takes exactly the room left of them
    const you = document.querySelector('.you'), mid = document.querySelector('.mid').offsetWidth; if (mid) you.style.flex = `0 0 ${cx - mid / 2 - you.offsetLeft - W * .01}px`;
    placePanel();
  }
  addEventListener('resize', fit);

  // ---------- buying, placing, selecting ----------
  const ghost = new T.Group(); ghost.visible = false; scene.add(ghost);
  const range = Glow.range(), ghostAt = new T.Vector3(); let rangeOpen = 1, ghostActor = { kick: 0 }; scene.add(range);
  function showRange(x, z, r, bad, color) {
    const u = range.userData.u; if (!range.visible) rangeOpen = 0; range.visible = true; range.position.set(x, .06, z); u.r.value = r; u.bad.value = bad ? 1 : 0; u.color.value.set(bad ? 0xff3b2f : color).convertLinearToSRGB();
  }
  // the frog in hand floats, breathes and leans the way it is moved
  function hoverGhost(dt) {
    const g = ghost.children[0], p = ghost.position, dx = ghostAt.x - p.x, dz = ghostAt.z - p.z, k = Math.min(1, dt * 20); p.x += dx * k; p.z += dz * k; p.y = calm ? 0 : .3 + Math.sin(seen * 5) * .06;
    ghost.rotation.z += (Math.max(-.45, Math.min(.45, -dx * .5)) - ghost.rotation.z) * k; ghost.rotation.x += (Math.max(-.45, Math.min(.45, dz * .5)) - ghost.rotation.x) * k; if (g.userData.head) moveFrog(ghostActor, g.userData, dt, seen);
  }
  const ray = new T.Raycaster(), floor = new T.Plane(new T.Vector3(0, 1, 0), 0), hitPoint = new T.Vector3();
  function toField(e) {
    ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
    return ray.ray.intersectPlane(floor, hitPoint) ? { x: hitPoint.x + S.FIELD.w + GAP / 2, z: hitPoint.z + S.FIELD.d / 2 } : null;
  }
  // the level a hero comes back at when placed again
  const comeback = () => { let n = 1; while (n < S.TOP_LEVEL && game.sides[ME].hero.got >= S.HERO_NEEDS[n]) n++; return n; };
  const enough = type => `Only ${S.defOf(type).limit} farms each`;
  function beginPlacing(type) {
    select(null); snd('pick'); placing = type; ghost.clear(); ghost.add(frogModel(dressed(ME, type), PLAIN, type === game.sides[ME].hero.type ? HeroArt.look(comeback()) : 0)); ghost.visible = range.visible = false; ghostActor = { kick: 0 }; pointer = null; updateHud();
  }
  function stopPlacing() { placing = null; ghost.visible = false; range.visible = false; if (playing) updateHud(); }
  function moveGhost(e) {
    pointer = toField(e); if (!pointer) return;
    const on = pointer.x < S.FIELD.w + 1; ghostAt.set(wx(ME, pointer.x), 0, wz(pointer.z)); if (on && !ghost.visible) ghost.position.copy(ghostAt); ghost.visible = on;
    if (on) showRange(ghostAt.x, ghostAt.z, (S.HEROES[placing] ? S.heroStats(placing, comeback()) : S.FROGS[placing].base).range, !S.canPlace(game, ME, pointer.x, pointer.z, placing), 0xd8ff7a); else range.visible = false;
  }
  function drop(e) {
    const p = toField(e), type = placing; if (!p) return;
    if (order({ do: 'place', type, x: p.x, z: p.z })) stopPlacing();
    else hint(S.full(game.sides[ME], type) ? enough(type) : game.sides[ME].cash < S.defOf(type).cost ? 'Not enough cash' : p.x > S.FIELD.w ? 'Your side is on the left' : 'No room there', 1.5);
  }
  const live = () => playing && running;
  let dragStart = null;
  let carried = null; const flagAt = new T.Vector3();               // the one being dragged to a new place
  let toldOrders = false, sending = 0;                                                  // the frog waiting to be told where to fly
  // the robot's jump is aimed: first the button, then the spot on the map. A ring under the pointer shows how far he will reach there.
  let aiming = null;
  function aimHero(h, n) {
    if (aiming) { aiming = null; range.visible = false; return; } if (game.sides[ME].hero.wait[n] > 0 || game.sides[ME].hero.run) { hint('Not ready yet', 1.2); return; }
    select(null); aiming = { id: h.id, n }; snd('pick'); hint('Pick the spot where he should land', 4); if (pointer) aimAt(pointer);
  }
  const aimAt = p => { const on = p && p.x <= S.FIELD.w + .5; if (on) showRange(wx(ME, Math.max(0, Math.min(S.FIELD.w, p.x))), wz(Math.max(0, Math.min(S.FIELD.d, p.z))), S.GIANT, false, 0xffa04a); else range.visible = false; };
  const land = p => { const q = aiming; aiming = null; range.visible = false; if (p && p.x <= S.FIELD.w + .5 && order({ do: 'ability', frog: q.id, n: q.n, x: Math.max(0, Math.min(S.FIELD.w, p.x)), z: Math.max(0, Math.min(S.FIELD.d, p.z)) })) { $('hint').classList.remove('on'); updateHud(); } else hint(p && p.x > S.FIELD.w ? 'Your side is on the left' : 'Not ready yet', 1.5); };
  const frogAt = p => { const q = game.sides[ME].frogs.map(f => [f, Math.min(Math.hypot(f.x - p.x, f.z - p.z - .3) * S.FROG_R / S.sizeOf(f.type), f.st.hover ? Math.hypot(f.hx - p.x, f.hz - p.z - 1.1) * .7 : f.st.jet ? .25 + Math.min(...[0, .12, .24, .36, .48].map(t => Math.hypot(f.hx - f.ux * f.st.flies * t - p.x, f.hz - f.uz * f.st.flies * t - p.z - 1.3))) * .58 : f.st.flies ? Math.hypot(f.hx - p.x, f.hz - p.z - 1.05) * .8 : f.st.hops ? Math.hypot(f.hx - p.x, f.hz - p.z - .3) : 9)]).filter(q => q[1] < 1.1).sort((a, b) => a[1] - b[1])[0]; return q && q[0]; };
  addEventListener('pointermove', e => { if (!live()) return; if (placing) moveGhost(e); else if (aiming) { pointer = toField(e); aimAt(pointer); } else if (e.target === $('view')) sweep(e, e.pointerType === 'mouse' ? .85 : 1.1); if (!placing && e.pointerType === 'mouse') { const p = e.target === $('view') && toField(e); $('view').style.cursor = p && frogAt(p) ? 'pointer' : ''; } });
  let flown = 0;
  addEventListener('pointermove', e => { if (!carried || !live()) return; if (!carried.on && Math.hypot(e.clientX - carried.x, e.clientY - carried.y) > 24) { carried.on = true; $('frogPanel').hidden = true; } const p = carried.on && toField(e); if (p && p.x <= S.FIELD.w) { flagAt.set(wx(ME, Math.max(0, p.x)), 0, wz(p.z)); carried.to = p; } });
  const inside = q => ({ x: Math.max(0, Math.min(S.FIELD.w, q.x)), z: Math.max(0, Math.min(S.FIELD.d, q.z)) });
  addEventListener('pointerup', () => { const c = carried; carried = null; if (!c || !c.on && !c.draw || !live()) return; select(null);
    if (c.jet) { if (!c.to) return; const q = lineOf(c); if (order(Object.assign({ do: 'fly', frog: c.id }, inside(q), { ux: q.ux, uz: q.uz }))) { flown++; snd('charge'); hint(flown < 3 ? 'He attacks along that line. Tap him and press the red pin to set him free' : 'On his way!', flown < 3 ? 3 : 1); } return; }
    if (c.to && order({ do: 'fly', frog: c.id, x: Math.max(0, c.to.x), z: Math.max(0, Math.min(S.FIELD.d, c.to.z)) })) { flown++; snd('charge'); hint(flown < 3 ? 'He stays there. Tap him and press the red pin to set him free' : 'On his way!', flown < 3 ? 3 : 1); } });
  addEventListener('pointercancel', () => { carried = null; });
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
    if (aiming) { land(toField(e)); return; }
    if (sending) { const p = toField(e), id = sending; sending = 0; { const f = game.sides[ME].frogs.find(q => q.id === id); if (f && f.st.leads) { if (p && p.x <= S.FIELD.w && order({ do: 'flag', frog: id, x: Math.max(0, p.x), z: Math.max(0, Math.min(S.FIELD.d, p.z)) })) { hint('His troops wait there now', 2); if (online) booked = ['flag', {}]; else if (selected) done('flag', {}); } else if (selected) buildPanel(); return; } if (f && f.st.jet) { if (p && p.x <= S.FIELD.w) { $('frogPanel').hidden = true; carried = { id, x: e.clientX, y: e.clientY, on: false, draw: true, jet: true, from: p, to: p }; } else if (selected) buildPanel(); return; } } if (p && p.x <= S.FIELD.w && order({ do: 'fly', frog: id, x: Math.max(0, p.x), z: Math.max(0, Math.min(S.FIELD.d, p.z)) })) { hint('He stays there. Press the button again to set him free', 2.5); if (online) booked = ['fly', {}]; else if (selected) done('fly', {}); } else if (selected) buildPanel(); return; }
    const p = toField(e); if (!p) return;
    if (sweep(e, e.pointerType === 'mouse' ? .6 : .9)) return;
    const f = frogAt(p); select(f ? f.id : null); if (f && f.st.flies) { carried = { id: f.id, x: e.clientX, y: e.clientY, on: false, jet: !!f.st.jet }; if (flown < 2) hint(f.st.jet ? 'Drag him to where he should attack' : 'Drag him to where you want him to fly', 2.5); } if (f && !f.st.grows && e.pointerType !== 'mouse' && taught < 2) { taught++; hint('Hold a finger on an upgrade to see what it does', 3); }
  });
  $('view').addEventListener('contextmenu', e => e.preventDefault());

  const chosen = () => selected && game.sides[ME].frogs.find(f => f.id === selected);
  function select(id) { hideInfo(); sending = 0; if (id !== orders) orders = 0; aiming = null; selected = id; range.visible = false; $('frogPanel').hidden = !id; if (id) { const a = actors.get(id); if (a) a.pick = 1; fresh = id; snd('pick'); $('hint').classList.remove('on'); buildPanel(); placePanel(); } }
  const COIN = '<svg><use href="#i-coin"/></svg>', LOCK = '<svg><use href="#i-lock"/></svg>';
  const WHY = { closed: 'Path closed', max: 'Fully upgraded', taken: `Only ${S.TOP_EACH} of these at a time` };
  const ALL_PATHS = { tongue: ['Smasher', 'Eater', 'Hunter'], farmer: ['Grower', 'Banker', 'Farmhands'], bubble: ['Popper', 'Blower', 'Blaster'], dart: ['Brewer', 'Spreader', 'Sniper'], chopper: ['Gunship', 'Carrier', 'Drone'], drum: ['Thunder', 'Rhythm', 'War'], jet: ['Bomber', 'Eagle', 'Saucer'], ninja: ['Shadow', 'Blade', 'Trickster'], wizard: ['Fire', 'Time', 'Tricks'], general: ['Infantry', 'Tanks', 'Sky troops'], sabo: ['Thief', 'Jammer', 'Smuggler'] }, pathName = (type, i) => ALL_PATHS[type][i]; let fresh = 0;   // fresh: the panel was just opened, so it may slide in
  function buildPanel() {
    hideInfo();
    const f = chosen(); if (!f) return select(null);
    const el = $('frogPanel'); el.classList.add('slim'); el.classList.toggle('unit', !f.level); if (f.level) return heroPanel(f, el); const def = S.FROGS[f.type], st = f.st;
    /* A row, as in Battles 2: tiers as a stack that fills from the bottom, what he has on the left, and what comes next on a tab that
       points at it: green when it can be bought, red while there is too little cash, grey when there is no more. */
    const row = (path, i) => {
      const have = f.tiers[i], { next, why } = S.upgradeOn(game, ME, f, i), pips = path.map((_, n) => `<i class="${n < have ? 'got' : n === have && next ? 'now' : ''}"></i>`).join('');
      if (why === 'closed' && !have) return `<div class="path none p${i}"><div class="box"><svg class="pad"><use href="#i-pad"/></svg><b>Path<br>closed</b></div></div>`;
      const own = have ? `<div class="own" data-info="${i}" data-own="1"><b>${path[have - 1].name}</b><img alt="" src="${UpgradeArt.emblem(i, have, f.type)}"><em>Owned</em></div>` : `<div class="own no"><b>Not<br>upgraded</b><em>${pathName(f.type, i)}</em></div>`;
      const buy = next ? `<button data-a="upgrade" data-info="${i}" data-p="${i}" data-cost="${next.cost}" aria-label="${next.name}, ${next.cost}">${TAB}<b>${next.name}</b><img alt="" src="${UpgradeArt.emblem(i, have + 1, f.type)}"><span class="cost">${COIN}${next.cost.toLocaleString('en')}</span></button>` : `<div class="full">${TAB}<b>${why === 'taken' ? `Only ${S.TOP_EACH}<br>allowed` : 'Max<br>upgrades'}</b></div>`;
      return `<div class="path p${i}"><div class="pips" role="img" aria-label="${pathName(f.type, i)}, tier ${have} of ${path.length}">${pips}</div><div class="box">${own}${buy}</div></div>`;
    };
    el.classList.toggle('fresh', fresh === f.id); fresh = 0;
    el.innerHTML = nameBar(f, def) + cardBox(f, UpgradeArt.wholeOf(f.type, f.tiers), iButton('u', f.type, 0, def.name)) + `<div class="ups">${st.leads && orders === f.id ? orderRows(f) : def.paths.map(row).join('')}</div>` + worthBar(f);
    if (!st.jet) showRange(wx(ME, st.flies ? f.hx : f.x), wz(st.flies ? f.hz : f.z), st.range, false, Math.max(...f.tiers) ? [0xffb07a, 0xffe25a, 0x7af0ff][FrogArt.lead(f.tiers)] : 0xf4ffb0);
    updateHud(); ready(f);
  }
  // the parts that a frog's menu and the hero's share: name and pops, the big picture that holds the targeting, and the sale
  const EYE = '<svg><use href="#i-eye"/></svg>';
  const SPOT = '<svg viewBox="0 0 20 20"><path d="M10 19C5 12.500 3 10 3 7.200a7 7 0 0 1 14 0C17 10 15 12.500 10 19z" fill="#ff5a3c" stroke="#16200f" stroke-width="1.700" stroke-linejoin="round"/><circle cx="10" cy="7.300" r="2.700" fill="#fff" stroke="#16200f" stroke-width="1.300"/></svg>';
  const TAB = '<svg class="tag" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M27 3H92Q97 3 97 8V92Q97 97 92 97H27Q24 97 22 94L4 54Q2 50 4 46L22 6Q24 3 27 3Z"/><path d="M29 9H88Q92 9 92 13V84Q92 88 88 88H29L11 50Z"/></svg>';
  const nameBar = (f, D) => `<div class="h-name"><b>${D.name}</b><span>${f.st.grows ? COIN : '<svg><use href="#i-pop"/></svg>'}<span id="pops">${(f.st.grows ? f.earned : f.pops).toLocaleString('en')}</span></span><button class="btn red x" data-a="close" aria-label="Close">X</button></div>`;
  const aimButton = (by, word) => `<button data-a="aim" data-by="${by}" aria-label="${word} target">${CHEVRON}</button>`;
  const cardBox = (f, pic, info) => `<div class="h-card"><img alt="" src="${pic}">${info}${f.st.sees ? `<button class="camo" data-a="camo" aria-pressed="${!!f.camo}" aria-label="Camo first" title="Camo first: ${f.camo ? 'on' : 'off'}">${EYE}</button>` : ''}${f.st.flies ? `<button class="camo sent" data-a="fly" aria-pressed="${!!f.park || sending === f.id}" aria-label="${f.st.jet ? 'Draw his attack line' : 'Fly to a spot'}" title="${f.park ? 'Set him free again' : f.st.jet ? 'Draw his attack line' : 'Send him to a spot'}">${SPOT}</button>` : ''}${f.st.leads ? `<button class="camo sent orders" data-a="orders" aria-pressed="${orders === f.id}" aria-label="${orders === f.id ? 'Back to his upgrades' : 'Orders for his troops'}" title="${orders === f.id ? 'Upgrades' : 'Orders'}">${orders === f.id ? '<svg><use href="#i-up"/></svg><b>Upgrades</b>' : BANNER + '<b>Orders</b>'}</button>` : ''}${f.st.grows ? cropBar(f) : `<div class="h-aim">${aimButton(-1, 'Previous')}<b>${S.AIMS[f.aim]}</b>${aimButton(1, 'Next')}</div>`}</div>`;
  /* The General's orders, on the same place as his upgrades: how his troops fight, who comes, and where they wait. */
  let orders = 0;
  const ORDER_ICON = { attack: '<svg><use href="#i-swords"/></svg>', hold: '<svg viewBox="0 0 24 24"><path d="M12 1.500 21 4.500v7.500c0 5.500-4 8.800-9 10.800-5-2-9-5.300-9-10.800V4.500z" fill="#4f9dff" stroke="#16200f" stroke-width="2" stroke-linejoin="round"/><path d="M12 5v14c-3.200-1.500-5.800-3.700-5.800-7.200V6.800z" fill="#bfe0ff"/></svg>', rush: '<svg viewBox="0 0 24 24"><path d="M14 1 4 14h6l-3 9L19 9h-7z" fill="#ffd84a" stroke="#16200f" stroke-width="2" stroke-linejoin="round"/></svg>' };
  const BANNER = '<svg viewBox="0 0 24 24"><path d="M6 3v19" stroke="#16200f" stroke-width="4.600" stroke-linecap="round"/><path d="M6 3v19" stroke="#c9834a" stroke-width="2.200" stroke-linecap="round"/><path d="M7 3.500q4-2.500 7.500 0t7 0v9q-3.500 2.500-7 0t-7.500 0z" fill="#ff4a3a" stroke="#16200f" stroke-width="1.800" stroke-linejoin="round"/></svg>';
  const SHORT = { trooper: 'Trooper', bazooka: 'Bazooka', guard: 'Guard', tank: 'Tank', titan: 'Titan', para: 'Para', jetpack: 'Jetpack' }, FACE_OF = { trooper: [0, 1], bazooka: [0, 2], guard: [0, 3], tank: [1, 3], titan: [1, 5], para: [2, 3], jetpack: [2, 4] };
  function orderRows(f) {
    const know = S.knows(f), on = S.calls(f), tile = (a, more, pic, name, press, title) => `<button data-a="${a}" ${more} aria-pressed="${press}" aria-label="${name}" title="${title}">${pic}<b>${name}</b></button>`;
    return `<div class="ord p0"><em>How they fight</em><div>${S.STANCES.map((q, n) => tile('stance', `data-n="${n}"`, ORDER_ICON[q.id], q.name, (f.stance || 0) === n, q.info)).join('')}</div></div>` +
      `<div class="ord p1"><em>Who comes</em><div class="${know.length > 3 ? 'many' : ''}">${know.map(k => tile('troop', `data-k="${k}"`, `<img alt="" src="${UpgradeArt.emblem(...FACE_OF[k], 'general')}">`, SHORT[k], on.includes(k), on.includes(k) ? 'He calls these' : 'He does not call these')).join('')}</div></div>` +
      `<div class="ord p2"><em>Where they wait</em><div>${tile('flag', 'data-go="1"', BANNER, sending === f.id ? 'Tap the path' : f.flag ? 'Move the flag' : 'Plant a flag', sending === f.id, 'His troops wait there')}${tile('flag', 'data-go="0"', '<svg><use href="#i-home"/></svg>', 'By him', !f.flag, 'His troops wait beside him')}</div></div>`;
  }
  // where other frogs have their targeting: what the farm makes, or what is in its bank
  const cropBar = f => f.st.bank ? `<div class="h-aim crop"><button class="btn green" data-a="empty" aria-label="Empty the bank">Empty <span id="bank">$${f.bank.toLocaleString('en')}</span><i id="rate">+${Math.round(S.interest(f) * 100)}%</i></button></div>` : `<div class="h-aim crop"><b>$${perRound(f.st).toLocaleString('en')} a round</b></div>`;
  const perRound = st => st.grows * (Math.floor(st.worth) + (st.bursts || 0) * Math.floor(st.worth * .45)) + (st.bonus || 0);
  const worthBar = f => `<div class="foot"><span class="worth">${COIN}${S.sellFor(f).toLocaleString('en')}</span><button class="btn red sell" data-a="sell">Sell!</button></div>`;
  // a round i beside a name: what it does opens when it is pressed, and closes on the next press anywhere
  const PATH_INFO = { tongue: ['Smashes groups and breaks armour', 'Licks faster, with more tongues', 'Reaches far and sees camo bugs'], farmer: ['Quick hands: more lilies, then ones that burst into more', 'Patience: a bank that pays more the longer you wait', 'Ducks pick up for you, and a tractor mows bugs for cash'], bubble: ['Popping bubbles hurt more, and weaken what was in them', 'Holds more bugs for longer, then slows them all', 'A cannon: more damage, from further away'], dart: ['The strongest poison, best against the toughest bugs', 'His poison jumps from bug to bug', 'Heavy darts from far away that put bugs to sleep'], chopper: ['A gunship with rockets: breaks armour and blows up groups', 'A carrier: sees camo, blows bugs back and drops crates of cash', 'A stealth drone: fast lasers, best against Beetles, then its own swarm'], drum: ['His own beat hits everything around him, shoves and stuns', 'Makes the frogs near him work faster', 'Frogs near him see camo, hit harder and break armour'], jet: ['A huge bomber that sets the ground on fire', 'A fast bird of prey with missiles and a flock', 'A saucer that hovers over bugs and burns them'], ninja: ['Shadows of him fight at his side and cut more bugs', 'Harder cuts that break armour, best against Beetles', 'Throws stars, sees camo and sends bugs back with smoke'], wizard: ['Fire: walls of flame, then he turns into a dragon', 'Time: spells that echo, slow time, then a stopped clock', 'Tricks: sees camo, turns bugs into snails'], general: ['More and more soldiers: troopers, guards and bazookas', 'Harder shots that break armour, then tanks', 'Faster troops that see camo, then parachutes and jetpacks'], sabo: ['Steals cash from the other player', 'Bigger bombs, and knocks out their best frogs', 'Sees camo, and smuggles bugs onto their path'] };
  const iButton = (kind, type, n, name) => `<button class="i" data-i="${kind} ${type} ${n}" aria-label="About ${name}">i</button>`; let noteFor = '';
  function showNote(b) {
    const el = $('note'), key = b && b.dataset.i; if (!b || noteFor === key) { noteFor = ''; el.hidden = true; return; } noteFor = key;
    const [kind, type, n] = key.split(' '), D = S.defOf(type), u = kind === 'u' && chosen(); if (u) { const v = u.st, one = x => String(Math.round(x * 10) / 10); noteAt(el, b, `<b>${D.name}</b><span>${D.info}</span><div>${(v.grows ? farmRows(v) : v.holds || v.pois || v.flies || v.fast || v.hops || v.magic || v.leads || v.sticks ? rowsOf(v).map(([k, q]) => [k, q(v)]).filter(r => r[1]).map(([k, x]) => [k, typeof x === 'number' ? one(x) : x]) : [['Damage', one(v.dmg)], ['Licks a second', one(1 / v.rate)], ['Reach', one(v.range)], ['Bugs at once', v.targets], ['Sees camo', v.sees ? 'Yes' : 'No'], ['Breaks armour', v.breaks ? 'Yes' : 'No']]).concat(aidRows(u)).map(([k, x]) => `<i>${k}</i><b>${x}</b>`).join('')}</div>`); return; }
    if (kind === 'f') { const F = S.FORMS[n]; noteAt(el, b, `<b>${F.name}</b><span>${F.info}</span><div>${[['Opens at', 'Level ' + F.level], ['Damage', F.dmg === 1 ? 'Normal' : 'x' + F.dmg], ['Reach', F.far ? 'Whole map' : F.reach < 1 ? 'Short' : 'Normal'], ['Bugs at once', F.all ? 'All in reach' : F.far ? 1 : 'A few'], ['Speed', F.rate > 2 ? 'Slow' : F.rate > 1 ? 'Normal' : 'Fast'], ['Between changes', S.CHANGE + ' s'], ...(F.id === 'shock' ? [['Slows bugs', 'Yes']] : []), ...(F.far ? [['From level 16', 'Shots explode']] : [])].map(([k, v]) => `<i>${k}</i><b>${v}</b>`).join('')}</div>`); return; }
    const q = kind === 'a' ? D.abilities[n] : null, h = kind !== 'p' && playing && S.heroOf(game.sides[ME]), now = q && q.at(Math.max(q.level, h ? h.level : 0));
    const st = h ? S.heroOf(game.sides[ME]).st : S.heroStats(type, 1), one = v => String(Math.round(v * 10) / 10), rows = kind === 'h' ? [['Damage', one(st.dmg)], [type === 'mort' ? 'Bolts a second' : type === 'rocky' ? 'Riffs a second' : type === 'robo' ? 'Shots a second' : 'Swings a second', one(1 / st.rate)], ['Reach', st.range > 20 ? 'Whole map' : one(st.range)], ['Bugs at once', st.targets > 50 ? 'All in reach' : st.targets], ...(st.snap ? [['First shot after a change', 'x' + st.snap]] : []), ['Sees camo', st.sees ? 'Yes' : from(D, 'sees')], ['Breaks armour', st.breaks ? 'Yes' : from(D, 'breaks')], ...(st.most ? [['Skeletons at once', st.most], ['A new one every', one(st.rise) + ' s'], ['Kinds he knows', `${st.kinds} of ${Object.keys(S.BONES).length}`], ['Their strength', st.power], ['Moves of their own', `${st.moves} of ${Object.keys(S.MOVES).length}`]] : []), ...(st.super ? [['Own move, every', st.super.every + ' s'], ['Its damage', st.super.dmg]] : [])] : q ? [['Opens at', 'Level ' + q.level], ['Damage', now.dmg], ['Ready again after', now.wait + ' s'], ['First wait', q.first + ' s'], ...q.more.map(([l, t]) => [`${h && h.level >= l ? '\u2713 ' : ''}Level ${l}`, t])] : D.paths[n].map((u, i) => [`${i + 1}. ${u.name}`, '$' + u.cost.toLocaleString('en')]);
    noteAt(el, b, `<b>${kind === 'h' ? D.name : q ? q.name : pathName(type, n)}</b>${q ? `<img alt="" src="${HeroArt.icon(type, q.id)}">` : ''}<span>${kind === 'h' ? D.info : q ? q.info : PATH_INFO[type][n]}</span><div>${rows.map(([k, v]) => `<i>${k}</i><b>${v}</b>`).join('')}</div>`);
  }
  const POISONING = [['Dart damage', q => q.dmg], ['Poison a second', q => q.pois / S.POIS_EVERY], ['Poison lasts', q => `${Math.round(q.lasts * 10) / 10} s`], ['Extra on tough bugs', q => q.bite ? `${Math.round(q.bite / S.POIS_EVERY * 100)}% a second` : 0], ['Darts a second', q => 1 / q.rate], ['Reach', q => q.range], ['Darts at once', q => q.targets], ['Goes through', q => q.through ? q.through + 1 + ' bugs' : 0], ['Jumps to', q => q.spread ? q.spread + ' bugs' : 0], ['Sleep', q => q.stun ? q.stun + ' s' : 0], ['Sees camo', q => q.sees ? 'Yes' : 0]];
  const BUBBLING = [['Damage', q => q.dmg], ['Breaths a second', q => 1 / q.rate], ['Reach', q => q.range], ['Bugs at once', q => q.holds], ['Holds for', q => `${Math.round(q.trap * 10) / 10} s`], ['Slows after', q => q.after ? Math.round((1 - q.after) * 100) + '%' : 0], ['Foam slows', q => q.foam ? Math.round((1 - q.foam) * 100) + '%' : 0], ['Burst damage', q => q.burst], ['Bugs take', q => q.soft ? `+${Math.round((q.soft - 1) * 100)}%` : 0], ['Spikes', q => q.spikes ? q.spikes * 4 + ' a second' : 0], ['Splash size', q => q.cannon], ['Sees camo', q => q.sees ? 'Yes' : 0], ['Breaks armour', q => q.breaks ? 'Yes' : 0]], rowsOf = st => st.leads ? LEADING : st.sticks ? STICKING : st.magic ? CASTING : st.hops ? NINJING : st.fast ? DRUMMING : st.jet ? JETTING : st.flies ? FLYING : st.grows ? FARMING : st.holds ? BUBBLING : st.pois ? POISONING : NUMBERS;
  const LEADING = [['Troops at once', q => q.most], ['A new one every', q => `${Math.round(q.rise * 10) / 10} s`], ['His own mix', q => [...new Set(q.troops)].map(k => S.TROOPS[k].name).join(', ')], ['Their strength', q => `x${Math.round(q.power * 10) / 10}`], ['They walk', q => q.pace > 1 ? `+${Math.round(q.pace * 100 - 100)}%` : 0], ['See camo', q => q.sees ? 'Yes' : 0], ['All break armour', q => q.breaks ? 'Yes' : 0]];
  const STICKING = [['Damage', q => q.dmg], ['Bombs a second', q => 1 / q.rate], ['Reach', q => q.range], ['Blast size', q => q.splash], ['Steals', q => q.rob ? `every ${q.rob.every} s` : 0], ['Of their cash', q => q.rob ? Math.round(q.rob.share * 100) + '%' : 0], ['Income taken', q => q.rob && q.rob.income ? q.rob.income + ' each time' : 0], ['Knocks out', q => q.jam ? `${q.jam.n} frog${q.jam.n > 1 ? 's' : ''}, ${q.jam.time} s` : 0], ['Every', q => q.jam ? q.jam.every + ' s' : 0], ['Smuggles', q => q.ship ? `${q.ship.type === 'beetle' ? 'a Beetle' : 'an Ant'} per ${q.ship.per} pops` : 0], ['Sees camo', q => q.sees ? 'Yes' : 0], ['Breaks armour', q => q.breaks ? 'Yes' : 0]];
  const CASTING = [['Damage', q => q.dmg], [`Spells a second`, q => 1 / q.rate], ['Reach', q => q.range], ['Bolts at once', q => q.breath ? 0 : q.targets], ['Splash size', q => q.breath ? 0 : q.blast], ['Wall of fire', q => q.wall ? q.wall.dmg * 2 + ' a second' : 0], ['Little dragon', q => q.drake ? q.drake.dmg + ' a shot' : 0], ['Echoes', q => q.echo], ['Time bubble', q => q.zone ? `every ${q.zone.every} s` : 0], ['Slows to', q => q.zone ? Math.round(q.zone.slow * 100) + '%' : 0], ['Snails at a time', q => q.hex ? q.hex.n : 0], ['A new spell every', q => q.hex ? q.hex.every + ' s' : 0], ['Sees camo', q => q.sees ? 'Yes' : 0], ['Breaks armour', q => q.breaks ? 'Yes' : 0]];
  const NINJING = [['Damage', q => q.dmg], ['Cuts in a row', q => q.hops], ['Cuts a second', q => 1 / q.rate], ['Leaps', q => q.leap], ['Starts within', q => q.range], ['Shadows', q => q.twins], ['Last cut', q => q.fin ? 'x' + q.fin : 0], ['Stars with a cut', q => q.star], ['Smoke', q => q.smoke ? `every ${q.smoke.every} s` : 0], ['Bugs walk back for', q => q.smoke ? q.smoke.time + ' s' : 0], ['Against Beetles', q => q.boss ? 'x' + q.boss : 0], ['Sees camo', q => q.sees ? 'Yes' : 0], ['Breaks armour', q => q.breaks ? 'Yes' : 0]];
  const JETTING = [['Damage', q => q.dmg], ['Shots a second', q => 1 / (q.beam ? q.beam.every : q.rate)], ['Bugs at once', q => q.targets], ['Light', q => q.beam ? q.beam.r : 0], ['Slows bugs by', q => q.beam ? Math.round(100 - q.beam.slow * 100) + '%' : 0], ['Speed', q => q.flies], ['Bomb damage', q => q.bomb ? q.bomb.dmg : 0], ['Bombs a second', q => q.bomb ? 1 / q.bomb.every : 0], ['Fire damage', q => q.bomb && q.bomb.burn ? q.bomb.burn.dmg * 2 + ' a second' : 0], ['Wingmen', q => q.mates], ['Lightning to', q => q.arc ? q.arc + ' more' : 0], ['Missiles', q => q.rocket ? q.rocket.n : 0], ['Missile damage', q => q.rocket ? q.rocket.dmg : 0], ['Against Beetles', q => q.boss ? 'x' + q.boss : 0], ['Sees camo', q => q.sees ? 'Yes' : 0], ['Breaks armour', q => q.breaks ? 'Yes' : 0]];
  const FLYING = [['Damage', q => q.dmg], ['Shots a second', q => 1 / q.rate], ['Bugs at once', q => q.targets], ['Reach', q => q.range], ['Speed', q => q.flies], ['Rockets', q => q.rocket ? q.rocket.n : 0], ['Rocket damage', q => q.rocket ? q.rocket.dmg : 0], ['Blows bugs back', q => q.gust ? `every ${q.gust.every} s` : 0], ['Drones', q => q.wings], ['Drone damage', q => q.wingDmg], ['Against Beetles', q => q.boss ? 'x' + q.boss : 0], ['Sees camo', q => q.sees ? 'Yes' : 0], ['Breaks armour', q => q.breaks ? 'Yes' : 0]];
  const DRUMMING = [['Frogs near him work', q => `+${Math.round(q.fast * 100 - 100)}%`], ['And hit', q => q.hard > 1 ? `+${Math.round(q.hard * 100 - 100)}% harder` : 0], ['They see camo', q => q.lends && q.lends.sees ? 'Yes' : 0], ['They break armour', q => q.lends && q.lends.breaks ? 'Yes' : 0], ['His own damage', q => q.dmg], ['Beats a second', q => 1 / q.rate], ['Reach', q => q.range], ['Bugs at once', q => q.targets > 50 ? 'All' : q.targets], ['Stuns', q => q.boom ? `every ${q.boom === 3 ? '3rd' : '4th'} beat` : 0], ['Sees camo', q => q.sees ? 'Yes' : 0], ['Breaks armour', q => q.breaks ? 'Yes' : 0]];
  // what a frog gets from the drummer beside it
  const aidRows = f => f.aid ? [['Drummer: works', `+${Math.round(f.aid.fast * 100 - 100)}%`], ...(f.aid.hard > 1 ? [['Drummer: hits', `+${Math.round(f.aid.hard * 100 - 100)}%`]] : [])] : [];
  const FARMING = [['Grows a round', q => q.grows], ['Worth each', q => '$' + Math.floor(q.worth)], ['A round', q => '$' + perRound(q).toLocaleString('en')], ['Lasts', q => q.bank ? 0 : q.lasts + ' s'], ['Picked in one go', q => q.bank ? 0 : 'Up to +30%'], ['Each bursts into', q => q.bursts ? q.bursts + ' gold ones' : 0], ['Bank holds', q => q.bank ? '$' + q.bank.toLocaleString('en') : 0], ['Added every round', q => q.bank ? `$${q.extra}, then 8% to 24%` : 0], ['Other paths', q => q.cheaper ? '20% off' : 0], ['Ducks', q => q.ducks || 0], ['Blades', q => q.mow ? q.mow.dmg : 0], ['Per bug mown', q => q.mow ? '$' + q.mow.pay : 0], ['Mows for', q => q.mow ? 'Up to $' + q.mow.most + ' a round' : 0], ['Sells for', q => Math.round(q.resale * 100) + '%'], ['Bonus a round', q => q.bonus ? '$' + q.bonus.toLocaleString('en') : 0]], farmRows = v => FARMING.map(([k, q]) => [k, q(v)]).filter(r => r[1]);
  function noteAt(el, b, html) {
    el.innerHTML = html; el.hidden = false; const r = b.getBoundingClientRect(), right = r.right + 12 + el.offsetWidth < innerWidth - 8; el.style.left = (right ? r.right + 12 : Math.max(8, r.left - 12 - el.offsetWidth)) + 'px'; el.style.top = Math.max(8, Math.min(innerHeight - el.offsetHeight - 8, r.top + r.height / 2 - el.offsetHeight / 2)) + 'px';
  }
  addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b || noteFor) showNote(b); });
  /* The hero's own menu, laid out as in Battles 2: name and pops, a big portrait that holds his targeting, his abilities as tabs
     beside it, what this level gave, what the next one gives and costs, and what he sells for. */
  function heroPanel(f, el) {
    const D = S.HEROES[f.type], me = game.sides[ME], st = f.st, n = HeroArt.look(f.level), top = f.level >= S.TOP_LEVEL, from = S.HERO_NEEDS[f.level - 1], need = top ? 1 : S.HERO_NEEDS[f.level] - from, xp = top ? 1 : S.heroXp(me, f) - from, cost = S.levelCost(me, f);
    el.classList.toggle('fresh', fresh === f.id); fresh = 0;
    const tab = (q, i) => { const open = f.level >= q.level; return `<div class="tab ${open ? 'open' : ''}"><button ${open ? `data-a="ability" data-n="${i}" data-wait="${q.at(f.level).wait}"` : 'disabled'} aria-label="${q.name}${open ? '' : ', opens at level ' + q.level}"><img alt="" src="${HeroArt.emblem(f.type, q.id)}"><span>${open ? '' : LOCK + 'Lv ' + q.level}</span></button>${iButton('a', f.type, i, q.name)}</div>`; };
    el.innerHTML = nameBar(f, D) + cardBox(f, HeroArt.whole(dressed(ME, f.type), n), iButton('h', f.type, 0, D.name)) +
      `<div class="h-box lvl"><div class="xp" role="img" aria-label="${top ? 'Highest level' : `${xp} of ${need} XP`}"><i style="width:${xp / need * 100}%"></i><span class="lv">Level <b>${f.level}</b></span></div><p>${f.level === 1 ? D.info : D.levels[f.level - 2].info}</p></div>` +
      (top ? '<div class="h-box last"><svg class="crowned"><use href="#i-crown"/></svg><p>Highest level</p></div>' : `<div class="h-box next-lv"><b>Level ${f.level + 1}</b><button class="btn green" data-a="level" data-cost="${cost}" aria-label="Buy level ${f.level + 1}"><small>Level up</small><span class="cost">${COIN}${cost.toLocaleString('en')}</span></button><p>${D.levels[f.level - 1].info}</p></div>`) +
      worthBar(f) + `<div class="tabs">${D.abilities.map(tab).join('')}${f.type === 'robo' ? S.FORMS.map((F, i) => { const open = f.level >= F.level; return `<div class="tab form ${open ? 'open' : ''} ${f.form === i ? 'on' : ''}"><button ${open ? `data-a="form" data-n="${i}"` : 'disabled'} aria-pressed="${f.form === i}" aria-label="${F.name} form${open ? '' : ', opens at level ' + F.level}"><img alt="" src="${RobotArt.form(i)}"><span>${open ? '' : LOCK + 'Lv ' + F.level}</span></button>${iButton('f', f.type, i, F.name)}</div>`; }).join('') : ''}</div>`;
    if (st.range > 20) range.visible = false; else showRange(wx(ME, f.x), wz(f.z), st.range, false, 0x9fd4ff); updateHud(); ready(f);
  }
  const CHEVRON = '<svg viewBox="0 0 12 24"><path d="M3 3q6 9 0 18" fill="none" stroke="#1b2016" stroke-width="6.500" stroke-linecap="round"/><path d="M3 3q6 9 0 18" fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round"/></svg>';
  const ARROW = '<svg viewBox="0 0 20 20"><path d="M6 3l9 7-9 7z" fill="#fff" stroke="#1b2016" stroke-width="2" stroke-linejoin="round"/></svg>';
  function placePanel() {
    if (!selected) return; const el = $('frogPanel'), top = document.querySelector('header').offsetHeight + 12, left = view.x + GAP * view.p / 2 + 10;
    el.style.maxWidth = innerWidth - left - 16 + 'px'; el.style.left = left + 'px'; el.style.top = Math.max(top, Math.min(view.y, (innerHeight + top) / 2) - el.offsetHeight / 2) + 'px';
  }
  // the panel after a move has been made; online that is a moment after the tap
  let booked = null;
  function done(what, more) {
    buildPanel(); if (!selected) return; const again = $('frogPanel').querySelector(what === 'aim' ? `[data-by="${more.by}"]` : what === 'upgrade' ? `[data-p="${more.path}"]` : what === 'stance' ? `[data-a="stance"][data-n="${more.n}"]` : what === 'troop' ? `[data-k="${more.k}"]` : `[data-a="${what}"]`);
    if (again && viaKeys) again.focus(); if (what === 'upgrade') $('frogPanel').querySelectorAll('.path')[more.path].classList.add('bought');
  }
  function act(what, more) {
    const f = chosen(); if (!f || !live()) return;
    if (what === 'fly' && !f.park) { sending = sending ? 0 : f.id; if (sending) hint(f.st.jet ? 'Now draw his attack line on your map' : 'Now pick the spot on your map', 3); buildPanel(); return; } if (what === 'fly') more = { x: null, z: null };
    if (what === 'orders') { orders = orders === f.id ? 0 : f.id; sending = 0; const q = f.army.length; if (orders && !toldOrders && !q) hint('Tell his troops how to fight, who comes and where they wait', 3.5); toldOrders = true; buildPanel(); return; }
    if (what === 'flag') { if (more.go) { sending = sending ? 0 : f.id; if (sending) hint('Now pick a spot on your path', 3); buildPanel(); return; } more = { x: null, z: null }; if (!f.flag) { sending = 0; buildPanel(); return; } }
    if (what === 'stance' && (f.stance || 0) === more.n) return hint(S.STANCES[more.n].info, 2.5);
    if (what === 'ability' && f.level && S.HEROES[f.type].abilities[more.n].aimed) { aimHero(f, more.n); return; }
    const next = what === 'upgrade' && S.upgradeOn(game, ME, f, more.path).next;
    if (order(Object.assign({ do: what, frog: selected }, more))) {
      if (what === 'sell') select(null); else { if (next) hint(next.info, 2.5); if (what === 'stance') hint(S.STANCES[more.n].info, 2.5); if (what === 'camo') hint(f.camo === !online ? 'Goes for camo bugs first' : 'Camo bugs no longer go first', 2); if (online) booked = [what, more]; else done(what, more); }
      updateHud();
    } else if (what === 'level') hint('Not enough cash', 1.5); else if (what === 'empty') hint('The bank is still empty', 1.5); else if (what === 'troop') hint('Somebody has to come', 1.5); else if (what === 'ability') hint(game.sides[ME].hero.run ? 'He is still charging' : 'Not ready yet', 1.2); else if (what === 'form') hint(game.sides[ME].hero.run ? 'Not while he is a giant' : 'He just changed, give him a moment', 1.2);
    else if (what === 'upgrade') { const { why } = S.upgradeOn(game, ME, f, more.path); hint(why ? WHY[why] : 'Not enough cash', 1.5); }
  }
  /* What an upgrade does, in numbers: hover it with a mouse, or hold a finger on it. Holding never buys. */
  const NUMBERS = [['Damage', q => q.dmg], ['Licks a second', q => 1 / q.rate], ['Reach', q => q.range], ['Bugs at once', q => q.targets], ['Smash size', q => q.splash], ['Hard hits', q => q.crit ? `1 in ${q.crit}, x${q.critBy}` : 0], ['Sees camo', q => q.sees ? 'Yes' : 0], ['Breaks armour', q => q.breaks ? 'Yes' : 0], ['Slows bugs', q => q.slow ? Math.round((1 - q.slow) * 100) + '%' : 0]];
  let held = false, holdT = 0, holdAt = null, tipFor = null, taught = 0;
  function showInfo(el) {
    const f = chosen(), what = el.dataset.info; if (!f || f.level) return; const def = S.FROGS[f.type], own = el.dataset.own, path = +what, t = f.tiers.slice(), show = v => typeof v === 'number' ? String(Math.round(v * 10) / 10) : v;
    let title = def.name, info = def.info, rows;
    if (what === 'me') rows = rowsOf(f.st).map(([n, q]) => q(f.st) ? `<i>${n}</i><b>${show(q(f.st))}</b>` : '').concat((f.stole ? [['Stolen so far', '$' + f.stole.toLocaleString('en')]] : []).concat(aidRows(f)).map(([n, v]) => `<i>${n}</i><b>${v}</b>`));
    else {
      const u = def.paths[path][t[path] - (own ? 1 : 0)]; title = u.name; info = u.info; const was = t.slice(), now = t.slice(); if (own) was[path]--; else now[path]++; const a = S.statsFor(f.type, was), b = S.statsFor(f.type, now);
      rows = rowsOf(f.st).map(([n, q]) => { const x = show(q(a)), y = show(q(b)); return x === y ? '' : `<i>${n}</i><b>${x === '0' ? '' : `${x}<svg viewBox="0 0 20 20"><path d="M3 10h11M9 4l6 6-6 6" fill="none" stroke="#ffd84a" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`}${y}</b>`; });
      { const q = u.set && u.set.super; if (q) rows.push(`<i>Own move, every</i><b>${q.every} s</b><i>Its damage</i><b>${q.top || q.dmg}</b>`); }
      const q = u.set && u.set.ability; if (q && q.loan) rows.push(`<i>Cash now</i><b>$${q.loan.toLocaleString('en')}</b><i>Pay it back</i><b>${q.debt ? 'Yes' : 'No'}</b>${q.touch ? `<i>Every pop pays</i><b>$${q.pay} for ${q.touch} s</b><i>Up to</i><b>$${q.most.toLocaleString('en')}</b>` : ''}<i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.pour) rows.push(`<i>Gold lilies</i><b>${q.pour}</b><i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.crate) rows.push(`<i>Crate</i><b>$${q.crate.toLocaleString('en')}</b>${q.storm ? '<i>Bugs blown back</i><b>All</b>' : ''}<i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.call) rows.push(`<i>Troops who come</i><b>${q.n}</b><i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.shells) rows.push(`<i>Shells</i><b>${q.shells} x ${q.dmg}</b><i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.heist) rows.push(`<i>Takes</i><b>${Math.round(q.heist * 100)}% of their cash</b><i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.dark) rows.push(`<i>Their frogs</i><b>Half speed</b><i>Lasts</i><b>${q.dark} s</b><i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.trojan) rows.push(`<i>Wooden frogs</i><b>${q.trojan}</b><i>Ants inside</i><b>7 each</b><i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.air) rows.push(`<i>Its damage</i><b>${q.air === 'hole' ? `${q.dmg * 2} a second, then ${q.end}` : q.waves > 1 ? `${q.waves} x ${q.dmg}` : q.dmg}</b><i>It hits</i><b>${{ carpet: 'The whole row', nuke: 'Every bug', squad: 'Every bug', warp: `The ${q.n} toughest`, hole: 'All it pulls in' }[q.air]}</b><i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.wiz) rows.push(`${q.dmg ? `<i>${q.wiz === 'hex' ? 'Damage to Beetles' : 'Its damage'}</i><b>${q.n > 1 ? `${q.n} x ${q.dmg}` : q.dmg}</b>` : ''}<i>It hits</i><b>${q.wiz !== 'meteor' ? 'Every bug' : q.n > 1 ? 'All along the row' : 'The biggest group'}</b>${q.time ? `<i>${q.wiz === 'hex' ? 'Snails for' : 'Time stands still for'}</i><b>${q.time} s</b>` : ''}<i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.nin) rows.push(`<i>Its damage</i><b>${q.waves ? `${q.waves} x ${q.dmg}` : q.dmg}</b><i>It hits</i><b>${q.nin === 'swarm' ? `The ${q.n} toughest` : 'Every bug'}</b>${q.nin === 'vanish' ? `<i>They walk back for</i><b>${q.time} s</b>${q.strip ? '<i>Camo and armour</i><b>Gone</b>' : ''}` : ''}<i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.rain) rows.push(`<i>Rain poison</i><b>x${q.rain}</b><i>Lasts</i><b>${q.time} s</b><i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.roll) rows.push(`<i>All your frogs</i><b>+${Math.round(q.roll * 100 - 100)}%</b><i>Lasts</i><b>${q.time} s</b><i>Ready again after</i><b>${q.wait} s</b>`); else if (q && q.hold) rows.push(`<i>Holds small ants for</i><b>${q.hold} s</b><i>Ready again after</i><b>${q.wait} s</b>`); else if (q) rows.push(`<i>Ability lasts</i><b>${q.time} s</b><i>Ready again after</i><b>${q.wait} s</b><i>Frogs helped</i><b>${q.near}</b>`);
    }
    const tip = $('tip'), r = el.getBoundingClientRect(), p = $('frogPanel').getBoundingClientRect(); tipFor = el; tip.className = 'info ' + (what === 'me' ? '' : 'p' + path); tip.innerHTML = `<b>${title}</b><span>${info}</span><div>${rows.join('')}</div>`; tip.hidden = false;
    tip.style.left = Math.max(8, p.left - tip.offsetWidth - 14) + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - tip.offsetHeight - 8, r.top + r.height / 2 - tip.offsetHeight / 2)) + 'px';
  }
  function hideInfo() { clearTimeout(holdT); holdAt = null; if (tipFor) { tipFor.classList.remove('held'); tipFor = null; $('tip').hidden = true; } }
  { const el = $('frogPanel'), info = e => e.target.closest('[data-info]');
    el.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || !live()) return; const q = info(e); if (q !== tipFor) { hideInfo(); if (q) showInfo(q); } });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideInfo(); });
    el.addEventListener('pointerdown', e => { held = false; if (e.pointerType === 'mouse' || !live()) return; const q = info(e); hideInfo(); if (!q) return; holdAt = [e.clientX, e.clientY]; holdT = setTimeout(() => { held = true; taught = 2; q.classList.add('held'); showInfo(q); snd('click'); }, 330); });
    el.addEventListener('pointermove', e => { if (holdAt && !held && Math.hypot(e.clientX - holdAt[0], e.clientY - holdAt[1]) > 14) { clearTimeout(holdT); holdAt = null; } });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerType !== 'mouse') hideInfo(); });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('focusin', e => { const q = info(e); if (q && q.matches(':focus-visible')) { hideInfo(); showInfo(q); } }); el.addEventListener('focusout', hideInfo); }
  let viaKeys = false;
  $('frogPanel').addEventListener('click', e => {
    if (held) { held = false; return; }
    const b = e.target.closest('button'); if (!b || b.dataset.i || !live()) return; viaKeys = e.detail === 0;
    if (b.dataset.a === 'close') return select(null);
    act(b.dataset.a, b.dataset.a === 'upgrade' ? { path: +b.dataset.p } : b.dataset.a === 'aim' ? { by: +b.dataset.by } : b.dataset.a === 'troop' ? { k: b.dataset.k } : b.dataset.a === 'flag' ? { go: +b.dataset.go } : b.dataset.a === 'ability' || b.dataset.a === 'form' || b.dataset.a === 'stance' ? { n: +b.dataset.n } : {});
  });
  // ability buttons at the foot of your own map, one per kind
  let abilityKey = '';
  function updateAbilities() {
    const me = game.sides[ME], own = me.frogs.filter(f => f.st.ability), h = S.heroOf(me), el = $('abilities');
    const list = (h ? S.HEROES[h.type].abilities.map((q, n) => ({ name: q.name, open: h.level >= q.level, n, pic: () => HeroArt.emblem(h.type, q.id), left: me.hero.wait[n], of: q.at(h.level).wait, ready: me.hero.wait[n] > 0 || me.hero.run ? 0 : 1, all: 1 })).filter(q => q.open): [])
      .concat([...new Set(own.map(f => f.st.ability.name))].map(name => { const all = own.filter(f => f.st.ability.name === name); return { name, pic: () => UpgradeArt.scene(FrogArt.lead(all[0].tiers), Math.max(...all[0].tiers), all[0].type), left: Math.min(...all.map(f => f.wait)), of: all[0].st.ability.wait, ready: all[0].st.ability.debt && me.debt > 0 ? 0 : all.filter(f => !f.wait).length, all: all.length }; }))
      .concat(h && h.type === 'robo' && h.level >= S.FORMS[1].level ? S.FORMS.map((F, i) => ({ name: F.name, form: i, on: h.form === i, pic: () => RobotArt.form(i), left: h.form === i ? 0 : Math.max(0, h.shift), of: S.CHANGE, ready: 0, open: h.level >= F.level })).filter(q => q.open) : []);
    const key = list.map(q => q.name).join();
    if (key !== abilityKey) { abilityKey = key; const [a, b] = [0, 1].map(k => list.filter(q => (q.form !== undefined) == k).map(q => `<button data-n="${q.name}" ${q.form !== undefined ? `data-hero-form data-form="${q.form}"` : q.n === undefined ? '' : `data-hero="${q.n}"`} aria-label="${q.name}"><img alt="" src="${q.pic()}"><i></i><b></b><span>${q.name}</span></button>`).join('')); el.innerHTML = a + (b && `<div class="forms">${b}</div>`); }
    const tiles = el.querySelectorAll('button'); list.forEach((q, i) => { const b = tiles[i]; b.classList.toggle('ready', q.ready > 0); if (q.form !== undefined) { b.classList.toggle('on', q.on); b.setAttribute('aria-pressed', q.on); } b.querySelector('i').style.background = `conic-gradient(#0000 ${(1 - q.left / q.of) * 360}deg, #000a 0)`; text(b.querySelector('b'), q.form !== undefined ? '' : q.ready ? (q.all > 1 ? 'x' + q.ready : '') : q.left > 0 ? Math.ceil(q.left) + 's' : ''); });
    if (h && selected === h.id) for (const b of $('frogPanel').querySelectorAll('[data-wait]')) { const w = me.hero.wait[+b.dataset.n], busy = w > 0 || !!me.hero.run; b.classList.toggle('off', busy); text(b.lastChild, w > 0 ? Math.ceil(w) + 's' : ''); b.style.setProperty('--have', (1 - w / b.dataset.wait) * 100 + '%'); }
  }
  // the robot's form, from the buttons at the foot of the map or the keys Q, W and E
  function shape(n) { const me = game.sides[ME], h = S.heroOf(me), F = S.FORMS[n]; if (!h || h.type !== 'robo' || h.form === n) return; if (h.level < F.level) hint(`${F.name} opens at level ${F.level}`, 1.5); else if (order({ do: 'form', frog: h.id, n })) { updateHud(); if (!online && selected === h.id) buildPanel(); } else hint(me.hero.run ? 'Not while he is a giant' : 'He just changed, give him a moment', 1.2); }
  $('abilities').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !live()) return; if (b.dataset.form) { shape(+b.dataset.form); return; } if (b.dataset.hero) { const h = S.heroOf(game.sides[ME]); if (h && S.HEROES[h.type].abilities[+b.dataset.hero].aimed) { aimHero(h, +b.dataset.hero); return; } if (h && order({ do: 'ability', frog: h.id, n: +b.dataset.hero })) updateHud(); else hint('Not ready yet', 1.2); return; } const f = game.sides[ME].frogs.find(f => f.st.ability && f.st.ability.name === b.dataset.n && !f.wait); if (f && order({ do: 'ability', frog: f.id })) { if (f.st.ability.loan) hint(f.st.ability.debt ? 'Half your income pays the loan back' : 'Every bug you pop pays gold!', 2.5); else if (f.st.ability.pour) hint('Sweep up the gold lilies!', 2.5); updateHud(); } else hint(f && game.sides[ME].debt > 0 ? `You still owe $${game.sides[ME].debt.toLocaleString('en')}` : 'Not ready yet', 1.5); });

  // ---------- panels ----------
  // Card pictures are the real models, drawn once.
  const picture = (function () {
    const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 100), draw = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    sc.add(...lights()); draw.setSize(224, 224, false); draw.setClearColor(0, 0);
    return (obj, px) => {
      draw.setSize(px || 224, px || 224, false);
      sc.add(obj); const undo = solid(obj), b = new T.Box3().setFromObject(obj), m = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() * .4;
      Object.assign(cam, { left: -r, right: r, top: r, bottom: -r }); cam.position.set(m.x, m.y + Math.sin(.75) * 20, m.z + Math.cos(.75) * 20); cam.lookAt(m); cam.updateProjectionMatrix();
      draw.render(sc, cam); sc.remove(obj); undo(); return draw.domElement.toDataURL();
    };
  })();
  const heroPic = (type, team) => HeroArt.whole(type, 1, team && 'bot'), turned = (m, a) => { const g = new T.Group(); m.rotation.y = a; g.add(m); return g; };
  const pics = {}; for (const t in S.FROGS) pics[t] = UpgradeArt.wholeOf(t); const bugPic = (t, turn, px, n) => { const m = bugModel(t, n), g = new T.Group(); m.rotation.y = turn; g.add(m); const q = picture(g, px); m.rotation.y = 0; return q; }; for (const t of S.ENABLED.bugs) pics[t] = bugPic(t, .6);
  const antPics = [], antPic = n => antPics[n] || (antPics[n] = bugPic('red', .6, 224, n)), typePic = (t, n, mod, one) => t === 'wasp' ? UpgradeArt[one ? 'oneBug' : 'bug'](WaspArt.FIRST) : t === 'king' ? UpgradeArt.king(S.kingAt(Math.max(1, game ? game.round : 1))) : isBoss(t) ? UpgradeArt.oneBug(BeetleArt.FIRST) : isAnt(t) ? UpgradeArt[one ? 'oneBug' : 'bug'](mod ? AntArt.look(0, mod) : n) : pics[t];
  const frogPic = (type, tiers) => type !== 'tongue' ? pics[type] : UpgradeArt.whole(tiers);
  // draw the ants and the upgrade pictures one at a time while nothing else is going on, so nothing stutters later
  const idle = window.requestIdleCallback || (f => setTimeout(f, 60)), todo = [() => heroPic(hero), () => heroPic(hero, 'orange'), () => frogModel(hero), () => frogModel('farmer'), () => frogModel('bubble'), () => BubbleArt.texture('plain'), () => frogModel('dart'), () => frogModel('chopper'), () => frogModel('jet'), () => frogModel('ninja'), () => frogModel('wizard'), () => frogModel('drum'), () => frogModel('general'), () => frogModel('sabo'), () => troopModel('trooper', 0), () => chuteModel(), ...finals.warm, () => DartArt.cloud('acid'), duckModel, () => rigModel(0), () => rigModel(1), () => rigModel(2), () => model('goldbug0', () => FarmArt.goldBug3(0)), () => model('bowlily', () => { const o = FarmArt.bowLily(); o.userData.edge = .045; return o; }), () => model('lily', () => { const o = FarmArt.lily(); o.userData.edge = .045; return o; })].concat(AntArt.LOOKS.map((_, i) => () => { antPic(i); i < BeetleArt.FIRST ? UpgradeArt.bug(i) : UpgradeArt.oneBug(i); }).concat([1, 2, 3, 4, 5].flatMap(t => [0, 1, 2].map(p => () => UpgradeArt.scene(p, t)))), () => heroModel(hero, 1));
  let warming = false; const warm = () => { warming = todo.length > 0; if (warming) { todo.shift()(); idle(warm); } }; idle(warm); warming = true;
  // a chosen frog's next looks are sculpted before they are bought, so buying never makes the game jump
  const ahead = new Set(); function ready(f) { if (f.level) { const n = HeroArt.look(f.level) + 1, t = dressed(ME, f.type); if (n < 4 && !ahead.has(t + n)) { ahead.add(t + n); todo.unshift(() => heroModel(t, n)); } } else f.tiers.forEach((t, i) => { const q = f.tiers.slice(), k = f.type + q.map((n, p) => p === i ? n + 1 : n).join(''); if (ahead.has(k) || !S.upgradeOn(game, ME, f, i).next) return; ahead.add(k); q[i]++; todo.unshift(() => frogModel(f.type, q), () => UpgradeArt.wholeOf(f.type, q), () => UpgradeArt.emblem(i, q[i], f.type)); }); if (!warming) { warming = true; idle(warm); } }
  function card(parent, img, html, title) { const b = document.createElement('button'); b.className = 'card'; b.setAttribute('aria-label', title); b.innerHTML = (img ? `<img alt="" src="${img}">` : '') + `<span class="num">${html}</span>`; $(parent).append(b); return b; }
  $('face0').src = UpgradeArt.portrait(PLAIN); $('face1').src = UpgradeArt.portrait(PLAIN, 'bot'); $('skillEasy').src = UpgradeArt.portrait(PLAIN);
  // the two teams on the title screen
  $('teamFrogs').innerHTML = [[0, 0, 4], [0, 4, 0]].map(t => `<img alt="" src="${UpgradeArt.whole(t)}">`).join('') + '<img alt="" id="heroStand">';
  $('teamBugs').innerHTML = [[5, 400], [1, 400], [0, 640]].map(([n, px]) => `<img alt="" src="${bugPic('red', -.55, px, n)}">`).join('');
  // tooltip beside a card, for a mouse or keyboard
  function tip(b, title, lines) {
    const show = () => { if (!live()) return; const el = $('tip'), q = b.getBoundingClientRect(); el.innerHTML = `<b>${title}</b>${lines.map(l => `<span>${l}</span>`).join('')}`; el.hidden = false; el.style.left = $('side').getBoundingClientRect().right + 10 + 'px'; el.style.top = Math.min(innerHeight - el.offsetHeight - 8, q.top) + 'px'; }, hide = () => { $('tip').hidden = true; };
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); }); b.addEventListener('pointerleave', hide); b.addEventListener('pointerdown', hide); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(); }); b.addEventListener('blur', hide);
  }
  const short = n => n >= 1000 ? (n / 1000).toFixed(1) + 'K' : n;
  // your hero: a card to place him from; once he is out it shows his level and opens his menu
  const heroCard = (() => {
    const b = card('frogs', '', '<span class="cost"><svg><use href="#i-coin"/></svg><i style="font-style:normal"></i></span><span class="lvb"><b></b><u><i></i></u></span>', 'Your hero (key H)'); b.classList.add('hero'); b.insertAdjacentHTML('afterbegin', '<img alt="">');
    const pick = () => { if (!live()) return; const me = game.sides[ME], f = S.heroOf(me), D = S.HEROES[me.hero.type]; if (f) { stopPlacing(); select(selected === f.id ? null : f.id); } else if (placing === me.hero.type) stopPlacing(); else if (me.cash < D.cost) hint('Not enough cash', 1.5); else { beginPlacing(me.hero.type); hint(`${D.name}: ${D.info}`, 2.5); } };
    b.addEventListener('pointerdown', e => { if (e.button) return; if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); const out = game && S.heroOf(game.sides[ME]); dragStart = out ? null : [e.clientX, e.clientY]; pick(); });
    b.addEventListener('click', e => { if (e.detail === 0) pick(); });
    tip(b, 'Your hero', ['One each match. He levels up by himself every round.', 'Key H']); let key = '';
    return { b, pick, show(me) {
      const f = S.heroOf(me), D = S.HEROES[me.hero.type], n = HeroArt.look(f ? f.level : comeback()), k = dressed(ME, me.hero.type) + n + !!f; if (k !== key) { key = k; b.querySelector('img').src = HeroArt.whole(dressed(ME, me.hero.type), n); b.classList.toggle('out', !!f); b.setAttribute('aria-label', f ? `${D.name}: open his menu (key H)` : `${D.name}, $${D.cost} (key H)`); }
      if (f) { const from = S.HERO_NEEDS[f.level - 1]; text(b.querySelector('.lvb b'), f.level >= S.TOP_LEVEL ? 'Max' : 'Lv ' + f.level); b.querySelector('.lvb u i').style.width = (f.level >= S.TOP_LEVEL ? 100 : (S.heroXp(me, f) - from) / (S.HERO_NEEDS[f.level] - from) * 100) + '%'; } else text(b.querySelector('.cost i'), String(D.cost));
      b.style.setProperty('--have', Math.min(100, me.cash / D.cost * 100) + '%'); b.classList.toggle('off', !f && me.cash < D.cost); b.classList.toggle('on', placing === me.hero.type || !!f && selected === f.id);
    } };
  })();
  const frogCards = Object.entries(S.FROGS).map(([type, d], i) => {
    const cost = d.cost, b = card('frogs', pics[type], `<span class="cost"><svg><use href="#i-coin"/></svg>${cost}</span>`, `${d.name}, $${cost}. ${d.info} (key ${i + 1})`); if (cost > 999) b.classList.add('dear');
    const pick = () => { if (!live()) return; if (placing === type) stopPlacing(); else if (S.full(game.sides[ME], type)) hint(enough(type), 1.5); else if (game.sides[ME].cash < cost) hint('Not enough cash', 1.5); else { beginPlacing(type); hint(`${d.name}: ${d.info}`, 2.5); } };
    b.addEventListener('pointerdown', e => { if (e.button) return; if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); dragStart = [e.clientX, e.clientY]; pick(); });
    b.addEventListener('click', e => { if (e.detail === 0) pick(); });     // keyboard press
    tip(b, d.name, [d.info, `Costs ${cost}, key ${i + 1}${d.limit ? `. ${d.limit} each at most` : ''}`]);
    return { b, type, cost, pick };
  });
  const boostCards = [['bugBoost', 'bug', 'Bug boost: your sent bugs run faster for 12 seconds'], ['frogBoost', 'frog', 'Frog boost: your frogs attack faster for 12 seconds']].map(([id, pic, info]) => {
    const b = card('boosts', UpgradeArt.boost(pic), '<span></span><i></i><i></i><i></i>', info);
    b.addEventListener('click', () => { if (!live()) return; const me = game.sides[ME]; if (order({ do: id })) { snd('boost'); hint(info, 2.5); updateHud(); } else hint(!me[id + 's'] ? 'No boosts left' : me[id + 'T'] > 0 ? 'Already boosted' : `Ready in ${Math.ceil(me[id + 'W'])} seconds`, 1.5); });
    b.classList.add(id); tip(b, info.split(':')[0], [info.split(': ')[1].replace(/^./, c => c.toUpperCase()), 'Three uses each match']);
    return { b, id, n: b.querySelector('.num span'), dots: b.querySelectorAll('.num i') };
  });
  const sendCards = S.SENDS.map(d => {
    const b = card('sends', typePic(d.type, 0, d.mod), `<span class="many">x${d.count}</span><span class="up"><svg><use href="#i-more"/></svg><i></i></span><span class="cost"><svg><use href="#i-coin"/></svg><i></i></span>`, d.id === 'king' ? 'Send a boss' : `Send ${d.count} ${d.name.toLowerCase()}${d.income ? ' and raise your income' : ''}`);
    b.addEventListener('click', () => {
      if (!live()) return; const me = game.sides[ME];
      if (order({ do: 'send', id: d.id })) { snd('send'); updateHud(); }
      else if (d.id === 'king' && game.round >= d.round && me.bossW > 0) hint(`Next boss in ${Math.ceil(me.bossW)} seconds`, 1.5);
      else hint(game.round < d.round ? `${d.name} unlock in round ${d.round}` : me.sends.length >= S.MAX_QUEUE ? 'Send queue is full' : 'Not enough cash', 1.5);
    });
    tip(b, d.id === 'king' ? 'Boss' : `${d.name} x${d.count}`, d.id === 'king' ? ['One huge bug with its own trick, straight to the other player. It eats 25 eggs', `They get a ${S.BOSS_WARN} second warning. One every ${S.BOSS_WAIT} seconds`, `From round ${d.round}, and dearer each round`] : [!d.income ? 'Slow, very tough, and eats ' + S.BUGS[d.type].leak + ' eggs. Shrugs off bubbles, sleep and shoves' : d.type === 'wasp' ? 'Fast, and nothing slows them down. Hurt ones get angry and faster. 2 eggs each' : d.mod & S.CAMO ? 'Only frogs that see camo can aim at them' : d.mod & S.ARMOUR ? 'Licks bounce off unless a frog breaks armour' : 'Sends bugs to the other player', d.income ? 'Raises your income for good.' : 'Does not raise your income: send it to finish someone off', d.round > 1 ? `From round ${d.round}` : 'They get tougher and dearer each round']);
    return { b, d, note: b.querySelector('.up i'), price: b.querySelector('.cost i') };
  });
  // empty places for bugs still to come
  for (const [id, n] of [['sends', 6]]) while ($(id).children.length < n) { const e = document.createElement('div'); e.className = 'empty'; e.innerHTML = `<img alt="" src="${UpgradeArt.bug([3, 5, 6][$(id).children.length - 3])}">` + '<svg><use href="#i-lock"/></svg>'; $(id).append(e); }
  let queueKey = '', cashShown = 0;
  const text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  function updateHud() {
    if (!game || !playing) return; const me = game.sides[ME];
    { const left = game.sides[1 - ME].boss; if (left > 0) { text($('warnLeft'), String(Math.ceil(left))); $('warnBar').style.width = left / S.BOSS_WARN * 100 + '%'; } else if (!$('warn').hidden) $('warn').hidden = true; }
    for (const s of [0, 1]) { const n = game.sides[s].lives; text($('lives' + spot(s)), String(n)); $('bar' + spot(s)).style.clipPath = `inset(0 ${100 - n / S.START_LIVES * 100}% 0 0)`; }
    text($('roundWord'), game.sudden ? 'Sudden' : game.round >= S.ROUNDS ? 'Last round' : game.round ? 'Round' : 'Starts in'); text($('round'), game.sudden ? 'Death' : String(game.round || Math.ceil(game.roundT))); text($('roundOf'), game.sudden ? 'First leak loses' : game.round ? 'of ' + S.ROUNDS : 'seconds'); $('badge').classList.toggle('last', game.round >= S.ROUNDS);
    cashShown = Math.abs(me.cash - cashShown) < 3 ? me.cash : cashShown + (me.cash - cashShown) * .55; text($('cash'), Math.floor(cashShown).toLocaleString('en')); text($('income'), me.income.toLocaleString('en'));
    $('ring').style.background = `conic-gradient(var(--up) ${(1 - game.payT / S.PAY_EVERY) * 360}deg, #0008 0)`;
    for (const c of boostCards) { const on = me[c.id + 'T'] > 0, rest = !on && me[c.id + 's'] ? me[c.id + 'W'] : 0; text(c.n, on || rest ? Math.ceil(on ? me[c.id + 'T'] : rest) + 's' : ''); c.b.style.setProperty('--left', me[c.id + 'T'] / S.BOOST_TIME); c.dots.forEach((d, i) => d.classList.toggle('used', i >= me[c.id + 's'])); c.b.classList.toggle('live', on); c.b.classList.toggle('off', !on && (rest > 0 || !me[c.id + 's'])); }
    const strong = antAt(Math.max(1, game.round)), key = strong + '-' + S.kingAt(Math.max(1, game.round)) + me.sends.map(q => q.type + q.mod).join(); if (key !== queueKey) { queueKey = key; $('queue').innerHTML = '<svg><use href="#i-swords"/></svg>' + Array.from({ length: S.MAX_QUEUE }, (_, i) => `<span>${me.sends[i] ? `<img alt="" src="${typePic(me.sends[i].type, strong, me.sends[i].mod, true)}"><b></b>` : ''}</span>`).join(''); for (const c of sendCards) c.b.querySelector('img').src = typePic(c.d.type, strong, c.d.mod); }
    { const b = $('queue').querySelector('b'); if (b) text(b, String(me.sends[0].left)); }   // how many of the first group are still to go
    const saving = (b, cost) => b.style.setProperty('--have', Math.min(100, me.cash / cost * 100) + '%');
    heroCard.show(me);
    for (const c of frogCards) { saving(c.b, c.cost); c.b.classList.toggle('off', me.cash < c.cost || S.full(me, c.type)); c.b.classList.toggle('on', placing === c.type); }
    for (const c of sendCards) { const locked = game.round < c.d.round, king = c.d.id === 'king', rest = king && me.bossW > 0, now = S.sendPrice(c.d, Math.max(1, game.round)); text(c.price, now.cost < 1e4 ? short(now.cost) : Math.round(now.cost / 1e3) + 'K'); saving(c.b, now.cost); c.b.classList.toggle('off', locked || me.cash < now.cost || (king ? rest : me.sends.length >= S.MAX_QUEUE)); if (king) { const e = c.b.querySelector('.many'); text(e, rest ? Math.ceil(me.bossW) + 's' : ''); c.b.classList.toggle('ready', !locked && !rest && me.cash >= now.cost); } c.b.classList.toggle('locked', locked); c.b.classList.toggle('noup', !locked && !now.income); text(c.note, locked ? 'R' + c.d.round : String(now.income)); }
    const f = chosen(); if (f) { text($('pops'), (f.st.grows ? f.earned : f.pops).toLocaleString('en')); if (f.st.bank && $('bank')) { text($('bank'), '$' + f.bank.toLocaleString('en')); text($('rate'), `+${Math.round(S.interest(f) * 100)}%`); $('bank').parentNode.classList.toggle('off', !f.bank); } for (const b of $('frogPanel').querySelectorAll('[data-cost]')) { b.classList.toggle('off', me.cash < +b.dataset.cost); b.style.setProperty('--have', Math.min(100, me.cash / b.dataset.cost * 100) + '%'); } }
    if (online) { const bars = stalled > .7 || Net.lag > 400 ? 1 : Net.lag > 180 ? 2 : 3, q = $('signal'); if (q.className !== 'n' + bars) { q.className = 'n' + bars; q.setAttribute('aria-label', ['Weak', 'Fair', 'Good'][bars - 1] + ' connection'); } }
    updateAbilities();
  }
  let hintT = 0;
  // the short ones all say why something can't be done
  function hint(t, sec) { if (sec < 2) snd('no'); text($('hint'), t); $('hint').classList.add('on');
    // with the upgrade menu open, sit in the middle of the space beside it
    const h = $('hint').style; h.left = h.maxWidth = '';
    if (selected) { const from = $('side').getBoundingClientRect().right, room = $('frogPanel').offsetLeft - from; if (room > 120) { h.left = from + room / 2 + 'px'; h.maxWidth = room - 12 + 'px'; } }
    clearTimeout(hintT); hintT = setTimeout(() => $('hint').classList.remove('on'), sec * 1000); }

  // online the match can't stop: the menu just opens over it
  function pause(on) {
    if (!$('vs').hidden || !playing || game.winner !== null) return;
    if (!online) { running = !on; Sound.quiet(on); }
    $('paused').hidden = !on; $('tip').hidden = true; $('restart').hidden = online; $('pauseWord').textContent = online ? 'Menu' : 'Paused';
    if (on) { $('pauseInfo').textContent = online ? `The match with ${Net.rival} keeps going` : `${game.map.name}, ${game.round ? `round ${Math.min(game.round, S.ROUNDS)} of ${S.ROUNDS}` : 'getting ready'}, ${skill} bot`; if (glitch) $('pauseInfo').textContent += ` (glitch in ${glitch})`; stopPlacing(); }
    if (selected) buildPanel();
  }
  $('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false);
  $('toMenu').onclick = () => { select(null); start(null); };
  $('quit').onclick = () => { if (online && !stalled && Net.order(game, { do: 'quit' })) $('paused').hidden = true; else { select(null); start(null); } };
  // sound switches: on the title screen and in the pause menu. Every other button just clicks
  const switches = [...document.querySelectorAll('[data-snd]')], showSwitches = () => { for (const b of switches) b.setAttribute('aria-pressed', Sound.set[b.dataset.snd]); }; showSwitches();
  for (const b of switches) b.onclick = () => { Sound.toggle(b.dataset.snd); showSwitches(); };
  addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('#frogs,#sends,#boosts,#abilities') && !(b.dataset.a && b.dataset.a !== 'close' && b.dataset.a !== 'aim')) Sound.play('click'); });
  // quick messages between the players
  const SAY = Unlocks.SAYS, sayT = [0, 0];
  function say(side, i) { const el = $('say' + side); el.innerHTML = (SAY[i].pic ? SAY[i].pic() : '') + `<span>${SAY[i].text}</span>`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(sayT[side]); sayT[side] = setTimeout(() => el.classList.remove('on'), 2400); }
  const chatOpen = on => { if (on) { [...$('chatMenu').children].forEach((b, i) => b.hidden = !Unlocks.has(SAY[i])); $('chatMenu').classList.toggle('two', Unlocks.has(SAY[4])); } $('chatMenu').hidden = !on; $('chat').setAttribute('aria-expanded', on); };
  $('chat').onclick = () => chatOpen($('chatMenu').hidden);
  SAY.forEach((t, i) => { const b = document.createElement('button'); b.innerHTML = (t.pic ? t.pic() : '') + `<span>${t.text}</span>`; b.className = 'btn blue'; b.onclick = () => { chatOpen(false); if (!live()) return; say(0, i); if (online) { Net.say(i); return; } const now = game; setTimeout(() => { if (game === now && live()) say(1, i ? 1 + Math.floor(Math.random() * 3) : 0); }, 1300); }; $('chatMenu').append(b); });
  addEventListener('pointerdown', e => { if (!e.target.closest('#chat,#chatMenu')) chatOpen(false); });
  $('restart').onclick = () => { select(null); start(skill); };
  $('again').onclick = () => { if (!online) { select(null); start(skill); return; } $('again').disabled = true; $('again').classList.remove('beat'); $('againWord').textContent = 'Waiting'; readyMark(0, true); Net.again(); };
  // menu: the match behind it plays on whichever map is picked
  S.MAPS.forEach((m, i) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.className = 'map-' + m.id; b.innerHTML = `<b>${m.name}</b><img alt="" src="${MapArt.preview(m, 620).toDataURL('image/jpeg', .88)}"><small>${m.info}</small>`; b.onclick = () => { mapIndex = i; menuState(); start(null); }; $('maps').append(b); });
  document.querySelectorAll('[data-skill]').forEach(b => b.onclick = () => { skill = b.dataset.skill; menuState(); });
  // ---------- choosing a hero ----------
  try { const h = localStorage.getItem('frogs-vs-bugs-hero'); if (h && Object.prototype.hasOwnProperty.call(S.HEROES, h)) hero = h; } catch (e) { /* private browsing */ }
  /* The team screen, before every match: one hero and three frogs. `slot` is the place being filled (0 the hero, 1 to 3 the
     frogs), `after` what the big button does once the team is ready. Picking a frog that is already in the team swaps the two places. */
  let saved = null; try { saved = JSON.parse(localStorage.getItem('frogs-vs-bugs-team')); } catch (e) { /* private browsing, or not a list */ }
  const team = [hero, ...S.teamIn(saved || ['tongue', 'bubble', 'dart'])]; let slot = 0, after = null;
  const teamPic = i => i ? UpgradeArt.wholeOf(team[i]) : HeroArt.whole(worn(team[0]), 1), teamName = i => S.defOf(team[i]).name;
  function teamSheet() {
    const id = team[slot], D = S.defOf(id); $('heroBig').src = slot ? frogBig(id) : heroPic(worn(id)); text($('heroName'), D.name); text($('heroInfo'), D.info); $('heroCost').innerHTML = COIN + D.cost;
    $('heroAble').className = slot ? 'three' : ''; $('heroAble').innerHTML = slot ? D.paths.map((p, i) => `<div class="able open p${i}"><img alt="" src="${UpgradeArt.scene(i, 4, id)}"><div><b>${pathName(id, i)}</b>${iButton('p', id, i, pathName(id, i))}</div><em>${p.length} upgrades</em></div>`).join('')
      : D.abilities.map((q, i) => `<div class="able open"><img alt="" class="tile" src="${HeroArt.emblem(id, q.id)}"><div><b>${q.name}</b>${iButton('a', id, i, q.name)}</div><em>Level ${q.level}</em></div>`).join('');
    text($('teamRule'), slot ? `Place ${D.limit ? `up to ${D.limit}` : 'as many as you like'}, and take two of the three upgrade paths on each.` : 'One hero each match. He gains a level by himself as the rounds go by, up to 20.');
    const choice = slot ? Object.keys(S.FROGS).map(k => [k, S.FROGS[k].name.replace(/ Frog|Fighter /g, ''), UpgradeArt.portraitOf(k)]) : Object.keys(S.HEROES).map(k => [k, S.HEROES[k].name, HeroArt.portrait(worn(k), 1)]), soon = slot ? [] : HeroArt.next.slice(0, Math.max(1, 4 - choice.length)); $('heroRow').style.gridTemplateColumns = `repeat(${Math.max(4, choice.length + soon.length)},minmax(0,1fr))`; $('heroRow').classList.toggle('many', choice.length + soon.length > 5); $('heroRow').classList.toggle('five', choice.length + soon.length === 5);
    $('heroRow').setAttribute('aria-label', slot ? 'Frogs' : 'Heroes'); $('heroRow').innerHTML = choice.map(([k, name, pic]) => `<button role="radio" aria-checked="${k === id}" class="${team.includes(k) ? 'in' : ''}" data-pick="${k}"><img alt="" src="${pic}"><span>${name}</span></button>`).join('') + soon.map(q => `<div class="soon"><img alt="" src="${q.pic}"><span>${q.name}</span><em>Soon</em></div>`).join('');
    $('slots').innerHTML = [0, 1, 2, 3].map(i => team[i] ? `<button data-slot="${i}" class="${i ? '' : 'h'}" aria-pressed="${i === slot}" aria-label="${i ? 'Frog' : 'Hero'}: ${teamName(i)}"><img alt="" src="${teamPic(i)}"><small>${i ? 'Frog ' + i : 'Hero'}</small></button>` : `<div class="empty" title="More frogs are coming">${LOCK}<small>Frog ${i}</small></div>`).join('');
  }
  const frogBigs = {}, frogBig = k => frogBigs[k] || (frogBigs[k] = UpgradeArt.wholeOf(k));
  function openTeam(word, icon, then) { slot = 0; after = then; text($('takeWord'), word); $('takeIcon').setAttribute('href', '#i-' + icon); teamSheet(); $('heroes').hidden = false; }
  function heroShown() { hero = team[0]; $('heroStand').src = heroPic(worn(hero)); $('lobHero').src = HeroArt.portrait(worn(hero), 1); }
  $('slots').onclick = e => { const b = e.target.closest('[data-slot]'); if (b) { slot = +b.dataset.slot; teamSheet(); $('slots').querySelector(`[data-slot="${slot}"]`).focus({ preventScroll: true }); } };
  $('heroRow').onclick = e => { const b = e.target.closest('[data-pick]'); if (b) { const was = team.indexOf(b.dataset.pick); if (was >= 0) team[was] = team[slot]; team[slot] = b.dataset.pick; teamSheet(); } };
  const keepTeam = () => { heroShown(); try { localStorage.setItem('frogs-vs-bugs-hero', hero); localStorage.setItem('frogs-vs-bugs-team', JSON.stringify(team.slice(1))); } catch (e) { /* full */ } $('heroes').hidden = true; };
  $('heroTake').onclick = () => { keepTeam(); if (after) after(); }; $('heroBack').onclick = keepTeam; heroShown();
  $('lobHeroPick').onclick = () => { if (!$('on-pick').hidden) openTeam('Done', 'swords', null); };
  // ---------- playing a friend: make a game and share its code, or type theirs ----------
  let joinT = 0, botT = 0, quick = false, myName = 'You';
  const moan = t => { text($('onNote'), t || ''); };
  function card3(n) { for (const k of ['pick', 'code', 'wait']) $('on-' + k).hidden = k !== n; $('myName').readOnly = n !== 'pick'; friendCard('', n === 'pick' ? 'Your friend' : n === 'code' ? 'Waiting' : 'Looking', n !== 'pick'); $('waitWord').classList.add('dots'); }
  function friendCard(name, word, busy, h) { $('lobFoeHero').hidden = !h; if (h) { const k = Unlocks.clean(Net.rivalLook, h).skin; $('lobFoeHero').src = HeroArt.portrait(k ? h + '@' + k : h, 1, 'bot'); } const el = $('lobFoe'); el.classList.toggle('here', !!name); el.classList.toggle('busy', !!busy); $('lobName').classList.toggle('dots', !!busy); text($('lobName'), name || word); }
  let store = null; try { store = localStorage; } catch (e) { /* private browsing */ }
  const mapCard = () => { $('mapPic').src = $('maps').children[mapIndex].querySelector('img').src; text($('makeMap'), S.MAPS[mapIndex].name); };
  function openOnline(t) { clearTimeout(joinT); clearTimeout(botT); joinT = 0; quick = false; text($('lobTitle'), 'Play a friend'); $('botNow').hidden = true; $('online').hidden = false; $('lobYou').src = $('face0').src; $('lobFace').src = $('face1').src; card3('pick'); moan(t); mapCard(); tiles(); if (!Net.able) moan('This browser can\'t play online. Try Chrome or Safari.'); }
  const tiles = () => { const v = $('codeIn').value; document.querySelectorAll('.way .tiles i').forEach((e, i) => { text(e, v[i] || ''); e.className = i === Math.min(v.length, Net.CODE - 1) ? 'at' : ''; }); $('joinIt').classList.toggle('dim-btn', v.length < Net.CODE); };
  for (const b of document.querySelectorAll('[data-map]')) { b.innerHTML = ARROW; b.onclick = () => { $('maps').children[(mapIndex + +b.dataset.map + S.MAPS.length) % S.MAPS.length].click(); mapCard(); }; }
  const hooks = () => {
    const name = myName = Net.tidyName($('myName').value || 'Player'); $('myName').value = name; if (store) try { store.setItem('frogs-vs-bugs-name', name); } catch (e) { /* full */ }
    return {
      name, hero: () => hero, team: () => team.slice(1), map: () => quick ? Math.floor(Math.random() * S.MAPS.length) : mapIndex, look: () => ({ skin: Unlocks.skin(hero), party: Unlocks.party }),
      code: c => { $('theCode').replaceChildren(...[...c].map(l => { const e = document.createElement('i'); e.textContent = l; return e; })); card3('code'); },
      met: n => { clearTimeout(botT); $('botNow').hidden = true; text($('waitWord'), 'Match found'); if (!$('online').hidden) { friendCard(n, '', false, Net.rivalHero); snd('place'); } },
      // the friend's card is shown for a moment before the match; neither side runs until both are in
      start: (i, both, all) => { heroes = both; teams = all; clearTimeout(joinT); joinT = setTimeout(() => { joinT = 0; $('online').hidden = true; select(null); mapIndex = i; menuState(); start('online'); }, $('online').hidden ? 0 : 1100); },
      say: i => { if (SAY[i] && playing) say(1, i); },
      again: () => { if (!$('end').hidden && !$('again').disabled) { text($('againWord'), 'Accept rematch'); $('again').classList.add('beat'); } readyMark(1, true); },
      slip, fix: g => { clearScene(); game = g; clock = 0; lastPay = g.payT; if (selected) buildPanel(); },
      fail: t => { if (playing && online) start(null); if (quick) { clearTimeout(botT); card3('wait'); text($('waitWord'), 'No match right now'); $('waitWord').classList.remove('dots'); $('lobFoe').classList.remove('busy'); moan(t); return; } openOnline(t); },
      left: how => {
        if (joinT || !playing || !online) { if (quick) seek('They left. Looking for someone else.'); else openOnline('Your friend left.'); return; }
        const who = $('foeName').textContent; clearTimeout(introT); $('vs').hidden = true; $('wait').hidden = true;
        if (game.winner === null) { game.winner = how === 'left' ? ME : -1; finish(how, who); }
        $('again').disabled = true; $('again').classList.remove('beat'); text($('againWord'), quick ? 'They left' : 'Friend left'); readyMark(1, false);
      }
    };
  };
  if (store) $('myName').value = store.getItem('frogs-vs-bugs-name') || '';
  $('friend').onclick = () => openTeam('Next', 'play', () => openOnline()); $('onBack').onclick = () => { clearTimeout(joinT); clearTimeout(botT); joinT = 0; Net.leave(); if ($('on-pick').hidden && !quick) openOnline(); else $('online').hidden = true; };
  /* Quick match: whoever else is looking right now, or a bot after a while. */
  const BOT_AFTER = window.FROGS_BOT_AFTER || 25000;
  function botMatch() { if (Net.quickly && !$('online').hidden && !Net.rival) { botT = setTimeout(botMatch, 4000); return; } Net.leave(); clearTimeout(botT); $('online').hidden = true; start(skill); }   // not while two players are just being put together
  function seek(note) {
    openOnline(note); if (!Net.able) return; quick = true; text($('lobTitle'), 'Quick match'); card3('wait'); text($('waitWord'), 'Looking for a player'); $('botNow').hidden = false; $('myName').readOnly = false;
    const h = hooks(); Object.defineProperty(h, 'name', { enumerable: true, get: () => Net.tidyName($('myName').value || 'Player') }); Net.quick(h); botT = setTimeout(botMatch, BOT_AFTER);
  }
  $('quick').onclick = () => openTeam('Find a match', 'swords', () => seek()); $('botNow').onclick = () => { Net.leave(); botMatch(); };
  $('make').onclick = () => { if (!Net.able) return; moan(); text($('waitWord'), 'Making a game'); card3('wait'); Net.host(hooks()); };
  const join = () => { const c = Net.clean($('codeIn').value); $('codeIn').value = c; tiles(); if (!Net.able) return; if (c.length !== Net.CODE) { moan(`A code has ${Net.CODE} letters`); return; } moan(); text($('waitWord'), 'Looking for your friend'); card3('wait'); Net.join(c, hooks()); };
  $('joinIt').onclick = join; $('codeIn').onkeydown = e => { if (e.key === 'Enter') join(); }; $('codeIn').oninput = () => { const v = Net.clean($('codeIn').value); if (v !== $('codeIn').value) $('codeIn').value = v; tiles(); };
  { const web = location.protocol.startsWith('http'), link = () => location.origin + location.pathname + '?join=' + $('theCode').textContent;
    $('copyWord').textContent = web ? 'Copy invite link' : 'Copy code';
    $('copy').onclick = async () => { const t = web ? link() : $('theCode').textContent; try { if (web && navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'Frogs vs Bugs', text: 'Play me at Frogs vs Bugs', url: t }); else { await navigator.clipboard.writeText(t); text($('copyWord'), 'Copied'); setTimeout(() => text($('copyWord'), web ? 'Copy invite link' : 'Copy code'), 1600); } } catch (e) { if (e.name !== 'AbortError') moan(t); } }; }
  { const c = Net.clean(new URLSearchParams(location.search).get('join')); if (c.length === Net.CODE) { history.replaceState(null, '', location.pathname); openOnline('Your friend invited you. Press Join to play.'); $('codeIn').value = c; tiles(); } }
  // ---------- what winning has unlocked ----------
  let partyT = 0; const partyIcon = { confetti: '#ffd84a', fireworks: '#ff6d52', bubbles: '#6fd4ff', eggs: '#a6ea4a', dance: '#69c847', gold: '#ffc12e' };
  function locker() {
    const n = Unlocks.wins, next = Unlocks.next(), was = next ? Math.max(0, ...Unlocks.all().filter(q => q.wins <= n).map(q => q.wins)) : 0; text($('winCount'), n + (n === 1 ? ' win' : ' wins')); $('winBar').style.width = next ? (n - was) / (next.wins - was) * 100 + '%' : '100%'; text($('winNext'), next ? `${next.wins - n} more for ${next.name}` : 'You have everything');
    const tile = (kind, id, q, pic, on, word) => { const open = Unlocks.has(q); return `<button class="t-${kind}${open ? '' : ' shut'}${on ? ' on' : ''}" data-${kind}="${id}" aria-pressed="${!!on}" aria-label="${q.name || q.text}, ${open ? word : q.wins + ' wins'}">${pic}<b>${q.name || q.text}</b><small>${open ? word : LOCK + q.wins + (q.wins === 1 ? ' win' : ' wins')}</small></button>`; };
    $('skinRow').innerHTML = Unlocks.SKINS.map((q, i) => { const on = Unlocks.skin(q.hero) === q.id; return tile('skin', i, q, `<img alt="" src="${HeroArt.whole(q.hero + '@' + q.id, 1)}">`, on, on ? 'Wearing' : 'Tap to wear'); }).join('');
    $('partyRow').innerHTML = Unlocks.PARTIES.map((q, i) => { const on = Unlocks.party === q.id; return tile('party', i, q, `<i class="gem ${q.id}" style="--c:${partyIcon[q.id]}">${q.id === 'eggs' ? '<svg><use href="#i-egg"/></svg>' : q.id === 'gold' ? '<svg><use href="#i-crown"/></svg>' : q.id === 'dance' ? `<img alt="" src="${UpgradeArt.portraitOf('tongue', PLAIN)}">` : ''}</i>`, on, on ? 'Chosen' : 'Tap to use'); }).join('');
    $('sayRow').innerHTML = Unlocks.SAYS.map((q, i) => q.wins ? tile('say', i, q, `<i class="gem">${q.pic()}</i>`, false, 'In your messages') : '').join('');
  }
  const party = (id, theirs) => { clearTimeout(partyT); if (!calm) Unlocks.celebrate($('lockParty'), id, theirs); partyT = setTimeout(() => { $('lockParty').innerHTML = ''; }, 5200); };
  const lockerShut = () => { clearTimeout(partyT); $('lockParty').innerHTML = ''; $('locker').hidden = true; heroShown(); };
  $('unlocks').onclick = () => { locker(); $('locker').hidden = false; }; $('lockBack').onclick = lockerShut;
  $('lockBox').onclick = e => { const b = e.target.closest('button'); if (!b || b.id) return; const { skin, party: p, say: m } = b.dataset, q = skin ? Unlocks.SKINS[skin] : p ? Unlocks.PARTIES[p] : Unlocks.SAYS[m]; if (p) party(q.id); if (!Unlocks.has(q)) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); return; } if (skin) Unlocks.wear(q); else if (p) Unlocks.party = q.id; else return; const at = b.dataset; locker(); const same = $('lockBox').querySelector(skin ? `[data-skin="${at.skin}"]` : `[data-party="${at.party}"]`); if (same) same.focus({ preventScroll: true }); };
  function menuState() { [...$('maps').children].forEach((b, i) => b.setAttribute('aria-checked', i === mapIndex)); document.querySelectorAll('[data-skill]').forEach(b => b.setAttribute('aria-checked', b.dataset.skill === skill)); }
  $('skillNormal').src = UpgradeArt.portrait([3, 0, 0]); menuState(); $('play').onclick = () => openTeam('Battle', 'swords', () => start(skill));
  addEventListener('keydown', e => {
    if (!playing) return;
    if (!$('vs').hidden) { if (!online && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) endVersus(); return; }
    if (e.key === 'Escape') { if (noteFor) showNote(null); else if (placing) stopPlacing(); else if (aiming) { aiming = null; range.visible = false; } else if (sending) { sending = 0; buildPanel(); } else if (selected) select(null); else pause($('paused').hidden); }
    else if (live() && '123'.includes(e.key)) { const c = frogCards.find(c => c.type === game.sides[ME].team[e.key - 1]); if (c) c.pick(); }
    else if (live() && (e.key === 'h' || e.key === 'H')) heroCard.pick();
    else if (live() && 'qwe'.includes(e.key.toLowerCase())) shape('qwe'.indexOf(e.key.toLowerCase()));
    else if (selected && chosen() && chosen().level && [',', '.', '/'].includes(e.key)) { e.preventDefault(); act('level', {}); }
    else if (selected && [',', '.', '/'].includes(e.key)) { e.preventDefault(); act('upgrade', { path: [',', '.', '/'].indexOf(e.key) }); }
    else if (selected && e.key === 'Backspace') act('sell', {});
  });
  document.addEventListener('visibilitychange', () => { Sound.away(document.hidden); if (document.hidden && !online) pause(true); });

  // ---------- main loop ----------
  let hudT = 0, paced = 0; const camAt = camera.position.clone();
  /* Runs the match for dt seconds. Online it waits for the other player's moves, keeps level with them, and
     after time away (a phone call, another tab) it catches up quickly without showing every lick. */
  let stalled = 0;
  /* A mistake in the drawing must never stop a match: what is on the screen is thrown away and built again from the match itself, and the pause
     menu says what it was, so that it can be found. */
  let glitch = '', said = '';
  function slip(e) { glitch = `round ${game.round}: ${String(e && e.message || e).slice(0, 70)}`; if (glitch !== said) console.warn('mended', e); said = glitch; }
  let mended = 0;
  function mend(e) {
    slip(e); if (performance.now() - mended < 3000) return; mended = performance.now();   // the same mistake every frame: do not wipe the field again and again
    for (const f of fx.splice(0)) { scene.remove(f.obj); if (f.own) f.own.dispose(); } for (const [id, a] of actors) { scene.remove(a.obj); actors.delete(id); }
  }
  function advance(dt) {
    const rate = online ? Net.rate() : 1, show = !document.hidden && rate < 4; clock += dt * rate;
    while (clock >= S.DT && running) {
      if (online && !Net.ready()) { clock = S.DT * .999; stalled += dt; break; }
      clock -= S.DT; stalled = 0; let mine = false;
      if (online) mine = Net.run(game); else try { bots.forEach((b, s) => b && b(game, s)); S.step(game); } catch (e) { slip(e); }
      if (playing) { if (show && game.payT > lastPay) { const f = $('paid'); { const q = game.sides[ME]; text(f, '+' + (q.debt > 0 ? Math.ceil(q.income / 2) : q.income)); } snd('pay'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } lastPay = game.payT; }
      const evs = game.events; game.events = []; for (const ev of evs) if (show || ev.e === 'end') try { handle(ev); } catch (e) { mend(e); }
      if (mine && running) { const b = booked; booked = null; if (selected) { if (b) done(...b); else buildPanel(); } updateHud(); }
    }
    if (online && running) {
      Net.flush(); const el = $('wait'), late = stalled > .7; if (el.hidden === late) { el.hidden = !late; chatOpen(false); }
      if (late) { const lost = Net.silent() > 4000; text($('waitFor'), lost ? 'Reconnecting' : `Waiting for ${Net.rival}`); text($('waitLeft'), lost ? `${Net.rival} has ${Math.max(0, Math.ceil(30 - Net.silent() / 1000))} seconds to come back` : ''); }
    }
  }
  // browsers stop drawing a tab you can't see, but an online match has to go on: a worker's clock still ticks there
  let beatAt = 0;
  const behind = () => { const now = performance.now(), dt = Math.min(2, (now - beatAt) / 1000); beatAt = now; if (online && running && document.hidden) { last = now; advance(dt); } };
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),60)']))); w.onmessage = behind; } catch (e) { setInterval(behind, 250); }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(.1, (now - last) / 1000 || 0)); last = now;
    if (running) {
      advance(dt);
      try { draw(dt, running ? clock : 0); } catch (e) { mend(e); }
      if ((hudT += dt) > .1) { hudT = 0; updateHud(); }
    }
    if (playing) {
      if (running) pace((now - paced) / 1000); paced = now;   // before drawing: a change of size wipes the picture
      shake = Math.max(0, shake - dt * 3.2); const k = calm ? 0 : shake * shake * .07; camera.position.set(Math.sin(now * .09) * k, camAt.y + Math.cos(now * .11) * k, camAt.z);
      gather(); renderer.render(scene, camera); if (bloom.on) { range.userData.u.glow.value = 1; bloom.render(scene, camera); range.userData.u.glow.value = 0; }
    }
  }
  start(null); requestAnimationFrame(frame); $('loading').remove();
  window.__game = { anyPic: (make, turn, px) => { const m = model('pic' + Math.random(), make), g = new T.Group(); m.rotation.y = turn || 0; m.scale.setScalar(.8); g.add(m); return picture(g, px || 300); }, frogPic3: (type, tiers, turn, px) => { const m = frogModel(type, tiers), g = new T.Group(); m.rotation.y = turn || 0; g.add(m); return picture(g, px || 300); }, bonePic: (k, rank, turn, m, blow, px) => { const g = new T.Group(), r = boneModel(k, rank).userData.rig; r.blow = blow || 0; r.seed = 1; for (let i = 0; i < 30; i++) BoneArt.move(r, Object.assign({ dt: .06, t: .4, go: 0, step: 0, wind: 0, p: -1, rise: 0, shake: 0 }, m)); r.g.scale.setScalar(1); r.g.rotation.y = turn || 0; g.add(r.g); return picture(g, px || 300); }, dragonPic: turn => { const g = new T.Group(), h = new T.Group(); h.rotation.y = turn; g.add(h); const add = (o, z, k) => { o.position.z = z; o.scale.setScalar(k); h.add(o); return o; }; add(dragonBit('head'), 0, 1.25); { const j = add(dragonBit('jaw'), .15, 1.25); j.position.y = -.2; j.rotation.x = .5; } for (let i = 0; i < 3; i++) add(dragonBit('ring'), -.85 - i * .42, 1); add(dragonBit('chest'), -2.75, 1.12); for (const e of [-1, 1]) add(dragonBit('wing', e), -2.75, 1.35).rotation.z = e * .3; for (let i = 0; i < 9; i++) add(dragonBit('ring', 1), -3.75 - i * .4, 1.35 - i * .11); return picture(g, 400); }, bugPic: (n, turn, px) => bugPic('red', turn, px, n), heroPic: (n, turn, px, team, type, form) => { const m = heroModel(type || 'croaks', n, team), g = new T.Group(); if (form !== undefined) m.userData.arms.forEach((q, i) => q.forEach(o => { o.visible = i === form; })); m.rotation.y = turn || 0; g.add(m); return picture(g, px || 400); }, get me() { return ME; },  pic: tiers => frogPic('tongue', tiers), chopperPic: (tiers, px, turn) => { const m = frogModel('chopper', tiers), g = new T.Group(); m.rotation.y = turn || 0; g.add(m); return picture(g, px || 400); }, ninjaPic: (tiers, px, turn, team) => { const m = frogModel('ninja', tiers, 0, team), g = new T.Group(); m.rotation.y = turn || 0; g.add(m); return picture(g, px || 400); }, wizardPic: (tiers, px, turn) => { const m = frogModel('wizard', tiers), g = new T.Group(); m.rotation.y = turn || 0; g.add(m); return picture(g, px || 400); }, wizThing: (k, px, turn) => { const g = new T.Group(), m = WizardArt[k](1); m.rotation.y = turn || 0; g.add(m); return picture(g, px || 300); }, jetPic: (tiers, px, turn) => { const m = frogModel('jet', tiers), g = new T.Group(); m.rotation.y = turn || 0; g.add(m); return picture(g, px || 400); }, drumPic: (tiers, px, turn, team) => { const m = frogModel('drum', tiers), g = new T.Group(); m.rotation.y = turn || 0; g.add(m); return picture(g, px || 400); }, dartPic: (tiers, px) => picture(frogModel('dart', tiers), px || 400), bubblePic: (tiers, px) => picture(frogModel('bubble', tiers), px || 400), farmPic: (tiers, px) => picture(frogModel('farmer', tiers), px || 400), antPic: (n, turn, px) => bugPic('red', turn, px, n), get state() { return game; }, get info() { return renderer.info; }, get quality() { return quality; }, screen(x, z) { const v = new T.Vector3(wx(ME, x), 0, wz(z)).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; } };
}, 30);
