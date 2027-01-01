/* The rules of a match, without any drawing. Online both browsers run this with the same moves and must get exactly the same
   numbers: only + - * / and Math.sqrt here (sin, cos, pow and hypot differ between browsers), and nothing random.
   The running characters are not in here: they can't fight. What they build arrives as moves. */
(function (root) {
  'use strict';
  const N = root.Nations, DT = .05, NEAR = 8, C = 2.5, COLS = 130, ROWS = 56, W = COLS * C / 2, H = ROWS * C / 2, CELLS = COLS * ROWS;     // NEAR: how close counts as being at a spot; C: a grid square
  // spots 0 and 1 are the two headquarters; the map is the same from both sides
  // 200 apart: the basic infantry (speed 5) walks it in 40 seconds
  const MAP = [['hq', -100, 0], ['hq', 100, 0]];
  for (const [k, x, z] of [['gold', 84, 50], ['gold', 84, -50], ['gold', 66, 0], ['gold', 56, 44], ['gold', 56, -44], ['gold', 26, 0], ['tower', 66, 62], ['tower', 66, -62], ['tower', 34, 62], ['tower', 34, -62],
    ['barracks', 44, 20], ['barracks', 44, -20], ['barracks', 20, 44], ['barracks', 20, -44]]) MAP.push([k, -x, z], [k, x, z]);
  MAP.push(['forge', 0, 60], ['forge', 0, -60], ['forge', 0, 26], ['forge', 0, -26], ['nest', 0, 0]);
  const SLOTS = []; for (const r of [5, 6.5]) for (let i = -2; i <= 2; i++) { const a = i * r / 2.5; SLOTS.push([a, -r], [r, a], [-a, r], [-r, -a]); }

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

  const R = (g, s) => N.rules(g.nations[s], g.players[s] ? g.players[s].age : 0), dist = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return Math.sqrt(x * x + z * z); };
  const M = (g, s, k) => { const r = R(g, s); let v = r.mult[k]; g.players[s].paths.forEach((n, i) => { if (n >= 0) v *= r.paths[i][n].mult[k] || 1; }); if (r.boosts[k]) for (const p of g.pieces) if (p.s === s && p.t <= 0 && p.k !== 'bridge') { const q = r.pieces[p.k].mult; if (q && q[k]) for (let i = 0; i <= p.lv; i++) v *= q[k]; } return v; };     // a country's perks, the picked upgrades and the buildings together
  const held = (g, s, k) => g.spots.reduce((n, p) => n + (p.o === s && p.k === k ? 1 : 0), 0);
  const count = (g, s) => g.units.reduce((n, u) => n + (u.s === s && !R(g, s).troops[u.k].free ? 1 : 0), 0) + g.spots.reduce((n, p) => n + (p.o === s ? p.q.length : 0), 0);
  const sum = (g, s, f) => { const r = R(g, s); let n = 0; for (const p of g.pieces) if (p.s === s && p.t <= 0 && p.hp > 0 && p.k !== 'bridge') n += f(r.pieces[p.k], p, r.levels[p.lv]); return n; };
  const room = (g, s) => R(g, s).cap + sum(g, s, (P, p) => (P.room || 0) * (p.lv + 1)) * M(g, s, 'room'), owned = (g, s, k) => g.pieces.reduce((n, p) => n + (p.s === s && p.k === k ? 1 : 0), 0);
  const grown = (g, P, p) => P.grow ? Math.min(P.grow.to, 1 + (P.grow.to - 1) * (g.n - p.b) * DT / P.grow.time) : 1;
  const income = (g, s) => { const r = R(g, s); return (r.income + held(g, s, 'gold') * r.spots.gold.income + sum(g, s, (P, p, L) => (P.income || 0) * L.power * grown(g, P, p)) * M(g, s, 'farm') + (r.tribute ? r.tribute * g.spots.reduce((n, p, i) => n + (i > 1 && p.o === s ? 1 : 0), 0) : 0)) * M(g, s, 'income'); };
  const age = (g, s) => R(g, s).ages[g.players[s].age];
  const might = (g, s) => age(g, s).power * (1 + held(g, s, 'forge') * R(g, s).spots.forge.dmg);
  const price = { troop: (g, s, k) => { const T = R(g, s).troops[k]; return Math.round(T.cost * M(g, s, 'troopCost') * (T.heavy ? M(g, s, 'heavyCost') : 1)); }, piece: (g, s, k, n = owned(g, s, k)) => Math.round(R(g, s).pieces[k].cost * (1 + n * (R(g, s).pieces[k].more || 0)) * M(g, s, 'buildCost')), up: (g, s, p) => Math.round(R(g, s).pieces[p.k].cost * R(g, s).levels[p.lv + 1].cost * M(g, s, 'buildCost')), tool: (g, s, k) => R(g, s).tools[k].cost, age: (g, s, i) => Math.round(R(g, s).ages[i].cost * M(g, s, 'ageCost')) };
  // the age whose upgrade is still to be picked, or 0
  // some troops and pieces only come with an upgrade: has it been picked?
  const opened = (g, s, k) => { const r = R(g, s), q = r.troops[k] || r.pieces[k]; return !q.needs || g.players[s].paths.some((n, i) => n >= 0 && r.paths[i][n].opens === k); };
  const role = (g, s, k) => R(g, s).troops[k].as || k;
  const picking = (g, s) => { const p = g.players[s]; for (let i = 1; i <= p.age; i++) if (R(g, s).paths[i] && p.paths[i] === -1) return i; return 0; };

  function create(nations) {
    const g = { n: 0, nations: nations.map(N.known), players: [], spots: [], units: [], pieces: [], trench: [], fire: [-1, -1, -1, -1], strikes: [], storms: [], shots: [], id: 1, ver: 1, over: false, winner: -1 };     // fire: seconds a forest still burns, -1: standing, 0: gone. ver goes up whenever the way changes
    for (const s of [0, 1]) g.players.push({ gold: N.rules(g.nations[s]).gold, age: 0, aging: 0, cool: 0, rush: 0, rally: null, tally: { trained: 0, lost: 0, built: 0, earned: 0 }, paths: R(g, s).ages.map(() => -1) });
    MAP.forEach(([k, x, z], i) => { const hp = i < 2 ? R(g, i).spots.hq.hp : 0; g.spots.push({ k, x, z, o: i < 2 ? i : -1, hp, max: hp, q: [], t: 0, cap: 0, by: -1, cd: 0, hold: 0 }); });
    for (const s of [0, 1]) for (const k of R(g, s).start) spawn(g, s, k, s);
    return g;
  }
  function spawn(g, s, k, i) {
    const T = R(g, s).troops[k], p = g.spots[i], id = g.id++, o = SLOTS[(id >> 1) % SLOTS.length], f = s ? -1 : 1, hp = T.hp * age(g, s).power * M(g, s, 'troopHp');
    g.units.push({ id, s, k, x: p.x + o[0] * f, z: p.z + o[1] * f, hp, max: hp, cd: 0, to: i, c: 0, slot: 0, aim: 0, hold: false, run: false, then: [], trap: 0, shown: 0 });
    const q = g.players[s].rally, u = g.units[g.units.length - 1]; if (q) { u.to = q.i === undefined ? -1 : q.i; u.c = q.i === undefined ? q.c : 0; u.slot = id >> 1; }      // new troops go to the meeting point
  }
  // where a unit is going: to a spot (`to`), or, if that is -1, to its place in a group round square `c`
  const goalOf = (g, u) => u.to >= 0 ? g.spots[u.to] : mid(u.c);
  const placeOf = (g, u) => { const p = goalOf(g, u), f = u.s ? -1 : 1, o = u.to >= 0 ? SLOTS[(u.id >> 1) % SLOTS.length] : SPREAD[u.slot % SPREAD.length]; return { x: p.x + o[0] * f, z: p.z + o[1] * f }; };

  // ---------- finding the way ----------
  /* Worked out from the match whenever `ver` has changed, and never saved. For each side: cost is how hard a square is to cross
     (0: impossible, 2: open ground), and a field holds the cheapest way from every square to one spot, shared by all troops going there. */
  const OPEN = 2, caches = new WeakMap(), SIDE = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]];
  function ways(g) {
    let w = caches.get(g); if (w && w.ver === g.ver) return w;
    w = { ver: g.ver, at: new Map(g.pieces.map(p => [p.c, p])), ditch: new Uint8Array(CELLS), cost: [new Uint8Array(CELLS), new Uint8Array(CELLS)], fields: new Map() }; caches.set(g, w);
    for (const c of g.trench) w.ditch[c] = 1;
    for (const s of [0, 1]) for (let c = 0; c < CELLS; c++) w.cost[s][c] = HOUSE[c] || (WATER[c] && !w.at.has(c)) || (WOOD[c] >= 0 && g.fire[WOOD[c]] !== 0) ? 0 : w.ditch[c] ? 5 : OPEN;
    for (const p of g.pieces) if (p.k !== 'bridge') { const P = R(g, p.s).pieces[p.k]; if (P.slow) { if (w.cost[1 - p.s][p.c] === OPEN) w.cost[1 - p.s][p.c] = 5; } else if (P.solid) { w.cost[1 - p.s][p.c] = 120; if (!P.gate) w.cost[p.s][p.c] = 100; } }     // far round is better than through: only 60 squares of detour make breaking in worth it
    return w;
  }
  function field(g, u) {
    const s = u.s, w = ways(g), key = (u.to >= 0 ? u.to : 100 + u.c) * 2 + s; if (w.fields.has(key)) return w.fields.get(key);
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
  const soft = v => v === OPEN || v === 5;
  function clear(w, s, a, x, z) {                     // open ground all along a straight line?
    const dx = x - a.x, dz = z - a.z, n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / .8), own = at(a.x, a.z);
    for (let i = 1; i <= n; i++) { const c = at(a.x + dx * i / n, a.z + dz * i / n); if (c !== own && w.cost[s][c] !== OPEN && !HOUSE[c]) return false; }
    return true;
  }
  const open = (w, s, c) => HOUSE[c] || (w.cost[s][c] > 0 && w.cost[s][c] < 120);
  function shift(w, u, dx, dz) {                      // move, or slide along what is in the way
    const free = (x, z) => open(w, u.s, at(x, z)) && x > -W && x < W && z > -H && z < H, stuck = !open(w, u.s, at(u.x, u.z));
    if (stuck || free(u.x + dx, u.z + dz)) { u.x += dx; u.z += dz; } else if (free(u.x + dx, u.z)) u.x += dx; else if (free(u.x, u.z + dz)) u.z += dz;
    u.x = Math.max(.01 - W, Math.min(W - .01, u.x)); u.z = Math.max(.01 - H, Math.min(H - .01, u.z));
  }
  // where to walk next: { x, z }, or { wall } if the enemy's piece has to go first
  function steer(g, w, u) {
    const f = field(g, u), cost = w.cost[u.s]; let c = at(u.x, u.z), out = null;
    for (let i = 0; i < 8 && f[c] > 0; i++) {
      const x = c % COLS, z = Math.floor(c / COLS); let best = 2e9, n = -1;
      for (const [dx, dz, len] of SIDE) {
        const a = x + dx, b = z + dz, q = a + b * COLS; if (a < 0 || b < 0 || a >= COLS || b >= ROWS || !cost[q] || f[q] >= 1e9) continue;
        if (len === 7 && !(soft(cost[x + b * COLS]) && soft(cost[a + z * COLS]))) continue;
        const v = f[q] + len * cost[q]; if (v < best) { best = v; n = q; }
      }
      if (n < 0) break; const p = mid(n); if (cost[n] === 120) return out || { wall: w.at.get(n) };
      if (out && !clear(w, u.s, u, p.x, p.z)) break; out = p; c = n; if (cost[n] !== OPEN) break;
    }
    return out;
  }

  // ---------- moves ----------
  /* { t: 'attack', u: [ids], id: an enemy troop or piece },
     { t: 'move', u: [ids], i: spot } or { t: 'move', u: [ids], c: square } (run: true: without stopping to fight),
     both with q: true: after what they are doing now, { t: 'stance', u: [ids], hold: true or false }, { t: 'up', c: square of a piece },
     { t: 'train', i: spot, k: troop } or, wherever the queue is shortest, { t: 'train', k: troop }, { t: 'cancel', i: spot, n: place in the queue },
     { t: 'rally', i: spot } or { t: 'rally', c: square }: where new troops go, { t: 'rally' }: they stay where they were trained,
     { t: 'send', i: spot, n: how many (0: all) }, { t: 'age' }, { t: 'pick', n: which upgrade }, { t: 'power', i: spot } or { t: 'power', c: square },
     { t: 'build', k: piece, c: square }, { t: 'remove', c }, { t: 'bridge', c }, { t: 'trench', c }, { t: 'burn', c: any square of the forest }
     why() says why a move is not possible right now, or '' if it is. Moves from the other player come through here too. */
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const baseOf = (g, s) => ({ x: g.spots[s].x + (s ? 1 : -1) * R(g, s).back, z: 0, r: R(g, s).base }), inBase = (g, s, p) => { const b = baseOf(g, s); return dist(b, p) < b.r; };      // nobody but its owner builds in a base, whoever holds the spots next to it
  const onLand = (g, s, p) => { const r = R(g, s); return inBase(g, s, p) || (!inBase(g, 1 - s, p) && g.spots.some((q, i) => i > 1 && q.o === s && dist(q, p) < r.land)); };
  // where a troop is trained if the player doesn't say: the shortest queue, and of those the nearest to the meeting point
  function where(g, s) {
    const q = g.players[s].rally, to = q ? q.i === undefined ? mid(q.c) : g.spots[q.i] : g.spots[s]; let best = -1, len = 5, far = 0;
    g.spots.forEach((p, i) => { if (p.o !== s || (p.k !== 'hq' && p.k !== 'barracks')) return; const d = dist(p, to); if (p.q.length < len || (best >= 0 && p.q.length === len && d < far)) { best = i; len = p.q.length; far = d; } }); return best;
  }
  const full = (g, s, c) => c && c.t === 'train' && c.i === undefined ? { t: 'train', k: c.k, i: where(g, s) } : c;
  const powerless = (g, s) => { const r = R(g, s), me = g.players[s]; return !r.power ? 'No power' : me.age < r.power.age ? 'Needs ' + r.ages[r.power.age].name : me.cool > 0 ? 'Ready in ' + Math.ceil(me.cool) + 's' : ''; };
  function why(g, s, c) {
    if (g.over || !c || typeof c !== 'object') return 'The match is over'; c = full(g, s, c); if (c.i === -1 && c.t === 'train') return 'Every queue is full';
    const r = R(g, s), me = g.players[s], p = g.spots[c.i], poor = n => me.gold < n ? 'Not enough gold' : '';
    if (c.t === 'age') { const i = me.age + 1; return !r.ages[i] ? 'Last age reached' : me.aging ? 'Already advancing' : poor(price.age(g, s, i)); }
    if (c.t === 'pick') { const i = picking(g, s); return !i ? 'Nothing to pick' : Number.isInteger(c.n) && r.paths[i][c.n] ? '' : 'No such upgrade'; }
    if (c.t === 'rally' && c.i === undefined && c.c === undefined) return '';
    if (c.t === 'move' || c.t === 'stance' || c.t === 'attack' || c.t === 'rally') {
      if (c.t !== 'rally' && (!Array.isArray(c.u) || !c.u.length || c.u.length > 400 || !c.u.every(Number.isInteger))) return 'No troops selected';
      if (c.t === 'attack') return Number.isInteger(c.id) && (g.units.some(q => q.id === c.id && q.s !== s) || g.pieces.some(q => q.id === c.id && q.s !== s)) ? '' : 'It is gone already';
      if (c.t === 'stance') return typeof c.hold === 'boolean' ? '' : 'Hold or not?';
      return c.i !== undefined ? Number.isInteger(c.i) && p ? '' : 'No such spot' : Number.isInteger(c.c) && c.c >= 0 && c.c < CELLS && !HOUSE[c.c] && !(WATER[c.c] && !ways(g).at.has(c.c)) && !(WOOD[c.c] >= 0 && g.fire[WOOD[c.c]] !== 0) ? '' : 'They can\'t stand there';
    }
    if (c.t === 'build' || c.t === 'remove' || c.t === 'up' || c.t === 'bridge' || c.t === 'trench' || c.t === 'burn') {
      if (!Number.isInteger(c.c) || c.c < 0 || c.c >= CELLS) return 'Off the map'; const q = mid(c.c), w = ways(g), there = w.at.get(c.c);
      if (c.t === 'remove') return there && there.s === s ? '' : 'Nothing of yours here';
      if (c.t === 'up') return !there || there.s !== s || there.k === 'bridge' ? 'Nothing of yours here' : !r.levels[there.lv + 1] ? 'Highest level' : poor(price.up(g, s, there));
      if (c.t === 'build') {
        if (!has(r.pieces, c.k)) return 'No such piece'; if (me.age < r.pieces[c.k].age) return 'Needs ' + r.ages[r.pieces[c.k].age].name; if (!opened(g, s, c.k)) return 'Needs an upgrade you didn\'t pick'; if (inBase(g, 1 - s, q)) return 'Only the other player can build in their base'; if (r.pieces[c.k].base && !inBase(g, s, q)) return 'Only in your own base'; if (!onLand(g, s, q)) return 'Not your land';
        if (r.pieces[c.k].limit && owned(g, s, c.k) >= r.pieces[c.k].limit) return 'You can have only ' + r.pieces[c.k].limit + ' of these';
        if (there || HOUSE[c.c] || WATER[c.c] || w.ditch[c.c] || (WOOD[c.c] >= 0 && g.fire[WOOD[c.c]] !== 0)) return 'Something is in the way';
        if (g.pieces.filter(a => a.s === s && a.k !== 'bridge').length >= r.most) return 'You have ' + r.most + ' pieces already';
        return g.units.some(u => u.s !== s && dist(u, q) < 3) ? 'Enemy troops are too close' : poor(price.piece(g, s, c.k));
      }
      if (inBase(g, 1 - s, q)) return 'Only the other player can build in their base';
      if (g.spots.some(a => a.o === 1 - s && dist(a, q) < 12.5)) return 'Too close to an enemy spot';
      if (c.t === 'bridge') return !WATER[c.c] ? 'Only on a stream' : there ? 'There is a bridge' : poor(price.tool(g, s, 'bridge'));
      if (c.t === 'burn') return WOOD[c.c] < 0 || g.fire[WOOD[c.c]] === 0 ? 'Only on a forest' : g.fire[WOOD[c.c]] > 0 ? 'Already burning' : poor(price.tool(g, s, 'burn'));
      return there || HOUSE[c.c] || WATER[c.c] || w.ditch[c.c] || (WOOD[c.c] >= 0 && g.fire[WOOD[c.c]] !== 0) ? 'Something is in the way' : poor(price.tool(g, s, 'trench'));
    }
    if (c.t === 'power' && r.power && r.power.kind === 'rush') return powerless(g, s);
    if (c.t === 'power' && c.i === undefined ? !Number.isInteger(c.c) || c.c < 0 || c.c >= CELLS : !Number.isInteger(c.i) || !p) return 'No such spot';
    if (c.t === 'send') return Number.isInteger(c.n) && c.n >= 0 ? '' : 'How many?';
    if (c.t === 'power') return powerless(g, s) || (r.power.kind === 'call' && inBase(g, 1 - s, p || mid(c.c)) ? 'Not in the enemy base' : r.power.kind === 'call' && !p && !open(ways(g), s, c.c) ? 'They can\'t stand there' : '');
    if (c.t === 'cancel') return p.o === s && Number.isInteger(c.n) && c.n >= 0 && c.n < p.q.length ? '' : 'Nothing to cancel';
    if (c.t !== 'train') return 'Unknown move';
    if (p.o !== s) return 'Not your spot'; if (!has(r.troops, c.k) || r.troops[c.k].free || (p.k !== 'hq' && p.k !== 'barracks')) return 'Can\'t train that here';
    const T = r.troops[c.k];
    return me.age < T.age ? 'Needs ' + r.ages[T.age].name : !opened(g, s, c.k) ? 'Needs an upgrade you didn\'t pick' : T.limit && g.units.filter(u => u.s === s && u.k === c.k).length + g.spots.reduce((n, q) => n + (q.o === s ? q.q.filter(k => k === c.k).length : 0), 0) >= T.limit ? 'You can have only ' + T.limit : held(g, s, 'forge') < (T.forges || 0) ? 'Hold ' + T.forges + ' forges' : p.q.length >= 5 ? 'Queue is full' : count(g, s) >= room(g, s) ? 'Army is full' : poor(price.troop(g, s, c.k));
  }
  function put(g, s, k, c, hp, t) { g.pieces.push(Object.assign({ id: g.id++, s, k, c, hp, max: hp, t, b: g.n, lv: 0, cd: 0, used: 0 }, mid(c))); g.ver++; }
  const wallish = P => P.solid && !P.dmg && !P.heal && !P.base;
  const worth = (g, s, q) => { let n = price.piece(g, s, q.k, R(g, s).pieces[q.k].more ? Math.max(0, owned(g, s, q.k) - 1) : 0); for (let i = 0; i < q.lv; i++) n += price.up(g, s, { k: q.k, lv: i }); return n; };     // what a piece has cost so far
  function begin(u, o) { u.run = !!o.run; if (o.id) { u.aim = o.id; return; } u.aim = 0; u.to = Number.isInteger(o.i) ? o.i : -1; u.c = u.to < 0 ? o.c : 0; u.slot = o.slot; }      // what a troop does now
  const there = (g, u) => !u.aim && (u.to >= 0 ? g.spots[u.to].o === u.s && dist(u, g.spots[u.to]) < NEAR : dist(u, mid(u.c)) < 6);      // done with it?
  function command(g, s, c) {
    if (why(g, s, c)) return false; c = full(g, s, c);
    const r = R(g, s), me = g.players[s], p = g.spots[c.i];
    if (c.t === 'age') { me.gold -= price.age(g, s, me.age + 1); me.aging = r.ages[me.age + 1].time * M(g, s, 'ageTime'); }
    else if (c.t === 'pick') {
      const i = picking(g, s), up = r.paths[i][c.n].mult.wallHp || 1; me.paths[i] = c.n;
      for (const q of g.pieces) if (q.s === s && q.k !== 'bridge' && wallish(r.pieces[q.k])) { q.hp *= up; q.max *= up; }
    }
    else if (c.t === 'rally') me.rally = c.i !== undefined ? { i: c.i } : c.c !== undefined ? { c: c.c } : null;
    else if (c.t === 'cancel') { me.gold += price.troop(g, s, p.q[c.n]); p.q.splice(c.n, 1); me.tally.trained--; if (!c.n) p.t = 0; }
    else if (c.t === 'train') { me.gold -= price.troop(g, s, c.k); p.q.push(c.k); me.tally.trained++; }
    else if (c.t === 'build') { const P = r.pieces[c.k]; me.tally.built++; me.gold -= price.piece(g, s, c.k); put(g, s, c.k, c.c, P.hp * age(g, s).power * M(g, s, 'buildHp') * (wallish(P) ? M(g, s, 'wallHp') : 1), r.buildTime); }
    else if (c.t === 'remove') { const q = ways(g).at.get(c.c); me.gold += (q.k === 'bridge' ? price.tool(g, s, 'bridge') : worth(g, s, q)) / 2 * q.hp / q.max; g.pieces = g.pieces.filter(a => a !== q); g.ver++; }
    else if (c.t === 'up') { const q = ways(g).at.get(c.c), x = r.levels[q.lv + 1].hp / r.levels[q.lv].hp; me.gold -= price.up(g, s, q); q.lv++; q.hp *= x; q.max *= x; q.t = Math.max(q.t, 1); }
    else if (c.t === 'move' || c.t === 'attack') {
      const ids = new Set(c.u); let n = 0; for (const u of g.units) if (u.s === s && ids.has(u.id)) {
        const o = c.t === 'attack' ? { id: c.id } : { i: c.i, c: c.c, run: c.run === true, slot: n++ };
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
    else if (c.t === 'send') { const mine = g.units.filter(u => u.s === s && (u.to !== c.i || u.aim)).map(u => [dist(u, p), u]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id); for (const [, u] of c.n ? mine.slice(0, c.n) : mine) { u.to = c.i; u.aim = 0; u.run = false; u.then = []; } }
    return true;
  }

  // ---------- one step ----------
  const hitHq = (g, p, n) => { p.hp = Math.max(0, p.hp - n * (R(g, p.o).spots.hq.armor || 1)); };
  function step(g) {
    g.shots = []; if (g.over) return; g.n++;
    for (const s of [0, 1]) {
      const me = g.players[s]; const won = income(g, s) * DT; me.gold += won; me.tally.earned += won; me.cool = Math.max(0, me.cool - DT); me.rush = Math.max(0, me.rush - DT);
      if (me.aging > 0) { me.aging -= DT; if (me.aging <= 0) { me.aging = 0; me.age++; } }
    }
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
    const w = ways(g), side = [0, 1].map(s => { const r = R(g, s), o = R(g, 1 - s), rush = g.players[s].rush > 0 ? r.power : null, seen = g.units.filter(u => u.s !== s && !(o.troops[u.k].hides && !(u.shown > 0))), mates = g.units.filter(u => u.s === s); return { force: might(g, s) * M(g, s, 'troopDmg') * (rush ? rush.dmg : 1), speed: M(g, s, 'troopSpeed') * (rush ? rush.speed : 1), storms: g.storms.filter(a => a.s !== s), storm: o.power,
      auras: [...mates.filter(u => r.troops[u.k].aura).map(u => ({ x: u.x, z: u.z, a: r.troops[u.k].aura })), ...g.pieces.filter(p => p.s === s && p.t <= 0 && p.k !== 'bridge' && r.pieces[p.k].aura).map(p => ({ x: p.x, z: p.z, a: r.pieces[p.k].aura }))], gun: age(g, s).power * M(g, s, 'turretDmg'), heal: M(g, s, 'heal'), mates, foes: seen, marks: g.pieces.filter(p => p.s !== s && !(p.k !== 'bridge' && R(g, p.s).pieces[p.k].hides)), find: new Map([...seen, ...g.pieces].filter(q => q.s !== s && q.hp > 0).map(q => [q.id, q])), guns: g.pieces.filter(p => p.s !== s && p.k !== 'bridge' && R(g, p.s).pieces[p.k].range && R(g, p.s).pieces[p.k].dmg), r }; });
    for (let i = 0, n = g.units.length; i < n; i++) { const u = g.units[g.n % 2 ? i : n - 1 - i]; act(g, w, u, side[u.s]); }   // take turns at going first, or one side wins more
    apart(g, w); for (const u of g.units) { const q = R(g, u.s).troops[u.k].heals; if (q && u.hp > 0) for (const e of side[u.s].mates) if (e.hp > 0 && e.hp < e.max && e !== u && dist(e, u) < q.range) e.hp = Math.min(e.max, e.hp + q.hp * DT * side[u.s].heal); }
    for (const p of g.pieces) if (p.k !== 'bridge') work(g, p, side[p.s]);
    g.spots.forEach((p, i) => hold(g, p, i, side));
    for (const u of g.units) if (u.hp <= 0) { const o = 1 - u.s, won = R(g, o).loot * (R(g, u.s).troops[u.k].cost || 0) * M(g, o, 'loot'); g.players[u.s].tally.lost++; g.players[o].gold += won; g.players[o].tally.earned += won; } g.units = g.units.filter(u => u.hp > 0);
    if (g.pieces.some(p => p.hp <= 0)) { g.pieces = g.pieces.filter(p => p.hp > 0); g.ver++; }
    // no time limit: a match goes on until a headquarters falls
    const a = g.spots[0], b = g.spots[1]; if (a.hp <= 0 || b.hp <= 0) { g.over = true; g.winner = a.hp > 0 ? 0 : b.hp > 0 ? 1 : -1; }
  }
  // these run many times a step, so they work the distance out in place
  // troops that fly go straight; nothing on the ground stops them
  const nearest = (u, list, far) => { let out = null, best = far * far; const x = u.x, z = u.z; for (const e of list) { if (e.hp <= 0) continue; const a = e.x - x, b = e.z - z, d = a * a + b * b; if (d < best) { best = d; out = e; } } return out; };
  function act(g, w, u, me) {
    if (u.aim && !me.find.has(u.aim)) { u.aim = 0; u.to = -1; u.c = at(u.x, u.z); u.slot = 0; }      // it is gone: wait here
    if (u.then.length && there(g, u)) begin(u, u.then.shift()); if (u.run && there(g, u)) u.run = false;
    const prey = u.aim ? me.find.get(u.aim) : null; if (prey) { u.to = -1; u.c = at(prey.x, prey.z); }
    const T = me.r.troops[u.k], goal = prey || goalOf(g, u), hq = g.spots[1 - u.s], px = u.x, pz = u.z; u.cd = Math.max(0, u.cd - DT); if (u.hp <= 0) return;
    const foe = nearest(u, me.foes, Math.max(T.range, 10)), close = foe && dist(u, foe) <= T.range; let fast = 1, hard = 1;
    for (const q of me.auras) if (dist(u, q) < q.a.range) { fast = Math.max(fast, q.a.speed); hard = Math.max(hard, q.a.dmg); } for (const q of me.storms) if (dist(u, q) < me.storm.radius) fast *= me.storm.slow;      // the strongest aura counts, not all of them together
    if (T.hides) { u.shown = Math.max(0, u.shown - DT); if (nearest(u, me.foes, 6) || nearest(u, me.guns, 6)) u.shown = 1; }
    const v0 = T.speed * me.speed * fast * DT; let mark = close ? foe : dist(u, hq) < T.range + 3 ? hq : null, go = (!close || !!T.moves) && !(mark === hq && goal === hq);
    if (go && T.breaks && !u.run && !prey && !mark) { mark = nearest(u, me.guns, T.range); if (mark) go = false; }      // siege troops stop and shell a gun from where they are
    if (u.run) { mark = null; go = true; } else if (prey) { go = dist(u, prey) > T.range; if (!go) mark = prey; }      // on the way it shoots at others, but keeps going
    if (go) {
      let { x, z } = prey || placeOf(g, u);
      if (foe && !prey && !mark && !u.hold && !u.run && clear(w, u.s, u, foe.x, foe.z)) { x = foe.x; z = foe.z; }
      else if (!T.flies && !clear(w, u.s, u, x, z)) { const q = steer(g, w, u); if (q && q.wall) { if (dist(u, q.wall) < Math.max(3, T.range)) { mark = mark || q.wall; go = false; } else { x = q.wall.x; z = q.wall.z; } } else if (q) { x = q.x; z = q.z; } }
      const dx = x - u.x, dz = z - u.z, d = Math.sqrt(dx * dx + dz * dz), on = at(u.x, u.z), v = v0 * (T.flies ? 1 : w.ditch[on] ? me.r.tools.trench.speed : w.cost[u.s][on] === 5 ? R(g, 1 - u.s).pieces[w.at.get(on).k].slow : w.cost[u.s][on] === 100 ? .35 : 1);     // over their own walls they climb
      if (T.flies) { if (d > .3) { u.x += dx / d * Math.min(v, d); u.z += dz / d * Math.min(v, d); } }
      else if (go && d > .3) {
        shift(w, u, dx / d * Math.min(v, d), dz / d * Math.min(v, d));
        for (const p of g.spots) { const ex = u.x - p.x, ez = u.z - p.z; if (ex * ex + ez * ez > 36) continue; const e = Math.sqrt(ex * ex + ez * ez), R0 = round(p.k); if (e < R0 && e > 0) { const nx = (u.x - p.x) / e, nz = (u.z - p.z) / e; shift(w, u, p.x + nx * R0 - nz * v * .7 - u.x, p.z + nz * R0 + nx * v * .7 - u.z); } }   // walk round buildings
      }
      const c = at(u.x, u.z), t = w.at.get(c), P = t && t.s !== u.s && t.k !== 'bridge' && R(g, t.s).pieces[t.k];
      if (P && P.uses && !T.flies && t.t <= 0 && u.trap !== t.id && t.hp > 0) { u.trap = t.id; const n = P.dmg * age(g, t.s).power * R(g, t.s).levels[t.lv].power; if (P.splash) { for (const q of me.mates) if (dist(q, t) < P.splash) q.hp -= n; g.shots.push({ boom: P.splash, x: t.x, z: t.z }); } else u.hp -= n; if (++t.used >= P.uses) t.hp = 0; }
    }
    if (!mark && !u.run) mark = nearest(u, me.guns, T.range); const mx = u.x - px, mz = u.z - pz;
    if (!mark && !u.run && mx * mx + mz * mz < v0 * v0 * .04) mark = nearest(u, me.marks, T.range);      // standing around: take apart whatever is near
    if (mark && u.cd <= 0) { u.cd = T.rate; if (T.hides) u.shown = 2; if (mark === hq) hitHq(g, hq, T.dmg * me.force * hard * T.siege); else { const n = T.dmg * me.force * hard; if (mark.lv !== undefined) mark.hp -= n * (T.breaks || 1); else for (const q of T.splash ? me.foes : [mark]) if (q === mark || dist(q, mark) < T.splash) q.hp -= n * ((T.strong && T.strong[role(g, q.s, q.k)]) || 1); } g.shots.push({ s: u.s, id: u.id, k: u.k, x: u.x, z: u.z, tx: mark.x, tz: mark.z, on: mark.id || 0, splash: T.splash || 0 }); }
  }
  function apart(g, w) {                              // nobody stands inside somebody else
    const a = g.units, nudge = (u, x, z) => { if (open(w, u.s, at(u.x + x, u.z + z))) { u.x += x; u.z += z; } };
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const p = a[i], q = a[j], x = q.x - p.x, z = q.z - p.z; if (x > 1.3 || x < -1.3 || z > 1.3 || z < -1.3) continue;
      const d = Math.sqrt(x * x + z * z); if (d >= 1.3) continue;
      const k = (1.3 - d) * .15, nx = d > .001 ? x / d : 1, nz = d > .001 ? z / d : 0; nudge(p, -nx * k, -nz * k); nudge(q, nx * k, nz * k);
    }
    for (const u of a) { u.x = Math.max(.01 - W, Math.min(W - .01, u.x)); u.z = Math.max(.01 - H, Math.min(H - .01, u.z)); }
  }
  function shoot(g, p, P, s, times, me) {
    p.cd = Math.max(0, p.cd - DT); if (p.cd > 0) return; const e = nearest(p, me.foes, P.range); if (!e) return;
    p.cd = P.rate; const n = P.dmg * times * me.gun; if (P.splash) { for (const q of me.foes) if (dist(q, e) < P.splash) q.hp -= n; } else e.hp -= n; g.shots.push({ s, id: p.id || 0, k: p.k, x: p.x, z: p.z, high: true, tx: e.x, tz: e.z, on: e.id, splash: P.splash || 0 });
  }
  function work(g, p, me) {
    if (p.t > 0) { p.t = Math.max(0, p.t - DT); return; } const P = me.r.pieces[p.k]; if (p.hp <= 0) return;
    if (P.dmg && P.range) shoot(g, p, P, p.s, me.r.levels[p.lv].power, me);
    if (P.repair) for (const q of g.pieces) if (q.s === p.s && q.hp > 0 && q.hp < q.max && dist(q, p) < P.range) q.hp = Math.min(q.max, q.hp + P.repair * me.heal * me.r.levels[p.lv].power * DT);
    if (P.heal) for (const u of g.units) if (u.s === p.s && u.hp > 0 && dist(u, p) < P.range) u.hp = Math.min(u.max, u.hp + P.heal * me.heal * me.r.levels[p.lv].power * DT);
  }
  function hold(g, p, i, side) {
    const here = [0, 0]; for (const u of g.units) { const x = u.x - p.x, z = u.z - p.z; if (u.hp > 0 && x * x + z * z < NEAR * NEAR) here[u.s]++; }
    if (p.o >= 0) {
      const s = p.o, r = R(g, s), own = r.spots[p.k];
      if (own.guns) shoot(g, p, own.gun, s, own.guns, side[s]);
      if (own.heal) { for (const u of g.units) if (u.s === s && u.hp > 0 && dist(u, p) < NEAR + 1) u.hp = Math.min(u.max, u.hp + own.heal * DT); if (p.hp > 0) p.hp = Math.min(p.max, p.hp + own.heal * DT); }
      if (p.q.length) { p.t += DT; if (p.t >= r.troops[p.q[0]].time * M(g, s, 'troopTime')) { p.t = 0; spawn(g, s, p.q.shift(), i); } } else p.t = 0;
      if (own.gives) { if (!g.units.some(u => u.k === own.gives && u.s === s)) p.hold += DT; if (p.hold >= own.hold) { p.hold = 0; spawn(g, s, own.gives, i); } }
    }
    if (i < 2) return;
    const s = here[0] && !here[1] ? 0 : here[1] && !here[0] ? 1 : -1;
    if (s >= 0 && s !== p.o) {
      const v = Math.min(here[s], 6) * 4 * DT * M(g, s, 'capture');
      if (p.by !== s) { p.cap -= v; if (p.cap <= 0) { p.cap = 0; p.by = s; } } else if ((p.cap += v) >= 100) {
        p.o = s; p.cap = 0; p.by = -1; p.q = []; p.t = 0; p.hold = 0;
        for (const q of g.pieces) if (q.k !== 'bridge' && !onLand(g, q.s, q)) q.hp = 0;      // what stood on that land falls down
      }
    } else if (!(here[0] && here[1])) p.cap = Math.max(0, p.cap - 5 * DT);
  }

  // ---------- for the connection: are both sides still the same? ----------
  function check(g) { let h = g.n | 0; const mix = v => { h = Math.imul(h ^ Math.round(v * 1000), 16777619); }; mix(g.ver); for (const p of g.players) { mix(p.gold); mix(p.age); mix(p.cool); mix(p.rush); mix(p.rally ? p.rally.i === undefined ? p.rally.c + 100 : p.rally.i : -1); p.paths.forEach(mix); } for (const a of g.storms) { mix(a.x); mix(a.t); } for (const p of g.spots) { mix(p.o); mix(p.hp); mix(p.cap); } for (const p of g.pieces) { mix(p.c); mix(p.hp); mix(p.lv); } for (const u of g.units) { mix(u.id); mix(u.x); mix(u.z); mix(u.hp); mix(u.aim); mix(u.run ? 1 : 0); mix(u.then.length); } return h; }

  // ---------- a player to practise against: the moves it wants to make now. It only plays against one person, so it may use Math.random ----------
  /* A plan for each match. farms: how many it wants, army: troops it wants before each new age, guns: in each age, go: troops it attacks with,
     group: how many take a spot, spots: how many it wants. level 0 to 2: how often it thinks, and whether it trains what beats your army. */
  const PLANS = [{ farms: 5, army: [12, 20], guns: 1, go: 28, group: 4, spots: 12 }, { farms: 12, army: [14, 26], guns: 2, go: 45, group: 4, spots: 9 }, { farms: 8, army: [12, 24], guns: 5, go: 45, group: 4, spots: 7 }, { farms: 5, army: [16, 28], guns: 2, go: 38, group: 4, spots: 16 }], EASY = { farms: 3, army: [20, 30], guns: 1, go: 26, group: 4, spots: 5 }, minds = new WeakMap();
  function bot(g, s, level = 1, plan) {
    const any = a => a[Math.floor(Math.random() * a.length)]; if (!minds.has(g)) minds.set(g, {}); const all = minds.get(g), B = all[s] || (all[s] = { plan: plan || (level === 2 ? any(PLANS.slice(1)) : level ? any(PLANS) : EASY), push: false }), P = B.plan, out = [];
    if (Math.random() < [.6, .4, 0][level]) return out;
    const r = R(g, s), me = g.players[s], mine = g.units.filter(u => u.s === s), foes = g.units.filter(u => u.s !== s), n = count(g, s), home = g.spots[s], b = baseOf(g, s), f = s ? -1 : 1, kinds = Object.keys(r.troops).filter(k => !r.troops[k].free && r.troops[k].age <= me.age && opened(g, s, k)), T = u => r.troops[u.k];
    let gold = me.gold; const ok = (c, cost = 0) => { if (gold < cost || why(g, s, c)) return false; gold -= cost; out.push(c); return true; }, build = (k, c) => ok({ t: 'build', k, c }, price.piece(g, s, k));
    const earns = Object.keys(r.pieces).filter(k => r.pieces[k].income && r.pieces[k].age <= me.age), anywhere = k => { const p = any(g.spots.filter(q => q.o === s)), a = Math.random() * 6.283, d = 9 + Math.random() * 6; return r.pieces[k] && build(k, at(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d)); }, put2 = k => r.pieces[k] && (r.pieces[k].base || Math.random() < .6 ? inside(k) : anywhere(k));
    const inside = k => { const a = Math.random() * 6.283, d = Math.random() * 38; return r.pieces[k] && build(k, at(b.x + Math.cos(a) * d, b.z + Math.sin(a) * d)); };
    const age = picking(g, s); if (age) ok({ t: 'pick', n: Math.floor(Math.random() * r.paths[age].length) });
    // gold: farms first, then the next age, then troops; guns and the rest in between
    const farms = earns.reduce((v, k) => v + owned(g, s, k), 0), early = n >= 5 && farms < Math.min(P.farms, 2 + Math.floor(g.n / 600)); if (early) put2(any(earns));
    const next = r.ages[me.age + 1], saving = next && !me.aging && n >= (P.army[me.age] || 30); if (saving) ok({ t: 'age' }, price.age(g, s, me.age + 1));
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
    if (idle.length >= P.group) { const want = g.spots.map((p, i) => [dist(p, home) + near(p, 14) * 12 + (p.o === 1 - s ? 20 : 0), i]).filter(q => q[1] > 1 && g.spots[q[1]].o !== s && !mine.some(u => u.to === q[1])).sort((a, c) => a[0] - c[0]).slice(0, 2); if (want.length && (held < P.spots || Math.random() < .1)) { const i = any(want)[1]; ok({ t: 'move', u: ids(idle.sort((a, c) => dist(a, g.spots[i]) - dist(c, g.spots[i])).slice(0, P.group + me.age * 2)), i }); } }
    return out;
  }
  root.Sim = { DT, W, H, C, COLS, CELLS, NEAR, MAP, WATER, WOOD, FORESTS, at, mid, create, step, command, why, allowed: (g, s, c) => !why(g, s, c), check, save: g => JSON.stringify(g), load: t => JSON.parse(t), rules: R, income, held, count, price, picking, opened, role, grown, placeOf, onLand, inBase, baseOf, PLANS, owned, room, dist, bot };
})(typeof window === 'undefined' ? globalThis : window);
