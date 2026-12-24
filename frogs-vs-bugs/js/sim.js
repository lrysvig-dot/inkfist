/* Game rules only: no drawing, no page access. Both players act through command(),
   and step() always advances a fixed 1/30s. Online, two browsers run the same match from the same
   commands (net.js), so every sum here has to come out the same everywhere: + - * / and Math.sqrt are exact,
   but Math.sin, cos, pow and hypot differ between browsers. Use far() for distances and tidy() on the rest. */
(function (root) {
  'use strict';
  const DT = 1 / 30, tidy = v => Math.round(v * 1e6) / 1e6, far = (x, z) => Math.sqrt(x * x + z * z);
  const FIELD = { w: 13, d: 16.8 };          // one player's field; x=0 is the outer edge
  const PATH_HALF = 0.7, FROG_R = 0.66;
  const START_LIVES = 150, START_CASH = 650, START_INCOME = 250, PAY_EVERY = 6, ROUNDS = 100;
  /* The match rules follow Bloons TD Battles 2: the numbers above and the boosts, sends and queue below, 100 rounds as in
     its Bananza mode, and rounds that start early once the wave is gone (see nextRound). WAVE_TIME: how long a wave takes to walk in. */
  const WAVE_TIME = 7;

  // Characters in the game right now. The others are still defined below, just switched off:
  // add a name here to bring one back (frogs: tongue, farmer, dart, toad, ice; bugs: red, blue, green, wasp, snail, beetle).
  const ENABLED = { frogs: ['tongue', 'farmer'], bugs: ['red'] };

  /* Maps. Positions are on one player's field; the other player's is a mirror image.
     path: corners, rounded off by `bend`. trees and props block building, water does not. */
  const lap = (cx, cz, r, from, to) => { const out = []; for (let i = 0, n = 24 * Math.abs(to - from); i <= n; i++) { const a = (from + (to - from) * i / n) * 2 * Math.PI; out.push([tidy(cx + Math.cos(a) * r), tidy(cz + Math.sin(a) * r)]); } return out; };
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
    const line = (a, b) => { const n = Math.max(1, Math.ceil(far(b[0] - a[0], b[1] - a[1]) / 0.1)); for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
    let from = corners[0];
    for (let i = 1; i < corners.length - 1; i++) {
      const c = corners[i], p = corners[i - 1], n = corners[i + 1];
      const toward = q => { const l = far(q[0] - c[0], q[1] - c[1]), k = Math.min(bend, l / 2) / l; return [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]; };
      const a = toward(p), b = toward(n), m = Math.max(3, Math.ceil(far(b[0] - a[0], b[1] - a[1]) / .1));
      line(from, a);
      for (let k = 0; k < m; k++) { const t = k / m, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
      from = b;
    }
    line(from, corners[corners.length - 1]); pts.push(corners[corners.length - 1]);
    const dist = [0];
    for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + far(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, dist, length: dist[dist.length - 1] };
  }
  for (const m of MAPS) {
    m.track = tracePath(m.path, m.bend);
    m.blocks = m.trees.map(t => [t[0], t[1], t[2] * .8]).concat(m.props.filter(q => q[0] !== 'reeds').map(q => [q[1], q[2], q[3]]));
    const end = m.track.pts[m.track.pts.length - 1]; m.nest = [end[0], Math.min(end[1], 15.9)]; m.blocks.push([m.nest[0], m.nest[1], 1.2]);
  }
  // Water is for looks: a frog there just gets a lily pad to sit on.
  function inWater(map, x, z) {
    if (map.water.some(w => far((x - w[0]) / w[2], (z - w[1]) / w[3]) < .98)) return true;
    const q = map.stream; if (!q) return false;
    return q.pts.some((b, i) => { if (!i) return false; const a = q.pts[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return far(a[0] + dx * t - x, a[1] + dz * t - z) < q.width * .5; });
  }
  function pathAt(map, d) {
    const { pts, dist, length } = map.track;
    if (d <= 0) return pts[0]; if (d >= length) return pts[pts.length - 1];
    let lo = 0, hi = dist.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (dist[m] <= d) lo = m; else hi = m; }
    const t = (d - dist[lo]) / (dist[hi] - dist[lo] || 1);
    return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t];
  }

  /* Any bug can also be camo, armoured, or both. Only frogs that see camo can aim at a camo bug (a smash still
     catches one by luck), and licks bounce off an armoured one unless the frog breaks armour. */
  const CAMO = 1, ARMOUR = 2, CAMO_FROM = 15, ARMOUR_FROM = 20, BOTH_FROM = 45;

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
          { cost: 200, name: 'Forked tongue', info: 'Licks 1 more bug and breaks armour', add: { targets: 1 }, set: { breaks: 1 } },
          { cost: 650, name: 'Wrecking tongue', info: 'Smashes whole groups', add: { dmg: 1 }, mul: { rate: 1.05 }, set: { splash: 1.1 } },
          { cost: 2200, name: 'Boulder tongue', info: 'A bigger, much heavier smash', add: { dmg: 5 }, set: { splash: 1.4 } },
          { cost: 12000, name: 'Earthshaker', info: 'Huge smashes slow bugs', add: { dmg: 16 }, mul: { rate: .8 }, set: { splash: 2, slow: .4, slowFor: 1 } }],
        [{ cost: 110, name: 'Quick lick', info: 'Licks 20% faster', mul: { rate: 1 / 1.2 } },
          { cost: 160, name: 'Rapid lick', info: 'Licks 25% faster again', mul: { rate: .8 } },
          { cost: 550, name: 'Triple lick', info: 'Two extra tongues, each hitting harder', add: { targets: 2, dmg: 1 } },
          { cost: 2400, name: 'Dinner rush', info: 'Ability: nearby frogs lick twice as fast', add: { dmg: 2 }, mul: { rate: .75 }, set: { ability: { name: 'Dinner rush', near: 6, time: 10, wait: 45, speed: 2, dmg: 0 } } },
          { cost: 13000, name: 'Golden buffet', info: 'Three more tongues, stronger ability', add: { dmg: 9, targets: 3 }, set: { ability: { name: 'Golden buffet', near: 14, time: 14, wait: 40, speed: 2.5, dmg: 4 } } }],
        [{ cost: 90, name: 'Long tongue', info: 'Reaches further', add: { range: .5 } },
          { cost: 190, name: 'Keen eyes', info: 'Sees camo bugs, hits harder', add: { range: .4, dmg: 1 }, set: { sees: 1 } },
          { cost: 600, name: 'Harpoon tongue', info: 'Long reach and big damage', add: { range: .7, dmg: 4 } },
          { cost: 2200, name: 'Bullseye', info: 'Every 4th lick hits 4x harder', add: { dmg: 6 }, mul: { rate: .7 }, set: { crit: 4, critBy: 4 } },
          { cost: 13000, name: 'Bug hunter', info: 'Enormous damage and reach', add: { dmg: 28, range: 1 }, mul: { rate: .7 }, set: { crit: 3 } }]] },
    /* The Farmer works like the Banana Farm: he never fights, he grows gold lilies that have to be picked up before they wilt.
       grows a round, worth each, lasts in seconds. The first two tiers of each path cost and give what theirs do; the later ones
       are toned down, because a match here is 100 rounds long. foot: his size on the ground. limit: how many a player can own. */
    farmer: { name: 'Farmer Frog', color: 0xffc12e, info: 'Grows gold lilies: pick them up for cash', cost: 1000, foot: .98, limit: 2,
      base: { grows: 3, worth: 40, lasts: 15, range: 1.7, resale: .7 }, paths: [
        [{ cost: 550, name: 'More lilies', info: 'Grows 2 more lilies every round', add: { grows: 2 } },
          { cost: 550, name: 'Full pond', info: 'Grows 2 more lilies again', add: { grows: 2 } },
          { cost: 2750, name: 'Lily plantation', info: 'Two ponds: 16 lilies every round', set: { grows: 12 } },
          { cost: 8500, name: 'Greenhouse', info: 'Grows 5 big crates worth $260 each', set: { grows: 1, worth: 260, crate: 1 } },
          { cost: 24000, name: 'Golden dome', info: 'His crates are worth $560 each', set: { worth: 560 } }],
        [{ cost: 200, name: 'Long bloom', info: 'Lilies last twice as long', add: { lasts: 15 } },
          { cost: 700, name: 'Rich lilies', info: 'Everything he grows is worth 25% more', mul: { worth: 1.25 } },
          { cost: 3300, name: 'Lily bank', info: 'Saves it all up and adds 15% every round. Empty it when you like', set: { bank: 5000, extra: 250 } },
          { cost: 6000, name: 'Big loan', info: 'Ability: $6,000 now, paid back out of half your income', set: { bank: 8000, extra: 450, ability: { name: 'Big loan', loan: 6000, debt: 1, wait: 90 } } },
          { cost: 20000, name: 'Golden vault', info: 'The money is a gift now, and the bank holds twice as much', set: { bank: 16000, extra: 900, ability: { name: 'Golden gift', loan: 6000, wait: 60 } } }],
        [{ cost: 400, name: 'Good soil', info: 'His other two paths cost 20% less', set: { cheaper: .8 } },
          { cost: 240, name: 'Second harvest', info: 'Wilted lilies still pay half, and he sells for more', set: { salvage: .5 }, add: { resale: .1 } },
          { cost: 2800, name: 'Market stall', info: 'Sells 14 lilies a round for you, no picking up', set: { grows: 14, market: 1 } },
          { cost: 7500, name: 'Grand market', info: 'Every sale brings in twice as much', set: { worth: 85 } },
          { cost: 21000, name: 'Frog exchange', info: 'Pays a $1,600 bonus after every round', set: { bonus: 1600 } }]] },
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
  /* Heroes. One each per match, picked before it starts. They earn the same XP every round they are on the field, however
     many bugs they pop, and the XP still missing for the next level can be bought for $1 each. levels[0] is level 2.
     An ability opens at its level after a short first wait; `at` gives its numbers at a level. */
  const HEROES = {
    croaks: { name: 'Sir Croaks', color: 0x5f86c8, info: 'A knight who hits groups and breaks armour', cost: 450,
      base: { rate: .95, range: 2.6, dmg: 1, targets: 2, splash: 0 },
      levels: [
        { info: 'Longer reach', add: { range: .2 } },
        { info: 'New ability: Shield bash' },
        { info: 'His sword breaks armour and hits harder', add: { dmg: 1 }, set: { breaks: 1 } },
        { info: 'Hits 1 more bug at once', add: { targets: 1 } },
        { info: 'Swings faster', mul: { rate: .85 } },
        { info: 'Sees camo bugs', set: { sees: 1 } },
        { info: 'Hits much harder', add: { dmg: 2 } },
        { info: 'Longer reach, hits 1 more bug', add: { targets: 1, range: .2 } },
        { info: 'New ability: Royal charge' },
        { info: 'Hits much harder', add: { dmg: 3 } },
        { info: 'Swings faster', mul: { rate: .85 } },
        { info: 'Shield bash is ready sooner' },
        { info: 'Hits much harder', add: { dmg: 4 } },
        { info: 'Hits 2 more bugs at once', add: { targets: 2 } },
        { info: 'Swings faster', mul: { rate: .85 } },
        { info: 'Royal charge is ready sooner' },
        { info: 'Hits much harder', add: { dmg: 7 } },
        { info: 'Longer reach, hits 2 more bugs', add: { targets: 2, range: .4 } },
        { info: 'Champion: everything he does is stronger', add: { dmg: 14 }, mul: { rate: .85 } }],
      abilities: [
        { id: 'bash', name: 'Shield bash', level: 3, first: 12, info: 'Knocks every bug near him back down the path', at: n => ({ wait: n >= 13 ? 30 : 40, near: 3.2, dmg: n, push: 3 + n * .1 }) },
        { id: 'charge', name: 'Royal charge', level: 10, first: 20, info: 'He runs the whole path from your eggs, smashing every bug he meets', at: n => ({ wait: n >= 17 ? 45 : 60, dmg: n * n }) }] }
  };
  const HERO_XP = [170, 240, 380, 540, 700, 980, 1280, 1540, 1620, 1760, 1780, 1830, 1820, 1890, 1860, 1830, 1920, 1880, 1960], TOP_LEVEL = 20;   // to level 2, 3 ... 20
  const roundXp = r => Math.min(440, 90 + 22 * r), LEAP = .4, CHARGE = 11, KNOCK = 13;   // the leap to and from the path in seconds, then speeds
  const HERO_NEEDS = HERO_XP.reduce((a, n) => a.concat(a[a.length - 1] + n), [0]);   // all the XP a level takes
  const heroXp = (side, f) => side.hero.got + f.bought;
  const levelCost = (side, f) => f.level >= TOP_LEVEL ? 0 : HERO_NEEDS[f.level] - heroXp(side, f);
  const heroOf = side => side.frogs.find(f => f.level);
  const FROGS = Object.fromEntries(ENABLED.frogs.map(f => [f, ALL_FROGS[f]]));
  for (const d of Object.values(FROGS)) if (d.levels) { const { cost, ...base } = d.levels[0]; Object.assign(d, { cost, base, paths: [d.levels.slice(1).map(({ cost, name, ...set }) => ({ cost, name, info: '', set }))] }); }
  const defOf = type => FROGS[type] || HEROES[type];
  const statsFor = (type, tiers) => improve(FROGS[type].base, FROGS[type].paths.flatMap((p, i) => p.slice(0, tiers[i])));
  const heroStats = (type, level) => improve(HEROES[type].base, HEROES[type].levels.slice(0, level - 1));
  function improve(base, own) {
    const st = Object.assign({}, base);
    for (const u of own) Object.assign(st, u.set);
    for (const u of own) for (const k in u.add) st[k] += u.add[k];
    for (const u of own) for (const k in u.mul) st[k] *= u.mul[k];
    return st;
  }
  // What can be bought next on a path: { next } or { why: 'max' | 'closed' | 'taken' }.
  function upgradeOn(g, s, f, path) {
    if (f.level) return { why: 'max' };
    const t = f.tiers, next = (FROGS[f.type].paths[path] || [])[t[path]], others = t.filter((_, i) => i !== path);
    if (!next) return { why: 'max' };
    if (!t[path] && others.filter(n => n > 0).length > 1 || t[path] >= 2 && others.some(n => n > 2)) return { why: 'closed' };
    const less = f.st.cheaper && path < 2 ? Math.round(next.cost * f.st.cheaper / 5) * 5 : 0;
    if (t[path] === 4 && g.sides[s].frogs.some(q => q !== f && q.type === f.type && q.tiers[path] === 5)) return { why: 'taken' };
    return { next: less ? Object.assign({}, next, { cost: less }) : next };
  }
  const sellFor = f => Math.floor(f.spent * (f.st.resale || .7));
  const sizeOf = type => { const d = defOf(type); return d && d.foot || FROG_R; }, full = (side, type) => { const n = defOf(type).limit; return !!n && side.frogs.filter(f => f.type === type).length >= n; };
  /* Farming. Lilies come up over the first GROW_TIME seconds of a round and lie around the farm until they are picked up or wilt.
     gain() is for income of every kind: while there is a debt, half of it goes there. */
  const GROW_TIME = 10, INTEREST = .15, AROUND = [[.2, 1.5], [-1.4, .7], [1.45, .6], [-.7, 1.55], [1.1, 1.35], [-1.6, -.3], [1.65, -.35], [-1.25, 1.3], [.7, 1.75], [-.25, 1.85], [1.75, .2], [-1.8, .3]];
  function gain(side, n) { const back = side.debt > 0 ? Math.min(side.debt, Math.floor(n / 2)) : 0; side.debt -= back; side.cash += n - back; }
  function earn(g, s, f, n, x, z, how) { gain(g.sides[s], n); f.earned += n; g.events.push({ e: 'earn', s, id: f.id, x, z, n, how }); }
  function empty(g, s, f) { const n = f.bank; f.bank = 0; if (n > 0) earn(g, s, f, n, f.x, f.z, 'bank'); }
  function grow(g, s, f) {
    const side = g.sides[s], st = f.st; if (f.crop <= 0 || (f.cd -= DT) > 0) return;
    const n = Math.floor(st.worth); f.crop--; f.cd += GROW_TIME / st.grows;
    if (st.bank) { f.bank = Math.min(st.bank, f.bank + n); if (f.bank >= st.bank && st.salvage) empty(g, s, f); }
    else if (st.market) earn(g, s, f, n, f.x, f.z, 'market');
    else { const p = AROUND[f.grown++ % AROUND.length], x = Math.max(.4, Math.min(FIELD.w - .4, f.x + p[0])), z = Math.max(.4, Math.min(FIELD.d - .4, f.z + p[1])); side.lilies.push({ id: g.nextId++, by: f.id, x, z, fx: f.x, fz: f.z, n, t: st.lasts, life: st.lasts, crate: st.crate || 0, half: st.salvage || 0 }); g.events.push({ e: 'grow', s, id: f.id, x: f.x, z: f.z }); }
  }
  // a lily picked up, or the half that a wilted one still brings
  function pick(g, s, q, share, how) { const side = g.sides[s], n = Math.floor(q.n * share), f = side.frogs.find(f => f.id === q.by); q.gone = true; if (f) f.earned += n; gain(side, n); g.events.push({ e: 'earn', s, id: q.id, x: q.x, z: q.z, n, how }); }
  // between two rounds: the bank's interest, the exchange's bonus, and a new crop
  function harvest(g, s) {
    for (const f of g.sides[s].frogs) if (f.st.grows) {
      const st = f.st; if (g.round && st.bank) { f.bank = Math.min(st.bank, Math.floor((f.bank + st.extra) * (1 + INTEREST))); if (f.bank >= st.bank && st.salvage) empty(g, s, f); }
      if (g.round && st.bonus) earn(g, s, f, st.bonus, f.x, f.z, 'bonus');
      f.crop += st.grows; f.cd = Math.max(f.cd, .6);
    }
  }
  const AIMS = ['First', 'Last', 'Close', 'Strong'];

  // Sends: bugs you pay to put on the other player's track. They raise your income for good.
  const SENDS = [
    { id: 'red',    name: 'Red ants',   count: 6, gap: .3,  cost: 40,   income: 2,  round: 1 },
    { id: 'camo',   type: 'red', mod: CAMO,   name: 'Camo ants',     count: 6, gap: .3, cost: 80, income: 2, round: 12 },
    { id: 'armour', type: 'red', mod: ARMOUR, name: 'Armoured ants', count: 6, gap: .3, cost: 80, income: 2, round: 18 },
    { id: 'blue',   name: 'Blue ants',  count: 6, gap: .3,  cost: 80,   income: 4,  round: 2 },
    { id: 'green',  name: 'Green ants', count: 6, gap: .3,  cost: 120,  income: 6,  round: 3 },
    { id: 'wasp',   name: 'Wasps',      count: 5, gap: .3,  cost: 170,  income: 8,  round: 5 },
    { id: 'snail',  name: 'Snails',     count: 2, gap: .7,  cost: 350,  income: 12, round: 8 },
    { id: 'beetle', name: 'Beetle',     count: 1, gap: 1,   cost: 1100, income: 0,  round: 11 }
  ].map(d => Object.assign({ type: d.id, mod: 0 }, d)).filter(d => ENABLED.bugs.includes(d.type));
  const MAX_QUEUE = 6;
  const BOOSTS = 3, BOOST_TIME = 12, FROG_BOOST = 5 / 3, BUG_BOOST = 1.25, FROG_WAIT = 40, BUG_WAIT = 30, FIRST_WAIT = 20, TOUGH = 1100, CURVE = 1.7;   // bugs in round 100 are TOUGH times tougher; CURVE is how late the climb comes   // uses per match, seconds, speed-ups, seconds from one use to the next, and before the first frog boost

  const ONE_BUG = ENABLED.bugs.length === 1;
  // How many times tougher bugs are in a round: a steady climb over all 100 rounds.
  const toughness = r => tidy(1 + (ONE_BUG ? TOUGH : 15) * Math.pow(Math.max(0, r - 1) / (ROUNDS - 1), CURVE));
  // What a send costs and earns now: sent bugs are as tough as the round's own, so the price climbs too.
  function sendPrice(d, r) { const k = Math.sqrt(Math.sqrt(toughness(r))); return { cost: Math.round(d.cost * k * k * k / 5) * 5, income: d.income ? d.income + Math.floor(r / 10) : 0 }; }
  function wave(r) {
    if (ONE_BUG) {
      // every so often part of the wave is camo, armoured or both, and that part grows
      const n = Math.round(8 + r * .32) * (r > ROUNDS ? 3 : 1), part = Math.round(n * (.2 + r * .002)), out = [];
      if (r >= CAMO_FROM && r % 3 === 0) out.push([part, CAMO]);
      if (r >= ARMOUR_FROM && r % 4 === 0) out.push([part, ARMOUR]);
      if (r >= BOTH_FROM && r % 10 === 5) out.push([Math.round(part / 2), CAMO | ARMOUR]);
      out.unshift([n - out.reduce((a, q) => a + q[0], 0), 0]);
      const gap = Math.min(.7, WAVE_TIME * (r > ROUNDS ? 3 : 1) / n); let before = 0;
      return out.map(([k, mod]) => { const q = [ENABLED.bugs[0], k, gap, mod, before * gap]; before += k; return q; });   // one group after another
    }
    const fixed = [null,
      [['red', 10, .8]], [['red', 16, .55]], [['blue', 10, .7]], [['blue', 14, .5]], [['green', 12, .6]],
      [['wasp', 8, .7]], [['green', 22, .4]], [['snail', 3, 2], ['blue', 12, .5]], [['wasp', 18, .4]], [['snail', 7, 1.3]]];
    if (fixed[r]) return fixed[r];
    return [['beetle', Math.max(1, Math.floor((r - 9) / 2)), 3], ['snail', r - 5, .9], ['wasp', r * 2, .3]];
  }

  function createGame(mapIndex, heroes) {
    const side = s => ({ hero: { type: heroes && heroes[s] || 'croaks', got: 0, wait: [0, 0], run: null }, cash: START_CASH, income: START_INCOME, lives: START_LIVES, frogs: [], lilies: [], debt: 0, bugs: [], shots: [], spawns: [], sends: [], sendT: 0, frogBoosts: BOOSTS, bugBoosts: BOOSTS, frogBoostT: 0, bugBoostT: 0, frogBoostW: FIRST_WAIT, bugBoostW: 0, clearT: 0, popped: 0, sent: 0 });
    return { map: MAPS[mapIndex || 0], t: 0, round: 0, roundT: 6, since: 0, sudden: false, payT: PAY_EVERY, sides: [side(0), side(1)], winner: null, nextId: 1, events: [] };
  }

  function canPlace(g, s, x, z, type) {
    const R = type ? sizeOf(type) : FROG_R;
    if (x < R || z < R || x > FIELD.w - R || z > FIELD.d - R) return false;
    for (const p of g.map.track.pts) if (far(p[0] - x, p[1] - z) < PATH_HALF + R * .8) return false;
    if (g.map.blocks.some(b => far(b[0] - x, b[1] - z) < b[2] + R * .5)) return false;
    return !g.sides[s].frogs.some(f => far(f.x - x, f.z - z) < R + sizeOf(f.type));
  }

  /* Every player action. allowed() says whether it could be done now (it also has to stand up to anything
     another player's browser may send), command() does it and returns true, or returns false. */
  function allowed(g, s, c) {
    if (!g || g.winner !== null || !c) return false;
    const me = g.sides[s], frog = Number.isInteger(c.frog) && me.frogs.find(f => f.id === c.frog), own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
    switch (c.do) {
      case 'place': return (own(FROGS, c.type) || own(HEROES, c.type) && me.hero.type === c.type && !heroOf(me)) && Number.isFinite(c.x) && Number.isFinite(c.z) && me.cash >= defOf(c.type).cost && !full(me, c.type) && canPlace(g, s, c.x, c.z, c.type);
      case 'upgrade': { const p = c.path || 0; if (!frog || frog.level || !Number.isInteger(p) || p < 0 || p >= frog.tiers.length) return false; const next = upgradeOn(g, s, frog, p).next; return !!next && me.cash >= next.cost; }
      case 'sell': return !!frog;
      case 'aim': return !!frog && !frog.st.grows;
      case 'grab': return Array.isArray(c.ids) && c.ids.length < 60 && c.ids.some(id => me.lilies.some(q => q.id === id));
      case 'empty': return !!frog && frog.bank > 0;
      case 'level': return !!frog && frog.level > 0 && frog.level < TOP_LEVEL && me.cash >= levelCost(me, frog);
      case 'camo': return !!frog && !!frog.st.sees;
      case 'ability': if (frog && frog.level) { const q = Number.isInteger(c.n) && HEROES[frog.type].abilities[c.n]; return !!q && frog.level >= q.level && !(me.hero.wait[c.n] > 0) && !me.hero.run; } return !!frog && !!frog.st.ability && !(frog.wait > 0) && !(frog.st.ability.debt && me.debt > 0);
      case 'send': { const d = SENDS.find(x => x.id === c.id); return !!d && g.round >= d.round && me.cash >= sendPrice(d, g.round).cost && me.sends.length < MAX_QUEUE; }
      case 'frogBoost': case 'bugBoost': return me[c.do + 's'] > 0 && !(me[c.do + 'W'] > 0);
      case 'quit': return true;
    }
    return false;
  }
  function command(g, s, c) {
    if (!allowed(g, s, c)) return false;
    const me = g.sides[s], frog = me.frogs.find(f => f.id === c.frog);
    if (c.do === 'place' && HEROES[c.type]) {
      const cost = HEROES[c.type].cost, f = { id: g.nextId++, type: c.type, x: c.x, z: c.z, tiers: [0, 0, 0], level: 1, bought: 0, st: heroStats(c.type, 1), cd: .5, spent: cost, aim: 0, licks: 0, pops: 0, wait: 0, rushT: 0, rush: null };
      me.cash -= cost; me.frogs.push(f); g.events.push({ e: 'place', s, id: f.id, x: f.x, z: f.z }); levelUp(g, s, f, true);
    } else if (c.do === 'level') {
      const cost = levelCost(me, frog); me.cash -= cost; frog.spent += cost; frog.bought += cost; levelUp(g, s, frog);
    } else if (c.do === 'camo') { frog.camo = !frog.camo;
    } else if (c.do === 'place') {
      const cost = FROGS[c.type].cost, tiers = FROGS[c.type].paths.map(() => 0), f = { id: g.nextId++, type: c.type, x: c.x, z: c.z, tiers, st: statsFor(c.type, tiers), cd: .5, spent: cost, aim: 0, licks: 0, pops: 0, wait: 0, rushT: 0, rush: null };
      if (f.st.grows) Object.assign(f, { cd: 0, crop: 0, grown: 0, earned: 0, bank: 0 });
      me.cash -= cost; me.frogs.push(f); g.events.push({ e: 'place', s, id: f.id, x: f.x, z: f.z });
    } else if (c.do === 'grab') { for (const q of me.lilies) if (c.ids.includes(q.id)) pick(g, s, q, 1, 'pick'); me.lilies = me.lilies.filter(q => !q.gone);
    } else if (c.do === 'empty') { empty(g, s, frog);
    } else if (c.do === 'upgrade') {
      const p = c.path || 0, next = upgradeOn(g, s, frog, p).next;
      me.cash -= next.cost; frog.spent += next.cost; frog.tiers[p]++; frog.st = statsFor(frog.type, frog.tiers);
      g.events.push({ e: 'upgrade', s, id: frog.id, x: frog.x, z: frog.z });
    } else if (c.do === 'sell') {
      if (frog.bank > 0) empty(g, s, frog);
      me.cash += sellFor(frog); me.frogs.splice(me.frogs.indexOf(frog), 1); if (frog.level) me.hero.run = null; g.events.push({ e: 'sell', s, id: frog.id, x: frog.x, z: frog.z });
    } else if (c.do === 'aim') {                                      // which bug to go for: the next choice, or the one before
      frog.aim = (frog.aim + (c.by === -1 ? AIMS.length - 1 : 1)) % AIMS.length;
    } else if (c.do === 'ability' && frog.level) {
      const q = HEROES[frog.type].abilities[c.n], now = q.at(frog.level); me.hero.wait[c.n] = now.wait; g.events.push({ e: q.id, s, id: frog.id, x: frog.x, z: frog.z });
      if (q.id === 'bash') for (const b of me.bugs.slice()) { if (b.dead || far(b.x - frog.x, b.z - frog.z) > now.near) continue; b.push = now.push; hurt(g, s, b, now.dmg, frog, true); }
      else me.hero.run = { lead: LEAP, d: g.map.track.length, back: 0, dmg: now.dmg, hit: [] };
    } else if (c.do === 'ability' && frog.st.ability.loan) {
      const q = frog.st.ability; frog.wait = q.wait; me.cash += q.loan; if (q.debt) me.debt = q.loan; g.events.push({ e: 'earn', s, id: frog.id, x: frog.x, z: frog.z, n: q.loan, how: 'loan' });
    } else if (c.do === 'ability') {
      const q = frog.st.ability, gap = f => far(f.x - frog.x, f.z - frog.z); frog.wait = q.wait;
      const near = me.frogs.filter(f => f !== frog && f.type === frog.type && Math.max(...f.tiers) < 4).sort((a, b) => gap(a) - gap(b) || a.id - b.id).slice(0, q.near);
      for (const f of [frog, ...near]) { f.rushT = q.time; f.rush = q; }
      g.events.push({ e: 'ability', s, id: frog.id, x: frog.x, z: frog.z });
    } else if (c.do === 'send') {
      const d = SENDS.find(x => x.id === c.id), now = sendPrice(d, g.round);
      me.cash -= now.cost; me.income += now.income; me.sent += d.count;
      me.sends.push({ type: d.type, mod: d.mod, left: d.count, gap: d.gap });
    } else if (c.do === 'quit') { g.winner = 1 - s; g.quit = true; g.events.push({ e: 'end' }); }
    else { me[c.do + 's']--; me[c.do + 'T'] = BOOST_TIME; me[c.do + 'W'] = c.do === 'frogBoost' ? FROG_WAIT : BUG_WAIT; }
    return true;
  }

  // Brings a hero up to the level its XP is worth. Bought XP is lost when it is sold, earned XP is kept for the next time.
  function levelUp(g, s, f, quiet) {
    const me = g.sides[s], was = f.level; while (f.level < TOP_LEVEL && heroXp(me, f) >= HERO_NEEDS[f.level]) f.level++;
    if (f.level === was) return; f.st = heroStats(f.type, f.level);
    HEROES[f.type].abilities.forEach((q, i) => { if (was < q.level && f.level >= q.level) me.hero.wait[i] = Math.max(me.hero.wait[i], q.first); });
    if (!quiet) g.events.push({ e: 'level', s, id: f.id, x: f.x, z: f.z, n: f.level });
  }
  // The charge: he leaps to the eggs, runs the path towards the bugs, hits each of them once and leaps home.
  function charge(g, s, f) {
    const me = g.sides[s], q = me.hero.run;
    if (q.lead > 0) { q.lead -= DT; return; }
    if (q.d <= .3) { q.back += DT; if (q.back >= LEAP) me.hero.run = null; return; }
    const from = q.d; q.d = Math.max(.3, q.d - CHARGE * DT);
    for (const b of me.bugs.slice()) { if (b.dead || b.d > from + .6 || b.d < q.d - .6 || q.hit.includes(b.id) || q.hit.includes(b.from)) continue; q.hit.push(b.id, b.from || b.id); hurt(g, s, b, q.dmg, f, true); if (!b.dead) b.push = Math.max(b.push || 0, .8); }
  }

  function addBug(g, side, type, d, mod) {
    const k = toughness(g.round), b = BUGS[type], p = pathAt(g.map, d);
    side.bugs.push({ id: g.nextId++, type, mod: mod || 0, d, x: p[0], z: p[1], hp: Math.max(1, Math.round(b.hp * k)), speed: b.speed * (1 + g.round * .003), v: b.speed, slow: 1, slowT: 0 });
  }
  // Extra damage carries on into the next shell.
  function hurt(g, s, bug, dmg, by, breaks) {
    const side = g.sides[s], def = BUGS[bug.type];
    if (bug.dead) return;
    if (bug.mod & ARMOUR && by && !by.st.breaks && !breaks) { g.events.push({ e: 'bounce', s, id: bug.id, x: bug.x, z: bug.z }); return; }
    if (dmg < bug.hp) { bug.hp -= dmg; g.events.push({ e: 'hit', s, id: bug.id }); return; }
    const over = dmg - bug.hp;
    bug.dead = true; if (!g.sudden) side.cash += def.pay; side.popped++; if (by) by.pops++;
    g.events.push({ e: 'pop', s, id: bug.id, x: bug.x, z: bug.z, color: def.color, big: def.size > .5 });
    if (def.into) for (let i = 0; i < def.into[0]; i++) {
      addBug(g, side, def.into[1], Math.max(0, bug.d - i * .45), bug.mod);
      const kid = side.bugs[side.bugs.length - 1]; kid.slow = bug.slow; kid.slowT = bug.slowT; kid.from = bug.from || bug.id; kid.sent = bug.sent;
      if (over > 0) hurt(g, s, kid, over, by, breaks);
    }
  }

  function fire(g, s, f) {
    const side = g.sides[s], st = f.st;
    const near = side.bugs.filter(b => !b.dead && b.d > .5 && (st.sees || !(b.mod & CAMO)) && far(b.x - f.x, b.z - f.z) <= st.range);
    if (!near.length) return false;
    const off = b => far(b.x - f.x, b.z - f.z), aim = AIMS[f.aim], stuck = b => !st.breaks && b.mod & ARMOUR ? 1 : 0;   // bugs it can hurt go first
    const plain = b => f.camo && !(b.mod & CAMO) ? 1 : 0;
    near.sort((a, b) => stuck(a) - stuck(b) || plain(a) - plain(b) || (aim === 'Last' ? a.d - b.d : aim === 'Close' ? off(a) - off(b) : aim === 'Strong' ? b.hp - a.hp : 0) || b.d - a.d || a.id - b.id);
    const b = near[0], ev = { e: 'fire', s, id: f.id, type: f.type, x: f.x, z: f.z, tx: b.x, tz: b.z };
    if (f.level) {                                                    // one swing through several bugs
      g.events.push(Object.assign(ev, { reach: st.range })); for (const t of near.slice(0, st.targets)) hurt(g, s, t, st.dmg, f); return true;
    }
    if (f.type === 'tongue') {
      const crit = st.crit && ++f.licks % st.crit === 0, dmg = (st.dmg + (f.rushT > 0 ? f.rush.dmg : 0)) * (crit ? st.critBy : 1), hit = new Set();
      for (const t of near.slice(0, st.targets)) {
        g.events.push(Object.assign({}, ev, { tx: t.x, tz: t.z, crit, splash: st.splash }));
        hit.add(t); if (st.splash) for (const b of side.bugs) if (!b.dead && far(b.x - t.x, b.z - t.z) < st.splash) hit.add(b);   // each bug is hit once per lick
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
      const V = 13, aim = pathAt(g.map, b.d + b.v * far(b.x - f.x, b.z - f.z) / V);
      const a = Math.atan2(aim[1] - f.z, aim[0] - f.x);
      for (let i = 0; i < st.shots; i++) {
        const q = a + (i - (st.shots - 1) / 2) * .22;
        side.shots.push({ id: g.nextId++, kind: 'dart', x: f.x, z: f.z, vx: Math.cos(q) * V, vz: Math.sin(q) * V, t: 0, T: (st.range + 1) / V, dmg: st.dmg, pierce: st.pierce, hit: [] });
      }
    }
    return true;
  }

  function startRound(g) {
    if (!g.sudden) for (const s of [0, 1]) harvest(g, s);
    if (g.round) g.sides.forEach((p, s) => { const f = heroOf(p); if (f) { p.hero.got += roundXp(g.round); levelUp(g, s, f); } });
    g.round++; g.since = 0;
    for (const p of g.sides) { p.clearT = 0; for (const [type, left, gap, mod, wait] of wave(g.round)) p.spawns.push({ type, left, gap, mod: mod || 0, t: wait || 0 }); }
    g.events.push({ e: 'round', n: g.round });
  }
  /* A round is over 2 s after its bugs are gone on both sides, 4 s after they are gone on one side (both only once
     5.5 s have passed since the last one walked in), or 1.5 s per round number + 8.5 s after that whatever is left. */
  function roundOver(g) {
    if (g.sides.some(p => p.spawns.length)) return false;
    g.since += DT; for (const p of g.sides) p.clearT = p.bugs.some(b => !b.sent) ? 0 : p.clearT + DT;
    const [a, b] = g.sides.map(p => p.clearT);
    return g.since >= g.round * 1.5 + 8.5 || g.since >= 5.5 && (Math.min(a, b) >= 2 || Math.max(a, b) >= 4);
  }

  function step(g) {
    if (g.winner !== null) return;
    g.t += DT;
    if ((g.payT -= DT) <= 0) { g.payT += PAY_EVERY; if (!g.sudden) for (const p of g.sides) gain(p, p.income); }
    if (!g.round) { if ((g.roundT -= DT) <= 0) startRound(g); }
    else if (!g.sudden && roundOver(g)) {
      const [a, b] = g.sides;
      if (g.round < ROUNDS) startRound(g);
      else if (a.lives !== b.lives) { g.winner = a.lives > b.lives ? 0 : 1; g.events.push({ e: 'end' }); return; }
      else { g.sudden = true; a.lives = b.lives = 1; startRound(g); g.events.push({ e: 'sudden' }); }   // level: one more huge wave, no more income, first leak loses
    }
    for (const p of g.sides) { p.frogBoostT = Math.max(0, p.frogBoostT - DT); p.bugBoostT = Math.max(0, p.bugBoostT - DT); p.frogBoostW = Math.max(0, p.frogBoostW - DT); p.bugBoostW = Math.max(0, p.bugBoostW - DT); }
    for (let s = 0; s < 2; s++) {
      const side = g.sides[s], foe = g.sides[1 - s];
      for (const w of side.spawns) if ((w.t -= DT) <= 0) { addBug(g, side, w.type, 0, w.mod); w.left--; w.t += w.gap; }
      side.spawns = side.spawns.filter(w => w.left > 0);
      if (side.sends.length && (side.sendT -= DT) <= 0) {
        const q = side.sends[0]; addBug(g, foe, q.type, 0, q.mod); foe.bugs[foe.bugs.length - 1].sent = true; side.sendT = q.gap;
        if (--q.left <= 0) side.sends.shift();
      }
      for (const b of side.bugs) {
        if (b.slowT > 0) b.slowT -= DT;
        b.v = b.speed * (b.slowT > 0 ? b.slow : 1) * (b.sent && foe.bugBoostT > 0 ? BUG_BOOST : 1);   // speed right now
        if (b.push > 0) { const k = Math.min(b.push, KNOCK * DT, Math.max(0, b.d - .6)); b.d -= k; b.push = k > 0 ? b.push - k : 0; b.v = 0; } else b.d += b.v * DT;
        const p = pathAt(g.map, b.d); b.x = p[0]; b.z = p[1];
        if (b.d >= g.map.track.length) { b.dead = true; side.lives = Math.max(0, side.lives - BUGS[b.type].leak); g.events.push({ e: 'leak', s, id: b.id }); }
      }
      side.hero.wait = side.hero.wait.map(w => Math.max(0, w - DT));
      for (const f of side.frogs) {
        if (f.level && side.hero.run) { charge(g, s, f); continue; }
        if (f.st.grows) { f.wait = Math.max(0, f.wait - DT); if (!g.sudden) grow(g, s, f); continue; }
        f.wait = Math.max(0, f.wait - DT); f.rushT = Math.max(0, f.rushT - DT);
        if ((f.cd -= DT * (side.frogBoostT > 0 ? FROG_BOOST : 1) * (f.rushT > 0 ? f.rush.speed : 1)) <= 0) f.cd = fire(g, s, f) ? f.cd + f.st.rate : 0;   // carry the remainder, so small speed-ups count
      }
      for (const q of side.lilies) if ((q.t -= DT) <= 0) { if (q.half && !g.sudden) pick(g, s, q, q.half, 'half'); q.gone = true; }
      side.lilies = side.lilies.filter(q => !q.gone);
      for (const q of side.shots) {
        q.t += DT;
        if (q.kind === 'mud') {
          const k = Math.min(1, q.t / q.T); q.x = q.sx + (q.tx - q.sx) * k; q.z = q.sz + (q.tz - q.sz) * k;
          if (k >= 1) { q.dead = true; g.events.push({ e: 'boom', s, x: q.x, z: q.z, r: q.splash });
            for (const b of side.bugs.slice()) if (far(b.x - q.x, b.z - q.z) < q.splash) hurt(g, s, b, q.dmg); }
        } else {
          q.x += q.vx * DT; q.z += q.vz * DT; if (q.t >= q.T) q.dead = true;
          for (const b of side.bugs.slice()) {
            // one dart never hits a bug and then the shell it just shed
            if (q.dead || b.dead || q.hit.includes(b.id) || q.hit.includes(b.from)) continue;
            if (far(b.x - q.x, b.z - q.z) < BUGS[b.type].size + .15) { q.hit.push(b.id, b.from || b.id); hurt(g, s, b, q.dmg); if (--q.pierce <= 0) q.dead = true; }
          }
        }
      }
      side.shots = side.shots.filter(q => !q.dead);
      side.bugs = side.bugs.filter(b => !b.dead);
    }
    const [a, b] = g.sides;
    const over = g.sudden && g.sides.every(p => !p.spawns.length && !p.bugs.length && !p.sends.length);   // both held out: a draw
    if (a.lives <= 0 || b.lives <= 0 || over) { g.winner = a.lives === b.lives ? -1 : a.lives > b.lives ? 0 : 1; g.events.push({ e: 'end' }); }
  }

  /* Practice opponent. Plays through command() just like a person. */
  for (const m of MAPS) {
    m.spots = [];
    for (let x = 1; x <= 12; x += .7) for (let z = 1; z <= 15.6; z += .7) {
      if (canPlace({ map: m, sides: [{ frogs: [] }] }, 0, x, z)) m.spots.push({ x, z, cover: m.track.pts.filter(p => far(p[0] - x, p[1] - z) < 2.9).length });
    }
    m.spots.sort((a, b) => b.cover - a.cover);
  }
  const ORDER = ['tongue', 'dart', 'tongue', 'toad', 'ice', 'dart', 'toad', 'tongue', 'dart', 'toad'].filter(f => FROGS[f]);
  const MIXES = [[0, 2], [2, 0], [1, 2], [1, 0]];   // main and side path of each new frog: between them they see camo and break armour
  function createBot(skill, random) {
    const rnd = random || Math.random, plans = {}, from = Math.floor(rnd() * 4); let wait = 1, made = 0;
    // the normal bot runs up to two farms: it buys when the front is quiet, and looks after what they earn
    const plan = rnd() < .5 ? [0, 2] : [2, 0];
    function farmer(g, s, danger) {
      if (skill === 'easy' || !FROGS.farmer) return false; const me = g.sides[s], own = me.frogs.filter(f => f.st.grows);
      for (const f of own) if (f.bank >= f.st.bank) command(g, s, { do: 'empty', frog: f.id });
      const front = me.frogs.reduce((n, f) => n + (f.st.grows ? 0 : f.spent), 0), spent = own.reduce((n, f) => n + f.spent, 0);
      if (danger || me.lives < 100 || g.round < 5 || g.round > 80 || front < 2000 || spent > front * .55) return false;
      if (own.length < (g.round > 25 ? 2 : 1)) { if (me.cash < FROGS.farmer.cost) return rnd() < .5; const free = g.map.spots.filter(p => canPlace(g, s, p.x, p.z, 'farmer')).slice(-6), p = free[Math.floor(rnd() * free.length)]; return !!p && command(g, s, { do: 'place', type: 'farmer', x: p.x, z: p.z }); }
      for (const f of own) for (const path of [plan[1], plan[0]]) { if (path === plan[1] && f.tiers[path] >= Math.min(2, f.tiers[plan[0]] + 1)) continue; const { next } = upgradeOn(g, s, f, path); if (next && me.cash >= next.cost * 1.1) return command(g, s, { do: 'upgrade', frog: f.id, path }); }
      return false;
    }
    return function (g, s) {
      if ((wait -= DT) > 0) return;
      wait = skill === 'easy' ? 2.4 : 1.1;
      const me = g.sides[s], foe = g.sides[1 - s];
      const danger = me.bugs.some(b => b.d > g.map.track.length * .7);
      if (danger && skill !== 'easy' && me.lives < 120) command(g, s, { do: 'frogBoost' });
      if (skill !== 'easy' && me.sends.length >= 3) command(g, s, { do: 'bugBoost' });
      const ripe = me.lilies.filter(q => q.life - q.t > 1).map(q => q.id).slice(0, 40); if (ripe.length) command(g, s, { do: 'grab', ids: ripe });
      if (farmer(g, s, danger)) return;
      for (const f of me.frogs) if (f.st.ability && !f.st.grows && !f.wait && (danger || me.bugs.length > 25)) command(g, s, { do: 'ability', frog: f.id });
      const hero = heroOf(me);
      if (hero && !me.hero.run) HEROES[hero.type].abilities.forEach((q, n) => { if (me.bugs.length > 5 && (danger || n && me.bugs.length > 18 || !n && me.bugs.filter(b => far(b.x - hero.x, b.z - hero.z) < 3).length > 5)) command(g, s, { do: 'ability', frog: hero.id, n }); });
      if (!hero && me.frogs.length > (skill === 'easy' ? 2 : 0) && me.cash >= HEROES[me.hero.type].cost) {
        const free = g.map.spots.filter(p => canPlace(g, s, p.x, p.z)).slice(0, 4), p = free[Math.floor(rnd() * free.length)]; if (p) command(g, s, { do: 'place', type: me.hero.type, x: p.x, z: p.z }); return;
      }
      if (hero && skill !== 'easy' && rnd() < .12 && me.cash > levelCost(me, hero) * 2) command(g, s, { do: 'level', frog: hero.id });
      for (const f of me.frogs) if (f.st.sees && !f.camo && skill !== 'easy') command(g, s, { do: 'camo', frog: f.id });
      const mine = me.frogs.filter(f => !f.st.grows), worth = mine.reduce((n, f) => n + f.spent, 0), want = (skill === 'easy' ? .33 : .8) * (START_CASH + g.t / PAY_EVERY * (START_INCOME + me.income) / 2);
      if ((worth < want && rnd() > (skill === 'easy' ? .1 : .3)) || danger) {
        // every frog gets a main path and a side path; the least upgraded frog goes first, now and then the most upgraded
        const step = f => { const n = FROGS[f.type].paths.length, p = plans[f.id] || (plans[f.id] = n < 3 ? [0, 0] : MIXES[(from + made++) % MIXES.length]); return [p[1], p[0]].filter((q, i) => i || f.tiers[q] < Math.min(2, f.tiers[p[0]])).map(q => ({ f, path: q, next: upgradeOn(g, s, f, q).next })).find(q => q.next); };
        const total = f => f.tiers.reduce((a, b) => a + b, 0), order = rnd() < .5 ? 1 : -1;
        const up = mine.filter(f => !f.level).map(step).filter(q => q && q.next.cost <= me.cash).sort((a, b) => order * (total(a.f) - total(b.f)))[0];
        if (up && (mine.length >= 4 && rnd() < .6 || mine.length >= 14)) { command(g, s, { do: 'upgrade', frog: up.f.id, path: up.path }); return; }
        if (mine.length >= 20 || mine.length >= 9 && rnd() < .8 && !danger) return;   // saving up
        const type = ORDER[mine.length % ORDER.length];
        if (me.cash >= FROGS[type].cost) {
          const free = g.map.spots.filter(p => canPlace(g, s, p.x, p.z)).slice(0, 8), p = free[Math.floor(rnd() * free.length)];
          if (p) command(g, s, { do: 'place', type, x: p.x, z: p.z });
        }
        return;
      }
      if (skill === 'easy' && rnd() < .75) return;
      const open = SENDS.filter(d => d.round <= g.round && sendPrice(d, g.round).cost <= me.cash);
      if (open.length) command(g, s, { do: 'send', id: (!ONE_BUG && (foe.lives < 60 || rnd() < .6) ? open[open.length - 1] : open[Math.floor(rnd() * open.length)]).id });
    };
  }

  // Online: a number that is the same only if both browsers have the same match, and a copy of the match to send across.
  function check(g) {
    let h = 7; const add = v => { h = (Math.imul(h, 31) + Math.floor(v * 1000)) | 0; };
    add(g.t); add(g.round); add(g.nextId); add(g.since); add(g.winner === null ? 9 : g.winner);
    for (const p of g.sides) { add(p.hero.got); add(p.hero.wait[0]); add(p.hero.wait[1]); add(p.hero.run ? p.hero.run.d : -1); add(p.cash); add(p.income); add(p.lives); add(p.popped); for (const b of p.bugs) { add(b.id); add(b.hp); add(b.d); } add(p.debt); add(p.lilies.length); for (const f of p.frogs) { add(f.id); add(f.bank || 0); add(f.pops); add(f.level || 0); for (const t of f.tiers) add(t); } }
    return h;
  }
  const save = g => JSON.stringify(Object.assign({}, g, { map: MAPS.indexOf(g.map), events: [] }));
  const load = text => { const g = JSON.parse(text); g.map = MAPS[g.map]; return g; };

  const api = { CAMO, ARMOUR, CAMO_FROM, ARMOUR_FROM, BOTH_FROM, allowed, check, save, load, wave, ROUNDS, toughness, sendPrice, DT, FIELD, MAPS, PATH_HALF, FROG_R, START_LIVES, PAY_EVERY, BUGS, ENABLED, FROGS, HEROES, TOP_LEVEL, LEAP, CHARGE, HERO_NEEDS, roundXp, heroXp, heroOf, heroStats, levelCost, defOf, SENDS, MAX_QUEUE, BOOST_TIME, AIMS, pathAt, inWater, statsFor, upgradeOn, sellFor, sizeOf, full, INTEREST, createGame, canPlace, command, step, createBot };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(this);
