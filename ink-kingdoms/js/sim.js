/* The rules of a match, without any drawing. Online both browsers run this with the same moves and must get exactly the same
   numbers: only + - * / and Math.sqrt here (sin, cos, pow and hypot differ between browsers), and nothing random.
   The running characters are not in here: they change nothing. */
(function (root) {
  'use strict';
  const N = root.Nations, DT = .05, NEAR = 8, W = 112, H = 70;     // NEAR: how close counts as being at a spot
  // spots 0 and 1 are the two headquarters; the map is the same from both sides
  // 200 apart: the basic infantry (speed 5) walks it in 40 seconds
  const MAP = [['hq', -100, 0], ['hq', 100, 0]];
  for (const [k, x, z] of [['gold', 88, 30], ['gold', 88, -30], ['gold', 66, 0], ['gold', 56, 44], ['gold', 56, -44], ['gold', 26, 0], ['tower', 74, 60], ['tower', 74, -60], ['tower', 34, 62], ['tower', 34, -62],
    ['barracks', 44, 20], ['barracks', 44, -20], ['barracks', 20, 44], ['barracks', 20, -44]]) MAP.push([k, -x, z], [k, x, z]);
  MAP.push(['forge', 0, 60], ['forge', 0, -60], ['forge', 0, 26], ['forge', 0, -26], ['nest', 0, 0]);
  const SLOTS = []; for (const r of [5, 6.5]) for (let i = -2; i <= 2; i++) { const a = i * r / 2.5; SLOTS.push([a, -r], [r, a], [-a, r], [-r, -a]); }

  const R = (g, s) => N.rules(g.nations[s]), dist = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return Math.sqrt(x * x + z * z); };
  const held = (g, s, k) => g.spots.reduce((n, p) => n + (p.o === s && p.k === k ? 1 : 0), 0);
  const count = (g, s) => g.units.reduce((n, u) => n + (u.s === s ? 1 : 0), 0) + g.spots.reduce((n, p) => n + (p.o === s ? p.q.length : 0), 0);
  const income = (g, s) => { const r = R(g, s); return (r.income + held(g, s, 'gold') * r.spots.gold.income) * r.mult.income; };
  const age = (g, s) => R(g, s).ages[g.players[s].age];
  const might = (g, s) => age(g, s).power * (1 + held(g, s, 'forge') * R(g, s).spots.forge.dmg);
  const price = { troop: (r, k) => Math.round(r.troops[k].cost * r.mult.troopCost), build: (r, k) => Math.round(r.defenses[k].cost * r.mult.buildCost), age: (r, i) => Math.round(r.ages[i].cost * r.mult.ageCost) };

  function create(nations) {
    const g = { n: 0, nations: nations.map(N.known), players: [], spots: [], units: [], strikes: [], shots: [], id: 1, over: false, winner: -1 };
    for (const s of [0, 1]) g.players.push({ gold: R(g, s).gold, age: 0, aging: 0, cool: 0 });
    MAP.forEach(([k, x, z], i) => { const hp = i < 2 ? R(g, i).spots.hq.hp : 0; g.spots.push({ k, x, z, o: i < 2 ? i : -1, hp, max: hp, d: i < 2 ? Object.assign({}, R(g, i).spots.hq.has) : {}, q: [], t: 0, cap: 0, by: -1, cd: 0, hold: 0 }); });
    for (const s of [0, 1]) for (let i = 0; i < 4; i++) spawn(g, s, 'infantry', s);
    return g;
  }
  function spawn(g, s, k, at) {
    const r = R(g, s), T = r.troops[k], p = g.spots[at], id = g.id++, o = SLOTS[(id >> 1) % SLOTS.length], f = s ? -1 : 1, hp = T.hp * age(g, s).power * r.mult.troopHp;
    g.units.push({ id, s, k, x: p.x + o[0] * f, z: p.z + o[1] * f, hp, max: hp, cd: 0, to: at });
  }

  // ---------- moves ----------
  /* { t: 'train', i: spot, k: troop }, { t: 'build', i: spot, k: defense }, { t: 'send', i: spot, n: how many (0: all) }, { t: 'age' }, { t: 'power', i: spot }
     why() says why a move is not possible right now, or '' if it is. Moves from the other player come through here too. */
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  function why(g, s, c) {
    if (g.over || !c || typeof c !== 'object') return 'The match is over';
    const r = R(g, s), me = g.players[s], p = g.spots[c.i], poor = n => me.gold < n ? 'Not enough gold' : '';
    if (c.t === 'age') { const i = me.age + 1; return !r.ages[i] ? 'Last age reached' : me.aging ? 'Already advancing' : poor(price.age(r, i)); }
    if (!Number.isInteger(c.i) || !p) return 'No such spot';
    if (c.t === 'send') return Number.isInteger(c.n) && c.n >= 0 ? '' : 'How many?';
    if (c.t === 'power') return !r.power ? 'No power' : me.age < r.power.age ? 'Needs ' + r.ages[r.power.age].name : me.cool > 0 ? 'Ready in ' + Math.ceil(me.cool) + 's' : '';
    if (p.o !== s) return 'Not your spot';
    if (c.t === 'train') {
      if (!has(r.troops, c.k) || r.troops[c.k].free || (p.k !== 'hq' && p.k !== 'barracks')) return 'Can\'t train that here';
      const T = r.troops[c.k];
      return me.age < T.age ? 'Needs ' + r.ages[T.age].name : held(g, s, 'forge') < (T.forges || 0) ? 'Hold ' + T.forges + ' forges' : p.q.length >= 5 ? 'Queue is full' : count(g, s) >= r.cap ? 'Army is full' : poor(price.troop(r, c.k));
    }
    if (c.t === 'build') return !has(r.defenses, c.k) ? 'No such defense' : (p.d[c.k] || 0) >= r.defenses[c.k].max ? 'Fully built' : poor(price.build(r, c.k));
    return 'Unknown move';
  }
  function command(g, s, c) {
    if (why(g, s, c)) return false;
    const r = R(g, s), me = g.players[s], p = g.spots[c.i];
    if (c.t === 'age') { me.gold -= price.age(r, me.age + 1); me.aging = r.ages[me.age + 1].time * r.mult.ageTime; }
    else if (c.t === 'train') { me.gold -= price.troop(r, c.k); p.q.push(c.k); }
    else if (c.t === 'build') { const hp = r.defenses[c.k].hp * age(g, s).power * r.mult.buildHp; me.gold -= price.build(r, c.k); p.d[c.k] = (p.d[c.k] || 0) + 1; p.hp += hp; p.max += hp; }
    else if (c.t === 'power') { me.cool = r.power.cool; g.strikes.push({ s, x: p.x, z: p.z, i: c.i, t: r.power.delay }); }
    else if (c.t === 'send') { const mine = g.units.filter(u => u.s === s && u.to !== c.i).map(u => [dist(u, p), u]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id); for (const [, u] of c.n ? mine.slice(0, c.n) : mine) u.to = c.i; }
    return true;
  }

  // ---------- one step ----------
  const hitSpot = (g, p, n) => { p.hp = Math.max(0, p.hp - n * (p.o < 0 ? 1 : R(g, p.o).spots[p.k].armor || 1)); };
  function step(g) {
    g.shots = []; if (g.over) return; g.n++;
    for (const s of [0, 1]) {
      const r = R(g, s), me = g.players[s]; me.gold += income(g, s) * DT; me.cool = Math.max(0, me.cool - DT);
      if (me.aging > 0) { me.aging -= DT; if (me.aging <= 0) { me.aging = 0; me.age++; } }
    }
    for (const a of g.strikes) {
      a.t -= DT; if (a.t > 0) continue; const P = R(g, a.s).power, p = g.spots[a.i];
      for (const u of g.units) if (u.s !== a.s && dist(u, a) < P.radius) u.hp -= P.dmg;
      if (p.o === 1 - a.s) hitSpot(g, p, P.spotDmg);
      g.shots.push({ boom: P.radius, x: a.x, z: a.z });
    }
    g.strikes = g.strikes.filter(a => a.t > 0);
    const force = [might(g, 0) * R(g, 0).mult.troopDmg, might(g, 1) * R(g, 1).mult.troopDmg];
    for (let i = 0, n = g.units.length; i < n; i++) { const u = g.units[g.n % 2 ? i : n - 1 - i]; act(g, u, force[u.s]); }   // take turns at going first, or one side wins more
    apart(g);
    g.spots.forEach((p, i) => hold(g, p, i));
    g.units = g.units.filter(u => u.hp > 0);
    const a = g.spots[0], b = g.spots[1];
    // no time limit: a match goes on until a headquarters falls
    if (a.hp <= 0 || b.hp <= 0) { g.over = true; g.winner = a.hp > 0 ? 0 : b.hp > 0 ? 1 : -1; }
  }
  function act(g, u, force) {
    const r = R(g, u.s), T = r.troops[u.k], goal = g.spots[u.to], o = SLOTS[(u.id >> 1) % SLOTS.length], f = u.s ? -1 : 1; u.cd = Math.max(0, u.cd - DT);
    let foe = null, best = Math.max(T.range, 10), fort = null, close = T.range + 3, x = goal.x + o[0] * f, z = goal.z + o[1] * f, go = true;
    for (const e of g.units) if (e.s !== u.s) { const d = dist(u, e); if (d < best) { best = d; foe = e; } }
    if (!foe || best > T.range) for (const p of g.spots) if (p.o === 1 - u.s && p.hp > 0) { const d = dist(u, p); if (d < close) { close = d; fort = p; } }
    if (foe) { if (best <= T.range) go = false; else if (!fort) { x = foe.x; z = foe.z; } }
    if (fort && fort === goal) go = false;
    const at = foe && best <= T.range ? foe : fort;
    if (at && u.cd <= 0) { u.cd = T.rate; if (at === foe) foe.hp -= T.dmg * force; else hitSpot(g, fort, T.dmg * force * (fort.k === 'hq' ? T.siege : 1)); g.shots.push({ s: u.s, x: u.x, z: u.z, tx: at.x, tz: at.z }); }
    if (!go) return;
    const dx = x - u.x, dz = z - u.z, d = Math.sqrt(dx * dx + dz * dz), v = T.speed * r.mult.troopSpeed * DT; if (d < .3) return;
    u.x += dx / d * Math.min(v, d); u.z += dz / d * Math.min(v, d);
    for (const p of g.spots) { const e = dist(u, p), R0 = p.k === 'hq' ? 4.5 : 3.5; if (e < R0 && e > 0) { const nx = (u.x - p.x) / e, nz = (u.z - p.z) / e; u.x = p.x + nx * R0 - nz * v * .7; u.z = p.z + nz * R0 + nx * v * .7; } }   // walk round buildings
  }
  function apart(g) {                                 // nobody stands inside somebody else
    const a = g.units;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const p = a[i], q = a[j], x = q.x - p.x, z = q.z - p.z; if (x > 1.3 || x < -1.3 || z > 1.3 || z < -1.3) continue;
      const d = Math.sqrt(x * x + z * z); if (d >= 1.3) continue;
      const k = (1.3 - d) * .15, nx = d > .001 ? x / d : 1, nz = d > .001 ? z / d : 0; p.x -= nx * k; p.z -= nz * k; q.x += nx * k; q.z += nz * k;
    }
    for (const u of a) { u.x = Math.max(-W, Math.min(W, u.x)); u.z = Math.max(-H, Math.min(H, u.z)); }
  }
  function hold(g, p, i) {
    if (i > 1 && p.hp <= 0 && p.max) { p.max = 0; p.d = {}; }                // its defenses are gone
    const here = [0, 0]; for (const u of g.units) if (u.hp > 0 && dist(u, p) < NEAR) here[u.s]++;
    if (p.o >= 0) {
      const s = p.o, r = R(g, s), D = r.defenses, gun = p.d.turret, aid = p.d.garrison; p.cd = Math.max(0, p.cd - DT);
      if (gun && p.cd <= 0) { let e = null, best = D.turret.range; for (const u of g.units) if (u.s !== s && u.hp > 0) { const d = dist(u, p); if (d < best) { best = d; e = u; } } if (e) { p.cd = D.turret.rate; e.hp -= D.turret.dmg * gun * age(g, s).power * r.mult.turretDmg; g.shots.push({ s, x: p.x, z: p.z, high: true, tx: e.x, tz: e.z }); } }
      if (aid) { for (const u of g.units) if (u.s === s && u.hp > 0 && dist(u, p) < NEAR + 1) u.hp = Math.min(u.max, u.hp + D.garrison.heal * aid * DT); if (p.hp > 0) p.hp = Math.min(p.max, p.hp + D.garrison.heal * aid * DT); }
      if (p.q.length) { p.t += DT; if (p.t >= r.troops[p.q[0]].time * r.mult.troopTime) { p.t = 0; spawn(g, s, p.q.shift(), i); } } else p.t = 0;
      const gives = r.spots[p.k].gives;
      if (gives) { if (!g.units.some(u => u.s === s && u.k === gives)) p.hold += DT; if (p.hold >= r.spots[p.k].hold) { p.hold = 0; spawn(g, s, gives, i); } }
    }
    if (i < 2) return;
    const s = here[0] && !here[1] ? 0 : here[1] && !here[0] ? 1 : -1;
    if (s >= 0 && s !== p.o && p.hp <= 0) {
      const v = Math.min(here[s], 6) * 4 * DT * R(g, s).mult.capture;
      if (p.by !== s) { p.cap -= v; if (p.cap <= 0) { p.cap = 0; p.by = s; } } else if ((p.cap += v) >= 100) { p.o = s; p.cap = 0; p.by = -1; p.q = []; p.t = 0; p.hold = 0; }
    } else if (!(here[0] && here[1])) p.cap = Math.max(0, p.cap - 5 * DT);
  }

  // ---------- for the connection: are both sides still the same? ----------
  function check(g) { let h = g.n | 0; const mix = v => { h = Math.imul(h ^ Math.round(v * 1000), 16777619); }; for (const p of g.players) { mix(p.gold); mix(p.age); } for (const p of g.spots) { mix(p.o); mix(p.hp); mix(p.cap); } for (const u of g.units) { mix(u.id); mix(u.x); mix(u.z); mix(u.hp); } return h; }

  // ---------- a very simple player to practise against: the moves it wants to make now ----------
  function bot(g, s) {
    const r = R(g, s), me = g.players[s], out = [], mine = g.units.filter(u => u.s === s), pick = a => a[Math.floor(Math.random() * a.length)], ok = c => !why(g, s, c) && out.push(c);
    if (mine.length > 8) ok({ t: 'age' });
    const saving = mine.length > 14 && r.ages[me.age + 1] && !me.aging;
    if (!saving) for (const [i, p] of g.spots.entries()) if (p.o === s && p.q.length < 2) ok({ t: 'train', i, k: pick(Object.keys(r.troops).filter(k => !me.age || r.troops[k].siege >= 1 || Math.random() < .3)) });
    if (!saving && Math.random() < .2) ok({ t: 'build', i: pick(g.spots.map((p, i) => i).filter(i => g.spots[i].o === s)), k: pick(Object.keys(r.defenses)) });
    const idle = mine.filter(u => dist(u, g.spots[u.to]) < NEAR + 2 && g.spots[u.to].o === s), base = g.spots[s];
    if (idle.length >= 5) { const want = g.spots.map((p, i) => [dist(p, base), i]).filter(q => g.spots[q[1]].o !== s && q[1] !== 1 - s).sort((a, b) => a[0] - b[0]); const i = mine.length > 50 || mine.length > 20 && mine.filter(u => r.troops[u.k].siege >= 1).length > 5 ? 1 - s : want.length ? pick(want.slice(0, 3))[1] : s; ok({ t: 'send', i, n: i < 2 ? 0 : 5 }); if (i < 2 || Math.random() < .3) ok({ t: 'power', i }); }
    return out;
  }
  root.Sim = { DT, W, H, NEAR, MAP, create, step, command, why, allowed: (g, s, c) => !why(g, s, c), check, save: g => JSON.stringify(g), load: t => JSON.parse(t), rules: R, income, held, count, price, dist, bot };
})(typeof window === 'undefined' ? globalThis : window);
