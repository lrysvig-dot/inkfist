/* The Chopper Frog. First his pictures: his card, his portrait and fifteen upgrades. Then ChopperArt: his aircraft in 3D.
   Each path is a different aircraft, not a repaint: a little yellow scout to begin with; a gunship with a shark's mouth that ends as a
   dragon; a long carrier under two giant rotors; a flat stealth drone lifted by rotors in rings. */
(function () {
  'use strict';
  const U = window.UpgradeArt, { P, at, oval, sheet, crown } = U.tools, { ramp, poly, inside, edge, darker, form, blob, foot, fist, finish } = window.HeroArt.brush, { HIDE, CLOTH, LEATHER, GOLD, WHITE, IRON, go, line, head, plan, keep, rim } = U.brush;
  const RED = CLOTH[0], YELLOW = ['#fff3a0', '#ffd02e', '#f39a10', '#8a4604'], OLIVE = ['#cfe07a', '#8fae3c', '#567524', '#26380e'], COAL = ['#8b97b4', '#4a5574', '#2b334d', '#12162a'], ORANGE = ['#ffd08a', '#ff9430', '#e2600e', '#7c2c04'], SEA = ['#a6e4ff', '#3f9cf4', '#1c5fd0', '#0c2a70'], VIOLET = ['#b99aff', '#6a45d8', '#3c2496', '#180c4c'], SNOW = ['#ffffff', '#eceafc', '#b4aee0', '#4a4090'], GLASS = ['#f2fdff', '#a8e6ff', '#4fb4ea', '#1c5a94'], CYAN = ['#eaffff', '#6ff2ff', '#18b8e0', '#066084'], PINK = ['#fff0fc', '#ff8ae6', '#e03ab8', '#74105c'], GREEN = ['#e4ffb0', '#8cf03c', '#3cae1c', '#124c10'];
  // the paint of each aircraft at levels 3, 4 and 5: hull, trim, light
  const PAINT = [[[OLIVE, RED, GOLD], [COAL, RED, GOLD], [RED, GOLD, GOLD]], [[WHITE, ORANGE, ORANGE], [ORANGE, WHITE, GOLD], [SEA, GOLD, WHITE]], [[VIOLET, COAL, CYAN], [COAL, VIOLET, GREEN], [SNOW, GOLD, PINK]]];

  // ---------- pieces ----------
  // a rotor seen from the side: the blur of the disc, the blades and the hub
  const rotor = (g, x, y, r, c, n, tip, a) => at(g, x, y, a || 0, 1, () => {
    g.save(); g.globalAlpha = .55; form(g, oval(0, 0, r, r * .17), '#ffffff', { dark: 0, ink: 7 }); g.restore();
    const B = n > 2 ? [[-1, .08], [1, -.06], [-.62, -.12], [.62, .12]] : [[-1, .05], [1, -.05]];
    for (const [d, t] of B) at(g, 0, 0, 0, 1, () => { const L = r * Math.abs(d) * 1.02, e = Math.sign(d); g.transform(1, t * e * .9, 0, 1, 0, 0); form(g, P(`M0 -8L${e * L} -10Q${e * (L + 10)} 0 ${e * L} 10L0 8Z`), c, { dark: 0, ink: 11 }); poly(g, tip, e * L * .8, -9, e * L, -10, e * (L + 4), 0, e * L, 10, e * L * .8, 9); });
    form(g, P('M-24 -6Q0 -30 24 -6L18 20H-18Z'), go(g, IRON, -24, 0, 24, 0), { dark: 5 });
  });
  const ring = (g, x, y, r, k, c, glow, back) => at(g, x, y, 0, 1, () => {   // a rotor inside a ring, seen from a little above
    form(g, oval(0, 0, r, r * k), '#11142c', { dark: 0 }); g.save(); g.globalAlpha = .6; blob(g, 0, 0, r * .84, r * k * .82, glow[1]); g.restore(); for (const q of [.5, 2.1, 3.64, 5.24]) line(g, `M0 0L${Math.cos(q) * r * .8} ${Math.sin(q) * r * k * .8}`, 11, '#f4fbff');
    const O = new Path2D(); O.addPath(oval(0, 0, r, r * k)); O.addPath(oval(0, 0, r * .78, r * k * .74)); g.fillStyle = go(g, c, -r, -r * k, r, r * k); g.fill(O, 'evenodd'); edge(g, oval(0, 0, r * .78, r * k * .74), 6, darker(c[3])); edge(g, oval(0, 0, r * .9, r * k * .88), 6, glow[1]); blob(g, 0, 0, 13, 10, darker(c[3])); blob(g, 0, 0, 8, 6, glow[1]); if (!back) line(g, `M${-r * .8} ${-r * k * .36}Q${-r * .6} ${-r * k * .72} ${-r * .2} ${-r * k * .84}`, 6, '#ffffffc0');
  });
  const gun = (g, x, y, a, k, c) => at(g, x, y, a, k, () => { for (const q of [-12, 12]) form(g, P(`M-124 ${q - 8}H0V${q + 8}H-124Z`), go(g, IRON, 0, q - 8, 0, q + 8), { dark: 0, ink: 11 }); form(g, P('M-104 -26H-84V26H-104Z'), go(g, c, 0, -26, 0, 26), { dark: 0 }); form(g, P('M-34 -30H34Q48 0 34 30H-34Z'), go(g, IRON, 0, -30, 0, 30), { dark: 8 }); for (const q of [-12, 12]) blob(g, -126, q, 5, 7, '#1a1c28'); });
  const pod = (g, x, y, k, c) => at(g, x, y, 0, k, () => { form(g, P('M-50 -44H84Q104 0 84 44H-50Z'), go(g, c, 0, -44, 0, 44), { dark: 10, shade: c[3] + '90', on: () => poly(g, '#ffffff60', -50, -32, 90, -32, 90, -20, -50, -20) }); form(g, oval(-50, 0, 26, 45), go(g, IRON, 0, -44, 0, 44), { dark: 0 }); for (const [X, Y] of [[-52, -24], [-60, 0], [-52, 24], [-40, -11], [-40, 13]]) { blob(g, X, Y, 8, 10, '#1a1c28'); blob(g, X - 1, Y, 4, 6, '#ff7a30'); } });
  // a rocket flying to the left, its nose at 0, 0
  const rocket = (g, x, y, a, k, c, trim) => at(g, x, y, a, k, () => { for (const [C, w, l] of [['#ff5a1a', 34, 120], ['#ffc22e', 22, 88], ['#fffbd0', 11, 54]]) form(g, P(`M166 ${-w * .7}Q${200 + l * .4} ${-w} ${166 + l} 0Q${200 + l * .4} ${w} 166 ${w * .7}Z`), C, { dark: 0, ink: C === '#ff5a1a' ? 12 : 1 }); for (const e of [-1, 1]) form(g, P(`M112 ${e * 22}L176 ${e * 60}V${e * 20}Z`), go(g, trim, 110, -60, 170, 60), { dark: 0 }); form(g, P('M52 -28H170V28H52Z'), go(g, c, 0, -28, 0, 28), { dark: 7, shade: c[3] + '90', on: () => poly(g, '#ffffff80', 52, -20, 172, -20, 172, -10, 52, -10) }); form(g, P('M56 -28Q14 -24 0 0Q14 24 56 28Z'), go(g, trim, 0, -28, 0, 28), { dark: 5 }); form(g, P('M160 -20H176V20H160Z'), go(g, IRON, 0, -20, 0, 20), { dark: 0, ink: 9 }); });
  const bolt = (g, x, y, a, k, c) => at(g, x, y, a, k, () => form(g, P('M18 -92L-46 12H-8L-24 92L48 -22H8L36 -92Z'), go(g, c || GOLD, -40, -90, 40, 90), { dark: 7, shade: (c || GOLD)[3] + '70' }));
  const star = (g, x, y, r, c, n) => { const s = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r * .62 : r; s.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } s.closePath(); form(g, s, c, { dark: 0 }); };
  const gust = (g, list, c) => { for (const [d, w] of list) line(g, d, w + 13, darker((c || SEA)[3])); for (const [d, w] of list) { line(g, d, w, (c || WHITE)[1]); } };
  const swirl = (x, y, r, e) => `M${x - e * r * 2.1} ${y + r * .55}Q${x + e * r * .2} ${y + r * .9} ${x + e * r} ${y}Q${x + e * r * .9} ${y - r} ${x} ${y - r * .9}Q${x - e * r * .8} ${y - r * .5} ${x - e * r * .3} ${y}`;
  const crate = (g, x, y, k, a) => at(g, x, y, a || 0, k, () => { form(g, P('M-74 -56H74V74H-74Z'), go(g, LEATHER, -70, -60, 70, 74), { dark: 13, shade: LEATHER[3] + 'a0', on: () => { for (const q of [-22, 14, 48]) line(g, `M-74 ${q}H74`, 5, LEATHER[3] + 'b0'); } }); form(g, P('M-84 -66H84V-38H-84Z'), go(g, GOLD, 0, -66, 0, -38), { dark: 5 }); form(g, P('M-18 -66H18V74H-18Z'), go(g, GOLD, -18, 0, 18, 0), { dark: 5 }); at(g, 0, 14, 0, 1, () => { form(g, oval(0, 0, 34, 34), go(g, GOLD, -30, -30, 30, 30), { dark: 6 }); line(g, 'M13 -12Q0 -22 -10 -12Q-16 -2 0 1Q16 5 10 15Q0 24 -14 14M0 -24V26', 7, GOLD[3]); }); });
  const chute = (g, x, y, k, c) => at(g, x, y, 0, k, () => { for (const X of [-104, -40, 40, 104]) line(g, `M${X} 4L${X * .5} 104`, 8, '#3a2a20'); form(g, P('M-120 10C-124 -96 -60 -132 0 -132C60 -132 124 -96 120 10Q90 -16 62 8Q32 -14 0 8Q-32 -14 -62 8Q-90 -16 -120 10Z'), go(g, c, -90, -130, 90, 10), { dark: 12, shade: c[3] + '70', on: () => { g.fillStyle = '#fffdf2'; g.fill(P('M-62 12C-66 -60 -40 -110 0 -132C40 -110 66 -60 62 12Q32 -14 0 8Q-32 -14 -62 12Z')); g.fillStyle = c[1]; g.fill(P('M-22 14C-24 -50 -14 -110 0 -132C14 -110 24 -50 22 14Z')); poly(g, '#ffffff70', -108, -30, -88, -86, -66, -106, -82, -60, -90, -26); } }); });
  // a small drone seen from the front: a body with one eye between two or four rings
  const mini = (g, x, y, k, c, glow, a) => at(g, x, y, a || 0, k, () => { line(g, 'M-78 -8H78', 26, darker(c[3])); line(g, 'M-78 -8H78', 14, c[1]); for (const e of [-1, 1]) ring(g, e * 84, -16, 46, .46, c, glow); form(g, P('M-46 -18L-22 -46H22L46 -18L30 30L0 46L-30 30Z'), go(g, c, -40, -46, 40, 46), { dark: 9, shade: c[3] + 'a0', on: () => poly(g, '#ffffff60', -34, -20, -18, -38, 14, -38, 4, -28, -14, -26, -24, -12) }); form(g, P('M-28 -6Q0 -22 28 -6L20 12Q0 4 -20 12Z'), go(g, glow, 0, -14, 0, 14), { dark: 0, ink: 8 }); });
  const teeth = (g, d, pts) => { form(g, P(d), ramp(g, 60, 300, 220, 400, '#c01c28', '#5c0c1c'), { dark: 0, ink: 11 }); for (const t of pts) form(g, P(`M${t[0]} ${t[1]}L${t[2]} ${t[3]}L${t[4]} ${t[5]}Z`), '#fffdf2', { dark: 0, ink: 7 }); };

  // what he wears: goggles and headphones, then a helmet of his own for each aircraft. 0, 0 is the middle of his face
  function gear(g, o) {
    const { top, main } = o, big = top > 2 ? main : -1, c = big < 0 ? [LEATHER, GOLD, GLASS] : PAINT[big][top - 3];
    if (big === 2) {                                                 // a smooth helmet with one glowing visor
      form(g, P('M-126 -40C-140 -140 -76 -196 0 -196C80 -196 140 -140 124 -40Q112 -58 100 -58H-100Q-114 -58 -126 -40Z'), go(g, c[0], -90, -196, 90, -50), { dark: 15, shade: c[0][3] + 'a0', on: () => { poly(g, c[1][1], -16, -200, 16, -200, 12, -60, -12, -60); poly(g, '#ffffff70', -108, -80, -98, -140, -64, -172, -86, -128, -92, -78); } });
      form(g, P('M-128 -70Q-60 -100 0 -92Q60 -100 126 -70L116 -8Q60 -26 14 -18L0 -2L-14 -18Q-60 -26 -118 -8Z'), go(g, c[2], 0, -90, 0, 0), { dark: 6, shade: c[2][3] + '70', on: () => { poly(g, '#ffffffc0', -108, -66, -52, -82, -70, -30, -108, -22); poly(g, '#ffffff90', 30, -84, 52, -86, 36, -26, 18, -24); } });
      for (const e of [-1, 1]) form(g, oval(e * 126, -36, 15, 28), go(g, c[1], 0, -60, 0, -10), { dark: 5 });
    } else if (big === 0) {                                          // a fighter's helmet with two dark glasses pushed up, and horns for the dragon
      if (top === 5) for (const e of [-1, 1]) at(g, 0, 0, 0, 1, () => { g.scale(e, 1); form(g, P('M80 -130C116 -140 134 -176 122 -226C168 -190 176 -116 112 -86Z'), go(g, WHITE, 90, -220, 150, -90), { dark: 9, shade: '#a07a40a0' }); });
      form(g, P('M-124 -60C-138 -150 -76 -190 0 -190C78 -190 138 -150 122 -60Q62 -112 0 -104Q-62 -112 -124 -60Z'), go(g, c[0], -90, -190, 90, -60), { dark: 14, shade: c[0][3] + 'a0', on: () => { poly(g, c[1][1], -26, -200, 26, -200, 18, -96, -18, -96); poly(g, '#ffffff60', -112, -90, -102, -138, -66, -166, -86, -128, -96, -88); } });
      for (const e of [-1, 1]) { form(g, P(`M${e * 8} -152Q${e * 60} -176 ${e * 98} -138Q${e * 92} -100 ${e * 54} -104Q${e * 14} -104 ${e * 8} -152Z`), go(g, IRON, 0, -170, 0, -100), { dark: 0 }); form(g, P(`M${e * 19} -147Q${e * 60} -164 ${e * 86} -136Q${e * 80} -112 ${e * 54} -115Q${e * 26} -114 ${e * 19} -147Z`), ramp(g, 0, -160, 0, -108, '#ff9a5a', '#b01c30', '#3c0c24'), { dark: 0, ink: 5, on: () => poly(g, '#ffffffa0', e * 52 - 16, -160, e * 52 + 2, -160, e * 52 - 12, -112, e * 52 - 26, -112) }); }
      for (const e of [-1, 1]) form(g, oval(e * 122, -34, 17, 32), go(g, c[1], 0, -60, 0, 0), { dark: 6 });
    } else {                                                         // a flying cap with goggles; the carrier's captain has a white peaked cap
      if (big === 1) { form(g, P('M-126 -100C-150 -176 -70 -204 0 -206C74 -204 150 -176 126 -100Q62 -136 0 -134Q-62 -136 -126 -100Z'), go(g, top === 5 ? SEA : WHITE, -90, -200, 90, -100), { dark: 13, shade: (top === 5 ? SEA : WHITE)[3] + '80', on: () => poly(g, '#ffffff70', -112, -120, -104, -164, -66, -188, -92, -150, -96, -116) }); form(g, P('M-118 -98Q-62 -138 0 -138Q62 -138 118 -98L114 -72Q60 -108 0 -108Q-60 -108 -114 -72Z'), go(g, top === 5 ? GOLD : ORANGE, 0, -138, 0, -80), { dark: 5 }); form(g, P('M-116 -76Q-60 -112 0 -110Q-34 -84 -60 -58Q-120 -44 -150 -62Q-140 -76 -116 -76Z'), '#23294a', { dark: 0, on: () => line(g, 'M-132 -64Q-80 -72 -30 -102', 7, '#ffffff70') }); form(g, P('M-22 -166L0 -186L22 -166L14 -142H-14Z'), go(g, GOLD, -20, -180, 20, -140), { dark: 4 }); }
      else { form(g, P('M-120 -62C-132 -146 -76 -182 0 -182C76 -182 134 -146 120 -62Q62 -114 0 -106Q-62 -114 -120 -62Z'), go(g, LEATHER, -90, -182, 90, -60), { dark: 13, shade: LEATHER[3] + 'a0', on: () => { line(g, 'M0 -190V-100', 5, LEATHER[3] + 'c0'); poly(g, '#ffffff50', -108, -90, -98, -134, -64, -160, -84, -124, -92, -88); } });
        const lens = o.sees ? GREEN : GLASS; line(g, 'M-116 -92Q0 -150 116 -92', 20, darker(LEATHER[3])); for (const e of [-1, 1]) { form(g, oval(e * 44, -138, 41, 34), go(g, GOLD, 0, -170, 0, -106), { dark: 0 }); form(g, oval(e * 44, -138, 29, 23), go(g, lens, e * 44 - 20, -160, e * 44 + 20, -116), { dark: 0, ink: 7, on: () => poly(g, '#ffffffd0', e * 44 - 24, -130, e * 44 - 2, -166, e * 44 + 9, -166, e * 44 - 12, -118) }); } }
      const w = big === 1 ? (top === 5 ? GOLD : ORANGE) : RED; for (const e of [-1, 1]) { form(g, oval(e * 122, -40, 20, 35), go(g, w, 0, -70, 0, -6), { dark: 7, shade: w[3] + '90' }); blob(g, e * 122 - 5, -52, 5, 11, '#ffffffb0'); } line(g, 'M-122 -6Q-124 56 -72 62', 15, '#1c2036'); line(g, 'M-122 -6Q-124 56 -72 62', 7, '#8a96b4'); form(g, oval(-66, 62, 17, 13), '#2c3350', { dark: 0, ink: 9 });
    }
  }
  const face = (g, x, y, k, o, hide) => at(g, x, y, -.03, k, () => { head(g, { top: 0, main: -1, open: 0 }, hide); gear(g, o); });

  // ---------- the four aircraft, nose to the left, on a 500 x 500 sheet ----------
  function scout(g, o, hide) {
    const [a, b, c] = o.t, Y = YELLOW;
    line(g, 'M322 296L458 236', 40, darker(Y[3])); line(g, 'M322 296L458 236', 26, Y[2]); line(g, 'M322 289L456 230', 9, Y[0]); form(g, P('M430 236L452 160L486 158L480 252Z'), go(g, RED, 430, 160, 486, 250), { dark: 7, shade: RED[3] + '90' }); form(g, oval(466, 214, 36, 36), '#ffffff90', { dark: 0, ink: 6 }); line(g, 'M444 190L488 238M490 192L442 236', 10, '#2c3350'); blob(g, 466, 214, 8, 8, Y[1]);
    line(g, 'M322 214V104', 24, '#1d1038'); line(g, 'M322 214V104', 12, IRON[1]); form(g, P('M262 300V222Q270 184 322 184Q382 186 392 244L380 330H262Z'), go(g, Y, 262, 184, 390, 330), { dark: 12, shade: Y[3] + '80' }); for (const y of [226, 246, 266]) line(g, `M338 ${y}H372`, 8, Y[3]); if (b) { form(g, P('M352 196H430Q444 214 430 232H352Z'), go(g, IRON, 0, 196, 0, 232), { dark: 6 }); form(g, oval(434, 214, 12, 19), '#ff8a2a', { dark: 0, ink: 8 }); }
    for (const [x, X] of [[150, 132], [282, 300]]) { line(g, `M${x} 400L${X} 450`, 19, '#1d1038'); line(g, `M${x} 400L${X} 450`, 8, IRON[1]); } line(g, 'M74 432Q80 454 104 454H344', 24, '#1d1038'); line(g, 'M74 432Q80 454 104 454H344', 12, IRON[1]);
    face(g, 186, 236, .98, o, hide);
    form(g, P('M58 306Q200 352 330 296L392 286C400 372 340 420 220 422C110 424 48 384 58 306Z'), go(g, Y, 60, 300, 330, 420), { dark: 15, shade: Y[3] + '80', on: () => { poly(g, RED[1], 40, 356, 230, 384, 400, 334, 400, 366, 230, 416, 40, 388); poly(g, '#ffffff80', 70, 326, 130, 344, 200, 350, 200, 360, 126, 356, 76, 342); } }); line(g, 'M62 306Q200 352 330 296', 11, '#fff6c0');
    at(g, 300, 344, 0, .5, () => { form(g, oval(0, 0, 50, 50), '#fffdf2', { dark: 0 }); form(g, P('M-32 10C-32 -20 32 -20 32 10C32 34 -32 34 -32 10Z'), '#58c43c', { dark: 0, ink: 8 }); for (const e of [-1, 1]) { blob(g, e * 20, -14, 13, 13, '#58c43c'); blob(g, e * 20, -15, 7, 7, '#16200f'); } });
    if (a) gun(g, 172, 416, -.06, c > 1 ? .94 : .8, a > 1 ? GOLD : RED); gun(g, 118, 396, -.06, c > 1 ? 1.04 : c ? .92 : .8, c ? CLOTH[2] : RED);
    rotor(g, 322, 104, c ? 176 : 170, '#3a4468', 2, RED[1], -.05);
  }
  function gunship(g, o, hide) {
    const [H, R, L] = PAINT[0][o.top - 3], lv = o.top, dragon = lv === 5, D = darker(H[3]);
    // tail with its fin
    form(g, P('M300 250L446 214L478 230L470 270L320 344Z'), go(g, H, 300, 214, 460, 330), { dark: 12, shade: H[3] + '90' }); form(g, P(dragon ? 'M424 230L436 118L468 156L498 110L492 262Z' : 'M418 226L444 130L494 126L488 256Z'), go(g, dragon ? GOLD : R, 420, 130, 490, 250), { dark: 9, shade: R[3] + '90' }); form(g, oval(466, 216, 30, 30), '#ffffff90', { dark: 0, ink: 6 }); line(g, 'M446 198L486 236M486 198L446 234', 9, '#2c3350');
    if (dragon) for (const [x, y] of [[330, 204], [362, 210], [394, 216]]) form(g, P(`M${x - 18} ${y + 34}L${x + 10} ${y - 26}L${x + 22} ${y + 30}Z`), go(g, GOLD, x, y - 26, x, y + 34), { dark: 5 });
    line(g, 'M310 200V98', 32, '#1d1038'); line(g, 'M310 200V98', 18, IRON[1]); form(g, P('M250 320V226L286 176H352L394 236L386 330Z'), go(g, H, 250, 176, 390, 330), { dark: 13, shade: H[3] + 'a0' }); form(g, P('M322 196H398Q414 216 398 238H322Z'), go(g, IRON, 0, 196, 0, 238), { dark: 7 }); form(g, oval(402, 217, 13, 21), '#ff7a20', { dark: 0, ink: 8 });
    // far wing, then him, then the hull
    if (dragon) form(g, P('M250 268L236 196Q180 160 120 176Q150 200 146 226Q180 224 190 250Q214 240 230 268Z'), go(g, GOLD, 120, 170, 250, 260), { dark: 8 });
    face(g, 208, 222, .9, o, hide);
    for (const x of [230, 326]) { line(g, `M${x} 396V430`, 20, '#1d1038'); line(g, `M${x} 396V430`, 9, IRON[1]); form(g, oval(x, 442, 25, 25), '#2c3350', { dark: 0 }); blob(g, x, 442, 9, 9, IRON[1]); }
    form(g, P(dragon ? 'M12 346Q22 300 74 296Q96 270 124 292Q240 324 340 282L404 262C420 350 372 402 260 410C160 416 100 414 60 402Q10 392 12 346Z' : 'M16 350Q34 304 96 298Q210 326 340 282L404 262C420 350 372 402 260 410C160 416 100 414 58 400Q14 388 16 350Z'), go(g, H, 30, 290, 330, 410), { dark: 15, shade: H[3] + 'a0', on: () => { if (lv === 3) for (const [x, y, a, b] of [[250, 320, 34, 14], [350, 330, 30, 20], [284, 384, 40, 14]]) blob(g, x, y, a, b, H[3] + '70'); if (lv === 4) poly(g, RED[1], 196, 330, 410, 268, 410, 290, 200, 350); poly(g, '#ffffff60', 50, 330, 100, 312, 180, 320, 180, 330, 100, 324, 56, 344); } });
    if (dragon) { form(g, P('M12 356Q80 386 182 362Q150 398 84 400Q22 396 12 356Z'), '#5c0c1c', { dark: 0, ink: 10 }); for (const x of [36, 66, 96, 126]) form(g, P(`M${x - 13} ${366 + (x > 90 ? 2 : 0)}L${x + 13} ${370}L${x} 396Z`), '#fffdf2', { dark: 0, ink: 7 }); for (const e of [0, 1]) form(g, P(`M${104 + e * 34} 300C${120 + e * 34} 262 ${156 + e * 30} 258 ${176 + e * 26} 226C${188 + e * 24} 268 ${170 + e * 24} 304 ${130 + e * 34} 312Z`), go(g, GOLD, 110, 230, 180, 310), { dark: 6 }); }
    else teeth(g, 'M18 354Q90 388 200 352Q176 396 96 400Q26 396 18 354Z', [[34, 364, 60, 372, 46, 390], [66, 374, 92, 376, 80, 398], [98, 376, 126, 372, 114, 396], [132, 371, 160, 364, 150, 386], [160, 364, 186, 356, 174, 372]]);
    form(g, P('M70 320L118 326Q116 350 92 350Q72 346 70 320Z'), dragon ? '#ffe45c' : '#fffdf2', { dark: 0, ink: 9 }); blob(g, 88, 335, dragon ? 5 : 8, 11, dragon ? '#1c0d10' : '#c01c28'); line(g, 'M58 308L122 324', 12, D);
    // chin gun, near wing with its rockets
    gun(g, 150, 424, -.05, .84, L);
    if (dragon) { form(g, P('M262 316L330 300L440 372Q404 372 392 396Q362 380 340 404Q318 376 280 380Z'), go(g, GOLD, 260, 300, 420, 400), { dark: 10, shade: GOLD[3] + '80', on: () => { for (const d of ['M300 312L392 392', 'M290 316L340 400']) line(g, d, 7, GOLD[3] + 'a0'); } }); pod(g, 282, 398, .82, RED); }
    else { form(g, P('M262 326L340 308L380 366L276 372Z'), go(g, H, 260, 306, 370, 372), { dark: 8, shade: H[3] + '90' }); pod(g, 290, 384, lv > 3 ? .9 : .78, lv > 3 ? RED : OLIVE); }
    if (lv === 4) { bolt(g, 350, 306, .4, .34); }
    rotor(g, 310, 92, 194, dragon ? '#7a1424' : '#262c44', 4, dragon ? '#ffd23e' : RED[1], -.05);
  }
  function carrier(g, o, hide) {
    const [H, R] = PAINT[1][o.top - 3], lv = o.top, storm = lv === 5;
    if (storm) gust(g, [[swirl(424, 436, 30, 1), 15], [swirl(78, 448, 26, -1), 13]], WHITE);
    // rear tower and its rotor
    line(g, 'M424 190V74', 32, '#1d1038'); line(g, 'M424 190V74', 18, IRON[1]); form(g, P('M368 300L384 146Q424 118 466 146L486 320Z'), go(g, R, 370, 130, 480, 310), { dark: 13, shade: R[3] + '90', on: () => poly(g, '#ffffff70', 392, 158, 408, 146, 400, 290, 384, 290) });
    line(g, 'M98 246V120', 30, '#1d1038'); line(g, 'M98 246V120', 16, IRON[1]); form(g, P('M46 300L68 190Q98 168 130 190L146 300Z'), go(g, R, 46, 180, 146, 300), { dark: 10, shade: R[3] + '90' });
    for (const x of [150, 372]) { line(g, `M${x} 396V424`, 20, '#1d1038'); for (const e of [-15, 15]) { form(g, oval(x + e, 434, 20, 20), '#2c3350', { dark: 0 }); blob(g, x + e, 434, 7, 7, IRON[1]); } }
    if (lv > 3) { for (const X of [216, 300]) line(g, `M${X} 396L${X < 250 ? 226 : 290} 440`, 8, '#3a2a20'); crate(g, 258, 458, .43); }
    // the long hull; he looks out of a big round window
    form(g, P('M20 330C22 262 70 240 150 238H420Q488 244 488 306Q488 372 420 398H120Q24 398 20 330Z'), go(g, H, 60, 240, 380, 400), { dark: 16, shade: H[3] + '80', on: () => { poly(g, R[1], 0, 348, 500, 326, 500, 354, 0, 378); if (storm) { poly(g, GOLD[1], 0, 384, 500, 360, 500, 368, 0, 392); } poly(g, '#ffffff70', 300, 252, 420, 252, 450, 262, 300, 264); } });
    form(g, P('M22 322Q30 268 78 254L90 318Q56 330 22 322Z'), go(g, GLASS, 22, 254, 90, 330), { dark: 5, on: () => poly(g, '#ffffffc0', 36, 304, 58, 268, 70, 264, 50, 308) });
    for (const x of [338, 392, 444]) { form(g, oval(x, 294, 19, 19), go(g, GLASS, x - 16, 278, x + 16, 312), { dark: 0, ink: 10 }); blob(g, x - 6, 287, 5, 6, '#fff'); }
    form(g, oval(214, 280, 106, 98), go(g, IRON, 110, 190, 310, 380), { dark: 8 }); inside(g, P('M0 0H500V286H314A100 90 0 0 1 114 286H0Z'), () => { form(g, oval(214, 280, 92, 84), '#24507e', { dark: 0, ink: 8 }); face(g, 216, 268, .82, o, hide); }); line(g, 'M116 300A100 84 0 0 0 312 300', 17, IRON[2]); line(g, 'M116 300A100 84 0 0 0 312 300', 6, IRON[0]);
    if (storm) bolt(g, 372, 356, .5, .3);
    rotor(g, 106, 116, 104, '#3a4468', 4, R[1], .02); rotor(g, 424, 70, 132, '#3a4468', 4, R[1], -.03);
    if (lv < 5) gust(g, [['M322 440Q372 424 404 444', 9], ['M386 470Q430 452 470 470', 9]], WHITE);
  }
  function drone(g, o, hide) {
    const [H, R, L] = PAINT[2][o.top - 3], lv = o.top, best = lv === 5;
    const arm = (x, y) => { line(g, `M250 290L${x} ${y}`, 44, darker(H[3])); line(g, `M250 290L${x} ${y}`, 30, H[2]); line(g, `M250 290L${x} ${y}`, 7, L[1]); };
    if (best) { arm(250, 96); ring(g, 250, 82, 60, .42, H, L, 1); } arm(92, 176); arm(408, 176); ring(g, 92, 168, 74, .44, H, L, 1); ring(g, 408, 168, 74, .44, H, L, 1);
    if (lv > 3 && !best) { mini(g, 72, 62, .52, R, L, -.1); mini(g, 428, 62, .52, R, L, .1); } if (best) for (const [x, y] of [[52, 60], [448, 60], [48, 268], [452, 268]]) mini(g, x, y, .42, VIOLET, L);
    // swept back edges, him, and the flat pointed hull with a light running round it
    form(g, P('M250 160L366 214L420 300L250 330L80 300L134 214Z'), go(g, H, 100, 170, 400, 330), { dark: 12, shade: H[3] + 'a0' });
    arm(74, 380); arm(426, 380);
    face(g, 250, 236, .92, o, hide);
    form(g, P('M70 298L152 288Q250 332 348 288L430 298L372 380L286 432L250 462L214 432L128 380Z'), go(g, H, 120, 290, 330, 440), { dark: 16, shade: H[3] + 'a0', on: () => { poly(g, H[0] + '90', 90, 304, 152, 298, 212, 322, 180, 376, 130, 366); poly(g, R[1], 250, 330, 290, 326, 270, 470, 230, 470, 210, 326); if (best) poly(g, GOLD[0], 250, 336, 266, 334, 256, 450, 244, 450, 234, 334); } });
    line(g, 'M152 292Q250 336 348 292', 17, darker(H[3])); line(g, 'M152 292Q250 336 348 292', 8, L[1]); for (const e of [-1, 1]) { form(g, P(`M${250 + e * 60} 350L${250 + e * 128} 326L${250 + e * 104} 366L${250 + e * 58} 384Z`), go(g, L, 0, 326, 0, 384), { dark: 0, ink: 9 }); }
    form(g, oval(250, 396, 27, 27), go(g, IRON, 226, 370, 274, 422), { dark: 5 }); form(g, oval(250, 396, 15, 15), go(g, L, 236, 382, 264, 410), { dark: 0, ink: 7 }); blob(g, 245, 391, 5, 5, '#fff');
    ring(g, 74, 386, 82, .46, H, L); ring(g, 426, 386, 82, .46, H, L);
  }
  const ship = (g, t, hide) => { const o = plan(t); o.t = t; o.sees = t[1] > 1; [scout, gunship, carrier, drone][o.top > 2 ? o.main + 1 : 0](g, o, hide); };
  const small = (g, t, x, y, k) => at(g, x, y, 0, k, () => { g.translate(-250, -260); ship(g, t, HIDE.you); });

  // ---------- fifteen upgrades, 300 x 300 each ----------
  const bullet = (g, x, y, a, k, c) => at(g, x, y, a, k, () => { form(g, P('M-34 -10C-34 -66 -14 -96 0 -110C14 -96 34 -66 34 -10Z'), go(g, c, -34, 0, 34, 0), { dark: 6 }); form(g, P('M-38 -12H38V84H-38Z'), go(g, GOLD, -38, 0, 38, 0), { dark: 10, shade: GOLD[3] + '80', on: () => poly(g, '#ffffff90', -26, -12, -12, -12, -12, 84, -26, 84) }); form(g, P('M-44 78H44V98H-44Z'), go(g, GOLD, -44, 0, 44, 0), { dark: 0 }); });
  const flash = (g, x, y, r) => { star(g, x, y, r, '#ff7a1a', 8); star(g, x, y, r * .66, '#ffe45c', 8); blob(g, x, y, r * .24, r * .24, '#fff'); };
  const lens = (g, x, y, r) => { form(g, oval(x, y, r, r), go(g, IRON, x - r, y - r, x + r, y + r), { dark: 9 }); form(g, oval(x, y, r * .72, r * .72), go(g, GREEN, x - r * .5, y - r * .6, x + r * .5, y + r * .7), { dark: 0, ink: 10 }); g.save(); g.clip(oval(x, y, r * .7, r * .7)); for (const q of [-.4, 0, .4]) line(g, `M${x - r} ${y + q * r}H${x + r}`, 3, GREEN[3] + '60'); g.restore(); poly(g, '#ffffffc0', x - r * .5, y - r * .02, x - r * .1, y - r * .56, x + r * .14, y - r * .56, x - r * .3, y + r * .16); };
  U.SETS.chopper = [
    [[g => { gun(g, 246, 92, .1, 1.7, RED); gun(g, 250, 212, -.1, 1.7, RED); }], [g => { bullet(g, 78, 176, -.24, 1.08, IRON); bullet(g, 226, 176, .24, 1.08, IRON); bullet(g, 150, 156, 0, 1.3, RED); }],
      [g => { at(g, 4, -196, 0, 1.06, () => { g.beginPath(); g.rect(-20, 180, 320, 300); g.clip(); form(g, P('M14 350Q34 236 150 232Q260 232 330 260V450C200 430 100 446 58 420Q14 400 14 350Z'), go(g, OLIVE, 30, 230, 270, 440), { dark: 16, shade: OLIVE[3] + 'a0' }); teeth(g, 'M16 348Q110 392 262 340Q232 420 110 424Q24 414 16 348Z', [[34, 360, 72, 374, 54, 404], [80, 376, 120, 378, 102, 412], [126, 378, 166, 370, 150, 408], [172, 368, 212, 356, 198, 394]]); form(g, P('M84 276L160 292Q158 330 120 330Q88 322 84 276Z'), '#fffdf2', { dark: 0 }); blob(g, 114, 306, 12, 17, '#c01c28'); line(g, 'M66 254L166 286', 18, OLIVE[3]); }); }],
      [g => { bolt(g, 214, 146, .2, 1.36); rocket(g, 26, 84, -.12, .92, WHITE, RED); rocket(g, 10, 222, -.12, .92, WHITE, RED); }],
      [g => { star(g, 150, 150, 148, go(g, GOLD, 40, 30, 260, 280), 14); for (const e of [-1, 1]) at(g, 150, 0, 0, 1, () => { g.scale(e, 1); form(g, P('M40 86C84 74 104 44 98 6C142 40 142 112 78 136Z'), go(g, WHITE, 60, 10, 120, 130), { dark: 9, shade: '#a07a40a0' }); }); form(g, P('M52 128C50 74 100 58 150 58C200 58 250 74 248 128C246 160 226 178 214 206C206 256 180 272 150 272C120 272 94 256 86 206C74 178 54 160 52 128Z'), go(g, RED, 60, 60, 220, 270), { dark: 16, shade: RED[3] + '90' }); for (const e of [-1, 1]) { form(g, P(`M${150 + e * 22} 142L${150 + e * 76} 108Q${150 + e * 76} 156 ${150 + e * 44} 160Z`), '#ffe45c', { dark: 0 }); blob(g, 150 + e * 48, 138, 6, 13, '#1c0d10'); blob(g, 150 + e * 22, 216, 8, 6, '#3c0614'); form(g, P(`M${150 + e * 30} 240L${150 + e * 54} 238L${150 + e * 42} 268Z`), '#fffdf2', { dark: 0, ink: 8 }); } for (const y of [84, 112]) form(g, P(`M136 ${y + 16}L150 ${y - 12}L164 ${y + 16}Z`), GOLD[1], { dark: 0, ink: 8 }); }, 1]],
    [[g => { form(g, oval(150, 150, 130, 130), go(g, IRON, 40, 30, 260, 270), { dark: 16, shade: IRON[3] + 'a0' }); form(g, oval(150, 150, 102, 102), '#1c2340', { dark: 0 }); for (let i = 0; i < 9; i++) at(g, 150, 150, i * .698, 1, () => form(g, P('M-6 -20C-34 -50 -30 -84 -4 -98C20 -90 26 -60 10 -18Z'), go(g, IRON, -30, -90, 20, -20), { dark: 5, ink: 8, shade: IRON[3] + 'a0' })); form(g, oval(150, 150, 34, 34), go(g, ORANGE, 120, 120, 180, 180), { dark: 6 }); line(g, 'M150 130A20 20 0 1 1 131 144', 7, '#fffdf2'); }], [g => { line(g, 'M12 96Q150 40 288 96', 44, darker(LEATHER[3])); line(g, 'M12 96Q150 40 288 96', 28, LEATHER[1]); form(g, P('M128 138H172V174H128Z'), go(g, IRON, 0, 138, 0, 174), { dark: 0 }); lens(g, 80, 162, 72); lens(g, 220, 162, 72); }],
      [g => small(g, [0, 3, 0], 150, 158, .6)], [g => { chute(g, 150, 134, 1.04, RED); crate(g, 150, 228, .74); }],
      [g => { star(g, 150, 150, 148, go(g, GOLD, 40, 30, 260, 280), 14); for (const [y, r, x] of [[262, 26, 146], [218, 48, 162], [168, 74, 140], [110, 98, 156], [58, 116, 146]]) form(g, oval(x, y, r, r * .36), go(g, SEA, x - r, y - 20, x + r, y + 24), { dark: 0, on: () => { blob(g, x - r * .1, y - r * .1, r * .74, r * .2, WHITE[0]); blob(g, x, y - r * .04, r * .52, r * .12, SEA[3]); } }); bolt(g, 238, 200, .2, .62, GOLD); }, 1]],
    [[g => { gun(g, 236, 150, 0, 1.5, CLOTH[2]); flash(g, 54, 150, 62); }], [g => { at(g, 222, 200, .62, 1, () => { form(g, P('M-236 -17H0V17H-236Z'), go(g, IRON, 0, -17, 0, 17), { dark: 5 }); form(g, P('M-252 -25H-214V25H-252Z'), go(g, CLOTH[2], 0, -25, 0, 25), { dark: 0 }); form(g, P('M-60 -36H64Q78 0 64 36H-60Z'), go(g, CLOTH[2], 0, -36, 0, 36), { dark: 10, shade: CLOTH[2][3] + '90' }); form(g, P('M-96 -66H30V-40H-96Z'), go(g, IRON, 0, -66, 0, -40), { dark: 0 }); form(g, oval(-98, -53, 9, 19), CYAN[1], { dark: 0, ink: 9 }); }); }],
      [g => small(g, [0, 0, 3], 150, 146, .6)], [g => { mini(g, 104, 92, 1.06, COAL, GREEN, -.1); mini(g, 194, 212, 1.12, COAL, GREEN, .08); }],
      [g => { star(g, 150, 150, 148, go(g, GOLD, 40, 30, 260, 280), 14); for (const [x, y, k] of [[150, 52, .66], [68, 112, .66], [232, 112, .66], [68, 232, .66], [232, 232, .66]]) mini(g, x, y, k, VIOLET, PINK); mini(g, 150, 168, 1, SNOW, PINK); }, 1]]
  ];
  U.air = { RED, YELLOW, OLIVE, COAL, ORANGE, SEA, VIOLET, SNOW, GLASS, CYAN, PINK, GREEN, gun, rocket, bolt, star, flash, gust, teeth, bullet };   // jet.js paints with these too
  const o26 = t => plan(t).top > 2 ? 26 : 32;
  const id = (t, team) => t.join('') + (team || ''), hide = team => HIDE[team ? 'bot' : 'you'];
  U.LOOKS.chopper = {
    whole: (t, team) => keep('cw' + id(t, team), () => sheet(700, 700, g => finish(g, 700, rim(hide(team)), q => { q.scale(1.27, 1.27); q.translate(o26(t), 18); ship(q, t, hide(team)); }))),
    portrait: (t, team) => { const o = plan(t), k = hide(team); o.sees = t[1] > 1; return keep('cp' + id(t, team), () => sheet(260, 260, g => finish(g, 260, rim(k), q => at(q, 132, 174, 0, .74, () => { const c = o.top > 2 ? PAINT[o.main][o.top - 3][0] : LEATHER; form(q, P('M-112 190C-118 96 -80 66 0 66C80 66 120 96 114 190Z'), go(q, c, -60, 66, 60, 180), { dark: 10 }); head(q, { top: 0, main: -1, open: 0 }, k); gear(q, o); })))); }
  };

  // ---------- in 3D: +z is the nose ----------
  const T = window.THREE, { put } = window.FrogArt.tools, ball = new T.SphereGeometry(1, 16, 12), rod = new T.CylinderGeometry(1, 1, 1, 16), cone = new T.ConeGeometry(1, 1, 10), cube = new T.BoxGeometry(1, 1, 1), hoop = new T.TorusGeometry(1, .16, 8, 26).rotateX(Math.PI / 2), wedge = new T.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), lead = window.FrogArt.lead;
  const C = { steel: 0xa9b8cc, dark: 0x2c3350, gold: 0xffc12e, red: 0xf0362c, glass: 0x8fdcff, white: 0xffffff, leather: 0xa55f2c };
  const look = t => { const m = lead(t), top = t[m]; return top > 2 ? (m + 1) * 10 + top : 0; };
  const gunAt = (g, x, y, z, c, k) => { for (const e of [-1, 1]) put(g, rod, C.steel, { s: [.035 * k, .42 * k, .035 * k], p: [x + e * .05 * k, y, z + .2 * k] }).rotation.x = Math.PI / 2; put(g, rod, c, { s: [.1 * k, .2 * k, .1 * k], p: [x, y, z] }).rotation.x = Math.PI / 2; };
  /* Where the rotors turn: [x, y, z, radius, blades, colour, kind]; kind 1 is a tail rotor, 2 one inside a ring. */
  function rotors(t) {
    switch (look(t)) {
      case 0: return [[0, 1.02, -.3, .95, 2, 0x3a4468, 0, C.red], [.1, .58, -1.42, .24, 2, 0x3a4468, 1, C.red]];
      case 13: case 14: return [[0, 1.02, -.32, 1.12, 4, 0x262c44, 0, C.red], [.1, .72, -1.52, .27, 4, 0x262c44, 1, C.red]];
      case 15: return [[0, 1.06, -.32, 1.24, 5, 0x7a1424, 0, C.gold], [.1, .8, -1.6, .3, 4, 0x7a1424, 1, C.gold]];
      case 23: case 24: case 25: return [[0, 1.06, .92, .92, 3, 0x3a4468, 0, look(t) === 25 ? C.gold : 0xff9430], [0, 1.36, -1.08, 1.02, 3, 0x3a4468, 0, look(t) === 25 ? C.gold : 0xff9430]];
      default: { const g = { 33: 0x6ff2ff, 34: 0x8cf03c, 35: 0xff8ae6 }[look(t)], l = [[-.92, .3, .72], [.92, .3, .72], [-.88, .34, -.72], [.88, .34, -.72]]; if (look(t) === 35) l.push([0, .42, -1.2], [0, .2, 1.25]); return l.map(([x, y, z]) => [x, y, z, .37, 3, 0xffffff, 2, g]); }
    }
  }
  // the pilot's head, already in his helmet
  function pilot(t, team) {
    const h = window.FrogArt.parts([0, 0, 0], team), g = new T.Group(), L = look(t), kind = L / 10 | 0; g.add(h.head); h.head.position.set(0, 0, 0); h.lids.forEach((l, i) => { h.head.add(l); l.position.set(...window.FrogArt.PIVOT.lid[i]); });
    const cap = new T.Group(); cap.position.set(0, .56, -.2); cap.rotation.x = -.28; h.head.add(cap);
    if (kind === 1) { const c = { 13: 0x7d9a34, 14: 0x39425f, 15: C.red }[L], c2 = L === 15 ? C.gold : C.red; put(cap, ball, c, { s: [.58, .36, .5], p: [0, .04, 0] }); put(cap, ball, c2, { s: [.1, .37, .52], p: [0, .055, 0] }); for (const e of [-1, 1]) { put(cap, ball, 0x7a1424, { s: [.17, .11, .1], p: [e * .2, .2, .4] }); put(cap, ball, 0xffa07a, { s: [.05, .04, .05], p: [e * .24, .27, .45], flat: true }); put(cap, rod, c2, { s: [.13, .1, .13], p: [e * .58, -.12, .1] }).rotation.z = Math.PI / 2; if (L === 15) put(cap, cone, 0xfff3d8, { s: [.12, .48, .12], p: [e * .44, .42, -.1] }).rotation.z = -e * .5; } }
    else if (kind === 2) { const b = L === 25; put(cap, ball, b ? 0x3f9cf4 : C.white, { s: [.62, .3, .54], p: [0, .14, -.02] }); put(cap, rod, b ? C.gold : 0xff9430, { s: [.55, .14, .48], p: [0, .02, 0] }); put(cap, ball, C.dark, { s: [.42, .05, .24], p: [0, .02, .5] }); put(cap, ball, C.gold, { s: [.11, .11, .06], p: [0, .16, .5] }); for (const e of [-1, 1]) put(cap, rod, b ? C.gold : 0xff9430, { s: [.15, .12, .15], p: [e * .6, -.12, .12] }).rotation.z = Math.PI / 2; }
    else if (kind === 3) { const c = { 33: 0x5a38c8, 34: 0x333c58, 35: 0xf4f2ff }[L], c2 = { 33: 0x39425f, 34: 0x6a45d8, 35: C.gold }[L], v = { 33: 0x6ff2ff, 34: 0x8cf03c, 35: 0xff8ae6 }[L]; put(cap, ball, c, { s: [.62, .42, .56], p: [0, .06, 0] }); put(cap, ball, c2, { s: [.1, .43, .57], p: [0, .075, 0] }); put(h.head, ball, v, { s: [.62, .25, .36], p: [0, .66, .26] }); put(h.head, ball, C.white, { s: [.12, .05, .05], p: [-.26, .8, .52], flat: true }); }
    else { put(cap, ball, C.leather, { s: [.56, .32, .48], p: [0, .04, 0] }); for (const e of [-1, 1]) { const q = put(cap, rod, C.gold, { s: [.17, .1, .17], p: [e * .19, .22, .36] }); q.rotation.x = 1; put(cap, rod, t[1] > 1 ? 0x8cf03c : C.glass, { s: [.115, .112, .115], p: [e * .19, .23, .366], flat: true }).rotation.x = 1; put(cap, rod, C.red, { s: [.14, .1, .14], p: [e * .57, -.12, .12] }).rotation.z = Math.PI / 2; } }
    return g;
  }
  function hull(t) {
    const g = new T.Group(), L = look(t), [a, b, c] = t;
    if (!L) {
      const Y = 0xffc92a; put(g, ball, Y, { s: [.52, .4, .7], p: [0, .1, .05] }); put(g, ball, C.red, { s: [.535, .12, .715], p: [0, .02, .05] }); put(g, ball, 0xfff0a0, { s: [.44, .07, .5], p: [0, .4, .12] }); put(g, ball, Y, { s: [.34, .36, .42], p: [0, .42, -.36] }); put(g, rod, C.steel, { s: [.06, .4, .06], p: [0, .84, -.3] });
      const q = put(g, rod, Y, { s: [.1, 1, .1], p: [0, .4, -.98] }); q.rotation.x = Math.PI / 2 - .18; put(g, cube, C.red, { s: [.06, .42, .24], p: [0, .62, -1.42] }); put(g, cube, C.red, { s: [.5, .05, .16], p: [0, .46, -1.3] });
      for (const e of [-1, 1]) { put(g, rod, C.steel, { s: [.045, 1.2, .045], p: [e * .42, -.42, .02] }).rotation.x = Math.PI / 2; for (const z of [-.3, .34]) put(g, rod, C.steel, { s: [.04, .3, .04], p: [e * .38, -.28, z] }).rotation.z = e * .3; gunAt(g, e * .46, -.12, .42, a > 1 ? C.gold : c ? 0x22c4bc : C.red, (c > 1 ? 1.4 : 1.05)); if (a) gunAt(g, e * .24, -.24, .5, a > 1 ? C.gold : C.red, 1); if (b) { put(g, rod, C.steel, { s: [.12, .4, .12], p: [e * .32, .5, -.5] }).rotation.x = Math.PI / 2; put(g, rod, 0xff8a2a, { s: [.085, .41, .085], p: [e * .32, .5, -.51], flat: true }).rotation.x = Math.PI / 2; } }
    } else if (L < 20) {
      const best = L === 15, H = { 13: 0x7f9e36, 14: 0x39425f, 15: 0xe0282c }[L], R = best ? C.gold : C.red, D = { 13: 0x4d6a20, 14: 0x232a42, 15: 0xa01426 }[L];
      put(g, ball, H, { s: [.42, .36, .98], p: [0, .08, .22] }); put(g, ball, D, { s: [.35, .4, .5], p: [0, .4, -.38] }); put(g, rod, C.steel, { s: [.09, .4, .09], p: [0, .84, -.32] }); const q = put(g, cone, H, { s: [.27, 1.35, .24], p: [0, .34, -.98] }); q.rotation.x = -Math.PI / 2 + .16; put(g, cube, R, { s: [.07, .56, .3], p: [0, .74, -1.5] }).rotation.x = -.3; put(g, cube, R, { s: [.72, .05, .2], p: [0, .5, -1.4] });
      // the mouth goes round the nose, with teeth and two angry eyes
      put(g, ball, 0x7a1020, { s: [.4, .13, .72], p: [0, -.02, .52] }); for (let i = 0; i < 9; i++) { const w = -1.3 + i * .325; put(g, cone, C.white, { s: [.06, .15, .06], p: [Math.sin(w) * .4, .03, .52 + Math.cos(w) * .7], edge: 0x333333 }).rotation.x = Math.PI; }
      for (const e of [-1, 1]) {
        const eye = put(g, ball, best ? 0xffe45c : C.white, { s: [.05, .09, .14], p: [e * .34, .22, .84] }); eye.rotation.y = -e * .5; put(g, ball, best ? 0x1c0d10 : C.red, { s: [.03, .05, .06], p: [e * .375, .22, .87], flat: true });
        if (best) { put(g, cone, 0xfff3d8, { s: [.08, .4, .08], p: [e * .24, .46, .6] }).rotation.x = -.9; for (let i = 0; i < 3; i++) { const w = put(g, cone, C.gold, { s: [.2 - i * .03, .95 - i * .2, .045], p: [e * (.72 - i * .05), .16, .16 - i * .27] }); w.rotation.set(0, e * (.15 + i * .35), -e * 1.45); } }
        else put(g, cube, D, { s: [.72, .07, .34], p: [e * .6, .08, .04] });
        const X = e * (best ? .74 : .78); put(g, rod, best ? C.red : L === 14 ? C.red : H, { s: [.17, .56, .17], p: [X, -.08, .1] }).rotation.x = Math.PI / 2; put(g, rod, C.dark, { s: [.14, .57, .14], p: [X, -.08, .106], flat: true }).rotation.x = Math.PI / 2; for (const [x, y] of [[0, .07], [-.07, -.03], [.07, -.03]]) put(g, ball, 0xff8a2a, { s: [.042, .042, .04], p: [X + x, y - .08, .4], flat: true });
        put(g, rod, C.dark, { s: [.13, .1, .13], p: [e * .34, -.36, -.1] }).rotation.z = Math.PI / 2; if (L > 13) put(g, rod, C.steel, { s: [.11, .5, .11], p: [e * .3, .56, -.5] }).rotation.x = Math.PI / 2;
      }
      gunAt(g, 0, -.3, .7, C.gold, 1.5); if (best) for (let i = 0; i < 5; i++) put(g, cone, C.gold, { s: [.09, .3 - i * .03, .12], p: [0, .84 - i * .1, -.62 - i * .17] }).rotation.x = -.4; if (L === 14) put(g, ball, C.red, { s: [.1, .3, .7], p: [0, .16, .2] });
    } else if (L < 30) {
      const lv = L - 20, H = [0xf4f7ff, 0xff8a26, 0x2f86ee][lv - 3], R = [0xff8a26, 0xf4f7ff, C.gold][lv - 3];
      put(g, ball, H, { s: [.56, .46, .62], p: [0, .06, .86] }); put(g, rod, H, { s: [.55, 1.9, .45], p: [0, .06, -.1] }).rotation.x = Math.PI / 2; put(g, ball, H, { s: [.55, .45, .4], p: [0, .06, -1.05] }); put(g, rod, R, { s: [.562, 1.88, .14], p: [0, -.08, -.1] }).rotation.x = Math.PI / 2; put(g, ball, R, { s: [.575, .14, .632], p: [0, -.08, .86] });
      put(g, ball, C.glass, { s: [.44, .22, .42], p: [0, .2, 1.08] }); put(g, ball, C.white, { s: [.1, .05, .06], p: [-.18, .34, 1.32], flat: true }); put(g, ball, R, { s: [.26, .32, .3], p: [0, .56, .92] }); put(g, rod, C.steel, { s: [.08, .3, .08], p: [0, .92, .92] }); put(g, ball, R, { s: [.28, .66, .42], p: [0, .6, -1.06] }); put(g, rod, C.steel, { s: [.09, .3, .09], p: [0, 1.22, -1.08] });
      put(g, hoop, C.steel, { s: [.5, .5, .48], p: [0, .5, .06] }); put(g, rod, C.dark, { s: [.46, .1, .44], p: [0, .46, .06], flat: true });
      for (const e of [-1, 1]) { for (const z of [-.45, -.75]) put(g, ball, C.glass, { s: [.05, .1, .1], p: [e * .53, .16, z] }); for (const z of [.7, -.8]) put(g, rod, C.dark, { s: [.15, .12, .15], p: [e * .46, -.42, z] }).rotation.z = Math.PI / 2; put(g, rod, C.steel, { s: [.15, .5, .15], p: [e * .4, .62, -.92] }).rotation.x = Math.PI / 2; gunAt(g, e * .6, -.02, .66, R, 1.1); }
      if (lv > 3) { put(g, cube, 0xb06a30, { s: [.44, .4, .44], p: [0, -.72, -.1] }); put(g, cube, C.gold, { s: [.47, .09, .47], p: [0, -.56, -.1] }); put(g, cube, C.gold, { s: [.12, .42, .47], p: [0, -.72, -.1] }); }
      if (lv === 5) for (const e of [-1, 1]) { const w = put(g, cube, C.gold, { s: [.6, .06, .3], p: [e * .7, .3, -1.05] }); w.rotation.z = e * .25; put(g, cube, C.gold, { s: [.06, .4, .26], p: [e * .98, .5, -1.05] }); }
    } else {
      const lv = L - 30, H = [0x5a38c8, 0x333c58, 0xf4f2ff][lv - 3], R = [0x2c3350, 0x6a45d8, C.gold][lv - 3], G = [0x6ff2ff, 0x8cf03c, 0xff8ae6][lv - 3];
      put(g, wedge, H, { s: [.86, 1.5, .3], p: [0, .06, .52] }).rotation.x = Math.PI / 2; const k = put(g, wedge, H, { s: [.86, .8, .3], p: [0, .06, -.62] }); k.rotation.x = -Math.PI / 2; put(g, wedge, R, { s: [.34, 1.36, .37], p: [0, .07, .5] }).rotation.x = Math.PI / 2; put(g, ball, R, { s: [.5, .2, .46], p: [0, .22, 0] }); put(g, ball, G, { s: [.08, .08, .08], p: [0, .06, 1.24], flat: true });
      for (const [x, y, z, r] of rotors(t)) { const l = Math.hypot(x, z), m = put(g, cube, lv === 5 ? C.gold : R, { s: [.17, .09, l], p: [x / 2, y - .1, z / 2] }); m.rotation.y = Math.atan2(x, z); put(g, hoop, H, { s: [r + .08, .9, r + .08], p: [x, y, z] }); const o = put(g, hoop, G, { s: [r + .085, .3, r + .085], p: [x, y + .115, z], flat: true }); }
      for (const e of [-1, 1]) { put(g, cube, G, { s: [.05, .03, .8], p: [e * .4, .25, .5], flat: true }).rotation.y = -e * .52; gunAt(g, e * .26, -.12, .62, G, 1.15); const f = put(g, cube, R, { s: [.05, .4, .3], p: [e * .34, .4, -.68] }); f.rotation.z = -e * .4; }
    }
    return g;
  }
  // where his head comes out of the hull, and how big; and how far up the whole of him flies
  const seat = t => { const k = look(t) / 10 | 0; return k === 1 ? [0, .24, .16, .62] : k === 2 ? [0, .42, .1, .62] : k === 3 ? [0, .22, .02, .66] : [0, .26, .16, .68]; };
  const size = t => { const L = look(t), m = Math.max(...t); return .88 * (L ? [1.02, 1.06, 1.12][m - 3] * (L > 30 ? .86 : 1) : 1); };
  function blades(n, c, tip, ringed) { const g = new T.Group(); for (let i = 0; i < n; i++) { const q = new T.Group(); q.rotation.y = i * 6.283 / n; g.add(q); put(q, cube, c, { s: [ringed ? .2 : .13, .04, .94], p: [0, 0, .5], edge: 0x222222 }).rotation.z = .16; if (!ringed) put(q, cube, tip, { s: [.135, .045, .18], p: [0, 0, .88], flat: true }).rotation.z = .16; } put(g, rod, ringed ? tip : C.steel, { s: [.11, .16, .11] }); return g; }
  function wing(best) { const g = new T.Group(), H = best ? 0x6a45d8 : 0x39425f, G = best ? 0xff8ae6 : 0x8cf03c; put(g, ball, H, { s: [.2, .13, .28] }); put(g, ball, G, { s: [.1, .06, .08], p: [0, .05, .22], flat: true }); put(g, cube, H, { s: [.8, .05, .1] }); for (const e of [-1, 1]) { put(g, hoop, H, { s: [.21, .5, .21], p: [e * .42, .03, 0] }); put(g, hoop, G, { s: [.215, .2, .215], p: [e * .42, .075, 0], flat: true }); } return g; }
  function rocket3(best) { const g = new T.Group(); put(g, rod, best ? C.red : C.white, { s: [.09, .4, .09] }).rotation.x = Math.PI / 2; put(g, cone, best ? C.gold : C.red, { s: [.09, .2, .09], p: [0, 0, .3] }).rotation.x = Math.PI / 2; for (const a of [0, Math.PI / 2]) put(g, cube, best ? C.gold : C.red, { s: [.34, .03, .14], p: [0, 0, -.17] }).rotation.z = a; put(g, ball, 0xffa82e, { s: [.08, .08, .24], p: [0, 0, -.34], flat: true }); put(g, ball, 0xfff6c0, { s: [.045, .045, .14], p: [0, .03, -.3], flat: true }); return g; }
  // where he lands: a pad with an H, its ring in the colour of his path
  function helipad(kind) { const g = new T.Group(), c = [0xffd02e, C.red, 0xff9430, 0x9a6cff][kind]; put(g, rod, 0x59647e, { s: [.74, .1, .74], p: [0, .05, 0] }); put(g, rod, c, { s: [.64, .02, .64], p: [0, .1, 0], flat: true }); put(g, rod, 0x465068, { s: [.55, .02, .55], p: [0, .104, 0], flat: true }); for (const e of [-1, 1]) put(g, cube, C.white, { s: [.11, .02, .56], p: [e * .19, .112, 0], flat: true }); put(g, cube, C.white, { s: [.3, .02, .11], p: [0, .112, 0], flat: true }); for (let i = 0; i < 4; i++) put(g, ball, c, { s: [.07, .08, .07], p: [Math.sin(i * 1.571 + .785) * .68, .12, Math.cos(i * 1.571 + .785) * .68] }); return g; }
  function parachute() { const g = new T.Group(); for (let i = 0; i < 6; i++) { const q = new T.Group(); q.rotation.y = i * 1.047; g.add(q); put(q, ball, i % 2 ? C.white : C.red, { s: [.3, .3, .42], p: [0, 1.25, .26] }); const l = put(q, rod, 0x5a4636, { s: [.012, .85, .012], p: [0, .72, .36] }); l.rotation.x = .55; } return g; }
  window.ChopperArt = { hull, pilot, rotors, blades, seat, size, look, wing, rocket: rocket3, helipad, parachute };
})();
