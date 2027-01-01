/* Drawing, controls and menus. Everything is plain blocks for now: no models.
   The match itself is `g` (sim.js). Nothing here changes it except through order(). */
(function () {
  'use strict';
  const T = window.THREE, S = window.Sim, N = window.Nations, Net = window.Net, $ = id => document.getElementById(id);
  const MINE = 0x2f6fe0, THEIRS = 0xd8362c, NOBODY = 0x9aa3ad, EDGE = [S.W + 3, S.H + 3];
  const side = s => s < 0 ? NOBODY : s === me ? MINE : THEIRS, text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  let g = null, me = 0, solo = false, left = 0, picked = -1, seen = new Set(), ended = false;      // left: time not simulated yet

  // ---------- the scene ----------
  const canvas = $('view'), gl = new T.WebGLRenderer({ canvas, antialias: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .5, 900);
  gl.setPixelRatio(Math.min(devicePixelRatio, 2)); scene.background = new T.Color(0x9cc4de);
  scene.add(new T.HemisphereLight(0xffffff, 0x77886a, 2)); const sun = new T.DirectionalLight(0xffffff, 1.6); sun.position.set(-30, 60, 25); scene.add(sun);
  const BOX = new T.BoxGeometry(1, 1, 1), CONE = new T.ConeGeometry(.6, 1, 8), TUBE = new T.CylinderGeometry(.5, .5, 1, 12), BALL = new T.SphereGeometry(.5, 12, 8), SHAPES = { box: BOX, cone: CONE, cylinder: TUBE };
  const mats = new Map(), mat = c => { if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c })); return mats.get(c); };
  const block = (to, geo, c, x, y, z, w, h, d) => { const m = new T.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); to.add(m); return m; };
  block(scene, BOX, 0x8fb573, 0, -.5, 0, EDGE[0] * 2, 1, EDGE[1] * 2); const grid = new T.GridHelper(EDGE[0] * 2, 46, 0x7ba160, 0x7ba160); grid.scale.z = EDGE[1] / EDGE[0]; grid.position.y = .02; scene.add(grid);
  function size() { const w = innerWidth, h = innerHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

  function sign(w) {                                  // a line of text that always faces you
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const t = new T.CanvasTexture(c), s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(w, w * 96 / 512, 1); let was = '';
    s.write = (say, color) => { if (was === say + color) return; was = say + color; const x = c.getContext('2d'); x.clearRect(0, 0, 512, 96); x.font = '600 50px system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = '#fff'; x.fillStyle = color; x.strokeText(say, 256, 66, 500); x.fillText(say, 256, 66, 500); t.needsUpdate = true; };
    s.gone = () => { t.dispose(); s.material.dispose(); }; return s;
  }

  // ---------- spots ----------
  const LOOK = { gold: [[BOX, 0xe0b020, 3, 2, 3]], tower: [[TUBE, 0x8a6a48, 1.6, 7, 1.6], [BOX, 0xb08a60, 3, 1.4, 3, 7]], barracks: [[BOX, 0x7a5a3c, 5, 2.4, 4]], forge: [[BOX, 0x454b54, 4, 2.6, 4], [TUBE, 0xe0702a, 1, 3, 1, 2.6]], nest: [[CONE, 0x6d5a8c, 6, 5, 6]] };
  const spots = S.MAP.map(([k, x, z], i) => {
    const o = new T.Group(), disc = new T.Mesh(new T.CylinderGeometry(S.NEAR, S.NEAR, .12, 40), new T.MeshLambertMaterial({ color: NOBODY, transparent: true, opacity: .55 })); o.position.set(x, 0, z); scene.add(o); disc.position.y = .06; o.add(disc);
    const body = new T.Group(), extra = new T.Group(), name = sign(12), hit = new T.Mesh(new T.CylinderGeometry(5.5, 5.5, 7)); name.spot = i; name.position.y = k === 'hq' ? 13 : k === 'tower' ? 10.5 : 7; hit.position.y = 3.5; hit.visible = false; hit.spot = i; o.add(body, extra, name, hit);
    for (const [geo, c, w, h, d, y = 0] of LOOK[k] || []) block(body, geo, c, 0, y + h / 2, 0, w, h, d);
    return { o, disc, body, extra, name, hit, was: '' };
  });
  const ring = new T.Mesh(new T.RingGeometry(S.NEAR, S.NEAR + .5, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff })); ring.position.y = .2; scene.add(ring);
  function drawSpots() {
    g.spots.forEach((p, i) => {
      const v = spots[i], r = S.rules(g, p.o < 0 ? me : p.o), age = p.k === 'hq' ? g.players[p.o].age : 0, key = [p.o, age, p.d.wall, p.d.turret, p.d.garrison].join(); v.disc.material.color.set(side(p.o));
      if (v.was !== key) {
        v.was = key; v.extra.clear(); const c = side(p.o), wall = p.d.wall || 0;
        if (p.k === 'hq') { v.body.clear(); for (let a = 0; a <= age; a++) block(v.body, BOX, a % 2 ? 0xe8e4d8 : c, 0, 2 + a * 3, 0, 6.5 - a * 1.5, a ? 3 : 4, 6.5 - a * 1.5); }
        if (wall) for (const [x, z, w, d] of [[0, 7.6, 9, .6], [0, -7.6, 9, .6], [7.6, 0, .6, 9], [-7.6, 0, .6, 9]]) block(v.extra, BOX, 0xb9a47a, x, wall * .3, z, w, wall * .6, d);
        for (let n = 0; n < (p.d.turret || 0); n++) { const a = n * 1.257 + .78; block(v.extra, TUBE, c, Math.cos(a) * 4.4, 1.2, Math.sin(a) * 4.4, 1, 2.4, 1); block(v.extra, BOX, 0x333a44, Math.cos(a) * 4.4, 2.7, Math.sin(a) * 4.4, .6, .6, 1.8); }
        for (let n = 0; n < (p.d.garrison || 0); n++) block(v.extra, BOX, 0xffffff, -4 + n * 2, .6, 3.8, 1.3, 1.2, 1.3);
      }
      v.name.write(r.spots[p.k].name + (p.max ? ' ' + Math.ceil(p.hp / p.max * 100) + '%' : '') + (p.cap > 0 ? ' · taking ' + Math.floor(p.cap) + '%' : ''), p.o < 0 ? '#3c4550' : p.o === me ? '#1c53b8' : '#b3201c');
    });
    spots.forEach((v, i) => { const d = cam.position.distanceTo(v.o.position), far = Math.max(.6, d / 75); v.name.visible = g.spots[i].o === me || Math.hypot(you.x - v.o.position.x, you.z - v.o.position.z) < 14; v.name.scale.set(12 * far, 2.25 * far, 1); });   // only my own spots and the one I stand next to
    ring.visible = picked >= 0; if (picked >= 0) ring.position.set(g.spots[picked].x, .2, g.spots[picked].z);
  }

  // ---------- troops: drawn between the last two steps, so they glide ----------
  const troops = new Map(); let before = new Map();
  const remember = () => { before = new Map(g.units.map(u => [u.id, [u.x, u.z]])); };
  function look() {                                   // which of the other side's troops I can see
    const mine = g.units.filter(u => u.s === me), posts = g.spots.filter(p => p.o === me).map(p => [p, S.rules(g, me).spots[p.k].sight]); seen = new Set();
    for (const u of g.units) if (u.s === me || ended || posts.some(([p, r]) => S.dist(p, u) < r) || mine.some(q => S.dist(q, u) < 16)) seen.add(u.id);
  }
  function drawTroops(part, dt) {
    const live = new Set();
    for (const u of g.units) {
      if (!seen.has(u.id)) continue; live.add(u.id); const K = S.rules(g, u.s).troops[u.k]; let v = troops.get(u.id), b = before.get(u.id) || [u.x, u.z];
      if (!v) { v = new T.Group(); const z = K.size; block(v, SHAPES[K.shape] || BOX, side(u.s), 0, z * .8, 0, z, z * 1.6, z); block(v, BOX, 0x22282f, 0, z, z * .6, z * .25, z * .25, z * .9); v.bar = block(v, BOX, 0x38c04a, 0, z * 1.6 + .6, 0, 1.4, .16, .16); scene.add(v); troops.set(u.id, v); }
      const x = b[0] + (u.x - b[0]) * part, z = b[1] + (u.z - b[1]) * part, dx = u.x - b[0], dz = u.z - b[1]; v.position.set(x, 0, z);
      if (dx * dx + dz * dz > .004) { const want = Math.atan2(dx, dz); v.rotation.y += Math.atan2(Math.sin(want - v.rotation.y), Math.cos(want - v.rotation.y)) * Math.min(1, dt * 10); }
      v.bar.visible = u.hp < u.max; v.bar.scale.x = Math.max(.01, u.hp / u.max) * 1.4;
    }
    for (const [id, v] of troops) if (!live.has(id)) { scene.remove(v); troops.delete(id); }
  }
  // shots and explosions
  const sparks = [], wire = [new T.LineBasicMaterial({ color: 0xfff2a0 })], blast = new T.MeshBasicMaterial({ color: 0xff9a30, transparent: true, opacity: .5 });
  function shots() {
    for (const q of g.shots) {
      if (sparks.length > 150) break; let m;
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
  function person(color) {
    const o = new T.Group(), b = new T.Group(); o.add(b); block(b, BOX, color, 0, 1.25, 0, .8, 1, .5); block(b, BALL, 0xf0c8a0, 0, 2.1, 0, .75, .75, .75); block(b, BOX, 0x22282f, 0, 2.15, .36, .4, .12, .1);
    const limb = (x, y, h, c) => { const p = new T.Group(); p.position.set(x, y, 0); block(p, BOX, c, 0, -h / 2, 0, .25, h, .25); b.add(p); return p; };
    const legs = [limb(-.2, .8, .8, 0x22282f), limb(.2, .8, .8, 0x22282f)], arms = [limb(-.54, 1.7, .8, color), limb(.54, 1.7, .8, color)], name = sign(4.5); name.position.y = 2.9; o.add(name); o.visible = false; scene.add(o); let run = 0;
    return { o, name, pose(p, dt) { o.position.set(p.x, p.y, p.z); o.rotation.y = p.r; run += dt * p.v * 1.3; const a = p.y > .05 ? .7 : Math.sin(run) * Math.min(1, p.v / 8) * .9; legs[0].rotation.x = arms[1].rotation.x = a; legs[1].rotation.x = arms[0].rotation.x = -a; if (p.w > 0) { arms[1].rotation.x = 0; arms[1].rotation.z = 2.6 + Math.sin(performance.now() / 90) * .4; } else arms[1].rotation.z = 0; } };
  }
  const hero = person(MINE), pal = person(THEIRS), you = { x: 0, y: 0, z: 0, r: 0, v: 0, w: 0, up: 0 }; let yaw = 0, pitch = .35, sent = 0, heardPose = [];
  const keys = new Set(), stick = { x: 0, y: 0 };
  function walk(dt) {
    let x = stick.x, y = stick.y; const k = (...a) => a.some(q => keys.has(q)) ? 1 : 0;
    x += k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); y += k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
    const l = Math.hypot(x, y), want = l > .1 ? Math.min(1, l) * (k('ShiftLeft', 'ShiftRight') || l > .95 && stick.x ** 2 + stick.y ** 2 > .9 ? 17 : 10) : 0; you.v += (want - you.v) * Math.min(1, dt * 12);
    if (l > .1) { const a = Math.atan2(x, y), to = yaw - a; you.r += Math.atan2(Math.sin(to - you.r), Math.cos(to - you.r)) * Math.min(1, dt * 14); }
    you.x += Math.sin(you.r) * you.v * dt; you.z += Math.cos(you.r) * you.v * dt; you.up -= 32 * dt; you.y += you.up * dt; if (you.y <= 0) { you.y = 0; you.up = 0; } you.w = Math.max(0, you.w - dt);
    for (const p of g.spots) { const d = Math.hypot(you.x - p.x, you.z - p.z), r = p.k === 'hq' ? 4.8 : 3.4; if (d < r && d > 0) { you.x = p.x + (you.x - p.x) / d * r; you.z = p.z + (you.z - p.z) / d * r; } }
    you.x = Math.max(-EDGE[0], Math.min(EDGE[0], you.x)); you.z = Math.max(-EDGE[1], Math.min(EDGE[1], you.z));
  }
  const jump = () => { if (you.y <= 0) you.up = 12; };
  function hearPose(p) { if (!Array.isArray(p) || p.length !== 6 || !p.every(Number.isFinite)) return; heardPose.push([performance.now(), p]); if (heardPose.length > 30) heardPose.shift(); }
  function friend(now, dt) {                          // the other character, drawn a moment late so it can glide between what arrives
    if (solo) { const t = now / 9000, x = Math.cos(t) * 12, z = Math.sin(t) * 12; pal.o.visible = true; pal.pose({ x, y: 0, z, r: Math.atan2(-Math.sin(t), Math.cos(t)), v: 3, w: 0 }, dt); return; }
    pal.o.visible = heardPose.length > 0; if (!heardPose.length) return; const t = now - 130; let i = heardPose.length - 1; while (i > 0 && heardPose[i][0] > t) i--;
    const a = heardPose[i], b = heardPose[i + 1] || a, f = b === a ? 1 : Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), mix = n => a[1][n] + (b[1][n] - a[1][n]) * f, turn = b[1][3] - a[1][3];
    pal.pose({ x: mix(0), y: mix(1), z: mix(2), r: a[1][3] + Math.atan2(Math.sin(turn), Math.cos(turn)) * f, v: mix(4), w: b[1][5] }, dt);
  }
  function camera() {
    const c = Math.cos(pitch), r = 13; cam.position.set(you.x - Math.sin(yaw) * c * r, you.y + 2.5 + Math.sin(pitch) * r, you.z - Math.cos(yaw) * c * r); cam.lookAt(you.x, you.y + 2.5, you.z);
  }

  // ---------- orders ----------
  function order(c) { const no = S.why(g, me, c); if (no) { note(no); return; } if (solo) S.command(g, me, c); else Net.order(g, c); panel(); }
  let noteT = 0; const note = (t, ms = 2000) => { text($('note'), t); noteT = performance.now() + ms; };
  const button = (c, name, more) => { const no = S.why(g, me, c); return `<button data-c='${JSON.stringify(c)}' ${no ? 'disabled' : ''}>${name}<small>${no || more}</small></button>`; };
  let drawn = '';
  function panel() {
    const el = $('panel'); el.hidden = picked < 0; if (picked < 0) return;
    const my = g.players[me], next = S.rules(g, me).ages[my.age + 1], p = g.spots[picked], i = picked, r = S.rules(g, me), own = p.o === me, there = g.units.filter(u => u.s === me && u.to === i).length, D = S.rules(g, p.o < 0 ? me : p.o).spots[p.k];
    const gives = { hq: own ? 'Lose this and you lose the match.' : 'Destroy this to win. Only heavy troops really hurt it.', gold: `+${D.income} gold a second`, tower: 'Shows enemy troops from far away', barracks: 'Troops can be trained here', forge: `Troops and turrets +${Math.round(D.dmg * 100)}%`, nest: `Hold it ${D.hold}s for a ${(r.troops[D.gives] || {}).name}${own ? ` (${Math.floor(p.hold)}s)` : ''}` }[p.k];
    let h = `<button class="x" data-x="1" aria-label="Close">✕</button><h2>${D.name} (${own ? 'yours' : p.o < 0 ? 'free' : 'enemy'})</h2><p>${gives}</p>` + (p.max ? `<p>Health ${Math.ceil(p.hp)} / ${Math.round(p.max)}</p>` : '');
    if (own && p.k === 'hq') h += next ? `<div class="row">${my.aging ? `<button disabled>${next.name}<small>in ${Math.ceil(my.aging)}s</small></button>` : button({ t: 'age' }, 'Advance: ' + next.name, S.price.age(r, my.age + 1) + ' gold')}</div>` : '';
    h += `<p>Send troops here (${there} assigned)</p><div class="row">${button({ t: 'send', i, n: 5 }, 'Send 5', 'the nearest')}${button({ t: 'send', i, n: 0 }, 'Send all', 'everyone')}</div>`;
    if (own && (p.k === 'hq' || p.k === 'barracks')) h += `<p>Train${p.q.length ? ` (${p.q.map(k => r.troops[k].name).join(', ')})` : ''}</p><div class="row">${Object.keys(r.troops).filter(k => !r.troops[k].free && r.troops[k].age <= my.age).map(k => button({ t: 'train', i, k }, r.troops[k].name, S.price.troop(r, k) + ' gold')).join('')}</div>`;
    if (own) h += `<p>Fortify</p><div class="row">${Object.keys(r.defenses).map(k => button({ t: 'build', i, k }, `${r.defenses[k].name} ${p.d[k] || 0}/${r.defenses[k].max}`, S.price.build(r, k) + ' gold')).join('')}</div>`;
    if (r.power && my.age >= r.power.age && !own) h += `<div class="row">${button({ t: 'power', i }, r.power.name, 'strike here')}</div>`;
    if (h !== drawn) { drawn = h; el.innerHTML = h; }
  }
  // the press itself counts, as the buttons are redrawn all the time; the keyboard still gives a click of its own (detail 0)
  const press = e => { const b = e.target.closest('button'); if (!b || b.disabled || (e.type === 'click' && e.detail)) return; if (b.dataset.x) { picked = -1; panel(); } else order(JSON.parse(b.dataset.c)); };
  $('panel').addEventListener('pointerdown', press); $('panel').addEventListener('click', press);
  function hud() {
    const r = S.rules(g, me), p = g.players[me], pct = i => Math.ceil(g.spots[i].hp / g.spots[i].max * 100) + '%';
    text($('gold'), `Gold ${Math.floor(p.gold)}`); text($('army'), `Army ${S.count(g, me)}/${r.cap}`);
    text($('mine'), 'Your HQ ' + pct(me)); text($('theirs'), (solo ? 'Bot' : Net.rival) + ' HQ ' + pct(1 - me));
    const now = performance.now();
    if (!solo && !ended && Net.silent() > 3000) note('Waiting for ' + Net.rival, 400);
    else if (now > noteT) { const q = near(); text($('note'), q >= 0 && q !== picked ? (matchMedia('(pointer:coarse)').matches ? 'Tap to open: ' : 'F: open ') + S.rules(g, me).spots[g.spots[q].k].name : ''); }
  }
  const near = () => g.spots.findIndex(p => Math.hypot(p.x - you.x, p.z - you.z) < S.NEAR + 1);

  // ---------- controls ----------
  const playing = () => g && !ended;
  addEventListener('keydown', e => { if (!playing() || /INPUT/.test(e.target.tagName)) return; keys.add(e.code); if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Space') jump(); if (e.code === 'KeyE') you.w = 1.5; if (e.code === 'KeyF') { const q = near(); if (q >= 0) { picked = q; panel(); } } if (e.code === 'Escape') { picked = -1; panel(); } });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const ray = new T.Raycaster(); let drag = null;
  canvas.addEventListener('pointerdown', e => { if (!playing() || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const x = e.clientX - drag.x, y = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(x) + Math.abs(y); yaw -= x * .005; pitch = Math.max(-.1, Math.min(1.3, pitch + y * .004)); });
  const drop = e => { if (!drag || e.pointerId !== drag.id) return; const tap = drag.far < 8 && e.type === 'pointerup'; drag = null; if (!tap || !playing()) return; ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); const h = ray.intersectObjects(spots.flatMap(v => v.name.visible ? [v.hit, v.name] : [v.hit]))[0]; picked = h ? h.object.spot : -1; panel(); };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  const pad = $('stick'), nub = pad.firstElementChild, steer = e => { const b = pad.getBoundingClientRect(); let x = (e.clientX - b.left - 55) / 45, y = (b.top + 55 - e.clientY) / 45; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * 35}px,${-y * 35}px)`; }, free = () => { stick.x = stick.y = 0; nub.style.transform = ''; };
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); steer(e); }); pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) steer(e); }); pad.addEventListener('pointerup', free); pad.addEventListener('pointercancel', free);
  $('jumpB').onpointerdown = jump; $('waveB').onclick = e => { you.w = 1.5; e.target.blur(); }; $('leaveB').onclick = () => home('');

  // ---------- the clock ----------
  let last = performance.now(), slow = 0;
  function run(dt) {                                  // as many steps as it is time for, if the other side's moves are here
    left = Math.min(left + dt * (solo ? 1 : Net.rate()), solo ? .5 : 2);
    while (left >= S.DT && !ended) {
      if (!solo && !Net.ready()) { left = S.DT * .999; break; }
      left -= S.DT; remember(); if (solo) { if (g.n % 40 === 0) for (const c of S.bot(g, 1)) S.command(g, 1, c); S.step(g); } else Net.run(g);
      if (!document.hidden) shots(); if (g.n % 4 === 0) look(); if (g.over) finish();
    }
    if (!solo) Net.flush();
  }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; if (!g) { gl.render(scene, cam); return; }
    run(dt); walk(dt); hero.pose(you, dt); friend(now, dt); drawSpots(); drawTroops(Math.min(1, left / S.DT), dt); drawSparks(dt); camera();
    if (!solo && now - sent > 66) { sent = now; Net.pose([you.x, you.y, you.z, you.r, you.v, you.w].map(v => Math.round(v * 100) / 100)); }
    if (now - slow > 150) { slow = now; hud(); panel(); }
    gl.render(scene, cam);
  }
  requestAnimationFrame(frame);
  setInterval(() => { if (!document.hidden || !g || solo) return; const now = performance.now(), dt = Math.min(2, (now - last) / 1000); last = now; run(dt); }, 250);   // another tab is open: keep the match going for the friend

  // ---------- start and end ----------
  function start(nations, seat, alone) {
    g = S.create(nations); me = seat; solo = alone; left = 0; picked = -1; ended = false; heardPose = []; before = new Map(); keys.clear(); for (const v of spots) v.was = ''; for (const v of troops.values()) scene.remove(v); troops.clear();
    const d = seat ? -1 : 1; Object.assign(you, { x: g.spots[seat].x + d * 7.5, y: 0, z: 0, r: d * Math.PI / 2, v: 0, w: 0, up: 0 }); yaw = you.r; pitch = .35; hero.o.visible = true; hero.name.write(myName(), '#1c53b8'); pal.name.write(alone ? 'Bot' : Net.rival, '#b3201c');
    $('menu').hidden = true; $('end').hidden = true; $('hud').hidden = false; look(); hud(); panel();
  }
  function finish() { ended = true; if (!solo) Net.done(); look(); text($('endText'), g.winner < 0 ? 'Draw' : g.winner === me ? 'You won' : 'You lost'); text($('endMore'), ''); $('againB').hidden = false; $('againB').disabled = false; $('end').hidden = false; }
  function home(why) { Net.leave(); g = null; ended = false; hero.o.visible = pal.o.visible = false; $('hud').hidden = $('end').hidden = $('wait').hidden = true; $('menu').hidden = $('ways').hidden = false; text($('error'), why || ''); }
  $('againB').onclick = () => { if (solo) start(g.nations, me, true); else { $('againB').disabled = true; text($('endMore'), 'Waiting for ' + Net.rival); Net.again(); } }; $('homeB').onclick = () => home('');

  // ---------- the menu ----------
  let nation = Object.keys(N.all)[0]; const myName = () => Net.tidyName($('name').value || 'Player');
  function nations() { $('nations').replaceChildren(...Object.entries(N.all).map(([id, n]) => { const b = document.createElement('button'), add = (t, tag = 'small') => { const e = document.createElement(tag); e.textContent = t; b.append(e); }; b.className = id === nation ? 'on' : ''; b.setAttribute('aria-pressed', id === nation); add(n.flag + ' ' + n.name, 'b'); for (const p of n.perks) add(p.name + ': ' + p.text); if (n.power) add('Power: ' + n.power.name); b.onclick = () => { nation = id; nations(); }; return b; })); } nations();
  const hooks = () => ({
    name: myName(), nation: () => nation, code(c) { link = location.href.split('#')[0] + '#' + c; text($('waitText'), 'Code: ' + c + '. Send it or the link to your friend and keep this page open.'); $('copyB').hidden = false; },
    start(n) { start(n, Net.seat, false); }, pose: hearPose, again() { text($('endMore'), Net.rival + ' wants to play again'); }, fix(h) { g = h; remember(); if (g.over && !ended) finish(); },
    left(how) { if (ended) { text($('endMore'), 'Your friend left'); $('againB').hidden = true; } else home(how === 'left' ? 'Your friend left the match.' : 'The connection to your friend was lost.'); }, fail(t) { home(t); }
  }); let link = '';
  const wait = t => { text($('error'), ''); text($('waitText'), t); text($('copyB'), 'Copy link'); $('copyB').hidden = true; $('wait').hidden = false; $('ways').hidden = true; };
  $('hostB').onclick = () => { if (!Net.able) return text($('error'), 'This browser can\'t play online.'); wait('Making a game'); Net.host(hooks()); };
  $('joinB').onclick = () => { const c = Net.clean($('codeIn').value); if (!Net.able) return text($('error'), 'This browser can\'t play online.'); if (c.length !== Net.CODE) return text($('error'), 'A code has 5 letters.'); wait('Looking for your friend'); Net.join(c, hooks()); };
  $('soloB').onclick = () => { text($('error'), ''); start([nation, pickAny()], 0, true); }; const pickAny = () => { const a = Object.keys(N.all); return a[Math.floor(Math.random() * a.length)]; };
  $('stopB').onclick = () => home(''); $('copyB').onclick = () => navigator.clipboard.writeText(link).then(() => text($('copyB'), 'Copied'), () => text($('waitText'), link));
  try { $('name').value = localStorage.getItem('ink-kingdoms-name') || ''; $('name').onchange = () => localStorage.setItem('ink-kingdoms-name', $('name').value); } catch (e) { /* private window */ }
  const invited = () => { const c = Net.clean(location.hash.slice(1)); if (c.length === Net.CODE && !g) { $('codeIn').value = c; text($('error'), 'Your friend invited you: press Join.'); } }; invited(); addEventListener('hashchange', invited);
  window.Game = { get g() { return g; }, get you() { return you; }, get pal() { return pal.o.position; }, get me() { return me; }, order, get picked() { return picked; }, names: () => spots.map((v, i) => v.name.visible ? i : -1).filter(i => i >= 0), at(i) { const v = spots[i].name.getWorldPosition(new T.Vector3()).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; } };   // for tests and the console
})();
