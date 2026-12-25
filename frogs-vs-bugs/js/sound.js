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
    riff:   [.1, (o, t, k) => { const n = [40, 43, 45, 47][Math.floor(any(0, 4))]; for (const [d, v] of [[0, .13], [7, .1], [12, .08]]) tone(o, t, [hz(n + d), hz(n + d) * .99], k ? .7 : .2, v * (k ? 1.3 : .8), 'sawtooth', .006); hiss(o, t, [2600, 1200, .04], .05, .06, 'bandpass', 2); }],
    party:  [.3, (o, t) => { [[52, 0], [52, .16], [55, .32], [57, .48], [55, .72], [52, .88]].forEach(([n, d]) => { tone(o, t + d, [hz(n)], .15, .12, 'sawtooth', .006); tone(o, t + d, [hz(n + 7)], .15, .08, 'sawtooth', .006); }); for (let i = 0; i < 5; i++) { tone(o, t + i * .24, [150, 45, .1], .14, .34); hiss(o, t + i * .24 + .12, [6500], .05, .1, 'highpass'); } }],
    solo:   [.5, (o, t) => { [64, 67, 69, 71, 74, 76, 79, 76, 74, 71, 69, 71, 74, 76, 79, 83, 81, 79, 76, 79, 83, 86, 88].forEach((n, i) => { tone(o, t + i * .105, [hz(n) * .97, hz(n), .03], i === 22 ? .9 : .13, .09, 'sawtooth', .005); tone(o, t + i * .105, [hz(n - 12)], i === 22 ? .9 : .12, .05, 'square', .005); }); for (let i = 0; i < 10; i++) { tone(o, t + i * .26, [150, 45, .1], .14, .3); hiss(o, t + i * .26 + .13, [3200, 900, .06], .09, .14, 'bandpass', .8); } }],
    thunder: [.09, (o, t) => { hiss(o, t, [6000, 300, .2], .32, .26, 'lowpass'); tone(o, t, [120, 38, .3], .4, .3); }],
    guns:   [.07, (o, t) => { const p = any(.9, 1.12); hiss(o, t, [2300 * p, 500, .035], .04, .13, 'bandpass', 1.1); tone(o, t, [210 * p, 90, .03], .04, .1, 'square'); }],
    laser:  [.08, (o, t) => { const p = any(.9, 1.15); tone(o, t, [1500 * p, 420 * p, .07], .08, .06, 'sawtooth'); tone(o, t, [2300 * p, 900, .05], .06, .05); }],
    rockets: [.2, (o, t) => { hiss(o, t, [700, 2600, .22], .3, .2, 'bandpass', 1, .02); tone(o, t, [150, 70, .15], .2, .16); }],
    gust:   [.3, (o, t) => { hiss(o, t, [350, 1300, .3], .5, .17, 'bandpass', .8, .1); }],
    rain:   [.3, (o, t) => { hiss(o, t, [5200, 1800, .7], .9, .13, 'bandpass', .7); tone(o, t, [90, 60, .4], .6, .2); for (let i = 0; i < 9; i++) tone(o, t + .1 + i * .07, [any(700, 1500), 380, .03], .04, .06); }],
    giant:  [.3, (o, t) => { tone(o, t, [140, 520, .5], .6, .2); hiss(o, t, [500, 3000, .5], .6, .1, 'bandpass', 1.2); for (let i = 0; i < 6; i++) tone(o, t + .12 + i * .07, [500 + i * 140, 760 + i * 160, .05], .07, .08); }],
    coin:   [.04, (o, t) => { const p = any(.97, 1.05); tone(o, t, [hz(88) * p], .07, .1, 'square'); tone(o, t + .06, [hz(95) * p], .2, .1, 'square'); hiss(o, t, [6000], .03, .05, 'bandpass', 3); }],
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
