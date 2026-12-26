/* The Tongue Frog, sculpted in code. FrogArt.parts(tiers, team) gives unmerged groups: body, head, jaw and one eyelid
   per eye, each around its own pivot (see PIVOT). game.js merges, outlines and animates them. +z is the way the frog looks.
   tiers is one number per upgrade path. The highest path decides the big gear, the other adds its small extras:
   path 0 smasher: headband, helmet, horns, gold and stone / wrist bands
   path 1 eater: headband, chef hat, red chef, golden chef / neck scarf and fork
   path 2 hunter: headband, flying cap and goggles, night cap, purple hunter / feathers */
(function () {
  'use strict';
  const T = window.THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  // skin is the crown and limbs, face the lighter front, suit the body (it changes with the last upgrade)
  const TEAM = { green: { skin: 0x2fae3f, dark: 0x1f8a35, face: 0xa6e24a, belly: 0xf1f2a0 }, orange: { skin: 0xe8702a, dark: 0xb94e18, face: 0xffb84d, belly: 0xffeeb0 } };
  const PIVOT = { head: [0, .5, -.02], jaw: [0, .16, -.12], lid: [[-.36, .64, .22], [.36, .64, .22]] };   // jaw and lids are inside the head

  // ---------- smooth shapes: describe a solid by its distance function, then skin it ----------
  const egg = (cx, cy, cz, rx, ry, rz) => (x, y, z) => { x -= cx; y -= cy; z -= cz; const a = Math.hypot(x / rx, y / ry, z / rz), b = Math.hypot(x / rx / rx, y / ry / ry, z / rz / rz); return b ? a * (a - 1) / b : -Math.min(rx, ry, rz); };
  const limb = (a, b, r0, r1) => (x, y, z) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], p = [x - a[0], y - a[1], z - a[2]], h = Math.max(0, Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]))); return Math.hypot(p[0] - d[0] * h, p[1] - d[1] * h, p[2] - d[2] * h) - (r0 + (r1 - r0) * h); };
  const blend = (k, ...f) => (x, y, z) => f.reduce((m, q) => { const d = q(x, y, z); if (m === null) return d; const h = Math.max(0, k - Math.abs(m - d)) / k; return Math.min(m, d) - h * h * k / 4; }, null);
  const slope = (f, x, y, z) => { const e = .004; return V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); };
  function skin(f, lo, hi, step) {
    step *= step < .07 ? 1 : 1.12; lo = lo.map(q => q - step); hi = hi.map(q => q + step);   // a margin, so no shape is cut off at the box
    const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / step) + 1), id = (i, j, k) => i + n[0] * (j + n[1] * k), val = new Float32Array(n[0] * n[1] * n[2]), at = new Int32Array(val.length).fill(-1), pos = [], nor = [], tri = [];
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) val[id(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
    // one point per cell the surface passes through
    for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
      let c = 0, x = 0, y = 0, z = 0; const v = (a, b, d) => val[id(i + a, j + b, k + d)];
      for (let e = 0; e < 3; e++) for (let q = 0; q < 4; q++) { const a = [0, 0, 0]; a[(e + 1) % 3] = q & 1; a[(e + 2) % 3] = q >> 1; const b = a.slice(); b[e] = 1; const p = v(...a), r = v(...b); if ((p < 0) === (r < 0)) continue; const t = p / (p - r); c++; x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; }
      if (!c) continue; x = lo[0] + (i + x / c) * step; y = lo[1] + (j + y / c) * step; z = lo[2] + (k + z / c) * step;
      let m; for (let q = 0; q < 3; q++) { m = slope(f, x, y, z); const d = f(x, y, z); x -= m.x * d; y -= m.y * d; z -= m.z * d; } at[id(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(m.x, m.y, m.z);
    }
    const D = [1, n[0], n[0] * n[1]];
    for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const o = id(i, j, k); for (let e = 0; e < 3; e++) { const a = val[o] < 0, b = val[o + D[e]] < 0; if (a === b) continue; const u = D[(e + 1) % 3], w = D[(e + 2) % 3], q = [at[o], at[o - u], at[o - u - w], at[o - w]]; if (a) tri.push(q[0], q[1], q[2], q[0], q[2], q[3]); else tri.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(tri); g.userData.smooth = true; return g;
  }

  const ball = new T.SphereGeometry(1, 14, 10), box = new T.BoxGeometry(1, 1, 1), tiny = new T.SphereGeometry(1, 10, 5), iris = new T.SphereGeometry(1, 20, 4), orb = new T.SphereGeometry(1, 20, 14), up = V(0, 1, 0);
  const put = (g, geo, color, opt) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color })); if (opt && opt.s) m.scale.set(...opt.s); if (opt && opt.p) m.position.set(...opt.p); if (opt && opt.flat) m.userData.flat = true; if (opt && opt.edge !== undefined) m.userData.edge = opt.edge; g.add(m); return m; };
  // a painted mark lying on a surface: found by walking from `from` towards the solid
  const mark = (g, f, from, dir, rx, rz, color, lift) => { const p = V(...from), d = V(...dir).normalize(); for (let i = 0; i < 40; i++) p.addScaledVector(d, f(p.x, p.y, p.z) * .8); const n = slope(f, p.x, p.y, p.z), m = put(g, tiny, color, { s: [rx, lift || .022, rz], flat: true }); m.position.copy(p); m.quaternion.setFromUnitVectors(up, n); return m; };
  const line = (g, f, pts, r, color) => { const c = pts.map(q => { const p = V(...q); for (let i = 0; i < 20; i++) p.addScaledVector(slope(f, p.x, p.y, p.z), -f(p.x, p.y, p.z)); return p; }); put(g, new T.TubeGeometry(new T.CatmullRomCurve3(c), 14, r, 4), color, { flat: true }); };

  // one big round head, a small body mostly hidden under it, two fists in front, feet peeking out at the sides
  const torso = blend(.14, egg(0, .3, -.2, .4, .28, .4), egg(0, .34, .08, .32, .25, .26));
  const skull = blend(.13, egg(0, .32, .1, .66, .4, .55), egg(0, .23, .3, .52, .24, .38), egg(-.36, .6, .12, .235, .22, .24), egg(.36, .6, .12, .235, .22, .24));
  const shapes = {}, once = (k, make) => shapes[k] || (shapes[k] = make()), LO = [-.86, -.2, -.66], HI = [.86, 1, .9];
  /* Slice a skinned shape along where(x, y, z) = 0, so colour borders are clean lines and not zigzags along the triangles.
     Returns the part where it is negative, the rest, and a wall `drop` deep under the cut. */
  function slice(geo, where, drop) {
    const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index, out = [[[], []], [[], []], [[], []]], v = i => { const q = [P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)]; q.push(where(q[0], q[1], q[2])); return q; };
    const add = (t, ps) => { for (let k = 1; k + 1 < ps.length; k++) for (const q of [ps[0], ps[k], ps[k + 1]]) { t[0].push(q[0], q[1], q[2]); t[1].push(q[3], q[4], q[5]); } };
    const mid = (a, b) => { let lo = 0, hi = 1, m; for (let k = 0; k < 9; k++) { m = (lo + hi) / 2; const w = where(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m); if ((w < 0) === (a[6] < 0)) lo = m; else hi = m; } return a.map((q, k) => q + (b[k] - q) * m); };
    for (let i = 0; i < I.count; i += 3) {
      const t = [v(I.getX(i)), v(I.getX(i + 1)), v(I.getX(i + 2))], inn = [], ex = [], rim = [];
      for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; (a[6] < 0 ? inn : ex).push(a); if ((a[6] < 0) !== (b[6] < 0)) { const m = mid(a, b); inn.push(m); ex.push(m); rim.push(m); } }
      if (inn.length > 2) add(out[0], inn); if (ex.length > 2) add(out[1], ex);
      if (rim.length === 2 && drop) { const lowr = q => q.map((w, k) => k < 3 ? w - q[k + 3] * drop : w); add(out[2], [rim[0], rim[1], lowr(rim[1]), lowr(rim[0])]); }
    }
    return out.map(t => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(t[0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute(t[1], 3)); g.userData.smooth = true; return g; });
  }
  // something worn on the head: `thick` above the skin, only where `where` is negative, with a dark lower edge
  const wear = (g, key, thick, where, color, edge, plain) => { const q = once(key, () => slice(skin((x, y, z) => skull(x, y, z) - thick, LO, HI, .075), where, thick + .05)); put(g, q[0], color, { flat: plain }); put(g, q[2], edge, { flat: true }); };
  const layerFn = skull;
  const front = (x, y, z) => .7 * (.2 - z + Math.max(0, y - .3) * .85 + Math.max(0, .2 - Math.abs(x)) * .9 - Math.max(0, .3 - y) * .4);                  // the lighter face, with a peak between the eyes
  const eyes = (x, y, z) => .285 - Math.min(Math.hypot(x + .36, y - .64, z - .22), Math.hypot(x - .36, y - .64, z - .22));                           // keeps hats clear of the eyes
  const capShape = (x, y, z) => Math.max(z - .16 + Math.max(0, .3 - y) * .8, eyes(x, y, z), .16 - y);

  // the last tier of each path changes the whole frog
  const GRAND = [{ skin: 0x1f7d6b, dark: 0x145548, face: 0x8fd9ae, belly: 0xe8f2c0 }, { skin: 0xf2a516, dark: 0xc97c08, face: 0xffe27a, belly: 0xfff3c4 }, { skin: 0x5b3fb8, dark: 0x3d2788, face: 0xb79cff, belly: 0xe6dcff }];
  const BAND = [[0xe5281f, 0x7c120d], [0xffc12e, 0x8a5a08], [0x18b6b0, 0x0a5552]];
  const lead = t => t.indexOf(Math.max(...t));                     // the path a frog is known by

  function parts(tiers, team) {
    const main = lead(tiers), lv = tiers[main], A = main === 0 ? lv : 0, B = main === 1 ? lv : 0, C = main === 2 ? lv : 0;
    const c = lv === 5 ? GRAND[main] : TEAM[team || 'green'], skinEdge = { edge: c.skin }, body = new T.Group(), head = new T.Group(), jaw = new T.Group(), lids = [], ink = 0x12381c, gold = 0xffc12e;
    const coat = B === 5 ? 0xffd34d : B === 4 ? 0xe5281f : B === 3 ? 0xffffff : c.skin, cap = C === 5 ? 0x2a1a4a : C === 4 ? 0x2c4a7c : 0x8a4c22, iron = A === 5 ? gold : A === 4 ? 0x5a6675 : 0xa9b6c4;
    // ---- body
    put(body, once('torso', () => skin(torso, [-.6, -.05, -.8], [.6, .75, .5], .083)), coat);
    for (const e of [-1, 1]) {
      put(body, once('foot' + e, () => skin(blend(.05, egg(e * .6, .08, -.1, .14, .07, .18), limb([e * .58, .06, .02], [e * .52, .05, .16], .05, .07), limb([e * .62, .06, 0], [e * .67, .05, .18], .05, .07), limb([e * .64, .06, -.04], [e * .78, .05, .08], .05, .07)), [e * .64 - .36, -.06, -.36], [e * .64 + .36, .24, .34], .06)), c.face, skinEdge);
      put(body, once('leg' + e, () => skin(egg(e * .47, .21, -.3, .22, .21, .28), [e * .47 - .3, -.06, -.66], [e * .47 + .3, .5, .06], .075)), B >= 3 ? (B === 5 ? 0xffffff : 0x4a5a78) : c.skin);
      put(body, once('arm' + e, () => skin(limb([e * .3, .34, .1], [e * .36, .14, .42], .12, .1), [e * .32 - .22, -.04, -.06], [e * .32 + .22, .54, .68], .068)), coat);
      put(body, once('fist' + e, () => skin(blend(.045, egg(e * .38, .11, .5, .145, .11, .12), limb([e * .3, .09, .54], [e * .27, .07, .65], .055, .07), limb([e * .38, .09, .56], [e * .39, .07, .69], .055, .07), limb([e * .46, .09, .54], [e * .51, .07, .63], .055, .07)), [e * .38 - .3, -.06, .3], [e * .38 + .3, .3, .84], .053)), c.face, skinEdge);
      if (tiers[0]) {                                              // smasher: wrist bands, then studs
        const w = put(body, once('wrist', () => new T.CylinderGeometry(.155, .15, .13, 18)), A >= 3 ? iron : BAND[0][0], { p: [e * .355, .19, .37] }); w.quaternion.setFromUnitVectors(up, V(e * .16, -.52, .84).normalize());
        if (tiers[0] > 1) for (const a of [-.1, 0, .1]) put(body, tiny, A >= 3 ? 0xffffff : 0xdfe6ee, { s: [.036, .036, .036], p: [e * .355 + a, .315 - Math.abs(a) * .35, .43 - Math.abs(a) * .2], flat: true });
      }
      if (A >= 4) { put(body, ball, iron, { s: [.23, .17, .24], p: [e * .62, .34, -.08] }); put(body, once('spike', () => new T.ConeGeometry(.08, .26, 12)), 0xfff3d8, { p: [e * .78, .52, -.08] }).rotation.z = -e * .6; }
    }
    if (tiers[1] || C >= 4) {
      const col = C === 4 ? 0x19c2d8 : C === 5 ? 0xff3d6e : B >= 4 ? 0xffffff : B === 3 ? 0xe5281f : gold;
      put(body, once('scarf', () => skin((x, y, z) => Math.max(torso(x, y, z) - .07, Math.abs(z - .24 + (y - .3) * .3) - .08), [-.6, -.1, -.1], [.6, .8, .6], .068)), col);
      if (C >= 4) for (const e of [-1, 1]) put(body, once('trail' + e, () => skin(blend(.06, limb([0, .3, -.45], [e * .16, .3, -.8], .08, .13), limb([e * .16, .3, -.8], [e * .2, .26, -1.05], .13, .1)), [-.45, .05, -1.3], [.45, .55, -.3], .07)), col);
    }
    if (tiers[1] > 1) {                                            // eater: a fork, gold for the great chefs
      const shine = B >= 4 ? gold : 0xdfe6ee, fork = new T.Group(), big = B === 5 ? 1.3 : 1; fork.position.set(-.4, .2, .56); fork.rotation.set(0, -.2, 0); fork.scale.setScalar(big); body.add(fork);
      put(fork, box, 0x6b3a1c, { s: [.08, .08, .5], p: [0, 0, -.1] }); put(fork, box, shine, { s: [.44, .07, .1], p: [0, 0, .2] }); for (const x of [-.18, 0, .18]) put(fork, box, shine, { s: [.075, .07, .34], p: [x, 0, .4] });
    }
    // ---- head: dark crown, lighter face
    const [face, crown] = once('head', () => slice(skin(skull, LO, HI, .08), front)); put(head, crown, c.skin); put(head, face, c.face, skinEdge);
    for (const e of [-1, 1]) {
      const [ex, ey, ez] = PIVOT.lid[e < 0 ? 0 : 1], gaze = V(-e * .06, .66, .75).normalize(), side = V(1, 0, 0), high = gaze.clone().cross(side).normalize();
      put(head, orb, C === 5 ? 0xffe9f1 : 0xffffff, { s: [.235, .24, .235], p: [ex, ey, ez], edge: c.skin });
      const dot = (r, a, b, k, col) => { const p = V(ex, ey, ez).addScaledVector(gaze, k).addScaledVector(side, a).addScaledVector(high, b), m = put(head, iris, col, { s: [r, .03, r * 1.3], flat: true }); m.position.copy(p); m.quaternion.setFromUnitVectors(up, gaze); };
      dot(.092, -e * .045, -.035, .212, C === 5 ? 0xd3164b : 0x2b1608); dot(.038, -e * .045 - .032, .02, .238, 0xffffff); dot(.017, -e * .045 + .034, -.07, .236, 0xffffff);
      mark(head, skull, [e * .085, .32, 1.2], [0, 0, -1], .026, .034, ink);
      // the eyelid doubles as the brow: tilted towards the nose for a determined look
      const L = new T.Group(), q = put(L, once('lid', () => new T.SphereGeometry(.276, 22, 6, 0, Math.PI * 2, 0, 1.22)), C >= 3 ? cap : A >= 3 ? iron : c.skin); q.rotation.set(-.8, 0, e * .36); const brow = put(q, once('brow', () => new T.TorusGeometry(.262, .017, 5, 30).rotateX(Math.PI / 2)), ink, { p: [0, .094, 0], flat: true }); brow.userData.keep = true; lids.push(L);
    }
    if (lv < 3) for (const [x, z, a] of [[0, -.08, .11], [-.2, -.22, .065], [.2, -.24, .075], [.02, -.34, .05]]) if (!lv || z > -.1 || z < -.3) mark(head, skull, [x, 1.3, z], [0, -1, 0], a, a * 1.1, c.dark);
    line(head, layerFn, [[-.5, .24, .5], [-.3, .13, .66], [0, .09, .74], [.3, .13, .66], [.5, .24, .5]], .021, ink);
    // ---- lower jaw with the inside of the mouth on top; hidden until it opens
    const [, jy, jz] = PIVOT.jaw; put(jaw, ball, c.belly, { s: [.5, .16, .46], p: [0, .1 - jy, .2 - jz], edge: c.skin }); put(jaw, ball, 0x8d1f3a, { s: [.45, .1, .41], p: [0, .17 - jy, .21 - jz], flat: true }); put(jaw, ball, 0xff6f91, { s: [.22, .08, .31], p: [0, .21 - jy, .2 - jz], flat: true });

    // ---- headgear
    const ridge = (key, wide, color) => put(head, once(key, () => slice(skin((x, y, z) => skull(x, y, z) - .056, LO, HI, .075), (x, y, z) => Math.max(Math.abs(x) - wide, z - .13, .3 - y))[0]), color, { flat: true });
    if (lv && lv < 3) {
      const [col, edge] = BAND[main], wide = lv === 2 ? .13 : .1;
      wear(head, 'band' + lv, .075, (x, y, z) => Math.max(Math.abs((y - .55) * .56 + (z + .03) * .83) - wide, .5 - y, eyes(x, y, z)), col, edge, true);
      if (lv === 2) {                                              // second tier: a knot with tails and a badge
        for (const e of [-1, 1]) put(head, once('tail' + e, () => skin(limb([0, 0, 0], [e * .2, -.04, -.26], .05, .1), [-.36, -.18, -.42], [.36, .16, .12], .06)), col, { p: [.12, .5, -.5], s: [1, .7, 1] });
        mark(head, skull, [0, 1.3, -.05], [0, -1, 0], .13, .13, edge, .06); mark(head, skull, [0, 1.3, -.05], [0, -1, 0], .085, .085, 0xffffff, .085);
      }
    }
    if (tiers[2] && C < 3 && A < 4) for (let i = 0; i < tiers[2]; i++) {   // hunter: feathers
      const f = put(head, ball, i ? 0xffffff : 0x18b6b0, { s: [.075, .035, .27], p: [.4 + i * .13, .56 - i * .1, -.42 + i * .06] }); f.rotation.set(.55, -.5 - i * .35, 0); put(f, tiny, i ? 0x18b6b0 : 0xffffff, { s: [.6, 1.1, .3], p: [0, .1, -.72], flat: true });
    }
    if (A >= 3) {
      wear(head, 'helmet', .06, capShape, iron, A === 5 ? 0x7a4a06 : 0x232b35); ridge('ridge', .075, A === 5 ? 0xb3202a : A === 4 ? gold : 0x6d7a89);
      if (A === 3) for (let i = 0; i < 6; i++) { const a = -.3 + i * .4, l = [.17, .22, .25, .25, .22, .17][i], f = put(head, ball, i % 2 ? 0xc41f18 : 0xf03a2e, { s: [.1, l, .15], p: [0, .4 + Math.cos(a) * .5, -.14 - Math.sin(a) * .5] }); f.rotation.x = -a; }   // a red plume along the helmet
      if (A === 3) for (const e of [-1, 1]) for (const z of [-.05, -.28]) mark(head, skull, [e * .24, 1.3, z], [0, -1, 0], .045, .045, 0xe9eff5, .09);
      if (A >= 4) for (const e of [-1, 1]) {
        const h = put(head, once('horn' + e, () => skin(blend(.05, limb([0, 0, 0], [e * .22, .06, .02], .13, .11), limb([e * .22, .06, .02], [e * .36, .34, .12], .11, .04)), [Math.min(0, e * .5) - .15, -.18, -.18], [Math.max(0, e * .5) + .15, .42, .26], .038)), 0xfff3d8, { p: [e * .52, .52, -.22] }); h.scale.setScalar(A === 5 ? 1.45 : 1);
      }
      if (A === 5) for (const [x, y, z] of [[0, .86, -.12], [0, .74, -.4]]) put(head, once('spike', () => new T.ConeGeometry(.08, .26, 12)), 0xfff3d8, { p: [x, y, z], s: [1.2, 1, 1.2] }).rotation.x = z < -.3 ? -.8 : -.1;
    }
    if (B >= 3) {
      const hat = new T.Group(), white = B === 5 ? 0xffd34d : 0xffffff, tall = B >= 4 ? 1.15 : 1; hat.position.set(0, .62, -.14); hat.rotation.x = -.22; hat.scale.set(tall, tall, tall); head.add(hat);
      put(hat, once('hatside', () => new T.CylinderGeometry(.36, .33, .26, 28)), white, { p: [0, .13, 0] }); put(hat, once('hatband', () => new T.CylinderGeometry(.375, .36, .11, 28)), B === 4 ? gold : 0xe5281f, { p: [0, .08, 0], flat: true });
      put(hat, once('puff', () => skin(blend(.045, ...[0, 1, 2, 3, 4, 5].map(i => egg(Math.cos(i * 1.0472) * .27, 0, Math.sin(i * 1.0472) * .27, .23, .19, .23)), egg(0, .07, 0, .32, .19, .32)), [-.62, -.3, -.62], [.62, .42, .62], .075)), white, { p: [0, .33, 0] });
      if (B >= 4) { const star = put(hat, once('star', () => { const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .1 : .23; h[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const g = new T.ShapeGeometry(h).rotateX(-Math.PI / 2); return g; }), B === 5 ? 0xe5281f : gold, { p: [0, .62, .06], flat: true }); star.rotation.x = .3; }
    }
    if (C >= 3) {
      wear(head, 'cap', .045, capShape, cap, C >= 4 ? 0x0c1428 : 0x3d1f0c); ridge('seam', .045, C === 5 ? 0xff3d6e : C === 4 ? 0x19c2d8 : 0xc98a4a);
      const rim = C === 5 ? 0xff3d6e : C === 4 ? 0x19c2d8 : gold;
      for (const e of [-1, 1]) {
        const [ex, ey, ez] = PIVOT.lid[e < 0 ? 0 : 1], gaze = V(-e * .06, .66, .75).normalize(), t = put(head, once('ring', () => new T.TorusGeometry(.228, .062, 6, 20)), rim); t.position.set(ex, ey, ez).addScaledVector(gaze, .07); t.quaternion.setFromUnitVectors(V(0, 0, 1), gaze);
        if (C >= 4) put(head, once('ear' + e, () => skin(limb([0, 0, 0], [e * .3, .1, -.3], .13, .025), [-.5, -.16, -.46], [.5, .28, .16], .055)), cap, { p: [e * .5, .5, -.2], s: C === 5 ? [1.4, 1.4, 1.4] : [1, 1, 1] });
      }
      put(head, box, C === 3 ? 0xd9941a : rim, { s: [.2, .07, .07], p: [0, .72, .33] });
      if (C === 5) mark(head, skull, [0, 1.3, -.02], [0, -1, 0], .1, .15, gold, .1);
    }
    return { body, head, jaw, lids };
  }
  window.FrogArt = { parts, PIVOT, lead, tools: { egg, limb, blend, slope, skin, slice, put, mark, line, once, wear, torso, skull, eyes, capShape, LO, HI } };
})();
