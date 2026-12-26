/* Rocky Ribbit, the rock star: a blue frog with a mohawk and an electric guitar that throws lightning. Four looks, as with every
   hero: garage band, club star, stadium star, legend. The model, the drawn pictures and the ability tiles; heroes.js keeps them. */
(function () {
  'use strict';
  const T = window.THREE, { limb, skin, put, once, torso, wear, eyes } = window.FrogArt.tools, H = window.HeroArt, B = H.brush, { ramp, poly, inside, edge, darker, shard, flare, crescent, form, blob, foot, fist, finish } = B, { P, at, oval, rays, ground, ant, sheet, bolt } = window.UpgradeArt.tools;
  const LOOK = [{ coat: 0x2f2a3f, trim: 0xe9eff5, hair: [0xff3d9a, 0xff8ac4], wood: 0xe5281f, wood2: 0xffffff, neck: 0xc98a4a },
    { coat: 0x241d33, trim: 0xdfe6ee, hair: [0xff2f92, 0xffd23a], wood: 0xffc12e, wood2: 0x2a1a1a, neck: 0x8a5426 },
    { coat: 0x5a22c8, trim: 0xffc12e, hair: [0xff2f92, 0x3fe0ff], wood: 0xff2f92, wood2: 0xffffff, neck: 0x3a2a4a },
    { coat: 0xffc12e, trim: 0xffffff, hair: [0xffffff, 0x3fe8ff], wood: 0x2fe0ff, wood2: 0xffffff, neck: 0xffd84a }];
  const SKINS = { you: [0x1f8df0, 0x1462bd, 0x8ee6ff, 0xdcf8ff], bot: [0x9a3ff0, 0x6a24b8, 0xe3aaff, 0xf6e4ff] };
  const box = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(1, 14, 10), up = new T.Vector3(0, 1, 0);
  const plate = (pts, deep) => new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(...q))), { depth: deep, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 1 });
  // guitar bodies, the neck leaving at 0, 0 to the right
  const BODY = [[[.06, .13], [-.08, .16], [-.02, .33], [-.18, .36], [-.36, .27], [-.56, .31], [-.7, .16], [-.7, -.16], [-.56, -.31], [-.34, -.26], [-.16, -.34], [0, -.28], [-.06, -.14], [.06, -.13]], null,
    [[.1, .12], [-.26, .14], [-.86, .5], [-.96, .34], [-.56, 0], [-.96, -.34], [-.86, -.5], [-.26, -.14], [.1, -.12]],
    [[.14, .12], [-.12, .2], [-.02, .5], [-.42, .22], [-.5, .56], [-.72, .18], [-1.08, .24], [-.8, -.06], [-1, -.44], [-.58, -.24], [-.4, -.54], [-.24, -.2], [.06, -.36], [.0, -.12], [.14, -.12]]];
  BODY[1] = BODY[0];
  // `o` is a costume (see skins.js): colours, and what he wears on his head and back
  function parts(n, team, o = {}) {
    const base = window.FrogArt.parts([0, 0, 0]), { body, head } = base, c = (o.look || LOOK)[n], hue = SKINS[team || 'you'], guitar = new T.Group(), hand = new T.Group();
    const kids = body.children.slice(), [chest, , , armL, fistL, , , armR, fistR] = kids, was = [armL, kids[1]].map(m => m.material.color.getHex()), skinWas = kids[2].material.color.getHex();
    const map = { [skinWas]: hue[0], [was[1]]: hue[2], 0x1f8a35: hue[1], 0xf1f2a0: hue[3] }; const seen = new Set();
    const tint = m => { if (!m.material || seen.has(m)) return; seen.add(m); const k = map[m.material.color.getHex()]; if (k !== undefined) m.material = new T.MeshBasicMaterial({ color: k }); if (m.userData.edge && map[m.userData.edge] !== undefined) m.userData.edge = map[m.userData.edge]; };
    for (const g of [body, head, base.jaw, ...base.lids]) g.traverse(tint); for (const m of [armL, fistL, armR, fistR]) body.remove(m);
    const paint = (m, col) => { m.material = new T.MeshBasicMaterial({ color: col }); }; paint(chest, c.coat);
    // jacket: collar, belt, spikes on the shoulders
    put(body, once('r-belt', () => skin((x, y, z) => Math.max(torso(x, y, z) - .045, Math.abs(y - .17) - .05), [-.6, 0, -.8], [.6, .4, .5], .06)), n > 1 ? c.trim : 0xff2f92);
    for (const e of [-1, 1]) {
      put(body, ball, c.coat, { s: [.2 + n * .015, .15, .22], p: [e * .46, .44, -.04] });
      if (!o.wear) for (let i = 0; i < 1 + n; i++) { const s = put(body, once('r-spike', () => new T.ConeGeometry(.06, .26, 10)), c.trim, { p: [e * (.52 + .07 * (i % 2)), .58 - .05 * (i % 2), .12 - i * .13] }); s.rotation.z = -e * .55; }
    }
    // speakers on his back
    if (o.wear) o.wear(head, body, n, c); else {
    if (n > 1) for (const e of n === 3 ? [-1, 1] : [0]) {
      const a = new T.Group(); a.position.set(e * .46, .56, -.78); a.rotation.set(-.12, 0, -e * .14); body.add(a); const w = n === 3 ? .74 : 1.05;
      put(a, box, 0x1d1730, { s: [w, 1, .38] }); put(a, box, c.trim, { s: [w + .06, .09, .44], p: [0, .5, 0] }); put(a, box, c.trim, { s: [w + .06, .09, .44], p: [0, -.5, 0] });
      for (const [x, y, r] of n === 3 ? [[0, .22, .2], [0, -.2, .24]] : [[-.25, .2, .19], [.25, .2, .19], [-.25, -.22, .19], [.25, -.22, .19]]) for (const [k, col, z] of [[1, 0x6a5a8a, .0], [.76, 0x0f0b1c, .02], [.36, c.hair[1], .04]]) { put(a, once('r-cone', () => new T.CylinderGeometry(1, 1, .05, 18).rotateX(Math.PI / 2)), col, { s: [r * k, r * k, 1], p: [x, y, .2 + z], flat: true }); put(a, once('r-lid', () => new T.CylinderGeometry(1, 1, .05, 18)), col, { s: [r * k, 1, r * k], p: [x, .55 + z, y * .4], flat: true }); }
    }
    // the mohawk: a fan of flat spikes over the crown, taller each time
    const tall = [.34, .5, .62, .74][n], count = 6;
    for (let i = 0; i < count; i++) { const a = -.3 + i * .38, l = tall * (.72 + .5 * Math.sin((i + 1) / (count + 1) * Math.PI)), s = put(head, once('r-hair', () => new T.ConeGeometry(.15, 1, 12).translate(0, .42, 0)), c.hair[i % 2], { s: [.72, l, 1.12], p: [0, .34 + Math.cos(a) * .38, .06 - Math.sin(a) * .56] }); s.rotation.x = -a - .12; }
    if (n === 3) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const s = put(head, once('r-hair', () => 0), c.hair[(i + 1) % 2], { s: [.5, .36 - i * .05, .8], p: [e * (.6 - i * .03), .62 - i * .16, -.22 - i * .05] }); s.rotation.set(-.35, 0, -e * (1 + i * .22)); }
    // dark glasses: round, stars, bolts of light
    if (n) for (const e of [-1, 1]) {
      const k = new T.Vector3(-e * .06, .5, .86).normalize(), g = new T.Group(); g.position.set(e * .36, .64, .22).addScaledVector(k, .235); g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), k); head.add(g);
      const star = (R, r) => { const p = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return p; }, disc = once('r-glass', () => new T.CylinderGeometry(1, 1, .05, 22).rotateX(Math.PI / 2));
      if (n === 1) { put(g, disc, 0x15101f, { s: [.23, .22, 1] }); put(g, box, 0xffffff, { s: [.05, .16, .02], p: [-.06, .04, .04], flat: true }).rotation.z = -.6; }
      else { put(g, once('r-starO', () => plate(star(.34, .19), .03)), n === 3 ? 0xffffff : 0xffc12e, { p: [0, 0, -.02] }); put(g, once('r-starI', () => plate(star(.22, .125), .01)), n === 3 ? 0x1fc8ff : 0x2a1040, { p: [0, 0, .06], flat: true }); put(g, box, 0xffffff, { s: [.035, .12, .02], p: [-.05, .04, .11], flat: true }).rotation.z = -.6; }
    }
    if (n) { const b = put(head, box, n === 3 ? 0xffffff : n === 2 ? 0xffc12e : 0x15101f, { s: [.24, .06, .05], p: [0, .78, .42] }); b.rotation.x = -.5; }
    }
    // ---- the guitar, held across him; it hangs from its own pivot
    const g = new T.Group(), size = [.82, .9, .98, 1.06][n]; g.position.set(-.08, 0, .06); g.rotation.set(-.62, 0, .42); g.scale.setScalar(size); guitar.add(g);
    put(g, once('r-body' + (n === 1 ? 0 : n), () => plate(BODY[n], .09).translate(0, 0, -.045)), c.wood);
    if (n < 2) put(g, once('r-guard', () => plate([[-.1, .08], [-.12, -.2], [-.34, -.18], [-.44, .02], [-.3, .1]], .01).translate(0, 0, .08)), c.wood2, { flat: true }); else put(g, once('r-guard' + n, () => plate(BODY[n].map(([x, y]) => [x * .72 - .1, y * .6]), .01).translate(0, 0, .07)), n === 3 ? 0x0a6fd0 : 0xa3125a, { flat: true });
    put(g, box, c.neck, { s: [1.02, .13, .09], p: [.52, 0, .05] }); for (let i = 0; i < 6; i++) put(g, box, 0xf2f7fb, { s: [.025, .13, .02], p: [.16 + i * .14, 0, .1], flat: true });
    put(g, once('r-headstock', () => plate([[0, .08], [.14, .17], [.36, .2], [.26, 0], [.3, -.12], [0, -.08]], .05).translate(1, 0, .02)), n > 1 ? c.wood : 0x2a1a1a); for (let i = 0; i < 3; i++) put(g, ball, c.trim, { s: [.035, .035, .035], p: [1.08 + i * .1, .2 + i * .02, .06], flat: true });
    for (const x of [-.2, -.36]) put(g, box, n === 3 ? 0xffffff : 0x15101f, { s: [.07, .17, .04], p: [x, 0, .1], flat: true }); for (const y of [-.035, 0, .035]) put(g, box, 0xffffff, { s: [1.4, .011, .012], p: [.3, y, .125], flat: true });
    // the arm on the neck moves with the guitar; the other one strums
    const wrist = new T.Vector3(.62, .02, .0).applyEuler(g.rotation).multiplyScalar(size).add(g.position), S = [.34, .12, -.34], line = [wrist.x, wrist.y, wrist.z];
    put(guitar, once('r-armH' + n, () => skin(limb(S, line, .12, .1), [Math.min(S[0], line[0]) - .2, Math.min(S[1], line[1]) - .2, Math.min(S[2], line[2]) - .2], [Math.max(S[0], line[0]) + .2, Math.max(S[1], line[1]) + .2, Math.max(S[2], line[2]) + .2], .06)), c.coat);
    put(guitar, ball, hue[2], { s: [.15, .14, .15], p: line }); for (const k of [-.09, 0, .09]) put(guitar, ball, hue[2], { s: [.05, .05, .08], p: [line[0] + k * .9, line[1] + .05 + k * .4, line[2] + .12] });
    put(hand, once('r-armS', () => skin(limb([0, 0, 0], [-.08, -.12, .42], .12, .1), [-.3, -.34, -.2], [.2, .2, .62], .06)), c.coat); put(hand, ball, n ? c.trim : 0xff2f92, { s: [.125, .125, .06], p: [-.075, -.11, .38] }); put(hand, ball, hue[2], { s: [.15, .14, .14], p: [-.08, -.12, .48] }); put(hand, box, 0xffffff, { s: [.09, .02, .1], p: [.02, -.16, .58], flat: true });
    return { body, head, jaw: base.jaw, lids: base.lids, guitar, hand };
  }

  // ---------- drawn pictures ----------
  const SKIN = { you: ['#7fe0ff', '#2f9df6', '#1b6fd6', '#123f8f', '#f0fdff', '#b8efff', '#74c6ee'], bot: ['#dba6ff', '#a04cf0', '#7426c4', '#45127e', '#fdf2ff', '#ecc8ff', '#b98adf'] }, EDGE = B.EDGE;
  const PIC = [{ coat: ['#5a5070', '#39314d', '#251f36', '#15101f'], hair: [['#ffb8dc', '#ff4aa2', '#c41c74'], ['#ff8ac4', '#ec2f8c', '#a01260']], axe: ['#ff8a70', '#f03a3a', '#a81626'], trim: ['#ffffff', '#c9d6e6', '#71839e'] },
    { coat: ['#5a4a78', '#352a4c', '#221a34', '#120c1e'], hair: [['#ffb0d8', '#ff3d9a', '#b8156a'], ['#fff3a0', '#ffc42a', '#d07a0a']], axe: ['#fff0a0', '#ffc12e', '#c4700a'], trim: ['#ffffff', '#c9d6e6', '#71839e'] },
    { coat: ['#a97cff', '#6a30e0', '#4a1aa8', '#2a0c68'], hair: [['#ffb0d8', '#ff3d9a', '#b8156a'], ['#d8fbff', '#3fdcff', '#1590c8']], axe: ['#ffa8d6', '#ff3d9a', '#a81266'], trim: ['#fff6b0', '#ffc62e', '#c4700a'] },
    { coat: ['#fff6b0', '#ffc62e', '#e8890c', '#9a4a06'], hair: [['#ffffff', '#e4f6ff', '#8fc0ea'], ['#e6fdff', '#4fe4ff', '#1590d8']], axe: ['#d8fcff', '#35dcff', '#0a78c8'], trim: ['#ffffff', '#eef4fb', '#a3b4ca'] }];
  const zap = (g, x, y, k, a) => at(g, x, y, a, k, () => { const q = P('M12 -78L-46 14H-8L-26 80 46 -20H8L34 -78Z'); edge(g, q, 16); g.fillStyle = ramp(g, 0, -80, 0, 80, '#ffffff', '#fff27a', '#ffb01e'); g.fill(q); poly(g, '#ffffffb0', 12, -78, -46, 14, -30, 14, 20, -78); });
  // one spike of hair standing at x, y
  const spike = (g, x, y, a, w, l, c) => at(g, x, y, a, 1, () => { form(g, P(`M${-w} 12C${-w * .8} ${-l * .5} ${-w * .3} ${-l * .8} 0 ${-l}C${w * .5} ${-l * .75} ${w} ${-l * .45} ${w} 12Z`), ramp(g, 0, -l, 0, 10, ...c), { dark: 9, light: 0, shade: c[2] + 'c0' }); poly(g, '#ffffff80', -w * .55, 0, -w * .16, -l * .78, -w * .1, -l * .4, -w * .2, 0); });
  function rockHead(g, n, k) {                                     // 0, 0 is the middle of the face
    const c = PIC[n], [hi, skin, dim, deep, pale, belly, bellyDim] = k, big = [.78, .94, 1.04, 1.12][n];
    if (n === 3) for (const e of [-1, 1]) for (const [y, a, l] of [[-28, 1.5, 88], [-62, 1.12, 100]]) spike(g, e * 92, y, e * a, 21, l, c.hair[y < -40 ? 0 : 1]);
    [[-66, -96, -.66, 92, 0], [64, -98, .66, 92, 1], [-36, -108, -.34, 124, 1], [36, -110, .34, 126, 0], [0, -110, 0, 148, 0]].forEach(([x, y, a, l, i], m) => spike(g, x, y + 8, a, 25, l * big, c.hair[m === 4 ? 1 : i]));
    const F = P('M-116 -10C-130 48 -84 88 -4 90C84 90 128 50 114 -14C110 -90 60 -112 0 -112C-60 -112 -110 -90 -116 -10Z');
    // eye bumps, face, paler mouth
    for (const [x, y] of [[-62, -52], [58, -56]]) form(g, oval(x, y, 58, 62), ramp(g, x, y - 60, x, y + 40, hi, skin, dim), { dark: 9, shade: deep + '80' });
    form(g, F, ramp(g, -60, -90, 60, 90, hi, skin, dim), { dark: 14, shade: deep + '80', light: 0 });
    inside(g, F, () => { g.fillStyle = ramp(g, 0, 0, 0, 92, pale, belly, bellyDim); g.fill(P('M-130 22C-104 2 -70 18 -26 8C20 18 84 0 122 12C124 66 70 98 -4 98C-84 98 -128 70 -130 22Z')); blob(g, -84, 44, 15, 10, '#ff7ab880'); blob(g, 84, 38, 15, 10, '#ff7ab880'); });
    blob(g, -20, 14, 5, 4, deep); blob(g, 14, 13, 5, 4, deep);
    // shouting along, tongue out
    const M = P('M-62 32C-24 40 26 38 68 24C70 62 40 84 6 85C-30 85 -58 66 -62 32Z'); edge(g, M, 9, darker(deep)); g.fillStyle = '#4a0f2c'; g.fill(M); inside(g, M, () => { poly(g, '#ffffff', -60, 24, 70, 16, 66, 40, 30, 49, -20, 50, -56, 44); blob(g, 10, 82, 36, 25, '#ff5c8a'); blob(g, 2, 76, 14, 7, '#ff9ab8'); }); edge(g, M, 5, darker(deep));
    // eyes, or what he wears over them
    if (!n) for (const [x, y, a, b, f] of [[-60, -38, 42, 45, 12], [56, -42, 43, 47, -10]]) { const E = oval(x, y, a, b); edge(g, E, 9, deep); g.fillStyle = '#fffdf6'; g.fill(E); inside(g, E, () => { crescent(g, E, -8, -10, '#d9d3e6'); blob(g, x + f, y + 4, 19, 24, '#8a1a5c'); blob(g, x + f, y + 8, 13, 16, '#ff5aa8'); blob(g, x + f, y + 4, 9.5, 13, '#1c0d10'); blob(g, x + f - 6, y - 6, 6, 7, '#fff'); poly(g, skin, x - 60, y - 60, x + 60, y - 60, x + 60, y - 28 + (x < 0 ? 18 : -4), x - 60, y - 28 + (x < 0 ? -4 : 18)); g.strokeStyle = deep; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 60, y - 28 + (x < 0 ? -4 : 18)); g.lineTo(x + 60, y - 28 + (x < 0 ? 18 : -4)); g.stroke(); }); }
    else {
      g.lineWidth = 15; g.strokeStyle = EDGE; g.beginPath(); g.moveTo(-26, -46); g.quadraticCurveTo(-2, -58, 24, -50); g.stroke(); g.lineWidth = 7; g.strokeStyle = n === 1 ? '#4a4460' : c.trim[1]; g.stroke();
      const star = (x, y, R, r, t) => { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2 + t, q = i % 2 ? r : R; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); return p; };
      for (const [x, y, t] of [[-62, -42, -.08], [58, -46, .1]]) { const O = n === 1 ? oval(x, y, 49, 45) : star(x, y, 72, 43, t), I = n === 1 ? oval(x, y, 38, 34) : star(x, y, 49, 29, t); form(g, O, n === 1 ? ramp(g, x - 40, y - 40, x + 40, y + 40, '#8a80a8', '#3a3250', '#1c1629') : ramp(g, x - 50, y - 60, x + 40, y + 60, ...c.trim), { dark: 6, light: 3 }); edge(g, I, 7); g.fillStyle = n === 3 ? ramp(g, x, y - 40, x, y + 40, '#d8fcff', '#2fd0ff', '#0a5cc0') : ramp(g, x, y - 40, x, y + 40, '#7a3cf0', '#2a1050', '#ff3d9a'); g.fill(I); inside(g, I, () => { poly(g, '#ffffffc0', x - 34, y + 14, x + 6, y - 44, x + 20, y - 44, x - 22, y + 20); poly(g, '#ffffff80', x - 10, y + 24, x + 30, y - 34, x + 36, y - 30, x - 2, y + 30); }); }
    }
  }
  // the guitar, its neck to the right from 0, 0
  const AXE = ['M14 -26L-24 -34C-14 -60 -30 -78 -54 -72C-78 -66 -92 -54 -118 -64C-154 -76 -178 -44 -176 0C-178 46 -150 76 -116 64C-90 54 -72 62 -48 70C-18 78 2 58 -20 32L14 26Z', 'M20 -26L-52 -34 -190 -116 -214 -76 -126 0 -214 76 -190 116 -52 34 20 26Z', 'M30 -26L-26 -42 6 -112 -94 -52 -108 -126 -164 -44 -248 -56 -184 12 -228 100 -134 56 -92 122 -58 46 24 82 2 28 30 26Z'];
  function axe(g, n, k, own) {
    const c = own || PIC[n], O = P(AXE[n < 2 ? 0 : n - 1]); g.save(); g.scale(k, k);
    form(g, P('M0 -14H232V14H0Z'), ramp(g, 0, -14, 0, 14, '#e8b070', '#a8683a', '#5a3010'), { dark: 5, light: 0 }); g.fillStyle = '#fff6d8'; for (let i = 0; i < 9; i++) g.fillRect(34 + i * 21, -13, 4, 26); for (const i of [2, 4, 6]) blob(g, 47 + i * 21, 0, 4.5, 4.5, '#ffffff');
    form(g, P('M228 -16L252 -34 304 -44 290 -4 298 22 228 16Z'), n > 1 ? ramp(g, 230, -40, 290, 20, ...c.axe) : ramp(g, 230, -40, 290, 20, '#5a4a4a', '#2a1a1a', '#120808'), { dark: 6 }); for (let i = 0; i < 3; i++) { blob(g, 250 + i * 17, -42 - i * 3, 8, 9, EDGE); blob(g, 250 + i * 17, -43 - i * 3, 5, 6, c.trim[1]); }
    form(g, O, ramp(g, -120, -90, -60, 90, ...c.axe), { dark: 12, shade: c.axe[2] + 'c0', light: 5, on: () => { if (n < 2) { g.fillStyle = n ? '#3a2020' : '#ffffff'; g.fill(P('M-6 -22C-40 -44 -70 -28 -104 -18C-132 8 -96 46 -44 42C-14 36 -30 24 -6 22Z')); } else { g.save(); g.translate(-22, 0); g.scale(.62, .56); g.fillStyle = n === 3 ? '#0a5cc0' : '#7a0c4c'; g.fill(O); g.restore(); } poly(g, '#ffffff66', -170, -20, -90, -110, -66, -110, -160, 10); } });
    for (const x of [-34, -70]) { g.fillStyle = EDGE; g.fillRect(x - 9, -20, 18, 40); g.fillStyle = c.trim[1]; g.fillRect(x - 5, -16, 10, 32); } g.fillStyle = EDGE; g.fillRect(-116, -18, 14, 36); g.fillStyle = c.trim[0]; g.fillRect(-112, -14, 6, 28); g.strokeStyle = '#ffffffe0'; g.lineWidth = 2.2; for (const y of [-8, -2.6, 2.6, 8]) { g.beginPath(); g.moveTo(-108, y); g.lineTo(246, y); g.stroke(); } g.restore();
  }
  function stack(g, x, y, k, c) { at(g, x, y, 0, k, () => { form(g, P('M-62 -92Q0 -100 62 -92L64 92Q0 98 -64 92Z'), ramp(g, -60, -90, 60, 90, '#6a5c88', '#3a3054', '#1c1530'), { dark: 11, light: 5 }); for (const [Y, r] of [[-46, 30], [32, 44]]) { form(g, oval(0, Y, r, r), ramp(g, -r, Y - r, r, Y + r, c[0], c[1], c[2]), { dark: 6 }); blob(g, 0, Y, r * .74, r * .74, '#0f0a1c'); blob(g, 0, Y, r * .52, r * .52, '#352a50'); blob(g, 0, Y, r * .27, r * .27, c[1]); blob(g, -r * .1, Y - r * .1, r * .1, r * .1, '#fff'); } }); }
  function rocker(g, n, team, o = {}) {
    const c = (o.pic || PIC)[n], k = SKIN[team || 'you'], hide = (x, y, X, Y) => ramp(g, x, y, X, Y, ...c.coat);
    if (o.back) o.back(g, n, c); else if (n > 1) { stack(g, 92, 264, n === 3 ? 1.12 : .98, c.trim); stack(g, 412, 256, n === 3 ? 1.12 : .98, c.trim); }
    if (n) { zap(g, 70, 92, .7 + n * .12, .35); zap(g, 446, 104, .6 + n * .12, -.3); }
    // legs apart, one foot forward
    form(g, P('M196 344C164 356 140 384 128 430L176 446C186 420 204 402 236 392Z'), ramp(g, 140, 350, 220, 440, k[0], k[1], k[2]), { dark: 11, shade: k[3] + 'a0' }); form(g, P('M280 346C322 350 352 380 368 428L322 446C312 420 288 404 256 394Z'), ramp(g, 280, 350, 350, 440, k[0], k[1], k[2]), { dark: 11, shade: k[3] + 'a0' }); at(g, 144, 452, .2, 1.22, () => foot(g, k)); at(g, 356, 452, -.2, 1.22, () => foot(g, k));
    // jacket, open over a pale chest
    form(g, P('M176 262C196 232 306 232 326 262C340 300 336 350 312 382C282 398 222 398 192 382C168 350 162 300 176 262Z'), hide(190, 240, 320, 390), { dark: 16, shade: c.coat[3] + 'c0', on: () => { g.fillStyle = ramp(g, 0, 250, 0, 390, k[4], k[5], k[6]); g.fill(P('M222 240C232 290 234 340 226 400H282C274 340 272 290 282 240Z')); poly(g, c.coat[0] + 'a0', 176, 250, 214, 236, 208, 300, 186, 340); } });
    form(g, P('M186 366Q252 392 320 364L318 386Q252 412 190 388Z'), ramp(g, 0, 366, 0, 400, ...(n > 1 ? c.trim : ['#ffa8d6', '#ff3d9a', '#a81266'])), { dark: 5, ink: 9 }); blob(g, 253, 392, 15, 13, EDGE); blob(g, 253, 391, 10.5, 9, c.trim[1]);
    // shoulders with spikes
    for (const e of [-1, 1]) { if (!o.head) for (let i = 0; i < 2 + (n > 1); i++) at(g, 252 + e * (78 + i * 17), 254 + i * 9, e * (.5 + i * .38), 1, () => form(g, P('M-11 6L0 -42 11 6Z'), ramp(g, -10, -40, 10, 6, ...c.trim), { dark: 4, ink: 9, light: 3 })); form(g, oval(252 + e * 88, 278, 34, 27, e * .3), hide(252 + e * 88 - 30, 250, 252 + e * 88 + 30, 300), { dark: 8 }); }
    at(g, 250, 178, -.05, 1.02, () => (o.head || rockHead)(g, n, k, c));
    // guitar and arms
    at(g, 238, 348, -.36, [1.0, 1.04, .96, .98][n], () => axe(g, n, 1, o.pic && c)); 
    form(g, P('M334 262C376 262 404 280 398 312L372 322C362 304 344 300 326 302Z'), hide(330, 260, 400, 320), { dark: 8 }); at(g, 380, 296, 1.15, 1.25, () => fist(g, k));
    form(g, P('M148 262C118 282 108 326 136 356L170 346C158 322 164 304 180 292Z'), hide(120, 260, 180, 350), { dark: 9 }); form(g, P('M126 330L158 318 172 346 138 362Z'), ramp(g, 130, 320, 170, 360, ...c.trim), { dark: 5, ink: 9 }); at(g, 172, 366, 2.6, 1.3, () => fist(g, k)); poly(g, '#ffffff', 196, 372, 216, 380, 198, 392);
  }
  const back = (g, a, b, c) => { const q = g.createRadialGradient(200, 150, 10, 200, 150, 320); q.addColorStop(0, a); q.addColorStop(.5, b); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, 400, 300); };
  const note = (g, x, y, k, c, a) => at(g, x, y, a || 0, k, () => { const q = P('M-8 26C-8 42 -40 46 -42 28C-42 14 -20 10 -14 16V-40L34 -50V14C34 30 4 34 2 18C2 6 20 2 26 6V-26L-6 -20Z'); edge(g, q, 13); g.fillStyle = c; g.fill(q); });
  const VOLT = [[1, '#a020f0'], [.89, '#ff3d9a'], [.76, '#ffd23a'], [.5, '#ffffff']], EMBLEM = {
    party: g => { for (const [a, r, R, w] of [[-2.9, 92, 124, 9], [-2.3, 94, 126, 8], [-.84, 94, 126, 8], [-.24, 92, 124, 9], [.35, 94, 122, 8], [2.8, 94, 122, 8]]) at(g, 130, 130, 0, 1, () => shard(g, a, r, R, w, '#ffffff')); stack(g, 130, 136, 1.12, PIC[2].hair[0]); note(g, 44, 70, .82, '#ffe14a', -.2); note(g, 218, 74, .82, '#4fe4ff', .2); },
    solo: g => { flare(g, 118, 142, 122, VOLT); at(g, 122, 146, -.75, .5, () => axe(g, 2, 1)); zap(g, 62, 58, .56, .3); zap(g, 208, 196, .54, -.2); }
  };
  const ART = {
    portrait: (g, n, team) => finish(g, 260, darker(PIC[n].coat[2]), q => at(q, 130, n ? 164 : 156, 0, n === 3 ? .74 : .8, () => { form(q, P('M-104 130C-110 84 -76 60 0 60C76 60 112 84 106 130Z'), ramp(q, -80, 60, 90, 130, ...PIC[n].coat), { dark: 8 }); at(q, 0, 14, -.05, n === 3 ? .88 : .94, () => rockHead(q, n, SKIN[team || 'you'])); })),
    whole: (g, n, team) => finish(g, 700, darker(PIC[n].coat[2]), q => { q.scale(1.13, 1.13); q.translate(58, 98); rocker(q, n, team); }),
    party: g => { back(g, '#ffd8f4', '#d83ac8', '#4a1488'); rays(g, 200, 130, 14, '#ffffff30', .1); ground(g, 246, '#8edb3e', '#58b02c', '#3a8a22'); stack(g, 200, 150, 1.16, PIC[2].trim); ant(g, 74, 184, 1, -.35); ant(g, 330, 184, 1, .35); note(g, 96, 66, .8, '#ffe14a', -.2); note(g, 306, 62, .8, '#4fe4ff', .2); },
    solo: g => { back(g, '#fff3a0', '#ff4aa2', '#3a0f78'); rays(g, 200, 140, 14, '#ffffff38', .1); at(g, 196, 172, -.5, .78, () => axe(g, 2, 1)); zap(g, 74, 92, .8, .3); zap(g, 330, 200, .8, -.2); ant(g, 60, 232, .7, -.6, { out: 1 }); ant(g, 306, 60, .7, .6, { out: 1 }); }
  };
  H.add('rocky', { parts, art: ART, emblem: EMBLEM }); H.rocker = rocker; H.rockyParts = parts; H.BLUE = SKIN;
  H.PIVOT.guitar = [0, .4, .5]; H.PIVOT.hand = [-.4, .42, .06];
})();
