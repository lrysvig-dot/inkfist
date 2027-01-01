/* Drawing, controls and menus. What things look like is in models.js, how they move in fx.js.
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
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(w, w * 96 / 512, 1); let was = '';
    s.write = (say, color) => { if (was === say + color) return; was = say + color; const x = c.getContext('2d'); x.clearRect(0, 0, 512, 96); x.font = '600 50px system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = '#fff'; x.fillStyle = color; x.strokeText(say, 256, 66, 500); x.fillText(say, 256, 66, 500); t.needsUpdate = true; };
    s.gone = () => { t.dispose(); s.material.dispose(); }; return s;
  }

  // ---------- the land: streams, forests and clouds ----------
  const fx = window.FX(scene), M = window.Models, looks3 = new Map(), lookup = (k, make) => { let m = looks3.get(k); if (!m) looks3.set(k, m = make()); m.used = clock; return m; }; let clock = 0;      // clock: seconds, for everything that moves
  setInterval(() => { for (const [k, m] of looks3) if (clock - m.used > 15) looks3.delete(k); }, 5000);
  const troopLook = (s, k, age = g.players[s].age) => { const T0 = N.rules(g.nations[s], age).troops[k]; return lookup(['t', g.nations[s], k, age, side(s), T0.size].join(), () => M.troop(g.nations[s], k, T0.as || k, age, side(s), .62 + T0.size * .32)); };
  const pieceModel = (s, k, age, lv) => lookup(['p', g.nations[s], k, age, side(s), lv].join(), () => M.piece(g.nations[s], k, k === 'bridge' ? {} : N.rules(g.nations[s], age).pieces[k], age, side(s), lv)), spotModel = (k, o, age) => lookup(['s', k, o < 0 ? '' : g.nations[o], age, side(o)].join(), () => M.spot(k, o < 0 ? '' : g.nations[o], age, side(o)));
  for (const x of [-36.25, 36.25]) { for (const z of [-20, 20]) { block(scene, BOX, 0x3f8fd0, x, .01, z, 2.5, .1, 30); for (const e of [-1.4, 1.4]) block(scene, BOX, 0xb9a77c, x + e, .01, z, .35, .12, 30); } block(scene, BOX, 0x9cc9dc, x, .005, 0, 2.5, .08, 10); }
  const LEAF = [0, 1, 2].map(i => new M.Maker().cone([0x3f7a3a, 0x4a8a42, 0x356b38][i], 0, 0, 0, 2.7, 2.4, 2.7).cone([0x4a8a45, 0x569a4c, 0x3f7a40][i], 0, 1.3, 0, 2.1, 2, 2.1).cone([0x569a50, 0x62a856, 0x4a8848][i], 0, 2.5, 0, 1.4, 1.7, 1.4).done()), BURNT = new M.Maker().cone(0x2b2622, 0, 0, 0, 2.2, 3.6, 2.2).done(), TRUNK = new M.Maker().tube(0x6b4a2c, 0, 0, 0, .5, 1, .5).done(), STUMP = new M.Maker().tube(0x3a2f28, 0, 0, 0, .55, .4, .55).done(), RIPPLE = new M.Maker().box(0xbfe2f5, 0, 0, 0, 1, .05, 1).done(), CLOUD = new M.Maker().ball(0xffffff, 0, 0, 0, 9, 4, 6).ball(0xf3f8fc, 5, .3, 1, 7, 3.2, 5).ball(0xf3f8fc, -5, .2, -1, 7, 3, 5).done(), GROVE = S.FORESTS.map(([x, z], f) => Array.from({ length: 16 }, (_, i) => ({ x: x + (i % 4) * 2.5 - 3.75 + Math.sin(i * 7 + f) * .5, z: z + (i >> 2) * 2.5 - 3.75 + Math.cos(i * 5 + f) * .5, h: .85 + (i * 7 % 5) * .1, k: (i * 3 + f) % 3 })));
  const ditches = new Map();
  function drawLand(dt) {
    for (const x of [-36.25, 36.25]) for (let i = 0; i < 16; i++) { const z = ((i * 4.4 + clock * 2.4 * (i % 2 ? 1 : 1.25)) % 70) - 35; if (Math.abs(z) > 5) fx.shape(RIPPLE, x + Math.sin(i * 2.4 + clock * .6) * .8, .07, z, 0, .28 + (i % 3) * .1); }
    for (let i = 0; i < 9; i++) { const x = ((i * 47 + clock * 1.1) % 360) - 180; fx.shape(CLOUD, x, 74 + (i % 3) * 9, -150 + i * 39, 0, 1.1 + (i % 4) * .35); }
  }
  function drawGround(dt) {
    drawLand(dt); g.fire.forEach((f, i) => GROVE[i].forEach((q, n) => {
      if (!fx.sees(q.x, 2.5, q.z, 3.5)) return; if (f === 0) { fx.shape(STUMP, q.x, 0, q.z, n, 1); return; } const left = f > 0 ? Math.max(.15, f / S.rules(g, 0).tools.burn.time) : 1, a = Math.sin(clock * 1.1 + n + i) * .1;
      fx.shade(q.x, q.z, 1.5); fx.shape(TRUNK, q.x, 0, q.z, n, 1); fx.shape(f > 0 && left < .75 ? BURNT : LEAF[q.k], q.x + a, .8, q.z + a * .6, n + a * .3, q.h * (.6 + left * .4), q.h * left); if (f > 0 && Math.random() < dt * 7) fx.bit(q.x + Math.random() - .5, 1 + Math.random() * 2, q.z, { c: Math.random() < .5 ? 0xff9a30 : 0xff5a24, v: .6, up: 3, g: -1, life: .7, s: .6 }); if (f > 0 && Math.random() < dt * 2) fx.bit(q.x, 3, q.z, { c: 0x4a4846, v: .5, up: 2.6, life: 2, s: .5, to: 1.5 });
    }));
    const now = new Set(g.trench); for (const c of now) if (!ditches.has(c)) { const p = S.mid(c), o = new T.Group(); o.position.set(p.x, 0, p.z); block(o, BOX, 0x5f4a30, 0, .03, 0, 2.5, .08, 2.5); block(o, BOX, 0x3a2c1c, 0, .06, 0, 1.7, .06, 2.5); for (const e of [-1.05, 1.05]) block(o, BOX, 0x7a6142, e, .15, 0, .4, .3, 2.5); scene.add(o); ditches.set(c, o); fx.dust(p.x, p.z, 8, 1.5, 0x8a6a44); } for (const [c, m] of ditches) if (!now.has(c)) { scene.remove(m); ditches.delete(c); }
  }

  // ---------- spots ----------
  const TALL = { hq: 13, tower: 13.5, gold: 7, barracks: 8, forge: 7.5, nest: 7.5 }, CLOTHES = window.Models.THEME;
  const spots = S.MAP.map(([k, x, z], i) => {
    const o = new T.Group(), disc = new T.Mesh(new T.CylinderGeometry(S.NEAR, S.NEAR, .12, 40), new T.MeshLambertMaterial({ color: NOBODY, transparent: true, opacity: .45 })); o.position.set(x, 0, z); scene.add(o); disc.position.y = .06; o.add(disc);
    const name = sign(12), hit = new T.Mesh(new T.CylinderGeometry(5.5, 5.5, k === 'hq' ? 12 : 7)); name.spot = i; name.position.y = TALL[k]; hit.position.y = k === 'hq' ? 6 : 3.5; hit.visible = false; hit.spot = i; o.add(name, hit);
    return { o, disc, name, hit, glass: false, o0: -2, age: 0, pop: 9, up: 1, coin: i * .7, state: { t: 0, n: i * 1.3, w: 0, st: 0, roll: 0, h: 9, a: 0, open: 0 } };
  });
  // a building between the camera and my character turns to glass, and clicks go through it
  function hides(px0, pz0, wide, tall) { const x = you.x - cam.position.x, z = you.z - cam.position.z, l = x * x + z * z, px = px0 - cam.position.x, pz = pz0 - cam.position.z, k = l ? Math.max(0, Math.min(1, (px * x + pz * z) / l)) : 0, at = cam.position.y + (you.y + 2 - cam.position.y) * k; return at < tall + 1 && Math.hypot(px - x * k, pz - z * k) < wide && Math.hypot(px0 - you.x, pz0 - you.z) > 1.6 && px * x + pz * z < l; }
  const solidSpots = names => spots.flatMap(v => v.glass ? [] : names && v.name.visible ? [v.hit, v.name] : [v.hit]);
  const flag = new T.Group(); flag.visible = false; scene.add(flag);      // where new troops go
  const ring = new T.Mesh(new T.RingGeometry(S.NEAR, S.NEAR + .5, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff })); ring.position.y = .2; scene.add(ring);
  const ease = (v, to, k) => v + (to - v) * Math.min(1, k), grownIn = t => t > .6 ? 1 : 1 + Math.sin(t / .6 * Math.PI) * .16;      // a small hop when something changes
  const party = (x, y, z, c, n = 26) => { for (let i = 0; i < n; i++) fx.bit(x, y, z, { c: [c, 0xffd54a, 0xffffff][i % 3], v: 5, up: 8, g: 11, life: 1.5, s: .28, k: 'cube', spin: 8 }); };
  function drawSpots(dt) {
    g.spots.forEach((p, i) => {
      const v = spots[i], r = S.rules(g, p.o < 0 ? me : p.o), age = p.o < 0 ? 0 : g.players[p.o].age, hq = p.k === 'hq', q = v.state, c = side(p.o), far = Math.hypot(p.x - g.spots[p.o < 0 ? i : p.o].x, p.z); v.disc.material.color.set(c); v.pop += dt; q.h += dt; q.t = clock; q.live = p.o >= 0; q.color = c; q.calm = p.o < 0;
      if (v.o0 !== p.o) { if (v.o0 !== -2) { v.pop = 0; v.up = 0; party(p.x, 2, p.z, c); fx.wave(p.x, p.z, S.NEAR + 2, c, .8); } v.o0 = p.o; v.age = age; v.wait = 0; }
      if (v.age !== age) { v.wait = (v.wait || 0) + dt; if (v.wait > far / 45) { v.age = age; v.wait = 0; v.pop = 0; newLook(p.x, p.z, hq ? 6 : 4, c, hq); } }      // a new age spreads out from the headquarters
      const m = spotModel(p.k, p.o, v.age), gone = hq && p.hp <= 0; if (gone) v.fall = (v.fall || 0) + dt; else v.fall = 0; if (v.fall > 0 && v.fall < 3 && Math.random() < dt * 9) fx.boom(p.x + Math.random() * 7 - 3.5, Math.random() * 5, p.z + Math.random() * 7 - 3.5, 1.5 + Math.random() * 2);
      const k = v.fall ? Math.max(.06, 1 - v.fall / 2.8) : grownIn(v.pop), turnQ = (p.x < 0 ? -1 : p.x > 0 ? 1 : 0) * Math.PI / 2 * (hq ? -1 : 1);      // spots face the nearer kingdom, and each headquarters faces the other
      const w = { x: p.x, z: p.z, ry: turnQ, s: 1, sy: k, roll: v.fall ? Math.sin(v.fall * 30) * .02 + Math.min(.2, v.fall * .06) : 0 }; fx.model(m, w, q, v.glass);
      v.up = ease(v.up, 1, dt * 2.2); const f = m.flag, sx = Math.cos(turnQ), sz = Math.sin(turnQ); if (f && !gone && !v.glass) fx.flag(p.x + f[0] * sx + f[2] * sz, .9 + (f[1] - .9) * v.up, p.z - f[0] * sz + f[2] * sx, hq ? 1.9 : 1.5, c, i);
      if (p.cap > 0) { const n = 32, lit = p.cap / 100 * n, b = side(p.by); for (let j = 0; j < n; j++) { const a = j / n * 6.283 - 1.57, on = j < lit; fx.post(p.x + Math.cos(a) * (S.NEAR + .2), on ? .35 + Math.sin(clock * 6 + j * .5) * .08 : .1, p.z + Math.sin(a) * (S.NEAR + .2), on ? .3 : .16, on ? .9 : .2, on ? b : 0xe8ecf0, a); } if (Math.random() < dt * 4) { const a = Math.random() * 6.283; fx.bit(p.x + Math.cos(a) * 3, .4, p.z + Math.sin(a) * 3, { c: b, up: 3, life: .9, s: .22, k: 'cube', spin: 5 }); } }
      const near = Math.hypot(p.x - you.x, p.z - you.z) < 70; if (near && p.k === 'gold' && p.o >= 0 && (v.coin -= dt) < 0) { v.coin = 2.4; fx.bit(p.x + Math.sin(turnQ) * 2.6, 1.4, p.z + Math.cos(turnQ) * 2.6, { k: 'coin', up: 3.2, g: 2.4, life: 1.5, s: .75, spin: 5 }); }
      if (near && p.k === 'nest' && p.o >= 0 && Math.random() < dt * 3) fx.bit(p.x + Math.random() * 3 - 1.5, 2.4, p.z + Math.random() * 3 - 1.5, { c: c, up: 1.6, life: 1.2, s: .2 }); if (p.q.length && near && Math.random() < dt * 5) fx.bit(p.x + Math.random() * 4 - 2, .3, p.z + 2 + Math.random(), { c: 0xffe9a0, up: 1.8, life: .7, s: .14 });
      if (p.max && p.hp < p.max * .7 && !v.glass) { const bad = 1 - p.hp / p.max; if (Math.random() < dt * 6 * bad) fx.bit(p.x + Math.random() * 5 - 2.5, 3 + Math.random() * 3, p.z + Math.random() * 5 - 2.5, { c: 0x4a4846, v: .4, up: 2.4, life: 2.4, s: .5, to: 1.9 }); if (bad > .5 && Math.random() < dt * 12 * bad) fx.bit(p.x + Math.random() * 5 - 2.5, 2 + Math.random() * 3, p.z + Math.random() * 5 - 2.5, { c: Math.random() < .5 ? 0xff9a30 : 0xff5a24, v: .4, up: 2.4, life: .6, s: .8 }); }
      if (p.o >= 0) { const n = r.spots[p.k].guns || 0; for (let j = 0; j < n; j++) { const a = j * 2.094 + .5, gx = p.x + Math.cos(a) * 5, gz = p.z + Math.sin(a) * 5; fx.model(pieceModel(p.o, 'turret', v.age, 0), { x: gx, z: gz, s: .8 }, { t: clock, n: j, w: 0, st: 0, roll: 0, h: q.h, a: q.a, open: 0, color: c }, hides(gx, gz, 1.6, 3)); } }
      v.name.write(r.spots[p.k].name + (p.max ? ' ' + Math.ceil(p.hp / p.max * 100) + '%' : '') + (p.cap > 0 ? ' · taking ' + Math.floor(p.cap) + '%' : ''), p.o < 0 ? '#3c4550' : css(c)); v.glass = hides(p.x, p.z, 4.6, m.h);
    });
    spots.forEach((v, i) => { const d = cam.position.distanceTo(v.o.position), far = Math.max(.6, d / 75); v.name.visible = g.spots[i].o === me || Math.hypot(you.x - v.o.position.x, you.z - v.o.position.z) < 14; v.name.scale.set(12 * far, 2.25 * far, 1); });   // only my own spots and the one I stand next to
    BASE.forEach((m, i) => { const b = S.baseOf(g, i); m.position.set(b.x, .025, 0); m.scale.set(b.r, 1, b.r); m.material.color.set(side(i)); m.edge.material.color.set(side(i)); });
    lands.forEach((m, i) => { m.visible = i > 1 && !!tool && tool.t === 'build' && g.spots[i].o === me; if (m.visible) { const b = S.rules(g, me).land; m.scale.set(b, 1, b); } });
    const to = g.players[me].rally, p = to && (to.i === undefined ? S.mid(to.c) : g.spots[to.i]); flag.visible = !!to && (mode === 'train' || picked === me); if (flag.visible) { fx.post(p.x, 3, p.z, .2, 6, 0xffffff); fx.flag(p.x, 5.9, p.z, 2, 0xffd54a, 1); fx.ring(p.x, p.z, 1.6 + Math.sin(clock * 4) * .3, 0xffd54a); }
    ring.visible = picked >= 0; if (picked >= 0) { ring.position.set(g.spots[picked].x, .2, g.spots[picked].z); ring.scale.setScalar(1 + Math.sin(clock * 4) * .02); }
  }
  function newLook(x, z, r, c, big) { fx.dust(x, z, big ? 30 : 7, r * .6, 0xe8e0cc); fx.wave(x, z, r * 1.4, 0xffe9a0, .7); fx.many(big ? 40 : 7, x, 1, z, { c: 0xffd54a, v: r * .8, up: big ? 9 : 4, g: 6, life: 1.1, s: .22 }); if (big) { party(x, 6, z, c, 50); fx.wave(x, z, 46, 0xffe9a0, 1.1); } }

  // ---------- what players have built ----------
  const BASE = [0, 1].map(i => { const m = new T.Mesh(new T.CircleGeometry(1, 96).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ transparent: true, opacity: .2 })), e = new T.Mesh(new T.RingGeometry(.99, 1, 96).rotateX(-Math.PI / 2), new T.MeshBasicMaterial()); e.position.y = .03; m.add(e); m.edge = e; scene.add(m); return m; });      // each base is tinted in its owner's colour
  const LAND = new T.RingGeometry(.985, 1, 64).rotateX(-Math.PI / 2), landMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7 }), lands = S.MAP.map(([, x, z]) => { const m = new T.Mesh(LAND, landMat); m.position.set(x, .15, z); m.visible = false; scene.add(m); return m; });
  const SCAFFOLD = (() => { const m = new M.Maker(); for (const a of [-1.15, 1.15]) for (const b of [-1.15, 1.15]) m.tube(0xb58a50, a, 0, b, .1, 2.6, .1); for (const y of [.8, 1.7, 2.5]) for (const e of [-1.15, 1.15]) m.box(0xc99c60, 0, y, e, 2.5, .07, .07).box(0xc99c60, e, y, 0, .07, .07, 2.5); m.box(0xd9b87a, 0, 1.7, 1.15, 2.4, .05, .4); return m.done();   bare();
})();
  const built = new Map(); let shotAt = new Map(), ready = 0;        // shotAt: which pieces and spots just fired, and where at
  function drawPieces(dt) {
    const live = new Set();
    for (const p of g.pieces) {
      const P = p.k === 'bridge' ? {} : S.rules(g, p.s).pieces[p.k]; if (!P || (P.hides && p.s !== me && !ended)) continue; live.add(p.id); let v = built.get(p.id); const age = g.players[p.s].age;
      if (!v) { const hit = new T.Mesh(BOX); hit.visible = false; v = { o: hit, lv: p.lv, age, grow: .02, pop: 9, wait: 0, x: p.x, z: p.z, s: p.s, k: p.k, was: p.hp, state: { t: 0, n: p.id % 17 * .7, w: 0, st: 0, roll: 0, h: 9, a: p.s ? -Math.PI / 2 : Math.PI / 2, aim: p.s ? -Math.PI / 2 : Math.PI / 2, open: 0 } }; hit.position.set(p.x, 1, p.z); scene.add(hit); built.set(p.id, v); if (ready) fx.dust(p.x, p.z, 7); }
      if (v.lv !== p.lv) { v.lv = p.lv; v.pop = 0; fx.many(14, p.x, .5, p.z, { c: 0xffd54a, v: 2.5, up: 5, g: 6, life: .9, s: .2 }); fx.wave(p.x, p.z, 2.6, 0xffd54a); }
      if (v.age !== age) { v.wait += dt; if (v.wait > Math.hypot(p.x - g.spots[p.s].x, p.z) / 45) { v.age = age; v.wait = 0; v.pop = 0; newLook(p.x, p.z, 1.8, side(p.s)); } }
      const m = pieceModel(p.s, p.k, v.age, p.lv), full = p.t > 0 ? Math.max(.12, 1 - p.t / S.rules(g, p.s).buildTime) : 1, q = v.state; v.grow = ease(v.grow, full, dt * 9); v.pop += dt; q.t = clock; q.h += dt; q.color = side(p.s); q.calm = p.t > 0; v.m = m; v.seen = p.hp;
      if (v.tall !== m.h) { v.tall = m.h; v.o.scale.set(2.5, m.h, 2.5); v.o.position.y = m.h / 2; }
      const f = shotAt.get(p.id); if (f) { q.aim = Math.atan2(f.tx - p.x, f.tz - p.z); q.h = 0; } else if (q.h > 5) q.aim += Math.sin(clock * .6 + q.n) * dt * .25; q.a += Math.atan2(Math.sin(q.aim - q.a), Math.cos(q.aim - q.a)) * Math.min(1, dt * 14); if (q.a > 7 || q.a < -7) { const n = Math.round(q.a / 6.283) * 6.2832; q.a -= n; q.aim -= n; }
      if (P.gate || P.uses) { const open = g.units.some(u => (P.gate ? u.s === p.s : u.s !== p.s) && Math.abs(u.x - p.x) < (P.gate ? 4 : 1.6) && Math.abs(u.z - p.z) < (P.gate ? 4 : 1.6)) ? 1 : 0; q.open = ease(q.open, open, dt * (P.gate ? 6 : 14)); }
      const hurt = p.hp < v.was - 1; if (hurt) v.shook = .25; v.was = p.hp; v.shook = Math.max(0, (v.shook || 0) - dt); const see = m.h > 2.1 && hides(p.x, p.z, 1.9, m.h); v.glass = see;
      fx.model(m, { x: p.x + (v.shook ? Math.sin(clock * 70) * .05 : 0), z: p.z, sy: v.grow * grownIn(v.pop), s: 1 }, q, see);
      if (p.t > 0) { fx.shape(SCAFFOLD, p.x, 0, p.z, 0, 1); if (Math.random() < dt * 5) fx.bit(p.x + Math.random() * 2 - 1, Math.random() * 1.8, p.z + Math.random() * 2 - 1, { c: Math.random() < .5 ? 0xffd070 : 0xc9b48a, v: 1, up: 1.8, g: 7, life: .5, s: .15 }); v.busy = true; } else if (v.busy) { v.busy = false; v.pop = 0; fx.dust(p.x, p.z, 6); }
      if (p.hp < p.max - .5) { fx.bar(p.x, m.h + .7, p.z, p.hp / p.max, 2); if (p.hp < p.max * .5 && Math.random() < dt * 2.5) fx.bit(p.x + Math.random() - .5, m.h * .6, p.z + Math.random() - .5, { c: 0x59585a, v: .3, up: 1.8, life: 1.5, s: .3, to: .9 }); }
      if (P.income && p.t <= 0 && p.s === me && Math.hypot(p.x - you.x, p.z - you.z) < 40 && (v.coin = (v.coin === undefined ? q.n : v.coin) - dt) < 0) { v.coin = 5; fx.bit(p.x, m.h * .7 + .3, p.z, { k: 'coin', up: 2.6, g: 1.6, life: 1.3, s: .5, spin: 5 }); }
      if (P.heal && p.t <= 0 && Math.random() < dt * .8) fx.bit(p.x + Math.random() * 3 - 1.5, 1, p.z + Math.random() * 3 - 1.5, { k: 'plus', up: 1.3, life: 1.2, s: .4 }); if (P.aura && p.t <= 0) fx.line(p.x, p.z, 2 + (clock * 1.5 + q.n) % 2.5, 0xffe07a);
    }
    for (const [id, v] of built) if (!live.has(id)) { scene.remove(v.o); built.delete(id); if (v.m) fx.rubble(v.x, v.z, v.m.h, N.all[g.nations[v.s]] ? CLOTHES[g.nations[v.s]][v.age].wall : 0x999999); } ready = 1;
    chosenRing.visible = pieceAt >= 0 && !!here(pieceAt); if (chosenRing.visible) { const p = S.mid(pieceAt); chosenRing.position.set(p.x, .25, p.z); } else pieceAt = -1;
  }
  const here = c => g.pieces.find(p => p.c === c), chosenRing = new T.Mesh(new T.RingGeometry(1.8, 2.1, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff })); scene.add(chosenRing); chosenRing.visible = false; let pieceAt = -1;

  // ---------- troops: drawn between the last two steps, so they glide ----------
  const chosen = new Set(), troops = new Map(), fallen = []; let before = new Map();
  const remember = () => { before = new Map(g.units.map(u => [u.id, [u.x, u.z]])); };
  function spy() {                                    // which of the other side's troops I can see
    const own = g.units.filter(u => u.s === me), posts = g.spots.filter(p => p.o === me).map(p => [p, S.rules(g, me).spots[p.k].sight]).concat(g.pieces.filter(p => p.s === me && p.k !== 'bridge').map(p => { const P = S.rules(g, me).pieces[p.k]; return [p, P.sight ? P.sight + p.lv * 15 : (P.range || 6) + 3]; }), [[S.baseOf(g, me), S.baseOf(g, me).r + 4]]), foe = S.rules(g, 1 - me).troops; seen = new Set();
    for (const u of g.units) if (u.s === me || ended || (!(foe[u.k].hides && !(u.shown > 0)) && (posts.some(([p, r]) => S.dist(p, u) < r) || own.some(q => S.dist(q, u) < 16)))) seen.add(u.id);
  }
  const LIMBS = { horse: 1.5, cat: 1.5 };
  function drawTroops(part, dt) {
    const live = new Set(), rushing = g.players.map(p => p.rush > 0), all = new Set(g.units.map(u => u.id));
    for (const u of g.units) {
      if (!seen.has(u.id)) continue; live.add(u.id); const K = S.rules(g, u.s).troops[u.k]; let v = troops.get(u.id), b = before.get(u.id) || [u.x, u.z]; const age = g.players[u.s].age;
      if (!v) { v = { position: new T.Vector3(u.x, 0, u.z), ry: u.s ? -Math.PI / 2 : Math.PI / 2, age, wait: 0, pop: u.hp >= u.max ? .01 : 1, was: u.hp, red: 0, s: u.s, k: u.k, state: { t: 0, n: u.id % 23 * .9, w: 0, st: u.id, roll: 0, h: 9, a: 0, open: 0 } }; troops.set(u.id, v); if (ready && u.hp >= u.max && S.dist(u, g.spots[u.s]) < 9) fx.dust(u.x, u.z, 4, 1); }
      if (v.age !== age) { v.wait += dt; if (v.wait > Math.hypot(u.x - g.spots[u.s].x, u.z) / 45) { v.age = age; v.wait = 0; v.pop = .3; fx.many(5, u.x, 1, u.z, { c: 0xffd54a, v: 1.5, up: 3, g: 5, life: .7, s: .17 }); } }
      const m = troopLook(u.s, u.k, v.age), q = v.state, x = b[0] + (u.x - b[0]) * part, z = b[1] + (u.z - b[1]) * part, dx = u.x - b[0], dz = u.z - b[1], go = Math.sqrt(dx * dx + dz * dz) / S.DT; v.m = m; v.position.x = x; v.position.z = z; v.pop = Math.min(1, v.pop + dt * 3.2);
      q.t = clock; q.h += dt; q.w = ease(q.w, go > .6 ? Math.min(1, .45 + go / 9) : 0, dt * 9); q.st += dt * (go > .6 ? 4.5 + go * 1.05 / (LIMBS[m.body] || 1) : 0); q.roll += go * dt / m.s; q.color = side(u.s);
      const f = shotAt.get(u.id); if (f) { q.h = 0; v.face = Math.atan2(f.tx - u.x, f.tz - u.z); } const want = q.h < .9 && v.face !== undefined ? v.face : go > .8 ? Math.atan2(dx, dz) : v.ry; v.ry += Math.atan2(Math.sin(want - v.ry), Math.cos(want - v.ry)) * Math.min(1, dt * 11);
      if (u.hp < v.was - .4) v.red = .16; else if (u.hp > v.was + .05 && u.hp < u.max && Math.random() < dt * 3) fx.bit(x, 2, z, { k: 'plus', up: 1.5, life: .9, s: .32 }); v.was = u.hp; v.red = Math.max(0, v.red - dt); const size = m.s;
      fx.shade(x, z, (m.body === 'foot' ? .62 : 1.25) * size); const shy = K.hides && u.s === me && !(u.shown > 0); fx.model(m, { x, y: m.y * (v.pop < 1 ? v.pop : 1), z, ry: v.ry, s: .3 + .7 * v.pop + Math.sin(v.pop * Math.PI) * .12 }, q, shy ? 2 : false, v.red ? HURT : undefined);      // my own ninjas look like glass while nobody sees them
      if (chosen.has(u.id)) fx.ring(x, z, (m.body === 'foot' ? .95 : 1.5) * size + Math.sin(clock * 5) * .04, 0xffffff); if (rushing[u.s]) { fx.ring(x, z, .9 * size, 0xffb030, .1); if (q.w > .3 && Math.random() < dt * 5) fx.bit(x, .6, z, { c: 0xffb030, v: .4, up: 1, life: .5, s: .22 }); } if (K.aura) fx.line(x, z, 1.6 + (clock * 2 + q.n) % 2.4, 0xffe07a);
      if (q.w > .5 && Math.random() < dt * (m.body === 'foot' ? .8 : 3) && !m.y) fx.bit(x, .15, z, { c: 0xb8a684, v: .4, up: .6, life: .5, s: .12, to: .4 });
      if (u.hp < u.max) fx.bar(x, m.y * 1 + m.h * size + .35, z, u.hp / u.max, 1.3); if (K.heals && Math.random() < dt * 1.2) fx.bit(x + Math.random() * 3 - 1.5, 1, z + Math.random() * 3 - 1.5, { k: 'plus', up: 1.2, life: 1, s: .28 });
    }
    for (const [id, v] of troops) if (!live.has(id)) { troops.delete(id); chosen.delete(id); if (!all.has(id) && v.m) { v.t = 0; fallen.push(v); if (!/foot|horse|cat|eagle|dragon/.test(v.m.body)) fx.boom(v.position.x, v.m.y, v.position.z, 1.8, 0x3a4048); else fx.dust(v.position.x, v.position.z, 3, .8); } }
    for (let i = fallen.length - 1; i >= 0; i--) { const v = fallen[i], m = v.m, k = Math.min(1, v.t * 3.2); v.t += dt; if (v.t > 2.2) { fallen.splice(i, 1); continue; } const wreck = !/foot|horse|cat|eagle|dragon/.test(m.body), down = Math.max(0, v.t - 1.3) * 1.3; v.state.w = 0; v.state.h = 9; v.state.calm = true; fx.model(m, { x: v.position.x, y: m.y * (1 - k * k) - down + (wreck ? 0 : .2 * k), z: v.position.z, ry: v.ry, tip: wreck ? .12 * k : -1.5 * k * k, roll: wreck ? .18 * k : 0, s: 1 }, v.state, false, wreck ? WRECK : undefined); if (wreck && Math.random() < dt * 9) fx.bit(v.position.x, 1.2, v.position.z, { c: 0x3a3836, v: .3, up: 2, life: 1.2, s: .35, to: 1 }); }
  }
  const HURT = new T.Color(1.6, .55, .5), WRECK = new T.Color(.3, .28, .27);
  // shots and explosions
  const BOLT = (s, k) => { const a = g.players[s].age, n = g.nations[s]; return k === 'silo' ? 'missile' : k === 'flamer' ? 'fire' : k === 'mortar' ? (a < 2 && n !== 'usa' ? 'stone' : 'ball') : k === 'bunker' ? 'shell' : k === 'castle' || (a === 0 && k !== 'gatling') || (a === 1 && n === 'mongolia' && k === 'turret') ? 'arrow' : 'bullet'; };
  function shots() {
    for (const q of g.shots) {
      if (q.boom) { fx.boom(q.x, 0, q.z, q.boom * .8); continue; }
      const piece = !q.id || built.has(q.id); if (q.id) shotAt.set(q.id, q); else g.spots.forEach((p, i) => { if (p.x === q.x && p.z === q.z) { const v = spots[i].state; v.h = 0; v.a = Math.atan2(q.tx - q.x, q.tz - q.z); } });
      let from, kind; if (q.high || piece) { const v = built.get(q.id), m = v && v.m; from = [q.x, m ? m.y : 2.6, q.z]; kind = BOLT(q.s, q.k); } else { const v = troops.get(q.id); if (!v || !v.m) continue; const m = v.m, h = m.y + (m.body === 'horse' ? 2.1 : 1.35) * m.s; from = [q.x, h, q.z]; kind = m.fire; }
      const w = g.units.find(u => u.id === q.on), b = built.get(q.on), ty = w ? 1.1 : b && b.m ? Math.min(1.6, b.m.h * .5) : 1.4; if (kind && kind !== 'heal') fx.shoot(kind, from, [q.tx, ty, q.tz], q.splash); else if (!kind) fx.many(3, q.tx, 1.2, q.tz, { c: 0xfff0c0, v: 2.5, up: 2, g: 8, life: .25, s: .16 });
    }
  }
  // the countries' powers: planes, storms, horns
  let lastStrike = new Set(), rush = [0, 0], lastCool = [0, 0]; const RAIN = new M.Maker().box(0xcfe6f5, 0, 0, 0, .06, 1.6, .06).done(), GUST = new M.Maker().ball(0x7d8894, 0, 0, 0, 3.4, 1.4, 2.6).done();
  function drawPowers(dt) {
    for (const a of g.strikes) {
      const P = S.rules(g, a.s).power, k = 1 - a.t / P.delay, d = a.s ? -1 : 1, new3 = g.players[a.s].age > 1; for (let i = 0; i < 3; i++) { const x = a.x + d * ((k - .8) * 95 - (i ? 7 : 0)), z = a.z + (i === 1 ? -6 : i === 2 ? 6 : 0); fx.thingAt(new3 ? 'jet' : 'plane', x, 15 + Math.sin(clock * 3 + i) * .4, z, d * Math.PI / 2, 1.1); fx.shade(x, z, 2.4); }
      fx.ring(a.x, a.z, P.radius * (1.25 - k * .25), 0xff3020, .3); fx.glow(a.x, a.z, P.radius, 0xff3020, .25); if (k > .55) for (let i = 0; i < 4; i++) { const f = (k - .55) / .45; fx.thingAt('bomb', a.x + (i % 2 ? 2.5 : -2.5) * f, 15 * (1 - f * f) + .5, a.z + (i < 2 ? 2.5 : -2.5) * f, 1, 1, f * 1.3); }
    }
    for (const a of g.storms) {
      const P = S.rules(g, a.s).power; fx.glow(a.x, a.z, P.radius, 0x35506b, .22); fx.line(a.x, a.z, P.radius, 0xbfe0f5, .3); for (let i = 0; i < 16; i++) { const t = clock * 1.9 + i * .785, r = P.radius * (.25 + (i % 4) * .2); fx.shape(GUST, a.x + Math.cos(t) * r, 9 + (i % 3), a.z + Math.sin(t) * r, -t, 1); } for (let i = 0; i < 40; i++) { const q = i * 2.399 + Math.floor(clock * 3 + i * .31), r = P.radius * Math.sqrt((i * .618) % 1), y = 9 - ((clock * 3 + i * .31) % 1) * 9; fx.shape(RAIN, a.x + Math.cos(q) * r, y, a.z + Math.sin(q) * r, 0, 1); }
      if (Math.random() < dt * 9) { const q = Math.random() * 6.283, r = Math.random() * P.radius; fx.bit(a.x + Math.cos(q) * r, .5, a.z + Math.sin(q) * r, { c: 0xcfe6f5, vx: -Math.sin(q) * 9, vz: Math.cos(q) * 9, up: 2, life: .7, s: .3 }); } if (Math.random() < dt * .9) { const q = Math.random() * 6.283, r = Math.random() * P.radius * .8, x = a.x + Math.cos(q) * r, z = a.z + Math.sin(q) * r; for (let i = 0; i < 9; i++) fx.bit(x + Math.sin(i * 2.3) * .5, i, z + Math.cos(i * 3.1) * .5, { c: 0xfffbd0, life: .22, s: .7 }); fx.wave(x, z, 2.5, 0xfffbd0, .3); }
    }
    g.players.forEach((p, s) => {
      const P = S.rules(g, s).power; if (P && p.cool > lastCool[s] + 5 && ready > 0) { const h = g.spots[s]; if (P.kind === 'rush') { for (let i = 0; i < 4; i++) fx.after(i * .22, () => fx.wave(h.x, h.z, 34, 0xffb030, .9)); party(h.x, 7, h.z, 0xffb030, 30); for (const u of g.units) if (u.s === s && seen.has(u.id)) fx.many(5, u.x, 1, u.z, { c: 0xffb030, v: 2, up: 3, g: 5, life: .7, s: .2 }); } if (P.kind === 'call') for (const u of g.units.slice(-P.count)) if (u.s === s && seen.has(u.id)) { fx.dust(u.x, u.z, 7, 1); fx.wave(u.x, u.z, 2.2, side(s)); fx.many(6, u.x, 3, u.z, { c: 0xfff0b0, v: .6, up: 3, life: .8, s: .24 }); } } lastCool[s] = p.cool;
    });
    if (ended && g.winner >= 0 && Math.random() < dt * 2.2) { const h = g.spots[g.winner], x = h.x + Math.random() * 24 - 12, z = h.z + Math.random() * 24 - 12, y = 13 + Math.random() * 7, c = COLORS[Math.floor(Math.random() * COLORS.length)]; fx.many(30, x, y, z, { c, v: 9, up: 3, g: 5, life: 1.2, s: .34 }); fx.many(8, x, y, z, { c: 0xffffff, v: 5, up: 2, g: 4, life: .9, s: .26 }); }      // fireworks over who won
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
  const TOPS = { wall: 2, steel: 2.4, fort: 2.6, farm: .15, pasture: .12, airfield: .12 }; let tops = new Map(), topsFor = ''; function floor(x, z) { const key = [g.ver, me, g.players[0].age, g.players[1].age].join(); if (topsFor !== key) { topsFor = key; tops = new Map(g.pieces.filter(p => p.k !== 'bridge').map(p => [p.c, S.rules(g, p.s).pieces[p.k], p]).filter(q => q[1].solid && !q[1].gate).map(([c, P, p]) => [c, TOPS[p.k] || pieceModel(p.s, p.k, g.players[p.s].age, p.lv).h - .3])); } return tops.get(S.at(x, z)) || 0; }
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
    const c = Math.cos(eye.pitch), r = eye.far; cam.position.set(eye.x - Math.sin(eye.yaw) * c * r, Math.max(.6, eye.y + 2.5 + Math.sin(eye.pitch) * r), eye.z - Math.cos(eye.yaw) * c * r); cam.lookAt(eye.x, eye.y + 2.5, eye.z); const j = fx.jolt(); if (j) { cam.position.x += (Math.random() - .5) * j; cam.position.y += (Math.random() - .5) * j; }
  }

  // ---------- orders ----------
  function order(c, quiet) { const no = S.why(g, me, c); if (no) { if (!quiet) note(no); return false; } if (solo) S.command(g, me, c); else Net.order(g, c); panel(); return true; }
  const army = () => [...chosen].filter(id => g.units.some(u => u.id === id));
  let noteT = 0; const note = (t, ms = 2000) => { text($('note'), t); noteT = performance.now() + ms; };
  const button = (c, name, more) => { const no = S.why(g, me, c); return `<button data-c='${JSON.stringify(c)}' ${no ? 'disabled' : ''}>${name}<small>${no || more}</small></button>`; };
  const pct = v => Math.round(Math.abs(1 - v) * 100);
  const KIND = { infantry: 'foot soldiers', scout: 'riders', artillery: 'siege troops', tank: 'heavy troops', elite: 'elite troops' };
  function does(k, lv) {                              // what a piece of mine does at this level, in a few words
    const r = S.rules(g, me), P = r.pieces[k], L = r.levels[lv], m = P.mult && Object.values(P.mult)[0], power = r.ages[g.players[me].age].power, a = [];
    if (P.income) a.push(`+${(P.income * L.power * r.mult.income * r.mult.farm).toFixed(1)} gold a second${P.grow ? `, rising to ${P.grow.to} times that` : ''}`); if (P.room) a.push(`Room for ${Math.round(P.room * (lv + 1) * r.mult.room)} more troops`); if (m) { let v = 1; for (let i = 0; i <= lv; i++) v *= m; a.push(P.text.replace('#', pct(v))); }
    if (P.sight) a.push('Shows enemy troops far around it'); if (P.repair) a.push(`Repairs what is near, ${Math.round(P.repair * L.power * r.mult.heal)} health a second`); if (P.heal) a.push(`Heals troops near it, ${Math.round(P.heal * L.power * r.mult.heal)} health a second`); if (P.aura) a.push(`Troops near it do ${pct(P.aura.dmg)}% more damage and are ${pct(P.aura.speed)}% faster`);
    if (P.uses) a.push(`${Math.round(P.dmg * L.power * power)} damage to who steps on it${P.hides ? '. Your enemy can\'t see it' : ''}`); else if (P.dmg) a.push(`${Math.round(P.dmg * L.power * power)} damage every ${P.rate}s${P.splash ? ' to a group' : ''}, reaches ${P.range}`); return a.join('. ') || (P.slow ? 'Slows enemy troops down' : P.gate ? 'Lets only your own troops through' : 'Enemy troops have to go round it or break it');
  }
  // what an age brings, with the names things have in that age; what needs an upgrade is not in it
  const brings = a => { const r = N.rules(g.nations[me], a); return [...(r.power && r.power.age === a ? [r.power] : []), ...Object.values(r.troops), ...Object.values(r.pieces)].filter(v => v.age === a && !v.free && !v.needs).map(v => v.name); }, opens = a => brings(a).join(', ');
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
    if (own && (p.k === 'hq' || p.k === 'barracks')) h += `<p>Train</p>${p.q.length ? `<div class="row">${p.q.map((k, n) => button({ t: 'cancel', i, n }, '✕ ' + r.troops[k].name, n ? 'waiting' : Math.max(1, Math.ceil(r.troops[k].time * r.mult.troopTime - p.t)) + 's left')).join('')}</div>` : ''}<div class="row">${trainable().map(k => button({ t: 'train', i, k }, r.troops[k].name, S.price.troop(g, me, k) + ' gold')).join('')}</div>`;
    if (p.k === 'hq') { const up = S.rules(g, p.o).paths.map((list, n) => list && g.players[p.o].paths[n] >= 0 ? list[g.players[p.o].paths[n]].name : '').filter(Boolean); if (up.length) h += `<p>Upgrades: ${up.join(', ')}</p>`; }
    if (r.power && my.age >= r.power.age && !own) h += `<div class="row">${button({ t: 'power', i }, r.power.name, r.power.kind === 'rush' ? 'all your troops' : 'here')}</div>`;
    if (h !== drawn) { drawn = h; el.innerHTML = h; }
  }
  // the press itself counts, as the buttons are redrawn all the time; the keyboard still gives a click of its own (detail 0)
  const press = e => { const b = e.target.closest('button'); if (!b || b.disabled || (e.type === 'click' && e.detail)) return; if (b.dataset.x) { picked = pieceAt = -1; panel(); } else order(JSON.parse(b.dataset.c)); };
  const key = k => COARSE || k === '' ? '' : `<kbd>${k}</kbd>`;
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
  const GROUPS = ['Gold', 'Base', 'Walls', 'Defenses', 'Land']; let group = 0; const groupOf = P => P.income ? 0 : P.dmg && !P.uses || P.heal || P.aura || P.room && P.range ? 3 : P.base || P.room || P.mult || P.sight ? 1 : 2;
  const unit = id => g.units.find(u => u.id === id), alive = n => (groups.get(n) || []).filter(unit);
  function tools() {                                  // what can be built in the open tab: [tool, name, price, key]
    const r = S.rules(g, me), a = g.players[me].age, list = [...Object.keys(r.pieces).filter(k => r.pieces[k].age <= a && S.opened(g, me, k) && groupOf(r.pieces[k]) === group).map(k => [{ t: 'build', k }, r.pieces[k].name, r.pieces[k].limit && S.owned(g, me, k) >= r.pieces[k].limit ? 'max' : S.price.piece(g, me, k)]), ...(group === 4 ? ['bridge', 'trench', 'burn'] : []).map(k => [{ t: k }, r.tools[k].name, S.price.tool(g, me, k)])];
    list.forEach((q, i) => q.push(i < 9 ? i + 1 : '')); if (group < 4) list.push([{ t: 'up' }, 'Upgrade', '', 'R']); list.push([{ t: 'remove' }, 'Remove', '', 'X']); return list;
  }
  function about() {                                  // one line on the tool in hand
    if (!tool) return ''; const P = tool.t === 'build' && S.rules(g, me).pieces[tool.k];
    if (P) return does(tool.k, 0) + (P.limit ? `. You have ${S.owned(g, me, tool.k)} of ${P.limit}` : '') + (P.base ? '. Only in your base' : '');
    return { bridge: 'Troops can cross the stream there. Both sides can use it', trench: 'Slows everybody down', burn: 'Opens the way through a forest', up: 'Click or drag over what you built: one level up', remove: 'Click or drag over what you built: half the gold back', power: (S.rules(g, me).power || {}).text }[tool.t];
  }
  let look4 = ''; function role(k) {                  // what a troop is good at, in a few words
    const r = S.rules(g, me), q = r.troops[k], a = Object.entries(q.strong || {}).map(([e, v]) => `${v}x damage to ${KIND[e]}`); if (q.splash) a.push('hits groups'); if (q.breaks) a.push('breaks guns and walls'); if (q.siege >= 1) a.push('hurts the headquarters'); if (q.heals) a.push('heals troops near it'); if (q.aura) a.push('troops near it fight harder'); if (q.hides) a.push('can\'t be seen until it is close'); if (q.flies) a.push('flies over walls'); if (q.moves) a.push('shoots while it moves'); if (q.range >= 10 && !q.splash) a.push('shoots far'); if (q.speed > 6) a.push('fast'); if (q.limit) a.push(`at most ${q.limit}`);
    return `${q.name}: ${a.join(', ') || 'cheap all-rounder'}`;
  }
  const trainable = () => { const r = S.rules(g, me); return Object.keys(r.troops).filter(k => !r.troops[k].free && r.troops[k].age <= g.players[me].age && S.opened(g, me, k)); };
  function bars() {
    const r = S.rules(g, me), my = g.players[me], list = army().map(unit), kinds = {}; for (const u of list) kinds[u.k] = (kinds[u.k] || 0) + 1; const calm = list.length && list.every(u => u.hold); let h = '';
    if (mode === 'build') h = `<p>${about()}</p><div class="bits tabs">${GROUPS.map((n, i) => `<button data-group="${i}" class="${i === group ? 'on' : ''}">${n}</button>`).join('')}${key('Tab')}</div><div class="bits">${tools().map(([q, n, c, k]) => `<button data-tool='${JSON.stringify(q)}' class="${same(tool, q) ? 'on' : ''} ${+c > my.gold ? 'poor' : ''}">${key(k)}${n}<small>${c}</small></button>`).join('')}</div>`;
    else if (tool) h = `<p>${about()}</p>`;
    else if (mode === 'train') {
      const q = g.spots.filter(p => p.o === me && p.q.length), n = q.reduce((a, p) => a + p.q.length, 0), to = my.rally, place = to && (to.i === undefined ? 'the flag' : r.spots[g.spots[to.i].k].name);
      h = `<p>${look4 && r.troops[look4] ? role(look4) : ''}</p><p>${n ? `Training ${n}. ` : ''}${to ? `New troops go to ${place}` : COARSE ? 'Tap the ground to choose where new troops go' : 'Right click the ground to choose where new troops go'}</p><div class="bits">${trainable().map((k, i) => { const no = S.why(g, me, { t: 'train', k }); return `<button data-train="${k}" class="${no ? 'poor' : ''}">${key(i < 9 ? i + 1 : '')}${r.troops[k].name}<small>${no && !/gold/.test(no) ? no : S.price.troop(g, me, k)}</small></button>`; }).join('')}${to ? '<button data-do="stay">Forget the flag</button>' : ''}</div>`;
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
    ['Press B, then click near you to build something that earns gold', 'Tap Build, then tap near you to build something that earns gold', () => g.pieces.some(p => p.s === me && S.rules(g, me).pieces[p.k] && S.rules(g, me).pieces[p.k].income)],
    ['Press T, then 1, to train more troops', 'Tap Train, then pick a troop', () => g.players[me].tally.trained > 0],
    ['Take more spots. Gold mines earn gold, and barracks train troops too', 'Take more spots. Gold mines earn gold, and barracks train troops too', () => g.spots.filter((p, i) => i > 1 && p.o === me).length > 3],
    ['Save up for the next age (N). It brings better troops', 'Save up for the next age, at the top. It brings better troops', () => g.players[me].age > 0 || g.players[me].aging > 0],
    ['Only heavy troops really hurt a headquarters. Gather them and attack together', 'Only heavy troops really hurt a headquarters. Gather them and attack together', () => g.spots[1 - me].hp < g.spots[1 - me].max * .95]
  ];
  let tip = 0; try { tip = +localStorage.getItem('ink-kingdoms-tip') || 0; } catch (e) { /* private window */ }
  const learnt = n => { tip = n; try { localStorage.setItem('ink-kingdoms-tip', n); } catch (e) { /* private window */ } };
  function tips() { while (TIPS[tip] && TIPS[tip][2]()) learnt(tip + 1); const t = TIPS[tip]; $('tip').hidden = !t || ended || !$('cards').hidden; if (t) text($('tipText'), t[COARSE ? 1 : 0]); }
  $('tipX').onclick = e => { e.target.blur(); learnt(TIPS.length); tips(); };
  const setMode = m => { mode = m; tool = null; boxing = false; if (m === 'build') { chosen.clear(); setTool(tools()[0][0]); } else if (m) { picked = pieceAt = -1; panel(); } bars(); };
  const choose = ids => { setMode(''); chosen.clear(); for (const id of ids) chosen.add(id); picked = pieceAt = -1; panel(); bars(); }, all = () => choose(g.units.filter(u => u.s === me).map(u => u.id));
  const openTab = n => { group = (n + GROUPS.length) % GROUPS.length; setTool(tools()[0][0]); };
  const DO = {
    build: () => setMode(mode === 'build' ? '' : 'build'), train: () => setMode(mode === 'train' ? '' : 'train'), all, none: () => chosen.clear(), back: () => { const a = army(); if (a.length && order({ t: 'move', u: a, i: me, run: true })) note('Falling back to your headquarters without fighting'); }, stay: () => order({ t: 'rally' }), age: () => order({ t: 'age' }),
    box: () => { const on = !boxing; setMode(''); boxing = on; }, hold: () => { const a = army(); if (a.length) order({ t: 'stance', u: a, hold: !a.every(id => unit(id).hold) }); },
    power: () => { const on = tool && tool.t === 'power', P = S.rules(g, me).power; if (!P) return; if (on) { setMode(''); return; } const my = g.players[me], no = my.cool > 0 ? 'Ready in ' + Math.ceil(my.cool) + 's' : my.age < P.age ? 'Needs ' + S.rules(g, me).ages[P.age].name : ''; if (no) note(no); else if (P.kind === 'rush') order({ t: 'power' }); else { setMode(''); setTool({ t: 'power' }); } }
  };
  const tapBar = e => {
    const b = e.target.closest('button'); if (!b || b.disabled || (e.type === 'click' && e.detail)) return; const d = b.dataset;
    if (d.tool) setTool(JSON.parse(d.tool)); else if (d.group) openTab(+d.group); else if (d.pick) order({ t: 'pick', n: +d.pick }); else if (d.train) { look4 = d.train; order({ t: 'train', k: d.train }); } else if (d.set) choose(alive(+d.set)); else if (d.kind) { for (const id of army()) if (unit(id).k !== d.kind) chosen.delete(id); } else if (d.do) DO[d.do](); bars();
  };
  for (const id of ['bar', 'cards', 'side']) { $(id).addEventListener('pointerdown', tapBar); $(id).addEventListener('click', tapBar); }
  $('bar').addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('[data-train]'); if (b && b.dataset.train !== look4) { look4 = b.dataset.train; bars(); } });
  // ---------- what just happened: spots won and lost, new ages, enemies in my base ----------
  let bannerT = 0; function banner(title, list) { const el = $('banner'), b = document.createElement('b'), p = document.createElement('p'); b.textContent = title; p.textContent = list.join(' · '); el.replaceChildren(b, p); el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(bannerT); bannerT = setTimeout(() => { el.hidden = true; }, 5200); }
  let old = null; function news() {
    const now = { o: g.spots.map(p => p.o), ages: g.players.map(p => p.age), hp: g.spots[me].hp, in: g.units.some(u => u.s !== me && seen.has(u.id) && S.inBase(g, me, u)), hit: old ? old.hit : 0 }, r = S.rules(g, me), t = performance.now();
    if (old) {
      if (now.hp < old.hp - 5 && t - old.hit > 12000) { now.hit = t; note('Your headquarters is under attack', 4000); } else if (now.in && !old.in && t - old.hit > 12000) { now.hit = t; note('Enemy troops in your base', 4000); }
      now.o.forEach((o, i) => { if (o === old.o[i]) return; const name = r.spots[g.spots[i].k].name; if (o === me) note(name + ' taken', 2500); else if (old.o[i] === me) note('You lost a ' + name.toLowerCase(), 4000); });
      if (now.ages[me] > old.ages[me]) banner(`${r.ages[now.ages[me]].name} age`, brings(now.ages[me])); if (now.ages[1 - me] > old.ages[1 - me]) note(`${solo ? 'Bot' : Net.rival} reached the ${S.rules(g, 1 - me).ages[now.ages[1 - me]].name} age`, 4000);
    } old = now;
  }
  // the square under the mouse, and the see-through block that shows whether something can go there
  const ray = new T.Raycaster(), flat = new T.Plane(new T.Vector3(0, 1, 0), 0), spotOn = new T.Vector3(), aim = (x, y) => ray.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam);
  const ground = (x, y) => { aim(x, y); const p = ray.ray.intersectPlane(flat, spotOn); return p && Math.abs(p.x) < S.W && Math.abs(p.z) < S.H ? S.at(p.x, p.z) : -1; };
  const ghost = new T.Mesh(BOX, new T.MeshBasicMaterial({ transparent: true, opacity: .45 })), mouse = { x: 0, y: 0, in: false }; ghost.visible = false; scene.add(ghost); const target = new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: .4 })); target.visible = false; scene.add(target);
  const YES = new T.Color(.7, 1.5, .7), NO = new T.Color(1.9, .5, .5);
  const tooFar = c => { const p = S.mid(c); return Math.hypot(p.x - you.x, p.z - you.z) > REACH; };
  function drawGhost() { ghost.visible = target.visible = false; if (!tool || !mouse.in || COARSE) return; const c = ground(mouse.x, mouse.y); if (c < 0) return; const p = S.mid(c); if (tool.t === 'power') { const r = S.rules(g, me).power.radius || 4; target.visible = true; target.position.set(p.x, .3, p.z); target.scale.set(r, 1, r); return; } const low = tool.t !== 'build' || !S.rules(g, me).pieces[tool.k].solid; ghost.visible = true; ghost.position.set(p.x, tool.t === 'build' ? .08 : low ? .3 : 1, p.z); ghost.scale.set(2.5, tool.t === 'build' ? .1 : low ? .6 : 2, 2.5); const no = tooFar(c) ? 'Too far away: walk closer' : S.why(g, me, Object.assign({ c }, tool)); ghost.material.color.set(no ? 0xe03020 : 0x30d050); if (tool.t === 'build') { const a = me ? -Math.PI / 2 : Math.PI / 2, P = S.rules(g, me).pieces[tool.k], far = P.range || (P.aura && P.aura.range); fx.model(pieceModel(me, tool.k, g.players[me].age, 0), { x: p.x, z: p.z, s: 1 }, { t: clock, n: 0, w: 0, st: 0, roll: 0, h: 9, a, open: 1, color: side(me), calm: true }, 2, no ? NO : YES); if (far) fx.line(p.x, p.z, far, 0xffffff); } if (no && performance.now() > noteT - 150 && !/Nothing of yours/.test(no)) note(no, 150); }      // it says why not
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
    requestAnimationFrame(frame); const now0 = performance.now(), dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; clock += dt; if (!g) { parade(dt); gl.render(scene, cam); return; }
    run(dt); walk(dt); hero.pose(you, dt); friend(now, dt); camera(dt); cam.updateMatrixWorld(); fx.begin(clock, dt, cam, you); fx.facing(cam); drawGround(dt); drawSpots(dt); drawTroops(Math.min(1, left / S.DT), dt); drawPieces(dt); drawPowers(dt); drawPips(dt); drawGhost(); fx.end(); shotAt.clear();
    if (!solo && now - sent > 66) { sent = now; Net.pose([you.x, you.y, you.z, you.r, you.v, you.w].map(v => Math.round(v * 100) / 100)); }
    if (now - slow > 150) { slow = now; hud(); panel(); }
    busy += (performance.now() - now0 - busy) * .05; gl.render(scene, cam);
  }
  let busy = 0; requestAnimationFrame(frame);
  setInterval(() => { if (!document.hidden || !g || solo) return; const now = performance.now(), dt = Math.min(2, (now - last) / 1000); last = now; run(dt); }, 250);   // another tab is open: keep the match going for the friend

  // ---------- start and end ----------
  function start(nations, seat, alone, rival) {
    mine = COLORS[look.color]; theirs = COLORS[rival.color]; if (theirs === mine) theirs = COLORS[look.color === 1 ? 0 : 1]; hero.wear(mine, look.hat); pal.wear(theirs, rival.hat);
    chosen.clear(); groups.clear(); boxing = false; mode = ''; group = 0; tool = old = null; sideDrawn = ''; pieceAt = -1; theirPaths = ''; barDrawn = cardsDrawn = ''; topsFor = ''; lately.clear(); for (const v of built.values()) scene.remove(v.o); built.clear(); fx.clear(); fallen.length = 0; ready = 0; shotAt.clear(); lastCool = [0, 0]; for (const m of ditches.values()) scene.remove(m); ditches.clear();
    g = S.create(nations); me = seat; solo = alone; left = 0; picked = -1; ended = false; heardPose = []; before = new Map(); keys.clear(); for (const v of spots) { v.o0 = -2; v.fall = 0; v.pop = 9; v.up = 1; v.o.visible = true; } troops.clear(); for (const m of BASE) m.visible = true;
    const d = seat ? -1 : 1; Object.assign(you, { x: g.spots[seat].x + d * 7.5, y: 0, z: 0, r: d * Math.PI / 2, v: 0, w: 0, up: 0 }); yaw = you.r; pitch = .35; Object.assign(eye, { x: you.x, y: 0, z: 0, yaw, pitch }); hero.o.visible = true; hero.name.write(myName(), css(mine)); pal.name.write(alone ? 'Bot' : Net.rival, css(theirs));
    cam.clearViewOffset(); for (const v of spots) v.o.visible = true; $('menu').hidden = true; $('end').hidden = true; $('banner').hidden = true; $('hud').hidden = false; spy(); hud(); panel();
  }
  function finish() { ended = true; if (!solo) Net.done(); spy(); text($('endText'), g.winner < 0 ? 'Draw' : g.winner === me ? 'You won' : 'You lost'); text($('endMore'), ''); tally(); $('againB').hidden = false; $('againB').disabled = false; $('end').hidden = false; }
  function tally() {                                  // both kingdoms side by side
    const o = 1 - me, a = g.players[me].tally, b = g.players[o].tally, age = s => S.rules(g, s).ages[g.players[s].age].name, rows = [['', myName(), solo ? 'Bot' : Net.rival], ['Age reached', age(me), age(o)], ['Gold earned', Math.round(a.earned), Math.round(b.earned)], ['Troops trained', a.trained, b.trained], ['Troops lost', a.lost, b.lost], ['Pieces built', a.built, b.built], ['Spots held', ...[me, o].map(s => g.spots.filter((p, i) => i > 1 && p.o === s).length)]];
    const m = Math.floor(g.n * S.DT / 60), el = $('tally'); el.replaceChildren(...rows.map(r => { const tr = document.createElement('tr'); for (const v of r) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } return tr; })); text($('endTime'), `The match took ${m} min ${Math.floor(g.n * S.DT % 60)} s`);
  }
  const bare = () => { for (const v of spots) v.o.visible = false; for (const m of [...BASE, ...lands, ring, chosenRing, ghost, target]) m.visible = false; for (const m of ditches.values()) scene.remove(m); ditches.clear(); fx.clear(); show = null; };
  function home(why) { Net.leave(); g = null; bare(); ended = false; hero.o.visible = pal.o.visible = false; $('hud').hidden = $('end').hidden = $('wait').hidden = true; $('menu').hidden = $('ways').hidden = false; text($('error'), why || ''); }
  $('againB').onclick = () => { if (solo) start(g.nations, me, true, botLook()); else { $('againB').disabled = true; text($('endMore'), 'Waiting for ' + Net.rival); Net.again(); } }; $('homeB').onclick = () => home('');

  // ---------- the menu ----------
  let nation = Object.keys(N.all)[0]; try { const n = localStorage.getItem('ink-kingdoms-nation'); if (N.all[n]) nation = n; } catch (e) { /* private window */ } const myName = () => Net.tidyName($('name').value || 'Player');
  function nations() {
    $('nations').replaceChildren(...Object.entries(N.all).map(([id, n]) => { const b = document.createElement('button'), add = (t, tag) => { const e = document.createElement(tag); e.textContent = t; b.append(e); }; b.className = id === nation ? 'on' : ''; b.setAttribute('aria-pressed', id === nation); add(n.flag + ' ' + n.name, 'b'); add(n.style, 'small'); b.onclick = () => { nation = id; try { localStorage.setItem('ink-kingdoms-nation', id); } catch (e) { /* private window */ } nations(); }; return b; }));
    const n = N.all[nation], el = $('about'), line = (t, tag = 'li') => { const e = document.createElement(tag); e.textContent = t; return e; }, no = N.without(nation), r = [0, 1, 2].map(a => N.rules(nation, a)); el.replaceChildren(...[...n.ways, ...n.perks.map(p => p.name + ': ' + p.text), 'Power: ' + n.power.name + '. ' + n.power.text, 'Only here: ' + N.own(nation).join(', '), ...(no.length ? ['Does not have: ' + no.join(', ')] : []), 'Ages: ' + r[0].ages.map(a => a.name).join(', ')].map(t => line(t))); show = null;
  }
  // behind the menu: the chosen country, one age after the other
  let show = null; function parade(dt) {
    if (!show) show = { t: 0, age: 0, at: 0 }; show.t += dt; const age = Math.floor(show.t / 5) % 3, n = nation, c = COLORS[look.color], hop = show.t % 5; if (age !== show.age) { show.age = age; newLook(0, 0, 7, c, true); } const r = N.rules(n, age), wide = innerWidth > 900, a = clock * .12;
    cam.position.set(Math.sin(a) * 24, 10, Math.cos(a) * 24); cam.lookAt(0, 3.5, 0); if (wide) cam.setViewOffset(innerWidth, innerHeight, -innerWidth * .2, 0, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); fx.begin(clock, dt, cam, { x: 0, z: 0 }); fx.facing(cam); drawLand(dt); const st = { t: clock, n: 1, w: 0, st: 0, roll: 0, h: 9, a: a, open: 1, color: c, live: true };
    const m = lookup(['s', 'hq', n, age, c].join(), () => M.spot('hq', n, age, c)); fx.model(m, { x: 0, z: 0, s: 1, sy: grownIn(hop) }, st); fx.flag(...m.flag, 1.9, c, 1); const list = Object.keys(r.troops).filter(k => r.troops[k].age <= age && !r.troops[k].free).slice(-8), shop = Object.keys(r.pieces).filter(k => r.pieces[k].age === age && r.pieces[k].solid && !r.pieces[k].gate).slice(-9);
    shop.forEach((k, i) => { const b = i / shop.length * 6.283; fx.model(lookup(['p', n, k, age, c, 0].join(), () => M.piece(n, k, r.pieces[k], age, c, 0)), { x: Math.cos(b) * 9.5, z: Math.sin(b) * 9.5, ry: -b + Math.PI / 2, s: 1, sy: grownIn(hop) }, { ...st, n: i, a: 0 }); });
    list.forEach((k, i) => { const b = -clock * .22 + i / list.length * 6.283, t = lookup(['t', n, k, age, c, r.troops[k].size].join(), () => M.troop(n, k, r.troops[k].as || k, age, c, .62 + r.troops[k].size * .32)), x = Math.cos(b) * 14, z = Math.sin(b) * 14; fx.shade(x, z, t.s * .8); fx.model(t, { x, y: t.y, z, ry: -b + Math.PI, s: 1 }, { ...st, n: i, w: .7, st: clock * 7 + i, roll: clock * 3, h: (clock * .7 + i * .37) % 3, a: 0 }); }); fx.end();
  }
  // how my kingdom looks: kept in the browser, and sent to the friend
  const lookIn = o => ({ color: o && Number.isInteger(o.color) && COLORS[o.color] ? o.color : 0, hat: o && Number.isInteger(o.hat) && HATS[o.hat] ? o.hat : 0, bot: o && [0, 1, 2].includes(o.bot) ? o.bot : 0 }), botLook = () => ({ color: Math.floor(Math.random() * COLORS.length), hat: Math.floor(Math.random() * HATS.length) });
  let look = lookIn(null); nations(); try { look = lookIn(JSON.parse(localStorage.getItem('ink-kingdoms-look'))); } catch (e) { /* private window */ }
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
  bare();
})();
