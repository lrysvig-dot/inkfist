// How walls, gates and towers join up with what stands next to them. Only for show.
// A mask says where to: 1 east, 2 west, 4 south, 8 north, 16 south-east, 32 north-west, 64 north-east, 128 south-west
(function () {
  'use strict';
  const COLS = window.Sim.COLS, ROWS = window.Sim.CELLS / COLS, WALLS = new Set(['wall', 'steel', 'fort', 'gate']), SIDES = [[1, 1, 0], [2, -1, 0], [4, 0, 1], [8, 0, -1]], CORNERS = [[16, 1, 1], [32, -1, -1], [64, 1, -1], [128, -1, 1]], BACK = { 1: 2, 2: 1, 4: 8, 8: 4, 16: 32, 32: 16, 64: 128, 128: 64 };
  const count = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
  // 2: a wall or gate, 1: a tower, 0: another solid building, -1: nothing that walls join
  const sort = (k, P) => WALLS.has(k) ? 2 : !P || !P.solid ? -1 : P.dmg ? 1 : 0;
  /* list: [{ c: square, s: side, k: what it is }], rules: (side, k) gives its rules */
  function make(list, rules) {
    const all = new Map(); for (const p of list) { const t = sort(p.k, rules(p.s, p.k)); if (t >= 0) all.set(p.c, { s: p.s, t, k: p.k }); }
    const at = (c, dx, dz, s, least) => { const x = c % COLS + dx, z = Math.floor(c / COLS) + dz; if (x < 0 || z < 0 || x >= COLS || z >= ROWS) return null; const q = all.get(x + z * COLS); return q && q.s === s && q.t >= least ? q : null; };
    // straight on first; over a corner only if nothing joins the two already
    function strong(c, s, least) { let m = 0; for (const [b, x, z] of SIDES) if (at(c, x, z, s, least)) m |= b; for (const [b, x, z] of CORNERS) if (at(c, x, z, s, least) && !at(c, x, 0, s, 1) && !at(c, 0, z, s, 1)) m |= b; return m; }
    function wall(c, s) {                             // a wall that would end here runs on to a building next to it
      const m = strong(c, s, 1); if (count(m) > 1) return m; const near = SIDES.filter(([b, x, z]) => !(m & b) && at(c, x, z, s, 0)); const go = near.find(([b]) => m & BACK[b]) || near[0]; return go ? m | go[0] : m;
    }
    return { all,
      mask(c, s, k) { const t = WALLS.has(k) ? 2 : (all.get(c) || { t: -1 }).t; if (t === 2) return wall(c, s); if (t === 1) return strong(c, s, 2); if (t < 0) return 0; let m = 0; for (const [b, x, z] of SIDES) if (at(c, x, z, s, 2) && wall(c + x + z * COLS, s) & BACK[b]) m |= b; return m; },
      // what kind of wall comes in there, for the piece of wall that fills the gap
      kind(c, s, m) { for (const [b, x, z] of SIDES.concat(CORNERS)) if (m & b) { const q = at(c, x, z, s, 2); if (q && q.k !== 'gate') return q.k; } return 'wall'; } };
  }
  /* which way a gate stands between its neighbours: [its turn, the neighbours on that line], the rest gets a piece of wall */
  const LINES = [[12, 0], [3, Math.PI / 2], [48, Math.PI / 4], [192, Math.PI * 3 / 4]];
  function gate(mask, r = 0) { let best = null, n = 0; for (const q of LINES) { const c = count(mask & q[0]); if (c > n) { n = c; best = q; } } return best ? { ry: best[1], line: best[0] } : { ry: r % 2 ? Math.PI / 2 : 0, line: 0 }; }
  /* the squares of a row from a to b: along the corners first, then straight on, like a wall is drawn */
  function row(a, b) { let x = a % COLS, z = Math.floor(a / COLS); const X = b % COLS, Z = Math.floor(b / COLS), out = [a]; while ((x !== X || z !== Z) && out.length < 120) { x += Math.sign(X - x); z += Math.sign(Z - z); out.push(x + z * COLS); } return out; }
  window.Joins = { make, gate, row, WALLS, count };
})();
