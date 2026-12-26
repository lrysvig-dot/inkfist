/* The heroes: HeroArt.parts(type, look, team) is the sculpted model in moving pieces (like FrogArt.parts, plus a sword and
   a shield arm around HeroArt.PIVOT), HeroArt.portrait / whole / icon are the drawn pictures. look() turns a level into one
   of four looks: new, level 3, level 10, level 20. */
(function () {
  'use strict';
  const T = window.THREE, { egg, limb, blend, skin, put, mark, once, wear, slice, torso, skull, eyes, capShape, LO, HI } = window.FrogArt.tools;
  const PIVOT = Object.assign({ sword: [-.42, .42, .08], shield: [.42, .4, .12] }, window.FrogArt.PIVOT), look = level => level >= 20 ? 3 : level >= 10 ? 2 : level >= 3 ? 1 : 0;
  const box = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(1, 14, 10), up = new T.Vector3(0, 1, 0);

  // ---------- Sir Croaks, the knight ----------
  const STEEL = [{ iron: 0x9fb0c0, rim: 0x3a4653, trim: 0x74869a, cloth: 0x2f6fd8, blade: 0xe6eef6 }, { iron: 0xaebfd2, rim: 0x2c3850, trim: 0xffc12e, cloth: 0x2f6fd8, blade: 0xf2f7fb },
    { iron: 0x8fa9d6, rim: 0x1f2c5c, trim: 0xffb81f, cloth: 0x2459d6, blade: 0xffffff }, { iron: 0xffcf3f, rim: 0x7a4a06, trim: 0xffffff, cloth: 0xd8232f, blade: 0xa8f4ff }];
  // a flat shape pushed out into a plate with a thickness, its face towards +z
  const plate = (pts, deep) => { const h = new T.Shape(pts.map(q => new T.Vector2(...q))); return new T.ExtrudeGeometry(h, { depth: deep, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 1 }); };
  const heater = k => { const p = []; for (const e of [1, -1]) { const side = [[0, .4], [.34, .43], [.38, .1], [.27, -.22], [0, -.46]].map(([x, y]) => [x * k * e, y * k]); p.push(...(e > 0 ? side : side.reverse().slice(1, -1))); } return p; };
  // `o` is a costume (see skins.js): its colours, and its own helmet, weapon and shield instead of the knight's
  function croaks(n, team, o = {}) {
    const base = window.FrogArt.parts([0, 0, 0], team === 'bot' ? 'orange' : team), { body, head } = base, c = (o.look || STEEL)[n], sword = new T.Group(), shield = new T.Group();
    const [chest, , legL, armL, fistL, , legR, armR, fistR] = body.children.slice(), skinOf = legL.material.color.getHex(), hand = fistL.material.color.getHex();
    for (const m of [armL, fistL, armR, fistR]) body.remove(m);
    const paint = (m, col) => { m.material = new T.MeshBasicMaterial({ color: col }); }; paint(chest, c.iron); if (n > 1) for (const m of [legL, legR]) paint(m, c.iron);
    // breastplate edge, belt and shoulders
    put(body, once('k-belt', () => skin((x, y, z) => Math.max(torso(x, y, z) - .045, Math.abs(y - .2) - .055), [-.6, 0, -.8], [.6, .4, .5], .06)), n ? c.trim : 0x6b3a1c);
    for (const e of [-1, 1]) { put(body, ball, c.iron, { s: [n > 1 ? .24 : .19, n > 1 ? .19 : .15, n > 1 ? .25 : .2], p: [e * .46, .44, -.02] }); if (n) put(body, ball, c.trim, { s: [.075, .06, .075], p: [e * .54, .56, .0], flat: true }); }
    // cape, longer with every look
    const long = [.0, .16, .3, .42][n]; put(body, once('k-cape' + n, () => skin(blend(.3, limb([-.2, .46, -.42], [-.3 - long * .4, .16, -.62 - long], .14, .15), limb([.2, .46, -.42], [.3 + long * .4, .16, -.62 - long], .14, .15), limb([0, .46, -.44], [0, .14, -.66 - long], .15, .16)), [-.7, -.08, -1.3], [.7, .68, -.2], .07)), c.cloth);
    // ---- helmet: open at the front so his eyes show, a strip down to the nose, holes, plume
    const lids = base.lids; if (o.wear) o.wear(head, n, c, lids, body); else {
    wear(head, 'k-helm', .075, capShape, c.iron, c.rim);
    put(head, once('k-nose', () => slice(skin((x, y, z) => skull(x, y, z) - .1, LO, HI, .07), (x, y, z) => Math.max(Math.abs(x) - .075 + Math.max(0, z - .35) * .12, z - .56, .34 - y, .1 - z))[0]), c.trim, { flat: true });
    put(head, once('k-band', () => slice(skin((x, y, z) => skull(x, y, z) - .11, LO, HI, .07), (x, y, z) => Math.max(Math.abs((y - .5) * .5 + (z + .02) * .87) - .06, eyes(x, y, z), .2 - y))[0]), c.trim, { flat: true });
    for (const e of [-1, 1]) mark(head, skull, [e * .3, 1.3, -.28], [0, -1, 0], .05, .05, n ? c.trim : 0xe9eff5, .11);
    for (const L of lids) paint(L.children[0], n === 2 ? c.trim : c.iron);
    if (n < 1) put(head, ball, c.trim, { s: [.09, .1, .09], p: [0, .86, -.16] });
    else {                                                         // plume: up, back and down, fuller each time
      const k = [0, .85, 1.08, 1.25][n]; put(head, once('k-stem', () => new T.CylinderGeometry(.075, .1, .16, 14)), c.trim, { p: [0, .86, -.14] });
      put(head, once('k-plume', () => skin(blend(.12, limb([0, 0, 0], [0, .2, -.1], .07, .13), limb([0, .2, -.1], [0, .22, -.36], .13, .16), limb([0, .22, -.36], [0, -.06, -.62], .16, .06)), [-.24, -.2, -.76], [.24, .46, .14], .06)), n === 3 ? 0xffffff : c.cloth, { p: [0, .9, -.12], s: [k, k, k] });
    }
    if (n === 3) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const f = put(head, ball, 0xffffff, { s: [.07, .24 - i * .035, .1], p: [e * (.6 + i * .03), .72 - i * .13, -.16 - i * .12] }); f.rotation.set(-.6 - i * .3, 0, -e * (.45 + i * .25)); }
    }
    // ---- sword arm: hand out to the side, blade up and a little forward
    const long2 = [.86, 1, 1.14, 1.28][n], wide = [.075, .085, .1, .12][n], grip = new T.Group(); grip.position.set(-.2, -.06, .24); grip.rotation.set(-.32, 0, .42); sword.add(grip);
    put(sword, once('k-armS', () => skin(limb([0, 0, 0], [-.18, -.08, .2], .12, .1), [-.36, -.24, -.16], [.16, .16, .36], .055)), n > 1 ? c.iron : skinOf); put(sword, ball, hand, { s: [.135, .125, .135], p: [-.2, -.06, .24] });
    if (o.blade) o.blade(grip, n, c, long2); else {
    put(grip, box, 0x6b3a1c, { s: [.075, .34, .075], p: [0, -.02, 0] }); put(grip, ball, c.trim, { s: [.075, .075, .075], p: [0, -.22, 0] }); put(grip, box, c.trim, { s: [.42, .085, .12], p: [0, .16, 0] });
    put(grip, once('k-blade' + n, () => plate([[-wide, 0], [wide, 0], [wide, long2 - .17], [0, long2], [-wide, long2 - .17]], .04).translate(0, .2, -.02)), c.blade, { edge: n === 3 ? 0x0a6fa0 : 0x5a6a7c });
    put(grip, box, n === 3 ? 0xffffff : 0xaab9c8, { s: [.035, long2 - .26, .1], p: [0, .2 + (long2 - .2) / 2, 0], flat: true });
    }
    // ---- shield arm
    const k = [.72, .88, 1, 1.1][n], face = new T.Group(); face.position.set(.12, .0, .3); face.rotation.set(-.42, .3, 0); shield.add(face);
    put(shield, once('k-armH', () => skin(limb([0, 0, 0], [.1, -.06, .24], .12, .1), [-.16, -.22, -.16], [.28, .16, .4], .055)), n > 1 ? c.iron : skinOf);
    if (o.guard) { o.guard(face, n, c, k); return { body, head, jaw: base.jaw, lids, sword, shield }; }
    if (n) { put(face, once('k-rim' + n, () => plate(heater(k), .05)), c.trim); put(face, once('k-face' + n, () => plate(heater(k * .82), .02).translate(0, .01 * k, .075)), c.cloth, { flat: true }); }
    else { const wheel = r => new T.CylinderGeometry(r, r, .08, 26).rotateX(Math.PI / 2); put(face, once('k-wood0', () => wheel(.36)), c.trim, { p: [0, 0, .02] }); put(face, once('k-wood1', () => wheel(.29)), 0xb07a42, { p: [0, 0, .045], flat: true }); put(face, ball, c.iron, { s: [.11, .11, .09], p: [0, 0, .1] }); }
    if (n) {                                                       // a crown on the shield
      const q = k * .5; put(face, once('k-crown', () => new T.ShapeGeometry(new T.Shape([[-.36, -.2], [.36, -.2], [.42, .26], [.18, .02], [0, .36], [-.18, .02], [-.42, .26]].map(v => new T.Vector2(...v))))), n === 3 ? 0xffe27a : 0xffffff, { p: [0, .05 * k, .125], s: [q * .95, q * .95, 1], flat: true });
    }
    return { body, head, jaw: base.jaw, lids, sword, shield };
  }
  const MODELS = { croaks };

  // ---------- drawn pictures, in the style of the upgrade menu ----------
  const { INK, P, at, cel, oval, dot, boom, spark, rays, speed, ground, puff, rubble, bolt, ant, side, front, sheet } = window.UpgradeArt.tools;
  const DRAWN = [{ iron: ['#a9b9c8', '#66788b', '#fff'], trim: ['#8496a8', '#4a5866'], cloth: ['#3f82ea', '#1d4aa6'] }, { iron: ['#c9d6e3', '#7b8fa5', '#fff'], trim: ['#ffc631', '#c4780a'], cloth: ['#3f82ea', '#1d4aa6'] },
    { iron: ['#a9c0ea', '#5b76ad', '#fff'], trim: ['#ffc631', '#c4780a'], cloth: ['#2f66e4', '#173c94'] }, { iron: ['#ffd43f', '#d18a0c', '#fff6b8'], trim: ['#ffffff', '#c3ced8'], cloth: ['#ef3a3a', '#9c1220'] }];
  const crown = (g, k, c) => { g.save(); g.scale(k, k); g.fillStyle = c; g.fill(P('M-20 12L-24 -14 -10 -2 0 -20 10 -2 24 -14 20 12Z')); g.restore(); };
  function shield(g, n, k) {
    const c = DRAWN[n]; g.save(); g.scale(k, k);
    if (!n) { cel(g, oval(0, 0, 46, 46), c.iron[0], c.iron[1], '#fff', { dash: [40, 400] }); cel(g, oval(0, 0, 33, 33), '#c98a4a', '#8a5426', null, { ink: 5 }); cel(g, oval(0, 0, 13, 13), c.iron[0], c.iron[1], null, { ink: 6 }); }
    else { cel(g, P('M0 -50Q28 -40 48 -46C52 4 34 40 0 60C-34 40 -52 4 -48 -46Q-28 -40 0 -50Z'), c.trim[0], c.trim[1], '#fff', { dash: [36, 400] }); cel(g, P('M0 -36Q20 -29 35 -32C37 4 24 30 0 44C-24 30 -37 4 -35 -32Q-20 -29 0 -36Z'), c.cloth[0], c.cloth[1], null, { ink: 5 }); g.translate(0, -2); crown(g, .95, n === 3 ? '#ffe27a' : '#fff'); }
    g.restore();
  }
  function sword(g, n, k) {                                        // hilt at 0, 0, pointing up
    const c = DRAWN[n], blade = n === 3 ? ['#9df4ff', '#2fa6cf', '#fff'] : ['#f2f7fb', '#9fb2c6', '#fff']; g.save(); g.scale(k, k);
    cel(g, P('M-7 0H7V32H-7Z'), '#8a5426', '#5c3314', null, { ink: 8 }); cel(g, oval(0, 38, 10, 10), c.trim[0], c.trim[1], null, { ink: 8 }); cel(g, P('M-13 0V-104L0 -128 13 -104V0Z'), ...blade, { dash: [70, 400], off: -8 }); g.fillStyle = blade[1]; g.fill(P('M-2.500 -8V-96L0 -104 2.500 -96V-8Z')); cel(g, P('M-34 -9Q0 -2 34 -9L36 5Q0 11 -36 5Z'), c.trim[0], c.trim[1], '#fff', { dash: [24, 400], ink: 8 }); g.restore();
  }
  const CROAKS = {
    portrait: (g, n, team) => finish(g, 260, darker(PIC[n].cloth[3]), q => at(q, 128, 148, 0, 1, () => { const g = q; const c = PIC[n]; form(g, P('M-104 130C-110 84 -76 60 0 60C76 60 112 84 106 130Z'), ramp(g, -80, 60, 90, 130, c.iron[0], c.iron[1], c.iron[2], c.iron[3]), { dark: 8 }); g.scale(.8, .8); at(g, 0, 2, -.05, 1, () => knightHead(g, n, SKIN[team || 'you'])); })),
    whole: (g, n, team) => finish(g, 700, darker(PIC[n].cloth[3]), q => { q.scale(1.23, 1.23); q.translate(24, 42); knight(q, n, team); }),
    bash: g => { const q = g.createRadialGradient(150, 150, 10, 150, 150, 330); q.addColorStop(0, '#b8ecff'); q.addColorStop(.55, '#2f86e0'); q.addColorStop(1, '#143a86'); g.fillStyle = q; g.fillRect(0, 0, 400, 300); rays(g, 200, 150, 12, '#ffffff30', .2); ground(g, 246, '#8edb3e', '#58b02c', '#3a8a22');
      g.save(); g.strokeStyle = '#ffffffd0'; g.lineCap = 'round'; for (const [r, w] of [[92, 15], [122, 10], [148, 6]]) { g.lineWidth = w; g.beginPath(); g.arc(196, 154, r, -.75, .75); g.stroke(); } g.restore();
      at(g, 92, 168, -.06, .98, () => side(g, { open: 0, helmet: DRAWN[1].iron[0], coat: DRAWN[1].iron[0], under: () => sideHelm(g, 1) })); at(g, 206, 160, -.06, 1, () => { g.scale(.86, 1); shield(g, 1, 1.7); }); ant(g, 330, 92, .92, -.7, { out: 1 }); ant(g, 352, 210, .86, .5, { out: 1 }); boom(g, 276, 150, 28, '#ffb020', '#fff27a'); },
    charge: g => { const q = g.createRadialGradient(270, 130, 10, 270, 130, 330); q.addColorStop(0, '#fff3a0'); q.addColorStop(.5, '#ffa21f'); q.addColorStop(1, '#a3301a'); g.fillStyle = q; g.fillRect(0, 0, 400, 300); rays(g, 290, 130, 14, '#ffffff38', .1); ground(g, 248, '#d9a05c', '#a9713a', '#7a4c22'); speed(g, [[4, 66, 74, 0], [0, 132, 46, 0, .8], [10, 206, 50, 0], [44, 30, 60, 0, .7]], '#fff', 9);
      ant(g, 344, 74, .85, -.9, { out: 1 }); ant(g, 356, 226, .8, .7, { out: 1 }); cel(g, P('M92 150C50 130 26 160 -14 146C8 176 0 196 -20 214C30 226 70 214 112 214Z'), ...DRAWN[2].cloth, null);
      at(g, 132, 160, .06, .98, () => side(g, { open: .5, helmet: DRAWN[2].iron[0], coat: DRAWN[2].iron[0], under: () => sideHelm(g, 2) })); at(g, 206, 212, 1.42, 1, () => sword(g, 2, 1.25)); cel(g, oval(206, 214, 19, 17), '#b9ee58', '#86cf38', null, { ink: 9 }); puff(g, 40, 262, .8); puff(g, 108, 272, .6); boom(g, 352, 176, 26, '#ff5a1f', '#fff27a'); }
  };
  /* Ability buttons, as in Battles 2: one bold thing at an angle, filling the tile (the tile itself is CSS). Every surface is cut
     into sharp planes of light and shade, the outline is a dark tint and not black, and movement is jagged white shards. */
  // colours of the four looks: light to dark
  const PIC = [{ iron: ['#c3ccd6', '#8b98a7', '#657384', '#3f4b5b'], trim: ['#dfe6ed', '#aab6c2', '#8693a1', '#677483', '#4b5768', '#2f394a'], cloth: ['#d99a58', '#b87636', '#96581f', '#5a3010'] },
    { iron: ['#e3ebf4', '#a9b9cd', '#71849f', '#44546f'], trim: ['#fff6b0', '#ffd23e', '#ffac14', '#ef8d0c', '#b8560a', '#6d2a06'], cloth: ['#6cc4ff', '#2f7df2', '#2358d8', '#152a86'] },
    { iron: ['#dbe8ff', '#93aede', '#5f7dba', '#364f8c'], trim: ['#fff6b0', '#ffd23e', '#ffac14', '#ef8d0c', '#b8560a', '#6d2a06'], cloth: ['#6cc4ff', '#2f7df2', '#2358d8', '#152a86'] },
    { iron: ['#fffbd0', '#ffd83e', '#f7a514', '#b8600a'], trim: ['#ffffff', '#eef4fb', '#c9d6e6', '#a3b4ca', '#71839e', '#47546e'], cloth: ['#ff8a70', '#f03a3a', '#c41c30', '#75102a'] }];
  const SKIN = { you: ['#8eea4a', '#4ccb3c', '#249a3c', '#14693a', '#e6ff8c', '#bdec52', '#86c93a'], bot: ['#ffc45a', '#f7913a', '#cf5a20', '#8c3214', '#fff0b4', '#ffd98a', '#eba956'] };
  const EDGE = '#1d1038', ramp = (g, x, y, X, Y, ...c) => { const q = g.createLinearGradient(x, y, X, Y); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); q.last = c[c.length - 1]; return q; };
  let thin = 1;                                                    // how heavy outlines are: icons are bold, the hero's inner lines are fine
  const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const inside = (g, path, f) => { g.save(); g.clip(path); f(); g.restore(); }, edge = (g, path, w, c) => { g.lineJoin = 'round'; g.lineWidth = w * thin; g.strokeStyle = c || EDGE; g.stroke(path); };
  const darker = c => '#' + [1, 3, 5].map((i, n) => Math.round(parseInt(c.slice(i, i + 2), 16) * .42 + [8, 6, 16][n]).toString(16).padStart(2, '0')).join('');
  const shard = (g, a, r, R, w, c) => { const x = Math.cos(a), y = Math.sin(a), m = r + (R - r) * .32; poly(g, c, x * r, y * r, x * m - y * w, y * m + x * w, x * R, y * R, x * m + y * w, y * m - x * w); };
  // a jagged burst: spikes of uneven length, in layers
  const LONG = [1, .62, .88, .55, 1.08, .7, .92, .58, 1.02, .66, .84, .6, .96];
  const flare = (g, x, y, r, layers) => { for (const [k, c] of layers) { g.fillStyle = c; g.beginPath(); LONG.forEach((l, i) => { const a = i / LONG.length * Math.PI * 2 - .4, b = a + Math.PI / LONG.length; g.lineTo(x + Math.cos(a) * r * k * l, y + Math.sin(a) * r * k * l); g.lineTo(x + Math.cos(b) * r * k * .6, y + Math.sin(b) * r * k * .6); }); g.closePath(); g.fill(); } };
  function bigShield(g, c = PIC[2]) {
    const O = P('M0 -94Q40 -76 86 -84C94 -10 66 60 0 102C-66 60 -94 -10 -86 -84Q-40 -76 0 -94Z'), I = P('M0 -68Q29 -55 62 -60.500C67 -7 47 43 0 74C-47 43 -67 -7 -62 -60.500Q-29 -55 0 -68Z');
    // its thickness, seen from the side
    g.save(); g.translate(13, 7); edge(g, O, 17); g.fillStyle = ramp(g, 0, -90, 0, 100, c.trim[4], c.trim[5]); g.fill(O); g.restore(); edge(g, O, 17);
    inside(g, O, () => { poly(g, ramp(g, -80, -90, 0, -60, c.trim[0], c.trim[1]), 0, 0, -110, -107, 0, -120); poly(g, ramp(g, 0, -90, 90, -70, c.trim[1], c.trim[2]), 0, 0, 0, -120, 110, -107); poly(g, ramp(g, -90, -60, 0, 100, c.trim[1], c.trim[2], c.trim[3]), 0, 0, -110, -107, -130, 120, 0, 120); poly(g, ramp(g, 90, -70, 0, 100, c.trim[3], c.trim[4], c.trim[4]), 0, 0, 110, -107, 130, 120, 0, 120);
      g.save(); g.translate(3, 3.500); edge(g, O, 5, '#fffbd8'); g.restore(); });
    edge(g, I, 8);
    inside(g, I, () => { g.fillStyle = ramp(g, -50, -60, 0, 80, c.cloth[0], c.cloth[1], c.cloth[1]); g.fillRect(-80, -80, 80, 170); g.fillStyle = ramp(g, 20, -60, 20, 80, c.cloth[2], c.cloth[2], c.cloth[3]); g.fillRect(0, -80, 80, 170); poly(g, '#ffffff4d', -70, -12, 8, -90, 30, -90, -70, 14); poly(g, '#ffffff38', -70, 24, 42, -90, 50, -90, -70, 34); g.save(); g.translate(-4, 6); edge(g, I, 7, '#0000004d'); g.restore(); });
    for (const [x, y] of [[-73, -72], [73, -72], [0, 87], [-68, 3], [68, 3]]) { g.fillStyle = c.trim[5]; g.beginPath(); g.arc(x + 1, y + 1.500, 6, 0, 7); g.fill(); g.fillStyle = c.trim[0]; g.beginPath(); g.arc(x, y, 4.300, 0, 7); g.fill(); }
    const C = P('M-36 30L-45 -22 -20 -3 0 -36 20 -3 45 -22 36 30Q0 38 -36 30Z'); g.save(); g.translate(3, 6); edge(g, C, 9, c.cloth[3]); g.fillStyle = c.cloth[3]; g.fill(C); g.restore(); edge(g, C, 9);
    inside(g, C, () => { g.fillStyle = ramp(g, 0, -36, 0, 34, '#ffffff', '#ffe99a', c.trim[2]); g.fillRect(-50, -40, 100, 80); poly(g, '#e8890c8c', 0, -40, 20, -3, 45, -26, 50, 40, 0, 40); poly(g, '#b85a0670', -50, 17, 50, 17, 50, 40, -50, 40); });
    for (const [x, y] of [[-45, -25], [0, -40], [45, -25]]) { g.fillStyle = EDGE; g.beginPath(); g.arc(x, y, 9.500, 0, 7); g.fill(); g.fillStyle = c.trim[1]; g.beginPath(); g.arc(x, y, 5.800, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 1.500, y - 2, 2.300, 0, 7); g.fill(); }
  }
  function bigSword(g, c = PIC[2]) {                                          // hilt at 0, 0, pointing up, wider towards the tip
    const B = P('M-20 2L-29 -112 0 -160 29 -112 20 2Z'), H = P('M-58 -22L-40 -30Q-20 -16 0 -20Q20 -16 40 -30L58 -22Q52 8 22 8L0 20L-22 8Q-52 8 -58 -22Z'), G = P('M-10 10H10L12 58H-12Z'), K = P('M-17 56H17L22 74 0 92 -22 74Z');
    for (const q of [B, H, G, K]) edge(g, q, 16);
    inside(g, G, () => { g.fillStyle = ramp(g, -12, 0, 12, 0, c.cloth[0], c.cloth[2], c.cloth[3]); g.fillRect(-14, 0, 28, 64); for (let y = 8; y < 64; y += 13) poly(g, c.cloth[3], -14, y + 7, 14, y - 3, 14, y + 1.500, -14, y + 11.500); });
    inside(g, K, () => { poly(g, ramp(g, -20, 56, 0, 90, c.trim[0], c.trim[2]), -30, 50, 0, 50, 0, 100, -30, 100); poly(g, ramp(g, 20, 56, 0, 90, c.trim[3], c.trim[4]), 0, 50, 30, 50, 30, 100, 0, 100); poly(g, '#fffbd8', -17, 57, 17, 57, 13, 63, -14, 63); });
    inside(g, B, () => { poly(g, ramp(g, -20, -150, -20, 0, '#ffffff', '#e4f3ff', '#a9cdf2'), -40, 10, -40, -170, 0, -170, 0, 10); poly(g, ramp(g, 20, -150, 20, 0, '#a8d0f4', '#6d98d6', '#3f61ae'), 0, 10, 0, -170, 40, -170, 40, 10);
      poly(g, ramp(g, 0, -130, 0, 0, '#5f8fd0', '#33529c'), -7, 4, -8, -104, 0, -122, 8, -104, 7, 4); poly(g, '#d6ecff', 1.500, 4, 1.500, -112, 8, -104, 7, 4);
      poly(g, '#ffffffd9', 8, -78, 40, -118, 40, -94, 8, -54); poly(g, '#ffffffa6', 8, -44, 40, -84, 40, -76, 8, -36); poly(g, '#7fb0e680', -40, -30, -8, -62, -8, -44, -40, -12); poly(g, '#ffffff', -29, -112, 0, -160, 0, -146, -21, -110, -13, 2, -20, 2); });
    inside(g, H, () => { poly(g, ramp(g, 0, -30, 0, 16, c.trim[0], c.trim[1], c.trim[3]), -70, -40, 0, -40, 0, 30, -70, 30); poly(g, ramp(g, 0, -30, 0, 16, c.trim[1], c.trim[3], c.trim[4]), 0, -40, 70, -40, 70, 30, 0, 30); poly(g, '#00000038', -70, 2, 70, 2, 70, 30, -70, 30); g.save(); g.translate(0, 3); edge(g, H, 4, '#fffbd8b0'); g.restore(); });
    const J = P('M0 -26L16 -7 0 14 -16 -7Z'); edge(g, J, 9); inside(g, J, () => { poly(g, '#ffb0a8', -20, -7, 0, -30, 0, -7); poly(g, '#ff4a3c', 0, -30, 20, -7, 0, -7); poly(g, '#e0202c', -20, -7, 0, -7, 0, 20); poly(g, '#8f0d22', 20, -7, 0, -7, 0, 20); });
  }
  const FIRE = [[1, '#ff6a12'], [.89, '#ffa51a'], [.78, '#fff02e'], [.5, '#ffffff']];
  // flames streaming back from 0, 0 down to y = 0 + length, in layers
  const WAKE = [[-62, 60], [-40, 96], [-24, 78], [-10, 126], [8, 92], [22, 118], [38, 74], [60, 92]];
  const wake = g => { for (const [k, c] of [[1.12, '#ff6a12'], [1, '#ffa51a'], [.86, '#fff02e'], [.5, '#ffffff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(-34 * k, -26); WAKE.forEach(([x, y], i) => { g.lineTo(x * k * 1.05, y * (.3 + .7 * k)); const n = WAKE[i + 1]; if (n) g.lineTo((x + n[0]) / 2 * k, Math.min(y, n[1]) * (.3 + .7 * k) * .6); }); g.lineTo(34 * k, -26); g.closePath(); g.fill(); } };
  const EMBLEM = { croaks: {
    bash: g => { at(g, 112, 130, 0, 1, () => { for (const [a, r, R, w] of [[-2.980, 60, 110, 9], [-2.660, 70, 112, 7], [2.960, 70, 106, 7], [2.660, 66, 116, 9], [-2.360, 80, 116, 6], [2.340, 80, 118, 6]]) shard(g, a, r, R, w, '#ffffff'); }); flare(g, 172, 112, 84, FIRE); at(g, 104, 132, .13, .9, () => { g.transform(.92, -.1, .05, 1.08, 0, 0); bigShield(g); }); },
    charge: g => at(g, 104, 156, Math.PI / 4, 1, () => { for (const [x, y, Y, w] of [[-50, -112, 40, 8], [-70, -58, 62, 6], [-88, -20, 66, 5], [50, -112, 40, 8], [70, -58, 62, 6], [88, -20, 66, 5]]) poly(g, '#ffffff', x, y, x + w, y + 34, x, Y, x - w, y + 34); wake(g); g.translate(0, -2); g.scale(1.22, 1.12); bigSword(g); })
  } };
  /* The hero in full: a knight in mid-lunge, shield first, on a 500 x 500 sheet. form() is one solid thing: outline, colour, then
     inside it whatever shade it is given, a darker crescent away from the light and a white edge towards it. */
  const nudged = (path, x, y) => { const q = new Path2D('M-900 -900H1400V1400H-900Z'); q.addPath(path, new DOMMatrix([1, 0, 0, 1, x, y])); return q; };
  const crescent = (g, path, x, y, c) => { g.save(); g.clip(path); g.clip(nudged(path, x, y), 'evenodd'); g.fillStyle = c; g.fill(path); g.restore(); };
  function form(g, path, fill, o = {}) {
    edge(g, path, o.ink || 13, thin < 1 && fill.last ? darker(fill.last) : 0); g.fillStyle = fill; g.fill(path); if (o.on) inside(g, path, o.on);
    if (o.dark !== 0) crescent(g, path, -(o.dark || 9), -(o.dark || 9), o.shade || '#1d103840'); if (o.light) crescent(g, path, o.light, o.light, '#ffffff8c');
  }
  const blob = (g, x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  function knightHead(g, n, k) {                                  // 0, 0 is the middle of the face
    const c = PIC[n], [hi, skin, dim, deep, pale, belly, bellyDim] = k;
    if (n) form(g, P('M-14 -118C-46 -176 -6 -222 56 -214C116 -206 146 -172 194 -186C190 -152 168 -134 142 -130C156 -118 150 -102 128 -94C96 -112 56 -112 18 -110Z'), ramp(g, 0, -210, 120, -90, ...(n === 3 ? ['#ffffff', '#e6eefa', '#b4c4e0'] : c.cloth.slice(0, 3))), { dark: 12, on: () => { g.fillStyle = n === 3 ? '#a9bbdc' : c.cloth[3]; for (const d of ['M-8 -128C10 -172 60 -178 120 -150C70 -158 34 -146 16 -118Z', 'M40 -120C80 -140 130 -138 168 -140C140 -126 100 -118 70 -108Z']) g.fill(P(d)); g.fillStyle = '#ffffff70'; g.fill(P('M-14 -150C-10 -192 30 -204 74 -196C36 -194 8 -178 -4 -142Z')); } });
    if (n === 3) for (const [x, e] of [[-108, 1], [104, -1]]) at(g, x, -56, 0, 1, () => { g.scale(-e, 1); for (const d of ['M-4 4C30 0 74 -34 84 -96C46 -84 8 -64 -14 -26Z', 'M0 18C34 14 66 -8 78 -48C44 -40 14 -26 -8 0Z']) form(g, P(d), ramp(g, 0, -90, 0, 20, '#ffffff', '#dbe6f6', '#9db0d0'), { dark: 6, light: 0 }); });
    // face and the paler mouth
    form(g, P('M-116 -10C-130 48 -84 88 -4 90C84 90 128 50 114 -14C110 -90 60 -112 0 -112C-60 -112 -110 -90 -116 -10Z'), ramp(g, -60, -90, 60, 90, hi, skin, dim), { dark: 14, shade: deep + '80', light: 0 });
    inside(g, P('M-116 -10C-130 48 -84 88 -4 90C84 90 128 50 114 -14C110 -90 60 -112 0 -112C-60 -112 -110 -90 -116 -10Z'), () => {
      g.fillStyle = ramp(g, 0, 0, 0, 92, pale, belly, bellyDim); g.fill(P('M-130 26C-104 2 -70 20 -26 10C20 20 84 0 122 14C124 66 70 98 -4 98C-84 98 -128 70 -130 26Z')); g.fillStyle = bellyDim; g.fill(P('M-120 58C-80 92 50 100 120 38C110 80 60 100 -4 100C-70 100 -112 84 -120 58Z')); });
    g.fillStyle = deep; for (const x of [-40, 10]) { g.beginPath(); g.ellipse(x, 27, 5.500, 4, x < -20 ? .4 : -.4, 0, 7); g.fill(); }
    // a wide, sure smile, higher on one side
    g.lineCap = 'round'; g.strokeStyle = bellyDim; g.lineWidth = 9; g.beginPath(); g.moveTo(-84, 48); g.quadraticCurveTo(-6, 84, 78, 38); g.stroke(); g.strokeStyle = darker(deep); g.lineWidth = 6.500; g.beginPath(); g.moveTo(-94, 34); g.quadraticCurveTo(-86, 40, -80, 42); g.quadraticCurveTo(-6, 76, 76, 28); g.quadraticCurveTo(84, 22, 86, 12); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(-24, 78); g.quadraticCurveTo(-6, 82, 12, 76); g.stroke();
    // eyes, looking where he is going
    for (const [x, y, a, b, f] of [[-60, -20, 45, 50, -15], [46, -24, 48, 53, -17]]) { const E = oval(x, y, a, b); edge(g, E, 9, deep); g.fillStyle = '#fffdf6'; g.fill(E); inside(g, E, () => { crescent(g, E, -8, -10, '#d9d3e6'); g.fillStyle = '#cfc6e0'; g.fillRect(x - 60, y - 60, 120, 34); blob(g, x + f, y + 9, 17, 22, '#5a2a10'); blob(g, x + f + 1, y + 14, 13, 15, '#a8622a'); blob(g, x + f, y + 9, 9.500, 13, '#1c0d10'); blob(g, x + f + 6, y + 1, 5.500, 7, '#fff'); }); }
    // cheek guards, dome, brow and nose guard
    const steel = (x, y, X, Y) => ramp(g, x, y, X, Y, c.iron[0], c.iron[1], c.iron[2], c.iron[3]);
    form(g, P('M92 -66L130 -68C138 -2 132 34 112 58L90 42C100 20 100 -6 92 -66Z'), steel(80, -40, 130, 70), { dark: 7 });
    form(g, P('M-130 -62L-104 -62C-112 -8 -112 12 -106 26L-122 34C-136 12 -138 -10 -130 -62Z'), steel(-130, -40, -96, 60), { dark: 5, ink: 11 });
    form(g, P('M-126 -36C-140 -98 -112 -146 -66 -147C-38 -147 -16 -134 2 -122C20 -136 44 -150 74 -148C118 -144 142 -98 128 -38Q54 -64 -14 -30Q-64 -60 -126 -46Z'), steel(-80, -150, 90, -10), { dark: 0, on: () => {
      poly(g, c.iron[2] + '90', -40, -100, 4, -124, 4, -20, -30, -30); poly(g, c.iron[2] + 'b0', 70, -150, 150, -150, 150, 0, 78, -20); poly(g, c.iron[3] + '90', 104, -150, 150, -150, 150, 0, 108, -20); poly(g, '#ffffffc0', -108, -60, -100, -106, -78, -134, -56, -136, -80, -104, -86, -58); poly(g, '#ffffff70', -74, -54, -64, -104, -40, -136, -28, -132, -50, -100, -60, -50); poly(g, '#ffffff80', 38, -54, 40, -108, 60, -136, 78, -138, 58, -104, 56, -54); } });
    form(g, P(n ? 'M-12 -134L18 -134 14 -96 2 -34 -28 -34 -16 -96Z' : 'M-10 -132H14L12 -100H-10Z'), ramp(g, -20, 0, 20, 0, c.trim[0], c.trim[1], c.trim[3]), { dark: 5, light: 0, ink: 10 });
    form(g, P('M-136 -76Q-72 -84 -14 -52Q62 -90 138 -80L137 -54Q76 -60 12 -28L4 -4Q-11 6 -24 -4L-36 -28Q-78 -56 -134 -51Z'), ramp(g, 0, -70, 0, 24, c.trim[0], c.trim[1], c.trim[2], c.trim[3]), { dark: 6, shade: c.trim[4] + '90', light: 3.500, ink: 11 });
    for (const [x, y] of [[-120, -64], [-74, -64], [78, -70], [121, -67]]) { blob(g, x + 1, y + 1.500, 6, 6, c.trim[5]); blob(g, x, y, 4.300, 4.300, c.trim[0]); }
  }
  // a webbed foot: three toes with round pads, seen from the front; and a hand closed round something
  const foot = (g, k) => {
    const toes = [[-50, 12], [-8, 26], [38, 14]], web = P('M-26 -24C-10 -34 16 -34 26 -22L42 12Q18 4 -6 26Q-24 6 -52 12Z'), all = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; for (const [x, y] of toes) { g.beginPath(); g.moveTo(x * .3, -12); g.lineTo(x, y); g.stroke(); } };
    const line = darker(k[3]); edge(g, web, 12, line); all(23, line); for (const [x, y] of toes) blob(g, x, y, 17.500, 15, line); g.fillStyle = ramp(g, 0, -20, 0, 20, k[1], k[2], k[3]); g.fill(web); all(18, ramp(g, 0, -30, 0, 26, k[0], k[1], k[2]));
    for (const [x, y] of toes) { blob(g, x, y, 14.500, 12, k[6]); blob(g, x - 1, y - 1.500, 12.500, 9.500, k[5]); blob(g, x - 4, y - 5, 5, 3, '#ffffffd0'); } blob(g, -10, -22, 9, 4, '#ffffffa0');
  };
  const fist = (g, k) => { form(g, oval(4, 0, 25, 25), ramp(g, 0, -26, 0, 26, k[0], k[1], k[2]), { dark: 7, shade: k[3] + '70' }); for (const [x, y] of [[-13, -15], [-17, 0], [-13, 15]]) { blob(g, x, y, 15, 11, darker(k[3])); blob(g, x, y, 12.500, 8.500, k[6]); blob(g, x, y - 1.500, 11.500, 6.500, k[5]); blob(g, x - 3, y - 4, 4.500, 2, '#ffffffd0'); } };
  /* Everything the hero is made of is drawn with fine lines in its own colour; then one bold outline goes round the whole of him and
     one white edge runs along the side the light comes from. */
  function finish(g, W, line, f) {
    const flat = (t, c) => sheet(W, W, q => { q.drawImage(t, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = c; q.fillRect(0, 0, W, W); }), t = sheet(W, W, q => { thin = .5; f(q); thin = 1; }), dark = flat(t, line), u = W / 700;
    const lit = sheet(W, W, q => { q.drawImage(flat(t, '#ffffff'), 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(t, 4.500 * u, 4 * u); });
    for (let i = 0; i < 20; i++) g.drawImage(dark, Math.cos(i * Math.PI / 10) * 6.500 * u, Math.sin(i * Math.PI / 10) * 6.500 * u); g.drawImage(t, 0, 0); g.drawImage(lit, 0, 0);
  }
  function knight(g, n, team, o = {}) {
    const c = (o.pic || PIC)[n], k = SKIN[team || 'you'], steel = (x, y, X, Y) => ramp(g, x, y, X, Y, c.iron[0], c.iron[1], c.iron[2], c.iron[3]), hide = (x, y, X, Y) => ramp(g, x, y, X, Y, '#b8743a', '#8a4e22', '#5a2e12');
    const seam = (d, w = 3) => { g.strokeStyle = darker(c.iron[3]) + 'b0'; g.lineWidth = w; g.lineCap = 'round'; g.stroke(P(d)); };
    // cape, thrown up behind him
    if (n) form(g, P('M250 246C300 206 344 232 392 206C430 186 462 204 494 172C492 214 512 246 492 284C500 312 484 340 456 362C446 342 430 344 424 366C402 350 384 362 374 386C330 366 284 326 264 288Z'), ramp(g, 260, 210, 470, 380, c.cloth[1], c.cloth[1], c.cloth[2], c.cloth[3]), { dark: 12, shade: c.cloth[3] + 'a0', on: () => { g.fillStyle = c.cloth[3]; for (const d of ['M282 262C350 276 400 306 424 372L380 392C366 340 332 296 282 262Z', 'M330 232C400 236 452 270 462 368L500 330C486 276 420 222 330 232Z']) g.fill(P(d)); g.fillStyle = c.cloth[0] + 'b0'; for (const d of ['M262 246C320 214 370 242 440 206C400 242 330 244 272 258Z', 'M452 206C470 204 484 196 492 182C488 206 474 218 450 222Z']) g.fill(P(d)); } });
    // sword arm, swung back
    at(g, 402, 214, .44, 1, () => { g.scale(1.2, 1.27); if (o.sword) o.sword(g, n, c); else bigSword(g, n === 3 ? Object.assign({}, c, { trim: PIC[1].trim }) : c); });
    form(g, P('M292 262C318 246 350 252 372 220L404 246C386 288 344 304 312 302Z'), ramp(g, 310, 240, 370, 300, k[0], k[1], k[2]), { dark: 9, shade: k[3] + '90' });
    form(g, P('M338 254C352 246 362 234 372 216L408 242C398 262 386 276 368 286Z'), n > 1 ? steel(340, 220, 400, 280) : hide(340, 220, 400, 280), { dark: 8, on: () => { g.fillStyle = '#ffffff40'; g.fill(P('M344 254C358 244 366 232 374 218L382 224C374 240 364 252 350 262Z')); } }); g.strokeStyle = '#2a1408a0'; g.lineWidth = 3; g.beginPath(); g.moveTo(352, 248); g.lineTo(382, 276); g.stroke();
    at(g, 399, 238, .44, 1.2, () => fist(g, k));
    // back leg, kicked out
    form(g, P('M284 352C312 334 356 330 388 342C412 350 430 366 438 382L410 406C392 394 366 392 340 398C318 402 296 400 286 392Z'), ramp(g, 310, 330, 380, 410, k[0], k[1], k[2]), { dark: 11, shade: k[3] + 'a0' });
    if (n) form(g, P('M368 334C396 340 424 354 440 378L408 408C396 398 378 392 358 392C352 372 356 350 368 334Z'), steel(370, 334, 420, 410), { dark: 9, on: () => { g.fillStyle = '#ffffff50'; g.fill(P('M370 338C396 344 416 354 430 370L420 378C406 362 386 354 366 352Z')); } }); at(g, 440, 408, -.95, 1.12, () => foot(g, k));
    // front leg, reaching
    form(g, P('M236 366C256 350 298 356 306 384C304 410 284 424 262 432C258 444 256 452 252 460L214 452C212 420 218 386 236 366Z'), ramp(g, 230, 360, 290, 450, k[0], k[1], k[2]), { dark: 11, shade: k[3] + 'a0' });
    if (n) form(g, P('M222 396C238 384 262 388 276 402C276 420 266 432 260 456L214 448C212 428 214 410 222 396Z'), steel(216, 390, 270, 456), { dark: 9, on: () => { g.fillStyle = '#ffffff50'; g.fill(P('M224 402C232 394 242 392 250 394L236 450L222 448Z')); } }); at(g, 232, 464, .12, 1.16, () => foot(g, k));
    // body, leaning into it
    if (n) form(g, P('M232 356L306 346C318 372 318 396 308 418L284 398 266 424 246 398 226 410C222 390 224 372 232 356Z'), ramp(g, 230, 350, 310, 420, c.cloth[1], c.cloth[1], c.cloth[2]), { dark: 9, shade: c.cloth[3] + 'c0', on: () => { g.fillStyle = c.cloth[3] + 'c0'; for (const d of ['M262 352L272 424 252 402Z', 'M292 350L312 416 286 400Z']) g.fill(P(d)); } });
    form(g, P('M196 262C214 232 304 226 322 258C334 296 326 336 306 362C280 376 240 378 222 368C200 338 188 300 196 262Z'), steel(210, 250, 310, 370), { dark: 16, shade: c.iron[3] + 'c0', on: () => { g.fillStyle = c.iron[2] + 'c0'; g.fill(P('M262 230L340 230 340 380 276 380C286 330 284 280 262 230Z')); g.fillStyle = '#ffffff58'; g.fill(P('M212 262C216 300 224 332 238 362L252 366C238 330 230 296 230 254Z')); seam('M264 236C286 280 288 330 276 372'); seam('M206 322C240 336 290 332 322 312'); } });
    // strap across the chest, belt with buckle and pouch
    form(g, P('M282 230L306 234C296 284 262 330 216 352L206 330C246 312 274 276 282 230Z'), hide(280, 230, 220, 350), { dark: 5, ink: 9 }); for (const [x, y] of [[287, 262], [268, 296], [240, 324]]) { blob(g, x, y, 3.800, 3.800, c.trim[5]); blob(g, x - .800, y - 1, 2.600, 2.600, c.trim[1]); }
    form(g, P('M214 344Q262 366 320 336L318 362Q264 388 224 370Z'), hide(220, 340, 310, 370), { dark: 6, ink: 9 }); form(g, P('M296 340C312 334 326 340 330 352C332 372 324 382 308 384C296 382 292 362 296 340Z'), hide(300, 336, 326, 384), { dark: 6, ink: 9 }); seam('M297 354Q312 360 329 352', 3.500); form(g, P('M250 348L282 344 288 376 256 382Z'), ramp(g, 250, 344, 288, 380, c.trim[0], c.trim[1], c.trim[3], c.trim[4]), { dark: 5, ink: 9 }); poly(g, c.trim[5], 260, 356, 275, 354, 278, 368, 263, 371);
    // the shoulder plate, in three overlapping bands
    if (n) for (const [d, a] of [['M296 270C322 262 350 274 354 300C340 312 318 314 300 306Z', 0], ['M288 252C318 240 350 256 354 284C338 298 312 298 294 288Z', 1], ['M276 236C308 220 344 236 348 264C330 280 300 280 280 266Z', 2]]) form(g, P(d), a > 1 ? ramp(g, 280, 226, 346, 276, c.trim[0], c.trim[1], c.trim[3]) : steel(280, 240, 350, 310), { dark: 7, shade: a > 1 ? c.trim[4] + '90' : c.iron[3] + 'a0', ink: 9, light: a > 1 ? 3 : 0 });
    at(g, 214, 188, -.15, .97, () => (o.head || knightHead)(g, n, k, c));
    // the shield, pushed out in front
    at(g, 112, 352, -.2, 1.1, () => { if (o.shield) { g.transform(.92, .1, -.05, 1, 0, 0); o.shield(g, n, c); } else if (n) { g.transform(.9, .13, -.07, 1, 0, 0); bigShield(g, c); } else roundShield(g, c); });
  }
  function roundShield(g, c) { const O = oval(0, 0, 82, 88); g.save(); g.translate(12, 6); edge(g, O, 15); g.fillStyle = c.trim[5]; g.fill(O); g.restore(); form(g, O, ramp(g, -60, -80, 60, 80, c.trim[0], c.trim[1], c.trim[3], c.trim[4]), { dark: 7 }); const W = oval(0, 0, 63, 68); edge(g, W, 8); inside(g, W, () => { g.fillStyle = ramp(g, -50, -60, 50, 60, ...c.cloth.slice(0, 3)); g.fillRect(-90, -90, 180, 180); g.fillStyle = c.cloth[3]; for (const x of [-34, -2, 30]) g.fillRect(x, -90, 5, 180); poly(g, '#ffffff40', -70, 0, 20, -90, 44, -90, -70, 30); }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; blob(g, Math.cos(a) * 73, Math.sin(a) * 78, 5.500, 5.500, c.trim[5]); blob(g, Math.cos(a) * 73 - 1, Math.sin(a) * 78 - 1.500, 3.600, 3.600, '#fff'); } form(g, oval(0, 0, 25, 27), ramp(g, -20, -20, 20, 24, c.iron[0], c.iron[1], c.iron[3]), { dark: 7, ink: 10 }); }
  function sideHelm(g, n) { const c = DRAWN[n]; cel(g, P('M-20 -72C-52 -104 -88 -98 -112 -70C-88 -76 -72 -66 -62 -48Z'), ...c.cloth, null); cel(g, P('M-70 22C-92 -24 -66 -74 -12 -74C18 -74 40 -62 52 -46C30 -42 14 -32 6 -18C-18 -12 -44 6 -58 30Z'), ...c.iron, { dash: [40, 14, 10, 900], off: -96 }); cel(g, P('M-66 -2C-46 -24 -20 -34 8 -36L10 -22C-14 -20 -40 -8 -58 14Z'), ...c.trim, null, { ink: 6 }); }
  // heroes still to come, as shapes only
  const NEXT = [['Baron Bullfrog', g => { front(g, { arms: 0, over: () => { cel(g, P('M-44 -66V-138H44V-66Z'), '#fff', '#fff'); cel(g, P('M-78 -60H78V-78H-78Z'), '#fff', '#fff'); } }); }], ['Swamp Witch', g => { front(g, { arms: 0, over: () => { cel(g, P('M-52 -62C-30 -104 -16 -132 34 -160C22 -124 34 -96 52 -62Z'), '#fff', '#fff'); cel(g, oval(0, -62, 104, 17), '#fff', '#fff'); } }); }], ['General Hopps', g => { front(g, { arms: 0, over: () => { cel(g, P('M-92 -58C-86 -112 86 -112 92 -58Q0 -84 -92 -58Z'), '#fff', '#fff'); cel(g, oval(0, -100, 20, 22), '#fff', '#fff'); } }); }]];
  window.HeroArt = { brush: { SKIN, PIC, EDGE, FIRE, ramp, poly, inside, edge, darker, shard, flare, crescent, form, blob, foot, fist, finish }, knight, croaks };
  const ART = { croaks: CROAKS }, made = {}, once2 = (k, w, h, f, jpg) => made[k] || (made[k] = jpg ? sheet(w, h, f).toDataURL('image/jpeg', .92) : sheet(w, h, f).toDataURL());
  window.HeroArt = { brush: window.HeroArt.brush, knight, croaks, PIVOT, look, add: (type, q) => { MODELS[type] = q.parts; ART[type] = q.art; EMBLEM[type] = q.emblem; }, parts: (type, n, team) => MODELS[type](n, team),
    portrait: (type, n, team) => once2('p' + type + n + (team || ''), 260, 260, g => ART[type].portrait(g, n, team)), whole: (type, n, team) => once2('w' + type + n + (team || ''), 700, 700, g => ART[type].whole(g, n, team)), emblem: (type, id) => once2('e' + type + id, 260, 260, g => EMBLEM[type][id](g)), icon: (type, id) => once2('i' + type + id, 400, 300, g => ART[type][id](g), true),
    next: NEXT.map(([name, f], i) => ({ name, get pic() { return once2('n' + i, 260, 260, g => at(g, 130, 172, 0, .98, () => f(g))); } })) };
})();
