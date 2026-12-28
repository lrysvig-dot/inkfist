/* The Farmer Frog. First his pictures, painted with the Tongue Frog's brush: his card, his portrait and fifteen upgrades.
   Then FarmArt: the farm on the map in 3D (one look per tier), the lilies he grows, and the straw hat he wears. */
(function () {
  'use strict';
  const U = window.UpgradeArt, { P, at, oval, sheet } = U.tools, { ramp, poly, inside, darker, form, blob, foot, fist, crescent, finish } = window.HeroArt.brush, { HIDE, CLOTH, LEATHER, GOLD, WHITE, IRON, NAVY, ROCK, go, line, head, plan, keep, rim, pick } = U.brush;
  const LEAF = ['#b6f04e', '#63cf38', '#2c9a3a', '#125a34'], STRAW = ['#fff2a8', '#f9d158', '#d99a2c', '#8a5414'], SOIL = ['#a9683a', '#7c4422', '#552a14', '#2e140a'], WOOD = ['#e3a35c', '#bd7836', '#8a4e20', '#4e2710'], GLASS = ['#e8fcff', '#a4e8f8', '#5fc0e0', '#2a78a4'], DENIM = ['#7fb4ff', '#3f78dc', '#274fa6', '#152c6c'], PINKS = ['#ffd0dc', '#ff8fae', '#e0547e', '#8c2450'];

  // ---------- things he grows and sells, each around 0, 0 ----------
  const PETAL = 'M0 12C-40 -14 -34 -66 0 -96C34 -66 40 -14 0 12Z';
  function lotus(g, k, c) {
    c = c || GOLD; at(g, 0, 0, 0, k, () => {
      for (const [a, s] of [[-1.25, .84], [1.25, .84], [-.62, 1], [.62, 1], [0, 1.1]]) at(g, 0, 22, a, s, () => form(g, P(PETAL), go(g, c, 0, -96, 0, 14), { dark: 6, shade: c[3] + '80', on: () => line(g, 'M0 -76V-10', 4, c[2]) }));
      for (const [a, s] of [[-.95, .72], [.95, .72], [-.34, .78], [.34, .78]]) at(g, 0, 34, a, s, () => form(g, P(PETAL), go(g, c, 0, -100, 0, 40), { dark: 6, shade: c[3] + '80', on: () => poly(g, '#ffffffb0', -14, -30, -8, -66, -2, -76, -4, -34) }));
    });
  }
  const pad = (g, k) => at(g, 0, 0, 0, k, () => form(g, P('M-100 0C-100 -34 -50 -52 0 -52C54 -52 100 -32 100 2C100 36 52 54 4 54C-8 54 -16 52 -26 50L0 6 -58 40C-84 32 -100 18 -100 0Z'), go(g, LEAF, -60, -50, 60, 54), { dark: 9, shade: LEAF[3] + '90', on: () => line(g, 'M0 4L62 -28M0 4L78 16M0 4L20 44M0 4L-10 -42M0 4L-66 -24', 5, LEAF[2]) }));
  const plant = (g, x, y, k) => at(g, x, y, 0, k, () => { at(g, 0, 46, 0, 1, () => pad(g, 1)); lotus(g, 1); });
  const star = (g, x, y, r) => poly(g, '#ffffff', x, y - r, x + r * .22, y - r * .22, x + r, y, x + r * .22, y + r * .22, x, y + r, x - r * .22, y + r * .22, x - r, y, x - r * .22, y - r * .22);
  // a coin with the crown that every price in the game carries
  function coin(g, x, y, r, turn) { at(g, x, y, turn, r / 60, () => { form(g, oval(0, 0, 60, 60), go(g, GOLD, -30, -56, 30, 56), { dark: 9, shade: GOLD[3] + '90' }); g.strokeStyle = GOLD[2]; g.lineWidth = 6; g.stroke(oval(0, 0, 43, 43)); g.lineJoin = 'round'; for (const [w, c, d] of [[8, GOLD[3], 2], [0, '#fffbe0', 0]]) { const q = P(`M-28 ${18 + d}L-32 ${-16 + d} -14 ${-2 + d} 0 ${-26 + d} 14 ${-2 + d} 32 ${-16 + d} 28 ${18 + d}Z`); if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(q); } g.fillStyle = c; g.fill(q); } }); }
  function crate(g, x, y, k, load) {
    at(g, x, y, 0, k, () => {
      form(g, P('M-70 -34L4 -58 74 -36 0 -10Z'), go(g, SOIL, 0, -58, 0, -10), { dark: 0 }); if (load) for (const [a, b, s] of [[-26, -52, .44], [30, -52, .44], [2, -46, .54]]) at(g, a, b, 0, 1, () => lotus(g, s));
      form(g, P('M-72 -34L0 -8V70L-68 42Z'), go(g, WOOD, -70, -30, 0, 60), { dark: 0, on: () => { line(g, 'M-72 -8L0 18M-72 18L0 44', 5, WOOD[3] + 'b0'); poly(g, WOOD[0], -72, -36, 0, -10, 0, 0, -72, -26); } }); form(g, P('M0 -8L76 -36 70 42 0 70Z'), go(g, WOOD, 0, -30, 76, 60), { dark: 0, on: () => { g.fillStyle = WOOD[3] + '50'; g.fillRect(0, -40, 90, 120); line(g, 'M0 18L76 -10M0 44L76 16', 5, WOOD[3] + 'b0'); poly(g, WOOD[1], 0, -10, 76, -38, 76, -26, 0, 2); } });
      line(g, 'M-60 -24L-10 52M10 52L64 -24', 9, WOOD[3]); line(g, 'M-60 -26L-10 50M10 50L64 -26', 5, WOOD[0]);
    });
  }
  const awning = (g, x, y, w, h) => { const n = 6, s = w / n; form(g, P(`M${x + 14} ${y}H${x + w - 14}L${x + w} ${y + h}` + Array.from({ length: n }, (_, i) => `A${s / 2} ${s / 2} 0 01${x + w - (i + 1) * s} ${y + h}`).join('') + 'Z'), WHITE[1], { dark: 0, on: () => { for (let i = 0; i < n; i += 2) { g.fillStyle = go(g, CLOTH[0], 0, y, 0, y + h + s / 2); const a = x + i * s, b = x + (i + 1) * s, k = v => x + 14 + (v - x) * (w - 28) / w; g.beginPath(); g.moveTo(k(a), y); g.lineTo(k(b), y); g.lineTo(b, y + h); g.lineTo(b, y + h + s); g.lineTo(a, y + h + s); g.lineTo(a, y + h); g.fill(); } g.fillStyle = '#3a102040'; g.fillRect(x, y + h - 4, w, s); poly(g, '#ffffff70', x + 14, y, x + w - 14, y, x + w - 12, y + 9, x + 10, y + 9); } }); };
  function stall(g) {
    form(g, P('M50 110H250V170H50Z'), go(g, SOIL, 0, 110, 0, 170), { dark: 0 }); for (const x of [42, 236]) form(g, P(`M${x} 90H${x + 22}V262H${x}Z`), go(g, WOOD, x, 0, x + 22, 0), { dark: 0 });
    for (const [x, y, s] of [[86, 158, .62], [214, 158, .62], [150, 150, .8]]) at(g, x, y, 0, 1, () => lotus(g, s));
    form(g, P('M30 182H270L262 266H38Z'), go(g, WOOD, 0, 182, 0, 266), { dark: 9, shade: WOOD[3] + '90', on: () => line(g, 'M30 210H270M30 238H270M110 182V210M190 210V238M90 238V266', 5, WOOD[3] + 'a0') }); awning(g, 18, 36, 264, 62); coin(g, 150, 60, 34);
  }
  function dome(g) {
    for (const [x, k] of [[62, .8], [238, .8], [150, 1.15]]) at(g, x, k > 1 ? 160 : 176, 0, k, () => {
      const c = k > 1 ? GLASS : ['#d6eef6', '#9fc4d6', '#6d94ac', '#3b5a74']; form(g, P('M-58 0C-62 -120 62 -120 58 0V36H-58Z'), go(g, c, -40, -90, 50, 40), { dark: 9, shade: c[3] + '70', on: () => { for (const [a, b, s] of [[-26, 10, .5], [26, 10, .5], [0, -18, .56]]) at(g, a, b, 0, 1, () => lotus(g, s, k > 1 ? GOLD : ['#e6dc9a', '#c8b45e', '#9c8438', '#5e4c1c'])); poly(g, '#ffffffa0', -48, 10, -44, -50, -22, -84, -10, -86, -30, -46, -34, 10); } });
      form(g, P('M-66 22H66V44H-66Z'), go(g, IRON, 0, 22, 0, 44), { dark: 0 }); form(g, P('M-54 44H54L46 96H-46Z'), go(g, IRON, -50, 40, 50, 96), { dark: 7, shade: IRON[3] + 'a0' });
    });
  }
  function temple(g) {
    form(g, P('M22 246H278V274H22Z'), go(g, WHITE, 0, 246, 0, 274), { dark: 5 }); form(g, P('M44 130H256V246H44Z'), go(g, NAVY, 0, 130, 0, 246), { dark: 0 }); for (const [x, y] of [[104, 226], [196, 226], [150, 220]]) at(g, x, y, 0, 1, () => lotus(g, .5));
    for (const x of [40, 90, 176, 226]) form(g, P(`M${x} 128H${x + 34}V248H${x}Z`), go(g, WHITE, x, 0, x + 34, 0), { dark: 0, on: () => line(g, `M${x + 12} 130V248M${x + 22} 130V248`, 4, WHITE[2]) });
    form(g, P('M150 14L286 110V134H14V110Z'), go(g, WHITE, 0, 20, 0, 134), { dark: 8, shade: WHITE[3] + '90', on: () => line(g, 'M20 112H280', 6, WHITE[3] + 'b0') }); coin(g, 150, 78, 38);
  }
  function frogBank(g) {
    at(g, 150, 190, 0, .98, () => head(g, { top: 0, main: -1 }, ['#8ff5df', '#35cdb6', '#178f8c', '#0b5560', '#e6fff8', '#b4f2e0', '#74cfc0'])); form(g, P('M108 78Q150 70 192 78L190 90Q150 82 110 90Z'), '#08343c', { dark: 0, ink: 8 }); coin(g, 152, 40, 48, .16);
  }
  const hand = (g, x, y, a, s, sy) => at(g, x, y, a, s, () => { g.scale(1, sy || 1); foot(g, HIDE.you); });
  function sack(g, x, y, k) { at(g, x, y, 0, k, () => { form(g, P('M-22 -58C-40 -74 -30 -92 -14 -84C-4 -96 12 -94 18 -84C34 -92 42 -72 24 -58C64 -30 76 30 50 56C20 72 -26 72 -52 56C-76 28 -62 -32 -22 -58Z'), go(g, WOOD, -40, -80, 50, 60), { dark: 11, shade: WOOD[3] + '90' }); form(g, P('M-28 -64H30V-50H-28Z'), go(g, CLOTH[0], 0, -64, 0, -50), { dark: 0 }); coin(g, 0, 10, 32); }); }
  function safe(g) {
    form(g, P('M36 40H264Q276 40 276 52V250Q276 262 264 262H36Q24 262 24 250V52Q24 40 36 40Z'), go(g, GOLD, 40, 40, 260, 262), { dark: 12, shade: GOLD[3] + 'a0' }); for (const x of [62, 238]) form(g, P(`M${x - 22} 262H${x + 22}V282H${x - 22}Z`), GOLD[2], { dark: 0 });
    form(g, P('M54 66H246V236H54Z'), go(g, SOIL, 0, 66, 0, 236), { dark: 0 }); for (const [x, y, r] of [[92, 210, 26], [150, 214, 26], [208, 210, 26], [120, 176, 26], [180, 176, 26]]) coin(g, x, y, r, (x % 7 - 3) * .08); at(g, 150, 138, 0, 1, () => lotus(g, .82)); for (const [x, y] of [[40, 54], [260, 54], [40, 248], [260, 248]]) blob(g, x, y, 5, 5, GOLD[3]);
  }
  const ring = (g, f) => { g.strokeStyle = '#ffffff'; g.lineWidth = 13; g.stroke(oval(150, 158, 112, 112)); f(); }, plus = (g, x, y, r) => { form(g, P(`M${x - r * .32} ${y - r}h${r * .64}v${r * .68}h${r * .68}v${r * .64}h${-r * .68}v${r * .68}h${-r * .64}v${-r * .68}h${-r * .68}v${-r * .64}h${r * .68}Z`), '#ffffff', { dark: 0, ink: 8 }); };
  function sprout(g, x, y, k, turn) { at(g, x, y, turn, k, () => { line(g, 'M0 0Q-6 -40 2 -76', 20, darker(LEAF[3])); line(g, 'M0 0Q-6 -40 2 -76', 9, LEAF[1]); for (const e of [-1, 1]) at(g, 2, -74, e * .75, 1, () => form(g, P('M0 0C-24 -14 -20 -50 0 -66C20 -50 24 -14 0 0Z'), go(g, LEAF, 0, -66, 0, 0), { dark: 5, shade: LEAF[3] + '80', on: () => line(g, 'M0 -50V-6', 4, LEAF[2]) })); }); }
  // ---------- the rainbow lily, the golden lotus, the ducks, the bug of gold, and the machines ----------
  const BOW = [['#ffb0a0', '#ff5a48', '#d0281e', '#6e0f0c'], ['#ffe08a', '#ffa62c', '#dc6c0c', '#7a3404'], ['#c8ff8a', '#63d63c', '#2c9a30', '#0e4c1c'], ['#a8f0ff', '#3cb8ff', '#1c74d8', '#0c3478'], ['#f0c0ff', '#c070ff', '#7c34cc', '#381470'], ['#fff6b8', '#ffd84a', '#e89a14', '#7c4a08']], TEAL = CLOTH[2];
  function rainbow(g, k) {
    at(g, 0, 0, 0, k, () => {
      const one = (a, s, y, c) => at(g, 0, y, a, s, () => form(g, P(PETAL), go(g, BOW[c], 0, -96, 0, 14), { dark: 6, shade: BOW[c][3] + '80', on: () => { line(g, 'M0 -76V-10', 4, BOW[c][2]); poly(g, '#ffffff90', -14, -30, -8, -66, -2, -76, -4, -34); } }));
      one(-1.25, .84, 22, 0); one(1.25, .84, 22, 4); one(-.62, 1, 22, 1); one(.62, 1, 22, 3); one(0, 1.1, 22, 2); one(-.95, .72, 34, 1); one(.95, .72, 34, 3); one(-.34, .78, 34, 5); one(.34, .78, 34, 0);
    });
  }
  function duck2(g, x, y, k, load) {
    at(g, x, y, 0, k, () => {
      const O1 = ['#ffd07a', '#ff9d24', '#d8660c', '#7a3204']; for (const X of [-22, 26]) form(g, P(`M${X - 6} 74V104H${X - 20}Q${X - 22} 118 ${X - 6} 118H${X + 30}Q${X + 26} 104 ${X + 8} 104V74Z`), go(g, O1, 0, 80, 0, 118), { dark: 0 });
      form(g, P('M-124 -8C-118 -30 -96 -20 -78 -8C-48 -34 6 -34 34 -22C22 -46 14 -74 24 -98C38 -134 94 -136 108 -98C118 -66 98 -48 92 -30C108 6 98 58 54 80C10 100 -60 92 -90 56C-104 40 -126 20 -124 -8Z'), go(g, WHITE, -60, -130, 60, 90), { dark: 12, shade: WHITE[3] + '90' });
      form(g, P('M-70 4C-40 -14 14 -12 34 10C20 48 -36 62 -76 40C-60 34 -58 28 -56 22C-70 22 -78 14 -70 4Z'), go(g, WHITE, 0, -10, 0, 56), { dark: 8, shade: WHITE[3] + '80', on: () => line(g, 'M-40 26Q-10 32 12 18M-30 40Q-8 42 8 34', 5, WHITE[3] + 'b0') });
      form(g, P('M28 -112C44 -146 96 -146 108 -106Q70 -94 28 -112Z'), go(g, CLOTH[0], 0, -140, 0, -96), { dark: 5, shade: CLOTH[0][3] + '90' });
      if (load) at(g, 140, -78, .35, 1, () => lotus(g, .7)); form(g, P('M92 -92C112 -98 146 -92 156 -80C146 -68 116 -62 94 -68Q84 -80 92 -92Z'), go(g, O1, 0, -96, 0, -64), { dark: 6, shade: O1[3] + '90', on: () => line(g, 'M96 -80H146', 4, O1[3]) });
      blob(g, 72, -90, 15, 18, '#ffffff'); blob(g, 76, -88, 10, 13, '#16200f'); blob(g, 79, -94, 4, 4, '#ffffff');
    });
  }
  function tyre(g, x, y, r2, rimc) {
    form(g, oval(x, y, r2, r2), ['#5a5f6c', '#343843', '#20232c', '#0f1116'][1], { dark: r2 * .12, shade: '#0008' }); g.save(); g.setLineDash([r2 * .2, r2 * .19]); g.strokeStyle = '#6c7280'; g.lineWidth = r2 * .16; g.stroke(oval(x, y, r2 * .86, r2 * .86)); g.restore();
    form(g, oval(x, y, r2 * .54, r2 * .54), go(g, rimc, x - r2 * .4, y - r2 * .4, x + r2 * .4, y + r2 * .4), { dark: 4, shade: rimc[3] + '90', ink: 6 }); for (let i = 0; i < 6; i++) blob(g, x + Math.cos(i * 1.047) * r2 * .33, y + Math.sin(i * 1.047) * r2 * .33, r2 * .075, r2 * .075, rimc[3]); blob(g, x, y, r2 * .14, r2 * .14, rimc[0]);
  }
  const driver = (g, x, y, k) => at(g, x, y, 0, k, () => { head(g, { top: 0, main: -1, open: 0 }, HIDE.you); straw(g, 2, 3); });
  function tractor2(g, gold) {
    const c = gold ? GOLD : CLOTH[0]; for (const [x, y, q] of [[238, 26, 15], [262, 8, 11]]) blob(g, x, y, q, q, '#e8edf4'); form(g, P('M214 40H238V128H214Z'), go(g, IRON, 214, 0, 238, 0), { dark: 0 }); form(g, P('M208 34H244V50H208Z'), IRON[2], { dark: 0, ink: 7 });
    driver(g, 92, 104, .5); form(g, P('M20 142C24 108 74 100 110 112L122 140H262Q284 142 284 166V212H60L20 190Z'), go(g, c, 0, 110, 0, 212), { dark: 12, shade: c[3] + '90', on: () => { poly(g, '#ffffff70', 130, 146, 268, 148, 272, 158, 130, 156); line(g, 'M160 172H214M160 186H214M160 200H214', 6, c[3]); } });
    form(g, oval(272, 178, 15, 17), go(g, GOLD, 260, 160, 284, 196), { dark: 0 }); line(g, 'M140 138L124 100', 16, '#16200f'); line(g, 'M140 138L124 100', 7, IRON[0]); form(g, P('M100 92Q128 84 148 104L142 114Q124 98 102 104Z'), IRON[3], { dark: 0, ink: 6 });
    tyre(g, 84, 204, 74, GOLD); tyre(g, 236, 228, 48, GOLD);
  }
  function reel2(g, x, y, r2, c, n) {
    for (let i = 0; i < n; i++) at(g, x, y, i / n * 6.283 + .2, 1, () => form(g, P(`M-9 0L-16 ${-r2 * .86}L4 ${-r2 * 1.12}L20 ${-r2 * .8}L9 0Z`), go(g, IRON, -16, -r2, 16, 0), { dark: 5, shade: IRON[3] + '90', ink: 8 })); g.strokeStyle = '#16200f'; g.lineWidth = 19; g.stroke(oval(x, y, r2 * .62, r2 * .62)); g.strokeStyle = c[1]; g.lineWidth = 9; g.stroke(oval(x, y, r2 * .62, r2 * .62)); form(g, oval(x, y, r2 * .26, r2 * .26), go(g, c, x - 20, y - 20, x + 20, y + 20), { dark: 4 });
  }
  function harvester2(g, gold) {
    const c = gold ? GOLD : LEAF, e = gold ? CLOTH[0] : GOLD; form(g, P('M30 60L112 26 122 48 54 82V130H30Z'), go(g, c, 30, 0, 120, 0), { dark: 6, shade: c[3] + '90' }); for (const [x, y] of [[122, 66], [132, 84], [116, 92]]) blob(g, x, y, 8, 8, GOLD[1]);
    form(g, P('M116 118V66Q118 52 134 52H196Q208 52 212 64L224 118Z'), go(g, GLASS, 116, 50, 220, 120), { dark: 0, on: () => { at(g, 164, 112, 0, .4, () => head(g, { top: 0, main: -1, open: 0 }, HIDE.you)); poly(g, '#ffffff80', 122, 118, 140, 54, 156, 54, 138, 118); } }); form(g, P('M106 42H214Q224 42 224 52V62H100V50Q100 42 106 42Z'), go(g, e, 0, 42, 0, 62), { dark: 0 });
    form(g, P('M16 118H232L254 172 236 214H16Q6 214 6 202V130Q6 118 16 118Z'), go(g, c, 0, 118, 0, 214), { dark: 12, shade: c[3] + '90', on: () => { poly(g, '#ffffff60', 20, 126, 226, 126, 230, 136, 20, 136); g.fillStyle = e[1]; g.fillRect(0, 158, 300, 14); g.fillStyle = e[3]; g.fillRect(0, 170, 300, 4); } });
    if (gold) for (const [x, a] of [[24, -.5], [58, -.2], [92, .1]]) at(g, x, 120, a, 1, () => form(g, P('M-12 4L0 -40 12 4Z'), go(g, WHITE, -10, -30, 10, 0), { dark: 4, ink: 7 }));
    form(g, P('M196 190L250 176V204L204 220Z'), go(g, IRON, 0, 180, 0, 220), { dark: 0 }); tyre(g, 66, 222, 56, e); tyre(g, 160, 234, 42, e); reel2(g, 238, 206, gold ? 56 : 52, e, gold ? 8 : 6); star(g, 210, 142, 14);
  }
  function goldBug(g) {
    for (const [x, y, X, Y] of [[70, 196, 30, 246], [118, 214, 96, 274], [182, 214, 206, 274], [230, 196, 272, 246]]) { line(g, `M${x} ${y}L${X} ${Y}`, 24, '#16200f'); line(g, `M${x} ${y}L${X} ${Y}`, 12, GOLD[2]); } for (const e of [-1, 1]) { line(g, `M${150 + e * 34} 84Q${150 + e * 50} 40 ${150 + e * 84} 36`, 20, '#16200f'); line(g, `M${150 + e * 34} 84Q${150 + e * 50} 40 ${150 + e * 84} 36`, 9, GOLD[1]); form(g, oval(150 + e * 86, 36, 15, 15), GOLD[0], { dark: 0 }); }
    form(g, oval(150, 152, 98, 90), go(g, GOLD, 80, 70, 220, 240), { dark: 16, shade: GOLD[3] + '90', on: () => { poly(g, '#ffffffc0', 74, 140, 92, 96, 122, 78, 104, 116); poly(g, '#ffffff70', 178, 236, 226, 186, 236, 160, 220, 210); } });
    for (const e of [-1, 1]) { form(g, oval(150 + e * 36, 142, 27, 32), GOLD[0], { dark: 0 }); blob(g, 150 + e * 32, 148, 11, 15, GOLD[3]); line(g, `M${150 + e * 66} 98L${150 + e * 18} 116`, 12, GOLD[3]); } line(g, 'M118 196Q150 184 182 196', 10, GOLD[3]); star(g, 60, 74, 28); star(g, 250, 120, 22); star(g, 214, 246, 18);
  }
  function greatLotus(g) { for (let i = 0; i < 12; i++) at(g, 150, 160, i * .5236, 1, () => poly(g, i % 2 ? '#fff6b880' : '#ffffff60', -13, -60, 13, -60, 26, -190, -26, -190)); at(g, 150, 224, 0, 1.3, () => pad(g, 1)); at(g, 150, 178, 0, 1, () => lotus(g, 1.5)); for (const [x, y, k] of [[40, 70, .3], [262, 74, .32], [30, 160, .24], [272, 164, .24]]) at(g, x, y, (x - 150) * .002, 1, () => lotus(g, k)); star(g, 98, 52, 18); star(g, 206, 34, 15); }
  U.SETS.farmer = [
    [[g => { plant(g, 100, 190, .72); plant(g, 200, 104, .86); }], [g => { plant(g, 90, 84, .7); plant(g, 212, 84, .7); plant(g, 86, 212, .74); plant(g, 214, 212, .74); star(g, 150, 30, 20); star(g, 150, 150, 16); }], [g => { for (const [x, y, s] of [[60, 78, .6], [150, 58, .64], [240, 78, .6], [38, 158, .6], [262, 158, .6], [104, 136, .66], [196, 136, .66], [76, 230, .66], [224, 230, .66], [150, 206, .86]]) at(g, x, y, 0, 1, () => lotus(g, s)); }], [g => { for (const [x, y, k] of [[48, 66, .4], [252, 66, .4], [42, 240, .4], [258, 240, .4]]) at(g, x, y, 0, 1, () => lotus(g, k)); for (const [x, y] of [[88, 100], [212, 100], [88, 212], [212, 212]]) star(g, x, y, 13); at(g, 150, 170, 0, 1, () => rainbow(g, 1.16)); }], [greatLotus, 1]],
    [[g => { ring(g, () => at(g, 150, 160, 0, 1, () => lotus(g, 1.04, LEAF))); plus(g, 246, 56, 32); plus(g, 40, 76, 22); }], [g => { at(g, 124, 186, 0, 1, () => lotus(g, 1.14)); coin(g, 236, 66, 54); star(g, 66, 60, 26); star(g, 144, 34, 15); }], [frogBank], [g => { hand(g, 150, 232, .02, 2.3, -1); for (let i = 0; i < 4; i++) at(g, 150 + (i % 2 ? 5 : -3), 168 - i * 24, 0, 1, () => { g.scale(1, .5); coin(g, 0, 0, 64); }); coin(g, 156, 48, 46, .2); }], [goldBug, 1]],
    [[g => { form(g, P('M10 250C6 200 50 190 66 164C90 130 130 138 150 124C182 118 214 136 230 164C262 182 296 206 290 250C270 276 30 278 10 250Z'), go(g, SOIL, 0, 124, 0, 270), { dark: 14, shade: SOIL[3] + '90', on: () => { for (const [x, y, r] of [[80, 210, 13], [150, 168, 10], [214, 218, 14], [130, 240, 9], [244, 206, 8]]) blob(g, x, y, r, r * .7, SOIL[0]); } }); sprout(g, 150, 138, 1.16, 0); sprout(g, 72, 184, .84, -.24); sprout(g, 232, 184, .84, .24); }], [g => duck2(g, 136, 172, .98, 1)], [g => tractor2(g)], [g => harvester2(g)], [g => harvester2(g, 1), 1]]
  ];

  // ---------- the farmer himself, on a 500 x 500 sheet ----------
  function straw(g, main, top) {
    if (top > 2 && main === 1) {                                     // the banker: a bowler, then a top hat, and an eyeglass
      const c = top === 5 ? ['#6c78a8', '#343d60', '#20263e', '#0c0f1c'] : LEATHER; if (top === 5) form(g, P('M-78 -112L-94 -236Q0 -256 98 -236L82 -112Q0 -88 -78 -112Z'), go(g, c, -90, 0, 90, 0), { dark: 11, shade: c[3] + '90', on: () => poly(g, '#ffffff50', -74, -120, -86, -230, -62, -234, -52, -116) }); else form(g, P('M-88 -112C-98 -196 -50 -222 0 -222C54 -222 100 -196 90 -112Q0 -88 -88 -112Z'), go(g, c, -70, -210, 80, -100), { dark: 11, shade: c[3] + '90', on: () => poly(g, '#ffffff60', -72, -130, -66, -180, -40, -206, -26, -206, -50, -172, -54, -124) });
      form(g, P('M-86 -142Q0 -114 88 -142L86 -108Q0 -82 -84 -108Z'), go(g, GOLD, 0, -140, 0, -90), { dark: 5 }); form(g, P('M-142 -112C-120 -128 -96 -118 -80 -110Q0 -84 84 -110C104 -120 126 -130 148 -114C126 -80 70 -68 2 -68C-68 -68 -122 -80 -142 -112Z'), go(g, c, 0, -122, 0, -68), { dark: 6, shade: c[3] + '90' });
      const E = oval(50, -36, 55, 56); g.strokeStyle = darker(GOLD[3]); g.lineWidth = 17; g.stroke(E); g.strokeStyle = GOLD[1]; g.lineWidth = 9; g.stroke(E); line(g, 'M100 -14Q128 30 112 74', 8, darker(GOLD[3])); line(g, 'M100 -14Q128 30 112 74', 4, GOLD[0]); return;
    }
    if (top > 2 && main === 2) {                                     // the trader: a flat cap, then a white hat
      const c = CLOTH[2]; if (top === 5) { form(g, P('M-88 -110L-66 -216Q-30 -234 0 -214Q32 -234 70 -216L92 -110Q0 -86 -88 -110Z'), go(g, WHITE, -80, -200, 90, -100), { dark: 11, shade: WHITE[3] + '80' }); form(g, P('M-92 -146Q0 -118 96 -146L92 -106Q0 -80 -88 -106Z'), go(g, c, 0, -146, 0, -90), { dark: 5, shade: c[3] + '90' }); form(g, P('M-158 -106C-130 -130 -96 -120 -84 -108Q0 -82 88 -108C102 -120 136 -130 162 -108C138 -78 70 -64 2 -64C-70 -64 -136 -78 -158 -106Z'), go(g, WHITE, 0, -124, 0, -64), { dark: 7, shade: WHITE[3] + '90' }); return; }
      form(g, P('M-130 -104C-146 -176 -76 -208 2 -208C82 -208 148 -176 132 -104Q60 -124 0 -112Q-60 -124 -130 -104Z'), go(g, c, -90, -206, 90, -100), { dark: 12, shade: c[3] + '90', on: () => { line(g, 'M2 -206V-112M-24 -204Q-78 -170 -74 -112M28 -204Q82 -170 78 -112', 5, c[3] + '90'); poly(g, '#ffffff60', -112, -126, -106, -160, -70, -186, -84, -156, -94, -122); } }); form(g, oval(2, -206, 16, 11), WHITE[1], { dark: 0 }); form(g, P('M-104 -106Q0 -146 108 -106Q92 -72 2 -76Q-86 -72 -104 -106Z'), go(g, [c[1], c[2], c[2], c[3]], 0, -126, 0, -74), { dark: 5, shade: c[3] + '90' }); return;
    }
    const c = top === 5 ? GOLD : STRAW, b = main < 0 ? CLOTH[0] : CLOTH[main];
    form(g, P('M-72 -112C-80 -196 -44 -208 -2 -204C44 -208 82 -196 76 -112Q0 -88 -72 -112Z'), go(g, c, -60, -200, 70, -100), { dark: 11, shade: c[3] + '80', on: () => { line(g, 'M-56 -110Q-62 -160 -40 -200M-22 -104Q-26 -160 -14 -204M16 -104Q20 -160 12 -204M52 -110Q58 -160 40 -200', 4, c[2] + 'c0'); poly(g, '#ffffffa0', -60, -126, -58, -170, -40, -192, -30, -194, -44, -166, -44, -124); } });
    form(g, P('M-76 -140Q0 -112 80 -140L78 -110Q0 -84 -74 -110Z'), go(g, b, 0, -140, 0, -90), { dark: 5, shade: b[3] + '90', on: () => line(g, 'M-70 -132Q0 -106 74 -132', 4, '#ffffff80') });
    if (top > 2) at(g, 84, -138, .3, 1, () => lotus(g, .62, PINKS));
    form(g, P('M-158 -104C-130 -132 -92 -124 -74 -112Q0 -86 78 -112C98 -124 138 -132 162 -108C140 -80 70 -66 2 -66C-70 -66 -136 -78 -158 -104Z'), go(g, c, 0, -124, 0, -66), { dark: 7, shade: c[3] + '80', on: () => { line(g, 'M-140 -104Q-60 -76 2 -76Q74 -76 146 -106', 4, c[2]); line(g, 'M-120 -92l-14 -14M-84 -82l-8 -18M-40 -76l-4 -14M44 -76l4 -14M88 -84l8 -18M124 -94l14 -14', 4, c[2]); } });
  }
  function fork(g, x, y, a, k, c) { at(g, x, y, a, k, () => { form(g, P('M-8 -40H8V260H-8Z'), go(g, LEATHER, -8, 0, 8, 0), { dark: 0 }); for (const d of ['M-52 -132L-40 -142 -32 -130V-86Q-30 -64 -8 -62V-46C-40 -46 -52 -62 -52 -86Z', 'M52 -132L40 -142 32 -130V-86Q30 -64 8 -62V-46C40 -46 52 -62 52 -86Z', 'M-10 -146L0 -158 10 -146V-40H-10Z']) form(g, P(d), go(g, c, -40, -150, 40, -40), { dark: 0 }); }); }
  function farmer(g, o, k) {
    const { top, main } = o, skin = (x, y, X, Y) => ramp(g, x, y, X, Y, k[0], k[1], k[2]), sh = k[3] + 'a0', cloth = top === 5 ? [CLOTH[0], NAVY, CLOTH[2]][main] : DENIM;
    if (top > 2) at(g, 10, 218, 0, .92, () => U.SETS.farmer[main][top - 1][0](g)); fork(g, 432, 214, .12, 1.06, top > 3 ? GOLD : IRON);
    for (const [x, a] of [[258, .12], [356, -.12]]) { form(g, P(`M${x - 30} 380H${x + 30}L${x + 24} 446H${x - 24}Z`), go(g, cloth, x - 30, 380, x + 30, 440), { dark: 8, shade: cloth[3] + 'a0' }); at(g, x - 2, 452, a, 1.12, () => foot(g, k)); }
    // the arm with the fork, then body, dungarees, and the arm that holds his best lily up
    form(g, P('M362 268C394 268 424 290 434 320L406 342C392 324 376 316 356 314Z'), skin(360, 270, 430, 340), { dark: 9, shade: sh });
    const B = P('M236 262C222 300 214 368 238 398C270 416 346 416 376 398C400 366 390 300 374 262Z'); form(g, B, skin(230, 260, 390, 400), { dark: 12, shade: sh, on: () => {
      g.fillStyle = ramp(g, 0, 250, 0, 330, k[4], k[5], k[6]); g.fill(P('M250 250H360L350 330H258Z')); g.fillStyle = go(g, cloth, 230, 300, 390, 410); g.fill(P('M200 420V340C240 346 252 336 258 306H352C358 336 372 346 412 340V420Z')); line(g, 'M212 346Q252 344 258 306H352Q358 344 402 346', 5, cloth[3]); poly(g, '#ffffff40', 222, 350, 246, 350, 252, 408, 230, 408); line(g, 'M264 318H346', 4, cloth[0]); form(g, P('M280 336H330V366Q305 380 280 366Z'), go(g, cloth, 280, 330, 330, 376), { dark: 0, ink: 7 });
    } }); for (const [x, X] of [[246, 262], [366, 346]]) { line(g, `M${x} 262L${X} 312`, 22, darker(cloth[3])); line(g, `M${x} 262L${X} 312`, 12, cloth[1]); blob(g, X, 314, 9, 9, darker(GOLD[3])); blob(g, X, 313, 6.500, 6.500, GOLD[1]); }
    at(g, 428, 326, 0, 1, () => { g.scale(-1, 1); fist(g, k); });
    form(g, P('M252 266C220 262 180 268 150 246L134 278C168 312 214 318 250 312Z'), skin(140, 250, 250, 310), { dark: 9, shade: sh });
    if (top < 3) at(g, 116, 184, -.12, 1, () => { pad(g, .66); at(g, 0, -34, 0, 1, () => lotus(g, .94)); }); else at(g, 122, 198, -.1, 1, () => coin(g, 0, 0, 46)); at(g, 134, 248, 2.700, .92, () => foot(g, k));
    at(g, 306, 186, .04, .96, () => { head(g, { top: 0, main: -1, open: 0 }, k); straw(g, main, top); });
  }
  const id = (t, team) => t.join('') + (team || '');
  U.LOOKS.farmer = {
    whole: (t, team) => { const o = plan(t), k = HIDE[team ? 'bot' : 'you']; return keep('fw' + id(t, team), () => sheet(700, 700, g => finish(g, 700, rim(k), q => { const z = o.top === 5 && o.main === 1 ? [1.18, 24, 72] : o.top > 2 ? [1.26, 10, 40] : [1.32, 6, 20]; q.scale(z[0], z[0]); q.translate(z[1], z[2]); farmer(q, o, k); }))); },
    portrait: (t, team) => { const o = plan(t), k = HIDE[team ? 'bot' : 'you']; return keep('fp' + id(t, team), () => sheet(260, 260, g => finish(g, 260, rim(k), q => at(q, 128, o.top > 2 ? 186 : 176, 0, o.top > 2 ? .66 : .74, () => { form(q, P('M-112 190C-118 96 -80 66 0 66C80 66 120 96 114 190Z'), ramp(q, -60, 66, 60, 180, ...DENIM.slice(0, 3)), { dark: 10 }); head(q, { top: 0, main: -1, open: 0 }, k); straw(q, o.main, o.top); })))); }
  };

  // ---------- the farm in 3D: about .95 around the middle, tall things at the back, the farmer in front on the right ----------
  const T = window.THREE, F = window.FrogArt.tools, { put } = F, ball = new T.SphereGeometry(1, 14, 10), box = new T.BoxGeometry(1, 1, 1), rod = new T.CylinderGeometry(1, 1, 1, 16), cone = new T.ConeGeometry(1, 1, 12), gable = (() => { const h = new T.Shape(); h.moveTo(-.76, 0); h.lineTo(.76, 0); h.lineTo(0, .48); h.closePath(); return new T.ShapeGeometry(h); })(), bowl = new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const C = { wood: 0xb5733a, dark: 0x7a4722, soil: 0x5b3418, water: 0x35b6e0, leaf: 0x3fae3a, leaf2: 0x86d63c, gold: 0xffc12e, pale: 0xffda52, stone: 0xa9b6c4, slate: 0x6d7a89, white: 0xf4f6fa, red: 0xe5281f, blue: 0x4a7fd0 };
  const B = (g, c, x, y, z, w, h, d, o) => put(g, box, c, Object.assign({ p: [x, y, z], s: [w, h, d] }, o)), R = (g, c, x, y, z, r, h, o) => put(g, rod, c, Object.assign({ p: [x, y, z], s: [r, h, r] }, o)), O = (g, c, x, y, z, r, h, d, o) => put(g, ball, c, Object.assign({ p: [x, y, z], s: [r, h === undefined ? r : h, d === undefined ? r : d] }, o));
  function bloom(g, x, y, z, k, c) {
    const q = new T.Group(); q.position.set(x, y, z); q.scale.setScalar(k); g.add(q); for (const [n, r, tilt, h, col] of [[7, .2, .95, .36, c || C.gold], [5, .1, .42, .4, C.pale]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (n === 5 ? .3 : 0), p = put(q, ball, col, { s: [.13, h * .62, .065], p: [Math.sin(a) * r * 1.25, .17 + (n === 5 ? .08 : 0), Math.cos(a) * r * 1.25] }); p.rotation.set(tilt, a, 0, 'YXZ'); } O(q, 0xfff6c0, 0, .32, 0, .09); return q;
  }
  // a tall lotus: leaves in a ring on one stem, the flower on top
  function tree(g, x, z, k, flowers) {
    const q = new T.Group(); q.position.set(x, 0, z); q.scale.setScalar(k); g.add(q); R(q, 0x2c8a3a, 0, .4, 0, .075, .7);
    for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .3, l = put(q, ball, i % 2 ? C.leaf2 : C.leaf, { s: [.24, .045, .37], p: [Math.sin(a) * .4, .72 + (i % 2) * .07, Math.cos(a) * .4] }); l.rotation.set(.32, a, 0, 'YXZ'); }
    bloom(q, 0, .8, 0, 1.2); if (flowers > 1) for (const a of [1, -1.1, 3.1].slice(0, flowers - 1)) bloom(q, Math.sin(a) * .5, .78, Math.cos(a) * .5, .66);
  }
  const lilypad = (g, x, z, r) => O(g, C.leaf2, x, .2, z, r, .025, r, { flat: true });
  function pool(g, x, z, w, d, edge) { B(g, C.soil, x, .05, z, w + .1, .1, d + .1); B(g, C.water, x, .13, z, w - .12, .1, d - .12, { flat: true }); if (edge) for (const [a, b, c, e] of [[0, d / 2, w, .13], [0, -d / 2, w, .13], [w / 2, 0, .13, d], [-w / 2, 0, .13, d]]) B(g, edge, x + a, .13, z + b, c, .26, e); lilypad(g, x - w * .28, z + d * .24, .15); lilypad(g, x + w * .27, z - d * .1, .12); }
  const rim3 = (g, w, d, z, f) => { for (let i = 0; i < 4; i++) for (const e of [-1, 1]) f(-w / 2 + w * (i + .5) / 4, z + e * d / 2); for (let i = 0; i < 3; i++) for (const e of [-1, 1]) f(e * w / 2, z - d / 2 + d * (i + .5) / 3); };
  function box3(g, x, z, k, c, turn) { const q = new T.Group(); q.position.set(x, 0, z); q.rotation.y = turn || 0; q.scale.setScalar(k); g.add(q); B(q, c || C.wood, 0, .2, 0, .5, .4, .5); B(q, C.dark, 0, .4, 0, .4, .03, .4, { flat: true }); bloom(q, 0, .36, 0, .75); }
  const coin3 = (g, x, y, z, r, tilt) => { const c = put(g, rod, C.gold, { p: [x, y, z], s: [r, .09, r] }), i = put(g, rod, C.pale, { p: [x, y, z], s: [r * .66, .11, r * .66], flat: true }); c.rotation.x = i.rotation.x = tilt === undefined ? 1.15 : tilt; };
  // the barn his machines live in: a red one, a green one with a silo, and a white one with gold
  function barn(g, n) {
    const wall = [0xd23a2c, 0x3f9a44, C.white][n], trim = n === 2 ? C.gold : C.white, roof = [0x7a4632, 0x2f5a78, 0x18a8a4][n], x = -.2, z = -.42, w = 1.12, h = .74; B(g, n === 2 ? 0xdfe5ee : C.soil, -.15, .05, -.25, 1.65, .1, 1.35);
    B(g, wall, x, .1 + h / 2, z, w, h, .84); put(g, F.once('barnfront', () => { const q = new T.Shape(); q.moveTo(-.56, 0); q.lineTo(-.42, .34); q.lineTo(0, .56); q.lineTo(.42, .34); q.lineTo(.56, 0); q.closePath(); return new T.ExtrudeGeometry(q, { depth: .84, bevelEnabled: false }); }), wall, { p: [x, .1 + h, z - .42] });
    for (const e of [-1, 1]) { const a = B(g, roof, x + e * .54, 1.03, z, .42, .08, 1), b = B(g, roof, x + e * .22, 1.33, z, .52, .08, 1); a.rotation.z = -e * 1.16; b.rotation.z = -e * .5; }
    B(g, 0x2a1a10, x, .38, z + .425, .56, .56, .03, { flat: true }); for (const e of [-1, 1]) { const d = new T.Group(); d.position.set(x + e * .29, .38, z + .45); d.rotation.y = e * .75; g.add(d); B(d, wall, e * .15, 0, 0, .3, .56, .05); B(d, trim, e * .15, 0, .03, .3, .06, .02, { flat: true }); for (const y of [-.25, .25]) B(d, trim, e * .15, y, .03, .3, .05, .02, { flat: true }); }
    B(g, trim, x, .69, z + .44, .68, .07, .05); for (const e of [-1, 1]) B(g, trim, x + e * .54, .46, z + .43, .07, .74, .04); O(g, trim, x, 1.02, z + .43, .15, .15, .03); O(g, 0x2a1a10, x, 1.02, z + .45, .1, .1, .03, { flat: true });
    // straw bales, and what the harvest is worth
    const bale = (X, Z, k, a) => { const q = new T.Group(); q.position.set(X, .1 + .15 * k, Z); q.rotation.y = a; q.scale.setScalar(k); g.add(q); const o = put(q, rod, 0xf0c84c, { s: [.19, .36, .19] }); o.rotation.z = 1.571; for (const e of [-1, 1]) { const c = put(q, rod, 0xc99a2c, { s: [.12, .02, .12], p: [e * .185, 0, 0], flat: true }); c.rotation.z = 1.571; } }; bale(-.82, .3, 1, .5); if (n) bale(-.5, .38, .8, -.4);
    if (n) { R(g, n === 2 ? C.gold : 0xb9c4d0, .62, .62, -.62, .25, 1.1); O(g, n === 2 ? 0xffe27a : 0xe4ebf2, .62, 1.17, -.62, .25, .2, .25); for (const y of [.4, .8]) R(g, n === 2 ? 0xc97a10 : 0x7f8c9c, .62, y, -.62, .262, .05); } else for (let i = 0; i < 4; i++) B(g, 0xf0dfbe, .42 + i * .13, .24, -.5, .05, .32, .05);
    if (n === 2) { coin3(g, x, 1.52, z + .5, .17, 1.57); for (const [X, Z] of [[-.86, -.1], [.5, .2]]) bloom(g, X, .16, Z, .62); R(g, 0x8a98a8, x, 1.8, z - .2, .025, .5); B(g, C.red, x + .15, 1.95, z - .2, .28, .18, .03); }
  }
  const FARMS = [
    [g => { pool(g, 0, -.35, .8, .95, C.stone); pool(g, -.55, -.1, .85, 1.2, C.gold); for (const [x, z, k] of [[-.62, -.36, .86], [.26, -.52, .82]]) tree(g, x, z, k, 2); bloom(g, -.72, .16, .34, .6); bloom(g, -.3, .16, .28, .5); },
      g => { B(g, C.slate, -.15, .08, -.3, 1.6, .16, 1.15); B(g, C.stone, -.2, .5, -.4, 1.2, .8, .8); B(g, 0x263140, -.2, .34, .01, .3, .5, .06, { flat: true }); R(g, C.stone, .42, .95, -.6, .2, 1.1); R(g, C.gold, .42, 1.2, -.6, .215, .2); const p = B(g, 0x2f5f9e, -.45, 1.02, -.42, .85, .06, .8); p.rotation.z = .4; bloom(g, -.12, .8, 0, 1.25); box3(g, -.72, .38, .74); },
      g => {                                                         // one giant golden lotus in a pond of white stone
        R(g, C.white, -.12, .1, -.28, .92, .2); R(g, C.gold, -.12, .2, -.28, .86, .07); R(g, C.water, -.12, .235, -.28, .78, .04, { flat: true }); for (const a of [.5, 2.4, 3.9, 5.4]) O(g, C.leaf2, -.12 + Math.sin(a) * .56, .27, -.28 + Math.cos(a) * .52, .2, .03, .2, { flat: true });
        R(g, 0x2c8a3a, -.12, .5, -.32, .11, .6); for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .2, l = put(g, ball, i % 2 ? C.leaf2 : C.leaf, { s: [.2, .05, .36], p: [-.12 + Math.sin(a) * .36, .6, -.32 + Math.cos(a) * .36] }); l.rotation.set(.35, a, 0, 'YXZ'); }
        bloom(g, -.12, .74, -.32, 2.35); O(g, 0xfff6c8, -.12, 1.16, -.32, .15, .15, .15, { flat: true }); for (const [x, z] of [[-.78, .22], [.5, .24], [-.86, -.7]]) bloom(g, x, .22, z, .6); }],
    [g => {                                                          // the bank: a china frog that eats coins
      const q = new T.Group(), a = 0x35cdb6; B(g, C.wood, -.15, .07, -.3, 1.55, .14, 1.2); B(g, C.dark, -.15, .15, -.3, 1.35, .04, 1, { flat: true }); q.position.set(-.18, .16, -.32); q.rotation.y = -.62; g.add(q);
      O(q, a, 0, .5, 0, .66, .52, .54); for (const e of [-1, 1]) { O(q, a, e * .34, .94, .1, .22); O(q, C.white, e * .34, .97, .19, .16); O(q, 0x10242c, e * .33, .98, .315, .075, .085, .05, { flat: true }); O(q, a, e * .5, .08, .34, .22, .12, .26); }
      put(q, F.once('banksmile', () => { const p = []; for (let i = 0; i <= 10; i++) { const x = -.36 + i * .072, y = .4 + x * x * 1.1; p.push(V3(x, y, .54 * Math.sqrt(1 - (x / .66) ** 2 - ((y - .5) / .52) ** 2) + .005)); } return new T.TubeGeometry(new T.CatmullRomCurve3(p), 16, .024, 6); }), 0x0b5560, { flat: true }); B(q, 0x0b3f48, 0, 1.0, -.1, .4, .06, .12, { flat: true }); const c = put(q, rod, C.gold, { p: [0, 1.2, -.1], s: [.24, .08, .24] }), d = put(q, rod, C.pale, { p: [0, 1.2, -.1], s: [.16, .1, .16], flat: true }); c.rotation.x = d.rotation.x = 1.57; for (const [x, z] of [[.62, .5], [.7, .3]]) coin3(g, x - .1, .19, z - .1, .13, 0); },
      g => {                                                         // a town bank with golden columns
        B(g, C.slate, -.15, .08, -.3, 1.6, .16, 1.2); B(g, C.blue, -.15, .56, -.42, 1.3, .84, .8); B(g, 0x1b2c52, -.15, .42, .0, .34, .52, .05, { flat: true }); for (const x of [-.56, .26]) { B(g, 0xffe27a, x, .56, 0, .22, .3, .05, { flat: true }); B(g, 0x1b2c52, x, .56, .01, .03, .3, .06, { flat: true }); }
        for (const x of [-.78, -.38, .08, .48]) { R(g, C.gold, x, .56, .14, .075, .8); B(g, C.white, x, .2, .14, .22, .08, .22); } B(g, C.white, -.15, 1.02, -.24, 1.55, .13, 1.06); const p = put(g, F.once('farmfront', () => { const s = new T.Shape(); s.moveTo(-.76, 0); s.lineTo(.76, 0); s.lineTo(0, .5); s.closePath(); return new T.ExtrudeGeometry(s, { depth: .9, bevelEnabled: false }); }), 0x2f5f9e, { p: [-.15, 1.08, -.68] }); coin3(g, -.15, 1.27, .24, .19, 1.57); for (const e of [-1, 1]) coin3(g, .5, .2 + (e + 1) * .045, .42, .14, 0); },
      g => {                                                         // the vault: its round door open, the gold pouring out
        const night = 0x33405e; B(g, C.slate, -.15, .08, -.3, 1.65, .16, 1.25); B(g, night, -.2, .72, -.45, 1.3, 1.12, .8); for (const x of [-.81, .41]) for (const y of [.24, 1.2]) B(g, C.gold, x, y, -.08, .17, .17, .12); B(g, C.gold, -.2, 1.31, -.45, 1.4, .1, .9);
        const w = (c, z, rr, h, o) => { const m = put(g, rod, c, Object.assign({ p: [-.2, .74, z], s: [rr, h, rr] }, o)); m.rotation.x = 1.57; }; w(C.gold, -.03, .5, .12); w(0x4a2a08, .035, .4, .02, { flat: true });
        for (const [x, y, z, t] of [[-.38, .56, .06, 1.2], [-.05, .6, .07, 1.3], [-.2, .72, .06, 1.4], [-.44, .24, .22, .2], [-.12, .24, .24, .1], [.1, .24, .16, -.2], [-.28, .33, .18, .3], [-.3, .22, .42, 0], [0, .22, .44, 0]]) coin3(g, x, y, z, .16, t);
        const D = new T.Group(); D.position.set(.32, .74, .02); D.rotation.y = .95; g.add(D); const v = (c, x, z, rr, h, o) => { const m = put(D, rod, c, Object.assign({ p: [x, 0, z], s: [rr, h, rr] }, o)); m.rotation.x = 1.57; }; v(C.stone, .44, 0, .46, .12); v(C.gold, .44, .05, .3, .06); v(night, .44, .075, .2, .06, { flat: true }); for (const a of [0, 1.05, 2.1]) { const b = B(D, C.pale, .44, 0, .12, .5, .06, .05); b.rotation.z = a; }
        coin3(g, -.2, 1.66, -.4, .3, 1.35); for (const e of [-1, 1]) bloom(g, -.2 + e * .5, 1.34, -.4, .55); }],
    [g => barn(g, 0), g => barn(g, 1), g => barn(g, 2)]
  ];
  const lead = window.FrogArt.lead, V3 = (x, y, z) => new T.Vector3(x, y, z);
  function farm(tiers) {
    const g = new T.Group(), m = lead(tiers), top = tiers[m]; if (top > 2) { const q = new T.Group(); FARMS[m][top - 3](q); q.rotation.y = m || top > 3 ? .42 : 0; q.position.set(m || top > 3 ? .02 : 0, 0, m || top > 3 ? -.12 : 0); g.add(q); } else { pool(g, -.12, -.25, 1.35, 1.1, C.wood); tree(g, -.12, -.3, 1.08, 1 + tiers[0]); }
    // the small extras of a path that is not (or not yet) the main one: stones, logs, crates
    if (top < 3) {
      if (tiers[0]) rim3(g, 1.5, 1.25, -.25, (x, z) => O(g, tiers[0] > 1 ? C.gold : C.stone, x - .12, .1, z, .15, .13, .14));
      if (tiers[1]) for (let i = 0; i < 5; i++) { const x = -.72 + i * .3; R(g, C.dark, x, .17, .42, .11, .34); R(g, tiers[1] > 1 ? C.gold : 0xf0b070, x, .345, .42, .085, .02, { flat: true }); }
    }
    if (tiers[2] && m !== 2 || tiers[2] && top < 3) { box3(g, -.78, .5, .62, tiers[2] > 1 ? 0x4fb8e0 : 0, .3); if (tiers[2] > 1) box3(g, .72, -.62, .62, 0x4fb8e0, -.2); }
    return g;
  }
  // the farmer: the frog's own parts in dungarees, with a straw hat
  function parts(tiers, team) {
    const q = window.FrogArt.parts([0, 0, 0], team), m = lead(tiers), top = tiers[m], cloth = top === 5 ? [0xe03a2e, 0x3056b0, 0x18a8a4][m] : 0x3a72d8, hat = new T.Group(), col = top === 5 ? 0xffc21f : 0xf6cf5c, y = 0;
    q.body.children.forEach((o, i) => { if (!i) o.material.color.set(cloth); }); for (const e of [-1, 1]) put(q.body, ball, cloth, { s: [.25, .2, .27], p: [e * .47, .2, -.3] });
    hat.position.set(0, .7, -.2); hat.rotation.x = -.34; q.head.add(hat); const trade = top > 2 && m, dressed = top === 5;
    if (trade === 1) {                                               // the banker: a bowler, then a top hat, with a bow tie and an eyeglass
      const felt = top === 5 ? 0x262c44 : 0x5a3a28; put(hat, rod, felt, { s: [.56, .07, .5] }); if (dressed) { put(hat, F.once('tophat', () => new T.CylinderGeometry(.39, .32, .56, 22)), felt, { p: [0, .3, 0] }); put(hat, rod, C.gold, { s: [.345, .12, .345], p: [0, .1, 0] }); } else { put(hat, ball, felt, { s: [.38, .42, .36], p: [0, .08, 0] }); put(hat, rod, C.gold, { s: [.39, .1, .37], p: [0, .09, 0] }); }
      const [x, yy, z] = window.FrogArt.PIVOT.lid[1], n = V3(-.06, .66, .75).normalize(), t = put(q.head, F.once('eyeglass', () => new T.TorusGeometry(.225, .04, 7, 20)), C.gold); t.position.set(x, yy, z).addScaledVector(n, .08); t.quaternion.setFromUnitVectors(V3(0, 0, 1), n); for (const e of [-1, 1]) put(q.body, ball, C.red, { s: [.14, .1, .07], p: [e * .13, .2, .5] }); put(q.body, ball, C.gold, { s: [.06, .06, .06], p: [0, .2, .54] });
    } else if (trade === 2) {                                        // the trader: a shopkeeper's flat cap, then a white hat with a teal band
      if (dressed) { put(hat, rod, C.white, { s: [.64, .06, .56] }); put(hat, F.once('fedora', () => new T.CylinderGeometry(.29, .39, .34, 22)), C.white, { p: [0, .18, 0] }); put(hat, ball, C.white, { s: [.29, .1, .29], p: [0, .35, 0] }); put(hat, rod, 0x18a8a4, { s: [.39, .13, .39], p: [0, .09, 0] }); put(hat, ball, C.gold, { s: [.08, .08, .05], p: [0, .1, .39] }); }
      else { const cap = 0x18a8a4; put(hat, ball, cap, { s: [.52, .24, .48], p: [0, .08, 0] }); put(hat, ball, 0x0c6e74, { s: [.36, .05, .26], p: [0, -.02, .4] }).rotation.x = .3; put(hat, ball, C.white, { s: [.07, .05, .07], p: [0, .31, 0] }); for (const e of [-1, 0, 1]) put(hat, ball, 0x0c6e74, { s: [.02, .235, .47], p: [e * .2, .085, 0], flat: true }); }
    } else { put(hat, rod, col, { s: [.62, .06, .56] }); put(hat, rod, 0xd9a53a, { s: [.5, .075, .45], flat: true }); put(hat, ball, col, { s: [.36, .34, .34], p: [0, .08, 0] }); put(hat, rod, top ? [C.red, C.blue, 0x18b6b0][m] : C.red, { s: [.375, .12, .355], p: [0, .1, 0] }); if (top > 2) bloom(hat, .3, .12, .2, .62, dressed ? 0xff6fae : 0xffffff); }
    return q;
  }
  // ---------- his machines, looking along +z. In parts, so wheels roll, the blades turn and the driver bobs. n: 0 tractor, 1 harvester, 2 the golden one ----------
  const RIGS = [{ big: [.34, -.3, .33], small: [.19, .42, .27], reel: [.24, .82, .5], seat: [0, .72, -.26], pipe: [.17, .98, .3], size: .98 }, { big: [.31, .32, .4], small: [.2, -.5, .34], reel: [.3, .86, .72], seat: [0, .98, .3], pipe: [-.24, 1.2, -.5], size: 1.05 }, { big: [.38, .3, .5], small: [.27, -.52, .44], reel: [.38, .98, .9], seat: [0, 1.14, .24], pipe: [-.3, 1.42, -.46], size: 1.14 }];
  function wheel3(rr, w, c) { const g = new T.Group(), q = (col, a, h, o) => { const m = put(g, rod, col, Object.assign({ s: [a, h, a] }, o)); m.rotation.z = 1.571; return m; }; q(0x2c2f38, rr, w); q(c, rr * .58, w + .03); q(0x2c2f38, rr * .16, w + .05, { flat: true }); for (let i = 0; i < 10; i++) { const a = i * .6283; B(g, 0x43485a, 0, Math.cos(a) * rr, Math.sin(a) * rr, w * .96, rr * .16, rr * .2).rotation.x = a; } for (let i = 0; i < 5; i++) { const a = i * 1.2566; B(g, 0xfff2b0, 0, Math.cos(a) * rr * .36, Math.sin(a) * rr * .36, w + .05, rr * .13, rr * .13, { flat: true }); } return g; }
  function rigPart(name, n) {
    const g = new T.Group(), Q = RIGS[n], paint = [0xe0342a, 0x3fa048, C.gold][n], deep = [0x9c1c18, 0x246a34, 0xc97a10][n], trim = [C.gold, C.gold, 0xe0342a][n];
    if (name === 'big' || name === 'small') { const w = wheel3(Q[name][0], name === 'big' ? .19 : .14, trim); g.add(w); }
    else if (name === 'reel') {                                      // it turns round its own axle, right in front
      const W = Q.reel[2], rr = Q.reel[0], pole = put(g, rod, 0x5b6474, { s: [rr * .3, W * 2, rr * .3] }); pole.rotation.z = 1.571; for (const e of [-1, 1]) { const d = put(g, rod, trim, { s: [rr * .72, .05, rr * .72], p: [e * W * .97, 0, 0] }); d.rotation.z = 1.571; }
      const m = n === 2 ? 6 : 5; for (let i = 0; i < m; i++) { const a = i / m * 6.283, q = new T.Group(); q.rotation.x = a; g.add(q); B(q, n ? 0xe4ebf2 : C.wood, 0, rr * .84, 0, W * 1.9, rr * .24, .05); if (n) for (let k = 0; k < (n === 2 ? 7 : 5); k++) put(q, cone, n === 2 ? 0xfff6dc : 0xcfd8e2, { p: [(k / (n === 2 ? 6 : 4) - .5) * W * 1.7, rr * 1.02, 0], s: [.06, rr * .42, .05] }); }
    } else if (name === 'driver') {                                  // a small frog in a straw hat, both hands on the wheel
      const skin = 0x6cc63a; O(g, 0x3a72d8, 0, .1, 0, .17, .19, .15); O(g, skin, 0, .36, .02, .21, .17, .19); for (const e of [-1, 1]) { O(g, skin, e * .11, .5, .05, .085); O(g, C.white, e * .11, .515, .085, .064, .064, .05); O(g, 0x16200f, e * .1, .515, .128, .03, .036, .02, { flat: true }); O(g, skin, e * .17, .16, .17, .06, .055, .13); }
      B(g, 0x2f7a2c, 0, .3, .2, .2, .02, .03, { flat: true }); R(g, n === 2 ? C.gold : 0xf6cf5c, 0, .575, -.03, .27, .035); O(g, n === 2 ? C.gold : 0xf6cf5c, 0, .6, -.03, .16, .13, .16); R(g, 0x18a8a4, 0, .615, -.03, .165, .05);
    } else if (!n) {                                                 // the tractor: a long bonnet, a seat with mudguards, a row of blades in front
      B(g, paint, 0, .5, .3, .42, .34, .72); O(g, paint, 0, .67, .3, .21, .06, .36); B(g, deep, 0, .48, .67, .36, .28, .04, { flat: true }); for (const y of [.42, .5, .58]) B(g, 0xffe9a8, 0, y, .695, .28, .03, .02, { flat: true }); for (const e of [-1, 1]) { O(g, 0xfffbe0, e * .15, .63, .67, .065, .065, .04); for (let i = 0; i < 3; i++) B(g, deep, e * .215, .5, .16 + i * .13, .02, .18, .06, { flat: true }); const m = put(g, F.once('mudguard', () => new T.CylinderGeometry(.4, .4, .24, 14, 1, false, -1.5, 3)), paint, { p: [e * .36, .34, -.3] }); m.rotation.set(1.571, 0, 1.571, 'ZYX'); }
      B(g, deep, 0, .42, -.26, .46, .22, .5); B(g, 0x2c2f38, 0, .56, -.32, .36, .1, .32); B(g, 0x2c2f38, 0, .72, -.5, .36, .3, .08); R(g, 0x8a98a8, .15, .84, .3, .045, .42); R(g, 0x2c2f38, .15, 1.04, .3, .06, .06); for (const e of [-1, 1]) B(g, 0x8a98a8, e * .3, .26, .62, .05, .06, .44);
      const s = put(g, F.once('steering', () => new T.TorusGeometry(.12, .022, 6, 16)), 0x2c2f38, { p: [0, .86, -.04] }); s.rotation.x = -.9;
    } else {                                                         // the harvesters: a tall body full of grain, a glass cab in front, a pipe at the side
      const k = n === 2 ? 1.18 : 1; B(g, paint, 0, .6 * k, -.22, .74 * k, .52 * k, .98 * k); B(g, deep, 0, .9 * k, -.36, .8 * k, .1, .74 * k); B(g, 0xf4c84a, 0, .95 * k, -.36, .66 * k, .06, .6 * k, { flat: true }); for (const [x, z] of [[-.14, -.3], [.12, -.45], [.02, -.2]]) O(g, 0xffd84a, x * k, .96 * k, z * k, .16, .1, .16);
      for (const e of [-1, 1]) { B(g, trim, e * .375 * k, .56 * k, -.22, .025, .1, .94 * k, { flat: true }); for (let i = 0; i < 3; i++) B(g, deep, e * .375 * k, .74 * k, -.52 + i * .16, .025, .13, .09, { flat: true }); O(g, 0xfffbe0, e * .24 * k, .5 * k, .5 * k, .07, .07, .04); }
      B(g, paint, 0, .56 * k, .36 * k, .56 * k, .36 * k, .3 * k); for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) R(g, trim, x * .25 * k, 1.12 * k, (.27 + z * .2) * k, .025, .62); B(g, trim, 0, 1.44 * k, .27 * k, .62 * k, .07, .52 * k); B(g, 0xa4e8f8, 0, .86 * k, .49 * k, .46 * k, .22, .025, { flat: true });
      const p = R(g, paint, -.36 * k, 1.06 * k, -.3, .075, .56); void p; const q = R(g, paint, -.52 * k, 1.32 * k, -.3, .07, .44); q.rotation.z = 1.2; R(g, 0x5b6474, Q.pipe[0] * -1.05, 1.08 * k, -.56, .05, .42); for (const e of [-1, 1]) B(g, 0x8a98a8, e * .26, .36 * k, .66 * k, .07, .09, .56); B(g, deep, 0, .3 * k, .72 * k, Q.reel[2] * 1.5, .16, .12);
      if (n === 2) { for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const c = put(g, cone, 0xfff6dc, { p: [e * .5, .82, -.62 + i * .3], s: [.075, .28, .075] }); c.rotation.z = -e * .9; } coin3(g, 0, .74, .54, .14, 1.571); B(g, C.red, 0, 1.76, .3, .1, .14, .5); }
    }
    g.userData.edge = name === 'driver' ? .05 : .045; g.userData.bold = 3; return g;
  }
  // a white duck with a red cap: body, head, one wing, one foot
  function duckPart(name) {
    const g = new T.Group(), w = 0xfdfdf6, o = 0xffa02a;
    if (name === 'body') { O(g, w, 0, 0, 0, .2, .17, .27); O(g, w, 0, .08, -.25, .09, .07, .13).rotation.x = .7; } else if (name === 'wing') O(g, 0xe6ecf2, 0, -.02, -.04, .045, .11, .19); else if (name === 'foot') { R(g, o, 0, .04, 0, .022, .1); O(g, o, 0, 0, .04, .065, .022, .09); }
    else { R(g, w, 0, .07, 0, .08, .18); O(g, w, 0, .2, .03, .15, .14, .15); O(g, o, 0, .19, .22, .085, .035, .14); for (const e of [-1, 1]) { O(g, 0x16200f, e * .1, .275, .1, .032, .036, .03, { flat: true }); } R(g, 0xe0342a, 0, .06, 0, .095, .055); O(g, 0xe0342a, 0, .335, -.06, .075, .05, .075); }
    g.userData.edge = .034; g.userData.bold = 3; return g;
  }
  // what lies on the ground waiting to be picked up; bow: a rainbow lily
  const HUES = [0xff5a48, 0xffa62c, 0xffe04a, 0x5fd63c, 0x3cb8ff, 0x7c6cff, 0xe070ff];
  function bowLily() { const g = new T.Group(); O(g, 0x3fae3a, 0, .05, .04, .54, .05, .5); const q = new T.Group(); q.position.y = .06; q.scale.setScalar(1.2); g.add(q); for (const [n, rr, tilt, h] of [[7, .2, .95, .36], [7, .1, .42, .4]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (h > .38 ? .45 : 0), p = put(q, ball, HUES[(i + (h > .38 ? 3 : 0)) % 7], { s: [.13, h * .62, .065], p: [Math.sin(a) * rr * 1.5, h * .55 + .03, Math.cos(a) * rr * 1.5] }); p.rotation.set(tilt, a, 0, 'YXZ'); } O(q, 0xffffff, 0, .22, 0, .1, .1, .1, { flat: true }); return g; }
  function lily(big) { const g = new T.Group(); if (big) { box3(g, 0, 0, 1.15); return g; } O(g, 0x3fae3a, 0, .05, .04, .46, .05, .42); bloom(g, 0, .06, 0, .95); return g; }
  // a bug turned to gold, in two poses
  function goldBug3(step) {
    const g = new T.Group(); O(g, C.gold, 0, .3, 0, .3, .26, .33); O(g, 0xfff3b4, -.08, .46, .08, .1, .05, .12, { flat: true }); O(g, 0xffe27a, 0, .3, .29, .2, .17, .14);
    for (const e of [-1, 1]) { O(g, 0xfffbe0, e * .12, .4, .34, .085, .095, .06); O(g, 0x8a5414, e * .11, .39, .392, .035, .045, .02, { flat: true }); const a = R(g, 0xe89a14, e * .13, .62, .2, .022, .24); a.rotation.z = -e * .5; O(g, 0xfff3b4, e * .19, .74, .2, .05); for (let i = 0; i < 3; i++) { const l = R(g, 0xe89a14, e * .33, .12, -.18 + i * .18, .035, .26); l.rotation.set((i + (e > 0 ? step : !step) & 1 ? .4 : -.4), 0, e * .7); } }
    g.userData.edge = .045; return g;
  }
  window.FarmArt = { goldBug3, farm, parts, lily, bowLily, rigPart, duckPart, RIGS, AT: [.5, 0, .5], SIZE: .66 };
})();
