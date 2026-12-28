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
  // add a name here to bring one back (frogs: tongue, bubble, dart, drum, farmer, toad, ice; bugs: red, blue, green, wasp, snail, beetle).
  const ENABLED = { frogs: ['tongue', 'wizard', 'ninja', 'bubble', 'dart', 'chopper', 'jet', 'general', 'sabo', 'drum', 'farmer'], bugs: ['red', 'wasp', 'beetle'] };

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

  // which way the path runs at d, and the place on the path closest to a point
  function along(map, d) { const a = pathAt(map, Math.max(0, d - .5)), b = pathAt(map, d + .5), l = far(b[0] - a[0], b[1] - a[1]) || 1; return [tidy((b[0] - a[0]) / l), tidy((b[1] - a[1]) / l)]; }
  function nearestD(map, x, z) { let best = 0, v = 1e9; for (let d = 0; d < map.track.length; d += .25) { const p = pathAt(map, d), l = far(p[0] - x, p[1] - z); if (l < v) { v = l; best = d; } } return best; }

  /* Any bug can also be camo, armoured, or both. Only frogs that see camo can aim at a camo bug (a smash still
     catches one by luck), and licks bounce off an armoured one unless the frog breaks armour. */
  const CAMO = 1, ARMOUR = 2, CAMO_FROM = 15, ARMOUR_FROM = 20, BOTH_FROM = 45, BOSS_FROM = 25, KING_EVERY = 10, TOP_EACH = 6, WASP_FROM = 5, ANGRY = 1.35;

  // Bugs. A dead bug turns into `into` (count, type): that is the shell-shedding.
  // leak = eggs lost if it gets through. boss: slow and huge, and it shrugs off bubbles, soap, sleep and shoves, and half of any other slow.
  // air: it flies, so soap and every other slow does nothing to it; and once half its strength is gone it is ANGRY times faster.
  const BUGS = {
    red:    { hp: 1,   speed: 2.0, leak: 1,  pay: 1,  size: .4, color: 0xe5483b },
    blue:   { hp: 1,   speed: 2.3, leak: 2,  pay: 1,  size: .44, color: 0x3a86e0, into: [1, 'red'] },
    green:  { hp: 1,   speed: 2.6, leak: 3,  pay: 1,  size: .48, color: 0x8fd630, into: [1, 'blue'] },
    wasp:   { hp: .6,  speed: 3.3, leak: 2,  pay: 1,  size: .48, color: 0xffc928, air: true },
    snail:  { hp: 25,  speed: 1.3, leak: 12, pay: 8,  size: .72, color: 0x9a6bd1, into: [2, 'green'] },
    beetle: { hp: 7,   speed: .8,  leak: 15, pay: 20, size: 1.15, color: 0x34508c, into: [4, 'red'], boss: true },
    trojan: { hp: 5, speed: .85, leak: 6, pay: 12, size: 1.05, color: 0xb5793a, into: [7, 'red'] },               // the Saboteur's wooden frog
    king:   { hp: 5.5, speed: .75, leak: 25, pay: 60, size: 1.5, color: 0x2f9a4c, into: [6, 'red'], boss: true }     // the big one, every KING_EVERY rounds
  };

  /* Frogs. Up to three upgrade paths of five tiers: any two paths can be started, only one can go past tier 2,
     and each player can own TOP_EACH tier 5s per path. A tier can `set`, `add` to or `mul`tiply the numbers in base.
     (The switched-off frogs still use a plain list of levels, which becomes a single path.) */
  const ALL_FROGS = {
    tongue: { name: 'Tongue Frog', color: 0x4cc24a, info: 'Fast licks, short range', cost: 200,
      base: { rate: .8, range: 2.9, dmg: 1, targets: 1, splash: 0 }, paths: [
        [{ cost: 120, name: 'Wide tongue', info: 'Licks 2 bugs at once', add: { targets: 1 } },
          { cost: 200, name: 'Forked tongue', info: 'Licks 1 more bug and breaks armour', add: { targets: 1 }, set: { breaks: 1 } },
          { cost: 650, name: 'Wrecking tongue', info: 'Smashes whole groups', add: { dmg: 1 }, mul: { rate: 1.05 }, set: { splash: 1.1 } },
          { cost: 2200, name: 'Boulder tongue', info: 'A bigger, much heavier smash', add: { dmg: 5 }, set: { splash: 1.4 } },
          { cost: 12000, name: 'Earthshaker', info: 'Huge smashes, and an earthquake that stuns every 5 s', add: { dmg: 16 }, mul: { rate: .8 }, set: { super: { kind: 'quake', every: 5, r: 4.2, dmg: 70, stun: .8 }, splash: 2, slow: .4, slowFor: 1 } }],
        [{ cost: 110, name: 'Quick lick', info: 'Licks 20% faster', mul: { rate: 1 / 1.2 } },
          { cost: 160, name: 'Rapid lick', info: 'Licks 25% faster again', mul: { rate: .8 } },
          { cost: 550, name: 'Triple lick', info: 'Two extra tongues, each hitting harder', add: { targets: 2, dmg: 1 } },
          { cost: 2400, name: 'Dinner rush', info: 'Ability: nearby frogs lick twice as fast', add: { dmg: 2 }, mul: { rate: .75 }, set: { ability: { name: 'Dinner rush', near: 6, time: 10, wait: 45, speed: 2, dmg: 0 } } },
          { cost: 13000, name: 'Golden buffet', info: 'Three more tongues, and one giant golden tongue sweeps round every 4 s', add: { dmg: 9, targets: 3 }, set: { super: { kind: 'feast', every: 4, r: 4.2, dmg: 45 }, ability: { name: 'Golden buffet', near: 14, time: 14, wait: 40, speed: 2.5, dmg: 4 } } }],
        [{ cost: 90, name: 'Long tongue', info: 'Reaches further', add: { range: .5 } },
          { cost: 190, name: 'Keen eyes', info: 'Sees camo bugs, hits harder', add: { range: .4, dmg: 1 }, set: { sees: 1 } },
          { cost: 600, name: 'Harpoon tongue', info: 'Long reach and big damage', add: { range: .7, dmg: 4 } },
          { cost: 2200, name: 'Bullseye', info: 'Every 4th lick hits 4x harder', add: { dmg: 6 }, mul: { rate: .7 }, set: { crit: 4, critBy: 4 } },
          { cost: 13000, name: 'Bug hunter', info: 'Enormous damage, and shadow frogs strike 8 bugs anywhere every 4 s', add: { dmg: 28, range: 1 }, mul: { rate: .7 }, set: { super: { kind: 'shadow', every: 4, n: 8, dmg: 110 }, crit: 3 } }]] },
    /* The Farmer works like the Banana Farm: he never fights, he grows gold lilies that have to be picked up before they wilt.
       grows a round, worth each, lasts in seconds. The first two tiers of each path cost and give what theirs do; the later ones
       are toned down, because a match here is 100 rounds long. His three paths are three ways to play: the Grower is about quick hands
       (streaks, and rainbow lilies that burst), the Banker about patience (interest grows while the bank is left alone, then everything
       pays gold), and his farmhands work by themselves: ducks pick up, and a tractor mows bugs on the path for cash. foot: his size on the ground. limit: how many a player can own. */
    farmer: { name: 'Farmer Frog', color: 0xffc12e, info: 'Grows gold lilies: sweep up many in one go', cost: 1000, foot: .98, limit: 5,
      base: { grows: 3, worth: 40, lasts: 15, range: 1.7, resale: .7 }, paths: [
        [{ cost: 550, name: 'More lilies', info: 'Grows 2 more lilies every round', add: { grows: 2 } },
          { cost: 550, name: 'Full pond', info: 'Grows 2 more lilies again', add: { grows: 2 } },
          { cost: 2750, name: 'Lily plantation', info: 'Two ponds: 15 lilies every round', set: { grows: 11 } },
          { cost: 8500, name: 'Rainbow lilies', info: 'Grows 5 rainbow lilies that burst into 4 gold ones', set: { grows: 1, worth: 74, bursts: 4 } },
          { cost: 24000, name: 'Golden lotus', info: 'Everything pays far more. Ability: gold lilies rain down', set: { worth: 200, ability: { name: 'Golden rain', pour: 24, wait: 60 } } }],
        [{ cost: 200, name: 'Long bloom', info: 'Lilies last twice as long', add: { lasts: 15 } },
          { cost: 700, name: 'Rich lilies', info: 'Everything he grows is worth 25% more', mul: { worth: 1.25 } },
          { cost: 3300, name: 'Lily bank', info: 'Saves it all up. The longer you leave it, the more interest it adds', set: { bank: 5000, extra: 250 } },
          { cost: 6000, name: 'Big loan', info: 'Ability: $6,000 now, paid back out of half your income', set: { bank: 8000, extra: 450, ability: { name: 'Big loan', loan: 6000, debt: 1, wait: 90 } } },
          { cost: 20000, name: 'Golden touch', info: 'Holds twice as much. Ability: free cash, and every pop pays gold', set: { bank: 16000, extra: 1300, ability: { name: 'Golden touch', loan: 5500, touch: 12, pay: 25, most: 4500, wait: 60 } } }],
        [{ cost: 400, name: 'Good soil', info: 'His other two paths cost 20% less', set: { cheaper: .8 } },
          { cost: 350, name: 'Helper duck', info: 'A duck picks his lilies up for you', set: { ducks: 1 } },
          { cost: 2800, name: 'Tractor', info: 'Mows bugs on the path for cash. More lilies and a second duck', set: { grows: 11, ducks: 2, mow: { dmg: 4, every: .4, r: .75, speed: 1.3, pay: 3, most: 150 } } },
          { cost: 7500, name: 'Big harvester', info: 'Its spinning blades mow wider and cut armour', set: { worth: 70, mow: { dmg: 20, every: .35, r: .95, speed: 1.4, pay: 5, most: 350, breaks: 1 } } },
          { cost: 21000, name: 'Golden harvester', info: 'Mows everything, camo too, and hauls in $1,700 every round', set: { bonus: 1700, ducks: 3, mow: { dmg: 62, every: .25, r: 1.2, speed: 1.6, pay: 10, most: 800, breaks: 1, sees: 1 } } }]] },
    /* The Bubble Frog has the Ice Monkey's job. Every breath traps up to `holds` free bugs for `trap` seconds; a trapped bug hangs still, and
       when its bubble pops it takes `dmg`. Then it is too slippery to be trapped again for WET seconds, so nothing can be held for good.
       after: slowed to this for `afterFor`. burst: damage to its neighbours, `splash` wide. soft: takes this many times the damage from
       every frog while trapped and for a while after. foam: every bug in reach is slowed. cannon: throws bubbles that hit where they land.
       spikes: hurts what is trapped four times a second. */
    bubble: { name: 'Bubble Frog', color: 0x35c8dc, info: 'Holds groups of bugs, weak on tough ones', cost: 350,
      base: { rate: 1.9, range: 2.7, dmg: 1, holds: 8, trap: .9 }, paths: [
        [{ cost: 100, name: 'Soapy feet', info: 'Bugs stay slow after their bubble pops', set: { after: .7, afterFor: 2 } },
          { cost: 350, name: 'Slippery soap', info: 'Sees camo bugs and breaks armour', set: { sees: 1, breaks: 1 } },
          { cost: 1500, name: 'Splash pop', info: 'Bubbles burst and hurt every bug close by', add: { dmg: 2 }, set: { burst: 1, splash: .9 } },
          { cost: 2700, name: 'Thin skin', info: 'Trapped bugs take 25% more damage from all your frogs', add: { dmg: 4 }, set: { burst: 3, splash: .95, soft: 1.25 } },
          { cost: 16000, name: 'Acid bubbles', info: 'Bursts are huge, and acid rains on 4 groups every 5 s', add: { dmg: 24 }, set: { super: { kind: 'acid', every: 5, n: 4, r: 1.5, dmg: 55 }, burst: 10, splash: 1.2, soft: 1.5 } }],
        [{ cost: 225, name: 'Quick breath', info: 'Blows 33% faster, and bubbles last longer', add: { trap: .3 }, mul: { rate: .75 } },
          { cost: 350, name: 'Strong soap', info: 'Traps 6 more bugs, for longer', add: { holds: 6, trap: .4 } },
          { cost: 2300, name: 'Foam bath', info: 'Every bug in reach walks much slower', add: { holds: 10, range: .4, dmg: 3 }, set: { foam: .6 } },
          { cost: 3000, name: 'Giant bubble', info: 'Ability: traps every bug on your side', add: { dmg: 5 }, set: { ability: { name: 'Giant bubble', hold: 4, wait: 45 } } },
          { cost: 17000, name: 'Bubble king', info: 'Thicker foam, and a royal bubble traps everything near him every 7 s', add: { holds: 20, range: .5, trap: .5, dmg: 24 }, set: { super: { kind: 'royal', every: 7, r: 5, dmg: 40, hold: 1.6 }, foam: .45, ability: { name: 'Royal bubble', hold: 7, wait: 40 } } }],
        [{ cost: 100, name: 'Long breath', info: 'Blows bubbles further', add: { range: .5 } },
          { cost: 220, name: 'Heavy bubbles', info: 'Bubbles hit harder when they pop', add: { dmg: 2 } },
          { cost: 1300, name: 'Bubble cannon', info: 'Shoots big bubbles a long way, and they hit at once', add: { range: 1.2, dmg: 1 }, mul: { rate: .5 }, set: { cannon: .95 } },
          { cost: 2400, name: 'Spiky bubbles', info: 'The spikes keep hurting trapped bugs', add: { dmg: 5 }, set: { spikes: 2 } },
          { cost: 14500, name: 'Bubble blaster', info: 'Shoots twice as fast, and a giant water jet every 5 s', add: { dmg: 22, range: .6 }, mul: { rate: .5 }, set: { super: { kind: 'jet', every: 5, len: 15, w: .9, dmg: 90, back: 2 }, spikes: 7, cannon: 1.2 } }]] },
    /* The Dart Frog has the job of the Glue Gunner's acid. A dart does `dmg`, then its poison does `pois` twice a second for `lasts` seconds.
       Poison soaks through armour, but it never adds up: the strongest dose on a bug counts, so he looks for one that is still clean.
       bite: this share of what the bug has left, on top. spread: when a poisoned bug dies its poison jumps to so many bugs near it, `jumps`
       times over. stun: the dart stops the bug for so long. heavy: he works for the dart itself, so he aims at the first bug, poisoned or not.
       through: the dart also goes through so many bugs close behind the one it hits. */
    dart: { name: 'Dart Frog', color: 0xffc21c, info: 'Poisons one bug at a time, great on tough ones', cost: 375,
      base: { rate: 1.5, range: 3.7, dmg: 1, targets: 1, pois: 1, lasts: 2 }, paths: [
        [{ cost: 150, name: 'Strong poison', info: 'His poison hurts twice as much', add: { pois: 1 } },
          { cost: 300, name: 'Slow burn', info: 'Poison lasts 50% longer', add: { lasts: 1 } },
          { cost: 1200, name: 'Boiling venom', info: 'Much stronger poison, and he shoots faster', mul: { rate: .9 }, add: { pois: 3, dmg: 1 } },
          { cost: 2800, name: 'Deadly dose', info: 'The tougher the bug, the more it hurts', add: { pois: 6 }, set: { bite: .03 } },
          { cost: 15500, name: 'Golden venom', info: 'The deadliest poison, and a golden dart crushes the toughest bug every 5 s', add: { pois: 32, lasts: 1 }, mul: { rate: .8 }, set: { super: { kind: 'midas', every: 5, n: 1, r: 1.5, dmg: 140, top: 1000 }, bite: .05 } }],
        [{ cost: 130, name: 'Quick puff', info: 'Shoots 25% faster', mul: { rate: .8 } },
          { cost: 320, name: 'Double dart', info: 'Poisons 2 bugs at once', add: { targets: 1 } },
          { cost: 1400, name: 'Catching poison', info: 'When a poisoned bug dies, its poison jumps to 2 others', add: { pois: 2 }, set: { spread: 2, jumps: 2, leap: 1.6 } },
          { cost: 3000, name: 'Toxic rain', info: 'Ability: poisons every bug on your side', add: { pois: 3 }, set: { ability: { name: 'Toxic rain', rain: 3, time: 5, wait: 45 } } },
          { cost: 16000, name: 'Plague', info: 'Poison keeps jumping, and a cloud of death rolls over a group every 6 s', add: { pois: 16, targets: 2 }, set: { super: { kind: 'plague', every: 6, n: 1, r: 3, dmg: 90 }, spread: 4, jumps: 5, leap: 2.2, ability: { name: 'Plague storm', rain: 4, time: 7, wait: 40 } } }],
        [{ cost: 110, name: 'Long pipe', info: 'Shoots further', add: { range: .7 } },
          { cost: 230, name: 'Night eyes', info: 'Sees camo bugs, and his darts hit harder', add: { range: .3, dmg: 1 }, set: { sees: 1 } },
          { cost: 1300, name: 'Big blowpipe', info: 'Heavy darts with a long reach that go through 3 bugs', add: { range: 1.8, dmg: 5 }, set: { heavy: 1, through: 2 } },
          { cost: 2600, name: 'Sleepy darts', info: 'Darts stop bugs for a moment, and go through 4', add: { dmg: 10 }, mul: { rate: .85 }, set: { stun: .7, through: 3 } },
          { cost: 14500, name: 'Golden blowpipe', info: 'Enormous damage, and a golden shot through the whole map every 4 s', add: { dmg: 40, range: 1 }, mul: { rate: .65 }, set: { super: { kind: 'sniper', every: 4, len: 22, w: 1.1, dmg: 260, stun: 1 }, stun: 1, through: 5 } }]] },
    /* The Chopper Frog has the job of the Heli Pilot. He lands on his pad only to be bought: he flies `flies` a second over the whole map, after the
       bug he is aiming at or to where he was sent, and shoots `targets` bugs within `range` of himself. rocket: `n` of them `every` so often.
       gust: his rotors blow the bugs below back. boss: damage against a boss, times this. wings: small ones that fly along, each after its own bug.
       crate: the ability drops a crate worth this. storm: and blows every bug so far back. */
    chopper: { name: 'Chopper Frog', color: 0xffb81f, info: 'Flies after bugs, anywhere on the map', cost: 950,
      base: { flies: 3.2, rate: .62, range: 2.1, dmg: 1, targets: 2 }, paths: [
        [{ cost: 350, name: 'Quad guns', info: 'Shoots 2 more bugs at once', add: { targets: 2 } },
          { cost: 600, name: 'Armour rounds', info: 'Breaks armour and hits harder', add: { dmg: 1 }, set: { breaks: 1 } },
          { cost: 2600, name: 'Attack gunship', info: 'An armoured gunship that fires rockets into groups', add: { dmg: 1 }, set: { rocket: { n: 2, dmg: 4, splash: 1, every: 1.8 } } },
          { cost: 5000, name: 'Thunder gunship', info: 'More rockets, bigger blasts', add: { dmg: 2, targets: 1 }, set: { rocket: { n: 3, dmg: 9, splash: 1.1, every: 1.6 } } },
          { cost: 21000, name: 'Dragon gunship', info: 'Six rockets at a time, and it breathes fire every 4 s', add: { dmg: 10 }, set: { super: { kind: 'dragon', every: 4, len: 5.5, w: 1.1, dmg: 80 }, rocket: { n: 6, dmg: 26, splash: 1.4, every: 1.5 } } }],
        [{ cost: 250, name: 'Big engine', info: 'Flies 50% faster and shoots a bit faster', add: { flies: 1.2 }, mul: { rate: .85 } },
          { cost: 300, name: 'Night goggles', info: 'Sees camo bugs and shoots further', add: { range: .4 }, set: { sees: 1 } },
          { cost: 2200, name: 'Storm carrier', info: 'Two giant rotors that blow bugs back down the path', add: { targets: 1, dmg: 1 }, set: { gust: { every: 4, r: 1.7, back: 1.5 } } },
          { cost: 3800, name: 'Supply drop', info: 'Ability: drops a crate worth $900', add: { dmg: 2 }, set: { ability: { name: 'Supply drop', crate: 900, wait: 60 } } },
          { cost: 18000, name: 'Hurricane', info: 'Lightning strikes 7 bugs every 5 s. Ability: blows every bug far back', add: { dmg: 8, targets: 3 }, set: { super: { kind: 'storm', every: 5, n: 7, dmg: 70, back: 1.5 }, gust: { every: 3.5, r: 2.2, back: 2 }, ability: { name: 'Hurricane', crate: 2000, storm: 8, wait: 60 } } }],
        [{ cost: 300, name: 'Fast guns', info: 'Shoots 40% faster', mul: { rate: .7 } },
          { cost: 400, name: 'Long barrels', info: 'Shoots further and hits harder', add: { range: .7, dmg: 1 } },
          { cost: 2600, name: 'Stealth drone', info: 'Four quiet rotors and lasers, twice as strong against Beetles', add: { dmg: 2, flies: .6 }, set: { boss: 2 } },
          { cost: 4800, name: 'Wingmen', info: 'Two small drones hunt on their own', add: { dmg: 3 }, set: { wings: 2, wingDmg: 4, wingRate: .7 } },
          { cost: 20000, name: 'Drone swarm', info: 'Six drones, and a laser from space every 5 s that melts Beetles', add: { dmg: 11 }, set: { super: { kind: 'orbital', every: 5, n: 1, r: 1.7, dmg: 120 }, wings: 6, wingDmg: 11, wingRate: .5, boss: 3 } }]] },
    /* The Fighter Jet Frog has the job of the Ace. He never stands still: he flies runs, straight through the bugs along the path, out past them,
       round and back again (see jet). So he is at his best over long rows and does little to one bug alone. The player can draw his run on the map.
       bomb: every so often, with a bug under him, he lets one fall. lock: his rockets reach the toughest bugs, wherever they are. hover, beam: no
       runs any more, a saucer with a light that burns what is under it (see hover). burn: where a bomb falls the ground burns on, `dmg` twice a second. mates: wingmen at his side, so his strip is
       wider. arc: lightning jumps from what the laser hits to so many bugs near it. Each path has an ability of its own (air): carpet, nuke, squad, warp, hole. */
    jet: { name: 'Fighter Jet Frog', color: 0x3f8cf4, info: 'Roars over the bugs in fast attack runs', cost: 1150,
      base: { flies: 5.2, jet: 1, rate: .22, range: 1.3, dmg: 1, targets: 3 }, paths: [
        [{ cost: 300, name: 'Bigger shells', info: 'Every hit does more damage', add: { dmg: 1 } },
          { cost: 600, name: 'Bomb rack', info: 'Drops bombs on the bugs below him', set: { bomb: { every: .5, dmg: 3, splash: .9 } } },
          { cost: 3200, name: 'Heavy bomber', info: 'A huge four engine bomber. Where his bombs fall, the ground burns', add: { dmg: 1 }, set: { bomb: { every: .36, dmg: 6, splash: 1.15, burn: { time: 1.6, dmg: 1 } } } },
          { cost: 5200, name: 'Carpet bombing', info: 'Six engines and hotter fire. Ability: bombers set the whole row alight', add: { dmg: 1 }, set: { bomb: { every: .32, dmg: 12, splash: 1.25, burn: { time: 2, dmg: 3 } }, ability: { name: 'Carpet bombing', air: 'carpet', n: 18, dmg: 45, splash: 1.3, wait: 45 } } },
          { cost: 22000, name: 'Stealth bomber', info: 'Heavy bombs on the 2 thickest groups every 5 s. Ability: The Big One', add: { dmg: 6 }, set: { bomb: { every: .28, dmg: 30, splash: 1.4, burn: { time: 2.4, dmg: 8 } }, super: { kind: 'stealth', every: 5, n: 2, r: 1.8, dmg: 120 }, ability: { name: 'The Big One', air: 'nuke', dmg: 900, wait: 60 } } }],
        [{ cost: 250, name: 'Afterburner', info: 'Flies and shoots faster', add: { flies: 1 }, mul: { rate: .75 } },
          { cost: 350, name: 'Radar', info: 'Sees camo bugs and hits a wider strip', add: { range: .3 }, set: { sees: 1 } },
          { cost: 3000, name: 'Falcon', info: 'A bird of prey. Its missiles find the toughest bugs, anywhere', add: { dmg: 1 }, set: { rocket: { n: 2, dmg: 8, splash: .8, every: 1.4 }, lock: 1 } },
          { cost: 4900, name: 'Thunder flock', info: 'Two young falcons fly with him. Ability: five jets sweep the whole map', add: { dmg: 1, targets: 2, range: .3 }, set: { mates: 2, rocket: { n: 3, dmg: 14, splash: .9, every: 1.3 }, ability: { name: 'Squadron', air: 'squad', dmg: 60, waves: 1, wait: 45 } } },
          { cost: 20000, name: 'Golden eagle', info: 'Six missiles, and sonic booms every 5 s. Ability: jets, then a giant eagle of fire', add: { dmg: 7, flies: 1, targets: 2 }, set: { rocket: { n: 6, dmg: 28, splash: 1.1, every: 1.2 }, super: { kind: 'sonic', every: 5, r: 3.4, dmg: 90, back: 1.2 }, ability: { name: 'Eagle strike', air: 'squad', dmg: 220, waves: 3, wait: 50 } } }],
        [{ cost: 300, name: 'Double cannons', info: 'Hits 3 more bugs with every shot', add: { targets: 3 } },
          { cost: 450, name: 'Hot rounds', info: 'Breaks armour and hits harder', add: { dmg: 1 }, set: { breaks: 1 } },
          { cost: 3300, name: 'Flying saucer', info: 'No more attack runs: he hovers over the bugs, burns them and slows them down', add: { dmg: 1, targets: 10 }, set: { hover: 1, beam: { r: 1.25, every: .4, slow: .75 } } },
          { cost: 5600, name: 'Storm saucer', info: 'Lightning jumps from his light to 3 more bugs. Ability: he flashes through the 12 toughest', add: { dmg: 3 }, set: { arc: 3, ability: { name: 'Warp strike', air: 'warp', n: 12, dmg: 130, wait: 40 } } },
          { cost: 21000, name: 'Mothership', info: 'A giant light, lightning to 6 more bugs, warps through 7 every 5 s. Ability: a black hole', add: { dmg: 12 }, set: { arc: 6, boss: 2, beam: { r: 1.7, every: .4, slow: .55 }, super: { kind: 'warp', every: 5, n: 7, dmg: 130 }, ability: { name: 'Black hole', air: 'hole', r: 4, time: 4, dmg: 30, end: 400, wait: 50 } } }]] },
    /* The Wizard Frog has three schools of magic that have nothing in common but the bolt they start with (see magic).
       Fire: blast (his bolts explode), wall (a wall of fire on the path), breath (no more bolts: he breathes fire at everything in front of him),
       drake (a little dragon that shoots for itself). Time: echo (every bolt hits again a moment later, that many times), zone (a bubble of slow time).
       Tricks: hex (turns the toughest bug into a snail: slow, bare, and with a good part of its health gone). Abilities (wiz): meteor, stop, hex. */
    wizard: { name: 'Wizard Frog', color: 0x6a3ad8, info: 'Learns one of three schools: fire, time or tricks', cost: 850,
      base: { magic: 1, rate: 1, range: 2.9, dmg: 2, targets: 1 }, paths: [
        [{ cost: 475, name: 'Fireball', info: 'His bolts explode and hit every bug around', set: { blast: .85 } },
          { cost: 775, name: 'Wall of fire', info: 'Puts a wall of fire across the path every 5 s', set: { wall: { every: 5, time: 4, dmg: 2, r: .85 } } },
          { cost: 4000, name: 'Dragon breath', info: 'Breathes fire at every bug in front of him, and burns through armour', add: { range: .2 }, set: { breath: 1, rate: .2, dmg: 2, breaks: 1 } },
          { cost: 7800, name: 'Dragon friend', info: 'A little dragon fights at his side. Ability: a meteor on the biggest group', add: { dmg: 2 }, set: { drake: { every: .8, dmg: 12, r: .9 }, wall: { every: 5, time: 4, dmg: 7, r: 1 }, ability: { name: 'Meteor', wiz: 'meteor', n: 1, r: 2.8, dmg: 160, burn: 8, wait: 60 } } },
          { cost: 31000, name: 'Dragon lord', info: 'Becomes a dragon himself, and calls down 3 meteors every 5 s', add: { dmg: 15, range: .6 }, set: { drake: { every: .6, dmg: 55, r: 1.2 }, wall: { every: 4, time: 4, dmg: 28, r: 1.1 }, super: { kind: 'meteors', every: 5, n: 3, r: 1.5, dmg: 190 }, ability: { name: 'Meteor storm', wiz: 'meteor', n: 12, r: 2.3, dmg: 260, burn: 40, wait: 60 } } }],
        [{ cost: 425, name: 'Quick spells', info: 'Casts 25% faster', mul: { rate: .8 } },
          { cost: 900, name: 'Echo', info: 'Every bolt hits a second time a moment later', set: { echo: 1 } },
          { cost: 4400, name: 'Time bubble', info: 'Bugs in his bubble of slow time can hardly move, even bees', add: { dmg: 1, range: .2 }, set: { zone: { every: 11, time: 2.5, r: 1.4, slow: .55 } } },
          { cost: 9100, name: 'Clock stopper', info: 'Bolts echo twice. Ability: time stands still for every bug', add: { dmg: 3 }, set: { echo: 2, breaks: 1, zone: { every: 10, time: 2.8, r: 1.5, slow: .5 }, ability: { name: 'Stop the clock', wiz: 'stop', time: 1.8, soft: 1.1, dmg: 0, wait: 60 } } },
          { cost: 31000, name: 'Lord of time', info: 'Turns time back every 6 s: the bugs furthest along start again further back', add: { dmg: 16, targets: 1 }, set: { echo: 2, zone: { every: 9, time: 3, r: 1.8, slow: .45, soft: 1.2 }, super: { kind: 'rewind', every: 6, n: 7, dmg: 90, back: 4 }, ability: { name: 'End of time', wiz: 'stop', time: 3, soft: 1.3, dmg: 380, wait: 60 } } }],
        [{ cost: 425, name: 'Crystal ball', info: 'Sees camo bugs and reaches further', add: { range: .4 }, set: { sees: 1 } },
          { cost: 850, name: 'Star wand', info: 'Two bolts at once, and they break armour', add: { targets: 1 }, set: { breaks: 1 } },
          { cost: 4000, name: 'Hocus pocus', info: 'Turns the toughest bug into a snail and takes 40% of its health', add: { dmg: 1 }, set: { hex: { every: 6, n: 1, time: 4, boss: 60 } } },
          { cost: 7900, name: 'Abracadabra', info: 'Three snails at a time. Ability: every bug is a snail', add: { dmg: 5, targets: 1 }, set: { hex: { every: 7, n: 3, time: 4.5, boss: 130 }, ability: { name: 'Snail party', wiz: 'hex', time: 4, dmg: 120, wait: 60 } } },
          { cost: 29000, name: 'Grand magician', info: 'A giant hat swallows a whole group every 5 s', add: { dmg: 17, targets: 2 }, mul: { rate: .85 }, set: { hex: { every: 6, n: 5, time: 4.5, boss: 300 }, super: { kind: 'hat', every: 5, n: 1, r: 2, dmg: 340 }, ability: { name: 'Snail parade', wiz: 'hex', time: 8, dmg: 700, wait: 60 } } }]] },
    /* The Ninja Frog leaves his mat: he leaps to a bug in range, cuts it, and leaps on to the next one within `leap` of where he is, each cut faster than
       the last, up to `hops` cuts. Then he is back home and rests. So a row of bugs carries him far past his range (see ninja). twins: shadows that
       each cut one more bug with him. fin: the last cut of a chain is that many times harder, and hits everything within `arc`. star: throwing stars
       with every cut. smoke: bugs in it lose their way and walk back. Abilities (nin): swarm, moon, cuts, vanish. */
    ninja: { name: 'Ninja Frog', color: 0x3a4a8c, info: 'Leaps from bug to bug, faster with every cut', cost: 600,
      base: { hops: 5, rate: .24, rest: .5, leap: 1.7, range: 2.9, dmg: 1, twins: 0, star: 0 }, paths: [
        [{ cost: 200, name: 'Quick feet', info: '2 more cuts before he goes home', add: { hops: 2 } },
          { cost: 350, name: 'Long leap', info: 'Leaps further, so he rarely runs out of bugs', add: { leap: .7, range: .3 } },
          { cost: 1800, name: 'Shadow twin', info: 'A shadow fights at his side and cuts a bug of its own', add: { dmg: 2, twins: 1 } },
          { cost: 4300, name: 'Shadow team', info: 'Three shadows. Ability: a swarm of them cuts the toughest bugs', add: { dmg: 4, twins: 2 }, set: { ability: { name: 'Shadow swarm', nin: 'swarm', n: 8, waves: 3, dmg: 45, wait: 45 } } },
          { cost: 19000, name: 'Shadow master', info: 'Five shadows, and they surround a whole group every 5 s', add: { dmg: 12, twins: 2, hops: 4 }, set: { super: { kind: 'ambush', every: 5, n: 1, r: 1.7, dmg: 190 }, ability: { name: 'Shadow storm', nin: 'swarm', n: 12, waves: 7, dmg: 100, wait: 45 } } }],
        [{ cost: 200, name: 'Sharp blade', info: 'Every cut does more damage', add: { dmg: 1 } },
          { cost: 400, name: 'Hard steel', info: 'Cuts through armour and hits harder', add: { dmg: 1 }, set: { breaks: 1 } },
          { cost: 1900, name: 'Katana', info: 'The last cut of a chain is 5x harder and hits everything around', add: { dmg: 2 }, set: { fin: 5, arc: 1.1 } },
          { cost: 4600, name: 'Moon blade', info: 'Double damage to Beetles. Ability: a moon of steel runs back up the path', add: { dmg: 6 }, set: { boss: 2, ability: { name: 'Moon cut', nin: 'moon', dmg: 150, wait: 45 } } },
          { cost: 21000, name: 'Blade master', info: 'Cuts down a whole row every 5 s. Ability: a thousand cuts', add: { dmg: 26, hops: 2 }, set: { boss: 3, arc: 1.4, super: { kind: 'dash', every: 5, len: 14, w: .75, dmg: 170 }, ability: { name: 'Thousand cuts', nin: 'cuts', dmg: 850, wait: 60 } } }],
        [{ cost: 200, name: 'Throwing star', info: 'Throws a star at another bug with every cut', add: { star: 1 } },
          { cost: 300, name: 'Night eyes', info: 'Sees camo bugs and starts from further away', add: { range: .5 }, set: { sees: 1 } },
          { cost: 1700, name: 'Smoke bomb', info: 'Bugs in the smoke lose their way and walk back', add: { dmg: 3, star: 1 }, set: { smoke: { every: 5, r: 1.5, time: 1.7 } } },
          { cost: 4200, name: 'Big smoke', info: 'Thicker smoke. Ability: every bug turns round', add: { dmg: 8, star: 1 }, set: { smoke: { every: 4, r: 1.9, time: 2.3 }, ability: { name: 'Lost in smoke', nin: 'vanish', dmg: 15, time: 3, wait: 45 } } },
          { cost: 19000, name: 'Grand trickster', info: 'A giant star bounces through 9 bugs every 5 s. His smoke takes away camo and armour', add: { dmg: 12, star: 3, hops: 2 }, set: { smoke: { every: 3, r: 2.2, time: 2.6, strip: 1 }, super: { kind: 'star', every: 5, n: 9, dmg: 140 }, ability: { name: 'Everybody out', nin: 'vanish', dmg: 160, time: 5, strip: 1, wait: 45 } } }]] },
    /* The Drummer Frog has the job of the Monkey Village: he is there for the others. Every beat hits up to `targets` bugs round him, and the frogs in
       his reach work `fast` times faster and hit `hard` times harder. lends: they see camo (sees) or break armour (breaks) as long as they stand there.
       Two drummers never add up: of each kind of help the best one counts (see tune). push: a beat shoves bugs back. boom: every so many beats
       stuns them for `boomFor`. roll: the ability makes every frog on his side that much faster. */
    drum: { name: 'Drummer Frog', color: 0xa05ae8, info: 'His beat makes the frogs around him faster', cost: 500,
      base: { rate: 1.4, range: 2.9, dmg: 1, targets: 5, fast: 1.1, hard: 1 }, paths: [
        [{ cost: 150, name: 'Heavy sticks', info: 'His beat hits twice as hard', add: { dmg: 1 } },
          { cost: 350, name: 'Deep bass', info: 'Hits 3 more bugs and breaks armour', add: { targets: 3 }, set: { breaks: 1 } },
          { cost: 1700, name: 'Taiko drum', info: 'Every beat hits all bugs around him and shoves them back', add: { dmg: 2, range: .2 }, set: { targets: 99, push: .3 } },
          { cost: 3700, name: 'Thunder beat', info: 'Much harder, and every 4th beat stuns', add: { dmg: 8 }, set: { boom: 4, boomFor: .8 } },
          { cost: 17000, name: 'Storm drum', info: 'Enormous beats, and a thunderclap rolls out over the field every 5 s', add: { dmg: 24 }, mul: { rate: .8 }, set: { super: { kind: 'taiko', every: 5, r: 5, dmg: 110, stun: .6, back: 1 }, boom: 3 } }],
        [{ cost: 300, name: 'Quick rhythm', info: 'Frogs near him work 15% faster', set: { fast: 1.15 } },
          { cost: 350, name: 'Loud music', info: 'His music reaches further', add: { range: .7 } },
          { cost: 1900, name: 'Drum kit', info: 'Frogs near him work 25% faster, and he drums faster too', mul: { rate: .7 }, add: { dmg: 1 }, set: { fast: 1.25 } },
          { cost: 3900, name: 'Drum roll', info: 'Ability: all your frogs work 80% faster', add: { dmg: 2 }, set: { fast: 1.35, ability: { name: 'Drum roll', roll: 1.8, time: 8, wait: 45 } } },
          { cost: 19000, name: 'Rhythm king', info: 'Frogs near him work 50% faster, and giant drumsticks smash 3 groups every 5 s', add: { dmg: 12, range: .8 }, set: { fast: 1.5, super: { kind: 'sticks', every: 5, n: 3, r: 1.5, dmg: 90 }, ability: { name: 'Royal roll', roll: 2.2, time: 12, wait: 40 } } }],
        [{ cost: 150, name: 'Far sound', info: 'His music reaches further', add: { range: .5 } },
          { cost: 500, name: 'Sharp ears', info: 'He and the frogs near him see camo bugs', set: { sees: 1, lends: { sees: 1 } } },
          { cost: 2000, name: 'War drums', info: 'Frogs near him hit 25% harder', add: { dmg: 2 }, set: { hard: 1.25 } },
          { cost: 4200, name: 'Battle cry', info: 'They hit 40% harder and break armour', add: { dmg: 3 }, set: { hard: 1.4, breaks: 1, lends: { sees: 1, breaks: 1 } } },
          { cost: 20000, name: 'Spirit drums', info: 'They hit 70% harder, and spirits hunt the 6 toughest bugs every 5 s', add: { dmg: 10, range: .7 }, set: { hard: 1.7, super: { kind: 'spirits', every: 5, n: 6, dmg: 140 } } }]] },
    /* The General does not fight. He calls troops out of TROOPS (see there), who march along the path by themselves: `troops` whom he calls, one after
       the other, `rise` seconds between two of them, `most` at once, `power` how hard they hit and `pace` how fast they walk. */
    general: { name: 'General Frog', color: 0x8a9a3c, info: 'Calls troops who march out to meet the bugs', cost: 450,
      base: { leads: 1, rise: 4, most: 3, power: 1, pace: 1, range: 2.6, troops: ['trooper'] }, paths: [
        [{ cost: 180, name: 'More recruits', info: 'Calls troops faster, and 2 more at once', add: { most: 2 }, mul: { rise: .75 } },
          { cost: 380, name: 'Bazookas', info: 'Every other one brings a bazooka that hits groups', set: { troops: ['trooper', 'bazooka'] } },
          { cost: 1700, name: 'Battalion', info: 'Shield guards join, and 4 more fit on the path', add: { most: 4, power: .7 }, mul: { rise: .6 }, set: { troops: ['trooper', 'guard', 'bazooka'] } },
          { cost: 4300, name: 'Storm troops', info: 'They hit much harder. Ability: 12 of them charge', add: { most: 2, power: 1.9 }, mul: { rise: .8 }, set: { ability: { name: 'Charge!', call: ['guard', 'trooper', 'bazooka'], n: 12, wait: 45 } } },
          { cost: 20000, name: 'Frog legion', info: 'A golden army. Every 5 s all of them fire at the 12 toughest bugs. Ability: 20 charge', add: { most: 4, power: 5.2 }, mul: { rise: .6 }, set: { super: { kind: 'volley', every: 5, n: 12, dmg: 120 }, ability: { name: 'The whole legion', call: ['guard', 'trooper', 'bazooka'], n: 20, wait: 45 } } }],
        [{ cost: 200, name: 'Hard drill', info: 'His troops hit 50% harder', add: { power: .5 } },
          { cost: 320, name: 'Steel shot', info: 'All of them break armour', set: { breaks: 1 } },
          { cost: 2000, name: 'Tank', info: 'Tanks roll out and blow up groups', add: { most: 1, power: .2 }, set: { troops: ['tank', 'trooper'] } },
          { cost: 4700, name: 'Heavy tanks', info: 'Bigger guns. Ability: 12 shells come down on the bugs', add: { power: 1.1, most: 1 }, set: { troops: ['tank', 'tank', 'trooper'], ability: { name: 'Artillery', shells: 12, dmg: 45, splash: 1.4, wait: 45 } } },
          { cost: 22000, name: 'Titan tank', info: 'A tank as big as a house, whose great gun fires down the whole path every 5 s', add: { power: 1.7 }, set: { troops: ['titan', 'tank', 'tank'], super: { kind: 'cannon', every: 5, len: 14, w: .9, dmg: 210 }, ability: { name: 'Barrage', shells: 22, dmg: 160, splash: 1.7, wait: 45 } } }],
        [{ cost: 150, name: 'Quick march', info: 'His troops walk faster and come sooner', mul: { pace: 1.35, rise: .85 } },
          { cost: 350, name: 'Night goggles', info: 'They see camo bugs', set: { sees: 1 } },
          { cost: 1900, name: 'Paratroopers', info: 'They jump down in front of the first bug, wherever it is', add: { most: 1, power: .8 }, mul: { rise: .8 }, set: { troops: ['para'] } },
          { cost: 4500, name: 'Jetpacks', info: 'Flying troops with rockets. Ability: 9 land all along the path', add: { most: 2, power: .8 }, mul: { rise: .8 }, set: { troops: ['para', 'jetpack'], ability: { name: 'Air drop', call: ['para', 'jetpack'], n: 9, wide: 1, wait: 45 } } },
          { cost: 21000, name: 'Sky fortress', info: 'His own airship: bombs fall on 5 groups every 5 s. Ability: 16 land', add: { most: 3, power: 3 }, mul: { rise: .7 }, set: { super: { kind: 'airship', every: 5, n: 5, r: 1.4, dmg: 110 }, ability: { name: 'Sky full of frogs', call: ['para', 'jetpack'], n: 16, wide: 1, wait: 45 } } }]] },
    /* The Saboteur sticks bombs on the bugs here and makes trouble over there. rob: every so many seconds he takes `share` of the other player's cash,
       at most from + more a round. jam: stops their best frogs for a moment. ship: every so many bugs he pops, one comes out on their side.
       However many saboteurs a side has, only the best of each kind is at work (see sabotage). */
    sabo: { name: 'Saboteur Frog', color: 0x2aa79a, info: 'Sticks bombs on bugs, and makes trouble on the other side', cost: 550, limit: 3,
      base: { sticks: 1, rate: 1.5, range: 2.8, dmg: 2, splash: .9 }, paths: [
        [{ cost: 160, name: 'Quick hands', info: 'Throws his bombs 25% faster', mul: { rate: .8 } },
          { cost: 450, name: 'Pickpocket', info: 'Steals cash from the other player every 10 s', set: { rob: { every: 10, share: .05, from: 10, more: 3 } } },
          { cost: 1900, name: 'Burglar', info: 'Steals much more, and hits harder', add: { dmg: 4 }, set: { rob: { every: 9, share: .08, from: 30, more: 7 } } },
          { cost: 4400, name: 'Safe cracker', info: 'Ability: a bank job takes a fifth of their cash', add: { dmg: 8, splash: .2 }, mul: { rate: .85 }, set: { rob: { every: 8, share: .1, from: 40, more: 11 }, ability: { name: 'Bank job', heist: .2, more: 70, wait: 60 } } },
          { cost: 18000, name: 'Master thief', info: 'Takes their income too, and bags of gold crash on 6 bugs every 5 s', add: { dmg: 26, splash: .2 }, set: { rob: { every: 7, share: .12, from: 60, more: 18, income: 4 }, super: { kind: 'loot', every: 5, n: 6, dmg: 150 }, ability: { name: 'The big one', heist: .3, more: 130, wait: 60 } } }],
        [{ cost: 200, name: 'Bigger bang', info: 'His bombs hit harder and wider', add: { dmg: 1, splash: .25 } },
          { cost: 300, name: 'Acid bombs', info: 'His bombs break armour', add: { dmg: 1 }, set: { breaks: 1 } },
          { cost: 1900, name: 'Jammer', info: 'Knocks out the other player\'s best frog every 14 s', add: { dmg: 4, splash: .15 }, set: { jam: { every: 14, n: 1, time: 2.5 } } },
          { cost: 4600, name: 'Power cut', info: 'Knocks out 2. Ability: lights out, all their frogs work at half speed', add: { dmg: 11, splash: .2 }, set: { jam: { every: 13, n: 2, time: 2.5 }, ability: { name: 'Lights out', dark: 5, wait: 60 } } },
          { cost: 19000, name: 'Shockmaster', info: 'Knocks out 3, and a shock wave stuns the bugs around him every 5 s', add: { dmg: 32, splash: .3 }, mul: { rate: .85 }, set: { jam: { every: 12, n: 3, time: 3 }, super: { kind: 'emp', every: 5, r: 4.6, dmg: 110, stun: .7 }, ability: { name: 'Total blackout', dark: 8, wait: 55 } } }],
        [{ cost: 130, name: 'Long throw', info: 'Throws further', add: { range: .6 } },
          { cost: 300, name: 'Night scope', info: 'Sees camo bugs', add: { dmg: 1 }, set: { sees: 1 } },
          { cost: 1900, name: 'Smuggler', info: 'For every 8 bugs he pops, an Ant comes out on the other side', add: { dmg: 3 }, mul: { rate: .75 }, set: { ship: { per: 8, type: 'red' } } },
          { cost: 4500, name: 'Trojan frog', info: 'Smuggles more. Ability: a wooden frog full of bugs rolls over to them', add: { dmg: 7, range: .4 }, mul: { rate: .85 }, set: { ship: { per: 6, type: 'red' }, ability: { name: 'Trojan frog', trojan: 1, wait: 60 } } },
          { cost: 19000, name: 'Smuggler king', info: 'Smuggles Beetles, and crates crash on 4 groups every 5 s. Ability: 2 wooden frogs', add: { dmg: 24, range: .4, splash: .3 }, mul: { rate: .8 }, set: { ship: { per: 9, type: 'beetle' }, super: { kind: 'crates', every: 5, n: 4, r: 1.4, dmg: 120 }, ability: { name: 'Trojan pair', trojan: 2, wait: 55 } } }]] },
    toad: { name: 'Mud Toad', color: 0xa9743f, info: 'Slow mud bombs, hits groups', levels: [
      { cost: 480, rate: 1.9, range: 4.2, dmg: 1, splash: 1.1 },
      { cost: 380, name: 'Bigger bombs', splash: 1.5 },
      { cost: 900, name: 'Heavy mud', dmg: 3, rate: 1.6 },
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
        { info: 'Swings faster, and Shield bash reaches further', mul: { rate: .85 } },
        { info: 'Sees camo bugs', set: { sees: 1 } },
        { info: 'Hits much harder', add: { dmg: 2 } },
        { info: 'Longer reach, hits 1 more bug', add: { targets: 1, range: .2 } },
        { info: 'New ability: Royal charge' },
        { info: 'Hits much harder', add: { dmg: 3 } },
        { info: 'Swings faster, and Shield bash stuns for 2 s', mul: { rate: .85 } },
        { info: 'Shield bash is ready sooner' },
        { info: 'Hits much harder', add: { dmg: 4 } },
        { info: 'Hits 2 more bugs at once, and Royal charge stuns for 1.5 s', add: { targets: 2 } },
        { info: 'Swings faster', mul: { rate: .85 } },
        { info: 'Royal charge is ready sooner' },
        { info: 'Hits much harder', add: { dmg: 7 } },
        { info: 'Longer reach, hits 2 more bugs, and he charges twice in a row', add: { targets: 2, range: .4 } },
        { info: 'Champion: much stronger, and giant swords fall from the sky every 5 s', add: { dmg: 14 }, mul: { rate: .85 }, set: { super: { kind: 'blades', every: 5, n: 3, r: 1.5, dmg: 110 } } }],
      abilities: [
        { id: 'bash', name: 'Shield bash', level: 3, first: 12, info: 'Knocks every bug near him back down the path', at: n => ({ wait: n >= 13 ? 30 : 40, near: n >= 6 ? 4.2 : 3.2, dmg: n, push: 3 + n * .1, stun: n >= 12 ? 2 : 0 }), more: [[6, 'Reaches further'], [12, 'Stuns for 2 s'], [13, 'Ready sooner']] },
        { id: 'charge', name: 'Royal charge', level: 10, first: 20, info: 'He runs the whole path from your eggs, smashing every bug he meets', at: n => ({ wait: n >= 17 ? 45 : 60, dmg: n * n, stun: n >= 15 ? 1.5 : 0, twice: n >= 19 ? 1 : 0 }), more: [[15, 'Stuns for 1.5 s'], [17, 'Ready sooner'], [19, 'Charges twice']] }] },
    // his lightning jumps from bug to bug: `targets` bugs, each at most `hop` from the one before
    rocky: { name: 'Rocky Ribbit', color: 0xff3d9a, info: 'A rock star whose lightning jumps from bug to bug', cost: 500,
      base: { rate: .95, range: 3.2, dmg: 1, targets: 4, hop: 1.8 },
      levels: [
        { info: 'Longer reach', add: { range: .25 } },
        { info: 'New ability: Dance party' },
        { info: 'Sees camo bugs', set: { sees: 1 } },
        { info: 'His lightning jumps to 1 more bug', add: { targets: 1 } },
        { info: 'Hits harder, and Dance party reaches further', add: { dmg: 2 } },
        { info: 'His lightning breaks armour', set: { breaks: 1 } },
        { info: 'Hits harder', add: { dmg: 1 } },
        { info: 'Plays faster', mul: { rate: .85 } },
        { info: 'New ability: Monster solo' },
        { info: 'His lightning jumps to 2 more bugs', add: { targets: 2 } },
        { info: 'Hits much harder, and dancing bugs take 50% more damage', add: { dmg: 2 } },
        { info: 'Dance party is ready sooner' },
        { info: 'Longer reach, and longer jumps', add: { range: .35, hop: .4 } },
        { info: 'Hits much harder, and Monster solo speeds your frogs up more', add: { dmg: 6 } },
        { info: 'His lightning jumps to 2 more bugs', add: { targets: 2 } },
        { info: 'Monster solo is ready sooner and strikes more bugs' },
        { info: 'Plays faster', mul: { rate: .85 } },
        { info: 'Hits much harder, and Monster solo lasts 3 s longer', add: { dmg: 5 } },
        { info: 'Rock legend: much stronger, and a wall of sound every 5 s', add: { dmg: 9, targets: 2 }, set: { super: { kind: 'encore', every: 5, r: 4.6, dmg: 90, back: 1.2 } } }],
      abilities: [
        { id: 'party', name: 'Dance party', level: 3, first: 12, info: 'Every bug near him stops to dance, and gets hurt doing it', at: n => ({ wait: n >= 13 ? 32 : 42, near: n >= 6 ? 5 : 3.9, dmg: n * 3, time: 2.5 + n * .08, soft: n >= 12 ? 1.5 : 0 }), more: [[6, 'Reaches further'], [12, 'Dancers take +50%'], [13, 'Ready sooner']] },
        { id: 'solo', name: 'Monster solo', level: 10, first: 20, info: 'Lightning strikes all over the map, and all your frogs attack faster while he plays', at: n => ({ wait: n >= 17 ? 48 : 62, dmg: Math.round(n * n * .29), n: n >= 17 ? 12 : 9, time: n >= 19 ? 9 : 6, fast: n >= 15 ? 1.7 : SOLO }), more: [[15, 'Frogs even faster'], [17, 'Sooner, more strikes'], [19, 'Lasts 3 s longer']] }] },
    // he hardly fights himself: `rise` seconds bring up the next skeleton, `most` can be up at once, `kinds` of BONES are open, `power` is how hard they hit
    mort: { name: 'Mortimer Croak', color: 0x7ee04a, info: 'A necromancer: his skeletons fight for you, and every popped bug brings the next one sooner', cost: 475,
      base: { rate: 1.3, range: 3, dmg: 1, targets: 1, rise: 8, most: 2, kinds: 1, power: 1, moves: 0 },
      levels: [
        { info: 'Raises skeletons faster', mul: { rise: .85 } },
        { info: 'New ability: Raise the dead' },
        { info: 'New skeleton: Bone archer, who shoots from far away', add: { kinds: 1 } },
        { info: '2 more skeletons at once, and Bone warriors put themselves back together once', add: { most: 2, moves: 1 } },
        { info: 'New skeleton: Bomber, who runs in and blows up', add: { kinds: 1 } },
        { info: 'He and all his skeletons see camo bugs', set: { sees: 1 } },
        { info: 'New skeleton: Bone knight, who breaks armour and shoves bugs back', add: { kinds: 1 } },
        { info: 'Skeletons hit harder, Archers fire a volley at 6 bugs every 5 s, and Raise the dead brings them too', add: { power: 1, moves: 1 } },
        { info: 'New ability: Bone dragon' },
        { info: '2 more skeletons at once, they rise faster, and Knights bash bugs back with their shields every 5 s', add: { most: 2, moves: 1 }, mul: { rise: .8 } },
        { info: 'New skeleton: Frost mage, whose ice slows whole groups', add: { kinds: 1 } },
        { info: 'Frost mages freeze a whole group every 6 s, and Raise the dead is sooner and brings knights', add: { moves: 1 } },
        { info: 'New skeleton: Bone rider, who charges down the whole path', add: { kinds: 1 } },
        { info: 'Skeletons hit much harder, and bugs burnt by the Bone dragon take 25% more damage', add: { power: 2 } },
        { info: 'All his skeletons break armour, and 2 more at once', add: { most: 2 }, set: { breaks: 1 } },
        { info: 'Bone dragon is ready sooner' },
        { info: 'New skeleton: Bone giant, who smashes the ground and leaps for a huge slam every 6 s', add: { kinds: 1, moves: 1 } },
        { info: 'Skeletons hit much harder and rise faster, and two Bone dragons fly at once', add: { power: 2 }, mul: { rise: .8 } },
        { info: 'Lich King: a bigger, far stronger army, and the Reaper comes every 5 s', add: { power: 2, most: 3, dmg: 20, targets: 3 }, mul: { rise: .7 }, set: { super: { kind: 'reaper', every: 5, n: 6, dmg: 150 } } }],
      abilities: [
        { id: 'horde', name: 'Raise the dead', level: 3, first: 12, info: 'A whole horde of skeletons climbs out of the path, right in front of the bugs', at: n => ({ wait: n >= 13 ? 30 : 40, n: 4 + Math.floor(n / 4), dmg: Math.round(heroStats('mort', n).power), mix: n >= 13 ? ['bones', 'archer', 'knight'] : n >= 9 ? ['bones', 'archer'] : ['bones'] }), more: [[9, 'Archers rise too'], [13, 'Sooner, with knights']] },
        { id: 'dragon', name: 'Bone dragon', level: 10, first: 20, info: 'A dragon of bones flies the whole path and burns every bug under it', at: n => ({ wait: n >= 17 ? 45 : 60, dmg: Math.round(n * n * (n >= 19 ? .13 : .22)), soft: n >= 15 ? 1.25 : 0, two: n >= 19 ? 1 : 0 }), more: [[15, 'Burnt bugs take +25%'], [17, 'Ready sooner'], [19, 'Two dragons']] }] },
    // he has three bodies (see FORMS) and the player picks which one he wears; snap: the first shot after a change hits that many times as hard
    robo: { name: 'Ribbit-9000', color: 0x36c8e8, info: 'A robot with three forms. You choose: Blaster, Shock or Cannon', cost: 500,
      base: { rate: .76, range: 3, dmg: 1, targets: 1, snap: 1, slow: .75, blast: 0 },
      levels: [
        { info: 'Every form shoots faster', mul: { rate: .85 } },
        { info: 'New ability: Super magnet' },
        { info: 'New form: Shock. It zaps and slows every bug close to him' },
        { info: 'Every form hits harder', add: { dmg: 1 } },
        { info: 'His first shot after changing form hits 3 times as hard', set: { snap: 3 } },
        { info: 'He sees camo bugs', set: { sees: 1 } },
        { info: 'New form: Cannon. One huge shot at a time, anywhere on the map' },
        { info: 'Every form reaches further, and the Blaster hits 1 more bug', add: { range: .3, targets: 1 } },
        { info: 'New ability: Giant robot. You choose where he lands' },
        { info: 'Every form hits harder', add: { dmg: 2 } },
        { info: 'Every form shoots faster, and Shock slows bugs much more', mul: { rate: .85 }, set: { slow: .5 } },
        { info: 'Super magnet is ready sooner and rips the armour off bugs' },
        { info: 'Every form breaks armour and hits harder', add: { dmg: 2 }, set: { breaks: 1 } },
        { info: 'Giant robot stuns bugs for longer when he lands' },
        { info: 'Cannon shots explode and hit everything around', set: { blast: 1.4 } },
        { info: 'Giant robot is ready sooner' },
        { info: 'The Blaster hits 2 more bugs, and the first shot after a change hits 4 times as hard', add: { targets: 2 }, set: { snap: 4 } },
        { info: 'Every form hits much harder, and Giant robot lasts 4 s longer', add: { dmg: 5 } },
        { info: 'Omega Ribbit: far stronger in every form, and his satellite burns 3 groups from space every 5 s', add: { dmg: 9, targets: 2, range: .3 }, mul: { rate: .8 }, set: { super: { kind: 'orbit', every: 5, n: 3, r: 1.6, dmg: 130 } } }],
      abilities: [
        { id: 'magnet', name: 'Super magnet', level: 3, first: 12, info: 'Drags the bugs near him back into one heap and holds them there', at: n => ({ wait: n >= 13 ? 30 : 40, near: 4.4, dmg: 4 + n, hold: 2.2, strip: n >= 13 ? 1 : 0 }), more: [[13, 'Sooner, rips armour off']] },
        { id: 'mega', name: 'Giant robot', level: 10, first: 20, aimed: 1, info: 'Pick a spot: he crashes down there as a giant and fights everything around him', at: n => ({ wait: n >= 17 ? 48 : 62, dmg: Math.round(n * n * .24), time: n >= 19 ? 12 : 8, stun: n >= 15 ? 2 : 1 }), more: [[15, 'Longer stun'], [17, 'Ready sooner'], [19, 'Lasts 4 s longer']] }] }
  };
  /* The robot's forms: what each makes of his own numbers. far: anywhere on the map. He needs CHANGE seconds between two changes. */
  const FORMS = [
    { id: 'blaster', name: 'Blaster', level: 1, info: 'Quick shots, good against everything', rate: 1, reach: 1, dmg: 1 },
    { id: 'shock', name: 'Shock', level: 4, info: 'Zaps and slows every bug close to him', rate: 1.5, reach: .78, dmg: .55, all: 1 },
    { id: 'cannon', name: 'Cannon', level: 8, info: 'One huge shot at a time, anywhere on the map', rate: 2.6, reach: 1, dmg: 6, far: 1 }
  ], CHANGE = 3, FLIGHT = .7, GIANT = 3.1;                          // FLIGHT: seconds up and down; GIANT: how far he reaches as one
  function formed(st, n) {
    const F = FORMS[n]; st.rate = tidy(st.rate * F.rate); st.range = F.far ? 30 : tidy(st.range * F.reach); st.dmg = Math.max(1, Math.round(st.dmg * F.dmg)); if (F.all) st.targets = 99; else { st.slow = 0; if (F.far) st.targets = 1; } if (!F.far) st.blast = 0; return st;
  }
  /* The necromancer's skeletons, in the order he learns them. They live on his `army`, walk along the path towards the nearest bug
     and crumble after `hits` attacks or LIFE seconds. dmg is times his power; n bugs a blow; blast hits all around the bug it strikes. */
  const BONES = {
    bones:  { name: 'Bone warrior', level: 1,  dmg: 1,   hits: 9,  every: .9,  reach: .9,  speed: 2.7, n: 1 },
    archer: { name: 'Bone archer',  level: 4,  dmg: 1.2, hits: 12, every: 1,   reach: 3.6, speed: 2.4, n: 2 },
    bomber: { name: 'Bomber',       level: 6,  dmg: 5,   hits: 1,  every: 1,   reach: .7,  speed: 4.2, n: 1, blast: 1.6, breaks: 1 },
    knight: { name: 'Bone knight',  level: 8,  dmg: 2,   hits: 14, every: .95, reach: 1.1, speed: 2.7, n: 3, breaks: 1, push: .4 },
    mage:   { name: 'Frost mage',   level: 12, dmg: 1.6, hits: 12, every: 1.4, reach: 3.6, speed: 2.4, n: 1, blast: 1.4, breaks: 1, slow: .75 },
    rider:  { name: 'Bone rider',   level: 14, dmg: 6,   hits: 99, every: 0,   reach: .9,  speed: 6.5, n: 9, breaks: 1, runs: 1 },
    giant:  { name: 'Bone giant',   level: 18, dmg: 7,   hits: 22, every: 1.7, reach: 1.5, speed: 1.9, n: 1, blast: 2, breaks: 1, push: .9 }
  };
  /* The General's troops, the same way. heavy: how much longer he takes when the player chooses who comes. one: only one of them at a time (a tank comes instead). drop: comes down by parachute in front of the first bug
     and life: how many seconds he stays, if not LIFE. */
  const TROOPS = {
    trooper: { name: 'Trooper',      dmg: 1,   hits: 12, every: .8,  reach: 2.3, speed: 2.4, n: 1 },
    bazooka: { name: 'Bazooka',      dmg: 3,   hits: 7,  every: 1.5, reach: 3.2, speed: 2.1, n: 1, blast: 1, breaks: 1 },
    guard:   { name: 'Shield guard', dmg: 2,   hits: 13, every: .9,  reach: 1.1, speed: 2.5, n: 3, breaks: 1, push: .35 },
    tank:    { name: 'Tank',         dmg: 6,   hits: 16, every: 1.4, reach: 3.7, speed: 1.6, n: 1, blast: 1.2, breaks: 1, mid: 1, heavy: 1.35 },
    titan:   { name: 'Titan tank',   dmg: 22,  hits: 60, every: 1.2, reach: 4.6, speed: 1.1, n: 1, blast: 1.8, breaks: 1, push: .5, mid: 1, one: 1, life: 60 },
    para:    { name: 'Paratrooper',  dmg: 2,   hits: 24, every: .45, reach: 2.3, speed: 2.6, n: 1, drop: 1 },
    jetpack: { name: 'Jetpack frog', dmg: 5,   hits: 13, every: 1,   reach: 3.3, speed: 3.8, n: 1, blast: 1.1, breaks: 1, drop: 1, heavy: 1.6 }
  }, UNITS = Object.assign({}, BONES, TROOPS), ARMY_MOST = 60, FALL = 1.1;
  /* What the player can tell a General: how his troops fight (`stance`), which of the kinds he knows come (`pick`, null: his own mix) and where they
     wait (`flag`, a place on the path). near: how far from the flag a bug may be; hit, walk, fire: times that; tires: how much sooner they leave. */
  const STANCES = [
    { id: 'attack', name: 'Attack', info: 'They go after bugs anywhere on the path', near: 99, hit: 1, walk: 1, fire: 1, tires: 1 },
    { id: 'hold', name: 'Hold', info: 'They stay by the flag and hit 35% harder', near: 3.4, hit: 1.35, walk: 1, fire: 1, tires: 1 },
    { id: 'rush', name: 'Rush', info: 'They run and fire 30% faster, but leave sooner', near: 99, hit: 1, walk: 1.6, fire: 1.3, tires: 1.6 }
  ];
  const knows = f => { const got = new Set(FROGS[f.type].base.troops); FROGS[f.type].paths.forEach((p, i) => p.slice(0, f.tiers[i]).forEach(u => u.set && u.set.troops && u.set.troops.forEach(k => got.add(k)))); return Object.keys(TROOPS).filter(k => got.has(k)); };
  const calls = f => f.pick || knows(f).filter(k => f.st.troops.includes(k));
  const LIFE = 26, SOUL = .08, DRAGON = 7.5, APART = 10;                           // SOUL: how many seconds sooner a popped bug brings the next one; DRAGON: its speed; APART: how far behind the second one flies
  /* Moves of their own, in the order they learn them (`moves` counts how many are open). The warrior's is standing up again once; the others
     take the place of a blow every `every` seconds: mul is times a normal blow's damage, r how far round him, n the most bugs. */
  const MOVES = { bones: {}, archer: { every: 5, r: 4.4, n: 6, mul: 1.5 }, knight: { every: 5, r: 1.7, n: 8, mul: 1.5, push: .7, stun: .3 }, mage: { every: 6, r: 2.1, n: 12, mul: 1, stun: .8 }, giant: { every: 6, r: 2.7, n: 20, mul: 1.5, push: .6, stun: .5 } }, learned = (st, k) => k in MOVES && Object.keys(MOVES).indexOf(k) < st.moves;
  const HERO_XP = [170, 240, 380, 540, 700, 980, 1280, 1540, 1620, 1760, 1780, 1830, 1820, 1890, 1860, 1830, 1920, 1880, 1960], TOP_LEVEL = 20;   // to level 2, 3 ... 20
  const roundXp = r => Math.min(440, 90 + 22 * r), LEAP = .4, SOLO = 1.45, CHARGE = 11, KNOCK = 13;   // the leap to and from the path in seconds, then speeds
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
    if (t[path] === 4 && g.sides[s].frogs.filter(q => q !== f && q.type === f.type && q.tiers[path] === 5).length >= TOP_EACH) return { why: 'taken' };
    return { next: less ? Object.assign({}, next, { cost: less }) : next };
  }
  /* Who is helped by which drummer. Worked out again whenever a frog comes, goes or gets better: f.aid is { fast, hard }, and what a drummer
     lends goes into the frog's own numbers. Farms get nothing out of it, and drummers do not help each other. */
  const helped = (d, f) => d !== f && !f.st.fast && !f.st.grows && far(d.x - f.x, d.z - f.z) <= d.st.range;
  function tune(side) {
    for (const f of side.frogs) f.st = f.type === 'robo' ? formed(heroStats(f.type, f.level), f.form) : f.level ? heroStats(f.type, f.level) : statsFor(f.type, f.tiers);
    const band = side.frogs.filter(f => f.st.fast);
    for (const f of side.frogs) { f.aid = null; for (const d of band) if (helped(d, f)) { f.aid = { fast: Math.max(f.aid ? f.aid.fast : 1, d.st.fast), hard: Math.max(f.aid ? f.aid.hard : 1, d.st.hard) }; Object.assign(f.st, d.st.lends); } }
  }
  const sellFor = f => Math.floor(f.spent * (f.st.resale || .7));
  const sizeOf = type => { const d = defOf(type); return d && d.foot || FROG_R; }, full = (side, type) => { const n = defOf(type).limit; return !!n && side.frogs.filter(f => f.type === type).length >= n; };
  /* Farming. Lilies come up over the first GROW_TIME seconds of a round and lie around the farm until they are picked up or wilt.
     gain() is for income of every kind: while there is a debt, half of it goes there. */
  const GROW_TIME = 10, AROUND = [[.2, 1.5], [-1.4, .7], [1.45, .6], [-.7, 1.55], [1.1, 1.35], [-1.6, -.3], [1.65, -.35], [-1.25, 1.3], [.7, 1.75], [-.25, 1.85], [1.75, .2], [-1.8, .3]];
  function gain(side, n) { const back = side.debt > 0 ? Math.min(side.debt, Math.floor(n / 2)) : 0; side.debt -= back; side.cash += n - back; }
  function earn(g, s, f, n, x, z, how) { gain(g.sides[s], n); f.earned += n; g.events.push({ e: 'earn', s, id: f.id, x, z, n, how }); }
  const interest = f => Math.min(.24, tidy(.08 + (f.kept || 0) * .04));      // more for every round the bank is left alone
  function empty(g, s, f) { const n = f.bank; f.bank = 0; f.kept = 0; if (n > 0) earn(g, s, f, n, f.x, f.z, 'bank'); }
  function grow(g, s, f) {
    const side = g.sides[s], st = f.st; if (f.crop <= 0 || (f.cd -= DT) > 0) return;
    const n = Math.floor(st.worth); f.crop--; f.cd += GROW_TIME / st.grows;
    if (st.bank) { f.bank = Math.min(st.bank, f.bank + n); if (f.bank >= st.bank && st.ducks) empty(g, s, f); }
    else { const p = AROUND[f.grown++ % AROUND.length], x = Math.max(.4, Math.min(FIELD.w - .4, f.x + p[0])), z = Math.max(.4, Math.min(FIELD.d - .4, f.z + p[1])); side.lilies.push({ id: g.nextId++, by: f.id, x, z, fx: f.x, fz: f.z, n, t: st.lasts, life: st.lasts, crate: 0, half: 0, bursts: st.bursts || 0 }); g.events.push({ e: 'grow', s, id: f.id, x: f.x, z: f.z }); }
  }
  /* A lily picked up, or the half that a wilted crate still brings. Picked up by hand in one go, every lily pays 3% more than the one
     before, up to 30%: how: 'pick' keeps that streak going, a duck does not. A rainbow lily bursts into gold ones when it is picked. */
  const STREAK = .03, STREAK_MOST = 10, STREAK_FOR = 1.6;
  const inside = (v, most) => Math.max(.4, Math.min(most - .4, v));
  function pick(g, s, q, share, how) {
    const side = g.sides[s], f = side.frogs.find(f => f.id === q.by), farm = f && f.st.grows; let k = 1, run = 0;
    if (farm && how === 'pick') { run = side.streakT > 0 ? side.streak : 0; k = 1 + Math.min(STREAK_MOST, run) * STREAK; side.streak = ++run; side.streakT = STREAK_FOR; }
    const n = Math.floor(q.n * share * k); q.gone = true; if (farm) f.earned += n; gain(side, n); g.events.push({ e: 'earn', s, id: q.id, by: q.by, x: q.x, z: q.z, n, how, run, bursts: q.bursts || 0 });
    for (let i = 0; i < (q.bursts || 0); i++) { const p = BURST[i % 4], x = inside(q.x + p[0], FIELD.w), z = inside(q.z + p[1], FIELD.d); side.lilies.push({ id: g.nextId++, by: q.by, x, z, fx: q.x, fz: q.z, n: Math.floor(q.n * .45), t: 10, life: 10, crate: 0, half: 0, seed: 1 }); }
  }
  const BURST = [[-.62, -.5], [.66, -.36], [-.42, .62], [.5, .66]], DUCK = 2.3, HOME = [[-1.05, .6], [-.42, 1.08], [.3, 1.3]];
  // his ducks: each one waddles to the oldest lily that nobody else is after, picks it up, and goes home when there is nothing to do
  function ducks(g, s, f) {
    const side = g.sides[s]; while (f.ducks.length < f.st.ducks) f.ducks.push({ id: g.nextId++, x: tidy(f.x - .5), z: tidy(f.z + .6), to: 0 });
    f.ducks.forEach((u, i) => {
      let q = side.lilies.find(q => q.id === u.to && !q.gone);
      if (!q) { q = side.lilies.find(q => q.by === f.id && !q.gone && q.life - q.t > 1.6 && !f.ducks.some(o => o.to === q.id)); u.to = q ? q.id : 0; }
      const tx = q ? q.x : f.x + HOME[i % 3][0], tz = q ? q.z : f.z + HOME[i % 3][1], l = far(tx - u.x, tz - u.z), v = DUCK * DT;
      if (l > v) { u.x = tidy(u.x + (tx - u.x) / l * v); u.z = tidy(u.z + (tz - u.z) / l * v); } else if (q) { u.to = 0; pick(g, s, q, 1, 'duck'); }
    });
  }
  /* The tractor. It drives along the path to the nearest bug, goes slower while it mows, and every bug it pops pays a little, up to
     `most` in one round. way: which way it drives, turn: how long until it may turn round. */
  function mow(g, s, f, quick) {
    const M = f.st.mow, side = g.sides[s], end = g.map.track.length - 1.2; if (!f.rig) f.rig = { id: g.nextId++, d: Math.max(3, Math.min(end, nearestD(g.map, f.x, f.z))), way: -1, cd: 0, turn: 0, paid: 0, busy: 0, x: 0, z: 0 };
    const u = f.rig, home = nearestD(g.map, f.x, f.z), live = side.bugs.filter(b => !b.dead && b.d > .5 && !(b.gone > 0) && !(b.under > 0) && (M.sees || f.st.sees || !(b.mod & CAMO)));
    let b = null, l = 1e9; for (const o of live) { const k = Math.abs(o.d - u.d); if (k < l) { l = k; b = o; } }
    u.turn = Math.max(0, tidy(u.turn - DT)); const goal = b ? b.d : home, off = goal - u.d;
    if (u.turn <= 0 && Math.abs(off) > (b ? M.r * .5 : .3) && (off > 0) !== (u.way > 0)) { u.way = -u.way; u.turn = .8; }
    if (b || Math.abs(off) > .3) u.d = tidy(Math.max(1, Math.min(end, u.d + u.way * M.speed * (l < M.r ? .45 : 1) * DT * quick)));
    const p = pathAt(g.map, u.d); u.x = tidy(p[0]); u.z = tidy(p[1]); u.busy = Math.max(0, tidy(u.busy - DT));
    if ((u.cd -= DT * quick) > 0) return; u.cd = 0;
    const hit = live.filter(o => far(o.x - u.x, o.z - u.z) <= M.r); if (!hit.length) return; u.cd = M.every; u.busy = .5; let n = 0;
    for (const o of hit) { const was = side.popped; hurt(g, s, o, M.dmg, f, M.breaks); n += (side.popped - was) * M.pay; }
    n = Math.min(n, M.most - u.paid); g.events.push({ e: 'mow', s, id: u.id, x: u.x, z: u.z, n: g.sudden ? 0 : n });
    if (n > 0 && !g.sudden) { u.paid += n; gain(side, n); f.earned += n; }
  }
  // between two rounds: the bank's interest, the exchange's bonus, and a new crop
  function harvest(g, s) {
    for (const f of g.sides[s].frogs) if (f.st.grows) {
      const st = f.st; if (g.round && st.bank) { f.bank = Math.min(st.bank, Math.floor((f.bank + st.extra) * (1 + interest(f)))); f.kept = Math.min(4, (f.kept || 0) + 1); if (f.bank >= st.bank && st.ducks) empty(g, s, f); }
      if (g.round && st.bonus) earn(g, s, f, st.bonus, f.x, f.z, 'bonus');
      if (f.rig) f.rig.paid = 0; f.crop += st.grows; f.cd = Math.max(f.cd, .6);
    }
  }
  /* Bubbles. What a bubble will do is written on the bug itself, so it still works after the frog is sold. */
  const WET = 2.4, SPIKE_EVERY = .25, owner = (side, id) => side.frogs.find(f => f.id === id);
  // Slows never cancel each other: the strongest one counts, for as long as the longest one lasts.
  /* What he is bad at: tough bugs struggle free sooner and shrug off soap (as the big ones do in Battles 2), and
     bubbles slide off armour until he has Slippery soap. grip: how much of a bubble or a soapy slow is left on a bug. */
  const grip = b => b.hp < 8 ? 1 : b.hp < 40 ? .75 : b.hp < 160 ? .5 : .3, slick = (b, st) => BUGS[b.type].boss || b.mod & ARMOUR && !st.breaks;
  const soapy = (b, k) => 1 - (1 - k) * grip(b);
  function slowDown(b, to, time) { if (BUGS[b.type].air) return; if (BUGS[b.type].boss) to = (1 + to) / 2; b.slow = b.slowT > 0 ? Math.min(b.slow, to) : to; b.slowT = Math.max(b.slowT, time); }
  function trap(b, f, time, dmg) {
    if (b.dead || b.trap > 0 || b.wet > 0) return false; const st = f.st; if (slick(b, st)) return false; time = Math.max(.35, time * grip(b));
    b.trap = time; b.push = 0; b.bubble = { by: f.id, dmg, breaks: st.breaks || 0, burst: st.burst || 0, splash: st.splash || 0, after: st.after || 0, afterFor: st.afterFor || 0, soft: st.soft || 0, spikes: st.spikes || 0, next: SPIKE_EVERY };
    if (st.soft) { b.soft = st.soft; b.softT = time + 1.5; } return true;
  }
  function popBubble(g, s, b) {
    const q = b.bubble, side = g.sides[s], f = owner(side, q.by); b.bubble = null; b.trap = 0; b.wet = WET; if (q.after) slowDown(b, soapy(b, q.after), q.afterFor);
    g.events.push({ e: 'popb', s, id: b.id, x: b.x, z: b.z, r: q.burst ? q.splash : 0 });
    if (q.dmg && !b.dead) hurt(g, s, b, q.dmg, f, q.breaks);
    if (q.burst) for (const o of side.bugs.slice()) if (o !== b && !o.dead && far(o.x - b.x, o.z - b.z) < q.splash) hurt(g, s, o, q.burst, f, q.breaks);
  }
  /* Poison. One dose per bug: a stronger one takes over, the same one starts again, a weaker one does nothing. It is written on the
     bug, so it works on after the frog is sold. NAP: how long a bug stays awake after a sleepy dart. */
  const POIS_EVERY = .5, NAP = 2.2, dose = st => ({ dmg: st.pois, left: st.lasts, bite: st.bite || 0, spread: st.spread || 0, jumps: st.jumps || 0, leap: st.leap || 0 });
  const dosed = (b, n) => !!b.pois && b.pois.dmg >= n;
  function poison(b, by, q) {
    if (b.dead || b.pois && (b.pois.dmg > q.dmg || b.pois.dmg === q.dmg && b.pois.left >= q.left)) return false;
    b.pois = { by, dmg: q.dmg, left: q.left, bite: q.bite, spread: q.spread, jumps: q.jumps, leap: q.leap, full: q.full || q.left, next: b.pois ? b.pois.next : POIS_EVERY }; return true;
  }
  // a poisoned bug died: its dose starts again on the nearest bugs that have none as strong
  function pass(g, s, b) {
    const q = b.pois, gap = o => far(o.x - b.x, o.z - b.z); if (!q || !(q.jumps > 0)) return;
    const near = g.sides[s].bugs.filter(o => o !== b && !o.dead && !dosed(o, q.dmg) && gap(o) < q.leap).sort((a, c) => gap(a) - gap(c) || a.id - c.id).slice(0, q.spread);
    for (const o of near) { poison(o, q.by, Object.assign({}, q, { left: q.full, jumps: q.jumps - 1 })); g.events.push({ e: 'spread', s, id: o.id, x: b.x, z: b.z, tx: o.x, tz: o.z }); }
  }
  // a dart lands
  function sting(g, s, b, f, st) {
    if (st.stun && !BUGS[b.type].boss && !(b.nap > 0) && !(b.trap > 0)) { b.daze = Math.max(.2, st.stun * grip(b)); b.nap = b.daze + NAP; }
    poison(b, f.id, dose(st)); if (!(b.mod & ARMOUR) || st.breaks) hurt(g, s, b, st.dmg, f, st.breaks); else if (st.heavy) g.events.push({ e: 'bounce', s, id: b.id, x: b.x, z: b.z });
  }
  const AIMS = ['First', 'Last', 'Close', 'Strong'];

  // Sends: bugs you pay to put on the other player's track. They raise your income for good.
  const SENDS = [
    { id: 'red',    name: 'Red ants',   count: 6, gap: .3,  cost: 40,   income: 2,  round: 1 },
    { id: 'camo',   type: 'red', mod: CAMO,   name: 'Camo ants',     count: 6, gap: .3, cost: 80, income: 2, round: 12 },
    { id: 'armour', type: 'red', mod: ARMOUR, name: 'Armoured ants', count: 6, gap: .3, cost: 80, income: 2, round: 18 },
    { id: 'blue',   name: 'Blue ants',  count: 6, gap: .3,  cost: 80,   income: 4,  round: 2 },
    { id: 'green',  name: 'Green ants', count: 6, gap: .3,  cost: 120,  income: 6,  round: 3 },
    { id: 'wasp',   name: 'Wasps',      count: 5, gap: .35, cost: 75,   income: 2,  round: WASP_FROM },
    { id: 'snail',  name: 'Snails',     count: 2, gap: .7,  cost: 350,  income: 12, round: 8 },
    { id: 'beetle', name: 'Beetle',     count: 1, gap: 1,   cost: 120, income: 0,  round: 25 },
    { id: 'king',   name: 'Boss',       count: 1, gap: 1,   cost: 150, income: 0,  round: 15 }
  ].map(d => Object.assign({ type: d.id, mod: 0 }, d)).filter(d => d.id === 'king' || ENABLED.bugs.includes(d.type)).sort((a, b) => (a.id === 'king') - (b.id === 'king') || a.round - b.round);
  /* The boss is the one to save up for: whichever boss the round has. It does not wait in the queue. The other player is warned, it
     comes BOSS_WARN seconds later, and the next one can be sent BOSS_WAIT seconds after this one. */
  const BOSS_WARN = 5, BOSS_WAIT = 60;
  const MAX_QUEUE = 6;
  const BOOSTS = 3, BOOST_TIME = 12, FROG_BOOST = 5 / 3, BUG_BOOST = 1.25, FROG_WAIT = 40, BUG_WAIT = 30, FIRST_WAIT = 20, TOUGH = 1100, CURVE = 1.7;   // bugs in round 100 are TOUGH times tougher; CURVE is how late the climb comes   // uses per match, seconds, speed-ups, seconds from one use to the next, and before the first frog boost

  const ONE_BUG = !ENABLED.bugs.includes('blue');                      // the ants wear armour instead of there being many kinds of bugs
  // How many times tougher bugs are in a round: a steady climb over all 100 rounds.
  const LATE = r => 1 + .7 * Math.pow(Math.max(0, r - 30) / (ROUNDS - 30), 1.4);   // and from round 30 on a match gets harder and harder: 70% tougher at the end
  const toughness = r => tidy(LATE(r) * (1 + (ONE_BUG ? TOUGH : 15) * Math.pow(Math.max(0, r - 1) / (ROUNDS - 1), CURVE) + 2500 * Math.pow(Math.max(0, r - 1) / (ROUNDS - 1), 6)));   // the last part is for the final upgrades
  /* What a send costs and earns now. Sent bugs are as tough as the round's own, but the price climbs far slower than they do.
     The income is set by how fast it pays the send back: in 2 to 3 minutes early on, then 15 seconds slower every round. */
  const EARNS = { wasp: .9, camo: .8, armour: .8 };                    // these are harder to stop, so they earn a little less
  function sendPrice(d, r) { const cost = Math.round(d.cost * Math.sqrt(toughness(r)) / 5) * 5; return { cost, income: d.income ? Math.max(1, Math.round(cost * (EARNS[d.id] || 1) * PAY_EVERY / (150 + 15 * (r - 1)))) : 0 }; }
  function wave(r) {
    if (ONE_BUG) {
      // every so often part of the wave is camo, armoured or both, and that part grows
      const king = r % KING_EVERY === 0 ? 1 : 0, bosses = r >= BOSS_FROM && r % 5 === 0 ? (1 + Math.floor((r - BOSS_FROM) / 40)) * (r > ROUNDS ? 2 : 1) - king : 0,
        n0 = Math.round(8 + r * .32) * (r > ROUNDS ? 3 : 1) - (bosses + king) * 6 + (king && r < BOSS_FROM ? 3 : 0), wasps = r >= WASP_FROM && r % 3 === 2 ? Math.round(n0 * .35) : 0, n = n0 - wasps, part = Math.round(n * (.2 + r * .002)), out = [];
      if (r >= CAMO_FROM && r % 3 === 0) out.push([part, CAMO]);
      if (r >= ARMOUR_FROM && r % 4 === 0) out.push([part, ARMOUR]);
      if (r >= BOTH_FROM && r % 10 === 5) out.push([Math.round(part / 2), CAMO | ARMOUR]);
      out.unshift([n - out.reduce((a, q) => a + q[0], 0), 0]);
      const gap = Math.min(.7, WAVE_TIME * (r > ROUNDS ? 3 : 1) / n); let before = 0;
      const all = out.map(([k, mod]) => { const q = [ENABLED.bugs[0], k, gap, mod, before * gap]; before += k; return q; });   // one group after another
      if (wasps) all.push(['wasp', wasps, .35, 0, 3]);                  // they start late and overtake the ants
      if (king) all.push(['king', 1, 2, 0, 1]); if (bosses) all.push(['beetle', bosses, 2, 0, king ? 5 : 1]); return all;
    }
    const fixed = [null,
      [['red', 10, .8]], [['red', 16, .55]], [['blue', 10, .7]], [['blue', 14, .5]], [['green', 12, .6]],
      [['wasp', 8, .7]], [['green', 22, .4]], [['snail', 3, 2], ['blue', 12, .5]], [['wasp', 18, .4]], [['snail', 7, 1.3]]];
    if (fixed[r]) return fixed[r];
    return [['beetle', Math.max(1, Math.floor((r - 9) / 2)), 3], ['snail', r - 5, .9], ['wasp', r * 2, .3]];
  }

  /* A team is TEAM different frogs, picked before the match; only those can be placed. teamIn() makes a proper one of whatever it gets. */
  const TEAM = 3;
  function teamIn(t) { const all = Object.keys(FROGS), out = []; for (const k of (Array.isArray(t) ? t : []).concat(all)) if (all.includes(k) && !out.includes(k) && out.length < TEAM) out.push(k); return out; }
  function createGame(mapIndex, heroes, teams) {
    const side = s => ({ team: teams && teams[s] ? teamIn(teams[s]) : Object.keys(FROGS), hero: { type: heroes && heroes[s] || 'croaks', got: 0, wait: [0, 0], run: null }, cash: START_CASH, income: START_INCOME, lives: START_LIVES, frogs: [], lilies: [], streak: 0, streakT: 0, gold: { t: 0, pay: 0, left: 0, by: 0 }, debt: 0, bugs: [], shots: [], spawns: [], sends: [], sendT: 0, boss: 0, bossW: 0, bossK: 0, darkT: 0, sab: { rob: 0, jam: 0, ship: 0 }, frogBoosts: BOOSTS, bugBoosts: BOOSTS, frogBoostT: 0, bugBoostT: 0, roll: 1, rollT: 0, frogBoostW: FIRST_WAIT, bugBoostW: 0, clearT: 0, popped: 0, sent: 0 });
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
      case 'place': return (own(FROGS, c.type) && me.team.includes(c.type) || own(HEROES, c.type) && me.hero.type === c.type && !heroOf(me)) && Number.isFinite(c.x) && Number.isFinite(c.z) && me.cash >= defOf(c.type).cost && !full(me, c.type) && canPlace(g, s, c.x, c.z, c.type);
      case 'upgrade': { const p = c.path || 0; if (!frog || frog.level || !Number.isInteger(p) || p < 0 || p >= frog.tiers.length) return false; const next = upgradeOn(g, s, frog, p).next; return !!next && me.cash >= next.cost; }
      case 'sell': return !!frog;
      case 'aim': return !!frog && !frog.st.grows;
      case 'fly': return !!frog && !!frog.st.flies && (c.x === null || Number.isFinite(c.x) && Number.isFinite(c.z) && c.x >= 0 && c.z >= 0 && c.x <= FIELD.w && c.z <= FIELD.d && (c.ux === undefined || Number.isFinite(c.ux) && Number.isFinite(c.uz)));
      case 'grab': return Array.isArray(c.ids) && c.ids.length < 60 && c.ids.some(id => me.lilies.some(q => q.id === id));
      case 'empty': return !!frog && frog.bank > 0;
      case 'level': return !!frog && frog.level > 0 && frog.level < TOP_LEVEL && me.cash >= levelCost(me, frog);
      case 'camo': return !!frog && !!frog.st.sees;
      case 'stance': return !!frog && !!frog.st.leads && Number.isInteger(c.n) && !!STANCES[c.n] && (frog.stance || 0) !== c.n;
      case 'troop': { if (!frog || !frog.st.leads || !knows(frog).includes(c.k)) return false; const now = calls(frog); return now.length > 1 || now[0] !== c.k; }   // somebody has to come
      case 'flag': return !!frog && !!frog.st.leads && (c.x === null ? !!frog.flag : Number.isFinite(c.x) && Number.isFinite(c.z) && c.x >= 0 && c.z >= 0 && c.x <= FIELD.w && c.z <= FIELD.d);
      case 'form': return !!frog && frog.type === 'robo' && Number.isInteger(c.n) && !!FORMS[c.n] && frog.level >= FORMS[c.n].level && frog.form !== c.n && !(frog.shift > 0) && !me.hero.run;
      case 'ability': if (frog && frog.level) { const q = Number.isInteger(c.n) && HEROES[frog.type].abilities[c.n]; return !!q && frog.level >= q.level && !(me.hero.wait[c.n] > 0) && !me.hero.run && (!q.aimed || Number.isFinite(c.x) && Number.isFinite(c.z) && c.x >= 0 && c.x <= FIELD.w && c.z >= 0 && c.z <= FIELD.d); } return !!frog && !!frog.st.ability && !(frog.wait > 0) && !(frog.st.ability.debt && me.debt > 0);
      case 'send': { const d = SENDS.find(x => x.id === c.id); return !!d && g.round >= d.round && me.cash >= sendPrice(d, g.round).cost && (d.id === 'king' ? !(me.bossW > 0) : me.sends.length < MAX_QUEUE); }
      case 'frogBoost': case 'bugBoost': return me[c.do + 's'] > 0 && !(me[c.do + 'W'] > 0);
      case 'quit': return true;
    }
    return false;
  }
  function command(g, s, c) {
    if (!allowed(g, s, c)) return false;
    const me = g.sides[s], frog = me.frogs.find(f => f.id === c.frog);
    if (c.do === 'place' && HEROES[c.type]) {
      const cost = HEROES[c.type].cost, f = { id: g.nextId++, type: c.type, x: c.x, z: c.z, tiers: [0, 0, 0], level: 1, bought: 0, st: heroStats(c.type, 1), ...(c.type === 'mort' ? { army: [], next: 1.5, turn: 0, home: nearest(g.map, c.x, c.z) } : c.type === 'robo' ? { form: 0, shift: 0, snap: 0 } : {}), cd: .5, spent: cost, aim: 0, licks: 0, pops: 0, wait: 0, rushT: 0, rush: null };
      me.cash -= cost; me.frogs.push(f); g.events.push({ e: 'place', s, id: f.id, x: f.x, z: f.z }); levelUp(g, s, f, true); tune(me);
    } else if (c.do === 'level') {
      const cost = levelCost(me, frog); me.cash -= cost; frog.spent += cost; frog.bought += cost; levelUp(g, s, frog);
    } else if (c.do === 'form') { frog.form = c.n; frog.shift = CHANGE; frog.snap = 1; frog.cd = .35; tune(me); g.events.push({ e: 'form', s, id: frog.id, n: c.n, x: frog.x, z: frog.z });
    } else if (c.do === 'camo') { frog.camo = !frog.camo;
    } else if (c.do === 'stance') { frog.stance = c.n; g.events.push({ e: 'order', s, id: frog.id, n: c.n, x: frog.x, z: frog.z });
    } else if (c.do === 'troop') { const now = calls(frog); frog.pick = knows(frog).filter(k => now.includes(k) !== (k === c.k));
    } else if (c.do === 'flag') { frog.flag = c.x === null ? 0 : Math.max(1.5, Math.min(g.map.track.length - 2, nearestD(g.map, c.x, c.z))); const p = pathAt(g.map, frog.flag || frog.home); g.events.push({ e: 'rally', s, id: frog.id, home: frog.flag ? 0 : 1, x: tidy(p[0]), z: tidy(p[1]) });
    } else if (c.do === 'place') {
      const cost = FROGS[c.type].cost, tiers = FROGS[c.type].paths.map(() => 0), f = { id: g.nextId++, type: c.type, x: c.x, z: c.z, tiers, st: statsFor(c.type, tiers), cd: .5, spent: cost, aim: 0, licks: 0, pops: 0, wait: 0, rushT: 0, rush: null };
      if (f.st.flies) Object.assign(f, { hx: f.x, hz: f.z, park: null, rcd: 0, gcd: 0, wing: [] }); if (f.st.jet) Object.assign(f, { ux: s ? 1 : -1, uz: 0, go: null, bcd: 0 });
      if (f.st.magic) Object.assign(f, { mcd: 1, dcd: 0 });
      if (f.st.hops) Object.assign(f, { hx: f.x, hz: f.z, chain: 0, cut: [], scd: 0 });
      if (f.st.leads) Object.assign(f, { army: [], next: 1, turn: 0, home: nearest(g.map, f.x, f.z) });
      if (f.st.grows) Object.assign(f, { cd: 0, crop: 0, grown: 0, earned: 0, bank: 0, kept: 0, ducks: [], rig: null });
      me.cash -= cost; me.frogs.push(f); tune(me); g.events.push({ e: 'place', s, id: f.id, x: f.x, z: f.z });
    } else if (c.do === 'grab') { for (const q of me.lilies) if (c.ids.includes(q.id)) pick(g, s, q, 1, 'pick'); me.lilies = me.lilies.filter(q => !q.gone);
    } else if (c.do === 'empty') { empty(g, s, frog);
    } else if (c.do === 'upgrade') {
      const p = c.path || 0, next = upgradeOn(g, s, frog, p).next;
      me.cash -= next.cost; frog.spent += next.cost; { const had = frog.pick; frog.tiers[p]++; tune(me); if (had && next.set && next.set.troops) frog.pick = knows(frog).filter(k => had.includes(k) || next.set.troops.includes(k)); }
      g.events.push({ e: 'upgrade', s, id: frog.id, x: frog.x, z: frog.z });
    } else if (c.do === 'sell') {
      if (frog.bank > 0) empty(g, s, frog);
      me.cash += sellFor(frog); me.frogs.splice(me.frogs.indexOf(frog), 1); tune(me); if (frog.level) me.hero.run = null; g.events.push({ e: 'sell', s, id: frog.id, x: frog.x, z: frog.z });
    } else if (c.do === 'aim') {                                      // which bug to go for: the next choice, or the one before
      frog.aim = (frog.aim + (c.by === -1 ? AIMS.length - 1 : 1)) % AIMS.length;
    } else if (c.do === 'fly') { frog.park = c.x === null ? null : { x: tidy(c.x), z: tidy(c.z) };
      if (frog.st.jet) { frog.go = null; if (frog.park) { const l = far(c.ux || 0, c.uz || 0), q = l > .2 ? [tidy(c.ux / l), tidy(c.uz / l)] : along(g.map, nearestD(g.map, c.x, c.z)); frog.park.ux = q[0]; frog.park.uz = q[1]; } }
    } else if (c.do === 'ability' && frog.level) {
      const q = HEROES[frog.type].abilities[c.n], now = q.at(frog.level); me.hero.wait[c.n] = now.wait; g.events.push({ e: q.id, s, id: frog.id, x: frog.x, z: frog.z });
      if (q.id === 'bash') for (const b of me.bugs.slice()) { if (b.dead || far(b.x - frog.x, b.z - frog.z) > now.near) continue; if (!BUGS[b.type].boss) { b.push = now.push; if (now.stun) b.daze = Math.max(b.daze || 0, now.stun); } hurt(g, s, b, now.dmg, frog, true); }
      else if (q.id === 'party') { for (const b of me.bugs.slice()) { if (b.dead || far(b.x - frog.x, b.z - frog.z) > now.near) continue; if (!BUGS[b.type].boss && !(b.trap > 0)) { b.daze = Math.max(b.daze || 0, tidy(now.time * grip(b))); b.dance = 1; } if (now.soft) { b.soft = Math.max(b.softT > 0 ? b.soft : 1, now.soft); b.softT = now.time; } hurt(g, s, b, now.dmg, frog, true); } }
      else if (q.id === 'horde') {                                    // spread out in front of the bug that is furthest along
        const lead = me.bugs.reduce((d, b) => Math.max(d, b.dead ? 0 : b.d), 0) || frog.home; for (let i = 0; i < now.n; i++) raise(g, s, frog, now.mix[i % now.mix.length], Math.max(1, Math.min(g.map.track.length - 1, lead + 1.6 - i * .75)), 1);
      } else if (q.id === 'magnet') {                                 // all of them to where the last one is, so they stand in one heap
        const got = me.bugs.filter(b => !b.dead && b.d > .5 && far(b.x - frog.x, b.z - frog.z) <= now.near), back = got.filter(b => !BUGS[b.type].boss).reduce((d, b) => Math.min(d, b.d), 1e9);
        for (const b of got) { if (now.strip) b.mod &= ~ARMOUR; if (!BUGS[b.type].boss && !(b.trap > 0)) { b.push = Math.max(b.push || 0, tidy(b.d - back)); b.daze = Math.max(b.daze || 0, tidy(now.hold * grip(b))); } hurt(g, s, b, now.dmg, frog, true); }
      } else if (q.id === 'mega') me.hero.run = { mega: 1, d: tidy(now.time + FLIGHT * 2), time: now.time, x: tidy(c.x), z: tidy(c.z), next: 0, down: 0, dmg: now.dmg, stun: now.stun };
      else if (q.id === 'dragon') me.hero.run = { dragon: 1, d: g.map.track.length, next: 0, dmg: now.dmg, soft: now.soft, two: now.two };
      else if (q.id === 'solo') me.hero.run = { solo: 1, d: now.time, next: .3, dmg: now.dmg, n: now.n, fast: now.fast };
      else me.hero.run = { lead: LEAP, d: g.map.track.length, back: 0, dmg: now.dmg, hit: [], stun: now.stun, twice: now.twice };
    } else if (c.do === 'ability' && frog.st.ability.call) {          // in front of the first bug, or `wide`: all along the path, wherever there are bugs
      const q = frog.st.ability, live = me.bugs.filter(b => !b.dead && b.d > .5).sort((a, b) => b.d - a.d || a.id - b.id), hold = STANCES[frog.stance || 0].near < 9, lead = hold ? (frog.flag || frog.home) + q.n * .3 - 1.8 : live.length ? live[0].d : frog.home; frog.wait = q.wait; g.events.push({ e: 'call', s, id: frog.id, x: frog.x, z: frog.z, wide: q.wide || 0 });
      for (let i = 0; i < q.n; i++) raise(g, s, frog, q.call[i % q.call.length], Math.max(1, Math.min(g.map.track.length - 1, q.wide && !hold && live.length ? live[Math.floor(i * live.length / q.n)].d + .9 : lead + 1.8 - i * .6)), 1);
    } else if (c.do === 'ability' && frog.st.ability.shells) {        // from one end of the row of bugs to the other
      const q = frog.st.ability, l = me.bugs.filter(b => !b.dead && b.d > .5).sort((a, b) => b.d - a.d || a.id - b.id); frog.wait = q.wait; g.events.push({ e: 'call', s, id: frog.id, x: frog.x, z: frog.z, guns: 1 });
      for (let i = 0; i < q.shells; i++) { const b = l[i * 5 % (l.length || 1)], p = pathAt(g.map, b ? b.d + b.v * (.6 + i * .12) : g.map.track.length * (i + .5) / q.shells); drop(g, me, frog, p[0], p[1], .6 + i * .12, q.dmg, q.splash, 1); }
    } else if (c.do === 'ability' && frog.st.ability.heist) {
      const q = frog.st.ability, foe = g.sides[1 - s]; frog.wait = q.wait; steal(g, s, frog, Math.min(foe.cash * q.heist, q.more * g.round), 2);
    } else if (c.do === 'ability' && frog.st.ability.dark) {
      const q = frog.st.ability; frog.wait = q.wait; g.sides[1 - s].darkT = q.dark; g.events.push({ e: 'dark', s: 1 - s, by: frog.id, x: frog.x, z: frog.z, time: q.dark });
    } else if (c.do === 'ability' && frog.st.ability.trojan) {
      const q = frog.st.ability, foe = g.sides[1 - s]; frog.wait = q.wait; for (let i = 0; i < q.trojan; i++) { addBug(g, foe, 'trojan', i * 1.8, 0); foe.bugs[foe.bugs.length - 1].sent = true; } g.events.push({ e: 'trojan', s: 1 - s, by: frog.id, x: frog.x, z: frog.z });
    } else if (c.do === 'ability' && frog.st.ability.loan) {
      const q = frog.st.ability; frog.wait = q.wait; me.cash += q.loan; if (q.debt) me.debt = q.loan; if (q.touch) Object.assign(me.gold, { t: q.touch, pay: q.pay, left: q.most, by: frog.id }); g.events.push({ e: 'earn', s, id: frog.id, x: frog.x, z: frog.z, n: q.loan, how: 'loan', touch: q.touch || 0 });
    } else if (c.do === 'ability' && frog.st.ability.pour) {          // gold lilies come down all over his side, one after the other
      const q = frog.st.ability; frog.wait = q.wait; g.events.push({ e: 'pour', s, id: frog.id, x: frog.x, z: frog.z });
      for (let i = 0; i < q.pour && !g.sudden; i++) { const x = tidy(.8 + (i * 7 % q.pour) / (q.pour - 1) * (FIELD.w - 1.6)), z = tidy(.9 + (i * 11 % q.pour) / (q.pour - 1) * (FIELD.d - 1.8)); me.lilies.push({ id: g.nextId++, by: frog.id, x, z, fx: x, fz: z, n: Math.floor(frog.st.worth * .25), t: tidy(12 + i * .16), life: 12, crate: 0, half: 0, sky: 2 }); }
    } else if (c.do === 'ability' && frog.st.ability.hold) {          // it catches slippery and camo bugs too
      const q = frog.st.ability; frog.wait = q.wait; g.events.push({ e: 'giant', s, id: frog.id, x: frog.x, z: frog.z, time: q.hold });
      for (const b of me.bugs) if (!b.dead) { b.wet = 0; if (b.trap > 0) b.trap = Math.max(b.trap, q.hold * grip(b)); else trap(b, frog, q.hold, frog.st.dmg); }
    } else if (c.do === 'ability' && frog.st.ability.rain) {          // a stronger dose for every bug, camo ones too
      const q = frog.st.ability; frog.wait = q.wait; g.events.push({ e: 'rain', s, id: frog.id, x: frog.x, z: frog.z });
      for (const b of me.bugs) if (!b.dead) poison(b, frog.id, Object.assign(dose(frog.st), { dmg: frog.st.pois * q.rain, left: q.time }));
    } else if (c.do === 'ability' && frog.st.ability.crate) {
      const q = frog.st.ability, x = Math.max(.6, Math.min(FIELD.w - .6, frog.hx)), z = Math.max(.6, Math.min(FIELD.d - .6, frog.hz)); frog.wait = q.wait; g.events.push({ e: 'drop', s, id: frog.id, x, z });
      if (!g.sudden) me.lilies.push({ id: g.nextId++, by: frog.id, x, z, fx: x, fz: z, n: q.crate, t: 20, life: 20, crate: 1, half: .5, sky: 1 });
      if (q.storm) for (const b of me.bugs) if (!b.dead && !BUGS[b.type].boss) { b.push = Math.max(b.push || 0, q.storm); b.wind = 3; }
    } else if (c.do === 'ability' && frog.st.ability.air) { frog.wait = frog.st.ability.wait; airstrike(g, s, frog, frog.st.ability);
    } else if (c.do === 'ability' && frog.st.ability.wiz) { frog.wait = frog.st.ability.wait; spell(g, s, frog, frog.st.ability);
    } else if (c.do === 'ability' && frog.st.ability.nin) { frog.wait = frog.st.ability.wait; trick(g, s, frog, frog.st.ability);
    } else if (c.do === 'ability' && frog.st.ability.roll) {          // everybody on his side, wherever they stand
      const q = frog.st.ability; frog.wait = q.wait; me.roll = Math.max(me.rollT > 0 ? me.roll : 1, q.roll); me.rollT = Math.max(me.rollT, q.time); g.events.push({ e: 'ability', s, id: frog.id, x: frog.x, z: frog.z });
    } else if (c.do === 'ability') {
      const q = frog.st.ability, gap = f => far(f.x - frog.x, f.z - frog.z); frog.wait = q.wait;
      const near = me.frogs.filter(f => f !== frog && f.type === frog.type && Math.max(...f.tiers) < 4).sort((a, b) => gap(a) - gap(b) || a.id - b.id).slice(0, q.near);
      for (const f of [frog, ...near]) { f.rushT = q.time; f.rush = q; }
      g.events.push({ e: 'ability', s, id: frog.id, x: frog.x, z: frog.z });
    } else if (c.do === 'send') {
      const d = SENDS.find(x => x.id === c.id), now = sendPrice(d, g.round);
      me.cash -= now.cost; me.income += now.income; me.sent += d.count;
      if (d.id === 'king') { me.boss = BOSS_WARN; me.bossW = BOSS_WAIT; me.bossK = kingAt(g.round); g.events.push({ e: 'warn', s: 1 - s, king: me.bossK }); }
      else me.sends.push({ type: d.type, mod: d.mod, left: d.count, gap: d.gap });
    } else if (c.do === 'quit') { g.winner = 1 - s; g.quit = true; g.events.push({ e: 'end' }); }
    else { me[c.do + 's']--; me[c.do + 'T'] = BOOST_TIME; me[c.do + 'W'] = c.do === 'frogBoost' ? FROG_WAIT : BUG_WAIT; }
    return true;
  }

  // Brings a hero up to the level its XP is worth. Bought XP is lost when it is sold, earned XP is kept for the next time.
  function levelUp(g, s, f, quiet) {
    const me = g.sides[s], was = f.level; while (f.level < TOP_LEVEL && heroXp(me, f) >= HERO_NEEDS[f.level]) f.level++;
    if (f.level === was) return; tune(me);
    HEROES[f.type].abilities.forEach((q, i) => { if (was < q.level && f.level >= q.level) me.hero.wait[i] = Math.max(me.hero.wait[i], q.first); });
    if (!quiet) g.events.push({ e: 'level', s, id: f.id, x: f.x, z: f.z, n: f.level });
  }
  // The charge: he leaps to the eggs, runs the path towards the bugs, hits each of them once and leaps home.
  function charge(g, s, f) {
    const me = g.sides[s], q = me.hero.run;
    if (q.lead > 0) { q.lead -= DT; return; }
    if (q.d <= .3) { q.back += DT; if (q.back >= LEAP) { if (q.twice) Object.assign(q, { twice: 0, lead: LEAP, d: g.map.track.length, back: 0, hit: [] }); else me.hero.run = null; } return; }
    const from = q.d; q.d = Math.max(.3, q.d - CHARGE * DT);
    for (const b of me.bugs.slice()) { if (b.dead || b.d > from + .6 || b.d < q.d - .6 || q.hit.includes(b.id) || q.hit.includes(b.from)) continue; q.hit.push(b.id, b.from || b.id); hurt(g, s, b, q.dmg, f, true); if (!b.dead && !BUGS[b.type].boss) { b.push = Math.max(b.push || 0, .8); if (q.stun) b.daze = Math.max(b.daze || 0, q.stun); } }
  }

  // ---- the necromancer's army
  const thick = me => { let at = { x: 6, z: 8 }, best = 0; for (const b of me.bugs) { const n = me.bugs.filter(o => far(o.x - b.x, o.z - b.z) < GIANT - .6).length; if (n > best) { best = n; at = { x: Math.max(0, Math.min(FIELD.w, b.x)), z: Math.max(0, Math.min(FIELD.d, b.z)) }; } } return at; };   // where most of them are
  function nearest(map, x, z) { let best = 1, l = 99; for (let d = 1.5; d < map.track.length - 1; d += .25) { const p = pathAt(map, d), k = far(p[0] - x, p[1] - z); if (k < l) { l = k; best = d; } } return best; }
  const lane = (map, u) => { const p = pathAt(map, u.d), q = pathAt(map, u.d + .2), l = far(q[0] - p[0], q[1] - p[1]) || 1; u.x = tidy(p[0] + (q[1] - p[1]) / l * u.o); u.z = tidy(p[1] - (q[0] - p[0]) / l * u.o); };
  /* They keep apart, so the army looks as big as it is: each has a lane across the path, waits in rows up and down it, goes for a bug
     that fewer of the others are after, and steps back or forward from anyone it stands on. */
  const LANES = [0, -.56, .56, -.28, .28], ROOM = .75;
  function raise(g, s, f, k, d, extra) {
    const id = g.nextId++, u = { id, k, d, o: k === 'giant' || k === 'rider' || UNITS[k].mid ? 0 : LANES[f.lanes = ((f.lanes || 0) + 1) % LANES.length], x: 0, z: 0, hits: UNITS[k].hits, cd: UNITS[k].drop ? .2 : .7, up: UNITS[k].drop ? FALL : .6, t: UNITS[k].life || LIFE, extra: extra || 0, met: [], sp: 2 };
    lane(g.map, u); f.army.push(u); g.events.push({ e: 'raise', s, id, k, x: u.x, z: u.z, by: f.id }); return u;
  }
  function army(g, s, f, quick, out) {                                // out: he is knocked out, so nobody new comes, but the ones who are there fight on
    const side = g.sides[s], st = f.st, open = f.pick || st.troops || Object.keys(BONES).slice(0, st.kinds), way = STANCES[f.stance || 0], base = f.flag || f.home, pace = (st.pace || 1) * way.walk, aim = st.leads ? AIMS[f.aim] : 'Close';
    if (g.round && !out && (f.next -= DT * quick) <= 0) {
      if (f.army.filter(u => !u.extra).length >= st.most) f.next = 0;
      else { let k = open[f.turn++ % open.length]; if (k === 'giant' && f.army.some(u => u.k === 'giant')) k = 'knight'; if (UNITS[k].one && f.army.some(u => u.k === k)) k = open.find(o => !UNITS[o].one) || 'tank'; f.next = st.rise * (f.pick && UNITS[k].heavy || 1);
        const lead = UNITS[k].drop && way.near > 9 ? side.bugs.reduce((d, b) => Math.max(d, b.dead || !st.sees && b.mod & CAMO ? 0 : b.d), 0) : 0; if (!st.leads || side.frogs.reduce((n, o) => n + (o.army ? o.army.length : 0), 0) < ARMY_MOST) raise(g, s, f, k, Math.max(1, Math.min(g.map.track.length - 1, lead ? lead + 1.2 - f.turn % 3 * .7 : (UNITS[k].drop ? base : f.home) + (f.turn % 5 - 2) * .6))); }
    }
    const live = side.bugs.filter(b => !b.dead && b.d > .5 && !(b.gone > 0) && !(b.under > 0) && (st.sees || !(b.mod & CAMO)) && (way.near > 9 || Math.abs(b.d - base) < way.near));
    const rank = {}; if (aim === 'Strong') live.sort(HARDEST).forEach((o, i) => { rank[o.id] = i * 2; }); const want = o => aim === 'First' ? (g.map.track.length - o.d) * .4 : aim === 'Last' ? o.d * .4 : aim === 'Strong' ? rank[o.id] : 0;
    const taken = {}, stood = [], end = g.map.track.length - 1; let row = 0;
    for (const u of f.army) {
      const K = UNITS[u.k], dmg = Math.max(1, Math.round(K.dmg * st.power * way.hit)), sure = K.breaks || st.breaks, off = b => far(b.x - u.x, b.z - u.z);
      if ((u.t -= DT * way.tires) <= 0) { u.gone = 1; continue; } if (u.up > 0) { u.up -= DT; continue; }       // still climbing out
      u.cd = Math.max(0, u.cd - DT * quick * way.fire); u.sp = Math.max(0, u.sp - DT * quick);
      if (K.runs) {                                                   // down the whole path once, through everything
        u.d -= K.speed * DT; if (u.d < .8) { u.gone = 1; continue; } lane(g.map, u);
        for (const b of live) if (!b.dead && !u.met.includes(b.id) && !u.met.includes(b.from) && off(b) <= K.reach) { u.met.push(b.id); g.events.push({ e: 'bone', s, id: u.id, k: u.k, x: u.x, z: u.z, at: [[b.x, b.z]] }); hurt(g, s, b, dmg, f, true); }
        continue;
      }
      let b = null, l = 1e9; for (const o of live) { if (o.dead || o.mod & ARMOUR && !sure) continue; const k = Math.abs(o.d - u.d) + (taken[o.id] || 0) * .9 + want(o); if (k < l) { l = k; b = o; } }
      if (b) taken[b.id] = (taken[b.id] || 0) + 1; else row++;
      const place = Math.ceil((row - 1) / 2) * (row % 2 ? 1 : -1) * ROOM, go = b ? b.d : Math.max(1, Math.min(end, base + place)), walks = !b || off(b) > K.reach;
      if (walks) { const k = go - u.d, v = K.speed * pace * DT; u.d += Math.abs(k) < v ? k : k > 0 ? v : -v; lane(g.map, u); }
      else { const o = stood.find(v => Math.abs(v.d - u.d) < ROOM * .8 && Math.abs(v.o - u.o) < .5); if (o) { const was = u.d; u.d = Math.max(1, Math.min(end, u.d + (u.d >= o.d ? 1 : -1) * K.speed * .5 * DT)); lane(g.map, u); if (off(b) > K.reach * .95) { u.d = was; lane(g.map, u); } } }
      stood.push(u);
      if (!b || u.cd > 0 || off(b) > K.reach) continue;
      const M = learned(st, u.k) && MOVES[u.k];
      if (M && M.every && u.sp <= 0) {                                 // his own move; stunned bugs cannot be stunned again for 3 s, or they would never get away
        u.cd = K.every; u.sp = M.every; const got = live.filter(o => !o.dead && off(o) <= M.r && (sure || !(o.mod & ARMOUR))).sort((p, q) => off(p) - off(q) || p.id - q.id).slice(0, M.n);
        g.events.push({ e: 'bone', sp: 1, s, id: u.id, k: u.k, x: u.x, z: u.z, at: [[b.x, b.z]].concat(got.filter(o => o !== b).map(o => [o.x, o.z])) });
        for (const o of got) { if (!BUGS[o.type].boss) { if (M.push) o.push = Math.max(o.push || 0, M.push); if (M.stun && !(o.chill > g.t)) { o.chill = tidy(g.t + 3); o.daze = Math.max(o.daze || 0, tidy(M.stun * grip(o))); } } if (K.slow) slowDown(o, K.slow, 1.5); hurt(g, s, o, Math.round(dmg * M.mul), f, sure); }
        continue;
      }
      u.cd = K.every; u.hits--; let hit = [b]; const by = (p, r) => live.filter(o => !o.dead && far(o.x - p.x, o.z - p.z) <= r);
      if (K.blast) hit = by(b, K.blast); else if (K.n > 1) hit = by(u, K.reach).filter(o => o !== b && (sure || !(o.mod & ARMOUR))).sort((p, q) => off(p) - off(q) || p.id - q.id).slice(0, K.n - 1).concat([b]);
      g.events.push({ e: 'bone', s, id: u.id, k: u.k, x: u.x, z: u.z, at: [[b.x, b.z]].concat(K.blast ? [] : hit.filter(o => o !== b).map(o => [o.x, o.z])) });
      for (const o of hit) { if (K.push && !BUGS[o.type].boss) o.push = Math.max(o.push || 0, K.push); if (K.slow) slowDown(o, K.slow, 1); hurt(g, s, o, dmg, f, sure); }
      if (u.hits <= 0) { if (u.k === 'bones' && learned(st, 'bones') && !u.again) { u.again = 1; u.hits = 6; u.up = .6; u.t = Math.max(u.t, 8); g.events.push({ e: 'again', s, id: u.id, x: u.x, z: u.z }); } else u.gone = 1; }
    }
    for (const u of f.army) if (u.gone) g.events.push({ e: 'crumble', s, id: u.id, k: u.k, x: u.x, z: u.z }); f.army = f.army.filter(u => !u.gone);
  }
  // The giant: up, down on the chosen spot with a crash, blows all round him twice a second, and home again.
  function mega(g, s, f) {
    const me = g.sides[s], q = me.hero.run; if ((q.d -= DT) <= 0) { me.hero.run = null; f.cd = .3; return; }
    if (q.d > q.time + FLIGHT || q.d < FLIGHT) return; const first = !q.down; if (first) { q.down = 1; q.next = .5; g.events.push({ e: 'crash', s, id: f.id, x: q.x, z: q.z }); } else if ((q.next -= DT) > 0) return; else q.next += .5;
    const hit = me.bugs.filter(b => !b.dead && b.d > .5 && far(b.x - q.x, b.z - q.z) <= GIANT); if (!hit.length) return;
    if (!first) g.events.push({ e: 'punch', s, id: f.id, x: q.x, z: q.z, at: hit.slice().sort((a, b) => b.hp - a.hp || a.id - b.id).slice(0, 6).map(b => [b.x, b.z]) });
    for (const b of hit) { if (first && !BUGS[b.type].boss) b.daze = Math.max(b.daze || 0, tidy(q.stun * grip(b))); hurt(g, s, b, first ? q.dmg * 2 : q.dmg, f, true); }
  }
  // The dragon: from the eggs to the way in, burning what is under it. He goes on working meanwhile.
  function dragon(g, s, f) {
    const me = g.sides[s], q = me.hero.run; if ((q.d -= DRAGON * DT) <= (q.two ? -APART : .4)) { me.hero.run = null; return; } if ((q.next -= DT) > 0) return; q.next = .2;
    for (const d of q.two ? [q.d, q.d + APART] : [q.d]) { if (d < .4 || d > g.map.track.length) continue; const p = pathAt(g.map, d); for (const b of me.bugs.slice()) if (!b.dead && b.d > .5 && far(b.x - p[0], b.z - p[1]) < 2.3) { if (q.soft) { b.soft = Math.max(b.softT > 0 ? b.soft : 1, q.soft); b.softT = 4; } hurt(g, s, b, q.dmg, f, true); } }
  }

  // The solo: he plays on where he stands, and every .4 s lightning comes down on the bugs furthest along, camo or not.
  function solo(g, s, f) {
    const me = g.sides[s], q = me.hero.run; if ((q.d -= DT) <= 0) { me.hero.run = null; return; } if ((q.next -= DT) > 0) return; q.next = .4;
    const hit = me.bugs.filter(b => !b.dead && b.d > .5).sort((a, b) => (BUGS[b.type].boss ? 1 : 0) - (BUGS[a.type].boss ? 1 : 0) || b.d - a.d || a.id - b.id).slice(0, q.n); if (!hit.length) return;
    g.events.push({ e: 'strike', s, id: f.id, x: f.x, z: f.z, at: hit.map(b => [b.x, b.z]) }); for (const b of hit) hurt(g, s, b, q.dmg, f, true);
  }

  /* The ten bosses, one for every tenth round, and each has a trick nobody else has. Half beaten they get angry and do it more often.
     b.king: which one; b.next: until the next trick; b.tell: he is winding up for it.
       roll   curls up and rolls along at more than twice his speed      hatch  ants climb out from under her
       sting  the nearest frogs are stunned for a moment (not the ones in the air, not a hero in the middle of his big move)
       iron   hides in his shell: only a quarter of all damage gets in    steal  takes some of your cash; you get all of it back if he goes down
       dust   heals every bug on the path, and himself a little           frost  all your frogs work at half speed for a moment
       dig    goes underground and comes up further along                 ghost  nobody can see or hurt him for a moment
       doom   spits at the eggs from wherever he is
  */
  const KINGS = [{ name: 'Boulderback', info: 'he curls up and rolls', does: 'roll' }, { name: 'Broodmother', info: 'she hatches more bugs', does: 'hatch' }, { name: 'Scorcher', info: 'his sting stuns your frogs', does: 'sting' },
    { name: 'Ironshell', info: 'he hides in his shell', does: 'iron' }, { name: 'Pickpocket', info: 'he steals your cash. Beat him to get it back', does: 'steal' }, { name: 'Goldwing', info: 'her dust heals every bug', does: 'dust' },
    { name: 'Frostbite', info: 'he freezes your frogs to half speed', does: 'frost' }, { name: 'Tunneller', info: 'he digs his way past your frogs', does: 'dig' }, { name: 'Phantom', info: 'he vanishes, and nobody can hurt him', does: 'ghost' },
    { name: 'The Emperor', info: 'he spits at your eggs from afar', does: 'doom' }], kingAt = r => Math.max(0, Math.floor(r / KING_EVERY) - 1) % KINGS.length;
  const TELL = .9, TRICK = 7.5, TRICK_ANGRY = 5, STING = 3.4, CHILL = .5, DOOM = 2;
  function kingMove(g, s, b) {
    const side = g.sides[s], last = g.map.track.length;
    if (b.rush > 0) b.rush -= DT; if (b.guard > 0) b.guard -= DT; if (b.gone > 0) b.gone -= DT; if (b.under > 0) { b.under -= DT; b.d = Math.min(last - 2, b.d + 2.6 * DT); }
    if (b.d < 1.5 || b.daze > 0) return;
    const does = KINGS[b.king].does;
    if (b.tell > 0) {
      if ((b.tell -= DT) > 0) return; const ev = { e: 'king', s, id: b.id, kind: does, x: b.x, z: b.z };
      if (does === 'roll') b.rush = 1.4;
      else if (does === 'iron') b.guard = 2.4;
      else if (does === 'ghost') b.gone = 1.8;
      else if (does === 'dig') b.under = 1.2;
      else if (does === 'frost') side.chillT = 2.6;
      else if (does === 'doom') { side.lives = Math.max(1, side.lives - DOOM); ev.n = DOOM; }
      else if (does === 'steal') { const n = Math.max(0, Math.round(Math.min(side.cash * .12, 40 * g.round))); side.cash -= n; b.loot += n; ev.n = n; }
      else if (does === 'dust') { ev.at = []; for (const o of side.bugs) if (!o.dead && o.hp < o.full) { o.hp = Math.min(o.full, o.hp + Math.ceil(o.full * (o === b ? .05 : .3))); if (ev.at.length < 14) ev.at.push([o.x, o.z]); } }
      else if (does === 'sting') {
        const hit = side.frogs.filter(f => !f.st.flies && !f.st.grows && !(f.level && side.hero.run) && far(f.x - b.x, f.z - b.z) < STING).sort((p, q) => far(p.x - b.x, p.z - b.z) - far(q.x - b.x, q.z - b.z) || p.id - q.id).slice(0, 3);
        for (const f of hit) f.stun = 1.8; ev.at = hit.map(f => [f.x, f.z]); ev.r = STING;
      } else { const n = 3 + Math.floor(g.round / 30); for (let i = 0; i < n; i++) { addBug(g, side, 'red', Math.max(.6, b.d + .9 - i * .5), 0); side.bugs[side.bugs.length - 1].from = b.id; } }
      g.events.push(ev); return;
    }
    if ((b.next -= DT) > 0 || does === 'dig' && b.d > last - 6) return;
    b.tell = TELL; b.next = b.hp < b.full / 2 ? TRICK_ANGRY : TRICK; g.events.push({ e: 'tell', s, id: b.id, kind: does, x: b.x, z: b.z });
  }
  function addBug(g, side, type, d, mod) {
    const k = toughness(g.round) * (type === 'king' ? 1 + Math.pow(g.round / ROUNDS, 2) * 1.4 : 1), b = BUGS[type], p = pathAt(g.map, d);
    const hp = Math.max(1, Math.round(b.hp * k));
    side.bugs.push({ id: g.nextId++, type, mod: mod || 0, d, x: p[0], z: p[1], hp, full: hp, speed: b.speed * (1 + g.round * .003), v: b.speed, slow: 1, slowT: 0 }); if (type === 'king') Object.assign(side.bugs[side.bugs.length - 1], { king: kingAt(g.round), next: 3, tell: 0, rush: 0, guard: 0, gone: 0, under: 0, loot: 0 });
  }
  // Extra damage carries on into the next shell.
  function hurt(g, s, bug, dmg, by, breaks, soak, rest) {
    const side = g.sides[s], def = BUGS[bug.type];
    if (bug.dead || !(dmg >= 0) || bug.gone > 0 || bug.under > 0) return;
    if (bug.guard > 0) dmg = Math.ceil(dmg / 4); if (bug.softT > 0) dmg = Math.ceil(dmg * bug.soft); if (!rest && by && by.aid) dmg = tidy(dmg * by.aid.hard);
    if (bug.mod & ARMOUR && by && !by.st.breaks && !breaks) { g.events.push({ e: 'bounce', s, id: bug.id, x: bug.x, z: bug.z }); return; }
    if (dmg < bug.hp) { bug.hp -= dmg; g.events.push({ e: 'hit', s, id: bug.id, soak }); return; }
    const over = dmg - bug.hp;
    bug.dead = true; if (!g.sudden) side.cash += def.pay + (bug.loot || 0); side.popped++; if (by) { by.pops++; if (by.st.ship) by.box = Math.min(60, (by.box || 0) + 1); } { const h = heroOf(side); if (h && h.army) h.next -= SOUL; }
    g.events.push({ e: 'pop', s, id: bug.id, x: bug.x, z: bug.z, color: def.color, big: def.size > .5 });
    if (side.gold.t > 0 && side.gold.left > 0 && !g.sudden) { const w = side.gold, n = Math.min(w.left, w.pay), f = side.frogs.find(f => f.id === w.by); w.left -= n; gain(side, n); if (f) f.earned += n; g.events.push({ e: 'touch', s, id: bug.id, x: bug.x, z: bug.z, n }); }
    if (bug.pois) pass(g, s, bug);
    if (bug.bubble) popBubble(g, s, bug);                             // the bubble goes with it, and may burst over the others
    if (def.into) for (let i = 0; i < def.into[0]; i++) {
      addBug(g, side, def.into[1], Math.max(0, bug.d - i * .45), bug.mod);
      const kid = side.bugs[side.bugs.length - 1]; kid.slow = bug.slow; kid.slowT = bug.slowT; kid.from = bug.from || bug.id; kid.sent = bug.sent; if (bug.pois) kid.pois = Object.assign({}, bug.pois); if (bug.wind > 0) { kid.wind = bug.wind; kid.turn = bug.turn || 0; } if (bug.hex > 0) kid.hex = bug.hex; if (bug.wiz) kid.wiz = bug.wiz; if (bug.rew) kid.rew = bug.rew;
      if (over > 0) hurt(g, s, kid, over, by, breaks, false, true);
    }
  }

  function fire(g, s, f) {
    const side = g.sides[s], st = f.st;
    const near = side.bugs.filter(b => !b.dead && b.d > .5 && !(b.gone > 0) && !(b.under > 0) && (st.sees || !(b.mod & CAMO)) && far(b.x - f.x, b.z - f.z) <= st.range);
    if (!near.length) return false;
    const off = b => far(b.x - f.x, b.z - f.z), aim = AIMS[f.aim], stuck = b => !st.breaks && (f.type !== 'dart' || st.heavy) && b.mod & ARMOUR ? 1 : 0;   // bugs it can hurt go first
    const plain = b => f.camo && !(b.mod & CAMO) ? 1 : 0;
    // the Dart Frog looks for clean bugs first, unless he is there for the dart itself; his poison gets through armour
    const venom = f.type === 'dart', aimed = venom && !st.heavy ? side.shots.map(q => q.to) : [], used = b => venom && !st.heavy && (dosed(b, st.pois) || aimed.includes(b.id)) ? 1 : 0;
    near.sort((a, b) => used(a) - used(b) || stuck(a) - stuck(b) || plain(a) - plain(b) || (aim === 'Last' ? a.d - b.d : aim === 'Close' ? off(a) - off(b) : aim === 'Strong' ? b.hp - a.hp : 0) || b.d - a.d || a.id - b.id);
    if (f.type === 'bubble' && !st.cannon) {                          // one breath: a bubble for every free bug, up to `holds`
      const got = near.filter(b => !(b.trap > 0 || b.wet > 0 || slick(b, st))).slice(0, st.holds).filter(b => trap(b, f, st.trap, st.dmg)).map(b => b.id); // no bubble holds a boss: the ones left over burst on its shell instead
      const boss = got.length < st.holds && near.find(b => BUGS[b.type].boss); if (!got.length && !boss) return false;
      g.events.push({ e: 'fire', s, id: f.id, type: f.type, x: f.x, z: f.z, tx: near[0].x, tz: near[0].z, ids: got });
      if (boss) { g.events.push({ e: 'popb', s, id: boss.id, x: boss.x, z: boss.z, r: 0 }); hurt(g, s, boss, (st.dmg + (st.burst || 0) + (st.spikes || 0) * 2) * Math.min(8, st.holds - got.length), f, st.breaks); }
      return true;
    }
    const b = near[0], ev = { e: 'fire', s, id: f.id, type: f.type, x: f.x, z: f.z, tx: b.x, tz: b.z };
    if (f.type === 'rocky') {                                         // lightning that jumps on to the next bug
      const hit = [b], can = side.bugs.filter(o => !o.dead && o.d > .5 && (st.sees || !(o.mod & CAMO))); while (hit.length < st.targets) { const last = hit[hit.length - 1]; let next = null, l = st.hop; for (const o of can) { const k = far(o.x - last.x, o.z - last.z); if (k < l && !hit.includes(o)) { l = k; next = o; } } if (!next) break; hit.push(next); }
      g.events.push(Object.assign(ev, { at: hit.map(o => [o.x, o.z]) })); for (const t of hit) hurt(g, s, t, st.dmg, f); return true;
    }
    if (f.type === 'robo') {
      let hit = near.slice(0, st.targets); if (st.blast) hit = side.bugs.filter(o => !o.dead && o.d > .5 && (o === b || far(o.x - b.x, o.z - b.z) < st.blast)); const snap = f.snap ? 1 : 0, dmg = st.dmg * (snap ? st.snap : 1); f.snap = 0;
      g.events.push(Object.assign(ev, { form: f.form, snap: snap && st.snap > 1 ? 1 : 0, at: hit.slice(0, 12).map(o => [o.x, o.z]) })); for (const t of hit) { if (st.slow) slowDown(t, st.slow, 1); hurt(g, s, t, dmg, f); } return true;
    }
    if (f.type === 'mort') { const hit = near.slice(0, st.targets); g.events.push(Object.assign(ev, { at: hit.map(o => [o.x, o.z]) })); for (const t of hit) hurt(g, s, t, st.dmg, f); return true; }
    if (f.type === 'drum') {
      const boom = st.boom && ++f.licks % st.boom === 0, hit = near.slice(0, st.targets); g.events.push(Object.assign(ev, { boom: boom ? 1 : 0, at: hit.slice(0, 10).map(o => [o.x, o.z]) }));
      for (const t of hit) { if (!BUGS[t.type].boss && !(t.trap > 0)) { if (boom) t.daze = Math.max(t.daze || 0, tidy(st.boomFor * grip(t))); if (st.push && !(t.wind > 0)) { t.push = Math.max(t.push || 0, st.push * grip(t)); t.wind = 2.5; } } hurt(g, s, t, st.dmg, f); }
      return true;
    }
    if (f.level) {                                                    // one swing through several bugs
      g.events.push(Object.assign(ev, { reach: st.range })); for (const t of near.slice(0, st.targets)) hurt(g, s, t, st.dmg, f); return true;
    }
    if (f.type === 'tongue') {
      const crit = st.crit && ++f.licks % st.crit === 0, dmg = (st.dmg + (f.rushT > 0 ? f.rush.dmg : 0)) * (crit ? st.critBy : 1), hit = new Set();
      for (const t of near.slice(0, st.targets)) {
        g.events.push(Object.assign({}, ev, { tx: t.x, tz: t.z, crit, splash: st.splash }));
        hit.add(t); if (st.splash) for (const b of side.bugs) if (!b.dead && far(b.x - t.x, b.z - t.z) < st.splash) hit.add(b);   // each bug is hit once per lick
      }
      for (const t of hit) { if (st.slow) slowDown(t, st.slow, st.slowFor); hurt(g, s, t, dmg, f); }
      return true;
    }
    if (venom) {                                                      // the dart follows its bug, so it always lands
      for (const t of near.slice(0, st.targets)) { const T = Math.max(.1, tidy(far(t.x - f.x, t.z - f.z) / 16)); g.events.push(Object.assign({}, ev, { tx: t.x, tz: t.z })); side.shots.push({ id: g.nextId++, kind: 'dart', by: f.id, to: t.id, sx: f.x, sz: f.z, tx: t.x, tz: t.z, t: 0, T, st }); }
      return true;
    }
    g.events.push(ev);
    if (f.type === 'sabo') side.shots.push({ id: g.nextId++, kind: 'sticky', by: f.id, to: b.id, sx: f.x, sz: f.z, tx: b.x, tz: b.z, t: 0, T: tidy(STICK + .7), dmg: st.dmg, splash: st.splash });
    else if (st.cannon) {
      const T = Math.max(.2, tidy(far(b.x - f.x, b.z - f.z) / 11)), to = pathAt(g.map, b.d + (b.trap > 0 ? 0 : b.v * T)); ev.T = T;
      side.shots.push({ id: g.nextId++, kind: 'bubble', by: f.id, sx: f.x, sz: f.z, tx: to[0], tz: to[1], x: f.x, z: f.z, t: 0, T, big: st.cannon, st });
    } else if (f.type === 'ice') {
      for (const t of near) { t.slow = Math.min(st.slow, t.slowT > 0 ? t.slow : 1); t.slowT = st.slowFor; if (st.dmg) hurt(g, s, t, st.dmg); }
    } else if (f.type === 'toad') {
      const T = .55, aim = pathAt(g.map, b.d + b.v * T);
      side.shots.push({ id: g.nextId++, kind: 'mud', sx: f.x, sz: f.z, tx: aim[0], tz: aim[1], x: f.x, z: f.z, t: 0, T, dmg: st.dmg, splash: st.splash });
    }
    return true;
  }

  const STICK = .3;                                                   // how long the Saboteur's bomb is in the air; then it ticks on the bug's back
  /* What the saboteurs of side s do to the other one. A side has one clock for each kind of trouble, so two of them are no worse than the best of them. */
  function sabotage(g, s) {
    const me = g.sides[s], foe = g.sides[1 - s], w = me.sab, best = (k, by) => me.frogs.filter(f => f.st[k] && !(f.stun > 0)).sort((a, b) => by(b.st[k]) - by(a.st[k]) || a.id - b.id)[0]; if (!g.round) return;
    for (const k in w) if (w[k] > 0) w[k] = Math.max(0, w[k] - DT);
    if (w.rob <= 0 && !g.sudden) { const f = best('rob', q => q.more); if (f) { const q = f.st.rob; w.rob = q.every; steal(g, s, f, Math.min(foe.cash * q.share, q.from + q.more * g.round), q.income ? 1 : 0); if (q.income && foe.income - q.income >= START_INCOME) { foe.income -= q.income; me.income += q.income; } } }
    if (w.jam <= 0) {                                                 // the ones they paid most for, but not the same ones twice running
      const f = best('jam', q => q.n), can = f ? foe.frogs.filter(o => !o.st.flies && !o.st.grows && !(o.level && foe.hero.run) && !(o.stun > 0) && !(o.safe > g.t)).sort((a, b) => b.spent - a.spent || a.id - b.id).slice(0, f.st.jam.n) : [];
      if (can.length) { const q = f.st.jam; w.jam = q.every; for (const o of can) { o.stun = q.time; o.safe = tidy(g.t + q.every * 1.5); } g.events.push({ e: 'jam', s: 1 - s, by: f.id, x: f.x, z: f.z, time: q.time, ids: can.map(o => o.id), at: can.map(o => [o.x, o.z]) }); }
    }
    if (w.ship <= 0) { const f = me.frogs.find(f => f.st.ship && f.box >= f.st.ship.per); if (f) { f.box -= f.st.ship.per; w.ship = SHIP; addBug(g, foe, f.st.ship.type, 0, 0); foe.bugs[foe.bugs.length - 1].sent = true; g.events.push({ e: 'ship', s: 1 - s, by: f.id, x: f.x, z: f.z, type: f.st.ship.type }); } }
  }
  const SHIP = 1.2;                                                   // no more than one smuggled bug in this many seconds
  function steal(g, s, f, most, how) { const foe = g.sides[1 - s], n = g.sudden ? 0 : Math.max(0, Math.floor(most)); if (n < 1) return; foe.cash -= n; g.sides[s].cash += n; f.stole = (f.stole || 0) + n; g.events.push({ e: 'rob', s: 1 - s, by: f.id, x: f.x, z: f.z, n, how }); }

  /* A final upgrade's own move, every few seconds and by itself. Who it hits goes by what it has: `len` a line from him through a bug;
     `n` with `r` that many spots, on the thickest groups; `n` alone that many of the toughest bugs, wherever they are; `r` alone all round him.
     It sees camo and breaks armour. */
  function superMove(g, s, f) {
    const q = f.st.super; if ((f.sup = Math.max(0, (f.sup === undefined ? 1.5 : f.sup) - DT)) > 0) return;
    const side = g.sides[s], all = side.bugs.filter(b => !b.dead && b.d > .5), at = f.st.flies ? { x: f.hx, z: f.hz } : q.kind === 'cannon' && f.army.find(u => u.k === 'titan' && !(u.up > 0)) || f, off = b => far(b.x - at.x, b.z - at.z), hard = (a, b) => b.hp - a.hp || b.d - a.d || a.id - b.id; if (!all.length) return;
    let hit = [], spots = [], to = null;
    if (q.len) {
      let best = 0; const l = all.slice().sort(hard).slice(0, 14); for (const b of l) { const d = off(b); if (d < .1 || d > q.len) continue; const ux = (b.x - at.x) / d, uz = (b.z - at.z) / d, got = all.filter(o => { const X = o.x - at.x, Z = o.z - at.z, k = X * ux + Z * uz; return k > -.3 && k < q.len && Math.abs(X * uz - Z * ux) < q.w; }), v = got.length * 3 + (b === l[0] ? 4 : 0); if (v > best) { best = v; hit = got; to = { x: at.x + ux * q.len, z: at.z + uz * q.len }; } }
    } else if (q.n && q.r) {
      const left = all.slice(), first = f.type !== 'bubble' && f.type !== 'dart' && f.type !== 'wizard' && f.type !== 'general' && f.type !== 'sabo' || q.top; while (spots.length < q.n && left.length) { let best = null, v = -1; if (first) best = left.slice().sort(hard)[0]; else for (const b of left) { const n = left.filter(o => far(o.x - b.x, o.z - b.z) < q.r).length; if (n > v) { v = n; best = b; } } spots.push([best.x, best.z]); for (let i = left.length - 1; i >= 0; i--) if (far(left[i].x - best.x, left[i].z - best.z) < q.r) hit.push(left.splice(i, 1)[0]); }
    } else if (q.kind === 'rewind') hit = all.sort((a, b) => b.d - a.d || a.id - b.id).slice(0, q.n);
    else if (q.n) hit = all.sort(hard).slice(0, q.n); else hit = all.filter(b => off(b) < q.r);
    if (!hit.length) return; f.sup = q.every; const top = q.top && hit.slice().sort(hard)[0];
    g.events.push({ e: 'super', s, id: f.id, kind: q.kind, x: at.x, z: at.z, tx: to ? to.x : hit[0].x, tz: to ? to.z : hit[0].z, r: q.r || 0, back: q.kind === 'rewind' ? hit.map(b => { const p = pathAt(g.map, rewound(b, q.back)); return [p[0], p[1]]; }) : 0, at: (spots.length ? spots : hit.map(b => [b.x, b.z])).slice(0, 12) });
    for (const b of hit) {
      if (b.dead) continue; const boss = BUGS[b.type].boss;
      if (!boss) { if (q.stun) b.daze = Math.max(b.daze || 0, q.stun); if (q.kind === 'rewind') { b.d = rewound(b, q.back); b.rew = Math.min(2, (b.rew || 0) + 1); const p = pathAt(g.map, b.d); b.x = p[0]; b.z = p[1]; } else if (q.back) b.push = Math.max(b.push || 0, q.back); if (q.hold) trap(b, f, q.hold, 0); }
      if (q.kind === 'acid') { b.soft = Math.max(b.softT > 0 ? b.soft : 1, 1.5); b.softT = 3; }
      if (q.kind === 'plague') sting(g, s, b, f, f.st); if (!b.dead) hurt(g, s, b, (b === top ? q.top : q.dmg) * (boss && f.st.boss ? f.st.boss : 1), f, true);
    }
  }

  // where a bug is thrown back to: twice in its life at most, and never a boss
  const rewound = (b, back) => BUGS[b.type].boss || b.rew > 1 ? b.d : tidy(Math.max(.6, b.d - back));

  // the bugs he can aim at, best one first
  function sights(side, f, p) {
    const st = f.st, aim = AIMS[f.aim], stuck = b => !st.breaks && b.mod & ARMOUR ? 1 : 0, plain = b => f.camo && !(b.mod & CAMO) ? 1 : 0, off = b => far(b.x - p.x, b.z - p.z);
    return side.bugs.filter(b => !b.dead && b.d > .5 && !(b.gone > 0) && !(b.under > 0) && (st.sees || !(b.mod & CAMO))).sort((a, b) => stuck(a) - stuck(b) || plain(a) - plain(b) || (aim === 'Last' ? a.d - b.d : aim === 'Close' ? off(a) - off(b) : aim === 'Strong' ? b.hp - a.hp : 0) || b.d - a.d || a.id - b.id);
  }
  function missiles(g, s, f, from, live) {
    const st = f.st, side = g.sides[s]; f.rcd = st.rocket.every; for (let i = 0; i < st.rocket.n; i++) { const b = live[i % live.length], T = Math.max(.18, tidy(far(b.x - from.x, b.z - from.z) / 9)) + (i >> 1) * .1, to = pathAt(g.map, b.d + (b.trap > 0 ? 0 : b.v * T)); side.shots.push({ id: g.nextId++, kind: 'rocket', by: f.id, n: i, sx: from.x, sz: from.z, tx: to[0], tz: to[1], t: 0, T, dmg: st.rocket.dmg, splash: st.rocket.splash }); } g.events.push({ e: 'rockets', s, id: f.id, x: from.x, z: from.z });
  }

  /* The jet. He flies at one speed and can only turn so fast (TURN: how wide his circle is). A run is a line: a place in the middle of it and a
     direction. He steers on to it, holds it until he is RUN past the middle, then takes the next one. */
  const RUN = 3, TURN = 1.05, EDGE = .7, ARC = 1.9;
  function jet(g, s, f, quick) {
    const side = g.sides[s], st = f.st, v = st.flies, all = sights(side, f, { x: f.hx, z: f.hz }), nth = side.frogs.filter(o => o.st.jet && o.id < f.id).length, shoot = (b, n) => hurt(g, s, b, n * (st.boss && BUGS[b.type].boss ? st.boss : 1), f);
    if (!f.go) {
      let q; if (f.park) q = f.park; else if (all.length) { const b = all[nth * 4 % all.length], d = Math.max(.6, b.d - .7), p = pathAt(g.map, d), u = along(g.map, d); q = { x: p[0], z: p[1], ux: u[0], uz: u[1] }; } else q = { x: f.x, z: f.z, ux: -f.uz, uz: f.ux };
      const k = (f.hx - q.x) * q.ux + (f.hz - q.z) * q.uz, e = k > 0 ? -1 : 1; f.go = { x: q.x, z: q.z, ux: q.ux * e, uz: q.uz * e, t: 0 };
    }
    const go = f.go, k = (f.hx - go.x) * go.ux + (f.hz - go.z) * go.uz; let X = go.x + go.ux * (k + 1) - f.hx, Z = go.z + go.uz * (k + 1) - f.hz; const l = far(X, Z) || 1; X /= l; Z /= l;
    // turn the nose towards it, as far as one step allows
    const a = v / TURN * DT, c = tidy(Math.cos(a)), n = tidy(Math.sin(a)), dot = f.ux * X + f.uz * Z, side2 = f.ux * Z - f.uz * X;
    if (dot >= c) { f.ux = tidy(X); f.uz = tidy(Z); } else { const e = side2 >= 0 ? 1 : -1, x = f.ux * c - f.uz * n * e, z = f.uz * c + f.ux * n * e, m = far(x, z); f.ux = tidy(x / m); f.uz = tidy(z / m); }
    f.hx = tidy(f.hx + f.ux * v * DT); f.hz = tidy(f.hz + f.uz * v * DT); const out = f.hx < -EDGE && f.ux < 0 || f.hx > FIELD.w + EDGE && f.ux > 0 || f.hz < -EDGE && f.uz < 0 || f.hz > FIELD.d + EDGE && f.uz > 0; if (k > RUN || out && k > 0 || (go.t += DT) > 4) f.go = null;
    const at = { x: f.hx + f.ux * .7, z: f.hz + f.uz * .7 }, off = b => far(b.x - at.x, b.z - at.z);
    if ((f.cd -= DT * quick) <= 0) {
      const near = all.filter(b => off(b) <= st.range);
      if (!near.length) f.cd = 0; else { const hit = near.slice(0, st.targets); f.cd += st.rate; g.events.push({ e: 'fire', s, id: f.id, type: f.type, x: f.hx, z: f.hz, tx: hit[0].x, tz: hit[0].z, at: hit.slice(0, 6).map(b => [b.x, b.z]) }); for (const b of hit) shoot(b, st.dmg);
      }
    }
    if (st.bomb && (f.bcd = Math.max(0, f.bcd - DT * quick)) <= 0 && all.some(b => !b.dead && off(b) < 1.1)) { f.bcd = st.bomb.every; drop(g, side, f, at.x + f.ux * .5, at.z + f.uz * .5, .42, st.bomb.dmg, st.bomb.splash); }
    if (st.rocket && (f.rcd = Math.max(0, f.rcd - DT * quick)) <= 0) { const live = all.filter(b => !b.dead); if (live.length) missiles(g, s, f, { x: f.hx, z: f.hz }, live.sort((a, b) => b.hp - a.hp || b.d - a.d || a.id - b.id)); }
  }
  /* The flying saucer does not fly runs. It glides to the bug it wants, stays right over it and burns everything under it: beam.r is how wide its light
     is, slow what it does to their legs. arc: lightning jumps on from there. Told where to stay, it hangs over that place. */
  function hover(g, s, f, quick) {
    const side = g.sides[s], st = f.st, all = sights(side, f, { x: f.hx, z: f.hz }), nth = side.frogs.filter(o => o.st.hover && o.id < f.id).length, step = st.flies * DT, r = st.beam.r + (st.range - 1.3) * .5; let to = [f.x, f.z]; f.go = null;
    if (f.park) to = [f.park.x, f.park.z]; else if (all.length) to = pathAt(g.map, Math.max(.6, all[nth * 4 % all.length].d - .4));
    const X = to[0] - f.hx, Z = to[1] - f.hz, l = far(X, Z); if (l > step) { f.ux = tidy(X / l); f.uz = tidy(Z / l); f.hx = tidy(f.hx + f.ux * step); f.hz = tidy(f.hz + f.uz * step); } else { f.hx = tidy(to[0]); f.hz = tidy(to[1]); }
    const off = b => far(b.x - f.hx, b.z - f.hz), shoot = (b, n) => hurt(g, s, b, n * (st.boss && BUGS[b.type].boss ? st.boss : 1), f);
    if ((f.cd -= DT * quick) <= 0) {
      const hit = all.filter(b => off(b) <= r).slice(0, st.targets);
      if (!hit.length) f.cd = 0; else {
        f.cd += st.beam.every; g.events.push({ e: 'fire', s, id: f.id, type: f.type, x: f.hx, z: f.hz, tx: hit[0].x, tz: hit[0].z, at: hit.slice(0, 6).map(b => [b.x, b.z]) }); for (const b of hit) { slowDown(b, st.beam.slow, .5); shoot(b, st.dmg); }
        if (st.arc) { const on = hit.slice(), at = [], can = all.filter(b => !b.dead && !hit.includes(b)); while (at.length < st.arc) { let best = null, from = null, l = ARC; for (const b of can) if (!on.includes(b)) for (const o of on) { const k = far(b.x - o.x, b.z - o.z); if (k < l) { l = k; best = b; from = o; } } if (!best) break; on.push(best); at.push([from.x, from.z, best.x, best.z]); shoot(best, tidy(st.dmg * .6)); } if (at.length) g.events.push({ e: 'arcs', s, id: f.id, x: f.hx, z: f.hz, at }); }
      }
    }
    if (st.bomb && (f.bcd = Math.max(0, f.bcd - DT * quick)) <= 0 && all.some(b => !b.dead && off(b) < 1.1)) { f.bcd = st.bomb.every; drop(g, side, f, f.hx, f.hz, .42, st.bomb.dmg, st.bomb.splash); }
  }
  const drop = (g, side, f, x, z, T, dmg, splash, big) => side.shots.push({ id: g.nextId++, kind: 'bomb', by: f.id, tx: tidy(x), tz: tidy(z), t: 0, T, dmg, splash, big: big || 0 });
  function airstrike(g, s, f, q) {
    const side = g.sides[s], live = side.bugs.filter(b => !b.dead && b.d > .5).sort((a, b) => b.d - a.d || a.id - b.id), first = live[0], mid = live[live.length >> 1], at = mid ? pathAt(g.map, mid.d) : pathAt(g.map, g.map.track.length / 2);
    g.events.push({ e: 'air', s, id: f.id, kind: q.air, x: at[0], z: at[1], waves: q.waves || 0 });
    if (q.air === 'carpet') {                                         // from the first bug back to the last one, never thinner than a bomb every 1.6
      const a = first ? first.d + .8 : g.map.track.length * .7, b = live.length ? live[live.length - 1].d : 1, gap = Math.max(.7, Math.min(1.6, (a - b) / (q.n - 1)));
      for (let i = 0; i < q.n; i++) { const d = a - i * gap; if (d < .5) break; const p = pathAt(g.map, d); drop(g, side, f, p[0], p[1], .5 + i * .08, q.dmg, q.splash, 1); }
    } else if (q.air === 'nuke') drop(g, side, f, at[0], at[1], 1.5, q.dmg, 99, 2);
    else if (q.air === 'squad') for (let i = 0; i < q.waves; i++) side.shots.push({ id: g.nextId++, kind: 'squad', by: f.id, way: i % 3, t: -i * .8, T: 1.9, dmg: q.dmg });
    else if (q.air === 'warp') { const hit = live.sort((a, b) => b.hp - a.hp || b.d - a.d || a.id - b.id).slice(0, q.n); if (hit.length) g.events.push({ e: 'super', s, id: f.id, kind: 'warp', x: f.hx, z: f.hz, tx: hit[0].x, tz: hit[0].z, r: 0, at: hit.map(b => [b.x, b.z]) }); for (const b of hit) if (!b.dead) hurt(g, s, b, q.dmg, f, true); }
    else if (q.air === 'hole') side.shots.push({ id: g.nextId++, kind: 'hole', by: f.id, tx: at[0], tz: at[1], d: mid ? mid.d : g.map.track.length / 2, r: q.r, t: 0, T: q.time, next: .5, dmg: q.dmg, end: q.end });
  }
  // a row of five jets crosses the field: where its front line is at time t, along the way it flies (0 up the field, 1 from the left, 2 from the right)
  const front = (way, t, T) => way === 0 ? FIELD.d + 2 - (FIELD.d + 5) * t / T : way === 1 ? -2 + (FIELD.w + 4) * t / T : FIELD.w + 2 - (FIELD.w + 4) * t / T;

  /* The ninja. f.chain counts the cuts since he left his mat, f.cut the bugs he has had on the way: new ones go first, the one furthest back,
     so he runs up a whole row against the way it walks.
     Set to Strong he stays on the toughest bug he can reach. */
  function ninja(g, s, f, quick) {
    if ((f.cd -= DT * quick) > 0) return;
    const side = g.sides[s], st = f.st, out = f.chain > 0, here = out ? { x: f.hx, z: f.hz } : { x: f.x, z: f.z }, gap = (a, b) => far(a.x - b.x, a.z - b.z), all = sights(side, f, here), near = all.filter(b => gap(b, here) <= (out ? st.leap : st.range));
    if (!near.length || f.chain >= st.hops) { if (!out) { f.cd = 0; return; } g.events.push({ e: 'home', s, id: f.id, x: f.hx, z: f.hz }); f.chain = 0; f.cut = []; f.hx = f.x; f.hz = f.z; f.cd = Math.max(0, f.cd) + st.rest; return; }
    const been = b => f.cut.includes(b.id) ? 1 : 0, stuck = b => !st.breaks && b.mod & ARMOUR ? 1 : 0, next = (l, by) => l.slice().sort((a, b) => stuck(a) - stuck(b) || been(a) - been(b) || by(a) - by(b) || a.id - b.id);
    const b = out && AIMS[f.aim] !== 'Strong' ? next(near, o => o.d)[0] : near[0], l = gap(b, here) || 1, k = Math.max(0, l - .55) / l, fin = !!st.fin && f.chain === st.hops - 1; f.hx = tidy(here.x + (b.x - here.x) * k); f.hz = tidy(here.z + (b.z - here.z) * k); f.cut.push(b.id);
    const others = next(all.filter(o => o !== b && gap(o, b) < st.leap + 1.2), o => gap(o, b)), twins = others.slice(0, st.twins); for (const o of twins) f.cut.push(o.id); const stars = others.filter(o => !twins.includes(o)).slice(0, st.star), at = o => [o.x, o.z];
    g.events.push({ e: 'fire', s, id: f.id, type: 'ninja', x: here.x, z: here.z, tx: b.x, tz: b.z, n: f.chain, fin: fin ? st.arc : 0, at: twins.map(at), stars: stars.map(at) });
    const cut = (o, n) => { if (!o.dead) hurt(g, s, o, n * (st.boss && BUGS[o.type].boss ? st.boss : 1), f); }, round = fin ? side.bugs.filter(o => o !== b && !o.dead && o.d > .5 && gap(o, b) < st.arc) : [];
    if (st.smoke && f.scd <= 0) { f.scd = st.smoke.every; g.events.push({ e: 'smoke', s, id: f.id, x: b.x, z: b.z, r: st.smoke.r }); for (const o of side.bugs) if (!o.dead && o.d > .5 && gap(o, b) < st.smoke.r) lost(o, st.smoke.time * grip(o), st.smoke.strip); }
    cut(b, st.dmg * (fin ? st.fin : 1)); for (const o of round) cut(o, st.dmg * st.fin); for (const o of twins) cut(o, st.dmg); for (const o of stars) cut(o, Math.max(1, Math.round(st.dmg * .6)));
    f.cd += tidy(st.rate * Math.max(.4, 1 - f.chain * .09)); f.chain++;
  }
  // a bug that has lost its way walks back; not again for a while after that, and never a boss
  function lost(b, time, strip) { if (strip) b.mod = 0; if (BUGS[b.type].boss || b.trap > 0 || b.wind > 0) return; b.turn = Math.max(b.turn || 0, tidy(time)); b.wind = tidy(b.turn + 3.5); }
  const SNAIL = .45;                                                  // how fast a bug is as a snail
  const HARDEST = (a, b) => b.hp - a.hp || b.d - a.d || a.id - b.id;
  function trick(g, s, f, q) {
    const side = g.sides[s], live = side.bugs.filter(b => !b.dead && b.d > .5), shot = o => side.shots.push(Object.assign({ id: g.nextId++, by: f.id, t: 0, dmg: q.dmg }, o)); g.events.push({ e: 'nin', s, id: f.id, kind: q.nin, x: f.x, z: f.z, at: q.nin === 'vanish' ? live.slice(0, 30).map(b => [b.x, b.z]) : [] });
    if (q.nin === 'swarm') for (let i = 0; i < q.waves; i++) shot({ kind: 'swarm', T: tidy(.15 + i * .4), n: q.n });
    else if (q.nin === 'moon') shot({ kind: 'moon', T: 99, d: g.map.track.length });
    else if (q.nin === 'cuts') { shot({ kind: 'cuts', T: CUTS }); for (const b of live) if (!BUGS[b.type].boss) b.daze = Math.max(b.daze || 0, CUTS); }
    else for (const b of live) { b.wind = 0; lost(b, q.time * Math.max(.5, grip(b)), q.strip); hurt(g, s, b, q.dmg, f, true); }
  }
  /* The wizard. mcd: until the next wall, bubble or snail. dcd: until his dragon shoots again. */
  function magic(g, s, f, quick) {
    const side = g.sides[s], st = f.st, off = b => far(b.x - f.x, b.z - f.z), near = sights(side, f, f).filter(b => off(b) <= st.range), burst = (o, r, n) => { for (const b of side.bugs.slice()) if (!b.dead && b.d > .5 && (b === o || far(b.x - o.x, b.z - o.z) < r)) hurt(g, s, b, n, f); };
    f.mcd = Math.max(0, f.mcd - DT * quick); f.dcd = Math.max(0, f.dcd - DT * quick); f.cd = Math.max(0, f.cd - DT * quick); if (!near.length) return;
    const shot = o => side.shots.push(Object.assign({ id: g.nextId++, by: f.id, t: 0 }, o)), thickest = r => { let best = near[0], v = 0; for (const b of near) { const n = near.filter(o => far(o.x - b.x, o.z - b.z) < r).length; if (n > v) { v = n; best = b; } } return best; };
    if (f.mcd <= 0 && (st.wall || st.zone || st.hex)) {
      const q = st.hex || st.zone || st.wall;                         // his main path decides; a fire wall from the side path must not lend its numbers to the others
      if (st.hex) {                                       // the toughest first; the same bug only loses health that way once
        const l = near.filter(b => !(b.hex > 0) && !b.wiz).sort(HARDEST).slice(0, q.n); if (l.length) { f.mcd = q.every; g.events.push({ e: 'hex', s, id: f.id, x: f.x, z: f.z, at: l.map(b => [b.x, b.z]) }); for (const b of l) snail(g, s, b, f, q.time, q.boss); }
      } else if (st.zone) { const b = thickest(q.r); f.mcd = q.every; shot({ kind: 'zone', tx: b.x, tz: b.z, r: q.r, T: q.time, slow: q.slow, soft: q.soft || 0 }); g.events.push({ e: 'zone', s, id: f.id, x: b.x, z: b.z, r: q.r }); }
      else { const b = near[0], p = pathAt(g.map, Math.min(g.map.track.length - .5, b.d + .8)); f.mcd = q.every; shot({ kind: 'wall', d: b.d + .8, tx: p[0], tz: p[1], r: q.r, T: q.time, next: .2, dmg: q.dmg }); g.events.push({ e: 'wall', s, id: f.id, x: p[0], z: p[1], r: q.r }); }
    }
    if (st.drake && f.dcd <= 0) { const b = near[Math.min(near.length - 1, 1 + near.length >> 1)]; f.dcd = st.drake.every; g.events.push({ e: 'drake', s, id: f.id, x: f.x, z: f.z, tx: b.x, tz: b.z, r: st.drake.r }); burst(b, st.drake.r, st.drake.dmg); }
    if (f.cd > 0) return; f.cd += st.rate; const b = near.find(o => !o.dead); if (!b) return;
    const ev = { e: 'fire', s, id: f.id, type: 'wizard', x: f.x, z: f.z, tx: b.x, tz: b.z };
    if (st.breath) {
      const l = off(b) || 1, ux = (b.x - f.x) / l, uz = (b.z - f.z) / l, reach = st.range + .3; g.events.push(Object.assign(ev, { breath: reach }));
      for (const o of side.bugs.slice()) { const m = off(o); if (!o.dead && o.d > .5 && (st.sees || !(o.mod & CAMO)) && m <= reach && (m < .5 || ((o.x - f.x) * ux + (o.z - f.z) * uz) / m > .88)) hurt(g, s, o, st.dmg, f); } return;
    }
    const hit = near.filter(o => !o.dead).slice(0, st.targets); g.events.push(Object.assign(ev, { r: st.blast || 0, at: hit.map(o => [o.x, o.z]) }));
    for (const o of hit) { if (st.echo) for (let i = 1; i <= st.echo; i++) shot({ kind: 'echo', to: o.id, T: tidy(i * .4), dmg: Math.ceil(st.dmg * .6) }); if (st.blast) burst(o, st.blast, st.dmg); else hurt(g, s, o, st.dmg, f); }
  }
  // a boss is too big for it: it hurts instead
  function snail(g, s, b, f, time, n) { if (BUGS[b.type].boss) { b.wiz = 1; return hurt(g, s, b, n, f, true); } b.hex = Math.max(b.hex || 0, time); b.mod = 0; if (!b.wiz) { b.wiz = 1; b.hp = Math.ceil(b.hp * .6); } }
  function meteor(g, s, f, x, z, T, q) { g.sides[s].shots.push({ id: g.nextId++, kind: 'meteor', by: f.id, tx: tidy(x), tz: tidy(z), r: q.r, t: 0, T: tidy(T), dmg: q.dmg, burn: q.burn || 0 }); }
  function spell(g, s, f, q) {
    const side = g.sides[s], live = side.bugs.filter(b => !b.dead && b.d > .5); g.events.push({ e: 'wiz', s, id: f.id, kind: q.wiz, x: f.x, z: f.z, time: q.time || 0, best: q.n > 1 || q.dmg > 400 ? 1 : 0, at: live.slice(0, 30).map(b => [b.x, b.z]) });
    if (q.wiz === 'stop') side.shots.push({ id: g.nextId++, kind: 'stop', by: f.id, t: 0, T: q.time, soft: q.soft, dmg: q.dmg });
    else if (q.wiz === 'hex') for (const b of live) snail(g, s, b, f, q.time, q.dmg);
    else {                                                            // one on the thickest group, or a dozen from one end of the row to the other
      if (q.n === 1) { const p = thick(side); meteor(g, s, f, p.x, p.z, .9, q); }
      else { const l = live.sort((a, b) => b.d - a.d || a.id - b.id); for (let i = 0; i < q.n; i++) { const b = l[Math.floor(i * l.length / q.n)], p = b ? [b.x, b.z] : pathAt(g.map, g.map.track.length * (i + .5) / q.n); meteor(g, s, f, p[0], p[1], .7 + i * .16, q); } }
    }
  }

  const CUTS = 1.5, MOON = 15;                                        // how long he is gone before they all fall, and how fast the moon runs

  // up in the air: after a bug or to the place he was sent, shooting whatever is close
  function fly(g, s, f, quick) {
    const side = g.sides[s], st = f.st;
    const towards = (o, x, z, v) => { const l = far(x - o.x, z - o.z), k = l > v * DT ? v * DT / l : 1; o.x += (x - o.x) * k; o.z += (z - o.z) * k; };
    const list = p => sights(side, f, p);
    const me = { x: f.hx, z: f.hz }, all = list(me), nth = side.frogs.filter(o => o.st.flies && o.id < f.id).length, turn = nth * 2.4, wide = nth ? 1.15 : 0,
      goal = f.park || (all[0] ? { x: all[0].x + tidy(Math.cos(turn)) * wide, z: all[0].z + tidy(Math.sin(turn)) * wide } : f), shoot = (b, n) => hurt(g, s, b, n * (st.boss && BUGS[b.type].boss ? st.boss : 1), f);
    if (f.park || !all[0] || nth || far(goal.x - me.x, goal.z - me.z) > 1.15) towards(me, goal.x, goal.z, st.flies); f.hx = me.x; f.hz = me.z;
    const near = all.filter(b => far(b.x - me.x, b.z - me.z) <= st.range); f.cd -= DT * quick;
    if (f.cd <= 0) {
      if (!near.length) f.cd = 0; else { const hit = near.slice(0, st.targets); f.cd += st.rate; g.events.push({ e: 'fire', s, id: f.id, type: f.type, x: me.x, z: me.z, tx: hit[0].x, tz: hit[0].z, at: hit.map(b => [b.x, b.z]) }); for (const b of hit) shoot(b, st.dmg + (f.rushT > 0 ? f.rush.dmg : 0)); }
    }
    if (st.rocket && (f.rcd = Math.max(0, f.rcd - DT * quick)) <= 0) {
      const live = near.filter(b => !b.dead); if (live.length) missiles(g, s, f, me, live);
    }
    if (st.gust && (f.gcd = Math.max(0, f.gcd - DT)) <= 0) {
      const live = side.bugs.filter(b => !b.dead && !(b.wind > 0) && !BUGS[b.type].boss && b.d > .5 && far(b.x - me.x, b.z - me.z) <= st.gust.r); if (live.length) { f.gcd = st.gust.every; for (const b of live) { b.push = Math.max(b.push || 0, st.gust.back); b.wind = 5; } g.events.push({ e: 'gust', s, id: f.id, x: me.x, z: me.z, r: st.gust.r }); }
    }
    while (f.wing.length < (st.wings || 0)) f.wing.push({ x: me.x, z: me.z, cd: f.wing.length * .07 });
    f.wing.forEach((w, i) => {
      const live = all.filter(b => !b.dead), b = live.length ? live[(i + 1) % live.length] : null, a = i * 6.283 / f.wing.length, to = b || { x: me.x + tidy(Math.cos(a)) * 1.3, z: me.z + tidy(Math.sin(a)) * 1.3 };
      if (!b || far(b.x - w.x, b.z - w.z) > .8) towards(w, to.x, to.z, st.flies * 1.25); w.cd = Math.max(0, w.cd - DT * quick);
      if (b && w.cd <= 0 && far(b.x - w.x, b.z - w.z) < 1.8) { w.cd = st.wingRate; g.events.push({ e: 'zap', s, id: f.id, x: w.x, z: w.z, tx: b.x, tz: b.z }); shoot(b, st.wingDmg); }
    });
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
    g.t += DT; for (const p of g.sides) if (p.bugs.some(b => b.dead)) p.bugs = p.bugs.filter(b => !b.dead);   // left over if the step before broke off half way
    if ((g.payT -= DT) <= 0) { g.payT += PAY_EVERY; if (!g.sudden) for (const p of g.sides) gain(p, p.income); }
    if (!g.round) { if ((g.roundT -= DT) <= 0) startRound(g); }
    else if (!g.sudden && roundOver(g)) {
      const [a, b] = g.sides;
      if (g.round < ROUNDS) startRound(g);
      else if (a.lives !== b.lives) { g.winner = a.lives > b.lives ? 0 : 1; g.events.push({ e: 'end' }); return; }
      else { g.sudden = true; a.lives = b.lives = 1; startRound(g); g.events.push({ e: 'sudden' }); }   // level: one more huge wave, no more income, first leak loses
    }
    for (const p of g.sides) { p.frogBoostT = Math.max(0, p.frogBoostT - DT); p.bugBoostT = Math.max(0, p.bugBoostT - DT); p.rollT = Math.max(0, p.rollT - DT); p.chillT = Math.max(0, (p.chillT || 0) - DT); p.darkT = Math.max(0, p.darkT - DT); p.frogBoostW = Math.max(0, p.frogBoostW - DT); p.bugBoostW = Math.max(0, p.bugBoostW - DT); }
    for (let s = 0; s < 2; s++) {
      const side = g.sides[s], foe = g.sides[1 - s];
      for (const w of side.spawns) if ((w.t -= DT) <= 0) { addBug(g, side, w.type, 0, w.mod); w.left--; w.t += w.gap; }
      side.spawns = side.spawns.filter(w => w.left > 0);
      if (side.bossW > 0) side.bossW -= DT;
      if (side.boss > 0 && (side.boss -= DT) <= 0) { side.boss = 0; addBug(g, foe, 'king', 0, 0); Object.assign(foe.bugs[foe.bugs.length - 1], { sent: true, king: side.bossK }); }
      if (side.sends.length && (side.sendT -= DT) <= 0) {
        const q = side.sends[0]; addBug(g, foe, q.type, 0, q.mod); foe.bugs[foe.bugs.length - 1].sent = true; side.sendT = q.gap;
        if (--q.left <= 0) side.sends.shift();
      }
      for (const b of side.bugs) {
        if (b.dead) continue;                                         // a neighbour's bubble got it
        if (!(b.slow >= 0)) b.slow = 1; if (!(b.d >= 0)) b.d = .6;       // whatever went wrong, no bug may stand on the path for ever
        if (b.slowT > 0) b.slowT -= DT; if (b.softT > 0) b.softT -= DT; if (b.wet > 0) b.wet -= DT; if (b.nap > 0) b.nap -= DT; if (b.wind > 0) b.wind -= DT; if (b.hex > 0) b.hex -= DT;
        if (b.pois) {
          const q = b.pois; q.left -= DT; if ((q.next -= DT) <= 0) { q.next += POIS_EVERY; hurt(g, s, b, q.dmg + Math.ceil(b.hp * q.bite), owner(side, q.by), true, true); if (b.dead) continue; }
          if (q.left <= -.001) b.pois = null;
        }
        if (b.king >= 0) kingMove(g, s, b);
        if (b.trap > 0) {                                             // hanging in a bubble: it goes nowhere
          const q = b.bubble; b.v = 0; if (q.spikes && (q.next -= DT) <= 0) { q.next += SPIKE_EVERY; hurt(g, s, b, q.spikes, owner(side, q.by), q.breaks); }
          if (!b.dead && (b.trap -= DT) <= 0) popBubble(g, s, b); continue;
        }
        b.v = b.speed * (b.slowT > 0 ? b.slow : 1) * (BUGS[b.type].air && b.hp <= b.full / 2 ? ANGRY : 1) * (b.sent && foe.bugBoostT > 0 ? BUG_BOOST : 1) * (b.hex > 0 ? SNAIL : 1) * (b.rush > 0 ? 2.3 : b.tell > 0 ? .25 : 1); if (b.daze > 0) { b.daze -= DT; b.v = 0; if (b.daze <= 0) b.dance = 0; }   // speed right now
        if (b.push > 0) { const k = Math.min(b.push, KNOCK * DT, Math.max(0, b.d - .6)); b.d -= k; b.push = k > 0 ? b.push - k : 0; b.v = 0; } else if (b.turn > 0) { b.turn = Math.max(0, b.turn - DT); b.d -= Math.min(b.v * DT, Math.max(0, b.d - .6)); } else b.d += b.v * DT;
        const p = pathAt(g.map, b.d); b.x = p[0]; b.z = p[1];
        if (b.d >= g.map.track.length) { b.dead = true; side.lives = Math.max(0, side.lives - BUGS[b.type].leak); g.events.push({ e: 'leak', s, id: b.id }); }
      }
      const all = (side.frogBoostT > 0 ? FROG_BOOST : 1) * (side.hero.run && side.hero.run.solo ? side.hero.run.fast : 1) * (side.chillT > 0 ? CHILL : 1) * (side.darkT > 0 ? .5 : 1);   // how fast this side's frogs work
      side.hero.wait = side.hero.wait.map(w => Math.max(0, w - DT));
      sabotage(g, s);
      for (const f of side.frogs) {
        const play = all * Math.max(f.aid ? f.aid.fast : 1, side.rollT > 0 ? side.roll : 1);
        if (f.level && side.hero.run) { if (side.hero.run.solo) solo(g, s, f); else if (side.hero.run.dragon) dragon(g, s, f); else if (side.hero.run.mega) { mega(g, s, f); continue; } else { charge(g, s, f); continue; } }
        if (f.stun > 0) { f.stun -= DT; if (f.st.leads) army(g, s, f, play, 1); continue; }                   // a boss roared at him
        if (f.st.super) superMove(g, s, f);
        if (f.army) army(g, s, f, play);
        if (f.st.leads) { f.wait = Math.max(0, f.wait - DT); continue; }
        if (f.shift > 0) f.shift -= DT;
        if (f.st.grows) { f.wait = Math.max(0, f.wait - DT); if (!g.sudden) grow(g, s, f); if (f.st.ducks) ducks(g, s, f); if (f.st.mow) mow(g, s, f, play); continue; }
        if (f.st.flies) { f.wait = Math.max(0, f.wait - DT); f.rushT = Math.max(0, f.rushT - DT); (f.st.hover ? hover : f.st.jet ? jet : fly)(g, s, f, play * (f.rushT > 0 ? f.rush.speed : 1)); continue; }
        if (f.st.magic) { f.wait = Math.max(0, f.wait - DT); magic(g, s, f, play); continue; }
        if (f.st.hops) { f.wait = Math.max(0, f.wait - DT); f.scd = Math.max(0, f.scd - DT); ninja(g, s, f, play); continue; }
        if (f.st.foam) for (const b of side.bugs) if (!b.dead && b.d > .5 && (f.st.sees || !(b.mod & CAMO)) && far(b.x - f.x, b.z - f.z) <= f.st.range) if (!slick(b, f.st)) slowDown(b, soapy(b, f.st.foam), .2);
        f.wait = Math.max(0, f.wait - DT); f.rushT = Math.max(0, f.rushT - DT);
        if ((f.cd -= DT * play * (f.rushT > 0 ? f.rush.speed : 1)) <= 0) f.cd = fire(g, s, f) ? f.cd + f.st.rate : 0;   // carry the remainder, so small speed-ups count
      }
      for (const q of side.lilies) if ((q.t -= DT) <= 0) { if (q.half && !g.sudden) pick(g, s, q, q.half, 'half'); q.gone = true; }
      side.lilies = side.lilies.filter(q => !q.gone); if (side.streakT > 0) side.streakT = tidy(side.streakT - DT); if (side.gold.t > 0) side.gold.t = tidy(side.gold.t - DT);
      for (const q of side.shots) {
        q.t += DT;
        if (q.kind === 'bubble') {
          const k = Math.min(1, q.t / q.T); q.x = q.sx + (q.tx - q.sx) * k; q.z = q.sz + (q.tz - q.sz) * k; if (k < 1) continue;
          q.dead = true; g.events.push({ e: 'splash', s, x: q.x, z: q.z, r: q.big }); let free = q.st.holds; const f = owner(side, q.by) || { id: q.by, st: q.st, pops: 0 };
          for (const b of side.bugs.slice()) if (!b.dead && far(b.x - q.x, b.z - q.z) < q.big) { if (free > 0 && trap(b, { id: q.by, st: q.st }, q.st.trap, 0)) free--; hurt(g, s, b, q.st.dmg, f, q.st.breaks); }
        } else if (q.kind === 'rocket') {
          if (q.t < q.T) continue; q.dead = true; g.events.push({ e: 'blast', s, x: q.tx, z: q.tz, r: q.splash }); const f = owner(side, q.by);
          for (const b of side.bugs.slice()) if (!b.dead && far(b.x - q.tx, b.z - q.tz) < q.splash) hurt(g, s, b, q.dmg, f, true);
        } else if (q.kind === 'sticky') {                             // it goes wherever the bug goes, and off where that was last seen
          const b = side.bugs.find(o => o.id === q.to && !o.dead); if (b) { q.tx = b.x; q.tz = b.z; } if (q.t < q.T) continue; q.dead = true; g.events.push({ e: 'blast', s, x: q.tx, z: q.tz, r: q.splash, stick: 1 }); const f = owner(side, q.by) || { id: q.by, st: {}, pops: 0 };
          for (const o of side.bugs.slice()) if (!o.dead && o.d > .5 && (o === b || far(o.x - q.tx, o.z - q.tz) < q.splash)) hurt(g, s, o, q.dmg, f);
        } else if (q.kind === 'bomb') {
          if (q.t < q.T) continue; q.dead = true; g.events.push({ e: q.big === 2 ? 'nuke' : 'blast', s, x: q.tx, z: q.tz, r: q.splash, big: q.big }); const f = owner(side, q.by);
          for (const b of side.bugs.slice()) if (!b.dead && b.d > .5 && far(b.x - q.tx, b.z - q.tz) < q.splash) hurt(g, s, b, q.dmg, f, true);
          // the ground burns on, but one fire is enough for one place: a new bomb there feeds it
          const burn = q.big !== 2 && f && f.st.bomb && f.st.bomb.burn; if (burn) { const o = side.shots.find(o => o.kind === 'fire' && !o.dead && o.by === q.by && far(o.tx - q.tx, o.tz - q.tz) < .7); if (o) o.T = Math.max(o.T, o.t + burn.time); else side.shots.push({ id: g.nextId++, kind: 'fire', by: q.by, tx: q.tx, tz: q.tz, r: .9, t: 0, T: burn.time, next: .5, dmg: burn.dmg }); }
        } else if (q.kind === 'fire') {
          if (q.t >= q.T) q.dead = true; if ((q.next -= DT) <= 0) { q.next += .5; const f = owner(side, q.by); for (const b of side.bugs.slice()) if (!b.dead && b.d > .5 && far(b.x - q.tx, b.z - q.tz) < q.r) hurt(g, s, b, q.dmg, f, true); }
        } else if (q.kind === 'squad') {                              // everything their line passes over is hit once
          if (q.t <= 0) continue; const a = front(q.way, Math.max(0, q.t - DT), q.T), b = front(q.way, q.t, q.T), lo = Math.min(a, b), hi = Math.max(a, b), f = owner(side, q.by);
          for (const o of side.bugs.slice()) { const p = q.way ? o.x : o.z; if (!o.dead && o.d > .5 && p > lo && p <= hi) hurt(g, s, o, q.dmg, f, true); } if (q.t >= q.T) q.dead = true;
        } else if (q.kind === 'hole') {                               // it drags them back to it, and goes off at the end; a boss is too heavy
          const f = owner(side, q.by), end = q.t >= q.T, tick = (q.next -= DT) <= 0; if (tick) q.next += .5;
          for (const b of side.bugs.slice()) { if (b.dead || b.d <= .5) continue; const boss = BUGS[b.type].boss, l = far(b.x - q.tx, b.z - q.tz); if (l > q.r) continue; if (!boss) { if (b.d > q.d) b.d = Math.max(q.d, b.d - 5 * DT); if (Math.abs(b.d - q.d) < .6) b.push = Math.max(b.push || 0, .004); } if (tick || end) hurt(g, s, b, end ? q.end : q.dmg, f, true); }
          if (end) { q.dead = true; g.events.push({ e: 'collapse', s, x: q.tx, z: q.tz, r: q.r }); }
        } else if (q.kind === 'echo') {
          if (q.t < q.T) continue; q.dead = true; const b = side.bugs.find(o => o.id === q.to && !o.dead); if (b) { g.events.push({ e: 'echo', s, id: b.id, x: b.x, z: b.z }); hurt(g, s, b, q.dmg, owner(side, q.by)); }
        } else if (q.kind === 'wall') {
          if (q.t >= q.T) q.dead = true; if ((q.next -= DT) <= 0) { q.next += .5; const f = owner(side, q.by); for (const b of side.bugs.slice()) if (!b.dead && b.d > .5 && far(b.x - q.tx, b.z - q.tz) < q.r) hurt(g, s, b, q.dmg, f); }
        } else if (q.kind === 'zone') {                               // time itself is slow in there, so it is slow for everything, in the air as well
          if (q.t >= q.T) q.dead = true; for (const b of side.bugs) if (!b.dead && far(b.x - q.tx, b.z - q.tz) < q.r) { const to = BUGS[b.type].boss ? (1 + q.slow) / 2 : q.slow; b.slow = b.slowT > 0 ? Math.min(b.slow, to) : to; b.slowT = Math.max(b.slowT, .15); if (q.soft) { b.soft = Math.max(b.softT > 0 ? b.soft : 1, q.soft); b.softT = Math.max(b.softT || 0, .2); } }
        } else if (q.kind === 'stop') {
          const end = q.t >= q.T; for (const b of side.bugs.slice()) { if (b.dead || b.d <= .5) continue; if (end) { if (q.dmg) hurt(g, s, b, q.dmg, owner(side, q.by), true); continue; } if (BUGS[b.type].boss) { b.slow = b.slowT > 0 ? Math.min(b.slow, .4) : .4; b.slowT = Math.max(b.slowT, .15); } else b.daze = Math.max(b.daze || 0, .1); b.soft = Math.max(b.softT > 0 ? b.soft : 1, q.soft); b.softT = Math.max(b.softT || 0, .2); }
          if (end) { q.dead = true; g.events.push({ e: 'tick', s, id: q.by, big: q.dmg ? 1 : 0, at: q.dmg ? side.bugs.filter(b => b.d > .5).slice(0, 24).map(b => [b.x, b.z]) : [] }); }
        } else if (q.kind === 'meteor') {
          if (q.t < q.T) continue; q.dead = true; g.events.push({ e: 'meteor', s, x: q.tx, z: q.tz, r: q.r }); const f = owner(side, q.by); for (const b of side.bugs.slice()) if (!b.dead && b.d > .5 && far(b.x - q.tx, b.z - q.tz) < q.r) hurt(g, s, b, q.dmg, f, true);
          if (q.burn) side.shots.push({ id: g.nextId++, kind: 'fire', by: q.by, tx: q.tx, tz: q.tz, r: Math.min(1.3, q.r * .5), t: 0, T: 3, next: .5, dmg: q.burn });
        } else if (q.kind === 'swarm') {
          if (q.t < q.T) continue; q.dead = true; const hit = side.bugs.filter(b => !b.dead && b.d > .5).sort(HARDEST).slice(0, q.n), f = owner(side, q.by); if (hit.length) g.events.push({ e: 'super', s, id: q.by, kind: 'swarm', x: hit[0].x, z: hit[0].z, tx: hit[0].x, tz: hit[0].z, r: 0, at: hit.map(b => [b.x, b.z]) }); for (const b of hit) hurt(g, s, b, q.dmg, f, true);
        } else if (q.kind === 'cuts') {
          if (q.t < q.T) continue; q.dead = true; const hit = side.bugs.filter(b => !b.dead && b.d > .5), f = owner(side, q.by); g.events.push({ e: 'sheath', s, id: q.by, at: hit.slice(0, 40).map(b => [b.x, b.z]) }); for (const b of hit) hurt(g, s, b, q.dmg, f, true);
        } else if (q.kind === 'moon') {                               // from the eggs up the path, through every bug once
          const f = owner(side, q.by), was = q.d; q.d -= MOON * DT; for (const b of side.bugs.slice()) if (!b.dead && b.d > .5 && b.d <= was + .3 && b.d > q.d) hurt(g, s, b, q.dmg * (f && f.st.boss && BUGS[b.type].boss ? f.st.boss : 1), f, true); if (q.d <= .5) q.dead = true;
        } else if (q.kind === 'mud') {
          const k = Math.min(1, q.t / q.T); q.x = q.sx + (q.tx - q.sx) * k; q.z = q.sz + (q.tz - q.sz) * k;
          if (k >= 1) { q.dead = true; g.events.push({ e: 'boom', s, x: q.x, z: q.z, r: q.splash });
            for (const b of side.bugs.slice()) if (far(b.x - q.x, b.z - q.z) < q.splash) hurt(g, s, b, q.dmg); }
        } else {
          const b = side.bugs.find(o => o.id === q.to && !o.dead); if (b) { q.tx = b.x; q.tz = b.z; } if (q.t < q.T) continue;
          q.dead = true; if (!b) continue; const f = owner(side, q.by) || { id: q.by, st: q.st, pops: 0 }, gap = o => far(o.x - b.x, o.z - b.z);
          const more = q.st.through ? side.bugs.filter(o => o !== b && !o.dead && (q.st.sees || !(o.mod & CAMO)) && gap(o) < 1.7).sort((a, c) => gap(a) - gap(c) || a.id - c.id).slice(0, q.st.through) : [];
          for (const o of [b, ...more]) sting(g, s, o, f, q.st);
        }
      }
      side.shots = side.shots.filter(q => !q.dead);
      side.bugs = side.bugs.filter(b => !b.dead);
    }
    const [a, b] = g.sides;
    const over = g.sudden && g.sides.every(p => !p.spawns.length && !p.bugs.length && !p.sends.length && !(p.boss > 0));   // both held out: a draw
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
  const ORDER = ['tongue', 'wizard', 'ninja', 'dart', 'tongue', 'chopper', 'jet', 'general', 'toad', 'ice', 'sabo', 'tongue', 'bubble', 'dart', 'toad', 'tongue', 'dart', 'toad', 'tongue'].filter(f => FROGS[f]);
  // the practice opponent's team: Tongue Frogs, and two of the others
  const botTeam = random => { const rest = Object.keys(FROGS).filter(k => k !== 'tongue'); while (rest.length > TEAM - 1) rest.splice(Math.floor((random || Math.random)() * rest.length), 1); return ['tongue', ...rest]; };
  const MIXES = [[0, 2], [2, 0], [1, 2], [1, 0]];   // main and side path of each new frog: between them they see camo and break armour
  function createBot(skill, random) {
    const rnd = random || Math.random, plans = {}, from = Math.floor(rnd() * 4); let wait = 1, made = 0;
    // the normal bot runs up to two farms: it buys when the front is quiet, and looks after what they earn
    const plan = rnd() < .5 ? [0, 2] : [2, 0];
    function farmer(g, s, danger) {
      const me = g.sides[s]; if (skill === 'easy' || !me.team.includes('farmer')) return false; const own = me.frogs.filter(f => f.st.grows);
      for (const f of own) if (f.bank >= f.st.bank) command(g, s, { do: 'empty', frog: f.id });
      for (const f of own) if (f.st.ability && f.st.ability.pour && !(f.wait > 0)) command(g, s, { do: 'ability', frog: f.id });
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
      // behind on eggs, the normal bot now and then puts everything aside for a boss
      if (skill !== 'easy' && g.round > 15 && g.round % 10 === 5 && !danger && me.lives < foe.lives && !(me.bossW > 0)) { command(g, s, { do: 'send', id: 'king' }); return; }
      if (farmer(g, s, danger)) return;
      for (const f of me.frogs) if (f.st.ability && !f.st.grows && !f.wait && (danger || me.bugs.length > 25 || f.st.ability.crate && !f.st.ability.storm || f.st.ability.dark || f.st.ability.trojan || f.st.ability.heist && foe.cash > 1500)) command(g, s, { do: 'ability', frog: f.id });
      const hero = heroOf(me);
      if (hero && hero.type === 'robo' && !me.hero.run && !(hero.shift > 0)) {   // the right form for what is coming
        const by = me.bugs.filter(b => b.d > .5 && far(b.x - hero.x, b.z - hero.z) < 3).length, want = by > 5 && hero.level > 3 ? 1 : (!by || me.bugs.some(b => BUGS[b.type].boss)) && me.bugs.length && hero.level > 7 ? 2 : 0; if (want !== hero.form && rnd() < (skill === 'easy' ? .1 : .5)) command(g, s, { do: 'form', frog: hero.id, n: want });
      }
      if (hero && !me.hero.run) HEROES[hero.type].abilities.forEach((q, n) => { if (me.bugs.length > 5 && (danger || n && me.bugs.length > 18 || !n && me.bugs.filter(b => far(b.x - hero.x, b.z - hero.z) < 3).length > 5)) command(g, s, Object.assign({ do: 'ability', frog: hero.id, n }, q.aimed ? thick(me) : {})); });
      if (!hero && me.frogs.length > (skill === 'easy' ? 2 : 0) && me.cash >= HEROES[me.hero.type].cost) {
        const free = g.map.spots.filter(p => canPlace(g, s, p.x, p.z)).slice(0, 4), p = free[Math.floor(rnd() * free.length)]; if (p) command(g, s, { do: 'place', type: me.hero.type, x: p.x, z: p.z }); return;
      }
      // one drummer in the middle of the others, a second one late
      if (me.team.includes('drum') && !danger && me.cash >= FROGS.drum.cost) {
        const band = me.frogs.filter(f => f.type === 'drum').length, rest = me.frogs.filter(f => f.type !== 'drum' && !f.st.grows);
        if (rest.length >= (band ? 11 : 4) && band < (g.round > 30 ? 2 : 1)) { let best = null, v = 0; for (const p of g.map.spots) if (canPlace(g, s, p.x, p.z)) { const n = rest.filter(f => !f.aid && far(f.x - p.x, f.z - p.z) <= 2.9).length + p.cover * .01; if (n > v) { v = n; best = p; } } if (best && v >= 2) { command(g, s, { do: 'place', type: 'drum', x: best.x, z: best.z }); return; } }
      }
      if (hero && skill !== 'easy' && rnd() < .12 && me.cash > levelCost(me, hero) * 2) command(g, s, { do: 'level', frog: hero.id });
      for (const f of me.frogs) if (f.st.sees && !f.camo && skill !== 'easy') command(g, s, { do: 'camo', frog: f.id });
      // half of its frogs go for the toughest bug while a boss is about, and back to the first one after
      const boss = me.bugs.some(b => BUGS[b.type].boss); me.frogs.forEach((f, i) => { if (!f.st.grows && skill !== 'easy' && (f.aim === 3) !== (boss && i % 2 === 0)) command(g, s, { do: 'aim', frog: f.id, by: f.aim === 3 ? 1 : -1 }); });
      const mine = me.frogs.filter(f => !f.st.grows), worth = mine.reduce((n, f) => n + f.spent, 0), want = (skill === 'easy' ? .33 : .8) * (START_CASH + g.t / PAY_EVERY * (START_INCOME + me.income) / 2);
      if ((worth < want && rnd() > (skill === 'easy' ? .1 : .3)) || danger) {
        // every frog gets a main path and a side path; the least upgraded frog goes first, now and then the most upgraded
        const step = f => { const n = FROGS[f.type].paths.length, p = plans[f.id] || (plans[f.id] = n < 3 ? [0, 0] : MIXES[(from + made++) % MIXES.length]); return [p[1], p[0]].filter((q, i) => i || f.tiers[q] < Math.min(2, f.tiers[p[0]])).map(q => ({ f, path: q, next: upgradeOn(g, s, f, q).next })).find(q => q.next); };
        const total = f => f.tiers.reduce((a, b) => a + b, 0), order = rnd() < .5 ? 1 : -1;
        const up = mine.filter(f => !f.level).map(step).filter(q => q && q.next.cost <= me.cash).sort((a, b) => order * (total(a.f) - total(b.f)))[0];
        if (up && (mine.length >= 4 && rnd() < .6 || mine.length >= 14)) { command(g, s, { do: 'upgrade', frog: up.f.id, path: up.path }); return; }
        if (mine.length >= 20 || mine.length >= 9 && rnd() < .8 && !danger) return;   // saving up
        const mix = ORDER.filter(t => me.team.includes(t) && !full(me, t)), type = mix[mine.length % mix.length]; if (!type) return;
        if (me.cash >= FROGS[type].cost) {
          const free = g.map.spots.filter(p => canPlace(g, s, p.x, p.z)).slice(0, 8), p = free[Math.floor(rnd() * free.length)];
          if (p) command(g, s, { do: 'place', type, x: p.x, z: p.z });
        }
        return;
      }
      if (skill === 'easy' && rnd() < .75) return;
      const open = SENDS.filter(d => d.round <= g.round && sendPrice(d, g.round).cost <= me.cash && (d.income || foe.lives < 35 || rnd() < .08));   // a Beetle earns nothing, so it is for breaking through
      if (open.length) command(g, s, { do: 'send', id: (!ONE_BUG && (foe.lives < 60 || rnd() < .6) ? open[open.length - 1] : open[Math.floor(rnd() * open.length)]).id });
    };
  }

  // Online: a number that is the same only if both browsers have the same match, and a copy of the match to send across.
  function check(g) {
    let h = 7; const add = v => { h = (Math.imul(h, 31) + Math.floor(v * 1000)) | 0; };
    add(g.t); add(g.round); add(g.nextId); add(g.since); add(g.winner === null ? 9 : g.winner);
    for (const p of g.sides) { add(p.hero.got); add(p.hero.wait[0]); add(p.hero.wait[1]); add(p.hero.run ? p.hero.run.d + (p.hero.run.twice ? 99 : 0) : -1); add(p.cash); add(p.income); add(p.lives); add(p.popped); for (const b of p.bugs) { add(b.id); add(b.hp); add(b.d); add(b.trap || 0); add(b.wet || 0); add(b.pois ? b.pois.dmg + b.pois.left : 0); add(b.daze || 0); add(b.turn || 0); add(b.hex || 0); add(b.slowT); } add(p.debt); add(p.boss); add(p.bossW); add(p.rollT); add(p.darkT); add(p.sab.rob); add(p.sab.jam); add(p.sab.ship); add(p.lilies.length); add(p.streak + p.streakT); add(p.gold.t + p.gold.left); for (const f of p.frogs) if (f.rig || f.ducks && f.ducks.length) { add(f.rig ? f.rig.d + f.rig.paid : 0); for (const u of f.ducks) add(u.x + u.z * 7); } for (const f of p.frogs) { add(f.id); add(f.bank || 0); add(f.pops); add(f.level || 0); add(f.stun || 0); add(f.box || 0); if (f.st.flies) { add(f.hx); add(f.hz); if (f.st.jet) add(f.ux * 3 + f.uz + (f.go ? f.go.x : 0)); for (const w of f.wing) add(w.x + w.z * 7); } if (f.st.magic) { add(f.mcd); add(f.dcd); add(f.cd); } if (f.st.hops) { add(f.hx); add(f.hz); add(f.chain); add(f.cd); } if (f.army) { add(f.next); add(f.flag || 0); add(f.stance || 0); add(f.pick ? f.pick.reduce((n, k) => n * 9 + Object.keys(TROOPS).indexOf(k) + 1, 0) : 0); for (const u of f.army) { add(u.id); add(u.d); add(u.hits); add(u.cd); add(u.sp); } } if (f.type === 'robo') add(f.form * 9 + f.shift + f.snap * 50); for (const t of f.tiers) add(t); } }
    return h;
  }
  const save = g => JSON.stringify(Object.assign({}, g, { map: MAPS.indexOf(g.map), events: [] }));
  const load = text => { const g = JSON.parse(text); g.map = MAPS[g.map]; return g; };

  const api = { interest, KINGS, kingAt, BOSS_WARN, BOSS_WAIT, TOP_EACH, BOSS_FROM, KING_EVERY, WASP_FROM, CAMO, ARMOUR, CAMO_FROM, ARMOUR_FROM, BOTH_FROM, allowed, check, save, load, wave, ROUNDS, toughness, sendPrice, DT, FIELD, MAPS, PATH_HALF, FROG_R, START_LIVES, PAY_EVERY, BUGS, ENABLED, FROGS, HEROES, BONES, TROOPS, STANCES, knows, calls, UNITS, FALL, STICK, MOVES, learned, FORMS, CHANGE, FLIGHT, GIANT, along, nearestD, TOP_LEVEL, LEAP, CHARGE, APART, HERO_NEEDS, roundXp, heroXp, heroOf, heroStats, levelCost, defOf, SENDS, TEAM, helped, teamIn, botTeam, POIS_EVERY, MAX_QUEUE, BOOST_TIME, AIMS, pathAt, inWater, statsFor, upgradeOn, sellFor, sizeOf, full, CUTS, MOON, createGame, canPlace, command, step, createBot };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(this);
