/* Every sound effect of the game, worked out in code: no recordings are used. sound.js runs this (and music.js) in a worker, so the game never waits for it.
   Nothing in here may use anything from outside the function. make(name, n): the n-th version of a sound, as numbers between -1 and 1 (RATE a second). */
window.Tones = function () {
  'use strict';
  const RATE = 32000, PI2 = Math.PI * 2, { sin, cos, exp, pow, min, max, abs, floor, tanh, sqrt } = Math;
  let seed = 1; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); }, noise = () => rnd(-1, 1), sow = n => { seed = (Math.abs(n | 0) * 7919 + 12345) % 2147483646 + 1; for (let i = 0; i < 4; i++) rnd(); };
  const blank = sec => new Float32Array(Math.ceil(sec * RATE));
  // ---------- filters: each call makes one that keeps its own state; the frequency may change all the time ----------
  const low = () => { let a = 0, b = 0; return (x, f) => { const k = 1 - exp(-PI2 * min(f, 13000) / RATE); a += (x - a) * k; b += (a - b) * k; return b; }; };
  const high = () => { const l = low(); return (x, f) => x - l(x, f); };
  const band = () => { let s1 = 0, s2 = 0; return (x, f, q = 4) => { const g = Math.tan(Math.PI * min(f, 14000) / RATE), r = 1 / q, h = (x - (r + g) * s1 - s2) / (1 + r * g + g * g), b = g * h + s1; s1 = g * h + b; const l = g * b + s2; s2 = g * b + l; return b * r; }; };
  /* fills a sound: f(t, i) gives the value at t seconds */
  const fill = (sec, f) => { const o = blank(sec); for (let i = 0; i < o.length; i++) o[i] = f(i / RATE, i); return o; };
  const add = (o, s, at = 0, vol = 1) => { const k = floor(at * RATE); for (let i = max(0, -k); i < s.length && i + k < o.length; i++) o[i + k] += s[i] * vol; return o; };
  const level = (o, to = .9) => { let m = 0; for (const v of o) m = max(m, abs(v)); if (m > 0) for (let i = 0; i < o.length; i++) o[i] *= to / m; return o; };
  const soft = (o, drive = 1) => { for (let i = 0; i < o.length; i++) o[i] = tanh(o[i] * drive); return o; };
  const ends = (o, inn = .001, out = .02) => { const a = floor(inn * RATE), b = floor(out * RATE), n = o.length; for (let i = 0; i < a; i++) o[i] *= i / a; for (let i = 0; i < b && i < n; i++) o[n - 1 - i] *= i / b; return o; };
  /* makes the end run into the beginning, for sounds that go on and on */
  const loop = (o, over = .5) => { const n = floor(over * RATE), len = o.length - n, r = o.slice(0, len); for (let i = 0; i < n; i++) { const k = i / n; r[i] = o[i] * sqrt(k) + o[len + i] * sqrt(1 - k); } return r; };
  /* something struck: each mode is [frequency, loudness, seconds until it has faded] */
  const struck = (sec, modes, hit = .002) => { const o = blank(sec); for (const [f, a, d] of modes) { if (f > 15000) continue; const w = PI2 * f / RATE, p = rnd(0, 6); for (let i = 0; i < o.length; i++) { const t = i / RATE; o[i] += sin(w * i + p) * a * exp(-t * 5 / d) * min(1, t / hit); } } return o; };
  /* a falling low thump, like the skin of a drum */
  const thump = (sec, f0, f1, fall, fade) => { let p = 0; return fill(sec, t => { p += PI2 * (f1 + (f0 - f1) * exp(-t / fall)) / RATE; return sin(p) * exp(-t * 5 / fade) * min(1, t * 900); }); };
  /* a burst of noise between two heights */
  const puff = (sec, fl, fh, fade, rise = .001) => { const l = low(), h = high(); return fill(sec, t => h(l(noise(), typeof fh === 'function' ? fh(t) : fh), fl) * exp(-t * 5 / fade) * min(1, t / rise)); };
  /* the land answering: a dull echo that fades */
  const open = (o, sec, vol, f = 900) => { const l = low(), e = blank(sec), r = [.071, .113, .167, .241, .332].map(t => [floor(t * rnd(.9, 1.1) * RATE), rnd(.5, 1) * exp(-t * 4)]); for (let i = 0; i < e.length; i++) { let v = 0; for (const [d, a] of r) if (i >= d && i - d < o.length) v += o[i - d] * a; e[i] = l(v, f * exp(-i / RATE * 1.4) + 120); } const all = blank(max(sec, o.length / RATE)); add(all, o); add(all, e, 0, vol); return all; };
  const grains = (sec, n, when, one) => { const o = blank(sec); for (let i = 0; i < n; i++) { const t = when(i / n); if (t < sec) add(o, one(t), t, rnd(.35, 1)); } return o; };

  // ---------- pieces that many sounds share ----------
  const gun = (crack, body, kick, tail, f = 1) => { const o = blank(.9 + tail * .3); add(o, puff(.05, 1800 * f, 13000, .035), 0, crack); add(o, puff(.25, 260 * f, t => 5200 * exp(-t * 26) + 500, .13), 0, body * 2.6); add(o, thump(.3, 190 * f, 58 * f, .03, .2), 0, kick); add(o, puff(.8, 120, t => 1500 * exp(-t * 5) + 200, .75, .02), .03, tail * .8); return soft(open(o, 1.1 + tail * .3, .32 * tail + .1, 1400), 1.7); };
  const blast = (size, rocks = 1) => { const L = .9 + size * .75, o = blank(L + .7); add(o, puff(.08, 700, 12000, .06), 0, .9); add(o, thump(L, 120 / sqrt(size), 30 + 8 / size, .09 * size, .75 * size), 0, 1.25); add(o, puff(L, 30, t => (4200 * exp(-t * 7 / size) + 190), .85 * size, .004), 0, 2.4); add(o, puff(L + .6, 40, t => 420 * exp(-t / size) + 90, 1.5 * size, .1), .05, 2.1); if (rocks) add(o, grains(L + .6, floor(26 * size * rocks), k => .16 + k * k * (L - .1) + rnd(0, .15), () => puff(.09, rnd(300, 1600), rnd(1800, 6000), rnd(.02, .07))), 0, .42); return soft(o, 2.1); };
  const metal = (f, sec, hard = 1) => { const o = struck(sec, [1, 1.52, 2.03, 2.76, 3.41, 4.17, 5.4, 6.27, 7.9].map((r, i) => [f * r * rnd(.97, 1.03), hard / (1 + i * .35) * rnd(.5, 1), sec * rnd(.35, 1) / (1 + i * .16)]), .0006); add(o, puff(.03, 2500, 14000, .02), 0, 1.1); return o; };
  const knock = (f, sec = .22, bright = 1) => { const o = struck(sec, [[f, 1, sec * .7], [f * 2.3, .55 * bright, sec * .4], [f * 3.9, .3 * bright, sec * .25], [f * 6.1, .16 * bright, sec * .15]], .0008); add(o, puff(.03, 400, 5000, .02), 0, .8 * bright); return o; };
  const ping = (f, sec, a = 1) => struck(sec, [[f, a, sec], [f * 2.004, a * .4, sec * .6], [f * 2.99, a * .22, sec * .4], [f * 5.43, a * .1, sec * .2]], .0015);
  const wind = (sec, f, wide, slow, body = 2.2) => { const b = band(), a = rnd(0, 6), c = rnd(0, 6); return fill(sec, t => { const w = .55 + .45 * sin(t * slow + a) * sin(t * slow * .37 + c); return b(noise(), f * (1 + wide * (w - .5)), body) * (.35 + w); }); };
  const hoof = () => { const o = blank(.16); add(o, thump(.14, rnd(150, 190), 65, .018, .09), 0, 1); add(o, puff(.07, 250, rnd(1300, 2100), .04), 0, .9); return o; };
  const step = () => { const o = blank(.2); add(o, puff(.15, 180, rnd(900, 1700), .07, .006), 0, 1); add(o, grains(.16, 7, k => .01 + k * .1, () => puff(.02, 1800, 7000, .01)), 0, .25); add(o, thump(.1, 110, 55, .02, .07), 0, .5); return o; };
  const growl = (sec, f, rise, rough) => { let p = 0, q = 0; const a = band(), b = band(), c = band(), l = low(); return fill(sec, t => { const k = t / sec, e = min(1, k / rise) * pow(1 - k, .8), g = f * (.8 + .5 * sin(Math.PI * min(1, k * 1.25))) * (1 + .03 * sin(t * 31)); p += g / RATE; q += g * .5 / RATE; const s = (p % 1) * 2 - 1, u = (q % 1) * 2 - 1, n = noise(), x = (s * .6 + u * .5) * (1 + rough * l(n, 60) * 14) + n * .35; return tanh((a(x, 420 + 380 * e, 3) * 1.6 + b(x, 1050 + 500 * e, 4) + c(x, 2500, 4) * .45) * 2.2) * e; }); };

  const SOUND = {
    // guns, bows and what they shoot
    musket: n => gun(.8, 1.1, 1, 1.25, .8 + n * .05), rifle: n => gun(1.15, .9, .75, .95, 1.05 + n * .07), auto: n => gun(1, .7, .6, .35, 1.2 + n * .08), pistol: n => gun(.9, .8, .6, .5, 1.1 + n * .06),
    bow: n => { const o = blank(.45); add(o, struck(.35, [[96 + n * 9, 1, .16], [193 + n * 17, .7, .12], [391, .4, .07], [820, .2, .04]], .001)); add(o, puff(.3, 1400, t => 7000 * exp(-t * 9) + 1500, .22, .012), .005, .55); add(o, knock(420 + n * 60, .08), 0, .35); return o; },
    thunk: n => { const o = blank(.25); add(o, knock(190 + n * 35, .16, .6)); add(o, puff(.05, 900, 5000, .03), 0, .5); return o; },
    cannon: n => { const o = blank(2.2); add(o, blast(1.05 + n * .1, 0)); add(o, puff(.05, 1500, 12000, .04), 0, .8); return soft(open(o, 2.2, .5, 800), 1.4); },
    shell: n => { const o = blank(1.9); add(o, blast(.75 + n * .07, 0)); add(o, gun(1.3, 1, .8, .8, .9), 0, .7); return soft(open(o, 1.9, .45, 1100), 1.4); },
    sling: n => { const o = blank(1); add(o, knock(150, .3, .7), .02, .9); add(o, knock(95 + n * 8, .4, .5), .3, 1); const b = band(); add(o, fill(.7, t => b(noise(), 300 + 900 * sin(Math.PI * t / .7), 2) * sin(Math.PI * t / .7) * 1.6)); add(o, grains(.5, 9, k => k * .4, () => knock(rnd(500, 800), .04, .4)), 0, .25); return o; },
    rocket: n => { const l = low(), b = band(); return soft(fill(1.5, t => { const e = min(1, t * 30) * exp(-t * 2.6); return (l(noise(), 900 + 3800 * exp(-t * 3)) * 2.6 + b(noise(), 2600 - 1100 * t + n * 200, 3) * 1.2) * e; }), 1.6); },
    missile: () => { const l = low(), r = low(); return soft(fill(3.4, t => { const e = min(1, t * 5) * exp(-t * .9); return (l(noise(), 500 + 3000 * exp(-t * 1.1)) * 2.2 + r(noise(), 110) * 6) * e; }), 1.6); },
    flame: n => { const l = low(), h = high(); return fill(1.1, t => { const e = min(1, t * 14) * exp(-t * 3.4); return l(noise(), 700 + 1500 * e + 300 * sin(t * (40 + n * 7))) * e * 2.4 + (rnd() > .9985 ? h(rnd(-1, 1), 900) * e * 3 : 0); }); },
    boom: n => blast(.9 + n * .12), bigboom: n => blast(1.9 + n * .2, 1.2), pop: n => { const o = blank(1.6); add(o, blast(.5 + n * .08, 0), 0, 1); add(o, grains(1.5, 60, k => .12 + k * k, () => puff(.02, 3000, 12000, .012)), 0, .35); return o; },
    // close fights
    sword: n => { const o = blank(.75); add(o, metal([1180, 1460, 1010, 1690][n % 4], .6), 0, .8); add(o, metal([1730, 1240, 1560, 1120][n % 4], .35), .018, .5); add(o, puff(.09, 3000, 12000, .07, .01), 0, .3); return o; },
    blade: n => { const o = blank(.8); const b = band(); add(o, fill(.22, t => b(noise(), 2400 + 4200 * t / .22, 3) * sin(Math.PI * t / .22) * 1.3)); add(o, metal(2100 + n * 260, .65, .7), .1, .6); return o; },
    spear: n => { const o = blank(.4); add(o, puff(.14, 700, 4200, .11, .03), 0, .7); add(o, knock(330 + n * 40, .14, .8), .06, .7); add(o, puff(.09, 90, 900, .06), .07, 1.3); return o; },
    hit: n => { const o = blank(.3); add(o, thump(.2, 170 - n * 12, 62, .02, .12), 0, 1.1); add(o, puff(.09, 120, 1500 + n * 300, .05), 0, 1.3); return o; },
    clang: n => { const o = blank(.5); add(o, metal(520 + n * 90, .42, .9), 0, .7); add(o, thump(.1, 180, 80, .02, .07), 0, .6); return o; },
    ram: () => { const o = blank(1); add(o, thump(.5, 130, 45, .05, .4), 0, 1.3); add(o, knock(115, .45, .9), 0, 1); add(o, grains(.9, 22, k => .03 + k * .5, () => puff(.05, 700, 4000, .03)), 0, .5); return soft(o, 1.5); },
    body: n => { const o = blank(.5); add(o, thump(.2, 120, 50, .03, .15), 0, .9); add(o, puff(.16, 120, 900, .1, .01), 0, 1); add(o, grains(.4, 5 + n, k => .04 + k * .22, () => metal(rnd(1500, 3200), .08, .4)), 0, .16); return o; },
    // animals
    roar: n => growl(2 + n * .2, 92 - n * 7, .16, 1), dragon: n => { const o = growl(2.6, 68 + n * 5, .2, 1.3); add(o, SOUND.flame(1), .35, .5); return o; },
    howl: () => { let p = 0; return fill(2.8, t => { const k = t / 2.8, f = 300 + 290 * sin(Math.PI * pow(k, .45)) - 110 * k + 7 * sin(t * 33) * k; p += PI2 * f / RATE; const e = min(1, t * 5) * pow(1 - k, .7); return (sin(p) + .34 * sin(2 * p) + .14 * sin(3 * p) + noise() * .025) * e; }); },
    eagle: n => { let p = 0; return fill(1.1, t => { const k = t / 1.1, f = 2900 - 1250 * k + 320 * sin(k * 3) + 130 * sin(t * 180) + n * 90; p += PI2 * f / RATE; return tanh((sin(p) + .5 * sin(2 * p + .4) + noise() * .25) * 1.5) * min(1, t * 40) * pow(1 - k, 1.1); }); },
    hoofs: () => { const o = blank(1.76 + .2); for (let i = 0; i < 4; i++) for (const [d, v] of [[0, .7], [.105, .8], [.21, 1]]) add(o, hoof(), i * .44 + d + rnd(0, .012), v * rnd(.8, 1)); return wrap(o, 1.76); },
    march: () => { const o = blank(2.08 + .3); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) add(o, step(), i * .52 + rnd(0, .075), rnd(.35, .8)); add(o, grains(2.1, 11, k => k * 2, () => metal(rnd(2600, 4200), .06, .25)), 0, .08); return wrap(o, 2.08); },
    step: n => step(),
    // engines
    engine: () => { let p = 0; const l = low(), b = band(); return loop(soft(fill(2.5, t => { p += 47 * (1 + .015 * sin(t * 5)) / RATE; const s = (p % 1) * 2 - 1, k = exp(-(p * 3 % 1) * 5); return l(s * .8 + noise() * k * 1.5, 420) * 1.6 + b(noise(), 1900, 2) * k * .16 + .18 * sin(PI2 * t * 318) * .12; }), 1.5), .5); },
    rotor: () => { const l = low(), h = band(); return loop(soft(fill(2.3, t => { const k = (t * 11) % 1, e = exp(-k * 6); return l(noise(), 240 + 900 * e) * (.5 + e * 3.2) + sin(PI2 * 92 * t) * .1 + h(noise(), 3100, 5) * .1; }), 1.6), .5); },
    jets: () => { const l = low(), b = band(); return soft(fill(4.6, t => { const d = (t - 2) * 2.4, near = 1 / (1 + d * d), dop = 1 - .32 * d / sqrt(1 + d * d); return (l(noise(), (700 + 4200 * near) * dop) * 3 + b(noise(), 1700 * dop, 6) * 1.3) * (near + .03) * min(1, t * 2) * min(1, (4.6 - t) * 2); }), 1.9); },
    planes: () => { let p = 0, q = 0; const l = low(); return soft(fill(4.8, t => { const d = (t - 2.1) * 1.9, near = 1 / (1 + d * d), dop = 1 - .2 * d / sqrt(1 + d * d); p += 84 * dop / RATE; q += 87.3 * dop / RATE; return l((p % 1) * 2 - 1 + (q % 1) * 2 - 1 + noise() * .3, 500 + 1900 * near) * 1.1 * (near + .05) * min(1, t * 2) * min(1, (4.8 - t) * 2); }), 1.4); },
    whistle: () => { let p = 0; return fill(1.1, t => { p += PI2 * (2100 - 1250 * t) / RATE; return (sin(p) + noise() * .08) * min(1, t * 3) * min(1, (1.1 - t) * 20); }); },
    // building and land
    hammer: n => { const o = blank(.25); add(o, knock([410, 470, 365, 530][n % 4], .17)); add(o, puff(.04, 1500, 8000, .02), 0, .4); return o; },
    anvil: n => metal(1900 + n * 130, .7, .8), pick: n => { const o = metal(2600 + n * 210, .22, .7); add(o, grains(.22, 6, k => k * .1, () => puff(.03, 900, 5000, .02)), 0, .5); return o; },
    place: () => { const o = blank(.45); add(o, knock(210, .22, .8)); add(o, thump(.2, 130, 60, .03, .15), 0, .8); add(o, puff(.3, 300, 2200, .2, .01), .02, .35); return o; },
    done: () => { const o = blank(1.1); add(o, knock(420, .15), 0, .8); add(o, knock(530, .15), .13, .8); add(o, ping(784, .8, .5), .26); add(o, ping(1175, .8, .35), .33); return o; },
    rubble: n => { const o = blank(1.8); add(o, thump(.5, 100, 42, .06, .4), 0, 1); add(o, puff(1.2, 60, t => 1600 * exp(-t * 4) + 200, .8, .01), 0, 1.5); add(o, grains(1.7, 55, k => k * k * 1.4 + rnd(0, .08), () => knock(rnd(140, 620), rnd(.05, .14), .8)), 0, .6); return soft(o, 1.3); },
    collapse: () => { const o = blank(6.5); const l = low(), m = low(); add(o, fill(6.4, t => (l(noise(), 85) * 7 + m(noise(), 700 * exp(-t * .5) + 120) * 1.5) * min(1, t * 2.5) * exp(-t * .55))); add(o, grains(6, 190, k => k * 5 + rnd(0, .2), t => knock(rnd(90, 560), rnd(.06, .2), .8)), 0, .5); for (let i = 0; i < 5; i++) add(o, blast(1 + rnd(0, .7)), .15 + i * .62 + rnd(0, .3), .65); return soft(o, 1.3); },
    splash: () => puff(.5, 500, t => 4000 * exp(-t * 6) + 700, .4, .02),
    fire: () => { const l = low(), o = loop(fill(4, () => l(noise(), 330) * 1.1), .6); add(o, grains(3.3, 55, k => rnd(0, 3.2), () => puff(.02, rnd(900, 3000), 9000, rnd(.004, .016)))); return o; },
    // weather
    air: () => { const a = wind(14, 420, .8, .9, 1.4), b = wind(14, 1500, .7, 1.7, 1.2); add(a, b, 0, .22); return loop(a, 2); },
    bird: n => { const o = blank(1.5), k = n % 4, tweet = (at, f0, f1, d, a) => { let p = 0; add(o, fill(d, t => { const e = t / d; p += PI2 * (f0 + (f1 - f0) * e + 160 * sin(t * 170) * (k === 2 ? 1 : .2)) / RATE; return sin(p) * sin(Math.PI * e) * a; }), at); }; if (k === 0) for (let i = 0; i < 4; i++) tweet(i * .17, 3900, 3000, .09, .8); else if (k === 1) { tweet(0, 2600, 3300, .18, .8); tweet(.24, 3300, 2500, .3, .7); } else if (k === 2) tweet(0, 4300, 3800, .7, .6); else for (let i = 0; i < 6; i++) tweet(i * .11, 3200 + (i % 2) * 900, 3500, .07, .7); return o; },
    brook: () => { const l = band(), o = loop(fill(5, t => l(noise(), 900, 1) * .35), .8); add(o, grains(4.1, 210, k => rnd(0, 4.05), () => { const f = rnd(450, 1500); let p = 0; return fill(.05, t => { p += PI2 * f * (1 + t * 9) / RATE; return sin(p) * sin(Math.PI * t / .05) * .3; }); })); return o; },
    storm: () => { const a = wind(7.5, 330, 1.3, 2.6, 2.5), h = high(); add(a, fill(7.5, () => h(noise(), 2600) * .16)); return loop(a, 1.5); },
    rain: () => { const h = high(), b = band(), l = low(), o = loop(fill(6, t => h(noise(), 1500) * .16 + b(noise(), 900, .6) * .12 + l(noise(), 260) * .1), .8); add(o, grains(5.1, 520, k => rnd(0, 5.1), () => { const f = rnd(1400, 5200), a = rnd(.1, .4); let p = 0; return fill(rnd(.008, .022), t => { p += PI2 * f * (1 - t * 9) / RATE; return sin(p) * a * exp(-t * 180); }); })); return o; },
    pour: () => { const h = high(), b = band(), l = low(); let g = 1, to = 1; const o = loop(fill(7, t => { if (rnd(0, 1) < 1.5 / RATE) to = rnd(.75, 1.25); g += (to - g) * 2 / RATE; return (h(noise(), 2400) * .2 + b(noise(), 1300, .5) * .3 + l(noise(), 420) * .55) * g; }), 1); add(o, grains(5.9, 260, k => rnd(0, 5.9), () => puff(rnd(.01, .03), rnd(1200, 3000), 7000, rnd(.004, .012)))); return o; },
    squelch: n => { const o = blank(.34), b = band(); add(o, puff(.12, 260, t => 1700 * exp(-t * 16) + 260, .05, .012), 0, .8); let p = 0; add(o, fill(.16, t => { p += PI2 * (180 + n * 25 + 700 * t) / RATE; return (b(noise(), 420 + 2600 * t, 3) * 1.6 + sin(p) * .25) * sin(Math.PI * t / .16); }), .08, .8); return o; },
    thunder: n => { const o = blank(3.6), l = low(); add(o, puff(.25, 400, 9000, .18), 0, 1); add(o, fill(3.5, t => l(noise(), 240 * exp(-t * .8) + 60) * 5 * exp(-t * 1.25) * (.6 + .4 * sin(t * (9 + n * 2)) * sin(t * 23)))); return soft(o, 1.4); },
    // buttons and news: short and quiet
    tap: () => knock(880, .07, .5), pickup: () => { const o = blank(.2); add(o, knock(300, .1, .5), 0, .7); add(o, puff(.12, 700, 3500, .09, .012), .01, .4); return o; },
    go: () => { const o = blank(.35); for (const [t, v] of [[0, .6], [.085, 1]]) { add(o, thump(.18, 210, 115, .02, .14), t, v); add(o, puff(.03, 900, 4500, .015), t, v * .35); } return o; },
    charge: () => { const o = blank(.5); for (const [t, v] of [[0, .6], [.08, .7], [.16, 1]]) { add(o, thump(.25, 180, 88, .025, .2), t, v); add(o, puff(.04, 900, 4500, .02), t, v * .4); } return o; },
    no: () => { const o = blank(.3); add(o, knock(165, .12, .3)); add(o, knock(139, .14, .3), .11); return o; },
    coin: n => { const o = blank(.6), f = [1976, 2217, 2093][n % 3]; add(o, ping(f, .25, .7)); add(o, ping(f * 1.335, .5, .8), .07); return o; },
    ready: () => { const o = blank(.9); add(o, ping(659, .5, .7)); add(o, ping(988, .7, .6), .1); add(o, thump(.15, 190, 100, .02, .11), 0, .5); return o; },
    alarm: () => { const o = blank(2.4); for (let i = 0; i < 4; i++) add(o, struck(1.3, [[587, .8, 1], [587 * 1.19, .5, .7], [587 * 2.01, .7, .6], [587 * 2.74, .4, .35], [587 * 4.1, .25, .2]], .001), i * .31, i % 2 ? .7 : 1); return o; }
  };
  const wrap = (o, sec) => { const n = floor(sec * RATE), r = o.slice(0, n); for (let i = n; i < o.length; i++) r[i - n] += o[i]; return r; };
  const LOOPS = new Set(['hoofs', 'march', 'engine', 'rotor', 'fire', 'air', 'brook', 'storm', 'rain', 'pour']);
  const MANY = { musket: 4, rifle: 4, auto: 4, pistol: 3, bow: 3, thunk: 3, cannon: 3, shell: 2, sling: 2, rocket: 2, flame: 2, boom: 3, bigboom: 2, pop: 2, sword: 4, blade: 3, spear: 3, hit: 3, clang: 3, body: 3, step: 4, squelch: 4, hammer: 4, anvil: 2, pick: 3, rubble: 2, bird: 4, thunder: 2, coin: 3 };
  /* phones and laptops play nothing below 150 Hz: where a sound is mostly bass, the rest of it is made louder */
  const balance = (o, most = .38) => { const l = low(), deep = new Float32Array(o.length); let a = 0, b = 0; for (let i = 0; i < o.length; i++) { const d = l(o[i], 150); deep[i] = d; a += d * d; b += (o[i] - d) * (o[i] - d); } if (a <= (a + b) * most || b < 1e-9) return o; const k = min(6, sqrt(a * (1 - most) / most / b)); for (let i = 0; i < o.length; i++) o[i] = deep[i] + (o[i] - deep[i]) * k; return o; };
  function make(name, n = 0) { let h = n * 131; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 1000003; sow(h); const o = level(balance(SOUND[name](n))); return LOOPS.has(name) ? o : ends(o, .0008, .03); }
  return { RATE, names: Object.keys(SOUND), MANY, LOOPS, make, kit: { rnd, noise, sow, blank, low, high, band, fill, add, level, soft, ends, struck, thump, puff, metal, knock, ping } };
};
