/* Online 1v1, taken over from Frogs vs Bugs and made smaller. The two browsers talk straight to each other (WebRTC); PeerJS's
   free public server only introduces them, using the short game code. Both run the same match in sim.js and swap only their moves:
   a move is booked a few steps ahead, and nobody runs a step before knowing the other side's moves for it.
   The running characters go over the same line as `pose` messages, outside the match, so they can never hold it up or change it.
   If a connection drops, the player who joined dials again and both resend what the other missed. */
(function () {
  'use strict';
  const S = window.Sim, VERSION = 11, STEP = S.DT * 1000, NAME = 'inkfist-ink-kingdoms-', LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', CODE = 5;   // raise VERSION whenever sim.js or nations.js change
  const GONE = 180000, QUIET = 4000, CHECK = 60;       // ms without a word before giving up, and before dialling again; steps between checks
  let peer = null, conn = null, role = null, code = '', on = {}, met = null, timer = 0, dialled = 0, heard = 0, shown = false, secret = '';
  let m = null, wants = [false, false], rounds = 0, lag = 80;
  const now = () => performance.now(), fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(CODE)), b => LETTERS[b % 20]).join('');
  const clean = t => String(t || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, CODE), tidyName = t => String(t || '').replace(/[^\p{L}\p{N} _.!-]/gu, '').trim().slice(0, 12) || 'Friend';
  const say = o => { try { if (conn && conn.open) { conn.send(JSON.stringify(o)); return true; } } catch (e) { /* the next beat dials again */ } return false; };

  function open(id) {
    peer = id ? new window.Peer(id, window.INK_SERVER) : new window.Peer(window.INK_SERVER); const mine = peer;   // a test can set INK_SERVER
    peer.on('error', e => { if (peer === mine) trouble(e.type); });
    peer.on('disconnected', () => { if (peer === mine && !mine.destroyed) setTimeout(() => { if (peer === mine && !mine.destroyed && mine.disconnected) try { mine.reconnect(); } catch (e) { /* tried again below */ } }, 1500); });
    clearInterval(timer); timer = setInterval(beat, 250); heard = now();
  }
  const WHY = { 'peer-unavailable': 'No game with that code. Check it with your friend.', 'browser-incompatible': 'This browser can\'t play online. Try Chrome or Safari.' };
  function trouble(type) {
    if (met || shown) return;
    if (type === 'unavailable-id' && role === 'host') { peer.destroy(); start(); return; }
    fail(WHY[type] || 'Could not reach the online service. Check your internet and try again.');
  }
  function fail(text) { const f = on.fail; close(); if (f) f(text); }
  function start() { code = fresh(); shown = false; open(NAME + code); const mine = peer; peer.on('open', () => { if (peer === mine && !met) { shown = true; on.code(code); } }); peer.on('connection', c => { if (peer === mine) answer(c); }); }
  function answer(c) {                                // host: someone used the code
    c.on('open', () => {
      if (met && !(c.metadata && c.metadata.secret === secret)) { c.send(JSON.stringify({ k: 'full' })); setTimeout(() => c.close(), 1000); return; }
      take(c);
    });
  }
  function dial() {                                   // guest: call the host, also to come back after a drop
    dialled = now(); if (peer.disconnected) { try { peer.reconnect(); } catch (e) { return; } }
    const c = peer.connect(NAME + code, { reliable: true, serialization: 'raw', metadata: { secret } }); if (c) c.on('open', () => { if (role === 'guest') take(c); });
  }
  function take(c) {
    const old = conn; conn = c; heard = now(); if (old && old !== c) try { old.close(); } catch (e) { /* gone already */ }
    c.on('data', t => { if (conn !== c) return; heard = now(); let o; try { o = JSON.parse(t); } catch (e) { return; } if (o && typeof o === 'object') hear(o); });
    c.on('close', () => { if (conn === c) heard = Math.min(heard, now() - QUIET); });
    say({ k: 'hi', v: VERSION, name: on.name, nation: on.nation(), look: on.look(), secret, got: m ? m.theirs : 0, g: rounds });
  }
  const two = a => [window.Nations.known(a && a[0]), window.Nations.known(a && a[1])];

  function hear(o) {
    if (o.k === 'full') return fail('That game already has two players.');
    if (o.k === 'hi') {
      if (o.v !== VERSION) return fail('You and your friend have different versions of the game. Both refresh the page and try again.');
      if (role === 'guest' && !met) secret = String(o.secret || '');
      const again = met; met = { name: tidyName(o.name), nation: window.Nations.known(o.nation), look: o.look };
      if (!again) { if (role === 'host') begin(); }
      else if (role === 'host' && o.g !== rounds) { say({ k: 'start', g: rounds, nations: m.nations, seed: m.seed }); resend(0); }      // it missed the start
      if (m && again && o.g === rounds) { resend(o.got | 0); if (wants[0]) say({ k: 'again' }); }
      return;
    }
    if (!met) return;
    if (o.k === 'pose') { on.pose(o.p); return; }
    if (o.k === 'ping') { say({ k: 'pong', t: o.t }); return; }
    if (o.k === 'pong') { const r = now() - o.t; if (r >= 0 && r < 5000) lag += (r - lag) * .2; return; }
    if (o.k === 'bye') { const f = on.left; close(); f('left'); return; }
    if (o.k === 'again') { wants[1] = true; if (!rematch()) on.again(); return; }
    if (o.k === 'start' && role === 'guest') { if (o.g > rounds) begin(o.g, two(o.nations), o.seed | 0); return; }
    if (!m || o.g !== rounds) return;
    if (o.k === 'need') { resend(o.got | 0); return; }
    if (o.k === 'go') {
      if (o.from > m.theirs) { need(); return; }      // something before this never came: ask for it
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
  function begin(g, nations, seed = Math.floor(Math.random() * 2147483647)) {      // seed: decides the weather, the same for both
    nations = nations || two([on.nation(), met.nation]); rounds = g || rounds + 1; wants = [false, false];
    m = { nations, seed, n: 0, mine: 0, theirs: 0, told: 0, asked: 0, a: new Map(), b: new Map(), unsent: [], at: 0, when: now(), fixes: 0, parts: '', check: { mine: new Map(), theirs: new Map() }, tell: null, over: false };
    if (role === 'host') say({ k: 'start', g: rounds, nations, seed });
    on.start(nations, seed); flush();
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
  function rematch() { if (!wants[0] || !wants[1]) return false; if (role === 'host') begin(); return true; }
  function beat() {
    if (!peer) return;
    if (!met) { if (role === 'guest' && now() - heard > 20000) fail('Could not connect to your friend. Some networks block it: try other wifi or mobile data.'); return; }
    say({ k: 'ping', t: now() }); flush(); if (m && !m.over && m.n >= m.theirs && now() - m.when > 1000) need(); const quiet = now() - heard;
    if (quiet > GONE) { const f = on.left; close(); f('lost'); return; }
    if (quiet > QUIET && role === 'guest' && now() - dialled > QUIET) dial();
  }
  function close() { if (conn) say({ k: 'bye' }); const p = peer, c = conn; peer = conn = role = met = m = null; clearInterval(timer); rounds = 0; lag = 80; shown = false; if (p) setTimeout(() => { try { if (c) c.close(); p.destroy(); } catch (e) { /* closed already */ } }, 300); }
  addEventListener('pagehide', () => { if (conn) say({ k: 'bye' }); });

  window.Net = {
    CODE, clean, tidyName, leave: close, flush, get able() { return !!(window.Peer && window.RTCPeerConnection); },
    get on() { return !!m; }, get rival() { return met ? met.name : ''; }, get look() { return met ? met.look : null; }, get seat() { return role === 'host' ? 0 : 1; }, get fixes() { return m ? m.fixes : 0; }, get lag() { return lag; },
    /* `hooks`: name, nation(), look(), code(text), start(nations, seed), pose(p), again(), fix(match), left('left' | 'lost'), fail(text) */
    host(hooks) { close(); on = hooks; role = 'host'; secret = fresh() + fresh() + fresh(); start(); },
    join(text, hooks) { close(); on = hooks; role = 'guest'; code = clean(text); secret = ''; open(); const mine = peer; peer.on('open', () => { if (peer === mine && !met) dial(); }); },
    order(g, c) { if (!m || m.over || !S.allowed(g, window.Net.seat, c)) return false; book(m.a, m.mine, c); m.unsent.push([m.mine, c]); m.mine++; const from = m.told; m.told = m.mine; say({ k: 'go', g: rounds, from, to: m.mine, n: m.n, c: m.unsent }); m.unsent = []; return true; },
    ready: () => !!m && m.n < m.theirs,
    run(g) {                                          // one step with both players' moves in it, always seat 0's first
      const me = window.Net.seat; m.mine = Math.max(m.mine, m.n + 1);
      for (const s of [0, 1]) for (const c of (s === me ? m.a : m.b).get(m.n) || []) S.command(g, s, c);
      S.step(g); m.n++;
      if (m.n % CHECK === 0) { const h = S.check(g); if (role === 'guest') m.tell = [m.n, h, m.fixes]; else { m.check.mine.set(m.n, h); compare(m.n); } }
      if (m.repair) { m.repair = false; m.fixes++; m.check.mine.clear(); m.check.theirs.clear(); const s = S.save(g), of = Math.ceil(s.length / 12000); for (let i = 0; i < of; i++) say({ k: 'fix', g: rounds, f: m.fixes, n: m.n, i, of, s: s.slice(i * 12000, (i + 1) * 12000) }); }
    },
    // how fast to run so both sides stay level: gently faster or slower, or a quick catch-up after being away
    rate() { const est = m.at + Math.min(GONE, now() - m.when + lag / 2) / STEP, gap = Math.min(est, m.theirs) - m.n; return gap > 20 ? 8 : 1 + Math.max(-.12, Math.min(.12, (est - m.n) * .03)); },
    silent: () => now() - heard,
    done() { if (m) m.over = true; },
    pose(p) { say({ k: 'pose', p }); },
    again() { wants[0] = true; say({ k: 'again' }); rematch(); }
  };
})();
