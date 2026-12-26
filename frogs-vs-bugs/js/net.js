/* Online 1v1. The two browsers talk straight to each other (WebRTC); PeerJS's free public server only introduces them,
   using the short game code. Both run the same match in js/sim.js and swap nothing but their moves:
   a move is booked a few steps ahead, and nobody runs a step before knowing the other side's moves for it.
   If a connection drops, the player who joined dials again and both resend what the other missed.
   Net.host / Net.join / Net.quick / Net.leave run the connection, the `on` functions tell game.js what happened. */
(function () {
  'use strict';
  const S = window.Sim, VERSION = 22, STEP = S.DT * 1000, NAME = 'inkfist-frogs-vs-bugs-', LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', CODE = 5;
  const GONE = 30000, QUIET = 4000, CHECK = 60;     // ms without a word before giving up, and before dialling again; steps between checks
  let peer = null, conn = null, role = null, code = '', on = {}, met = null, timer = 0, dialled = 0, heard = 0, shown = false, secret = '';
  let m = null;                                     // the match: see begin()
  let wants = [false, false], rounds = 0, lag = 80;
  const now = () => performance.now(), fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(CODE)), b => LETTERS[b % 20]).join('');
  const clean = t => String(t || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, CODE), tidyName = t => String(t || '').replace(/[^\p{L}\p{N} _.!-]/gu, '').trim().slice(0, 12) || 'Friend';
  const heroIn = h => typeof h === 'string' && Object.prototype.hasOwnProperty.call(S.HEROES, h) ? h : Object.keys(S.HEROES)[0];
  const say = o => { try { if (conn && conn.open) { conn.send(JSON.stringify(o)); return true; } } catch (e) { /* the next beat dials again */ } return false; };

  function open(id) {
    // a test can point this at its own introduction server
    peer = id ? new window.Peer(id, window.FROGS_SERVER) : new window.Peer(window.FROGS_SERVER); const mine = peer;
    peer.on('error', e => { if (peer === mine) trouble(e.type); });
    peer.on('disconnected', () => { if (peer === mine && !mine.destroyed) setTimeout(() => { if (peer === mine && !mine.destroyed && mine.disconnected) try { mine.reconnect(); } catch (e) { /* tried again below */ } }, 1500); });
    clearInterval(timer); timer = setInterval(beat, 250); heard = now();
  }
  const WHY = { 'peer-unavailable': 'No game with that code. Check it with your friend.', 'browser-incompatible': 'This browser can\'t play online. Try Chrome or Safari.' };
  function trouble(type) {
    if (room && !met && role === 'guest' && type === 'peer-unavailable') { const p = peer; setTimeout(() => { if (peer === p && !met) dial(); }, 350); return; }   // the other one is still opening the game
    if (met || shown) return;                       // playing, or waiting with the code shared: 'disconnected' above gets back online
    if (type === 'unavailable-id' && role === 'host') { peer.destroy(); start(); return; }
    fail(WHY[type] || 'Could not reach the online service. Check your internet and try again.');
  }
  function fail(text) { const f = on.fail; close(); if (f) f(text); }
  function start(given) { code = given || fresh(); shown = false; open(NAME + code); const mine = peer; peer.on('open', () => { if (peer === mine && !met) { shown = true; on.code(code); } }); peer.on('connection', c => { if (peer === mine) answer(c); }); }

  function answer(c) {                              // host: someone used the code
    c.on('open', () => {
      const back = met && c.metadata && c.metadata.secret === secret;
      if (met && !back) { c.send(JSON.stringify({ k: 'full' })); setTimeout(() => c.close(), 1000); return; }
      take(c);
    });
  }
  function dial() {                                 // guest: call the host, also to come back after a drop
    dialled = now(); if (peer.disconnected) { try { peer.reconnect(); } catch (e) { return; } }
    const c = peer.connect(NAME + code, { reliable: true, serialization: 'raw', metadata: { secret } }); if (c) c.on('open', () => { if (role === 'guest') take(c); });
  }
  function take(c) {
    const old = conn; conn = c; heard = now(); if (old && old !== c) try { old.close(); } catch (e) { /* gone already */ }
    c.on('data', t => { if (conn !== c) return; heard = now(); let o; try { o = JSON.parse(t); } catch (e) { return; } if (o && typeof o === 'object') hear(o); });
    c.on('close', () => { if (conn === c) heard = Math.min(heard, now() - QUIET); });
    say({ k: 'hi', v: VERSION, name: on.name, hero: on.hero(), team: on.team(), look: on.look ? on.look() : null, secret, got: m ? m.theirs : 0, g: rounds });
  }

  function hear(o) {
    if (o.k === 'full') return fail('That game already has two players.');
    if (o.k === 'hi') {
      if (o.v !== VERSION) return fail('You and your friend have different versions of the game. Both refresh the page and try again.');
      if (role === 'guest' && !met) secret = String(o.secret || '');
      const again = met; met = { name: tidyName(o.name), hero: heroIn(o.hero), team: S.teamIn(o.team), look: o.look };
      if (!again) { on.met(met.name); if (role === 'host') begin(on.map()); }
      else if (role === 'host' && o.g !== rounds) { say({ k: 'start', g: rounds, map: m.map, heroes: m.heroes, teams: m.teams }); resend(0); }      // it missed the start
      if (m && again && o.g === rounds) { resend(o.got | 0); if (wants[0]) say({ k: 'again' }); }
      return;
    }
    if (!met) return;
    if (o.k === 'ping') { say({ k: 'pong', t: o.t }); return; }
    if (o.k === 'pong') { const r = now() - o.t; if (r >= 0 && r < 5000) lag += (r - lag) * .2; return; }
    if (o.k === 'bye') { const f = on.left; close(); f('left'); return; }
    if (o.k === 'say') { if (Number.isInteger(o.i)) on.say(o.i); return; }
    if (o.k === 'again') { wants[1] = true; if (!rematch()) on.again(); return; }
    if (o.k === 'start' && role === 'guest') { if (S.MAPS[o.map] && o.g > rounds) begin(o.map, o.g, Array.isArray(o.heroes) ? [heroIn(o.heroes[0]), heroIn(o.heroes[1])] : null, Array.isArray(o.teams) ? [S.teamIn(o.teams[0]), S.teamIn(o.teams[1])] : null); return; }
    if (!m || o.g !== rounds) return;
    if (o.k === 'need') { resend(o.got | 0); return; }
    if (o.k === 'go') {
      if (o.from > m.theirs) { need(); return; }       // something before this never came: ask for it, or its moves would be skipped
      if (Array.isArray(o.c)) for (const q of o.c) if (Array.isArray(q) && Number.isInteger(q[0]) && q[0] >= m.theirs) book(m.b, q[0], q[1]);
      if (Number.isInteger(o.to) && o.to > m.theirs) m.theirs = o.to;
      if (Number.isInteger(o.n)) { m.at = Math.max(m.at, o.n); m.when = now(); }
      if (o.h && role === 'host' && o.h[2] === m.fixes) { m.check.theirs.set(o.h[0], o.h[1]); compare(o.h[0]); }
    } else if (o.k === 'fix' && role === 'guest') {
      m.parts = o.i ? m.parts + o.s : o.s; if (o.i < o.of - 1) return;
      let g; try { g = S.load(m.parts); } catch (e) { return; } m.parts = ''; m.n = o.n; m.fixes = o.f; m.check.mine.clear(); on.fix(g);
    }
  }

  // ---------- the match ----------
  const book = (log, n, c) => { if (!log.has(n)) log.set(n, []); log.get(n).push(c); };
  /* n: the step about to run. mine/theirs: moves are known for every step before these.
     a, b: my moves and the other player's, by step. at, when: how far the other side was, and when it said so. */
  function begin(map, g, heroes, teams) {
    heroes = heroes || [on.hero(), met.hero]; teams = teams || [S.teamIn(on.team()), met.team];   // by seat; the host decides both
    rounds = g || rounds + 1; wants = [false, false];
    m = { map, heroes, teams, n: 0, mine: 0, theirs: 0, told: 0, asked: 0, a: new Map(), b: new Map(), unsent: [], at: 0, when: now(), fixes: 0, parts: '', check: { mine: new Map(), theirs: new Map() }, tell: null, over: false };
    if (role === 'host') say({ k: 'start', g: rounds, map, heroes, teams });
    on.start(map, heroes, teams); flush();
  }
  const delay = () => Math.max(3, Math.min(15, Math.ceil((lag / 2 + 45) / STEP) + 1));
  function flush() {
    if (!m) return; const to = Math.max(m.mine, m.n + delay()); if (to === m.mine && !m.unsent.length && !m.tell) return;
    const from = m.told; m.mine = m.told = to; if (say({ k: 'go', g: rounds, from, to, n: m.n, c: m.unsent, h: m.tell })) m.tell = null; m.unsent = [];   // anything lost is resent after 'hi'
  }
  function resend(from) { const c = []; for (const [n, q] of m.a) if (n >= from) for (const x of q) c.push([n, x]); m.unsent = []; m.told = m.mine; say({ k: 'go', g: rounds, from, to: m.mine, n: m.n, c }); }
  function need() { if (now() - m.asked < 400) return; m.asked = now(); say({ k: 'need', g: rounds, got: m.theirs }); }
  function compare(n) {
    const a = m.check.mine.get(n), b = m.check.theirs.get(n); if (a === undefined || b === undefined) return; m.check.mine.delete(n); m.check.theirs.delete(n);
    if (a !== b) m.repair = true;
  }
  const Match = {
    get on() { return !!m; }, get rival() { return met ? met.name : ''; }, get rivalHero() { return met ? met.hero : ''; }, get rivalLook() { return met ? met.look : null; }, get quickly() { return !!room; }, get seat() { return role === 'host' ? 0 : 1; }, get fixes() { return m ? m.fixes : 0; }, get lag() { return lag; }, get step() { return m ? m.n : 0; },
    order(g, c) { if (!m || m.over || !S.allowed(g, Match.seat, c)) return false; book(m.a, m.mine, c); m.unsent.push([m.mine, c]); m.mine++; const from = m.told; m.told = m.mine; say({ k: 'go', g: rounds, from, to: m.mine, n: m.n, c: m.unsent }); m.unsent = []; return true; },
    ready: () => m.n < m.theirs,
    /* Runs one step with both players' moves in it, always seat 0's first. */
    run(g) {
      const me = Match.seat; let mine = false;
      m.mine = Math.max(m.mine, m.n + 1);
      for (const s of [0, 1]) for (const c of (s === me ? m.a : m.b).get(m.n) || []) { S.command(g, s, c); if (s === me) mine = true; }
      try { S.step(g); } catch (e) { on.slip(e); } m.n++;   // the same step would fail again and again: go on, and let the check below put both level
      if (m.n % CHECK === 0) { const h = S.check(g); if (role === 'guest') m.tell = [m.n, h, m.fixes]; else { m.check.mine.set(m.n, h); compare(m.n); } }
      if (m.repair) { m.repair = false; m.fixes++; m.check.mine.clear(); m.check.theirs.clear(); const s = S.save(g), of = Math.ceil(s.length / 12000); for (let i = 0; i < of; i++) say({ k: 'fix', g: rounds, f: m.fixes, n: m.n, i, of, s: s.slice(i * 12000, (i + 1) * 12000) }); }
      return mine;
    },
    flush,
    // how fast to run so both sides stay level: gently faster or slower, or a quick catch-up after being away
    rate() { const est = m.at + Math.min(GONE, now() - m.when + lag / 2) / STEP, gap = Math.min(est, m.theirs) - m.n; return gap > 20 ? 8 : 1 + Math.max(-.12, Math.min(.12, (est - m.n) * .03)); },
    silent: () => now() - heard,
    done() { if (m) m.over = true; },
    say(i) { say({ k: 'say', i }); },
    again() { wants[0] = true; say({ k: 'again' }); rematch(); }
  };
  function rematch() { if (!wants[0] || !wants[1]) return false; if (role === 'host') begin(on.map()); return true; }

  function beat() {
    if (!peer) return;
    if (!met && room) { if (now() - heard > 14000) fail('Could not connect to that player.'); return; }
    if (!met) { if (role === 'guest' && now() - heard > 20000) fail('Could not connect to your friend. Some networks block it: try other wifi or mobile data.'); return; }
    say({ k: 'ping', t: now() }); flush(); if (m && !m.over && m.n >= m.theirs && now() - m.when > 1000) need(); const quiet = now() - heard;
    if (quiet > GONE) { const f = on.left; close(); f('lost'); return; }
    if (quiet > QUIET && role === 'guest' && now() - dialled > QUIET) dial();
  }
  /* Quick match, with no server of our own: there is one well-known address to wait at. Whoever comes first takes it and waits. The
     next one finds it taken, so somebody is there: they call, and get the code of a fresh private game that both then open. If the
     one there does not answer (their computer went to sleep, say), wait at the next address, and look at the first again soon. */
  const PLACES = 4, place = i => NAME + 'quick' + VERSION + '-' + i;
  let hunt = null, room = null;                                        // room: this private game came from a quick match
  function quick(hooks) { close(); const h = hunt = { hooks, tries: 0, t: 0, peer: null, over: false }; wait(h, 0); }
  function endHunt() { const h = hunt; hunt = null; if (!h) return; h.over = true; clearTimeout(h.t); drop(h.peer, 600); }
  const drop = (p, ms) => { if (p) setTimeout(() => { try { p.destroy(); } catch (e) { /* closed already */ } }, ms || 0); };
  const later = (h, ms, i) => { clearTimeout(h.t); drop(h.peer); h.peer = null; h.t = setTimeout(() => { if (!h.over) wait(h, i % PLACES); }, ms); };
  function wait(h, i) {
    const p = h.peer = new window.Peer(place(i), window.FROGS_SERVER); let taken = false; const on = f => (...q) => { if (!h.over && h.peer === p) f(...q); };
    p.on('open', on(() => { clearTimeout(h.t); if (i) h.t = setTimeout(on(() => later(h, 0, 0)), 5000 + Math.random() * 3000); }));
    p.on('connection', c => c.on('open', () => { try { if (h.over || taken || h.peer !== p) { c.send(JSON.stringify({ k: 'full' })); return; } taken = true; const code = fresh(); c.send(JSON.stringify({ k: 'room', code })); enter(h, code, 'host'); } catch (e) { taken = false; } }));
    p.on('error', on(e => { if (e.type === 'unavailable-id') { drop(p); call(h, i); } else lost(h, e.type); }));
    p.on('disconnected', on(() => { h.t = setTimeout(on(() => { if (!p.destroyed && p.disconnected) try { p.reconnect(); } catch (e) { /* tried again next time */ } }), 1500); }));
  }
  function call(h, i) {
    const p = h.peer = new window.Peer(window.FROGS_SERVER), on = f => (...q) => { if (!h.over && h.peer === p) f(...q); };
    p.on('open', on(() => {
      const c = p.connect(place(i), { reliable: true, serialization: 'raw' }); h.t = setTimeout(on(() => later(h, 0, i + 1)), 4500); if (!c) return;
      c.on('data', on(t => { let o; try { o = JSON.parse(t); } catch (e) { return; } if (o && o.k === 'room' && clean(o.code).length === CODE) enter(h, clean(o.code), 'guest'); else later(h, 300 + Math.random() * 900, 0); }));
    }));
    p.on('error', on(e => { if (e.type === 'peer-unavailable') later(h, Math.random() * 500, 0); else lost(h, e.type); }));
  }
  function lost(h, type) { if (type === 'webrtc') return; const f = h.hooks.fail; endHunt(); f(WHY[type] || 'Could not reach the online service. Check your internet and try again.'); }
  function enter(h, code2, as) {
    const { hooks } = h, tries = h.tries; endHunt(); close(); room = { hooks }; role = as;
    on = Object.assign({}, hooks, { code() {}, fail(t) { if (tries > 3) { hooks.fail(t); return; } quick(hooks); if (hunt) hunt.tries = tries + 1; } });
    if (as === 'host') { secret = fresh() + fresh() + fresh(); start(code2); } else { code = code2; secret = ''; open(); const mine = peer; peer.on('open', () => { if (peer === mine && !met) dial(); }); }
  }
  function close() { endHunt(); room = null; if (conn) say({ k: 'bye' }); const p = peer, c = conn; peer = conn = role = met = m = null; clearInterval(timer); rounds = 0; lag = 80; shown = false; if (p) setTimeout(() => { try { if (c) c.close(); p.destroy(); } catch (e) { /* closed already */ } }, 300); }
  addEventListener('pagehide', () => { if (conn) say({ k: 'bye' }); });

  window.Net = Object.assign(Match, {
    CODE, clean, tidyName, leave: close, get able() { return !!(window.Peer && window.RTCPeerConnection); },
    /* `hooks`: name, map() -> map number, code(text), met(name), hero(), team(), start(map, heroes, teams), say(i), again(), fix(match), left('left' | 'lost'), fail(text) */
    quick, host(hooks) { close(); on = hooks; role = 'host'; secret = fresh() + fresh() + fresh(); start(); },
    join(text, hooks) { close(); on = hooks; role = 'guest'; code = clean(text); secret = ''; open(); const mine = peer; peer.on('open', () => { if (peer === mine && !met) dial(); }); }
  });
})();
