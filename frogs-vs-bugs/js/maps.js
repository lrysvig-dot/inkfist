/* Draws the maps: ground, water, path and trees on one canvas, and each prop as its own cut-out picture.
   Shapes and positions come from Sim.MAPS, colours from THEMES. Units are field units; light comes from the top left. */
(function () {
  'use strict';
  const S = window.Sim, K = 120, TAU = Math.PI * 2;
  const THEMES = {
    pond: { ink: '#12301a', ground: '#5cb81f', dark: '#46a016', darker: '#348710', light: '#7fd42c', bright: '#a6ea45', soil: '#4b3a1c', soil2: '#664e27',
      style: 'slabs', path: ['#5f4a26', '#7d6336'], slab: ['#d6d9c8', '#c3c8b6', '#e2e4d5', '#b5bba9'], slabDark: '#828a78', slabInk: '#3a4334', moss: '#6fbf2f',
      water: ['#0b7fa8', '#17a9cf', '#45d0ea', '#d5fbff'], bank: ['#7a5a2c', '#a57c42'], leaf: ['#1c6b22', '#2f9127', '#55b52e', '#8edb3f'], flower: [['#ffffff', '#ffc92e'], ['#ff8fc0', '#fff2a8']],
      stone: ['#eef0e4', '#c0c6b8', '#8b9486', '#5e695c'], wood: ['#f0b871', '#cc8740', '#96592a', '#5f3517'], light1: '#fff7a8', edge: '#06281c',
      frame: ['#8a5a2e', '#5c3717', '#ffd45e'], drift: '#ffb3d1', shadow: .34 },
    bog: { ink: '#3f1b08', ground: '#d9801c', dark: '#c26812', darker: '#a04d0e', light: '#ea9c2a', bright: '#ffc04a', soil: '#4e2a14', soil2: '#6d3d1d',
      style: 'dirt', path: ['#e8ce92', '#f5dfac', '#cb9a58', '#9c6b3c'], slab: ['#d9b98c', '#c9a577', '#e6caa0', '#b8925f'], slabDark: '#8c6638', slabInk: '#50300f', moss: '#a8a82c',
      water: ['#0d6470', '#1d8f94', '#4dbfae', '#d6fff0'], bank: ['#6b3a18', '#97592a'], leaf: ['#8a1d12', '#c43a17', '#ee6a1c', '#ffa52e'], flower: [['#c7300f', '#ffd9a0'], ['#ffe07a', '#c7300f']],
      stone: ['#ece0cc', '#c2b19a', '#8f7d6a', '#5e4e42'], wood: ['#f2b56a', '#c67d38', '#8e4f24', '#572c12'], light1: '#ffe98a', edge: '#4a0f1e',
      frame: ['#8b4a2c', '#592814', '#ffc24d'], drift: '#ee6a1c', shadow: .36 },
    marsh: { ink: '#0b1330', ground: '#1e5870', dark: '#184a63', darker: '#123a54', light: '#2a6f83', bright: '#3f8f97', soil: '#15183a', soil2: '#22285a',
      style: 'slabs', path: ['#1a2147', '#2a3364'], slab: ['#8f9ec4', '#7d8cb6', '#a3b1d3', '#7080ac'], slabDark: '#4a578a', slabInk: '#141a3c', moss: '#2f9f8f',
      water: ['#0c2470', '#1a47a8', '#3f82e0', '#d5f0ff'], bank: ['#2a2f63', '#434b88'], leaf: ['#2a1c66', '#46309a', '#6a4ccb', '#9b7df0'], flower: [['#7dffd8', '#ffffff'], ['#e3a8ff', '#ffffff']],
      stone: ['#c3cdf0', '#8c99ca', '#5b679f', '#39427a'], wood: ['#a88bc9', '#7a5ea6', '#52407f', '#30264f'], light1: '#8fd8ff', edge: '#05061c',
      frame: ['#4a4f8f', '#2a2d5e', '#8fe6ff'], drift: '#fff27a', shadow: .42 }
  };

  // ---------- drawing helpers ----------
  function pen(g, seed) {
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const p = {
      g, rnd, pick: a => a[Math.floor(rnd() * a.length)],
      poly(pts, fill, line, w) { g.beginPath(); pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); if (line) { g.strokeStyle = line; g.lineWidth = w || .07; g.stroke(); } if (fill) { g.fillStyle = fill; g.fill(); } },
      oval(x, y, rx, ry, fill, line, w) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); if (line) { g.strokeStyle = line; g.lineWidth = w || .07; g.stroke(); } if (fill) { g.fillStyle = fill; g.fill(); } },
      curve(pts, col, w) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); if (pts.length === 3) g.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else for (const q of pts.slice(1)) g.lineTo(q[0], q[1]); g.stroke(); },
      // patch with a grassy, pointed edge
      ragged(x, y, rx, ry, col, size) {
        const n = Math.max(9, Math.round((rx + ry) * 7 / (size || 1))); g.fillStyle = col; g.beginPath();
        for (let i = 0; i <= n; i++) { const a = i / n * TAU, b = a - TAU / n / 2, w = 1 + .12 * Math.sin(a * 3 + x), k = 1 + (.1 + (i % n ? rnd() : .5) * .14) / Math.max(.6, rx); if (!i) { g.moveTo(x + Math.cos(a) * rx * w, y + Math.sin(a) * ry * w); continue; } g.quadraticCurveTo(x + Math.cos(b) * rx * w * .97, y + Math.sin(b) * ry * w * .97, x + Math.cos(b + .06) * rx * w * k, y + Math.sin(b + .06) * ry * w * k); g.lineTo(x + Math.cos(a) * rx * w, y + Math.sin(a) * ry * w); }
        g.fill();
      },
      // round shape with bumps, for treetops and bushes
      scallop(x, y, r, n, fill, line, w) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, m = a - TAU / n / 2; if (!i) g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else g.quadraticCurveTo(x + Math.cos(m) * r * 1.42, y + Math.sin(m) * r * 1.42, x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); if (line) { g.strokeStyle = line; g.lineWidth = w || .1; g.stroke(); } if (fill) { g.fillStyle = fill; g.fill(); } },
      tuft(x, y, s, col, line) { for (const c of [line, col]) { if (!c) continue; g.fillStyle = g.strokeStyle = c; g.lineWidth = c === line ? .07 : .001; for (const [dx, h] of [[-.17, .24], [-.07, .4], [.05, .34], [.16, .22]]) { g.beginPath(); g.moveTo(x + dx * s * .5 - .05 * s, y); g.quadraticCurveTo(x + dx * s * .7, y - h * s * .6, x + dx * s * 1.7, y - h * s); g.quadraticCurveTo(x + dx * s, y - h * s * .4, x + dx * s * .5 + .06 * s, y); g.closePath(); if (c === line) g.stroke(); g.fill(); } } }
    };
    g.lineJoin = g.lineCap = 'round'; return p;
  }

  function ground(map) {
    const t = THEMES[map.id], W = S.FIELD.w, D = S.FIELD.d, H = S.PATH_HALF, pts = map.track.pts, dist = map.track.dist;
    const make = () => { const c = document.createElement('canvas'); c.width = W * K; c.height = D * K; const g = c.getContext('2d'); g.scale(K, K); g.lineJoin = g.lineCap = 'round'; return [c, g]; };
    const [c, g] = make(), p = pen(g, 23), p2 = pen(g, 77), { rnd, pick } = p;   // p2: its own dice, so extras do not move the rest
    const near = (x, y) => { let m = 99; for (let i = 0; i < pts.length; i += 2) m = Math.min(m, Math.hypot(pts[i][0] - x, pts[i][1] - y)); return m; };
    const wet = (x, y, m) => map.water.some(w => Math.hypot((x - w[0]) / (w[2] + m), (y - w[1]) / (w[3] + m)) < 1) || (map.stream && map.stream.pts.some((q, i, a) => i && [0, .33, .66, 1].some(k => Math.hypot(a[i - 1][0] + (q[0] - a[i - 1][0]) * k - x, a[i - 1][1] + (q[1] - a[i - 1][1]) * k - y) < map.stream.width / 2 + m)));
    const stamp = (layer, dy, col) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = col; g.shadowOffsetY = dy * K; g.shadowBlur = 3; g.drawImage(layer, 0, 0); g.restore(); };

    // ---- grass in bold, ragged shapes
    g.fillStyle = t.ground; g.fillRect(0, 0, W, D);
    for (let i = 0; i < 15; i++) p.ragged(rnd() * W, rnd() * D, 1 + rnd() * 1.6, .6 + rnd() * .9, t.dark);
    for (let i = 0; i < 9; i++) p.ragged(rnd() * W, rnd() * D, .6 + rnd() * .8, .35 + rnd() * .5, t.darker);
    for (let i = 0; i < 16; i++) p.ragged(rnd() * W, rnd() * D, .6 + rnd() * 1.3, .35 + rnd() * .7, t.light);
    for (let i = 0; i < 70; i++) p.ragged(rnd() * W, rnd() * D, .1 + rnd() * .12, .06 + rnd() * .07, pick([t.dark, t.darker, t.bright]), .7);

    // ---- blades of grass that hang over an edge. `rim` points: [x, y, inward x, inward y]
    function fringe(rim, cut) {
      const [layer, q] = make(); const blades = [];
      let n = 0; for (const [x, y, nx, ny] of rim) { const clump = Math.pow(.5 + .5 * Math.sin(n++ * .55 + Math.sin(n * .17) * 2), 2), l = .03 + rnd() * .07 + clump * .2, s = (rnd() - .5) * .34, w = .13 + rnd() * .05; blades.push([[x - ny * w - nx * .16, y + nx * w - ny * .16], [x + nx * l - ny * s, y + ny * l + nx * s + .05], [x + ny * w - nx * .16, y - nx * w - ny * .16]]); }
      const run = (line, fill) => { for (const b of blades) { q.beginPath(); q.moveTo(b[0][0], b[0][1]); q.quadraticCurveTo((b[0][0] + b[1][0]) / 2 + .02, (b[0][1] + b[1][1]) / 2, b[1][0], b[1][1]); q.quadraticCurveTo((b[2][0] + b[1][0]) / 2 - .02, (b[2][1] + b[1][1]) / 2, b[2][0], b[2][1]); q.closePath(); if (line) { q.strokeStyle = line; q.lineWidth = .055; q.stroke(); } q.fillStyle = fill; q.fill(); } };
      run(t.darker, t.darker); run(null, t.bright);
      q.globalCompositeOperation = 'destination-out'; cut(q); q.globalCompositeOperation = 'source-over'; stamp(layer, .1, t.edge + '88');
    }
    const strokePath = (q, w, col, dy) => { q.strokeStyle = col; q.lineWidth = w; q.beginPath(); pts.forEach((a, i) => q[i ? 'lineTo' : 'moveTo'](a[0], a[1] + (dy || 0))); q.stroke(); };
    const strokeStream = (q, w, col, dy) => { if (!map.stream) return; const a = map.stream.pts; q.strokeStyle = col; q.lineWidth = w; q.beginPath(); q.moveTo(a[0][0], a[0][1] + dy); for (let i = 1; i < a.length - 1; i++) q.quadraticCurveTo(a[i][0], a[i][1] + dy, (a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2 + dy); q.lineTo(a[a.length - 1][0], a[a.length - 1][1] + dy); q.stroke(); };

    // ---- water: brighter grass around it, an earth bank on the far side, then the surface
    const sw = map.stream ? map.stream.width : 0;
    strokeStream(g, sw + .75, t.light, 0); for (const [x, y, rx, ry] of map.water) p.ragged(x, y, rx + .42, ry + .4, t.light);
    strokeStream(g, sw + .22, t.ink, 0); for (const [x, y, rx, ry] of map.water) p.oval(x, y, rx + .1, ry + .1, t.ink);
    strokeStream(g, sw + .08, t.bank[0], 0); for (const [x, y, rx, ry] of map.water) p.oval(x, y, rx + .03, ry + .03, t.bank[0]);
    strokeStream(g, sw - .06, t.bank[1], .03); for (const [x, y, rx, ry] of map.water) p.oval(x, y + .04, rx - .04, ry - .04, t.bank[1]);
    const surface = (inset, col, dy) => { strokeStream(g, sw - .1 - inset * 1.4, col, .12 + dy); for (const [x, y, rx, ry] of map.water) p.oval(x, y + .12 + dy, rx - .07 - inset, ry - .09 - inset, col); };
    surface(0, t.ink, 0); surface(.035, t.water[3], .02); surface(.1, t.water[1], .04); surface(.2, t.water[2], .06); surface(.29, t.water[1], .03);
    for (const [x, y, rx, ry] of map.water) {
      g.save(); g.beginPath(); g.ellipse(x, y + .15, rx - .36, ry - .38, 0, 0, 7); g.clip();
      p.ragged(x + rx * .1, y + ry * .3, rx * .75, ry * .6, t.water[0], 2.5);
      g.globalAlpha = .5; for (let i = 0; i < 4; i++) { const a = x - rx + rx * .5 * i + .3; p.poly([[a, y - ry], [a + rx * .16, y - ry], [a - rx * .3, y + ry], [a - rx * .55, y + ry]], t.water[1]); }
      g.globalAlpha = .3; for (let i = 0; i < rx * ry * 2.4; i++) { const a = p2.rnd() * TAU, d = Math.sqrt(p2.rnd()) * .95, wx = x + Math.cos(a) * rx * d, wy = y + .1 + Math.sin(a) * ry * d, r = .16 + p2.rnd() * .16, q = []; for (let j = 0; j < 6; j++) { const b = j / 6 * TAU + p2.rnd() * .5; q.push([wx + Math.cos(b) * r * 1.5, wy + Math.sin(b) * r * .8]); } g.beginPath(); q.forEach((v, j) => { const w = q[(j + 1) % 6], m = [(v[0] + w[0]) / 2, (v[1] + w[1]) / 2]; j ? g.quadraticCurveTo(v[0], v[1], m[0], m[1]) : g.moveTo(m[0], m[1]); }); g.strokeStyle = t.water[2]; g.lineWidth = .045; g.stroke(); }
      g.globalAlpha = 1;   // light through the water, and a net of it
      g.restore();
      for (let i = 0; i < rx * ry * 1.6; i++) { const a = rnd() * TAU, d = .25 + rnd() * .5, wx = x + Math.cos(a) * rx * d, wy = y + .1 + Math.sin(a) * ry * d, l = .13 + rnd() * .2; p.curve([[wx - l, wy], [wx, wy - .1], [wx + l, wy]], t.water[3], .05); }
      const pads = Math.max(3, Math.round(rx * 2.4));
      for (let i = 0; i < pads; i++) { const a = i / pads * TAU + .5 + rnd() * .5, d = .7, wx = x + Math.cos(a) * (rx * d - .1), wy = y + .1 + Math.sin(a) * (ry * d - .08), r = .2 + rnd() * .13, o = rnd() * TAU;
        const leaf = (dx, dy, k, col, line) => { g.beginPath(); g.moveTo(wx + dx, wy + dy); g.ellipse(wx + dx, wy + dy, r * k, r * k * .78, 0, o + .3, o + 5.9); g.closePath(); if (line) { g.strokeStyle = line; g.lineWidth = .08; g.stroke(); } g.fillStyle = col; g.fill(); };
        leaf(.02, .05, 1, t.water[0], t.water[0]); leaf(0, 0, 1, t.leaf[1], t.ink); leaf(-.02, -.02, .72, t.leaf[2]);
        if (i % 3 === 0) { for (let j = 0; j < 7; j++) { const b = j / 7 * TAU; p.oval(wx + Math.cos(b) * .11, wy - .03 + Math.sin(b) * .08, .085, .06, t.flower[1][0], t.ink, .035); } for (let j = 0; j < 7; j++) { const b = j / 7 * TAU; p.oval(wx + Math.cos(b) * .1, wy - .03 + Math.sin(b) * .07, .08, .055, t.flower[1][0]); } p.oval(wx, wy - .04, .06, .05, t.flower[1][1]); } }
    }
    if (map.stream) { g.save(); for (let i = 1; i < map.stream.pts.length; i++) { const a = map.stream.pts[i - 1], b = map.stream.pts[i], q = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let j = 0; j < 3; j++) { const k = rnd(), o = (rnd() - .5) * sw * .45, x = a[0] + (b[0] - a[0]) * k - Math.sin(q) * o, y = a[1] + (b[1] - a[1]) * k + Math.cos(q) * o + .1, l = .16 + rnd() * .16; if (map.water.some(w => Math.hypot((x - w[0]) / w[2], (y - w[1]) / w[3]) < 1)) continue; p.curve([[x - Math.cos(q) * l, y - Math.sin(q) * l], [x, y - .04], [x + Math.cos(q) * l, y + Math.sin(q) * l]], t.water[3], .05); } } g.restore(); }
    const banks = [];
    for (const [x, y, rx, ry] of map.water) { const n = Math.round((rx + ry) * 24); for (let i = 0; i < n; i++) { const a = i / n * TAU; banks.push([x + Math.cos(a) * (rx + .08), y + Math.sin(a) * (ry + .08), -Math.cos(a), -Math.sin(a)]); } }
    if (map.stream) { const a = map.stream.pts, fine = []; let px = a[0]; for (let i = 1; i < a.length - 1; i++) { const m = [(a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2]; for (let k = 0; k < 14; k++) { const u = k / 14, v = 1 - u; fine.push([v * v * px[0] + 2 * u * v * a[i][0] + u * u * m[0], v * v * px[1] + 2 * u * v * a[i][1] + u * u * m[1]]); } px = m; } fine.push(a[a.length - 1]);
      for (let i = 1; i < fine.length; i++) { const q = Math.atan2(fine[i][1] - fine[i - 1][1], fine[i][0] - fine[i - 1][0]); for (const e of [-1, 1]) banks.push([fine[i][0] - Math.sin(q) * e * (sw / 2 + .07), fine[i][1] + Math.cos(q) * e * (sw / 2 + .07), Math.sin(q) * e, -Math.cos(q) * e]); } }
    fringe(banks, q => { strokeStream(q, sw - .34, '#000', .04); q.fillStyle = '#000'; for (const [x, y, rx, ry] of map.water) { q.beginPath(); q.ellipse(x, y + .02, rx - .2, ry - .2, 0, 0, 7); q.fill(); } });

    // ---- path
    const edge = []; for (let i = 1; i < pts.length - 1; i++) { const q = Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]); if (i % 2) continue; for (const e of [-1, 1]) edge.push([pts[i][0] - Math.sin(q) * e * (H + .08), pts[i][1] + Math.cos(q) * e * (H + .08), Math.sin(q) * e, -Math.cos(q) * e]); }
    for (let i = 0; i < pts.length; i += 5) p.ragged(pts[i][0], pts[i][1], H + .36, H + .34, t.light, .9);
    strokePath(g, H * 2 + .22, t.ink); strokePath(g, H * 2 + .08, t.path[t.style === 'dirt' ? 2 : 0]);
    if (t.style === 'dirt') {
      strokePath(g, H * 2 - .22, t.path[0], .04);
      for (let i = 6; i < pts.length - 6; i += 9) { const [x, y] = pts[i]; p.ragged(x + (rnd() - .5) * .5, y + (rnd() - .5) * .5, .28 + rnd() * .3, .16 + rnd() * .16, t.path[1], 1.4); }
      for (let i = 0; i < pts.length; i += 7) { const a = rnd() * TAU, d = rnd() * .5, x = pts[i][0] + Math.cos(a) * d, y = pts[i][1] + Math.sin(a) * d, r = .035 + rnd() * .05; p.oval(x, y + .02, r * 1.2, r, t.path[3]); if (i % 3 === 0) p.oval(x - .01, y - .01, r * .9, r * .65, t.path[1]); }
      for (const e of [-1, 1]) { g.save(); g.setLineDash([1.1, .3, .5, .4]); g.strokeStyle = t.path[2] + '90'; g.lineWidth = .1; g.beginPath(); let on = 0; for (let i = 4; i < pts.length - 4; i += 3) { const a = Math.atan2(pts[i + 2][1] - pts[i - 2][1], pts[i + 2][0] - pts[i - 2][0]), x = pts[i][0] - Math.sin(a) * e * .33, y = pts[i][1] + Math.cos(a) * e * .33; g[on++ ? 'lineTo' : 'moveTo'](x, y); } g.stroke(); g.restore(); }
      for (let i = 14; i < pts.length - 8; i += 17) { const a = Math.atan2(pts[i + 2][1] - pts[i - 2][1], pts[i + 2][0] - pts[i - 2][0]), e = p2.rnd() < .5 ? -1 : 1, x = pts[i][0] - Math.sin(a) * e * .5, y = pts[i][1] + Math.cos(a) * e * .5; for (const [dx, dy, r] of [[0, 0, .15 + p2.rnd() * .06], [.24, .1, .09]]) { p.oval(x + dx, y + dy + .025, r, r * .74, t.path[3], t.ink + '90', .04); p.oval(x + dx - .01, y + dy - .01, r * .92, r * .64, t.slab[Math.floor(p2.rnd() * 4)]); p.oval(x + dx - r * .25, y + dy - r * .2, r * .42, r * .22, '#fff3da'); } }
      for (let i = 10; i < pts.length; i += 26) { const [x, y] = pts[i], a = rnd() * TAU; p.curve([[x, y], [x + Math.cos(a) * .16, y + Math.sin(a) * .1 - .03], [x + Math.cos(a) * .34, y + Math.sin(a) * .18]], t.path[3], .035); }
    } else {
      strokePath(g, H * 2 - .5, t.path[1], .05);
      const at = d => S.pathAt(map, d), nrm = d => { const a = at(Math.max(0, d - .08)), b = at(Math.min(map.track.length, d + .08)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, laid = [];
      for (let d = -.1; d < map.track.length - .9;) {
        const len = .62 + rnd() * .28, d1 = d + len, A = at(Math.max(0, d)), B = at(d1), na = nrm(Math.max(0, d)), nb = nrm(d1), R = H - .05, split = (rnd() - .5) * .5, cells = rnd() < .2 ? [[-R, R]] : [[-R, split], [split, R]];
        for (const [o1, o2] of cells) {
          const q = [[A[0] + na[0] * o1, A[1] + na[1] * o1], [B[0] + nb[0] * o1, B[1] + nb[1] * o1], [B[0] + nb[0] * o2, B[1] + nb[1] * o2], [A[0] + na[0] * o2, A[1] + na[1] * o2]], cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
          if (laid.some(l => Math.hypot(l[0] - cx, l[1] - cy) < l[2])) continue; laid.push([cx, cy, .5]);
          // clip the corners unevenly and leave a gap all round
          const out = []; q.forEach((v, i) => { const u = q[(i + 3) % 4], w = q[(i + 1) % 4], k = .12 + rnd() * .16, m = .12 + rnd() * .16; out.push([v[0] + (u[0] - v[0]) * k, v[1] + (u[1] - v[1]) * k], [v[0] + (w[0] - v[0]) * m, v[1] + (w[1] - v[1]) * m]); });
          const f = (s, dx, dy) => out.map(v => [cx + (v[0] - cx) * s + dx, cy + (v[1] - cy) * s + dy]), face = pick(t.slab);
          p.poly(f(.93, 0, .05), t.slabInk, t.slabInk, .05); p.poly(f(.9, 0, .045), t.slabDark); p.poly(f(.9, 0, -.02), t.stone[0]); p.poly(f(.86, .018, .008), face);
          if (rnd() < .4) { const a = rnd() * TAU; p.curve([[cx + Math.cos(a) * .3, cy + Math.sin(a) * .25], [cx + .04, cy + .03], [cx - Math.cos(a + .5) * .12, cy - Math.sin(a + .5) * .12]], t.slabDark, .035); }
          if (rnd() < .3) { const v = out[Math.floor(rnd() * 8)]; p.ragged(cx + (v[0] - cx) * .75, cy + (v[1] - cy) * .75, .13, .09, t.moss, .7); }
        }
        d = d1;
      }
    }
    { const [layer, q] = make(); strokePath(q, H * 2 + .1, t.edge); q.globalCompositeOperation = 'destination-out'; q.save(); q.translate(.09, 0); strokePath(q, H * 2 + .06, '#000', .2); q.restore(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .34; g.drawImage(layer, 0, 0); g.restore(); }   // sunk below the grass: the far edge throws a shadow on it
    fringe(edge.filter(e => !map.bridge || Math.hypot(e[0] - map.bridge[0], e[1] - map.bridge[1]) > map.bridge[2] + .12), q => strokePath(q, (H - .2) * 2, '#000'));

    // ---- plank bridge
    if (map.bridge) {
      const [bx, by, br] = map.bridge, seg = []; for (const a of pts) { if (Math.hypot(a[0] - bx, a[1] - by) < br + .12) seg.push(a); else if (seg.length) break; }
      const across = i => { const a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
      const quad = (i, w, h, dy) => { const a = across(i), [x, y] = seg[i], cs = Math.cos(a), sn = Math.sin(a); return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [x + u * cs - v * sn, y + u * sn + v * cs + dy]); };
      for (let i = 0; i < seg.length; i++) p.poly(quad(i, .1, H + .2, .22), t.edge + '30');
      for (let i = 1; i < seg.length; i += 3) p.poly(quad(i, .15, H + .24, .09), t.wood[3], t.ink, .1);
      for (let i = 1; i < seg.length; i += 3) { const h = H + .16 + rnd() * .1; p.poly(quad(i, .145, h, 0), t.wood[2]); p.poly(quad(i, .115, h - .03, -.01), pick([t.wood[1], t.wood[1], t.wood[0]])); const a = across(i), [x, y] = seg[i]; for (const e of [-1, 1]) p.oval(x - Math.sin(a) * e * (h - .2), y + Math.cos(a) * e * (h - .2), .035, .035, t.wood[3]); const e = rnd() - .5; p.curve([[x - Math.sin(a) * e, y + Math.cos(a) * e], [x - Math.sin(a) * (e + .3), y + Math.cos(a) * (e + .3)]], t.wood[2], .03); }
      for (const e of [-1, 1]) for (const i of [0, seg.length - 1]) { const a = across(i), x = seg[i][0] - Math.sin(a) * e * (H + .2), y = seg[i][1] + Math.cos(a) * e * (H + .2); p.poly([[x - .13, y - .34], [x + .13, y - .34], [x + .13, y + .1], [x - .13, y + .1]], t.wood[2], t.ink, .1); p.poly([[x - .13, y - .34], [x, y - .34], [x, y + .1], [x - .13, y + .1]], t.wood[1]); p.oval(x, y - .34, .15, .09, t.wood[0], t.ink, .06); }
    }
    // ---- stone emblem where the path crosses itself
    if (map.emblem) { const [x, y] = map.emblem; p.oval(x, y + .06, 1.08, 1.02, t.slabDark, t.ink, .12); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, b = a + TAU / 12 - .07; g.beginPath(); g.ellipse(x, y, 1.04, .98, 0, a, b); g.ellipse(x, y, .7, .66, 0, b, a, true); g.closePath(); g.fillStyle = pick(t.slab); g.fill(); } p.oval(x, y, .64, .6, t.slabDark); p.oval(x, y + .02, .6, .56, t.slab[2]); p.oval(x, y + .12, .4, .27, t.slabDark); for (const e of [-1, 1]) { p.oval(x + e * .25, y - .13, .17, .17, t.slabDark); p.oval(x + e * .25, y - .13, .08, .08, t.slab[2]); } p.curve([[x - .23, y + .14], [x, y + .3], [x + .23, y + .14]], t.slab[2], .05); }

    // ---- nest
    const [nx, ny] = map.nest;
    p.oval(nx + .06, ny + .2, 1.42, 1.1, t.edge + '66'); p.oval(nx, ny + .04, 1.3, 1.02, t.wood[3], t.ink, .12);
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU * 3.02, r = 1 + (i % 3) * .11 + rnd() * .06, e = a + .42; p.curve([[nx + Math.cos(a) * r, ny + Math.sin(a) * r * .78], [nx + Math.cos((a + e) / 2) * (r + .12), ny + Math.sin((a + e) / 2) * (r + .12) * .78], [nx + Math.cos(e) * r, ny + Math.sin(e) * r * .78]], pick([t.wood[0], t.wood[1], t.wood[1], t.wood[2], '#e9c46a']), .075); }
    p.oval(nx, ny + .02, .98, .74, t.ink); p.oval(nx, ny + .07, .93, .67, t.water[1]); p.oval(nx, ny + .12, .84, .57, t.water[2]);

    // ---- flowers in small clusters, grass tufts, pebbles: few, but large enough to read
    const free = (m) => { for (let i = 0; i < 60; i++) { const x = .9 + rnd() * (W - 1.8), y = .9 + rnd() * (D - 1.8); if (near(x, y) > H + m && !wet(x, y, m * .7) && !map.blocks.some(b => Math.hypot(b[0] - x, b[1] - y) < b[2] + .5)) return [x, y]; } return null; };
    for (let i = 0; i < 26; i++) { const q = free(.45); if (q) p.tuft(q[0], q[1], .55 + rnd() * .35, i % 3 ? t.bright : t.light, i % 3 ? t.darker : t.ink); }
    for (let i = 0; i < 9; i++) { const q = free(.6); if (!q) continue; const f = t.flower[i % 2]; for (const [dx, dy, s] of [[0, 0, 1], [.34, .16, .8], [-.22, .27, .7]]) { const x = q[0] + dx, y = q[1] + dy, n = 5; for (const pass of [0, 1]) for (let j = 0; j < n; j++) { const a = j / n * TAU - 1.57; p.oval(x + Math.cos(a) * .1 * s, y + Math.sin(a) * .09 * s, .085 * s, .075 * s, f[0], pass ? null : t.ink, .06); } p.oval(x, y, .055 * s, .05 * s, f[1]); } }
    for (let i = 0; i < 8; i++) { const q = free(.5); if (!q) continue; for (const [dx, dy, r] of [[0, 0, .14], [.24, .08, .09]]) { const x = q[0] + dx, y = q[1] + dy; p.oval(x, y + .03, r, r * .75, t.stone[2], t.ink, .06); p.oval(x - r * .15, y - .01, r * .75, r * .5, t.stone[0]); } }

    const LITTER = { pond: ['#d9f06a', '#ffb3d1', '#2f8a14'], bog: ['#d8371a', '#ff7a1f', '#ffd04a', '#8f2a10'], marsh: ['#7a5fd6', '#38c8b0', '#46309a'] }[map.id];
    for (let i = 0; i < (map.id === 'bog' ? 95 : 34); i++) { const x = .3 + p2.rnd() * (W - .6), y = .3 + p2.rnd() * (D - .6), on = near(x, y); if (on < H + .05 && p2.rnd() < .7 || on >= H + .05 && on < H + .3 || wet(x, y, .1)) continue; const s = .1 + p2.rnd() * .07, a = p2.rnd() * TAU, col = p2.pick(LITTER); g.save(); g.translate(x, y); g.rotate(a); for (const [dy, k, f] of [[.035, 1.12, t.edge + '60'], [0, 1, col]]) { g.beginPath(); g.moveTo(-s * 1.3 * k, dy); g.quadraticCurveTo(0, -s * 1.1 * k + dy, s * 1.3 * k, dy); g.quadraticCurveTo(0, s * 1.1 * k + dy, -s * 1.3 * k, dy); g.fillStyle = f; g.fill(); } p.curve([[-s * 1.5, 0], [s * .8, 0]], t.ink + '70', .025); g.restore(); }

    // ---- hard cartoon shadows under the props
    for (const [kind, x, y, s] of map.props) { const w = { house: 1.65, log: 0, gate: 0, statue: 0, reeds: 0, lantern: .55, hay: 1.25 }[kind]; if (w === 0) continue; p.oval(x + s * .22, y + s * .1, s * (w || 1.15), s * (w || 1.15) * .5, t.edge + '77'); }

    // ---- wood's edge: dark earth, then a solid border of treetops
    const edgeTrees = [];
    for (let y = .4; y < D; y += .95) for (const x of [-.25, W + .25]) edgeTrees.push([x + (rnd() - .5) * .2, y, .62 + rnd() * .2]);
    for (let x = .4; x < W; x += .95) for (const y of [-.3, D + .3]) edgeTrees.push([x, y + (rnd() - .5) * .2, .62 + rnd() * .2]);
    const trees = map.trees.map(q => [q[0], q[1], q[2] * .92]).concat(edgeTrees.filter(q => near(q[0], q[1]) > q[2] + H + .15 && !wet(q[0], q[1], q[2] * .7))).sort((a, b) => a[1] - b[1]);
    for (const [x, y, r] of trees) p.ragged(x, y + .06, r + .42, r + .4, t.ink + '55', 1.2);
    for (const [x, y, r] of trees) p.ragged(x, y, r + .28, r + .26, t.soil, 1.3);
    for (const [x, y, r] of trees) p.ragged(x, y, r + .1, r + .1, t.soil2, 1.3);
    for (const [x, y, r] of trees) {
      const lobes = r < .9 ? [[0, 0, r * .78]] : [[0, -r * .1, r * .55]]; if (r >= .9) { const n = Math.round(4 + r * 1.6); for (let i = 0; i < n; i++) { const a = i / n * TAU + r; lobes.push([Math.cos(a) * r * .56, Math.sin(a) * r * .52, r * (.36 + rnd() * .1)]); } }
      lobes.sort((a, b) => a[1] - b[1]);
      for (const [dx, dy, q] of lobes) { const n = Math.max(7, Math.round(q * 9)); p.scallop(x + dx + .05, y + dy + .12, q, n, t.edge + '88'); }
      for (const [dx, dy, q] of lobes) {
        const a = x + dx, b = y + dy, n = Math.max(7, Math.round(q * 9)); p.scallop(a, b, q, n, t.leaf[0], t.ink, .1); p.scallop(a - q * .07, b - q * .1, q * .86, n, t.leaf[1]); p.scallop(a - q * .17, b - q * .22, q * .58, Math.max(6, n - 2), t.leaf[2]); p.scallop(a - q * .27, b - q * .34, q * .24, 6, t.leaf[3]);
        for (let i = 0; i < 5; i++) { const e = .2 + i * .55, d = q * .86; p.curve([[a + Math.cos(e) * d * .86, b + Math.sin(e) * d * .86], [a + Math.cos(e + .12) * d, b + Math.sin(e + .12) * d], [a + Math.cos(e + .26) * d * .86, b + Math.sin(e + .26) * d * .86]], t.leaf[2], .04); }
      }
    }

    const FRUIT = { pond: ['#ffd3e6', '#ff8fc0'], bog: ['#ffd04a', '#ff9a1f'], marsh: ['#8dfff0', '#3fd8ff'] }[map.id];
    for (const [x, y, r] of trees) for (let i = 0; i < r * 5; i++) { const a = p2.rnd() * TAU, d = p2.rnd() * r * .72, X = x + Math.cos(a) * d - r * .1, Y = y + Math.sin(a) * d - r * .16; if (i % 3) p.oval(X, Y, .06, .045, t.leaf[3]); else { const n = map.id === 'pond' ? 5 : 1; if (n > 1) { for (const line of [1, 0]) for (let j = 0; j < 5; j++) { const b = j / 5 * TAU; p.oval(X + Math.cos(b) * .075, Y + Math.sin(b) * .065, .06, .055, FRUIT[0], line ? t.ink : null, .05); } p.oval(X, Y, .04, .035, FRUIT[1]); } else { p.oval(X, Y, .085, .08, FRUIT[1], t.ink, .055); p.oval(X - .025, Y - .03, .035, .03, '#ffffff'); } } }

    // ---- light: bright middle, dark edges, coloured glows
    g.globalCompositeOperation = 'soft-light'; let q = g.createRadialGradient(W * .45, D * .42, 1, W * .5, D * .5, D * .62); q.addColorStop(0, t.light1 + (map.id === 'marsh' ? '55' : 'aa')); q.addColorStop(.55, t.light1 + '22'); q.addColorStop(1, t.edge + 'aa'); g.fillStyle = q; g.fillRect(0, 0, W, D);
    g.globalCompositeOperation = 'multiply'; q = g.createRadialGradient(W * .5, D * .48, D * .3, W * .5, D * .5, D * .68); q.addColorStop(0, '#ffffff'); q.addColorStop(1, map.id === 'marsh' ? '#7f86b8' : '#b9b49a'); g.fillStyle = q; g.fillRect(0, 0, W, D);
    if (map.id !== 'marsh') { g.globalCompositeOperation = 'soft-light'; for (const [x, w, a] of [[1.2, 1.5, '60'], [1.4, 1.1, '38'], [4.1, .8, '48'], [6.4, 2, '48'], [6.7, 1.4, '30'], [10, 1.1, '48']]) { q = g.createLinearGradient(x, 0, x + 5, D * .8); q.addColorStop(0, '#fffbe0' + a); q.addColorStop(1, '#fffbe000'); p.poly([[x, 0], [x + w, 0], [x + w * 1.7 + 6.5, D * .85], [x + 6, D * .85]], q); } }   // beams of sun from the top left
    g.globalCompositeOperation = 'screen';
    for (const [kind, x, y, s] of map.props) { const col = {  mushroom: map.id === 'marsh' ? '#1fd6b4' : null, crystal: '#9a4dff', house: '#ff9f2e' }[kind]; if (!col) continue; const r = kind === 'house' ? 1.7 : s * 2.6, yy = kind === 'house' ? y + .5 : y; q = g.createRadialGradient(x, yy, 0, x, yy, r); q.addColorStop(0, col + 'cc'); q.addColorStop(.4, col + '55'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(x - r, yy - r, r * 2, r * 2); }
    for (const [kind, x, y] of map.props) if (kind === 'lantern') for (const [mode, r, a, b] of [['soft-light', 2.7, '#fff0b0ff', '#ffe08a70'], ['overlay', 1.7, '#ffd070c0', '#ffc05a40'], ['screen', 1.35, '#b8620ad0', '#8a440a60']]) { g.globalCompositeOperation = mode; q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, a); q.addColorStop(.5, b); q.addColorStop(1, b.slice(0, 7) + '00'); g.save(); g.translate(0, y * .3); g.scale(1, .7); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
    g.globalCompositeOperation = 'source-over';
    return c;
  }

  // ---------- props: base at (0, 0), upwards is negative y ----------
  const PROPS = {
    rock(p, t) {
      const R = (k, x, y, line) => { const m = a => a.map(v => [v[0] * k + x, v[1] * k + y]), s = t.stone;
        p.poly(m([[-1, 0], [-1.08, -.5], [-.62, -1.15], [.1, -1.36], [.78, -1], [1.06, -.35], [.92, .12], [.1, .26]]), s[3], t.ink, .15); p.poly(m([[-1.08, -.5], [-.62, -1.15], [-.42, -.68], [-.34, .19], [-1, 0]]), s[1]); p.poly(m([[-.42, -.68], [.38, -.62], [.3, .23], [-.34, .19]]), s[2]); p.poly(m([[-.62, -1.15], [.1, -1.36], [.78, -1], [.38, -.62], [-.42, -.68]]), s[0]);
        p.curve(m([[-.42, -.68], [.38, -.62], [.3, .2]]).slice(0, 2), '#ffffff', .04); p.curve(m([[-.1, -.66], [-.02, -.4], [-.14, -.18]]), s[3], .045); p.curve(m([[.62, -.75], [.58, -.45], [.72, -.2]]), t.ink, .04); p.ragged(-.35 * k + x, -1.04 * k + y, .3 * k, .12 * k, t.moss, .8); };
      R(1, 0, 0); R(.5, 1.05, .22); R(.34, -1.1, .3); p.tuft(-.5, .4, .7, t.bright, t.ink); p.tuft(.62, .44, .6, t.bright, t.ink);
    },
    crate(p, t) {
      const box = (x, y, s) => { const w = t.wood, m = a => a.map(v => [v[0] * s + x, v[1] * s + y]); p.poly(m([[-.7, 0], [-.7, -1.15], [-.45, -1.6], [.85, -1.6], [.85, -.35], [.6, 0]]), w[3], t.ink, .14); p.poly(m([[-.7, -1.15], [-.45, -1.6], [.85, -1.6], [.6, -1.15]]), w[0]); p.poly(m([[.6, 0], [.6, -1.15], [.85, -1.6], [.85, -.35]]), w[3]); p.poly(m([[-.7, 0], [-.7, -1.15], [.6, -1.15], [.6, 0]]), w[2]); p.poly(m([[-.52, -.17], [-.52, -.98], [.42, -.98], [.42, -.17]]), w[3]); p.poly(m([[-.52, -.17], [-.52, -.36], [.24, -.98], [.42, -.98], [.42, -.8], [-.32, -.17]]), w[1]); p.poly(m([[-.7, -.98], [-.7, -1.15], [.6, -1.15], [.6, -.98]]), w[1]); p.poly(m([[-.7, 0], [-.7, -.17], [.6, -.17], [.6, 0]]), w[1]); p.poly(m([[-.7, 0], [-.7, -1.15], [-.52, -1.15], [-.52, 0]]), w[1]); for (const [a, b] of [[-.61, -.08], [-.61, -1.06], [.51, -.08], [.51, -1.06]]) p.oval(a * s + x, b * s + y, .045, .045, w[3]); p.curve(m([[-.3, -1.38], [.3, -1.38]]), w[1], .05); };
      box(.75, -.25, .85); box(-.35, .1, 1); p.tuft(.55, .3, .6, t.bright, t.ink);
    },
    stump(p, t) {
      const w = t.wood; p.poly([[-1.15, .15], [-.85, -.25], [-.8, -1], [.8, -1], [.85, -.25], [1.2, .1], [.7, .18], [.35, .34], [.05, .2], [-.4, .36], [-.6, .16]], w[2], t.ink, .14); p.poly([[.25, -1], [.8, -1], [.85, -.25], [1.2, .1], [.7, .18], [.35, .3]], w[3]);
      for (const x of [-.55, -.25, .05]) p.curve([[x, -.72], [x - .06, -.3], [x - .02, .08]], w[3], .06); p.oval(0, -1, .84, .5, w[1], t.ink, .1); p.oval(-.02, -1.03, .74, .42, w[0]); for (const r of [.5, .3, .12]) p.oval(-.02, -1.03, r, r * .57, null, w[1], .06); p.poly([[.2, -1.05], [.72, -1.22], [.76, -1.1]], w[2]);
      p.ragged(-.6, -.72, .24, .12, t.moss, .7); p.oval(-.98, -.42, .24, .12, '#ff6a3c', t.ink, .08); p.oval(-1.02, -.45, .12, .05, '#ffd0a8'); p.tuft(.95, .3, .6, t.bright, t.ink);
    },
    mushroom(p, t) {
      const glow = t.leaf[0] === '#2a1c66', c = glow ? ['#b8ffef', '#3ff0c8', '#14a89c'] : ['#ff9a72', '#ee3f24', '#a81d14'], stem = glow ? ['#dff6ff', '#9ab6e8'] : ['#fff3d8', '#d9b98c'];
      const one = (x, y, s) => { const m = a => a.map(v => [v[0] * s + x, v[1] * s + y]), g = p.g; p.poly(m([[-.26, 0], [-.2, -.8], [.2, -.8], [.28, 0], [0, .1]]), stem[1], t.ink, .12); p.poly(m([[-.26, 0], [-.2, -.8], [.02, -.8], [.02, .08]]), stem[0]);
        const cap = (k, dx, dy, col, line) => { g.beginPath(); g.moveTo(x + (-.95 * k + dx) * s, y + (-.72 + dy) * s); g.bezierCurveTo(x + (-.95 * k + dx) * s, y + (-.72 - 1.15 * k + dy) * s, x + (.95 * k + dx) * s, y + (-.72 - 1.15 * k + dy) * s, x + (.95 * k + dx) * s, y + (-.72 + dy) * s); g.quadraticCurveTo(x + dx * s, y + (-.72 + .42 * k + dy) * s, x + (-.95 * k + dx) * s, y + (-.72 + dy) * s); g.closePath(); if (line) { g.strokeStyle = line; g.lineWidth = .13; g.stroke(); } g.fillStyle = col; g.fill(); };
        cap(1, 0, 0, c[2], t.ink); cap(.86, -.08, -.06, c[1]); cap(.4, -.3, -.42, c[0]); for (const [a, b, r] of [[-.45, -.9, .15], [.12, -1.2, .19], [.5, -.86, .13], [.02, -.72, .1]]) p.oval(x + a * s, y + b * s, r * s, r * s * .8, '#ffffff'); };
      one(.75, .12, .62); one(-.15, 0, 1.1); p.tuft(-.75, .2, .6, t.bright, t.ink);
    },
    reeds(p, t) { for (const [x, h, l] of [[-.55, 2.5, -.2], [.05, 3.2, .05], [.6, 2.3, .25]]) { p.curve([[x * .5, 0], [x * .7, -h * .5], [x + l, -h]], t.ink, .24); p.curve([[x * .5, 0], [x * .7, -h * .5], [x + l, -h]], t.leaf[2], .13); p.oval(x + l, -h - .1, .17, .52, t.wood[2], t.ink, .12); p.oval(x + l - .05, -h - .16, .07, .36, t.wood[1]); } for (const [x, h, l] of [[-.9, 1.5, -.7], [.9, 1.6, .8], [.3, 1.9, .5], [-.3, 1.8, -.6]]) { p.poly([[x * .4 - .1, .05], [x * .6 + l * .4, -h * .6], [x * .5 + l, -h], [x * .6 + l * .3 + .15, -h * .45], [x * .4 + .12, .05]], t.leaf[2], t.ink, .12); } },
    statue(p, t) {
      const s = t.stone, g = p.g; p.oval(0, .12, 1.35, .62, t.water[3] + '99'); p.oval(0, .1, 1.18, .52, t.water[0]);
      for (const a of [-1.05, 1.05, -.62, .62, 0]) { p.poly([[a * .75, -.1], [a * 1.15 - .22, .18], [a * 1.25, .5 - Math.abs(a) * .18], [a * 1.15 + .22, .18]], t.flower[1][0], t.ink, .1); p.curve([[a * .8, .02], [a, .15], [a * 1.15, .33 - Math.abs(a) * .12]], '#ffffff', .05); }
      p.poly([[-.85, .05], [-.78, -.5], [.78, -.5], [.85, .05], [.4, .24], [-.4, .24]], s[2], t.ink, .13); p.poly([[.3, -.5], [.78, -.5], [.85, .05], [.4, .24]], s[3]); p.poly([[-.92, -.44], [-.8, -.7], [.8, -.7], [.92, -.44], [.4, -.3], [-.4, -.3]], s[1], t.ink, .1); p.poly([[-.8, -.7], [.8, -.7], [.86, -.56], [-.86, -.56]], s[0]);
      // the frog
      for (const e of [-1, 1]) p.oval(e * .62, -.88, .36, .28, e < 0 ? s[1] : s[2], t.ink, .12);
      p.oval(0, -1.35, .7, .68, s[2], t.ink, .13); p.oval(-.08, -1.4, .6, .58, s[1]); p.oval(-.05, -1.1, .4, .33, s[0]); for (const e of [-1, 1]) { p.oval(e * .38, -1.98, .28, .27, s[2], t.ink, .12); p.oval(e * .38 - .04, -2.02, .22, .2, s[0]); p.oval(e * .38, -1.96, .11, .13, s[3]); }
      p.curve([[-.4, -1.52], [0, -1.3], [.4, -1.52]], t.ink, .07); for (const e of [-1, 1]) p.poly([[e * .3 - .13, -.72], [e * .3 - .1, -1.02], [e * .3 + .1, -1.02], [e * .3 + .13, -.72]], s[1], t.ink, .08);
      p.poly([[-.3, -2.2], [-.36, -2.62], [-.13, -2.42], [0, -2.72], [.13, -2.42], [.36, -2.62], [.3, -2.2]], '#ffc62e', t.ink, .11); p.poly([[-.3, -2.2], [-.36, -2.62], [-.13, -2.42], [0, -2.72], [0, -2.2]], '#ffe573');
      p.ragged(.5, -1.72, .2, .13, t.moss, .7); p.ragged(-.55, -.6, .3, .1, t.moss, .7); p.curve([[.2, -1.75], [.32, -1.55], [.24, -1.36]], s[3], .05);
    },
    house(p, t) {
      const w = t.wood, g = p.g; p.poly([[.6, -2.6], [.6, -3.4], [1, -3.4], [1, -2.3]], t.stone[2], t.ink, .13); p.poly([[.6, -2.6], [.6, -3.4], [.78, -3.4], [.78, -2.5]], t.stone[1]); p.poly([[.52, -3.4], [.52, -3.6], [1.08, -3.6], [1.08, -3.4]], t.stone[1], t.ink, .1);
      p.poly([[-1.1, 0], [-.92, -1.6], [.92, -1.6], [1.1, 0], [.5, .22], [-.5, .22]], '#e2c491', t.ink, .15); p.poly([[-1.1, 0], [-.92, -1.6], [.1, -1.6], [.1, .22], [-.5, .22]], '#fbe8c0'); for (const [x, y] of [[-.85, -.3], [-.7, -.95], [.8, -.55]]) p.curve([[x, y], [x + .1, y - .04], [x + .22, y]], '#c39a5e', .05);
      const arch = (k, col, line) => { g.beginPath(); g.moveTo(-.38 * k, .22); g.lineTo(-.38 * k, -.6); g.quadraticCurveTo(0, -1.12 * k, .38 * k, -.6); g.lineTo(.38 * k, .22); g.closePath(); if (line) { g.strokeStyle = line; g.lineWidth = .13; g.stroke(); } g.fillStyle = col; g.fill(); }; arch(1.18, w[1], t.ink); arch(.95, w[3]); arch(.82, w[2]); p.curve([[0, .18], [0, -.8]], w[3], .05); p.oval(.2, -.3, .07, .07, '#ffd34d', t.ink, .05);
      for (const e of [-1, 1]) { p.oval(e * .72, -.75, .22, .25, w[1], t.ink, .1); p.oval(e * .72, -.75, .15, .18, '#ffe26a'); p.curve([[e * .72, -.93], [e * .72, -.57]], w[2], .045); p.curve([[e * .72 - .15, -.75], [e * .72 + .15, -.75]], w[2], .045); }
      const cap = (k, dx, dy, col, line) => { g.beginPath(); g.moveTo((-1.85) * k + dx, -1.35 + dy); g.bezierCurveTo(-1.9 * k + dx, -1.35 - 2.25 * k + dy, 1.9 * k + dx, -1.35 - 2.25 * k + dy, 1.85 * k + dx, -1.35 + dy); g.quadraticCurveTo(dx, -1.35 + .6 * k + dy, -1.85 * k + dx, -1.35 + dy); g.closePath(); if (line) { g.strokeStyle = line; g.lineWidth = .16; g.stroke(); } g.fillStyle = col; g.fill(); };
      cap(1, 0, 0, '#9c1c12', t.ink); cap(.93, -.08, -.08, '#e23b20'); cap(.55, -.5, -.62, '#ff6a40'); cap(.18, -.95, -1.05, '#ffb08a');
      for (const [x, y, r] of [[-1.15, -1.75, .22], [-.35, -2.35, .28], [.55, -2.1, .24], [1.2, -1.65, .18], [.1, -1.55, .2], [-.62, -1.4, .13]]) { p.oval(x + .03, y + .05, r, r * .78, '#7d140c'); p.oval(x, y, r, r * .76, '#fff1d6'); }
      p.poly([[-.5, .3], [.5, .3], [.62, .5], [-.62, .5]], t.stone[1], t.ink, .1); p.poly([[-.5, .3], [.5, .3], [.53, .37], [-.53, .37]], t.stone[0]); p.tuft(-1.1, .25, .8, t.bright, t.ink); p.tuft(1.15, .22, .7, t.bright, t.ink);
    },
    pumpkin(p, t) { const one = (x, y, s) => { for (const [dx, k] of [[-.62, .5], [.62, .5], [-.32, .56], [.32, .56], [0, .5]]) p.oval(x + dx * s, y - .55 * s, k * s, .62 * s, '#c4520f', t.ink, .13); for (const [dx, k, c] of [[.62, .48, '#c9560f'], [-.62, .48, '#f08a1e'], [.32, .5, '#e26f14'], [-.32, .52, '#ffa22e'], [0, .42, '#f58c1c']]) { p.oval(x + dx * s, y - .55 * s, k * s, .6 * s, c); p.curve([[x + dx * s + k * s * .75, y - .95 * s], [x + dx * s + k * s, y - .55 * s], [x + dx * s + k * s * .75, y - .15 * s]], '#a8430a', .04); } p.oval(x - .42 * s, y - .82 * s, .13 * s, .2 * s, '#ffd27a'); p.poly([[x - .1 * s, y - 1.05 * s], [x - .02 * s, y - 1.5 * s], [x + .25 * s, y - 1.55 * s], [x + .14 * s, y - 1.05 * s]], '#6d8a22', t.ink, .1); }; one(.95, .18, .6); one(-.15, 0, 1); p.curve([[-.1, -1.2], [-.9, -1.5], [-1.15, -.9]], t.ink, .11); p.curve([[-.1, -1.2], [-.9, -1.5], [-1.15, -.9]], '#86a52c', .05); p.tuft(.35, .3, .6, t.bright, t.ink); },
    hay(p, t) { const h = ['#fff0a0', '#ffd54a', '#e3a526', '#a86c12']; const bale = (x, y, s) => { const m = a => a.map(v => [v[0] * s + x, v[1] * s + y]); p.poly(m([[-.9, 0], [-.9, -.75], [-.6, -1.15], [1.05, -1.15], [1.05, -.4], [.8, 0]]), h[2], t.ink, .14); p.poly(m([[-.9, -.75], [-.6, -1.15], [1.05, -1.15], [.8, -.75]]), h[0]); p.poly(m([[.8, 0], [.8, -.75], [1.05, -1.15], [1.05, -.4]]), h[3]); p.poly(m([[-.9, 0], [-.9, -.75], [.8, -.75], [.8, 0]]), h[1]); for (let i = 0; i < 12; i++) { const a = -.8 + p.rnd() * 1.4, b = -.1 - p.rnd() * .55; p.curve(m([[a, b], [a + .22, b - .05]]), p.pick([h[2], h[0], h[3]]), .045); } for (const a of [-.45, .35]) { p.poly(m([[a, 0], [a, -.75], [a + .25, -1.15], [a + .36, -1.15], [a + .11, -.75], [a + .11, 0]]), '#8a3f1c'); } }; bale(.45, -.2, .85); bale(-.35, .22, .95); bale(.1, -.85, .8); },
    lantern(p, t) { p.oval(0, 0, .34, .18, t.stone[2], t.ink, .12); p.oval(-.04, -.05, .24, .1, t.stone[0]); p.poly([[-.1, 0], [-.09, -2.5], [.09, -2.5], [.1, 0]], t.wood[2], t.ink, .12); p.poly([[-.1, 0], [-.09, -2.5], [-.01, -2.5], [-.01, 0]], t.wood[0]); p.curve([[-.25, -2.3], [.4, -2.95], [.85, -2.35]], t.ink, .24); p.curve([[-.25, -2.3], [.4, -2.95], [.85, -2.35]], t.wood[1], .12); p.curve([[.85, -2.35], [.85, -2.1]], t.ink, .08); p.poly([[.5, -1.95], [.85, -2.2], [1.2, -1.95]], t.wood[2], t.ink, .1); p.poly([[.55, -1.95], [1.15, -1.95], [1.08, -1.2], [.62, -1.2]], '#ff9c1f', t.ink, .12); p.poly([[.62, -1.9], [1.08, -1.9], [1.02, -1.25], [.68, -1.25]], '#ffd84a'); p.oval(.85, -1.55, .15, .24, '#fffbd6'); p.curve([[.85, -1.95], [.85, -1.2]], t.ink, .04); p.poly([[.55, -1.2], [1.15, -1.2], [1.05, -1.05], [.65, -1.05]], t.wood[2], t.ink, .08); },
    crystal(p, t) { const shard = (x, y, h, w, l, c) => { const top = [x + l, y - h]; p.poly([[x - w, y - h * .22], [x + l - w * .8, y - h * .72], top, [x + l + w * .8, y - h * .66], [x + w, y - h * .15], [x, y + .12]], c[1], t.ink, .13); p.poly([[x - w, y - h * .22], [x + l - w * .8, y - h * .72], top, [x + l * .7 - w * .1, y - h * .55], [x, y + .12]], c[0]); p.poly([[x + l - w * .8, y - h * .72], top, [x + l * .7 - w * .1, y - h * .55]], '#ffffff'); p.poly([[x + l * .7 - w * .1, y - h * .55], top, [x + l + w * .8, y - h * .66]], c[2]); }; const v = ['#cf9dff', '#7434e0', '#a765ff'], b = ['#a8f2ff', '#2a86e8', '#5fc4ff']; shard(-.7, -.1, 1.5, .3, -.45, v); shard(.75, -.1, 1.8, .32, .45, b); shard(0, -.15, 2.7, .42, .05, v); shard(-.3, .12, 1.05, .25, -.18, b); shard(.38, .16, 1.2, .27, .2, v); for (const [x, y, r] of [[-.95, .12, .22], [.95, .14, .25], [.05, .3, .2]]) { p.oval(x, y, r, r * .65, t.stone[3], t.ink, .1); p.oval(x - .04, y - .05, r * .65, r * .35, t.stone[1]); } },
    // hollow log lying across the path; the open end faces left
    log(p, t) {
      const w = t.wood, g = p.g; g.beginPath(); g.roundRect(-1, -2.15, 2.6, 2.25, .3); g.strokeStyle = t.ink; g.lineWidth = .15; g.stroke(); g.fillStyle = w[2]; g.fill(); p.poly([[-1, -.65], [1.6, -.65], [1.6, .1], [-1, .1]], w[3]); p.poly([[-1, -2.1], [1.6, -2.1], [1.6, -1.6], [-1, -1.6]], w[1]);
      for (const [y, a, b] of [[-1.75, -.3, 1], [-1.4, 0, 1.6], [-1.12, -.3, .7], [-.85, .3, 1.5], [-.5, -.3, .9], [-.22, .1, 1.6]]) { p.curve([[a, y], [(a + b) / 2, y + .08], [b, y]], w[3], .08); p.curve([[a, y - .07], [(a + b) / 2, y + .01], [b, y - .07]], w[1], .035); }
      p.oval(-1, -1.02, .48, 1.14, w[1], t.ink, .15); p.oval(-1.02, -1.03, .4, 1.02, w[0]); p.oval(-1, -1, .3, .84, w[2]); p.oval(-.98, -.98, .26, .78, '#1c0f08'); p.oval(.85, -1.2, .27, .34, w[3], t.ink, .1); p.oval(.83, -1.23, .17, .22, w[1]);
      p.ragged(.3, -2.05, .75, .22, t.ink); p.ragged(.3, -2.08, .68, .17, t.moss); p.ragged(1.35, -1.95, .4, .2, t.moss); p.tuft(-.7, .22, .8, t.bright, t.ink); p.tuft(.7, .24, .9, t.bright, t.ink);
    },
    // stone gate over a path that comes down from the top
    gate(p, t) {
      const s = t.stone; for (const e of [-1, 1]) { let y = .1; for (const [w, h] of [[.42, .62], [.36, .6], [.4, .58], [.36, .52]]) { const x = e * 1.12; p.poly([[x - w, y], [x - w + .05, y - h], [x + w - .04, y - h + .03], [x + w, y]], s[2], t.ink, .12); p.poly([[x - w + .05, y - h], [x + w - .04, y - h + .03], [x + w * .4, y - h * .66], [x - w * .7, y - h * .7]], s[0]); p.poly([[x - w, y], [x - w + .05, y - h], [x - w * .7, y - h * .7], [x - w * .6, y - .05]], s[1]); y -= h; } }
      p.poly([[-1.75, -2.2], [-1.62, -2.85], [-.6, -3.15], [.6, -3.15], [1.62, -2.85], [1.75, -2.2], [.7, -2.3], [-.7, -2.3]], s[2], t.ink, .14); p.poly([[-1.62, -2.85], [-.6, -3.15], [.6, -3.15], [1.62, -2.85], [.65, -2.8], [-.65, -2.8]], s[0]); for (const x of [-.65, .65]) p.curve([[x, -2.8], [x * 1.05, -2.32]], t.ink, .05);
      p.oval(0, -2.55, .24, .2, '#0d3a4a', t.ink, .06); p.oval(0, -2.55, .15, .12, '#7dffd8'); for (const x of [-1.12, 1.12]) p.curve([[x - .1, -2.62], [x + .1, -2.45], [x - .08, -2.4]], '#7dffd8', .06); p.ragged(-1.15, -2.88, .42, .15, t.moss); p.ragged(1.3, -2.75, .3, .13, t.moss); p.curve([[-1.4, -2.75], [-1.62, -2.2], [-1.45, -1.7]], t.moss, .1); p.tuft(-1.35, .25, .8, t.bright, t.ink); p.tuft(1.4, .25, .8, t.bright, t.ink);
    }
  };
  const FRAME = { l: 2.3, r: 2.3, up: 4, down: .8 }, cache = {}, art = {};
  // picture of one prop: canvas plus its size in field units
  function sprite(kind, map) {
    const key = kind + map.id; if (art[key]) return art[key];
    const c = document.createElement('canvas'), k = 110; c.width = (FRAME.l + FRAME.r) * k; c.height = (FRAME.up + FRAME.down) * k;
    const g = c.getContext('2d'); g.scale(k, k); g.translate(FRAME.l, FRAME.up); PROPS[kind](pen(g, 5), THEMES[map.id]); return (art[key] = c);
  }
  const canvas = m => cache[m.id] || (cache[m.id] = ground(m));
  // ground with its props on it, for the menu
  function preview(m, width) {
    const c = document.createElement('canvas'), k = width / S.FIELD.w; c.width = width; c.height = S.FIELD.d * k; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(canvas(m), 0, 0, c.width, c.height);
    for (const [kind, x, y, s] of m.props.slice().sort((a, b) => a[2] - b[2])) g.drawImage(sprite(kind, m), (x - FRAME.l * s) * k, (y + (kind === 'log' ? .95 : 0) - FRAME.up * s) * k, (FRAME.l + FRAME.r) * s * k, (FRAME.up + FRAME.down) * s * k);
    return c;
  }
  // wooden planks behind the side panels
  function planks(m) {
    const t = THEMES[m.id], c = document.createElement('canvas'); c.width = 360; c.height = 720; const g = c.getContext('2d'), p = pen(g, 9), [a, b] = t.frame;
    g.fillStyle = a; g.fillRect(0, 0, 360, 720);
    for (let i = 0; i < 3; i++) { const x = i * 120; g.fillStyle = i % 2 ? '#00000014' : '#ffffff0d'; g.fillRect(x, 0, 120, 720); for (let j = 0; j < 9; j++) { const q = x + 10 + p.rnd() * 100, y = p.rnd() * 640, l = 60 + p.rnd() * 200; g.strokeStyle = p.rnd() < .6 ? '#0000001c' : '#ffffff14'; g.lineWidth = 2 + p.rnd() * 3; g.beginPath(); g.moveTo(q, y); g.bezierCurveTo(q + 6, y + l / 3, q - 6, y + l / 1.5, q + 2, y + l); g.stroke(); } if (i !== 1) { const y = 180 + i * 150; for (const r of [20, 13, 6]) { g.strokeStyle = '#00000026'; g.lineWidth = 3; g.beginPath(); g.ellipse(x + 60, y, r * .7, r, 0, 0, 7); g.stroke(); } } g.fillStyle = b; g.fillRect(x + 115, 0, 5, 720); g.fillStyle = '#ffffff2e'; g.fillRect(x, 0, 3, 720); }
    return c.toDataURL('image/png');
  }
  window.MapArt = { THEMES, FRAME, canvas, sprite, preview, planks };
})();
