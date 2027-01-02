/* Fog of war: what my side sees now, what it has seen before, and how the other side's buildings looked when it last saw them.
   Only for show: the match itself knows nothing about it, so both players still play exactly the same match.
   watch(g, me, eyes): look again. eyes: [x, z, how far]. Returns the places that came into sight.
   pieces, spots: what I may be shown. Mine and what is in sight are the real thing, the rest is how I remember it. */
(function () {
  'use strict';
  const S = window.Sim, T = window.THREE, N = 2, W = S.COLS * N, H = S.CELLS / S.COLS * N, ONE = S.C / N, EDGE = 5, AROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];      // N: dots to a square
  window.Fog = function () {
    const now = new Uint8Array(W * H), ever = new Uint8Array(W * H), real = new Float32Array(W * H * 2), dots = new Uint8Array(W * H * 2), map = new T.DataTexture(dots, W, H, T.RGFormat); map.minFilter = map.magFilter = T.LinearFilter; map.unpackAlignment = 1;
    const old = new Map(), uniforms = { war: { value: map }, warOn: { value: 0 }, land: { value: new T.Vector2(S.W * 2, S.H * 2) } }; let shown = [], spots = [], ages = [], open = false, still = false, looks = 0;
    const at = (x, z) => { const a = Math.floor((x + S.W) / ONE), b = Math.floor((z + S.H) / ONE); return a < 0 || b < 0 || a >= W || b >= H ? -1 : b * W + a; };
    const api = {
      uniforms, W, H, now, ever, get pieces() { return shown; }, get spots() { return spots; }, get looks() { return looks; }, get open() { return open; },
      /* is this place in sight, and was it ever */ sees(x, z) { const i = at(Math.max(-S.W + .1, Math.min(S.W - .1, x)), Math.max(-S.H + .1, Math.min(S.H - .1, z))); return open || (i >= 0 && now[i] > 127); }, knows(x, z) { const i = at(x, z); return open || (i >= 0 && ever[i] > 127); },
      /* nothing there was ever seen, so nobody can tell whether it is drawn: saves a lot of work */ blank(x, z, r) { if (open || !uniforms.warOn.value) return false; for (const [a, b] of AROUND) { const i = at(Math.max(-S.W + .1, Math.min(S.W - .1, x + a * r)), Math.max(-S.H + .1, Math.min(S.H - .1, z + b * r))); if (dots[i * 2 + 1] > 0 || ever[i] > 0) return false; } return true; },
      /* the age a building had when I last saw it */ age: (p, real) => p.saw === undefined ? real : p.saw,
      start(g, me) { now.fill(0); ever.fill(0); real.fill(0); old.clear(); shown = []; open = false; still = false; looks++; uniforms.warOn.value = 1; spots = g.spots.map((p, i) => p.o === me || i < 2 ? p : Object.assign({}, p, { o: -1, lv: 0, fort: 0, cap: 0, saw: 0 })); ages = g.players.map(() => 0); if (spots[1 - me]) spots[1 - me] = Object.assign({}, g.spots[1 - me], { saw: 0 }); },
      stop() { uniforms.warOn.value = 0; shown = []; spots = []; old.clear(); },
      reveal() { open = true; },
      watch(g, me, eyes) {
        now.fill(0); const fresh = { spots: [], pieces: [] };
        for (const [x, z, r] of eyes) {
          const x0 = Math.max(0, Math.floor((x - r - EDGE + S.W) / ONE)), x1 = Math.min(W - 1, Math.floor((x + r + EDGE + S.W) / ONE)), y0 = Math.max(0, Math.floor((z - r - EDGE + S.H) / ONE)), y1 = Math.min(H - 1, Math.floor((z + r + EDGE + S.H) / ONE)), far = (r + EDGE / 2) * (r + EDGE / 2), close = Math.max(0, r - EDGE / 2), in2 = close * close;
          for (let b = y0; b <= y1; b++) { const dz = (b + .5) * ONE - S.H - z; for (let a = x0; a <= x1; a++) { const i = b * W + a; if (now[i] === 255) continue; const dx = (a + .5) * ONE - S.W - x, d = dx * dx + dz * dz; if (d >= far) continue; const v = d <= in2 ? 255 : Math.round(255 * (r + EDGE / 2 - Math.sqrt(d)) / EDGE); if (v > now[i]) now[i] = v; } }
        }
        for (let i = 0; i < now.length; i++) if (now[i] > ever[i]) ever[i] = now[i]; still = false;
        // the spots
        spots = g.spots.map((p, i) => { const last = spots[i]; if (p.o === me || api.sees(p.x, p.z)) { if (last !== p) { fresh.spots.push(i); delete p.saw; } return p; } return last && last !== p ? last : Object.assign({}, p, { saw: p.o < 0 ? 0 : g.players[p.o].age, cap: 0 }); });
        // the other side's buildings: seen now, or remembered until I see that they are gone
        const list = [], ids = new Set(); for (const p of g.pieces) { ids.add(p.id); if (p.s === me || api.sees(p.x, p.z)) { if (p.s !== me && old.get(p.id) !== p) { fresh.pieces.push(p.id); old.set(p.id, p); } list.push(p); } else { let q = old.get(p.id); if (!q) continue; if (q === p) old.set(p.id, q = Object.assign({}, p, { saw: g.players[p.s].age })); list.push(q); } }
        for (const [id, p] of old) if (!ids.has(id)) { if (api.sees(p.x, p.z)) old.delete(id); else { if (p.saw === undefined) { old.delete(id); continue; } list.push(p); } }
        if (list.length !== shown.length || list.some((p, i) => p !== shown[i])) { shown = list; looks++; }
        return fresh;
      },
      /* the mist opens and closes gently */
      draw(dt) { if (still) return; const k = Math.min(1, dt * 5); let moving = false; for (let i = 0; i < now.length; i++) { const a = open ? 255 : now[i], b = open ? 255 : ever[i], j = i * 2, p = real[j], q = real[j + 1]; if (p !== a) { real[j] = Math.abs(a - p) < 1.5 ? a : p + (a - p) * k; moving = true; dots[j] = real[j]; } if (q !== b) { real[j + 1] = Math.abs(b - q) < 1.5 ? b : q + (b - q) * k; moving = true; dots[j + 1] = real[j + 1]; } } if (moving) map.needsUpdate = true; else still = true; },
      /* at once, without the gentle part */ snap() { for (let i = 0; i < now.length; i++) { dots[i * 2] = real[i * 2] = now[i]; dots[i * 2 + 1] = real[i * 2 + 1] = ever[i]; } map.needsUpdate = true; }
    };
    return api;
  };
})();
