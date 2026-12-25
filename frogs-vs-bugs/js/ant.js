/* The Red Ant, sculpted in code with the tools from frog.js. An ant's look shows how much strength it has LEFT:
   LOOKS lists the armour, weakest first, and hitting an ant knocks it down from one look to the one before.
   AntArt.build(look, frame) is the whole ant in one step of its walk (FRAMES steps make a cycle). +z is forwards. */
(function () {
  'use strict';
  const T = window.THREE, { put } = window.FrogArt.tools, V = (x, y, z) => new T.Vector3(x, y, z), up = V(0, 1, 0);
  const FRAMES = 8;
  // from: the least strength that wears it. shell and trim are also the colours of the pieces that fly off.
  // body, deep and leg are the ant himself: every strength has a colour of its own, so a crowd can be read at a glance.
  const LOOKS = [
    { name: 'Red ants', from: 0, size: 1, shell: 0xf0392b, trim: 0xa5150f, body: 0xf5402f, deep: 0xb81a14, leg: 0x7a1712 },
    { name: 'Leaf ants', from: 9, size: 1.03, shell: 0x4fb829, trim: 0x256e17, body: 0xa6e04a, deep: 0x5c9e22, leg: 0x2f5a14 },
    { name: 'Acorn ants', from: 40, size: 1.06, shell: 0xd08a42, trim: 0x7a431c, body: 0xf3bd77, deep: 0xb26a2c, leg: 0x5a3014 },
    { name: 'Beetle-shell ants', from: 118, size: 1.1, shell: 0x2673ea, trim: 0x123f9c, body: 0x66bdff, deep: 0x2a72c8, leg: 0x16357a },
    { name: 'Iron ants', from: 283, size: 1.14, shell: 0xaab7c5, trim: 0x46525f, body: 0x6b788a, deep: 0x414c5b, leg: 0x262e38 },
    { name: 'Golden ants', from: 550, size: 1.19, shell: 0xffcf33, trim: 0xb8720a, body: 0xff9422, deep: 0xc25a0a, leg: 0x7a3206 },
    { name: 'Crystal ants', from: 850, size: 1.26, shell: 0xc05cff, trim: 0x5a1fb0, body: 0x6a3cba, deep: 0x3c1c78, leg: 0x2c1650 },
    // worn whatever the strength: camo, armoured, and both (mod 1, 2, 3)
    { name: 'Camo ants', from: 0, size: 1.14, shell: 0x6f8f35, trim: 0x37491c, body: 0x9aad52, deep: 0x5b6d2c, leg: 0x3a4a1c },
    { name: 'Armoured ants', from: 0, size: 1.22, shell: 0x55657a, trim: 0xf2b632, body: 0xf5402f, deep: 0xb81a14, leg: 0x5a1210 },
    { name: 'Armoured camo ants', from: 0, size: 1.26, shell: 0x5b7030, trim: 0xf2b632, body: 0x9aad52, deep: 0x5b6d2c, leg: 0x3a4a1c }
  ], STRENGTHS = 7;
  const look = (hp, mod) => { if (mod) return STRENGTHS - 1 + mod; let i = STRENGTHS - 1; while (i && hp < LOOKS[i].from) i--; return i; };

  const made = {}, once = (k, f) => made[k] || (made[k] = f());
  const small = new T.SphereGeometry(1, 8, 5), ball = new T.SphereGeometry(1, 10, 7), dot8 = new T.SphereGeometry(1, 6, 4), rod = new T.CylinderGeometry(1, 1, 1, 5, 1, true), cone = new T.ConeGeometry(1, 1, 8), gem = new T.CylinderGeometry(.62, 1, .62, 5), tip = new T.ConeGeometry(.62, .55, 5);
  const stick = (g, a, b, r, color, opt) => { const p = V(...a), q = V(...b), m = put(g, rod, color, opt); m.scale.set(r, p.distanceTo(q), r); m.position.copy(p).lerp(q, .5); m.quaternion.setFromUnitVectors(up, q.sub(p).normalize()); return m; };

  /* The ant is made of smooth turned shapes, like the wasp, so his outline is clean at any size. The belly is one drop lying on its
     side: k runs 0 at the front to 1 at the tail, and w is the angle from the top (radians, + is his left). */
  const LONG = 1.08, wide = k => .455 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(k, .86))), .56), on = (k, w, lift) => { const r = wide(k) + (lift || 0); return V(Math.sin(w) * r, Math.cos(w) * r, -k * LONG); };
  const round = new T.SphereGeometry(1, 16, 10), pea = new T.SphereGeometry(1, 7, 5), bead = new T.SphereGeometry(1, 12, 8), lidGeo = new T.SphereGeometry(.262, 12, 3, 0, Math.PI * 2, 0, 1.12);
  const ring = (a, b) => once('ring' + a + b, () => new T.LatheGeometry(Array.from({ length: b - a > .25 ? 4 : 3 }, (_, i) => { const k = a + (b - a) * i / (b - a > .25 ? 3 : 2); return new T.Vector2(Math.max(.001, wide(k)), -k * LONG); }).reverse(), 16).rotateX(Math.PI / 2));
  // a piece of shell that follows the belly from k0 to k1, between the angles lo(k) and hi(k), `thick` above it with its edges turned down
  const drape = (key, k0, k1, lo, hi, thick, nk, nw) => once(key, () => {
    const pos = [], index = [], K = nk + 2, W = nw + 2; for (let i = 0; i <= K; i++) for (let j = 0; j <= W; j++) {
      const rim = !i || !j || i === K || j === W, k = k0 + (k1 - k0) * Math.min(1, Math.max(0, (i - 1) / nk)), t = Math.min(1, Math.max(0, (j - 1) / nw)), p = on(k, lo(k) + (hi(k) - lo(k)) * t, rim ? -.03 : thick); pos.push(p.x, p.y, p.z);
      if (i < K && j < W) { const a = i * (W + 1) + j; index.push(a, a + 1, a + W + 1, a + 1, a + W + 2, a + W + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g; });
  const leafGeo = (l, w) => once('leaf' + l + w, () => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(-w, l * .25, -w * .9, l * .7, 0, l); s.bezierCurveTo(w * .9, l * .7, w, l * .25, 0, 0); return new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -.025); });
  const crystalOn = (g, p, n, r, tall, c, light) => { const o = new T.Group(); o.position.copy(p); o.quaternion.setFromUnitVectors(up, n); g.add(o); put(o, gem, c, { p: [0, tall * .3, 0], s: [r, tall, r] }); put(o, tip, light, { p: [0, tall * .88, 0], s: [r, tall, r] }); };
  const HEAD = V(0, .62, .52), SIZE = [.5, .45, .42];

  function build(n, frame) {
    const g = new T.Group(), L = LOOKS[n], dark = n === 6, camo = n === 7 || n === 9, plated = n === 8 || n === 9, step = frame / FRAMES * Math.PI * 2, c = L.body, deep = L.deep, leg = L.leg;
    // ---- legs: three move while the other three stand
    for (const e of [-1, 1]) for (const i of [0, 1, 2]) {
      const a = step + ((i + (e > 0 ? 1 : 0)) % 2) * Math.PI, lift = Math.max(0, Math.sin(a)) * .17, swing = Math.cos(a) * .16, z = [.26, .02, -.22][i], out = [.3, 0, -.34][i];
      const hip = [e * .14, .36, z * .6], knee = [e * .47, .5 + lift, z + out * .6 + swing * .5], foot = [e * .66, .07 + lift, z + out * 1.3 + swing];
      stick(g, hip, knee, .062, leg); stick(g, knee, foot, .05, leg); put(g, pea, leg, { p: knee, s: [.08, .08, .08] }); put(g, pea, deep, { p: foot, s: [.1, .07, .125], edge: leg });
    }
    // head and belly each swing round their own joint; whatever they wear comes along
    const joint = (y, z, turn, nod) => { const o = new T.Group(), q = new T.Group(); o.position.set(0, y, z); o.rotation.set(nod, turn, 0); q.position.set(0, -y, -z); o.add(q); g.add(o); return q; };
    const head = joint(.44 + Math.sin(step * 2) * .025, .2, Math.sin(step) * .09, Math.sin(step * 2) * .07), rear = joint(.44 + Math.sin(step * 2 + 1) * .03, -.2, -Math.sin(step) * .13, Math.sin(step * 2 + 1) * .06), belly = new T.Group(); belly.position.set(0, .47, -.12); belly.rotation.x = .16; rear.add(belly);
    put(g, bead, deep, { p: [0, .42, 0], s: [.25, .23, .3] });
    const E = [0, .3, .4, .6, .7, 1]; E.slice(1).forEach((b, i) => put(belly, ring(E[i], b), i % 2 ? deep : c));
    // a spot painted on the belly, or a stud when it has a height; the same for the head, seen from its middle along (x, y, z)
    const dab = (o, p, q, rx, rz, col, tall) => { const m = put(o, pea, col, { s: [rx, tall || .012, rz], flat: !tall }); m.position.copy(p); m.quaternion.setFromUnitVectors(up, q); return m; };
    const lean = (k, w) => { const a = on(k - .03, w), b = on(k + .03, w), t = b.sub(a).normalize(), r = V(Math.sin(w), Math.cos(w), 0); return r.addScaledVector(t, -r.dot(t)).normalize(); };
    const spot = (k, w, over, rx, rz, col, tall) => dab(belly, on(k, w, over), lean(k, w), rx, rz, col, tall);
    const brow = (x, y, z, over) => { const d = V(x, y, z).normalize(), q = 1 / Math.hypot(d.x / (SIZE[0] + over), d.y / (SIZE[1] + over), d.z / (SIZE[2] + over)), p = d.clone().multiplyScalar(q); return [p.clone().add(HEAD), V(p.x / SIZE[0] ** 2, p.y / SIZE[1] ** 2, p.z / SIZE[2] ** 2).normalize()]; };
    const dot = (x, y, z, over, r, col, tall) => { const [p, q] = brow(x, y, z, over); return dab(head, p, q, r, r, col, tall); };
    const spike = (o, p, q, r, tall, col) => { const m = put(o, cone, col, { s: [r, tall, r] }); m.position.copy(p).addScaledVector(q, tall * .42); m.quaternion.setFromUnitVectors(up, q); return m; };
    // a helmet: a clean cap over the back of the head with a rim that shows under it
    const cap = (reach, over, col, rim) => { for (const [r, o, k] of [[reach, over, col], [reach + .13, over - .025, rim]]) { const m = put(head, once('cap' + r.toFixed(2), () => new T.SphereGeometry(1, 16, 5, 0, Math.PI * 2, 0, r)), k, { p: HEAD.toArray(), s: SIZE.map(v => v + o) }); m.rotation.x = -.62; } };
    const shell = (key, k0, k1, w, thick, col, rim, nk, nw) => { if (rim) put(belly, drape(key + 'r', k0 - .035, k1 + .035, k => -w - .1, k => w + .1, thick - .03, nk, nw), rim); put(belly, drape(key, k0, k1, () => -w, () => w, thick, nk, nw), col); };

    // ---- face: big cross eyes high on the head, so they show from any side
    put(head, round, c, { p: HEAD.toArray(), s: SIZE });
    for (const e of [-1, 1]) {
      const p = V(e * .24, .88, .74), gaze = V(-e * .05, .66, .75).normalize();
      put(head, bead, dark ? 0xfff27a : 0xffffff, { p: p.toArray(), s: [.235, .245, .235], edge: leg });
      const eye = (r, x, y, k, col) => { const m = put(head, pea, col, { s: [r, .025, r * 1.3], flat: true }); m.position.copy(p).addScaledVector(gaze, k); m.position.x += x; m.position.y += y; m.quaternion.setFromUnitVectors(up, gaze); };
      eye(.112, -e * .05, -.02, .222, dark ? 0x7a0fb8 : 0x1c0d08); eye(.042, -e * .05 - .035, .04, .248, 0xffffff);
      const lid = put(head, lidGeo, deep, { p: p.toArray(), edge: leg }); lid.rotation.set(-.8, 0, e * .44);
      // jaws open and close as it walks, feelers sway
      const bite = Math.sin(step) * .06, hinge = [e * .2, .34, .86], mid = [e * (.27 + bite), .26, 1.05], end = [e * (.1 + bite), .24, 1.17];
      stick(head, hinge, mid, .07, leg); stick(head, mid, end, .052, leg); put(head, pea, leg, { p: mid, s: [.072, .072, .072] });
      const sway = Math.sin(step + e * 1.2) * .1, el = [e * .42, 1.24 + sway, .28], top = [e * .76, 1.26 - sway, .44 + sway]; stick(head, [e * .24, .95, .42], el, .04, leg); stick(head, el, top, .04, leg); put(head, pea, leg, { p: el, s: [.045, .045, .045] }); put(head, pea, L.shell === 0xf0392b ? 0xffa06a : n === 8 ? L.trim : L.shell, { p: top, s: [.11, .11, .11], edge: leg });
    }

    // ---- what he wears
    if (n === 1) {                                                  // one big leaf for a cloak, with its veins, and a sprout on his head
      const w = k => .16 + 1.12 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(.02, (k - .02) / .98))), .8) * (1 - .25 * k) + (k * 14 % 3 / 3) * .13;
      put(belly, drape('leafr', .04, 1, k => -w(k) - .12, k => w(k) + .12, .02, 14, 6), L.trim); put(belly, drape('leaf', .07, .97, k => -w(k), k => w(k), .055, 14, 6), L.shell);
      const vein = (key, pts, r) => put(belly, once(key, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => on(q[0], q[1], .055))), 8, r, 5)), 0xa6e04a, { flat: true }); vein('vein', [[.08, 0], [.35, 0], [.65, 0], [.94, 0]], .026); for (const e of [-1, 1]) for (const k of [.22, .42, .62]) vein('vein' + e + k, [[k, 0], [k + .07, e * .32], [k + .17, e * .62]], .017);
      for (const [x, turn, l] of [[-.03, .85, .46], [.03, -.75, .38]]) { const m = put(head, leafGeo(l, .17), L.shell, { p: [x, 1.02, .4], edge: L.trim }); m.rotation.set(-.35, 0, turn); }
    }
    if (n === 2) {                                                  // a nut on his back, and the acorn's own knobbly cap for a hat
      shell('nut', .14, .93, 1.45, .05, L.shell, L.trim, 6, 8); for (const w of [-.8, -.3, .3, .8]) put(belly, once('grain' + w, () => new T.TubeGeometry(new T.CatmullRomCurve3([.2, .4, .65, .86].map(k => on(k, w * (1 - k * .25), .05))), 8, .016, 4)), 0xa3602a, { flat: true }); spot(.32, -.55, .058, .06, .13, 0xffe2b0);
      cap(1.12, .1, 0x8a4a1e, 0x4a2409); stick(head, [0, 1.12, .3], [.05, 1.36, .2], .06, 0x4a2409); for (const [r, m] of [[.42, 5], [.82, 8]]) for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2 + r, y = Math.cos(r), h = Math.sin(r); const q = V(Math.sin(a) * h, y, Math.cos(a) * h).applyAxisAngle(V(1, 0, 0), -.62); dot(q.x, q.y, q.z, .1, .075, 0xb06a30, .035); }
    }
    if (n === 3) {                                                  // two shining wing cases with spots, and a horn
      for (const e of [-1, 1]) { const a = k => e * (.06 + Math.max(0, k - .5) * .28), b = () => e * 1.5, lo = e > 0 ? a : b, hi = e > 0 ? b : a; put(belly, drape('caser' + e, .06, .98, k => lo(k) - (e < 0 ? .09 : -.02), k => hi(k) + (e > 0 ? .09 : -.02), .05, 6, 4), L.trim); put(belly, drape('case' + e, .1, .95, lo, hi, .085, 6, 4), L.shell); for (const [k, w, r] of [[.3, .62, .085], [.62, .66, .1], [.46, 1.15, .06]]) spot(k, e * w, .09, r, r * 1.1, 0xc4efff); }
      cap(.98, .06, L.shell, L.trim); put(head, once('horn', () => new T.LatheGeometry([[.001, .62], [.045, .56], [.09, .34], [.13, .1], [.15, 0]].map(q => new T.Vector2(...q)).reverse(), 12).translate(0, 0, 0)), 0xfff3d8, { p: [0, 1.02, .34] }).rotation.x = .5;
    }
    if (n === 4 || n === 5) {                                       // plates that overlap down his back
      for (const [i, k0, k1, t] of [[2, .64, .94, .05], [1, .38, .7, .075], [0, .1, .44, .1]]) shell('plate' + i, k0, k1, 1.45, t, L.shell, L.trim, 3, 8);
      cap(1.06, .07, L.shell, L.trim); spot(.2, -.5, .105, .05, .12, 0xffffff); { const [p, q] = brow(-.45, .9, -.05, .07); dab(head, p, q, .06, .1, 0xffffff); }
    }
    if (n === 4) { for (const e of [-1, 1]) for (const [k, t] of [[.36, .1], [.63, .075], [.88, .05]]) spot(k, e * .85, t, .05, .05, L.trim, .03); for (const [k, t, h] of [[.28, .1, .42], [.56, .075, .36], [.82, .05, .3]]) spike(belly, on(k, 0, t), lean(k, 0), .12, h, 0xf4f8fb); { const [p, q] = brow(0, 1, -.1, .07); spike(head, p, q, .13, .42, 0xf4f8fb); } }
    if (n === 5) {                                                  // a crown and red jewels
      const crown = new T.Group(); crown.position.set(0, 1.12, .34); crown.rotation.x = -.25; head.add(crown); put(crown, once('crown', () => new T.CylinderGeometry(.33, .28, .18, 16)), 0xffe27a, { edge: L.trim }); for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + .63, x = Math.sin(a) * .27, z = Math.cos(a) * .27; put(crown, cone, 0xffe27a, { p: [x, .24, z], s: [.12, .34, .12], edge: L.trim }); put(crown, pea, 0xff4a3a, { p: [x, .42, z], s: [.055, .055, .055], edge: L.trim }); } put(crown, pea, 0xff3a2a, { p: [0, .01, .31], s: [.08, .08, .05], flat: true }); put(crown, pea, 0xd8231c, { p: [0, .06, 0], s: [.24, .16, .24], flat: true });
      for (const [k, t, r] of [[.26, .1, .11], [.56, .075, .095], [.82, .05, .075]]) spot(k, 0, t, r, r * 1.15, 0xff3a2a, .055);
    }
    if (n === 6) { for (const [k, w, r, h, l] of [[.44, 0, .17, .62, 1], [.24, -.62, .11, .4, 0], [.24, .62, .11, .4, 0], [.68, -.6, .12, .42, 0], [.68, .6, .12, .42, 0], [.84, 0, .1, .34, 0]]) crystalOn(belly, on(k, w, -.02), lean(k, w), r, h, l ? 0x7fe0ff : 0xc05cff, l ? 0xe8fbff : 0xf0d2ff); for (const [x, r, h] of [[0, .12, .44], [-.42, .08, .28], [.42, .08, .28]]) crystalOn(head, ...brow(x, 1, -.15, -.02), r, h, 0xc05cff, 0xf0d2ff); }
    if (n === 7) {                                                  // blotches of green and brown, and leaves stuck on to hide behind
      for (const [k, w, r, q] of [[.2, -.6, .17, 0], [.3, .7, .16, 1], [.5, -.25, .17, 1], [.55, 1.05, .13, 0], [.74, .35, .15, 0], [.72, -.85, .14, 0], [.4, -1.25, .13, 1]]) spot(k, w, .003, r, r * 1.2, q ? 0x6b4a24 : 0x4c6420);
      for (const [x, y, z, r, q] of [[-.7, .7, -.35, .15, 1], [.7, .75, -.3, .14, 0], [0, 1, -.35, .15, 0], [-.95, 0, .3, .1, 0], [.95, .05, .25, .11, 1]]) dot(x, y, z, .003, r, q ? 0x6b4a24 : 0x4c6420);
      for (const [k, w, l, t] of [[.3, 0, .46, .5], [.46, -.6, .4, -.6], [.52, .6, .4, .7]]) { const o = new T.Group(); o.position.copy(on(k, w)); o.quaternion.setFromUnitVectors(up, lean(k, w)); belly.add(o); put(o, leafGeo(l, .2), 0x6fd02c, { edge: 0x2f6a18 }).rotation.set(-.95, 0, t); } for (const [x, turn, l] of [[-.12, .8, .4], [.12, -.8, .4], [0, 0, .46]]) put(head, leafGeo(l, .17), 0x6fd02c, { p: [x, 1, .3], edge: 0x2f6a18 }).rotation.set(-.35, 0, turn);
    }
    if (plated) {                                                   // one heavy riveted dome over the back, and a helmet down to the eyes
      shell('dome', .06, .96, 1.62, .12, L.shell, L.trim, 6, 8); const band = (key, pts) => put(belly, once(key, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => on(q[0], q[1], .115))), 14, .05, 6)), L.trim); band('spine', [[.06, 0], [.3, 0], [.6, 0], [.95, 0]]); band('girth', [[.46, -1.62], [.46, -.8], [.46, 0], [.46, .8], [.46, 1.62]]);
      if (camo) for (const [k, w, r, q] of [[.2, -.7, .13, 0], [.28, .95, .14, 1], [.68, .6, .14, 0], [.66, -.9, .13, 1]]) spot(k, w, .123, r, r * 1.2, q ? 0x6b4a24 : 0x37491c);
      for (const e of [-1, 1]) for (const k of [.24, .7]) spot(k, e * .5, .12, .075, .075, 0xffe27a, .05); cap(1.16, .1, L.shell, L.trim); for (const x of [-.6, 0, .6]) dot(x, .95, -.1, .1, .075, 0xffe27a, .05); spot(.18, -.42, .125, .035, .09, 0xffffff);
      const crest = put(head, once('crest', () => new T.TorusGeometry(.5, .06, 6, 12, 1.7)), L.trim, { p: HEAD.toArray() }); crest.rotation.set(0, -Math.PI / 2, 0); crest.rotation.z = 0; crest.scale.set(1.04, 1.12, 1);
    }
    // the shine, always on the same side
    if (n === 0 || dark || n === 7) { spot(.2, -.5, .004, .06, .11, 0xffffff); spot(.36, -.55, .004, .035, .04, 0xffffff); }
    g.userData.edge = .062; return g;
  }
  window.AntArt = { LOOKS, FRAMES, look, build, tools: { stick, once, small, ball, dot8, cone, round, pea } };
})();
