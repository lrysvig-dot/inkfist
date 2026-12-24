/* Paints each map's ground: grass, water, path, trees. Shapes come from Sim.MAPS, colours from here. */
(function () {
  'use strict';
  const S = window.Sim, K = 100;   // pixels per field unit
  const THEMES = {
    pond: { ground: '#86cf30', light: ['#95dc3c', '#a0e447'], dark: ['#78c128', '#6fb626'], blade: ['#5fa51f', '#a9ea55'],
      path: ['#7a5230', '#b9854a', '#c99a5e', '#a87540'], stone: ['#c5cbb9', '#a9b09e', '#dde2d2'], stoneEdge: '#4b5244', rim: '#5a9a1e',
      water: ['#e9dfa6', '#1f9fc0', '#2fc0d8', '#6fe3ec'], pad: ['#3f9a35', '#5cbb47'], leaf: ['#1f6b2e', '#2f8a38', '#46a83f', '#6cc64a'], leafEdge: '#134a22',
      flower: ['#ffffff', '#ffb3d1'], bits: 'flower', frame: ['#7b5230', '#5b3a20', '#f0cf6a'], shadow: .28, drift: '#ffffff' },
    bog: { ground: '#d98c2f', light: ['#e59d3b', '#eeae49'], dark: ['#c97a25', '#bb6b1f'], blade: ['#a65a18', '#f3bd5c'],
      path: ['#6d4326', '#dcb768', '#ebcb80', '#c79d50'], stone: ['#b98a5c', '#9b6f47', '#d0a273'], stoneEdge: '#5b3519', rim: '#a65a18',
      water: ['#8a5526', '#2c7f78', '#3fa392', '#8fdcc0'], pad: ['#7e8f2c', '#a3ad3a'], leaf: ['#9c2f1c', '#c9471f', '#e76f22', '#f79a2c'], leafEdge: '#65200f',
      flower: ['#c9471f', '#f7b23c'], bits: 'leaf', frame: ['#6a4a5c', '#4a3142', '#ffc15a'], shadow: .3, drift: '#f58a26' },
    marsh: { ground: '#2d6d79', light: ['#37808a', '#42909a'], dark: ['#26606e', '#205463'], blade: ['#1c4c5c', '#55a5a8'],
      path: ['#34405f', '#93a4bd', '#a9b9ce', '#7d8eab'], stone: ['#6b7a9c', '#56648a', '#8593b4'], stoneEdge: '#232c4a', rim: '#1c4c5c',
      water: ['#4a5f86', '#1b3f86', '#2a5bb0', '#79c6ff'], pad: ['#2f8d74', '#49b894'], leaf: ['#3a2a72', '#523a96', '#6d4fb8', '#8f6cd6'], leafEdge: '#221749',
      flower: ['#7dffd0', '#d9a8ff'], bits: 'glow', frame: ['#3f4a78', '#2a3159', '#9fe8ff'], shadow: .36, drift: '#fff27a' }
  };

  function paint(map) {
    const t = THEMES[map.id], c = document.createElement('canvas'), W = S.FIELD.w, D = S.FIELD.d, pts = map.track.pts;
    c.width = W * K; c.height = D * K;
    const g = c.getContext('2d'); g.scale(K, K); g.lineJoin = g.lineCap = 'round';
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
    const oval = (x, y, rx, ry, col, rot) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 7); g.fill(); };
    const offPath = (x, y, m) => pts.every(p => Math.hypot(p[0] - x, p[1] - y) > m);
    const inWater = (x, y, m) => map.water.some(w => Math.hypot((x - w[0]) / (w[2] + m), (y - w[1]) / (w[3] + m)) < 1);
    // wobbly closed outline, for hand-painted edges
    const wobble = (x, y, rx, ry, amt, col) => { const a = rnd() * 6, b = rnd() * 6; g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 60; i++) { const q = i / 60 * Math.PI * 2, k = 1 + amt * (Math.sin(q * 5 + a) + Math.sin(q * 8 + b) * .6); g.lineTo(x + Math.cos(q) * rx * k, y + Math.sin(q) * ry * k); } g.fill(); };

    // ground: soft patches, then blades of grass
    g.fillStyle = t.ground; g.fillRect(0, 0, W, D);
    for (let i = 0; i < 46; i++) wobble(rnd() * W, rnd() * D, .5 + rnd() * 1.6, .3 + rnd() * .9, .07, pick(i % 2 ? t.light : t.dark));
    for (let i = 0; i < 1500; i++) { const x = rnd() * W, y = rnd() * D, h = .07 + rnd() * .12; g.globalAlpha = .5; g.strokeStyle = pick(t.blade); g.lineWidth = .025; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + .02, y - h * .6, x + (rnd() - .5) * .12, y - h); g.stroke(); }
    g.globalAlpha = 1;

    // water with a bank, depth and lily pads
    for (const [x, y, rx, ry] of map.water) {
      wobble(x, y + .1, rx + .22, ry + .2, .012, t.rim); wobble(x, y, rx + .14, ry + .12, .012, t.water[0]);
      g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.clip();
      g.fillStyle = t.water[1]; g.fillRect(x - rx, y - ry, rx * 2, ry * 2); wobble(x, y + .28, rx, ry, .012, t.water[2]);
      g.strokeStyle = t.water[3]; g.lineWidth = .045; g.globalAlpha = .75;
      for (let i = 0; i < rx * ry * 3; i++) { const q = rnd() * 6.3, d = Math.sqrt(rnd()) * .85, a = x + Math.cos(q) * rx * d, b = y + Math.sin(q) * ry * d, l = .12 + rnd() * .25; g.beginPath(); g.moveTo(a - l, b); g.quadraticCurveTo(a, b - .07, a + l, b); g.stroke(); }
      g.globalAlpha = 1; g.restore();
      for (let i = 0; i < Math.ceil(rx * ry * 1.1); i++) {
        const q = i * 2.4 + 1, d = .55 + rnd() * .27, a = x + Math.cos(q) * rx * d, b = y + Math.sin(q) * ry * d, r = .17 + rnd() * .17, o = rnd() * 6;
        for (const [k, col, dy] of [[1.14, t.leafEdge, .03], [1, t.pad[0], 0], [.72, t.pad[1], 0]]) { g.fillStyle = col; g.beginPath(); g.moveTo(a, b + dy); g.ellipse(a, b + dy, r * k, r * k * .85, o, .35, 5.95); g.fill(); }
        if (i % 4 === 0) { for (let j = 0; j < 6; j++) oval(a + Math.cos(j * 1.05) * .1, b + Math.sin(j * 1.05) * .09, .075, .05, t.flower[1], j * 1.05); oval(a, b, .05, .05, '#ffe27a'); }
      }
    }

    // path: grass shadow, stones down both sides, then packed earth over their inner edge
    const trace = (w, col, dy) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1] + (dy || 0))); g.stroke(); };
    const H = S.PATH_HALF; trace(H * 2 + .62, t.rim, .06); trace(H * 2 + .34, t.stoneEdge, .02);
    let next = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      if (map.track.dist[i] < next) continue; const len = .3 + rnd() * .22; next = map.track.dist[i] + len;
      const dx = pts[i + 1][0] - pts[i - 1][0], dy = pts[i + 1][1] - pts[i - 1][1], a = Math.atan2(dy, dx);
      for (const e of [-1, 1]) { const x = pts[i][0] - Math.sin(a) * e * (H + .06), y = pts[i][1] + Math.cos(a) * e * (H + .06), w = len * .46, h = .14 + rnd() * .05;
        for (const [k, col, o] of [[1, t.stone[1], .02], [.92, pick(t.stone), -.015]]) { g.save(); g.translate(x, y + o); g.rotate(a + (rnd() - .5) * .16); g.fillStyle = col; g.beginPath(); g.roundRect(-w * k, -h * k, w * 2 * k, h * 2 * k, .08); g.fill(); g.restore(); } }
    }
    trace(H * 2 - .06, t.path[0]); trace(H * 2 - .18, t.path[1], .03); trace(H * 1.1, t.path[2], .02);
    for (let i = 0; i < pts.length; i += 2) { const p = pts[i], x = p[0] + (rnd() - .5) * 1.05, y = p[1] + (rnd() - .5) * 1.05; if (Math.hypot(x - p[0], y - p[1]) > .5) continue; oval(x, y, .03 + rnd() * .07, .02 + rnd() * .035, pick([t.path[3], t.path[2], t.path[0]])); }

    // nest at the end of the path
    const [nx, ny] = map.nest;
    wobble(nx, ny + .06, 1.5, 1.2, .02, t.leafEdge);
    for (let i = 0; i < 70; i++) { const a = rnd() * 6.3, r = 1.12 + rnd() * .22; g.strokeStyle = pick(['#a8763c', '#c9964f', '#8a5a2a', '#e0b56a']); g.lineWidth = .07; g.beginPath(); g.moveTo(nx + Math.cos(a) * r, ny + Math.sin(a) * r * .8); g.lineTo(nx + Math.cos(a + .55) * (r + .08), ny + Math.sin(a + .55) * (r + .08) * .8); g.stroke(); }
    oval(nx, ny, 1.08, .84, t.water[1]); oval(nx, ny + .07, 1, .74, t.water[2]);

    // small details, kept clear of the path and water
    for (let i = 0; i < 150; i++) {
      const x = rnd() * W, y = rnd() * D; if (!offPath(x, y, 1.15) || inWater(x, y, .35)) continue; const col = pick(t.flower);
      if (i % 3 === 0) { for (let j = 0; j < 4; j++) { g.strokeStyle = j % 2 ? t.blade[1] : t.blade[0]; g.lineWidth = .05; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (j - 1.5) * .05, y - .15, x + (j - 1.5) * .12, y - .24); g.stroke(); } }
      else if (t.bits === 'leaf') { const a = rnd() * 6, r = .09 + rnd() * .07; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(-r * 1.7, 0); g.quadraticCurveTo(0, -r * 1.3, r * 1.7, 0); g.quadraticCurveTo(0, r * 1.3, -r * 1.7, 0); g.fill(); g.strokeStyle = t.leafEdge; g.lineWidth = .02; g.beginPath(); g.moveTo(-r * 1.6, 0); g.lineTo(r * 1.6, 0); g.stroke(); g.restore(); }
      else if (t.bits === 'glow') { const r = g.createRadialGradient(x, y, 0, x, y, .3); r.addColorStop(0, col + 'aa'); r.addColorStop(1, col + '00'); g.fillStyle = r; g.fillRect(x - .3, y - .3, .6, .6); oval(x, y, .05, .05, '#ffffff'); }
      else { for (let j = 0; j < 5; j++) oval(x + Math.cos(j * 1.257) * .08, y + Math.sin(j * 1.257) * .08, .06, .06, col); oval(x, y, .045, .045, '#ffc928'); }
    }

    // treetops leaning in from the edges, drawn leaf by leaf from the outside in
    const trees = map.trees.slice().sort((a, b) => a[1] - b[1]);
    for (const [x, y, r] of trees) { g.globalAlpha = .25; wobble(x + .08, y + .2, r * 1.02, r * .98, .02, '#0a1a14'); g.globalAlpha = 1; }
    for (const [x, y, r] of trees) {
      wobble(x, y, r * .8, r * .8, .02, t.leaf[0]);
      const rings = Math.max(4, Math.ceil(r / .3));
      for (let ring = 0; ring < rings; ring++) {
        const rr = r * (.88 - ring / rings * .88), n = Math.max(3, Math.round(rr * 9)), L = .66 - ring / rings * .2;
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.283 + ring * .5 + (rnd() - .5) * .3, px = x + Math.cos(a) * rr * .86, py = y + Math.sin(a) * rr * .86;
          g.save(); g.translate(px, py); g.rotate(a + (rnd() - .5) * .5); g.fillStyle = t.leaf[Math.min(3, Math.max(0, Math.floor(ring / rings * 4.4) - (rnd() < .3 ? 1 : 0)))]; g.strokeStyle = t.leafEdge; g.lineWidth = .035;
          g.beginPath(); g.moveTo(-L * .4, 0); g.quadraticCurveTo(L * .1, -L * .42, L * .6, 0); g.quadraticCurveTo(L * .1, L * .42, -L * .4, 0); g.fill(); g.stroke();
          g.globalAlpha = .45; g.lineWidth = .022; g.beginPath(); g.moveTo(-L * .25, 0); g.lineTo(L * .42, 0); g.stroke(); g.globalAlpha = 1; g.restore();
        }
      }
    }
    return c;
  }
  const cache = {};
  window.MapArt = { THEMES, canvas: m => cache[m.id] || (cache[m.id] = paint(m)) };
})();
