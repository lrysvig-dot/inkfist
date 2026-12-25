/* The Fighter Jet Frog. First his pictures: his card, his portrait and fifteen upgrades. Then JetArt: his aircraft in 3D.
   He starts in a stubby little blue jet. Then each path is something else altogether: a fat bomber with the mouth of a shark
   that ends as a black flying wing; a bird of prey with feathers for wings; a flying saucer that hangs over the bugs. */
(function () {
  'use strict';
  const U = window.UpgradeArt, { P, at, oval, sheet } = U.tools, { ramp, poly, edge, darker, form, blob, finish } = window.HeroArt.brush, { HIDE, CLOTH, LEATHER, GOLD, WHITE, IRON, go, line, head, plan, keep, rim } = U.brush, { RED, OLIVE, COAL, ORANGE, SEA, VIOLET, SNOW, GLASS, CYAN, PINK, GREEN, gun, rocket, bolt, star, flash, gust, bullet } = U.air;
  const BLUE = ['#b8e2ff', '#4f9cf8', '#2362d4', '#0d2a78'], SAND = ['#fff0c0', '#e8b95c', '#b87a26', '#5a340a'], NIGHT = ['#6a7294', '#343a58', '#1b1f38', '#090a18'], SILVER = ['#ffffff', '#dfe6f4', '#a3b0cc', '#3c4668'], TEAL = ['#c8fff4', '#3fe0cc', '#12a094', '#04504c'];
  // the paint of each aircraft at levels 3, 4 and 5: hull, trim, light
  const PAINT = [[[OLIVE, ORANGE, GOLD], [SAND, RED, GOLD], [NIGHT, RED, RED]], [[RED, WHITE, ORANGE], [BLUE, GOLD, GOLD], [GOLD, WHITE, SEA]], [[SNOW, TEAL, CYAN], [VIOLET, COAL, CYAN], [NIGHT, PINK, PINK]]];

  // ---------- pieces ----------
  // fire out of an engine, to the right of x, y
  const fire = (g, x, y, k, c) => at(g, x, y, 0, k, () => { for (const [C, w, l, i] of c || [['#ff5a1a', 34, 130, 12], ['#ffc22e', 23, 94, 1], ['#fffbd0', 11, 56, 1]]) form(g, P(`M0 ${-w * .8}Q${l * .4} ${-w * 1.15} ${l} 0Q${l * .4} ${w * 1.15} 0 ${w * .8}Z`), C, { dark: 0, ink: i }); });
  const glowFire = c => [[c[2], 34, 130, 12], [c[1], 23, 94, 1], ['#ffffff', 11, 56, 1]];
  const nozzle = (g, x, y, k) => at(g, x, y, 0, k, () => { form(g, P('M-34 -40H10L22 -30V30L10 40H-34Z'), go(g, IRON, 0, -40, 0, 40), { dark: 8 }); line(g, 'M-12 -38V38', 7, IRON[3] + 'a0'); line(g, 'M6 -36V36', 7, IRON[3] + 'a0'); });
  // a bomb hanging nose down
  const bomb = (g, x, y, a, k, c, band) => at(g, x, y, a, k, () => { for (const e of [-1, 1]) form(g, P(`M${e * 10} -84L${e * 50} -112V-66L${e * 24} -40Z`), go(g, c, -40, -110, 40, -40), { dark: 5 }); form(g, P('M-12 -108H12V-50H-12Z'), go(g, c, -12, 0, 12, 0), { dark: 0 }); form(g, P('M-22 -62H22C46 -36 52 10 40 46C32 76 14 94 0 98C-14 94 -32 76 -40 46C-52 10 -46 -36 -22 -62Z'), go(g, c, -44, 0, 44, 0), { dark: 11, shade: c[3] + 'a0', on: () => { poly(g, band || '#ffd23e', -60, -34, 60, -34, 60, -14, -60, -14); poly(g, '#ffffff70', -34, -60, -20, -60, -24, 70, -36, 60); } }); });
  const missile = (g, x, y, a, k, c, trim) => at(g, x, y, a, k, () => { for (const e of [-1, 1]) form(g, P(`M96 ${e * 14}L128 ${e * 40}H146L140 ${e * 12}Z`), go(g, trim, 100, -40, 140, 40), { dark: 0 }); form(g, P('M34 -17H142V17H34Z'), go(g, c, 0, -17, 0, 17), { dark: 5, shade: c[3] + '90', on: () => poly(g, '#ffffff80', 34, -12, 144, -12, 144, -6, 34, -6) }); form(g, P('M38 -17Q10 -14 -8 0Q10 14 38 17Z'), go(g, trim, 0, -17, 0, 17), { dark: 0 }); });
  const propeller = (g, x, y, r, c) => { g.save(); g.globalAlpha = .5; form(g, oval(x, y, r * .2, r), '#ffffff', { dark: 0, ink: 7 }); g.restore(); for (const e of [-1, 1]) form(g, P(`M${x - 7} ${y}Q${x - 13} ${y + e * r * .5} ${x - 3} ${y + e * r}Q${x + 11} ${y + e * r * .5} ${x + 7} ${y}Z`), '#3a4468', { dark: 0, ink: 9 }); form(g, oval(x - 4, y, 13, 15), go(g, c, x - 14, y - 14, x + 10, y + 14), { dark: 0 }); };
  const cloud = (g, x, y, k, c) => at(g, x, y, 0, k, () => form(g, P('M-70 30C-104 30 -104 -14 -66 -14C-62 -52 -10 -58 4 -28C30 -50 70 -28 60 0C92 4 86 34 58 30Z'), c || go(g, SNOW, 0, -50, 0, 30), { dark: 9, shade: '#8a86c060' }));

  /* What he wears, 0, 0 being the middle of his face. A pilot's helmet with one big visor pushed up; for the bomber a fur-lined flying hat; for
     the star fighter a round glass over his whole head, drawn after it. */
  function gear(g, o) {
    const { top, main } = o, big = top > 2 ? main : -1, c = big < 0 ? [WHITE, BLUE, GLASS] : PAINT[big][top - 3];
    if (big === 0 && top < 5) {
      for (const e of [-1, 1]) form(g, P(`M${e * 96} -92C${e * 142} -86 ${e * 150} -20 ${e * 138} 30Q${e * 122} 60 ${e * 104} 30Q${e * 112} -30 ${e * 96} -92Z`), go(g, LEATHER, e * 90, -90, e * 150, 30), { dark: 8, shade: LEATHER[3] + 'a0' });
      form(g, P('M-122 -64C-134 -150 -76 -190 0 -190C76 -190 136 -150 122 -64Q62 -112 0 -104Q-62 -112 -122 -64Z'), go(g, LEATHER, -90, -190, 90, -60), { dark: 14, shade: LEATHER[3] + 'a0', on: () => { line(g, 'M0 -196V-100', 6, LEATHER[3] + 'c0'); poly(g, '#ffffff50', -110, -92, -100, -140, -66, -168, -86, -128, -94, -90); } });
      form(g, P('M-126 -58Q-140 -84 -114 -92Q-104 -118 -76 -108Q-58 -130 -34 -114Q-14 -132 8 -116Q32 -130 50 -112Q78 -122 92 -98Q120 -100 122 -74Q132 -56 116 -52Q60 -92 0 -88Q-60 -92 -112 -50Q-122 -48 -126 -58Z'), go(g, WHITE, 0, -128, 0, -50), { dark: 7, shade: '#b89a6a90' });
      for (const e of [-1, 1]) { form(g, oval(e * 42, -146, 38, 27), go(g, GOLD, 0, -172, 0, -118), { dark: 0 }); form(g, oval(e * 42, -146, 26, 17), go(g, top === 4 ? RED : GLASS, e * 42 - 18, -160, e * 42 + 18, -130), { dark: 0, ink: 7, on: () => poly(g, '#ffffffc0', e * 42 - 20, -140, e * 42 - 2, -168, e * 42 + 8, -168, e * 42 - 10, -130) }); }
    } else if (big === 2) {
      form(g, P('M-112 86Q0 128 112 86L120 118Q0 164 -120 118Z'), go(g, c[1], -110, 90, 110, 130), { dark: 7, shade: c[1][3] + '80' });
      g.save(); g.globalAlpha = .26; g.fillStyle = c[2][0]; g.fill(oval(0, -26, 152, 150)); g.restore(); edge(g, oval(0, -26, 152, 150), 15, '#1d1038'); edge(g, oval(0, -26, 150, 148), 7, c[2][0]); line(g, 'M-122 -56Q-104 -126 -46 -150', 17, '#ffffffd8'); line(g, 'M-20 -160L-6 -162', 15, '#ffffffd8'); line(g, 'M124 10Q116 48 94 70', 9, '#ffffff90');
      line(g, 'M96 -138L122 -186', 11, '#1d1038'); line(g, 'M96 -138L122 -186', 5, IRON[1]); form(g, oval(124, -190, 14, 14), c[2][1], { dark: 0, ink: 9 });
    } else {
      const down = big === 0;                                        // the stealth pilot has his visor down
      form(g, P('M-126 -46C-142 -150 -78 -202 0 -202C80 -202 144 -150 124 -46Q112 -66 98 -70Q50 -106 0 -104Q-52 -106 -100 -70Q-114 -66 -126 -46Z'), go(g, c[0], -90, -200, 90, -50), { dark: 15, shade: c[0][3] + '90', on: () => { poly(g, c[1][1], -24, -210, 24, -210, 16, -96, -16, -96); poly(g, '#ffffff80', -114, -90, -104, -146, -68, -178, -90, -132, -98, -88); } });
      if (down) form(g, P('M-120 -66Q-60 -96 0 -88Q60 -96 118 -66L108 -4Q60 -22 14 -14L0 2L-14 -14Q-60 -22 -110 -4Z'), go(g, c[2], 0, -90, 0, 0), { dark: 6, shade: c[2][3] + '80', on: () => { poly(g, '#ffffffb0', -102, -62, -50, -78, -68, -26, -102, -18); poly(g, '#ffffff70', 32, -80, 52, -82, 36, -22, 18, -20); } });
      else form(g, P('M-112 -104Q-60 -168 0 -166Q60 -168 112 -104Q104 -78 88 -84Q46 -116 0 -114Q-46 -116 -88 -84Q-104 -78 -112 -104Z'), go(g, big === 1 ? c[2] : ORANGE, 0, -166, 0, -84), { dark: 6, on: () => { poly(g, '#ffffffd0', -86, -96, -54, -150, -32, -156, -62, -92); poly(g, '#ffffff80', 34, -110, 48, -156, 58, -152, 46, -106); } });
      for (const e of [-1, 1]) { form(g, oval(e * 122, -30, 19, 36), go(g, c[1], 0, -66, 0, 6), { dark: 7, shade: c[1][3] + '90' }); blob(g, e * 122 - 5, -44, 5, 11, '#ffffffb0'); }
      if (big === 1 && top === 5) star(g, 0, -184, 26, GOLD[1], 5);
    }
  }
  const face = (g, x, y, k, o, hide) => at(g, x, y, -.03, k, () => { head(g, { top: 0, main: -1, open: 0 }, hide); gear(g, o); });

  // ---------- the four aircraft, nose to the left, on a 500 x 500 sheet ----------
  function stubby(g, o, hide) {
    const [a, b, c] = o.t;
    if (b) gust(g, [['M424 420H494', 9], ['M392 452H470', 9]]);
    form(g, P('M250 268L330 196L392 198L352 280Z'), go(g, BLUE, 250, 196, 390, 280), { dark: 7, shade: BLUE[3] + '90' });
    form(g, P('M348 282L404 126Q440 112 476 122L456 290Z'), go(g, RED, 360, 120, 470, 290), { dark: 11, shade: RED[3] + '90', on: () => poly(g, '#fffdf2', 380, 178, 480, 168, 480, 196, 370, 206) });
    fire(g, 454, 318, b ? 1.12 : .8); nozzle(g, 440, 318, 1.08);
    face(g, 208, 232, 1, o, hide);
    form(g, P('M24 344C28 292 82 274 128 290Q210 336 322 280Q420 252 436 288C450 330 430 372 380 388C280 416 150 414 84 398C44 388 22 376 24 344Z'), go(g, BLUE, 40, 280, 330, 410), { dark: 16, shade: BLUE[3] + '90', on: () => { poly(g, '#fffdf2', 0, 366, 460, 340, 460, 368, 0, 398); poly(g, '#ffffff80', 96, 306, 150, 322, 220, 330, 220, 340, 140, 336, 92, 320); } });
    form(g, P('M24 344C28 306 56 286 92 284Q80 336 96 401C46 392 22 376 24 344Z'), go(g, RED, 24, 290, 96, 400), { dark: 8, shade: RED[3] + '90', on: () => poly(g, '#ffffff80', 40, 340, 60, 304, 72, 302, 54, 346) });
   
    form(g, P('M236 352L346 332L478 442Q440 466 390 458Z'), go(g, BLUE, 240, 330, 440, 460), { dark: 11, shade: BLUE[3] + '90', on: () => poly(g, RED[1], 420, 380, 500, 440, 440, 480, 372, 460) }); star(g, 330, 384, 24, '#fffdf2', 5);
    gun(g, 176, 414, -.05, a ? 1.02 : .8, a ? GOLD : IRON); if (c) gun(g, 218, 438, -.05, c > 1 ? 1 : .84, c > 1 ? RED : CLOTH[2]);
    if (a > 1) bomb(g, 318, 460, .2, .42, IRON, '#f0362c');
  }
  function bomber(g, o, hide) {
    const [H, R] = PAINT[0][o.top - 3], lv = o.top;
    if (lv === 5) return stealth(g, o, hide);
    form(g, P('M262 236L322 124H384L356 246Z'), go(g, H, 262, 124, 380, 246), { dark: 8, shade: H[3] + 'a0' }); form(g, P('M270 168H344Q356 184 344 200H270Q258 184 270 168Z'), go(g, H, 0, 168, 0, 200), { dark: 5 }); propeller(g, 260, 184, 42, R);
    form(g, P('M396 268L434 122Q466 108 492 122L488 290Z'), go(g, R, 396, 120, 490, 290), { dark: 11, shade: R[3] + '90', on: () => poly(g, '#ffffff60', 430, 150, 446, 136, 430, 270, 414, 270) });
    face(g, 208, 220, .96, o, hide);
    form(g, P('M14 334C16 276 78 262 132 282Q210 318 324 272Q440 244 486 262C500 300 486 344 440 364C330 404 170 412 92 398C36 388 12 372 14 334Z'), go(g, H, 40, 270, 330, 410), { dark: 17, shade: H[3] + 'a0', on: () => { if (lv === 3) for (const [x, y, a, b] of [[190, 372, 46, 16], [390, 300, 44, 18], [300, 330, 30, 14]]) blob(g, x, y, a, b, H[3] + '60'); else { poly(g, R[1], 0, 352, 500, 318, 500, 340, 0, 378); } poly(g, '#ffffff60', 120, 296, 160, 312, 230, 314, 230, 324, 150, 324, 112, 306); } });
    form(g, P('M24 352Q104 366 184 334C180 382 126 410 74 402Q38 392 24 352Z'), '#8a1420', { dark: 0, ink: 11, on: () => { blob(g, 104, 400, 44, 20, '#ff6a6a'); for (let i = 0; i < 6; i++) { poly(g, '#ffffff', 34 + i * 25, 352 - i, 59 + i * 25, 350 - i * 3, 48 + i * 24, 377 - i); poly(g, '#ffffff', 50 + i * 20, 412 - i * 2, 72 + i * 20, 410 - i * 4, 62 + i * 20, 385 - i * 2); } } }); form(g, P('M112 306Q144 288 172 306Q160 334 132 332Q114 324 112 306Z'), '#ffffff', { dark: 0, ink: 10 }); blob(g, 140, 314, 9, 11, '#16122a'); line(g, 'M104 300L170 292', 11, '#1d1526');
    // the bomb aimer's round glass nose
    form(g, P('M22 330C28 288 60 268 96 274Q86 304 98 326Q60 340 22 330Z'), go(g, GLASS, 14, 272, 98, 330), { dark: 7, shade: GLASS[3] + '80', on: () => { line(g, 'M58 262Q46 300 58 340', 7, H[3]); poly(g, '#ffffffc0', 32, 316, 42, 290, 52, 286, 42, 318); } });
    form(g, P('M160 390H330L316 418H176Z'), '#1d1526', { dark: 0, ink: 11 }); for (const [x, y] of lv > 3 ? [[196, 440], [248, 462], [300, 442]] : [[214, 440], [280, 440]]) bomb(g, x, y, 0, .42, lv > 3 ? RED : IRON, lv > 3 ? '#fffdf2' : '#ffd23e');
    // near wing and its two engines
    form(g, P('M270 322L372 304L474 402Q440 430 396 424Z'), go(g, H, 270, 304, 440, 424), { dark: 12, shade: H[3] + 'a0', on: () => poly(g, R[1], 424, 350, 500, 400, 440, 450, 390, 426) });
    for (const [x, y, k] of [[296, 330, 1], [364, 386, 1.1]]) at(g, x, y, 0, k, () => { form(g, P('M-34 -24H44Q62 0 44 24H-34Q-48 0 -34 -24Z'), go(g, H, 0, -24, 0, 24), { dark: 7, shade: H[3] + 'a0' }); line(g, 'M-14 -22V22', 8, R[1]); propeller(g, -44, 0, 52, R); });
  }
  function stealth(g, o, hide) {
    const [H, R] = PAINT[0][2]; for (const e of [-1, 1]) at(g, 250 + e * 66, 154, -Math.PI / 2, .56, () => fire(g, 0, 0, 1, glowFire(RED)));
    form(g, P('M250 130L306 158L492 292L444 330L392 304L340 338L250 308L160 338L108 304L56 330L8 292L194 158Z'), go(g, H, 60, 150, 430, 340), { dark: 14, shade: H[3] + 'a0', on: () => { for (const e of [-1, 1]) poly(g, '#ffffff28', 250 + e * 60, 160, 250 + e * 236, 290, 250 + e * 200, 296, 250 + e * 60, 196); } });
    face(g, 250, 226, .98, o, hide);
    form(g, P('M28 300L150 292Q250 336 350 292L472 300L400 352L352 344L310 392L250 372L190 392L148 344L100 352Z'), go(g, H, 100, 290, 380, 390), { dark: 15, shade: '#000000a0', on: () => { for (const e of [-1, 1]) poly(g, '#ffffff38', 250 + e * 100, 306, 250 + e * 206, 306, 250 + e * 150, 326, 250 + e * 104, 326); } });
    line(g, 'M32 302L150 294Q250 338 350 294L468 302', 17, '#140812'); line(g, 'M32 302L150 294Q250 338 350 294L468 302', 7, RED[1]); for (const e of [-1, 1]) form(g, P(`M${250 + e * 44} 352L${250 + e * 92} 336L${250 + e * 76} 364Z`), go(g, RED, 0, 330, 0, 370), { dark: 0, ink: 8 });
    bomb(g, 250, 426, 0, .8, COAL, '#ffd23e'); at(g, 250, 432, 0, 1, () => { blob(g, 0, 0, 19, 19, '#ffd23e'); for (let i = 0; i < 3; i++) at(g, 0, 0, i * 2.094, 1, () => poly(g, '#1d1526', -5, -5, -10, -17, 10, -17, 5, -5)); blob(g, 0, 0, 5, 5, '#1d1526'); });
  }
  // one long feather, its root at x, y, pointing down before it is turned by a
  const quill = (g, x, y, a, l, w, c) => at(g, x, y, a, 1, () => form(g, P(`M${-w * .45} 0Q${-w * 1.05} ${l * .6} 0 ${l}Q${w * 1.05} ${l * .6} ${w * .45} 0Z`), go(g, c, -w, 0, w, l), { dark: 6, shade: c[3] + '70', on: () => line(g, `M0 ${l * .16}V${l * .8}`, 5, c[3] + '60') }));
  // the bird of prey, coming straight at you with its wings up: falcon, thunderbird, golden eagle
  function dagger(g, o, hide) {
    const lv = o.top, best = lv === 5, [A, B, M, D] = [[WHITE, ORANGE, RED, RED], [WHITE, GOLD, BLUE, BLUE], [WHITE, ORANGE, GOLD, GOLD]][lv - 3], n = [6, 7, 8][lv - 3], L = [196, 212, 232][lv - 3];
    if (best) star(g, 250, 230, 246, go(g, ORANGE, 40, 20, 460, 440), 18);
    for (const i of [-2, 2, -1, 1, 0]) quill(g, 250 + i * 16, 352, -i * .26, 118 - Math.abs(i) * 6, 25, i % 2 ? A : M);
    for (const e of [-1, 1]) at(g, 250, 0, 0, 1, () => {
      g.scale(e, 1); for (let i = n - 1; i >= 0; i--) quill(g, 66 + (n - i) * 5, 268 + i * 6, -2.42 + i * (1.5 / n), L - i * 9, 29, i % 2 ? B : A); for (let i = n - 2; i >= 0; i--) quill(g, 60 + (n - i) * 5, 274 + i * 6, -2.36 + i * (1.5 / n), L * .68 - i * 7, 28, i % 2 ? M : B === ORANGE && best ? ORANGE : M); for (let i = 3; i >= 0; i--) quill(g, 58, 284 + i * 9, -2.2 + i * .34, L * .4, 28, best ? ORANGE : D);
      form(g, P('M30 262C70 236 106 246 116 276C112 316 70 344 24 340Z'), go(g, M, 30, 240, 110, 340), { dark: 10, shade: M[3] + '90' });
      // claws, each round a missile
      missile(g, 34, 432, 0, .86, WHITE, RED); for (const x of [62, 82, 102]) form(g, P(`M${x - 8} 402Q${x + 2} 392 ${x + 9} 404L${x + 4} 442Q${x - 4} 446 ${x - 6} 436Z`), go(g, GOLD, 0, 396, 0, 444), { dark: 0, ink: 9 });
    });
    form(g, P('M250 252C322 252 348 300 334 352C322 398 282 420 250 424C218 420 178 398 166 352C152 300 178 252 250 252Z'), go(g, best ? WHITE : M, 180, 260, 320, 420), { dark: 14, shade: (best ? GOLD : M)[3] + '80', on: () => { for (const [y, w] of [[352, 5], [382, 4]]) for (let i = 0; i < w; i++) line(g, `M${250 + (i - (w - 1) / 2) * 30 - 13} ${y}q13 17 26 0`, 6, (best ? GOLD : M)[3] + '90'); } });
    face(g, 250, 214, .98, o, hide);
    // the crest, and the hooked beak of the machine under his chin
    for (const [a, l] of [[-.52, 62], [.52, 62], [0, 86]]) quill(g, 250 + a * 44, 30 + Math.abs(a) * 12, Math.PI + a, l, 19, a ? B : A);
    form(g, P('M204 312Q250 292 296 312C302 344 278 352 264 366Q254 392 240 398Q244 376 232 362C214 350 200 340 204 312Z'), go(g, GOLD, 200, 300, 290, 396), { dark: 9, shade: GOLD[3] + 'a0', on: () => { blob(g, 230, 320, 13, 7, '#ffffffc0'); line(g, 'M212 344Q250 356 288 342', 6, GOLD[3] + 'b0'); } });
  }
  // the flying saucer, with him under the glass and its light under it
  function starship(g, o, hide) {
    const [H, R, L] = PAINT[2][o.top - 3], lv = o.top, best = lv === 5, W = [206, 218, 236][lv - 3];
    if (best) for (const a of [.34, -.34]) for (const [c, w] of [['#1d1038', 30], [a > 0 ? PINK[2] : CYAN[2], 18], ['#ffffff', 6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(250, 262, 246, 74, a, 0, 7); g.stroke(); }
    { const q = g.createLinearGradient(0, 330, 0, 494); q.addColorStop(0, L[0] + 'f0'); q.addColorStop(.55, L[1] + 'a0'); q.addColorStop(1, L[1] + '30'); g.fillStyle = q; g.fill(P('M188 340H312L372 494H128Z')); poly(g, '#ffffff70', 226, 340, 274, 340, 296, 494, 204, 494); }
    if (lv > 3) for (const e of [-1, 1]) { line(g, `M${250 + e * 128} 350l${e * 22} 40l${-e * 26} 8l${e * 30} 56`, 19, '#1d1038'); line(g, `M${250 + e * 128} 350l${e * 22} 40l${-e * 26} 8l${e * 30} 56`, 8, best ? PINK[0] : CYAN[0]); }
    for (const e of [-1, 1]) { line(g, `M${250 + e * 120} 262L${250 + e * 168} 176`, 17, '#1d1038'); line(g, `M${250 + e * 120} 262L${250 + e * 168} 176`, 7, IRON[1]); form(g, oval(250 + e * 170, 170, 17, 17), go(g, L, 0, 154, 0, 186), { dark: 0, ink: 10 }); }
    if (best) for (const e of [-1, 1]) for (const [x, h, a] of [[176, 86, .5], [124, 74, .2]]) at(g, 250 + e * x, 268, e * a, 1, () => form(g, P(`M-22 6L0 ${-h}L22 6Z`), go(g, R, -20, -h, 20, 0), { dark: 6, shade: R[3] + '90' }));
    // glass with him in it, then the plate in front
    face(g, 250, 190, .98, o, hide);
    form(g, P(`M${250 - W} 296C${250 - W + 24} 252 150 238 118 252Q250 304 382 252C350 238 ${250 + W - 24} 252 ${250 + W} 296C${250 + W - 34} 348 340 368 250 368C160 368 ${250 - W + 34} 348 ${250 - W} 296Z`), go(g, H, 90, 240, 400, 370), { dark: 18, shade: H[3] + 'a0', on: () => { g.fillStyle = '#ffffff70'; g.fill(P('M66 288Q120 262 176 282Q120 278 74 304Z')); line(g, `M${250 - W} 322Q250 392 ${250 + W} 322`, 26, R[1]); } });
    line(g, 'M118 254Q250 308 382 254', 26, '#1d1038'); line(g, 'M118 254Q250 308 382 254', 13, R[1]);
    for (let i = -3; i <= 3; i++) { const x = 250 + i * W * .27, y = 332 - i * i * 4.4; form(g, oval(x, y, 18, 16), go(g, i % 2 ? GOLD : L, x - 14, y - 14, x + 14, y + 14), { dark: 0, ink: 9 }); blob(g, x - 5, y - 6, 5, 4, '#ffffffd0'); }
    form(g, P('M182 362Q250 382 318 362L302 388Q250 402 198 388Z'), go(g, L, 180, 360, 320, 396), { dark: 0, ink: 10 });
    if (lv === 4) for (const e of [-1, 1]) { form(g, P(`M${250 + e * 178} 276H${250 + e * 236}V326H${250 + e * 178}Z`), go(g, IRON, 0, 276, 0, 326), { dark: 7 }); form(g, oval(250 + e * 236, 301, 12, 21), go(g, L, 0, 280, 0, 322), { dark: 0, ink: 9 }); }
  }
  const ship = (g, t, hide) => { const o = plan(t); o.t = t; [stubby, bomber, dagger, starship][o.top > 2 ? o.main + 1 : 0](g, o, hide); };
  const small = (g, t, x, y, k) => at(g, x, y, 0, k, () => { g.translate(-250, t[2] ? -290 : t[1] ? -250 : -280); ship(g, t, HIDE.you); });

  // ---------- fifteen upgrades, 300 x 300 each ----------
  const best = g => star(g, 150, 150, 148, go(g, GOLD, 40, 30, 260, 280), 14);
  // a tiny jet seen from above, nose up
  const dart = (g, x, y, a, k, c, trim, hot) => at(g, x, y, a, k, () => { for (const e of [-1, 1]) at(g, e * 12, 62, Math.PI / 2, .42, () => fire(g, 0, 0, 1, hot)); form(g, P('M0 -86C16 -60 20 -30 22 -8L82 42V62L24 50L38 74H-38L-24 50L-82 62V42L-22 -8C-20 -30 -16 -60 0 -86Z'), go(g, c, -60, -80, 60, 70), { dark: 8, shade: c[3] + '80', on: () => { for (const e of [-1, 1]) poly(g, trim[1], e * 56, 10, e * 90, 40, e * 90, 70, e * 56, 60); } }); form(g, P('M0 -50Q15 -30 11 -4H-11Q-15 -30 0 -50Z'), go(g, GLASS, 0, -50, 0, -4), { dark: 0, ink: 7 }); });
  const boom = (g, x, y, r) => { star(g, x, y, r, '#c92a0c', 11); star(g, x, y, r * .78, '#ff8a1f', 9); star(g, x, y, r * .5, '#ffe45c', 8); blob(g, x, y, r * .22, r * .22, '#fff'); };
  U.SETS.jet = [
    [[g => { bullet(g, 92, 186, -.2, 1.16, IRON); bullet(g, 200, 164, .14, 1.44, RED); }], [g => { form(g, P('M20 40H280V84H20Z'), go(g, IRON, 0, 40, 0, 84), { dark: 9 }); for (const x of [84, 150, 216]) form(g, P(`M${x - 16} 78H${x + 16}V108H${x - 16}Z`), go(g, IRON, x - 16, 0, x + 16, 0), { dark: 0 }); bomb(g, 76, 190, 0, .92, IRON); bomb(g, 224, 190, 0, .92, IRON); bomb(g, 150, 204, 0, 1.02, RED, '#fffdf2'); }],
      [g => small(g, [3, 0, 0], 150, 150, .58)], [g => { for (const [x, y, r] of [[52, 246, 56], [150, 250, 66], [250, 246, 56]]) boom(g, x, y, r); bomb(g, 60, 82, .3, .74, IRON); bomb(g, 156, 104, .3, .9, RED, '#fffdf2'); bomb(g, 248, 78, .3, .74, IRON); }],
      [g => { best(g); form(g, P('M108 262Q134 214 126 150H174Q166 214 192 262Q214 262 226 282H74Q86 262 108 262Z'), go(g, ORANGE, 110, 150, 190, 280), { dark: 12, shade: '#a02a0890' }); form(g, oval(150, 176, 66, 17), go(g, WHITE, 0, 160, 0, 192), { dark: 4 }); form(g, P('M52 138C16 132 16 84 54 78C54 34 112 14 144 34C176 6 238 26 240 72C284 76 286 130 246 138C206 166 92 166 52 138Z'), go(g, ORANGE, 60, 30, 220, 150), { dark: 15, shade: '#a02a0890', on: () => { blob(g, 104, 74, 34, 19, '#fff0b0'); blob(g, 172, 62, 28, 15, '#fff0b0'); } }); for (const e of [-1, 1]) { blob(g, 150 + e * 34, 106, 17, 20, '#3c0a08'); blob(g, 150 + e * 32, 102, 6, 7, '#ffe45c'); } form(g, P('M138 136L150 120L162 136Z'), '#3c0a08', { dark: 0, ink: 1 }); }, 1]],
    [[g => { fire(g, 116, 150, 1.36); at(g, 86, 150, 0, 2.3, () => { form(g, P('M-34 -44H10L24 -34V34L10 44H-34Z'), go(g, IRON, 0, -44, 0, 44), { dark: 8, shade: IRON[3] + 'a0' }); for (const x of [-20, -4, 10]) line(g, `M${x} -42V42`, 4, IRON[3] + 'b0'); form(g, oval(22, 0, 9, 34), '#ffe45c', { dark: 0, ink: 6 }); }); }],
      [g => { form(g, oval(150, 150, 130, 130), go(g, IRON, 40, 30, 260, 270), { dark: 14 }); form(g, oval(150, 150, 104, 104), ramp(g, 0, 50, 0, 250, '#1c6a3a', '#0b3a26'), { dark: 0 }); g.save(); g.clip(oval(150, 150, 102, 102)); for (const r of [34, 68]) edge(g, oval(150, 150, r, r), 6, '#5cf08a90'); line(g, 'M48 150H252M150 48V252', 5, '#5cf08a90'); g.fillStyle = '#8cff9a90'; g.beginPath(); g.moveTo(150, 150); g.arc(150, 150, 110, -1.5, -.5); g.fill(); line(g, 'M150 150L246 98', 9, '#e4ffb0'); g.restore(); for (const [x, y, r] of [[196, 94, 15], [98, 186, 13], [116, 104, 10]]) { blob(g, x, y, r + 5, r + 5, '#4a0a10'); blob(g, x, y, r, r, '#ff4a3a'); } }],
      [g => small(g, [0, 3, 0], 140, 150, .56)], [g => { small(g, [0, 3, 0], 66, 196, .3); small(g, [0, 3, 0], 234, 196, .3); small(g, [0, 4, 0], 150, 142, .46); }],
      [g => { best(g); // the head of the golden eagle
        for (let i = 6; i >= 0; i--) quill(g, 206 - i * 7, 118 + i * 15, -1.15 + i * .2, 112, 27, i % 2 ? GOLD : ORANGE);
        form(g, P('M92 120C96 58 158 30 206 58C248 84 250 150 232 206Q214 262 160 276Q116 268 122 226C126 196 96 176 92 120Z'), go(g, WHITE, 90, 40, 240, 270), { dark: 14, shade: '#b89a6a90', on: () => { for (const [x, y] of [[176, 204], [206, 170], [150, 234], [196, 236]]) line(g, `M${x - 15} ${y}q15 18 30 0`, 7, '#c8a878'); } });
        form(g, P('M116 104C70 98 34 116 26 152C22 174 32 194 46 202Q50 176 74 170C104 166 124 158 128 134Z'), go(g, GOLD, 30, 100, 120, 200), { dark: 10, shade: GOLD[3] + 'a0', on: () => blob(g, 74, 122, 20, 8, '#ffffffb0') }); line(g, 'M126 156Q98 166 70 170', 8, GOLD[3]);
        form(g, oval(152, 116, 21, 21), '#ffd23a', { dark: 0, ink: 9 }); blob(g, 148, 118, 10, 12, '#1a1020'); blob(g, 144, 112, 4, 4, '#fff'); form(g, P('M114 92Q152 76 192 100L186 114Q150 96 118 108Z'), go(g, ORANGE, 110, 80, 190, 112), { dark: 0, ink: 9 }); }, 1]],
    [[g => { flash(g, 56, 98, 56); flash(g, 56, 206, 56); gun(g, 246, 98, 0, 1.42, CLOTH[2]); gun(g, 246, 206, 0, 1.42, CLOTH[2]); }], [g => { for (const [x, y, k] of [[176, 78, .86], [140, 204, 1.02]]) at(g, x, y, -1.35, k, () => { form(g, P('M-34 74C-48 130 -20 168 0 196C20 168 48 130 34 74Z'), '#ff5a1a', { dark: 0 }); form(g, P('M-20 74C-26 110 -10 130 0 150C10 130 26 110 20 74Z'), '#ffd23a', { dark: 0, ink: 1 }); bullet(g, 0, 0, 0, 1, ORANGE); }); }],
      [g => small(g, [0, 0, 3], 146, 154, .56)], [g => { for (const [x, d] of [[62, 'M66 170l-26 44l30 6l-24 62'], [238, 'M234 170l26 44l-30 6l24 62']]) { line(g, d, 26, '#1d1038'); line(g, d, 12, CYAN[0]); } small(g, [0, 0, 4], 150, 160, .5); }],
      [g => { best(g); at(g, 150, 150, -.36, 1, () => { form(g, oval(0, 0, 132, 62), go(g, PINK, -130, -40, 130, 50), { dark: 9, shade: PINK[3] + '80' }); form(g, oval(0, 0, 102, 44), go(g, ORANGE, -100, -30, 100, 40), { dark: 0, ink: 7 }); line(g, 'M-86 -8Q-50 -40 10 -38', 8, '#fff6c0'); line(g, 'M84 10Q54 40 -6 38', 8, '#fff6c0'); }); form(g, oval(150, 150, 54, 54), '#0c0620', { dark: 0 }); edge(g, oval(150, 150, 45, 45), 7, PINK[1]); at(g, 150, 150, -.36, 1, () => { g.beginPath(); g.ellipse(0, 6, 92, 36, 0, .35, 2.8); g.strokeStyle = '#1d1038'; g.lineWidth = 25; g.stroke(); g.strokeStyle = '#ffb04a'; g.lineWidth = 13; g.stroke(); }); small(g, [0, 0, 5], 232, 72, .2); }, 1]]
  ];
  const id = (t, team) => t.join('') + (team || ''), hide = team => HIDE[team ? 'bot' : 'you'];
  U.LOOKS.jet = {
    whole: (t, team) => keep('jw' + id(t, team), () => sheet(700, 700, g => finish(g, 700, rim(hide(team)), q => { const o = plan(t), n = o.top > 2 ? o.main : -1, [k, x, y] = n === 1 ? [1.16, 52, 78] : n === 2 ? [1.14, 57, 64] : o.top === 5 && !n ? [1.14, 56, 46] : [1.14, 28, 38]; q.scale(k, k); q.translate(x, y); ship(q, t, hide(team)); }))),
    portrait: (t, team) => { const o = plan(t), k = hide(team), c = o.top > 2 ? PAINT[o.main][o.top - 3][0] : BLUE; return keep('jp' + id(t, team), () => sheet(260, 260, g => finish(g, 260, rim(k), q => at(q, 130, 172, 0, .72, () => { form(q, P('M-112 190C-118 96 -80 66 0 66C80 66 120 96 114 190Z'), go(q, c, -60, 66, 60, 180), { dark: 10 }); head(q, { top: 0, main: -1, open: 0 }, k); gear(q, o); })))); }
  };

  // ---------- in 3D: +z is the nose ----------
  const T = window.THREE, { put } = window.FrogArt.tools, ball = new T.SphereGeometry(1, 16, 12), rod = new T.CylinderGeometry(1, 1, 1, 16), cone = new T.ConeGeometry(1, 1, 14), cube = new T.BoxGeometry(1, 1, 1), hoop = new T.TorusGeometry(1, .13, 8, 30), lead = window.FrogArt.lead, kept = {};
  const C = { steel: 0xa9b8cc, dark: 0x2c3350, gold: 0xffc12e, red: 0xf0362c, glass: 0x8fdcff, white: 0xffffff, leather: 0xa55f2c };
  const look = t => { const m = lead(t), top = t[m]; return top > 2 ? (m + 1) * 10 + top : 0; };
  // flat pieces cut out of a plate: a wing seen from above [x, z], and a fin seen from the side [z, y]
  const plate = (pts, deep) => new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(...q))), { depth: deep, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 1 });
  const wing = (g, c, pts, y, deep, roll) => { for (const e of [-1, 1]) { const k = JSON.stringify([pts, deep, e]), m = put(g, kept[k] || (kept[k] = plate(pts.map(([x, z]) => [x * e, z]), deep || .05).rotateX(Math.PI / 2)), c, { p: [0, y, 0] }); m.rotation.z = e * (roll || 0); } };
  const fin = (g, c, pts, x, lean) => { const k = 'f' + JSON.stringify(pts), m = put(g, kept[k] || (kept[k] = plate(pts, .05).rotateY(-Math.PI / 2).translate(.025, 0, 0)), c, { p: [x || 0, 0, 0] }); m.rotation.z = lean || 0; return m; };
  const pipe = (g, c, x, y, z, r, l) => { const m = put(g, rod, c, { s: [r, l, r], p: [x, y, z] }); m.rotation.x = Math.PI / 2; return m; };
  const nose = (g, c, x, y, z, r, l) => { const m = put(g, cone, c, { s: [r, l, r], p: [x, y, z] }); m.rotation.x = Math.PI / 2; return m; };
  const HULL = { 13: [0x86a83a, 0xff9430, 0x55732a], 14: [0xf0b84e, C.red, 0xa8641c], 15: [0x3a4166, 0xff3a3a, 0x20243e], 23: [0xe8322c, 0xfff6e0, 0x8a1420], 24: [0x2a7af4, 0xffcf3a, 0x143c9c], 25: [0xffc62e, 0xffffff, 0xe8820c], 33: [0xf8f8ff, 0x1fcdbb, 0x8c94bc], 34: [0x7a4cf0, 0x2f3560, 0x44269e], 35: [0x2b2f54, 0xff5ad0, 0x15172c] }, GLOW = { 23: 0xff8a2a, 24: 0x5ad0ff, 33: 0x6ff2ff, 34: 0x6ff2ff, 35: 0xff8ae6, 15: 0xff5a3a, 25: 0xffa02a };
  // the mouth of a shark round the front of a body that is w wide: lips, two rows of teeth, and an angry eye on either side
  function shark(g, w, y, z) {
    for (const e of [-1, 1]) {
      const m = put(g, ball, 0x7a1018, { s: [.06, .17, .36], p: [e * w * .9, y - .02, z - .05] }); m.rotation.y = -e * .32; for (let i = 0; i < 4; i++) for (const u of [-1, 1]) { const q = put(g, cone, C.white, { s: [.05, .13, .06], p: [e * (w * .99 - i * .012 + .02), y + u * .095 - .02, z - .27 + i * .14], flat: true }); q.rotation.set(u > 0 ? Math.PI : 0, 0, 0); }
      put(g, ball, C.white, { s: [.06, .1, .13], p: [e * w * .86, y + .28, z - .02] }).rotation.x = -.35; put(g, ball, 0x16122a, { s: [.035, .055, .06], p: [e * (w * .86 + .045), y + .28, z + .02], flat: true });
    }
  }
  const lit = (g, c, pts, y, roll) => { for (const e of [-1, 1]) { const k = 'l' + JSON.stringify([pts, e]), m = put(g, kept[k] || (kept[k] = plate(pts.map(([x, z]) => [x * e, z]), .02).rotateX(Math.PI / 2)), c, { p: [0, y, 0], flat: true }); m.rotation.z = e * (roll || 0); } };
  const starFlat = (() => { const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .45 : 1; h[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } h.closePath(); return new T.ShapeGeometry(h).rotateX(-Math.PI / 2).rotateY(Math.PI); })();
  // a white star in a round badge on either wing
  const badge = (g, x, y, z, r, c) => { for (const e of [-1, 1]) { put(g, rod, c, { s: [r, .02, r], p: [e * x, y, z], flat: true }); put(g, starFlat, C.white, { s: [r * .86, 1, r * .86], p: [e * x, y + .016, z], flat: true }); } };
  function hull(t) {
    const g = new T.Group(), L = look(t), [a, b, c] = t;
    if (!L) {
      const B = 0x3f8cf4; put(g, ball, B, { s: [.42, .38, 1.02], p: [0, .1, 0] }); put(g, ball, C.white, { s: [.43, .12, 1.03], p: [0, -.02, 0] }); put(g, ball, C.red, { s: [.3, .28, .42], p: [0, .08, .74] }); put(g, ball, 0x1f58c8, { s: [.3, .3, .55], p: [0, .3, -.4] });
      wing(g, B, [[.25, .42], [1.22, -.22], [1.22, -.52], [.25, -.42]], .06); wing(g, C.red, [[.98, -.08], [1.25, -.25], [1.25, -.54], [.98, -.5]], .075, .08); lit(g, C.white, [[.86, -.01], [.95, -.06], [.95, -.5], [.86, -.5]], .1); badge(g, .62, .085, -.16, .17, 0x17409c); wing(g, B, [[.12, -.68], [.62, -.98], [.62, -1.18], [.12, -1.08]], .16); fin(g, C.red, [[-.5, .4], [-.98, 1.02], [-1.26, 1.02], [-1.08, .3]]);
      pipe(g, C.steel, 0, .1, -1, .26, .34); pipe(g, C.dark, 0, .1, -1.1, .2, .16); put(g, ball, C.glass, { s: [.3, .2, .24], p: [0, .4, .56] }); for (const e of [-1, 1]) put(g, ball, C.dark, { s: [.1, .15, .2], p: [e * .38, .14, .34] });
      for (const e of [-1, 1]) { pipe(g, C.steel, e * .34, -.06, .62, .045 * (a ? 1.4 : 1), .7); pipe(g, a ? C.gold : C.dark, e * .34, -.06, .4, .09, .26); if (c) { pipe(g, C.steel, e * .56, -.02, .42, .045 * (c > 1 ? 1.4 : 1), .6); pipe(g, c > 1 ? C.red : 0x22c4bc, e * .56, -.02, .2, .09, .24); } if (a > 1) { put(g, ball, C.dark, { s: [.11, .11, .27], p: [e * .8, -.14, -.2] }); pipe(g, C.gold, e * .8, -.14, -.14, .114, .05); } }
      if (b > 1) { put(g, ball, 0x8cf03c, { s: [.11, .11, .11], p: [0, .56, -.42] }); }
    } else {
      const [H, R, D] = HULL[L], lv = L % 10, top = lv === 5;
      if (L < 15) {                                                  // the flying fortress: a fat shark with four engines, then six
        const w = lv > 3 ? 1.98 : 1.68; put(g, ball, H, { s: [.52, .46, 1.36], p: [0, .1, 0] }); put(g, ball, D, { s: [.45, .22, 1.24], p: [0, -.18, -.02] }); put(g, ball, C.glass, { s: [.3, .24, .3], p: [0, .26, 1.08] }); for (const q of [0, 1.571]) { const m = put(g, hoop, H, { s: [.31, .25, .26], p: [0, .26, 1.08] }); m.rotation.y = q; } shark(g, .43, .02, .92);
        wing(g, H, [[.3, .5], [w, .08], [w + .06, -.12], [w, -.32], [.3, -.42]], .14, .08); wing(g, R, [[w - .28, .16], [w + .02, .09], [w + .08, -.12], [w + .02, -.34], [w - .28, -.33]], .165, .13); lit(g, C.white, [[w - .42, .19], [w - .33, .17], [w - .33, -.34], [w - .42, -.35]], .2); lit(g, D, [[.44, -.24], [w - .46, -.2], [w - .46, -.25], [.44, -.31]], .2);
        badge(g, .9, .205, -.06, .15, lv > 3 ? C.red : 0x2c4c9c); wing(g, H, [[.1, -.84], [.82, -1.0], [.82, -1.28], [.1, -1.26]], .22); for (const e of [-1, 1]) { fin(g, R, [[-.88, .16], [-1.02, .84], [-1.34, .84], [-1.34, .16]], e * .8); fin(g, C.white, [[-.95, .5], [-.99, .62], [-1.35, .62], [-1.35, .5]], e * .8).scale.x = 1.25; }
        for (const x of lv > 3 ? [.68, 1.14, 1.6] : [.7, 1.2]) for (const e of [-1, 1]) { put(g, ball, D, { s: [.17, .17, .44], p: [e * x, .1, .32] }); pipe(g, C.steel, e * x, .1, .56, .172, .06); pipe(g, R, e * x, .1, .48, .176, .09); put(g, cube, C.dark, { s: [.06, .05, .26], p: [e * (x + .13), .2, .06] }); }
        // a gun tower on his back and one in the tail, and the bombs in the open bay
        put(g, ball, C.glass, { s: [.2, .18, .2], p: [0, .46, -.6] }); for (const e of [-1, 1]) { pipe(g, C.steel, e * .07, .54, -.82, .03, .4); pipe(g, C.steel, e * .07, .12, -1.44, .03, .3); }
        for (let i = 0; i < 3; i++) put(g, ball, lv > 3 ? C.red : C.dark, { s: [.14, .16, .3], p: [(i - 1) * .28, -.38, -.05 - (i % 2) * .12] }); lit(g, R, [[.0, .14], [.53, .14], [.53, .04], [.0, .04]], .12); if (lv > 3) { put(g, ball, R, { s: [.53, .1, 1.37], p: [0, .14, -.02] }); for (const e of [-1, 1]) { pipe(g, C.gold, e * .5, .02, .4, .05, .5); } }
      } else if (L === 15) {                                         // the black flying wing: plates over plates, and red light out of every gap
        const N = 0x545d8c; wing(g, D, [[0, 1.26], [2.02, -.5], [1.72, -.9], [1.3, -.58], [.76, -1.06], [.34, -.7], [0, -.94]], .06, .09); lit(g, R, [[0, 1.3], [2.08, -.5], [1.99, -.6], [0, 1.1]], .12, .035); wing(g, H, [[0, 1.02], [1.86, -.54], [1.66, -.72], [1.26, -.42], [.74, -.86], [.32, -.56], [0, -.76]], .15, .06); wing(g, N, [[.3, .56], [1.02, -.08], [.92, -.36], [.36, .02]], .19, .055);
        for (const [x, z] of [[1.12, -.2], [1.38, -.38]]) lit(g, R, [[x, z + .06], [x + .12, z - .05], [x - .1, z - .36], [x - .2, z - .26]], .235, .06); lit(g, R, [[.44, .3], [.5, .26], [.5, -.34], [.44, -.34]], .27);
        put(g, ball, H, { s: [.46, .34, .86], p: [0, .18, .1] }); put(g, ball, N, { s: [.3, .1, .4], p: [0, .4, -.42] });
        for (const e of [-1, 1]) { for (const x of [.62, .98]) { put(g, ball, D, { s: [.18, .16, .46], p: [e * x, .2, -.18 - x * .16] }); put(g, ball, R, { s: [.13, .08, .09], p: [e * x, .22, .22 - x * .16], flat: true }); } fin(g, D, [[-.36, .16], [-.86, .8], [-1.1, .8], [-.9, .16]], e * .36, -e * .5); fin(g, R, [[-.8, .72], [-.86, .84], [-1.13, .84], [-1.08, .72]], e * .36, -e * .5).userData.flat = true; }
        put(g, ball, C.dark, { s: [.26, .26, .56], p: [0, -.22, 0] }); pipe(g, C.gold, 0, -.22, .1, .268, .12); fin(g, C.dark, [[-.4, -.1], [-.66, .02], [-.66, -.46], [-.4, -.34]]);
      } else if (L < 30) {                                           // birds of prey: wings and tail of feathers, laid one over the other. A slim falcon, a thunderbird, a golden eagle
        const F = [[5, 1.62, .13, .21], [6, 1.72, .135, .185], [8, 2.0, .14, .155]][lv - 3], tip = [0xffffff, 0xeaf4ff, 0xffffff][lv - 3], tip2 = [0xffd9b0, 0xffcf3a, 0xeaf0ff][lv - 3], mid = [0xff7a2a, 0x58b4ff, 0xffa51e][lv - 3], n = F[0], body = top ? 0xffffff : H;
        const feather = (c, x, z, a, l, w, y, roll) => { const X = Math.cos(a), Z = -Math.sin(a), q = (d, e) => [x + X * d - Z * e, z + Z * d + X * e]; wing(g, c, [q(0, w * .7), q(l * .72, w), q(l, 0), q(l * .72, -w), q(0, -w * .7)], y, roll); };
        for (let i = 0; i < n; i++) feather(i % 2 ? tip : tip2, .3, .3 - i * .09, .02 + i * F[3], F[1] - i * F[1] * .072, F[2], .04 + i * .004, .07); for (let i = 0; i < n - 1; i++) feather(i % 2 ? mid : H, .24, .38 - i * .1, -.02 + i * (F[3] + .02), F[1] * .76 - i * .1, .14, .1 + i * .004, .09); for (let i = 0; i < 4; i++) feather(D, .2, .42 - i * .13, i * .2, F[1] * .43 - i * .05, .15, .16 + i * .004, .11);
        for (let i = 0; i < 3; i++) feather(i % 2 ? tip : H, .04, -.86, 1.02 + i * .24, .8 + i * .1 + (lv - 3) * .06, .12, .1 + i * .02, .06);
        put(g, ball, body, { s: [.38, .35, 1.1], p: [0, .12, -.08] }); put(g, ball, D, { s: [.31, .28, .7], p: [0, .3, -.5] }); put(g, ball, top ? 0xffffff : lv === 4 ? 0x1c58d0 : 0xfff6e0, { s: [.3, .28, .52], p: [0, .14, .86] }); nose(g, C.gold, 0, .13, 1.42, .2, .56); put(g, ball, 0xe8820c, { s: [.13, .12, .22], p: [0, .02, 1.4] }); lit(g, lv === 4 ? R : 0x2f8cff, [[.0, .5], [.39, .5], [.39, .38], [.0, .38]], .13);
        if (lv === 4) for (const e of [-1, 1]) fin(g, R, [[-.2, .3], [-.5, .74], [-.42, .6], [-.86, 1.0], [-.7, .62], [-1.0, .78], [-.8, .3]], e * .3, -e * .5);
        for (const e of [-1, 1]) {
          put(g, ball, lv === 4 ? 0xffffff : 0x17409c, { s: [.05, .09, .13], p: [e * .262, .24, 1.0], flat: true }); put(g, ball, lv === 4 ? 0x10204a : C.white, { s: [.03, .035, .05], p: [e * .3, .27, 1.05], flat: true }); put(g, ball, D, { s: [.07, .05, .2], p: [e * .24, .37, 1.0] }).rotation.set(.35, 0, 0);
          if (top) { fin(g, H, [[-.4, .3], [-.92, 1.06], [-1.3, 1.16], [-1.08, .3]], e * .26, -e * .34); fin(g, 0xffffff, [[-.8, .84], [-.93, 1.1], [-1.36, 1.24], [-1.24, .84]], e * .3, -e * .34); }
          pipe(g, C.steel, e * .2, .1, -1.12, .19, .36); pipe(g, D, e * .2, .1, -1.0, .2, .08); for (const x of lv > 3 ? [.62, .92] : [.72]) { pipe(g, C.white, e * x, -.12, -.02, .066, .7); nose(g, C.red, e * x, -.12, .43, .066, .22); }
        }
      } else {                                                       // the saucer: a round plate with a belly. Its turning edge is a part of its own (rim)
        const G = GLOW[L], w = [1.12, 1.24, 1.42][lv - 3]; put(g, ball, H, { s: [w, .24, w], p: [0, .1, 0] }); put(g, ball, D, { s: [w * .74, .34, w * .74], p: [0, -.04, 0] }); put(g, hoop, R, { s: [w * .62, w * .62, .5], p: [0, .27, 0] }).rotation.x = Math.PI / 2; put(g, hoop, G, { s: [w * .5, w * .5, .3], p: [0, .33, 0], flat: true }).rotation.x = Math.PI / 2; put(g, ball, G, { s: [w * .4, .12, w * .4], p: [0, -.34, 0], flat: true });
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39, q = put(g, cube, i % 2 ? R : D, { s: [.12, .03, w * .24], p: [Math.sin(a) * w * .79, .255, Math.cos(a) * w * .79] }); q.rotation.y = a; q.rotation.x = .2; }
        for (const e of [-1, 1]) { put(g, rod, C.steel, { s: [.03, .5, .03], p: [e * w * .5, .52, -w * .42] }).rotation.z = -e * .4; put(g, ball, G, { s: [.09, .09, .09], p: [e * (w * .5 + .1), .78, -w * .42], flat: true }); }
        if (top) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .52, q = put(g, cone, D, { s: [.13, .62, .09], p: [Math.sin(a) * w * .74, .5, Math.cos(a) * w * .74] }); q.rotation.set(Math.cos(a) * .7, 0, -Math.sin(a) * .7); if (Math.cos(a) > .4) q.visible = false; }
      }
    }
    return g;
  }
  // the edge of the saucer, which turns: lamps on it, and pods with light in them; blades on the mothership
  const RIM = { 33: [1.12, 10, 0], 34: [1.24, 9, 3], 35: [1.42, 12, 6] }, rim2 = t => RIM[look(t)];
  function edgeOf(t) {
    const L = look(t), g = new T.Group(), [w, n, pods] = RIM[L], [H, R, D] = HULL[L], G = GLOW[L]; put(g, hoop, L === 33 ? R : D, { s: [w * 1.0, w * 1.0, .9], p: [0, .08, 0] }).rotation.x = Math.PI / 2;
    for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; put(g, ball, i % 2 ? 0xffffff : G, { s: [.1, .1, .1], p: [Math.sin(a) * w * 1.05, .17, Math.cos(a) * w * 1.05], flat: true }); }
    for (let i = 0; i < pods; i++) { const a = i * Math.PI * 2 / pods + .3, x = Math.sin(a), z = Math.cos(a); if (L === 35) { const m = put(g, cone, R, { s: [.16, .6, .07], p: [x * w * 1.32, .08, z * w * 1.32] }); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x + z * .9, 0, z - x * .9).normalize()); } else { put(g, ball, C.steel, { s: [.24, .2, .24], p: [x * w * 1.12, .08, z * w * 1.12] }); put(g, ball, G, { s: [.14, .14, .14], p: [x * w * 1.18, .16, z * w * 1.18], flat: true }); } }
    return g;
  }
  // rings and lights that turn round the star fighter: [radius, thickness, tilt, speed]
  const gyros = t => { const L = look(t); return L === 35 ? [[1.95, .05, .42, 1.3], [1.72, .045, -.6, -1.8]] : []; };
  // his head, already in his helmet
  function pilot(t, team) {
    const h = window.FrogArt.parts([0, 0, 0], team), g = new T.Group(), L = look(t), kind = L / 10 | 0; g.add(h.head); h.head.position.set(0, 0, 0); h.lids.forEach((l, i) => { h.head.add(l); l.position.set(...window.FrogArt.PIVOT.lid[i]); });
    const cap = new T.Group(); cap.position.set(0, .56, -.2); cap.rotation.x = -.28; h.head.add(cap); const [H, R] = L === 25 ? [0xffffff, 0xffc62e] : HULL[L] || [C.white, 0x3f8cf4];
    if (kind === 1 && L < 15) { put(cap, ball, C.leather, { s: [.57, .35, .5], p: [0, .05, 0] }); put(cap, ball, 0xfff3dc, { s: [.61, .14, .55], p: [0, -.04, .02] }); for (const e of [-1, 1]) { put(cap, rod, C.gold, { s: [.17, .1, .17], p: [e * .19, .24, .36] }).rotation.x = 1; put(cap, rod, L === 14 ? C.red : C.glass, { s: [.115, .112, .115], p: [e * .19, .25, .366], flat: true }).rotation.x = 1; put(cap, ball, C.leather, { s: [.12, .3, .2], p: [e * .58, -.24, .12] }); } }
    else if (kind === 3) { const G = GLOW[L]; put(h.head, hoop, G, { s: [.7, .66, .4], p: [0, .5, -.06], flat: true }); put(cap, ball, H, { s: [.5, .3, .42], p: [0, .06, -.08] }); put(cap, ball, R, { s: [.1, .32, .43], p: [0, .07, -.08] }); put(cap, rod, C.steel, { s: [.025, .3, .025], p: [.3, .42, -.1] }); put(cap, ball, G, { s: [.07, .07, .07], p: [.3, .6, -.1], flat: true }); }
    else { put(cap, ball, H, { s: [.61, .41, .55], p: [0, .05, 0] }); put(cap, ball, R, { s: [.12, .42, .56], p: [0, .07, 0] }); if (L === 15) put(h.head, ball, 0xff4a3a, { s: [.6, .23, .36], p: [0, .66, .26] }); else put(cap, ball, L === 25 ? 0x4fb0ff : L === 24 ? C.gold : 0xff9430, { s: [.47, .16, .3], p: [0, .2, .34] }); put(cap, ball, C.white, { s: [.1, .04, .05], p: [-.2, .33, .56], flat: true }); for (const e of [-1, 1]) put(cap, rod, R, { s: [.15, .12, .15], p: [e * .59, -.12, .1] }).rotation.z = Math.PI / 2; if (kind === 2) for (let i = -1; i <= 1; i++) { const q = put(cap, cone, i ? R : C.gold, { s: [.1, .46 - Math.abs(i) * .08, .06], p: [i * .15, .44, -.26] }); q.rotation.set(-.8, 0, -i * .4); } }
    return g;
  }
  const seat = t => { const L = look(t), k = L / 10 | 0; return L === 15 ? [0, .28, .2, .72] : k === 2 ? [0, .32, .1, .66] : k === 1 ? [0, .4, .22, .72] : k === 3 ? [0, .3, .02, .7] : [0, .28, .1, .66]; };
  const size = t => { const L = look(t), m = Math.max(...t); return L ? L < 15 ? [.72, .78][m - 3] : L === 15 ? .76 : L < 30 ? [.68, .72, .76][m - 3] : [.64, .67, .7][m - 3] : .68; };
  // where fire comes out: [x, y, z, width, colour]; and where propellers turn
  const jets = t => { const L = look(t), c = GLOW[L] || 0xff7a1c; if (L === 13 || L === 14) return []; if (L === 15) return [-.98, -.62, .62, .98].map(x => [x, .2, -.56 - Math.abs(x) * .16, .13, c]); if (L > 30) return []; if (L) return [[-.19, .1, -1.3, .17, c], [.19, .1, -1.3, .17, c]]; return [[0, .1, -1.16, .2, c]]; };
  const props = t => { const L = look(t); return L === 13 ? [-1.2, -.7, .7, 1.2].map(x => [x, .1, .78, .33]) : L === 14 ? [-1.6, -1.14, -.68, .68, 1.14, 1.6].map(x => [x, .1, .78, .29]) : []; };
  function shell(k) { const g = new T.Group(), c = [C.dark, C.red, 0x3a4058][k]; put(g, ball, c, { s: [.17, .17, .36], p: [0, 0, 0] }); pipe(g, C.gold, 0, 0, .08, .175, .07); for (const r of [0, 1.571]) { const m = put(g, cube, c, { s: [.42, .03, .16], p: [0, 0, -.36] }); m.rotation.z = r; } if (k === 2) pipe(g, C.gold, 0, 0, -.08, .172, .06); return g; }
  // his place on the ground: a short runway, its lights in the colour of his path
  function runway(kind) { const g = new T.Group(), c = [0x4f9cf8, 0xff9430, 0xf0362c, 0x6ff2ff][kind]; put(g, cube, 0x59647e, { s: [1.06, .1, 1.62], p: [0, .05, 0] }); put(g, cube, 0x465068, { s: [.86, .02, 1.46], p: [0, .105, 0], flat: true }); for (const z of [-.5, 0, .5]) put(g, cube, C.white, { s: [.1, .02, .28], p: [0, .118, z], flat: true }); for (const e of [-1, 1]) for (const z of [-.62, -.2, .2, .62]) put(g, ball, c, { s: [.06, .07, .06], p: [e * .46, .12, z] }); return g; }
  window.JetArt = { hull, pilot, seat, size, look, jets, props, gyros, rim: rim2, edgeOf, shell, runway, GLOW };
})();
