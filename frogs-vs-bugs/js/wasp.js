/* The Wasp: it flies over the path in packs, fast. Two looks after the Beetle's in AntArt.LOOKS: calm, and angry once it is hurt
   (red hot, eyes glowing, and faster). A frame is one step of its wing beat; game.js runs them by the clock. */
(function () {
  'use strict';
  const T = window.THREE, { put } = window.FrogArt.tools, { once } = window.AntArt.tools, V = (x, y, z) => new T.Vector3(x, y, z), up = V(0, 1, 0);
  const FIRST = AntArt.LOOKS.length, C = [{ body: 0xffcb1f, band: 0x3b2314, lid: 0xe08e08, wing: 0xc4ecff, rim: 0x3f86ad, eye: 0x1c0d08, white: 0xffffff, sting: 0x3b2314, fluff: 0xffefb0, brown: 0x9a6a1c, pane: 0x86cdf0 },
    { body: 0xff5a22, band: 0x5a100c, lid: 0xb81a14, wing: 0xffd99a, rim: 0xc2591a, eye: 0xd8101c, white: 0xfff27a, sting: 0xfff3c0, fluff: 0xffc04a, brown: 0x8a3410, pane: 0xffa552 }];
  AntArt.LOOKS.push({ name: 'Wasps', from: 0, size: 1.04, shell: C[0].body, trim: C[0].band }, { name: 'Angry wasps', from: 0, size: 1.12, shell: C[1].body, trim: C[1].band });
  const look = (hp, full) => FIRST + (hp <= full / 2 ? 1 : 0);
  /* Everything is a smooth turned or swept shape, never cut out of a grid, so every edge and stripe stays clean.
     The belly is one round drop cut straight across; k runs 0 at the front to 1 at the tip. */
  const LONG = 1.36, wide = k => .46 * Math.pow(Math.sin(Math.PI * Math.pow(k, .8)), .62) * (1 - .16 * k), ring = (a, b) => once('waspring' + a, () => new T.LatheGeometry(Array.from({ length: 4 }, (_, i) => { const k = a + (b - a) * i / 3; return new T.Vector2(Math.max(.001, wide(k)), -k * LONG); }).reverse(), 20).rotateX(Math.PI / 2));
  const STRIPES = [0, .26, .36, .47, .57, .67, .76, .85, 1], round = new T.SphereGeometry(1, 18, 12), pea = new T.SphereGeometry(1, 9, 6);
  const tube = (key, pts, r) => once('wasp' + key, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), 6, r, 6));
  // the collar: one ball of fluff with soft scallops all round
  const fluff = () => { const q = new T.SphereGeometry(1, 40, 6).rotateX(Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .11 * Math.abs(Math.cos(Math.atan2(p.getY(i), p.getX(i)) * 5)); p.setXY(i, p.getX(i) * k, p.getY(i) * k); } q.computeVertexNormals(); return q; };
  const pane = (l, w, thick) => { const s = new T.Shape(); s.moveTo(0, -.06 * l); s.bezierCurveTo(.28 * l, -.7 * w, .94 * l, -w, l, -.12 * w); s.bezierCurveTo(1.02 * l, .6 * w, .4 * l, .6 * w, 0, .06 * l); return new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -thick / 2).rotateX(-Math.PI / 2); };
  function build(n, frame) {
    const g = new T.Group(), c = C[n], step = frame / AntArt.FRAMES * Math.PI * 2, beat = [.8, .3, -.2, .3][frame % 4], belly = new T.Group(); belly.position.set(0, .66, .02); belly.rotation.x = -.2; g.add(belly);
    STRIPES.slice(1).forEach((b, i) => put(belly, ring(STRIPES[i], b), i % 2 ? c.band : c.body));
    const sting = put(belly, once('waspsting', () => new T.ConeGeometry(1, 1, 12)), c.sting, { p: [0, 0, -LONG - .08], s: [.1, n ? .42 : .32, .1] }); sting.rotation.x = -Math.PI / 2;
    put(g, once('waspfluff', fluff), c.fluff, { p: [0, .7, .16], s: [.42, .42, .22], edge: c.brown });
    // the head, with a dark cap that comes to the brow
    put(g, round, c.body, { p: [0, .74, .54], s: [.53, .46, .42] }); const cap = put(g, once('waspcap', () => new T.SphereGeometry(1, 18, 5, 0, Math.PI * 2, 0, .62)), c.band, { p: [0, .74, .54], s: [.545, .475, .435], flat: true }); cap.rotation.x = -.12;
    for (const e of [-1, 1]) {
      for (const [k, l, w, z, turn] of [[0, 1.12, .4, -.04, .24], [1, .74, .3, -.24, .72]]) {
        const h = new T.Group(); h.position.set(e * .13, 1.02 - k * .06, z); h.rotation.set(0, e * turn, e * (beat * (1 - k * .25) - k * .06), 'YXZ'); h.scale.x = e; g.add(h);
        put(h, once('waspwing' + k, () => pane(l, w, .035)), c.wing, { edge: c.rim }); put(h, once('wasppane' + k, () => pane(l * .56, w * .62, .05)), c.pane, { p: [l * .34, 0, 0], flat: true });
      }
      for (const i of [0, 1, 2]) { const h = new T.Group(); h.position.set(e * .2, .46, .14 - i * .2); h.rotation.set(-.1 + Math.sin(step + i * 2) * .12, e * (i - 1) * -.35, 0); h.scale.x = e; g.add(h); put(h, tube('leg', [[0, 0, 0], [.2, .02, .02], [.27, -.16, 0], [.2, -.34, -.08]], .052), c.band); put(h, pea, c.body, { p: [.2, -.35, -.08], s: [.075, .07, .085], edge: c.band }); }
      const p = V(e * .235, .86, .78), gaze = V(-e * .05, .64, .77).normalize(); put(g, round, c.white, { p: p.toArray(), s: [.23, .245, .23], edge: c.band });
      const dot = (r, x, y, k, col) => { const m = put(g, pea, col, { s: [r, .025, r * 1.3], flat: true }); m.position.copy(p).addScaledVector(gaze, k); m.position.x += x; m.position.y += y; m.quaternion.setFromUnitVectors(up, gaze); };
      dot(n ? .09 : .11, -e * .05, -.02, .236, c.eye); dot(.04, -e * .05 - .03, .035, .258, 0xffffff);
      const lid = put(g, once('lid', () => new T.SphereGeometry(.276, 14, 4, 0, Math.PI * 2, 0, 1.12)), c.lid, { p: p.toArray(), s: [.97, .98, .97], edge: c.band }); lid.rotation.set(n ? -.6 : -.85, 0, e * (n ? .62 : .42));
      const feel = new T.Group(); feel.position.set(e * .17, 1.12, .5); feel.scale.x = e; g.add(feel); put(feel, tube('feel', [[0, 0, 0], [.08, .2, -.02], [.24, .33, .02], [.42, .32, .08]], .045), c.band); put(feel, pea, c.band, { p: [.44, .315, .085], s: [.085, .08, .085] });
      const jaw = new T.Group(); jaw.position.set(e * .17, .47, .84); jaw.rotation.y = e * Math.sin(step) * .12; jaw.scale.x = e; g.add(jaw); put(jaw, tube('jaw', [[0, 0, 0], [.07, -.03, .13], [.01, -.05, .23], [-.1, -.06, .25]], .055), c.band);
    }
    g.userData.edge = .045; return g;
  }
  const others = AntArt.build; AntArt.build = (n, frame) => n >= FIRST ? build(n - FIRST, frame) : others(n, frame);
  window.WaspArt = { FIRST, look };
})();
