/* Game rules only: no drawing, no page access. Both players act through command(),
   and step() always advances a fixed 1/30s, so online play can be added on top later. */
(function (root) {
  'use strict';
  const DT = 1 / 30;
  const FIELD = { w: 13, d: 16.8 };          // one player's field; x=0 is the outer edge
  const PATH_HALF = 0.7, FROG_R = 0.75;
  const START_LIVES = 100, START_CASH = 650, START_INCOME = 250, PAY_EVERY = 6, ROUND_TIME = 22;
  const HARD_FROM = 14;                      // from this round bugs get tougher so matches end

  // Characters in the game right now. The others are still defined below, just switched off:
  // add a name here to bring one back (frogs: tongue, dart, toad, ice; bugs: red, blue, green, wasp, snail, beetle).
  const ENABLED = { frogs: ['tongue'], bugs: ['red'] };

  const CORNERS = [[13.7, 3], [2.4, 3], [2.4, 7.6], [10.5, 7.6], [10.5, 12.2], [3.9, 12.2], [3.9, 17.4]];
  const PATH = (function () {
    const pts = [], r = 1.7;
    const line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1)); for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
    let from = CORNERS[0];
    for (let i = 1; i < CORNERS.length - 1; i++) {
      const c = CORNERS[i], p = CORNERS[i - 1], n = CORNERS[i + 1];
      const toward = q => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [c[0] + (q[0] - c[0]) / l * r, c[1] + (q[1] - c[1]) / l * r]; };
      const a = toward(p), b = toward(n);
      line(from, a);
      for (let k = 0; k < 24; k++) { const t = k / 24, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
      from = b;
    }
    line(from, CORNERS[CORNERS.length - 1]); pts.push(CORNERS[CORNERS.length - 1]);
    const dist = [0];
    for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, dist, length: dist[dist.length - 1] };
  })();
  function pathAt(d) {
    const { pts, dist, length } = PATH;
    if (d <= 0) return pts[0]; if (d >= length) return pts[pts.length - 1];
    let lo = 0, hi = dist.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (dist[m] <= d) lo = m; else hi = m; }
    const t = (d - dist[lo]) / (dist[hi] - dist[lo] || 1);
    return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t];
  }

  // Bugs. A dead bug turns into `into` (count, type): that is the shell-shedding.
  // leak = eggs lost if it gets through.
  const BUGS = {
    red:    { hp: 1,   speed: 2.0, leak: 1,  pay: 1,  size: .4, color: 0xe5483b },
    blue:   { hp: 1,   speed: 2.3, leak: 2,  pay: 1,  size: .44, color: 0x3a86e0, into: [1, 'red'] },
    green:  { hp: 1,   speed: 2.6, leak: 3,  pay: 1,  size: .48, color: 0x8fd630, into: [1, 'blue'] },
    wasp:   { hp: 1,   speed: 3.6, leak: 4,  pay: 1,  size: .48, color: 0xffc928, into: [1, 'green'] },
    snail:  { hp: 25,  speed: 1.3, leak: 12, pay: 8,  size: .72, color: 0x9a6bd1, into: [2, 'green'] },
    beetle: { hp: 160, speed: 1.1, leak: 45, pay: 30, size: 1.15, color: 0x2f3542, into: [3, 'snail'] }
  };

  // Frogs. levels[0] is what you buy; the rest are upgrades (values carry over).
  const ALL_FROGS = {
    tongue: { name: 'Tongue Frog', color: 0x4cc24a, info: 'Fast licks, short range', levels: [
      { cost: 200, rate: .8, range: 2.9, dmg: 1, targets: 1 },
      { cost: 180, name: 'Quick lick', rate: .5 },
      { cost: 500, name: 'Double lick', targets: 2, dmg: 2 },
      { cost: 1800, name: 'Bug buffet', targets: 5, dmg: 4, rate: .35, range: 3.5 }] },
    dart: { name: 'Dart Frog', color: 0x2f7df0, info: 'Long range, darts pierce', levels: [
      { cost: 320, rate: 1.1, range: 5.2, dmg: 1, pierce: 3, shots: 1 },
      { cost: 260, name: 'Sharp darts', pierce: 6, rate: .95 },
      { cost: 750, name: 'Triple dart', shots: 3 },
      { cost: 2200, name: 'Deadly venom', dmg: 4, rate: .5, pierce: 8 }] },
    toad: { name: 'Mud Toad', color: 0xa9743f, info: 'Slow mud bombs, hits groups', levels: [
      { cost: 480, rate: 1.9, range: 4.2, dmg: 1, splash: 1.1 },
      { cost: 380, name: 'Bigger bombs', splash: 1.5 },
      { cost: 950, name: 'Heavy mud', dmg: 3, rate: 1.6 },
      { cost: 2800, name: 'Mudslide', dmg: 9, splash: 2.1, rate: 1.3 }] },
    ice: { name: 'Ice Frog', color: 0x8be3f2, info: 'Slows every bug nearby', levels: [
      { cost: 380, rate: 2, range: 2.7, dmg: 0, slow: .55, slowFor: 1.3 },
      { cost: 280, name: 'Deep chill', slow: .4, slowFor: 1.8 },
      { cost: 800, name: 'Frostbite', dmg: 2 },
      { cost: 2300, name: 'Blizzard', dmg: 5, range: 3.8, rate: 1.4 }] }
  };
  const FROGS = Object.fromEntries(ENABLED.frogs.map(f => [f, ALL_FROGS[f]]));
  const statsFor = (type, level) => Object.assign({}, ...FROGS[type].levels.slice(0, level + 1));

  // Sends: bugs you pay to put on the other player's track. They raise your income for good.
  const SENDS = [
    { id: 'red',    name: 'Red ants',   count: 6, gap: .3,  cost: 40,   income: 2,  round: 1 },
    { id: 'blue',   name: 'Blue ants',  count: 6, gap: .3,  cost: 80,   income: 4,  round: 2 },
    { id: 'green',  name: 'Green ants', count: 6, gap: .3,  cost: 120,  income: 6,  round: 3 },
    { id: 'wasp',   name: 'Wasps',      count: 5, gap: .3,  cost: 170,  income: 8,  round: 5 },
    { id: 'snail',  name: 'Snails',     count: 2, gap: .7,  cost: 350,  income: 12, round: 8 },
    { id: 'beetle', name: 'Beetle',     count: 1, gap: 1,   cost: 1100, income: 0,  round: 11 }
  ].filter(d => ENABLED.bugs.includes(d.id));
  const MAX_QUEUE = 6;
  const BOOSTS = 3, BOOST_TIME = 10, FROG_BOOST = 1.6, BUG_BOOST = 1.4;   // uses per match, seconds, speed-ups

  const ONE_BUG = ENABLED.bugs.length === 1;
  // With a single bug, rounds get harder through numbers and toughness instead of new types.
  const toughness = r => (ONE_BUG ? Math.ceil(Math.pow(1.22, r - 1)) : 1) * (r > HARD_FROM ? Math.pow(1.25, r - HARD_FROM) : 1);
  function wave(r) {
    if (ONE_BUG) return [[ENABLED.bugs[0], 8 + r * 4, Math.max(.2, .8 - r * .05)]];
    const fixed = [null,
      [['red', 10, .8]], [['red', 16, .55]], [['blue', 10, .7]], [['blue', 14, .5]], [['green', 12, .6]],
      [['wasp', 8, .7]], [['green', 22, .4]], [['snail', 3, 2], ['blue', 12, .5]], [['wasp', 18, .4]], [['snail', 7, 1.3]]];
    if (fixed[r]) return fixed[r];
    return [['beetle', Math.max(1, Math.floor((r - 9) / 2)), 3], ['snail', r - 5, .9], ['wasp', r * 2, .3]];
  }

  function createGame() {
    const side = () => ({ cash: START_CASH, income: START_INCOME, lives: START_LIVES, frogs: [], bugs: [], shots: [], spawns: [], sends: [], sendT: 0, frogBoosts: BOOSTS, bugBoosts: BOOSTS, frogBoostT: 0, bugBoostT: 0, popped: 0, sent: 0 });
    return { t: 0, round: 0, roundT: 6, payT: PAY_EVERY, sides: [side(), side()], winner: null, nextId: 1, events: [] };
  }

  function canPlace(g, s, x, z) {
    if (x < FROG_R || z < FROG_R || x > FIELD.w - FROG_R || z > FIELD.d - FROG_R) return false;
    for (const p of PATH.pts) if (Math.hypot(p[0] - x, p[1] - z) < PATH_HALF + FROG_R * .8) return false;
    return !g.sides[s].frogs.some(f => Math.hypot(f.x - x, f.z - z) < FROG_R * 2);
  }

  /* Every player action. Returns true if it was allowed. */
  function command(g, s, c) {
    if (g.winner !== null) return false;
    const me = g.sides[s], frog = c.frog && me.frogs.find(f => f.id === c.frog);
    if (c.do === 'place') {
      const cost = FROGS[c.type].levels[0].cost;
      if (me.cash < cost || !canPlace(g, s, c.x, c.z)) return false;
      me.cash -= cost;
      me.frogs.push({ id: g.nextId++, type: c.type, x: c.x, z: c.z, level: 0, st: statsFor(c.type, 0), cd: .3, spent: cost });
      return true;
    }
    if (c.do === 'upgrade') {
      const next = frog && FROGS[frog.type].levels[frog.level + 1];
      if (!next || me.cash < next.cost) return false;
      me.cash -= next.cost; frog.spent += next.cost; frog.level++; frog.st = statsFor(frog.type, frog.level);
      return true;
    }
    if (c.do === 'sell') {
      if (!frog) return false;
      me.cash += Math.floor(frog.spent * .7); me.frogs.splice(me.frogs.indexOf(frog), 1);
      return true;
    }
    if (c.do === 'send') {
      const d = SENDS.find(x => x.id === c.id);
      if (!d || g.round < d.round || me.cash < d.cost || me.sends.length >= MAX_QUEUE) return false;
      me.cash -= d.cost; me.income += d.income; me.sent += d.count;
      me.sends.push({ type: d.id, left: d.count, gap: d.gap });
      return true;
    }
    if (c.do === 'frogBoost' || c.do === 'bugBoost') {
      if (me[c.do + 's'] <= 0 || me[c.do + 'T'] > 0) return false;
      me[c.do + 's']--; me[c.do + 'T'] = BOOST_TIME;
      return true;
    }
    return false;
  }

  function addBug(g, side, type, d) {
    const k = toughness(g.round), b = BUGS[type], p = pathAt(d);
    side.bugs.push({ id: g.nextId++, type, d, x: p[0], z: p[1], hp: Math.ceil(b.hp * k), speed: b.speed * Math.min(1.8, 1 + Math.max(0, g.round - HARD_FROM) * .06), v: b.speed, slow: 1, slowT: 0 });
  }
  // Extra damage carries on into the next shell.
  function hurt(g, s, bug, dmg) {
    const side = g.sides[s], def = BUGS[bug.type];
    if (bug.dead) return;
    if (dmg < bug.hp) { bug.hp -= dmg; return; }
    const over = dmg - bug.hp;
    bug.dead = true; side.cash += def.pay; side.popped++;
    g.events.push({ e: 'pop', s, x: bug.x, z: bug.z, color: def.color, big: def.size > .5 });
    if (def.into) for (let i = 0; i < def.into[0]; i++) {
      addBug(g, side, def.into[1], Math.max(0, bug.d - i * .45));
      const kid = side.bugs[side.bugs.length - 1]; kid.slow = bug.slow; kid.slowT = bug.slowT; kid.from = bug.from || bug.id; kid.sent = bug.sent;
      if (over > 0) hurt(g, s, kid, over);
    }
  }

  function fire(g, s, f) {
    const side = g.sides[s], st = f.st;
    const near = side.bugs.filter(b => !b.dead && b.d > .5 && Math.hypot(b.x - f.x, b.z - f.z) <= st.range);
    if (!near.length) return false;
    near.sort((a, b) => b.d - a.d || a.id - b.id);
    const b = near[0], ev = { e: 'fire', s, id: f.id, type: f.type, x: f.x, z: f.z, tx: b.x, tz: b.z };
    if (f.type === 'tongue') {
      for (const t of near.slice(0, st.targets)) { g.events.push(Object.assign({}, ev, { tx: t.x, tz: t.z })); hurt(g, s, t, st.dmg); }
      return true;
    }
    g.events.push(ev);
    if (f.type === 'ice') {
      for (const t of near) { t.slow = Math.min(st.slow, t.slowT > 0 ? t.slow : 1); t.slowT = st.slowFor; if (st.dmg) hurt(g, s, t, st.dmg); }
    } else if (f.type === 'toad') {
      const T = .55, aim = pathAt(b.d + b.v * T);
      side.shots.push({ id: g.nextId++, kind: 'mud', sx: f.x, sz: f.z, tx: aim[0], tz: aim[1], x: f.x, z: f.z, t: 0, T, dmg: st.dmg, splash: st.splash });
    } else {
      const V = 13, aim = pathAt(b.d + b.v * Math.hypot(b.x - f.x, b.z - f.z) / V);
      const a = Math.atan2(aim[1] - f.z, aim[0] - f.x);
      for (let i = 0; i < st.shots; i++) {
        const q = a + (i - (st.shots - 1) / 2) * .22;
        side.shots.push({ id: g.nextId++, kind: 'dart', x: f.x, z: f.z, vx: Math.cos(q) * V, vz: Math.sin(q) * V, t: 0, T: (st.range + 1) / V, dmg: st.dmg, pierce: st.pierce, hit: [] });
      }
    }
    return true;
  }

  function step(g) {
    if (g.winner !== null) return;
    g.t += DT;
    if ((g.payT -= DT) <= 0) { g.payT += PAY_EVERY; for (const p of g.sides) p.cash += p.income; }
    if ((g.roundT -= DT) <= 0) {
      g.round++; g.roundT += ROUND_TIME;
      for (const p of g.sides) for (const [type, left, gap] of wave(g.round)) p.spawns.push({ type, left, gap, t: 0 });
      g.events.push({ e: 'round', n: g.round });
    }
    for (const p of g.sides) { p.frogBoostT = Math.max(0, p.frogBoostT - DT); p.bugBoostT = Math.max(0, p.bugBoostT - DT); }
    for (let s = 0; s < 2; s++) {
      const side = g.sides[s], foe = g.sides[1 - s];
      for (const w of side.spawns) if ((w.t -= DT) <= 0) { addBug(g, side, w.type, 0); w.left--; w.t += w.gap; }
      side.spawns = side.spawns.filter(w => w.left > 0);
      if (side.sends.length && (side.sendT -= DT) <= 0) {
        const q = side.sends[0]; addBug(g, foe, q.type, 0); foe.bugs[foe.bugs.length - 1].sent = true; side.sendT = q.gap;
        if (--q.left <= 0) side.sends.shift();
      }
      for (const b of side.bugs) {
        if (b.slowT > 0) b.slowT -= DT;
        b.v = b.speed * (b.slowT > 0 ? b.slow : 1) * (b.sent && foe.bugBoostT > 0 ? BUG_BOOST : 1);   // speed right now
        b.d += b.v * DT;
        const p = pathAt(b.d); b.x = p[0]; b.z = p[1];
        if (b.d >= PATH.length) { b.dead = true; side.lives = Math.max(0, side.lives - BUGS[b.type].leak); g.events.push({ e: 'leak', s }); }
      }
      for (const f of side.frogs) if ((f.cd -= DT * (side.frogBoostT > 0 ? FROG_BOOST : 1)) <= 0) f.cd = fire(g, s, f) ? f.st.rate : 0;
      for (const q of side.shots) {
        q.t += DT;
        if (q.kind === 'mud') {
          const k = Math.min(1, q.t / q.T); q.x = q.sx + (q.tx - q.sx) * k; q.z = q.sz + (q.tz - q.sz) * k;
          if (k >= 1) { q.dead = true; g.events.push({ e: 'boom', s, x: q.x, z: q.z, r: q.splash });
            for (const b of side.bugs.slice()) if (Math.hypot(b.x - q.x, b.z - q.z) < q.splash) hurt(g, s, b, q.dmg); }
        } else {
          q.x += q.vx * DT; q.z += q.vz * DT; if (q.t >= q.T) q.dead = true;
          for (const b of side.bugs.slice()) {
            // one dart never hits a bug and then the shell it just shed
            if (q.dead || b.dead || q.hit.includes(b.id) || q.hit.includes(b.from)) continue;
            if (Math.hypot(b.x - q.x, b.z - q.z) < BUGS[b.type].size + .15) { q.hit.push(b.id, b.from || b.id); hurt(g, s, b, q.dmg); if (--q.pierce <= 0) q.dead = true; }
          }
        }
      }
      side.shots = side.shots.filter(q => !q.dead);
      side.bugs = side.bugs.filter(b => !b.dead);
    }
    const [a, b] = g.sides;
    if (a.lives <= 0 || b.lives <= 0) { g.winner = a.lives === b.lives ? -1 : a.lives > b.lives ? 0 : 1; g.events.push({ e: 'end' }); }
  }

  /* Practice opponent. Plays through command() just like a person. */
  const SPOTS = (function () {
    const out = [];
    for (let x = 1; x <= 12; x += .7) for (let z = 1; z <= 15.6; z += .7) {
      if (!canPlace({ sides: [{ frogs: [] }] }, 0, x, z)) continue;
      out.push({ x, z, cover: PATH.pts.filter(p => Math.hypot(p[0] - x, p[1] - z) < 2.9).length });
    }
    return out.sort((a, b) => b.cover - a.cover);
  })();
  const ORDER = ['tongue', 'dart', 'tongue', 'toad', 'ice', 'dart', 'toad', 'tongue', 'dart', 'toad'].filter(f => FROGS[f]);
  function createBot(skill, random) {
    const rnd = random || Math.random; let wait = 1;
    return function (g, s) {
      if ((wait -= DT) > 0) return;
      wait = skill === 'easy' ? 2.4 : 1.1;
      const me = g.sides[s], foe = g.sides[1 - s];
      const danger = me.bugs.some(b => b.d > PATH.length * .7);
      if (danger && skill !== 'easy' && me.lives < 80) command(g, s, { do: 'frogBoost' });
      if (skill !== 'easy' && me.sends.length >= 3) command(g, s, { do: 'bugBoost' });
      const worth = me.frogs.reduce((n, f) => n + f.spent, 0), want = (skill === 'easy' ? 200 : 480) * (g.round + 1) * (1 + g.round * (skill === 'easy' ? .04 : .09));
      if (worth < want || danger) {
        const up = me.frogs.filter(f => FROGS[f.type].levels[f.level + 1]).sort((a, b) => a.level - b.level)[0];
        if (up && (me.frogs.length >= 4 && rnd() < .55 || me.frogs.length >= 14)) { command(g, s, { do: 'upgrade', frog: up.id }); return; }
        const type = ORDER[me.frogs.length % ORDER.length];
        if (me.cash >= FROGS[type].levels[0].cost) {
          const free = SPOTS.filter(p => canPlace(g, s, p.x, p.z)).slice(0, 8), p = free[Math.floor(rnd() * free.length)];
          if (p) command(g, s, { do: 'place', type, x: p.x, z: p.z });
        }
        return;
      }
      if (skill === 'easy' && rnd() < .45) return;
      const open = SENDS.filter(d => d.round <= g.round && d.cost <= me.cash && (skill !== 'easy' || d.cost < 200));
      if (open.length) command(g, s, { do: 'send', id: (foe.lives < 40 || rnd() < .6 ? open[open.length - 1] : open[Math.floor(rnd() * open.length)]).id });
    };
  }

  const api = { DT, FIELD, PATH, PATH_HALF, FROG_R, START_LIVES, PAY_EVERY, BUGS, ENABLED, FROGS, SENDS, MAX_QUEUE, BOOST_TIME, pathAt, createGame, canPlace, command, step, createBot };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(this);
