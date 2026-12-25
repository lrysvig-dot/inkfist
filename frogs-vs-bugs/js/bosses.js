/* The ten bosses, one for every tenth round: ten different creatures, in the order of KINGS in sim.js. They all look towards +z and are
   about as long as the Beetle. hurt: from half health on they are cracked and have lost something. frame: one step of the walk. */
(function () {
  'use strict';
  const T = window.THREE, { put } = window.FrogArt.tools, { stick, once, ball, round, pea } = window.AntArt.tools, V = (x, y, z) => new T.Vector3(x, y, z), up = V(0, 1, 0), INK = 0x17131f, flat = { flat: true };
  // shell, dark, bright: what the pieces that fly off, the rings and the light are coloured with
  const KINGS = [[0x7d8aa6, 0x3d465e, 0xffc83a], [0x8a45d6, 0x361066, 0x8dff6a], [0xd8322a, 0x64101a, 0xffa02a], [0x8d9bb8, 0x3b4666, 0xb7e3ff], [0xa8622a, 0x4a240e, 0xffd23a],
    [0xffcf4a, 0x8a4a08, 0xfff2b0], [0x4fb4f0, 0x1a4a8a, 0xd8f6ff], [0xe88a9a, 0x7a2f46, 0xffd9a0], [0x5fe0b0, 0x14584a, 0xd8fff0], [0x3a2450, 0x160a26, 0xff3a5a]];
  const horn = (key, pts, r, end, n) => once('boss' + key, () => {      // a tube that gets thinner
    const c = new T.CatmullRomCurve3(pts), N = n || 9, g = new T.TubeGeometry(c, N, 1, 8), p = g.attributes.position;
    for (let i = 0; i <= N; i++) { const m = c.getPointAt(i / N), k = r * (1 - (1 - (end === undefined ? .06 : end)) * i / N); for (let j = 0; j <= 8; j++) { const q = i * 9 + j; p.setXYZ(q, m.x + (p.getX(q) - m.x) * k, m.y + (p.getY(q) - m.y) * k, m.z + (p.getZ(q) - m.z) * k); } }
    g.computeVertexNormals(); return g;
  });
  const cone = () => once('bosscone', () => new T.ConeGeometry(1, 1, 9)), spike = (g, p, dir, r, h, color) => { const m = put(g, cone(), color, { p: V(...p).addScaledVector(V(...dir).normalize(), h * .4).toArray(), s: [r, h, r] }); m.quaternion.setFromUnitVectors(up, V(...dir).normalize()); return m; };
  // an angry eye: white, a coloured iris that looks at you, and a heavy lid that slopes to the middle
  const eye = (g, p, r, lid, iris) => {
    const e = Math.sign(p[0]) || 1, gaze = V(-e * .08, .62, .78).normalize(), c = V(...p); put(g, round, 0xffffff, { p, s: [r, r, r], edge: INK });
    const dot = (k, x, y, far, col) => { const m = put(g, pea, col, { s: [r * k, .02, r * k * 1.2], flat: true }); m.position.copy(c).addScaledVector(gaze, r * far); m.position.x += x * r; m.position.y += y * r; m.quaternion.setFromUnitVectors(up, gaze); };
    dot(.56, -e * .16, -.06, .93, iris); dot(.32, -e * .16, -.06, 1.01, 0x120a08); dot(.15, -e * .16 - .16, .16, 1.08, 0xffffff);
    const l = put(g, once('bosslid', () => new T.SphereGeometry(1.15, 14, 5, 0, Math.PI * 2, 0, 1.15)), lid, { p, s: [r, r, r], edge: INK }); l.rotation.set(-.72, 0, e * .5);
  };
  const legs = (g, step, rows, color, foot, high, wide) => { for (const e of [-1, 1]) rows.forEach((z, i) => {
    const a = step + ((i + (e > 0 ? 1 : 0)) % 2) * Math.PI, lift = Math.max(0, Math.sin(a)) * .16, swing = Math.cos(a) * .14, out = (z + .3) * .35, w = wide || 1, knee = [e * .84 * w, (high || .42) + lift, z + out * .6 + swing * .5], end = [e * 1.05 * w, .07 + lift, z + out * 1.2 + swing];
    stick(g, [e * .35, .36, z], knee, .1, color); stick(g, knee, end, .075, color); put(g, ball, foot, { p: knee, s: [.12, .12, .12], edge: INK }); put(g, ball, INK, { p: end, s: [.12, .08, .15] }); }); };
  const crack = (g, key, pts) => put(g, horn('crack' + key, pts.map(p => V(...p)), .035, .4), INK, flat), sore = (g, p, r) => { const m = put(g, pea, 0xe07aa8, { p, s: [r, .03, r * .8], flat: true }); return m; };
  const crown = (g, y, z, r) => { put(g, once('bosscrown', () => new T.CylinderGeometry(1, .86, .5, 18, 1)), 0xffc81e, { p: [0, y, z], s: [r, r, r] }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; put(g, cone(), 0xffc81e, { p: [Math.sin(a) * r * .84, y + r * .55, z + Math.cos(a) * r * .84], s: [r * .28, r * .85, r * .28] }); put(g, pea, i % 2 ? 0xff3a5a : 0x3ad0ff, { p: [Math.sin(a) * r, y, z + Math.cos(a) * r], s: [r * .16, r * .16, r * .16], flat: true }); } };

  const make = [
    // Boulderback, a woodlouse in plates of rock
    (g, st, hurt) => {
      legs(g, st, [.55, .15, -.25, -.65, -1], 0x4a5268, 0xffc83a, .3, .92);
      [[.42, .62, .5], [.12, .74, .64], [-.22, .8, .72], [-.56, .76, .68], [-.88, .64, .54], [-1.15, .45, .38]].forEach(([z, w, h], i) => { const y = .34 + Math.sin(st + i) * .015; put(g, round, i % 2 ? 0x6b7792 : 0x8d9ab6, { p: [0, y, z], s: [w, h, .3] }); put(g, once('bossrim' + i, () => new T.TorusGeometry(1, .06, 5, 18, Math.PI)), i === 2 || i === 4 ? 0xffc83a : 0x4a546e, { p: [0, y, z - .17], s: [w * .98, h * .98, .7], flat: true });
        if (i < 5 && !(hurt && i === 2)) for (const e of [-1, 0, 1]) spike(g, [e * w * .58, y + h * (e ? .74 : .96), z], [e * .7, 1, -.35], .1, .27, 0xd8dfee); });
      put(g, round, 0x5d6880, { p: [0, .42, .82], s: [.46, .4, .36] }); for (const e of [-1, 1]) { eye(g, [e * .23, .66, .98], .22, 0x3d465e, 0xffb020); put(g, horn('rockfeel' + e, [V(e * .2, .5, 1.1), V(e * .5, .62, 1.36), V(e * .72, .4, 1.55)], .07), INK); }
      if (hurt) { crack(g, 'r1', [[-.5, .92, .1], [-.3, 1.08, -.1], [-.42, 1.04, -.4], [-.1, 1.1, -.55]]); crack(g, 'r2', [[.2, 1, .2], [.36, 1.02, -.2], [.22, 1.04, -.6]]); sore(g, [0, 1.1, -.24], .24); }
    },
    // Broodmother, a fat spider with her eggs on her back
    (g, st, hurt) => {
      for (const e of [-1, 1]) [.55, .2, -.15, -.5].forEach((z, i) => { const a = st + ((i + (e > 0 ? 1 : 0)) % 2) * Math.PI, lift = Math.max(0, Math.sin(a)) * .2, out = [.62, .22, -.24, -.7][i], k = [e * .85, 1.02 + lift, z + out * .5], f = [e * 1.42, .06 + lift, z + out + Math.cos(a) * .12]; stick(g, [e * .3, .5, z * .5 + .3], k, .1, 0x361066); stick(g, k, f, .075, 0x361066); put(g, ball, 0x8dff6a, { p: k, s: [.12, .12, .12], edge: INK }); });
      put(g, round, 0x8a45d6, { p: [0, .72, -.7], s: [.88, .78, .92] });
      const eggs = [[0, 1.42, -.45], [-.42, 1.26, -.55], [.42, 1.26, -.55], [-.24, 1.36, -.95], [.26, 1.34, -.98], [0, 1.18, -1.35]]; eggs.slice(0, hurt ? 3 : 6).forEach(([x, y, z], i) => { const r = .23 + (i % 2) * .03 + Math.sin(st + i * 2) * .012; put(g, round, 0xb4ff8a, { p: [x, y, z], s: [r, r * 1.1, r] }); put(g, pea, 0xffffff, { p: [x - .07, y + r * .86, z + .1], s: [.06, .04, .06], flat: true }); });
      for (const e of [-1, 1]) for (const [y, z, r] of [[.86, -.2, .1], [.7, -.5, .12], [.8, -1.1, .12]]) put(g, pea, 0xd8b0ff, { p: [e * (.8 - Math.abs(z + .7) * .16), y, z], s: [r * .5, r, r], flat: true });
      put(g, round, 0x6a2ab0, { p: [0, .56, .5], s: [.58, .48, .5] }); for (const e of [-1, 1]) { eye(g, [e * .24, .82, .8], .24, 0x361066, 0x46c81e); put(g, pea, 0xb4ff8a, { p: [e * .5, .78, .66], s: [.09, .09, .09], edge: INK }); put(g, pea, 0xb4ff8a, { p: [e * .13, 1.05, .62], s: [.075, .075, .075], edge: INK }); put(g, horn('fang' + e, [V(e * .16, .4, .92), V(e * .22, .28, 1.2), V(e * .08, .16, 1.34)], .12), 0xf6f0ff); }
      if (hurt) { sore(g, [-.3, 1.36, -.95], .22); sore(g, [.2, 1.42, -.9], .18); crack(g, 'b1', [[-.6, 1.18, -.2], [-.5, 1.28, -.5], [-.6, 1.14, -.8]]); crack(g, 'b2', [[.55, 1.22, -.5], [.5, 1.2, -.9], [.3, 1.24, -1.2]]); }
    },
    // Scorcher, a scorpion with a burning tail
    (g, st, hurt) => {
      legs(g, st, [.2, -.15, -.5, -.85], 0x64101a, 0xffa02a, .5, 1.02);
      [[.35, .62, .4], [-.05, .66, .44], [-.42, .6, .42], [-.76, .48, .36], [-1.02, .34, .28]].forEach(([z, w, h], i) => { put(g, round, i % 2 ? 0xb8241f : 0xe03c30, { p: [0, .42, z], s: [w, h, .3] }); put(g, pea, 0xffa02a, { p: [0, .42 + h, z], s: [w * .42, .025, .09], flat: true }); });
      const sway = Math.sin(st) * .1, tail = [[0, .6, -1.25], [sway * .4, .95, -1.45], [sway * .8, 1.35, -1.4], [sway, 1.68, -1.12], [sway, 1.84, -.72]]; tail.forEach((p, i) => put(g, ball, i % 2 ? 0xe03c30 : 0xb8241f, { p, s: [.25 - i * .016, .25 - i * .016, .27] }));
      put(g, horn('stingc' + st.toFixed(1), [V(sway, 1.86, -.5), V(sway, 1.92, -.2), V(sway, 1.68, .02)], .17), hurt ? 0x64101a : 0xffd23a);
      if (!hurt) [[0, .62, 0], [-.15, .42, 1], [.15, .42, 2]].forEach(([x, h, i]) => { const w = Math.sin(st * 2 + i * 2) * .08; put(g, horn(`fl${i}${st.toFixed(1)}`, [V(0, 0, 0), V(w * .5, h * .5, -.06), V(w, h, -.2)], .17), 0xff6a1a, { p: [sway + x, 1.96, -.62] }); put(g, horn(`fc${i}${st.toFixed(1)}`, [V(0, 0, .04), V(w * .5, h * .35, .02), V(w, h * .62, -.06)], .1), 0xffe45c, { p: [sway + x, 1.99, -.54], flat: true }); });
      put(g, round, 0xe03c30, { p: [0, .46, .66], s: [.5, .38, .36] }); for (const e of [-1, 1]) {
        eye(g, [e * .22, .76, .78], .21, 0x64101a, 0xff8a1f); const snap = Math.sin(st + (e > 0 ? 0 : 2)) * .08, X = e * .98, Z = 1.12;
        stick(g, [e * .42, .45, .6], [e * .92, .5, .72], .13, 0xb8241f); stick(g, [e * .92, .5, .72], [X, .48, Z - .1], .13, 0xb8241f); if (hurt && e > 0) { put(g, ball, 0xe07aa8, { p: [X, .48, Z - .05], s: [.16, .14, .12] }); continue; }
        put(g, round, 0xe03c30, { p: [X, .5, Z + .1], s: [.3, .24, .34] }); put(g, horn('cla' + e, [V(X + e * .12, .52, Z + .3), V(X + e * .24, .54, Z + .62), V(X - e * .02, .54, Z + .86)], .16), 0xffa02a); put(g, horn('clb' + e, [V(-e * .1, 0, .16), V(-e * .22, .02, .4), V(-e * .1, .02, .6)], .12), 0xffa02a, { p: [X, .52, Z + .1] }).rotation.y = e * snap;
      }
      if (hurt) { crack(g, 's1', [[-.4, .8, .3], [-.2, .88, .05], [-.34, .84, -.25], [-.1, .88, -.45]]); sore(g, [.25, .84, -.1], .18); }
    },
    // Ironshell, a snail in a house of iron
    (g, st, hurt) => {
      const s = Math.sin(st) * .06; put(g, round, 0xb9cc6a, { p: [0, .2, -.25], s: [.52, .24, 1.25 + s] }); put(g, round, 0xd6e58c, { p: [0, .16, -.2], s: [.6, .1, 1.36 + s] }); put(g, round, 0xb9cc6a, { p: [0, .44, .86 + s], s: [.42, .46, .42] });
      for (const e of [-1, 1]) { stick(g, [e * .16, .7, .98 + s], [e * .34, 1.16, 1.14 + s], .075, 0xb9cc6a); eye(g, [e * .34, 1.3, 1.16 + s], .23, 0x6f8434, 0x2f7ad0); }
      put(g, horn('grin', [V(-.2, .34, 1.26), V(0, .27, 1.31), V(.2, .34, 1.26)], .035, .8), INK, { p: [0, 0, s], flat: true });
      const y = .92, z = -.48; for (const e of [-1, 1]) [[0, .84, .42], [.26, .6, .4], [.44, .36, .3], [.56, .15, .2]].forEach(([x, r, t], i) => { put(g, round, [0x8d9bb8, 0xaab6cf, 0x8d9bb8, 0xffc83a][i], { p: [e * x, y, z], s: [t, r, r] }); });
      for (let i = 0; i < 9; i++) { const a = -.55 + i / 8 * 4.1; if (hurt && i % 3 === 1) continue; spike(g, [0, y + Math.sin(a) * .82, z + Math.cos(a) * .82], [0, Math.sin(a), Math.cos(a)], .13, .34, 0xe8eefb); }
      put(g, once('bossband', () => new T.TorusGeometry(1, .07, 6, 30)), 0x3b4666, { p: [0, y, z], s: [.85, .85, 1.1] }).rotation.y = Math.PI / 2;
      for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; put(g, pea, 0x3b4666, { p: [e * .4, y + Math.sin(a) * .7, z + Math.cos(a) * .7], s: [.05, .06, .06], flat: true }); }
      if (hurt) { crack(g, 'i1', [[-.34, 1.62, -.2], [-.42, 1.5, -.46], [-.34, 1.62, -.7]]); crack(g, 'i2', [[.3, 1.66, -.3], [.44, 1.5, -.6], [.34, 1.58, -.9]]); sore(g, [.26, 1.68, -.56], .18); }
    },
    // Pickpocket, a cockroach with a mask and a sack of money
    (g, st, hurt) => {
      legs(g, st * 1, [.42, -.15, -.75], 0x4a240e, 0xffd23a, .34, 1.08);
      put(g, round, 0x7a4218, { p: [0, .34, -.4], s: [.64, .3, 1.12] }); for (const e of [-1, 1]) { put(g, round, 0xb86c2e, { p: [e * .25, .46, -.52], s: [.42, .28, 1.02] }).rotation.y = e * .09; for (const z of [-.2, -.6, -1]) put(g, pea, 0x7a4218, { p: [e * .34, .735 - Math.abs(z + .5) * .08, z], s: [.13, .016, .035], flat: true }); }
      put(g, round, 0x8f5222, { p: [0, .46, .5], s: [.6, .34, .38] }); put(g, round, 0xb86c2e, { p: [0, .5, .92], s: [.42, .38, .34] });
      put(g, round, 0x221a2c, { p: [0, .68, 1], s: [.47, .24, .33] });
      for (const e of [-1, 1]) { eye(g, [e * .24, .9, 1.1], .25, 0x4a240e, 0xe0a010); put(g, horn('feel' + e, [V(e * .14, .8, 1.02), V(e * .5, 1.25, 1.2), V(e * 1, 1.15, .9), V(e * 1.25, .85, .4)], .05, .3, 14), INK); put(g, horn('knot' + e, [V(e * .06, .7, .5), V(e * .28, .86, .22), V(e * .42, .66, .06)], .09), 0x221a2c); }
      const k = Math.sin(st) * .03; put(g, round, 0xd9b27a, { p: [.02, 1.02 + k, -.62], s: [.56, .5, .56] }); put(g, round, 0xd9b27a, { p: [.02, 1.5 + k, -.42], s: [.2, .16, .2] }); put(g, once('bosstie', () => new T.TorusGeometry(1, .3, 6, 16)), 0xc8322a, { p: [.02, 1.4 + k, -.46], s: [.17, .17, .17] }).rotation.x = Math.PI / 2 - .3;
      const coin = (x, y, z, r, a) => { const m = put(g, once('bosscoin', () => new T.CylinderGeometry(1, 1, .3, 16)), 0xffd23a, { p: [x, y, z], s: [r, r, r] }); m.rotation.set(a, 0, a * .6); }; coin(.02, 1.32 + k, -.12, .2, 1.05); coin(.5, .82, -.34, .16, .5); coin(-.46, .84, -.86, .16, -.5); if (hurt) { coin(-.3, 1.2, -.3, .14, .9); sore(g, [.3, 1.4, -.7], .16); crack(g, 'p1', [[-.4, .74, -.1], [-.24, .76, -.2], [-.5, .7, -.4]]); }
    },
    // Goldwing, a giant moth
    (g, st, hurt) => {
      const flap = Math.sin(st) * .5 + .18; for (const e of [-1, 1]) {
        const h = new T.Group(); h.position.set(e * .2, .72, -.05); h.rotation.set(0, 0, e * flap); g.add(h);
        const wing = (key, pts, color, edge, y) => { const geo = once('moth' + key + e, () => { const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(e * x, -z))); const q = new T.ExtrudeGeometry(new T.Shape(new T.CatmullRomCurve3(pts.map(([x, z]) => V(e * x, -z, 0)), true).getPoints(30).map(p => new T.Vector2(p.x, p.y))), { depth: .05, bevelEnabled: false }); return q.rotateX(-Math.PI / 2); }); put(h, geo, color, edge ? { p: [0, y, 0] } : { p: [0, y, 0], flat: true }); };
        const cut = hurt && e > 0 ? .78 : 1; wing('a' + cut, [[0, .25], [.7, .75], [1.5 * cut, .9], [1.75 * cut, .55], [1.45 * cut, .05], [.6, -.2], [0, -.15]], 0xffcf4a, 1, 0); wing('b', [[0, -.05], [.7, -.1], [1.25, -.45], [1.2, -1], [.75, -1.3], [.3, -.85]], 0xf09a2a, 1, -.06);
        wing('c' + cut, [[.2, .22], [.75, .58], [1.36 * cut, .72], [1.5 * cut, .5], [1.2 * cut, .15], [.6, -.02]], 0xfff2b0, 0, .03);
        put(h, pea, 0x8a4a08, { p: [e * 1.05 * cut, .1, .42], s: [.25, .02, .22], flat: true }); put(h, pea, 0x3ad0ff, { p: [e * 1.05 * cut, .125, .42], s: [.15, .02, .13], flat: true }); put(h, pea, 0xffffff, { p: [e * 1.0 * cut, .15, .46], s: [.05, .02, .05], flat: true }); put(h, pea, 0xc8501a, { p: [e * .84, .02, -.75], s: [.2, .02, .24], flat: true }); put(h, pea, 0xffe45c, { p: [e * .84, .045, -.75], s: [.11, .02, .13], flat: true });
      }
      [[-.15, .36], [-.5, .34], [-.82, .28], [-1.1, .2]].forEach(([z, r], i) => put(g, round, i % 2 ? 0xc8701a : 0xffe08a, { p: [0, .66 - i * .03, z], s: [r, r, .26] })); put(g, round, 0xfff2d0, { p: [0, .72, .24], s: [.5, .42, .38] });
      put(g, round, 0xf0b040, { p: [0, .76, .66], s: [.4, .36, .34] }); for (const e of [-1, 1]) { eye(g, [e * .21, .92, .82], .22, 0x8a4a08, 0x3a9ae0); put(g, horn('mfeel' + e, [V(e * .14, 1.06, .7), V(e * .42, 1.42, .86), V(e * .8, 1.5, .8)], .09), 0x8a4a08); put(g, ball, 0xffe45c, { p: [e * .8, 1.5, .8], s: [.1, .1, .1], edge: INK }); }
      if (hurt) { crack(g, 'g1', [[-.2, 1.05, .3], [-.05, 1.1, .16], [-.2, 1.06, .02]]); sore(g, [.18, 1.08, .16], .13); }
    },
    // Frostbite, a ladybird of ice
    (g, st, hurt) => {
      legs(g, st, [.42, -.12, -.68], 0x1a4a8a, 0xd8f6ff, .4, 1);
      put(g, round, 0x1a4a8a, { p: [0, .36, -.3], s: [.92, .3, 1.02] }); put(g, round, 0x4fb4f0, { p: [0, .46, -.32], s: [.9, .72, .98] }); put(g, horn('fseam', [V(0, 1.16, .2), V(0, 1.2, -.3), V(0, 1.1, -.8), V(0, .7, -1.24)], .035, .8), 0x1a4a8a, flat);
      for (const [x, z, r] of [[.42, .05, .19], [-.42, .05, .19], [.5, -.62, .2], [-.5, -.62, .2]]) { const y = .46 + .73 * Math.sqrt(1 - (x / .9) ** 2 - ((z + .32) / .98) ** 2), m = put(g, pea, 0xe8fbff, { p: [x, y, z], s: [r, .025, r * 1.15], flat: true }); m.quaternion.setFromUnitVectors(up, V(x / .81, (y - .46) / .53, (z + .32) / .96).normalize()); }
      const ice = [[0, 1.1, -.35, 0, 1, -.2, .22, .8], [-.26, 1.06, -.3, -.6, 1, 0, .16, .55], [.28, 1.05, -.42, .6, 1, -.1, .17, .6], [-.1, 1.02, -.75, -.2, 1, -.7, .16, .55], [.12, 1.08, .02, .15, 1, .5, .14, .42]]; ice.slice(0, hurt ? 3 : 5).forEach(([x, y, z, a, b, c, r, h]) => { const d = V(a, b, c).normalize(); const m = put(g, once('bossice', () => new T.CylinderGeometry(.72, 1, 1, 6, 1)), 0xbfeeff, { p: V(x, y, z).addScaledVector(d, h * .3).toArray(), s: [r, h * .7, r] }); m.quaternion.setFromUnitVectors(up, d); const t = put(g, once('bosstip', () => new T.ConeGeometry(.72, 1, 6)), 0xf2fdff, { p: V(x, y, z).addScaledVector(d, h * .8).toArray(), s: [r, h * .32, r] }); t.quaternion.setFromUnitVectors(up, d); });
      put(g, round, 0x2a6ab8, { p: [0, .5, .74], s: [.52, .42, .38] }); for (const e of [-1, 1]) { eye(g, [e * .24, .78, .92], .23, 0x1a4a8a, 0x3ac8ff); spike(g, [e * .3, .86, .62], [e * .7, 1, .2], .09, .42, 0xe8fbff); spike(g, [e * .16, .3, 1.08], [0, -1, .25], .06, .24, 0xf2fdff); }
      if (hurt) { crack(g, 'f1', [[-.3, 1.12, .1], [-.5, 1.02, -.2], [-.36, 1.12, -.5], [-.56, .94, -.8]]); crack(g, 'f2', [[.3, 1.12, -.7], [.5, 1, -.3], [.34, 1.14, -.05]]); sore(g, [.1, 1.2, -.7], .2); }
    },
    // Tunneller, a grub with a drill on his nose and a miner's lamp
    (g, st, hurt) => {
      [[-1.25, .3], [-.95, .42], [-.6, .52], [-.2, .58], [.22, .6]].forEach(([z, r], i) => { const y = r * .86 + Math.max(0, Math.sin(st - i * 1.1)) * .13, x = Math.sin(st - i * 1.1) * .05; put(g, round, i % 2 ? 0xe0768a : 0xf4a2ae, { p: [x, y, z], s: [r, r * .92, .32] }); for (const e of [-1, 1]) put(g, ball, 0x7a2f46, { p: [x + e * r * .86, .1, z], s: [.13, .1, .13], edge: INK }); if (i > 0 && i < 4) put(g, pea, 0xffd9d0, { p: [x - r * .2, y + r * .9, z], s: [r * .3, .025, .09], flat: true }); });
      put(g, round, 0xf4a2ae, { p: [0, .62, .62], s: [.56, .52, .44] }); for (const e of [-1, 1]) { eye(g, [e * .25, .92, .76], .23, 0x7a2f46, 0x8a5a2a); const w = Math.sin(st + (e > 0 ? 0 : Math.PI)) * .16; stick(g, [e * .46, .42, .56], [e * .84, .3, .86 + w], .13, 0xe0768a); for (const k of [-1, 0, 1]) spike(g, [e * .86 + k * .1, .26, .94 + w], [k * .4, -.3, 1], .07, .3, 0xf6f0e0); }
      put(g, once('bosshelm', () => new T.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, 1.3)), 0xffc21e, { p: [0, .98, .42], s: [.48, .4, .46] }).rotation.x = -.25; put(g, once('bossbrim', () => new T.TorusGeometry(1, .14, 5, 20)), 0xe09a08, { p: [0, 1.0, .44], s: [.48, .46, .4] }).rotation.x = Math.PI / 2 - .25; if (!hurt) { put(g, round, 0x5a6478, { p: [0, 1.27, .74], s: [.17, .17, .1] }); put(g, pea, 0xfffbd0, { p: [0, 1.3, .84], s: [.12, .12, .05], flat: true }); }
      const d = [[1.02, .32], [1.2, .25], [1.37, .18], [1.52, .11]]; d.forEach(([z, r], i) => { const m = put(g, once('bossdrill', () => new T.CylinderGeometry(.72, 1, 1, 9, 1).rotateX(Math.PI / 2)), i % 2 ? 0x8d9bb8 : 0xdbe3f2, { p: [0, .5, z], s: [r, r, .2] }); m.rotation.z = st * 1.5 + i * .5; m.rotation.x = .08; }); put(g, cone(), 0xdbe3f2, { p: [0, .5, 1.7], s: [.08, .24, .08] }).rotation.x = Math.PI / 2;
      if (hurt) { crack(g, 't1', [[-.3, 1.06, .3], [-.36, 1.02, 0], [-.2, 1.1, -.3]]); sore(g, [.2, 1.1, -.15], .2); sore(g, [-.1, .92, -.62], .16); }
    },
    // Phantom, a pale mantis with two scythes
    (g, st, hurt) => {
      for (const e of [-1, 1]) [-.05, -.6].forEach((z, i) => { const a = st + ((i + (e > 0 ? 1 : 0)) % 2) * Math.PI, lift = Math.max(0, Math.sin(a)) * .18, k = [e * .78, .98 + lift, z - .1 - i * .3], f = [e * 1.06, .06 + lift, z - i * .5 + .2 + Math.cos(a) * .14]; stick(g, [e * .2, .6, z], k, .075, 0x14584a); stick(g, k, f, .055, 0x14584a); put(g, ball, 0xd8fff0, { p: k, s: [.09, .09, .09], edge: INK }); });
      [[-.3, .34], [-.68, .38], [-1.05, .32], [-1.36, .2]].forEach(([z, r], i) => put(g, round, i % 2 ? 0x3fbf92 : 0x74eabf, { p: [0, .62 + i * .02, z], s: [r, r * .85, .32] }));
      for (const e of [-1, 1]) { const m = put(g, round, 0xc8ffe8, { p: [e * .24, .9, -.85], s: [.22, .05, .82] }); m.rotation.set(-.08, e * .16, e * -.3); }
      put(g, horn('neck', [V(0, .6, -.2), V(0, .85, .15), V(0, 1.2, .38)], .27, .7), 0x5fe0b0);
      put(g, round, 0x74eabf, { p: [0, 1.36, .5], s: [.52, .3, .3] }); put(g, cone(), 0x74eabf, { p: [0, 1.2, .72], s: [.22, .4, .22] }).rotation.x = 2.2; for (const e of [-1, 1]) { eye(g, [e * .38, 1.46, .6], .26, 0x14584a, 0xc02ae0); put(g, horn('ph' + e, [V(e * .12, 1.6, .5), V(e * .3, 1.95, .5), V(e * .62, 2.02, .3)], .05), INK); }
      for (const e of [-1, 1]) { const w = Math.sin(st + (e > 0 ? 0 : Math.PI)) * .1; stick(g, [e * .22, .9, .25], [e * .86, 1.02, .5 + w], .11, 0x3fbf92); put(g, ball, 0xd8fff0, { p: [e * .86, 1.02, .5 + w], s: [.14, .14, .14], edge: INK }); if (hurt && e > 0) { stick(g, [e * .86, 1.02, .5 + w], [e * .9, .85, .8 + w], .1, 0x3fbf92); continue; }
        put(g, horn('scy' + e, [V(0, 0, 0), V(e * .22, .06, .45), V(e * .06, 0, .95), V(-e * .4, -.12, 1.2)], .17, .05, 12), 0xf2f6ff, { p: [e * .86, 1.02, .5 + w], edge: 0x14584a }); for (const k of [.3, .55, .8]) spike(g, [e * (.86 + .14 - k * .1), 1.02, .5 + w + k], [-e, 0, .2], .05, .2, 0x3fbf92); }
      if (hurt) { crack(g, 'h1', [[-.16, .9, -.4], [.1, .96, -.6], [-.1, .96, -.85]]); sore(g, [0, .95, -.32], .15); }
    },
    // The Emperor, a crowned centipede in black armour
    (g, st, hurt) => {
      const at = i => { const z = .5 - i * .36, x = Math.sin(st - i * .9) * .16; return [x, .46 + Math.max(0, .2 - i * .06), z]; };
      for (let i = 6; i >= 0; i--) { const [x, y, z] = at(i), r = .58 - i * .05; put(g, round, i % 2 ? 0x54357a : 0x3a2450, { p: [x, y, z], s: [r, r * .86, .27] }); put(g, once('bossplate', () => new T.TorusGeometry(1, .09, 5, 16, Math.PI)), 0xff3a5a, { p: [x, y, z - .15], s: [r * .96, r * .84, .5], flat: true }); if (!(hurt && i % 3 === 1)) spike(g, [x, y + r * .8, z], [0, 1, -.5], .11, .36, 0xffc81e);
        for (const e of [-1, 1]) { const a = st - i * 1.3 + (e > 0 ? Math.PI : 0), lift = Math.max(0, Math.sin(a)) * .14, k = [x + e * (r + .24), .44 + lift, z], f = [x + e * (r + .46), .06 + lift, z - .06 + Math.cos(a) * .14]; stick(g, [x + e * r * .7, y - .08, z], k, .075, 0xff3a5a); stick(g, k, f, .055, 0xffc81e); } }
      const hx = Math.sin(st + .9) * .08; put(g, round, 0x3a2450, { p: [hx, .8, .92], s: [.6, .5, .44] }); const h = new T.Group(); h.position.x = hx; g.add(h);
      for (const e of [-1, 1]) { eye(h, [e * .28, 1.04, 1.1], .27, 0x160a26, 0xff2a3a); put(h, horn('ejaw' + e, [V(e * .3, .56, 1.2), V(e * .56, .5, 1.5), V(e * .3, .46, 1.8), V(e * .04, .46, 1.84)], .16), 0xffc81e); put(h, horn('efeel' + e, [V(e * .4, 1.16, .9), V(e * .9, 1.6, 1), V(e * 1.3, 1.45, .7)], .08), 0xff3a5a); }
      crown(h, 1.36, .72, .4); if (hurt) { crack(g, 'e1', [[-.3, 1.08, .4], [-.1, 1.12, .2], [-.3, 1, .05]]); sore(g, [.2, 1.08, .3], .16); sore(g, [-.05, .92, -.5], .16); }
    }
  ];
  const build = (kind, hurt, frame) => { const g = new T.Group(); make[kind % make.length](g, frame / AntArt.FRAMES * Math.PI * 2, hurt); g.userData.edge = .05; return g; };
  // Boulderback rolled up
  const boulder = () => { const g = new T.Group(); put(g, round, 0x7d8aa6, { p: [0, 0, 0], s: [.8, .95, .95] }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, d = [0, Math.sin(a), Math.cos(a)]; const m = put(g, round, i % 2 ? 0x6b7792 : 0x8d9ab6, { p: [0, d[1] * .62, d[2] * .62], s: [.82, .42, .3] }); m.rotation.x = -a + Math.PI / 2; for (const e of [-1, 0, 1]) spike(g, [e * .42, d[1] * (e ? .9 : 1), d[2] * (e ? .9 : 1)], [e * .5, d[1], d[2]], .1, .28, 0xd8dfee); } for (const e of [-1, 1]) put(g, pea, 0xffc83a, { p: [e * .8, 0, 0], s: [.05, .3, .3], flat: true }); g.userData.edge = .05; return g; };
  window.BossArt = { build, boulder, KINGS };
})();
