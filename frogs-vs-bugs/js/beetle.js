/* The Beetle, the boss bug: a big rhino beetle, sculpted with the tools from frog.js and ant.js. His looks come after the ants' in
   AntArt.LOOKS and show how badly his shell is hurt: whole, cracked, broken, and hanging off with the horn snapped. */
(function () {
  'use strict';
  const T = window.THREE, { put } = window.FrogArt.tools, { stick, once, ball, round, pea } = window.AntArt.tools, V = (x, y, z) => new T.Vector3(x, y, z), up = V(0, 1, 0);
  const FIRST = AntArt.LOOKS.length, STAGES = 4, NAVY = 0x3d5fb0, DEEP = 0x1b2c63, HOT = 0xff8a1f, FLESH = 0xc86a9a, LEG = 0x141d40;
  for (const name of ['Beetle', 'Cracked beetle', 'Broken beetle', 'Beaten beetle']) AntArt.LOOKS.push({ name, from: 0, size: 1.72, shell: NAVY, trim: HOT });
  const look = (hp, full) => FIRST + Math.min(STAGES - 1, Math.floor((1 - hp / full) * STAGES));

  // smooth turned shapes, like the ants. The wing cases are one egg; everything painted on them is laid over its top: h(x, z) is how high that is
  const MID = V(0, .5, -.5), SIZE = [.8, .66, .98], h = (x, z, lift) => MID.y + (SIZE[1] + (lift || 0)) * Math.sqrt(Math.max(.0004, 1 - (x / SIZE[0]) ** 2 - ((z - MID.z) / SIZE[2]) ** 2)), over = (x, z, lift) => V(x, h(x, z, lift), z);
  const rope = (key, pts, r, taper) => once('beetle' + key, () => { const c = new T.CatmullRomCurve3(pts), n = 12, q = new T.TubeGeometry(c, n, 1, 9), p = q.attributes.position; for (let i = 0; i <= n; i++) { const m = c.getPointAt(i / n), k = r * (taper ? taper(i / n) : 1); for (let j = 0; j < 10; j++) { const a = i * 10 + j; p.setXYZ(a, m.x + (p.getX(a) - m.x) * k, m.y + (p.getY(a) - m.y) * k, m.z + (p.getZ(a) - m.z) * k); } } q.computeVertexNormals(); return q; });
  // a sheet over the shell: at(u, v) gives the place of each corner, u and v both 0 to 1
  const cover = (key, at, lift, nu, nv) => once('beetle' + key, () => { const pos = [], index = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [x, z] = at(i / nu, j / nv), p = over(x, z, lift); pos.push(p.x, p.y, p.z); if (i < nu && j < nv) { const a = i * (nv + 1) + j; index.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g; });
  const across = z => SIZE[0] * Math.sqrt(Math.max(0, 1 - ((z - MID.z) / SIZE[2]) ** 2)) * .97;
  // two hot bands, a flame's edge at the back of each
  const BANDS = [[.02, .17], [-.62, .2]], band = ([z, w], grow) => (u, v) => { const t = v * 2 - 1, bend = -.16 * t * t, tooth = Math.abs((Math.abs(t) * 3) % 1 - .5) * .24, front = z + w / 2 + grow + bend, back = z - w / 2 - grow + bend - tooth, Z = back + (front - back) * u; return [t * across(Math.min(.44, Math.max(-1.42, Z))), Z]; };
  // where the shell is broken: [x, z, how wide], more at every stage; and the cracks that lead there
  const HOLES = [[], [], [[.4, -.8, .22], [-.44, -.28, .18]], [[.38, -.78, .33], [-.4, -.3, .27], [-.28, -1.08, .2], [.34, -.12, .17]]];
  const CRACKS = [[[.12, .1], [.3, -.08], [.2, -.26], [.42, -.44]], [[-.62, -.5], [-.4, -.62], [-.46, -.82], [-.2, -.95]], [[-.1, .1], [-.24, -.12], [-.12, -.3], [-.34, -.44]], [[.1, -.95], [.24, -1.08], [.12, -1.2]]];
  const hole = (i, n, grow, lift) => { const [x, z, r] = HOLES[n][i]; return cover(`hole${n}${i}${grow}`, (u, v) => { const a = v * Math.PI * 2, k = u * (r * (1 + .24 * (Math.round(v * 14) % 2 ? 1 : -.5)) + grow); return [x + Math.cos(a) * k, z - Math.sin(a) * k]; }, lift, 3, 14); };

  function build(stage, frame) {
    const g = new T.Group(), step = frame / AntArt.FRAMES * Math.PI * 2, beaten = stage === 3, flat = { flat: true };
    for (const e of [-1, 1]) for (const i of [0, 1, 2]) {
      const a = step + ((i + (e > 0 ? 1 : 0)) % 2) * Math.PI, lift = Math.max(0, Math.sin(a)) * .15, swing = Math.cos(a) * .13, z = [.5, -.15, -.75][i], out = [.34, .02, -.34][i];
      const knee = [e * .86, .42 + lift, z + out * .6 + swing * .5], foot = [e * 1, .08 + lift, z + out * 1.15 + swing];
      stick(g, [e * .4, .34, z], knee, .11, LEG); stick(g, knee, foot, .085, LEG); put(g, ball, HOT, { p: knee, s: [.13, .13, .13], edge: LEG }); put(g, ball, DEEP, { p: foot, s: [.13, .09, .16], edge: LEG });
    }
    // the wing cases, with a dark skirt under them, the bands, the seam and the shine
    put(g, round, DEEP, { p: [0, .4, -.5], s: [.83, .42, 1.01] }); put(g, round, NAVY, { p: MID.toArray(), s: SIZE });
    BANDS.forEach((q, i) => { put(g, cover('bandr' + i, band(q, .035), .006, 5, 24), 0xb4500a, flat); put(g, cover('band' + i, band(q, 0), .014, 5, 24), HOT, flat); });
    put(g, rope('seam', [.4, .05, -.4, -.85, -1.2, -1.38].map(z => over(0, z, .012)), .032), LEG, flat);
    if (!beaten) for (const [x, z, a, b] of [[-.32, -.24, .075, .17], [-.36, -.02, .05, .05], [-.38, -.92, .05, .11]]) { const m = put(g, pea, 0xbcd2ff, flat); m.scale.set(a, .012, b); m.position.copy(over(x, z, .014)); m.quaternion.setFromUnitVectors(up, V(x / SIZE[0] ** 2, (m.position.y - MID.y) / SIZE[1] ** 2, (z - MID.z) / SIZE[2] ** 2).normalize()); }
    // damage: soft pink where the shell is gone, with a dark broken edge
    CRACKS.slice(0, [0, 3, 4, 4][stage]).forEach((c, i) => put(g, rope('crack' + i, c.map(q => over(q[0], q[1], .02)), .032, t => 1 - t * .5), 0x0b1230, flat));
    HOLES[stage].forEach((q, i) => { put(g, hole(i, stage, .06, .022), 0x0f1a44, flat); put(g, hole(i, stage, 0, .032), FLESH, flat); put(g, rope(`rib${stage}${i}`, [[-.5, .1], [0, .02], [.5, .1]].map(([a, b]) => over(q[0] + a * q[2], q[1] + b * q[2], .034)), .024), 0x9a3f74, flat); });
    // the collar, with a hot rim and a thorn at each shoulder
    put(g, round, NAVY, { p: [0, .52, .42], s: [.69, .53, .4] }); put(g, once('beetlerim', () => new T.TorusGeometry(1, .075, 6, 26, Math.PI)), HOT, { p: [0, .5, .24], s: [.68, .55, .8] });
    for (const e of [-1, 1]) put(g, rope('thorn' + e, [V(e * .5, .72, .42), V(e * .74, .84, .48), V(e * .84, .92, .66)], .12, t => 1.05 - t), HOT);
    // head: the ants' cross eyes, a forked horn that bends forwards, heavy jaws. It all nods round his neck
    const hang = new T.Group(), q = new T.Group(); hang.position.set(0, .5 + Math.sin(step * 2) * .02, .5); q.position.set(0, -.5, -.5); hang.rotation.set(Math.sin(step * 2) * .05, Math.sin(step) * .08, 0); hang.add(q); g.add(hang);
    put(q, round, NAVY, { p: [0, .54, .86], s: [.53, .43, .37] });
    if (beaten) { put(q, rope('stump', [V(0, .8, .62), V(0, 1.02, .58), V(0, 1.2, .6)], .2, t => 1 - t * .2), HOT); put(q, pea, 0xffe0b0, { p: [0, 1.2, .6], s: [.165, .07, .165] }); }
    else { put(q, rope('horn', [V(0, .8, .6), V(0, 1.2, .54), V(0, 1.55, .66), V(0, 1.72, .9)], .2, t => 1 - t * .5), HOT); for (const e of [-1, 1]) put(q, rope('fork' + e, [V(0, 1.68, .84), V(e * .13, 1.78, .98), V(e * .24, 1.76, 1.14)], .11, t => 1.05 - t * .85), HOT); for (const [y, z, r] of [[1.02, .56, .185], [1.24, .56, .17]]) { const m = put(q, once('beetlecuff', () => new T.TorusGeometry(1, .16, 5, 14).rotateX(Math.PI / 2)), 0xb4500a, { p: [0, y, z], s: [r, r, r], flat: true }); m.rotation.x = .1; } }
    for (const e of [-1, 1]) {
      const p = V(e * .27, .78, 1.02), gaze = V(-e * .06, .64, .76).normalize(); put(q, round, 0xffffff, { p: p.toArray(), s: [.25, .255, .25], edge: LEG });
      const dot = (r, x, y, k, col) => { const m = put(q, pea, col, { s: [r, .025, r * 1.25], flat: true }); m.position.copy(p).addScaledVector(gaze, k); m.position.x += x; m.position.y += y; m.quaternion.setFromUnitVectors(up, gaze); };
      dot(.14, -e * .045, -.02, .23, HOT); dot(.08, -e * .045, -.02, .25, 0x120a08); dot(.038, -e * .045 - .04, .04, .268, 0xffffff);
      const lid = put(q, once('beetlelid', () => new T.SphereGeometry(.29, 16, 5, 0, Math.PI * 2, 0, 1.12)), DEEP, { p: p.toArray(), edge: LEG }); lid.rotation.set(beaten && e > 0 ? -.3 : -.75, 0, e * .5);
      const bite = Math.sin(step) * .05; put(q, rope('jaw' + e, [V(0, 0, 0), V(e * .2, -.05, .2), V(e * .14, -.07, .4), V(-e * .06, -.08, .46)], .11, t => 1.05 - t * .6), HOT, { p: [e * .22, .32, 1.1] }).rotation.y = e * bite * 3;
    }
    g.userData.edge = .05; return g;
  }
  const ants = AntArt.build; AntArt.build = (n, frame) => n >= FIRST ? build(n - FIRST, frame) : ants(n, frame);
  window.BeetleArt = { FIRST, STAGES, look };
})();
