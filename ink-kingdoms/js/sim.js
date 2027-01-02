/* The rules of a match, without any drawing. Online both browsers run this with the same moves and must get exactly the same
   numbers: only + - * / and Math.sqrt here (sin, cos, pow and hypot differ between browsers), and nothing random.
   The running characters are not in here: they can't fight. What they build arrives as moves. */
(function (root) {
  'use strict';
  const N = root.Nations, DT = .05, NEAR = 8, C = 2.5, COLS = 130, ROWS = 56, W = COLS * C / 2, H = ROWS * C / 2, CELLS = COLS * ROWS;     // NEAR: how close counts as being at a spot; C: a grid square
  // spots 0 and 1 are the two headquarters; the map is the same from both sides
  // 224 apart: the basic infantry (speed 5) walks it in about 40 seconds. The headquarters stand near the back of their bases (see `back` in nations.js), with room to build in front
  const MAP = [['hq', -112, 0], ['hq', 112, 0]];
  for (const [k, x, z] of [['gold', 84, 50], ['gold', 84, -50], ['gold', 66, 0], ['gold', 56, 44], ['gold', 56, -44], ['gold', 26, 0], ['tower', 66, 62], ['tower', 66, -62], ['tower', 34, 62], ['tower', 34, -62],
    ['barracks', 44, 20], ['barracks', 44, -20], ['barracks', 20, 44], ['barracks', 20, -44]]) MAP.push([k, -x, z], [k, x, z]);
  MAP.push(['forge', 0, 60], ['forge', 0, -60], ['forge', 0, 26], ['forge', 0, -26], ['nest', 0, 0]);
  const SLOTS = []; for (const r of [5, 6.5]) for (let i = -2; i <= 2; i++) { const a = i * r / (r > 6 ? 3 : 2.5); SLOTS.push([a, -r], [r, a], [-a, r], [-r, -a]); }

  // ---------- the ground: two streams with a shallow crossing in the middle, and four forests ----------
  const at = (x, z) => Math.max(0, Math.min(COLS - 1, Math.floor((x + W) / C))) + COLS * Math.max(0, Math.min(ROWS - 1, Math.floor((z + H) / C)));
  const mid = c => ({ x: (c % COLS + .5) * C - W, z: (Math.floor(c / COLS) + .5) * C - H });
  const SPREAD = []; for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) SPREAD.push([x * 1.7, z * 1.7]); SPREAD.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1] || a[0] - b[0] || a[1] - b[1]);      // how a group stands round a square
  const FORESTS = [[-62.5, 22.5], [62.5, 22.5], [-62.5, -22.5], [62.5, -22.5]], WATER = new Uint8Array(CELLS), WOOD = new Int8Array(CELLS).fill(-1), HOUSE = new Uint8Array(CELLS), round = k => k === 'hq' ? 4.5 : 3.5;
  for (let c = 0; c < CELLS; c++) {
    const p = mid(c); if (Math.abs(Math.abs(p.x) - 36.25) < 1 && Math.abs(p.z) < 34 && Math.abs(p.z) > 4) WATER[c] = 1;
    FORESTS.forEach(([x, z], i) => { if (Math.abs(p.x - x) < 5 && Math.abs(p.z - z) < 5) WOOD[c] = i; });
    for (const [k, x, z] of MAP) if ((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) < round(k) * round(k)) HOUSE[c] = 1;
  }

  // ---------- the weather, and the mud it makes ----------
  /* The paths between the spots: from, to, how wide. The ground is bare there, so rain turns them to mud first. Elsewhere grass holds the ground until troops tread it down. */
  const ROADS = []; for (const s of [-1, 1]) { const P = (a, b) => [a * s, b]; ROADS.push(...[[P(112, 0), P(66, 0), 3.4], [P(66, 0), P(36, 0), 3], [P(36, 0), P(0, 0), 3], [P(100, 0), P(84, 50), 2.2], [P(100, 0), P(84, -50), 2.2], [P(84, 50), P(66, 62), 1.8], [P(84, -50), P(66, -62), 1.8], [P(66, 0), P(56, 44), 2], [P(66, 0), P(56, -44), 2], [P(66, 0), P(44, 20), 2], [P(66, 0), P(44, -20), 2], [P(56, 44), P(34, 62), 1.8], [P(56, -44), P(34, -62), 1.8], [P(34, 62), P(0, 60), 1.8], [P(34, -62), P(0, -60), 1.8], [P(34, 62), P(20, 44), 1.8], [P(34, -62), P(20, -44), 1.8], [P(20, 44), P(0, 26), 1.8], [P(20, -44), P(0, -26), 1.8], [P(26, 0), P(0, 26), 1.8], [P(26, 0), P(0, -26), 1.8]]); }
  const BARE = new Uint8Array(CELLS); for (let c = 0; c < CELLS; c++) { const p = mid(c); for (const [a, b, w] of ROADS) { const x = b[0] - a[0], z = b[1] - a[1], k = Math.max(0, Math.min(1, ((p.x - a[0]) * x + (p.z - a[1]) * z) / (x * x + z * z))), dx = a[0] + x * k - p.x, dz = a[1] + z * k - p.z, r = w / 2 + 1; if (dx * dx + dz * dz < r * r) BARE[c] = 1; } for (const [k, x, z] of MAP) { const r = round(k) + 2.5; if ((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) < r * r) BARE[c] = 1; } }
  // how long each lasts at least and at most, how hard it rains, how dark it is, and what comes next (one of these)
  const SKIES = { clear: { time: [150, 250], rain: 0, dark: 0, then: ['clouds'] }, clouds: { time: [22, 30], rain: 0, dark: .55, then: ['rain'] }, rain: { time: [45, 80], rain: .55, dark: .8, then: ['storm', 'storm', 'last'] }, storm: { time: [45, 80], rain: 1, dark: 1, then: ['last'] }, last: { time: [18, 30], rain: .35, dark: .6, then: ['clear'] } };
  const MUD = 1000, FIRM = 150;                       // mud goes from 0 to MUD; below FIRM it does not slow anybody
  const chance = sky => { let s = sky.seed = Math.imul(sky.seed ^ (sky.seed >>> 15), 2246822519) + 0x6d2b79f5 | 0; s = Math.imul(s ^ (s >>> 13), 3266489917); return ((s ^ (s >>> 16)) >>> 0) / 4294967296; }, toward = (v, to, by) => v < to ? Math.min(to, v + by) : Math.max(to, v - by);
  function weather(g) {
    const y = g.sky, K = SKIES[y.k]; y.t -= DT; if (y.t <= 0) { y.k = K.then[Math.floor(chance(y) * K.then.length)]; const q = SKIES[y.k].time; y.t = q[0] + chance(y) * (q[1] - q[0]); }
    y.rain = toward(y.rain, K.rain, DT / 12); y.dark = toward(y.dark, K.dark, DT / 20); y.wet = y.rain > 0 ? Math.min(1, y.wet + y.rain * DT / 22) : Math.max(0, y.wet - DT / 100);
    if (g.n % 20 !== 7 || (!y.rain && !y.mud)) return; const on = ways(g).at; let any = 0;      // once a second
    for (let c = 0; c < CELLS; c++) { let m = g.mud[c]; if (HOUSE[c] || WATER[c] || on.has(c)) m = 0; else if (y.rain > 0) { const most = BARE[c] ? 700 : 110; if (m < most) m = Math.min(most, m + Math.ceil(y.rain * (BARE[c] ? 15 : 3))); } else if (m > 0) m = Math.max(0, m - (y.wet > .4 ? 3 : 7)); any += g.mud[c] = m; }
    y.mud = any;
  }
  /* how fast somebody gets on in mud, 1: as on dry ground. Machines and heavy guns sink in deeper than people */
  const mire = (m, heavy) => m <= FIRM ? 1 : 1 - (m - FIRM) / (MUD - FIRM) * (heavy ? .42 : .26);

  const R = (g, s) => N.rules(g.nations[s], g.players[s] ? g.players[s].age : 0), dist = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return Math.sqrt(x * x + z * z); };
  const M = (g, s, k) => { const r = R(g, s); let v = r.mult[k]; g.players[s].paths.forEach((n, i) => { if (n >= 0) v *= r.paths[i][n].mult[k] || 1; }); for (let i = 1; i <= g.players[s].age; i++) { const b = r.ages[i].boon; if (b) v *= b.mult[k] || 1; } if (r.boosts[k]) for (const p of g.pieces) if (p.s === s && p.t <= 0 && p.k !== 'bridge') { const q = r.pieces[p.k].mult; if (q && q[k]) for (let i = 0; i <= p.lv; i++) v *= q[k]; } return v; };     // a country's perks, the picked upgrades and the buildings together
  const held = (g, s, k) => g.spots.reduce((n, p) => n + (p.o === s && p.k === k ? 1 : 0), 0);
  const count = (g, s) => g.units.reduce((n, u) => n + (u.s === s && !R(g, s).troops[u.k].free && !R(g, s).troops[u.k].builds ? 1 : 0), 0) + g.spots.reduce((n, p) => n + (p.o === s ? p.q.filter(k => !R(g, s).troops[k].builds).length : 0), 0), builders = (g, s) => g.units.reduce((n, u) => n + (u.s === s && R(g, s).troops[u.k].builds ? 1 : 0), 0);
  const best = (g, s, k) => g.spots.reduce((n, p) => n + (p.o === s && p.k === k ? R(g, s).spots[k].each[p.lv] : 0), 0);      // spots held, the better ones counting for more
  const sum = (g, s, f) => { const r = R(g, s); let n = 0; for (const p of g.pieces) if (p.s === s && p.t <= 0 && p.hp > 0 && p.k !== 'bridge') n += f(r.pieces[p.k], p, r.levels[p.lv]); return n; };
  const room = (g, s) => R(g, s).cap + sum(g, s, (P, p) => (P.room || 0) * (p.lv + 1)) * M(g, s, 'room'), owned = (g, s, k) => g.pieces.reduce((n, p) => n + (p.s === s && p.k === k ? 1 : 0), 0);
  const grown = (g, P, p) => P.grow ? Math.min(P.grow.to, 1 + (P.grow.to - 1) * (g.n - p.b) * DT / P.grow.time) : 1;
  const income = (g, s) => { const r = R(g, s); return (r.income + best(g, s, 'gold') * r.spots.gold.income + sum(g, s, (P, p, L) => (P.income || 0) * L.power * grown(g, P, p)) * M(g, s, 'farm') + (r.tribute ? r.tribute * g.spots.reduce((n, p, i) => n + (i > 1 && p.o === s ? 1 : 0), 0) : 0)) * M(g, s, 'income') * age(g, s).earn; };
  const age = (g, s) => R(g, s).ages[g.players[s].age];
  const might = (g, s) => age(g, s).power * (1 + best(g, s, 'forge') * R(g, s).spots.forge.dmg);
  const trainTime = (g, s, k, p) => R(g, s).troops[k].time * age(g, s).pace * M(g, s, 'troopTime') * (p && p.k === 'barracks' ? R(g, s).spots.barracks.each[p.lv] : 1);
  const workOf = (g, s, cost) => Math.max(2, cost * R(g, s).work);      // seconds of one builder's work
  const price = { troop: (g, s, k) => { const T = R(g, s).troops[k]; return Math.round(T.cost * (T.builds ? 1 : age(g, s).dear || 1) * M(g, s, 'troopCost') * (T.heavy ? M(g, s, 'heavyCost') : 1)); }, piece: (g, s, k, n = owned(g, s, k)) => Math.round(R(g, s).pieces[k].cost * (1 + n * (R(g, s).pieces[k].more || 0)) * M(g, s, 'buildCost')), up: (g, s, p) => Math.round(R(g, s).pieces[p.k].cost * R(g, s).levels[p.lv + 1].cost * M(g, s, 'buildCost')), tool: (g, s, k) => R(g, s).tools[k].cost, better: (g, s, p) => Math.round(R(g, s).spots[p.k].up[p.lv].cost * M(g, s, 'buildCost')), fort: (g, s, p) => Math.round(R(g, s).fort[p.fort].cost * M(g, s, 'buildCost')), age: (g, s, i) => Math.round(R(g, s).ages[i].cost * M(g, s, 'ageCost')) };
  // the age whose upgrade is still to be picked, or 0
  // some troops and pieces only come with an upgrade: has it been picked?
  const opened = (g, s, k) => { const r = R(g, s), q = r.troops[k] || r.pieces[k]; return !q.needs || g.players[s].paths.some((n, i) => n >= 0 && r.paths[i][n].opens === k); };
  const role = (g, s, k) => R(g, s).troops[k].as || k;
  const picking = (g, s) => { const p = g.players[s]; for (let i = 1; i <= p.age; i++) if (R(g, s).paths[i] && p.paths[i] === -1) return i; return 0; };

  /* Before the match each player bans one thing the other may not use: a troop or the country's power. Basic soldiers, builders and what needs an upgrade can't be banned.
     g.draft: t: seconds left (0: the match is on), done: who has chosen, ban: what each of them banned ('': nothing). Nobody is told before both have chosen. */
  const DRAFT = 40, bans = (g, s) => { const r = R(g, 1 - s); return Object.keys(r.troops).filter(k => k !== 'infantry' && !r.troops[k].builds && !r.troops[k].free && !r.troops[k].needs).concat(r.power ? ['power'] : []); }, banned = (g, s, k) => g.draft.ban[1 - s] === k;

  // ---------- what a new age asks for ----------
  const many = (g, s, k) => g.pieces.reduce((n, p) => n + (p.s === s && p.k === k && p.t <= 0 ? 1 : 0), 0), STEPS = {
    has: [(g, s, q) => many(g, s, q.k), (q, r) => `Build ${q.n} ${r.pieces[q.k].name}s`], spots: [(g, s) => own2(g, s), q => `Hold ${q.n} spots`], mines: [(g, s) => held(g, s, 'gold'), q => `Hold ${q.n} gold mines`], forges: [(g, s) => held(g, s, 'forge'), q => `Hold ${q.n} forges`],
    kills: [(g, s) => g.players[1 - s].tally.lost, q => `Defeat ${q.n} enemy troops`], wrecks: [(g, s) => g.players[s].tally.wrecked, q => `Destroy ${q.n} enemy buildings`], earned: [(g, s) => Math.floor(g.players[s].tally.earned), q => `Earn ${q.n} gold in all`], army: [(g, s) => g.units.reduce((n, u) => n + (u.s === s && !R(g, s).troops[u.k].builds ? 1 : 0), 0), q => `Have ${q.n} troops at once`],
    level: [(g, s) => g.pieces.reduce((n, p) => n + (p.s === s && p.k !== 'bridge' ? p.lv : 0), 0), q => `Upgrade buildings ${q.n} times`], fort: [(g, s) => forts(g, s), q => `Fortify your spots ${q.n} times`], goals: [(g, s) => g.players[s].tally.goals, q => `Reach ${q.n} secret goals`]
  };
  /* steps: every step to the next age: { text, have, n, done }. lacking: how many are still missing before it can be paid for */
  const steps = (g, s) => { const me = g.players[s], r = R(g, s), a = r.ages[me.age + 1]; return a && a.need ? a.need.map((q, i) => ({ t: q.t, k: q.k, text: STEPS[q.t][1](q, r), n: q.n, done: !!me.met[i], have: me.met[i] ? q.n : Math.min(q.n, STEPS[q.t][0](g, s, q)) })) : []; };
  const lacking = (g, s) => { const me = g.players[s], r = R(g, s), a = r.ages[me.age + 1]; return a && a.need ? Math.max(0, r.of - me.met.filter(Boolean).length) : 0; };
  function climb(g) { for (const s of [0, 1]) { const me = g.players[s], a = R(g, s).ages[me.age + 1]; if (a && a.need && !me.aging) a.need.forEach((q, i) => { if (!me.met[i]) me.met[i] = STEPS[q.t][0](g, s, q) >= q.n; }); } }

  // ---------- secret goals ----------
  /* Each player always has one goal that only that player is shown, and gold for reaching it. After one is reached the next comes a little later.
     ok: can it be given now, n: how much is needed, m: a second number, have: how far it is (or, with `hold`, whether it is true this second: then n is seconds in a row), pay: times the gold, say: the words */
  const PAY = [100, 320, 750], FIRST = 25, NEXT = 50, own2 = (g, s) => g.spots.reduce((n, p, i) => n + (i > 1 && p.o === s ? 1 : 0), 0), forts = (g, s) => g.spots.reduce((n, p) => n + (p.o === s ? p.fort : 0), 0);
  const GOALS = {
    kill: { ok: (g, s) => g.players[1 - s].tally.trained > 4, n: (g, s) => 6 + 6 * g.players[s].age, have: (g, s, q) => g.players[1 - s].tally.lost - q.from, from: (g, s) => g.players[1 - s].tally.lost, pay: 1, say: q => `Defeat ${q.n} enemy troops` },
    spots: { ok: (g, s) => own2(g, s) < 13, m: (g, s) => Math.max(4, own2(g, s) + 2), n: () => 45, hold: (g, s, q) => own2(g, s) >= q.m, pay: 1, say: q => `Hold ${q.m} spots for ${q.n} seconds` },
    mines: { ok: (g, s) => held(g, s, 'gold') < 8, m: (g, s) => Math.max(3, held(g, s, 'gold') + 1), n: () => 40, hold: (g, s, q) => held(g, s, 'gold') >= q.m, pay: 1, say: q => `Hold ${q.m} gold mines for ${q.n} seconds` },
    build: { ok: () => true, n: (g, s) => 4 + 2 * g.players[s].age, from: (g, s) => g.players[s].tally.built, have: (g, s, q) => g.players[s].tally.built - q.from, pay: .7, say: q => `Put up ${q.n} buildings` },
    nest: { ok: (g, s) => g.spots[NEST].o !== s, n: () => 60, hold: (g, s) => g.spots[NEST].o === s, pay: 1.2, say: (q, r) => `Hold the ${r.spots.nest.name.toLowerCase()} in the middle for ${q.n} seconds` },
    raid: { ok: g => g.n > 4800, n: () => 10, m: () => 4, hold: (g, s, q) => g.units.reduce((n, u) => n + (u.s === s && !R(g, s).troops[u.k].builds && inBase(g, 1 - s, u) ? 1 : 0), 0) >= q.m, pay: 1.4, say: q => `Keep ${q.m} troops in the enemy base for ${q.n} seconds` },
    wreck: { ok: (g, s) => g.pieces.filter(p => p.s !== s && p.k !== 'bridge').length > 4, n: (g, s) => 2 + g.players[s].age, have: (g, s, q) => g.players[s].tally.wrecked - q.from, from: (g, s) => g.players[s].tally.wrecked, pay: 1.3, say: q => `Destroy ${q.n} enemy buildings` },
    steal: { ok: (g, s) => own2(g, 1 - s) > 3, n: () => 2, have: (g, s, q) => g.players[s].tally.stolen - q.from, from: (g, s) => g.players[s].tally.stolen, pay: 1.2, say: q => `Take ${q.n} spots away from the enemy` },
    safe: { ok: (g, s) => g.n > 3600, n: () => 120, m: (g, s) => 8 + 6 * g.players[s].age, hold: (g, s, q) => { const l = g.players[s].tally.lost, fine = l === q.from && count(g, s) >= q.m; q.from = l; return fine; }, from: (g, s) => g.players[s].tally.lost, pay: .8, say: q => `Have ${q.m} troops and lose none for 2 minutes` },
    first: { ok: (g, s) => !!R(g, s).ages[g.players[s].age + 1] && g.players[0].age === g.players[1].age && !g.players[0].aging && !g.players[1].aging, n: () => 1, from: (g, s) => g.players[s].age, have: (g, s, q) => g.players[s].age - q.from, lost: (g, s, q) => g.players[1 - s].age > q.from && g.players[s].age === q.from, pay: 1.4, say: () => 'Reach the next age before the enemy' },
    far: { ok: () => true, n: () => 45, hold: (g, s) => g.spots.some((p, i) => i > 1 && p.o === s && p.x * (s ? -1 : 1) > 10), pay: 1.2, say: q => `Hold a spot on the enemy\'s half for ${q.n} seconds` },
    fort: { ok: (g, s) => own2(g, s) > 1, n: () => 2, from: forts, have: (g, s, q) => forts(g, s) - q.from, pay: .8, say: q => `Fortify your spots ${q.n} times` }
  }, KINDS = Object.keys(GOALS), NEST = MAP.findIndex(q => q[0] === 'nest'), said = (g, s) => { const q = g.players[s].goal; return q.k ? GOALS[q.k].say(q, R(g, s)) : ''; };
  function goals(g) {                                 // once a second
    for (const s of [0, 1]) {
      const me = g.players[s], q = me.goal;
      if (!q.k) { if (--q.wait > 0) continue; const can = KINDS.filter(k => k !== q.last && GOALS[k].ok(g, s)), k = can[Math.floor(chance(q) * can.length)], G = GOALS[k]; q.k = k; q.have = 0; q.m = G.m ? G.m(g, s) : 0; q.n = G.n(g, s); q.from = G.from ? G.from(g, s) : 0; q.pay = Math.round(PAY[me.age] * G.pay / 10) * 10; continue; }
      const G = GOALS[q.k]; if (G.lost && G.lost(g, s, q)) { q.last = q.k; q.k = ''; q.wait = 5; continue; }
      q.have = G.hold ? G.hold(g, s, q) ? q.have + 1 : 0 : Math.max(0, G.have(g, s, q)); if (q.have < q.n) continue;
      me.gold += q.pay; me.tally.earned += q.pay; me.tally.goals++; q.last = q.k; q.k = ''; q.wait = NEXT;
    }
  }
  function create(nations, seed = 1, draft = false) {
    const sky = { k: 'clear', t: 0, seed: seed | 0, rain: 0, dark: 0, wet: 0, mud: 0 }; sky.t = 60 + chance(sky) * 40;      // k: which weather, t: for how many seconds more, rain, dark and wet: 0 to 1, mud: all of it together. The first rain comes early
    const g = { n: 0, from: 0 /* when the draft was over */, draft: { t: draft ? DRAFT : 0, done: [false, false], ban: ['', ''] }, sky, mud: new Array(CELLS).fill(0) /* for every square */, nations: nations.map(N.known), players: [], spots: [], units: [], pieces: [], trench: [], fire: [-1, -1, -1, -1], strikes: [], storms: [], shots: [], id: 1, ver: 1, over: false, winner: -1 };     // fire: seconds a forest still burns, -1: standing, 0: gone. ver goes up whenever the way changes
    for (const s of [0, 1]) g.players.push({ gold: N.rules(g.nations[s]).gold, age: 0, met: [], aging: 0, cool: 0, rush: 0, rally: null, tally: { trained: 0, lost: 0, built: 0, earned: 0, wrecked: 0, stolen: 0, goals: 0 }, goal: { k: '', n: 0, m: 0, have: 0, from: 0, pay: 0, wait: FIRST, last: '', seed: (seed ^ (s ? 0x51ed270b : 0x2545f491)) | 0 }, paths: R(g, s).ages.map(() => -1) });
    MAP.forEach(([k, x, z], i) => { const hp = i < 2 ? R(g, i).spots.hq.hp : 0; g.spots.push({ k, x, z, o: i < 2 ? i : -1, hp, max: hp, q: [], t: 0, cap: 0, by: -1, cd: 0, hold: 0, lv: 0, fort: 0, job: '', work: 0, all: 0 }); });      // job: what builders are doing to it ('better' or 'fort'), work: seconds of work left, all: of how many
    for (const s of [0, 1]) { for (const k of R(g, s).start) spawn(g, s, k, s); for (let i = 0; i < R(g, s).crew; i++) spawn(g, s, 'builder', s); const all = g.units.filter(u => u.s === s), f = s ? -1 : 1; all.forEach((u, i) => { u.x = u.ax = g.spots[s].x + f * 22.5; u.z = u.az = f * (i * 2.4 - (all.length - 1) * 1.2); u.to = -1; u.c = at(u.x, u.z); u.slot = -1; u.ox = u.x - mid(u.c).x; u.oz = u.z - mid(u.c).z; }); }      // they wait in front of the headquarters
    return g;
  }
  // where my troops are trained: the finished barracks nearest to the headquarters. true where a country needs none
  const drill = (g, s) => { const r = R(g, s); if (!r.hall) return true; let best = null, d = 1e9; for (const p of g.pieces) if (p.s === s && r.pieces[p.k] && r.pieces[p.k].trains && !(p.t > 0)) { const e = dist(p, g.spots[s]); if (e < d) { d = e; best = p; } } return best; };
  const DOOR = [[0, 1], [1, 0], [0, -1], [-1, 0]];      // which way a piece looks for each quarter turn
  function outside(g, s, k, h) {      // free ground next to the barracks, at its door if it can be
    const w = ways(g), l = (body(g, { s, k }) > FOOT ? 2 : 0) + s, [fx, fz] = DOOR[h.r || 0]; for (const [a, b] of [[1, 0], [1, 1], [1, -1], [2, 0], [0, 1], [0, -1], [-1, 0], [-1, 1], [-1, -1]]) { const x = h.x + (fx * a - fz * b) * C, z = h.z + (fz * a + fx * b) * C; if (Math.abs(x) < W - 1 && Math.abs(z) < H - 1 && soft(w.cost[l][at(x, z)])) return [x, z]; } return null;
  }
  function spawn(g, s, k, i, hall) {
    const T = R(g, s).troops[k], p = g.spots[i], id = g.id++, o = SLOTS[(id >> 1) % SLOTS.length], f = s ? -1 : 1, hp = T.hp * age(g, s).power * M(g, s, 'troopHp');
    g.units.push({ id, s, k, x: p.x + o[0] * f, z: p.z + o[1] * f, hp, max: hp, cd: 0, to: i, c: 0, slot: 0, ox: 0, oz: 0, pace: 0, on: 0, job: 0, jobs: [], own: false, aim: 0, hold: false, run: false, then: [], trap: 0, shown: 0, rest: 0, ax: p.x, az: p.z, vx: 0, vz: 0 });      // job: what a builder works on (a piece, or minus the number of a spot), jobs: what it was told to do after that, own: it began this job by itself; rest: how long it has not got away from ax, az because others are in its way (see apart), vx and vz: how it moved last
    const q = g.players[s].rally, u = g.units[g.units.length - 1], out = hall && hall.c !== undefined && outside(g, s, k, hall); if (out) { u.x = u.ax = out[0] + ((id >> 1) % 3 - 1) * .5; u.z = u.az = out[1] + ((id >> 1) % 2) * .5; } if (q && !T.builds) { u.to = q.i === undefined ? -1 : q.i; u.c = q.i === undefined ? q.c : 0; u.slot = id >> 1; }      // new troops go to the meeting point
  }
  // the ground a troop takes, from its middle to its side
  const FOOT = .62, GAP = .06, TIRED = 12, body = (g, u) => { const q = R(g, u.s).troops[u.k].wide; return (q && q.length ? q[g.players[u.s].age] : q) || FOOT; };
  // where a unit is going: to a spot (`to`), or, if that is -1, to its place in a group round square `c`
  const goalOf = (g, u) => u.to >= 0 ? g.spots[u.to] : mid(u.c);
  const placeOf = (g, u) => { const p = goalOf(g, u), f = u.s ? -1 : 1, o = u.to >= 0 ? SLOTS[(u.id >> 1) % SLOTS.length] : SPREAD[u.slot % SPREAD.length]; if (u.to < 0 && u.slot < 0) return { x: Math.max(1 - W, Math.min(W - 1, p.x + u.ox)), z: Math.max(1 - H, Math.min(H - 1, p.z + u.oz)) }; const m = u.to < 0 ? f * Math.max(1, (body(g, u) * 2 + .3) / 1.7) : f; return { x: p.x + o[0] * m, z: p.z + o[1] * m }; };

  // ---------- finding the way ----------
  /* Worked out from the match whenever `ver` has changed, and never saved. For each side: cost is how hard a square is to cross
     (0: impossible, 2: open ground), and a field holds the cheapest way from every square to one spot, shared by all troops going there. */
  const OPEN = 2, TREES = 4 /* between trees: only for who is on foot */, caches = new WeakMap(), SIDE = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]];
  function ways(g) {
    let w = caches.get(g); if (w && w.ver === g.ver) return w;
    w = { g, ver: g.ver, at: new Map(g.pieces.map(p => [p.c, p])), ditch: new Uint8Array(CELLS), cost: [0, 1, 2, 3].map(() => new Uint8Array(CELLS)), fields: new Map() }; caches.set(g, w);
    for (const c of g.trench) w.ditch[c] = 1;
    for (const s of [0, 1, 2, 3]) for (let c = 0; c < CELLS; c++) { const f = WOOD[c] >= 0 ? g.fire[WOOD[c]] : 0; w.cost[s][c] = HOUSE[c] || (WATER[c] && !w.at.has(c)) || f > 0 || (f < 0 && s > 1) ? 0 : f < 0 ? TREES : w.ditch[c] ? 5 : OPEN; }      // 0 and 1: each side's troops on foot, 2 and 3: its riders and machines
    for (const p of g.pieces) if (p.k !== 'bridge') { const P = R(g, p.s).pieces[p.k]; for (const big of [0, 2]) { if (P.slow) { if (w.cost[1 - p.s + big][p.c] === OPEN) w.cost[1 - p.s + big][p.c] = 5; } else if (P.solid) { w.cost[1 - p.s + big][p.c] = 120; if (!P.gate) w.cost[p.s + big][p.c] = 100; } } }     // far round is better than through: only 60 squares of detour make breaking in worth it
    return w;
  }
  const lane = (w, u) => u.s + (body(w.g, u) > FOOT ? 2 : 0);      // which of the four it is
  /* who stands between the trees is not seen, unless it shot just now or somebody is close. The same goes for troops that always hide */
  const inTrees = (g, u) => { const f = WOOD[at(u.x, u.z)]; return f >= 0 && g.fire[f] < 0 && body(g, u) <= FOOT && !R(g, u.s).troops[u.k].flies; }, hidden = (g, u) => !(u.shown > 0) && (!!R(g, u.s).troops[u.k].hides || inTrees(g, u));
  function field(g, u) {
    const w = ways(g), s = lane(w, u), key = (u.to >= 0 ? u.to : 100 + u.c) * 4 + s; if (w.fields.has(key)) return w.fields.get(key);
    const f = new Int32Array(CELLS).fill(1e9), cost = w.cost[s], p = goalOf(g, u), near = u.to >= 0 ? 6.5 : .1, lists = [[]]; w.fields.set(key, f);
    for (let c = 0; c < CELLS; c++) if (cost[c] && dist(mid(c), p) < near) { f[c] = 0; lists[0].push(c); }
    for (let d = 0; d < lists.length; d++) for (const c of lists[d] || []) {
      if (f[c] !== d) continue; const x = c % COLS, z = Math.floor(c / COLS);
      for (const [dx, dz, len] of SIDE) {
        const a = x + dx, b = z + dz, n = a + b * COLS; if (a < 0 || b < 0 || a >= COLS || b >= ROWS || !cost[n]) continue;
        if (len === 7 && !(soft(cost[x + b * COLS]) && soft(cost[a + z * COLS]))) continue;      // no squeezing past corners
        const v = d + len * cost[c]; if (v < f[n]) { f[n] = v; (lists[v] = lists[v] || []).push(n); }
      }
    }
    return f;
  }
  const soft = v => v === OPEN || v === 5 || v === TREES;
  function clear(w, s, a, x, z) {                     // open ground all along a straight line?
    const dx = x - a.x, dz = z - a.z, n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / .8), own = at(a.x, a.z);
    for (let i = 1; i <= n; i++) { const c = at(a.x + dx * i / n, a.z + dz * i / n); if (c !== own && w.cost[s][c] !== OPEN && !HOUSE[c]) return false; }
    return true;
  }
  const open = (w, s, c) => HOUSE[c] || (w.cost[s][c] > 0 && w.cost[s][c] < 120);
  // two walls that touch only at their corners are closed: nobody slips through between them
  const slips = (w, s, x0, z0, x1, z1) => { const a = at(x0, z0), b = at(x1, z1), x = b % COLS - a % COLS, z = Math.floor(b / COLS) - Math.floor(a / COLS); return x !== 0 && z !== 0 && !open(w, s, a + x) && !open(w, s, a + z * COLS); };
  function shift(w, u, dx, dz) {                      // move, or slide along what is in the way
    const l = lane(w, u), free = (x, z) => open(w, l, at(x, z)) && !slips(w, l, u.x, u.z, x, z) && x > -W && x < W && z > -H && z < H, stuck = !open(w, l, at(u.x, u.z));
    if (stuck || free(u.x + dx, u.z + dz)) { u.x += dx; u.z += dz; } else if (free(u.x + dx, u.z)) u.x += dx; else if (free(u.x, u.z + dz)) u.z += dz;
    u.x = Math.max(.01 - W, Math.min(W - .01, u.x)); u.z = Math.max(.01 - H, Math.min(H - .01, u.z));
  }
  // where to walk next: { x, z }, or { wall } if the enemy's piece has to go first
  function steer(g, w, u) {
    const f = field(g, u), l = lane(w, u), cost = w.cost[l]; let c = at(u.x, u.z), out = null;
    for (let i = 0; i < 8 && f[c] > 0; i++) {
      const x = c % COLS, z = Math.floor(c / COLS); let best = 2e9, n = -1;
      for (const [dx, dz, len] of SIDE) {
        const a = x + dx, b = z + dz, q = a + b * COLS; if (a < 0 || b < 0 || a >= COLS || b >= ROWS || !cost[q] || f[q] >= 1e9) continue;
        if (len === 7 && !(soft(cost[x + b * COLS]) && soft(cost[a + z * COLS]))) continue;
        const v = f[q] + len * cost[q]; if (v < best) { best = v; n = q; }
      }
      if (n < 0) break; const p = mid(n); if (cost[n] === 120) return out || { wall: w.at.get(n) };
      if (out && !clear(w, l, u, p.x, p.z)) break; out = p; c = n; if (cost[n] !== OPEN) break;
    }
    return out;
  }

  /* the way a troop will walk from where it is, for drawing: [[x, z], ...]. After the first leg come those it was told to do next. Changes nothing in the match */
  function route(g, u) {
    const w = ways(g), legs = [], fly = R(g, u.s).troops[u.k].flies; let from = u; for (const o of [null, ...u.then.slice(0, 5)]) {
      const q = o ? { id: u.id, s: u.s, k: u.k, x: from.x, z: from.z, aim: o.id || 0, to: Number.isInteger(o.i) ? o.i : -1, c: o.c || 0, slot: o.slot, ox: o.ox || 0, oz: o.oz || 0 } : Object.assign({}, u), prey = q.aim && (g.units.find(a => a.id === q.aim) || g.pieces.find(a => a.id === q.aim)); if (prey) { q.to = -1; q.c = at(prey.x, prey.z); } const end = prey || (q.to >= 0 ? g.spots[q.to] : placeOf(g, q)), pts = [[q.x, q.z]], l = lane(w, u);
      if (!fly && !clear(w, l, q, end.x, end.z)) { const f = field(g, q), cost = w.cost[l]; let c = at(q.x, q.z), mark = { x: q.x, z: q.z }, last = null; for (let i = 0; i < 400 && f[c] > 0; i++) {
        const x = c % COLS, z = Math.floor(c / COLS); let best = 2e9, n = -1; for (const [dx, dz, len] of SIDE) { const a = x + dx, b = z + dz, e = a + b * COLS; if (a < 0 || b < 0 || a >= COLS || b >= ROWS || !cost[e] || f[e] >= 1e9 || (len === 7 && !(soft(cost[x + b * COLS]) && soft(cost[a + z * COLS])))) continue; const v = f[e] + len * cost[e]; if (v < best) { best = v; n = e; } }
        if (n < 0) break; const p = mid(n); if (last && !clear(w, l, mark, p.x, p.z)) { pts.push([last.x, last.z]); mark = last; if (clear(w, l, mark, end.x, end.z)) break; } last = p; c = n; } }
      pts.push([end.x, end.z]); legs.push({ pts, foe: !!prey || (q.to >= 0 && g.spots[q.to].o === 1 - u.s), spot: q.to, end }); from = end;
    }
    return legs;
  }

  // ---------- moves ----------
  /* { t: 'attack', u: [ids], id: an enemy troop or piece },
     { t: 'move', u: [ids], i: spot } or { t: 'move', u: [ids], c: square } (run: true: without stopping to fight),
     both with q: true: after what they are doing now, { t: 'stance', u: [ids], hold: true or false }, { t: 'up', c: square of a piece },
     { t: 'better', i: spot } and { t: 'fort', i: spot }: builders improve or fortify it, { t: 'work', c: square } or { t: 'work', i: spot }: they help there, or repair it
     (up, better, fort, work, remove and build need u: [ids of builders]; they drop what they are doing for it, but what is built comes after it, and with q: true everything does),
     { t: 'train', i: spot, k: troop } or, wherever the queue is shortest, { t: 'train', k: troop }, { t: 'cancel', i: spot, n: place in the queue },
     { t: 'rally', i: spot } or { t: 'rally', c: square }: where new troops go, { t: 'rally' }: they stay where they were trained,
     { t: 'send', i: spot, n: how many (0: all) }, { t: 'age' }, { t: 'pick', n: which upgrade }, { t: 'power', i: spot } or { t: 'power', c: square },
     { t: 'ban', k: a troop of the other side, 'power' or '' } before the match,
     { t: 'build', k: piece, c: square, r: quarter turns to the left, 0 to 3 }, { t: 'turn', c, r }, { t: 'remove', c: builders take it down and half the gold comes back; once more: they leave it }, { t: 'bridge', c }, { t: 'trench', c }, { t: 'burn', c: any square of the forest }
     why() says why a move is not possible right now, or '' if it is. Moves from the other player come through here too. */
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const baseOf = (g, s) => ({ x: g.spots[s].x + (s ? 1 : -1) * R(g, s).back, z: 0, r: R(g, s).base }), inBase = (g, s, p) => { const b = baseOf(g, s); return dist(b, p) < b.r; };      // nobody but its owner builds in a base, whoever holds the spots next to it
  const onLand = (g, s, p) => { const r = R(g, s); return inBase(g, s, p) || (!inBase(g, 1 - s, p) && g.spots.some((q, i) => i > 1 && q.o === s && dist(q, p) < r.land)); };
  // where a troop is trained if the player doesn't say: the shortest queue, and of those the nearest to the meeting point
  function where(g, s, k) {
    if (R(g, s).troops[k] && R(g, s).troops[k].builds) return s;      // builders come from the headquarters
    const q = g.players[s].rally, to = q ? q.i === undefined ? mid(q.c) : g.spots[q.i] : g.spots[s]; let best = -1, len = 5, far = 0;
    g.spots.forEach((p, i) => { if (p.o !== s || (p.k !== 'hq' && p.k !== 'barracks')) return; const d = dist(p, to); if (p.q.length < len || (best >= 0 && p.q.length === len && d < far)) { best = i; len = p.q.length; far = d; } }); return best;
  }
  const full = (g, s, c) => c && c.t === 'train' && c.i === undefined ? { t: 'train', k: c.k, i: where(g, s, String(c.k)) } : c;
  const hands = (g, s, c) => Array.isArray(c.u) && c.u.length <= 400 ? g.units.filter(u => u.s === s && R(g, s).troops[u.k].builds && c.u.includes(u.id)) : [], BUILD = new Set(['build', 'up', 'better', 'fort', 'work', 'remove']), NOBODY = 'Pick builders first';
  // may this be put where that wall of mine stands? Gates, guns and better walls take the place of a wall
  const fits = (r, q, k) => q && q.k !== 'bridge' && q.k !== k && wallish(r.pieces[q.k]) && !r.pieces[q.k].gate && (r.pieces[k].gate || (r.pieces[k].solid && r.pieces[k].dmg > 0) || (wallish(r.pieces[k]) && r.pieces[k].hp > r.pieces[q.k].hp));
  const powerless = (g, s) => { const r = R(g, s), me = g.players[s]; return !r.power ? 'No power' : banned(g, s, 'power') ? 'Banned for this match' : me.age < r.power.age ? 'Needs ' + r.ages[r.power.age].name : me.cool > 0 ? 'Ready in ' + Math.ceil(me.cool) + 's' : ''; };
  function why(g, s, c) {
    if (g.over || !c || typeof c !== 'object') return 'The match is over'; if (c.t === 'ban') return !(g.draft.t > 0) ? 'The match has started' : g.draft.done[s] ? 'You have chosen already' : c.k === '' || bans(g, s).includes(c.k) ? '' : 'That can\'t be banned'; if (g.draft.t > 0) return 'The match has not started yet'; c = full(g, s, c); if (c.i === -1 && c.t === 'train') return 'Every queue is full';
    const r = R(g, s), me = g.players[s], p = g.spots[c.i], poor = n => me.gold < n ? 'Not enough gold' : '';
    if (c.t === 'age') { const i = me.age + 1; return !r.ages[i] ? 'Last age reached' : me.aging ? 'Already advancing' : lacking(g, s) ? `First ${lacking(g, s)} more of the steps in the top left` : poor(price.age(g, s, i)); }
    if (c.t === 'pick') { const i = picking(g, s); return !i ? 'Nothing to pick' : Number.isInteger(c.n) && r.paths[i][c.n] ? '' : 'No such upgrade'; }
    if (c.t === 'rally' && c.i === undefined && c.c === undefined) return '';
    if (c.t === 'move' || c.t === 'stance' || c.t === 'attack' || c.t === 'rally') {
      if (c.t !== 'rally' && (!Array.isArray(c.u) || !c.u.length || c.u.length > 400 || !c.u.every(Number.isInteger))) return 'No troops selected';
      if (c.t === 'attack') return Number.isInteger(c.id) && (g.units.some(q => q.id === c.id && q.s !== s) || g.pieces.some(q => q.id === c.id && q.s !== s)) ? '' : 'It is gone already';
      if (c.t === 'stance') return typeof c.hold === 'boolean' ? '' : 'Hold or not?';
      return c.i !== undefined ? Number.isInteger(c.i) && p ? '' : 'No such spot' : Number.isInteger(c.c) && c.c >= 0 && c.c < CELLS && !HOUSE[c.c] && !(WATER[c.c] && !ways(g).at.has(c.c)) && !(WOOD[c.c] >= 0 && g.fire[WOOD[c.c]] > 0) ? WOOD[c.c] >= 0 && g.fire[WOOD[c.c]] < 0 && !(c.t === 'move' && g.units.some(u => u.s === s && c.u.includes(u.id) && body(g, u) <= FOOT)) ? 'Only soldiers on foot fit between the trees' : '' : 'They can\'t stand there';
    }
    if (c.t === 'work' && c.c === undefined) return !Number.isInteger(c.i) || !p || p.o !== s || !p.job ? 'Nothing to do there' : hands(g, s, c).length ? '' : NOBODY;
    if (c.t === 'build' || c.t === 'remove' || c.t === 'turn' || c.t === 'work' || c.t === 'up' || c.t === 'bridge' || c.t === 'trench' || c.t === 'burn') {
      if (!Number.isInteger(c.c) || c.c < 0 || c.c >= CELLS) return 'Off the map'; const q = mid(c.c), w = ways(g), there = w.at.get(c.c);
      if (c.t === 'remove') return !there || there.s !== s ? 'Nothing of yours here' : there.t > 0 || there.out > 0 || there.k === 'bridge' || hands(g, s, c).length ? '' : NOBODY;
      if (c.t === 'turn') return !there || there.s !== s || there.k === 'bridge' ? 'Nothing of yours here' : Number.isInteger(c.r) && c.r >= 0 && c.r < 4 ? '' : 'Which way?';
      if (c.t === 'work') return !there || there.s !== s || there.k === 'bridge' || !needs(there, s) ? 'Nothing to do there' : hands(g, s, c).length ? '' : NOBODY;
      if (c.t === 'up') return !there || there.s !== s || there.k === 'bridge' ? 'Nothing of yours here' : there.out > 0 ? 'It is being taken down' : there.t > 0 || there.up > 0 ? 'Builders are on it already' : !r.levels[there.lv + 1] ? 'Highest level' : !hands(g, s, c).length ? NOBODY : poor(price.up(g, s, there));
      if (c.t === 'build') {
        if (!has(r.pieces, c.k)) return 'No such piece'; if (c.r !== undefined && !(Number.isInteger(c.r) && c.r >= 0 && c.r < 4)) return 'Which way?'; const swap = there && there.s === s && !(there.out > 0) && fits(r, there, c.k); if (me.age < r.pieces[c.k].age) return 'Needs ' + r.ages[r.pieces[c.k].age].name; if (!opened(g, s, c.k)) return 'Needs an upgrade you didn\'t pick'; if (inBase(g, 1 - s, q)) return 'Only the other player can build in their base'; if (r.pieces[c.k].base && !inBase(g, s, q)) return 'Only in your own base'; if (!onLand(g, s, q)) return 'Not your land';
        if (r.pieces[c.k].limit && owned(g, s, c.k) >= r.pieces[c.k].limit) return 'You can have only ' + r.pieces[c.k].limit + ' of these';
        if (there ? !swap : HOUSE[c.c] || WATER[c.c] || w.ditch[c.c] || (WOOD[c.c] >= 0 && g.fire[WOOD[c.c]] !== 0)) return 'Something is in the way';
        if (!swap && g.pieces.filter(a => a.s === s && a.k !== 'bridge').length >= r.most) return 'You have ' + r.most + ' pieces already';
        return g.units.some(u => u.s !== s && dist(u, q) < 3) ? 'Enemy troops are too close' : !hands(g, s, c).length ? NOBODY : poor(price.piece(g, s, c.k));
      }
      if (inBase(g, 1 - s, q)) return 'Only the other player can build in their base';
      if (g.spots.some(a => a.o === 1 - s && dist(a, q) < 12.5)) return 'Too close to an enemy spot';
      if (c.t === 'bridge') return !WATER[c.c] ? 'Only on a stream' : there ? 'There is a bridge' : poor(price.tool(g, s, 'bridge'));
      if (c.t === 'burn') return WOOD[c.c] < 0 || g.fire[WOOD[c.c]] === 0 ? 'Only on a forest' : g.fire[WOOD[c.c]] > 0 ? 'Already burning' : poor(price.tool(g, s, 'burn'));
      return there || HOUSE[c.c] || WATER[c.c] || w.ditch[c.c] || (WOOD[c.c] >= 0 && g.fire[WOOD[c.c]] !== 0) ? 'Something is in the way' : poor(price.tool(g, s, 'trench'));
    }
    if (c.t === 'better' || c.t === 'fort') {
      if (!Number.isInteger(c.i) || !p || c.i < 2) return 'No such spot'; if (p.o !== s) return 'Not your spot'; if (p.job) return 'Builders are on it already';
      return c.t === 'better' ? !r.spots[p.k].up ? 'Nothing to make better here' : !r.spots[p.k].up[p.lv] ? 'Highest level' : hands(g, s, c).length ? poor(price.better(g, s, p)) : NOBODY : !r.fort[p.fort] ? 'Highest level' : hands(g, s, c).length ? poor(price.fort(g, s, p)) : NOBODY;
    }
    if (c.t === 'power' && r.power && r.power.kind === 'rush') return powerless(g, s);
    if (c.t === 'power' && c.i === undefined ? !Number.isInteger(c.c) || c.c < 0 || c.c >= CELLS : !Number.isInteger(c.i) || !p) return 'No such spot';
    if (c.t === 'send') return Number.isInteger(c.n) && c.n >= 0 ? '' : 'How many?';
    if (c.t === 'power') return powerless(g, s) || (r.power.kind === 'call' && inBase(g, 1 - s, p || mid(c.c)) ? 'Not in the enemy base' : r.power.kind === 'call' && !p && !open(ways(g), s, c.c) ? 'They can\'t stand there' : '');
    if (c.t === 'cancel') return p.o === s && Number.isInteger(c.n) && c.n >= 0 && c.n < p.q.length ? '' : 'Nothing to cancel';
    if (c.t !== 'train') return 'Unknown move';
    if (!p || p.o !== s) return 'Not your spot'; if (!has(r.troops, c.k) || r.troops[c.k].free || (p.k !== 'hq' && (p.k !== 'barracks' || r.troops[c.k].builds))) return 'Can\'t train that here';
    const T = r.troops[c.k];
    return banned(g, s, c.k) ? 'Banned for this match' : me.age < T.age ? 'Needs ' + r.ages[T.age].name : !opened(g, s, c.k) ? 'Needs an upgrade you didn\'t pick' : !T.builds && !drill(g, s) ? `First build: ${r.pieces[r.hall].name}` : T.limit && g.units.filter(u => u.s === s && u.k === c.k).length + g.spots.reduce((n, q) => n + (q.o === s ? q.q.filter(k => k === c.k).length : 0), 0) >= T.limit ? 'You can have only ' + T.limit : held(g, s, 'forge') < (T.forges || 0) ? 'Hold ' + T.forges + ' forges' : p.q.length >= 5 ? 'Queue is full' : !T.builds && count(g, s) >= room(g, s) ? 'Army is full' : poor(price.troop(g, s, c.k));
  }
  function put(g, s, k, c, hp, t, turn = 0) { g.pieces.push(Object.assign({ id: g.id++, s, k, c, r: turn, out: 0 /* seconds of work left until it is taken down */, hp: t > 0 ? hp * .15 : hp, max: hp, t, all: t, up: 0, b: g.n, lv: 0, cd: 0, used: 0 }, mid(c))); g.ver++; }
  const wallish = P => P.solid && !P.dmg && !P.heal && !P.base;
  const worth = (g, s, q) => { let n = price.piece(g, s, q.k, R(g, s).pieces[q.k].more ? Math.max(0, owned(g, s, q.k) - 1) : 0); for (let i = 0; i < q.lv; i++) n += price.up(g, s, { k: q.k, lv: i }); return n; };     // what a piece has cost so far
  function begin(u, o) { u.rest = 0; u.run = !!o.run; if (o.id) { u.aim = o.id; return; } u.aim = 0; u.job = 0; u.jobs = []; u.to = Number.isInteger(o.i) ? o.i : -1; u.c = u.to < 0 ? o.c : 0; u.slot = o.slot; u.ox = o.ox || 0; u.oz = o.oz || 0; u.pace = o.pace || 0; }      // what a troop does now
  /* builders get a job: at once, or (later) after the others they have */
  function assign(g, s, c, id, later) {
    for (const u of hands(g, s, c)) {
      u.then = []; u.aim = 0; u.rest = 0; u.run = false; u.pace = 0; if (u.own) { u.job = 0; u.own = false; } u.jobs = u.jobs.filter(j => j !== id); if (u.job === id) continue;
      if (later) { if (u.jobs.length < 200) u.jobs.push(id); } else { if (u.job) u.jobs.unshift(u.job); u.job = id; } if (!u.job) { u.to = -1; u.slot = -2; u.ox = u.oz = 0; u.c = at(u.x, u.z); }
    }
  }
  const nearly = (g, u) => dist(u, goalOf(g, u)) < (u.to < 0 ? 8 : 14) || dist(u, placeOf(g, u)) < 7;      // near enough to settle for when its place is taken
  const there = (g, u) => !u.aim && (u.to >= 0 ? g.spots[u.to].o === u.s && dist(u, g.spots[u.to]) < NEAR : (dist(u, mid(u.c)) < 6 || dist(u, placeOf(g, u)) < 2)) || (!u.aim && u.rest >= TIRED && (u.to < 0 || g.spots[u.to].o === u.s) && nearly(g, u));      // done with it?
  /* An army that is sent somewhere walks at one speed and arrives in ranks: swords and spears in front, then guns and bows, then healers and siege troops.
     Siege troops are slower and simply follow. Returns what each troop has to do. */
  const rank = T => T.breaks && T.range > 6 ? 3 : T.heals ? 2 : T.range <= 5 ? 0 : 1;
  function ranks(g, s, list, c) {
    const r = R(g, s), T = u => r.troops[u.k], n = list.length, out = new Map(); let pace = 0, x = 0, z = 0; for (const u of list) { x += u.x / n; z += u.z / n; if (!T(u).heavy && (!pace || T(u).speed < pace)) pace = T(u).speed; }
    if (n < 2 || c.run === true) { list.forEach((u, i) => out.set(u, { i: c.i, c: c.c, run: c.run === true, slot: i })); return out; }
    if (c.i !== undefined) { list.forEach((u, i) => out.set(u, { i: c.i, run: false, slot: i, pace })); return out; }
    const p = mid(c.c); let fx = p.x - x, fz = p.z - z; const l = Math.sqrt(fx * fx + fz * fz); if (l > 3) { fx /= l; fz /= l; } else { fx = s ? -1 : 1; fz = 0; }
    const order = list.map(u => [rank(T(u)), (u.x - x) * -fz + (u.z - z) * fx, u]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].id - b[2].id), wide = Math.max(3, Math.ceil(Math.sqrt(n * 2.2))), rows = [];
    for (const q of order) { const last = rows[rows.length - 1]; if (!last || last.length >= wide || (last[0][0] !== q[0] && last.length > wide / 2)) rows.push([q]); else last.push(q); }
    // shoulder to shoulder, with room for horses and machines
    const big = q => body(g, q[2]), deep = rows.map(row => Math.max(...row.map(big))); let back = 0; const at2 = deep.map((d, j) => back += j ? deep[j - 1] + d + .76 : 0);
    rows.forEach((row, j) => { row.sort((a, b) => a[1] - b[1] || a[2].id - b[2].id); let side = 0; const along = row.map((q, i) => side += i ? big(row[i - 1]) + big(q) + .5 : 0); row.forEach((q, i) => { const a = along[i] - side / 2, b = back / 2 - at2[j]; out.set(q[2], { c: c.c, run: false, slot: -1, pace, ox: -fz * a + fx * b, oz: fx * a + fz * b }); }); }); return out;
  }
  function command(g, s, c) {
    if (why(g, s, c)) return false; if (c.t === 'ban') { g.draft.ban[s] = c.k; g.draft.done[s] = true; return true; } c = full(g, s, c);
    const r = R(g, s), me = g.players[s], p = g.spots[c.i];
    if (c.t === 'age') { me.gold -= price.age(g, s, me.age + 1); me.aging = r.ages[me.age + 1].time * M(g, s, 'ageTime'); }
    else if (c.t === 'pick') {
      const i = picking(g, s), up = r.paths[i][c.n].mult.wallHp || 1; me.paths[i] = c.n;
      for (const q of g.pieces) if (q.s === s && q.k !== 'bridge' && wallish(r.pieces[q.k])) { q.hp *= up; q.max *= up; }
    }
    else if (c.t === 'rally') me.rally = c.i !== undefined ? { i: c.i } : c.c !== undefined ? { c: c.c } : null;
    else if (c.t === 'cancel') { me.gold += price.troop(g, s, p.q[c.n]); p.q.splice(c.n, 1); me.tally.trained--; if (!c.n) p.t = 0; }
    else if (c.t === 'train') { me.gold -= price.troop(g, s, c.k); p.q.push(c.k); me.tally.trained++; }
    else if (c.t === 'build') { const P = r.pieces[c.k], q = ways(g).at.get(c.c), had = q ? worth(g, s, q) * (q.t > 0 ? 1 : q.hp / q.max / 2) : 0; me.tally.built++; me.gold += had - price.piece(g, s, c.k); if (q) g.pieces = g.pieces.filter(a => a !== q); put(g, s, c.k, c.c, P.hp * age(g, s).power * M(g, s, 'buildHp') * (wallish(P) ? M(g, s, 'wallHp') : 1), workOf(g, s, P.cost), c.r || 0); assign(g, s, c, g.pieces[g.pieces.length - 1].id, true); }
    else if (c.t === 'turn') ways(g).at.get(c.c).r = c.r;
    else if (c.t === 'work') assign(g, s, c, c.c === undefined ? -c.i : ways(g).at.get(c.c).id, c.q === true);
    else if (c.t === 'better') { me.gold -= price.better(g, s, p); p.job = 'better'; p.work = p.all = r.spots[p.k].up[p.lv].work; assign(g, s, c, -c.i, c.q === true); }
    else if (c.t === 'fort') { me.gold -= price.fort(g, s, p); p.job = 'fort'; p.work = p.all = r.fort[p.fort].work; assign(g, s, c, -c.i, c.q === true); }
    else if (c.t === 'remove') {
      const q = ways(g).at.get(c.c); if (q.out > 0) q.out = 0; else if (q.t > 0 || q.k === 'bridge') { me.gold += q.t > 0 ? worth(g, s, q) : price.tool(g, s, 'bridge') / 2 * q.hp / q.max; g.pieces = g.pieces.filter(a => a !== q); g.ver++; }
      else { if (q.up > 0) { me.gold += price.up(g, s, q); q.up = 0; } q.out = q.all = Math.max(1, workOf(g, s, r.pieces[q.k].cost) * .25); assign(g, s, c, q.id, c.q === true); }
    }
    else if (c.t === 'up') { const q = ways(g).at.get(c.c), n = price.up(g, s, q); me.gold -= n; q.up = q.all = workOf(g, s, n * .7); assign(g, s, c, q.id, c.q === true); }
    else if (c.t === 'move' || c.t === 'attack') {
      const ids = new Set(c.u), list = g.units.filter(u => u.s === s && ids.has(u.id) && !(c.t === 'attack' && r.troops[u.k].builds)), plan = c.t === 'attack' ? null : ranks(g, s, list, c); for (const u of list) {
        const o = plan ? plan.get(u) : { id: c.id };
        if (c.q === true) { if (u.then.length < 8) u.then.push(o); } else { u.then = []; begin(u, o); }
      }
    }
    else if (c.t === 'stance') { for (const u of g.units) if (u.s === s && c.u.includes(u.id)) u.hold = c.hold; }
    else if (c.t === 'bridge') { me.gold -= price.tool(g, s, 'bridge'); put(g, s, 'bridge', c.c, r.tools.bridge.hp, 0); }
    else if (c.t === 'trench') { me.gold -= price.tool(g, s, 'trench'); g.trench.push(c.c); g.ver++; }
    else if (c.t === 'burn') { me.gold -= price.tool(g, s, 'burn'); g.fire[WOOD[c.c]] = r.tools.burn.time; }
    else if (c.t === 'power') { me.cool = r.power.cool * M(g, s, 'powerCool'); const P = r.power, a = p || (P.kind === 'rush' ? g.spots[s] : mid(c.c));
      if (P.kind === 'strike') g.strikes.push({ s, x: a.x, z: a.z, t: P.delay }); else if (P.kind === 'rush') me.rush = P.time; else if (P.kind === 'storm') g.storms.push({ s, x: a.x, z: a.z, t: P.time });
      else for (let i = 0; i < P.count; i++) { spawn(g, s, P.troop, s); const u = g.units[g.units.length - 1], o = SPREAD[i]; u.to = -1; u.c = at(a.x, a.z); u.slot = i; u.x = a.x + o[0] * (s ? -1 : 1); u.z = a.z + o[1] * (s ? -1 : 1); if (p) u.to = c.i; }
    }
    else if (c.t === 'send') { const mine = g.units.filter(u => u.s === s && !r.troops[u.k].builds && (u.to !== c.i || u.aim)).map(u => [dist(u, p), u]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id); const go = (c.n ? mine.slice(0, c.n) : mine).map(q => q[1]), plan = ranks(g, s, go, { i: c.i }); for (const u of go) { u.then = []; begin(u, plan.get(u)); } }
    return true;
  }

  // ---------- one step ----------
  const hitHq = (g, p, n) => { p.hp = Math.max(0, p.hp - n * (R(g, p.o).spots.hq.armor || 1)); };
  function step(g) {
    g.shots = []; if (g.over) return; g.n++; if (g.draft.t > 0) { g.draft.t = g.draft.done[0] && g.draft.done[1] ? 0 : Math.max(0, g.draft.t - DT); g.from = g.n; return; }
    weather(g); if (g.n % 20 === 0) { goals(g); climb(g); }
    for (const s of [0, 1]) {
      const me = g.players[s]; const won = income(g, s) * DT; me.gold += won; me.tally.earned += won; me.cool = Math.max(0, me.cool - DT); me.rush = Math.max(0, me.rush - DT);
      if (me.aging > 0) { me.aging -= DT; if (me.aging <= 0) { me.aging = 0; me.age++; me.met = []; for (const k of R(g, s).ages[me.age].gift || []) spawn(g, s, k, s); } }
    }
    if (g.fire.some(t => t > 0)) for (const u of g.units) { const f = WOOD[at(u.x, u.z)]; if (f >= 0 && g.fire[f] > 0 && !R(g, u.s).troops[u.k].flies) u.hp -= u.max * .18 * DT; }      // whoever hides there has to get out
    g.fire.forEach((t, i) => { if (t > 0) { g.fire[i] = Math.max(0, t - DT); if (!g.fire[i]) g.ver++; } });
    for (const a of g.strikes) {
      a.t -= DT; if (a.t > 0) continue; const P = R(g, a.s).power;
      for (const u of g.units) if (u.s !== a.s && dist(u, a) < P.radius) u.hp -= P.dmg;
      for (const p of g.pieces) if (p.s !== a.s && dist(p, a) < P.radius) p.hp -= P.spotDmg;
      if (dist(g.spots[1 - a.s], a) < P.radius) hitHq(g, g.spots[1 - a.s], P.spotDmg);
      g.shots.push({ boom: P.radius, x: a.x, z: a.z });
    }
    g.strikes = g.strikes.filter(a => a.t > 0);
    for (const a of g.storms) { a.t -= DT; const P = R(g, a.s).power; for (const u of g.units) if (u.s !== a.s && dist(u, a) < P.radius) u.hp -= P.dmg * DT; } g.storms = g.storms.filter(a => a.t > 0);
    const w = ways(g); const side = [0, 1].map(s => { const r = R(g, s), o = R(g, 1 - s), rush = g.players[s].rush > 0 ? r.power : null, seen = g.units.filter(u => u.s !== s && !hidden(g, u)), mates = g.units.filter(u => u.s === s); return { force: might(g, s) * M(g, s, 'troopDmg') * (rush ? rush.dmg : 1), speed: M(g, s, 'troopSpeed') * (rush ? rush.speed : 1), storms: g.storms.filter(a => a.s !== s), storm: o.power,
      auras: [...mates.filter(u => r.troops[u.k].aura).map(u => ({ x: u.x, z: u.z, a: r.troops[u.k].aura })), ...g.pieces.filter(p => p.s === s && p.t <= 0 && p.k !== 'bridge' && r.pieces[p.k].aura).map(p => ({ x: p.x, z: p.z, a: r.pieces[p.k].aura }))], gun: age(g, s).power * M(g, s, 'turretDmg'), heal: M(g, s, 'heal'), mates, foes: seen, marks: g.pieces.filter(p => p.s !== s && !(p.k !== 'bridge' && R(g, p.s).pieces[p.k].hides)), find: new Map([...seen, ...g.pieces].filter(q => q.s !== s && q.hp > 0).map(q => [q.id, q])), guns: g.pieces.filter(p => p.s !== s && p.k !== 'bridge' && R(g, p.s).pieces[p.k].range && R(g, p.s).pieces[p.k].dmg), r, them: { r: o } }; });
    w.want = new Set(); w.wide = new Map(g.units.map(u => [u.id, body(g, u)])); w.high = new Set(g.units.filter(u => R(g, u.s).troops[u.k].flies).map(u => u.id)); const was = new Map(g.units.map(u => [u.id, [u.x, u.z, R(g, u.s).troops[u.k].speed * DT]]));
    for (let i = 0, n = g.units.length; i < n; i++) { const u = g.units[g.n % 2 ? i : n - 1 - i]; act(g, w, u, side[u.s]); }   // take turns at going first, or one side wins more
    apart(g, w, was); for (const u of g.units) { const q = R(g, u.s).troops[u.k].heals; if (q && u.hp > 0) for (const e of side[u.s].mates) if (e.hp > 0 && e.hp < e.max && e !== u && dist(e, u) < q.range) e.hp = Math.min(e.max, e.hp + q.hp * DT * side[u.s].heal); }
    for (const p of g.pieces) if (p.k !== 'bridge') work(g, p, side[p.s]);
    g.spots.forEach((p, i) => hold(g, p, i, side));
    for (const u of g.units) if (u.hp <= 0) { const o = 1 - u.s, won = R(g, o).loot * (R(g, u.s).troops[u.k].cost || 0) * (age(g, u.s).dear || 1) * M(g, o, 'loot'); g.players[u.s].tally.lost++; g.players[o].gold += won; g.players[o].tally.earned += won; } g.units = g.units.filter(u => u.hp > 0);
    if (g.pieces.some(p => p.hp <= 0)) { for (const p of g.pieces) if (p.hp <= 0 && p.k !== 'bridge' && !(p.out < 0) && !(p.used > 0)) g.players[1 - p.s].tally.wrecked++; g.pieces = g.pieces.filter(p => p.hp > 0); g.ver++; }
    // no time limit: a match goes on until a headquarters falls
    const a = g.spots[0], b = g.spots[1]; if (a.hp <= 0 || b.hp <= 0) { g.over = true; g.winner = a.hp > 0 ? 0 : b.hp > 0 ? 1 : -1; }
  }
  // these run many times a step, so they work the distance out in place
  // troops that fly go straight; nothing on the ground stops them
  const nearest = (u, list, far) => { let out = null, best = far * far; const x = u.x, z = u.z; for (const e of list) { if (e.hp <= 0) continue; const a = e.x - x, b = e.z - z, d = a * a + b * b; if (d < best) { best = d; out = e; } } return out; };
  /* Who to shoot at: somebody close, better still one it is good against or that is nearly down, and it stays with the one it started on.
     Those that can't be reached without walking come after those that can. Builders are left for last. */
  function prefer(u, T, list, far, g, side) {
    let out = null, best = 1e9; const x = u.x, z = u.z, near = T.range * T.range, lim = far * far;
    for (const e of list) { if (e.hp <= 0) continue; const a = e.x - x, b = e.z - z, d = a * a + b * b; if (d >= lim) continue; const E = side.r.troops[e.k], good = T.strong && T.strong[E.as || e.k] || 1, v = Math.sqrt(d) + (d > near ? 6 : 0) - (good > 1 ? Math.min(4, good * 1.6) : 0) + e.hp / e.max * 2 + (E.builds ? 7 : 0) - (e.id === u.on ? 2.5 : 0); if (v < best) { best = v; out = e; } }
    u.on = out ? out.id : 0; return out;
  }
  // ---------- builders: they do what they are told, one job after the other. By themselves they only help with what is right next to them ----------
  const CLOSE = 8, site = (g, u) => u.job > 0 ? g.pieces.find(p => p.id === u.job) : u.job < 0 ? g.spots[-u.job] : null, needs = (q, s) => q.q ? q.o === s && q.job ? 1 : 0 : q.s !== s || q.hp <= 0 ? 0 : q.t > 0 || q.up > 0 || q.out > 0 ? 1 : q.hp < q.max * .97 ? 2 : 0;
  function toil(g, u, me) {                           // true: it has work and is there
    let q = site(g, u); if (u.job && !(q && (needs(q, u.s) || (!q.q && q.s === u.s && q.hp > 0 && q.hp < q.max - .5)))) { q = null; u.job = 0; u.own = false; }
    if (!q) {
      if (!u.jobs.length && (!there(g, u) || (g.n + u.id) % 5)) return false;
      let best = 1e9; const on = {}; for (const e of me.mates) if (e.job && e !== u) on[e.job] = (on[e.job] || 0) + 1;
      const look = (e, id, far) => { const d = dist(u, e), v = d + (on[id] || 0) * 9 + (needs(e, u.s) === 2 ? 4 : 0); if (d < far && v < best) { best = v; q = e; u.job = id; } };
      if (u.jobs.length) { const all = new Map(g.pieces.map(p => [p.id, p])); u.jobs = u.jobs.filter(id => { const e = id > 0 ? all.get(id) : g.spots[-id]; if (!e || !needs(e, u.s)) return false; look(e, id, 1e9); return true; }); if (q) { const id = u.job; u.jobs = u.jobs.filter(j => j !== id); } u.own = false; }
      else { for (const e of g.pieces) if (e.k !== 'bridge' && needs(e, u.s)) look(e, e.id, CLOSE); g.spots.forEach((e, i) => { if (i > 1 && needs(e, u.s)) look(e, -i, CLOSE + 2); }); u.own = !!q; }
      if (!q) return false;
    }
    if (u.to !== -1 || u.slot !== -2 || u.goes !== u.job) { u.goes = u.job; u.to = -1; u.slot = -2; u.c = q.q ? at(q.x + (u.id % 3 - 1) * 2.4, q.z + (q.z > 0 ? -1 : 1) * 4.4) : q.c; u.ox = u.oz = 0; u.rest = 0; }
    if (dist(u, q) > (q.q ? 5.6 : 2.5)) return false;
    const T = me.r.troops[u.k], n = T.builds * DT; if (q.q) { q.work -= n; if (q.work <= 0) { if (q.job === 'fort') q.fort++; else q.lv++; q.job = ''; q.work = 0; } }
    else if (q.t > 0) { q.hp = Math.min(q.max, q.hp + q.max * .85 * Math.min(n, q.t) / q.all); q.t = Math.max(0, q.t - n); if (!q.t) q.b = g.n; }
    else if (q.out > 0) { q.out -= n; if (q.out <= 0) { const own = g.players[u.s]; own.gold += worth(g, u.s, q) / 2 * q.hp / q.max; q.hp = 0; } }
    else if (q.up > 0) { q.up -= n; if (q.up <= 0) { const L = me.r.levels, x = L[q.lv + 1].hp / L[q.lv].hp; q.up = 0; q.lv++; q.hp *= x; q.max *= x; } }
    else q.hp = Math.min(q.max, q.hp + me.r.mend * age(g, u.s).power * DT); return true;
  }
  function act(g, w, u, me) {
    if (u.aim && !me.find.has(u.aim)) { u.aim = 0; u.to = -1; u.c = at(u.x, u.z); u.slot = 0; }      // it is gone: wait here
    if (u.then.length && !u.job && !(u.jobs.length) && there(g, u)) begin(u, u.then.shift()); if (u.run && there(g, u)) u.run = false;
    if (u.pace && there(g, u)) u.pace = 0; const prey = u.aim ? me.find.get(u.aim) : null; if (prey) { u.to = -1; u.c = at(prey.x, prey.z); }
    const T = me.r.troops[u.k], l = lane(w, u), goal = prey || goalOf(g, u), hq = g.spots[1 - u.s], px = u.x, pz = u.z; u.cd = Math.max(0, u.cd - DT); if (u.hp <= 0) return;
    if (T.builds) { if (toil(g, u, me)) { u.cd = 1; return; } } const foe = T.builds ? null : prefer(u, T, me.foes, Math.max(T.range, 10), g, me.them), close = foe && dist(u, foe) <= T.range; let fast = 1, hard = 1;
    for (const q of me.auras) if (dist(u, q) < q.a.range) { fast = Math.max(fast, q.a.speed); hard = Math.max(hard, q.a.dmg); } for (const q of me.storms) if (dist(u, q) < me.storm.radius) fast *= me.storm.slow;      // the strongest aura counts, not all of them together
    const cover = T.hides || inTrees(g, u); if (cover || u.shown > 0) { u.shown = Math.max(0, u.shown - DT); if (cover && (nearest(u, me.guns, 6) || g.units.some(q => q.s !== u.s && q.hp > 0 && dist(u, q) < 6))) u.shown = 1; }
    const v0 = (u.pace && !foe && u.pace < T.speed ? u.pace : T.speed) * me.speed * fast * DT; let mark = close ? foe : !T.builds && dist(u, hq) < T.range + 3 ? hq : null, go = (!close || !!T.moves) && !(mark === hq && goal === hq);
    if (go && T.breaks && !u.run && !prey && !mark) { mark = nearest(u, me.guns, T.range); if (mark) go = false; }      // siege troops stop and shell a gun from where they are
    if (u.run) { mark = null; go = true; } else if (prey) { go = dist(u, prey) > T.range; if (!go) mark = prey; }      // on the way it shoots at others, but keeps going
    if (go) {
      let { x, z } = prey || placeOf(g, u), hunt = !!prey;
      if (foe && !prey && !mark && !u.hold && !u.run && clear(w, l, u, foe.x, foe.z)) { x = foe.x; z = foe.z; hunt = true; }
      else if (!T.flies && !clear(w, l, u, x, z)) { const q = steer(g, w, u); if (q && q.wall) { if (dist(u, q.wall) < Math.max(3, T.range)) { mark = mark || q.wall; go = false; } else { x = q.wall.x; z = q.wall.z; } } else if (q) { x = q.x; z = q.z; } }
      let dx = x - u.x, dz = z - u.z; const d = Math.sqrt(dx * dx + dz * dz); if (hunt) { if (u.rest > 0) u.rest = 0; } else if (go && d <= .3) { u.rest = TIRED; go = false; } else if (u.rest >= TIRED && nearly(g, u)) { if (d > 3 && (g.n + u.id * 7) % 400 === 0 && vacant(g, w, u)) u.rest = 4; go = false; }      // it is there, or its place is taken and it stays beside it: from now on it stands still, and only goes on if its place has become free
      if (go && d > .3) { w.want.add(u.id); const q = round2(g, w, u, dx / d, dz / d, d); dx = q[0] * d; dz = q[1] * d; } const on = at(u.x, u.z), v = v0 * (T.flies ? 1 : w.ditch[on] ? me.r.tools.trench.speed : w.cost[l][on] === 5 ? R(g, 1 - u.s).pieces[w.at.get(on).k].slow : w.cost[l][on] === 100 ? .35 : w.cost[l][on] === TREES ? .7 : 1) * (T.flies ? 1 : mire(g.mud[on], T.heavy));     // over their own walls they climb
      if (!T.flies && go && d > .3 && g.sky.wet > .15 && !HOUSE[on] && !WATER[on] && !w.at.has(on) && g.mud[on] < MUD) { const more = Math.ceil(g.sky.wet * (T.heavy ? 8 : 2)); g.mud[on] = Math.min(MUD, g.mud[on] + more); g.sky.mud += more; }      // wet ground is trodden to mud
      if (T.flies) { if (go && d > .3) { u.x += dx / d * Math.min(v, d); u.z += dz / d * Math.min(v, d); } }
      else if (go && d > .3) {
        shift(w, u, dx / d * Math.min(v, d), dz / d * Math.min(v, d));
        for (const p of g.spots) { const ex = u.x - p.x, ez = u.z - p.z; if (ex * ex + ez * ez > 36) continue; const e = Math.sqrt(ex * ex + ez * ez), R0 = round(p.k); if (e < R0 && e > 0) { const nx = (u.x - p.x) / e, nz = (u.z - p.z) / e; shift(w, u, p.x + nx * R0 - nz * v * .7 - u.x, p.z + nz * R0 + nx * v * .7 - u.z); } }   // walk round buildings
      }
      const c = at(u.x, u.z), t = w.at.get(c), P = t && t.s !== u.s && t.k !== 'bridge' && R(g, t.s).pieces[t.k];
      if (P && P.uses && !T.flies && t.t <= 0 && u.trap !== t.id && t.hp > 0) { u.trap = t.id; const n = P.dmg * age(g, t.s).power * R(g, t.s).levels[t.lv].power; if (P.splash) { for (const q of me.mates) if (dist(q, t) < P.splash) q.hp -= n; g.shots.push({ boom: P.splash, x: t.x, z: t.z }); } else u.hp -= n; if (++t.used >= P.uses) t.hp = 0; }
    }
    if (T.builds) return; if (!mark && !u.run) mark = nearest(u, me.guns, T.range); const mx = u.x - px, mz = u.z - pz;
    if (!mark && !u.run && mx * mx + mz * mz < v0 * v0 * .04) mark = nearest(u, me.marks, T.range);      // standing around: take apart whatever is near
    if (mark && u.cd <= 0) { u.cd = T.rate; if (cover) u.shown = 2; if (mark === hq) hitHq(g, hq, T.dmg * me.force * hard * T.siege); else { const n = T.dmg * me.force * hard; if (mark.lv !== undefined) mark.hp -= n * (T.breaks || 1); else for (const q of T.splash ? me.foes : [mark]) if (q === mark || dist(q, mark) < T.splash) q.hp -= n * ((T.strong && T.strong[role(g, q.s, q.k)]) || 1); } g.shots.push({ s: u.s, id: u.id, k: u.k, x: u.x, z: u.z, tx: mark.x, tz: mark.z, on: mark.id || 0, splash: T.splash || 0 }); }
  }
  // is the place of this troop free, and the way there?
  function vacant(g, w, u) {
    const p = placeOf(g, u), x = p.x - u.x, z = p.z - u.z, l = Math.sqrt(x * x + z * z), r = w.wide.get(u.id) || FOOT, fly = w.high.has(u.id);
    for (const q of g.units) { if (q === u || w.high.has(q.id) !== fly) continue; const a = q.x - u.x, b = q.z - u.z, along = Math.max(0, Math.min(l, (a * x + b * z) / l)), c = a - x / l * along, d = b - z / l * along, need = (r + (w.wide.get(q.id) || FOOT)) * .95; if (along > 0 && c * c + d * d < need * need) return false; }
    return true;
  }
  // somebody in the way? Walk round on the side that is nearer, and when they are right in front keep to the right, as they do too
  function round2(g, w, u, x, z, far) {
    const r = w.wide.get(u.id) || FOOT, fly = w.high.has(u.id); let best = Math.min(far, 3.2), turn = 0;
    for (const q of g.units) {
      if (q === u) continue; const a = q.x - u.x, b = q.z - u.z; if (a > 8 || a < -8 || b > 8 || b < -8 || w.high.has(q.id) !== fly) continue;
      const ahead = a * x + b * z; if (ahead <= 0) continue; const need = r + (w.wide.get(q.id) || FOOT) + GAP, off = a * -z + b * x, gap = ahead - need; if (gap > best || off > need || off < -need) continue;
      if (q.vx * x + q.vz * z > (u.vx * x + u.vz * z) * .8 + .01) continue;      // it walks the same way, as fast: follow
      best = gap; turn = (off > -.2 ? -1 : 1) * Math.min(1, 1.3 - Math.max(0, gap) * .3) * (1.1 - Math.abs(off) / need);
    }
    if (!turn) return [x, z]; const a = x - z * turn, b = z + x * turn, l = Math.sqrt(a * a + b * b); return [a / l, b / l];
  }
  /* Nobody stands inside somebody else. Every troop is a circle as big as its model; where two touch, both give way: the smaller more than the bigger,
     the one that walks more than the one that stands. Those that fly only mind each other. */
  function apart(g, w, was) {
    const a = g.units, n = a.length, r = a.map(u => w.wide.get(u.id) || FOOT), high = a.map(u => w.high.has(u.id)), ways4 = a.map(u => lane(w, u)), thin = a.map(u => u.rest < 0 ? .45 : 1), heft = a.map((u, i) => r[i] * r[i] * (w.want.has(u.id) ? 1 : 3)), far = a.map(u => { const o = was.get(u.id); if (!o) return .3; const x = u.x - o[0], z = u.z - o[1]; return Math.sqrt(x * x + z * z) * 1.3 + .2; }), x0 = a.map(u => u.x), z0 = a.map(u => u.z);
    const nudge = (i, x, z) => {
      const u = a[i]; let nx = u.x + x - x0[i], nz = u.z + z - z0[i]; const l = Math.sqrt(nx * nx + nz * nz); if (l > far[i]) { nx *= far[i] / l; nz *= far[i] / l; }      // not in one jump, but always enough to undo its own step
      nx += x0[i]; nz += z0[i]; const l4 = ways4[i]; if (high[i] || (open(w, l4, at(nx, nz)) && !slips(w, l4, u.x, u.z, nx, nz))) { u.x = nx; u.z = nz; } else if (open(w, l4, at(nx, u.z))) u.x = nx; else if (open(w, l4, at(u.x, nz))) u.z = nz;
    };
    for (let pass = 0; pass < 4; pass++) { let any = false; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const p = a[i], q = a[j], need = (r[i] + r[j]) * (p.s === q.s ? Math.min(thin[i], thin[j]) : 1) + GAP, x = q.x - p.x, z = q.z - p.z; if (x >= need || x <= -need || z >= need || z <= -need || high[i] !== high[j]) continue;
      const d = Math.sqrt(x * x + z * z); if (d >= need) continue; any = true;
      const k = need - d, nx = d > .001 ? x / d : 1, nz = d > .001 ? z / d : 0, m = heft[j] / (heft[i] + heft[j]); nudge(i, -nx * k * m, -nz * k * m); nudge(j, nx * k * (1 - m), nz * k * (1 - m));
    } if (!any) break; }
    for (let i = 0; i < n; i++) {
      const u = a[i], o = was.get(u.id); u.x = Math.max(.01 - W, Math.min(W - .01, u.x)); u.z = Math.max(.01 - H, Math.min(H - .01, u.z)); if (!o) continue; u.vx = u.x - o[0]; u.vz = u.z - o[1];
      // it wants to go on but others are in the way: near its place it settles there; on the way it squeezes past friends after a while, so nobody is ever stuck for good
      if (u.rest < 0) u.rest++; else if (!w.want.has(u.id)) { if (u.rest < TIRED) u.rest = 0; } else { const x = u.x - u.ax, z = u.z - u.az, far = o[2] * 3; if (!(x * x + z * z <= far * far)) { u.ax = u.x; u.az = u.z; u.rest = 0; } else if (++u.rest > 50) u.rest = -30; }
    }
  }
  function shoot(g, p, P, s, times, me) {
    p.cd = Math.max(0, p.cd - DT); if (p.cd > 0) return; const e = nearest(p, me.foes, P.range); if (!e) return;
    p.cd = P.rate; const n = P.dmg * times * me.gun; if (P.splash) { for (const q of me.foes) if (dist(q, e) < P.splash) q.hp -= n; } else e.hp -= n; g.shots.push({ s, id: p.id || 0, k: p.k, x: p.x, z: p.z, high: true, tx: e.x, tz: e.z, on: e.id, splash: P.splash || 0 });
  }
  function work(g, p, me) {
    if (p.t > 0) return; const P = me.r.pieces[p.k]; if (p.hp <= 0) return;
    if (P.dmg && P.range) shoot(g, p, P, p.s, me.r.levels[p.lv].power, me);
    if (P.repair) for (const q of g.pieces) if (q.s === p.s && q.hp > 0 && q.hp < q.max && dist(q, p) < P.range) q.hp = Math.min(q.max, q.hp + P.repair * me.heal * me.r.levels[p.lv].power * DT);
    if (P.heal) for (const u of g.units) if (u.s === p.s && u.hp > 0 && dist(u, p) < P.range) u.hp = Math.min(u.max, u.hp + P.heal * me.heal * me.r.levels[p.lv].power * DT);
  }
  function hold(g, p, i, side) {
    const here = [0, 0]; for (const u of g.units) { const x = u.x - p.x, z = u.z - p.z; if (u.hp > 0 && x * x + z * z < NEAR * NEAR && !side[u.s].r.troops[u.k].builds) here[u.s]++; }
    if (p.o >= 0) {
      const s = p.o, r = R(g, s), own = r.spots[p.k];
      if (own.guns) shoot(g, p, own.gun, s, own.guns, side[s]); else if (p.fort) shoot(g, p, r.post, s, r.fort[p.fort - 1].guns, side[s]);
      if (own.heal) { for (const u of g.units) if (u.s === s && u.hp > 0 && dist(u, p) < NEAR + 1) u.hp = Math.min(u.max, u.hp + own.heal * DT); if (p.hp > 0) p.hp = Math.min(p.max, p.hp + own.heal * DT); }
      if (p.q.length) {
        const own3 = k => r.troops[k].builds, hall = own3(p.q[0]) || drill(g, s); if (!hall) { const n = p.q.findIndex(own3); if (n > 0) { p.q.unshift(p.q.splice(n, 1)[0]); p.t = 0; } }      // no barracks left: troops wait, builders go first
        else { p.t += DT; if (p.t >= trainTime(g, s, p.q[0], p)) { p.t = 0; spawn(g, s, p.q.shift(), i, i < 2 ? hall : null); } }
      } else p.t = 0;
      if (own.gives) { if (!g.units.some(u => u.k === own.gives && u.s === s)) p.hold += DT; if (p.hold >= own.hold) { p.hold = 0; spawn(g, s, own.gives, i); } }
    }
    if (i < 2) return;
    const s = here[0] && !here[1] ? 0 : here[1] && !here[0] ? 1 : -1;
    if (s >= 0 && s !== p.o) {
      const v = Math.min(here[s], 6) * 4 * DT * M(g, s, 'capture') / (p.fort && p.o >= 0 ? R(g, p.o).fort[p.fort - 1].slow : 1);
      if (p.by !== s) { p.cap -= v; if (p.cap <= 0) { p.cap = 0; p.by = s; } } else if ((p.cap += v) >= 100) {
        if (p.o === 1 - s) g.players[s].tally.stolen++; p.o = s; p.cap = 0; p.by = -1; p.fort = 0; p.job = ''; p.work = 0; p.q = []; p.t = 0; p.hold = 0;
        for (const q of g.pieces) if (q.k !== 'bridge' && !onLand(g, q.s, q)) q.hp = 0;      // what stood on that land falls down
      }
    } else if (!(here[0] && here[1])) p.cap = Math.max(0, p.cap - 5 * DT);
  }

  // ---------- for the connection: are both sides still the same? ----------
  function check(g) { let h = g.n | 0; const mix = v => { h = Math.imul(h ^ Math.round(v * 1000), 16777619); }; mix(g.ver); mix(g.sky.seed); mix(g.sky.t); mix(g.sky.rain); mix(g.sky.wet); let mud = 0; for (let c = 0; c < CELLS; c++) mud += g.mud[c] * (c % 7 + 1); mix(mud); mix(g.draft.t); for (const p of g.players) { mix(p.met.reduce((n, v, i) => n + (v ? 1 << i : 0), 0)); mix(p.goal.seed); mix(p.goal.have); mix(p.goal.n); mix(p.goal.wait); mix(p.gold); mix(p.age); mix(p.cool); mix(p.rush); mix(p.rally ? p.rally.i === undefined ? p.rally.c + 100 : p.rally.i : -1); p.paths.forEach(mix); } for (const a of g.storms) { mix(a.x); mix(a.t); } for (const p of g.spots) { mix(p.o); mix(p.hp); mix(p.cap); mix(p.lv); mix(p.fort); mix(p.work); } for (const p of g.pieces) { mix(p.t + p.up); mix(p.c); mix(p.hp); mix(p.lv); mix(p.r); mix(p.out); } for (const u of g.units) { mix(u.id); mix(u.x); mix(u.z); mix(u.hp); mix(u.aim); mix(u.job); mix(u.jobs.length); mix(u.on); mix(u.run ? 1 : 0); mix(u.then.length); } return h; }

  // ---------- a player to practise against: the moves it wants to make now. It only plays against one person, so it may use Math.random ----------
  /* A plan for each match. farms: how many it wants, army: troops it wants before each new age, guns: in each age, go: troops it attacks with,
     group: how many take a spot, spots: how many it wants. level 0 to 2: how often it thinks, and whether it trains what beats your army. */
  const PLANS = [{ farms: 5, army: [12, 20], guns: 1, go: 28, group: 4, spots: 12 }, { farms: 12, army: [14, 26], guns: 2, go: 45, group: 4, spots: 9 }, { farms: 8, army: [12, 24], guns: 5, go: 45, group: 4, spots: 7 }, { farms: 5, army: [16, 28], guns: 2, go: 38, group: 4, spots: 16 }], EASY = { farms: 3, army: [20, 30], guns: 1, go: 26, group: 4, spots: 5 }, minds = new WeakMap();
  function bot(g, s, level = 1, plan) {
    if (g.draft.t > 0) { const a = bans(g, s); return g.draft.done[s] || g.draft.t > DRAFT - 2 ? [] : [{ t: 'ban', k: a[Math.floor(Math.random() * a.length)] }]; }
    const any = a => a[Math.floor(Math.random() * a.length)]; if (!minds.has(g)) minds.set(g, {}); const all = minds.get(g), B = all[s] || (all[s] = { plan: plan || (level === 2 ? any(PLANS.slice(1)) : level ? any(PLANS) : EASY), push: false }), P = B.plan, out = [];
    if (Math.random() < [.6, .4, 0][level]) return out;
    const r = R(g, s), me = g.players[s], mine = g.units.filter(u => u.s === s && !R(g, s).troops[u.k].builds), foes = g.units.filter(u => u.s !== s), n = count(g, s), home = g.spots[s], b = baseOf(g, s), f = s ? -1 : 1, kinds = Object.keys(r.troops).filter(k => !r.troops[k].free && !r.troops[k].builds && r.troops[k].age <= me.age && opened(g, s, k) && !banned(g, s, k)), T = u => r.troops[u.k];
    const team = g.units.filter(u => u.s === s && r.troops[u.k].builds), busy = new Map(team.map(u => [u, (u.job && !u.own ? 1 : 0) + u.jobs.length])), nearestHand = p => team.reduce((a, u) => { const v = dist(u, p) + busy.get(u) * 12; return !a || v < a[0] ? [v, u] : a; }, null);
    const unit3 = !r.hall || g.pieces.some(p => p.s === s && p.k === r.hall); let gold = me.gold; const ok = (c, cost = 0) => { if (BUILD.has(c.t)) { const q = nearestHand(c.c === undefined ? g.spots[c.i] : mid(c.c)); if (!q) return false; c.u = [q[1].id]; if (!why(g, s, c) && gold >= cost) busy.set(q[1], busy.get(q[1]) + 1); } if (gold < cost || why(g, s, c)) return false; gold -= cost; out.push(c); return true; }, build = (k, c) => ok({ t: 'build', k, c }, price.piece(g, s, k));
    const earns = Object.keys(r.pieces).filter(k => r.pieces[k].income && k !== 'monument' && r.pieces[k].age <= me.age), anywhere = k => { const p = any(g.spots.filter(q => q.o === s)), a = Math.random() * 6.283, d = 9 + Math.random() * 6; return r.pieces[k] && build(k, at(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d)); }, put2 = k => r.pieces[k] && (r.pieces[k].base || Math.random() < .6 ? inside(k) : anywhere(k));
    const inside = k => { const a = Math.random() * 6.283, d = Math.random() * 38; return r.pieces[k] && build(k, at(b.x + Math.cos(a) * d, b.z + Math.sin(a) * d)); };
    const age = picking(g, s); if (age) ok({ t: 'pick', n: Math.floor(Math.random() * r.paths[age].length) });
    for (const u of team) {                            // those with nothing to do go to the nearest work
      if (busy.get(u)) continue; let best = 1e9, q = null; const look = (e, c) => { const n = needs(e, s), v = dist(u, e) + (n === 2 ? 60 : 0) + 9 * team.filter(a => a !== u && a.job === (e.q ? -c.i : e.id)).length; if (n && v < best) { best = v; q = c; } };
      for (const e of g.pieces) if (e.k !== 'bridge') look(e, { t: 'work', c: e.c }); g.spots.forEach((e, i) => i > 1 && look(e, { t: 'work', i })); if (q) { q.u = [u.id]; out.push(q); busy.set(u, 1); }
    }
    if (!unit3) { for (let i = 0; i < 8 && !inside(r.hall); i++); gold = 0; }      // nothing goes before the barracks
    // builders first, then better mines and guns at the spots
    const crew = builders(g, s) + home.q.filter(k => r.troops[k].builds).length, wait = g.pieces.filter(p => p.s === s && p.t > 0).length; if (crew < (level ? [2, 4, 6] : [2, 3, 3])[me.age] && (n >= 5 || crew < 2)) ok({ t: 'train', k: 'builder' }, price.troop(g, s, 'builder')); if (wait > crew * 2) gold = Math.min(gold, 160);
    if (level && n > 7 && Math.random() < .2) { const i = any(g.spots.map((p, i) => i).filter(i => i > 1 && g.spots[i].o === s).concat(-1)); if (i > 0) { const q = g.spots[i]; if (q.k === 'gold' && r.spots.gold.up[q.lv]) ok({ t: 'better', i }, price.better(g, s, q)); else if (gold > 260 && r.fort[q.fort]) ok({ t: 'fort', i }, price.fort(g, s, q)); } }
    // gold: farms first, then the next age, then troops; guns and the rest in between
    const farms = earns.reduce((v, k) => v + owned(g, s, k), 0), early = n >= 5 && farms < Math.min(P.farms, 2 + Math.floor(g.n / 600)); if (early) put2(any(earns));
    const next = r.ages[me.age + 1], short = next && !me.aging && lacking(g, s), saving = next && !me.aging && !short && n >= Math.min(P.army[me.age] || 30, 22); if (saving) ok({ t: 'age' }, price.age(g, s, me.age + 1));
    if (short && n > 4) for (const q of steps(g, s)) if (!q.done && Math.random() < .35) {      // it works on the steps to the next age
      const own = g.spots.map((p, i) => i).filter(i => i > 1 && g.spots[i].o === s), i = any(own.concat(-1)), b2 = any(g.pieces.filter(p => p.s === s && p.k !== 'bridge').concat(null)); if (q.t === 'has') put2(q.k); else if (q.t === 'fort' && i > 0 && r.fort[g.spots[i].fort]) ok({ t: 'fort', i }, price.fort(g, s, g.spots[i])); else if (q.t === 'level' && b2 && r.levels[b2.lv + 1]) ok({ t: 'up', c: b2.c }, price.up(g, s, b2));
    }
    if (!saving) {
      const guns = Object.keys(r.pieces).filter(k => r.pieces[k].dmg && r.pieces[k].range && r.pieces[k].age <= me.age && opened(g, s, k)), have = guns.reduce((v, k) => v + owned(g, s, k), 0);
      if (guns.length && n > 8 && have < P.guns * (1 + me.age) && Math.random() < .5) build(any(guns), at(home.x + f * (9 + Math.random() * 12), Math.random() * 36 - 18));
      if (n > 14 && Math.random() < .25) { const k = any(['house', 'school', 'armory', 'workshop', 'garrison', 'market', 'market', 'factory', 'monument', ...Object.keys(r.pieces).filter(q => r.pieces[q].room && q !== 'house'), 'wall', 'trap', 'wire', 'mine', ...Object.keys(r.pieces).filter(q => r.pieces[q].aura || (r.pieces[q].mult && !['school', 'armory'].includes(q)))].filter(q => r.pieces[q])); if (r.pieces[k].base) inside(k); else if (r.pieces[k].aura) anywhere(k); else { const z = Math.random() * 30 - 15; for (let i = 0; i < (k === 'wall' ? 5 : 1); i++) build(k, at(home.x + f * 24, z + i * C)); } }
      if (level && gold > 250 && Math.random() < .3) { const q = any(g.pieces.filter(q => q.s === s && q.k !== 'bridge').concat(null)); if (q) ok({ t: 'up', c: q.c }, r.levels[q.lv + 1] ? price.up(g, s, q) : 0); }
      // what to train: a mix, with siege troops in it; the best level looks at what it is up against
      const score = k => { const q = r.troops[k]; let v = Math.random() + (q.age === me.age && me.age ? .3 : 0) + (q.siege >= 1 && mine.filter(u => T(u).siege >= 1).length < n * .3 ? .5 : 0); if (level === 2 && foes.length) for (const e of foes) v += (((q.strong || {})[role(g, 1 - s, e.k)] || 1) - 1 + (q.splash && role(g, 1 - s, e.k) === 'infantry' ? .8 : 0) - (((R(g, 1 - s).troops[e.k].strong || {})[role(g, s, k)] || 1) - 1) * .5) / foes.length * .6; return v; };
      for (let i = 0; i < (level ? 4 : 1); i++) { const k = kinds.map(q => [score(q), q]).sort((a, c) => c[0] - a[0]).map(q => q[1])[0]; if (k && !(early && gold < 110)) ok({ t: 'train', k }, price.troop(g, s, k)); }
    }
    // troops: take spots, attack together, and go home when it goes wrong
    const near = (p, d) => foes.filter(e => dist(e, p) < d).length, danger = near(home, 34), ids = a => a.map(u => u.id), siege = mine.filter(u => T(u).siege >= 1).length;
    if (!B.push && danger > 3) { const u = mine.filter(q => q.to !== s && dist(q, home) < 90 && !q.aim); if (u.length) ok({ t: 'move', u: ids(u), i: s }); if (Math.random() < .5) { const e = foes.find(q => dist(q, home) < 34); if (e) ok({ t: 'power', c: at(e.x, e.z) }); } return out; }
    if (!B.push && mine.length >= P.go && siege >= 6) { B.push = true; B.big = mine.length; ok({ t: 'send', i: 1 - s, n: 0 }); } else if (B.push && mine.length < B.big * .4) { B.push = false; if (level) ok({ t: 'move', u: ids(mine), i: s, run: true }); }
    if (B.push) { const late = mine.filter(u => u.to !== 1 - s && !u.aim); if (late.length >= 6) ok({ t: 'move', u: ids(late), i: 1 - s }); const front = mine.filter(u => dist(u, g.spots[1 - s]) < 45); if (front.length > 5) { const P2 = r.power, gun = g.pieces.find(q => q.s !== s && dist(q, front[0]) < 25), e = foes.find(q => dist(q, front[0]) < 16); if (P2) ok(P2.kind === 'storm' ? { t: 'power', c: at((e || front[0]).x, (e || front[0]).z) } : P2.kind === 'call' ? { t: 'power', c: at(front[front.length - 1].x, front[front.length - 1].z) } : gun ? { t: 'power', c: gun.c } : { t: 'power', i: 1 - s }); } return out; }
    const idle = mine.filter(u => !u.aim && u.to >= 0 && g.spots[u.to].o === s && dist(u, g.spots[u.to]) < NEAR + 2), held = g.spots.filter(p => p.o === s).length - 1;
    if (idle.length >= P.group) { const want = g.spots.map((p, i) => [dist(p, home) + near(p, 14) * 12 + (p.o === 1 - s ? 20 : 0), i]).filter(q => q[1] > 1 && g.spots[q[1]].o !== s && !mine.some(u => u.to === q[1])).sort((a, c) => a[0] - c[0]).slice(0, 2); if (want.length && (held < P.spots || (short && steps(g, s).some(q => !q.done && /spots|mines|forges/.test(q.t))) || Math.random() < .1)) { const i = any(want)[1]; ok({ t: 'move', u: ids(idle.sort((a, c) => dist(a, g.spots[i]) - dist(c, g.spots[i])).slice(0, P.group + me.age * 2)), i }); } }
    return out;
  }
  root.Sim = { route, drill, steps, lacking, bans, banned, hidden, inTrees, goalText: said, GOALS, DT, W, H, C, COLS, CELLS, NEAR, MAP, WATER, WOOD, FORESTS, ROADS, BARE, MUD, FIRM, mire, at, mid, create, step, command, why, allowed: (g, s, c) => !why(g, s, c), check, body, needs, fits, worth, save: g => JSON.stringify(g), load: t => JSON.parse(t), rules: R, income, held, count, builders, trainTime, force: (g, s) => might(g, s) * M(g, s, 'troopDmg') * (g.players[s].rush > 0 ? R(g, s).power.dmg : 1), haste: (g, s) => M(g, s, 'troopSpeed') * (g.players[s].rush > 0 ? R(g, s).power.speed : 1), workOf, price, picking, opened, role, grown, placeOf, onLand, inBase, baseOf, PLANS, owned, room, dist, bot };
})(typeof window === 'undefined' ? globalThis : window);
