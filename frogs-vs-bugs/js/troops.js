/* The General's troops in 3D: froglets in uniform, tanks, and the frog airship. Like the skeletons a soldier is a puppet: TroopArt.part(name, kind, best)
   makes one loose piece, rig() hangs the pieces together and move() poses them anew every frame: boots step, the gun comes up, kicks and settles,
   heads look about, wheels and track plates run. best is the gold of the last upgrade. +z is the way they look. */
(function () {
  'use strict';
  const T = window.THREE, { put, once } = window.FrogArt.tools, V = (x, y, z) => new T.Vector3(x, y, z), up = V(0, 1, 0);
  const ball = new T.SphereGeometry(1, 14, 9), bead = new T.SphereGeometry(1, 10, 6), speck = new T.SphereGeometry(1, 7, 4), wire = new T.CylinderGeometry(1, 1, 1, 7), box = new T.BoxGeometry(1, 1, 1), rod = new T.CylinderGeometry(1, 1, 1, 12), cone = new T.ConeGeometry(1, 1, 14);
  const SKIN = 0x9ccc3a, FACE = 0xe6f49a, INK = 0x1d2a14, BOOT = 0x4a3222, STEEL = 0xb8c6d4, IRON = 0x55616f, GOLD = 0xffc12e, WOOD = 0x9a5f30, WHITE = 0xfffbea, RED = 0xe5382c;
  // what each of them wears: coat, helmet, its rim or band
  const LOOK = { trooper: [0x5f8a34, 0x4c7428, 0xf0e2a4], bazooka: [0xc07a34, 0x8a4a22, 0xffc75a], guard: [0x3f6fc4, 0xaebdcc, 0xe5382c], para: [0x7a4b9c, 0xb02a4c, 0xffd84a], jetpack: [0xf2f4f6, 0xff7a1c, 0x2a3a5c], crew: [0x5a4632, 0x6b4a2c, 0xf0c060] };
  const SIZE = { trooper: .84, bazooka: .88, guard: .96, para: .88, jetpack: .96, tank: 1, titan: 1.42 };
  // the better he is, the bigger: every kind has its own size, and all of a General's troops grow with his upgrades
  const RANK = [.9, .94, .98, 1.04, 1.12, 1.26], size = (kind, tiers) => SIZE[kind] * RANK[Math.max(...tiers)];
  const O = (g, c, x, y, z, a, b, d, o) => { const r = Math.max(a, b || 0, d || 0); return put(g, r < .05 ? speck : r < .12 ? bead : ball, c, Object.assign({ p: [x, y, z], s: [a, b === undefined ? a : b, d === undefined ? a : d] }, o)); }, B = (g, c, x, y, z, w, h, d, o) => put(g, box, c, Object.assign({ p: [x, y, z], s: [w, h, d] }, o)), F = { flat: true };
  // a rod from a to b, thinner or wider at b if `to` is given
  const pipe = (g, c, a, b, r, o) => { const p = V(...a), d = V(...b).sub(p), m = put(g, r < .045 ? wire : rod, c, Object.assign({ s: [r, d.length(), r] }, o)); m.position.copy(p).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(up, d.normalize()); return m; };
  // a side view (z, y) with some width, its edges rounded off a little
  const side = (key, pts, wide, round = .025) => once(key, () => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: wide - round * 2, bevelEnabled: true, bevelThickness: round, bevelSize: round, bevelSegments: 2 }); return g.translate(0, 0, round - wide / 2).rotateY(-Math.PI / 2); });
  const star = (g, c, x, y, z, r, turn) => { const m = put(g, once('t-star', () => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .42 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new T.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }); }), c, { p: [x, y, z], s: [r, r, r], flat: true }); if (turn) m.rotation.set(...turn); return m; };
  const dome = r => once('t-dome', () => new T.SphereGeometry(1, 18, 8, 0, 6.2832, 0, 1.62)), ringGeo = () => once('t-ring', () => new T.TorusGeometry(1, .12, 6, 20).rotateX(Math.PI / 2));

  // ---------- one soldier ----------
  const PIECE = {
    boot(g, k, best) { O(g, best ? 0x7a4a1c : BOOT, 0, .045, .035, .085, .062, .135); pipe(g, best ? 0x7a4a1c : BOOT, [0, .05, -.015], [0, .19, -.015], .068); put(g, ringGeo(), best ? GOLD : 0x6e4e34, { p: [0, .17, -.015], s: [.07, .1, .07] }); },
    body(g, k, best) {
      const [c, , band] = LOOK[k], coat = best && k !== 'jetpack' ? 0xd8322c : c, dark = k === 'jetpack' ? 0x2a3a5c : INK; O(g, coat, 0, .165, 0, .235, .235, .19); O(g, coat, 0, .04, 0, .2, .13, .17);
      put(g, ringGeo(), best ? GOLD : 0x4a3222, { p: [0, .09, 0], s: [.215, .28, .18] }); B(g, best ? 0xfff2b0 : GOLD, 0, .09, .19, .085, .07, .03);
      for (const e of [-1, 1]) { const m = B(g, best ? GOLD : k === 'jetpack' ? 0xff7a1c : 0x7a5a38, e * .11, .24, .155, .05, .24, .03, F); m.rotation.set(-.32, 0, e * .14); O(g, best ? GOLD : coat, e * .215, .285, 0, .085, .075, .085); }
      if (k === 'jetpack') { for (const e of [-1, 1]) { pipe(g, best ? GOLD : STEEL, [e * .13, -.02, -.25], [e * .13, .3, -.25], .1); O(g, 0xff4a2a, e * .13, .32, -.25, .1, .12, .1); put(g, cone, IRON, { p: [e * .13, -.07, -.25], s: [.115, .14, .115] }); } B(g, IRON, 0, .16, -.2, .2, .2, .08); }
      else if (k === 'para') { B(g, 0x54306e, 0, .19, -.23, .32, .34, .17); O(g, 0x54306e, 0, .37, -.22, .16, .06, .09); for (const e of [-1, 1]) B(g, 0xffd84a, e * .09, .19, -.325, .04, .33, .02, F); }
      else if (k === 'bazooka') { B(g, 0x7a4a22, 0, .17, -.23, .28, .28, .14); for (const x of [-.09, 0, .09]) { pipe(g, 0x5f7a34, [x, .2, -.24], [x, .4, -.24], .04); put(g, cone, RED, { p: [x, .45, -.24], s: [.045, .1, .045] }); } }
      else { B(g, k === 'guard' ? 0x2a4a8c : 0x7a5a38, 0, .17, -.22, .28, .26, .13); const r = pipe(g, k === 'guard' ? RED : 0xd8c48a, [-.17, .34, -.22], [.17, .34, -.22], .062); void r; }
      void dark;
    },
    // his head, 0, 0 at the neck
    head(g, k, best) {
      const [, hat, band] = LOOK[k], h = best && k === 'trooper' ? RED : best && k !== 'jetpack' ? GOLD : hat, b = best ? k === 'jetpack' || k === 'trooper' ? GOLD : RED : band;
      O(g, SKIN, 0, .17, .02, .35, .235, .3); O(g, FACE, 0, .115, .065, .335, .165, .285, { edge: SKIN });
      for (const e of [-1, 1]) { O(g, SKIN, e * .19, .32, .13, .135, .13, .125); O(g, 0xffffff, e * .19, .325, .165, .115, .115, .105, F); O(g, 0x20120c, e * .175, .325, .25, .055, .07, .035, F); O(g, 0xffffff, e * .175 + .022, .352, .278, .02, .02, .015, F); O(g, INK, e * .045, .185, .327, .012, .016, .01, F); O(g, 0xffa07a, e * .25, .125, .25, .045, .03, .02, F); }
      const m = put(g, once('t-smile', () => new T.TorusGeometry(.2, .012, 4, 12, 1.9)), INK, { p: [0, .285, .195], s: [1, 1, .9], flat: true }); m.rotation.set(.55, 0, -Math.PI / 2 - .95);
      if (k === 'para') { const q = new T.Group(); q.position.set(-.03, .4, -.06); q.rotation.set(-.16, 0, .16); g.add(q); O(q, h, 0, .05, 0, .33, .1, .3); O(q, h, -.17, .06, -.02, .2, .1, .22); put(q, ringGeo(), 0x4a1226, { p: [0, -.01, 0], s: [.29, .3, .27] }); star(q, b, .13, .06, .29, .075); }
      else {
        put(g, dome(), h, { p: [0, .26, -.07], s: [.335, .27, .31] }).rotation.x = -.28; const r = put(g, ringGeo(), k === 'jetpack' ? b : h, { p: [0, .255, -.065], s: [.35, .28, .325] }); r.rotation.x = -.28;
        if (k === 'trooper') { const q = put(g, ringGeo(), b, { p: [0, .33, -.09], s: [.322, .3, .3], flat: true }); q.rotation.x = -.28; star(g, best ? WHITE : b, 0, .47, .15, .07, [-.72, 0, 0]); for (const [x, z, a] of best ? [] : [[.2, -.12, -.5], [-.18, -.2, .6]]) { const l = O(g, 0x86b83c, x, .5, z, .05, .13, .025); l.rotation.set(-.3, a, a); } if (best) for (const [x, l] of [[0, .3], [.07, .22], [-.07, .22]]) O(g, x ? 0xff8a5a : RED, x, .52 + l * .55, -.12 - Math.abs(x), .055, l * .6, .06); }
        if (k === 'bazooka') { for (const e of [-1, 1]) { const q = pipe(g, 0x2a2018, [e * .1, .47, .12], [e * .1, .53, .19], .085); void q; const l = O(g, 0x8fe4ff, e * .1, .54, .2, .062, .05, .062, F); void l; } const q = put(g, ringGeo(), 0x2a2018, { p: [0, .36, -.08], s: [.32, .4, .3], flat: true }); q.rotation.x = -.45; }
        if (k === 'guard') { const q = B(g, best ? 0xfff2b0 : 0xe8eef4, 0, .56, -.1, .07, .1, .46); q.rotation.x = -.28; const c = O(g, RED, 0, .66, -.16, .06, .13, .28); c.rotation.x = -.35; for (const e of [-1, 1]) B(g, h, e * .32, .16, -.02, .05, .24, .2).rotation.z = e * .1; }
        if (k === 'jetpack') { for (const e of [-1, 1]) { put(g, once('t-goggle', () => new T.TorusGeometry(.12, .035, 5, 14)), 0x2a3a5c, { p: [e * .185, .33, .22] }); O(g, 0x7fe8ff, e * .185, .33, .225, .1, .1, .045, F); O(g, 0xffffff, e * .185 - .03, .365, .262, .03, .035, .014, F); O(g, 0x2a3a5c, e * .34, .24, -.05, .06, .12, .12); } B(g, 0x2a3a5c, 0, .34, .24, .1, .035, .04, F); const q = put(g, once('t-fin', () => new T.ConeGeometry(.12, .34, 4)), best ? GOLD : 0xffffff, { p: [0, .56, -.2], s: [.35, 1, 1.3] }); q.rotation.x = -.7; }
        if (k === 'crew') { for (const x of [-.13, 0, .13]) { const q = O(g, 0x4a3018, x, .46 - Math.abs(x) * .35, -.07, .035, .09, .27); q.rotation.x = -.28; } for (const e of [-1, 1]) { O(g, 0x4a3018, e * .33, .2, -.04, .06, .12, .1); put(g, once('t-lens', () => new T.TorusGeometry(.075, .026, 5, 12)), best ? GOLD : IRON, { p: [e * .09, .5, .15] }).rotation.x = -.7; O(g, 0x8fe4ff, e * .09, .5, .15, .066, .066, .03, F).rotation.x = -.7; } }
      }
    },
    // both arms and what they hold: 0, 0 between his shoulders
    gun(g, k, best) {
      const [c] = LOOK[k], coat = best && k !== 'jetpack' ? 0xd8322c : c, m = best ? GOLD : IRON, hand = (x, y, z) => O(g, k === 'jetpack' ? 0x2a3a5c : SKIN, x, y, z, .07, .065, .075), arm = (e, to) => { O(g, coat, e * .23, 0, 0, .082); pipe(g, coat, [e * .23, 0, 0], to, .066); hand(...to); };
      if (k === 'guard') { arm(-1, [-.27, -.06, .22]); pipe(g, best ? 0x7a1a1a : WOOD, [-.27, -.16, .24], [-.27, .34, .34], .034); O(g, m, -.27, .36, .345, .11); for (let i = 0; i < 6; i++) { const a = i * 1.047; put(g, cone, best ? WHITE : STEEL, { p: [-.27 + Math.cos(a) * .13, .36 + Math.sin(a) * .13, .345], s: [.034, .09, .034] }).rotation.z = a - Math.PI / 2; } return; }
      if (k === 'trooper') { arm(-1, [-.02, -.03, .2]); arm(1, [.06, .01, .4]); B(g, best ? 0x7a1a1a : WOOD, .03, -.03, .06, .075, .13, .26); B(g, best ? 0x7a1a1a : WOOD, .03, .01, .3, .08, .08, .34); pipe(g, m, [.03, .045, .2], [.03, .045, .72], .032); pipe(g, m, [.03, .045, .68], [.03, .045, .76], .046); B(g, best ? WHITE : STEEL, .03, .1, .28, .03, .04, .09); return; }
      if (k === 'para') { arm(-1, [-.02, -.05, .24]); arm(1, [.1, .0, .38]); B(g, m, .03, .02, .3, .085, .11, .34); pipe(g, 0x2c333c, [.03, .035, .42], [.03, .035, .62], .036); B(g, 0x2c333c, .03, -.1, .34, .055, .18, .07).rotation.x = .25; B(g, 0x2c333c, .03, -.03, .08, .06, .1, .14); O(g, GOLD, .03, .09, .22, .03, .02, .05, F); return; }
      if (k === 'jetpack') { arm(-1, [-.18, -.06, .22]); arm(1, [.2, .02, .34]); for (const e of [-1, 1]) { const x = e * .2; pipe(g, best ? GOLD : 0x2a3a5c, [x, .04, .12], [x, .04, .52], .08); pipe(g, 0xff7a1c, [x, .04, .46], [x, .04, .53], .092); put(g, cone, RED, { p: [x, .04, .6], s: [.055, .15, .055] }).rotation.x = Math.PI / 2; } return; }
      arm(-1, [-.03, .0, .28]); arm(1, [.2, .02, .32]);                // bazooka, over the shoulder
      pipe(g, best ? GOLD : 0x5f7a34, [.17, .16, -.34], [.17, .16, .62], .095); for (const z of [-.3, .56]) pipe(g, best ? RED : 0x3c5222, [.17, .16, z], [.17, .16, z + .08], .122); for (const z of [0, .3]) pipe(g, best ? WHITE : 0xffc75a, [.17, .16, z], [.17, .16, z + .035], .1, F); put(g, cone, RED, { p: [.17, .16, .7], s: [.08, .2, .08] }).rotation.x = Math.PI / 2; B(g, IRON, .05, .2, .22, .06, .1, .1); B(g, IRON, .17, .03, .3, .05, .14, .06);
    },
    // the guard's other arm, with a tall shield
    shield(g, k, best) {
      const c = best ? 0xd8322c : 0x3f6fc4; O(g, c, .23, 0, 0, .082); pipe(g, c, [.23, 0, 0], [.2, -.08, .24], .066); O(g, SKIN, .2, -.08, .25, .07);
      const s = put(g, once('t-shield', () => { const a = new T.CylinderGeometry(.42, .42, .74, 18, 1, false, -.62, 1.24); return a.translate(0, 0, -.42); }), best ? GOLD : STEEL, { p: [.14, -.06, .4] }); void s; put(g, once('t-shield2', () => new T.CylinderGeometry(.44, .44, .58, 18, 1, false, -.5, 1).translate(0, 0, -.42)), c, { p: [.14, -.06, .405], flat: true }); star(g, best ? WHITE : GOLD, .14, -.06, .425, .15);
    },
    // ---------- a tank ----------
    hull(g, k, best) {
      const c = k === 'titan' ? 0x3c4454 : best ? 0x4a6a2c : 0x7a9a3c, dark = k === 'titan' ? 0x262c38 : 0x55702a, trim = k === 'titan' ? GOLD : 0xffd84a;
      for (const e of [-1, 1]) { const m = put(g, side('t-track', [[-.6, .2], [-.5, .05], [.46, .05], [.62, .22], [.56, .36], [-.52, .36]], .23, .03), 0x2c2f36, { p: [e * .42, 0, 0] }); void m; B(g, c, e * .42, .415, 0, .27, .05, 1.2); B(g, dark, e * .42, .39, .62, .27, .09, .05); B(g, dark, e * .42, .39, -.6, .27, .09, .05); }
      put(g, side('t-hull', [[-.62, .22], [-.5, .12], [.44, .12], [.68, .3], [.44, .5], [-.56, .5], [-.66, .4]], .62), c);
      B(g, dark, 0, .415, .565, .44, .035, .2).rotation.x = .7; for (const e of [-1, 1]) { O(g, trim, e * .2, .36, .64, .062, .062, .04); O(g, 0xfffbe0, e * .2, .365, .665, .04, .04, .03, F); pipe(g, IRON, [e * .2, .46, -.6], [e * .2, .46, -.8], .055); pipe(g, INK, [e * .2, .46, -.78], [e * .2, .46, -.805], .04, F); for (const z of [-.42, .3]) O(g, trim, e * .42, .445, z, .025, .02, .025, F); }
      const roll = pipe(g, 0xd8c48a, [-.24, .56, -.52], [.24, .56, -.52], .085); void roll; for (const x of [-.13, .13]) pipe(g, 0x7a4a22, [x - .02, .56, -.52], [x + .02, .56, -.52], .092, F);
      if (k === 'titan') { for (const e of [-1, 1]) { for (const z of [.4, .1, -.2]) { const q = put(g, cone, 0xfff0cc, { p: [e * .59, .42, z], s: [.055, .2, .055] }); q.rotation.z = -e * 1.35; } } B(g, GOLD, 0, .27, .7, .5, .06, .05).rotation.x = .3; for (const x of [-.18, -.06, .06, .18]) put(g, cone, 0xfff6dc, { p: [x, .2, .69], s: [.05, .13, .04], flat: true }).rotation.x = Math.PI; }
    },
    wheel(g, k) { pipe(g, k === 'titan' ? GOLD : 0x93a552, [-.03, 0, 0], [.03, 0, 0], .118); pipe(g, 0x2c2f36, [-.036, 0, 0], [.036, 0, 0], .085, F); pipe(g, k === 'titan' ? 0xfff2b0 : 0xd8e29a, [-.045, 0, 0], [.045, 0, 0], .04, F); for (let i = 0; i < 4; i++) { const a = i * 1.571; B(g, k === 'titan' ? GOLD : 0x93a552, 0, Math.cos(a) * .062, Math.sin(a) * .062, .078, .04, .04, F).rotation.x = a; } },
    // one plate of the track; they run round one after the other
    plate(g) { B(g, 0x6a707c, 0, 0, 0, .25, .035, .055); },
    turret(g, k, best) {
      const c = k === 'titan' ? 0x4a5468 : best ? 0x587c34 : 0x8caf48, trim = k === 'titan' ? GOLD : 0xffd84a, dark = k === 'titan' ? 0x2c3442 : 0x55702a;
      pipe(g, dark, [0, -.02, 0], [0, .05, 0], .34); put(g, side('t-turret', [[-.42, .04], [.3, .04], [.42, .16], [.3, .3], [-.3, .33], [-.46, .2]], .62, .05), c); for (const e of [-1, 1]) { star(g, trim, e * .318, .18, -.06, .1, [0, e * Math.PI / 2, 0]); B(g, dark, e * .34, .16, -.3, .07, .15, .2); }
      put(g, ringGeo(), dark, { p: [0, .34, -.1], s: [.19, .3, .19] }); pipe(g, INK, [0, .3, -.1], [0, .34, -.1], .18, F); pipe(g, IRON, [-.24, .3, -.3], [-.24, .85, -.36], .012); const f = O(g, trim, -.24, .86, -.36, .026); void f; B(g, dark, 0, .16, .4, .24, .18, .1);
      if (k === 'titan') { for (const e of [-1, 1]) { const q = put(g, cone, 0xfff0cc, { p: [e * .4, .4, -.02], s: [.085, .34, .085] }); q.rotation.z = -e * .75; } const p = B(g, GOLD, 0, .325, .2, .42, .03, .08); p.rotation.x = .12; }
    },
    barrel(g, k, best) {
      const c = k === 'titan' ? 0x2c3442 : best ? 0x46642a : 0x6c8c34, t = k === 'titan' ? GOLD : 0xffd84a, two = k === 'titan' ? [-.1, .1] : [0], r = k === 'titan' ? .062 : .062;
      for (const x of two) { pipe(g, c, [x, 0, 0], [x, 0, .68], r); pipe(g, t, [x, 0, .28], [x, 0, .33], r * 1.12, F); pipe(g, c, [x, 0, .62], [x, 0, .8], r * 1.45); pipe(g, t, [x, 0, .74], [x, 0, .78], r * 1.52, F); pipe(g, INK, [x, 0, .79], [x, 0, .806], r * .95, F); }
    },
    flag(g, k, best) { const m = put(g, once('t-flag', () => { const s = new T.Shape([[0, 0], [-.3, -.05], [-.22, .06], [-.3, .17], [0, .15]].map(p => new T.Vector2(...p))); return new T.ExtrudeGeometry(s, { depth: .014, bevelEnabled: false }).rotateY(Math.PI / 2).rotateY(Math.PI); }), k === 'titan' || best ? GOLD : RED); void m; }
  };
  function part(name, kind, best) { const g = new T.Group(), was = kind; if (name === 'head' && (kind === 'tank' || kind === 'titan')) kind = 'crew'; PIECE[name](g, kind, best); g.userData.bold = 3; g.userData.edge = (name === 'plate' ? .024 : name === 'wheel' ? .03 : name === 'head' || name === 'torso' ? .064 : name === 'gun' || name === 'arm' || name === 'boot' ? .05 : .058) / SIZE[was]; return g; }   // the same clear dark line round all of them, whatever their size

  const isTank = k => k === 'tank' || k === 'titan';
  function rig(kind, best, make) {
    const g = new T.Group(), r = { g, kind, best, all: [], go: 0, aim: 0, kick: 0, vel: 0, look: 0, lean: 0, roll: 0, turn: 0 }, hang = (name, to, at) => { const o = make(name); if (at) o.position.set(...at); to.add(o); r.all.push(o); return o; };
    if (isTank(kind)) {
      r.base = new T.Group(); g.add(r.base); hang('hull', r.base); r.wheels = []; for (const e of [-1, 1]) for (const z of [-.4, -.13, .14, .41]) r.wheels.push(hang('wheel', r.base, [e * .53, .19, z])); r.plates = []; for (const e of [-1, 1]) for (let i = 0; i < 12; i++) { const o = hang('plate', r.base); o.userData.e = e; o.userData.i = i; r.plates.push(o); }
      r.top = new T.Group(); r.top.position.set(0, .5, -.02); r.base.add(r.top); hang('turret', r.top); r.gun = hang('barrel', r.top, [0, .17, .38]); r.head = hang('head', r.top, [0, .3, -.1]); r.head.scale.setScalar(kind === 'titan' ? .74 : .82); r.flag = hang('flag', r.top, [-.24, .68, -.345]); return r;
    }
    r.body = new T.Group(); r.body.rotation.order = 'YXZ'; g.add(r.body); hang('body', r.body); r.head = hang('head', r.body, [0, .33, .02]); r.gun = hang('gun', r.body, [0, .23, .02]); if (kind === 'guard') r.off = hang('shield', r.body, [0, .23, .02]); r.feet = [-1, 1].map(e => { const o = hang('boot', g); o.userData.e = e; return o; }); return r;
  }
  const near = (a, b, k) => a + (b - a) * Math.min(1, k);
  /* One moment. m: dt, t, go (0 stands, 1 walks), step (how far he has come, in radians), aim (1: a bug is in his sights), shot (true in the frame he fires), fly (in the air: 1),
     turn (how far the turret looks away from the hull), calm. */
  function move(r, m) {
    const { dt, t, go, step, calm } = m, quiet = calm ? 0 : 1, idle = (1 - go) * quiet, seed = r.seed || 0; r.aim = near(r.aim, m.aim, dt * 9);
    if (m.shot) { r.vel += r.kind === 'para' ? 5 : 9; if (r.kind === 'guard') r.blow = 1; } r.vel += (-r.kick * 260 - r.vel * 20) * Math.min(dt, .033); r.kick += r.vel * Math.min(dt, .033); const K = Math.max(-.12, Math.min(.42, r.kick)) * (calm ? .4 : 1);
    // now and then he looks round
    r.wait = (r.wait === undefined ? 1 + seed % 3 : r.wait) - dt; if (r.wait < 0) { r.wait = 1.6 + (seed * 5 + t) % 2.4; r.want = r.want ? 0 : ((Math.floor(seed + t) % 3) - 1) * .75; } r.look = near(r.look, m.aim || calm ? 0 : r.want || 0, dt * 6);
    if (isTank(r.kind)) {
      const D = m.dist, big = r.kind === 'titan', rock = Math.sin(D * 7) * .018 * go * quiet; for (const w of r.wheels) w.rotation.x = D / .12;
      // the plates: along the ground, up the back, along the top, down the front
      const L = 1.05, H = .33, all = L * 2 + H * 2, off = D % all; for (const p of r.plates) { let q = ((p.userData.i / 12 * all - off) % all + all) % all, x = p.userData.e * .42; if (q < L) { p.position.set(x, .032, q - L / 2 - .01); p.rotation.x = 0; } else if (q < L + H) { q -= L; const w = q / H; p.position.set(x, .032 + w * .345, L / 2 + Math.sin(w * Math.PI) * .115 + w * .03); p.rotation.x = -w * Math.PI; } else if (q < L * 2 + H) { q -= L + H; p.position.set(x, .378, L / 2 - q); p.rotation.x = 0; } else { q -= L * 2 + H; const w = q / H; p.position.set(x, .378 - w * .345, -L / 2 - Math.sin(w * Math.PI) * .085 - .01); p.rotation.x = -w * Math.PI; } }
      r.base.position.y = quiet * (Math.sin(t * 31 + seed) * .006 + Math.abs(rock)); r.base.rotation.x = rock - K * .24 * Math.cos(r.turn); r.base.rotation.z = quiet * Math.sin(t * 27 + seed) * .004 + K * .14 * Math.sin(r.turn); r.base.position.z = -K * .2;
      r.turn += Math.atan2(Math.sin(m.turn - r.turn), Math.cos(m.turn - r.turn)) * Math.min(1, dt * 7); r.top.rotation.y = r.turn + r.look * .3 * (1 - r.aim); r.gun.position.z = .38 - K * .6; r.gun.rotation.x = -.06 - K * .12 + Math.sin(t * 1.3 + seed) * .02 * idle;
      r.head.position.y = .3 - r.aim * .05 + quiet * Math.sin(t * 2.2 + seed) * .012 - Math.max(0, K) * .3; r.head.rotation.set(-.12 + K * .5, r.look, quiet * Math.sin(t * 1.7 + seed) * .05); r.flag.rotation.set(0, quiet * Math.sin(t * 6 + seed) * .35, quiet * Math.sin(t * 9 + seed) * .16); void big; return;
    }
    const s = Math.sin(step), c = Math.cos(step), W = go * (m.fly ? 0 : 1), hop = Math.abs(c), fly = m.fly || 0, bob = Math.sin(t * 2.6 + seed); r.lean = near(r.lean, W * .16 + fly * go * .55 - r.aim * .04, dt * 7);
    r.body.position.set(W * s * -.025, .235 + bob * .008 * idle + W * (1 - hop) * .05 + fly * .03, -K * .12); r.body.rotation.set(r.lean - K * .32, W * c * .1 + r.look * .22 * idle, W * s * .08 + fly * quiet * Math.sin(t * 2.1 + seed) * .08);
    r.head.position.y = .33 + bob * .008 * idle + W * hop * .02; r.head.rotation.set(-.2 - r.lean * .75 + K * .3 + (idle && !m.aim ? Math.max(0, Math.sin(t * .9 + seed)) * .05 : 0), r.look - W * c * .1, W * s * -.05);
    // boots: on the ground going back, in the air coming forward; hanging when he flies
    for (const f of r.feet) { const e = f.userData.e, q = step + (e > 0 ? Math.PI : 0), air = W * Math.max(0, -Math.sin(q)), swing = fly * quiet * Math.sin(t * 3.1 + seed + e) * .06; f.position.set(e * (.115 + (r.aim * (1 - W) * .03)), air * .13 + (fly ? .02 : 0), W * Math.cos(q) * .17 + (1 - W) * (1 - fly) * e * -.05 * r.aim - fly * (.1 + go * .16) + swing); f.rotation.set(air * .75 - W * Math.max(0, Math.cos(q)) * .3 * (1 - air) + fly * (.5 + go * .5) + swing, e * .16, 0); }
    // the gun: held low while he walks, up when there is something to shoot at
    const low = 1 - r.aim; if (r.kind === 'guard') {
      r.blow = Math.max(0, (r.blow || 0) - dt * 2.9); const p = r.blow ? 1 - r.blow : 0, hit = !p ? 0 : p < .22 ? -p / .22 * .75 : p < .42 ? -.75 + (p - .22) / .2 * 2.25 : 1.5 * (1 - (p - .42) / .58), bash = p > .3 && p < .75 ? Math.sin((p - .3) / .45 * Math.PI) : 0;
      r.gun.rotation.set(hit + W * c * .25 - low * .1, 0, 0); r.off.rotation.set(-bash * .1 + low * .1 - W * c * .1, -r.aim * .12, 0); r.off.position.z = .02 + bash * .17 + r.aim * .04; r.off.position.y = .23 + r.aim * .03; return;
    }
    const carry = r.kind === 'bazooka' ? -.12 : r.kind === 'jetpack' ? .35 : .5; r.gun.position.set(0, .23 + r.aim * .035 - low * .02, .02 - K * .42); r.gun.rotation.set(low * carry - K * .75 + bob * .02 * idle + W * hop * .06, low * (r.kind === 'jetpack' ? 0 : .28) + W * c * .06, low * (r.kind === 'trooper' || r.kind === 'para' ? -.22 : 0));
  }

  // ---------- the airship: a frog full of gas, with a cabin under it ----------
  const ship = {
    balloon(g) {
      const c = 0x4fae3a, pale = 0xf2f8b4; O(g, c, 0, 0, 0, .92, .8, 1.62); O(g, pale, 0, -.17, .1, .86, .66, 1.54, { edge: c }); for (const e of [-1, 1]) { O(g, c, e * .42, .58, .95, .33, .32, .32); O(g, 0xffffff, e * .43, .63, 1.06, .27, .27, .25, F); O(g, 0x20120c, e * .41, .62, 1.26, .12, .15, .07, F); O(g, 0xffffff, e * .41 + .05, .68, 1.315, .045, .045, .02, F); O(g, INK, e * .1, .1, 1.6, .03, .035, .02, F); O(g, 0xffa07a, e * .5, -.05, 1.36, .12, .07, .04, F); }
      const s = put(g, once('t-grin', () => new T.TorusGeometry(.5, .025, 6, 26, 2)), INK, { p: [0, .3, 1.13], s: [1, .9, .85], flat: true }); s.rotation.set(.35, 0, -Math.PI / 2 - 1); for (const z of [-.95, -.25, .42]) { const w = Math.sqrt(1 - z * z / 1.62 / 1.62) * 1.02; put(g, once('t-belt', () => new T.TorusGeometry(1, .035, 6, 40)), GOLD, { p: [0, 0, z], s: [.92 * w, .8 * w, 1.6], flat: true }); }
      for (const e of [-1, 1]) { const f = put(g, side('t-tail', [[-.42, .46], [.32, 0], [-.3, -.05]], .09, .02), RED, { p: [e * .62, .02, -1.42] }); f.rotation.z = -e * 1.57; star(g, WHITE, e * .905, -.02, .06, .24, [0, e * Math.PI / 2, 0]); } put(g, side('t-tail', [[-.42, .46], [.32, 0], [-.3, -.05]], .09, .02), RED, { p: [0, .52, -1.36] });
    },
    cabin(g) {
      put(g, side('t-cabin', [[-.55, .14], [-.4, -.16], [.42, -.16], [.62, .02], [.6, .14]], .46, .04), WOOD); B(g, GOLD, 0, .13, .02, .52, .05, 1.2); for (const e of [-1, 1]) { for (const z of [-.3, -.05, .2]) O(g, 0x9fe8ff, e * .235, .01, z, .03, .07, .08, F); pipe(g, IRON, [e * .2, .02, -.4], [e * .52, .02, -.4], .035); pipe(g, 0x3a4458, [e * .54, .02, -.52], [e * .54, .02, -.22], .11); O(g, GOLD, e * .54, .02, -.2, .1, .1, .07); for (const z of [-.3, .35]) pipe(g, 0x5a4636, [e * .2, .12, z], [e * .36, .42, z], .018); } pipe(g, IRON, [0, -.16, 0], [0, -.24, 0], .12); pipe(g, INK, [0, -.235, 0], [0, -.25, 0], .09, F);
    },
    fan(g) { for (let i = 0; i < 3; i++) { const q = new T.Group(); q.rotation.z = i * 2.094; g.add(q); B(q, 0xfff2c8, 0, .17, 0, .09, .3, .025).rotation.y = .45; } O(g, RED, 0, 0, -.02, .06, .06, .07); }
  };
  // the flag that his troops gather round: a pole, and a cloth in four strips so that it can wave
  function banner(k) {
    const g = new T.Group();
    if (k === 'pole') { pipe(g, WOOD, [0, 0, 0], [0, 1.95, 0], .05); O(g, GOLD, 0, 2, 0, .1); O(g, 0x8a7a66, 0, .03, 0, .2, .08, .17); O(g, 0x9a8a74, .12, .03, .08, .1, .06, .09); }
    else { const cut = k === 3, s = new T.Shape(cut ? [[0, 0], [.22, -.02], [.1, .27], [.22, .56], [0, .54]].map(p => new T.Vector2(...p)) : [[0, 0], [.215, 0], [.215, .54], [0, .54]].map(p => new T.Vector2(...p))); put(g, once('t-ban' + cut, () => new T.ExtrudeGeometry(s, { depth: .035, bevelEnabled: false }).translate(0, -.1, -.0175)), RED); for (const y of [-.02, .36]) B(g, GOLD, cut ? .07 : .107, y, 0, cut ? .14 : .216, .05, .05, F); if (k === 1) for (const e of [1, -1]) star(g, WHITE, .1, .17, e * .02, .15, [e > 0 ? 0 : Math.PI, 0, 0]); }
    g.rotation.x = 0; g.userData.bold = 3; g.userData.edge = .045; return g;
  }
  window.TroopArt = { part, banner, rig, move, SIZE, size, isTank, LOOK, ship: k => { const g = new T.Group(); ship[k](g); g.userData.edge = k === 'fan' ? .025 : .055; return g; } };
})();
