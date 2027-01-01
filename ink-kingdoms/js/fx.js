/* Draws the models and makes them move: walking, fighting, building, working, smoke, shots and explosions.
   Everything that uses the same shape is drawn in one go (instancing), so big armies stay smooth. Nothing here changes the match.

   begin(): start a picture. model(): draw a model there, in the state it is in. end(): show it. The rest (puffs, shots, flags, bars) works the same way. */
(function () {
  'use strict';
  const T = window.THREE, M = window.Models, PI = Math.PI, mk = () => new M.Maker();
  window.FX = function (scene) {
    const solid = new T.MeshLambertMaterial({ vertexColors: true }), glass = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .11, depthWrite: false }), ghost = glass.clone(), plain = new T.MeshBasicMaterial({ vertexColors: true }), soft = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .28, depthWrite: false });
    ghost.opacity = .5; const pools = new Map([[solid, new Map()], [glass, new Map()], [ghost, new Map()], [plain, new Map()], [soft, new Map()]]), col = new T.Color(), WHITE = new T.Color(1, 1, 1);
    let time = 0, dt = 0, frame = 0, focus = { x: 0, z: 0 }; const view = new T.Frustum(), ball = new T.Sphere(), vp = new T.Matrix4();
    function put(g, m, mat = solid, tint = WHITE) {
      const pool = pools.get(mat); let e = pool.get(g); if (!e) { e = { n: 0, room: 0, mesh: null, used: 0 }; pool.set(g, e); } e.used = frame;
      if (e.n >= e.room) { const old = e.mesh, room = Math.max(4, e.room * 2), q = new T.InstancedMesh(g, mat, room); q.instanceColor = new T.InstancedBufferAttribute(new Float32Array(room * 3), 3); q.frustumCulled = false; q.matrixAutoUpdate = false; if (mat === soft) q.renderOrder = 1; if (old) { q.instanceMatrix.array.set(old.instanceMatrix.array); q.instanceColor.array.set(old.instanceColor.array); scene.remove(old); old.dispose(); } scene.add(q); e.mesh = q; e.room = room; }
      m.toArray(e.mesh.instanceMatrix.array, e.n * 16); const c = e.mesh.instanceColor.array, i = e.n * 3; c[i] = tint.r; c[i + 1] = tint.g; c[i + 2] = tint.b; e.n++;
    }
    function begin(now, d, cam, at) { time = now; dt = d; focus = at; frame++; for (const p of pools.values()) for (const e of p.values()) e.n = 0; view.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); }
    function end() {
      later(); drawBits(); drawFlying();
      for (const p of pools.values()) for (const [g, e] of p) { const q = e.mesh; q.count = e.n; q.visible = e.n > 0; if (e.n) { q.instanceMatrix.needsUpdate = q.instanceColor.needsUpdate = true; } else if (frame - e.used > 1200) { scene.remove(q); q.dispose(); g.dispose(); p.delete(g); } }      // shapes nobody has used for a while are let go
    }
    const sees = (x, y, z, r) => { ball.center.set(x, y, z); ball.radius = r; return view.intersectsSphere(ball); };

    // ---------- how each part moves ----------
    const P = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, off: false }, near0 = (a, b) => Math.exp(-a * b), beat = (t, every, n) => ((t + n * .37) % every + every) % every;
    /* q: the state. t: its own clock, w: how fast it walks (0 to 1), st: where it is in its step, roll: how far it has rolled, h: seconds since it last shot,
       a: where it aims, n: a number of its own, open: 0 to 1 (gates and spikes) */
    const swingArm = (t, n, every = 1.1) => { const b = beat(t, every, n); return b < .18 ? -1.9 + b / .18 * 2.6 : b < .5 ? .7 - (b - .18) / .32 * 1.1 : -.4 - (b - .5) / (every - .5) * 1.5; };
    const MOVE = {
      '': () => { }, still: () => { }, body: q => { P.y = Math.abs(Math.sin(q.st)) * .1 * q.w; P.rx = .1 * q.w; P.sy = 1 + Math.sin(q.t * 2 + q.n) * .012; P.rz = Math.sin(q.st) * .04 * q.w; if (q.h < .3) P.rx -= .12 * near0(q.h, 9); },
      ride: q => { P.y = Math.abs(Math.sin(q.st)) * .22 * q.w; P.rx = Math.sin(q.st * 2) * .07 * q.w + (q.h < .3 ? -.1 * near0(q.h, 8) : 0); P.sy = 1 + Math.sin(q.t * 1.7 + q.n) * .01; }, hull: q => { P.y = Math.sin(q.t * 1.9 + q.n) * .16; P.rx = .16 * q.w; P.rz = Math.sin(q.t * 1.3 + q.n) * .05; },
      legA: q => { P.rx = Math.sin(q.st) * .85 * q.w; }, legB: q => { P.rx = -Math.sin(q.st) * .85 * q.w; }, legC: q => { P.rx = -Math.sin(q.st + .5) * .85 * q.w; }, legD: q => { P.rx = Math.sin(q.st + .5) * .85 * q.w; },
      swing: q => { P.rx = -Math.sin(q.st) * .7 * q.w + Math.sin(q.t * 2 + q.n) * .04; P.y = Math.abs(Math.sin(q.st)) * .1 * q.w; }, guard: q => { P.rx = -.15 + Math.sin(q.st) * .2 * q.w; P.y = Math.abs(Math.sin(q.st)) * .1 * q.w; if (q.h < .5) P.rx -= .3; },
      gun: q => { const up = q.h < 1.6 ? 1 : 0; P.rx = (up ? 0 : .38 + Math.sin(q.t * 1.6 + q.n) * .03) + Math.sin(q.st) * .12 * q.w - (q.h < .4 ? .35 * near0(q.h, 11) : 0); P.z = q.h < .4 ? -.2 * near0(q.h, 12) : 0; P.y = Math.abs(Math.sin(q.st)) * .1 * q.w; },
      bow: q => { P.rx = q.h < 1.8 ? -.05 - (q.h > .5 ? .1 : 0) : .45; P.z = q.h < .25 ? .12 : 0; P.y = Math.abs(Math.sin(q.st)) * .1 * q.w; }, melee: q => { P.rx = q.h < .5 ? (q.h < .16 ? -1.7 + q.h / .16 * 2.6 : .9 - (q.h - .16) / .34 * 1.1) : -.2 + Math.sin(q.st) * .35 * q.w + Math.sin(q.t * 1.5 + q.n) * .04; P.rz = q.h < .3 ? .35 * (1 - q.h / .3) : 0; P.y = Math.abs(Math.sin(q.st)) * .1 * q.w; },
      thrust: q => { P.z = q.h < .36 ? Math.sin(q.h / .36 * PI) * .95 : 0; P.rx = q.h < 1.4 ? .05 : -.35 + Math.sin(q.st) * .08 * q.w; P.y = Math.abs(Math.sin(q.st)) * .1 * q.w; }, staff: q => { P.rx = -.12 + Math.sin(q.t * 2.2 + q.n) * .16; P.y = Math.abs(Math.sin(q.t * 2.2 + q.n)) * .08; },
      wheel: (q, p) => { P.rx = q.roll / (p.r || .5); }, barrel: q => { P.z = -.45 * near0(q.h, 5); P.rx = -.16 * near0(q.h, 7); }, spinz: q => { P.rz = q.h < .7 ? q.t * 26 : 0; P.z = -.06 * near0(q.h, 20); }, throw: q => { P.rx = q.h < .22 ? q.h / .22 * 2.1 : q.h < 2.2 ? 2.1 * (1 - (q.h - .22) / 1.98) : 0; }, punch: q => { P.z = q.h < .5 ? Math.sin(Math.min(1, q.h / .5) * PI) * 1.1 : -.25; },
      turret: q => { P.ry = Math.sin(q.t * .5 + q.n) * (q.h > 3 ? .3 : 0); P.z = -.2 * near0(q.h, 8); }, rotor: q => { P.ry = q.t * 24; }, tail: q => { P.rx = q.t * 30; }, wingL: q => { P.rz = -Math.sin(q.t * 6 + q.n) * .55; }, wingR: q => { P.rz = Math.sin(q.t * 6 + q.n) * .55; }, crew: q => { P.y = q.h < .8 ? Math.abs(Math.sin(q.h * 9)) * .12 : Math.abs(Math.sin(q.st)) * .1 * q.w; P.rx = .12 * q.w; },
      rise: q => { P.y = q.open * 1.75; }, spikes: q => { P.y = q.open * .62; }, blink: q => { const s = Math.sin(q.t * 4 + q.n) > 0 ? 1.25 : .55; P.sx = P.sy = P.sz = s; }, aim: q => { P.ry = q.a; P.rx = q.h > 4 ? Math.sin(q.t * .7 + q.n) * .05 : 0; kickBack(q, .3); }, aimspin: q => { P.ry = q.a; if (q.h < .7) P.rz = q.t * 24; kickBack(q, .08); },
      missile: q => { P.y = q.h < 3 ? -2.6 : q.h < 7 ? -2.6 * (1 - (q.h - 3) / 4) : 0; P.off = q.h < 2.6; }, tilt: q => { P.rx = Math.sin(q.t * .25) * .22; }, graze: (q, p) => { const a = q.t * .22 + p.n * 2.1 + q.n, go = Math.sin(q.t * .5 + p.n * 3) > -.2; P.x = Math.cos(a) * (.45 + (p.n % 2) * .25); P.z = Math.sin(a) * .7; P.ry = -a; P.rx = go ? 0 : .22; P.y = go ? Math.abs(Math.sin(q.t * 6 + p.n)) * .05 : 0; },
      crop: (q, p) => { P.rz = Math.sin(q.t * 1.6 + p.n * .8 + q.n) * .09; P.sy = .86 + .14 * Math.sin(q.t * .12 + q.n); }, spin: (q, p) => { if (p.z) P.rz = q.t * 1.8; else P.ry = q.t * 2.4; }, fire: q => { P.sy = 1 + Math.sin(q.t * 13 + q.n) * .22 + Math.sin(q.t * 7.3) * .12; P.sx = P.sz = 1 + Math.sin(q.t * 9 + 1) * .12; P.ry = q.t * 3; }, rose: q => { P.rz = q.t * .5; }, halo: q => { P.ry = q.t * 1.2; P.y = Math.sin(q.t * 1.6) * .1; },
      plane: q => { const b = beat(q.t, 9, q.n); if (b < 3.4) { const k = b / 3.4; P.z = -.9 + k * k * 16; P.y = Math.max(0, k * k * 16 - 3) * .6; P.rx = k > .45 ? -.35 : 0; P.off = k > .96; } else if (b < 6) P.off = true; else { const k = (b - 6) / 3; P.z = -.9 - (1 - k) * (1 - k) * 12; P.y = (1 - k) * (1 - k) * 7; P.rx = k < .8 ? .1 : 0; } }, spin0: q => { P.ry = q.t * .9 + q.n; }, hand: q => { P.rz = -q.t * .7; }, hour: q => { P.rz = -q.t * .06; }, glow: q => { const s = 1 + Math.sin(q.t * 3 + q.n) * .14; P.sx = P.sy = P.sz = s; }, bar: (q, p) => { P.sy = .5 + (Math.sin(q.t * (1 + p.n * .3) + p.n * 2 + q.n) + 1) * .5; },
      hammer: (q, p) => { P.rx = swingArm(q.t, q.n, 1.1); if (p.spark && hits(q, 1.1)) q.spark = p.spark; }, strike: (q, p) => { P.rx = swingArm(q.t, q.n + (p.n || 0), 1.5); }, dummy: (q, p) => { const b = beat(q.t, 1.5, q.n + (p.n || 0)) - .16; P.rx = b > 0 ? .5 * near0(b, 4) * Math.cos(b * 14) : 0; }, sway: (q, p) => { P.rx = Math.sin(q.t * 1.7 + (p.n || 0) * .6) * .07; }, bob: q => { P.y = Math.sin(q.t * 2) * .07; P.ry = Math.sin(q.t * .9) * .35; }, stand: q => { P.sy = 1 + Math.sin(q.t * 2 + q.n) * .015; }, lookout: q => { P.rx = -.5 + Math.sin(q.t * .7) * .2; },
      cart: q => { if (!q.live) return; const b = beat(q.t, 7, q.n), k = b < 2.6 ? b / 2.6 : b < 3.6 ? 1 : b < 6 ? 1 - (b - 3.6) / 2.4 : 0; P.z = -1.9 + (k * k * (3 - 2 * k)) * 2.7; P.y = k > .02 && k < .98 ? Math.abs(Math.sin(q.t * 18)) * .03 : 0; if (b > 2.6 && b < 3.5) P.rx = .35 * Math.sin((b - 2.6) / .9 * PI); }, pick: (q, p) => { P.rx = swingArm(q.t, q.n + p.at[0], 1.25); if (hits({ t: q.t, n: q.n + p.at[0] }, 1.25)) q.spark = [p.at[0], .9, p.at[2] - .7, true]; }, drill: q => { P.y = (Math.sin(q.t * 3) - 1) * .35; P.ry = q.t * 9; }, turn: q => { P.rx = q.t * 1.3; }, egg: q => { const b = beat(q.t, 4, q.n); P.rz = b < .8 ? Math.sin(b * 22) * .14 * (1 - b / .8) : 0; }, tree: q => { P.rz = Math.sin(q.t * 1.1 + q.n) * .035; P.rx = Math.sin(q.t * .8 + q.n * 2) * .03; }
    };
    function kickBack(q, far) { const k = far * near0(q.h, 7); P.x = -Math.sin(q.a) * k; P.z = -Math.cos(q.a) * k; }
    const hits = (q, every) => { const a = beat(q.t, every, q.n), b = beat(q.t - dt, every, q.n); return b < .18 && a >= .18; };

    // ---------- drawing a model ----------
    const base = new T.Matrix4(), one = new T.Matrix4(), two = new T.Matrix4(), out = new T.Matrix4(), v = new T.Vector3(), s3 = new T.Vector3(), e3 = new T.Euler(0, 0, 0, 'YXZ'), quat = new T.Quaternion();
    const set = (m, x, y, z, rx, ry, rz, sx, sy, sz) => m.compose(v.set(x, y, z), quat.setFromEuler(e3.set(rx, ry, rz)), s3.set(sx, sy, sz));
    /* w: { x, y, z, ry, s: size, sy: how much of its height is up, tip: how far it has fallen over, sink } */
    function model(m, w, q, see = false, tint = WHITE) {
      const s = (w.s || 1) * (m.s && m.body ? m.s : 1); if (!sees(w.x, (w.y || 0) + (m.h || 3) / 2 * s, w.z, ((m.h || 3) * .7 + 2.5) * s)) return false;
      set(base, w.x, w.y || 0, w.z, w.tip || 0, w.ry || 0, w.roll || 0, s, s * (w.sy === undefined ? 1 : w.sy), s); const mat = see ? see === 2 ? ghost : glass : solid; q.spark = null;
      for (const p of m.parts) {
        if (p.flag) { if (!see) cloth(base, p.at, p.s, tint === WHITE ? q.color : tint, q.n); continue; }
        P.x = P.y = P.z = P.rx = P.ry = P.rz = 0; P.sx = P.sy = P.sz = 1; P.off = false; (MOVE[p.move] || MOVE.still)(q, p); if (P.off) continue;
        if (p.s) { const t = (p.turn || 0) + (p.round ? Math.sin(q.t * .45) * 1.6 : 0); set(one, p.at[0], p.at[1], p.at[2], 0, t, 0, p.s, p.s, p.s); if (p.in) { set(two, p.in[0] + P.x, p.in[1] + P.y, p.in[2] + P.z, P.rx, P.ry, P.rz, P.sx, P.sy, P.sz); one.multiply(two); } else one.scale(s3.set(P.sx, P.sy, P.sz)); }
        else set(one, p.at[0] + P.x, p.at[1] + P.y, p.at[2] + P.z, P.rx, P.ry, P.rz, P.sx, P.sy, P.sz);
        put(p.g, out.multiplyMatrices(base, one), mat, tint);
      }
      if (q.spark && !see) { v.set(q.spark[0], q.spark[1], q.spark[2]).applyMatrix4(base); for (let i = 0; i < 3; i++) bit(v.x, v.y, v.z, { c: q.spark[3] ? 0xffd54a : 0xffc060, v: 2.2, up: 2.4, g: 9, life: .45, s: .13 }); }
      if (m.smoke && !see && !q.calm && Math.random() < dt * 2.2 && Math.abs(w.x - focus.x) + Math.abs(w.z - focus.z) < 90) { v.set(m.smoke[0], m.smoke[1], m.smoke[2]).applyMatrix4(base); bit(v.x, v.y, v.z, { c: 0xd9dde0, v: .25, up: 1.3, g: -.2, life: 2.2, s: .25, to: .8 }); } return true;
    }
    // flags wave: a cloth is five strips, each one following the one before
    const STRIP = mk().box(0xffffff, .5, -.5, 0, 1, 1, 1).done(), EDGE = mk().box(0xffffff, 0, 0, 0, 1, 1, 1).done();
    function cloth(m, at, s, color, n = 0) { col.set(color); let x = 0, z = 0; for (let i = 0; i < 5; i++) { const a = Math.sin(time * 5 - i * .9 + n) * (.16 + i * .12); set(one, at[0] + x, at[1] - .35 * s, at[2] + z, 0, a, 0, .27 * s, .75 * s * (1 - i * .03), .05); put(STRIP, out.multiplyMatrices(m, one), solid, col); x += Math.cos(a) * .25 * s; z -= Math.sin(a) * .25 * s; } }
    const flag = (x, y, z, s, color, n) => { set(base, x, y, z, 0, .4, 0, 1, 1, 1); cloth(base, [0, 0, 0], s, color, n); };
    // health bars face you; rings and shadows lie on the ground
    const PLATE = new T.PlaneGeometry(1, 1).toNonIndexed(), paint = g => { const n = g.attributes.position.count; g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; }, DISC = paint(new T.CircleGeometry(1, 20).rotateX(-PI / 2).toNonIndexed()), RING = paint(new T.RingGeometry(.82, 1, 32).rotateX(-PI / 2).toNonIndexed()), THIN = paint(new T.RingGeometry(.95, 1, 48).rotateX(-PI / 2).toNonIndexed()); paint(PLATE);
    let face = new T.Quaternion(), lens = new T.Vector3(); const facing = cam => { face = cam.quaternion; lens = cam.position; };
    function bar(x, y, z, part, wide, color = 0x38c04a) { const k = Math.max(.02, Math.min(1, part)); v.set(x, y, z); put(PLATE, out.compose(v, face, s3.set(wide + .12, .3, 1)), plain, col.set(0x1b2430)); const r = new T.Vector3(-(1 - k) * wide / 2, 0, .03).applyQuaternion(face); v.add(r); put(PLATE, out.compose(v, face, s3.set(wide * k, .18, 1)), plain, col.set(k < .35 ? 0xe04030 : k < .65 ? 0xe8b020 : color)); }
    const lie = (g, x, y, z, r, color, mat) => { set(one, x, y, z, 0, 0, 0, r, 1, r); put(g, one, mat, col.set(color)); };
    const ring = (x, z, r, color, y = .14) => lie(RING, x, y, z, r, color, plain), line = (x, z, r, color, y = .16) => lie(THIN, x, y, z, r, color, plain), shade = (x, z, r, y = .05) => lie(DISC, x, y, z, r, 0x000000, soft), glow = (x, z, r, color, y = .1) => lie(DISC, x, y, z, r, color, soft), post = (x, y, z, w, h, color, ry = 0) => { set(one, x, y, z, 0, ry, 0, w, h, w); put(EDGE, one, solid, col.set(color)); };

    // ---------- bits: smoke, dust, sparks, splinters, coins ----------
    const bits = [], BIT = mk().ball(0xffffff, 0, -.5, 0, 1, 1, 1).done(), CUBE = mk().box(0xffffff, 0, -.5, 0, 1, 1, 1).done(), COIN = mk().tube(0xffd54a, 0, -.1, 0, 1, .2, 1, PI / 2).tube(0xfff0a0, 0, -.12, 0, .6, .24, .6, PI / 2).done(), PLUS = mk().box(0x4ade6a, 0, -.5, 0, .34, 1, .3).box(0x4ade6a, 0, -.17, 0, 1, .34, .3).done(), KIND = { ball: BIT, cube: CUBE, coin: COIN, plus: PLUS };
    /* o: c colour, v how fast outwards, up, g how it falls, life, s size at the start, to size at the end, k what shape, spin */
    function bit(x, y, z, o) { if (bits.length > 900) return; const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (o.v || 0); bits.push({ x, y, z, vx: Math.cos(a) * r + (o.vx || 0), vz: Math.sin(a) * r + (o.vz || 0), vy: (o.up || 0) * (.7 + Math.random() * .6), g: o.g || 0, age: 0, life: o.life * (.75 + Math.random() * .5), s: o.s, to: o.to === undefined ? 0 : o.to, c: o.c, k: KIND[o.k || 'ball'], spin: o.spin || 0, a: Math.random() * 6 }); }
    function drawBits() {
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]; b.age += dt; if (b.age > b.life) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; } b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .1 && b.g > 0) { b.y = .1; b.vy *= -.35; b.vx *= .6; b.vz *= .6; }
        const k = b.age / b.life, s = b.to ? (b.s + (b.to - b.s) * Math.sqrt(k)) * (k > .7 ? (1 - k) / .3 : 1) : b.s * (1 - k * k); if (s < .01 || Math.abs(b.x - lens.x) + Math.abs(b.y - lens.y) + Math.abs(b.z - lens.z) < 9) continue; set(one, b.x, b.y, b.z, b.spin * b.age, b.a + b.spin * b.age, 0, s, s, s); put(b.k, one, b.k === COIN || b.k === PLUS ? plain : solid, b.k === COIN || b.k === PLUS ? WHITE : col.set(b.c));
      }
    }
    const many = (n, x, y, z, o) => { for (let i = 0; i < n; i++) bit(x, y, z, o); };
    const waves = []; const wave = (x, z, r, color, life = .6) => waves.push({ x, z, r, color, t: 0, life });
    function boom(x, y, z, r, c) {                    // an explosion r wide
      const n = Math.min(26, 5 + r * 3); many(n, x, y + .4, z, { c: 0xffb030, v: r * 2.2, up: r * 1.5, g: 5, life: .45, s: .35 + r * .12 }); many(n * .6, x, y + .4, z, { c: 0xff6a24, v: r * 1.6, up: r * 1.2, g: 3, life: .55, s: .4 + r * .14 }); many(n * .4, x, y + .5, z, { c: 0xa09c96, v: r * .9, up: 2, g: -.4, life: 1.1, s: .3, to: .6 + r * .18 }); many(n * .6, x, y + .3, z, { c: c || 0x6b5a44, v: r * 2, up: 6 + r, g: 16, life: .9, s: .22, k: 'cube', spin: 9 }); wave(x, z, r * 1.1, 0xfff0c0, .35); if (y < 1) shake(r * .02 * Math.max(0, 1 - Math.hypot(x - focus.x, z - focus.z) / 60));
    }
    let shaking = 0; const shake = n => { shaking = Math.min(.5, Math.max(shaking, n)); };
    const dust = (x, z, n = 6, wide = 1.5, c = 0xb8a684) => many(n, x, .2, z, { c, v: wide * 1.5, up: 1, g: .6, life: .8, s: .25, to: .7 });
    const rubble = (x, z, h, c) => { many(12, x, h * .5, z, { c, v: 3, up: 4, g: 14, life: 1.1, s: .42, k: 'cube', spin: 7 }); many(8, x, h * .4, z, { c: 0x8a8578, v: 2.4, up: 4, g: 14, life: 1.1, s: .34, k: 'cube', spin: 7 }); dust(x, z, 10, 2); };

    // ---------- what flies through the air ----------
    const things = {}, thing = k => things[k] || (things[k] = M.things(k)), flying = [], todo = [];
    const FLY = { bullet: { v: 75, r: .12 }, arrow: { v: 26, arc: .12 }, ball: { v: 26, arc: .1, boom: .8 }, stone: { v: 15, arc: .38, boom: 1.1, spin: 5 }, shell: { v: 42, arc: .03, boom: 1 }, rocket: { v: 24, arc: .14, boom: 1.1, trail: 0xe8e2d8 }, missile: { v: 24, arc: .75, boom: 4, trail: 0xf0ece4 }, fire: { v: 18, arc: .05, boom: .7, trail: 0xff9a30 } };
    /* from, to: [x, y, z]. splash: how wide it hits */
    function shoot(kind, from, to, splash = 0) {
      const F = FLY[kind]; if (!F || flying.length > 250) return; const d = Math.hypot(to[0] - from[0], to[2] - from[2]); flying.push({ k: kind, F, from, to, d, t: 0, life: Math.max(.05, d / F.v), splash });
      const a = Math.atan2(to[0] - from[0], to[2] - from[2]), x = from[0] + Math.sin(a) * .5, z = from[2] + Math.cos(a) * .5; if (kind !== 'arrow' && kind !== 'stone') many(kind === 'bullet' ? 2 : 6, x, from[1], z, { c: 0xffd070, v: 1, up: .4, life: .12, s: kind === 'bullet' ? .28 : .6, vx: Math.sin(a) * 3, vz: Math.cos(a) * 3 }); if (kind === 'ball' || kind === 'shell' || kind === 'rocket') many(4, x, from[1], z, { c: 0xe0e0dc, v: 1, up: .8, life: .9, s: .3, to: .8, vx: Math.sin(a) * 1.5, vz: Math.cos(a) * 1.5 });
    }
    function drawFlying() {
      for (let i = flying.length - 1; i >= 0; i--) {
        const q = flying[i], F = q.F; q.t += dt; const k = q.t / q.life;
        if (k >= 1) { flying[i] = flying[flying.length - 1]; flying.pop(); const r = F.boom ? Math.max(F.boom, q.splash * .8) : 0; if (r > 0) boom(q.to[0], Math.max(0, q.to[1] - 1), q.to[2], r); else many(q.k === 'bullet' ? 2 : 1, q.to[0], q.to[1], q.to[2], { c: 0xffe9a0, v: 2, up: 1.5, g: 8, life: .25, s: .14 }); continue; }
        const arc = (F.arc || 0) * q.d, x = q.from[0] + (q.to[0] - q.from[0]) * k, y = q.from[1] + (q.to[1] - q.from[1]) * k + 4 * arc * k * (1 - k), z = q.from[2] + (q.to[2] - q.from[2]) * k, rise = (q.to[1] - q.from[1] + 4 * arc * (1 - 2 * k)) / (q.d || 1);
        set(one, x, y, z, F.spin ? q.t * F.spin : -Math.atan(rise), Math.atan2(q.to[0] - q.from[0], q.to[2] - q.from[2]), 0, 1, 1, 1); put(thing(q.k), one, q.k === 'bullet' ? plain : solid); if (F.trail && Math.random() < dt * 50) bit(x, y, z, { c: F.trail, v: .2, life: .5, s: .3, to: .5 });
      }
      for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const k = w.t / w.life; if (k >= 1) { waves.splice(i, 1); continue; } line(w.x, w.z, w.r * (.2 + .8 * Math.sqrt(k)), w.color, .2 + .1 * (1 - k)); }
    }
    const after = (sec, f) => todo.push({ t: sec, f }); function later() { for (let i = todo.length - 1; i >= 0; i--) if ((todo[i].t -= dt) <= 0) { const q = todo[i]; todo.splice(i, 1); q.f(); } }
    const thingAt = (k, x, y, z, ry, s = 1, rx = 0, rz = 0) => { set(one, x, y, z, rx, ry, rz, s, s, s); put(thing(k), one); };
    const shape = (g, x, y, z, ry, s, sy = s, tint = WHITE, see = false) => { set(one, x, y, z, 0, ry, 0, s, sy, s); put(g, one, see ? glass : solid, tint); };
    const clear = () => { bits.length = flying.length = waves.length = todo.length = 0; shaking = 0; };
    return { begin, end, model, flag, bar, ring, line, shade, glow, post, bit, many, boom, dust, rubble, wave, shoot, after, shape, thingAt, facing, clear, shake, sees, jolt: () => { const n = shaking; shaking = Math.max(0, shaking - dt * 1.2); return n; }, get count() { return bits.length + flying.length; } };
  };
})();
