/* Mortimer Croak, the necromancer: a pale frog in a hood with a skull on his staff and a green soul fire in his hand. Four looks, as
   with every hero: apprentice, necromancer, dark master, Lich King. The model, the drawn pictures and the ability tiles; heroes.js
   keeps them. His skeletons are in bones.js. */
(function () {
  'use strict';
  const T = window.THREE, { skin, limb, blend, put, once, wear, capShape, skull } = window.FrogArt.tools, H = window.HeroArt, B = H.brush, { ramp, poly, inside, edge, darker, shard, flare, crescent, form, blob, foot, fist, finish } = B, { P, at, oval, rays, ground, ant } = window.UpgradeArt.tools;
  const LOOK = [{ robe: 0x6a5c88, dark: 0x43385c, trim: 0xe6d8ae, wood: 0x7a4e2a }, { robe: 0x7440d0, dark: 0x3f2084, trim: 0x8fe83a, wood: 0x5a3a24 }, { robe: 0x3a3556, dark: 0x1c182e, trim: 0xffc12e, wood: 0x2c2440 }, { robe: 0x0f9a74, dark: 0x4a2390, trim: 0xffd34d, wood: 0xf1e8cc }];
  const SKINS = { you: [0x86d8b0, 0x55a586, 0xdaf5cc, 0xf2fbe0], bot: [0xd294e2, 0xa468b8, 0xf6d8f6, 0xfdf0fc] }, BONE = 0xf6eed6, GLOW = 0x9cff3a, SOCKET = 0x1a1626;
  const ball = new T.SphereGeometry(1, 18, 12), box = new T.BoxGeometry(1, 1, 1), V = (x, y, z) => new T.Vector3(x, y, z);
  const tube = (g, key, pts, r, color, o) => put(g, once(key, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), 18, r, 9)), color, o);
  const horn = (key, pts, r) => once(key, () => { const c = new T.CatmullRomCurve3(pts.map(p => V(...p))), g = new T.TubeGeometry(c, 14, 1, 10), p = g.attributes.position, n = 11; for (let i = 0; i <= 14; i++) { const m = c.getPointAt(i / 14), k = r * (1 - i / 14 * .92); for (let j = 0; j < n; j++) { const q = i * n + j; p.setXYZ(q, m.x + (p.getX(q) - m.x) * k, m.y + (p.getY(q) - m.y) * k, m.z + (p.getZ(q) - m.z) * k); } } g.computeVertexNormals(); return g; });
  // soul fire: a lime tongue with a pale heart that bulges out at the bottom, so it glows from every side
  const fire = (g, x, y, z, k) => { const drop = once('n-fire', () => new T.LatheGeometry([[0, -.2], [.12, -.17], [.19, -.06], [.17, .07], [.09, .22], [.03, .36], [0, .44]].map(q => new T.Vector2(...q)), 16)); const hot = dress ? dress.fire : [0x2f9a1c, 0x76e020, 0xc8ff52, 0xffffe0]; put(g, drop, hot[1], { s: [k, k, k], p: [x, y, z], edge: hot[0] }); put(g, ball, hot[2], { s: [k * .197, k * .15, k * .197], p: [x, y - .055 * k, z], flat: true }); put(g, ball, hot[3], { s: [k * .15, k * .1, k * .204], p: [x, y - .085 * k, z + .004], flat: true }); };
  // a small frog's skull, looking along +z
  let dress = null;                                                // the costume being built or drawn (see skins.js)
  function bonehead(g, x, y, z, k) {
    const q = new T.Group(); q.position.set(x, y, z); q.scale.setScalar(k); g.add(q); if (dress) { dress.skull(q); return q; } put(q, ball, BONE, { s: [.3, .22, .27] }); put(q, ball, BONE, { s: [.22, .1, .2], p: [0, -.19, .05] }); put(q, box, SOCKET, { s: [.3, .03, .1], p: [0, -.13, .2], flat: true });
    for (const e of [-1, 1]) { put(q, ball, BONE, { s: [.13, .13, .13], p: [e * .16, .15, .07] }); put(q, ball, SOCKET, { s: [.095, .1, .05], p: [e * .15, .13, .19], flat: true }); put(q, ball, GLOW, { s: [.05, .055, .03], p: [e * .15, .13, .23], flat: true }); }
    return q;
  }
  function parts(n, team, o) { dress = o || null; try { return build(n, team, o || {}); } finally { dress = null; } }
  function build(n, team, o) {
    const base = window.FrogArt.parts([0, 0, 0]), { body, head } = base, c = (o.look || LOOK)[n], hue = SKINS[team || 'you'], staff = new T.Group(), hand = new T.Group(), cloak = new T.Group(), gaze = new T.Group(), ghost = new T.Group(), wisp = new T.Group(), kids = body.children.slice(), [chest, , legL, armL, fistL, , legR, armR, fistR] = kids;
    const map = { [legL.material.color.getHex()]: hue[0], [fistL.material.color.getHex()]: hue[2], 0x1f8a35: hue[1], 0xf1f2a0: hue[3] }, seen = new Set();
    for (const g of [body, head, base.jaw, ...base.lids]) g.traverse(m => { if (!m.material || seen.has(m)) return; seen.add(m); const k = map[m.material.color.getHex()]; if (k !== undefined) m.material = new T.MeshBasicMaterial({ color: k }); if (map[m.userData.edge] !== undefined) m.userData.edge = map[m.userData.edge]; });
    for (const m of [armL, fistL, armR, fistR, legL, legR]) body.remove(m); chest.material = new T.MeshBasicMaterial({ color: c.robe });
    // the robe: one bell shape to the ground with a hem in the trim colour; from the dark master on he floats, and it ends in tatters
    const float = n > 1, BELL = [[.3, .5], [.4, .4], [.46, .26], [.53, .12], [.62, .03], [.58, .0]], TORN = [[.3, .5], [.4, .4], [.47, .28], [.55, .16], [.63, .04], [.58, .03]];
    put(body, once('n-robe' + float, () => { const g = new T.LatheGeometry((float ? TORN : BELL).map(q => new T.Vector2(...q)), 32), p = g.attributes.position; if (float) for (let i = 0; i < p.count; i++) if (p.getY(i) < .06) { const w = Math.round(Math.atan2(p.getX(i), p.getZ(i)) * 32 / 6.2832), k = w % 4 ? w % 2 ? 1 : .86 : 1.2; p.setXYZ(i, p.getX(i) * k, p.getY(i) - (w % 4 ? 0 : .13) + (w % 4 === 2 ? .07 : 0), p.getZ(i) * k); } g.computeVertexNormals(); return g; }), c.robe, { p: [0, .02, -.12], s: [1, 1, 1.02] });
    if (!float) put(body, once('n-hem', () => new T.TorusGeometry(.605, .045, 8, 34).rotateX(Math.PI / 2)), n ? c.trim : c.dark, { p: [0, .07, -.12], s: [1, 1, 1.02] }); else put(body, once('n-hem2', () => new T.TorusGeometry(.535, .032, 8, 34).rotateX(Math.PI / 2)), c.trim, { p: [0, .19, -.12], s: [1, 1, 1.02] });
    for (const e of [-1, 1]) tube(body, 'n-front' + e, [[e * .06, .5, .24], [e * .09, .28, .38], [e * .15, .08, .5]], .028, c.trim, { flat: true });
    if (float) for (const [x, y, z, k] of [[0, .02, .1, .9], [-.3, .04, -.1, .75], [.3, .04, -.1, .75], [0, .04, -.45, .8]]) { const q = new T.Group(); q.position.set(x, y, z); q.rotation.x = Math.PI; wisp.add(q); fire(q, 0, 0, 0, k); }
    // a skull for a clasp, ribs, shoulders of bone, a high collar
    if (n) bonehead(body, 0, .42, .36, n > 1 ? .46 : .38);
    if (n > 1) for (const e of [-1, 1]) { put(body, ball, c.trim, { s: [.2, .1, .22], p: [e * .46, .44, -.06] }); const q = bonehead(body, e * .57, .5, -.03, .7); q.rotation.set(-.35, e * .75, -e * .15); put(q, horn('n-pad' + e, [[0, 0, 0], [e * .18, .12, -.05], [e * .22, .36, -.02]], .1), BONE, { p: [e * .2, .12, -.08] }); }
    // a fan of long bones behind the Lich King's head
    if (n === 3) for (const [i, l] of [[-2, .8], [-1, 1], [0, 1.12], [1, 1], [2, .8]]) { const m = put(body, once('n-fan', () => { const c = new T.CatmullRomCurve3([V(0, 0, 0), V(0, .3, -.14), V(0, .62, -.12), V(0, .82, 0)]), g = new T.TubeGeometry(c, 12, 1, 9), p = g.attributes.position; for (let i = 0; i <= 12; i++) { const m = c.getPointAt(i / 12), k = .085 * (1 - i / 12 * .9); for (let j = 0; j < 10; j++) { const q = i * 10 + j; p.setXYZ(q, m.x + (p.getX(q) - m.x) * k, m.y + (p.getY(q) - m.y) * k, m.z + (p.getZ(q) - m.z) * k); } } g.computeVertexNormals(); return g; }), BONE, { p: [i * .15, .5, -.42 + Math.abs(i) * .05], s: [1, l, 1] }); m.rotation.z = -i * .34; }
    // the cloak hangs from its own hinge and flaps; its hem is torn
    const long = [.1, .24, .4, .52][n]; put(cloak, once('n-cloak' + n, () => { const g = new T.PlaneGeometry(1, 1, 18, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = .5 - p.getY(i), w = Math.round((u + .5) * 18), torn = v > .99 ? w % 6 === 0 ? .16 : w % 3 === 0 ? -.14 : w % 2 ? .02 : -.05 : 0, a = u * (1.9 + v * .5), r = .36 + v * (.34 + long * .3); p.setXYZ(i, Math.sin(a) * r * (1 + v * .12), -v * .43 - torn * .3 - .0, -Math.cos(a) * r - v * long * .85 - torn + .3 + Math.sin(u * 19) * .035 * v); } const B = g.clone(), q = B.attributes.position, m = g.toNonIndexed(), n2 = B.toNonIndexed(), P = m.attributes.position, Q = n2.attributes.position, all = new Float32Array(P.count * 6); for (let i = 0; i < P.count; i += 3) for (let k = 0; k < 3; k++) { const o = i + k, r = i + (2 - k); all.set([P.getX(o), P.getY(o), P.getZ(o)], o * 3); all.set([Q.getX(r) * .93, Q.getY(r) - .02, Q.getZ(r) * .93 + .03], (P.count + o) * 3); } void q; const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(all, 3)); G.computeVertexNormals(); return G; }), c.dark);
    for (const e of [-1, 1]) put(body, ball, n ? c.trim : c.dark, { s: [.09, .09, .09], p: [e * .3, .5, -.12] });
    // ---- the hood: up over the crown with a lip round the face, its point hanging back
    if (o.wear) o.wear(head, n, c, base.lids, (...q) => fire(...q)); else {
    wear(head, 'n-hood', .1, capShape, c.robe, c.dark); 
    put(head, once('n-tip2', () => skin(blend(.2, limb([-.04, .56, -.2], [.18, .8, -.34], .42, .3), limb([.18, .8, -.34], [.56, .84, -.46], .3, .15), limb([.56, .84, -.46], [.84, .6, -.46], .15, .045)), [-.5, .1, -.9], [.95, 1.2, .3], .065)), c.robe, { s: [1, [.86, .96, .9, .8][n], 1] }); if (n) { const q = new T.Group(); q.position.set(.86, [.86, .96, .9, .8][n] * .5, -.45); q.scale.setScalar(.36); head.add(q); bonehead(q, 0, -.1, 0, 1); }
    for (const e of [-1, 1]) put(head, once('n-side' + e, () => skin(limb([e * .6, .42, -.14], [e * .54, .1, -.1], .17, .13), [e * .6 - .3, -.1, -.4], [e * .6 + .3, .66, .14], .06)), c.robe);
    if (n) put(head, once('n-lip', () => { const w = [-1, 1], p = [[-.62, .18, .16], [-.66, .5, .12], [-.52, .84, .12], [-.26, .9, .16], [0, .77, .26], [.26, .9, .16], [.52, .84, .12], [.66, .5, .12], [.62, .18, .16]]; void w; return new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => V(...q))), 44, .05, 9); }), c.trim);
    for (const L of base.lids) L.children[0].material = new T.MeshBasicMaterial({ color: hue[1] });
    // his eyes burn green once he knows what he is doing
    if (n > 1) for (const e of [-1, 1]) { const g = V(-e * .06, .5, .86).normalize(), p = V(e * .36, .64, .22); for (const [r, k, col, w] of [[.205, .16, 0x1f7a1c, 1], [.165, .195, GLOW, 1], [.105, .232, 0xeaff9a, 1], [.115, .262, 0x0f3a14, .3]]) { const m = put(head, ball, col, { s: [r * w, r, r * .5], flat: true }); m.position.copy(p).addScaledVector(g, k); m.quaternion.setFromUnitVectors(V(0, 0, 1), g); } tube(head, 'n-brow' + e, [[e * .1, .72, .5], [e * .28, .84, .5], [e * .56, .97, .3]], .062, n === 3 ? c.trim : c.dark); }
    if (n > 1) for (const e of [-1, 1]) { const q = new T.Group(); q.position.set(e * .5, .84, .2); q.rotation.set(-.75, 0, -e * .75); gaze.add(q); fire(q, 0, 0, 0, .62); }
    // the dark master wears the skull of a great horned frog over his hood
    if (n === 2) { const q = bonehead(head, 0, .93, -.06, 1.06); q.rotation.x = -.5; for (const e of [-1, 1]) { put(head, horn('n-horn' + e, [[0, 0, 0], [e * .3, .04, -.06], [e * .5, .3, 0], [e * .36, .62, .2]], .14), BONE, { p: [e * .26, .98, -.16] }); put(head, once('n-hornring', () => new T.TorusGeometry(.12, .032, 7, 18).rotateY(Math.PI / 2)), c.trim, { p: [e * .42, .985, -.18] }); } for (const x of [-.16, -.055, .055, .16]) put(q, once('n-fang', () => new T.ConeGeometry(.034, .13, 9).rotateX(Math.PI)), 0xffffff, { p: [x, -.17, .27 - Math.abs(x) * .3], flat: true }); }
    if (n === 3) {                                                 // the crown of the Lich King, bones and gold, with fire in the middle
      put(head, once('n-crown', () => new T.CylinderGeometry(.43, .4, .16, 30, 1, false)), c.trim, { p: [0, .9, -.14] }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, big = i % 2 ? .75 : 1.1; put(head, horn('n-spike', [[0, 0, 0], [0, .16, .035], [0, .36, .0]], .085), BONE, { p: [Math.sin(a) * .39, .94, -.14 + Math.cos(a) * .39], s: [1.15, big * 1.3, 1.15] }).rotation.y = a; }
      fire(head, 0, 1.08, -.2, .85); bonehead(head, 0, .95, .27, .4); for (const e of [-1, 1]) put(head, horn('n-great' + e, [[0, 0, 0], [e * .26, .06, -.04], [e * .46, .3, 0], [e * .42, .6, .12]], .13), BONE, { p: [e * .5, .66, -.2] });
    }
    }
    // ---- staff arm
    const sleeve = (g, e) => put(g, once('n-sleeve' + e, () => skin(limb([0, 0, 0], [e * .16, -.08, .24], .12, .16), [-.4, -.3, -.2], [.4, .2, .46], .055)), c.robe); sleeve(staff, -1); put(staff, ball, hue[2], { s: [.135, .125, .135], p: [-.21, -.06, .34] });
    const rod = new T.Group(), tall = [.92, 1, 1.08, 1.16][n]; rod.position.set(-.24, -.06, .34); rod.rotation.set(.02, 0, .5); rod.scale.setScalar(tall); staff.add(rod);
    tube(rod, 'n-rod', [[0, -.4, 0], [.02, 0, .01], [-.02, .4, -.01], [0, .8, 0]], .048, c.wood); if (n) for (const y of [.2, .68]) put(rod, once('n-ring', () => new T.TorusGeometry(.055, .028, 7, 16).rotateX(Math.PI / 2)), c.trim, { p: [0, y, 0] });
    if (n > 1) for (const e of n > 2 ? [] : [-1, 1]) put(rod, horn('n-ram' + e, [[0, 0, 0], [e * .22, .16, -.02], [e * .36, .04, .06], [e * .3, -.12, .14]], .075), n === 3 ? c.trim : BONE, { p: [e * .16, .98, 0] }); if (n < 3) { bonehead(rod, 0, .95, .02, [.62, .74, .84][n]); fire(rod, 0, [1.18, 1.24, 1.3][n], 0, [.5, .75, .85][n]); }
    // the Lich King has traded his staff for the Reaper's scythe
    else { const blade = (k, deep) => { const s = new T.Shape(); s.moveTo(.1, -.12); s.quadraticCurveTo(.62, .3 * k, 1.02, -.46); s.quadraticCurveTo(.52, .02 - (1 - k) * .1, .06, -.24 + (1 - k) * .1); s.closePath(); return new T.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 1, curveSegments: 16 }).translate(0, 0, -deep / 2); }; const q = new T.Group(); q.position.set(0, 1.02, 0); q.rotation.y = Math.PI; q.scale.setScalar(1.12); rod.add(q); put(q, once('n-blade', () => blade(1.5, .07)), dress ? dress.fire[1] : GLOW, { edge: dress ? dress.fire[0] : 0x1f6a18 }); put(q, once('n-blade2', () => blade(1.05, .1)), 0xf4fff0, { p: [.02, .05, 0], s: [.93, .84, 1], flat: true }); bonehead(rod, 0, 1.0, .06, .8); fire(rod, 0, 1.3, 0, .8); put(rod, horn('n-butt', [[0, 0, 0], [0, -.12, 0], [0, -.26, 0]], .06), c.trim, { p: [0, -.38, 0] }); }
    // ---- the other hand, palm up, with a soul burning over it
    sleeve(hand, 1); put(hand, ball, hue[2], { s: [.15, .1, .15], p: [.2, -.05, .36] }); for (const k of [-.09, 0, .09]) put(hand, ball, hue[2], { s: [.045, .08, .045], p: [.2 + k, .02, .46 - Math.abs(k) * .5] }); if (n) fire(hand, .2, .2, .37, [0, .62, .76, .9][n]);
    // a skull that circles him, its fire blown back
    bonehead(ghost, 0, 0, 0, .72); { const q = new T.Group(); q.position.set(0, .1, -.2); q.rotation.x = -1.05; ghost.add(q); fire(q, 0, .06, 0, .95); }
    return { body, head, jaw: base.jaw, lids: base.lids, staff, hand, cloak, gaze, ghost, wisp };
  }

  // ---------- drawn pictures ----------
  const SKIN = { you: ['#dcffe8', '#96dfb8', '#5cac8a', '#2a5c4e', '#fafff2', '#e2f6d4', '#a6cfb0'], bot: ['#ffe4fc', '#dca4e6', '#aa6cbe', '#592c70', '#fff8ff', '#f5def8', '#cba4d6'] }, BONES = ['#ffffff', '#f4ead0', '#c4b48c', '#6e5f48'], GOLD = ['#fff6b0', '#ffc62e', '#c4700a'];
  const PIC = [{ coat: ['#a496c0', '#6f608c', '#4c4068', '#2e2546'], trim: ['#fff8e0', '#e0d2a8', '#9c8858'], wood: ['#c98a52', '#8a5528', '#4c2a10'] }, { coat: ['#b58cff', '#7440d4', '#4a2498', '#28105c'], trim: ['#eaffb0', '#98ee3a', '#3f9a18'], wood: ['#a8794e', '#6a4024', '#3a200e'] },
    { coat: ['#6c6690', '#3c3658', '#241f3a', '#110d20'], trim: GOLD, wood: ['#6a5c90', '#3a3056', '#1a1430'] }, { coat: ['#5ff0bc', '#14a47c', '#086450', '#033430'], trim: GOLD, wood: BONES, cape: ['#8a5cf0', '#4a2390', '#200c50'] }];
  const FLAME = P('M-6 -104C20 -72 34 -60 30 -34C44 -44 46 -58 42 -76C70 -40 74 -4 62 22C50 50 24 62 0 62C-28 62 -56 46 -62 14C-66 -18 -46 -32 -42 -62C-28 -52 -24 -42 -24 -30C-8 -46 -2 -72 -6 -104Z');
  const flame = (g, x, y, k, a) => at(g, x, y, a || 0, k, () => { const hot = dress ? dress.flame : ['#0d3a14', '#2fa81e', '#82ea28', '#d8ff62', '#ffffff']; edge(g, FLAME, 14, hot[0]); for (const [s, c] of [[1, hot[1]], [.8, hot[2]], [.56, hot[3]], [.3, hot[4]]]) { g.save(); g.translate(0, (1 - s) * 48); g.scale(s, s); g.fillStyle = c; g.fill(FLAME); g.restore(); } });
  // a frog's skull from the front; 0, 0 is between the eyes
  function deadHead(g, x, y, k, a, open) {
    if (dress) { at(g, x, y, a || 0, k, () => dress.head2(g)); return; }
    at(g, x, y, a || 0, k, () => {
      const J = P('M-58 44C-54 74 -30 84 0 84C30 84 54 74 58 44Z'); if (open) form(g, P('M-54 58C-54 96 -30 108 0 108C30 108 54 96 54 58Z'), ramp(g, 0, 50, 0, 108, ...BONES.slice(1)), { dark: 6 });
      form(g, P('M-92 6C-104 -36 -92 -76 -56 -80C-34 -82 -20 -72 -12 -62H12C20 -72 34 -82 56 -80C92 -76 104 -36 92 6C96 30 80 44 62 50V66H-62V50C-80 44 -96 30 -92 6Z'), ramp(g, -50, -80, 50, 70, ...BONES.slice(0, 3)), { dark: 11, shade: '#8a765890', light: 5 });
      if (open) { edge(g, J, 4); g.fillStyle = '#1c1228'; g.fill(P('M-56 58H56C50 88 30 92 0 92C-30 92 -50 88 -56 58Z')); }
      for (const e of [-1, 1]) { const E = oval(e * 46, -30, 31, 34, e * .2); edge(g, E, 6); g.fillStyle = '#1c1228'; g.fill(E); const q = g.createRadialGradient(e * 44, -26, 2, e * 44, -26, 27); q.addColorStop(0, '#ffffff'); q.addColorStop(.35, '#d4ff5a'); q.addColorStop(.7, '#4fd020'); q.addColorStop(1, '#4fd02000'); g.fillStyle = q; g.fill(E); blob(g, e * 11, 10, 6, 9, '#3a2c3e'); }
      for (const i of [-2, -1, 0, 1, 2]) { const t = P(`M${i * 22 - 10} 44H${i * 22 + 10}V${64 - Math.abs(i) * 3}Q${i * 22} ${74 - Math.abs(i) * 3} ${i * 22 - 10} ${64 - Math.abs(i) * 3}Z`); edge(g, t, 5); g.fillStyle = '#fffdf2'; g.fill(t); } g.strokeStyle = '#6e5f48'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, -74); g.lineTo(16, -58); g.lineTo(26, -48); g.stroke();
    });
  }
  const spur = (g, x, y, a, k, e, c) => at(g, x, y, a, k, () => { g.scale(e, 1); const O = P('M-20 14C2 -4 14 -40 6 -100C44 -74 54 -14 24 24C10 34 -14 32 -20 14Z'); form(g, O, ramp(g, -10, -90, 30, 20, ...(c || BONES.slice(0, 3))), { dark: 8, light: 4 }); g.strokeStyle = '#6e5f4890'; g.lineWidth = 4; for (const [y0, x0] of [[-52, 34], [-28, 40], [-4, 36]]) { g.beginPath(); g.moveTo(14, y0 + 6); g.lineTo(x0, y0); g.stroke(); } });
  function hoodHead(g, n, k) {                                    // 0, 0 is the middle of the face
    const c = PIC[n], [hi, skn, dim, deep, pale, belly, bellyDim] = k, cloth = (x, y, X, Y) => ramp(g, x, y, X, Y, ...c.coat);
    if (n === 3) { for (const [a, k] of [[-.62, .95], [-.3, 1.15], [.3, 1.15], [.62, .95]]) spur(g, a * 190, -120, a * .9, k * 1.05, a < 0 ? -1 : 1); }
    // the hood behind: the point falls over to one side
    form(g, P('M-150 74C-176 -10 -156 -110 -84 -148C-50 -172 -10 -196 38 -204C96 -212 150 -190 186 -140C150 -150 130 -146 116 -132C158 -88 168 0 146 74C120 104 -124 104 -150 74Z'), cloth(-120, -170, 130, 90), { dark: 16, shade: c.coat[3] + 'c0', light: 5, on: () => { g.fillStyle = c.coat[3] + '90'; g.fill(P('M20 -196C70 -190 110 -170 116 -132C140 -100 150 -60 152 -20C120 -90 80 -140 -20 -160Z')); poly(g, '#ffffff38', -140, -40, -112, -118, -70, -146, -100, -104, -122, -30); } });
    const F = P('M-112 -6C-126 48 -84 88 -4 90C84 90 124 50 110 -10C106 -84 60 -106 0 -106C-60 -106 -106 -84 -112 -6Z');
    for (const [x, y] of [[-60, -48], [56, -52]]) form(g, oval(x, y, 56, 60), ramp(g, x, y - 60, x, y + 40, hi, skn, dim), { dark: 9, shade: deep + '80' }); form(g, F, ramp(g, -60, -90, 60, 90, hi, skn, dim), { dark: 14, shade: deep + '80' });
    inside(g, F, () => { g.fillStyle = ramp(g, 0, 0, 0, 92, pale, belly, bellyDim); g.fill(P('M-130 24C-104 4 -70 20 -26 10C20 20 84 2 122 14C124 66 70 98 -4 98C-84 98 -128 70 -130 24Z')); g.fillStyle = ramp(g, 0, -110, 0, -10, c.coat[3] + 'd0', c.coat[3] + '00'); g.fillRect(-140, -120, 280, 130); });
    for (const x of [-20, 14]) blob(g, x, 16, 5, 4, deep);
    // a sly grin, higher on one side, with one tooth
    const M = P('M-70 40C-30 58 24 54 76 20C76 52 40 76 0 78C-34 78 -62 62 -70 40Z'); edge(g, M, 8, darker(deep)); g.fillStyle = '#2a1030'; g.fill(M); inside(g, M, () => { blob(g, 4, 80, 38, 17, n > 1 ? '#6ad03a' : '#d85a9a'); poly(g, '#fffdf2', 34, 38, 54, 28, 48, 56); poly(g, '#fffdf2', -44, 46, -26, 50, -34, 66); });
    // eyes: half closed and tired, then burning
    for (const [x, y, a, b] of [[-58, -34, 41, 44], [54, -38, 42, 46]]) { const E = oval(x, y, a, b), e = x < 0 ? 1 : -1; edge(g, E, 9, deep); g.fillStyle = n > 1 ? '#0f2a14' : '#f8ffe8'; g.fill(E); inside(g, E, () => {
      if (n > 1) { const q = g.createRadialGradient(x + e * 6, y + 8, 3, x + e * 6, y + 8, 40); q.addColorStop(0, '#ffffff'); q.addColorStop(.3, '#e4ff7a'); q.addColorStop(.62, '#62e022'); q.addColorStop(1, '#0f5a1a'); g.fillStyle = q; g.fillRect(x - 60, y - 60, 120, 120); blob(g, x + e * 6, y + 10, 5, 17, '#0a2a0c'); }
      else { crescent(g, E, -8, -10, '#c9d8c0'); blob(g, x + e * 9, y + 8, 18, 22, '#1c5a24'); blob(g, x + e * 9, y + 12, 13, 15, '#6ad83a'); blob(g, x + e * 9, y + 8, 8, 13, '#0c1810'); blob(g, x + e * 9 - 6, y - 1, 5.500, 6.500, '#fff'); }
      g.fillStyle = dim; g.fill(P(`M${x - 60} ${y - 70}H${x + 60}V${y - 14 - e * 12}L${x - 60} ${y - 14 + e * 12}Z`)); g.strokeStyle = darker(deep); g.lineWidth = 7; g.beginPath(); g.moveTo(x - 60, y - 14 + e * 12 * -1 + (e > 0 ? 0 : 0) + e * 24 * .5); g.lineTo(x + 60, y - 14 - e * 12); g.stroke(); }); }
    // the edge of the hood round the face
    const R = P('M-132 82C-164 20 -156 -78 -92 -116C-54 -136 -20 -122 0 -100C24 -124 62 -138 98 -116C158 -76 162 20 128 82L104 76C132 20 128 -56 84 -88C56 -102 28 -92 4 -66L-6 -66C-26 -92 -54 -102 -80 -88C-124 -58 -132 22 -108 76Z'); form(g, R, n ? ramp(g, -100, -120, 100, 80, ...c.trim) : cloth(-100, -120, 100, 80), { dark: 7, light: 3 });
    if (n === 1) for (const [x, y] of [[-146, -24], [146, -28], [-122, -86], [122, -88]]) { blob(g, x, y, 8, 8, darker(c.coat[3])); blob(g, x, y, 5, 5, '#ffffff'); }
    if (n === 3) { form(g, P('M-104 -112L-122 -178 -74 -146 -48 -204 -4 -150 44 -208 72 -148 122 -182 106 -114Q0 -146 -104 -112Z'), ramp(g, -80, -190, 80, -110, ...GOLD), { dark: 9, light: 4 }); flame(g, -2, -216, .62); deadHead(g, 0, -126, .4); for (const x of [-68, 70]) { blob(g, x, -132, 11, 11, '#0d3a14'); blob(g, x, -132, 7.500, 7.500, '#82ea28'); blob(g, x - 2, -135, 3, 3, '#fff'); } }
    else if (n === 2) { for (const e of [-1, 1]) at(g, e * 66, -168, 0, .82, () => { g.scale(e, 1); form(g, P('M-14 -16C40 -40 78 -34 92 -68C100 -90 96 -112 84 -134C128 -112 144 -66 122 -28C102 10 44 24 -10 20Z'), ramp(g, 0, -130, 90, 20, ...BONES.slice(0, 3)), { dark: 10, light: 5 }); form(g, P('M22 -34L40 -36 44 16 26 19Z'), ramp(g, 22, 0, 44, 0, ...GOLD), { dark: 5, ink: 9 }); }); deadHead(g, -2, -158, .92, -.03); }
  }
  function staffPic(g, n, k, own) {                                    // held at 0, 0, the skull on top at 0, -180
    const c = own || PIC[n]; g.save(); g.scale(k, k); form(g, P('M-9 -150C2 -90 -14 -40 -6 30C-2 80 -10 120 -4 168L10 168C14 120 6 80 10 30C16 -40 4 -90 11 -150Z'), ramp(g, -10, 0, 12, 0, ...c.wood.slice(0, 3)), { dark: 5, ink: 10 });
    for (const y of [-128, -52]) form(g, P(`M-15 ${y}H17V${y + 16}H-15Z`), ramp(g, -15, 0, 17, 0, ...c.trim), { dark: 4, ink: 9 }); if (n === 2) for (const e of [-1, 1]) at(g, e * 34, -196, 0, .72, () => { g.scale(e, 1); form(g, P('M-10 -12C30 -52 84 -40 88 6C88 40 60 58 34 50C54 40 62 22 52 6C40 -10 18 2 -4 18Z'), ramp(g, 0, -40, 70, 50, ...BONES), { dark: 7, light: 4 }); });
    if (n === 3) { g.save(); g.translate(0, -44); g.scale(.86, 1); const S = P('M-10 -214C-90 -262 -176 -232 -208 -52C-160 -144 -96 -176 -8 -146Z'); edge(g, S, 14, '#0d3a14'); g.fillStyle = ramp(g, -200, -240, -40, -150, ...(dress ? ['#fff0b0', '#ff9a1c', '#d8480a'] : ['#e8ffb0', '#82ea28', '#2fa81e'])); g.fill(S); g.fillStyle = '#ffffff'; g.fill(P('M-12 -206C-90 -250 -166 -220 -202 -86C-154 -172 -92 -204 -12 -182Z')); g.restore(); }
    flame(g, n === 3 ? 14 : 0, -262, [.56, .8, .92, .7][n]); deadHead(g, 0, -178, [.58, .66, .72, .76][n]); g.restore();
  }
  function necro(g, n, team, o) { dress = o || null; try { paintAll(g, n, team, o || {}); } finally { dress = null; } }
  function paintAll(g, n, team, o) {
    const c = (o.pic || PIC)[n], k = SKIN[team || 'you'], cloth = (x, y, X, Y) => ramp(g, x, y, X, Y, ...c.coat);
    if (n > 1) for (const [x, y, k, a] of [[92, 424, .7, -.1], [420, 428, .66, .1], [186, 474, .6, 2.9], [318, 474, .6, -2.9], [252, 482, .66, 3.14]]) flame(g, x, y, k, a);
    for (const [x, y, k] of [[40, 176, .42], [30, 40, .36], [16, 440, .34]].slice(0, n)) { flame(g, x - 8, y - 30, k * 1.1, -.5); deadHead(g, x, y, k, -.12); }
    // cloak thrown back, then the robe
    form(g, P('M168 262C104 292 62 366 48 446C76 434 92 440 104 460C130 446 152 452 166 472L344 472C356 450 380 446 402 460C414 440 430 434 456 444C440 364 400 292 336 262Z'), ramp(g, 80, 260, 430, 470, ...(c.cape || [c.coat[2], c.coat[2], c.coat[3]])), { dark: 12, shade: '#00000060' });
    form(g, P('M176 258C200 234 304 234 328 258C348 320 362 400 382 456Q252 494 122 456C142 400 156 320 176 258Z'), cloth(150, 240, 360, 470), { dark: 17, shade: c.coat[3] + 'c0', light: 5, on: () => { g.fillStyle = c.coat[3] + 'a0'; for (const d of ['M206 300C196 360 182 420 164 480H186C202 420 212 360 214 300Z', 'M300 300C308 360 324 420 342 480H318C304 420 294 360 292 300Z', 'M240 330C238 380 236 430 234 480H270C268 430 266 380 264 330Z']) g.fill(P(d)); } });
    form(g, P('M126 440Q252 480 378 440L386 462Q252 502 118 462Z'), ramp(g, 120, 440, 380, 490, ...c.trim), { dark: 5, ink: 9, light: 3 }); if (n < 2) { at(g, 200, 474, .1, 1, () => foot(g, k)); at(g, 304, 474, -.1, 1, () => foot(g, k)); }
    if (n) form(g, P('M224 246L252 330 280 246 298 254 262 360H242L206 254Z'), ramp(g, 220, 250, 280, 350, ...c.trim), { dark: 5, ink: 9 }); if (n > 1) for (const [y, w] of [[352, 46], [376, 52], [400, 58]]) form(g, P(`M${252 - w} ${y}Q252 ${y + 24} ${252 + w} ${y}L${252 + w - 4} ${y + 13}Q252 ${y + 36} ${252 - w + 4} ${y + 13}Z`), ramp(g, 200, y, 310, y + 20, ...BONES.slice(0, 3)), { dark: 5, ink: 9 });
    form(g, P('M180 330Q252 362 324 330L328 352Q252 384 176 352Z'), ramp(g, 180, 330, 320, 370, ...(n > 1 ? GOLD : ['#c98a52', '#8a5528', '#4c2a10'])), { dark: 5, ink: 9 }); deadHead(g, 252, 352, n ? .4 : .3);
    if (n > 1) for (const e of [-1, 1]) { spur(g, 252 + e * 112, 262, e * .6, .7, e); deadHead(g, 252 + e * 104, 284, .5, e * .2); }
    // the arm with the staff behind the fist, then his head, then the soul in his other hand
    form(g, P('M322 262C368 262 408 292 414 330L372 352C358 326 336 310 314 306Z'), cloth(320, 260, 410, 350), { dark: 9 }); if (n < 3) at(g, 410, 330, .1, [.92, 1, 1.04][n], () => staffPic(g, n, 1, c)); else at(g, 410, 330, .16, 1.06, () => { g.scale(-1, 1); staffPic(g, n, 1, c); }); form(g, P('M368 314L410 296 424 332 384 356Z'), ramp(g, 370, 300, 420, 350, ...(n ? c.trim : c.coat)), { dark: 6, ink: 10 }); at(g, 412, 334, .5, 1.4, () => fist(g, k));
    at(g, 236, 186, -.05, [.94, .94, .9, .86][n], () => (o.head || hoodHead)(g, n, k, c));
    form(g, P('M178 268C132 270 90 300 82 338L122 366C138 336 160 318 190 312Z'), cloth(90, 270, 190, 360), { dark: 9 }); form(g, P('M74 334L120 312 136 352 92 376Z'), ramp(g, 80, 320, 130, 370, ...(n ? c.trim : c.coat)), { dark: 6, ink: 10 });
    at(g, 88, 356, -1.5, 1.35, () => fist(g, k)); if (n) flame(g, 78, 286, [0, .72, .86, 1][n], -.08); if (n === 3) deadHead(g, 78, 296, .3);
  }
  // a dragon's skull from the side, looking left, breathing soul fire
  function wyrm(g, x, y, k, a) {
    at(g, x, y, a || 0, k, () => {
      const bone = (x, y, X, Y) => ramp(g, x, y, X, Y, ...BONES.slice(0, 3)); for (let i = 3; i >= 0; i--) { const X = 112 + i * 38, Y = 26 + i * 26; form(g, P(`M${X - 8} ${Y - 34}L${X + 34} ${Y - 74} ${X + 36} ${Y - 24}Z`), bone(X, Y - 70, X + 30, Y), { dark: 6 }); form(g, oval(X, Y, 34 - i * 2, 30 - i * 2, .5), bone(X - 30, Y - 30, X + 30, Y + 30), { dark: 8, light: 4 }); }
      for (const [d] of [['M60 -50C110 -64 150 -104 176 -164C190 -96 168 -22 92 2Z'], ['M20 -62C46 -92 60 -128 60 -178C96 -132 104 -70 74 -34Z']]) form(g, P(d), bone(40, -160, 150, 0), { dark: 10, light: 5 });
      form(g, P('M96 34C70 62 20 78 -42 82L-128 74 -136 92C-90 118 -10 124 50 102C92 86 116 60 118 36Z'), bone(-80, 60, 60, 120), { dark: 9, light: 4 }); for (const X of [-108, -76, -44, -12]) form(g, P(`M${X - 10} 80L${X} 48 ${X + 11} 80Z`), bone(X, 48, X, 80), { dark: 3, ink: 8 });
      form(g, P('M122 34C134 -20 108 -66 52 -70C20 -72 -2 -54 -22 -38C-62 -32 -118 -30 -154 -12C-172 0 -168 26 -150 32C-104 34 -70 38 -40 46C0 58 84 66 122 34Z'), bone(-60, -70, 40, 60), { dark: 13, shade: '#8a765890', light: 6 }); for (const X of [-134, -102, -70, -38]) form(g, P(`M${X - 10} 28L${X + 2} 64 ${X + 13} 32Z`), bone(X, 28, X, 64), { dark: 3, ink: 8 });
      const E = P('M16 -30C40 -50 78 -44 86 -16C74 8 36 10 14 -6Z'); edge(g, E, 8); g.fillStyle = '#1c1228'; g.fill(E); const q = g.createRadialGradient(48, -18, 2, 48, -18, 30); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#d4ff5a'); q.addColorStop(.75, '#4fd020'); q.addColorStop(1, '#4fd02000'); g.fillStyle = q; g.fill(E); blob(g, -138, -2, 9, 6, '#3a2c3e'); form(g, P('M4 -36C34 -66 78 -62 96 -28C70 -44 34 -42 10 -22Z'), bone(10, -60, 90, -20), { dark: 5, ink: 9 });
    });
  }
  const back = (g, a, b, c) => { const q = g.createRadialGradient(200, 150, 10, 200, 150, 320); q.addColorStop(0, a); q.addColorStop(.5, b); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, 400, 300); }, SOUL = [[1, '#2fa81e'], [.89, '#82ea28'], [.76, '#d8ff62'], [.5, '#ffffff']];
  const claw = (g, x, y, k, a) => at(g, x, y, a, k, () => { form(g, P('M-13 60V-6H13V60Z'), ramp(g, -12, 0, 12, 0, ...BONES.slice(0, 3)), { dark: 4, ink: 10 }); for (const [r, l] of [[-.7, 40], [-.22, 52], [.24, 50], [.74, 38]]) at(g, 0, -6, r, 1, () => { form(g, P(`M-8 4L-7 ${-l}Q0 ${-l - 14} 7 ${-l}L8 4Z`), ramp(g, -8, 0, 8, 0, ...BONES.slice(0, 3)), { dark: 3, ink: 9 }); blob(g, 0, -l * .55, 9, 6, BONES[1]); }); form(g, oval(0, -4, 19, 16), ramp(g, -12, -16, 12, 12, ...BONES.slice(0, 3)), { dark: 4, ink: 9 }); });
  const EMBLEM = {
    horde: g => { for (const [a, r, R, w] of [[-2.8, 96, 126, 9], [-2.2, 98, 128, 8], [-.94, 98, 128, 8], [-.34, 96, 126, 9]]) at(g, 130, 130, 0, 1, () => shard(g, a, r, R, w, '#ffffff')); flare(g, 130, 104, 96, SOUL); claw(g, 48, 172, .92, -.3); claw(g, 214, 172, .92, .3); deadHead(g, 130, 122, 1.02, -.04, 1); const D = P('M20 214C46 190 84 196 130 190C178 196 214 190 240 214C228 242 34 242 20 214Z'); form(g, D, ramp(g, 0, 190, 0, 236, '#a8744a', '#6e4526', '#40220f'), { dark: 8 }); },
    dragon: g => { flare(g, 92, 150, 116, SOUL); wyrm(g, 158, 118, .66, -.16); flame(g, 58, 186, .74, -2.1); }
  };
  const ART = {
    portrait: (g, n, team) => finish(g, 260, darker(PIC[n].coat[2]), q => at(q, 130, [150, 150, 184, 176][n], 0, [.76, .76, .64, .7][n], () => { form(q, P('M-124 140C-120 84 -76 60 0 60C76 60 122 84 126 140Z'), ramp(q, -80, 60, 90, 130, ...PIC[n].coat), { dark: 8 }); at(q, 0, 4, -.04, .94, () => hoodHead(q, n, SKIN[team || 'you'])); })),
    whole: (g, n, team) => finish(g, 700, darker(PIC[n].coat[2]), q => { const k = [1.2, 1.16, 1.12, 1.06][n]; q.scale(k, k); q.translate([44, 52, 62, 34][n], [70, 82, 104, 124][n]); necro(q, n, team); }),
    horde: g => { back(g, '#e8ffb0', '#3f9a5a', '#1a1440'); rays(g, 200, 150, 14, '#ffffff28', .1); ground(g, 236, '#8a6a9a', '#5c4070', '#3a2450'); claw(g, 62, 214, .9, -.25); claw(g, 344, 210, .9, .25); deadHead(g, 112, 156, .62, -.14, 1); deadHead(g, 296, 152, .62, .14, 1); deadHead(g, 202, 128, .98, 0, 1); flame(g, 200, 268, .5); flame(g, 104, 262, .42); flame(g, 300, 262, .42); },
    dragon: g => { back(g, '#f0ffb8', '#2f9a4a', '#12103a'); rays(g, 220, 130, 14, '#ffffff28', .1); ground(g, 256, '#8a6a9a', '#5c4070', '#3a2450'); flame(g, 74, 196, 1.3, -2.1); flame(g, 40, 224, .9, -2.3); wyrm(g, 226, 120, 1, -.2); ant(g, 62, 256, .7, -.4, { out: 1 }); }
  };
  H.add('mort', { parts, art: ART, emblem: EMBLEM }); Object.assign(H, { necro, mortParts: parts, PALE: SKIN });
  H.PIVOT.staff = [-.42, .42, .04]; H.PIVOT.palm = [.42, .4, .06]; H.PIVOT.cloak = [0, .5, -.3];
  // where the skulls that circle him are; act 0-1: how busy he is
  function orbit(o, i, n, turn, t, big, act) { const a = turn + i * 6.2832 / n, r = (.86 + (act || 0) * .22) * big; o.position.set(Math.sin(a) * r, (.62 + Math.sin(t * 2.3 + i * 2) * .07 + (act || 0) * .25) * big + (n > 1 ? .16 : 0), Math.cos(a) * r * .82); o.rotation.set(0, a + Math.PI / 2, Math.sin(t * 3 + i) * .12); o.scale.setScalar(big * .62); }
  window.NecroArt = { orbit, bonehead, horn, tube, fire, BONE, GLOW, SOCKET };
})();
