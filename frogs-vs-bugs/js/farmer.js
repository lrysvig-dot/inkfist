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
  U.SETS.farmer = [
    [[g => { plant(g, 100, 190, .72); plant(g, 200, 104, .86); }], [g => { plant(g, 90, 84, .7); plant(g, 212, 84, .7); plant(g, 86, 212, .74); plant(g, 214, 212, .74); star(g, 150, 30, 20); star(g, 150, 150, 16); }], [g => { for (const [x, y, s] of [[60, 78, .6], [150, 58, .64], [240, 78, .6], [38, 158, .6], [262, 158, .6], [104, 136, .66], [196, 136, .66], [76, 230, .66], [224, 230, .66], [150, 206, .86]]) at(g, x, y, 0, 1, () => lotus(g, s)); }], [g => { crate(g, 150, 88, .92, 1); crate(g, 76, 204, .92, 1); crate(g, 224, 204, .92, 1); }], [dome, 1]],
    [[g => { ring(g, () => at(g, 150, 160, 0, 1, () => lotus(g, 1.04, LEAF))); plus(g, 246, 56, 32); plus(g, 40, 76, 22); }], [g => { at(g, 124, 186, 0, 1, () => lotus(g, 1.14)); coin(g, 236, 66, 54); star(g, 66, 60, 26); star(g, 144, 34, 15); }], [frogBank], [g => { hand(g, 150, 232, .02, 2.3, -1); for (let i = 0; i < 4; i++) at(g, 150 + (i % 2 ? 5 : -3), 168 - i * 24, 0, 1, () => { g.scale(1, .5); coin(g, 0, 0, 64); }); coin(g, 156, 48, 46, .2); }], [safe, 1]],
    [[g => { form(g, P('M10 250C6 200 50 190 66 164C90 130 130 138 150 124C182 118 214 136 230 164C262 182 296 206 290 250C270 276 30 278 10 250Z'), go(g, SOIL, 0, 124, 0, 270), { dark: 14, shade: SOIL[3] + '90', on: () => { for (const [x, y, r] of [[80, 210, 13], [150, 168, 10], [214, 218, 14], [130, 240, 9], [244, 206, 8]]) blob(g, x, y, r, r * .7, SOIL[0]); } }); sprout(g, 150, 138, 1.16, 0); sprout(g, 72, 184, .84, -.24); sprout(g, 232, 184, .84, .24); }], [g => { for (let i = 0; i < 3; i++) at(g, 150, 154, i * 2.0944, 1, () => form(g, P('M-88 -78A118 118 0 0162 -100L74 -132 128 -70 52 -48 58 -74A88 88 0 00-66 -58Z'), go(g, LEAF, -80, -130, 100, -40), { dark: 7, shade: LEAF[3] + '80' })); at(g, 150, 164, 0, 1, () => lotus(g, .78)); }], [stall], [g => { crate(g, 178, 78, .9, 1); crate(g, 92, 190, 1.05, 1); sack(g, 218, 212, 1.02); }], [temple, 1]]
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
  const FARMS = [
    [g => { pool(g, 0, -.35, .8, .95, C.stone); pool(g, -.55, -.1, .85, 1.2, C.gold); for (const [x, z, k] of [[-.62, -.36, .86], [.26, -.52, .82]]) tree(g, x, z, k, 2); bloom(g, -.72, .16, .34, .6); bloom(g, -.3, .16, .28, .5); },
      g => { B(g, C.slate, -.15, .08, -.3, 1.6, .16, 1.15); B(g, C.stone, -.2, .5, -.4, 1.2, .8, .8); B(g, 0x263140, -.2, .34, .01, .3, .5, .06, { flat: true }); R(g, C.stone, .42, .95, -.6, .2, 1.1); R(g, C.gold, .42, 1.2, -.6, .215, .2); const p = B(g, 0x2f5f9e, -.45, 1.02, -.42, .85, .06, .8); p.rotation.z = .4; bloom(g, -.12, .8, 0, 1.25); box3(g, -.72, .38, .74); },
      g => { R(g, C.slate, -.12, .1, -.28, .84, .2); R(g, C.white, -.12, .36, -.28, .7, .42); R(g, C.gold, -.12, .58, -.28, .74, .08); const d = put(g, bowl, 0x8fdcf4, { p: [-.12, .6, -.28], s: [.66, .75, .66] }); for (const [x, y, z, k] of [[-.4, .86, 0, .7], [.14, .9, .02, .75], [-.12, 1.1, -.12, .95]]) bloom(g, x, y, z, k); for (const e of [-1, 1]) R(g, 0x3f9fe8, -.12 + e * .74, .25, .05, .12, .5); box3(g, -.72, .5, .6); }],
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
    [g => { B(g, C.wood, -.15, .06, -.25, 1.6, .12, 1.25); for (const x of [-.78, .48]) for (const z of [-.7, .1]) R(g, C.dark, x, .55, z, .06, 1); B(g, C.dark, -.15, .3, .05, 1.2, .5, .34); for (const x of [-.55, -.15, .25]) bloom(g, x, .5, .08, .78); for (let i = 0; i < 6; i++) { const a = B(g, i % 2 ? C.white : C.red, -.75 + i * .24, 1.1, -.32, .24, .07, 1.05); a.rotation.x = .28; } box3(g, -.72, .58, .56, 0x4fb8e0, .3); },
      g => { B(g, C.stone, -.15, .08, -.25, 1.65, .16, 1.3); B(g, C.white, -.15, .5, -.45, 1.3, .75, .7); for (const x of [-.55, -.15, .25]) box3(g, x, .12, .62, x < -.5 ? 0x4fb8e0 : 0); for (const e of [-1, 1]) { const r = B(g, e < 0 ? 0xb81a16 : C.red, -.15 + e * .4, 1.12, -.45, .96, .1, 1); r.rotation.z = -e * .62; } put(g, gable, 0xf6e6c8, { p: [-.15, .86, -.06], flat: true }); coin3(g, -.15, 1.08, .02, .19, 1.57); for (let i = 0; i < 6; i++) { const a = B(g, i % 2 ? C.white : C.red, -.75 + i * .24, .88, .02, .24, .06, .42); a.rotation.x = .5; } for (const [x, c] of [[-.85, 0xff4fa0], [.58, C.gold]]) { R(g, C.dark, x, 1.2, -.3, .03, .9); B(g, c, x + .16, 1.52, -.3, .3, .2, .03); } },
      g => {                                                         // the exchange: white stone, golden columns, a teal roof and flags
        const teal = 0x18a8a4, deep = 0x0c6e74; B(g, 0xdfe5ee, -.15, .07, -.25, 1.7, .14, 1.35); B(g, C.white, -.15, .18, -.3, 1.5, .12, 1.15); B(g, deep, -.15, .6, -.5, 1.2, .8, .6); B(g, 0xffe27a, -.15, .5, -.18, .3, .56, .05, { flat: true });
        for (const x of [-.74, -.35, .05, .44]) { R(g, C.white, x, .62, .08, .1, .74); R(g, C.gold, x, .98, .08, .13, .08); R(g, C.gold, x, .27, .08, .13, .08); } B(g, C.white, -.15, 1.08, -.25, 1.55, .14, 1.05); for (const e of [-1, 1]) { const r = B(g, e < 0 ? deep : teal, -.15 + e * .4, 1.38, -.25, .92, .1, 1.12); r.rotation.z = -e * .52; } put(g, gable, C.white, { p: [-.15, 1.14, .16], flat: true }); coin3(g, -.15, 1.33, .24, .22, 1.57);
        for (const [x, c] of [[-.86, C.red], [.56, C.gold]]) { R(g, 0x8a98a8, x, 1.35, -.6, .03, 1); O(g, C.gold, x, 1.88, -.6, .06); B(g, c, x + .17, 1.68, -.6, .32, .22, .03); } for (const [x, z] of [[-.55, .3], [-.15, .36], [.22, .3]]) bloom(g, x, .22, z, .62); }]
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
  // what lies on the ground waiting to be picked up
  function lily(big) { const g = new T.Group(); if (big) { box3(g, 0, 0, 1.15); return g; } O(g, 0x3fae3a, 0, .05, .04, .46, .05, .42); bloom(g, 0, .06, 0, .95); return g; }
  window.FarmArt = { farm, parts, lily, AT: [.5, 0, .5], SIZE: .66 };
})();
