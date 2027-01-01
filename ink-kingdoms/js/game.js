/* Drawing, controls and menus. Everything is plain blocks for now: no models.
   The match itself is `g` (sim.js). Nothing here changes it except through order(). */
(function () {
  'use strict';
  const T = window.THREE, S = window.Sim, N = window.Nations, Net = window.Net, $ = id => document.getElementById(id);
  const COLORS = [0x2f6fe0, 0xd8362c, 0x2f9a4a, 0xe07a1c, 0x8a48c8, 0x16959c], HATS = ['None', 'Crown', 'Top hat', 'Helmet', 'Cowboy'], NOBODY = 0x9aa3ad, REACH = 32, EDGE = [S.W + 3, S.H + 3];
  const side = s => s < 0 ? NOBODY : s === me ? mine : theirs, css = c => '#' + new T.Color(c).multiplyScalar(.8).getHexString(), text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  let mine = COLORS[0], theirs = COLORS[1];                          // the two kingdoms' colours
  let g = null, me = 0, solo = false, left = 0, picked = -1, seen = new Set(), ended = false;      // left: time not simulated yet

  // ---------- the scene ----------
  const canvas = $('view'), gl = new T.WebGLRenderer({ canvas, antialias: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .5, 900);
  gl.setPixelRatio(Math.min(devicePixelRatio, 2)); scene.background = new T.Color(0x9cc4de);
  scene.add(new T.HemisphereLight(0xffffff, 0x77886a, 2)); const sun = new T.DirectionalLight(0xffffff, 1.6); sun.position.set(-30, 60, 25); scene.add(sun);
  const BOX = new T.BoxGeometry(1, 1, 1), CONE = new T.ConeGeometry(.6, 1, 8), TUBE = new T.CylinderGeometry(.5, .5, 1, 12), BALL = new T.SphereGeometry(.5, 12, 8), SHAPES = { box: BOX, cone: CONE, cylinder: TUBE };
  const mats = new Map(), mat = c => { if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c })); return mats.get(c); };
  const block = (to, geo, c, x, y, z, w, h, d) => { const m = new T.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); to.add(m); return m; };
  block(scene, BOX, 0x8fb573, 0, -.5, 0, EDGE[0] * 2, 1, EDGE[1] * 2); const grid = new T.GridHelper(EDGE[0] * 2, Math.round(EDGE[0] / 2.5), 0x7ba160, 0x7ba160); grid.scale.z = EDGE[1] / EDGE[0]; grid.position.y = .02; scene.add(grid);
  function size() { const w = innerWidth, h = innerHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

  function sign(w) {                                  // a line of text that always faces you
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const t = new T.CanvasTexture(c), s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(w, w * 96 / 512, 1); let was = '';
    s.write = (say, color) => { if (was === say + color) return; was = say + color; const x = c.getContext('2d'); x.clearRect(0, 0, 512, 96); x.font = '600 50px system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = '#fff'; x.fillStyle = color; x.strokeText(say, 256, 66, 500); x.fillText(say, 256, 66, 500); t.needsUpdate = true; };
    s.gone = () => { t.dispose(); s.material.dispose(); }; return s;
  }

  // ---------- streams and forests ----------
  for (const x of [-36.25, 36.25]) { for (const z of [-20, 20]) block(scene, BOX, 0x3f8fd0, x, .01, z, 2.5, .1, 30); block(scene, BOX, 0x9cc9dc, x, .005, 0, 2.5, .08, 10); }
  const woods = S.FORESTS.map(([x, z]) => { const o = new T.Group(); o.position.set(x, 0, z); scene.add(o); for (let i = 0; i < 16; i++) { const a = (i % 4) * 2.5 - 3.75, b = (i >> 2) * 2.5 - 3.75, h = 4 + (i * 7 % 5) * .5; block(o, CONE, 0x3f7a3a, a, h / 2 + .6, b, 2.6, h, 2.6); block(o, TUBE, 0x6b4a2c, a, .4, b, .5, .8, .5); } return o; });
  const ditches = new Map();
  function drawGround() {
    g.fire.forEach((f, i) => { const o = woods[i]; o.visible = f !== 0; o.scale.y = f > 0 ? Math.max(.1, f / S.rules(g, 0).tools.burn.time) : 1; for (const m of o.children) if (m.geometry === CONE) m.material = mat(f > 0 ? 0xe8702a : 0x3f7a3a); });
    const now = new Set(g.trench); for (const c of now) if (!ditches.has(c)) { const p = S.mid(c); ditches.set(c, block(scene, BOX, 0x5f4a30, p.x, .03, p.z, 2.5, .08, 2.5)); } for (const [c, m] of ditches) if (!now.has(c)) { scene.remove(m); ditches.delete(c); }
  }

  // ---------- spots ----------
  const LOOK = { gold: [[BOX, 0xe0b020, 3, 2, 3]], tower: [[TUBE, 0x8a6a48, 1.6, 7, 1.6], [BOX, 0xb08a60, 3, 1.4, 3, 7]], barracks: [[BOX, 0x7a5a3c, 5, 2.4, 4]], forge: [[BOX, 0x454b54, 4, 2.6, 4], [TUBE, 0xe0702a, 1, 3, 1, 2.6]], nest: [[CONE, 0x6d5a8c, 6, 5, 6]] };
  const spots = S.MAP.map(([k, x, z], i) => {
    const o = new T.Group(), disc = new T.Mesh(new T.CylinderGeometry(S.NEAR, S.NEAR, .12, 40), new T.MeshLambertMaterial({ color: NOBODY, transparent: true, opacity: .55 })); o.position.set(x, 0, z); scene.add(o); disc.position.y = .06; o.add(disc);
    const body = new T.Group(), extra = new T.Group(), name = sign(12), hit = new T.Mesh(new T.CylinderGeometry(5.5, 5.5, k === 'hq' ? 12 : 7)); name.spot = i; name.position.y = k === 'hq' ? 13 : k === 'tower' ? 10.5 : 7; hit.position.y = k === 'hq' ? 6 : 3.5; hit.visible = false; hit.spot = i; o.add(body, extra, name, hit);
    for (const [geo, c, w, h, d, y = 0] of LOOK[k] || []) block(body, geo, c, 0, y + h / 2, 0, w, h, d);
    return { o, disc, body, extra, name, hit, was: '', glass: false };
  });
  // a building between the camera and my character turns to glass, and clicks go through it
  const panes = new Map(), pane = c => { if (!panes.has(c)) panes.set(c, new T.MeshLambertMaterial({ color: c, transparent: true, opacity: .22, depthWrite: false })); return panes.get(c); };
  function blocks(v) { const x = you.x - cam.position.x, z = you.z - cam.position.z, l = x * x + z * z, px = v.o.position.x - cam.position.x, pz = v.o.position.z - cam.position.z, k = l ? Math.max(0, Math.min(1, (px * x + pz * z) / l)) : 0; return cam.position.y < 16 && Math.hypot(px - x * k, pz - z * k) < 4.6 && Math.hypot(v.o.position.x - you.x, v.o.position.z - you.z) > 2 && px * x + pz * z < l; }
  const solidSpots = names => spots.flatMap(v => v.glass ? [] : names && v.name.visible ? [v.hit, v.name] : [v.hit]);
  const flag = new T.Group(); block(flag, TUBE, 0xffffff, 0, 5, 0, .25, 10, .25); block(flag, BOX, 0xffd54a, 1.2, 9, 0, 2.2, 1.6, .15); flag.visible = false; scene.add(flag);      // where new troops go
  const ring = new T.Mesh(new T.RingGeometry(S.NEAR, S.NEAR + .5, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff })); ring.position.y = .2; scene.add(ring);
  function drawSpots() {
    g.spots.forEach((p, i) => {
      const v = spots[i], r = S.rules(g, p.o < 0 ? me : p.o), age = p.k === 'hq' ? g.players[p.o].age : 0, key = [p.o, age, mine, theirs].join(); v.disc.material.color.set(side(p.o));
      if (v.was !== key) {
        v.was = key; v.glass = false; v.extra.clear(); const c = side(p.o);
        if (p.k === 'hq') { v.body.clear(); for (let a = 0; a <= age; a++) block(v.body, BOX, a % 2 ? 0xe8e4d8 : c, 0, 2 + a * 3, 0, 6.5 - a * 1.5, a ? 3 : 4, 6.5 - a * 1.5); }
        for (let n = 0; n < (r.spots[p.k].guns || 0); n++) { const a = n * 2.094 + .5; block(v.extra, TUBE, c, Math.cos(a) * 4.6, 1.2, Math.sin(a) * 4.6, 1, 2.4, 1); block(v.extra, BOX, 0x333a44, Math.cos(a) * 4.6, 2.7, Math.sin(a) * 4.6, .6, .6, 1.8); }
      }
      v.name.write(r.spots[p.k].name + (p.max ? ' ' + Math.ceil(p.hp / p.max * 100) + '%' : '') + (p.cap > 0 ? ' · taking ' + Math.floor(p.cap) + '%' : ''), p.o < 0 ? '#3c4550' : css(side(p.o)));
    });
    for (const v of spots) { const on = blocks(v); if (on !== v.glass) { v.glass = on; for (const m of [...v.body.children, ...v.extra.children]) m.material = (on ? pane : mat)(m.material.color.getHex()); } }
    spots.forEach((v, i) => { const d = cam.position.distanceTo(v.o.position), far = Math.max(.6, d / 75); v.name.visible = g.spots[i].o === me || Math.hypot(you.x - v.o.position.x, you.z - v.o.position.z) < 14; v.name.scale.set(12 * far, 2.25 * far, 1); });   // only my own spots and the one I stand next to
    BASE.forEach((m, i) => { const b = S.baseOf(g, i); m.position.set(b.x, .025, 0); m.scale.set(b.r, 1, b.r); m.material.color.set(side(i)); m.edge.material.color.set(side(i)); });
    lands.forEach((m, i) => { m.visible = i > 1 && !!tool && tool.t === 'build' && g.spots[i].o === me; if (m.visible) { const b = S.rules(g, me).land; m.scale.set(b, 1, b); } });
    const to = g.players[me].rally, p = to && (to.i === undefined ? S.mid(to.c) : g.spots[to.i]); flag.visible = !!to && (mode === 'train' || picked === me); if (flag.visible) flag.position.set(p.x, 0, p.z);
    ring.visible = picked >= 0; if (picked >= 0) ring.position.set(g.spots[picked].x, .2, g.spots[picked].z);
  }

  // ---------- what players have built ----------
  const BASE = [0, 1].map(i => { const m = new T.Mesh(new T.CircleGeometry(1, 96).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ transparent: true, opacity: .28 })), e = new T.Mesh(new T.RingGeometry(.99, 1, 96).rotateX(-Math.PI / 2), new T.MeshBasicMaterial()); e.position.y = .03; m.add(e); m.edge = e; scene.add(m); return m; });      // each base is tinted in its owner's colour
  const LAND = new T.RingGeometry(.985, 1, 64).rotateX(-Math.PI / 2), landMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7 }), lands = S.MAP.map(([, x, z]) => { const m = new T.Mesh(LAND, landMat); m.position.set(x, .15, z); m.visible = false; scene.add(m); return m; });
  function pieceLook(o, k, P, c, lv) {                 // o: its group, standing on the ground; what turns to aim goes into the group this returns
    const head = new T.Group(), up = 1 + lv * .12, B = (...a) => block(o, BOX, ...a), H = (geo, ...a) => block(head, geo, ...a); o.add(head);
    if (k === 'bridge') { B(0x9a6b3c, 0, .18, 0, 2.5, .25, 2.5); for (const e of [-1.1, 1.1]) B(0x6b4726, 0, .5, e, 2.5, .5, .15); }
    else if (P.gate) { for (const e of [-1, 1]) { B(0x8a6a44, e, 1.1 * up, 0, .5, 2.2 * up, 1.2); B(0x8a6a44, 0, 1.1 * up, e, 1.2, 2.2 * up, .5); } B(c, 0, 2.3 * up, 0, 2.5, .4, 2.5); }
    else if (P.slow) { for (const e of [-.8, 0, .8]) { B(0x707a84, 0, .5, e, 2.5, .08, .08); B(0x707a84, e, .5, 0, .08, .08, 2.5); B(0x59442c, e, .35, e, .15, .7, .15); } }
    else if (P.uses) { if (P.splash) { block(o, TUBE, 0x3a4048, 0, .1, 0, 1.3, .2, 1.3); block(o, TUBE, 0xe03020, 0, .25, 0, .35, .15, .35); } else for (let i = 0; i < 9; i++) block(o, CONE, 0x59626c, (i % 3 - 1) * .75, .3 * up, ((i / 3 | 0) - 1) * .75, .45, .6 * up, .45); }
    else if (P.income) { B(0x7a5230, 0, .1, 0, 2.4, .2, 2.4); for (const e of [-.8, -.25, .3]) B(0xe8c83a, e, .45 * up, 0, .3, .6 * up, 2.1); B(0xb8402c, .85, .55 * up, -.6, .7, 1.1 * up, .9); B(0xffffff, .85, 1.15 * up, -.6, .8, .12, 1); }
    else if (P.room) { B(0xe8dcc0, 0, .8 * up, 0, 2, 1.6 * up, 2); const m = block(o, CONE, c, 0, 2.2 * up, 0, 3, 1.3 * up, 3); m.rotation.y = .39; B(0x6b4726, 0, .5, 1.01, .5, 1, .05); }
    else if (P.sight) { B(0x59626c, 0, .5, 0, 1.6, 1, 1.6); block(o, TUBE, 0x8b97a3, 0, 2 * up, 0, .3, 3 * up, .3); head.position.y = 3.6 * up; const m = H(CONE, c, 0, 0, .2, 2, .7, 2); m.rotation.x = -1.9; }
    else if (P.repair) { B(0xe0b020, 0, .7 * up, 0, 2.2, 1.4 * up, 2.2); B(0x333a44, 0, 1.45 * up, 0, 2.3, .15, 2.3); B(c, 0, 1.8 * up, 0, 1.4, .4, .35); B(c, .5, 1.8 * up, 0, .35, .4, 1.1); }
    else if (P.mult) { const red = P.mult.troopDmg; B(red ? 0x59626c : 0xc9b48a, 0, .9 * up, 0, 2.3, 1.8 * up, 2.3); B(c, 0, 1.9 * up, 0, 2.5, .25, 2.5); B(red ? 0xd8362c : 0xffffff, 0, 2.3 * up, 0, .5, .6, .5); }
    else if (P.heal) { B(0xffffff, 0, .9 * up, 0, 2.2, 1.8 * up, 2.2); B(0xd8362c, 0, 1.85 * up, 0, 1.5, .15, .45); B(0xd8362c, 0, 1.85 * up, 0, .45, .15, 1.5); B(c, 0, .2, 0, 2.4, .4, 2.4); }
    else if (P.range) {
      const tall = P.range > 20 ? 4 : P.splash ? 1 : 1.9; block(o, TUBE, c, 0, tall * up / 2, 0, P.splash ? 2.3 : P.range > 20 ? 1.3 : 2, tall * up, P.splash ? 2.3 : P.range > 20 ? 1.3 : 2); head.position.y = tall * up + .3;
      H(BOX, 0x333a44, 0, 0, 0, .9, .7, .9); if (P.splash) { const m = H(TUBE, 0x22282f, 0, .5, .3, .8, 1.5, .8); m.rotation.x = .6; } else H(BOX, 0x22282f, 0, .05, P.range > 20 ? 1.4 : .9, .2, .2, P.range > 20 ? 2.4 : 1.4);
    }
    else { B(P.age ? 0x8b97a3 : 0xb9a47a, 0, up, 0, 2.5, 2 * up, 2.5); B(c, 0, 2 * up + .04, 0, 2.1, .12, 2.1); }
    for (let i = 0; i < lv; i++) B(0xffd54a, -.5 + i, .35, 1.28, .5, .3, .08);      // a gold mark for each level
    return head;
  }
  const built = new Map(); let sparkle = new Map();        // sparkle: which pieces just fired, by square, and where at
  function drawPieces(dt) {
    const live = new Set();
    for (const p of g.pieces) {
      const P = p.k === 'bridge' ? {} : S.rules(g, p.s).pieces[p.k]; if (P.hides && p.s !== me && !ended) continue; live.add(p.id); let v = built.get(p.id);
      if (v && v.lv !== p.lv) { scene.remove(v.o); v = null; }
      if (!v) { v = { o: new T.Group(), lv: p.lv, grow: .02, turn: p.s ? -Math.PI / 2 : Math.PI / 2 }; v.head = pieceLook(v.o, p.k, P, side(p.s), p.lv); v.head.rotation.y = v.turn; v.bar = block(v.o, BOX, 0x38c04a, 0, 3.4, 0, 2, .2, .2); v.o.position.set(p.x, 0, p.z); scene.add(v.o); built.set(p.id, v); }
      const full = p.t > 0 ? Math.max(.15, 1 - p.t / S.rules(g, p.s).buildTime) : 1; v.grow += (full - v.grow) * Math.min(1, dt * 9); v.o.scale.y = v.grow; v.bar.visible = p.hp < p.max - .5; v.bar.scale.x = Math.max(.01, p.hp / p.max) * 2;
      const q = sparkle.get(p.c); if (q) v.turn = Math.atan2(q.tx - p.x, q.tz - p.z); v.head.rotation.y += Math.atan2(Math.sin(v.turn - v.head.rotation.y), Math.cos(v.turn - v.head.rotation.y)) * Math.min(1, dt * 12);
    }
    sparkle.clear(); for (const [id, v] of built) if (!live.has(id)) { scene.remove(v.o); built.delete(id); }
    chosenRing.visible = pieceAt >= 0 && !!here(pieceAt); if (chosenRing.visible) { const p = S.mid(pieceAt); chosenRing.position.set(p.x, .25, p.z); } else pieceAt = -1;
  }
  const here = c => g.pieces.find(p => p.c === c), chosenRing = new T.Mesh(new T.RingGeometry(1.8, 2.1, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff })); scene.add(chosenRing); chosenRing.visible = false; let pieceAt = -1;

  // ---------- troops: drawn between the last two steps, so they glide ----------
  const chosen = new Set(), FOOT = new T.RingGeometry(.95, 1.25, 24).rotateX(-Math.PI / 2), footMat = new T.MeshBasicMaterial({ color: 0xffffff });
  const troops = new Map(); let before = new Map();
  const remember = () => { before = new Map(g.units.map(u => [u.id, [u.x, u.z]])); };
  function spy() {                                    // which of the other side's troops I can see
    const own = g.units.filter(u => u.s === me), posts = g.spots.filter(p => p.o === me).map(p => [p, S.rules(g, me).spots[p.k].sight]).concat(g.pieces.filter(p => p.s === me && p.k !== 'bridge').map(p => { const P = S.rules(g, me).pieces[p.k]; return [p, P.sight ? P.sight + p.lv * 15 : (P.range || 6) + 3]; }), [[S.baseOf(g, me), S.baseOf(g, me).r + 4]]); seen = new Set();
    for (const u of g.units) if (u.s === me || ended || posts.some(([p, r]) => S.dist(p, u) < r) || own.some(q => S.dist(q, u) < 16)) seen.add(u.id);
  }
  function drawTroops(part, dt) {
    const live = new Set();
    for (const u of g.units) {
      if (!seen.has(u.id)) continue; live.add(u.id); const K = S.rules(g, u.s).troops[u.k]; let v = troops.get(u.id), b = before.get(u.id) || [u.x, u.z];
      if (!v) { v = new T.Group(); const z = K.size; block(v, SHAPES[K.shape] || BOX, side(u.s), 0, z * .8, 0, z, z * 1.6, z); block(v, BOX, 0x22282f, 0, z, z * .6, z * .25, z * .25, z * .9); v.bar = block(v, BOX, 0x38c04a, 0, z * 1.6 + .6, 0, 1.4, .16, .16); v.ring = new T.Mesh(FOOT, footMat); v.ring.scale.setScalar(z); v.ring.position.y = .12; v.add(v.ring); v.step = 0; v.rotation.y = u.s ? -Math.PI / 2 : Math.PI / 2; scene.add(v); troops.set(u.id, v); }
      const x = b[0] + (u.x - b[0]) * part, z = b[1] + (u.z - b[1]) * part, dx = u.x - b[0], dz = u.z - b[1]; v.position.set(x, 0, z); v.ring.visible = chosen.has(u.id);
      if (dx * dx + dz * dz > .002) { v.step += dt * 11; v.position.y = Math.abs(Math.sin(v.step)) * .16; }
      if (dx * dx + dz * dz > .004) { const want = Math.atan2(dx, dz); v.rotation.y += Math.atan2(Math.sin(want - v.rotation.y), Math.cos(want - v.rotation.y)) * Math.min(1, dt * 10); }
      v.bar.visible = u.hp < u.max; v.bar.scale.x = Math.max(.01, u.hp / u.max) * 1.4;
    }
    for (const [id, v] of troops) if (!live.has(id)) { scene.remove(v); troops.delete(id); chosen.delete(id); }
  }
  // shots and explosions
  const sparks = [], wire = [new T.LineBasicMaterial({ color: 0xfff2a0 })], blast = new T.MeshBasicMaterial({ color: 0xff9a30, transparent: true, opacity: .5 });
  function shots() {
    for (const q of g.shots) {
      if (q.high) sparkle.set(S.at(q.x, q.z), q); if (sparks.length > 150) continue; let m;
      if (q.boom) { m = new T.Mesh(BALL, blast); m.position.set(q.x, 0, q.z); m.scale.setScalar(q.boom * 2); m.life = .4; }
      else { m = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(q.x, q.high ? 2.7 : 1, q.z), new T.Vector3(q.tx, 1, q.tz)]), wire[0]); m.life = .08; m.own = true; }
      scene.add(m); sparks.push(m);
    }
  }
  const aims = []; function drawSparks(dt) {
    for (let i = sparks.length - 1; i >= 0; i--) { const m = sparks[i]; if ((m.life -= dt) <= 0) { scene.remove(m); if (m.own) m.geometry.dispose(); sparks.splice(i, 1); } }
    while (aims.length < g.strikes.length) { const m = new T.Mesh(ring.geometry, new T.MeshBasicMaterial({ color: 0xff3020 })); m.position.y = .3; scene.add(m); aims.push(m); }
    aims.forEach((m, i) => { const a = g.strikes[i]; m.visible = !!a; if (a) m.position.set(a.x, .3, a.z); });
  }

  // ---------- the running characters: for show only, they never touch the match ----------
  function hat(b, n) {
    const c = new T.Group(); c.position.y = 2.45; b.add(c); const add = (geo, color, ...a) => block(c, geo, color, ...a);
    if (n === 1) { add(TUBE, 0xffc83a, 0, .1, 0, .7, .25, .7); for (let i = 0; i < 5; i++) add(CONE, 0xffc83a, Math.cos(i * 1.257) * .3, .32, Math.sin(i * 1.257) * .3, .2, .3, .2); }
    if (n === 2) { add(TUBE, 0x22252b, 0, 0, 0, 1.1, .08, 1.1); add(TUBE, 0x22252b, 0, .35, 0, .7, .7, .7); add(TUBE, 0xb3201c, 0, .12, 0, .72, .14, .72); }
    if (n === 3) { add(BALL, 0x5f7a3a, 0, -.15, 0, .95, .75, .95); }
    if (n === 4) { add(TUBE, 0x8a5a30, 0, -.02, 0, 1.4, .08, 1.1); add(TUBE, 0x8a5a30, 0, .2, 0, .65, .45, .65); }
    return c;
  }
  function person() {
    const o = new T.Group(), b = new T.Group(); o.add(b); const shirt = [block(b, BOX, 0xffffff, 0, 1.25, 0, .8, 1, .5)]; let top = null, was = 0; block(b, BALL, 0xf0c8a0, 0, 2.1, 0, .75, .75, .75); block(b, BOX, 0x22282f, 0, 2.15, .36, .4, .12, .1);
    const limb = (x, y, h, c) => { const p = new T.Group(); p.position.set(x, y, 0); block(p, BOX, c, 0, -h / 2, 0, .25, h, .25); b.add(p); return p; };
    const legs = [limb(-.2, .8, .8, 0x22282f), limb(.2, .8, .8, 0x22282f)], arms = [limb(-.54, 1.7, .8, 0xffffff), limb(.54, 1.7, .8, 0xffffff)], name = sign(4.5); name.position.y = 2.9; o.add(name); o.visible = false; scene.add(o); let run = 0;
    shirt.push(arms[0].children[0], arms[1].children[0]);
    return { o, name, wear(color, n) { for (const m of shirt) m.material = mat(color); if (top) b.remove(top); top = hat(b, n); }, pose(p, dt) { o.position.set(p.x, p.y, p.z); o.rotation.y = p.r; run += dt * p.v * 1.3; const air = Math.abs(p.y - was) > dt * 1.5; was = p.y; const a = air ? .7 : Math.sin(run) * Math.min(1, p.v / 8) * .9; legs[0].rotation.x = arms[1].rotation.x = a; legs[1].rotation.x = arms[0].rotation.x = -a; if (p.w > 0) { arms[1].rotation.x = 0; arms[1].rotation.z = 2.6 + Math.sin(performance.now() / 90) * .4; } else arms[1].rotation.z = 0; } };
  }
  const hero = person(), pal = person(), you = { x: 0, y: 0, z: 0, r: 0, v: 0, w: 0, up: 0 }; let yaw = 0, pitch = .35, sent = 0, heardPose = [];
  const keys = new Set(), stick = { x: 0, y: 0 };
  function walk(dt) {
    let x = stick.x, y = stick.y; const k = (...a) => a.some(q => keys.has(q)) ? 1 : 0;
    x += k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); y += k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
    const l = Math.hypot(x, y), want = l > .1 ? Math.min(1, l) * (k('ShiftLeft', 'ShiftRight') || l > .95 && stick.x ** 2 + stick.y ** 2 > .9 ? 17 : 10) : 0; you.v += (want - you.v) * Math.min(1, dt * 12);
    if (l > .1) { const a = Math.atan2(x, y), to = yaw - a; you.r += Math.atan2(Math.sin(to - you.r), Math.cos(to - you.r)) * Math.min(1, dt * 14); }
    const mx = Math.sin(you.r) * you.v * dt, mz = Math.cos(you.r) * you.v * dt;      // walls stop you, but you can jump on top and walk along them
    if (floor(you.x + mx + Math.sign(mx) * .4, you.z) <= you.y + .5) you.x += mx; if (floor(you.x, you.z + mz + Math.sign(mz) * .4) <= you.y + .5) you.z += mz;
    const low = floor(you.x, you.z); you.up -= 32 * dt; you.y += you.up * dt; if (you.y <= low) { you.y = low; you.up = 0; } you.w = Math.max(0, you.w - dt);
    for (const p of g.spots) { const d = Math.hypot(you.x - p.x, you.z - p.z), r = p.k === 'hq' ? 4.8 : 3.4; if (d < r && d > 0) { you.x = p.x + (you.x - p.x) / d * r; you.z = p.z + (you.z - p.z) / d * r; } }
    you.x = Math.max(-EDGE[0], Math.min(EDGE[0], you.x)); you.z = Math.max(-EDGE[1], Math.min(EDGE[1], you.z));
  }
  const jump = () => { if (you.y <= floor(you.x, you.z) + .01) you.up = 13; };
  let tops = new Map(), topsFor = ''; function floor(x, z) { const key = g.ver + ':' + me; if (topsFor !== key) { topsFor = key; tops = new Map(g.pieces.filter(p => p.k !== 'bridge').map(p => [p.c, S.rules(g, p.s).pieces[p.k]]).filter(q => q[1].solid && !q[1].gate).map(q => [q[0], 2.1])); } return tops.get(S.at(x, z)) || 0; }
  function hearPose(p) { if (!Array.isArray(p) || p.length !== 6 || !p.every(Number.isFinite)) return; heardPose.push([performance.now(), p]); if (heardPose.length > 30) heardPose.shift(); }
  function friend(now, dt) {                          // the other character, drawn a moment late so it can glide between what arrives
    if (solo) { const t = now / 9000, x = Math.cos(t) * 12, z = Math.sin(t) * 12; pal.o.visible = true; pal.pose({ x, y: 0, z, r: Math.atan2(-Math.sin(t), Math.cos(t)), v: 3, w: 0 }, dt); return; }
    pal.o.visible = heardPose.length > 0; if (!heardPose.length) return; const t = now - 130; let i = heardPose.length - 1; while (i > 0 && heardPose[i][0] > t) i--;
    const a = heardPose[i], b = heardPose[i + 1] || a, f = b === a ? 1 : Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), mix = n => a[1][n] + (b[1][n] - a[1][n]) * f, turn = b[1][3] - a[1][3];
    pal.pose({ x: mix(0), y: mix(1), z: mix(2), r: a[1][3] + Math.atan2(Math.sin(turn), Math.cos(turn)) * f, v: mix(4), w: b[1][5] }, dt);
  }
  const eye = { x: 0, y: 0, z: 0, far: 15, want: 15, yaw: 0, pitch: .35 };      // the camera glides after the character, and after the mouse
  function camera(dt) {
    const k = Math.min(1, dt * 16), m = Math.min(1, dt * 26); eye.x += (you.x - eye.x) * k; eye.z += (you.z - eye.z) * k; eye.y += (you.y - eye.y) * Math.min(1, dt * 9); eye.far += (eye.want - eye.far) * Math.min(1, dt * 10); eye.yaw += (yaw - eye.yaw) * m; eye.pitch += (pitch - eye.pitch) * m;
    const c = Math.cos(eye.pitch), r = eye.far; cam.position.set(eye.x - Math.sin(eye.yaw) * c * r, Math.max(.6, eye.y + 2.5 + Math.sin(eye.pitch) * r), eye.z - Math.cos(eye.yaw) * c * r); cam.lookAt(eye.x, eye.y + 2.5, eye.z);
  }

  // ---------- orders ----------
  function order(c, quiet) { const no = S.why(g, me, c); if (no) { if (!quiet) note(no); return false; } if (solo) S.command(g, me, c); else Net.order(g, c); panel(); return true; }
  const army = () => [...chosen].filter(id => g.units.some(u => u.id === id));
  let noteT = 0; const note = (t, ms = 2000) => { text($('note'), t); noteT = performance.now() + ms; };
  const button = (c, name, more) => { const no = S.why(g, me, c); return `<button data-c='${JSON.stringify(c)}' ${no ? 'disabled' : ''}>${name}<small>${no || more}</small></button>`; };
  const pct = v => Math.round(Math.abs(1 - v) * 100);
  function does(k, lv) {                              // what a piece of mine does at this level, in a few words
    const r = S.rules(g, me), P = r.pieces[k], L = r.levels[lv], m = P.mult && Object.values(P.mult)[0], power = S.rules(g, me).ages[g.players[me].age].power;
    if (P.income) return `+${(P.income * L.power * r.mult.income * r.mult.farm).toFixed(1)} gold a second`; if (P.room) return `Room for ${Math.round(P.room * (lv + 1) * r.mult.room)} more troops`; if (m) { let v = 1; for (let i = 0; i <= lv; i++) v *= m; return P.text.replace('#', pct(v)); }
    if (P.sight) return 'Shows enemy troops far around your base'; if (P.repair) return `Repairs what is near, ${Math.round(P.repair * L.power * r.mult.heal)} health a second`; if (P.heal) return `Heals troops near it, ${Math.round(P.heal * L.power * r.mult.heal)} health a second`;
    if (P.uses) return `${Math.round(P.dmg * L.power * power)} damage to who steps on it${P.hides ? '. Your enemy can\'t see it' : ''}`; if (P.dmg) return `${Math.round(P.dmg * L.power * power)} damage every ${P.rate}s${P.splash ? ' to a group' : ''}, reaches ${P.range}`; return P.slow ? 'Slows enemy troops down' : P.gate ? 'Lets only your own troops through' : 'Enemy troops have to go round it or break it';
  }
  const opens = a => { const r = S.rules(g, me); return [...Object.values(r.troops), ...Object.values(r.pieces), ...(r.power ? [r.power] : [])].filter(v => v.age === a && !v.free).map(v => v.name).join(', '); };      // what an age brings
  let drawn = '';
  function panel() {
    const el = $('panel'), q = pieceAt >= 0 && here(pieceAt); el.hidden = picked < 0 && !q; if (el.hidden) { drawn = ''; return; }
    if (q) {
      const r = S.rules(g, me), P = r.pieces[q.k], L = r.levels, next = L[q.lv + 1];
      const h = `<button class="x" data-x="1" aria-label="Close">✕</button><h2>${P.name}, level ${q.lv + 1}</h2><p>${does(q.k, q.lv)}</p><p>Health ${Math.ceil(q.hp)} / ${Math.round(q.max)}</p><div class="row">${next ? button({ t: 'up', c: q.c }, 'Upgrade' + key('R'), `${S.price.up(g, me, q)} gold. ${does(q.k, q.lv + 1) === does(q.k, q.lv) ? '' : does(q.k, q.lv + 1) + ', '}health ×${(next.hp / L[q.lv].hp).toFixed(1)}`) : '<button disabled>Highest level</button>'}${button({ t: 'remove', c: q.c }, 'Remove' + key('X'), 'half the gold back')}</div>`;
      if (h !== drawn) { drawn = h; el.innerHTML = h; } return;
    }
    const my = g.players[me], next = S.rules(g, me).ages[my.age + 1], p = g.spots[picked], i = picked, r = S.rules(g, me), own = p.o === me, there = g.units.filter(u => u.s === me && u.to === i).length, D = S.rules(g, p.o < 0 ? me : p.o).spots[p.k];
    const gives = { hq: own ? 'Lose this and you lose the match.' : 'Destroy this to win. Only heavy troops really hurt it.', gold: `+${D.income} gold a second`, tower: 'Shows enemy troops from far away', barracks: 'Troops can be trained here', forge: `Troops and turrets +${Math.round(D.dmg * 100)}%`, nest: `Hold it ${D.hold}s for a ${(r.troops[D.gives] || {}).name}${own ? ` (${Math.floor(p.hold)}s)` : ''}` }[p.k];
    let h = `<button class="x" data-x="1" aria-label="Close">✕</button><h2>${D.name} (${own ? 'yours' : p.o < 0 ? 'free' : 'enemy'})</h2><p>${gives}</p>` + (p.max ? `<p>Health ${Math.ceil(p.hp)} / ${Math.round(p.max)}</p>` : '');
    if (own && p.k === 'hq') h += next ? `<div class="row">${my.aging ? `<button disabled>${next.name}<small>in ${Math.ceil(my.aging)}s</small></button>` : button({ t: 'age' }, 'Advance: ' + next.name, S.price.age(g, me, my.age + 1) + ' gold')}</div><p>Brings ${opens(my.age + 1)}</p>` : '';
    const mineNow = army(); if (mineNow.length) h += `<div class="row">${button({ t: 'move', u: mineNow, i }, `Send selected (${mineNow.length})`, 'the troops you picked')}</div>`;
    h += `<p>Send troops here (${there} assigned)</p><div class="row">${button({ t: 'send', i, n: 5 }, 'Send 5', 'the nearest')}${button({ t: 'send', i, n: 0 }, 'Send all', 'everyone')}</div>`;
    if (own && (p.k === 'hq' || p.k === 'barracks')) h += `<p>Train</p>${p.q.length ? `<div class="row">${p.q.map((k, n) => button({ t: 'cancel', i, n }, '✕ ' + r.troops[k].name, n ? 'waiting' : Math.max(1, Math.ceil(r.troops[k].time * r.mult.troopTime - p.t)) + 's left')).join('')}</div>` : ''}<div class="row">${Object.keys(r.troops).filter(k => !r.troops[k].free && r.troops[k].age <= my.age).map(k => button({ t: 'train', i, k }, r.troops[k].name, S.price.troop(g, me, k) + ' gold')).join('')}</div>`;
    if (p.k === 'hq') { const up = S.rules(g, p.o).paths.map((list, n) => list && g.players[p.o].paths[n] >= 0 ? list[g.players[p.o].paths[n]].name : '').filter(Boolean); if (up.length) h += `<p>Upgrades: ${up.join(', ')}</p>`; }
    if (r.power && my.age >= r.power.age && !own) h += `<div class="row">${button({ t: 'power', i }, r.power.name, 'strike here')}</div>`;
    if (h !== drawn) { drawn = h; el.innerHTML = h; }
  }
  // the press itself counts, as the buttons are redrawn all the time; the keyboard still gives a click of its own (detail 0)
  const press = e => { const b = e.target.closest('button'); if (!b || b.disabled || (e.type === 'click' && e.detail)) return; if (b.dataset.x) { picked = pieceAt = -1; panel(); } else order(JSON.parse(b.dataset.c)); };
  const key = k => COARSE ? '' : `<kbd>${k}</kbd>`;
  $('panel').addEventListener('pointerdown', press); $('panel').addEventListener('click', press);
  function hud() {
    const r = S.rules(g, me), p = g.players[me], pct = i => Math.ceil(g.spots[i].hp / g.spots[i].max * 100) + '%';
    tips(); text($('gold'), `Gold ${Math.floor(p.gold)} (+${S.income(g, me).toFixed(1)}/s)`); news(); text($('army'), `Army ${S.count(g, me)}/${S.room(g, me)}`);
    text($('mine'), 'Your HQ ' + pct(me)); $('mine').style.color = css(mine); $('theirs').style.color = css(theirs); bars(); text($('theirs'), (solo ? 'Bot' : Net.rival) + ' HQ ' + pct(1 - me));
    const now = performance.now();
    if (!solo && !ended && Net.silent() > 3000) note(`Waiting for ${Net.rival}${Net.silent() > 10000 ? ` (${Math.round(Net.silent() / 1000)}s). They can still come back` : ''}`, 400);
    else if (now > noteT) { const q = near(); text($('note'), q >= 0 && q !== picked && !tool && !mode ? (COARSE ? 'Tap to open: ' : 'F: open ') + S.rules(g, me).spots[g.spots[q].k].name : ''); }
  }
  // ---------- the bars: what to build, which troops are picked, and the upgrade to pick ----------
  /* mode: '' (troops), 'build' or 'train'. tool: what the next click on the ground does, as a move without its square.
     Number keys follow the mode: a piece, a troop to train, or a group of troops. */
  let mode = '', tool = null, barDrawn = '', sideDrawn = '', cardsDrawn = '', theirPaths = '', boxing = false; const COARSE = matchMedia('(pointer:coarse)').matches, groups = new Map();
  const same = (a, b) => a && b && a.t === b.t && a.k === b.k, setTool = q => { tool = q; if (tool) { picked = pieceAt = -1; panel(); } bars(); };
  const GROUPS = ['Base', 'Walls', 'Defenses', 'Land']; let group = 0; const groupOf = P => P.base ? 0 : P.dmg || P.heal ? 2 : 1;
  const unit = id => g.units.find(u => u.id === id), alive = n => (groups.get(n) || []).filter(unit);
  function tools() {                                  // what can be built in the open tab: [tool, name, price, key]
    const r = S.rules(g, me), a = g.players[me].age, list = [...Object.keys(r.pieces).filter(k => r.pieces[k].age <= a && groupOf(r.pieces[k]) === group).map(k => [{ t: 'build', k }, r.pieces[k].name, r.pieces[k].limit && S.owned(g, me, k) >= r.pieces[k].limit ? 'max' : S.price.piece(g, me, k)]), ...(group === 3 ? ['bridge', 'trench', 'burn'] : []).map(k => [{ t: k }, r.tools[k].name, S.price.tool(g, me, k)])];
    list.forEach((q, i) => q.push(i + 1)); if (group < 3) list.push([{ t: 'up' }, 'Upgrade', '', 'R']); list.push([{ t: 'remove' }, 'Remove', '', 'X']); return list;
  }
  function about() {                                  // one line on the tool in hand
    if (!tool) return ''; const P = tool.t === 'build' && S.rules(g, me).pieces[tool.k];
    if (P) return does(tool.k, 0) + (P.limit ? `. You have ${S.owned(g, me, tool.k)} of ${P.limit}` : '') + (P.base ? '. Only in your base' : '');
    return { bridge: 'Troops can cross the stream there. Both sides can use it', trench: 'Slows everybody down', burn: 'Opens the way through a forest', up: 'Click or drag over what you built: one level up', remove: 'Click or drag over what you built: half the gold back', power: 'Click where it should hit' }[tool.t];
  }
  let look4 = ''; function role(k) {                  // what a troop is good at, in a few words
    const r = S.rules(g, me), q = r.troops[k], foe = S.rules(g, 1 - me).troops, a = Object.entries(q.strong || {}).filter(([e]) => foe[e]).map(([e, v]) => `${v}x damage to ${foe[e].name}s`); if (q.splash) a.push('hits groups'); if (q.breaks) a.push('breaks guns and walls'); if (q.siege >= 1) a.push('hurts the headquarters'); if (q.speed > 6) a.push('fast');
    return `${q.name}: ${a.join(', ') || 'cheap all-rounder'}`;
  }
  const trainable = () => { const r = S.rules(g, me); return Object.keys(r.troops).filter(k => !r.troops[k].free && r.troops[k].age <= g.players[me].age); };
  function bars() {
    const r = S.rules(g, me), my = g.players[me], list = army().map(unit), kinds = {}; for (const u of list) kinds[u.k] = (kinds[u.k] || 0) + 1; const calm = list.length && list.every(u => u.hold); let h = '';
    if (mode === 'build') h = `<p>${about()}</p><div class="bits tabs">${GROUPS.map((n, i) => `<button data-group="${i}" class="${i === group ? 'on' : ''}">${n}</button>`).join('')}${key('Tab')}</div><div class="bits">${tools().map(([q, n, c, k]) => `<button data-tool='${JSON.stringify(q)}' class="${same(tool, q) ? 'on' : ''} ${+c > my.gold ? 'poor' : ''}">${key(k)}${n}<small>${c}</small></button>`).join('')}</div>`;
    else if (tool) h = `<p>${about()}</p>`;
    else if (mode === 'train') {
      const q = g.spots.filter(p => p.o === me && p.q.length), n = q.reduce((a, p) => a + p.q.length, 0), to = my.rally, place = to && (to.i === undefined ? 'the flag' : r.spots[g.spots[to.i].k].name);
      h = `<p>${look4 && r.troops[look4] ? role(look4) : ''}</p><p>${n ? `Training ${n}. ` : ''}${to ? `New troops go to ${place}` : COARSE ? 'Tap the ground to choose where new troops go' : 'Right click the ground to choose where new troops go'}</p><div class="bits">${trainable().map((k, i) => { const no = S.why(g, me, { t: 'train', k }); return `<button data-train="${k}" class="${no ? 'poor' : ''}">${key(i + 1)}${r.troops[k].name}<small>${no && !/gold/.test(no) ? no : S.price.troop(g, me, k)}</small></button>`; }).join('')}${to ? '<button data-do="stay">Forget the flag</button>' : ''}</div>`;
    }
    if (list.length && mode !== 'build' && !tool) h += `<div class="bits">${Object.entries(kinds).map(([k, n]) => `<button data-kind="${k}">${n} ${r.troops[k].name}</button>`).join('')}<button data-do="hold">${key('G')}${calm ? 'Chase again' : 'Hold ground'}</button><button data-do="back">${key('C')}Fall back</button><button data-do="none" aria-label="Unselect">✕</button></div>`;
    const sets = COARSE || mode ? [] : [...groups.keys()].sort().filter(n => alive(n).length); if (sets.length) h += `<div class="bits tabs">${sets.map(n => `<button data-set="${n}">${key(n)}${alive(n).length} troops</button>`).join('')}</div>`;
    h += `<div class="bits"><button data-do="build" class="${mode === 'build' ? 'on' : ''}">${key('B')}Build</button><button data-do="train" class="${mode === 'train' ? 'on' : ''}">${key('T')}Train</button><button data-do="all">${key('Q')}All troops</button>${COARSE ? `<button data-do="box" class="${boxing ? 'on' : ''}">Select</button>` : ''}</div>`;
    if (h !== barDrawn) { barDrawn = h; $('bar').innerHTML = h; $('hud').style.setProperty('--bar', $('bar').offsetHeight + 'px'); }
    // the kingdom's own two buttons: the next age, and the country's power
    const next = r.ages[my.age + 1], P = r.power, side = (next ? my.aging ? `<button disabled>${next.name} age in ${Math.ceil(my.aging)}s</button>` : `<button data-do="age" title="Brings ${opens(my.age + 1)}" class="${S.price.age(g, me, my.age + 1) > my.gold ? 'poor' : ''}">${key('N')}${next.name} age<small>${S.price.age(g, me, my.age + 1)}</small></button>` : '') + (P && my.age >= P.age ? `<button data-do="power" class="${tool && tool.t === 'power' ? 'on' : ''} ${my.cool > 0 ? 'poor' : ''}">${key('V')}${P.name}<small>${my.cool > 0 ? Math.ceil(my.cool) + 's' : 'ready'}</small></button>` : '');
    if (side !== sideDrawn) { sideDrawn = side; $('side').innerHTML = side; }
    const age = S.picking(g, me), c = age ? `<b>${r.ages[age].name} age: pick one upgrade</b><div>${r.paths[age].map((p, n) => `<button data-pick="${n}"><b>${p.name}</b><small>${p.text}</small></button>`).join('')}</div>` : ''; if (c !== cardsDrawn) { cardsDrawn = c; $('cards').innerHTML = c; $('cards').hidden = !c; }
    const o = 1 - me, now = g.players[o].paths.join(); if (now !== theirPaths) { if (theirPaths) { const i = g.players[o].paths.findIndex((n, q) => String(n) !== theirPaths.split(',')[q]), p = S.rules(g, o).paths[i]; if (p && p[g.players[o].paths[i]]) note(`${solo ? 'Bot' : Net.rival} picked ${p[g.players[o].paths[i]].name}`, 4000); } theirPaths = now; }
  }
  /* The first match: one thing to do at a time, until all are done. [what to do, on a phone, is it done?] */
  const TIPS = [
    ['Press Q to pick your troops, then double click the gold mine ahead', 'Tap All troops, then double tap the gold mine ahead', () => S.held(g, me, 'gold') > 0 || g.units.some(u => u.s === me && u.to > 1)],
    ['Press B, then click near you to build a farm. It earns gold', 'Tap Build, then tap near you to build a farm. It earns gold', () => g.pieces.some(p => p.s === me && S.rules(g, me).pieces[p.k] && S.rules(g, me).pieces[p.k].income)],
    ['Press T, then 1, to train more troops', 'Tap Train, then pick a troop', () => g.players[me].tally.trained > 0],
    ['Take more spots. Gold mines earn gold, and barracks train troops too', 'Take more spots. Gold mines earn gold, and barracks train troops too', () => g.spots.filter((p, i) => i > 1 && p.o === me).length > 3],
    ['Save up for the next age (N). It brings better troops', 'Save up for the next age, at the top. It brings better troops', () => g.players[me].age > 0 || g.players[me].aging > 0],
    ['Only heavy troops really hurt a headquarters. Gather them and attack together', 'Only heavy troops really hurt a headquarters. Gather them and attack together', () => g.spots[1 - me].hp < g.spots[1 - me].max * .95]
  ];
  let tip = 0; try { tip = +localStorage.getItem('ink-kingdoms-tip') || 0; } catch (e) { /* private window */ }
  const learnt = n => { tip = n; try { localStorage.setItem('ink-kingdoms-tip', n); } catch (e) { /* private window */ } };
  function tips() { while (TIPS[tip] && TIPS[tip][2]()) learnt(tip + 1); const t = TIPS[tip]; $('tip').hidden = !t || ended; if (t) text($('tipText'), t[COARSE ? 1 : 0]); }
  $('tipX').onclick = e => { e.target.blur(); learnt(TIPS.length); tips(); };
  const setMode = m => { mode = m; tool = null; boxing = false; if (m === 'build') { chosen.clear(); setTool(tools()[0][0]); } else if (m) { picked = pieceAt = -1; panel(); } bars(); };
  const choose = ids => { setMode(''); chosen.clear(); for (const id of ids) chosen.add(id); picked = pieceAt = -1; panel(); bars(); }, all = () => choose(g.units.filter(u => u.s === me).map(u => u.id));
  const openTab = n => { group = (n + GROUPS.length) % GROUPS.length; setTool(tools()[0][0]); };
  const DO = {
    build: () => setMode(mode === 'build' ? '' : 'build'), train: () => setMode(mode === 'train' ? '' : 'train'), all, none: () => chosen.clear(), back: () => { const a = army(); if (a.length && order({ t: 'move', u: a, i: me, run: true })) note('Falling back to your headquarters without fighting'); }, stay: () => order({ t: 'rally' }), age: () => order({ t: 'age' }),
    box: () => { const on = !boxing; setMode(''); boxing = on; }, hold: () => { const a = army(); if (a.length) order({ t: 'stance', u: a, hold: !a.every(id => unit(id).hold) }); },
    power: () => { const on = tool && tool.t === 'power', P = S.rules(g, me).power; if (!P) return; if (on) { setMode(''); return; } const no = S.why(g, me, { t: 'power', c: 0 }); if (no) note(no); else { setMode(''); setTool({ t: 'power' }); } }
  };
  const tapBar = e => {
    const b = e.target.closest('button'); if (!b || b.disabled || (e.type === 'click' && e.detail)) return; const d = b.dataset;
    if (d.tool) setTool(JSON.parse(d.tool)); else if (d.group) openTab(+d.group); else if (d.pick) order({ t: 'pick', n: +d.pick }); else if (d.train) { look4 = d.train; order({ t: 'train', k: d.train }); } else if (d.set) choose(alive(+d.set)); else if (d.kind) { for (const id of army()) if (unit(id).k !== d.kind) chosen.delete(id); } else if (d.do) DO[d.do](); bars();
  };
  for (const id of ['bar', 'cards', 'side']) { $(id).addEventListener('pointerdown', tapBar); $(id).addEventListener('click', tapBar); }
  $('bar').addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('[data-train]'); if (b && b.dataset.train !== look4) { look4 = b.dataset.train; bars(); } });
  // ---------- what just happened: spots won and lost, new ages, enemies in my base ----------
  let old = null; function news() {
    const now = { o: g.spots.map(p => p.o), ages: g.players.map(p => p.age), hp: g.spots[me].hp, in: g.units.some(u => u.s !== me && seen.has(u.id) && S.inBase(g, me, u)), hit: old ? old.hit : 0 }, r = S.rules(g, me), t = performance.now();
    if (old) {
      if (now.hp < old.hp - 5 && t - old.hit > 12000) { now.hit = t; note('Your headquarters is under attack', 4000); } else if (now.in && !old.in && t - old.hit > 12000) { now.hit = t; note('Enemy troops in your base', 4000); }
      now.o.forEach((o, i) => { if (o === old.o[i]) return; const name = r.spots[g.spots[i].k].name; if (o === me) note(name + ' taken', 2500); else if (old.o[i] === me) note('You lost a ' + name.toLowerCase(), 4000); });
      if (now.ages[me] > old.ages[me]) note(`${r.ages[now.ages[me]].name} age! New: ${opens(now.ages[me])}`, 7000); if (now.ages[1 - me] > old.ages[1 - me]) note(`${solo ? 'Bot' : Net.rival} reached the ${S.rules(g, 1 - me).ages[now.ages[1 - me]].name} age`, 4000);
    } old = now;
  }
  // the square under the mouse, and the see-through block that shows whether something can go there
  const ray = new T.Raycaster(), flat = new T.Plane(new T.Vector3(0, 1, 0), 0), spotOn = new T.Vector3(), aim = (x, y) => ray.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam);
  const ground = (x, y) => { aim(x, y); const p = ray.ray.intersectPlane(flat, spotOn); return p && Math.abs(p.x) < S.W && Math.abs(p.z) < S.H ? S.at(p.x, p.z) : -1; };
  const ghost = new T.Mesh(BOX, new T.MeshBasicMaterial({ transparent: true, opacity: .45 })), mouse = { x: 0, y: 0, in: false }; ghost.visible = false; scene.add(ghost); const target = new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: .4 })); target.visible = false; scene.add(target);
  const tooFar = c => { const p = S.mid(c); return Math.hypot(p.x - you.x, p.z - you.z) > REACH; };
  function drawGhost() { ghost.visible = target.visible = false; if (!tool || !mouse.in || COARSE) return; const c = ground(mouse.x, mouse.y); if (c < 0) return; const p = S.mid(c); if (tool.t === 'power') { const r = S.rules(g, me).power.radius; target.visible = true; target.position.set(p.x, .3, p.z); target.scale.set(r, 1, r); return; } const low = tool.t !== 'build' || !S.rules(g, me).pieces[tool.k].solid; ghost.visible = true; ghost.position.set(p.x, low ? .3 : 1, p.z); ghost.scale.set(2.5, low ? .6 : 2, 2.5); const no = tooFar(c) ? 'Too far away: walk closer' : S.why(g, me, Object.assign({ c }, tool)); ghost.material.color.set(no ? 0xe03020 : 0x30d050); if (no && performance.now() > noteT - 150 && !/Nothing of yours/.test(no)) note(no, 150); }      // it says why not
  const lately = new Map();                         // squares just ordered: online it takes a moment until they are there
  function place(c, quiet, did) {
    const now = performance.now(); if (c < 0 || lately.get(c) > now || (did && did.has(c))) return; if (did) did.add(c); if (tool.t === 'power') { if (order({ t: 'power', c })) setMode(''); return; }      // did: one drag does a square only once
    if (tooFar(c)) { if (!quiet) note('Too far away: walk closer'); return; } if (order(Object.assign({ c }, tool), quiet)) lately.set(c, now + 700);
  }
  // troops on the screen
  const onScreen = u => { const v = troops.get(u.id); if (!v) return null; const p = new T.Vector3(v.position.x, 1, v.position.z).project(cam); return p.z < 1 ? [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight] : null; };
  const pips = []; function pip(x, z, color = 0x40e060) { const m = new T.Mesh(ring.geometry, new T.MeshBasicMaterial({ color, transparent: true })); m.position.set(x, .3, z); m.life = .5; scene.add(m); pips.push(m); }
  function drawPips(dt) { for (let i = pips.length - 1; i >= 0; i--) { const m = pips[i]; m.life -= dt; m.scale.setScalar(Math.max(.01, m.life * .5)); m.material.opacity = m.life * 2; if (m.life <= 0) { scene.remove(m); m.material.dispose(); pips.splice(i, 1); } } }
  // what is at this place on the screen: { foe: an enemy troop or piece }, { i: a spot } or { c: a square }
  function what(x, y) {
    let best = 24, foe = null;
    for (const q of g.units) if (q.s !== me && seen.has(q.id)) { const p = onScreen(q), d = p ? Math.hypot(p[0] - x, p[1] - y) : 99; if (d < best) { best = d; foe = q; } }
    aim(x, y); const h = ray.intersectObjects(solidSpots(true))[0], theirs = new Map(); for (const p of g.pieces) if (p.s !== me && built.has(p.id)) theirs.set(built.get(p.id).o, p);
    if (!foe) { const b = ray.intersectObjects([...theirs.keys()], true)[0]; if (b && (!h || b.distance < h.distance)) { let o = b.object; while (o && !theirs.has(o)) o = o.parent; foe = theirs.get(o); } }
    return foe ? { foe } : h ? { i: h.object.spot } : { c: ground(x, y) };
  }
  // the picked troops do what is there: attack it, take or guard that spot, or go there. Without troops, while training: new troops go there
  function sendTo(x, y, later) {                      // later: after what they are doing now
    const u = army(), { foe, i, c } = what(x, y), p = foe || (i === undefined ? c >= 0 && S.mid(c) : g.spots[i]); if (!p) return;
    if (!u.length) { if ((mode === 'train' || picked === me) && !foe && order(i === undefined ? { t: 'rally', c } : { t: 'rally', i })) { pip(p.x, p.z, 0xffd54a); note('New troops will go here'); bars(); } return; }
    const o = foe ? { t: 'attack', u, id: foe.id } : i === undefined ? { t: 'move', u, c } : { t: 'move', u, i }; if (later) { o.q = true; note('After that: ' + (foe ? 'attack' : i === undefined ? 'go there' : S.rules(g, me).spots[g.spots[i].k].name)); } if (order(o)) pip(p.x, p.z, foe || (i !== undefined && p.o === 1 - me) ? 0xff4030 : 0x40e060);
  }
  // a double click: the first click may have unpicked the troops, so they are picked again
  let first = null; function tapTwice(x, y, more, touch) {
    const now = performance.now(), again = first && now - first.at < 380 && Math.hypot(x - first.x, y - first.y) < (touch ? 26 : 12) && first.ids.length;
    if (again) { chosen.clear(); for (const id of first.ids) chosen.add(id); first = null; picked = pieceAt = -1; sendTo(x, y, more); panel(); bars(); return; }
    const twin = first && first.kind && now - first.at < 380 && Math.hypot(x - first.x, y - first.y) < (touch ? 26 : 12) ? first.kind : ''; first = { at: now, x, y, ids: army() };
    const hit = tapOn(x, y, more, touch); if (!hit) return; first = { at: now, x, y, ids: [], kind: hit };      // on my own troops a click picks one, and a double click all of that kind in view
    if (twin === hit) { for (const u of g.units) { const p = u.s === me && u.k === hit && onScreen(u); if (p && p[0] > 0 && p[1] > 0 && p[0] < innerWidth && p[1] < innerHeight) chosen.add(u.id); } first = null; bars(); }
  }
  function mineAt(x, y) {                             // the square of my piece at this place on the screen, or -1
    aim(x, y); const own = new Map(); for (const p of g.pieces) if (p.s === me && p.k !== 'bridge' && built.has(p.id)) own.set(built.get(p.id).o, p.c);
    const h = ray.intersectObjects(solidSpots())[0], b = ray.intersectObjects([...own.keys()], true)[0]; if (!b || (h && h.distance < b.distance)) return -1; let o = b.object; while (!own.has(o)) o = o.parent; return own.get(o);
  }
  function tapOn(x, y, more, touch) {
    let best = touch ? 30 : 20, hit = null; for (const u of g.units) if (u.s === me) { const p = onScreen(u), d = p ? Math.hypot(p[0] - x, p[1] - y) : 99; if (d < best) { best = d; hit = u; } }
    if (hit) { if (!more && !touch) chosen.clear(); if (more && chosen.has(hit.id)) chosen.delete(hit.id); else chosen.add(hit.id); picked = pieceAt = -1; panel(); bars(); return hit.k; }
    if (touch && mode === 'train' && !chosen.size) { sendTo(x, y); return; }
    const c = mineAt(x, y), h = ray.intersectObjects(solidSpots(true))[0];
    if (c >= 0) { pieceAt = c; picked = -1; }
    else if (h) { picked = h.object.spot; pieceAt = -1; }
    else if (touch && chosen.size) { sendTo(x, y); return; } else { picked = pieceAt = -1; if (!more) chosen.clear(); }
    panel(); bars();
  }

  const near = () => g.spots.findIndex(p => Math.hypot(p.x - you.x, p.z - you.z) < S.NEAR + 1);

  // ---------- controls ----------
  const playing = () => g && !ended;
  const goHome = () => { const d = me ? -1 : 1, b = g.spots[me]; Object.assign(you, { x: b.x + d * 7.5, y: 0, z: 0, r: d * Math.PI / 2, v: 0, up: 0 }); yaw = you.r; Object.assign(eye, { x: you.x, y: 0, z: 0, yaw }); };
  const KEYS = {
    Space: jump, KeyE: () => { you.w = 1.5; }, KeyF: () => { const q = near(); if (q >= 0) { setMode(''); picked = q; panel(); } }, KeyB: DO.build, KeyT: DO.train, KeyQ: all, KeyG: DO.hold, KeyC: DO.back, KeyN: DO.age, KeyV: DO.power, KeyH: goHome, KeyK: () => { $('keys').hidden = !$('keys').hidden; },
    Tab: () => { if (mode === 'build') openTab(group + 1); else if (!mode) setMode('build'); },
    KeyR: () => { if (mode === 'build') { setTool({ t: 'up' }); return; } const c = mouse.in ? mineAt(mouse.x, mouse.y) : -1, q = c >= 0 ? c : pieceAt; if (q >= 0) order({ t: 'up', c: q }); },
    KeyX: () => { if (mode === 'build') setTool({ t: 'remove' }); else if (pieceAt >= 0) order({ t: 'remove', c: pieceAt }); },
    Escape: () => { if (!$('keys').hidden) $('keys').hidden = true; else if (mode || tool) setMode(''); else { picked = pieceAt = -1; chosen.clear(); panel(); bars(); } }
  };
  // a number: in build mode a piece, in training one more of that troop (held down: many), else a group of troops: held down it saves the picked ones
  let held = null; const number = (n, again) => {
    if (mode === 'build') { const q = tools()[n - 1]; if (q && q[3] === n && !again) setTool(q[0]); }
    else if (mode === 'train') { const k = trainable()[n - 1]; if (k) { look4 = k; order({ t: 'train', k }, again); bars(); } }
    else if (!again) held = { n, t: setTimeout(() => { held = null; const a = army(); if (a.length) { groups.set(n, a); note(`Group ${n} saved: ${a.length} troops`); bars(); } }, 350) };
  };
  addEventListener('keydown', e => {
    if (!playing() || /INPUT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; keys.add(e.code); if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault();
    const n = /^(Digit|Numpad)[1-9]$/.test(e.code) ? +e.code.slice(-1) : 0; if (n) number(n, e.repeat); else if (!e.repeat && KEYS[e.code]) KEYS[e.code]();
  });
  addEventListener('keyup', e => { if (held && e.code.endsWith(held.n)) { clearTimeout(held.t); const a = alive(held.n); held = null; if (playing() && a.length) choose(a); } });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); if (held) clearTimeout(held.t); held = null; });
  /* Mouse: left picks (drag: a box round troops; while building: a row of pieces), right drags the camera, a double click or a right click
     makes the picked troops do what is there: go, take it, or attack it.
      Touch: drag looks, tap picks, and with troops picked a tap on the ground sends them. */
  addEventListener('contextmenu', e => e.preventDefault());      // the browser's own menu would pop up on every right click
  let drag = null; const box = $('box'), frameBox = (x, y) => { box.hidden = false; box.style.left = Math.min(x, drag.sx) + 'px'; box.style.top = Math.min(y, drag.sy) + 'px'; box.style.width = Math.abs(x - drag.sx) + 'px'; box.style.height = Math.abs(y - drag.sy) + 'px'; };
  canvas.addEventListener('pointerdown', e => {
    if (!playing() || drag) return; const touch = e.pointerType !== 'mouse', left = !touch && e.button === 0; if (document.activeElement) document.activeElement.blur();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, far: 0, touch, button: e.button, does: left && tool ? 'paint' : left || (touch && boxing) ? 'box' : 'look' }; canvas.setPointerCapture(e.pointerId); if (drag.does === 'paint') { drag.did = new Set(); place(ground(e.clientX, e.clientY), false, drag.did); }
  });
  canvas.addEventListener('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; if (!drag || e.pointerId !== drag.id) return; const x = e.clientX - drag.x, y = e.clientY - drag.y, px = drag.x, py = drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(x) + Math.abs(y);
    if (drag.does === 'look') { yaw -= x * .005; pitch = Math.max(-.1, Math.min(1.35, pitch + y * .004)); } else if (drag.does === 'box') { if (drag.far > 8) frameBox(e.clientX, e.clientY); } else if (tool) { const n = Math.ceil(Math.hypot(x, y) / 8); for (let i = 1; i <= n; i++) if (tool) place(ground(px + x * i / n, py + y * i / n), true, drag.did); }
  });
  canvas.addEventListener('pointerleave', () => { mouse.in = false; });
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag, tap = d.far < 8 && e.type === 'pointerup', x = e.clientX, y = e.clientY; drag = null; box.hidden = true; if (!playing() || e.type !== 'pointerup' || d.does === 'paint') return;
    if (!tap) { if (d.does !== 'box') return; if (!e.shiftKey && !d.touch) chosen.clear(); for (const u of g.units) if (u.s === me) { const p = onScreen(u); if (p && p[0] > Math.min(x, d.sx) && p[0] < Math.max(x, d.sx) && p[1] > Math.min(y, d.sy) && p[1] < Math.max(y, d.sy)) chosen.add(u.id); } if (chosen.size) { picked = pieceAt = -1; boxing = false; } panel(); bars(); return; }
    if (!d.touch && d.button === 2) sendTo(x, y, e.shiftKey); else if (d.touch && tool) place(ground(x, y)); else if (d.touch || d.button === 0) tapTwice(x, y, e.shiftKey, d.touch);
  };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('wheel', e => { e.preventDefault(); eye.want = Math.max(6, Math.min(45, eye.want * (1 + Math.sign(e.deltaY) * .12))); }, { passive: false });
  const pad = $('stick'), nub = pad.firstElementChild, steer = e => { const b = pad.getBoundingClientRect(); let x = (e.clientX - b.left - 55) / 45, y = (b.top + 55 - e.clientY) / 45; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * 35}px,${-y * 35}px)`; }, free = () => { stick.x = stick.y = 0; nub.style.transform = ''; };
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); steer(e); }); pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) steer(e); }); pad.addEventListener('pointerup', free); pad.addEventListener('pointercancel', free);
  $('jumpB').onpointerdown = jump; $('waveB').onclick = e => { you.w = 1.5; e.target.blur(); }; let sure = 0; $('leaveB').onclick = e => { e.target.blur(); if (performance.now() < sure) { sure = 0; text($('leaveB'), 'Leave'); home(''); return; } sure = performance.now() + 3000; text($('leaveB'), 'Sure? Leave'); setTimeout(() => text($('leaveB'), 'Leave'), 3000); };      // one wrong press must not end a long match
  addEventListener('beforeunload', e => { if (playing()) { e.preventDefault(); e.returnValue = ''; } });
  $('homeKey').onclick = e => { goHome(); e.target.blur(); }; $('keysB').onclick = e => { KEYS.KeyK(); e.target.blur(); };

  // ---------- the clock ----------
  let last = performance.now(), slow = 0;
  function run(dt) {                                  // as many steps as it is time for, if the other side's moves are here
    left = Math.min(left + dt * (solo ? 1 : Net.rate()), solo ? .5 : 2);
    while (left >= S.DT && !ended) {
      if (!solo && !Net.ready()) { left = S.DT * .999; break; }
      left -= S.DT; remember(); if (solo) { if (g.n % 40 === 0) for (const c of S.bot(g, 1, look.bot)) S.command(g, 1, c); S.step(g); } else Net.run(g);
      if (!document.hidden) shots(); if (g.n % 4 === 0) spy(); if (g.over) finish();
    }
    if (!solo) Net.flush();
  }
  function frame(now) {
    requestAnimationFrame(frame); const now0 = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; if (!g) { gl.render(scene, cam); return; }
    run(dt); walk(dt); hero.pose(you, dt); friend(now, dt); drawGround(); drawSpots(); drawTroops(Math.min(1, left / S.DT), dt); drawPieces(dt); drawSparks(dt); drawPips(dt); camera(dt); cam.updateMatrixWorld(); drawGhost();
    if (!solo && now - sent > 66) { sent = now; Net.pose([you.x, you.y, you.z, you.r, you.v, you.w].map(v => Math.round(v * 100) / 100)); }
    if (now - slow > 150) { slow = now; hud(); panel(); }
    busy += (performance.now() - now0 - busy) * .05; gl.render(scene, cam);
  }
  let busy = 0; requestAnimationFrame(frame);
  setInterval(() => { if (!document.hidden || !g || solo) return; const now = performance.now(), dt = Math.min(2, (now - last) / 1000); last = now; run(dt); }, 250);   // another tab is open: keep the match going for the friend

  // ---------- start and end ----------
  function start(nations, seat, alone, rival) {
    mine = COLORS[look.color]; theirs = COLORS[rival.color]; if (theirs === mine) theirs = COLORS[look.color === 1 ? 0 : 1]; hero.wear(mine, look.hat); pal.wear(theirs, rival.hat);
    chosen.clear(); groups.clear(); boxing = false; mode = ''; group = 0; tool = old = null; sideDrawn = ''; pieceAt = -1; theirPaths = ''; barDrawn = cardsDrawn = ''; topsFor = ''; lately.clear(); for (const v of built.values()) scene.remove(v.o); built.clear(); for (const m of ditches.values()) scene.remove(m); ditches.clear();
    g = S.create(nations); me = seat; solo = alone; left = 0; picked = -1; ended = false; heardPose = []; before = new Map(); keys.clear(); for (const v of spots) v.was = ''; for (const v of troops.values()) scene.remove(v); troops.clear();
    const d = seat ? -1 : 1; Object.assign(you, { x: g.spots[seat].x + d * 7.5, y: 0, z: 0, r: d * Math.PI / 2, v: 0, w: 0, up: 0 }); yaw = you.r; pitch = .35; Object.assign(eye, { x: you.x, y: 0, z: 0, yaw, pitch }); hero.o.visible = true; hero.name.write(myName(), css(mine)); pal.name.write(alone ? 'Bot' : Net.rival, css(theirs));
    $('menu').hidden = true; $('end').hidden = true; $('hud').hidden = false; spy(); hud(); panel();
  }
  function finish() { ended = true; if (!solo) Net.done(); spy(); text($('endText'), g.winner < 0 ? 'Draw' : g.winner === me ? 'You won' : 'You lost'); text($('endMore'), ''); tally(); $('againB').hidden = false; $('againB').disabled = false; $('end').hidden = false; }
  function tally() {                                  // both kingdoms side by side
    const o = 1 - me, a = g.players[me].tally, b = g.players[o].tally, age = s => S.rules(g, s).ages[g.players[s].age].name, rows = [['', myName(), solo ? 'Bot' : Net.rival], ['Age reached', age(me), age(o)], ['Gold earned', Math.round(a.earned), Math.round(b.earned)], ['Troops trained', a.trained, b.trained], ['Troops lost', a.lost, b.lost], ['Pieces built', a.built, b.built], ['Spots held', ...[me, o].map(s => g.spots.filter((p, i) => i > 1 && p.o === s).length)]];
    const m = Math.floor(g.n * S.DT / 60), el = $('tally'); el.replaceChildren(...rows.map(r => { const tr = document.createElement('tr'); for (const v of r) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } return tr; })); text($('endTime'), `The match took ${m} min ${Math.floor(g.n * S.DT % 60)} s`);
  }
  function home(why) { Net.leave(); g = null; ended = false; hero.o.visible = pal.o.visible = false; $('hud').hidden = $('end').hidden = $('wait').hidden = true; $('menu').hidden = $('ways').hidden = false; text($('error'), why || ''); }
  $('againB').onclick = () => { if (solo) start(g.nations, me, true, botLook()); else { $('againB').disabled = true; text($('endMore'), 'Waiting for ' + Net.rival); Net.again(); } }; $('homeB').onclick = () => home('');

  // ---------- the menu ----------
  let nation = Object.keys(N.all)[0]; const myName = () => Net.tidyName($('name').value || 'Player');
  function nations() { $('nations').replaceChildren(...Object.entries(N.all).map(([id, n]) => { const b = document.createElement('button'), add = (t, tag = 'small') => { const e = document.createElement(tag); e.textContent = t; b.append(e); }; b.className = id === nation ? 'on' : ''; b.setAttribute('aria-pressed', id === nation); add(n.flag + ' ' + n.name, 'b'); for (const p of n.perks) add(p.name + ': ' + p.text); if (n.power) add('Power: ' + n.power.name); if (N.own(id).length) add('Only here: ' + N.own(id).join(', ')); b.onclick = () => { nation = id; nations(); }; return b; })); } nations();
  // how my kingdom looks: kept in the browser, and sent to the friend
  const lookIn = o => ({ color: o && Number.isInteger(o.color) && COLORS[o.color] ? o.color : 0, hat: o && Number.isInteger(o.hat) && HATS[o.hat] ? o.hat : 0, bot: o && [0, 1, 2].includes(o.bot) ? o.bot : 0 }), botLook = () => ({ color: Math.floor(Math.random() * COLORS.length), hat: Math.floor(Math.random() * HATS.length) });
  let look = lookIn(null); try { look = lookIn(JSON.parse(localStorage.getItem('ink-kingdoms-look'))); } catch (e) { /* private window */ }
  function looks() {
    const row = (id, list, now, make, set) => $(id).replaceChildren(...list.map((v, i) => { const b = document.createElement('button'); make(b, v, i); b.classList.toggle('on', i === now); b.setAttribute('aria-pressed', i === now); b.onclick = () => { set(i); try { localStorage.setItem('ink-kingdoms-look', JSON.stringify(look)); } catch (e) { /* private window */ } looks(); }; return b; }));
    row('colors', COLORS, look.color, (b, c, i) => { b.style.background = '#' + c.toString(16).padStart(6, '0'); b.setAttribute('aria-label', 'Color ' + (i + 1)); }, i => { look.color = i; }); row('hats', HATS, look.hat, (b, n) => { b.textContent = n; }, i => { look.hat = i; }); row('bots', ['Easy', 'Normal', 'Hard'], look.bot, (b, n) => { b.textContent = n; }, i => { look.bot = i; });
  } looks();
  const hooks = () => ({
    name: myName(), nation: () => nation, look: () => look, code(c) { link = location.href.split('#')[0] + '#' + c; text($('waitText'), 'Code: ' + c + '. Send it or the link to your friend and keep this page open.'); $('copyB').hidden = false; },
    start(n) { start(n, Net.seat, false, lookIn(Net.look)); }, pose: hearPose, again() { text($('endMore'), Net.rival + ' wants to play again'); }, fix(h) { g = h; remember(); if (g.over && !ended) finish(); },
    left(how) { if (ended) { text($('endMore'), 'Your friend left'); $('againB').hidden = true; } else home(how === 'left' ? 'Your friend left the match.' : 'The connection to your friend was lost.'); }, fail(t) { home(t); }
  }); let link = '';
  const wait = t => { text($('error'), ''); text($('waitText'), t); text($('copyB'), 'Copy link'); $('copyB').hidden = true; $('wait').hidden = false; $('ways').hidden = true; };
  $('hostB').onclick = () => { if (!Net.able) return text($('error'), 'This browser can\'t play online.'); wait('Making a game'); Net.host(hooks()); };
  $('joinB').onclick = () => { const c = Net.clean($('codeIn').value); if (!Net.able) return text($('error'), 'This browser can\'t play online.'); if (c.length !== Net.CODE) return text($('error'), 'A code has 5 letters.'); wait('Looking for your friend'); Net.join(c, hooks()); };
  $('soloB').onclick = () => { text($('error'), ''); start([nation, pickAny()], 0, true, botLook()); }; const pickAny = () => { const a = Object.keys(N.all); return a[Math.floor(Math.random() * a.length)]; };
  $('stopB').onclick = () => home(''); $('copyB').onclick = () => navigator.clipboard.writeText(link).then(() => text($('copyB'), 'Copied'), () => text($('waitText'), link));
  try { $('name').value = localStorage.getItem('ink-kingdoms-name') || ''; $('name').onchange = () => localStorage.setItem('ink-kingdoms-name', $('name').value); } catch (e) { /* private window */ }
  const invited = () => { const c = Net.clean(location.hash.slice(1)); if (c.length === Net.CODE && !g) { $('codeIn').value = c; text($('error'), 'Your friend invited you: press Join.'); } }; invited(); addEventListener('hashchange', invited);
  window.Game = { get g() { return g; }, get you() { return you; }, get pal() { return pal.o.position; }, get me() { return me; }, order, get picked() { return picked; }, get info() { return { draws: gl.info.render.calls, work: +busy.toFixed(1) }; }, get chosen() { return chosen; }, get eye() { return eye; }, get tool() { return tool; }, get mode() { return mode; }, get groups() { return groups; }, get flag() { return flag.visible; }, square(c) { const p = S.mid(c), v = new T.Vector3(p.x, 0, p.z).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, unitAt(id) { return onScreen(g.units.find(u => u.id === id)); }, names: () => spots.map((v, i) => v.name.visible ? i : -1).filter(i => i >= 0), at(i) { const v = spots[i].name.getWorldPosition(new T.Vector3()).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; } };   // for tests and the console
})();
