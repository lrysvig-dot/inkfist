/* All sound, made in the browser: no files to load. Sound.play(name, { x, much }) for effects, Sound.music(map, on) for the tune.
   x is where it happens, -1 left to 1 right; much makes some sounds bigger. Works silently until the first tap or key,
   because browsers allow no sound before that. Both switches are remembered. */
(function (root) {
  'use strict';
  const A = root.AudioContext || root.webkitAudioContext, KEY = 'frogs-vs-bugs-sound', set = { sound: true, music: true };
  try { Object.assign(set, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* private window: keep the defaults */ }
  let c = null, fxBus, tuneBus, noise, away = false, quiet = false;
  const live = [], last = {};

  function build(ctx) {
    c = ctx; const out = c.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 6; out.attack.value = .003; out.release.value = .16; const top = c.createGain(); top.gain.value = .8; out.connect(top); top.connect(c.destination);
    fxBus = c.createGain(); tuneBus = c.createGain(); fxBus.gain.value = set.sound ? 2.4 : 0; tuneBus.gain.value = 0; fxBus.connect(out); tuneBus.connect(out);
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  // ---------- two kinds of voice ----------
  const shape = (g, t, vol, rise, len) => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(vol, t + rise); g.exponentialRampToValueAtTime(.0008, t + rise + len); };
  const voice = (src, to, t, end) => { src.start(t); src.stop(end); live.push(src); src.onended = () => { live.splice(live.indexOf(src), 1); to.disconnect(); }; };
  // a note sliding through `f` ([from, to, time to get there])
  function tone(to, t, f, len, vol, type, rise) { const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f[0], t); if (f[1]) o.frequency.exponentialRampToValueAtTime(f[1], t + (f[2] || len)); shape(g.gain, t, vol, rise || .004, len); o.connect(g); g.connect(to); voice(o, g, t, t + len + .05); }
  // a hiss through a filter sliding through `f`
  function hiss(to, t, f, len, vol, type, q, rise) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = type || 'bandpass'; b.Q.value = q || 1; b.frequency.setValueAtTime(f[0], t); if (f[1]) b.frequency.exponentialRampToValueAtTime(f[1], t + (f[2] || len)); shape(g.gain, t, vol, rise || .003, len); s.connect(b); b.connect(g); g.connect(to); voice(s, g, t, t + len + .05); }
  const hz = n => 440 * Math.pow(2, (n - 69) / 12), any = (a, b) => a + Math.random() * (b - a);
  const chime = (to, t, notes, gap, len, vol, type) => notes.forEach((n, i) => { tone(to, t + i * gap, [hz(n)], len, vol, type || 'triangle'); tone(to, t + i * gap, [hz(n) * 2.01], len * .6, vol * .35); });

  // ---------- the sounds: [least seconds between two of them, how it is made] ----------
  const SOUNDS = {
    lick:   [.07, (o, t) => { const p = any(.88, 1.15); tone(o, t, [330 * p, 900 * p, .05], .07, .16); hiss(o, t + .035, [2600 * p, 900, .05], .05, .14, 'bandpass', 2); }],
    smash:  [.1, (o, t, k) => { tone(o, t, [150, 42, .16], .22 + k * .1, .34); hiss(o, t, [1300, 180, .16], .17, .22, 'lowpass'); }],
    crit:   [.12, (o, t) => { tone(o, t, [240, 60, .12], .16, .3, 'triangle'); hiss(o, t, [5200, 1400, .1], .11, .15, 'highpass'); }],
    pop:    [.035, (o, t) => { const p = any(.8, 1.35); tone(o, t, [520 * p, 1250 * p, .035], .05, .2); hiss(o, t, [3400 * p, 1500, .04], .035, .14, 'bandpass', 1.2); }],
    crack:  [.09, (o, t) => { for (let i = 0; i < 3; i++) hiss(o, t + i * .022 + any(0, .01), [any(2200, 4800)], .03, .3, 'bandpass', 5); tone(o, t, [980, 420, .06], .06, .11, 'square'); }],
    place:  [.05, (o, t) => { tone(o, t, [420, 150, .12], .15, .3); hiss(o, t + .02, [700, 220, .1], .12, .2, 'lowpass'); croak(o, t + .16, 1); }],
    pick:   [.08, (o, t) => croak(o, t, any(.92, 1.18))],
    upgrade: [.05, (o, t, k) => { chime(o, t, [67, 71, 74, 79, 83].slice(0, 2 + Math.round(k * 3)).map(n => n + 5), .06, .3, .15); hiss(o, t, [1200, 6500, .3], .3, .07, 'bandpass', 1.5, .1); if (k > .7) { tone(o, t + .05, [110, 55, .5], .7, .25, 'triangle'); chime(o, t + .36, [84, 88, 91], .001, .7, .09); } }],
    sword:  [.08, (o, t) => { const p = any(.9, 1.12); hiss(o, t, [900 * p, 5200 * p, .09], .1, .17, 'bandpass', 1.6, .02); tone(o, t + .05, [2300 * p, 1900 * p, .1], .14, .035, 'triangle'); }],
    bash:   [.1, (o, t) => { tone(o, t, [190, 48, .2], .3, .5); tone(o, t, [1240, 1180, .3], .5, .1, 'triangle'); tone(o, t, [1870, 1800, .3], .4, .06, 'triangle'); hiss(o, t, [2200, 200, .25], .28, .3, 'lowpass'); }],
    charge: [.1, (o, t) => { [[67, 0], [67, .13], [67, .26], [72, .39], [76, .62]].forEach(([n, d], i) => { tone(o, t + d, [hz(n)], i > 2 ? .34 : .13, .11, 'sawtooth', .015); tone(o, t + d, [hz(n - 12)], i > 2 ? .34 : .13, .1, 'square', .015); }); for (let i = 0; i < 12; i++) hiss(o, t + .4 + i * .16, [500, 160, .05], .06, .2, 'lowpass'); }],
    hero:   [.1, (o, t) => { chime(o, t, [60, 64, 67, 72], .07, .4, .15, 'square'); tone(o, t + .02, [140, 60, .15], .25, .3); }],
    level:  [.1, (o, t, k) => { chime(o, t, k ? [72, 76, 79, 84, 88, 91] : [72, 79, 84], .065, .32, .15); hiss(o, t, [1500, 7000, .3], .3, .06, 'bandpass', 1.5, .1); }],
    ability: [.1, (o, t) => { chime(o, t, [79, 79, 84], .09, .32, .17, 'square'); chime(o, t + .3, [88], .1, .6, .13); hiss(o, t, [400, 4200, .35], .4, .09, 'bandpass', 1, .15); }],
    sell:   [.05, (o, t) => { [96, 100, 103, 108].forEach((n, i) => tone(o, t + i * .045, [hz(n)], .14, .09, 'square')); hiss(o, t, [900, 3500, .14], .15, .08); }],
    send:   [.05, (o, t) => { tone(o, t, [300, 720, .14], .16, .26, 'triangle'); for (let i = 0; i < 4; i++) hiss(o, t + .08 + i * .035, [3000 + i * 300], .02, .1, 'bandpass', 4); }],
    boost:  [.05, (o, t) => { tone(o, t, [220, 880, .3], .36, .13, 'sawtooth'); hiss(o, t, [500, 5000, .3], .34, .1, 'bandpass', 1, .1); }],
    tink:   [.12, (o, t) => { tone(o, t, [any(2300, 2700)], .16, .16, 'triangle'); tone(o, t, [any(3900, 4300)], .09, .08); hiss(o, t, [5200], .02, .16, 'bandpass', 4); }],
    buzz:   [.5, (o, t) => { for (const [f, v] of [[196, .1], [203, .08], [392, .04]]) tone(o, t, [f, f * 1.12, .25, f * .9], .7, v, 'sawtooth', .08); hiss(o, t, [900, 1500, .3], .6, .04, 'bandpass', 3, .1); }],
    angry:  [.15, (o, t) => { const p = any(.94, 1.1); tone(o, t, [230 * p, 430 * p, .16], .26, .13, 'sawtooth', .01); tone(o, t, [237 * p, 445 * p, .16], .26, .1, 'square', .01); }],
    warn:   [.6, (o, t) => { for (const [i, f] of [[0, 196], [.2, 196], [.4, 262]]) tone(o, t + i, [f, f * .98, .16], .26, .2, 'triangle'); hiss(o, t, [420, 120, .4], .6, .08, 'lowpass'); }],
    boss:   [.6, (o, t) => { for (const [i, f] of [[0, 98], [.26, 98], [.52, 74]]) { tone(o, t + i, [f, f * .92, .2], i > .5 ? .7 : .22, .34, 'sawtooth'); tone(o, t + i, [f * 2, f * 1.9, .2], i > .5 ? .6 : .2, .16, 'triangle'); } hiss(o, t, [500, 90, .4], .8, .16, 'lowpass'); }],
    bossdown: [.3, (o, t) => { tone(o, t, [170, 34, .4], .6, .5); hiss(o, t, [2600, 140, .4], .55, .34, 'lowpass'); for (let i = 0; i < 5; i++) hiss(o, t + .05 + i * .06 + any(0, .02), [any(1600, 4200)], .05, .22, 'bandpass', 4); }],
    leak:   [.16, (o, t) => { tone(o, t, [420, 130, .25], .3, .26, 'triangle'); hiss(o, t, [2400, 500, .08], .1, .22, 'bandpass', 1.5); }],
    round:  [.3, (o, t, k) => chime(o, t, k ? [72, 76, 79, 84] : [76, 81], .08, .26, .09)],
    pay:    [.2, (o, t) => { tone(o, t, [hz(95)], .08, .035, 'square'); tone(o, t + .055, [hz(100)], .16, .035, 'square'); }],
    blow:   [.09, (o, t) => { const p = any(.9, 1.15); hiss(o, t, [900 * p, 2400, .16], .18, .05, 'bandpass', 1.4); for (let i = 0; i < 3; i++) tone(o, t + .05 + i * .045, [(420 + i * 130) * p, (640 + i * 150) * p, .04], .05, .07); }],
    popb:   [.05, (o, t) => { const p = any(.85, 1.3); tone(o, t, [760 * p, 1500 * p, .02], .035, .11); hiss(o, t, [5200 * p, 2600, .03], .03, .07, 'bandpass', 1.5); }],
    burst:  [.06, (o, t) => { const p = any(.85, 1.2); tone(o, t, [380 * p, 1100 * p, .04], .06, .15); hiss(o, t, [2600 * p, 700, .12], .13, .13, 'bandpass', .9); }],
    cannon: [.05, (o, t) => { const p = any(.92, 1.1); tone(o, t, [210 * p, 90, .09], .11, .2); tone(o, t + .02, [500 * p, 820 * p, .05], .06, .08); }],
    puff:   [.05, (o, t) => { const p = any(.88, 1.15); hiss(o, t, [2600 * p, 700, .05], .06, .16, 'bandpass', 1.1); tone(o, t, [520 * p, 240, .03], .04, .06); }],
    pipe:   [.06, (o, t) => { const p = any(.9, 1.1); hiss(o, t, [1500 * p, 300, .1], .11, .24, 'bandpass', .9); tone(o, t, [230 * p, 95, .07], .09, .16); }],
    catch:  [.07, (o, t) => { const p = any(.85, 1.2); tone(o, t, [260 * p, 620 * p, .05], .06, .09); tone(o, t + .04, [420 * p, 300 * p, .04], .05, .06); }],
    // an electric guitar: power chords through a growl
    // the General and his troops
    rifle:  [.06, (o, t) => { const p = any(.9, 1.15); hiss(o, t, [3800 * p, 900, .04], .05, .12, 'bandpass', .8); tone(o, t, [300 * p, 110, .03], .04, .08, 'triangle'); }],
    bazooka: [.1, (o, t) => { const p = any(.9, 1.1); hiss(o, t, [900 * p, 2600, .12], .16, .14, 'bandpass', 1); tone(o, t, [190 * p, 90, .06], .08, .14); tone(o, t + .15, [120 * p, 40, .1], .16, .22); hiss(o, t + .15, [1400, 200, .12], .14, .13, 'lowpass'); }],
    tank:   [.12, (o, t, k) => { tone(o, t, [150, 34, .18], .24 + k * .14, .34 + k * .08); hiss(o, t, [2600, 180, .16], .18, .2, 'lowpass'); tone(o, t + .02, [620, 300, .04], .05, .05, 'square'); }],
    roller: [.5, (o, t) => { for (let i = 0; i < 7; i++) hiss(o, t + i * .06, [420, 260, .04], .05, .11, 'bandpass', 3); tone(o, t, [62, 78, .35], .45, .16, 'sawtooth', .06); }],
    whistle: [.45, (o, t) => { for (let i = 0; i < 6; i++) tone(o, t + i * .025, [2150 + i % 2 * 160], .025, .035, 'sine'); tone(o, t + .17, [2250, 2300, .12], .13, .045); }],
    bugle:  [.5, (o, t) => { [60, 65, 69, 72, 69, 72].forEach((n, i) => { const at = t + [0, .11, .22, .33, .5, .61][i]; tone(o, at, [hz(n)], i === 5 ? .5 : .1, .1, 'sawtooth', .012); tone(o, at, [hz(n) * 1.004], i === 5 ? .5 : .1, .06, 'square', .012); }); }],
    chute:  [.2, (o, t) => { hiss(o, t, [500, 1500, .1], .12, .1, 'bandpass', 1, .03); hiss(o, t + .13, [1100, 500, .3], .35, .05, 'bandpass', 1.2, .05); }],
    barrage: [.5, (o, t) => { tone(o, t, [90, 36, .3], .5, .36); for (let i = 0; i < 5; i++) tone(o, t + .15 + i * .13, [any(1500, 1900), 420, .34], .34, .035, 'sine', .02); }],
    volley: [.4, (o, t) => { for (let i = 0; i < 9; i++) { const at = t + i * .028 + any(0, .012); hiss(o, at, [any(3000, 4400), 800, .04], .06, .13, 'bandpass', .8); tone(o, at, [any(240, 340), 90, .04], .05, .08, 'triangle'); } tone(o, t + .1, [140, 38, .2], .3, .28); }],
    // the Saboteur: a bomb on its way, and trouble
    toss:   [.07, (o, t) => { const p = any(.9, 1.15); hiss(o, t, [700 * p, 1900, .08], .09, .1, 'bandpass', 1.4, .02); for (let i = 0; i < 4; i++) tone(o, t + .3 + i * (.19 - i * .025), [1700 + i * 120], .02, .03, 'square'); }],
    pop2:   [.07, (o, t) => { const p = any(.9, 1.12); tone(o, t, [230 * p, 52, .1], .14, .24); hiss(o, t, [2200, 300, .1], .11, .16, 'lowpass'); }],
    steal:  [.3, (o, t) => { for (let i = 0; i < 4; i++) tone(o, t + i * .07, [hz(91 - i * 3), hz(89 - i * 3), .05], .08, .06, 'triangle'); hiss(o, t + .2, [900, 2200, .12], .13, .06, 'bandpass', 1.5, .04); }],
    heist:  [.5, (o, t) => { tone(o, t, [110, 45, .2], .3, .3); for (let i = 0; i < 12; i++) tone(o, t + .15 + i * .05, [hz(84 + [0, 4, 7, 12][i % 4]), 0], .09, .05, 'triangle'); hiss(o, t + .1, [5000, 8000, .5], .6, .04, 'highpass'); }],
    jam:    [.3, (o, t) => { for (let i = 0; i < 6; i++) tone(o, t + i * .035, [any(300, 1400), any(120, 500), .03], .035, .07, 'sawtooth'); hiss(o, t, [6000, 2500, .2], .22, .12, 'highpass'); tone(o, t + .22, [420, 60, .35], .38, .1, 'square'); }],
    dark:   [.5, (o, t) => { tone(o, t, [320, 32, .8], .9, .16, 'sawtooth'); tone(o, t, [322, 30, .85], .9, .1, 'square'); hiss(o, t, [7000, 300, .5], .5, .12, 'lowpass'); }],
    crate:  [.12, (o, t) => { tone(o, t, [260, 110, .05], .08, .2, 'triangle'); hiss(o, t, [1700, 500, .08], .09, .16, 'bandpass', 1); for (let i = 0; i < 3; i++) tone(o, t + .06 + i * .05, [any(380, 620), 200, .03], .04, .09, 'triangle'); }],
    trojan: [.6, (o, t) => { for (let i = 0; i < 8; i++) { tone(o, t + i * .13, [any(170, 230), 120, .05], .07, .16, 'triangle'); hiss(o, t + i * .13 + .05, [900, 1300, .06], .07, .05, 'bandpass', 6); } chime(o, t + .1, [55, 58, 55], .24, .26, .08, 'sawtooth'); }],
    shock:  [.4, (o, t) => { hiss(o, t, [800, 7000, .16], .2, .12, 'bandpass', 1); tone(o, t + .1, [90, 34, .3], .42, .36); for (let i = 0; i < 8; i++) tone(o, t + .1 + i * .03, [any(700, 2200), any(200, 600), .03], .03, .06, 'sawtooth'); }],
    // the drummer: a snare, a great drum, a kit, and the loud one
    drum:   [.09, (o, t) => { const p = any(.94, 1.07); tone(o, t, [230 * p, 150 * p, .06], .13, .2, 'triangle'); hiss(o, t, [2600, 1300, .06], .08, .08, 'bandpass', 1); }],
    kit:    [.09, (o, t) => { const p = any(.95, 1.06); tone(o, t, [150 * p, 52, .08], .13, .26); hiss(o, t + .01, [3200, 1500, .07], .09, .11, 'bandpass', .9); hiss(o, t + .09, [7500], .05, .06, 'highpass'); }],
    taiko:  [.12, (o, t) => { const p = any(.94, 1.06); tone(o, t, [128 * p, 56, .14], .42, .38); tone(o, t, [250 * p, 110, .06], .1, .12, 'triangle'); hiss(o, t, [900, 200, .08], .1, .12, 'lowpass'); }],
    boom:   [.2, (o, t) => { tone(o, t, [150, 38, .22], .6, .46); tone(o, t + .11, [130, 40, .2], .5, .3); hiss(o, t, [3000, 240, .25], .3, .16, 'lowpass'); }],
    roll:   [.4, (o, t) => { for (let i = 0; i < 20; i++) { const k = .35 + i / 20; hiss(o, t + i * .048, [2600, 1400, .04], .05, .12 * k, 'bandpass', .9); tone(o, t + i * .048, [210, 150, .04], .06, .12 * k, 'triangle'); } tone(o, t + .98, [150, 40, .2], .6, .42); hiss(o, t + .98, [9000, 3500, .7], .9, .14, 'highpass'); }],
    spirits: [.4, (o, t) => { for (const n of [45, 52, 57]) tone(o, t, [hz(n), hz(n) * 1.06, .3], .6, .07, 'sawtooth', .08); for (let i = 0; i < 4; i++) tone(o, t + i * .1, [140, 60, .08], .16, .26); }],
    riff:   [.1, (o, t, k) => { const n = [40, 43, 45, 47][Math.floor(any(0, 4))]; for (const [d, v] of [[0, .13], [7, .1], [12, .08]]) tone(o, t, [hz(n + d), hz(n + d) * .99], k ? .7 : .2, v * (k ? 1.3 : .8), 'sawtooth', .006); hiss(o, t, [2600, 1200, .04], .05, .06, 'bandpass', 2); }],
    // the necromancer: bones knocking, earth moving, a hollow voice
    raise:  [.12, (o, t, k) => { hiss(o, t, [180, 700, .25], .3, k ? .3 : .16, 'lowpass', 2); for (let i = 0; i < (k ? 6 : 3); i++) tone(o, t + .08 + i * .055, [any(500, 1100), 300, .03], .04, .1, 'triangle'); if (k) tone(o, t, [70, 45, .3], .5, .3); }],
    crumble: [.12, (o, t) => { for (let i = 0; i < 5; i++) tone(o, t + i * .045 + any(0, .02), [any(900, 500) * (1 - i * .1), 220, .03], .05, .09, 'triangle'); for (let i = 0; i < 4; i++) tone(o, t + .46 + i * i * .035, [any(640, 380), 200, .025], .035, .055 - i * .01, 'triangle'); }],
    bonk:   [.09, (o, t) => { const p = any(.85, 1.2); tone(o, t, [620 * p, 260, .03], .06, .13, 'triangle'); hiss(o, t, [2400 * p], .025, .07, 'bandpass', 3); }],
    arrow:  [.1, (o, t) => { tone(o, t, [260, 150, .05], .08, .09, 'triangle'); hiss(o, t, [3600, 1500, .09], .1, .08, 'bandpass', 2); }],
    ice:    [.14, (o, t) => { chime(o, t, [91, 96, 100].map(n => n + Math.floor(any(0, 3))), .03, .18, .045); hiss(o, t, [6500, 3000, .15], .18, .05, 'highpass'); }],
    soul:   [.12, (o, t) => { const p = any(.9, 1.1); tone(o, t, [240 * p, 620 * p, .1], .16, .09, 'triangle', .01); hiss(o, t, [900, 2400, .1], .14, .05, 'bandpass', 4); }],
    soulfire: [.13, (o, t) => { hiss(o, t, [500, 1400, .16], .24, .17, 'bandpass', 1); tone(o, t, [90, 60, .15], .2, .1); }],
    horde:  [.4, (o, t) => { for (const [n, v] of [[38, .13], [45, .1], [50, .08], [53, .07]]) tone(o, t, [hz(n), hz(n) * 1.01], 1.4, v, 'sawtooth', .25); tone(o, t, [60, 34, .5], .9, .35); for (let i = 0; i < 12; i++) tone(o, t + .15 + i * .07, [any(500, 1200), 280, .03], .05, .08, 'triangle'); }],
    dragon: [.5, (o, t) => { tone(o, t, [130, 55, .9], 1.2, .24, 'sawtooth', .06); tone(o, t + .03, [196, 80, .9], 1.1, .15, 'sawtooth', .08); hiss(o, t, [700, 260, .9], 1.2, .3, 'bandpass', 1); tone(o, t, [50, 30, .6], 1, .35); }],
    reaper: [.4, (o, t) => { for (const n of [50, 53, 57]) tone(o, t, [hz(n) * .97, hz(n), .2], .7, .06, 'sawtooth', .12); hiss(o, t + .12, [5200, 900, .25], .3, .2, 'bandpass', 2); }],
    party:  [.3, (o, t) => { [[52, 0], [52, .16], [55, .32], [57, .48], [55, .72], [52, .88]].forEach(([n, d]) => { tone(o, t + d, [hz(n)], .15, .12, 'sawtooth', .006); tone(o, t + d, [hz(n + 7)], .15, .08, 'sawtooth', .006); }); for (let i = 0; i < 5; i++) { tone(o, t + i * .24, [150, 45, .1], .14, .34); hiss(o, t + i * .24 + .12, [6500], .05, .1, 'highpass'); } }],
    solo:   [.5, (o, t) => { [64, 67, 69, 71, 74, 76, 79, 76, 74, 71, 69, 71, 74, 76, 79, 83, 81, 79, 76, 79, 83, 86, 88].forEach((n, i) => { tone(o, t + i * .105, [hz(n) * .97, hz(n), .03], i === 22 ? .9 : .13, .09, 'sawtooth', .005); tone(o, t + i * .105, [hz(n - 12)], i === 22 ? .9 : .12, .05, 'square', .005); }); for (let i = 0; i < 10; i++) { tone(o, t + i * .26, [150, 45, .1], .14, .3); hiss(o, t + i * .26 + .13, [3200, 900, .06], .09, .14, 'bandpass', .8); } }],
    thunder: [.09, (o, t) => { hiss(o, t, [6000, 300, .2], .32, .26, 'lowpass'); tone(o, t, [120, 38, .3], .4, .3); }],
    flyby:  [.3, (o, t) => { hiss(o, t, [500, 3200, .5], .5, .3, 'bandpass', 1.2); hiss(o, t + .45, [2800, 260, .7], .8, .34, 'bandpass', 1.1); tone(o, t + .2, [340, 110, .8], .9, .12, 'sawtooth'); }],
    siren:  [.5, (o, t) => { tone(o, t, [1500, 260, 1.4], 1.45, .16); tone(o, t, [1510, 268, 1.4], 1.45, .08, 'triangle'); }],
    nuke:   [.5, (o, t) => { tone(o, t, [120, 24, .9], 1.5, .7); tone(o, t + .06, [70, 20, 1.2], 1.6, .5); hiss(o, t, [3600, 90, 1.3], 1.7, .5, 'lowpass'); }],
    sonic:  [.2, (o, t) => { tone(o, t, [180, 34, .25], .5, .5); hiss(o, t, [5200, 300, .3], .4, .26, 'lowpass'); hiss(o, t + .12, [1800, 400, .35], .4, .12, 'bandpass', 1); }],
    poof:   [.12, (o, t) => { hiss(o, t, [900, 260, .12], .16, .1, 'lowpass', .8); tone(o, t, [420, 160, .08], .1, .05); }],
    smoke:  [.2, (o, t) => { tone(o, t, [160, 60, .12], .16, .16); hiss(o, t, [1500, 280, .4], .5, .2, 'lowpass', .7, .02); }],
    vanish: [.3, (o, t) => { hiss(o, t, [500, 5200, .22], .3, .14, 'bandpass', 1.4, .05); tone(o, t, [520, 90, .3], .34, .1, 'triangle'); }],
    throw:  [.07, (o, t) => { const p = any(.9, 1.15); for (let i = 0; i < 3; i++) hiss(o, t + i * .035, [3200 * p, 1700 * p, .03], .04, .07, 'bandpass', 3); }],
    spell:  [.08, (o, t) => { const p = any(.9, 1.15); tone(o, t, [620 * p, 1500 * p, .08], .12, .1, 'triangle'); tone(o, t + .03, [1240 * p, 2300 * p, .07], .1, .045); hiss(o, t, [2800, 6200, .08], .08, .05, 'bandpass', 2); }],
    echo:   [.12, (o, t) => { const p = any(.95, 1.1); tone(o, t, [980 * p, 700 * p, .1], .16, .05, 'triangle'); tone(o, t + .07, [980 * p, 700 * p, .1], .14, .025, 'triangle'); }],
    breath: [.3, (o, t) => { hiss(o, t, [420, 1300, .3], .5, .17, 'lowpass', .7, .06); hiss(o, t + .05, [2600, 1200, .4], .4, .05, 'bandpass', 1); tone(o, t, [96, 74, .4], .45, .08, 'sawtooth', .06); }],
    flare:  [.18, (o, t) => { hiss(o, t, [300, 2600, .16], .3, .2, 'bandpass', .8, .03); tone(o, t, [180, 70, .2], .26, .16); }],
    spit:   [.1, (o, t) => { const p = any(.9, 1.2); hiss(o, t, [1700 * p, 500, .09], .1, .11, 'bandpass', 1.2); tone(o, t, [420 * p, 200, .08], .09, .06, 'triangle'); }],
    hex:    [.16, (o, t) => { chime(o, t, [79, 84, 91, 96], .035, .2, .07); tone(o, t + .1, [900, 240, .14], .16, .1, 'triangle'); hiss(o, t + .1, [900, 260, .12], .16, .09, 'lowpass'); }],
    slowtime: [.3, (o, t) => { tone(o, t, [660, 110, .8], .9, .14, 'triangle'); tone(o, t, [990, 165, .8], .9, .05); hiss(o, t, [4000, 300, .8], .8, .07, 'bandpass', 2); }],
    rewind: [.3, (o, t) => { for (let i = 0; i < 6; i++) tone(o, t + i * .06, [300 + i * 160, 420 + i * 200, .05], .06, .07, 'triangle'); hiss(o, t, [500, 5200, .4], .4, .1, 'bandpass', 2, .2); }],
    ticktock: [.3, (o, t) => { for (let i = 0; i < 2; i++) { hiss(o, t + i * .22, [i ? 1900 : 2600], .03, .3, 'bandpass', 6); tone(o, t + i * .22, [i ? 720 : 980], .06, .1, 'triangle'); } }],
    siren2: [.4, (o, t) => { tone(o, t, [1500, 260, .85], .9, .1, 'triangle', .05); hiss(o, t, [5200, 500, .85], .9, .16, 'bandpass', 1, .2); }],
    sheath: [.4, (o, t) => { tone(o, t, [3100, 3300, .02], .5, .07, 'triangle'); tone(o, t, [4650, 4700, .02], .4, .03); tone(o, t + .04, [150, 42, .4], .55, .36, 'triangle'); hiss(o, t + .04, [6200, 500, .4], .5, .24, 'bandpass', .9); }],
    warp:   [.2, (o, t) => { tone(o, t, [180, 2400, .16], .18, .12, 'sawtooth'); for (let i = 0; i < 5; i++) tone(o, t + .1 + i * .05, [2200 - i * 180, 500, .06], .08, .1); hiss(o, t + .1, [6000, 900, .3], .35, .14, 'bandpass', 1.4); }],
    hole:   [.4, (o, t) => { tone(o, t, [220, 36, 1.4], 2.2, .4); tone(o, t, [226, 34, 1.6], 2.2, .2, 'triangle'); hiss(o, t, [200, 1500, 1.8], 2, .16, 'bandpass', 2.4); }],
    guns:   [.07, (o, t) => { const p = any(.9, 1.12); hiss(o, t, [2300 * p, 500, .035], .04, .13, 'bandpass', 1.1); tone(o, t, [210 * p, 90, .03], .04, .1, 'square'); }],
    laser:  [.08, (o, t) => { const p = any(.9, 1.15); tone(o, t, [1500 * p, 420 * p, .07], .08, .06, 'sawtooth'); tone(o, t, [2300 * p, 900, .05], .06, .05); }],
    pew:    [.07, (o, t) => { const p = any(.92, 1.1); tone(o, t, [980 * p, 240 * p, .08], .1, .11, 'square'); tone(o, t, [1900 * p, 500, .05], .06, .05); }],
    shock:  [.12, (o, t) => { const p = any(.92, 1.1); for (let i = 0; i < 3; i++) tone(o, t + i * .035, [any(90, 130) * p], .035, .09, 'sawtooth'); hiss(o, t, [5200 * p, 2400, .1], .14, .11, 'bandpass', 1.6); }],
    cannon2: [.12, (o, t) => { tone(o, t, [170, 40, .22], .4, .42); hiss(o, t, [2400, 260, .16], .26, .24, 'lowpass'); }],
    shift:  [.2, (o, t) => { [0, .07, .14].forEach((d, i) => { hiss(o, t + d, [3000 + i * 900], .03, .15, 'bandpass', 3); tone(o, t + d, [220 + i * 110], .05, .1, 'square'); }); tone(o, t + .2, [330, 880, .12], .24, .12, 'sawtooth'); hiss(o, t + .2, [4800, 1200, .2], .24, .09, 'highpass'); }],
    magnet: [.4, (o, t) => { tone(o, t, [70, 240, .6], .75, .2, 'sawtooth', .08); tone(o, t, [71.5, 246, .6], .75, .16, 'sawtooth', .08); hiss(o, t + .1, [400, 2600, .5], .6, .12, 'bandpass', 2, .1); tone(o, t + .62, [1400, 1300, .1], .2, .12, 'triangle'); }],
    stomp:  [.3, (o, t) => { tone(o, t, [130, 28, .5], .9, .55); hiss(o, t, [1600, 120, .4], .6, .4, 'lowpass'); tone(o, t + .02, [620, 570, .1], .3, .1, 'square'); }],
    orbit:  [.1, (o, t) => { tone(o, t, [2400, 180, .3], .4, .12, 'sawtooth'); hiss(o, t, [5000, 400, .3], .4, .18, 'lowpass'); tone(o, t + .05, [120, 40, .25], .35, .3); }],
    rockets: [.2, (o, t) => { hiss(o, t, [700, 2600, .22], .3, .2, 'bandpass', 1, .02); tone(o, t, [150, 70, .15], .2, .16); }],
    gust:   [.3, (o, t) => { hiss(o, t, [350, 1300, .3], .5, .17, 'bandpass', .8, .1); }],
    rain:   [.3, (o, t) => { hiss(o, t, [5200, 1800, .7], .9, .13, 'bandpass', .7); tone(o, t, [90, 60, .4], .6, .2); for (let i = 0; i < 9; i++) tone(o, t + .1 + i * .07, [any(700, 1500), 380, .03], .04, .06); }],
    giant:  [.3, (o, t) => { tone(o, t, [140, 520, .5], .6, .2); hiss(o, t, [500, 3000, .5], .6, .1, 'bandpass', 1.2); for (let i = 0; i < 6; i++) tone(o, t + .12 + i * .07, [500 + i * 140, 760 + i * 160, .05], .07, .08); }],
    coin:   [.04, (o, t) => { const p = any(.97, 1.05); tone(o, t, [hz(88) * p], .07, .1, 'square'); tone(o, t + .06, [hz(95) * p], .2, .1, 'square'); hiss(o, t, [6000], .03, .05, 'bandpass', 3); }],
    streak: [.03, (o, t, k) => { const n = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, (k || 1) - 1)] || 0; tone(o, t, [hz(83 + n)], .06, .1, 'square'); tone(o, t + .05, [hz(90 + n)], .2, .1, 'square'); chime(o, t + .03, [83 + n], 0, .3, .07); }],
    rainbow: [.12, (o, t) => { chime(o, t, [76, 80, 83, 88, 92, 95], .045, .5, .1); hiss(o, t, [2400, 7600, .3], .35, .06, 'highpass'); }],
    quack:  [.12, (o, t) => { const p = any(.9, 1.12); for (const d of [0, .1]) { tone(o, t + d, [520 * p, 330 * p, .06], .08, .13, 'sawtooth'); hiss(o, t + d, [1500 * p, 900, .06], .07, .07, 'bandpass', 5); } }],
    mow:    [.14, (o, t) => { const p = any(.9, 1.1); hiss(o, t, [2600 * p, 900, .1], .13, .14, 'bandpass', 1.4); tone(o, t, [95 * p, 70, .1], .13, .16, 'sawtooth'); hiss(o, t + .05, [6200 * p], .04, .07, 'highpass'); }],
    no:     [.12, (o, t) => { tone(o, t, [190, 150, .08], .1, .14, 'square'); tone(o, t + .09, [150, 120, .08], .12, .12, 'square'); }],
    click:  [.03, (o, t) => { tone(o, t, [760, 420, .03], .045, .24, 'triangle'); }],
    start:  [.5, (o, t) => { hiss(o, t, [300, 3200, .28], .3, .22, 'bandpass', 1, .18); tone(o, t + .3, [130, 45, .25], .45, .36); hiss(o, t + .3, [3500, 400, .25], .3, .18, 'lowpass'); chime(o, t + .34, [72, 79, 84], .07, .5, .1); }],
    win:    [1, (o, t) => { chime(o, t, [72, 72, 72, 76, 79], .13, .4, .17); chime(o, t + .72, [84, 88, 91], .002, 1.4, .13); tone(o, t + .72, [hz(48)], 1.3, .22, 'triangle'); }],
    lose:   [1, (o, t) => { [67, 65, 63, 58].forEach((n, i) => tone(o, t + i * .24, [hz(n), hz(n) * .97], i === 3 ? 1 : .32, .19, 'triangle')); }]
  };
  // a short row of buzzes through a mouth-like filter
  function croak(o, t, p) { for (let i = 0; i < 5; i++) { const k = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), at = t + i * .028; k.type = 'sawtooth'; k.frequency.setValueAtTime((150 + i * 14) * p, at); f.type = 'bandpass'; f.Q.value = 3; f.frequency.value = (560 + i * 130) * p; shape(g.gain, at, .34, .004, .026); k.connect(f); f.connect(g); g.connect(o); voice(k, g, at, at + .07); } }

  function play(name, opt) {
    if (!c || c.state !== 'running' || !set.sound || away) return false;
    const s = SOUNDS[name], t = c.currentTime, small = name === 'lick' || name === 'popb' || name === 'burst' || name === 'blow' || name === 'cannon' || name === 'puff' || name === 'guns' || name === 'laser' || name === 'pipe' || name === 'catch' || name === 'pop' || name === 'crack' || name === 'smash' || name === 'crit';
    if (t - (last[name] === undefined ? -9 : last[name]) < s[0] || small && live.length > 26) return false; last[name] = t;
    let o = c.createGain(); o.gain.value = opt && opt.vol || 1; const x = opt && opt.x || 0, p = c.createStereoPanner && c.createStereoPanner(); if (p) { p.pan.value = Math.max(-1, Math.min(1, x)) * .6; o.connect(p); p.connect(fxBus); } else o.connect(fxBus);
    s[1](o, t + .002, opt && opt.much || 0); setTimeout(() => { o.disconnect(); if (p) p.disconnect(); }, 3500); return true;
  }

  /* ---------- the tune ----------
     Plucked wood over a soft bass and a shaker. Each map has its own key, speed and chords; the melody is picked bar by bar
     from the chord, two bars that answer each other, so it never loops exactly. `heat` (0 to 1, from the round) adds layers. */
  const TUNES = {
    pond: { bpm: 104, root: 60, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], lead: 'triangle' },
    bog: { bpm: 92, root: 57, scale: [0, 3, 5, 7, 10], chords: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], lead: 'triangle' },
    marsh: { bpm: 84, root: 62, scale: [0, 2, 3, 7, 8], chords: [[0, 3, 7], [5, 8, 12], [8, 12, 15], [7, 10, 14]], lead: 'sine' }
  };
  let tune = null, beat = 0, nextAt = 0, timer = 0, heat = 0, phrase = [];
  const pluck = (t, n, vol, type, len) => { tone(tuneBus, t, [hz(n)], len || .32, vol, type || 'triangle', .003); tone(tuneBus, t, [hz(n) * 3], .06, vol * .3, 'sine', .002); };
  function sixteenth(q, i, t) {
    const bar = Math.floor(i / 16), s = i % 16, ch = q.chords[bar % 4], R = q.root;
    if (s === 0 && bar % 2 === 0) { phrase = []; let n = Math.floor(any(3, 7)); for (const at of [0, 3, 6, 8, 11, 14]) if (at === 0 || Math.random() < .68) { n = Math.max(1, Math.min(9, n + Math.round(any(-2, 2)))); phrase.push([at, n]); } }
    if (s === 0 || s === 8 || s === 14 && bar % 2) tone(tuneBus, t, [hz(R - 24 + ch[s === 14 ? 2 : 0] % 12)], s ? .26 : .42, .26, 'triangle', .01);
    if ([2, 6, 10, 14].includes(s)) pluck(t, R + ch[(s >> 2) % 3], .055, 'sine', .22);
    for (const [at, n] of phrase) if (at === s && (bar % 8 < 6 || heat > .4)) { const k = q.scale.length, m = R + 12 * Math.floor(n / k) + q.scale[n % k]; pluck(t, bar % 2 && at > 8 ? R + 12 + ch[1] % 12 : m, .11, q.lead, .4); }
    if (s % 2 === 0) hiss(tuneBus, t, [7500], .03, s % 4 ? .035 : .02, 'highpass');
    if (heat > .25 && (s === 4 || s === 12)) hiss(tuneBus, t, [1900], .07, .08, 'bandpass', 1.5);
    if (heat > .5 && (s === 0 || s === 6 || s === 8)) tone(tuneBus, t, [120, 45, .08], .14, .3);
    if (heat > .75 && s % 4 === 2) pluck(t, R + 24 + ch[(i >> 2) % 3], .035, 'square', .1);
  }
  const loud = () => tune && set.music && !away ? quiet ? .25 : .8 : 0;
  function level() { if (c) tuneBus.gain.setTargetAtTime(loud(), c.currentTime, .25); }
  function ahead() { if (!c || !tune || c.state !== 'running' || !loud()) { nextAt = 0; return; } const step = 60 / tune.bpm / 4; if (nextAt < c.currentTime) nextAt = c.currentTime + .06; while (nextAt < c.currentTime + .35) { sixteenth(tune, beat++, nextAt + (beat % 2 ? 0 : step * .12)); nextAt += step; } }
  function music(map) { const q = map ? TUNES[map] : null; if (q !== tune) { tune = q; beat = 0; } level(); clearInterval(timer); if (q) timer = setInterval(ahead, 120); }

  function wake() { if (!A) return; try { if (!c) build(new A()); if (c.state !== 'running') c.resume().then(level, () => {}); } catch (e) { /* no sound device: the game carries on silently */ } }
  for (const e of ['pointerup', 'keydown', 'touchend']) root.addEventListener && root.addEventListener(e, wake, { passive: true, capture: true });
  root.Sound = {
    play, music, wake, set, SOUNDS, TUNES, heat: k => { heat = k; },
    // quiet: softer music behind the pause menu. away: the page is hidden, so nothing plays
    quiet(on) { quiet = on; level(); },
    away(on) { away = on; level(); if (!on) wake(); },
    toggle(k) { set[k] = !set[k]; if (c) fxBus.gain.setTargetAtTime(set.sound ? 2.4 : 0, c.currentTime, .02); level(); try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* private window */ } return set[k]; },
    // for checks: render a sound or some seconds of a tune to samples
    async record(name, seconds, h) { const keep = [c, fxBus, tuneBus, noise, tune], off = new OfflineAudioContext(2, 44100 * seconds, 44100); build(off); if (TUNES[name]) { heat = h || 0; fxBus.gain.value = 0; tuneBus.gain.value = .8; const step = 60 / TUNES[name].bpm / 4; for (let i = 0; i * step < seconds - .5; i++) sixteenth(TUNES[name], i, i * step + .02); } else { fxBus.gain.value = 2.4; SOUNDS[name][1](fxBus, .01, h || 0); } const r = await off.startRendering(); [c, fxBus, tuneBus, noise, tune] = keep; return r; }
  };
})(window);
