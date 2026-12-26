/* The bugs' icons on the left strip, made the way Battles 2 draws its bloons: a round glossy ball you can read at thumbnail
   size, a thin outline in its own colour, one white shine, and two of them overlapping for a group.
   UpgradeArt.bug(n) is the pair, .oneBug(n) a single one for the queue; n is a look from LOOKS in ant.js. */
(function () {
  'use strict';
  const { P, at, oval, sheet } = window.UpgradeArt.tools, { ramp, inside, blob, poly } = window.HeroArt.brush, made = {};
  // light, body, shade, outline
  const RED = ['#ff8b83', '#f8404a', '#d3202f', '#6d0b18'], LEAF = ['#c6f56a', '#7fd62f', '#4a9e1c', '#1d4a0e'], NUT = ['#ffd79a', '#e09a4c', '#a8622a', '#4f2810'],
    IRON = ['#f4f8fc', '#b9c6d3', '#78889a', '#303c4a'], GOLD = ['#fff3a0', '#ffc928', '#e08a0c', '#7a3f04'], GEM = ['#e6bcff', '#a94dff', '#6a22cc', '#32086e'], CAMO = ['#c2d179', '#8ea548', '#5f7a2c', '#26340f'], STEEL = ['#93a5b8', '#5c6d80', '#39485a', '#161f2b'];
  // his own skin under what he wears, a colour for every strength, as in ant.js; and his legs
  const SKIN = [RED, ['#e4ff9a', '#a6e04a', '#6cb02a', '#24480e'], ['#ffe6bb', '#f3bd77', '#c98744', '#4a270d'], ['#c4eaff', '#66bdff', '#2f86da', '#0f2f70'], ['#a9b5c4', '#6b788a', '#46525f', '#1b222b'], ['#ffd08a', '#ff9422', '#d8680c', '#5e2604'], ['#b890ff', '#7a48d0', '#48229a', '#23084e'], CAMO, RED, CAMO], CAPNUT = ['#c98250', '#8a4a1e', '#5f3010', '#331603'], DEEPBLUE = ['#7fb8ff', '#2673ea', '#174fb4', '#0a2360'];
  const line = (g, d, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(typeof d === 'string' ? P(d) : d); };
  const solid = (g, path, c, y0, y1, on) => { line(g, path, 9, c[3]); g.fillStyle = ramp(g, -20, y0, 24, y1, c[0], c[1], c[1], c[2]); g.fill(path); if (on) inside(g, path, on); };
  const HEAD = oval(0, 0, 62, 58), CAP = P('M-66 4C-74 -46 -40 -70 0 -70C40 -70 74 -46 66 4C48 -20 22 -24 0 -8C-22 -24 -48 -20 -66 4Z');
  const spots = g => { for (const [x, y, a, b, q, c] of [[-40, -34, 21, 14, -.5, '#4c6420'], [16, -46, 22, 12, .2, '#5d3f1c'], [52, -8, 14, 19, .2, '#4c6420'], [-54, 14, 13, 18, .2, '#5d3f1c'], [30, 42, 22, 11, -.3, '#4c6420'], [-14, -14, 11, 8, .4, '#33451a']]) { g.fillStyle = c; g.fill(oval(x, y, a, b, q)); } };
  function bug(g, n, look) {                                    // look: how far his face is turned to the side
    const camo = n === 7 || n === 9, plate = n === 8 || n === 9, c = SKIN[n], W = [null, LEAF, CAPNUT, DEEPBLUE, IRON, GOLD, GEM, null, STEEL, STEEL][n], limb = c[3];
    // feelers, and stubby legs under him where a bloon has its knot
    for (const e of [-1, 1]) { line(g, `M${e * 20} -46Q${e * 28} -82 ${e * 50} -84`, 9, limb); blob(g, e * 52, -84, 13, 13, limb); blob(g, e * 52, -85, 8.500, 8.500, c[1]); blob(g, e * 52 - 2, -88, 3.500, 3, '#ffffffc0'); }
    line(g, 'M-26 50L-34 72M0 56V78M26 50L34 72', 13, limb);
    solid(g, HEAD, c, -58, 56, () => { if (camo) spots(g); });
    // what he wears
    if (n === 1) { for (const [x, y, a, k] of [[-30, -56, -.7, 1], [30, -56, .7, 1], [0, -62, 0, 1.25]]) at(g, x, y, a, k, () => { solid(g, P('M0 12C-24 -4 -18 -30 0 -44C18 -30 24 -4 0 12Z'), LEAF, -40, 12); line(g, 'M0 6V-28', 4, LEAF[2]); }); }
    else if (n === 7) for (const [x, y, a, k] of [[-22, -58, -.6, .85], [22, -58, .6, .85]]) at(g, x, y, a, k, () => solid(g, P('M0 12C-24 -4 -18 -30 0 -44C18 -30 24 -4 0 12Z'), LEAF, -40, 12));
    else if (W && n !== 6) {
      if (n === 2) { line(g, 'M0 -66Q0 -84 10 -90', 16, NUT[3]); line(g, 'M0 -66Q0 -84 10 -90', 8, '#8a5226'); }
      if (n === 4) solid(g, P('M-15 -60L0 -100 15 -60Z'), IRON, -100, -60);
      if (n === 5) { solid(g, P('M-42 -52L-52 -98 -22 -78 0 -106 22 -78 52 -98 42 -52Z'), GOLD, -100, -50); for (const [x, y] of [[-50, -98], [0, -106], [50, -98]]) blob(g, x, y, 7, 7, '#ff4b57'); }
      solid(g, CAP, W, -70, 0, () => {
        if (n === 2) line(g, 'M-60 -30Q0 -58 60 -30M-40 -60L-22 -14M40 -60L22 -14M0 -66V-10', 4, CAPNUT[3]);
        if (n === 3) { line(g, 'M0 -70V-6', 5, DEEPBLUE[3]); for (const [x, y, r] of [[-36, -44, 9], [36, -44, 9], [-46, -18, 6], [46, -18, 6]]) blob(g, x, y, r, r, '#c9efff'); }
        if (n === 4) { line(g, 'M0 -70V-6', 5, IRON[2]); for (const x of [-46, -24, 24, 46]) blob(g, x, -30, 4.500, 4.500, IRON[3]); }
        if (plate) { if (n === 9) spots(g); g.fillStyle = '#ffc42e'; g.fillRect(-7, -72, 14, 70); }
      });
      if (plate) { const rim = 'M-65 2C-48 -20 -22 -24 0 -8C22 -24 48 -20 65 2'; line(g, rim, 18, '#5a3204'); line(g, rim, 10, '#ffc42e'); for (const [x, y] of [[-50, -36], [-28, -52], [28, -52], [50, -36]]) { blob(g, x, y, 6, 6, '#5a3204'); blob(g, x, y - 1, 4, 4, '#ffe9a0'); } }
    }
    if (n === 6) for (const [x, y, a, k] of [[-30, -56, -.55, .8], [30, -56, .55, .8], [0, -62, 0, 1.15]]) at(g, x, y, a, k, () => solid(g, P('M-15 10L-13 -26 1 -48 15 -24 14 10Z'), GEM, -48, 10, () => poly(g, '#ffffffa0', -13, 8, -11, -24, 0, -42, -2, 8)));
    // the shine, always at the same place
    line(g, 'M34 -46Q50 -36 54 -18', 9, '#ffffffe8'); blob(g, 55, -2, 4.500, 5, '#ffffffe8');
    // eyes under a frown, and the jaws
    g.translate(look || 0, 0); for (const e of [-1, 1]) { const E = oval(e * 22, 6, 19, 22); line(g, E, 8, limb); g.fillStyle = n === 6 ? '#fff48a' : '#fff'; g.fill(E); inside(g, E, () => { blob(g, e * 17, 11, 9.500, 11.500, '#170a10'); blob(g, e * 17 - 3, 6, 3.500, 4, '#fff'); at(g, e * 22, 6, 0, e, () => { poly(g, limb, -26, -30, 26, -30, 26, -18, -26, 0); poly(g, c[2], -26, -34, 26, -34, 26, -24, -26, -6); }); }); }
    for (const e of [-1, 1]) at(g, 0, 0, 0, e, () => { g.fillStyle = limb; g.fill(P('M6 38C26 34 34 48 22 62C20 52 12 48 4 48Z')); });
  }
  // the boss: one big round ball with a horn, orange bands and wing cases
  const BLUE = ['#8fb0ff', '#4467c8', '#25408f', '#101a45'], AMBER = ['#ffd58a', '#ff9527', '#d9600c', '#5a2204'];
  function beetle(g, NAVY = BLUE, HOT = AMBER) {
    for (const e of [-1, 1]) { line(g, `M${e * 48} 32L${e * 74} 26L${e * 78} 48M${e * 40} 48L${e * 58} 56L${e * 60} 74`, 15, NAVY[3]); for (const [x, y] of [[74, 26], [58, 56]]) blob(g, e * x, y, 6, 6, HOT[1]); }
    solid(g, P('M-26 -46C-26 -74 -18 -90 16 -106C12 -88 24 -76 28 -46Z'), HOT, -106, -46, () => line(g, 'M-13 -56C-12 -72 -7 -82 2 -90', 6, '#ffffffa0'));
    solid(g, oval(0, 0, 70, 64), NAVY, -64, 62, () => {
      line(g, 'M-74 -20L-54 -34 -36 -24 -18 -38 0 -28 18 -38 36 -24 54 -34 74 -20', 17, HOT[1]); line(g, 'M-74 -12L-54 -26 -36 -16 -18 -30 0 -20 18 -30 36 -16 54 -26 74 -12', 4, HOT[2]); line(g, 'M0 -70V-10', 5, NAVY[3]);
    });
    line(g, 'M40 -48Q56 -36 60 -18', 9, '#ffffffe8'); blob(g, 61, -2, 4.500, 5, '#ffffffe8');
    for (const e of [-1, 1]) at(g, 0, 0, 0, e, () => solid(g, P('M8 40C34 34 46 50 28 74C27 62 18 54 6 56Z'), HOT, 36, 74));
    for (const e of [-1, 1]) { const E = oval(e * 25, 8, 21, 24); line(g, E, 9, NAVY[3]); g.fillStyle = '#fff'; g.fill(E); inside(g, E, () => { blob(g, e * 19, 13, 12, 14, HOT[1]); blob(g, e * 18, 14, 7, 9, '#170a10'); blob(g, e * 18 - 3, 9, 3.500, 4, '#fff'); at(g, e * 25, 8, 0, e, () => { poly(g, NAVY[3], -30, -34, 30, -34, 30, -17, -30, 3); poly(g, NAVY[2], -30, -40, 30, -40, 30, -23, -30, -4); }); }); }
  }
  // the wasp: a striped ball with wings and a sting under it
  const HONEY = ['#fff29a', '#ffcb22', '#e8930c', '#5a2c06'], WING = ['#ffffff', '#d3f3ff', '#8ccdf0', '#1f5578'];
  function wasp(g, look) {
    for (const e of [-1, 1]) at(g, e * 7, 0, 0, e * .84, () => { solid(g, P('M34 -26C52 -70 92 -92 104 -70C112 -48 80 -20 46 -8Z'), WING, -90, -8, () => line(g, 'M46 -22Q74 -44 94 -66', 4, WING[2])); solid(g, P('M50 -2C76 -18 104 -14 102 6C98 24 70 22 50 14Z'), WING, -14, 22); });
    for (const e of [-1, 1]) { line(g, `M${e * 18} -46Q${e * 22} -84 ${e * 42} -92`, 9, HONEY[3]); blob(g, e * 44, -93, 12, 12, HONEY[3]); blob(g, e * 44, -94, 7.500, 7.500, HONEY[1]); }
    solid(g, P('M-15 48L0 92 15 48Z'), ['#6a4a34', '#3a2418', '#241208', '#1c0d04'], 48, 92);
    solid(g, HEAD, HONEY, -58, 56, () => { g.fillStyle = '#33190c'; g.fill(P('M-70 30Q0 56 70 30L70 46Q0 72 -70 46Z')); g.fill(P('M-20 -62H20L10 -34Q0 -24 -10 -34Z')); });
    line(g, 'M34 -46Q50 -36 54 -18', 9, '#ffffffe8'); blob(g, 55, -2, 4.500, 5, '#ffffffe8');
    g.translate(look || 0, 0); for (const e of [-1, 1]) { const E = oval(e * 22, 6, 20, 23); line(g, E, 8, HONEY[3]); g.fillStyle = '#fff'; g.fill(E); inside(g, E, () => { blob(g, e * 16, 11, 10, 12, '#170a10'); blob(g, e * 16 - 3, 6, 3.500, 4, '#fff'); at(g, e * 22, 6, 0, e, () => { poly(g, HONEY[3], -26, -32, 26, -32, 26, -20, -26, 4); poly(g, HONEY[1], -26, -36, 26, -36, 26, -27, -26, -4); }); }); }
  }
  const url = (k, w, h, f) => made[k] || (made[k] = sheet(w, h, f).toDataURL());
  UpgradeArt.oneBug = n => n >= WaspArt.FIRST ? url('wasp', 226, 240, g => at(g, 113, 130, 0, 1.12, () => wasp(g))) : n >= BeetleArt.FIRST ? url('boss', 226, 240, g => at(g, 113, 137, 0, 1.22, () => beetle(g))) : url('o' + n, 220, 240, g => at(g, 110, 134, 0, 1.15, () => bug(g, n)));
  // the ten bosses: horned, crowned and in their own colours
  const mix = (a, b, k) => '#' + [16, 8, 0].map(q => Math.round((a >> q & 255) * (1 - k) + (b >> q & 255) * k).toString(16).padStart(2, '0')).join(''), shades = c => [mix(c, 0xffffff, .55), mix(c, 0xffffff, .08), mix(c, 0, .32), mix(c, 0, .74)];
  UpgradeArt.king = k => url('king' + k, 226, 240, g => at(g, 113, 152, 0, 1.08, () => { const [body, dark, lit] = window.BossArt.KINGS[k], skin = shades(body);
    for (const e of [-1, 1]) at(g, 0, 0, 0, e, () => solid(g, P('M44 -34C78 -40 92 -66 84 -100C108 -72 104 -18 58 -8Z'), shades(dark), -100, -8, () => line(g, 'M62 -26Q90 -42 92 -74', 6, '#ffffff80')));
    beetle(g, skin, shades(lit)); solid(g, P('M-46 -50L-58 -104 -26 -80 0 -116 26 -80 58 -104 46 -50Q0 -66 -46 -50Z'), GOLD, -112, -50, () => line(g, 'M-40 -62Q0 -78 40 -62', 6, '#fff6c0')); for (const [x, y] of [[-57, -104], [0, -116], [57, -104]]) blob(g, x, y, 8, 8, '#ff4b57'); blob(g, 0, -76, 8, 9, '#ff4b57'); blob(g, -2, -79, 3, 3, '#fff'); }));
  UpgradeArt.bug = n => n >= WaspArt.FIRST ? url('wasps', 226, 226, g => { at(g, 82, 100, -.1, .82, () => wasp(g, -8)); at(g, 144, 134, .06, .84, () => wasp(g)); }) : url('p' + n, 226, 226, g => { at(g, 77, 125, 0, 1.13, () => bug(g, n, -15)); at(g, 149, 127, 0, 1.13, () => bug(g, n)); });
  // the bug boost: one in a hurry, with the blur he leaves behind
  const boost = UpgradeArt.boost; UpgradeArt.boost = kind => kind !== 'bug' ? boost(kind) : url('boost', 226, 226, g => { [[74, .25], [98, .5], [149, 1]].forEach(([x, a]) => { g.globalAlpha = a; g.drawImage(sheet(220, 240, q => at(q, 110, 134, 0, 1.13, () => bug(q, 0))), x - 110, -7, 220, 240); }); g.globalAlpha = 1; });
})();
