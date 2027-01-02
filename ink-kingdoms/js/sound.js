/* Plays the sounds and the music: how far away something is, from which side it comes, what may play at the same time, and when the music changes.
   tones.js and music.js work everything out in a worker, so the game never waits. Only for show: nothing here touches the match. */
window.Sound = (function () {
  'use strict';
  // name: [loudness, how far it carries, seconds before the same may start again, how many at once]
  const INFO = {
    musket: [.5, 26, .035, 7], rifle: [.5, 28, .035, 7], auto: [.4, 26, .045, 6], pistol: [.4, 18, .05, 4], bow: [.4, 11, .035, 5], thunk: [.25, 9, .05, 4], cannon: [.85, 46, .06, 4], shell: [.8, 44, .06, 4], sling: [.6, 22, .1, 3], rocket: [.55, 30, .05, 4], missile: [.8, 60, .2, 2], flame: [.45, 14, .08, 3],
    boom: [.8, 44, .06, 5], bigboom: [1, 80, .1, 3], pop: [.5, 32, .05, 5], sword: [.42, 13, .045, 5], blade: [.45, 13, .05, 4], spear: [.42, 11, .045, 4], hit: [.45, 11, .04, 5], clang: [.42, 13, .05, 4], ram: [.9, 30, .1, 3], body: [.4, 12, .06, 4],
    roar: [.8, 34, 3, 2], dragon: [.85, 36, 3, 2], howl: [.5, 36, 4, 2], eagle: [.35, 36, 2.5, 2], step: [.16, 9, .05, 3], squelch: [.2, 9, .07, 3], jets: [.9, 80, .5, 2], planes: [.8, 70, .5, 2], whistle: [.22, 40, .3, 2],
    hammer: [.3, 10, .07, 4], anvil: [.16, 8, .12, 2], pick: [.16, 9, .12, 2], place: [.5, 18, .08, 3], done: [.42, 20, .12, 2], rubble: [.7, 30, .09, 4], collapse: [1, 120, 2, 1], splash: [.3, 12, .1, 2], bird: [.1, 99, 1, 2], thunder: [.8, 70, .4, 2],
    tap: [.22, 0, .04, 2], pickup: [.3, 0, .06, 2], go: [.5, 0, .09, 2], charge: [.6, 0, .09, 2], no: [.35, 0, .15, 1], coin: [.16, 9, .09, 3], ready: [.3, 30, .15, 2], alarm: [.45, 0, 3, 1]
  };
  const BEDS = { air: .6, brook: .3, fire: .5, hoofs: .6, march: .42, engine: .28, rotor: .26, storm: .8, rain: .5, pour: .7 }, VOICES = 30, { min, max, hypot, exp, sqrt } = Math, rnd = (a, b) => a + Math.random() * (b - a);
  const KEY = 'ink-kingdoms-sound', set = { sounds: .8, music: .6, off: false }; try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) { for (const k of ['sounds', 'music']) if (o[k] >= 0 && o[k] <= 1) set[k] = o[k]; set.off = o.off === true; } } catch (e) { /* private window */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* private window */ } };

  // ---------- the worker: one job at a time, the most urgent first ----------
  const raw = new Map(), ready = new Map(), jobs = [], asked = new Set(); let worker = null, doing = null, RATE = 32000;
  function begin() {
    if (worker !== null || !window.Tones || !window.Tunes) return; worker = false;
    try {
      const src = `self.window = self; const T = (${window.Tones})(), M = (${window.Tunes})(T); postMessage({ hello: T.RATE, many: T.MANY }); onmessage = e => { const [key, a, b, c] = e.data; try { const s = a === 'tone' ? [T.make(b, c)] : M.render(a, b, c); if (a !== 'tone') M.forget(); postMessage({ key, s }, s.map(x => x.buffer)); } catch (x) { postMessage({ key, bad: String(x) }); } };`;
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); worker = new Worker(url); worker.onerror = () => { worker = false; };
      worker.onmessage = e => { const d = e.data; if (d.hello) { RATE = d.hello; many = d.many; for (const k of Object.keys(INFO)) for (let i = 0; i < (many[k] || 1); i++) ask(k + i, ['tone', k, i], INFO[k][1] ? 2 : 1); for (const k of Object.keys(BEDS)) ask(k + 0, ['tone', k, 0], 3); return; } doing = null; if (d.bad) info.errors.push(d.key + ': ' + d.bad); else if (asked.has(d.key)) raw.set(d.key, d.s); next(); };
    } catch (e) { worker = false; }
  }
  let many = {}; const next = () => { if (doing || !worker || !jobs.length) return; jobs.sort((a, b) => a.u - b.u); doing = jobs.shift(); worker.postMessage([doing.key, ...doing.what]); };
  function ask(key, what, urgent) { if (asked.has(key)) return; asked.add(key); jobs.push({ key, what, u: urgent }); next(); }
  const drop = key => { asked.delete(key); raw.delete(key); ready.delete(key); const i = jobs.findIndex(j => j.key === key); if (i >= 0) jobs.splice(i, 1); };
  function sound(key) { let b = ready.get(key); if (b || !ctx) return b; const s = raw.get(key); if (!s) return; b = ctx.createBuffer(s.length, s[0].length, RATE); s.forEach((x, i) => b.getChannelData(i).set(x)); raw.delete(key); ready.set(key, b); return b; }

  // ---------- switched on by the first tap or key, as browsers want it ----------
  let ctx = null, out = null, fxOut = null, musicOut = null; const info = { played: {}, errors: [], skipped: 0 };
  function wake() {
    begin(); if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ctx = new C({ latencyHint: 'interactive' }); } catch (e) { return; }
      const squeeze = ctx.createDynamicsCompressor(); squeeze.threshold.value = -24; squeeze.knee.value = 14; squeeze.ratio.value = 6; squeeze.attack.value = .004; squeeze.release.value = .2; out = ctx.createWaveShaper(); const C2 = new Float32Array(2049), tame = ctx.createGain(); for (let i = 0; i < 2049; i++) { const x = i / 512 - 2, a = Math.abs(x); C2[i] = (x < 0 ? -1 : 1) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)); } out.curve = C2; const half = ctx.createGain(); half.gain.value = .62;      // the last step: peaks are rounded off, never cut
      fxOut = ctx.createGain(); musicOut = ctx.createGain(); fxOut.connect(squeeze); squeeze.connect(tame); tame.gain.value = .5; tame.connect(half); musicOut.connect(half); half.connect(out); out.connect(ctx.destination); levels(true); }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  }
  for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); });
  const levels = now => { if (!ctx) return; for (const [g, v] of [[fxOut, set.sounds], [musicOut, set.music]]) g.gain.setTargetAtTime(set.off ? 0 : v * v * 1.5, ctx.currentTime, now ? .001 : .04); };
  /* a slider moves: kind is 'sounds' or 'music' */
  function volume(kind, v) { set[kind] = max(0, min(1, v)); set.off = false; levels(); save(); for (const f of watchers) f(); }
  const watchers = [], mute = () => { set.off = !set.off; levels(); save(); for (const f of watchers) f(); return set.off; };

  // ---------- sounds in the world ----------
  const ear = { x: 0, z: 0, rx: 1, rz: 0, up: 0 }, voices = [], lastAt = {}, lastN = {}; let live = false;
  /* x, z: where the player is, rx, rz: what is to the right of the picture, up: how high the camera is */
  const listen = (x, z, rx, rz, up) => { ear.x = x; ear.z = z; const l = hypot(rx, rz) || 1; ear.rx = rx / l; ear.rz = rz / l; ear.up = up || 0; };
  const reach = (x, z, far) => { const d = sqrt((x - ear.x) ** 2 + (z - ear.z) ** 2 + ear.up * ear.up * .2), k = d / far; return [1 / (1 + k * k * 1.5), d]; };
  function play(name, gain, pan, dull, o = {}) {
    const [, , gap, most] = INFO[name] || [0, 0, .3, 2]; if (!ctx || ctx.state !== 'running' || set.off || !set.sounds || gain < .008) return; const now = ctx.currentTime, at = now + (o.wait || 0); if (at - (lastAt[name] === undefined ? -9 : lastAt[name]) < gap && at >= lastAt[name]) { info.skipped++; return; }
    const of = many[name] || 1; let n = Math.floor(Math.random() * of); if (of > 1 && n === lastN[name]) n = (n + 1) % of; const buf = sound(o.key || name + n) || sound(name + 0); if (!buf) return;
    const same = voices.filter(v => v.name === name); let quiet = null; if (same.length >= most) quiet = same.reduce((a, b) => a.gain < b.gain ? a : b); else if (voices.length >= VOICES) quiet = voices.reduce((a, b) => a.gain < b.gain ? a : b); if (quiet) { if (quiet.gain > gain * 1.3) { info.skipped++; return; } stop(quiet, .03); }
    lastAt[name] = at; lastN[name] = n; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = o.rate || (o.key ? 1 : rnd(.95, 1.06)); g.gain.value = gain; let end = g; s.connect(g);
    if (dull < 11000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = dull; f.Q.value = .3; end.connect(f); end = f; } if (ctx.createStereoPanner && Math.abs(pan) > .03) { const p = ctx.createStereoPanner(); p.pan.value = max(-.85, min(.85, pan)); end.connect(p); end = p; } end.connect(fxOut);
    const v = { name, gain, s, g }; voices.push(v); s.onended = () => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); g.disconnect(); }; s.start(at, o.skip || 0); info.played[name] = (info.played[name] || 0) + 1;
  }
  function stop(v, fade) { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); const t = ctx.currentTime; v.g.gain.setTargetAtTime(0, t, fade / 3); try { v.s.stop(t + fade * 2); } catch (e) { /* not started */ } }
  /* something happens at a place. o: { wait: seconds from now, rate: higher or lower, skip: start this far into it, key: one of the calls of a country, far } */
  function at(name, x, z, loud = 1, o) { if (!live) return; const I = INFO[name] || [.8, o && o.far || 40], [g, d] = reach(x, z, I[1] || 20); play(name, I[0] * loud * g, d > .5 ? ((x - ear.x) * ear.rx + (z - ear.z) * ear.rz) / (d + 7) : 0, 15000 * exp(-d / 75) + 500, o); }
  /* something that is not at a place: buttons and news */
  /* thunder: near 0 to 1, comes `wait` seconds after its flash, x and z: from where */
  const sky = (name, near, wait, x, z) => { if (live) play(name, .35 + near * .75, (x * ear.rx + z * ear.rz) * .6, 500 + near * near * 9000, { wait, rate: .7 + near * .25 }); };
  /* rain, wind and gloom, 0 to 1 */
  let wind = 0, rainy = 0; const weather = (rain, gust) => { rainy = rain; wind = gust; };
  const ui = (name, loud = 1, o) => play(name, INFO[name][0] * loud, 0, 20000, o);

  // ---------- sounds that go on: hooves, marching, engines, weather. Every picture says again how loud each should be ----------
  const want = {}, beds = {}; for (const k of Object.keys(BEDS)) want[k] = [0, 0];
  const bed = (name, x, z, loud, far) => { const [g, d] = reach(x, z, far), w = want[name], a = loud * g; w[0] += a * a; w[1] += a * a * ((x - ear.x) * ear.rx + (z - ear.z) * ear.rz) / (d + 7); };
  let bedT = 0; function tickBeds(dt) {
    bedT += dt; if (bedT < .09) { for (const k in want) want[k][0] = want[k][1] = 0; return; } dt = bedT; bedT = 0;
    for (const k of Object.keys(BEDS)) {
      const w = want[k], e = w[0], g = min(1, sqrt(e)) * BEDS[k], pan = e > 1e-6 ? max(-.8, min(.8, w[1] / e)) : 0; w[0] = w[1] = 0; let b = beds[k];
      if (!b) { if (g < .012) continue; const buf = sound(k + 0); if (!buf) continue; b = beds[k] = { s: ctx.createBufferSource(), g: ctx.createGain(), p: ctx.createStereoPanner ? ctx.createStereoPanner() : null, off: 0 }; b.s.buffer = buf; b.s.loop = true; b.g.gain.value = 0; b.s.connect(b.g); if (b.p) { b.g.connect(b.p); b.p.connect(fxOut); } else b.g.connect(fxOut); b.s.start(0, Math.random() * buf.duration); info.played[k] = (info.played[k] || 0) + 1; }
      b.g.gain.setTargetAtTime(g, ctx.currentTime, .18); if (b.p) b.p.pan.setTargetAtTime(pan, ctx.currentTime, .2); b.off = g < .012 ? b.off + dt : 0; if (b.off > 1.5) { b.s.stop(); b.g.disconnect(); delete beds[k]; }
    }
  }

  // ---------- music ----------
  /* calm music plays through, then rests a while; when my troops fight, the battle piece takes over until it has been quiet for some seconds */
  let scene = null, heat = 0, lastBlow = -99, battle = false, rest = 0, calm = null, war = null, call = null, held = new Set();
  const key = (n, what, age) => n + '-' + what + (age || 0);
  function need(list) { const keys = new Set(list.map(l => key(...l))); for (const k of held) if (!keys.has(k)) drop(k); held = keys; for (const [n, what, age, u] of list) ask(key(n, what, age), [n, what, age || 0], u); }
  function tune(k, loop, gain, fade) { const buf = sound(k); if (!buf) return null; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = loop; g.gain.value = 0; g.gain.setTargetAtTime(gain, ctx.currentTime, fade / 3); s.connect(g); g.connect(musicOut); s.start(); info.played[k] = (info.played[k] || 0) + 1; const q = { k, s, g, over: false, end: ctx.currentTime + buf.duration }; s.onended = () => { q.over = true; g.disconnect(); }; return q; }
  const fade = (q, to, sec) => { if (q && !q.over) q.g.gain.setTargetAtTime(to, ctx.currentTime, sec / 3); }, finish = (q, sec) => { if (!q || q.over) return; fade(q, 0, sec); try { q.s.stop(ctx.currentTime + sec * 1.6); } catch (e) { /* over */ } };
  /* what is going on: { nation, age, rival: the other country }, or { nation, menu: true } */
  function setScene(o) {
    const was = scene; scene = o; live = !o.menu; if (!live) for (const v of voices.slice()) if (ctx && INFO[v.name] && INFO[v.name][1]) stop(v, .2);
    need(o.menu ? [[o.nation, 'calm', 0, 4]] : [[o.nation, 'battle', o.age, 4], [o.nation, 'calm', o.age, 5], ...[o.nation, o.rival].filter(n => n === 'mongolia' || n === 'england').map(n => [n, 'power', 0, 7]), ...['take', 'age', 'win', 'lost'].map(w => [o.nation, w, 0, 6])]);
    if (ctx && (!was || was.nation !== o.nation || was.age !== o.age || !was.menu !== !o.menu)) { finish(calm, 1.6); finish(war, 1.6); calm = war = null; battle = false; if (!was || was.menu || o.menu) { finish(call, .8); call = null; heat = 0; lastBlow = -99; } rest = ctx.currentTime + (o.menu ? .4 : was && !was.menu ? 1 : 2.5); }
  }
  /* a short piece: 'take', 'age', 'win' or 'lost' */
  function fanfare(what) { if (!ctx || !scene || ctx.state !== 'running') return; const last = what === 'win' || what === 'lost'; if (call && !call.over && !last && call.k.includes('age')) return; finish(call, .3); call = tune(key(scene.nation, what), false, what === 'take' ? .7 : 1, .02); if (last) { finish(calm, 1); finish(war, 1.2); calm = war = null; scene = Object.assign({}, scene, { over: true }); } }
  const fight = () => { heat = min(20, heat + 1); if (ctx) lastBlow = ctx.currentTime; };
  function tick(dt) {
    if (!ctx || ctx.state !== 'running') return; const now = ctx.currentTime; if (live) { bed('air', ear.x, ear.z, .5 + wind * .5, 99); if (rainy > .01) { bed('rain', ear.x, ear.z, Math.min(1, rainy * 1.6) * (1 - rainy * .35), 99); bed('pour', ear.x, ear.z, Math.max(0, rainy - .3) * 1.4, 99); } } tickBeds(dt); if (live && now > bird) { bird = now + rnd(4, 13); if (!battle && !rainy) play('bird', INFO.bird[0] * rnd(.4, 1), rnd(-.8, .8), 9000); }
    if (!scene || scene.over) return; heat *= exp(-dt / 3); const busy = call && !call.over && now < call.end - 2.5, n = scene.nation, a = scene.age || 0, duck = busy ? .3 : 1;
    if (!battle && heat > 3.5 && !scene.menu && ready2(key(n, 'battle', a))) { battle = true; finish(war, .5); war = tune(key(n, 'battle', a), true, duck, .9); ducked = busy; fade(calm, 0, 1.2); } else if (battle && now - lastBlow > 9) { battle = false; finish(war, 5); war = null; if (calm && !calm.over && now < calm.end - 15) fade(calm, duck, 7); else { finish(calm, .1); calm = null; rest = now + 9; } }
    if (battle) { if (busy !== ducked) fade(war, duck, .6); ducked = busy; return; } if (calm && calm.over) { calm = null; rest = now + (scene.menu ? 9 : rnd(18, 30)); } if (calm) { if (busy !== ducked) fade(calm, duck, busy ? .6 : 2.5); } else if (now > rest && !busy) calm = tune(key(n, 'calm', scene.menu ? 0 : a), false, 1, .6); ducked = busy;
  }
  let bird = 6, ducked = false; const ready2 = k => ready.has(k) || raw.has(k);

  // ---------- the two sliders, in the menu and in a match ----------
  const ICON = '<svg viewBox="0 0 20 16" width="18" height="14" aria-hidden="true"><path d="M1 5h4l5-4v14l-5-4H1z" fill="currentColor"/><path class="on" d="M13 4.5q2.6 3.5 0 7M15.6 2.4q4.6 5.6 0 11.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path class="off" d="M13 5l5.5 6M18.5 5L13 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  function sliders(el) { const row = (kind, name) => { const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'); s.textContent = name; i.type = 'range'; i.min = 0; i.max = 100; i.oninput = () => volume(kind, i.value / 100); i.onchange = () => { if (kind === 'sounds') ui('go'); i.blur(); }; l.append(s, i); el.append(l); const show = () => { i.value = set.off ? 0 : set[kind] * 100; }; watchers.push(show); show(); }; row('sounds', 'Sounds'); row('music', 'Music'); }
  function button(b) { b.innerHTML = ICON; const show = () => { b.classList.toggle('muted', set.off || !(set.sounds + set.music)); }; watchers.push(show); show(); }
  addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled) ui('tap'); }, { passive: true });
  /* ready early: the worker starts as soon as the page has drawn something */
  if (window.requestIdleCallback) requestIdleCallback(begin, { timeout: 3000 }); else setTimeout(begin, 1200);
  return { at, ui, bed, sky, weather, listen, tick, scene: setScene, fanfare, fight, mute, volume, sliders, button, set, INFO, get state() { return { on: !!ctx && ctx.state, voices: voices.length, beds: Object.keys(beds), battle, calm: calm && calm.k, war: war && war.k, call: call && !call.over && call.k, heat, made: raw.size + ready.size, waiting: jobs.length + (doing ? 1 : 0), ...info }; }, get ctx() { return ctx; }, get out() { return out; } };
})();
