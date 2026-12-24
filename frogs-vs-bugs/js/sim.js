/* Game rules only: no drawing, no page access. Both players act through command(),
   and step() always advances a fixed 1/30s, so online play can be added on top later. */
(function (root) {
  'use strict';
  const DT = 1 / 30;
  const FIELD = { w: 13, d: 16.8 };          // one player's field; x=0 is the outer edge
  const PATH_HALF = 0.7, FROG_R = 0.66;
  const START_LIVES = 100, START_CASH = 650, START_INCOME = 250, PAY_EVERY = 6, ROUND_TIME = 12, ROUNDS = 100;   // 100 rounds of 12 s is 20 minutes

  // Characters in the game right now. The others are still defined below, just switched off:
  // add a name here to bring one back (frogs: tongue, dart, toad, ice; bugs: red, blue, green, wasp, snail, beetle).
  const ENABLED = { frogs: ['tongue'], bugs: ['red'] };

  /* Maps. Positions are on one player's field; the other player's is a mirror image.
     path: corners, rounded off by `bend`. trees and props block building, water does not. */
  const lap = (cx, cz, r, from, to) => { const out = []; for (let i = 0, n = 24 * Math.abs(to - from); i <= n; i++) { const a = (from + (to - from) * i / n) * 2 * Math.PI; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return out; };
  const MAPS = [
    { id: 'pond', name: 'Lily Pond', info: 'Bugs circle the pond one and a half times', bend: .6,
      path: [[13.7, 2.3], [10.6, 2.3], [8.6, 3.2]].concat(lap(6.5, 7.6, 3.9, -.25, -1.75), [[8.9, 12], [10.1, 13.4], [10.3, 15], [10.3, 17.4]]),
      water: [[6.5, 7.6, 2.75, 2.65]],
      stream: { width: 1, pts: [[-.6, 5.5], [.5, 5.9], [1.3, 7], [2.4, 7.7], [3.4, 7.7], [4.2, 7.5]] }, bridge: [2.6, 7.65, .95],
      trees: [[0, 0, 2.3], [4.4, -.5, 1.8], [0, 16.9, 2.7], [4.7, 17.2, 2], [13.4, 16.6, 1.6], [13.6, 10.4, 1.7], [-.4, 10.6, 1.2]],
      props: [['statue', 6.5, 7.6, .8], ['log', 12.75, 2.3, .85], ['rock', .7, 4.3, .4], ['rock', 11.7, 5.2, .8], ['stump', 2.1, 13.2, .7], ['crate', 12, 13.3, .62], ['reeds', 4.6, 6, .3], ['reeds', 8.6, 9.2, .3], ['mushroom', 7.6, 14.4, .5]] },
    { id: 'bog', name: 'Autumn Bog', info: 'The path crosses itself in the middle', bend: 1.6,
      path: [[13.7, 8.2], [2.4, 8.2], [2.4, 3], [7.6, 3], [7.6, 13], [2.6, 13], [2.6, 17.4]],
      water: [[10.7, 12.2, 1.7, 1.35]],
      stream: { width: .95, pts: [[9.8, 11.7], [8.7, 11], [7.6, 10.7], [6, 10.6], [4.4, 11], [2.4, 10.6], [.8, 10.8], [-.6, 10.4]] }, bridge: [7.6, 10.7, .85], emblem: [7.6, 8.2],
      trees: [[-.2, -.2, 1.9], [4.7, -.7, 1.9], [12.8, -.1, 2.7], [13.4, 16.9, 2.6], [-.6, 13, 1.3], [8.4, 17.3, 2], [-.3, 16.8, 1.2], [-.7, 6, 1.2]],
      props: [['log', 12.75, 8.2, .85], ['house', 10.6, 4.9, 1.05], ['pumpkin', 9.1, 6, .42], ['hay', 12.2, 6.1, .5], ['pumpkin', 4.6, 15.2, .5], ['rock', 6.4, 15.3, .65], ['stump', 11.3, 9.9, .5], ['reeds', 12, 11.5, .3], ['reeds', 9.4, 13, .28], ['mushroom', 5, 5.6, .4]] },
    { id: 'marsh', name: 'Moonlit Marsh', info: 'A long spiral with the nest in the centre', bend: 1.5,
      path: [[10.9, -.6], [10.9, 13.6], [2.2, 13.6], [2.2, 3.4], [7.4, 3.4], [7.4, 9.7], [4.8, 9.7], [4.8, 6.9]],
      water: [[6.5, 11.65, 2.5, .85]],
      stream: { width: .95, pts: [[6.6, 12], [6.6, 12.8], [6.7, 13.6], [6.9, 14.6], [8, 15.6], [8.4, 17.4]] }, bridge: [6.7, 13.6, .85],
      trees: [[0, -.2, 2], [4.4, -.6, 2], [13.7, 5, 1.4], [13.6, 11, 1.3], [-.2, 17, 2.1], [4.7, 17.7, 2], [13.2, 17, 2.1], [-.6, 8.4, 1.1]],
      props: [['gate', 10.9, 2.75, .8], ['crystal', 8, 2.35, .72], ['lantern', 9.15, 7.2, .5], ['lantern', 12.35, 4.6, .5], ['lantern', 3.55, 5, .5], ['lantern', .9, 14.7, .5], ['lantern', 10, 15.4, .5], ['mushroom', 9.2, 4.2, .5], ['mushroom', 3, 16, .45], ['crystal', 12.3, 14.2, .45], ['mushroom', .8, 4.2, .4], ['reeds', 8.7, 11.4, .3]] }
  ];
  function tracePath(corners, bend) {
    const pts = [];
    const line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1)); for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
    let from = corners[0];
    for (let i = 1; i < corners.length - 1; i++) {
      const c = corners[i], p = corners[i - 1], n = corners[i + 1];
      const toward = q => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]), k = Math.min(bend, l / 2) / l; return [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]; };
      const a = toward(p), b = toward(n), m = Math.max(3, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .1));
      line(from, a);
      for (let k = 0; k < m; k++) { const t = k / m, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
      from = b;
    }
    line(from, corners[corners.length - 1]); pts.push(corners[corners.length - 1]);
    const dist = [0];
    for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, dist, length: dist[dist.length - 1] };
  }
  for (const m of MAPS) {
    m.track = tracePath(m.path, m.bend);
    m.blocks = m.trees.map(t => [t[0], t[1], t[2] * .8]).concat(m.props.filter(q => q[0] !== 'reeds').map(q => [q[1], q[2], q[3]]));
    const end = m.track.pts[m.track.pts.length - 1]; m.nest = [end[0], Math.min(end[1], 15.9)]; m.blocks.push([m.nest[0], m.nest[1], 1.2]);
  }
  // Water is for looks: a frog there just gets a lily pad to sit on.
  function inWater(map, x, z) {
    if (map.water.some(w => Math.hypot((x - w[0]) / w[2], (z - w[1]) / w[3]) < .98)) return true;
    const q = map.stream; if (!q) return false;
    return q.pts.some((b, i) => { if (!i) return false; const a = q.pts[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < q.width * .5; });
  }
  function pathAt(map, d) {
    const { pts, dist, length } = map.track;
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

  /* Frogs. Up to three upgrade paths of five tiers: any two paths can be started, only one can go past tier 2,
     and each player can own one tier 5 per path. A tier can `set`, `add` to or `mul`tiply the numbers in base.
     (The switched-off frogs still use a plain list of levels, which becomes a single path.) */
  const ALL_FROGS = {
    tongue: { name: 'Tongue Frog', color: 0x4cc24a, info: 'Fast licks, short range', cost: 200,
      base: { rate: .8, range: 2.9, dmg: 1, targets: 1, splash: 0 }, paths: [
        [{ cost: 120, name: 'Wide tongue', info: 'Licks 2 bugs at once', add: { targets: 1 } },
          { cost: 200, name: 'Forked tongue', info: 'Licks 1 more bug at once', add: { targets: 1 } },
          { cost: 650, name: 'Wrecking tongue', info: 'Slower, but smashes whole groups', add: { dmg: 1 }, mul: { rate: 1.2 }, set: { splash: 1 } },
          { cost: 2200, name: 'Boulder tongue', info: 'A bigger, much heavier smash', add: { dmg: 4 }, set: { splash: 1.4 } },
          { cost: 12000, name: 'Earthshaker', info: 'Huge smashes that also slow bugs', add: { dmg: 16 }, mul: { rate: .8 }, set: { splash: 2, slow: .4, slowFor: 1 } }],
        [{ cost: 110, name: 'Quick lick', info: 'Licks 20% faster', mul: { rate: 1 / 1.2 } },
          { cost: 160, name: 'Rapid lick', info: 'Licks 25% faster again', mul: { rate: .8 } },
          { cost: 550, name: 'Triple lick', info: 'Two extra tongues, each hitting harder', add: { targets: 2, dmg: 1 } },
          { cost: 2400, name: 'Dinner rush', info: 'Ability: nearby frogs lick twice as fast', add: { dmg: 2 }, mul: { rate: .75 }, set: { ability: { name: 'Dinner rush', near: 6, time: 10, wait: 45, speed: 2, dmg: 0 } } },
          { cost: 13000, name: 'Golden buffet', info: 'Three more tongues, stronger ability', add: { dmg: 9, targets: 3 }, set: { ability: { name: 'Golden buffet', near: 14, time: 14, wait: 40, speed: 2.5, dmg: 4 } } }],
        [{ cost: 90, name: 'Long tongue', info: 'Reaches further', add: { range: .5 } },
          { cost: 190, name: 'Keen eyes', info: 'Reaches further and hits harder', add: { range: .4, dmg: 1 } },
          { cost: 600, name: 'Harpoon tongue', info: 'Long reach and big damage', add: { range: .7, dmg: 4 } },
          { cost: 2200, name: 'Bullseye', info: 'Faster. Every 4th lick hits 4x as hard', add: { dmg: 6 }, mul: { rate: .7 }, set: { crit: 4, critBy: 4 } },
          { cost: 13000, name: 'Bug hunter', info: 'Enormous damage and reach', add: { dmg: 28, range: 1 }, mul: { rate: .7 }, set: { crit: 3 } }]] },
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
  for (const d of Object.values(FROGS)) if (d.levels) { const { cost, ...base } = d.levels[0]; Object.assign(d, { cost, base, paths: [d.levels.slice(1).map(({ cost, name, ...set }) => ({ cost, name, info: '', set }))] }); }
  function statsFor(type, tiers) {
    const st = Object.assign({}, FROGS[type].base), own = FROGS[type].paths.flatMap((p, i) => p.slice(0, tiers[i]));
    for (const u of own) Object.assign(st, u.set);
    for (const u of own) for (const k in u.add) st[k] += u.add[k];
    for (const u of own) for (const k in u.mul) st[k] *= u.mul[k];
    return st;
  }
  // What can be bought next on a path: { next } or { why: 'max' | 'closed' | 'taken' }.
  function upgradeOn(g, s, f, path) {
    const t = f.tiers, next = (FROGS[f.type].paths[path] || [])[t[path]], others = t.filter((_, i) => i !== path);
    if (!next) return { why: 'max' };
    if (!t[path] && others.filter(n => n > 0).length > 1 || t[path] >= 2 && others.some(n => n > 2)) return { why: 'closed' };
    if (t[path] === 4 && g.sides[s].frogs.some(q => q !== f && q.type === f.type && q.tiers[path] === 5)) return { why: 'taken' };
    return { next };
  }
  const sellFor = f => Math.floor(f.spent * .7);
  const AIMS = ['First', 'Last', 'Close', 'Strong'];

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
  const BOOSTS = 3, BOOST_TIME = 10, FROG_BOOST = 1.6, BUG_BOOST = 1.4, TOUGH = 300, CURVE = 1.7;   // bugs in round 100 are TOUGH times tougher; CURVE is how late the climb comes   // uses per match, seconds, speed-ups

  const ONE_BUG = ENABLED.bugs.length === 1;
  // How many times tougher bugs are in a round: a steady climb over all 100 rounds.
  const toughness = r => 1 + (ONE_BUG ? TOUGH : 15) * Math.pow(Math.max(0, r - 1) / (ROUNDS - 1), CURVE);
  // What a send costs and earns now: sent bugs are as tough as the round's own, so the price climbs too.
  function sendPrice(d, r) { const k = toughness(r); return { cost: Math.round(d.cost * Math.pow(k, .75) / 5) * 5, income: d.income ? d.income + Math.floor(r / 10) : 0 }; }
  function wave(r) {
    if (ONE_BUG) { const n = Math.round(8 + r * .32); return [[ENABLED.bugs[0], n, Math.min(.8, (ROUND_TIME - 2) / n)]]; }
    const fixed = [null,
      [['red', 10, .8]], [['red', 16, .55]], [['blue', 10, .7]], [['blue', 14, .5]], [['green', 12, .6]],
      [['wasp', 8, .7]], [['green', 22, .4]], [['snail', 3, 2], ['blue', 12, .5]], [['wasp', 18, .4]], [['snail', 7, 1.3]]];
    if (fixed[r]) return fixed[r];
    return [['beetle', Math.max(1, Math.floor((r - 9) / 2)), 3], ['snail', r - 5, .9], ['wasp', r * 2, .3]];
  }

  function createGame(mapIndex) {
    const side = () => ({ cash: START_CASH, income: START_INCOME, lives: START_LIVES, frogs: [], bugs: [], shots: [], spawns: [], sends: [], sendT: 0, frogBoosts: BOOSTS, bugBoosts: BOOSTS, frogBoostT: 0, bugBoostT: 0, popped: 0, sent: 0 });
    return { map: MAPS[mapIndex || 0], t: 0, round: 0, roundT: 6, payT: PAY_EVERY, sides: [side(), side()], winner: null, nextId: 1, events: [] };
  }

  function canPlace(g, s, x, z) {
    if (x < FROG_R || z < FROG_R || x > FIELD.w - FROG_R || z > FIELD.d - FROG_R) return false;
    for (const p of g.map.track.pts) if (Math.hypot(p[0] - x, p[1] - z) < PATH_HALF + FROG_R * .8) return false;
    if (g.map.blocks.some(b => Math.hypot(b[0] - x, b[1] - z) < b[2] + FROG_R * .5)) return false;
    return !g.sides[s].frogs.some(f => Math.hypot(f.x - x, f.z - z) < FROG_R * 2);
  }

  /* Every player action. Returns true if it was allowed. */
  function command(g, s, c) {
    if (g.winner !== null) return false;
    const me = g.sides[s], frog = c.frog && me.frogs.find(f => f.id === c.frog);
    if (c.do === 'place') {
      const cost = FROGS[c.type].cost;
      if (me.cash < cost || !canPlace(g, s, c.x, c.z)) return false;
      me.cash -= cost;
      const tiers = FROGS[c.type].paths.map(() => 0), f = { id: g.nextId++, type: c.type, x: c.x, z: c.z, tiers, st: statsFor(c.type, tiers), cd: .3, spent: cost, aim: 0, licks: 0, pops: 0, wait: 0, rushT: 0, rush: null };
      me.frogs.push(f); g.events.push({ e: 'place', s, id: f.id, x: f.x, z: f.z });
      return true;
    }
    if (c.do === 'upgrade') {
      const next = frog && upgradeOn(g, s, frog, c.path || 0).next;
      if (!next || me.cash < next.cost) return false;
      me.cash -= next.cost; frog.spent += next.cost; frog.tiers[c.path || 0]++; frog.st = statsFor(frog.type, frog.tiers);
      g.events.push({ e: 'upgrade', s, id: frog.id, x: frog.x, z: frog.z });
      return true;
    }
    if (c.do === 'sell') {
      if (!frog) return false;
      me.cash += sellFor(frog); me.frogs.splice(me.frogs.indexOf(frog), 1); g.events.push({ e: 'sell', s, x: frog.x, z: frog.z });
      return true;
    }
    if (c.do === 'aim') {                                             // which bug to go for: the next choice, or the one before
      if (!frog) return false;
      frog.aim = (frog.aim + (c.by === -1 ? AIMS.length - 1 : 1)) % AIMS.length; return true;
    }
    if (c.do === 'ability') {
      const q = frog && frog.st.ability; if (!q || frog.wait > 0) return false;
      frog.wait = q.wait;
      const near = me.frogs.filter(f => f !== frog && f.type === frog.type && Math.max(...f.tiers) < 4).sort((a, b) => Math.hypot(a.x - frog.x, a.z - frog.z) - Math.hypot(b.x - frog.x, b.z - frog.z) || a.id - b.id).slice(0, q.near);
      for (const f of [frog, ...near]) { f.rushT = q.time; f.rush = q; }
      g.events.push({ e: 'ability', s, id: frog.id, x: frog.x, z: frog.z });
      return true;
    }
    if (c.do === 'send') {
      const d = SENDS.find(x => x.id === c.id);
      const now = d && sendPrice(d, g.round);
      if (!d || g.round < d.round || me.cash < now.cost || me.sends.length >= MAX_QUEUE) return false;
      me.cash -= now.cost; me.income += now.income; me.sent += d.count;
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
    const k = toughness(g.round), b = BUGS[type], p = pathAt(g.map, d);
    side.bugs.push({ id: g.nextId++, type, d, x: p[0], z: p[1], hp: Math.max(1, Math.round(b.hp * k)), speed: b.speed * (1 + g.round * .003), v: b.speed, slow: 1, slowT: 0 });
  }
  // Extra damage carries on into the next shell.
  function hurt(g, s, bug, dmg, by) {
    const side = g.sides[s], def = BUGS[bug.type];
    if (bug.dead) return;
    if (dmg < bug.hp) { bug.hp -= dmg; g.events.push({ e: 'hit', s, id: bug.id }); return; }
    const over = dmg - bug.hp;
    bug.dead = true; side.cash += def.pay; side.popped++; if (by) by.pops++;
    g.events.push({ e: 'pop', s, x: bug.x, z: bug.z, color: def.color, big: def.size > .5 });
    if (def.into) for (let i = 0; i < def.into[0]; i++) {
      addBug(g, side, def.into[1], Math.max(0, bug.d - i * .45));
      const kid = side.bugs[side.bugs.length - 1]; kid.slow = bug.slow; kid.slowT = bug.slowT; kid.from = bug.from || bug.id; kid.sent = bug.sent;
      if (over > 0) hurt(g, s, kid, over, by);
    }
  }

  function fire(g, s, f) {
    const side = g.sides[s], st = f.st;
    const near = side.bugs.filter(b => !b.dead && b.d > .5 && Math.hypot(b.x - f.x, b.z - f.z) <= st.range);
    if (!near.length) return false;
    const far = b => Math.hypot(b.x - f.x, b.z - f.z), aim = AIMS[f.aim];
    near.sort((a, b) => (aim === 'Last' ? a.d - b.d : aim === 'Close' ? far(a) - far(b) : aim === 'Strong' ? b.hp - a.hp : 0) || b.d - a.d || a.id - b.id);
    const b = near[0], ev = { e: 'fire', s, id: f.id, type: f.type, x: f.x, z: f.z, tx: b.x, tz: b.z };
    if (f.type === 'tongue') {
      const crit = st.crit && ++f.licks % st.crit === 0, dmg = (st.dmg + (f.rushT > 0 ? f.rush.dmg : 0)) * (crit ? st.critBy : 1), hit = new Set();
      for (const t of near.slice(0, st.targets)) {
        g.events.push(Object.assign({}, ev, { tx: t.x, tz: t.z, crit, splash: st.splash }));
        hit.add(t); if (st.splash) for (const b of side.bugs) if (!b.dead && Math.hypot(b.x - t.x, b.z - t.z) < st.splash) hit.add(b);   // each bug is hit once per lick
      }
      for (const t of hit) { if (st.slow) { t.slow = st.slow; t.slowT = st.slowFor; } hurt(g, s, t, dmg, f); }
      return true;
    }
    g.events.push(ev);
    if (f.type === 'ice') {
      for (const t of near) { t.slow = Math.min(st.slow, t.slowT > 0 ? t.slow : 1); t.slowT = st.slowFor; if (st.dmg) hurt(g, s, t, st.dmg); }
    } else if (f.type === 'toad') {
      const T = .55, aim = pathAt(g.map, b.d + b.v * T);
      side.shots.push({ id: g.nextId++, kind: 'mud', sx: f.x, sz: f.z, tx: aim[0], tz: aim[1], x: f.x, z: f.z, t: 0, T, dmg: st.dmg, splash: st.splash });
    } else {
      const V = 13, aim = pathAt(g.map, b.d + b.v * Math.hypot(b.x - f.x, b.z - f.z) / V);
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
    if ((g.roundT -= DT) <= 0 && g.round < ROUNDS) {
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
        const p = pathAt(g.map, b.d); b.x = p[0]; b.z = p[1];
        if (b.d >= g.map.track.length) { b.dead = true; side.lives = Math.max(0, side.lives - BUGS[b.type].leak); g.events.push({ e: 'leak', s }); }
      }
      for (const f of side.frogs) {
        f.wait = Math.max(0, f.wait - DT); f.rushT = Math.max(0, f.rushT - DT);
        if ((f.cd -= DT * (side.frogBoostT > 0 ? FROG_BOOST : 1) * (f.rushT > 0 ? f.rush.speed : 1)) <= 0) f.cd = fire(g, s, f) ? f.cd + f.st.rate : 0;   // carry the remainder, so small speed-ups count
      }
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
    // after round 100 the match ends once its bugs are gone: most eggs left wins
    const over = g.round >= ROUNDS && (g.roundT < -60 || g.sides.every(p => !p.spawns.length && !p.bugs.length && !p.sends.length));
    if (a.lives <= 0 || b.lives <= 0 || over) { g.winner = a.lives === b.lives ? -1 : a.lives > b.lives ? 0 : 1; g.events.push({ e: 'end' }); }
  }

  /* Practice opponent. Plays through command() just like a person. */
  for (const m of MAPS) {
    m.spots = [];
    for (let x = 1; x <= 12; x += .7) for (let z = 1; z <= 15.6; z += .7) {
      if (canPlace({ map: m, sides: [{ frogs: [] }] }, 0, x, z)) m.spots.push({ x, z, cover: m.track.pts.filter(p => Math.hypot(p[0] - x, p[1] - z) < 2.9).length });
    }
    m.spots.sort((a, b) => b.cover - a.cover);
  }
  const ORDER = ['tongue', 'dart', 'tongue', 'toad', 'ice', 'dart', 'toad', 'tongue', 'dart', 'toad'].filter(f => FROGS[f]);
  function createBot(skill, random) {
    const rnd = random || Math.random, plans = {}; let wait = 1;
    return function (g, s) {
      if ((wait -= DT) > 0) return;
      wait = skill === 'easy' ? 2.4 : 1.1;
      const me = g.sides[s], foe = g.sides[1 - s];
      const danger = me.bugs.some(b => b.d > g.map.track.length * .7);
      if (danger && skill !== 'easy' && me.lives < 80) command(g, s, { do: 'frogBoost' });
      if (skill !== 'easy' && me.sends.length >= 3) command(g, s, { do: 'bugBoost' });
      for (const f of me.frogs) if (f.st.ability && !f.wait && (danger || me.bugs.length > 25)) command(g, s, { do: 'ability', frog: f.id });
      const worth = me.frogs.reduce((n, f) => n + f.spent, 0), want = (skill === 'easy' ? .33 : .8) * (START_CASH + g.t / PAY_EVERY * (START_INCOME + me.income) / 2);
      if ((worth < want && rnd() > (skill === 'easy' ? .1 : .3)) || danger) {
        // every frog gets a main path and a side path; the least upgraded frog goes first, now and then the most upgraded
        const step = f => { const n = FROGS[f.type].paths.length, a = Math.floor(rnd() * n), p = plans[f.id] || (plans[f.id] = [a, (a + 1 + Math.floor(rnd() * 2)) % n]); return [p[1], p[0]].filter((q, i) => i || f.tiers[q] < Math.min(2, f.tiers[p[0]])).map(q => ({ f, path: q, next: upgradeOn(g, s, f, q).next })).find(q => q.next); };
        const total = f => f.tiers.reduce((a, b) => a + b, 0), order = rnd() < .5 ? 1 : -1;
        const up = me.frogs.map(step).filter(q => q && q.next.cost <= me.cash).sort((a, b) => order * (total(a.f) - total(b.f)))[0];
        if (up && (me.frogs.length >= 4 && rnd() < .6 || me.frogs.length >= 14)) { command(g, s, { do: 'upgrade', frog: up.f.id, path: up.path }); return; }
        if (me.frogs.length >= 20 || me.frogs.length >= 9 && rnd() < .8 && !danger) return;   // saving up
        const type = ORDER[me.frogs.length % ORDER.length];
        if (me.cash >= FROGS[type].cost) {
          const free = g.map.spots.filter(p => canPlace(g, s, p.x, p.z)).slice(0, 8), p = free[Math.floor(rnd() * free.length)];
          if (p) command(g, s, { do: 'place', type, x: p.x, z: p.z });
        }
        return;
      }
      if (skill === 'easy' && rnd() < .75) return;
      const open = SENDS.filter(d => d.round <= g.round && sendPrice(d, g.round).cost <= me.cash);
      if (open.length) command(g, s, { do: 'send', id: (foe.lives < 40 || rnd() < .6 ? open[open.length - 1] : open[Math.floor(rnd() * open.length)]).id });
    };
  }

  const api = { ROUNDS, sendPrice, DT, FIELD, MAPS, PATH_HALF, FROG_R, START_LIVES, PAY_EVERY, BUGS, ENABLED, FROGS, SENDS, MAX_QUEUE, BOOST_TIME, AIMS, pathAt, inWater, statsFor, upgradeOn, sellFor, createGame, canPlace, command, step, createBot };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(this);
