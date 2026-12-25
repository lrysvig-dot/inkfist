/* The Red Ant, sculpted in code with the tools from frog.js. An ant's look shows how much strength it has LEFT:
   LOOKS lists the armour, weakest first, and hitting an ant knocks it down from one look to the one before.
   AntArt.build(look, frame) is the whole ant in one step of its walk (FRAMES steps make a cycle). +z is forwards. */
(function () {
  'use strict';
  const T = window.THREE, { egg, limb, blend, skin, slice, slope, put } = window.FrogArt.tools, V = (x, y, z) => new T.Vector3(x, y, z), up = V(0, 1, 0);
  const FRAMES = 8;
  // from: the least strength that wears it. shell and trim are also the colours of the pieces that fly off.
  const LOOKS = [
    { name: 'Red ants', from: 0, size: 1, shell: 0xf0392b, trim: 0xa5150f },
    { name: 'Leaf ants', from: 9, size: 1.03, shell: 0x6fd02c, trim: 0x2f7d1c },
    { name: 'Acorn ants', from: 40, size: 1.06, shell: 0xe3a45c, trim: 0x7a431c },
    { name: 'Beetle-shell ants', from: 118, size: 1.1, shell: 0x2f8df5, trim: 0x123f9c },
    { name: 'Iron ants', from: 283, size: 1.14, shell: 0xb4c0cc, trim: 0x5a6675 },
    { name: 'Golden ants', from: 550, size: 1.19, shell: 0xffc62e, trim: 0xb8720a },
    { name: 'Crystal ants', from: 850, size: 1.26, shell: 0xb45cff, trim: 0x5a1fb0 },
    // worn whatever the strength: camo, armoured, and both (mod 1, 2, 3)
    { name: 'Camo ants', from: 0, size: 1.14, shell: 0x6f8f35, trim: 0x37491c },
    { name: 'Armoured ants', from: 0, size: 1.22, shell: 0x4d5b6b, trim: 0xf2b632 },
    { name: 'Armoured camo ants', from: 0, size: 1.26, shell: 0x55682f, trim: 0xf2b632 }
  ], STRENGTHS = 7;
  const look = (hp, mod) => { if (mod) return STRENGTHS - 1 + mod; let i = STRENGTHS - 1; while (i && hp < LOOKS[i].from) i--; return i; };

  // three round parts, kept apart so each gets its own outline
  const gut = egg(0, .48, -.68, .43, .4, .54), chest = blend(.08, egg(0, .36, .02, .23, .21, .27), egg(0, .36, -.2, .12, .12, .16)), skull = blend(.1, egg(0, .6, .56, .52, .43, .38), egg(0, .43, .8, .36, .24, .22));
  const GUT = [[-.6, 0, -1.4], [.6, 1.02, .02]], SKULL = [[-.7, .08, .06], [.7, 1.2, 1.12]];
  const made = {}, once = (k, f) => made[k] || (made[k] = f());
  const small = new T.SphereGeometry(1, 8, 5), ball = new T.SphereGeometry(1, 10, 7), dot8 = new T.SphereGeometry(1, 6, 4), blob = new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2), rod = new T.CylinderGeometry(1, 1, 1, 5, 1, true), cone = new T.ConeGeometry(1, 1, 8), gem = new T.CylinderGeometry(.62, 1, .62, 5), tip = new T.ConeGeometry(.62, .55, 5);
  // armour: `thick` above the body where `where` is negative, with a dark lower edge
  const wear = (g, key, f, room, thick, where, color, edge) => { const q = once(key, () => slice(skin((x, y, z) => f(x, y, z) - thick, room[0], room[1], .15), where, thick + .05)); put(g, q[0], color); put(g, q[2], edge, { flat: true }); };
  const stick = (g, a, b, r, color, opt) => { const p = V(...a), q = V(...b), m = put(g, rod, color, opt); m.scale.set(r, p.distanceTo(q), r); m.position.copy(p).lerp(q, .5); m.quaternion.setFromUnitVectors(up, q.sub(p).normalize()); return m; };
  // paint on a surface: a spot seen from `from` along `dir`, and a line through some points. Ants come in crowds, so both are kept light
  const mark = (g, f, from, dir, rx, rz, color, lift) => { const p = V(...from), d = V(...dir).normalize(); for (let i = 0; i < 40; i++) p.addScaledVector(d, f(p.x, p.y, p.z) * .8); const n = slope(f, p.x, p.y, p.z), m = put(g, lift ? dot8 : blob, color, { s: [rx, lift || 1, rz], flat: true }); m.position.copy(p).addScaledVector(n, lift ? 0 : .02); m.quaternion.setFromUnitVectors(up, n); return m; };
  const line = (g, f, pts, r, color) => put(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => { const p = V(...q); for (let i = 0; i < 20; i++) p.addScaledVector(slope(f, p.x, p.y, p.z), -f(p.x, p.y, p.z)); return p; })), 7, r, 4), color, { flat: true });
  // something standing on a surface, pointing straight out of it
  const stand = (g, geo, f, from, size, tall, color) => { const p = V(...from); for (let i = 0; i < 25; i++) p.addScaledVector(slope(f, p.x, p.y, p.z), -f(p.x, p.y, p.z)); const n = slope(f, p.x, p.y, p.z), m = put(g, geo, color); m.scale.set(size, tall, size); m.position.copy(p).addScaledVector(n, tall * .4); m.quaternion.setFromUnitVectors(up, n); return m; };
  const crystal = (g, f, from, r, tall) => { const o = new T.Group(), p = V(...from); for (let i = 0; i < 25; i++) p.addScaledVector(slope(f, p.x, p.y, p.z), -f(p.x, p.y, p.z)); o.position.copy(p); o.quaternion.setFromUnitVectors(up, slope(f, p.x, p.y, p.z)); g.add(o); put(o, gem, 0xb45cff, { p: [0, tall * .3, 0], s: [r, tall, r] }); put(o, tip, 0xf0d2ff, { p: [0, tall * .88, 0], s: [r, tall, r] }); };

  function build(n, frame) {
    const g = new T.Group(), L = LOOKS[n], dark = n === 6, camo = n === 7 || n === 9, plated = n === 8 || n === 9, step = frame / FRAMES * Math.PI * 2;
    const c = dark ? 0x4a2a78 : camo ? 0x8fa04a : 0xf0392b, deep = dark ? 0x2c1650 : camo ? 0x4f5f26 : 0xb81a14, leg = dark ? 0x25133f : camo ? 0x33401a : 0x5a1210;
    // ---- legs: three move while the other three stand
    for (const e of [-1, 1]) for (const i of [0, 1, 2]) {
      const a = step + ((i + (e > 0 ? 1 : 0)) % 2) * Math.PI, lift = Math.max(0, Math.sin(a)) * .15, swing = Math.cos(a) * .15, z = [.26, .02, -.22][i], out = [.3, 0, -.34][i];
      const hip = [e * .14, .34, z * .6], knee = [e * .46, .5 + lift, z + out * .6 + swing * .5], foot = [e * .68, .05 + lift, z + out * 1.35 + swing];
      stick(g, hip, knee, .05, leg); stick(g, knee, foot, .042, leg); put(g, dot8, leg, { p: knee, s: [.062, .062, .062] }); put(g, dot8, leg, { p: foot, s: [.065, .05, .085] });
    }
    const legs = g.children.length;
    // ---- body
    put(g, once('chest', () => skin(chest, [-.36, .05, -.45], [.36, .7, .4], .13)), c);
    const [band, rest] = once('gut', () => slice(skin(gut, GUT[0], GUT[1], .145), (x, y, z) => Math.min(Math.abs(z + .56), Math.abs(z + .92)) - .065)); put(g, rest, c); put(g, band, deep);
    put(g, once('skull', () => skin(skull, SKULL[0], SKULL[1], .135)), c);
    // ---- face: big cross eyes high on the head, so they show from any side
    for (const e of [-1, 1]) {
      const p = V(e * .245, .88, .74), gaze = V(-e * .05, .66, .75).normalize();
      put(g, ball, dark ? 0xfff27a : 0xffffff, { p: p.toArray(), s: [.24, .245, .24], edge: c });
      const dot = (r, x, y, k, col) => { const m = put(g, small, col, { s: [r, .025, r * 1.3], flat: true }); m.position.copy(p).addScaledVector(gaze, k); m.position.x += x; m.position.y += y; m.quaternion.setFromUnitVectors(up, gaze); };
      dot(.105, -e * .05, -.02, .218, dark ? 0x7a0fb8 : 0x1c0d08); dot(.038, -e * .05 - .03, .035, .243, 0xffffff);
      const lid = put(g, once('lid', () => new T.SphereGeometry(.276, 14, 4, 0, Math.PI * 2, 0, 1.12)), deep, { p: p.toArray(), edge: c }); lid.rotation.set(-.8, 0, e * .4);
      // jaws open and close as it walks, feelers sway
      const bite = Math.sin(step) * .05, hinge = [e * .2, .3, .92], mid = [e * (.25 + bite), .22, 1.09], end = [e * (.09 + bite), .2, 1.19];
      stick(g, hinge, mid, .06, leg); stick(g, mid, end, .045, leg); put(g, dot8, leg, { p: mid, s: [.062, .062, .062] });
      const sway = Math.sin(step + e * 1.2) * .09, el = [e * .5, 1.2 + sway, .3], top = [e * .84, 1.2 - sway, .42 + sway]; stick(g, [e * .24, .92, .42], el, .032, leg); stick(g, el, top, .032, leg); put(g, small, L.shell === 0xf0392b ? 0xff8a5c : L.shell, { p: top, s: [.095, .095, .095], edge: c });
    }
    if (n === 0) { mark(g, gut, [-.15, 1.4, -.76], [0, -1, 0], .07, .15, 0xffb3a1); mark(g, skull, [-.2, 1.6, .4], [0, -1, 0], .07, .05, 0xffb3a1); }

    // ---- armour
    if (n === 1) {                                                  // a leaf over the back and one on the head
      wear(g, 'leaf', gut, GUT, .05, (x, y, z) => Math.abs(x) - .1 - Math.max(0, Math.sin((z + 1.32) / 1.25 * Math.PI)) * .38 - (((z * 6) % 1 + 1) % 1) * .05, L.shell, L.trim);
      line(g, (x, y, z) => gut(x, y, z) - .055, [[0, .62, -1.2], [0, .95, -.7], [0, .7, -.2]], .024, L.trim); for (const e of [-1, 1]) for (const z of [-.9, -.62]) line(g, (x, y, z) => gut(x, y, z) - .055, [[0, .9, z - .06], [e * .17, .9, z + .05], [e * .29, .75, z + .12]], .017, L.trim);
      wear(g, 'leafcap', skull, SKULL, .045, (x, y, z) => Math.max(Math.abs(x) * 1.1 + Math.abs(z - .4) - .4, .55 - y), L.shell, L.trim); stick(g, [0, 1, .4], [.05, 1.28, .2], .035, L.trim);
    }
    if (n === 2) {                                                  // an acorn cap and a nut shell
      wear(g, 'nut', gut, GUT, .06, (x, y, z) => .34 - y, L.shell, L.trim); for (const z of [-.98, -.7, -.42]) line(g, (x, y, z) => gut(x, y, z) - .06, [[-.4, .5, z], [-.2, .85, z], [0, .95, z], [.2, .85, z], [.4, .5, z]], .02, 0xb9763a);
      wear(g, 'cap', skull, SKULL, .1, (x, y, z) => Math.max(z - .56, .58 - y), L.trim, 0x3a1c08); stick(g, [0, 1.08, .4], [0, 1.36, .32], .05, 0x3a1c08); for (const [x, z] of [[-.22, .46], [.22, .46], [-.12, .28], [.12, .28], [-.34, .32], [.34, .32]]) mark(g, (x, y, z) => skull(x, y, z) - .1, [x, 1.5, z], [0, -1, 0], .045, .045, 0xb9763a);
    }
    if (n === 3) {                                                  // blue wing cases with spots, and a horn
      wear(g, 'case', gut, GUT, .075, (x, y, z) => Math.max(.035 - Math.abs(x), .36 - y, z + .16), L.shell, L.trim); for (const e of [-1, 1]) for (const [x, z, r] of [[.2, -.5, .075], [.22, -.86, .085]]) mark(g, (x, y, z) => gut(x, y, z) - .075, [e * x, 1.5, z], [0, -1, 0], r, r, 0xc4efff);
      wear(g, 'brow', skull, SKULL, .07, (x, y, z) => Math.max(z - .54, .56 - y), L.shell, L.trim); put(g, once('horn', () => skin(blend(.05, limb([0, .98, .42], [0, 1.28, .5], .14, .11), limb([0, 1.28, .5], [0, 1.5, .8], .11, .035)), [-.22, .8, .24], [.22, 1.62, .92], .08)), 0xfff3d8);
    }
    if (n >= 4 && n < 7) {                                                   // plates in three steps down the back
      for (const [i, z, thick] of [[0, -1, .055], [1, -.7, .08], [2, -.4, .105]]) wear(g, 'plate' + i, gut, GUT, thick, (x, y, q) => Math.max(Math.abs(q - z) - .17, .34 - y), n === 6 && i === 1 ? 0x8a35e0 : L.shell, L.trim);
      wear(g, 'helm', skull, SKULL, .075, (x, y, z) => Math.max(z - .56, .46 - y), L.shell, L.trim);
      if (n < 6) mark(g, (x, y, z) => gut(x, y, z) - .1, [-.16, 1.5, -.72], [0, -1, 0], .045, .11, 0xffffff);
    }
    if (n === 4) { for (const e of [-1, 1]) for (const z of [-1, -.7, -.4]) mark(g, (x, y, z) => gut(x, y, z) - .1, [e * .3, 1.4, z], [0, -1, 0], .05, .05, L.trim); for (const z of [-.94, -.54]) stand(g, cone, gut, [0, 1.2, z], .11, .36, 0xf4f8fb); stand(g, cone, skull, [0, 1.3, .34], .1, .34, 0xf4f8fb); }
    if (n === 5) {                                                  // a crown and red jewels
      const crown = new T.Group(); crown.position.set(0, 1.06, .4); crown.rotation.x = -.2; g.add(crown); put(crown, once('ring', () => new T.CylinderGeometry(.31, .27, .17, 12)), 0xffe27a); for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + .63; put(crown, cone, 0xffe27a, { p: [Math.sin(a) * .25, .24, Math.cos(a) * .25], s: [.12, .34, .12] }); } put(crown, dot8, 0xe5281f, { p: [0, .02, .29], s: [.075, .075, .05], flat: true }); put(crown, ball, 0xe5281f, { p: [0, .06, 0], s: [.2, .13, .2], flat: true });
      for (const [z, r] of [[-.98, .085], [-.68, .11], [-.38, .085]]) mark(g, (x, y, z) => gut(x, y, z) - .1, [0, 1.5, z], [0, -1, 0], r, r * 1.2, 0xe5281f, .06);
    }
    if (n === 6) { for (const [x, z, r, h] of [[0, -.72, .15, .5], [-.24, -.5, .1, .32], [.24, -.5, .1, .32], [-.22, -.98, .11, .34], [.22, -.98, .11, .34]]) crystal(g, gut, [x, .9, z], r, h); crystal(g, skull, [0, 1, .36], .11, .36); }
    if (n === 7) {                                                  // blotches of green and brown, and leaves stuck on to hide behind
      for (const [x, z, r, q] of [[-.2, -.95, .17, 0], [.2, -.78, .15, 1], [-.12, -.5, .14, 1], [.26, -.42, .11, 0], [0, -1.1, .1, 1]]) mark(g, gut, [x, 1.5, z], [0, -1, 0], r, r * 1.25, q ? 0x6b4a24 : 0x37491c);
      for (const [x, z, r, q] of [[-.2, .3, .13, 1], [.2, .38, .12, 0], [0, .22, .1, 0]]) mark(g, skull, [x, 1.6, z], [0, -1, 0], r, r, q ? 0x6b4a24 : 0x37491c);
      for (const [f, x, y, z, t] of [[gut, 0, 1.1, -.72, .5], [gut, -.24, .9, -.6, .36], [gut, .24, .9, -.84, .38], [skull, -.1, 1.2, .3, .4], [skull, .13, 1.2, .26, .32]]) { const l = stand(g, tip, f, [x, y, z], .15, t * 1.5, 0x6fd02c); l.scale.z *= .35; }
    }
    if (plated) {                                                   // one heavy riveted dome over the back, and a helmet down to the eyes
      wear(g, 'dome', gut, GUT, .13, (x, y, z) => .26 - y, L.shell, L.trim); wear(g, 'visor', skull, SKULL, .13, (x, y, z) => Math.max(z - .6, .5 - y), L.shell, L.trim);
      const over = (x, y, z) => gut(x, y, z) - .13; line(g, over, [[0, .75, -1.25], [0, 1.05, -.7], [0, .8, -.18]], .05, L.trim); line(g, over, [[-.55, .4, -.7], [-.3, .9, -.7], [0, 1.05, -.7], [.3, .9, -.7], [.55, .4, -.7]], .05, L.trim);
      for (const e of [-1, 1]) for (const z of [-1, -.42]) mark(g, over, [e * .27, 1.5, z], [0, -1, 0], .075, .075, 0xffe27a, .05);
      mark(g, (x, y, z) => skull(x, y, z) - .13, [0, 1.6, .34], [0, -1, 0], .1, .1, 0xffe27a, .07);
      if (camo) for (const [x, z, r, q] of [[-.24, -.86, .13, 0], [.26, -.6, .14, 1], [.2, -1.02, .1, 0], [-.22, -.46, .1, 1]]) mark(g, over, [x, 1.5, z], [0, -1, 0], r, r * 1.2, q ? 0x6b4a24 : 0x2c3b15);
    }
    // the head nods and looks about, the back swings the other way; whatever sits on them comes along
    const head = new T.Group(), back = new T.Group(), box = new T.Box3(), mid = V(); g.updateMatrixWorld(true);
    for (const o of g.children.slice(legs)) { box.setFromObject(o).getCenter(mid); if (mid.z > .16) head.add(o); else if (mid.z < -.16) back.add(o); }
    const hang = (q, z, turn, nod, y) => { const h = new T.Group(); h.position.set(0, .42 + y, z); h.rotation.set(nod, turn, 0); q.position.set(0, -.42, -z); h.add(q); g.add(h); };
    hang(head, .2, Math.sin(step) * .09, Math.sin(step * 2) * .07, Math.sin(step * 2) * .025); hang(back, -.2, -Math.sin(step) * .13, Math.sin(step * 2 + 1) * .06, Math.sin(step * 2 + 1) * .03);
    g.userData.edge = .085; return g;
  }
  window.AntArt = { LOOKS, FRAMES, look, build, tools: { wear, stick, mark, line, stand, once, small, ball, dot8, cone } };
})();
