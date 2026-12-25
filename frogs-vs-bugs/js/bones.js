/* The necromancer's skeletons and his dragon. A skeleton is a puppet: BoneArt.part(name, kind, rank) makes one loose piece (skull, jaw,
   ribs, one bone, a sword), rig() hangs the pieces together with joints and move() poses them anew every frame, so nothing is a
   fixed picture: feet are planted, elbows and knees bend to reach, blades trail behind the hand. The bones of all arms and legs are
   one shape. rank 0-2 is how well they are armed: rags, steel, gold. +z is the way they look. */
(function () {
  'use strict';
  const T = window.THREE, { put, once } = window.FrogArt.tools, { horn, tube, fire, BONE, GLOW, SOCKET } = window.NecroArt, V = (x, y, z) => new T.Vector3(x, y, z);
  const ball = new T.SphereGeometry(1, 16, 11), box = new T.BoxGeometry(1, 1, 1), rod = new T.CylinderGeometry(1, 1, 1, 10), cone = new T.ConeGeometry(1, 1, 16), up = V(0, 1, 0), HIP = .34, UNIT = .2;
  const SIZE = { bones: .84, archer: .8, bomber: .7, knight: 1, mage: .88, rider: .98, giant: 1.5 };
  const ARMS = [{ metal: 0xb0875a, edge: 0xc9b89a, cloth: 0xd8453a }, { metal: 0x9fb2c6, edge: 0xeaf2fa, cloth: 0x7440d0 }, { metal: 0xffc12e, edge: 0xfff2b8, cloth: 0x0f9a74 }];
  // a bone from a to b, with a knuckle at its end
  const bone = (g, a, b, r, c) => { const p = V(...a), q = V(...b), m = put(g, rod, c || BONE, { s: [r, p.distanceTo(q), r], p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] }); m.quaternion.setFromUnitVectors(up, q.sub(p).normalize()); put(g, ball, c || BONE, { s: [r * 1.45, r * 1.45, r * 1.45], p: b }); };
  const slab = (pts, deep) => new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(...q))), { depth: deep, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 1 });
  // a dark hollow with a light burning in it, set on a ball so that it looks along n
  function hollow(q, at, n, r, deep, glow) { const d = V(...n).normalize(); for (const [k, out, c] of [[1, deep, SOCKET], [.56, deep + r * .24, glow], [.22, deep + r * .4, 0xffffff]]) { if (k < 1 && glow === SOCKET) break; const m = put(q, ball, c, { s: [r * k, r * k, r * .4], flat: true }); m.position.set(...at).addScaledVector(d, out); m.quaternion.setFromUnitVectors(V(0, 0, 1), d); } }
  const OLD = 0xe0d0a4, HINGE = [0, -.17, -.12];
  function jaw(g, y, z) {
    put(g, ball, OLD, { s: [.4, .115, .34], p: [0, -.285 + y, .075 + z] }); put(g, ball, 0x2a1420, { s: [.36, .06, .3], p: [0, -.225 + y, .085 + z], flat: true });
    for (let i = -3; i <= 3; i++) { const a = i * .33 + .16; if (i < 3) put(g, box, 0xffffff, { s: [.06, .075, .035], p: [Math.sin(a) * .385, -.225 + y, .075 + z + Math.cos(a) * .325], flat: true }).rotation.y = a; }
  }
  /* The skull of a frog: wide and flat, two bony rings for the eyes on top and a grin from side to side. Hats go into its hat, which is as wide
     as it is. The jaw is a piece of its own unless `shut`. */
  function head(g, y, k, glow, lean, shut) {
    const q = new T.Group(), hat = new T.Group(); q.position.set(0, y + .03, .05); q.scale.setScalar(k); q.rotation.x = (lean || 0) - .2; g.add(q);   // chin up, so the face shows from above
    put(q, ball, BONE, { s: [.43, .27, .36] }); put(q, ball, BONE, { s: [.448, .15, .375], p: [0, -.07, .07], flat: true });
    put(q, ball, 0x2a1420, { s: [.425, .1, .355], p: [0, -.19, .08], flat: true }); if (shut) jaw(q, 0, 0);
    for (let i = -3; i <= 3; i++) { const a = i * .33, x = Math.sin(a) * .425, z = .075 + Math.cos(a) * .355; put(q, box, 0xffffff, { s: [.085, .095, .04], p: [x, -.175, z], flat: true }).rotation.y = a; }
    for (const e of [-1, 1]) {
      const at = [e * .235, .19, .08], n = [e * .16, .5, .85]; put(q, ball, BONE, { s: [.205, .2, .2], p: at }); hollow(q, at, n, .178, .12, glow);
      if (glow !== SOCKET) { const b = put(q, ball, OLD, { s: [.17, .05, .09], p: [e * .2, .355, .235] }); b.rotation.set(.5, 0, e * .45); }
      put(q, ball, 0x2a1420, { s: [.026, .036, .02], p: [e * .062, .035, .43], flat: true }); put(q, ball, OLD, { s: [.07, .05, .05], p: [e * .4, -.1, .17], flat: true });
    }
    for (const [x, z, a, l] of [[-.05, -.08, .5, .15], [-.01, -.19, -.5, .13], [-.1, -.17, 1.3, .1]]) put(q, box, 0xa08a5c, { s: [.022, .02, l], p: [x, .262 - Math.abs(z + .02) * .22, z], flat: true }).rotation.y = a;   // a crack
    hat.position.z = -.05; hat.scale.setScalar(1.2); q.add(hat); q.hat = hat; return q;
  }
  // a cape down the back, thick enough for an outline, torn at its hem
  function cape(b, c, wide, low) { put(b, once('b-cape' + low, () => { const a = new T.LatheGeometry([[.17, .68], [.27, .5], [.36, low + .1], [.4, low], [.37, low], [.33, low + .1], [.23, .5], [.13, .68]].map(q => new T.Vector2(...q)), 20, Math.PI - 1.25, 2.5), p = a.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < low + .05) { const w = Math.atan2(p.getX(i), -p.getZ(i)); p.setY(i, low + (Math.round(w * 6.4) % 2 ? .09 : -.03)); } a.computeVertexNormals(); return a; }), c, { s: [wide, 1, wide], p: [0, 0, -.03] }); }
  function sword(g, long, wide, c, y) { put(g, box, 0x5a3a24, { s: [.07, .22, .07] }); put(g, ball, c.metal, { s: [.07, .07, .07], p: [0, -.13, 0] }); put(g, box, c.metal, { s: [wide * 4.6, .08, .12], p: [0, .12, 0] }); put(g, once('b-blade' + long, () => slab([[-wide, 0], [wide, 0], [wide, long - .12], [0, long], [-wide, long - .12]], .02).translate(0, .14, -.01)), c.edge); put(g, box, c === ARMS[2] ? GLOW : c.metal, { s: [wide * .5, long * .74, .06], p: [0, .16 + long * .4, 0], flat: true }); void y; }
  function helmet(q, c, plume) { put(q, once('b-helm', () => new T.SphereGeometry(.375, 22, 12, 0, 6.2832, 0, 1.5)), c.metal, { p: [0, .07, -.08], s: [1.02, 1, 1] }).rotation.x = -.22; put(q, once('b-rim', () => new T.TorusGeometry(.375, .035, 8, 28).rotateX(Math.PI / 2)), c.edge, { p: [0, .1, -.08], s: [1.02, 1, 1] }).rotation.x = -.22; if (plume) put(q, horn('b-plume', [[0, 0, .1], [0, .24, -.06], [0, .22, -.36], [0, -.06, -.52]], .13), plume, { p: [0, .4, 0] }); }
  const band = () => once('b-band', () => new T.TorusGeometry(.345, .06, 8, 28).rotateX(Math.PI / 2 + .12)), rib = r => once('b-rib' + r, () => new T.TorusGeometry(r, .027, 8, 24).rotateX(Math.PI / 2 + .12));   // whoever comes first makes them
  // ---------- the loose pieces, each around the joint it turns on ----------
  const EYES = { mage: 0x7fe8ff, bomber: 0xffa21a };
  // ribs, spine and pelvis; 0, 0 is the hip. The ribs go round something dark, or round the fire that keeps the gold ones going.
  function ribs(b, rank) {
    put(b, ball, BONE, { s: [.21, .1, .15], p: [0, .31, 0] }); for (const e of [-1, 1]) put(b, ball, BONE, { s: [.09, .1, .1], p: [e * .13, .34, -.02] }); bone(b, [0, .3, -.03], [0, .72, -.03], .05);
    put(b, ball, rank === 2 ? 0x4fc21a : SOCKET, { s: [.2, .21, .16], p: [0, .51, 0], flat: true }); if (rank === 2) put(b, ball, 0xd8ff7a, { s: [.09, .11, .08], p: [0, .52, .1], flat: true });
    for (const [y, r] of [[.41, .165], [.51, .205], [.61, .225]]) put(b, rib(r), BONE, { p: [0, y, .01], s: [1.08, 1.05, .82] }); put(b, box, BONE, { s: [.055, .24, .05], p: [0, .53, .175] });
    for (const e of [-1, 1]) { bone(b, [0, .65, .1], [e * .22, .64, .02], .03); put(b, ball, BONE, { s: [.075, .075, .075], p: [e * .23, .62, 0] }); }
  }
  const at = (g, x, y, z) => { const q = new T.Group(); q.position.set(x, y, z); g.add(q); return q; };
  const PIECE = {
    // one bone, .2 long, standing on its joint; arms and legs are two of them each
    limb(g) { put(g, rod, BONE, { s: [.044, UNIT, .044], p: [0, UNIT / 2, 0] }); put(g, ball, BONE, { s: [.066, .055, .066] }); put(g, ball, BONE, { s: [.066, .055, .066], p: [0, UNIT, 0] }); },
    sleeve(g) { put(g, once('b-sleeve', () => new T.CylinderGeometry(.11, .06, UNIT, 14)), 0x2f7fe0, { p: [0, UNIT / 2, 0] }); put(g, once('b-cuff', () => new T.CylinderGeometry(.115, .115, .045, 14)), 0xd8f6ff, { p: [0, UNIT, 0] }); },
    foot(g) { put(g, ball, BONE, { s: [.06, .05, .07], p: [0, .045, 0] }); for (const w of [-1, 0, 1]) put(g, ball, BONE, { s: [.04, .034, .105], p: [w * .07, .035, .1 - Math.abs(w) * .02] }).rotation.y = w * .5; },
    hand(g) { put(g, ball, BONE, { s: [.088, .082, .088] }); for (const w of [-1, 0, 1]) put(g, ball, BONE, { s: [.032, .036, .07], p: [w * .05, .02, .075], flat: true }).rotation.y = w * .4; },
    string(g) { put(g, rod, 0xffffff, { s: [.011, UNIT, .011], p: [0, UNIT / 2, 0], flat: true }); },
    arrow(g) { put(g, rod, 0xc9a06a, { s: [.018, .56, .018], p: [0, 0, .26] }).rotation.x = Math.PI / 2; put(g, cone, GLOW, { s: [.055, .15, .055], p: [0, 0, .58] }).rotation.x = Math.PI / 2; for (const e of [0, 1]) put(g, box, 0xffffff, { s: [.1, .015, .12], p: [0, 0, .04], flat: true }).rotation.z = e * 1.57; },
    jaw(g) { jaw(g, -HINGE[1], -HINGE[2]); },
    torso(g, kind, rank) {
      const b = at(g, 0, -.31, 0), c = ARMS[rank], big = kind === 'giant'; ribs(b, rank);
      if (kind === 'mage') { put(b, once('b-gown', () => new T.LatheGeometry([[.12, .7], [.21, .62], [.24, .42], [.32, .22], [.37, .1], [.34, .08]].map(q => new T.Vector2(...q)), 24)), 0x2f7fe0); put(b, once('b-gownhem', () => new T.TorusGeometry(.36, .03, 7, 26).rotateX(Math.PI / 2)), 0xd8f6ff, { p: [0, .11, 0] }); put(b, box, 0xd8f6ff, { s: [.09, .5, .03], p: [0, .36, .275], flat: true }).rotation.x = -.3; put(b, once('b-collar', () => new T.TorusGeometry(.2, .055, 8, 24).rotateX(Math.PI / 2)), 0xd8f6ff, { p: [0, .64, 0] }); put(b, ball, 0x8fe8ff, { s: [.06, .06, .03], p: [0, .56, .24] }); }
      if (kind === 'knight' || big) { put(b, once('b-plate', () => new T.LatheGeometry([[.17, .68], [.26, .62], [.275, .5], [.21, .36], [.17, .34]].map(q => new T.Vector2(...q)), 22)), c.metal, { s: [1, 1, .9] }); put(b, once('b-plate2', () => new T.TorusGeometry(.2, .028, 7, 22).rotateX(Math.PI / 2)), c.edge, { p: [0, .37, 0], s: [1, 1, .92], flat: true }); for (const e of [-1, 1]) { put(b, ball, c.metal, { s: [.185, .14, .185], p: [e * .32, .66, 0] }); put(b, once('b-pad', () => new T.TorusGeometry(.15, .025, 7, 20).rotateX(Math.PI / 2)), c.edge, { p: [e * .32, .635, 0], flat: true }); if (rank || big) put(b, horn('b-pike' + e, [[0, 0, 0], [e * .1, .08, 0], [e * .14, .24, 0]], .06), BONE, { p: [e * .36, .74, 0] }); } put(b, ball, GLOW, { s: [.06, .06, .03], p: [0, .53, .24], flat: true }); }
      if (big) { for (const e of [-1, 1]) for (const z of [-.12, .12]) put(b, horn('b-spur' + e, [[0, 0, 0], [e * .08, .1, 0], [e * .1, .24, 0]], .055), BONE, { p: [e * .28, .72, z] }); put(b, once('b-kilt', () => new T.CylinderGeometry(.21, .3, .24, 18)), c.cloth, { p: [0, .26, 0] }); put(b, once('b-belt2', () => new T.CylinderGeometry(.225, .225, .07, 18)), 0x5a3a24, { p: [0, .37, 0] }); put(b, ball, c.edge, { s: [.08, .08, .04], p: [0, .37, .22] }); }
      if (kind === 'bones' || kind === 'archer') { const col = kind === 'archer' ? 0x2c7a30 : c.cloth; put(b, once('b-rag', () => { const a = new T.CylinderGeometry(.2, .245, .2, 18, 1, true), p = a.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, i % 2 ? -.13 : -.05); a.computeVertexNormals(); return a; }), col, { p: [0, .27, 0], s: [1, 1, .82] }); put(b, once('b-rope', () => new T.TorusGeometry(.195, .028, 7, 20).rotateX(Math.PI / 2)), 0x7a4a26, { p: [0, .36, 0], s: [1, 1, .84] }); if (kind === 'bones') { put(b, once('b-scarf', () => new T.TorusGeometry(.17, .062, 8, 22).rotateX(Math.PI / 2 + .1)), col, { p: [0, .69, .02] }); } }
      if (kind === 'archer') { const v = at(b, -.12, .55, -.22); v.rotation.z = -.45; put(v, rod, 0x7a4a26, { s: [.085, .36, .085] }); put(v, rod, 0xc9a06a, { s: [.095, .05, .095], p: [0, .15, 0] }); for (const x of [-.05, 0, .05]) put(v, ball, x ? 0xffffff : GLOW, { s: [.035, .1, .035], p: [x, .25, 0] }); const s = put(b, once('b-strap', () => new T.TorusGeometry(.23, .026, 7, 24)), 0x7a4a26, { p: [0, .52, 0], s: [1, 1.1, .85] }); s.rotation.set(Math.PI / 2, .75, 0); }
      if (kind === 'bomber') for (const s of [-1, 1]) { const st = put(b, once('b-belt', () => new T.TorusGeometry(.235, .035, 7, 22)), 0x7a4a26, { p: [0, .5, 0], s: [1, .9, 1] }); st.rotation.set(Math.PI / 2, s * .6, 0); }
      if (kind === 'rider') for (const e of [-1, 1]) { bone(b, [e * .08, .33, 0], [e * .26, .2, .12], .036); bone(b, [e * .26, .2, .12], [e * .26, 0, .04], .034); }
    },
    skull(g, kind, rank) {
      const c = ARMS[rank], h = head(at(g, 0, -.03, -.05), 0, 1, EYES[kind] || GLOW, .2), H = h.hat;
      if (kind === 'bones') { put(H, band(), c.cloth, { p: [0, .1, .02], s: [1.02, 1.1, .9] }); for (const x of [-.06, .08]) put(H, ball, c.cloth, { s: [.05, .035, .17], p: [x, .2 - x, -.46] }).rotation.set(.5, x * 4, 0); if (rank) put(H, ball, c.edge, { s: [.06, .06, .03], p: [0, .15, .32], flat: true }); }
      else if (kind === 'archer') { put(H, once('b-cowl', () => new T.SphereGeometry(.385, 22, 12, 0, 6.2832, 0, 1.55)), 0x3f9a3a, { p: [0, .06, -.1] }).rotation.x = -.3; put(H, horn('b-cowltip', [[0, 0, 0], [0, .16, -.2], [0, .1, -.42]], .2), 0x3f9a3a, { p: [0, .22, -.16] }); if (rank) put(H, ball, rank === 2 ? 0xffd34d : 0xffffff, { s: [.035, .035, .26], p: [.32, .32, -.24] }).rotation.set(.6, .2, 0); }
      else if (kind === 'bomber') { put(H, band(), 0xff7a1a, { p: [0, .1, .02], s: [1.02, 1.1, .9] }); for (const x of [-.06, .08]) put(H, ball, 0xff7a1a, { s: [.05, .035, .17], p: [x, .16, -.46] }).rotation.set(.5, x * 4, 0); }
      else if (kind === 'knight' || kind === 'rider') { helmet(H, c, c.cloth); put(H, box, c.edge, { s: [.08, .2, .07], p: [0, .12, .285] }); if (rank) for (const e of [-1, 1]) put(H, horn('b-helmhorn' + e, [[0, 0, 0], [e * .13, .03, 0], [e * .2, .2, .03]], .07), BONE, { p: [e * .33, .2, -.08] }); }
      else if (kind === 'mage') { const q = at(H, 0, .24, -.12); q.rotation.x = -.36; put(q, once('b-brim', () => new T.CylinderGeometry(.52, .54, .045, 30)), 0x2f7fe0); put(q, horn('b-magehat', [[0, 0, 0], [0, .3, 0], [.03, .56, -.08], [.12, .72, -.26]], .36), 0x2f7fe0); put(q, once('b-hatband', () => new T.CylinderGeometry(.345, .37, .09, 26)), rank === 2 ? 0xffc12e : 0xd8f6ff, { p: [0, .06, 0] }); put(q, ball, 0xffffff, { s: [.1, .1, .1], p: [.12, .74, -.27] }); }
      else if (kind === 'giant') { for (const e of [-1, 1]) { put(h, horn('b-bull' + e, [[0, 0, 0], [e * .28, .0, 0], [e * .5, .2, .06], [e * .42, .56, .2]], .16), BONE, { p: [e * .34, .12, -.1] }); put(h, once('b-hornring', () => new T.TorusGeometry(.115, .035, 7, 18).rotateY(Math.PI / 2)), c.metal, { p: [e * .52, .125, -.09] }); } if (rank === 2) { put(H, once('b-crown', () => new T.CylinderGeometry(.25, .23, .1, 22)), 0xffc12e, { p: [0, .36, -.06] }); for (let i = 0; i < 6; i++) put(H, cone, 0xffc12e, { s: [.055, .16, .055], p: [Math.sin(i * 1.047) * .22, .47, -.06 + Math.cos(i * 1.047) * .22] }); } }
    },
    cape(g, kind, rank) { const c = ARMS[rank], b = at(g, 0, -.68, .1), low = { giant: .14, knight: .1, mage: .1, archer: .18, rider: .24 }[kind] || .24; cape(b, kind === 'archer' ? 0x2c7a30 : kind === 'mage' ? 0x1c4fb8 : c.cloth, kind === 'bones' ? .95 : 1.08, low); },
    // held at 0, 0 and pointing up
    weapon(g, kind, rank) {
      const c = ARMS[rank], gold = rank === 2;
      if (kind === 'bones' && !rank) { put(g, once('b-club', () => new T.LatheGeometry([[0, -.14], [.05, -.12], [.055, .2], [.14, .44], [.15, .58], [0, .68]].map(q => new T.Vector2(...q)), 14)), 0x9a6436); for (const a of [0, 1.26, 2.5, 3.8, 5]) put(g, cone, BONE, { s: [.05, .16, .05], p: [Math.cos(a) * .18, .5, Math.sin(a) * .18] }).rotation.set(Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5); }
      else if (kind === 'bones') sword(g, .82, .085, c); else if (kind === 'knight') sword(g, 1.06, .13, c);
      else if (kind === 'mage') { put(g, rod, 0xe8f6ff, { s: [.032, .95, .032], p: [0, .1, 0] }); for (const y of [-.1, .42]) put(g, rod, gold ? 0xffc12e : 0x2f7fe0, { s: [.045, .05, .045], p: [0, y, 0] }); for (const e of [-1, 1]) put(g, horn('b-tine' + e, [[0, 0, 0], [e * .16, .06, 0], [e * .2, .22, 0]], .05), gold ? 0xffc12e : 0xe8f6ff, { p: [0, .54, 0] }); }
      else if (kind === 'giant') { put(g, rod, 0x7a4a26, { s: [.07, .8, .07], p: [0, .16, 0] }); put(g, once('b-rock', () => new T.CylinderGeometry(.29, .29, .6, 16).rotateX(Math.PI / 2)), gold ? 0xffc12e : 0x8b8a98, { p: [0, .68, 0] }); put(g, ball, GLOW, { s: [.1, .1, .34], p: [0, .68, 0], flat: true }); for (const z of [-.27, .27]) put(g, once('b-rockrim', () => new T.TorusGeometry(.29, .045, 7, 22)), gold ? 0xfff2b8 : 0xc9c8d6, { p: [0, .68, z] }); put(g, cone, BONE, { s: [.09, .22, .09], p: [0, 1.06, 0] }); }
      else if (kind === 'rider') { put(g, once('b-lance', () => new T.CylinderGeometry(.018, .065, 1.4, 14)), BONE, { p: [0, .5, 0] }); put(g, cone, c.metal, { s: [.13, .18, .13], p: [0, .08, 0] }); put(g, cone, GLOW, { s: [.05, .28, .05], p: [0, 1.28, 0] }); }
      else if (kind === 'bomber') { put(g, ball, gold ? 0xc98a10 : 0x2b2b3a, { s: [.38, .38, .38] }); put(g, ball, 0xffffff, { s: [.07, .05, .04], p: [-.15, .2, .28], flat: true }); put(g, once('b-cap', () => new T.CylinderGeometry(.09, .1, .1, 14)), 0x8a8aa0, { p: [.02, .38, 0] }); tube(g, 'b-fuse', [[.02, .42, 0], [.06, .52, 0], [.16, .54, .03]], .02, 0xe8c890); for (const e of [-1, 1]) put(g, ball, 0xff8a1f, { s: [.09, .1, .03], p: [e * .13, .04, .345], flat: true }).rotation.z = e * .4; put(g, box, 0xff8a1f, { s: [.2, .04, .03], p: [0, -.13, .345], flat: true }); }
    },
    crystal(g) { const x = once('b-ice', () => new T.OctahedronGeometry(1, 0)); put(g, x, 0x8fe8ff, { s: [.17, .3, .17] }); put(g, x, 0xe8fcff, { s: [.1, .2, .1], p: [-.03, .03, .09], flat: true }); },
    spark(g) { put(g, ball, 0xff7a1a, { s: [.13, .15, .13] }); put(g, ball, 0xfff2a0, { s: [.075, .085, .075], p: [0, -.01, .08], flat: true }); },
    // shield or bow
    off(g, kind, rank) {
      const c = ARMS[rank];
      if (kind === 'bones') { put(g, once('b-round', () => new T.CylinderGeometry(.21, .21, .05, 24).rotateX(Math.PI / 2)), c.metal, { p: [0, 0, .08] }); put(g, once('b-round2', () => new T.CylinderGeometry(.155, .155, .05, 24).rotateX(Math.PI / 2)), c.cloth, { p: [0, 0, .1], flat: true }); put(g, ball, c.edge, { s: [.07, .07, .05], p: [0, 0, .13], flat: true }); }
      else if (kind === 'knight') { const K = [[0, .32], [.23, .27], [.23, 0], [.13, -.22], [0, -.36], [-.13, -.22], [-.23, 0], [-.23, .27]], q = at(g, 0, .02, .1); put(q, once('b-kite', () => slab(K, .04)), c.metal); put(q, once('b-kite2', () => slab(K.map(([x, y]) => [x * .74, y * .76]), .02).translate(0, 0, .045)), c.cloth, { flat: true }); put(q, ball, BONE, { s: [.1, .085, .03], p: [0, .05, .1], flat: true }); put(q, ball, BONE, { s: [.065, .06, .03], p: [0, -.03, .1], flat: true }); for (const e of [-1, 1]) put(q, ball, SOCKET, { s: [.03, .034, .02], p: [e * .042, .06, .125], flat: true }); }
      else if (kind === 'archer') { tube(g, 'b-bow', [[0, .46, -.1], [0, .29, .04], [0, 0, .09], [0, -.29, .04], [0, -.46, -.1]], .046, [0x9a5a2c, 0xdfe8f2, 0xffc12e][rank]); put(g, rod, 0x5a3a24, { s: [.06, .16, .06], p: [0, 0, .08] }); }
    },
    // ---- his horse
    horse(b, kind, rank) {
      const c = ARMS[rank]; bone(b, [0, .6, -.42], [0, .62, .4], .055); for (const z of [-.24, -.06, .12, .3]) put(b, once('b-hrib', () => new T.TorusGeometry(.18, .036, 8, 20)), BONE, { p: [0, .5, z], s: [.95, 1.05, 1] }); fire(b, 0, .48, .02, .62);
      for (const z of [-.38, .36]) put(b, ball, BONE, { s: [.19, .13, .12], p: [0, .56, z] }); put(b, once('b-saddle', () => new T.CylinderGeometry(.215, .215, .3, 20, 1, false, -1.7, 3.4).rotateX(Math.PI / 2)), c.cloth, { p: [0, .52, -.06] });
    },
    mane(g, kind, rank) {                                          // neck and head, from the withers
      const b = at(g, 0, -.62, -.4), c = ARMS[rank]; bone(b, [0, .62, .4], [0, .98, .62], .075); put(b, ball, BONE, { s: [.14, .15, .18], p: [0, 1.02, .68] }); put(b, ball, BONE, { s: [.095, .095, .21], p: [0, .92, .9] }); put(b, box, SOCKET, { s: [.18, .025, .17], p: [0, .875, .98], flat: true });
      for (const e of [-1, 1]) { put(b, ball, SOCKET, { s: [.03, .065, .065], p: [e * .125, 1.05, .73], flat: true }); put(b, ball, GLOW, { s: [.03, .042, .042], p: [e * .14, 1.05, .745], flat: true }); put(b, cone, BONE, { s: [.04, .14, .04], p: [e * .07, 1.19, .62] }); } if (rank) put(b, horn('b-uni', [[0, 0, 0], [0, .14, .12], [0, .3, .2]], .05), c.metal, { p: [0, 1.12, .78] });
      for (const [y, z, k] of [[1.18, .5, .42], [1.02, .4, .5], [.85, .3, .46]]) fire(b, 0, y, z, k);
    },
    plume(g) { tube(g, 'b-htail', [[0, 0, 0], [0, .03, -.16], [0, -.12, -.3]], .035, BONE); const q = at(g, 0, -.12, -.32); q.rotation.x = -1.2; fire(q, 0, 0, 0, .7); },
    hoof(g) { put(g, ball, BONE, { s: [.06, .055, .07] }); put(g, rod, SOCKET, { s: [.062, .05, .062], p: [0, -.045, .01] }); const q = at(g, 0, -.01, -.05); q.rotation.x = -1; fire(q, 0, 0, 0, .3); }
  };
  const part = (name, kind, rank) => { const g = new T.Group(); PIECE[name](g, kind, rank); g.userData.bold = name === 'torso' || name === 'cape' || name === 'sleeve' ? 1 : 2; g.userData.edge = SHARED[name] ? .078 : (g.userData.bold > 1 ? .066 : .04) / SIZE[kind]; return g; };   // the same dark line round all of them, whatever their size
  const SHARED = { limb: 1, sleeve: 1, foot: 1, hand: 1, string: 1, arrow: 1, jaw: 1, crystal: 1, spark: 1, plume: 1, hoof: 1 };   // the same for every kind and rank

  // ---------- the puppet ----------
  /* A pose is a list: right hand x y z, what it holds turned x y z, left hand x y z, then lean, twist, lunge, nod, jaw, lift. Hands are
     measured from the hip. rest is how he carries his things, wind and hit the two ends of a blow; blow says how the pose is reached. */
  const SWING = [[-.34, .58, -.16, -1, 0, .15, .34, .16, .34, -.24, -.4, -.08, -.12, .5, .04], [-.08, .08, .46, 1.9, 0, -.3, .38, .14, -.06, .42, .42, .17, -.25, .9, -.07]],
    SLASH = [[.12, .34, .32, 1.25, 1.8, 0, .4, .1, .08, -.06, .65, -.06, 0, .4, .02], [-.42, .2, .32, 1.4, -1.2, 0, .3, .2, .26, .2, -.6, .15, -.12, .9, -.04]];
  const POSE = {
    bones: { rest: [-.37, .1, .2, .3, 0, .25, .36, .12, .24, 0, 0, 0, 0, 0, 0], blows: [SWING, SLASH] },
    knight: { rest: [-.38, .1, .18, -.25, 0, .3, .3, .16, .3, 0, 0, 0, 0, 0, 0], blows: [SLASH, SWING], own: [[-.4, .16, -.1, -.5, 0, .4, .22, .2, .16, -.12, -.7, -.1, -.05, .3, 0], [-.4, .2, -.1, -.8, 0, .4, .06, .28, .6, .34, .7, .36, -.2, .9, -.02]] },
    archer: { rest: [-.3, .06, .16, 0, 0, 0, .32, .14, .26, 0, 0, 0, 0, 0, 0], blows: [[[-.08, .4, .02, 0, 0, 0, .22, .36, .4, -.04, -.55, 0, 0, .15, .02], [-.34, .46, -.12, 0, 0, 0, .22, .4, .42, -.14, -.6, -.05, -.05, .7, .02]]], own: [[-.1, .5, -.04, 0, 0, 0, .2, .56, .3, -.42, -.55, -.08, -.2, .6, .1], [-.34, .56, -.2, 0, 0, 0, .2, .6, .32, -.5, -.6, -.1, -.2, 1, .16]] },
    bomber: { rest: [-.3, .98, .05, 0, 0, 0, .3, .98, .05, 0, 0, 0, 0, 0, 0], blows: [[[-.3, 1.04, .05, 0, 0, 0, .3, 1.04, .05, 0, 0, 0, 0, .8, 0], [-.3, .9, .3, 0, 0, 0, .3, .9, .3, .5, 0, .2, 0, 1, 0]]] },
    mage: { rest: [-.36, .12, .2, .12, 0, .08, .34, .12, .22, 0, 0, 0, 0, 0, 0], blows: [[[-.34, .56, 0, -.3, 0, .12, .34, .5, .06, -.2, -.25, -.04, -.2, .6, .12], [-.12, .32, .46, .85, 0, 0, .32, .34, .38, .28, .25, .1, -.1, .95, 0]]], own: [[-.24, .72, .06, .05, 0, .1, .3, .72, .06, -.25, 0, 0, -.35, .9, .34], [-.12, -.04, .4, .1, 0, 0, .34, .1, .4, .4, 0, .06, -.2, 1, -.08]] },
    giant: { rest: [-.42, .1, .18, -.45, 0, .35, .4, .08, .2, .05, 0, 0, 0, 0, 0], blows: [[[-.14, .7, -.18, -1.15, 0, .05, .06, .66, -.14, -.34, -.15, -.1, -.1, .7, .06], [-.1, -.04, .46, 1.78, 0, -.05, .1, .02, .4, .56, .1, .2, -.4, 1, -.12]]], own: [[-.12, .74, -.2, -1.3, 0, .05, .1, .7, -.18, -.4, 0, -.05, -.1, 1, .62], [-.08, -.08, .46, 1.85, 0, 0, .1, -.02, .42, .62, 0, .22, -.45, 1, -.15]] },
    rider: { rest: [-.32, .12, .16, 1.5, 0, 0, .14, .1, .34, .1, 0, 0, 0, 0, 0], blows: [[[-.34, .16, -.06, 1.5, 0, 0, .14, .1, .34, .1, -.3, 0, 0, .5, 0], [-.22, .16, .46, 1.56, .1, 0, .14, .1, .34, .3, .35, .06, -.1, 1, 0]]] }
  };
  const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0), tmpC = V(0, 0, 0), tmpD = V(0, 0, 0), tmpH = V(0, 0, 0);
  // stretch one bone from a to b
  const lay = (o, a, b, thick) => { o.position.copy(a); tmpD.copy(b).sub(a); const l = tmpD.length() || .001; o.quaternion.setFromUnitVectors(up, tmpD.multiplyScalar(1 / l)); o.scale.set(thick, l / UNIT, thick); };
  // two bones from a to b with the joint between them pushed out towards hint
  function reach(p, a, b, l, hint, thick) {
    const d = tmpC.copy(b).sub(a), far = d.length() || .001; d.multiplyScalar(1 / far); const h = Math.sqrt(Math.max(0, l * l - far * far / 4));
    tmpH.set(...hint).addScaledVector(d, -tmpH.set(...hint).dot(d)).normalize(); tmpH.multiplyScalar(h).addScaledVector(a, .5).addScaledVector(b, .5); const m = p.joint.copy(tmpH); lay(p[0], a, m, thick); lay(p[1], m, b, thick);
  }
  const pair = (r, to, name) => { const p = [r.piece(name || 'limb', to), r.piece('limb', to)]; p.joint = V(0, 0, 0); return p; };
  // make(name) gives a drawable piece; r.all is every one of them, for when he falls apart
  function rig(kind, rank, make) {
    const g = new T.Group(), body = new T.Group(), horse = kind === 'rider', r = { g, kind, rank, body, all: [], v: POSE[kind].rest.slice(), thick: kind === 'giant' ? 1.45 : 1, blow: 0, lag: 0, spin: 0 };
    r.piece = (name, to) => { const o = make(name); to.add(o); r.all.push(o); return o; }; g.scale.setScalar(SIZE[kind]); body.rotation.order = 'YXZ'; let seat = g;
    if (horse) { r.mount = new T.Group(); g.add(r.mount); r.piece('horse', r.mount); r.mane = r.piece('mane', r.mount); r.mane.position.set(0, .62, .4); r.tail = r.piece('plume', r.mount); r.tail.position.set(0, .6, -.42); r.hooves = [0, 1, 2, 3].map(() => ({ leg: pair(r, g), end: r.piece('hoof', g) })); seat = r.mount; body.scale.setScalar(.84); }
    seat.add(body); r.piece('torso', body); r.skull = r.piece('skull', body); r.skull.scale.setScalar(kind === 'giant' ? .78 : .86); r.jaw = r.piece('jaw', r.skull); r.jaw.position.set(HINGE[0], HINGE[1], HINGE[2]);
    if (kind !== 'bomber' && (kind !== 'bones' || rank)) { r.cape = r.piece('cape', body); r.cape.position.set(0, .37, -.1); }
    if (!horse) r.legs = [-1, 1].map(e => ({ e, leg: pair(r, g), end: r.piece('foot', g) }));
    r.arms = [-1, 1].map(e => ({ e, arm: pair(r, body, kind === 'mage' ? 'sleeve' : 'limb'), end: r.piece('hand', body) }));
    if (kind !== 'archer') { r.held = r.piece('weapon', body); r.held.rotation.order = 'YXZ'; } if (kind === 'archer' || kind === 'knight' || kind === 'bones' && rank) r.off = r.piece('off', body);
    if (kind === 'archer') { r.cord = [r.piece('string', body), r.piece('string', body)]; r.arrow = r.piece('arrow', body); } if (kind === 'mage') r.gem = r.piece('crystal', r.held); if (kind === 'bomber') r.gem = r.piece('spark', r.held); return r;
  }
  const a3 = V(0, 0, 0), b3 = V(0, 0, 0), tips = [V(0, .46, -.1), V(0, -.46, -.1)];
  /* One moment. m: dt, t (time), go (0 stands, 1 walks), step (how far he has walked, in radians), wind (0-1: about to strike), own (it is the move of his own), p (0-1 through a
     blow, or -1), rise (1 under the ground, 0 out), shake (about to fall apart), calm. */
  function move(r, m) {
    const K = POSE[r.kind], { dt, t, go, step, calm } = m, big = r.kind === 'giant', v = r.v, blow = m.own && K.own || K.blows[r.blow % K.blows.length]; let to = K.rest, quick = 9;
    if (m.p >= 0 && m.p < .34) { to = blow[1]; quick = 34; } else if (m.p >= .34 && m.p < .6) { to = blow[1]; quick = 8; } else if (m.wind > 0) { to = blow[0]; quick = big ? 10 : 16; }
    for (let i = 0; i < v.length; i++) v[i] += (to[i] - v[i]) * Math.min(1, dt * quick);
    const s = Math.sin(step), c = Math.cos(step), idle = calm ? 0 : 1 - go, breath = Math.sin(t * 2.4 + r.seed) * idle, W = calm ? 0 : go, rise = m.rise, free = 1 - Math.min(1, Math.abs(v[9]) * 4);
    // now and then he looks about, laughs, or lets his skull go round once
    r.next = (r.next === undefined ? 2 + r.seed % 4 : r.next) - dt; if (r.next < 0) { r.next = 2.5 + (r.seed * 7 + t) % 3.5; r.gag = Math.floor(r.seed + t) % 4; r.gagT = 1; } r.gagT = Math.max(0, (r.gagT || 0) - dt * 1.1);
    const G = calm || go > .5 || m.p >= 0 || rise ? 0 : r.gagT, look = r.gag < 2 ? Math.sin(G * Math.PI) * (r.gag ? .7 : -.7) : 0, laugh = r.gag === 2 && G ? Math.abs(Math.sin(G * 22)) : 0, whirl = r.gag === 3 && G ? (1 - G) * (1 - G) * (3 - 2 * (1 - G)) * 6.2832 : 0;
    const rattle = m.shake && !calm ? Math.sin(t * 47 + r.seed) * m.shake : 0, claw = rise ? 1 : 0, clawA = Math.sin(t * 19 + r.seed) * claw;
    if (r.mount) {                                                 // a gallop: both front legs, then both hind legs
      const M = r.mount; M.position.y = .03 + W * Math.max(0, s) * .13; M.rotation.x = W * c * -.13; r.mane.rotation.x = W * Math.sin(step + .9) * .14 + breath * .03; r.tail.rotation.set(.25 + W * Math.sin(step - .6) * .3, Math.sin(t * 5) * .2 * !calm, 0);
      r.hooves.forEach((h, i) => { const e = i % 2 ? 1 : -1, z = i < 2 ? .36 : -.36, q = step + (i < 2 ? 0 : 2.5) + (i % 2) * .55; a3.set(e * .13, .54, z).applyQuaternion(M.quaternion).add(M.position); b3.set(e * .15, .08 + W * Math.max(0, -Math.sin(q)) * .2, z + W * Math.cos(q) * .28); h.end.position.copy(b3); h.end.rotation.x = W * Math.max(0, -Math.sin(q)) * 1.1; reach(h.leg, a3, b3, .26, [0, 0, i < 2 ? 1 : -1], .82); });
      r.body.position.set(0, .64 + W * Math.max(0, -Math.sin(step - .5)) * .06, -.08);
    }
    const B = r.body, run = r.kind === 'bomber' ? 1.7 : 1;
    if (!r.mount) B.position.set(W * s * -.02, HIP + v[14] + breath * .008 - W * Math.abs(c) * .035 * run + (W ? .015 : 0) - (big ? W * .03 : 0), v[11]);
    B.rotation.set(v[9] + W * (big ? .1 : .13) * run * free - claw * .15, v[10] + (r.mount ? 0 : W * c * .16 * free), (r.mount ? 0 : W * s * (big ? .11 : .075)) + rattle * .06 + clawA * .16); B.updateMatrix();
    // the head lags behind the shoulders, and the jaw claps with every step
    const S = r.skull; r.lag += (B.rotation.x - r.lag) * Math.min(1, dt * 9); S.position.set(rattle * .02, .74 + breath * .012 + laugh * .035 + (whirl ? Math.sin(G * Math.PI) * .12 : 0) + W * Math.abs(s) * .022, .06);
    S.rotation.set(-.2 + v[12] + (r.lag - B.rotation.x) * .8 - W * .1 - claw * .45 - laugh * .12, look + whirl - v[10] * .55 - (r.mount ? 0 : W * c * .1), rattle * .18 - B.rotation.z * .5 + (calm ? 0 : Math.sin(t * 1.3 + r.seed) * .04)); r.jaw.rotation.x = .04 + Math.max(0, v[13]) * .5 + laugh * .42 + (r.kind === 'bomber' ? .35 : W * Math.max(0, Math.sin(step * 2)) * .13) + claw * .5 + Math.abs(rattle) * .3;
    if (r.cape) { r.flow = (r.flow || 0) + ((W * .55 + Math.max(0, -v[9]) * .5 + v[11] * 1.2) - (r.flow || 0)) * Math.min(1, dt * 7); r.cape.rotation.set(-B.rotation.x * .5 + r.flow + (calm ? 0 : Math.sin(t * (5 + W * 7) + r.seed) * (.04 + W * .07)), -v[10] * .3, calm ? 0 : Math.sin(t * 3 + r.seed) * .05 - W * c * .1); }
    // feet: on the ground going back, up in the air coming forward
    if (r.legs) for (const q of r.legs) {
      const f = step + (q.e > 0 ? Math.PI : 0), air = W * Math.max(0, -Math.sin(f)), brace = v[11] * 1.1 * -q.e; a3.set(q.e * .12, -.02, 0).applyQuaternion(B.quaternion).add(B.position);
      b3.set(q.e * (big ? .22 : .17), .045 + air * (big ? .13 : .11) * run, W * Math.cos(f) * .2 * (run > 1 ? 1.15 : 1) + brace + .02); if (rise) b3.y -= .06; if (v[14] > .15) { b3.y += v[14] * .9; b3.z -= .06; }
      reach(q.leg, a3, b3, .19, [q.e * .75, .1, 1], r.thick); q.end.position.set(b3.x, b3.y - .045, b3.z); q.end.rotation.set(air * .7 - W * Math.max(0, Math.cos(f)) * .25 * (1 - air), q.e * .3, 0); q.end.scale.setScalar(r.thick * .96);
    }
    // hands go where the pose says, elbows follow
    for (const q of r.arms) {
      const L = q.e > 0, i = L ? 6 : 0, swing = W * (r.mount ? 0 : r.kind === 'bomber' ? .03 : .1) * (L ? c : -c) * free; a3.set(q.e * .23, .31, 0);
      b3.set(v[i] + rattle * .02, v[i + 1] + breath * .014 + laugh * .02 + Math.abs(swing) * .3, v[i + 2] + swing); if (rise) b3.lerp(tmpA.set(q.e * .3, .74 + q.e * clawA * .22, .16), .85 * Math.min(1, rise * 2.5));
      reach(q.arm, a3, b3, .21, [q.e * .8, -.5, r.kind === 'bomber' ? .1 : -.6], r.thick); q.end.position.copy(b3); q.end.scale.setScalar(r.thick * .95); q.at = q.at || V(0, 0, 0); q.at.copy(b3);
    }
    const R = r.arms[0].at, L = r.arms[1].at, H = r.held;
    if (H && r.kind === 'bomber') { H.position.set((R.x + L.x) / 2, (R.y + L.y) / 2 + .35, (R.z + L.z) / 2); H.rotation.set(-B.rotation.x * .6, 0, W * s * .1); const hot = calm ? 1 : 1 + Math.sin(t * 31) * .25; r.gem.position.set(.18, .55, .03); r.gem.scale.setScalar(hot); }
    else if (H) { H.position.copy(R); r.trail = (r.trail || 0) + (v[3] - (r.trail || 0)) * Math.min(1, dt * 26); H.rotation.set(r.trail + W * s * .08 * free, v[4], v[5]); if (r.mount) H.rotation.x -= B.rotation.x + r.mount.rotation.x; if (r.gem) { r.gem.position.set(0, .78 + (calm ? 0 : Math.sin(t * 3 + r.seed) * .03), 0); r.gem.rotation.y = calm ? 0 : t * 2.2; r.gem.scale.setScalar(1 + Math.max(0, v[13]) * .5); } }
    if (r.off) { r.off.position.copy(L); r.off.rotation.set(-B.rotation.x * .6, r.kind === 'archer' ? -v[10] * .96 + .1 : .35, r.kind === 'archer' ? -.2 : 0);
      if (r.cord) { r.off.updateMatrix(); const pull = Math.max(0, Math.min(1, -v[10] * 2)) * (m.p < 0 || m.p > .6 ? 1 : 0); for (const i of [0, 1]) { a3.copy(tips[i]).applyMatrix4(r.off.matrix); b3.set(0, 0, -.1).applyMatrix4(r.off.matrix).lerp(R, pull); lay(r.cord[i], a3, b3, 1); } r.arrow.visible = m.p < 0 || m.p > .75; r.arrow.position.copy(b3); a3.set(0, 0, .12).applyMatrix4(r.off.matrix); tmpD.copy(a3).sub(b3).normalize(); r.arrow.quaternion.setFromUnitVectors(tmpA.set(0, 0, 1), tmpD); } }
  }
  // ---- the dragon in pieces, so that it can bend along the path: head, wings on the body, vertebrae, tail
  const dragon = {
    head() {
      const g = new T.Group(); put(g, ball, BONE, { s: [.42, .34, .44] }); put(g, once('d-snout', () => new T.LatheGeometry([[.3, 0], [.27, .3], [.2, .62], [.17, .86], [.1, .95], [0, .97]].map(q => new T.Vector2(...q)), 20).rotateX(Math.PI / 2)), BONE, { p: [0, -.02, .2], s: [1.05, .62, 1] });
      for (const e of [-1, 1]) { put(g, ball, BONE, { s: [.17, .13, .2], p: [e * .24, .24, .14] }); put(g, ball, SOCKET, { s: [.12, .13, .15], p: [e * .33, .08, .24], flat: true }); put(g, ball, GLOW, { s: [.08, .09, .1], p: [e * .4, .08, .27], flat: true }); put(g, ball, SOCKET, { s: [.04, .03, .06], p: [e * .09, .13, 1.0], flat: true }); put(g, horn('d-horn' + e, [[0, 0, 0], [e * .16, .24, -.2], [e * .3, .34, -.6], [e * .26, .6, -.9]], .15), BONE, { p: [e * .24, .22, -.12] }); put(g, horn('d-cheek' + e, [[0, 0, 0], [e * .16, -.04, -.18], [e * .28, 0, -.42]], .1), BONE, { p: [e * .34, -.1, -.04] }); for (let i = 0; i < 4; i++) put(g, cone, 0xffffff, { s: [.045, .17, .045], p: [e * (.25 - i * .035), -.22, .4 + i * .19] }).rotation.x = Math.PI; }
      for (let i = 0; i < 3; i++) put(g, cone, BONE, { s: [.06, .22 - i * .04, .1], p: [0, .36 - i * .07, -.1 + i * .24] }).rotation.x = -.5; return g;
    },
    // hinged under the cheeks
    jaw() { const g = new T.Group(), D = 0xe2d6b4; put(g, once('d-chin', () => new T.LatheGeometry([[.27, 0], [.24, .3], [.18, .6], [.13, .82], [0, .88]].map(q => new T.Vector2(...q)), 18).rotateX(Math.PI / 2)), D, { p: [0, -.05, 0], s: [1, .34, 1] }); put(g, ball, 0x4fc21a, { s: [.19, .05, .4], p: [0, .03, .36], flat: true }); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) put(g, cone, 0xffffff, { s: [.036, .13, .036], p: [e * (.225 - i * .035), .07, .2 + i * .19], flat: true }); return g; },
    ring(tail) { const g = new T.Group(), k = tail ? .62 : 1; put(g, ball, BONE, { s: [.2 * k, .2 * k, .25] }); put(g, cone, BONE, { s: [.1 * k, .34 * k, .13 * k], p: [0, .28 * k, -.04] }).rotation.x = -.35; for (const e of [-1, 1]) put(g, horn('d-side' + e, [[0, 0, 0], [e * .22, -.02, 0], [e * .34, -.2, .04]], .09), BONE, { p: [e * .1, 0, 0], s: [k, k, k] }); return g; },
    chest() { const g = new T.Group(); for (const [z, r] of [[-.42, .3], [-.14, .4], [.14, .42], [.42, .34]]) put(g, once('d-rib' + r, () => new T.TorusGeometry(r, .06, 9, 24)), BONE, { p: [0, -.16, z], s: [1, 1.08, 1] }); bone(g, [0, .24, -.6], [0, .24, .6], .12); for (const z of [-.4, 0, .4]) put(g, cone, BONE, { s: [.1, .36, .15], p: [0, .5, z] }).rotation.x = -.35; fire(g, 0, -.2, 0, 1.25); return g; },
    wing(e) {
      const g = new T.Group(), A = [0, 0], B = [.95, .42], tips = [[2.35, .5], [2.2, -.42], [1.55, -.98], [.72, -1.12]], q = ([x, y]) => [e * x, 0, y]; const s = new T.Shape(); s.moveTo(0, .06); s.lineTo(...B); s.lineTo(...tips[0]); const mid = [[1.98, .02], [1.62, -.42], [1.02, -.7], [.3, -.52]]; tips.slice(1).forEach((t, i) => s.quadraticCurveTo(...mid[i], ...t)); s.quadraticCurveTo(...mid[3], 0, -.5); s.closePath();
      put(g, once('d-skin' + e, () => new T.ExtrudeGeometry(s, { depth: .025, bevelEnabled: false, curveSegments: 10 }).rotateX(Math.PI / 2).scale(e, 1, 1)), 0x2f7a3a, { edge: 0x123a18 }); bone(g, q(A), q(B), .075); for (const t of tips) { bone(g, q(B), q(t), .042); } put(g, horn('d-claw' + e, [[0, 0, 0], [e * .06, .1, .14], [e * .02, .12, .32]], .07), BONE, { p: q(B) }); return g;
    }
  };
  const bit = i => { const g = new T.Group(); if (!i) head(g, 0, 1, SOCKET, 0, 1); else if (i === 1) { bone(g, [0, -.2, 0], [0, .2, 0], .05); put(g, ball, BONE, { s: [.075, .07, .07], p: [0, -.22, 0] }); } else put(g, once('b-ribbit', () => new T.TorusGeometry(.17, .035, 7, 16, 3.6)), BONE); return g; };
  window.BoneArt = { part, SHARED, rig, move, SIZE, dragon, bit, rank: level => level >= 20 ? 2 : level >= 9 ? 1 : 0 };
})();
