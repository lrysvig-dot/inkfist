/* Drawing, controls and menus. What things look like is in models.js, places.js, machines.js and people.js, how they move in fx.js and cast.js, the land in world.js.
   The match itself is `g` (sim.js). Nothing here changes it except through order(). */
(function () {
  'use strict';
  const T = window.THREE, S = window.Sim, N = window.Nations, Net = window.Net, Sound = window.Sound, $ = id => document.getElementById(id);
  const COLORS = [0x2f6fe0, 0xd8362c, 0x2f9a4a, 0xe07a1c, 0x8a48c8, 0x16959c], HATS = ['My country\'s', 'Crown', 'Top hat', 'Helmet', 'Cowboy'], HAT = ['', 'crown', 'tophat', 'm1', 'cowboy'], NOBODY = 0x9aa3ad, REACH = 32, EDGE = [S.W + 3, S.H + 3];
  const side = s => s < 0 ? NOBODY : s === me ? mine : theirs, css = c => '#' + new T.Color(c).multiplyScalar(.8).getHexString(), text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  let mine = COLORS[0], theirs = COLORS[1];                          // the two kingdoms' colours
  let g = null, me = 0, solo = false, left = 0, picked = -1, seen = new Set(), ended = false;      // left: time not simulated yet

  // ---------- the scene ----------
  const canvas = $('view'), gl = new T.WebGLRenderer({ canvas, antialias: false /* the lens does that */, stencil: true /* only used when the lens can't be */, alpha: false, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, .2, 1500);
  gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02;
  const fog = window.Fog(), lens = window.Lens(gl, fog), world = window.World(scene, gl, Object.assign({ blank: fog.blank }, fog.uniforms)), BOX = new T.BoxGeometry(1, 1, 1), mark = o => new T.MeshBasicMaterial(Object.assign({ toneMapped: false, depthWrite: false, transparent: true }, o));      // mark: for rings and circles on the ground
  lens.land(world, world.air);
  function size() { const w = innerWidth, h = innerHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

  function sign(w) {                                  // a line of text that always faces you
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthFunc: T.AlwaysDepth, depthWrite: true, alphaTest: .25, toneMapped: false, fog: false })); s.scale.set(w, w * 96 / 512, 1); let was = '';
    s.write = (say, color) => { if (was === say + color) return; was = say + color; const x = c.getContext('2d'); x.clearRect(0, 0, 512, 96); x.font = '600 50px system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = '#fff'; x.fillStyle = color; x.strokeText(say, 256, 66, 500); x.fillText(say, 256, 66, 500); t.needsUpdate = true; };
    s.gone = () => { t.dispose(); s.material.dispose(); }; return s;
  }

  // ---------- the land, and what everything looks like ----------
  const fx = window.FX(scene), cast = window.Cast(scene, fx), photos = window.Portraits(gl), M = window.Models, looks3 = new Map(), lookup = (k, make) => { let m = looks3.get(k); if (!m) looks3.set(k, m = make()); m.used = clock; return m; }; let clock = 0;      // clock: seconds, for everything that moves
  setInterval(() => { for (const [k, m] of looks3) if (clock - m.used > 15) looks3.delete(k); cast.tidy(); }, 5000);
  const pieceModel = (s, k, age, lv, mask = 0) => lookup(['p', g.nations[s], k, age, side(s), lv, mask].join(), () => M.piece(g.nations[s], k, k === 'bridge' ? {} : N.rules(g.nations[s], age).pieces[k] || {}, age, side(s), lv, mask)), spotModel = (k, o, age, lv = 0) => lookup(['s', k, o < 0 ? '' : g.nations[o], age, side(o), lv].join(), () => M.spot(k, o < 0 ? '' : g.nations[o], age, side(o), lv));
  const GROVE = S.FORESTS.map(([x, z], f) => Array.from({ length: 16 }, (_, i) => ({ x: x + (i % 4) * 2.5 - 3.75 + Math.sin(i * 7 + f) * .7, z: z + (i >> 2) * 2.5 - 3.75 + Math.cos(i * 5 + f) * .7, h: 1.05 + (i * 7 % 5) * .13, k: (i * 5 + f * 2) % world.TREES.length })));
  const DITCH = (() => { const m = new window.Maker().of('dirt').box(0x3a2b1c, 0, .012, 0, 1.5, .03, 2.5, 0, 0, 0, 0); for (const s of [-1, 1]) { m.taper(0x6d543a, s * .98, 0, 0, .75, .36, 2.5, 0, 0, 0, .55).of('plank'); for (let i = 0; i < 4; i++) m.box(0x7a5c3a, s * .68, 0, i * .62 - .93, .05, .3, .5, 0, 0, s * .1); m.of('cloth').ball(0xa08c64, s * 1.0, .3, -.5, .5, .24, .62).ball(0x94805a, s * 1.02, .3, .35, .5, .24, .62).of('dirt'); } return m.done(); })();
  const DUSTY = new Set(); function drawGround(dt) {
    g.fire.forEach((f, i) => GROVE[i].forEach((q, n) => {
      if (!fx.sees(q.x, 2.5, q.z, 4)) return; if (fog.blank(q.x, q.z, 5)) return; if (f === 0) { fx.shape(world.STUMP, q.x, 0, q.z, n, 1); if (n % 5 === 0 && Math.random() < dt * .5) fx.bit(q.x, .4, q.z, { c: 0x6a6662, v: .1, up: .8, life: 2.5, s: .2, to: .9, thin: .35 }); return; }
      const left = f > 0 ? f / S.rules(g, 0).tools.burn.time : 1, a = Math.sin(clock * 1.1 + n + i) * .018; fx.shape(f > 0 && left < .6 ? world.BURNT : world.TREES[q.k], q.x, 0, q.z, n + a, q.h, q.h * (1 + a * .4), undefined, hides(q.x, q.z, 2.3, 7)); if (f > 0) { if (Math.random() < dt * 14) fx.bit(q.x + Math.random() * 1.6 - .8, .6 + Math.random() * 3.4, q.z + Math.random() * 1.6 - .8, { c: Math.random() < .5 ? 0xffa030 : 0xff5a1c, v: .5, up: 3, life: .7, s: 1.1, hot: true }); if (Math.random() < dt * 3) fx.bit(q.x, 3.5, q.z, { c: 0x34312f, v: .5, vx: .6, up: 2.8, life: 3.2, s: .7, to: 2.6, thin: .7 }); }
    }));
    for (const c of g.trench) { const p = S.mid(c); if (!DUSTY.has(c)) { DUSTY.add(c); if (ready) fx.dust(p.x, p.z, 10, 1.5, 0x8a6a44); } const near = g.trench.includes(c + S.COLS) || g.trench.includes(c - S.COLS) || !(g.trench.includes(c + 1) || g.trench.includes(c - 1)); fx.shape(DITCH, p.x, 0, p.z, near ? 0 : Math.PI / 2, 1); }
  }

  // ---------- spots ----------
  const TALL = { hq: 12.5, tower: 12.5, gold: 8, barracks: 7.5, forge: 7.5, nest: 7.5 };
  const spots = S.MAP.map(([k, x, z], i) => {
    const o = new T.Group(), disc = new T.Mesh(new T.CircleGeometry(S.NEAR, 48).rotateX(-Math.PI / 2), mark({ color: NOBODY, opacity: .1 })); o.position.set(x, 0, z); scene.add(o); disc.position.y = .06; o.add(disc);
    const name = sign(12), hit = new T.Mesh(new T.CylinderGeometry(5.5, 5.5, k === 'hq' ? 12 : 7)); name.spot = i; name.position.y = TALL[k]; hit.position.y = k === 'hq' ? 6 : 3.5; hit.visible = false; hit.spot = i; o.add(name, hit);
    return { o, disc, name, hit, o0: -2, age: 0, pop: 9, up: 1, coin: i * .7, state: { t: 0, n: i * 1.3, w: 0, st: 0, roll: 0, h: 9, a: 0, open: 0 } };
  });
  // leaves between the camera and my character turn thin. Buildings stay solid: he shows through them as an outline
  function hides(px0, pz0, wide, tall) { const x = you.x - cam.position.x, z = you.z - cam.position.z, l = x * x + z * z, px = px0 - cam.position.x, pz = pz0 - cam.position.z, k = l ? Math.max(0, Math.min(1, (px * x + pz * z) / l)) : 0, at = cam.position.y + (you.y + 2 - cam.position.y) * k; return at < tall + 1 && Math.hypot(px - x * k, pz - z * k) < wide && Math.hypot(px0 - you.x, pz0 - you.z) > 1.6 && px * x + pz * z < l; }
  const solidSpots = names => spots.flatMap(v => names && v.name.visible ? [v.hit, v.name] : [v.hit]);
  const flag = new T.Group(); flag.visible = false; scene.add(flag);      // where new troops go
  const ring = new T.Mesh(new T.RingGeometry(S.NEAR, S.NEAR + .22, 64).rotateX(-Math.PI / 2), mark({ color: 0xffffff })); ring.position.y = .2; scene.add(ring);
  const ease = (v, to, k) => v + (to - v) * Math.min(1, k), grownIn = t => t > .6 ? 1 : 1 + Math.sin(t / .6 * Math.PI) * .16;      // a small hop when something changes
  const party = (x, y, z, c, n = 26) => { for (let i = 0; i < n; i++) fx.bit(x, y, z, { c: [c, 0xffd54a, 0xffffff][i % 3], v: 5, up: 8, g: 11, life: 1.5, s: .28, k: 'cube', spin: 8 }); };
  function drawSpots(dt) {
    fog.spots.forEach((p, i) => {
      const v = spots[i], r = S.rules(g, p.o < 0 ? me : p.o), age = p.o < 0 ? 0 : fog.age(p, g.players[p.o].age), hq = p.k === 'hq', away = Math.hypot(p.x - cam.position.x, p.z - cam.position.z), q = v.state, c = side(p.o), far = Math.hypot(p.x - g.spots[p.o < 0 ? i : p.o].x, p.z); v.disc.material.color.set(c); v.pop += dt; q.h += dt; q.t = clock; q.live = p.o >= 0; q.color = c; q.calm = p.o < 0;
      if (v.o0 !== p.o) { if (v.o0 !== -2) { v.pop = 0; v.up = 0; party(p.x, 2, p.z, c); fx.wave(p.x, p.z, S.NEAR + 2, c, .8); if (p.o === me) Sound.fanfare('take'); else Sound.at('done', p.x, p.z); } v.o0 = p.o; v.age = age; v.wait = 0; v.lv = p.lv; v.fort = p.fort; }
      if (v.lv !== p.lv || v.fort !== p.fort) { if (p.lv > v.lv || p.fort > v.fort) { v.pop = p.lv > v.lv ? 0 : v.pop; party(p.x, 3, p.z, c, 30); Sound.at('done', p.x, p.z, 1.3); fx.wave(p.x, p.z, S.NEAR, 0xffd54a, .7); fx.dust(p.x, p.z, 16, 4); } v.lv = p.lv; v.fort = p.fort; }
      if (v.age !== age) { v.wait = (v.wait || 0) + dt; if (v.wait > far / 45) { v.age = age; v.wait = 0; v.pop = 0; newLook(p.x, p.z, hq ? 6 : 4, c, hq); } }      // a new age spreads out from the headquarters
      const m = spotModel(p.k, p.o, v.age, p.lv), gone = hq && p.hp <= 0; if (gone) { if (!v.fall) Sound.at('collapse', p.x, p.z); v.fall = (v.fall || 0) + dt; if (v.fall < 9) Sound.bed('fire', p.x, p.z, 1, 30); } else v.fall = 0; if (v.fall > 0 && v.fall < 3 && Math.random() < dt * 9) fx.boom(p.x + Math.random() * 7 - 3.5, Math.random() * 5, p.z + Math.random() * 7 - 3.5, 1.5 + Math.random() * 2);
      const k = v.fall ? 1 : grownIn(v.pop), sunk = v.fall ? Math.min(1, v.fall / 3) * Math.min(1, v.fall / 3) * (m.h + 2) : 0, turnQ = (p.x < 0 ? -1 : p.x > 0 ? 1 : 0) * Math.PI / 2 * (hq ? -1 : 1);      // spots face the nearer kingdom, and each headquarters faces the other
      v.dark = !hq && fog.blank(p.x, p.z, 9); v.o.visible = !v.dark; if (v.dark) return;      // never seen: under the dark mist
      const w = { x: p.x, y: -sunk, z: p.z, ry: turnQ, s: 1, sy: k, roll: v.fall ? Math.sin(v.fall * 30) * .02 + Math.min(.16, v.fall * .05) : 0 }; if (sunk < m.h + 1.9) fx.model(m, w, q); if (v.fall > .5) { if (!v.ruin) v.ruin = ruin(g.nations[p.o], v.age); fx.shape(v.ruin, p.x, Math.min(0, v.fall * 1.1 - 3.2), p.z, turnQ, 1); if (v.fall < 4 && Math.random() < dt * 20) fx.dust(p.x + Math.random() * 8 - 4, p.z + Math.random() * 8 - 4, 4, 3.4); if (Math.random() < dt * 7) fx.bit(p.x + Math.random() * 6 - 3, 1, p.z + Math.random() * 6 - 3, { c: 0xff7a24, v: .3, up: 1.9, life: .7, s: .7, hot: true }); if (Math.random() < dt * 5) fx.bit(p.x + Math.random() * 5 - 2.5, 1.6, p.z + Math.random() * 5 - 2.5, { c: 0x3b3836, v: .4, up: 2.4, life: 3, s: .6, to: 2.4, thin: .6 }); } cast.folk(v, m, w, { nation: g.nations[p.o], age: v.age, color: c, mine: p.o === me, q, hide: p.o < 0 || gone }, dt); fx.line(p.x, p.z, S.NEAR, c, p.o < 0 ? .05 : .09);
      v.up = ease(v.up, 1, dt * 2.2); const f = m.flag, sx = Math.cos(turnQ), sz = Math.sin(turnQ); if (f && !gone) fx.flag(p.x + f[0] * sx + f[2] * sz, .9 + (f[1] - .9) * v.up, p.z - f[0] * sz + f[2] * sx, hq ? 1.9 : 1.5, c, i);
      if (p.cap > 0) { const n = 20, lit = p.cap / 100 * n, b = side(p.by); for (let j = 0; j < lit; j++) { const a = j / n * 6.283 - 1.57, up = Math.min(1, (lit - j) * 1.5), x = p.x + Math.cos(a) * (S.NEAR + .2), z = p.z + Math.sin(a) * (S.NEAR + .2); fx.shape(STAKE, x, 0, z, 0, 1, up); fx.shape(PENNANT, x, (up - 1) * 1.1, z, .5 + Math.sin(clock * 5 + j) * .22, 1, 1, tinge.set(b)); } if (Math.random() < dt * 4) { const a = Math.random() * 6.283; fx.bit(p.x + Math.cos(a) * 3, .4, p.z + Math.sin(a) * 3, { c: b, up: 3, life: .9, s: .22, k: 'cube', spin: 5 }); } }
      const near = Math.hypot(p.x - you.x, p.z - you.z) < 70; if (near && p.k === 'gold' && p.o >= 0 && (v.coin -= dt) < 0) { v.coin = 2.4 / (1 + p.lv); fx.bit(p.x + Math.sin(turnQ) * 2.6, 1.4, p.z + Math.cos(turnQ) * 2.6, { k: 'coin', up: 3.2, g: 2.4, life: 1.5, s: .75, spin: 5 }); }
      if (near && p.k === 'nest' && p.o >= 0 && Math.random() < dt * 3) fx.bit(p.x + Math.random() * 3 - 1.5, 2.4, p.z + Math.random() * 3 - 1.5, { c: c, up: 1.6, life: 1.2, s: .2 }); if (p.q.length && near && Math.random() < dt * 5) fx.bit(p.x + Math.random() * 4 - 2, .3, p.z + 2 + Math.random(), { c: 0xffe9a0, up: 1.8, life: .7, s: .14 });
      if (p.max && p.hp < p.max * .7) { const bad = 1 - p.hp / p.max; if (Math.random() < dt * 6 * bad) fx.bit(p.x + Math.random() * 5 - 2.5, 3 + Math.random() * 3, p.z + Math.random() * 5 - 2.5, { c: 0x4a4846, v: .4, up: 2.4, life: 2.4, s: .5, to: 1.9 }); if (bad > .5 && Math.random() < dt * 12 * bad) fx.bit(p.x + Math.random() * 5 - 2.5, 2 + Math.random() * 3, p.z + Math.random() * 5 - 2.5, { c: Math.random() < .5 ? 0xff9a30 : 0xff5a24, v: .4, up: 2.4, life: .6, s: .8 }); }
      if (p.o >= 0 && away < 190) { const own = r.spots[p.k].guns || 0, n = own || p.fort; if (v.guards) for (const G of v.guards.splice(n)) cast.gone(G); for (let j = 0; j < n; j++) { const a = hq ? j * 2.094 + .5 : turnQ + Math.PI / 2 + [0, 2.25, -2.25][j], R = hq ? 5 : 5.7, gx = p.x + Math.cos(a) * R, gz = p.z + Math.sin(a) * R; fx.model(pieceModel(p.o, 'turret', v.age, 0), { x: gx, z: gz, s: .78, ry: 0 }, { t: clock, n: j, w: 0, st: 0, roll: 0, h: q.h, a: q.a, open: 0, color: c }); { const T = pieceModel(p.o, 'turret', v.age, 0), G = v.guards || (v.guards = []); cast.folk(G[j] || (G[j] = {}), T, { x: gx, z: gz, s: .78, ry: 0 }, { nation: g.nations[p.o], age: v.age, color: c, mine: p.o === me, q: { h: q.h, a: q.a } }, dt); } if (!hq) for (const e of [-1, 1]) for (let b = 1; b < 1 + Math.min(2, p.fort); b++) { const o = a + e * (b * .3 + .04), X = p.x + Math.cos(o) * (R + .9), Z = p.z + Math.sin(o) * (R + .9); fx.model(pieceModel(p.o, p.fort > 2 ? 'steel' : 'wall', v.age, 0, 12), { x: X, z: Z, s: .78, ry: -o }, q, false); } } }
      if (p.job && p.o >= 0) { const k = 1 - p.work / p.all; fx.bar(p.x, Math.min(m.h, 7) + 1.6, p.z, Math.max(.03, k), 3, 0xffc53a); if (Math.random() < dt * 3) fx.dust(p.x + Math.random() * 8 - 4, p.z + Math.random() * 8 - 4, 2, 1); }
      v.name.write(r.spots[p.k].name + (p.max ? ' ' + Math.ceil(p.hp / p.max * 100) + '%' : '') + (p.cap > 0 ? ' · taking ' + Math.floor(p.cap) + '%' : ''), p.o < 0 ? '#3c4550' : css(c));
    });
    spots.forEach((v, i) => { const d = cam.position.distanceTo(v.o.position), far = Math.max(.2, d / 75); v.name.visible = g.spots[i].o === me || Math.hypot(you.x - v.o.position.x, you.z - v.o.position.z) < 14; v.name.material.opacity = Math.max(.35, Math.min(1, 1.5 - d / 110)); v.name.scale.set(12 * far, 2.25 * far, 1); });   // only my own spots and the one I stand next to
    BASE.forEach((m, i) => { const b = S.baseOf(g, i); m.position.set(b.x, .025, 0); m.scale.set(b.r, 1, b.r); m.material.color.set(side(i)); m.edge.material.color.set(side(i)); });
    lands.forEach((m, i) => { m.visible = i > 1 && !!tool && tool.t === 'build' && g.spots[i].o === me; if (m.visible) { const b = S.rules(g, me).land; m.scale.set(b, 1, b); } });
    const to = g.players[me].rally, p = to && (to.i === undefined ? S.mid(to.c) : g.spots[to.i]); flag.visible = !!to && (mode === 'train' || picked === me); if (flag.visible) { fx.post(p.x, 3, p.z, .2, 6, 0xffffff); fx.flag(p.x, 5.9, p.z, 2, 0xffd54a, 1); fx.ring(p.x, p.z, 1.6 + Math.sin(clock * 4) * .3, 0xffd54a); }
    ring.visible = picked >= 0; if (picked >= 0) { ring.position.set(g.spots[picked].x, .2, g.spots[picked].z); ring.scale.setScalar(1 + Math.sin(clock * 4) * .02); }
  }
  function newLook(x, z, r, c, big) { fx.dust(x, z, big ? 30 : 7, r * .6, 0xe8e0cc); fx.wave(x, z, r * 1.4, 0xffe9a0, .7); fx.many(big ? 40 : 7, x, 1, z, { c: 0xffd54a, v: r * .8, up: big ? 9 : 4, g: 6, life: 1.1, s: .22 }); if (big) { party(x, 6, z, c, 50); fx.wave(x, z, 46, 0xffe9a0, 1.1); } }

  // ---------- what players have built ----------
  const BASE = [0, 1].map(i => { const m = new T.Mesh(new T.CircleGeometry(1, 96).rotateX(-Math.PI / 2), mark({ opacity: .045 })), e = new T.Mesh(new T.RingGeometry(.994, 1, 128).rotateX(-Math.PI / 2), mark({ opacity: .75 })); e.position.y = .02; m.add(e); m.edge = e; scene.add(m); return m; });      // each base is tinted in its owner's colour
  const LAND = new T.RingGeometry(.985, 1, 64).rotateX(-Math.PI / 2), landMat = mark({ color: 0xffffff, opacity: .7 }), lands = S.MAP.map(([, x, z]) => { const m = new T.Mesh(LAND, landMat); m.position.set(x, .15, z); m.visible = false; scene.add(m); return m; });
  // small flags that go up one by one round a spot that is being taken
  const STAKE = new window.Maker().of('log').tube(0x7a5a36, 0, 0, 0, .09, 1.5, .09).done(), PENNANT = new window.Maker().of('cloth').box(0xffffff, .3, 1.02, 0, .56, .4, .035).done();
  const tinge = new T.Color();
  // what is left of a fallen headquarters: broken walls and beams in a heap of stone, in the colours of the building
  function ruin(nation, age) {
    let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647, o = new window.Maker(), C = { usa: [[0x7a5a3a, 0x8a8479, 0x5e442c], [0x9c5a44, 0x8a4a38, 0xb8b0a2], [0xe2ded4, 0xcfcabd, 0xb4aea2]], england: [[0x8f8a80, 0x7b766d, 0xa39d92], [0x9a5a46, 0x86806f, 0xb3a68e], [0xb9b2a2, 0xa29b8c, 0x8b8578]], japan: [[0x5a4030, 0x8d877d, 0x6f2f28], [0xd6cfc0, 0x6b3a30, 0x8d877d], [0xc9c6bf, 0x8f3a30, 0x98948c]], mongolia: [[0xd8cdb4, 0x8a6a46, 0xb9ab8e], [0xd8cdb4, 0x93604a, 0xa39a86], [0xcfc4a8, 0x8a8478, 0x9b7a52]] }[nation][age], pick = () => C[Math.floor(r() * C.length)];
    o.of('stone'); for (let i = 0; i < 95; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 4.7, s = .35 + r() * .75, h = Math.max(0, 1.7 - d * .36) * r(); o.box(pick(), Math.cos(a) * d, h - .12, Math.sin(a) * d, s * 1.3, s * .8, s, r() * 1.2 - .6, r() * 6, r() * 1.2 - .6); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r() * .3, d = 3.5 + r() * .7, h = 1 + r() * 2.4, c = pick(); for (let j = 0; j < 4; j++) { const e = (j - 1.5) * .46, tall = h * (.55 + r() * .6); o.box(c, Math.cos(a) * d - Math.sin(a) * e, 0, Math.sin(a) * d + Math.cos(a) * e, .5, tall, .47, 0, -a, 0); } }
    o.of('log'); for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = r() * 3.4; o.box(i % 3 ? 0x2e2723 : 0x54402c, Math.cos(a) * d, .2 + r() * .5, Math.sin(a) * d, .2, 2 + r() * 2, .2, .7 + r() * .7, r() * 6.283, 0); }
    return o.done();
  }
  const SCAFFOLD = (() => { const m = new window.Maker().of('log'); for (const a of [-1.18, 1.18]) for (const b of [-1.18, 1.18]) m.tube(0x9a7648, a, 0, b, .11, 2.7, .11); for (const y of [.85, 1.75, 2.55]) for (const e of [-1.18, 1.18]) m.tube(0xa9854f, 0, y - 1.35, e, .07, 2.7, .07, 0, 0, Math.PI / 2).tube(0xa9854f, e, y - 1.27, 0, .07, 2.7, .07, Math.PI / 2); m.of('plank').box(0xc0995c, 0, .88, 1.32, 2.5, .05, .42).box(0xc0995c, 1.32, 1.78, 0, .42, .05, 2.5).of('log').tube(0xa9854f, 0, -.02, 1.24, .06, 2.8, .06, 0, 0, -.98).tube(0xa9854f, -1.24, .9, 0, .06, 2.7, .06, 1.1); return m.done(); })();
  const J = window.Joins, WALLS = J.WALLS, kindOf = (s, k) => k === 'bridge' ? null : S.rules(g, s).pieces[k]; let joins = null, joinsFor = null;      // which walls stand next to each other
  const joined = () => { const all = fog.pieces; if (joinsFor !== all || joins.n !== all.length) { joinsFor = all; joins = J.make(all, kindOf); joins.n = all.length; } return joins; };
  const stubs = (s, k, age, b, line) => lookup(['j', g.nations[s], k, age, side(s), b, line].join(), () => M.stub(g.nations[s], k, age, side(s), b, line ? b : 0, .85));
  /* how a piece stands among its neighbours: m: its model, ry: its turn, arms: the pieces of wall that close the gap to the walls next to it */
  function stands(s, k, c, turn, age, lv, all) {
    const mask = all.mask(c, s, k), ry = facing({ s, k }) + (turn || 0) * Math.PI / 2; if (k === 'gate') { const q = J.gate(mask, turn); return { m: pieceModel(s, k, age, lv), ry: q.ry, arms: arms(q.line > 15 ? mask & q.line : 0, true) }; }
    return WALLS.has(k) ? { m: pieceModel(s, k, age, lv, mask), ry: 0, arms: [] } : { m: pieceModel(s, k, age, lv), ry, arms: arms(mask, false) };
    function arms(m, line) { const out = []; if (m) { const w = all.kind(c, s, m); for (let b = 1; b < 256; b *= 2) if (m & b) out.push(stubs(s, w, age, b, line)); } return out; }
  }
  const built = new Map(); let shotAt = new Map(), ready = 0;        // shotAt: which pieces and spots just fired, and where at
  function drawPieces(dt) {
    const live = new Set();
    for (const p of fog.pieces) {
      const P = p.k === 'bridge' ? {} : S.rules(g, p.s).pieces[p.k]; if (!P || (P.hides && p.s !== me && !ended)) continue; live.add(p.id); let v = built.get(p.id); const age = fog.age(p, g.players[p.s].age), found = p.s !== me && !(p.t > 0);      // found: it stood there before I came
      if (!v) { const hit = new T.Mesh(BOX); hit.visible = false; v = { o: hit, lv: p.lv, age, grow: found ? 1 : .02, pop: 9, wait: 0, x: p.x, z: p.z, s: p.s, k: p.k, was: p.hp, state: { t: 0, n: p.id % 17 * .7, w: 0, st: 0, roll: 0, h: 9, a: p.s ? -Math.PI / 2 : Math.PI / 2, aim: p.s ? -Math.PI / 2 : Math.PI / 2, open: 0 } }; hit.position.set(p.x, 1, p.z); scene.add(hit); built.set(p.id, v); if (ready && !found) { fx.dust(p.x, p.z, 7); Sound.at('place', p.x, p.z); } }
      if (v.lv !== p.lv) { v.lv = p.lv; v.pop = 0; Sound.at('done', p.x, p.z); fx.many(14, p.x, .5, p.z, { c: 0xffd54a, v: 2.5, up: 5, g: 6, life: .9, s: .2 }); fx.wave(p.x, p.z, 2.6, 0xffd54a); }
      if (v.age !== age) { v.wait += dt; if (v.wait > Math.hypot(p.x - g.spots[p.s].x, p.z) / 45) { v.age = age; v.wait = 0; v.pop = 0; newLook(p.x, p.z, 1.8, side(p.s)); } }
      const near = joined(); if (v.near !== near || v.look !== v.age * 100 + p.lv * 10 + p.r) { v.near = near; v.look = v.age * 100 + p.lv * 10 + p.r; v.st = stands(p.s, p.k, p.c, p.r, v.age, p.lv, near); } const st = v.st, m = st.m, full = p.t > 0 ? Math.max(.12, 1 - p.t / p.all) : p.out > 0 ? Math.max(.12, p.out / p.all) : 1, q = v.state; v.grow = ease(v.grow, full, dt * 5); v.pop += dt; q.t = clock; q.h += dt; q.color = side(p.s); q.calm = p.t > 0; v.m = m; v.seen = p.hp;
      if (v.tall !== m.h) { v.tall = m.h; v.o.scale.set(2.5, m.h, 2.5); v.o.position.y = m.h / 2; }
      const f = shotAt.get(p.id); if (f) { q.aim = Math.atan2(f.tx - p.x, f.tz - p.z); q.h = 0; } else if (q.h > 5) q.aim += Math.sin(clock * .6 + q.n) * dt * .25; q.a += Math.atan2(Math.sin(q.aim - q.a), Math.cos(q.aim - q.a)) * Math.min(1, dt * 14); if (q.a > 7 || q.a < -7) { const n = Math.round(q.a / 6.283) * 6.2832; q.a -= n; q.aim -= n; }
      if (P.gate || P.uses) { const open = g.units.some(u => (P.gate ? u.s === p.s : u.s !== p.s) && Math.abs(u.x - p.x) < (P.gate ? 4 : 1.6) && Math.abs(u.z - p.z) < (P.gate ? 4 : 1.6)) ? 1 : 0; q.open = ease(q.open, open, dt * (P.gate ? 6 : 14)); }
      const hurt = p.hp < v.was - 1; if (hurt) v.shook = .25; v.was = p.hp; v.shook = Math.max(0, (v.shook || 0) - dt);
      const w3 = { x: p.x + (v.shook ? Math.sin(clock * 70) * .05 : 0), z: p.z, ry: p.k === 'bridge' ? 0 : turned(v, st.ry, dt), sy: v.grow * grownIn(v.pop), s: 1 }; q.a -= w3.ry; fx.model(m, w3, q); if (st.arms.length) { const w4 = { x: w3.x, z: w3.z, ry: 0, sy: w3.sy, s: 1 }; for (const a of st.arms) fx.model(a, w4, q); } q.a += w3.ry; if (m.people) cast.folk(v, m, w3, { nation: g.nations[p.s], age: v.age, color: side(p.s), mine: p.s === me, q, hide: p.t > 0 }, dt);
      if (p.t > 0 || p.up > 0 || p.out > 0) { if (!WALLS.has(p.k) || p.up > 0) fx.shape(SCAFFOLD, p.x, 0, p.z, 0, 1, Math.max(1, Math.min(1.5, m.h / 2.6))); if (p.s === me) fx.bar(p.x, Math.max(2.6, m.h * v.grow) + .6, p.z, Math.max(.03, 1 - (p.t || p.up || p.out) / p.all), 1.9, p.out > 0 ? 0xe86a4a : 0xffc53a); v.busy = true; } else if (v.busy) { v.busy = false; v.pop = 0; fx.dust(p.x, p.z, 12, 1.8); Sound.at('done', p.x, p.z); }
      if (p.hp < p.max - .5 && !(p.t > 0)) { fx.bar(p.x, m.h + .7, p.z, p.hp / p.max, 2); if (p.hp < p.max * .5 && Math.random() < dt * 2.5) fx.bit(p.x + Math.random() - .5, m.h * .6, p.z + Math.random() - .5, { c: 0x59585a, v: .3, up: 1.8, life: 1.5, s: .3, to: .9 }); }
      if (P.income && p.t <= 0 && p.s === me && Math.hypot(p.x - you.x, p.z - you.z) < 40 && (v.coin = (v.coin === undefined ? q.n : v.coin) - dt) < 0) { v.coin = 5; Sound.at('coin', p.x, p.z); fx.bit(p.x, m.h * .7 + .3, p.z, { k: 'coin', up: 2.6, g: 1.6, life: 1.3, s: .5, spin: 5 }); }
      if (P.heal && p.t <= 0 && Math.random() < dt * .8) fx.bit(p.x + Math.random() * 3 - 1.5, 1, p.z + Math.random() * 3 - 1.5, { k: 'plus', up: 1.3, life: 1.2, s: .4 }); if (P.aura && p.t <= 0) fx.line(p.x, p.z, 2 + (clock * 1.5 + q.n) % 2.5, 0xffe07a);
    }
    for (const [id, v] of built) if (!live.has(id)) { scene.remove(v.o); cast.gone(v); built.delete(id); if (v.m) fx.rubble(v.x, v.z, v.m.h, window.Kit.style(g.nations[v.s], v.age).wall); } ready = 1;
    chosenRing.visible = pieceAt >= 0 && !!here(pieceAt); if (chosenRing.visible) { const p = S.mid(pieceAt); chosenRing.position.set(p.x, .25, p.z); } else pieceAt = -1;
  }
  const turned = (v, to, dt) => { if (v.ry === undefined) v.ry = to; const d = Math.atan2(Math.sin(to - v.ry), Math.cos(to - v.ry)); return v.ry = Math.abs(d) < .01 ? to : v.ry + d * Math.min(1, dt * 12); };      // it swings round
  const facing = p => WALLS.has(p.k) ? 0 : (p.s ? -1 : 1) * Math.PI / 2;      // buildings look towards the enemy
  const here = c => g.pieces.find(p => p.c === c), chosenRing = new T.Mesh(new T.RingGeometry(1.8, 2.1, 32).rotateX(-Math.PI / 2), mark({ color: 0xffffff })); scene.add(chosenRing); chosenRing.visible = false; let pieceAt = -1;

  // ---------- troops: drawn between the last two steps, so they glide ----------
  const chosen = new Set(), troops = new Map(); let before = new Map(), watched = 0;      // watched: the enemy troop I clicked on
  const remember = () => { before = new Map(g.units.map(u => [u.id, [u.x, u.z]])); };
  const SIGHT = 18, HIGH = 26;                        // how far a troop or my own character sees, and one that flies
  function spy() {                                    // what my side sees: the mist opens there, and only there the other side's troops show
    if (ended) fog.reveal(); const r = S.rules(g, me), b = S.baseOf(g, me), eyes = [[you.x, you.z, SIGHT], [b.x, b.z, b.r + 11]];
    for (const u of g.units) if (u.s === me) eyes.push([u.x, u.z, r.troops[u.k].flies ? HIGH : SIGHT]); for (const p of g.spots) if (p.o === me) eyes.push([p.x, p.z, r.spots[p.k].sight]);
    for (const p of g.pieces) if (p.s === me && p.k !== 'bridge') { const P = r.pieces[p.k]; eyes.push([p.x, p.z, P.sight ? P.sight + p.lv * 15 : (P.range || 6) + 3]); }
    const fresh = fog.watch(g, me, eyes); for (const i of fresh.spots) if (spots[i].o0 !== -2) { const p = g.spots[i], v = spots[i]; if (v.o0 !== p.o || v.lv !== p.lv || v.fort !== p.fort) v.o0 = -2; else if (p.o >= 0) v.age = g.players[p.o].age; }      // what changed while I was away is just there, without a feast
    for (const id of fresh.pieces) { const v = built.get(id), p = v && g.pieces.find(q => q.id === id); if (p) { v.lv = p.lv; v.age = g.players[p.s].age; v.was = p.hp; } }
    seen = new Set(); for (const u of g.units) if (u.s === me || ended || (!S.hidden(g, u) && fog.sees(u.x, u.z))) seen.add(u.id);
  }
  const booms = [];      // explosions of the last moment: who falls near one is thrown
  /* Where a troop is drawn. In a crowd troops nudge each other a little; who stands does not show that: it keeps its feet where they are until it really goes somewhere.
     ox, oz: how far the picture is from the true place, gx, gz: how fast it really gets on, calm: how long it has been standing */
  const SLACK = .28;
  function steady(v, x, z, dt) {
    if (v.lx === undefined) { v.lx = x; v.lz = z; v.ox = v.oz = v.gx = v.gz = v.calm = 0; } const mx = x - v.lx, mz = z - v.lz, k = Math.min(1, dt * 7); v.lx = x; v.lz = z;
    if (dt > 0) { v.gx += (mx / dt - v.gx) * k; v.gz += (mz / dt - v.gz) * k; } const on = Math.hypot(v.gx, v.gz); v.calm = on < .7 ? v.calm + dt : on > 1.4 ? 0 : v.calm;
    if (v.calm > .2) { v.ox -= mx; v.oz -= mz; const l = Math.hypot(v.ox, v.oz); if (l > 2) v.ox = v.oz = 0; else if (l > SLACK) { const q = 1 - Math.min(1, dt * 1.6) * (l - SLACK) / l; v.ox *= q; v.oz *= q; } } else { const q = Math.exp(-dt * 6); v.ox *= q; v.oz *= q; }
    v.position.x = x + v.ox; v.position.z = z + v.oz; return { x: v.position.x, z: v.position.z, go: v.calm > .2 ? 0 : on };
  }
  /* What may stand between the camera and a troop: [x, z, how wide, how high]. Only troops behind one of these are drawn through it, which saves a lot of drawing */
  let round3 = 0, tall3 = [], tallAt = -9; function walls3() {
    if (clock - tallAt < .5 && clock >= tallAt) return; tallAt = clock; tall3 = g.spots.map((p, i) => [p.x, p.z, p.fort ? 8 : p.k === 'hq' ? 8 : 6, p.k === 'hq' ? 14 : 9]);
    for (const p of fog.pieces) { const v = built.get(p.id); if (v && v.tall > .7) tall3.push([p.x, p.z, 2.6, v.tall + 1]); } S.FORESTS.forEach(([x, z], i) => { if (g.fire[i] !== 0) tall3.push([x, z, 9.5, 9]); });
  }
  function covered(x, z) {
    const cx = cam.position.x, cz = cam.position.z, cy = cam.position.y, dx = x - cx, dz = z - cz, l = dx * dx + dz * dz || 1;
    for (const [px, pz, r, h] of tall3) { const t = ((px - cx) * dx + (pz - cz) * dz) / l; if (t > 1 + .25 * r / Math.sqrt(l)) continue; const k = Math.max(0, Math.min(1, t)), a = px - cx - dx * k, b = pz - cz - dz * k; if (a * a + b * b < r * r && cy + (1 - cy) * Math.min(1, k + r / Math.sqrt(l)) < h) return true; } return false;
  }
  /* what somebody walking or driving leaves behind in mud: prints, drops of mud and the sound of it. On wet grass only a little water. v: remembers where the last one was, wide: how wide a machine is, 0: somebody on foot */
  const world2 = world.weather; function trail(v, x, z, ry, go, wide, dt, loud = 1) {
    const sky = g.sky; if (!sky.wet && !sky.mud) return 0; const m = world2.muddy(g, x, z), far = Math.hypot(x - cam.position.x, z - cam.position.z); if (far > 60) return m; const gap = wide ? .95 : Math.min(2.6, .5 + go * .14); if (v.tx === undefined || Math.hypot(x - v.tx, z - v.tz) > 4) { v.tx = x; v.tz = z; }
    if (m > .2 && Math.hypot(x - v.tx, z - v.tz) > gap) {
      const a = Math.atan2(x - v.tx, z - v.tz), c = Math.cos(a), q = Math.sin(a); v.tx = x; v.tz = z; v.foot = !v.foot; if (wide) for (const e of [-1, 1]) world2.print(x + c * e * wide * .62, z - q * e * wide * .62, a, .24, .52, 1); else { const e = v.foot ? .15 : -.15; world2.print(x + c * e, z - q * e, a + e * .6, .1, .2); }
      if (m > .32 && far < 40) { fx.many(wide ? 5 : 2, x + (wide ? q * -wide : 0), .08, z + (wide ? c * -wide : 0), { c: 0x3a281a, v: wide ? 1.5 : .8, up: wide ? 2.4 : 1.5, g: 11, life: .5, s: wide ? .13 : .07, hot: false }); if (far < 22 && !wide) Sound.at('squelch', x, z, loud * Math.min(1, .4 + m)); }
    } else if (sky.rain > .3 && go > 2 && far < 30 && Math.random() < dt * 5) fx.bit(x, .08, z, { c: 0x9fb0bd, v: .9, up: 1.3, g: 10, life: .35, s: .045, hot: false });
    return m;
  }
  function drawTroops(part, dt) {
    round3++; walls3(); const live = new Set(), rushing = g.players.map(p => p.rush > 0), all = new Map(g.units.map(u => [u.id, u]));
    for (const u of g.units) {
      if (!seen.has(u.id)) continue; live.add(u.id); const K = S.rules(g, u.s).troops[u.k]; let v = troops.get(u.id), b = before.get(u.id) || [u.x, u.z]; const age = g.players[u.s].age;
      if (!v) { v = { position: new T.Vector3(u.x, 0, u.z), age, wait: 0, pop: u.hp >= u.max ? .01 : 1, was: u.hp, s: u.s, k: u.k, f: new cast.Fighter({ nation: g.nations[u.s], k: u.k, age, color: side(u.s), id: u.id, x: u.x, z: u.z, ry: u.s ? -Math.PI / 2 : Math.PI / 2, flies: !!K.flies }) }; troops.set(u.id, v); if (ready && u.hp >= u.max && S.dist(u, g.spots[u.s]) < 9) { fx.dust(u.x, u.z, 4, 1); if (u.s === me) Sound.at('ready', u.x, u.z); v.f.cry(1); } }
      const f = v.f; if (v.age !== age) { v.wait += dt; if (v.wait > Math.hypot(u.x - g.spots[u.s].x, u.z) / 45) { v.age = f.age = age; v.wait = 0; v.pop = .3; f.look(); fx.many(9, u.x, 1, u.z, { c: 0xffd54a, v: 1.6, up: 3, g: 5, life: .7, s: .14 }); } }
      const x = b[0] + (u.x - b[0]) * part, z = b[1] + (u.z - b[1]) * part, dx = u.x - b[0], dz = u.z - b[1], go = Math.sqrt(dx * dx + dz * dz) / S.DT; const at = steady(v, x, z, dt); v.pop = Math.min(1, v.pop + dt * 3.2);
      let busy, toward; if (K.builds && u.job && go < .5) { const q = u.job > 0 ? g.pieces.find(p => p.id === u.job) : g.spots[-u.job]; if (q && S.dist(u, q) < 6) { busy = 'Hammer'; toward = Math.atan2(q.x - u.x, q.z - u.z); if (f.a && !(f.beat > clock)) { f.beat = clock + .8; fx.sparks(x + Math.sin(f.ry) * .7, .9, z + Math.cos(f.ry) * .7, false, 'hammer'); fx.dust(x + Math.sin(f.ry) * .8, z + Math.cos(f.ry) * .8, 1, .6); } } }
      if (u.hp < v.was - .4) f.hurt((v.was - u.hp) / u.max); else if (u.hp > v.was + .05 && u.hp < u.max && Math.random() < dt * 2) fx.bit(x, 2, z, { k: 'plus', up: 1.3, life: .9, s: .24 }); v.was = u.hp;
      f.step(dt, x, z, go, go > .6 ? Math.atan2(dx, dz) : f.ry, K.rate > .6 ? u.cd - left : undefined, busy, toward); const shy = u.s === me && S.hidden(g, u), full = f.size; if (v.pop < 1) f.size = full * (.3 + .7 * v.pop); if (u.s === me && (u.id + round3) % 5 < 1) v.thru = covered(x, z); f.draw({ mine: u.s === me, thru: v.thru, ghost: shy }); f.size = full;      // my own troops look like glass while nobody can see them: ninjas, and who hides between trees
      if (chosen.has(u.id) || u.id === watched) { fx.ring(x, z, f.wide * 1.15 + .12 + Math.sin(clock * 5) * .03, u.s === me ? 0xffffff : 0xff5040, .06); } if (rushing[u.s] && f.w > .3 && Math.random() < dt * 7) fx.bit(x, .6, z, { c: 0xffb030, v: .4, up: 1, life: .5, s: .28, hot: true }); if (K.aura) fx.line(x, z, 1.6 + (clock * 2 + f.n * 9) % 2.4, 0xffe07a, .06);
      if (f.w > .25) { if (f.m) { if (f.fly || f.m.dust) Sound.bed(f.fly ? 'rotor' : 'engine', x, z, .7, 26); } else if (f.kind === 'person') Sound.bed(f.a.h ? 'hoofs' : 'march', x, z, f.a.h ? .4 : .22, 15); } else if (f.m && f.fly) Sound.bed('rotor', x, z, .6, 26);
      if (f.w > .25 && !f.fly) trail(v, x, z, f.ry, go, f.m ? f.wide : 0, dt, .6); if (f.w > .5 && !f.fly && !f.m && g.sky.wet < .2 && Math.random() < dt * (f.wide > 1 ? 5 : 1.2)) fx.bit(x, .12, z, { c: 0xb8a684, v: .4, up: .4, life: .9, s: .14, to: .6, thin: .4 });
      if (u.hp < u.max - .5) fx.bar(x, f.tall + .3, z, u.hp / u.max, f.wide > 1 ? 1.4 : .95); if (K.heals && Math.random() < dt * 1) fx.bit(x + Math.random() * 3 - 1.5, 1, z + Math.random() * 3 - 1.5, { k: 'plus', up: 1.2, life: 1, s: .22 });
    }
    for (const [id, v] of troops) if (!live.has(id)) { troops.delete(id); chosen.delete(id); if (all.has(id)) v.f.free(); else v.f.fall(booms.some(q => clock - q.t < .5 && Math.hypot(q.x - v.f.x, q.z - v.f.z) < q.r + 1) ? 'blast' : ''); } while (booms.length && clock - booms[0].t > 1) booms.shift();
  }
  // shots and explosions
  const BOLT = (s, k) => { const a = g.players[s].age, n = g.nations[s]; return k === 'silo' ? 'missile' : k === 'flamer' ? 'fire' : n === 'mongolia' && a === 1 && k === 'turret' ? 'firearrow' : k === 'mortar' ? (a < 2 && n !== 'usa' ? 'stone' : 'ball') : k === 'bunker' ? 'shell' : k === 'castle' || (a === 0 && k !== 'gatling') || (a === 1 && n === 'mongolia' && k === 'turret') ? 'arrow' : 'bullet'; };
  function shots() {
    for (const q of g.shots) {
      if (q.boom) { if (fog.sees(q.x, q.z)) fx.boom(q.x, 0, q.z, q.boom * .8); booms.push({ x: q.x, z: q.z, r: q.boom, t: clock }); continue; }
      if (q.splash > 1) booms.push({ x: q.tx, z: q.tz, r: q.splash, t: clock }); const piece = !q.id || built.has(q.id); if (q.id) shotAt.set(q.id, q); else g.spots.forEach((p, i) => { if (p.x === q.x && p.z === q.z) { const v = spots[i].state; v.h = 0; v.a = Math.atan2(q.tx - q.x, q.tz - q.z); } });
      const w = troops.get(q.on), b = built.get(q.on); if (q.s === me ? q.id && !q.high : (w || b || { s: me }).s === me) Sound.fight(); const ty = w ? w.f.y + Math.min(1.5, w.f.tall * .6) : b && b.m ? Math.min(1.6, b.m.h * .5) : 1.4, to = { x: q.tx, y: ty, z: q.tz }; if (q.s !== me && !fog.sees(q.tx, q.tz) && !fog.sees(q.x, q.z)) continue;
      if (q.high || piece) { const v = built.get(q.id), m = v && v.m, kind = BOLT(q.s, q.k); fx.shoot(kind, [q.x, m ? m.y : 2.6, q.z], [q.tx, ty, q.tz], q.splash, kind === 'bullet' ? q.k === 'gatling' ? 'auto' : ['musket', 'rifle', 'auto'][g.players[q.s].age] : undefined); continue; }
      const v = troops.get(q.id); if (v) v.f.strike(to, S.rules(g, q.s).troops[q.k].rate, q.splash, () => { const e = troops.get(q.on); if (e) e.f.hurt(.05); });
    }
  }
  // the countries' powers: planes, storms, horns
  let lastCool = [0, 0]; const RAIN = new window.Maker().of('glow').box(0x9fbccf, 0, 0, 0, .025, 1.5, .025, 0, 0, 0, 0).done(false);
  let flown = 0; function drawPowers(dt) {
    for (const a of g.strikes) if (a.s === me || fog.sees(a.x, a.z)) {
      const P = S.rules(g, a.s).power, k = 1 - a.t / P.delay, d = a.s ? -1 : 1, new3 = g.players[a.s].age > 1; if (!(flown > clock)) { flown = clock + a.t + .3; const over = a.t - .2 * P.delay - 2; Sound.at(new3 ? 'jets' : 'planes', a.x, a.z, 1, { rate: 1, wait: Math.max(0, over), skip: Math.max(0, -over) }); Sound.at('whistle', a.x, a.z, 1, { rate: 1, wait: Math.max(0, a.t - 1.1) }); } for (let i = 0; i < 3; i++) { const x = a.x + d * ((k - .8) * 95 - (i ? 7 : 0)), z = a.z + (i === 1 ? -6 : i === 2 ? 6 : 0); fx.thingAt(new3 ? 'jet' : 'plane', x, 15 + Math.sin(clock * 3 + i) * .4, z, d * Math.PI / 2, 1.1); fx.shade(x, z, 2.4); }
      fx.ring(a.x, a.z, P.radius * (1.25 - k * .25), 0xff3020, .3); fx.glow(a.x, a.z, P.radius, 0xff3020, .25); if (k > .55) for (let i = 0; i < 4; i++) { const f = (k - .55) / .45; fx.thingAt('bomb', a.x + (i % 2 ? 2.5 : -2.5) * f, 15 * (1 - f * f) + .5, a.z + (i < 2 ? 2.5 : -2.5) * f, 1, 1, f * 1.3); }
    }
    for (const a of g.storms) if (a.s === me || fog.sees(a.x, a.z)) {
      const P = S.rules(g, a.s).power; Sound.bed('storm', a.x, a.z, 1, 34); fx.glow(a.x, a.z, P.radius, 0x35506b, .22); fx.line(a.x, a.z, P.radius, 0xbfe0f5, .3); for (let i = 0; i < 4; i++) { const t = clock * 1.9 + i * 1.57 + Math.random(), r = P.radius * (.1 + Math.random() * .95), up = 3 + Math.random() * 7; fx.bit(a.x + Math.cos(t) * r, up, a.z + Math.sin(t) * r, { c: [0x59636d, 0x74808a, 0x454d56][i % 3], vx: -Math.sin(t) * 9, vz: Math.cos(t) * 9, up: .6, life: 1.1, s: 1.4, to: 3.4, thin: .5 }); } for (let i = 0; i < 90; i++) { const q = i * 2.399 + Math.floor(clock * 3 + i * .31), r = P.radius * Math.sqrt((i * .618) % 1), y = 9 - ((clock * 3 + i * .31) % 1) * 9; fx.shape(RAIN, a.x + Math.cos(q) * r, y, a.z + Math.sin(q) * r, 0, 1); }
      if (Math.random() < dt * 9) { const q = Math.random() * 6.283, r = Math.random() * P.radius; fx.bit(a.x + Math.cos(q) * r, .5, a.z + Math.sin(q) * r, { c: 0xcfe6f5, vx: -Math.sin(q) * 9, vz: Math.cos(q) * 9, up: 2, life: .7, s: .3 }); } if (Math.random() < dt * .9) { const q = Math.random() * 6.283, r = Math.random() * P.radius * .8, x = a.x + Math.cos(q) * r, z = a.z + Math.sin(q) * r; for (let i = 0; i < 9; i++) fx.bit(x + Math.sin(i * 2.3) * .5, i, z + Math.cos(i * 3.1) * .5, { c: 0xdfe8ff, life: .2, s: 1.1, hot: true }); fx.wave(x, z, 2.5, 0xfffbd0, .3); Sound.at('thunder', x, z); }
    }
    g.players.forEach((p, s) => {
      const P = S.rules(g, s).power; if (P && p.cool > lastCool[s] + 5 && ready > 0) { const h = g.spots[s], last = g.units[g.units.length - 1], from = P.kind === 'call' && last ? last : h; if (P.kind === 'rush' || P.kind === 'call') Sound.at('power', from.x, from.z, 1, { key: g.nations[s] + '-power0', far: 70 }); if (P.kind === 'rush') { for (let i = 0; i < 4; i++) fx.after(i * .22, () => fx.wave(h.x, h.z, 34, 0xffb030, .9)); party(h.x, 7, h.z, 0xffb030, 30); for (const u of g.units) if (u.s === s && seen.has(u.id)) fx.many(5, u.x, 1, u.z, { c: 0xffb030, v: 2, up: 3, g: 5, life: .7, s: .2 }); } if (P.kind === 'call') for (const u of g.units.slice(-P.count)) if (u.s === s && seen.has(u.id)) { fx.dust(u.x, u.z, 7, 1); fx.wave(u.x, u.z, 2.2, side(s)); fx.many(6, u.x, 3, u.z, { c: 0xfff0b0, v: .6, up: 3, life: .8, s: .24 }); } } lastCool[s] = p.cool;
    });
    if (ended && g.winner >= 0 && Math.random() < dt * 2.2) { const h = g.spots[g.winner], x = h.x + Math.random() * 24 - 12, z = h.z + Math.random() * 24 - 12, y = 13 + Math.random() * 7, c = COLORS[Math.floor(Math.random() * COLORS.length)]; fx.many(30, x, y, z, { c, v: 9, up: 3, g: 5, life: 1.2, s: .34 }); fx.many(8, x, y, z, { c: 0xffffff, v: 5, up: 2, g: 4, life: .9, s: .26 }); Sound.at('pop', x, z, .8); }      // fireworks over who won
  }

  // ---------- the running characters: for show only, they never touch the match ----------
  function person() {
    const o = new T.Group(), name = sign(3.4); name.position.y = 2.45; o.add(name); o.visible = false; scene.add(o); let a = null, wears = '', was = 0, air = 0; const m = new T.Matrix4();
    return {
      o, name, wear(nation, age, color, hat) { const k = [nation, age, color, hat].join(); if (k === wears) return; wears = k; if (a) a.free(); const s = window.Actors.shape(nation, 'hero', age, '#' + color.toString(16).padStart(6, '0'), 0, true, HAT[hat]); a = s && cast.A.make(s, .4); if (o.visible) fx.many(20, o.position.x, 1, o.position.z, { c: 0xffd54a, v: 1.6, up: 3, g: 4, life: .8, s: .16 }); },
      pose(p, dt, own) { o.position.set(p.x, p.y, p.z); if (!a) return; const up = Math.abs(p.y - was) > dt * 1.5; was = p.y; air = up ? air + dt : 0; if (p.w > 0 && !(a.waves > clock)) { a.waves = clock + 1.6; a.once(Math.random() < .5 ? 'Cheer' : 'Salute', 0, 'habit'); } a.step(up && air > .05 ? dt * .12 : dt, Math.min(p.v, 9.5)); cast.stand(m, p.x, p.y, p.z, p.r, .86); a.draw(m, { mine: own, thru: own }); if (g && p.v > 1.5 && !up) trail(o, p.x, p.z, p.r, p.v, 0, dt); if (p.v > 11 && !up && g.sky.wet < .2 && Math.random() < dt * 9) fx.bit(p.x, .1, p.z, { c: 0xb8a684, v: .4, up: .5, life: .8, s: .15, to: .6, thin: .4 }); if (up && p.y <= .02) fx.dust(p.x, p.z, 4, .7); }
    };
  }
  const hero = person(), pal = person(), you = { x: 0, y: 0, z: 0, r: 0, v: 0, w: 0, up: 0 }; let yaw = 0, pitch = .3, sent = 0, heardPose = [], rivalHat = 0;
  const keys = new Set();
  let stride = 0, air = 0; function walk(dt) {
    let x = 0, y = 0; const k = (...a) => a.some(q => keys.has(q)) ? 1 : 0;
    x += k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); y += k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
    const l = Math.hypot(x, y), want = l > .1 ? Math.min(1, l) * (k('ShiftLeft', 'ShiftRight') ? 17 : 10) : 0; you.v += (want - you.v) * Math.min(1, dt * 12);
    if (l > .1) { const a = Math.atan2(x, y), to = yaw - a; you.r += Math.atan2(Math.sin(to - you.r), Math.cos(to - you.r)) * Math.min(1, dt * 14); }
    const mx = Math.sin(you.r) * you.v * dt, mz = Math.cos(you.r) * you.v * dt;      // walls stop you, but you can jump on top and walk along them
    if (floor(you.x + mx + Math.sign(mx) * .4, you.z) <= you.y + .5) you.x += mx; if (floor(you.x, you.z + mz + Math.sign(mz) * .4) <= you.y + .5) you.z += mz;
    const low = floor(you.x, you.z); you.up -= 32 * dt; you.y += you.up * dt; if (you.y <= low) { you.y = low; you.up = 0; } you.w = Math.max(0, you.w - dt); if (you.up === 0) { if (air < -7) Sound.ui('step', 2.2); stride += dt * (you.v > 1.5 ? 1 : 0); if (stride > (you.v > 12 ? .25 : .34)) { stride = 0; if (world2.muddy(g, you.x, you.z) < .32) Sound.ui('step', .8); } } air = you.up;
    const dress = (q, s, c, hat) => q.wear(g.nations[s], g.players[s].age, c, hat); dress(hero, me, mine, look.hat); dress(pal, 1 - me, theirs, rivalHat);
    for (const p of g.spots) { const d = Math.hypot(you.x - p.x, you.z - p.z), r = p.k === 'hq' ? 4.8 : 3.4; if (d < r && d > 0) { you.x = p.x + (you.x - p.x) / d * r; you.z = p.z + (you.z - p.z) / d * r; } }
    you.x = Math.max(-EDGE[0], Math.min(EDGE[0], you.x)); you.z = Math.max(-EDGE[1], Math.min(EDGE[1], you.z));
  }
  const jump = () => { if (you.y <= floor(you.x, you.z) + .01) you.up = 13; };
  const TOPS = { wall: 2, steel: 2.4, fort: 2.6, farm: .15, pasture: .12, airfield: .12 }; let tops = new Map(), topsFor = ''; function floor(x, z) { const key = [g.ver, fog.looks, me, g.players[0].age, g.players[1].age].join(); if (topsFor !== key) { topsFor = key; tops = new Map(fog.pieces.filter(p => p.k !== 'bridge').map(p => [p.c, S.rules(g, p.s).pieces[p.k], p]).filter(q => q[1].solid && !q[1].gate).map(([c, P, p]) => [c, TOPS[p.k] || pieceModel(p.s, p.k, g.players[p.s].age, p.lv).h - .3])); } return tops.get(S.at(x, z)) || 0; }
  function hearPose(p) { if (!Array.isArray(p) || p.length !== 6 || !p.every(Number.isFinite)) return; heardPose.push([performance.now(), p]); if (heardPose.length > 30) heardPose.shift(); }
  function friend(now, dt) {                          // the other character, drawn a moment late so it can glide between what arrives
    if (solo) { const t = now / 9000, x = Math.cos(t) * 12, z = Math.sin(t) * 12; pal.o.visible = fog.sees(x, z); if (!pal.o.visible) return; pal.pose({ x, y: 0, z, r: Math.atan2(-Math.sin(t), Math.cos(t)), v: 3, w: 0 }, dt); return; }
    pal.o.visible = heardPose.length > 0; if (!heardPose.length) return; const t = now - 130; let i = heardPose.length - 1; while (i > 0 && heardPose[i][0] > t) i--;
    const a = heardPose[i], b = heardPose[i + 1] || a, f = b === a ? 1 : Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), mix = n => a[1][n] + (b[1][n] - a[1][n]) * f, turn = b[1][3] - a[1][3];
    if (!(pal.o.visible = fog.sees(mix(0), mix(2)))) return; pal.pose({ x: mix(0), y: mix(1), z: mix(2), r: a[1][3] + Math.atan2(Math.sin(turn), Math.cos(turn)) * f, v: mix(4), w: b[1][5] }, dt);
  }
  const eye = { x: 0, y: 0, z: 0, far: 12, want: 12, yaw: 0, pitch: .3, wide: 0, shakeT: 0 }; let drama = null;      // the camera glides after the character, and after the mouse. drama: it flies to a falling headquarters
  function camera(dt) {
    const k = Math.min(1, dt * 16), m = Math.min(1, dt * 26); eye.x += (you.x - eye.x) * k; eye.z += (you.z - eye.z) * k; eye.y += (you.y - eye.y) * Math.min(1, dt * 9); eye.far += (eye.want - eye.far) * Math.min(1, dt * 10); eye.yaw += (yaw - eye.yaw) * m; eye.pitch += (pitch - eye.pitch) * m; eye.wide = Math.max(0, eye.wide - dt * .7);
    const c = Math.cos(eye.pitch), r = eye.far, H = 1.9 + Math.min(1, r / 30); cam.position.set(eye.x - Math.sin(eye.yaw) * c * r, Math.max(.45, eye.y + H + Math.sin(eye.pitch) * r), eye.z - Math.cos(eye.yaw) * c * r); cam.lookAt(eye.x, eye.y + H, eye.z);
    if (drama) { drama.t += dt; const e = Math.min(1, drama.t / 1.6), s = e * e * (3 - 2 * e), a = drama.a + drama.t * .16, R = 24 - Math.min(6, drama.t); at3.set(drama.x + Math.cos(a) * R, 8 + drama.t * .5, drama.z + Math.sin(a) * R); cam.position.lerp(at3, s); look3.set(eye.x, eye.y + H, eye.z).lerp(at3.set(drama.x, 3.2, drama.z), s); cam.lookAt(look3); }
    const j = fx.jolt(), fov = 55 + Math.sin(Math.min(1, eye.wide) * Math.PI) * 9 + Math.min(5, Math.max(0, you.v - 10) * .7); if (Math.abs(fov - cam.fov) > .05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); } if (j) { eye.shakeT += dt * 38; cam.position.x += Math.sin(eye.shakeT * 1.3) * j * .5; cam.position.y += Math.sin(eye.shakeT * 1.7 + 1) * j * .5; cam.rotation.z += Math.sin(eye.shakeT) * j * .03; }
  } const at3 = new T.Vector3(), look3 = new T.Vector3();

  // ---------- orders ----------
  const ORDER = { move: 'go', attack: 'charge', rally: 'go', stance: 'go', train: 'coin', up: 'coin', age: 'coin', pick: 'coin' };
  function order(c, quiet) { c = withCrew(c); const no = S.why(g, me, c); if (no) { if (!quiet) { note(no); Sound.ui('no'); } return false; } if (ORDER[c.t]) Sound.ui(ORDER[c.t], c.t === 'train' || c.t === 'up' ? 1.6 : 1); if (solo) S.command(g, me, c); else Net.order(g, c); panel(); return true; }
  const hands = () => army().filter(id => S.rules(g, me).troops[unit(id).k].builds), BY = new Set(['build', 'up', 'better', 'fort', 'work', 'remove']), withCrew = c => BY.has(c.t) ? Object.assign({ u: hands() }, c) : c;
  // the nearest builder, one with nothing to do if there is any
  function hire(at = you) { let best = 1e9, q = null; for (const u of g.units) if (u.s === me && S.rules(g, me).troops[u.k].builds) { const v = S.dist(u, at) + (u.job && !u.own ? 1000 : 0) + u.jobs.length; if (v < best) { best = v; q = u; } } if (!q) { note('You have no builders. Train one at your headquarters'); Sound.ui('no'); return false; } chosen.clear(); chosen.add(q.id); watched = 0; Sound.ui('pickup'); return true; }
  const army = () => [...chosen].filter(id => g.units.some(u => u.id === id));
  let noteT = 0; const note = (t, ms = 2000) => { text($('note'), t); noteT = performance.now() + ms; };
  const button = (o, name, more) => { const c = withCrew(o); const no = S.why(g, me, c); return `<button data-c='${JSON.stringify(c)}' ${no ? 'disabled' : ''}>${name}<small>${no || more}</small></button>`; };
  const pct = v => Math.round(Math.abs(1 - v) * 100);
  const KIND = { infantry: 'foot soldiers', scout: 'riders', artillery: 'siege weapons', tank: 'heavy troops', elite: 'elite troops' };
  // small pictures of the real models, in this player's country, age and colour
  const img = u => u ? `<img src="${u}" alt="">` : '<i class="wait"></i>', face = (s, k) => img(photos.get('troop', g.nations[s], k, g.players[s].age, side(s))), photo = k => img(photos.get('piece', g.nations[me], k, g.players[me].age, side(me), N.rules(g.nations[me], g.players[me].age).pieces[k], 0));
  const workers = () => { const a = g.units.filter(u => u.s === me && S.rules(g, me).troops[u.k].builds); return [a.length, a.filter(u => !u.job).length]; };
  function does(k, lv) {                              // what a piece of mine does at this level, in a few words
    const r = S.rules(g, me), P = r.pieces[k], L = r.levels[lv], m = P.mult && Object.values(P.mult)[0], power = r.ages[g.players[me].age].power, a = [];
    if (P.trains) a.push('Troops are trained here. Without one you can only train builders'); if (P.income) a.push(`+${(P.income * L.power * r.mult.income * r.mult.farm).toFixed(1)} gold a second${P.grow ? `, rising to ${P.grow.to} times that` : ''}`); if (P.room) a.push(`You can have ${Math.round(P.room * (lv + 1) * r.mult.room)} more troops`); if (m) { let v = 1; for (let i = 0; i <= lv; i++) v *= m; a.push(P.text.replace('#', pct(v))); }
    if (P.sight) a.push('Shows enemy troops far around it'); if (P.repair) a.push(`Repairs what is near, ${Math.round(P.repair * L.power * r.mult.heal)} health a second`); if (P.heal) a.push(`Heals troops near it, ${Math.round(P.heal * L.power * r.mult.heal)} health a second`); if (P.aura) a.push(`Troops near it do ${pct(P.aura.dmg)}% more damage and are ${pct(P.aura.speed)}% faster`);
    if (P.uses) a.push(`${Math.round(P.dmg * L.power * power)} damage to who steps on it${P.hides ? '. Your enemy can\'t see it' : ''}`); else if (P.dmg) a.push(`${Math.round(P.dmg * L.power * power)} damage every ${P.rate}s${P.splash ? ' to a group' : ''}, reaches ${P.range}`); return a.join('. ') || (P.slow ? 'Slows enemy troops down' : P.gate ? 'Lets only your own troops through' : 'Enemy troops have to go round it or break it');
  }
  // what an age brings, with the names things have in that age; what needs an upgrade is not in it
  const brings = a => { const r = N.rules(g.nations[me], a); return [...(r.power && r.power.age === a ? [r.power] : []), ...Object.values(r.troops), ...Object.values(r.pieces)].filter(v => v.age === a && !v.free && !v.needs).map(v => v.name); }, opens = a => brings(a).join(', ');
  // builders have to be picked before they do anything: a quick way to get one
  const crewRow = at => hands().length ? '' : workers()[0] ? `<div class="row"><button data-hire="${at}">Pick the nearest builder<small>to build, repair, upgrade or sell</small></button></div>` : '<p class="warn">You have no builders. Train one at your headquarters</p>';
  let drawn = '';
  function panel() {
    const el = $('panel'), q = pieceAt >= 0 && here(pieceAt); el.hidden = picked < 0 && !q; if (el.hidden) { drawn = ''; return; }
    if (q) {
      const r = S.rules(g, me), P = r.pieces[q.k], L = r.levels, next = L[q.lv + 1];
      const doing = q.t > 0 || q.up > 0 || q.out > 0, done = Math.floor(100 * (1 - (q.t || q.up || q.out) / q.all)), on = g.units.some(u => u.job === q.id), hurt = !doing && S.needs(q, me) === 2;
      const h = `<button class="x" data-x="1" aria-label="Close">✕</button><div class="head">${img(photos.get('piece', g.nations[me], q.k, g.players[me].age, side(me), P, q.lv))}<div><h2>${P.name}</h2><p>Level ${q.lv + 1} of ${L.length}</p><p>Health ${Math.ceil(q.hp)} / ${Math.round(q.max)}</p></div></div><p>${does(q.k, q.lv)}</p>${doing ? `<p class="work"><i style="width:${done}%"></i><span>${q.t > 0 ? 'Being built' : q.out > 0 ? 'Being sold' : 'Being upgraded'}: ${done}%</span></p>${on ? '' : '<p class="warn">Nobody is working on it</p>'}` : ''}${crewRow(q.c)}<div class="row">${doing && hands().length && !on ? button({ t: 'work', c: q.c }, 'Work on it', 'the builders you picked') : ''}${hurt ? button({ t: 'work', c: q.c }, 'Repair', 'free') : ''}${next ? doing ? '' : button({ t: 'up', c: q.c }, 'Upgrade' + key('U'), `${S.price.up(g, me, q)} gold. ${does(q.k, q.lv + 1) === does(q.k, q.lv) ? '' : does(q.k, q.lv + 1) + ', '}health ×${(next.hp / L[q.lv].hp).toFixed(1)}`) : '<button disabled>Highest level</button>'}${button({ t: 'remove', c: q.c }, (q.t > 0 ? 'Cancel' : q.out > 0 ? 'Keep it' : 'Sell') + key('X'), q.t > 0 ? 'all the gold back' : q.out > 0 ? 'stop selling it' : `${Math.floor(S.worth(g, me, q) / 2 * q.hp / q.max)} gold back`)}${WALLS.has(q.k) && !(q.k === 'gate' && !joined().mask(q.c, me, q.k)) ? '' : button({ t: 'turn', c: q.c, r: (q.r + 1) % 4 }, 'Rotate' + key('R'), 'a quarter turn')}</div>`;
      if (h !== drawn) { drawn = h; el.innerHTML = h; } return;
    }
    const my = g.players[me], next = S.rules(g, me).ages[my.age + 1], p = fog.spots[picked], i = picked, r = S.rules(g, me), own = p.o === me, there = g.units.filter(u => u.s === me && u.to === i).length, D = S.rules(g, p.o < 0 ? me : p.o).spots[p.k];
    const each = (D.each || [1])[p.lv] || 1, gives = { hq: own ? 'Lose this and you lose the match.' : 'Destroy this to win. Only heavy troops really hurt it.', gold: `Earns ${((D.income || 0) * each * (own ? r.mult.income * r.ages[my.age].earn : 1)).toFixed(1)} gold a second`, tower: 'Shows enemy troops from far away', barracks: 'You can train troops here' + (each < 1 ? `, ${Math.round(100 - each * 100)}% faster` : ''), forge: `All your troops and guns do ${Math.round((D.dmg || 0) * each * 100)}% more damage`, nest: `Hold it ${D.hold} seconds and a ${(r.troops[D.gives] || {}).name} joins you${own ? ` (${Math.floor(p.hold)} so far)` : ''}` }[p.k];
    let h = `<button class="x" data-x="1" aria-label="Close">✕</button><div class="head">${img(photos.get('spot', p.o < 0 ? '' : g.nations[p.o], p.k, p.o < 0 ? 0 : fog.age(p, g.players[p.o].age), side(p.o), null, p.lv))}<div><h2>${D.name}</h2><p>${own ? 'Yours' : p.o < 0 ? 'Nobody\'s yet. Send troops to take it' : 'The enemy\'s'}${D.up && p.o >= 0 ? `, level ${p.lv + 1}` : ''}</p></div></div><p>${gives}</p>` + (p.fort ? `<p>Fortified ${p.fort} of 3: ${p.fort} ${p.fort > 1 ? 'guns' : 'gun'}, slower to take</p>` : '') + (p.max ? `<p>Health ${Math.ceil(p.hp)} / ${Math.round(p.max)}</p>` : '');
    if (own && p.k === 'hq') h += next ? `<div class="row">${my.aging ? `<button disabled>${next.name}<small>in ${Math.ceil(my.aging)}s</small></button>` : button({ t: 'age' }, 'Next age: ' + next.name, S.price.age(g, me, my.age + 1) + ' gold')}</div><p>Brings ${opens(my.age + 1)}</p>` : '';
    if (own && p.k !== 'hq') h += p.job ? `<p class="work"><i style="width:${Math.floor(100 - 100 * p.work / p.all)}%"></i><span>Builders ${p.job === 'fort' ? 'fortify it' : 'improve it'}: ${Math.floor(100 - 100 * p.work / p.all)}%</span></p>${g.units.some(u => u.job === -i) ? '' : '<p class="warn">Nobody is working on it</p>' + (hands().length ? `<div class="row">${button({ t: 'work', i }, 'Work on it', 'the builders you picked')}</div>` : crewRow(S.at(p.x, p.z)))}` : `${(D.up && D.up[p.lv]) || r.fort[p.fort] ? crewRow(S.at(p.x, p.z)) : ''}<div class="row">${D.up && D.up[p.lv] ? button({ t: 'better', i }, `Improve to level ${p.lv + 2}`, `${S.price.better(g, me, p)} gold. ${p.k === 'gold' ? `Earns ${(D.each[p.lv + 1] / D.each[p.lv]).toFixed(1)} times as much` : p.k === 'barracks' ? 'Trains faster' : 'More damage for everyone'}`) : ''}${r.fort[p.fort] ? button({ t: 'fort', i }, p.fort ? 'Fortify more' : 'Fortify', `${S.price.fort(g, me, p)} gold. Walls and ${p.fort ? 'one more gun' : 'a gun'}`) : ''}</div>`;
    const mineNow = army().filter(id => !hands().includes(id)); if (mineNow.length) h += `<div class="row">${button({ t: 'move', u: mineNow, i }, `Send picked troops (${mineNow.length})`, 'the ones you selected')}</div>`;
    h += `<p>Send troops here${there ? ` (${there} on it)` : ''}</p><div class="row">${button({ t: 'send', i, n: 5 }, 'Send 5', 'the nearest')}${button({ t: 'send', i, n: 0 }, 'Send all', 'everyone')}</div>`;
    if (own && (p.k === 'hq' || p.k === 'barracks')) h += `<p>Train here</p><div class="bits pics">${trainable().filter(k => p.k === 'hq' || !r.troops[k].builds).map(k => `<button data-c='${JSON.stringify({ t: 'train', i, k })}' class="${S.why(g, me, { t: 'train', i, k }) ? 'poor' : ''}" title="${role(k)}">${face(me, k)}<b>${r.troops[k].name}</b><small>${S.price.troop(g, me, k)}</small></button>`).join('')}</div>`;
    if (p.k === 'hq') { const up = S.rules(g, p.o).paths.map((list, n) => list && g.players[p.o].paths[n] >= 0 ? list[g.players[p.o].paths[n]].name : '').filter(Boolean); if (up.length) h += `<p>Upgrades: ${up.join(', ')}</p>`; }
    if (r.power && my.age >= r.power.age && !own) h += `<div class="row">${button({ t: 'power', i }, r.power.name, r.power.kind === 'rush' ? 'all your troops' : 'here')}</div>`;
    if (h !== drawn) { drawn = h; el.innerHTML = h; }
  }
  // the press itself counts, as the buttons are redrawn all the time; the keyboard still gives a click of its own (detail 0)
  const press = e => { const b = e.target.closest('button'); if (!b || b.disabled || (e.type === 'click' && e.detail)) return; if (b.dataset.x) shut(); else if (b.dataset.hire) { if (hire(S.mid(+b.dataset.hire))) { panel(); bars(); } } else order(JSON.parse(b.dataset.c)); };
  const key = k => k === '' ? '' : `<kbd>${k}</kbd>`;
  $('panel').addEventListener('pointerdown', press); $('panel').addEventListener('click', press);
  const map = window.Minimap($('map'));
  // the weather, under the small map. Nothing when the sky is clear and the ground dry
  const SKY = { clouds: ['Rain is coming', 'Mud will slow troops'], rain: ['Rain', 'Mud slows troops'], storm: ['Storm', 'Mud slows troops'], last: ['The rain is stopping', 'Mud slows troops'], mud: ['Muddy ground', 'Drying, still slows troops'] }; let skyDrawn = '';
  const CLOUD = '<svg viewBox="0 0 24 22" width="24" height="22" aria-hidden="true"><path d="M7 13a4.5 4.5 0 0 1 .3-9A6 6 0 0 1 18.600 5.500 3.800 3.800 0 0 1 18 13z" fill="currentColor"/>', DRIP = '<path d="M8 15l-1.500 4M13 15l-1.500 4M18 15l-1.500 4" stroke="#8fd4ff" stroke-width="1.800" stroke-linecap="round"/>', ICONS = { clouds: CLOUD + '</svg>', rain: CLOUD + DRIP + '</svg>', last: CLOUD + DRIP + '</svg>', storm: CLOUD + '<path d="M13 12l-4 5h3l-1.500 4.500 5-6h-3l2-3.500z" fill="#ffd54a"/></svg>', mud: '<svg viewBox="0 0 24 22" width="24" height="22" aria-hidden="true"><path d="M2 15q3-4 7-2.500t6-1 7 3.500q0 4-10 4T2 15z" fill="#a9794a"/></svg>' };
  const mired = (us, K) => { if (K.flies || !g.sky.mud) return ''; const v = us.reduce((a, u) => a + S.mire(g.mud[S.at(u.x, u.z)], K.heavy), 0) / us.length, n = Math.round((1 - v) * 20) * 5; return n ? `<p class="mired">In mud: ${n}% slower</p>` : ''; }, covert = us => us.every(u => S.inTrees(g, u)) ? `<p class="covert">${us.every(u => S.hidden(g, u)) ? 'Hidden between the trees' : 'Seen: an enemy is close, or they just shot'}</p>` : '';
  function sky() { const d = window.Air.gloom.value; $('hud').classList.toggle('dark', d > .4); for (const v of spots) v.disc.material.opacity = .1 * (1 - d * .6); for (const m of BASE) m.material.opacity = .045 * (1 - d * .6); const k = g.sky.k !== 'clear' ? g.sky.k : g.sky.mud > 90000 ? 'mud' : ''; if (k === skyDrawn) return; skyDrawn = k; const el = $('sky'); el.hidden = !k; if (k) el.innerHTML = ICONS[k] + `<span><b>${SKY[k][0]}</b><small>${SKY[k][1]}</small></span>`; }
  // ---------- the draft: before the match each player bans one thing of the other's ----------
  let draftDrawn = '', drafting = false; const BOLT2 = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L5 13.500h5L8.500 22 18 9.500h-5.500z" fill="#e2b23c"/></svg>', rivalName = () => solo ? 'Bot' : Net.rival, known3 = (s, k) => { const r0 = S.rules(g, s), P = r0.power; if (k === 'power') return P.name; for (let a = r0.troops[k].age; a < 3; a++) return N.rules(g.nations[s], a).troops[k].name; };
  function draft() {
    const q = g.draft, el = $('draft'), on = q.t > 0; if (drafting && !on) { drafting = false; const his = q.ban[me], my = q.ban[1 - me]; banner('The match begins', [my ? `${rivalName()} banned your ${known3(me, my)}` : `${rivalName()} banned nothing`, his ? `You banned their ${known3(1 - me, his)}` : 'You banned nothing']); Sound.fanfare('age'); }
    el.hidden = !on; $('hud').classList.toggle('drafting', on); if (!on) return; const o = 1 - me, done = q.done[me], h = done ? `<h2>${q.ban[me] ? `You ban their ${known3(o, q.ban[me])}` : 'You ban nothing'}</h2><p>Waiting for ${rivalName()}</p>` : `<h2>Ban one thing</h2><p>${rivalName()} plays ${N.all[g.nations[o]].name} and can't use it this match. ${rivalName()} bans one of yours too.</p><div>${S.bans(g, me).map(k => { if (k === 'power') { const P = S.rules(g, o).power; return `<button data-ban="power"><span class="bolt">${BOLT2}</span><b>${P.name}</b><small>Their power. ${P.text}</small></button>`; } const a = S.rules(g, o).troops[k].age, r = N.rules(g.nations[o], a), u = photos.get('troop', g.nations[o], k, a, side(o)); return `<button data-ban="${k}">${img(u) || '<span class="bolt"></span>'}<b>${r.troops[k].name}</b><small>${r.ages[a].name} age. ${role(k, r).replace(/^[^:]*: /, '').replace(/^./, c => c.toUpperCase())}</small></button>`; }).join('')}</div><button data-ban="" class="none">Ban nothing</button>`;
    if (h !== draftDrawn) { draftDrawn = h; $('draftMain').innerHTML = h; } text($('draftTime'), `Starts in ${Math.ceil(q.t)} s`);
  }
  $('draft').addEventListener('click', e => { const b = e.target.closest('[data-ban]'); if (b && order({ t: 'ban', k: b.dataset.ban }, true)) { Sound.ui('go'); draft(); } });
  // what the next age still asks for, in the top left
  let needsDrawn = ''; function climb() {
    const my = g.players[me], r = S.rules(g, me), next = r.ages[my.age + 1], el = $('needs'), list = next && !my.aging && !(g.draft.t > 0) ? S.steps(g, me) : [], left = S.lacking(g, me), cost = list.length ? S.price.age(g, me, my.age + 1) : 0; const h = list.length ? `<b>${next.name} age</b><small>${left ? `Do any ${r.of} of these, then pay ${cost} gold` : my.gold >= cost ? 'Ready: press N' : `Save up ${cost} gold, then press N`}</small><ul>${list.map(q => `<li class="${q.done ? 'done' : !left ? 'spare' : ''}"><span>${q.text}</span><em>${q.done ? '✓' : `${q.have}/${q.n}`}</em></li>`).join('')}</ul>` : ''; if (h === needsDrawn) return;
    const ticks = a => (a.match(/class="done"/g) || []).length; if (h && needsDrawn.startsWith(`<b>${next.name}`) && ticks(h) > ticks(needsDrawn)) { Sound.ui('coin', 1.6); note(left ? `One step closer to the ${next.name} age` : `You can advance to the ${next.name} age`, 3000); } needsDrawn = h; el.hidden = !h; el.innerHTML = h;
  }
  // my secret goal, under the small map. The other player only hears that I reached one
  let goalDrawn = '', met0 = null; const STAR = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2.500l2.900 6.100 6.600.900-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.900z" fill="#ffd54a"/></svg>';
  function goal() {
    const q = g.players[me].goal, el = $('goal'), sum = g.players.map(p => p.tally.goals); if (met0) { if (sum[me] > met0.sum[me]) { note(`Secret goal reached: +${met0.pay} gold`, 5000); Sound.fanfare('take'); } if (sum[1 - me] > met0.sum[1 - me]) note(`${rivalName()} reached a secret goal`, 5000); } met0 = { sum, pay: q.k ? q.pay : met0 ? met0.pay : 0 };
    const show = !!q.k && !ended && !(g.draft.t > 0), G = show && S.GOALS[q.k], have = Math.min(q.n, q.have), h = show ? `${STAR}<span><small>Secret goal: ${q.pay} gold</small><b>${S.goalText(g, me)}</b>${q.n > 1 ? `<i><u style="width:${Math.round(have / q.n * 100)}%"></u></i><small>${G.hold ? `${have} of ${q.n} seconds` : `${have} of ${q.n}`}</small>` : ''}</span>` : ''; if (h === goalDrawn) return; const fresh = show && !goalDrawn.includes(S.goalText(g, me)); goalDrawn = h; el.hidden = !show; el.innerHTML = h; if (fresh) { el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh'); }
  }
  function hud() {
    const r = S.rules(g, me), p = g.players[me], pct = i => Math.ceil(g.spots[i].hp / g.spots[i].max * 100) + '%';
    tips(); text($('gold'), `Gold ${Math.floor(p.gold)} (+${S.income(g, me).toFixed(1)} a second)`); news(); text($('army'), `Troops ${S.count(g, me)} of ${S.room(g, me)}`); const [crew, idle] = workers(); sky(); text($('crew'), `Builders ${crew}${crew && idle ? ` (${idle} free)` : ''}`); corner(); draft(); goal(); climb();
    text($('mine'), 'Your HQ ' + pct(me)); $('mine').style.color = css(mine); $('theirs').style.color = css(theirs); bars(); text($('theirs'), (solo ? 'Bot' : Net.rival) + ' HQ ' + pct(1 - me));
    const now = performance.now();
    if (!solo && !ended && Net.silent() > 3000) note(`Waiting for ${Net.rival}${Net.silent() > 10000 ? ` (${Math.round(Net.silent() / 1000)}s). They can still come back` : ''}`, 400);
    else if (now > noteT) { const q = near(); text($('note'), q >= 0 && q !== picked && !tool && !mode ? 'F: open ' + S.rules(g, me).spots[g.spots[q].k].name : ''); }
  }
  // ---------- the bars: what to build, which troops are picked, and the upgrade to pick ----------
  /* mode: '' (troops), 'build' or 'train'. tool: what the next click on the ground does, as a move without its square.
     Number keys follow the mode: a piece, a troop to train, or a group of troops. */
  let mode = '', tool = null, barDrawn = '', sideDrawn = '', cardsDrawn = '', theirPaths = ''; const groups = new Map();
  let turn = null;                                  // how the building in hand is turned, null: by itself, to fit its neighbours
  const same = (a, b) => a && b && a.t === b.t && a.k === b.k, setTool = q => { if (!same(q, tool)) turn = null; tool = q; if (tool) { picked = pieceAt = -1; panel(); } bars(); };
  const GROUPS = ['Earn gold', 'Army and base', 'Walls', 'Guns', 'Land']; let group = 0; const groupOf = P => P.income ? 0 : P.dmg && !P.uses || P.heal || P.aura || P.room && P.range ? 3 : P.base || P.room || P.mult || P.sight ? 1 : 2;
  const unit = id => g.units.find(u => u.id === id), alive = n => (groups.get(n) || []).filter(unit);
  // squads: a troop is in one at most. A click on any of them picks the whole squad
  const squadWith = id => { for (const [n, a] of groups) if (a.includes(id)) return n; return 0; }, squadOf = list => { const n = list.length && squadWith(list[0].id); return n && list.length === alive(n).length && list.every(u => groups.get(n).includes(u.id)) ? n : 0; };
  function makeSquad(n, a) { for (const [k, list] of groups) groups.set(k, list.filter(id => !a.includes(id))); groups.set(n, a); for (const k of [...groups.keys()]) if (!alive(k).length) groups.delete(k); const crew = a.every(id => S.rules(g, me).troops[unit(id).k].builds); note(`Squad ${n}: ${a.length} ${crew ? 'builders' : 'troops'}. Click any of them to pick them all`, 3000); bars(); }
  function tools() {                                  // what can be built in the open tab: [tool, name, price, key]
    const r = S.rules(g, me), a = g.players[me].age, list = [...Object.keys(r.pieces).filter(k => r.pieces[k].age <= a && S.opened(g, me, k) && groupOf(r.pieces[k]) === group).map(k => [{ t: 'build', k }, r.pieces[k].name, r.pieces[k].limit && S.owned(g, me, k) >= r.pieces[k].limit ? 'max' : S.price.piece(g, me, k)]), ...(group === 4 ? ['bridge', 'trench', 'burn'] : []).map(k => [{ t: k }, r.tools[k].name, S.price.tool(g, me, k)])];
    list.forEach((q, i) => q.push(i < 9 ? i + 1 : '')); if (group < 4) list.push([{ t: 'up' }, 'Upgrade', '', 'U']); list.push([{ t: 'remove' }, 'Sell', '', 'X']); return list;
  }
  function about() {                                  // one line on the tool in hand
    if (!tool) return 'Pick what to build, or click a building to repair, upgrade or sell it'; const P = tool.t === 'build' && S.rules(g, me).pieces[tool.k];
    if (P) return does(tool.k, 0) + (P.limit ? `. You have ${S.owned(g, me, tool.k)} of ${P.limit}` : '') + (P.base ? '. Only in your base' : '') + (WALLS.has(tool.k) ? '. Drag to draw a wall' : '');
    return { bridge: 'Troops can cross the stream there. Both sides can use it', trench: 'Slows everybody down', burn: 'Opens the way through a forest, and hurts whoever hides in it', up: 'Click your buildings to make them one level better', remove: 'Click your buildings to sell them: half the gold back', power: (S.rules(g, me).power || {}).text }[tool.t];
  }
  let look4 = ''; function role(k, r = S.rules(g, me)) {      // what a troop is good at, in a few words
    const q = r.troops[k], a = Object.entries(q.strong || {}).filter(([, v]) => v > 1).map(([e, v]) => `${v} times the damage to ${KIND[e]}`); if (q.splash) a.push('hits groups'); if (q.breaks) a.push('breaks guns and walls'); if (q.siege >= 1) a.push('hurts the headquarters'); if (q.heals) a.push('heals troops near it'); if (q.aura) a.push('troops near it fight harder'); if (q.hides) a.push('can\'t be seen until it is close'); if (q.builds) return `${q.name}: builds, repairs, upgrades and sells what you tell it to`; if (q.flies) a.push('flies over walls'); if (q.moves) a.push('shoots while it moves'); if (q.range >= 10 && !q.splash) a.push('shoots far'); if (q.speed > 6) a.push('fast'); if (q.limit) a.push(`at most ${q.limit}`);
    return `${q.name}: ${a.join(', ') || 'cheap all-rounder'}`;
  }
  const trainable = () => { const r = S.rules(g, me); return Object.keys(r.troops).filter(k => !r.troops[k].free && !S.banned(g, me, k) && r.troops[k].age <= g.players[me].age && S.opened(g, me, k)); };
  function bars() {
    const crew = hands().length; if (mode === 'build' && !crew && workers()[0]) { mode = ''; tool = null; } else if (!mode && !tool && crew && crew === army().length) mode = 'build';      // the build menu belongs to the builders
    const r = S.rules(g, me), my = g.players[me], list = army().map(unit), kinds = {}; for (const u of list) kinds[u.k] = (kinds[u.k] || 0) + 1; const calm = list.length && list.every(u => u.hold); let h = '';
    const open = picked >= 0 || pieceAt >= 0; if (mode === 'build' && open && !tool) h = '';      // one thing at a time: what is open, or what to build
    else if (mode === 'build') h = `<p>${about()}</p>${workers()[0] ? '' : `<p class="warn">Nobody can build yet. <button data-train="builder">Train a builder <small>${S.price.troop(g, me, 'builder')}</small></button></p>`}<div class="bits tabs">${GROUPS.map((n, i) => `<button data-group="${i}" class="${i === group ? 'on' : ''}">${n}</button>`).join('')}${key('Tab')}</div><div class="bits pics">${tools().map(([q, n, c, k]) => `<button data-tool='${JSON.stringify(q)}' class="${same(tool, q) ? 'on' : ''} ${+c > my.gold ? 'poor' : ''} ${q.t === 'build' ? '' : 'flat'}">${key(k)}${q.t === 'build' ? photo(q.k) : ''}<b>${n}</b><small>${c}</small></button>`).join('')}</div>`;
    else if (tool) h = `<p>${about()}</p>`;
    else if (mode === 'train') {
      const to = my.rally, place = to && (to.i === undefined ? 'the flag' : r.spots[g.spots[to.i].k].name);
      if (!S.drill(g, me)) { const H = r.pieces[r.hall], on = g.pieces.some(p => p.s === me && p.k === r.hall); h = `<p class="warn">${on ? `Your ${H.name} isn't finished yet. Troops are trained there` : `To train troops you need this building in your base: ${H.name}`} ${on ? '' : `<button data-hall="1">Build it <small>${S.price.piece(g, me, r.hall)}</small></button>`}</p>`; } h += `<p>${look4 && r.troops[look4] ? role(look4) : ''}</p><p>${to ? `New troops go to ${place}` : 'Right click the ground to choose where new troops go'}</p><div class="bits pics">${trainable().map((k, i) => { const no = S.why(g, me, { t: 'train', k }); return `<button data-train="${k}" class="${no ? 'poor' : ''}">${key(i < 9 ? i + 1 : '')}${face(me, k)}<b>${r.troops[k].name}</b><small>${no && !/gold/.test(no) ? no : S.price.troop(g, me, k)}</small></button>`; }).join('')}${to ? '<button data-do="stay" class="flat"><b>Remove the flag</b></button>' : ''}</div>`;
    }
    const squad = list.length > 1 && squadOf(list), team = list.length < 2 ? '' : squad ? `<button data-do="split">Break up squad ${squad}</button>` : groups.size < 9 || alive(9).length === 0 ? '<button data-do="squad" title="One click on any of them picks them all">Make a squad</button>' : '';
    if (mode === 'build' && team && !tool) h += `<div class="bits">${team}</div>`;      // builders can be a squad too. The numbers pick buildings here, so its number works once the menu is closed
    if (list.length && mode !== 'build' && !tool) h += `<p>Double click where they should go, or an enemy to attack</p><div class="bits"><button data-do="hold" title="They fight, but don't run after enemies">${key('G')}${calm ? 'Chase enemies' : 'Stay here'}</button><button data-do="back" title="They run to your headquarters without fighting">${key('C')}Run home</button>${team}<button data-do="none" aria-label="Unselect">✕</button></div>`;
    const sets = (mode && mode !== 'build') || tool ? [] : [...groups.keys()].sort().filter(n => alive(n).length); if (sets.length) h += `<div class="bits pics squads">${sets.map(n => { const a = alive(n).map(unit), c = {}; for (const u of a) c[u.k] = (c[u.k] || 0) + 1; return `<button data-set="${n}" class="${squad === n ? 'on' : ''}">${mode ? '' : key(n)}${face(me, Object.keys(c).sort((x, y) => c[y] - c[x])[0])}<b>Squad ${n}</b><small>${a.length}</small></button>`; }).join('')}</div>`;
    h += `<div class="bits"><button data-do="build" class="${mode === 'build' ? 'on' : ''}">${key('B')}Build</button><button data-do="train" class="${mode === 'train' ? 'on' : ''}">${key('T')}Train</button><button data-do="all">${key('Q')}Pick all troops</button></div>`;
    if (h !== barDrawn) { barDrawn = h; $('bar').innerHTML = h; $('hud').classList.toggle('full', !!mode && !(open && mode === 'build' && !tool)); $('hud').style.setProperty('--bar', $('bar').offsetHeight + 'px'); }
    // the kingdom's own two buttons: the next age, and the country's power
    const next = r.ages[my.age + 1], P = r.power, side = (next ? my.aging ? `<button disabled>${next.name} age in ${Math.ceil(my.aging)}s</button>` : `<button data-do="age" title="Brings ${opens(my.age + 1)}" class="${S.lacking(g, me) || S.price.age(g, me, my.age + 1) > my.gold ? 'poor' : ''}">${key('N')}Next age: ${next.name}<small>${S.price.age(g, me, my.age + 1)}</small></button>` : '') + (P && my.age >= P.age && !S.banned(g, me, 'power') ? `<button data-do="power" class="${tool && tool.t === 'power' ? 'on' : ''} ${my.cool > 0 ? 'poor' : ''}">${key('V')}${P.name}<small>${my.cool > 0 ? Math.ceil(my.cool) + 's' : 'ready'}</small></button>` : '');
    if (side !== sideDrawn) { sideDrawn = side; $('side').innerHTML = side; }
    const age = S.picking(g, me), c = age ? `<b>${r.ages[age].name} age: pick one upgrade</b><div>${r.paths[age].map((p, n) => `<button data-pick="${n}"><b>${p.name}</b><small>${p.text}</small></button>`).join('')}</div>` : ''; if (c !== cardsDrawn) { cardsDrawn = c; $('cards').innerHTML = c; $('cards').hidden = !c; }
    const o = 1 - me, now = g.players[o].paths.join(); if (now !== theirPaths) { if (theirPaths) { const i = g.players[o].paths.findIndex((n, q) => String(n) !== theirPaths.split(',')[q]), p = S.rules(g, o).paths[i]; if (p && p[g.players[o].paths[i]]) note(`${solo ? 'Bot' : Net.rival} picked ${p[g.players[o].paths[i]].name}`, 4000); } theirPaths = now; }
  }
  /* The first match: one thing to do at a time, until all are done. [what to do, is it done?] */
  const TIPS = [
    [() => `Build this first, to train troops: ${S.rules(g, me).pieces[S.rules(g, me).hall].name}. Press B, pick it and click in your base`, () => !!S.drill(g, me) || g.pieces.some(p => p.s === me && p.k === S.rules(g, me).hall)],
    ['Press Q to pick your troops, then double click the gold mine ahead', () => S.held(g, me, 'gold') > 0 || g.units.some(u => u.s === me && u.to > 1)],
    ['Click a builder or press B, pick something that earns gold, then click where it should go', () => g.pieces.some(p => p.s === me && S.rules(g, me).pieces[p.k] && S.rules(g, me).pieces[p.k].income)],
    ['Press T, then 1, to train more troops', () => g.players[me].tally.trained > 0],
    ['Take more spots. Gold mines earn gold, and barracks train troops too', () => g.spots.filter((p, i) => i > 1 && p.o === me).length > 3],
    ['Save up for the next age (N). It brings better troops', () => g.players[me].age > 0 || g.players[me].aging > 0],
    ['Only heavy troops really hurt a headquarters. Gather them and attack together', () => g.spots[1 - me].hp < g.spots[1 - me].max * .95]
  ];
  let tip = 0; try { tip = +localStorage.getItem('ink-kingdoms-tip') || 0; } catch (e) { /* private window */ }
  const learnt = n => { tip = n; try { localStorage.setItem('ink-kingdoms-tip', n); } catch (e) { /* private window */ } };
  function tips() { if (g.draft.t > 0) { $('tip').hidden = true; return; } while (TIPS[tip] && TIPS[tip][1]()) learnt(tip + 1); const t = TIPS[tip]; $('tip').hidden = !t || ended || !$('cards').hidden; if (t) text($('tipText'), typeof t[0] === 'function' ? t[0]() : t[0]); }
  $('tipX').onclick = e => { e.target.blur(); learnt(TIPS.length); tips(); };
  const setMode = m => { mode = m; tool = null; if (m === 'build') { const q = pieceAt >= 0 && here(pieceAt); if (!hands().length) { if (workers()[0]) hire(q || (picked >= 0 ? g.spots[picked] : you)); else chosen.clear(); } else for (const id of army()) if (!hands().includes(id)) chosen.delete(id); panel(); } else if (m) { picked = pieceAt = -1; panel(); } bars(); };
  const choose = ids => { setMode(''); chosen.clear(); for (const id of ids) chosen.add(id); if (chosen.size) Sound.ui('pickup'); picked = pieceAt = -1; panel(); bars(); }, all = () => choose(g.units.filter(u => u.s === me && !S.rules(g, me).troops[u.k].builds).map(u => u.id));
  const openTab = n => { group = (n + GROUPS.length) % GROUPS.length; picked = pieceAt = -1; panel(); setTool(null); }, shut = () => { picked = pieceAt = -1; panel(); bars(); };
  const DO = {
    build: () => { if (mode !== 'build') setMode('build'); else if (picked >= 0 || pieceAt >= 0) shut(); else { chosen.clear(); setMode(''); } }, train: () => setMode(mode === 'train' ? '' : 'train'), all, none: () => chosen.clear(), back: () => { const a = army(); if (a.length && order({ t: 'move', u: a, i: me, run: true })) note('Falling back to your headquarters without fighting'); }, stay: () => order({ t: 'rally' }), age: () => order({ t: 'age' }),
    squad: () => { const a = army(); let n = 1; while (n < 9 && alive(n).length) n++; if (a.length) makeSquad(n, a); }, split: () => { const n = squadOf(army().map(unit)); if (n) { groups.delete(n); note(`Squad ${n} broken up`); bars(); } },
    hold: () => { const a = army(); if (a.length) order({ t: 'stance', u: a, hold: !a.every(id => unit(id).hold) }); },
    power: () => { const on = tool && tool.t === 'power', P = S.rules(g, me).power; if (!P) return; if (on) { setMode(''); return; } const my = g.players[me], no = my.cool > 0 ? 'Ready in ' + Math.ceil(my.cool) + 's' : my.age < P.age ? 'Needs ' + S.rules(g, me).ages[P.age].name : ''; if (no) { note(no); Sound.ui('no'); } else if (P.kind === 'rush') order({ t: 'power' }); else { setMode(''); setTool({ t: 'power' }); } }
  };
  const tapBar = e => {
    const b = e.target.closest('button'); if (!b || b.disabled || (e.type === 'click' && e.detail)) return; const d = b.dataset;
    if (d.tool) setTool(JSON.parse(d.tool)); else if (d.hall) { const k = S.rules(g, me).hall; if (hands().length || hire(g.spots[me])) { setMode('build'); openTab(1); setTool({ t: 'build', k }); } } else if (d.group) openTab(+d.group); else if (d.pick) order({ t: 'pick', n: +d.pick }); else if (d.train) { look4 = d.train; order({ t: 'train', k: d.train }); } else if (d.set) choose(alive(+d.set)); else if (d.kind) { for (const id of army()) if (unit(id).k !== d.kind) chosen.delete(id); } else if (d.do) DO[d.do](); bars();
  };
  for (const id of ['bar', 'cards', 'side']) { $(id).addEventListener('pointerdown', tapBar); $(id).addEventListener('click', tapBar); }
  $('bar').addEventListener('pointerover', e => { const b = e.target.closest('[data-train]'); if (b && b.dataset.train !== look4) { look4 = b.dataset.train; bars(); } });
  // ---------- bottom left: who is picked, and who is being trained ----------
  const busyWith = us => { const at = us.find(u => u.job), n = Math.max(...us.map(u => u.jobs.length)), q = at && (at.job > 0 ? g.pieces.find(p => p.id === at.job) : g.spots[-at.job]), r = S.rules(g, me); return !q ? 'Nothing to do. Pick what to build, or click a building' : `${q.q ? 'Improving' : q.t > 0 ? 'Building' : q.up > 0 ? 'Upgrading' : q.out > 0 ? 'Selling' : 'Repairing'}: ${(q.q ? r.spots : r.pieces)[q.k].name}${n ? `, then ${n} more` : ''}`; };
  let infoDrawn = '', queueDrawn = ''; function corner() {
    let h = ''; const foe = watched && seen.has(watched) && unit(watched), list = foe ? [foe] : army().map(unit), by = {}; for (const u of list) (by[u.k] = by[u.k] || []).push(u); const kinds = Object.keys(by);
    if (kinds.length === 1) {
      const k = kinds[0], us = by[k], s = us[0].s, r = S.rules(g, s), K = r.troops[k], hp = us.reduce((a, u) => a + u.hp, 0), max = us.reduce((a, u) => a + u.max, 0), good = Object.entries(K.strong || {}).filter(([, v]) => v > 1).map(([e]) => KIND[e]), part = hp / max, n = us.length === 1 && s === me && squadWith(us[0].id); if (K.breaks) good.push('walls and guns'); if (K.siege >= 1) good.push('headquarters');
      const extra = [K.heals && 'Heals troops near it', K.aura && 'Troops near it fight harder', K.splash && 'Hits whole groups', K.hides && 'Can\'t be seen until it is close', K.flies && 'Flies over walls', K.moves && 'Shoots while it moves'].filter(Boolean);
      h = `<div class="face">${face(s, k)}</div><div><b>${us.length > 1 ? us.length + ' × ' : ''}${K.name}</b>${s === me ? n ? ` <em>squad ${n}</em>` : '' : ' <em class="foe">enemy</em>'}<p class="work hp"><i style="width:${Math.round(part * 50) * 2}%;background:${part > .6 ? '#3fae55' : part > .3 ? '#dfa32c' : '#d1473d'}"></i><span>${Math.ceil(hp)} of ${Math.round(max)} health</span></p>${K.builds ? `<p>${busyWith(us)}</p>` : `<dl><dt>Damage</dt><dd>${Math.round(K.dmg * S.force(g, s))} every ${K.rate}s</dd><dt>Reach</dt><dd>${K.range < 4.5 ? 'close up' : Math.round(K.range * 1) + ' m'}</dd><dt>Speed</dt><dd>${(v => v < 4 ? 'slow' : v < 6.2 ? 'normal' : v < 8.2 ? 'fast' : 'very fast')(K.speed * S.haste(g, s))}</dd></dl>${mired(us, K)}${s === me ? covert(us) : ''}${good.length ? `<p>Good against ${good.join(', ')}</p>` : ''}${extra.length ? `<p>${extra.join('. ')}</p>` : ''}`}</div>`;
    } else if (kinds.length) h = `<div class="bits pics">${kinds.map(k => { const us = by[k], part = us.reduce((a, u) => a + u.hp, 0) / us.reduce((a, u) => a + u.max, 0); return `<button data-kind="${k}" title="Pick only these">${face(me, k)}<b>${S.rules(g, me).troops[k].name}</b><small>${us.length}</small><i class="hpline" style="width:${Math.round(part * 20) * 5}%"></i></button>`; }).join('')}</div>`;
    if (h !== infoDrawn) { infoDrawn = h; $('info').innerHTML = h; $('info').hidden = !h; }
    // the ones in training first, then those who wait
    const now = [], wait = []; g.spots.forEach((p, i) => { if (p.o === me) p.q.forEach((k, n) => (n ? wait : now).push({ i, n, k, p })); }); const most = 9, show = now.concat(wait).slice(0, most), rest = now.length + wait.length - show.length, key2 = show.map(q => q.i + q.k + q.n + face(me, q.k)).join() + rest;
    if (key2 !== queueDrawn) { queueDrawn = key2; $('queue').hidden = !show.length; $('queue').innerHTML = show.map(q => `<button data-c='${JSON.stringify({ t: 'cancel', i: q.i, n: q.n })}' class="${q.n ? '' : 'now'}" title="${S.rules(g, me).troops[q.k].name}${q.n ? ', waiting' : ', in training'}. Click to cancel">${face(me, q.k)}${q.n ? '' : '<u><i></i></u>'}</button>`).join('') + (rest > 0 ? `<span>+${rest}</span>` : ''); }
    const lines = $('queue').querySelectorAll('u>i'); now.slice(0, lines.length).forEach((q, n) => { lines[n].style.width = Math.min(100, 100 * q.p.t / S.trainTime(g, me, q.k, q.p)) + '%'; });
  }
  for (const id of ['queue']) { $(id).addEventListener('pointerdown', press); $(id).addEventListener('click', press); } for (const t of ['pointerdown', 'click']) $('info').addEventListener(t, tapBar);
  // ---------- what just happened: spots won and lost, new ages, enemies in my base ----------
  let bannerT = 0; function banner(title, list) { const el = $('banner'), b = document.createElement('b'), p = document.createElement('p'); b.textContent = title; p.textContent = list.join(' · '); el.replaceChildren(b, p); el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(bannerT); bannerT = setTimeout(() => { el.hidden = true; }, 5200); }
  const tell = () => Sound.scene(g ? { nation: g.nations[me], age: g.players[me].age, rival: g.nations[1 - me] } : { nation, menu: true });
  let old = null; function news() {
    const now = { o: g.spots.map(p => p.o), ages: g.players.map(p => p.age), hp: g.spots[me].hp, in: g.units.some(u => u.s !== me && seen.has(u.id) && S.inBase(g, me, u)), hit: old ? old.hit : 0 }, r = S.rules(g, me), t = performance.now();
    if (old) {
      if (now.hp < old.hp - 5 && t - old.hit > 12000) { now.hit = t; note('Your headquarters is under attack', 4000); Sound.ui('alarm'); } else if (now.in && !old.in && t - old.hit > 12000) { now.hit = t; note('Enemy troops in your base', 4000); Sound.ui('alarm', .8); }
      now.o.forEach((o, i) => { if (o === old.o[i]) return; const name = r.spots[g.spots[i].k].name; if (o === me) note(name + ' taken', 2500); else if (old.o[i] === me) { note('You lost a ' + name.toLowerCase(), 4000); Sound.ui('alarm', .6); } });
      if (now.ages[me] > old.ages[me]) { tell(); Sound.fanfare('age'); const A = r.ages[now.ages[me]], free = {}; for (const k of A.gift || []) free[k] = (free[k] || 0) + 1; banner(`${A.name} age`, [...(A.boon ? [`${A.boon.name}: ${A.boon.text}`] : []), ...(A.gift ? ['These join you: ' + Object.entries(free).map(([k, n]) => `${n} × ${r.troops[k].name}`).join(', ')] : []), 'New: ' + brings(now.ages[me]).join(', ')]); } if (now.ages[1 - me] > old.ages[1 - me]) note(`${solo ? 'Bot' : Net.rival} reached the ${S.rules(g, 1 - me).ages[now.ages[1 - me]].name} age`, 4000);
    } old = now;
  }
  // the square under the mouse, and the see-through block that shows whether something can go there
  const ray = new T.Raycaster(), flat = new T.Plane(new T.Vector3(0, 1, 0), 0), spotOn = new T.Vector3(), aim = (x, y) => ray.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam);
  const ground = (x, y) => { aim(x, y); const p = ray.ray.intersectPlane(flat, spotOn); return p && Math.abs(p.x) < S.W && Math.abs(p.z) < S.H ? S.at(p.x, p.z) : -1; };
  const ghost = new T.Mesh(BOX, mark({ opacity: .4 })), mouse = { x: 0, y: 0, in: false }; ghost.visible = false; scene.add(ghost); const target = new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), mark({ color: 0xff3020, opacity: .35 })); target.visible = false; scene.add(target);
  const YES = new T.Color(.7, 1.5, .7), NO = new T.Color(1.9, .5, .5);
  const tooFar = c => { const p = S.mid(c); return Math.hypot(p.x - you.x, p.z - you.z) > REACH; };
  /* Buildings fit in by themselves: with their back to a wall, or the same way as the ones next to them */
  function fitting(c, k) {
    if (c < 0 || WALLS.has(k)) return 0; const x = c % S.COLS, N = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => [x + i >= 0 && x + i < S.COLS ? here(c + i + j * S.COLS) : null, i, j]).filter(q => q[0] && q[0].s === me && q[0].k !== 'bridge');
    const twin = N.find(q => q[0].k === k) || null; if (twin) return twin[0].r; const w = N.find(q => WALLS.has(q[0].k)); if (w) { const ry = Math.atan2(-w[1], -w[2]) - facing({ s: me, k }); return ((Math.round(ry / (Math.PI / 2)) % 4) + 4) % 4; } const n = N.find(q => !WALLS.has(q[0].k)); return n ? n[0].r : 0;
  }
  // the squares the building in hand would go to: one, or a row while dragging. Free ones and those where it fits in
  function plan(c) {
    const k = tool.k, all = drag && drag.does === 'row' && drag.from >= 0 ? J.row(drag.from, c) : [c], u = hands(), price = S.price.piece(g, me, k), r = all.length > 1 && turn === null ? fitting(all[0], k) : turn === null ? fitting(c, k) : turn; let gold = g.players[me].gold; const most = S.rules(g, me).pieces[k].limit || 999; let have = S.owned(g, me, k);
    return all.map(c => { const q = here(c), skip = all.length > 1 && q && q.s === me && !S.fits(S.rules(g, me), q, k), o = { t: 'build', k, c, r, u }; let no = S.why(g, me, o); if (!no && (gold < price || have >= most)) no = gold < price ? 'Not enough gold for all of it' : 'You have all you can have'; if (!no) { gold -= price; have++; } return { c, o, no, skip }; });
  }
  function drawGhost() {
    ghost.visible = target.visible = false; if (!tool || !mouse.in) return; const c = ground(mouse.x, mouse.y); if (c < 0) return; const p = S.mid(c);
    if (tool.t === 'power') { const r = S.rules(g, me).power.radius || 4; target.visible = true; target.position.set(p.x, .3, p.z); target.scale.set(r, 1, r); return; }
    const say = (t, ms = 150) => { if (performance.now() > noteT - ms) note(t, ms); };
    if (tool.t === 'build') {                         // it says why not
      const list = plan(c).filter(q => !q.skip), P = S.rules(g, me).pieces[tool.k], far = P.range || (P.aura && P.aura.range), fine = list.filter(q => !q.no), at = new Set(list.map(q => q.c)), near = J.make([...fog.pieces.filter(q => !at.has(q.c)), ...list.map(q => ({ c: q.c, s: me, k: tool.k }))], kindOf);
      for (const q of list) { const e = S.mid(q.c), st = stands(me, tool.k, q.c, q.o.r, g.players[me].age, 0, near), state = { t: clock, n: 0, w: 0, st: 0, roll: 0, h: 9, a: 0, open: 1, color: side(me), calm: true }, tint = q.no ? NO : YES; fx.model(st.m, { x: e.x, z: e.z, s: 1.01, ry: st.ry }, state, 2, tint); for (const a of st.arms) fx.model(a, { x: e.x, z: e.z, s: 1, ry: 0 }, state, 2, tint); }
      if (list.length < 2) { ghost.visible = true; ghost.position.set(p.x, .08, p.z); ghost.scale.set(2.5, .1, 2.5); ghost.material.color.set(list[0] && list[0].no ? 0xe03020 : 0x30d050); } if (far && list.length < 2) fx.line(p.x, p.z, far, 0xffffff);
      const bad = list.find(q => q.no); if (list.length > 1) note(`${fine.length} × ${P.name}, ${fine.length * S.price.piece(g, me, tool.k)} gold${bad ? '. ' + bad.no : ''}`, 150); else if (bad) say(bad.no); return;
    }
    const low = tool.t !== 'up' && tool.t !== 'remove', no = low && tooFar(c) ? 'Too far away: walk closer' : S.why(g, me, withCrew(Object.assign({ c }, tool))); ghost.visible = true; ghost.position.set(p.x, low ? .3 : 1, p.z); ghost.scale.set(2.5, low ? .6 : 2, 2.5); ghost.material.color.set(no ? 0xe03020 : 0x30d050); if (no && !/Nothing of yours/.test(no)) say(no);
  }
  function placeRow(c) {                              // the mouse button was let go: builders put these up, one after the other
    const list = c < 0 ? [] : plan(c).filter(q => !q.skip), now = performance.now(); let n = 0; for (const q of list) if (!q.no && (here(q.c) || !(lately.get(q.c) > now)) && order(q.o, true)) { lately.set(q.c, now + 700); n++; }
    if (n) Sound.ui('go'); else if (list[0] && list[0].no) { note(list[0].no); Sound.ui('no'); } const P = S.rules(g, me).pieces[tool.k]; if (n && P.limit && S.owned(g, me, tool.k) >= P.limit) setTool(null);
  }
  const lately = new Map();                         // squares just ordered: online it takes a moment until they are there
  function place(c, quiet, did) {
    const now = performance.now(); if (c < 0 || lately.get(c) > now || (did && did.has(c))) return; if (did) did.add(c); if (tool.t === 'power') { if (order({ t: 'power', c })) setMode(''); return; }      // did: one drag does a square only once
    const crew = tool.t === 'up' || tool.t === 'remove'; if (crew && !here(c)) return; if (!crew && tooFar(c)) { if (!quiet) note('Too far away: walk closer'); return; } if (order(withCrew(Object.assign({ c }, tool)), quiet)) lately.set(c, now + 700);
  }
  // troops on the screen
  const onScreen = u => { const v = troops.get(u.id); if (!v) return null; const p = new T.Vector3(v.position.x, 1, v.position.z).project(cam); return p.z < 1 ? [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight] : null; };
  /* the way my picked troops will walk, and where they will stand. Troops that go to the same place from about the same spot share one line */
  const routes = window.Routes(lens), GO = 0x4dff8a, HIT = 0xff5a3c; lens.over = routes.scene; let routed = -9, ordered = -9; function drawRoutes() {
    routes.draw(clock); if (clock - routed < .2) return; routed = clock; const list = [], sets = new Map(), fresh = clock - ordered < 1.2; if (!ended) for (const id of chosen) { let u = unit(id); if (!u || u.s !== me || u.hp <= 0) continue; if (u.job) { if (u.own) continue; const p = u.job > 0 ? g.pieces.find(q => q.id === u.job) : g.spots[-u.job]; if (!p) continue; u = Object.assign({}, u, { aim: 0, to: u.job > 0 ? -1 : -u.job, c: u.job > 0 ? p.c : 0, slot: -2, ox: 0, oz: 0, then: [], works: true }); } const key = `${u.aim}/${u.to}/${u.to < 0 && !u.aim ? u.slot < 0 ? u.ox + ',' + u.oz : '' : ''}/${u.to < 0 ? u.c : ''}/${Math.round(u.x / 18)},${Math.round(u.z / 18)}/${u.then.length}`; if (!sets.has(key)) sets.set(key, []); sets.get(key).push(u); }
    for (const us of sets.values()) { if (list.length > 24) break; let x = 0, z = 0; for (const u of us) { x += u.x / us.length; z += u.z / us.length; } const u = us.reduce((a, b) => S.dist(a, { x, z }) < S.dist(b, { x, z }) ? a : b), legs = S.route(g, u); legs.forEach((q, i) => { const a = q.pts[0], e = q.pts[q.pts.length - 1], far = Math.hypot(a[0] - e[0], a[1] - e[1]), at = q.spot >= 0; if (!i && far < (at ? S.NEAR : 3) + (fresh ? -2 : 0)) return; const same = list.find(o => o.soft === i > 0 && Math.hypot(o.end[0] - e[0], o.end[1] - e[1]) < 5); list.push({ pts: q.pts, end: e, color: u.works ? 0xffd54a : q.foe ? HIT : GO, one: !!same, r: same ? 0 : at ? S.NEAR : Math.min(6, 1.4 + Math.sqrt(us.length) * .7), y: at ? 7 : .4, soft: i > 0 }); }); }
    routes.show(list);
  }
  const pips = []; function pip(x, z, color = 0x40e060) { const m = new T.Mesh(ring.geometry, mark({ color })); m.position.set(x, .3, z); m.life = .5; scene.add(m); pips.push(m); }
  function drawPips(dt) { for (let i = pips.length - 1; i >= 0; i--) { const m = pips[i]; m.life -= dt; m.scale.setScalar(Math.max(.01, m.life * .5)); m.material.opacity = m.life * 2; if (m.life <= 0) { scene.remove(m); m.material.dispose(); pips.splice(i, 1); } } }
  // what is at this place on the screen: { foe: an enemy troop or piece }, { i: a spot } or { c: a square }
  function what(x, y) {
    let best = 24, foe = null;
    for (const q of g.units) if (q.s !== me && seen.has(q.id)) { const p = onScreen(q), d = p ? Math.hypot(p[0] - x, p[1] - y) : 99; if (d < best) { best = d; foe = q; } }
    aim(x, y); const h = ray.intersectObjects(solidSpots(true))[0], theirs = new Map(); for (const p of fog.pieces) if (p.s !== me && built.has(p.id)) theirs.set(built.get(p.id).o, p);
    if (!foe) { const b = ray.intersectObjects([...theirs.keys()], true)[0]; if (b && (!h || b.distance < h.distance)) { let o = b.object; while (o && !theirs.has(o)) o = o.parent; foe = theirs.get(o); } }
    return foe ? { foe } : h ? { i: h.object.spot } : { c: ground(x, y) };
  }
  // the picked troops do what is there: attack it, take or guard that spot, or go there. Without troops, while training: new troops go there
  function sendTo(x, y, later) {                      // later: after what they are doing now
    const own = hands().length ? mineAt(x, y) : -1; if (own >= 0 && toWork(own, 0, later)) return; const u = army(), { foe, i, c } = what(x, y); if (!foe && i !== undefined && toWork(undefined, i, later) && hands().length === u.length) return; const p = foe || (i === undefined ? c >= 0 && S.mid(c) : fog.spots[i]); if (!p) return;
    if (!u.length) { if ((mode === 'train' || picked === me) && !foe && order(i === undefined ? { t: 'rally', c } : { t: 'rally', i })) { pip(p.x, p.z, 0xffd54a); note('New troops will go here'); bars(); } return; }
    const o = foe ? { t: 'attack', u, id: foe.id } : i === undefined ? { t: 'move', u, c } : { t: 'move', u, i }; if (later) { o.q = true; note('After that: ' + (foe ? 'attack' : i === undefined ? 'go there' : S.rules(g, me).spots[g.spots[i].k].name)); } if (order(o)) { ordered = clock; routed = -9; } if (!later) pip(p.x, p.z, foe || (i !== undefined && p.o === 1 - me) ? 0xff4030 : 0x40e060);
  }
  // a double click: the first click may have unpicked the troops, so they are picked again
  let first = null; function tapTwice(x, y, more) {
    const now = performance.now(), again = first && now - first.at < 380 && Math.hypot(x - first.x, y - first.y) < 12 && first.ids.length;
    if (again) { chosen.clear(); for (const id of first.ids) chosen.add(id); first = null; picked = pieceAt = -1; sendTo(x, y, more); panel(); bars(); return; }
    const twin = first && first.kind && now - first.at < 380 && Math.hypot(x - first.x, y - first.y) < 12 ? first.kind : ''; first = { at: now, x, y, ids: army() };
    const hit = tapOn(x, y, more); if (!hit) return; first = { at: now, x, y, ids: [], kind: hit };      // on my own troops a click picks one, and a double click all of that kind in view
    if (twin === hit) { for (const u of g.units) { const p = u.s === me && u.k === hit && onScreen(u); if (p && p[0] > 0 && p[1] > 0 && p[0] < innerWidth && p[1] < innerHeight) chosen.add(u.id); } first = null; bars(); }
  }
  // picked builders go and finish or repair what was clicked
  function toWork(c, i, later) { const o = Object.assign({ t: 'work', u: hands() }, c === undefined ? { i } : { c }); if (later) o.q = true; if (!o.u.length || S.why(g, me, o)) return false; order(o); ordered = clock; routed = -9; const p = c === undefined ? g.spots[i] : S.mid(c); pip(p.x, p.z, 0xffd54a); return true; }
  function mineAt(x, y) {                             // the square of my piece at this place on the screen, or -1
    aim(x, y); const own = new Map(); for (const p of g.pieces) if (p.s === me && p.k !== 'bridge' && built.has(p.id)) own.set(built.get(p.id).o, p.c);
    const h = ray.intersectObjects(solidSpots())[0], b = ray.intersectObjects([...own.keys()], true)[0]; if (!b || (h && h.distance < b.distance)) return -1; let o = b.object; while (!own.has(o)) o = o.parent; return own.get(o);
  }
  function tapOn(x, y, more) {
    let best = 20, hit = null; for (const u of g.units) if (u.s === me) { const p = onScreen(u), d = p ? Math.hypot(p[0] - x, p[1] - y) : 99; if (d < best) { best = d; hit = u; } }
    if (hit) { if (!more) chosen.clear(); if (more && chosen.has(hit.id)) chosen.delete(hit.id); else { const n = squadWith(hit.id); for (const id of n ? alive(n) : [hit.id]) chosen.add(id); } Sound.ui('pickup'); watched = 0; picked = pieceAt = -1; panel(); bars(); return hit.k; }
    let foe = null; best = 22; for (const u of g.units) if (u.s !== me && seen.has(u.id)) { const p = onScreen(u), d = p ? Math.hypot(p[0] - x, p[1] - y) : 99; if (d < best) { best = d; foe = u; } } if (foe) { watched = foe.id; if (!more) chosen.clear(); picked = pieceAt = -1; panel(); bars(); return; } watched = 0;
    const c = mineAt(x, y), h = ray.intersectObjects(solidSpots(true))[0];
    if (c >= 0) { pieceAt = c; picked = -1; toWork(c); }
    else if (h) { picked = h.object.spot; pieceAt = -1; toWork(undefined, picked); }
    else { picked = pieceAt = -1; if (!more) chosen.clear(); }
    panel(); bars();
  }

  const near = () => { let best = -1, d = 1; g.spots.forEach((p, i) => { const e = Math.hypot(p.x - you.x, p.z - you.z) / (p.k === 'hq' ? 19 : S.NEAR + 1); if (e < d) { d = e; best = i; } }); return best; };

  // ---------- controls ----------
  const playing = () => g && !ended;
  const goHome = () => { const d = me ? -1 : 1, b = g.spots[me]; Object.assign(you, { x: b.x + d * 17, y: 0, z: 0, r: d * Math.PI / 2, v: 0, up: 0 }); yaw = you.r; Object.assign(eye, { x: you.x, y: 0, z: 0, yaw }); };
  const aimed = () => { const c = mouse.in && !tool ? mineAt(mouse.x, mouse.y) : -1; return c >= 0 ? c : pieceAt; };      // my building under the mouse, or the open one
  const KEYS = {
    Space: jump, KeyE: () => { you.w = 1.5; }, KeyF: () => { const q = near(); if (q >= 0) { setMode(''); picked = q; panel(); } }, KeyB: DO.build, KeyT: DO.train, KeyQ: all, KeyG: DO.hold, KeyC: DO.back, KeyN: DO.age, KeyV: DO.power, KeyH: goHome, KeyK: () => { $('keys').hidden = !$('keys').hidden; $('sounds').hidden = true; }, KeyM: () => note(Sound.mute() ? 'Sound off' : 'Sound on'),
    Tab: () => { if (mode === 'build') openTab(group + 1); else if (!mode) setMode('build'); },
    KeyR: () => { if (tool && tool.t === 'build') { const c = mouse.in ? ground(mouse.x, mouse.y) : -1; turn = ((turn === null ? fitting(c, tool.k) : turn) + 1) % 4; Sound.ui('pickup'); return; } const c = aimed(), q = c >= 0 && here(c); if (q) order({ t: 'turn', c, r: (q.r + 1) % 4 }); },
    KeyU: () => { const c = aimed(); if (c >= 0) order({ t: 'up', c }); else if (mode === 'build') setTool({ t: 'up' }); },
    KeyX: () => { if (pieceAt >= 0) order({ t: 'remove', c: pieceAt }); else if (mode === 'build') setTool({ t: 'remove' }); },
    Escape: () => { if (!$('keys').hidden) $('keys').hidden = true; else if (tool && mode) setTool(null); else if (mode === 'build' && (picked >= 0 || pieceAt >= 0)) shut(); else if (mode || tool) { if (mode === 'build') chosen.clear(); setMode(''); } else { picked = pieceAt = -1; chosen.clear(); panel(); bars(); } }
  };
  // a number: in build mode a piece, in training one more of that troop (held down: many), else a group of troops: held down it saves the picked ones
  let held = null; const number = (n, again) => {
    if (mode === 'build') { const q = tools()[n - 1]; if (q && q[3] === n && !again) setTool(q[0]); }
    else if (mode === 'train') { const k = trainable()[n - 1]; if (k) { look4 = k; order({ t: 'train', k }, again); bars(); } }
    else if (!again) held = { n, t: setTimeout(() => { held = null; const a = army(); if (a.length) makeSquad(n, a); }, 350) };
  };
  addEventListener('keydown', e => {
    if (!playing() || /INPUT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; keys.add(e.code); if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault();
    const n = /^(Digit|Numpad)[1-9]$/.test(e.code) ? +e.code.slice(-1) : 0; if (n) number(n, e.repeat); else if (!e.repeat && KEYS[e.code]) KEYS[e.code]();
  });
  addEventListener('keyup', e => { if (held && e.code.endsWith(held.n)) { clearTimeout(held.t); const a = alive(held.n); held = null; if (playing() && a.length) choose(a); } });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); if (held) clearTimeout(held.t); held = null; });
  /* Mouse: left picks (drag: a box round troops; while building: a row of them), right drags the camera, a double click or a right click
     makes the picked troops do what is there: go, take it, or attack it. */
  addEventListener('contextmenu', e => e.preventDefault());      // the browser's own menu would pop up on every right click
  let drag = null; const box = $('box'), frameBox = (x, y) => { box.hidden = false; box.style.left = Math.min(x, drag.sx) + 'px'; box.style.top = Math.min(y, drag.sy) + 'px'; box.style.width = Math.abs(x - drag.sx) + 'px'; box.style.height = Math.abs(y - drag.sy) + 'px'; };
  canvas.addEventListener('pointerdown', e => {
    if (!playing() || drag) return; const left = e.button === 0; if (document.activeElement) document.activeElement.blur();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, far: 0, button: e.button, does: left && tool ? tool.t === 'build' ? 'row' : 'paint' : left ? 'box' : 'look', from: ground(e.clientX, e.clientY) }; canvas.setPointerCapture(e.pointerId); if (drag.does === 'paint') { drag.did = new Set(); place(ground(e.clientX, e.clientY), false, drag.did); }
  });
  canvas.addEventListener('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; if (!drag || e.pointerId !== drag.id) return; const x = e.clientX - drag.x, y = e.clientY - drag.y, px = drag.x, py = drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(x) + Math.abs(y);
    if (drag.does === 'look') { yaw -= x * .005; pitch = Math.max(-.1, Math.min(1.35, pitch + y * .004)); } else if (drag.does === 'box') { if (drag.far > 8) frameBox(e.clientX, e.clientY); } else if (tool && drag.does === 'paint') { const n = Math.ceil(Math.hypot(x, y) / 8); for (let i = 1; i <= n; i++) if (tool) place(ground(px + x * i / n, py + y * i / n), true, drag.did); }
  });
  canvas.addEventListener('pointerleave', () => { mouse.in = false; });
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag, tap = d.far < 8 && e.type === 'pointerup', x = e.clientX, y = e.clientY; if (d.does === 'row' && tool && playing() && e.type === 'pointerup') placeRow(ground(x, y)); drag = null; box.hidden = true; if (!playing() || e.type !== 'pointerup' || d.does === 'paint' || d.does === 'row') return;
    if (!tap) { if (d.does !== 'box') return; if (!e.shiftKey) chosen.clear(); for (const u of g.units) if (u.s === me) { const p = onScreen(u); if (p && p[0] > Math.min(x, d.sx) && p[0] < Math.max(x, d.sx) && p[1] > Math.min(y, d.sy) && p[1] < Math.max(y, d.sy)) chosen.add(u.id); } const fight = [...chosen].filter(id => unit(id) && !S.rules(g, me).troops[unit(id).k].builds); if (fight.length) for (const id of [...chosen]) if (!fight.includes(id)) chosen.delete(id); if (chosen.size) { Sound.ui('pickup'); watched = 0; picked = pieceAt = -1; } panel(); bars(); return; }
    if (d.button === 2) { if (tool) setTool(null); else sendTo(x, y, e.shiftKey); } else if (d.button === 0) tapTwice(x, y, e.shiftKey);
  };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('wheel', e => { e.preventDefault(); eye.want = Math.max(6, Math.min(45, eye.want * (1 + Math.sign(e.deltaY) * .12))); }, { passive: false });
  let sure = 0; $('leaveB').onclick = e => { e.target.blur(); if (performance.now() < sure) { sure = 0; text($('leaveB'), 'Leave'); home(''); return; } sure = performance.now() + 3000; text($('leaveB'), 'Sure? Leave'); setTimeout(() => text($('leaveB'), 'Leave'), 3000); };      // one wrong press must not end a long match
  addEventListener('beforeunload', e => { if (playing()) { e.preventDefault(); e.returnValue = ''; } });
  $('homeKey').onclick = e => { goHome(); e.target.blur(); }; $('keysB').onclick = e => { KEYS.KeyK(); e.target.blur(); };
  Sound.button($('soundB')); Sound.sliders($('sounds')); Sound.sliders($('volumes')); $('soundB').onclick = () => { $('sounds').hidden = !$('sounds').hidden; $('keys').hidden = true; $('soundB').blur(); }; canvas.addEventListener('pointerdown', () => { $('sounds').hidden = true; });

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
  /* When pictures take too long, things are made a little simpler, step by step: sharpness, shadows, grass, far away people. */
  const STEPS = [[2, 2, 1, 2048, 2], [1.5, 2, 1, 2048, 2], [1.25, 2, 1, 2048, 2], [1, 2, 1, 2048, 2], [1, 1, .8, 2048, 1], [.85, 1, .8, 1024, 1], [.85, 1, .65, 1024, 0], [.75, 0, .5, 0, 0]]; const GPU = (() => { try { const c = gl.getContext(), e = c.getExtension('WEBGL_debug_renderer_info'); return e ? String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; } catch (x) { return ''; } })(), KEPT = 'ink-kingdoms-looks', kept = (() => { try { return JSON.parse(localStorage.getItem(KEPT)); } catch (x) { return null; } })();
  let step = kept && kept.gpu === GPU && STEPS[kept.step] ? kept.step : /NVIDIA|RTX|GTX|Radeon (RX|Pro)|Apple M\d/i.test(GPU) ? 0 : 1, fixed = false;
  function quality(n) { step = Math.max(0, Math.min(STEPS.length - 1, n)); const [sharp, land, detail, shadow, glass] = STEPS[step]; lens.set(glass); gl.setPixelRatio(Math.min(devicePixelRatio, sharp)); size(); world.quality(land); cast.A.detail = detail; cast.A.shadows = fx.shadows = shadow > 0; if (shadow && world.sun.shadow.mapSize.x !== shadow) { world.sun.shadow.mapSize.set(shadow, shadow); if (world.sun.shadow.map) { world.sun.shadow.map.dispose(); world.sun.shadow.map = null; } } } quality(step);
  /* Watches the speed, a second and a half at a time. Too slow: one step simpler. Fast for a long while: one step better, once. If simpler does not help (a screen that is slow by itself), it goes back and leaves it. */
  let sum = 0, many = 0, rest = 60, was = 0, vain = 0, calm = 0, tried = false; const tooMuch = new Set(), twin = (a, b) => STEPS[a].every((v, i) => (i ? v : Math.min(v, devicePixelRatio)) === (i ? STEPS[b][i] : Math.min(STEPS[b][i], devicePixelRatio)));
  function move(d) { let n = step + d; while (STEPS[n] && twin(n, step)) n += d; if (!STEPS[n] || tooMuch.has(n)) return false; quality(n); rest = 30; try { localStorage.setItem(KEPT, JSON.stringify({ gpu: GPU, step })); } catch (x) { /* not kept */ } return true; }
  function judge(ms) {
    if (fixed || document.hidden || ms > 400) return; if (rest > 0) { rest--; return; } sum += ms; many++; if (sum < 1500) return; const avg = sum / many; sum = many = 0;
    if (was) { vain = avg > was * .93 ? vain + 1 : 0; was = 0; if (vain > 2) { move(-1); move(-1); move(-1); fixed = true; return; } }
    if (avg > 20.5) { calm = 0; if (tried) { tooMuch.add(step); tried = false; } if (move(1)) was = avg; } else if (avg < 17.4) { if (++calm > 14 && !tried) { calm = 0; if (g) tried = move(-1); } else if (tried && calm > 4) tried = false; } else calm = 0;
  }
  cast.A.reach = fx.reach; function picture(dt, draw) { const at = world.sun.target.position, R = fx.reach; R.x = at.x; R.z = at.z; R.r = world.sun.shadow.camera.right * 1.42; cam.updateMatrixWorld(); fx.begin(clock, dt, cam, g ? you : { x: PARADE[0], z: PARADE[1] }); cast.begin(clock, fx.view, cam); fx.facing(cam); draw(); cast.end(dt); fx.end(); photos.work(); lens.render(scene, cam, dt); }
  function frame(now) {
    requestAnimationFrame(frame); const now0 = performance.now(), ms = now - last, dt = Math.max(0, Math.min(.1, ms / 1000)); last = now; clock += dt; if (!g) { Sound.tick(dt); parade(dt); judge(ms); return; } const E = cam.matrixWorld.elements; if (drama) Sound.listen(drama.x + (you.x - drama.x) * .3, drama.z + (you.z - drama.z) * .3, E[0], E[2], 20); else Sound.listen(you.x, you.z, E[0], E[2], eye.far);
    run(dt); walk(dt); camera(dt); fog.draw(dt); picture(dt, () => { world.draw(clock, you, yaw, eye.far, g, fx.view); Sound.weather(g.sky.rain, window.Air.gust.value); hero.pose(you, dt, true); friend(now, dt); drawGround(dt); drawSpots(dt); drawTroops(Math.min(1, left / S.DT), dt); drawPieces(dt); drawPowers(dt); drawPips(dt); drawRoutes(); drawGhost(); }); Sound.tick(dt); shotAt.clear();
    if (!solo && now - sent > 66) { sent = now; Net.pose([you.x, you.y, you.z, you.r, you.v, you.w].map(v => Math.round(v * 100) / 100)); }
    if (now - slow > 150) { slow = now; hud(); panel(); map.draw(g, me, you, yaw, chosen, side, fog, routes.shown); } judge(ms);
    busy += (performance.now() - now0 - busy) * .05;
  }
  let busy = 0; requestAnimationFrame(frame);
  setInterval(() => { if (!document.hidden || !g || solo) return; const now = performance.now(), dt = Math.min(2, (now - last) / 1000); last = now; run(dt); }, 250);   // another tab is open: keep the match going for the friend

  // ---------- start and end ----------
  function start(nations, seat, alone, rival, seed = Math.floor(Math.random() * 2147483647)) {
    rivalHat = rival.hat; mine = COLORS[look.color]; theirs = COLORS[rival.color]; if (theirs === mine) theirs = COLORS[look.color === 1 ? 0 : 1];
    chosen.clear(); groups.clear(); mode = ''; group = 0; tool = old = null; sideDrawn = ''; pieceAt = -1; theirPaths = ''; barDrawn = cardsDrawn = infoDrawn = queueDrawn = skyDrawn = '-'; topsFor = ''; lately.clear(); for (const v of built.values()) { scene.remove(v.o); cast.gone(v); } built.clear(); fx.clear(); cast.clear(); booms.length = 0; DUSTY.clear(); drama = null; watched = 0; ready = 0; shotAt.clear(); lastCool = [0, 0];
    g = S.create(nations, seed, !window.INK_QUICK /* a test can start at once */); me = seat; draftDrawn = goalDrawn = needsDrawn = '-'; drafting = g.draft.t > 0; met0 = null; group = S.rules(g, me).hall ? 1 : 0 /* the barracks come first */; solo = alone; left = 0; picked = -1; ended = false; heardPose = []; before = new Map(); keys.clear(); for (const v of spots) { v.o0 = -2; v.fall = 0; v.pop = 9; v.up = 1; v.o.visible = true; v.lv = v.fort = 0; } for (const v of troops.values()) v.f.free(); troops.clear(); for (const m of BASE) m.visible = true;
    const d = seat ? -1 : 1; Object.assign(you, { x: g.spots[seat].x + d * 17, y: 0, z: 0, r: d * Math.PI / 2, v: 0, w: 0, up: 0 }); yaw = you.r; pitch = .35; Object.assign(eye, { x: you.x, y: 0, z: 0, yaw, pitch }); hero.o.visible = true; hero.name.write(myName(), css(mine)); pal.name.write(alone ? 'Bot' : Net.rival, css(theirs));
    cam.clearViewOffset(); for (const v of spots) v.o.visible = true; $('menu').hidden = true; $('end').hidden = true; $('banner').hidden = true; $('hud').hidden = false; fog.start(g, me); spy(); fog.snap(); hud(); panel(); $('sounds').hidden = true; Sound.scene({ nation, menu: true }); tell();
  }
  function finish() { ended = true; const won = g.winner === me; if (g.winner >= 0) { const h = g.spots[1 - g.winner], a = Math.atan2(cam.position.z - h.z, cam.position.x - h.x); drama = { x: h.x, z: h.z, a, t: 0 }; setMode(''); chosen.clear(); setTimeout(() => { if (ended) Sound.fanfare(won ? 'win' : 'lost'); }, 2600); } if (!solo) Net.done(); spy(); text($('endText'), g.winner < 0 ? 'Draw' : g.winner === me ? 'You won' : 'You lost'); text($('endMore'), ''); tally(); $('againB').hidden = false; $('againB').disabled = false; $('end').hidden = false; }
  function tally() {                                  // both kingdoms side by side
    const o = 1 - me, a = g.players[me].tally, b = g.players[o].tally, age = s => S.rules(g, s).ages[g.players[s].age].name, rows = [['', myName(), solo ? 'Bot' : Net.rival], ['Age reached', age(me), age(o)], ['Gold earned', Math.round(a.earned), Math.round(b.earned)], ['Troops trained', a.trained, b.trained], ['Troops lost', a.lost, b.lost], ['Buildings built', a.built, b.built], ['Secret goals', a.goals, b.goals], ['Spots held', ...[me, o].map(s => g.spots.filter((p, i) => i > 1 && p.o === s).length)]];
    const m = Math.floor((g.n - g.from) * S.DT / 60), el = $('tally'); el.replaceChildren(...rows.map(r => { const tr = document.createElement('tr'); for (const v of r) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } return tr; })); text($('endTime'), `The match took ${m} min ${Math.floor((g.n - g.from) * S.DT % 60)} s`);
  }
  const bare = () => { routes.show([]); for (const v of spots) { v.o.visible = false; cast.gone(v); for (const G of v.guards || []) cast.gone(G); v.guards = null; } for (const v of built.values()) { scene.remove(v.o); cast.gone(v); } built.clear(); for (const v of troops.values()) v.f.free(); troops.clear(); cast.clear(); for (const m of [...BASE, ...lands, ring, chosenRing, ghost, target]) m.visible = false; fx.clear(); march(); };
  function home(why) { Net.leave(); g = null; fog.stop(); bare(); ended = false; hero.o.visible = pal.o.visible = false; $('hud').hidden = $('end').hidden = $('wait').hidden = true; $('menu').hidden = $('ways').hidden = false; text($('error'), why || ''); tell(); }
  $('againB').onclick = () => { if (solo) start(g.nations, me, true, botLook()); else { $('againB').disabled = true; text($('endMore'), 'Waiting for ' + Net.rival); Net.again(); } }; $('homeB').onclick = () => home('');

  // ---------- the menu ----------
  let nation = Object.keys(N.all)[0]; try { const n = localStorage.getItem('ink-kingdoms-nation'); if (N.all[n]) nation = n; } catch (e) { /* private window */ } const myName = () => Net.tidyName($('name').value || 'Player');
  function nations() {
    $('nations').replaceChildren(...Object.entries(N.all).map(([id, n]) => { const b = document.createElement('button'), add = (t, tag) => { const e = document.createElement(tag); e.textContent = t; b.append(e); }; b.className = id === nation ? 'on' : ''; b.setAttribute('aria-pressed', id === nation); b.innerHTML = window.Flags[id]; add(n.name, 'b'); add(n.style, 'small'); b.onclick = () => { nation = id; try { localStorage.setItem('ink-kingdoms-nation', id); } catch (e) { /* private window */ } nations(); tell(); }; return b; }));
    const n = N.all[nation], el = $('about'), line = (t, tag = 'li') => { const e = document.createElement(tag); e.textContent = t; return e; }, no = N.without(nation), r = [0, 1, 2].map(a => N.rules(nation, a)); el.replaceChildren(...[...n.ways, ...n.perks.map(p => p.name + ': ' + p.text), 'Power: ' + n.power.name + '. ' + n.power.text, 'Only here: ' + N.own(nation).join(', '), ...(no.length ? ['Does not have: ' + no.join(', ')] : []), 'Ages: ' + r[0].ages.map(a => a.name).join(', ')].map(t => line(t))); march();
  }
  // behind the menu: the chosen country's headquarters, buildings and troops, one age after the other
  const PARADE = [-78, 30]; let show = null; function march() { if (show) { for (const q of show.men) q.f.free(); for (const q of show.stores) cast.gone(q); } show = null; }
  function parade(dt) {
    if (!show) show = { t: 0, age: -1, men: [], stores: [] }; show.t += dt; const age = Math.floor(show.t / 9) % 3, n = nation, c = COLORS[look.color], hop = show.t % 9, r = N.rules(n, age), wide = innerWidth > 900, a = clock * .07 + .6, [X, Z] = PARADE;
    if (age !== show.age) {
      for (const q of show.men) q.f.free(); for (const q of show.stores) cast.gone(q); const first = show.age < 0; show.age = age; show.stores = []; const list = Object.keys(r.troops).filter(k => r.troops[k].age <= age && !r.troops[k].free && k !== 'builder').slice(-8);
      show.men = list.map((k, i) => ({ f: new cast.Fighter({ nation: n, k, age, color: c, id: i * 3 + 1, flies: !!r.troops[k].flies }), a: i / list.length * 6.283 })); show.shop = Object.keys(r.pieces).filter(k => r.pieces[k].age <= age && r.pieces[k].solid && !r.pieces[k].gate && !/wall|steel|fort|farm|pasture|airfield/.test(k)).slice(-7); if (!first) newLook(X, Z, 7, c, true);
    }
    cam.position.set(X + Math.sin(a) * 25, 7.5, Z + Math.cos(a) * 25); cam.lookAt(X, 3.6, Z); if (wide) cam.setViewOffset(innerWidth, innerHeight, -innerWidth * .2, 0, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix();
    const st = { t: clock, n: 1, w: 0, st: 0, roll: 0, h: 9, a, open: 1, color: c, live: true }, store = i => show.stores[i] || (show.stores[i] = {});
    picture(dt, () => {
      world.draw(clock, { x: X, y: 0, z: Z }, a + Math.PI, 20, null); const hq = lookup(['s', 'hq', n, age, c].join(), () => M.spot('hq', n, age, c, 0)), w = { x: X, z: Z, s: 1, ry: .6, sy: grownIn(hop) }; fx.model(hq, w, st); cast.folk(store(0), hq, w, { nation: n, age, color: c, q: st }, dt); const f = hq.flag; fx.flag(X + f[0] * Math.cos(.6) + f[2] * Math.sin(.6), f[1], Z - f[0] * Math.sin(.6) + f[2] * Math.cos(.6), 1.9, c, 1);
      show.shop.forEach((k, i) => { const b = i / show.shop.length * 6.283, m = lookup(['p', n, k, age, c, 0].join(), () => M.piece(n, k, r.pieces[k], age, c, 0)), w = { x: X + Math.cos(b) * 10, z: Z + Math.sin(b) * 10, ry: -b + Math.PI / 2, s: 1, sy: grownIn(hop) }; fx.model(m, w, { ...st, n: i, a: 0 }); cast.folk(store(i + 1), m, w, { nation: n, age, color: c, q: { ...st, a: w.ry } }, dt); });
      for (const q of show.men) { const go = 2.6, R = 15; q.a += go / R * dt; q.f.step(dt, X + Math.cos(q.a) * R, Z + Math.sin(q.a) * R, go, -q.a); q.f.draw({}); }
    });
  }
  // how my kingdom looks: kept in the browser, and sent to the friend
  const lookIn = o => ({ color: o && Number.isInteger(o.color) && COLORS[o.color] ? o.color : 0, hat: o && Number.isInteger(o.hat) && HATS[o.hat] ? o.hat : 0, bot: o && [0, 1, 2].includes(o.bot) ? o.bot : 0 }), botLook = () => ({ color: Math.floor(Math.random() * COLORS.length), hat: Math.floor(Math.random() * HATS.length) });
  let look = lookIn(null); nations(); try { look = lookIn(JSON.parse(localStorage.getItem('ink-kingdoms-look'))); } catch (e) { /* private window */ }
  function looks() {
    const row = (id, list, now, make, set) => $(id).replaceChildren(...list.map((v, i) => { const b = document.createElement('button'); make(b, v, i); b.classList.toggle('on', i === now); b.setAttribute('aria-pressed', i === now); b.onclick = () => { set(i); try { localStorage.setItem('ink-kingdoms-look', JSON.stringify(look)); } catch (e) { /* private window */ } looks(); }; return b; }));
    row('colors', COLORS, look.color, (b, c, i) => { b.style.background = '#' + c.toString(16).padStart(6, '0'); b.setAttribute('aria-label', 'Color ' + (i + 1)); }, i => { look.color = i; }); row('hats', HATS, look.hat, (b, n) => { b.textContent = n; }, i => { look.hat = i; }); row('bots', ['Easy', 'Normal', 'Hard'], look.bot, (b, n) => { b.textContent = n; }, i => { look.bot = i; });
  } looks(); tell();
  const hooks = () => ({
    name: myName(), nation: () => nation, look: () => look, code(c) { link = location.href.split(/[?#]/)[0] + '#' + c; text($('waitText'), 'Code: ' + c + '. Send it or the link to your friend and keep this page open.'); $('copyB').hidden = false; },
    start(n, seed) { start(n, Net.seat, false, lookIn(Net.look), seed); }, pose: hearPose, again() { text($('endMore'), Net.rival + ' wants to play again'); }, fix(h) { g = h; remember(); if (g.over && !ended) finish(); },
    left(how) { if (ended) { text($('endMore'), 'Your friend left'); $('againB').hidden = true; } else home(how === 'left' ? 'Your friend left the match.' : 'The connection to your friend was lost.'); }, fail(t) { home(t); }
  }); let link = '';
  const wait = t => { text($('error'), ''); text($('waitText'), t); text($('copyB'), 'Copy link'); $('copyB').hidden = true; $('wait').hidden = false; $('ways').hidden = true; };
  $('hostB').onclick = () => { if (!Net.able) return text($('error'), 'This browser can\'t play online.'); wait('Making a game'); Net.host(hooks()); };
  $('joinB').onclick = () => { const c = Net.clean($('codeIn').value); if (!Net.able) return text($('error'), 'This browser can\'t play online.'); if (c.length !== Net.CODE) return text($('error'), 'A code has 5 letters.'); wait('Looking for your friend'); Net.join(c, hooks()); };
  $('soloB').onclick = () => { text($('error'), ''); start([nation, pickAny()], 0, true, botLook()); }; const pickAny = () => { const a = Object.keys(N.all); return a[Math.floor(Math.random() * a.length)]; };
  $('stopB').onclick = () => home(''); $('copyB').onclick = () => navigator.clipboard.writeText(link).then(() => text($('copyB'), 'Copied'), () => text($('waitText'), link));
  try { $('name').value = localStorage.getItem('ink-kingdoms-name') || ''; $('name').onchange = () => localStorage.setItem('ink-kingdoms-name', $('name').value); } catch (e) { /* private window */ }
  const invited = () => { const c = Net.clean(location.hash.slice(1)); if (c.length === Net.CODE && !g) { $('codeIn').value = c; text($('error'), 'Your friend invited you: press Join.'); } }; invited(); addEventListener('hashchange', invited);
  $('loading').remove(); window.Game = { gl, scene, cam, lens, fog, spy, get g() { return g; }, get you() { return you; }, get pal() { return pal.o.position; }, get me() { return me; }, order, get picked() { return picked; }, press: k => KEYS[k](), train: () => trainable(), pick(i) { picked = i; pieceAt = -1; panel(); }, watch(id) { watched = id; }, turn(a, b) { yaw = eye.yaw = a; pitch = eye.pitch = b; }, quality(n) { fixed = true; quality(n); }, cast, fx, photos, world, get info() { return { step, tris: gl.info.render.triangles, people: cast.A.drawn, draws: gl.info.render.calls, work: +busy.toFixed(1) }; }, get chosen() { return chosen; }, get eye() { return eye; }, get tool() { return tool; }, get mode() { return mode; }, get groups() { return groups; }, get flag() { return flag.visible; }, square(c) { const p = S.mid(c), v = new T.Vector3(p.x, 0, p.z).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, unitAt(id) { return onScreen(g.units.find(u => u.id === id)); }, names: () => spots.map((v, i) => v.name.visible ? i : -1).filter(i => i >= 0), at(i) { const v = spots[i].name.getWorldPosition(new T.Vector3()).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; } };   // for tests and the console
  bare(); setInterval(() => { if (!g && $('wait').hidden && window.newest) window.newest(); }, 120000);      // a newer game is loaded from the menu only, never during a match
})();
