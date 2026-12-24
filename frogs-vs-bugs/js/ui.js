/* Painted pieces for the menus: the title scene of each map and the carved frame around panels.
   Everything is drawn on canvas once and handed to style.css as an image. */
(function () {
  'use strict';
  const INK = '#16200f';
  const SCENES = {
    pond: { sky: ['#4fc3f0', '#b9f0ff', '#fff6c8'], sun: '#fffbe0', ray: '#ffffff38', far: ['#8ed8a8', '#6cc48e'], mid: ['#3f9f4a', '#5cba50'], near: ['#1f6e34', '#2f8b3c'], bank: ['#5fbe3a', '#9be34f', '#37862b'], water: ['#2fb9d8', '#1684b4', '#c9f6ff'], leaf: ['#17552b', '#238038'], bloom: '#ff9dc6' },
    bog: { sky: ['#ff9a4d', '#ffd08a', '#fff0bd'], sun: '#fff4c4', ray: '#fff3b03d', far: ['#f0b46a', '#e59a4c'], mid: ['#c9622a', '#e07d2f'], near: ['#8f3a1d', '#b34d22'], bank: ['#dba033', '#f6cf5a', '#a4661c'], water: ['#3aa9a0', '#1f7a7c', '#c8f4e4'], leaf: ['#6b2816', '#96391c'], bloom: '#ffd24d' },
    marsh: { sky: ['#1d1a55', '#4a3a9c', '#9c6fd0'], sun: '#eafcff', ray: '#bfe9ff22', far: ['#4a448f', '#5b519f'], mid: ['#2f3f85', '#3c5297'], near: ['#1c2a5e', '#263874'], bank: ['#2f7a78', '#52b39c', '#1b4d5c'], water: ['#2f5fc0', '#1b3a8c', '#a6e6ff'], leaf: ['#121a45', '#1b2860'], bloom: '#c79bff' }
  };
  const W = 1600, H = 900;
  const url = (c, solid) => `url(${solid ? c.toDataURL('image/jpeg', .9) : c.toDataURL('image/png')})`,   // browsers drop very long image addresses, so big paintings go as jpeg
    made = {}, once = (k, f) => made[k] || (made[k] = f());
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; return [c, g]; };
  const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

  function scene(id) {
    return once('scene-' + id, () => {
      const t = SCENES[id], [c, g] = sheet(W, H), rnd = dice(77), night = id === 'marsh';
      const fill = (stops, y0, y1) => { const q = g.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => q.addColorStop(i / (stops.length - 1), s)); return q; };
      g.fillStyle = fill(t.sky, 0, 620); g.fillRect(0, 0, W, H);
      // light and its rays
      const sx = 800, sy = 250; g.fillStyle = t.ray; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832 + .09; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * 1500, sy + Math.sin(a) * 1500); g.lineTo(sx + Math.cos(a + .17) * 1500, sy + Math.sin(a + .17) * 1500); g.fill(); }
      const glow = g.createRadialGradient(sx, sy, 20, sx, sy, 420); glow.addColorStop(0, t.sun); glow.addColorStop(.35, t.sun + 'aa'); glow.addColorStop(1, t.sun + '00'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
      if (night) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${.3 + rnd() * .7})`; g.beginPath(); g.arc(rnd() * W, rnd() * 430, 1 + rnd() * 2.4, 0, 7); g.fill(); }
      else for (const [x, y, s] of [[230, 150, 1.1], [1330, 120, 1.25], [1010, 60, .7], [520, 70, .6]]) { g.fillStyle = '#ffffffd9'; for (const [a, b, r] of [[-70, 8, 34], [-28, -12, 46], [24, -4, 42], [66, 10, 30]]) { g.beginPath(); g.arc(x + a * s, y + b * s, r * s, 0, 7); g.fill(); } g.fillStyle = '#ffffff70'; g.fillRect(x - 90 * s, y + 24 * s, 180 * s, 10 * s); }
      // a line of round treetops: dark edge, body, then lit tops
      const trees = (y, size, [dark, lit], edge, wave) => {
        const r = []; for (let x = -40; x < W + 80; x += size * .8) r.push([x, y + Math.sin(x / 210 + wave) * size * .55 + (rnd() - .5) * size * .7 - Math.pow(Math.abs(x - 800) / 800, 2) * size * 1.7, size * (.75 + rnd() * .5)]);
        const all = grow => { for (const [x, q, s] of r) { g.beginPath(); g.arc(x, q, s + grow, 0, 7); g.fill(); g.fillRect(x - s * .8, q, s * 1.6, H); } };
        if (edge) { g.fillStyle = edge; all(6); } g.fillStyle = dark; all(0); g.fillStyle = lit;
        for (const [x, q, s] of r) { g.beginPath(); g.arc(x - s * .16, q - s * .2, s * .68, 0, 7); g.fill(); g.fillStyle = dark; g.beginPath(); g.arc(x - s * .02, q - s * .02, s * .6, 0, 7); g.fill(); g.fillStyle = lit; for (let i = 0; i < 3; i++) { const a = 3.6 + i * .7; g.beginPath(); g.ellipse(x + Math.cos(a) * s * .38, q + Math.sin(a) * s * .38, s * .13, s * .07, a, 0, 7); g.fill(); } }
      };
      trees(470, 62, t.far, null, 0); trees(530, 78, t.mid, INK + '66', 2); trees(610, 92, t.near, INK, 4);
      // water
      g.fillStyle = INK; g.fillRect(0, 664, W, 8); g.fillStyle = fill([t.water[0], t.water[1]], 670, H); g.fillRect(0, 670, W, H); g.fillStyle = '#ffffff55'; g.fillRect(0, 670, W, 6);
      g.strokeStyle = t.water[2]; for (let i = 0; i < 26; i++) { const x = rnd() * W, y = 695 + rnd() * 190, l = 24 + rnd() * 60; g.globalAlpha = .35 + rnd() * .4; g.lineWidth = 3 + (y - 680) / 60; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 7, x + l, y); g.stroke(); } g.globalAlpha = 1;
      const pad = (x, y, r, flower) => { for (const [dy, k, col] of [[7, 1.07, INK], [0, 1.07, INK], [0, 1, t.bank[0]], [-2, .8, t.bank[1]]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + dy); g.ellipse(x, y + dy, r * k, r * .4 * k, 0, .5, 6.1); g.fill(); } if (flower) for (const [k, col] of [[1.18, INK], [1, t.bloom], [.55, '#fff7d0']]) for (let i = 0; i < 7; i++) { const a = 3.14 + i / 6 * 3.14; g.fillStyle = col; g.beginPath(); g.ellipse(x + r * .1 + Math.cos(a) * r * .22, y - r * .16 + Math.sin(a) * r * .2, r * .2 * k, r * .1 * k, a, 0, 7); g.fill(); } };
      pad(560, 740, 62); pad(690, 838, 84, true); pad(930, 762, 66, true); pad(1050, 850, 78); pad(805, 712, 36);
      // the two banks the teams stand on
      for (const m of [1, -1]) {
        g.save(); if (m < 0) { g.translate(W, 0); g.scale(-1, 1); }
        for (const [dy, dx, col] of [[-8, 8, INK], [0, 0, t.bank[2]], [0, -8, t.bank[0]]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-20, 668 + dy); g.bezierCurveTo(200, 632 + dy, 390 + dx, 690 + dy, 452 + dx, 776 + dy); g.bezierCurveTo(480 + dx, 830, 430 + dx, 880, 470 + dx, H + 20); g.lineTo(-20, H + 20); g.fill(); }
        g.fillStyle = t.bank[1]; for (let i = 0; i < 34; i++) { const x = rnd() * 390, y = 700 + rnd() * 190, l = 10 + rnd() * 16; for (const a of [-.5, 0, .5]) { g.beginPath(); g.moveTo(x - 4, y); g.quadraticCurveTo(x + a * l * .6, y - l * .6, x + a * l * 1.6, y - l); g.quadraticCurveTo(x + a * l * .9 + 3, y - l * .4, x + 4, y); g.fill(); } }
        g.restore();
      }
      // dark leaves framing the picture
      const leaf = (x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); for (const [k, col] of [[1.08, INK], [1, t.leaf[0]]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(l * .45, -w * k, l * k, 0); g.quadraticCurveTo(l * .45, w * k, -4, 0); g.fill(); } g.fillStyle = t.leaf[1]; g.beginPath(); g.moveTo(6, -2); g.quadraticCurveTo(l * .45, -w * .8, l * .93, -1); g.closePath(); g.fill(); g.strokeStyle = INK + '88'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, 0); g.lineTo(l * .86, 0); g.stroke(); g.restore(); };
      for (const [x, m] of [[0, 1], [W, -1]]) { for (let i = 0; i < 9; i++) { const a = -.15 + i * .2; leaf(x, -14, m > 0 ? a : Math.PI - a, 300 - Math.abs(i - 4) * 22 + rnd() * 40, 34); } for (let i = 0; i < 7; i++) { const a = -.25 - i * .2; leaf(x, H + 10, m > 0 ? a : Math.PI - a, 230 - Math.abs(i - 3) * 20 + rnd() * 40, 30); } }
      const v = g.createRadialGradient(800, 420, 480, 800, 450, 1000); v.addColorStop(0, '#0000'); v.addColorStop(1, night ? '#050520aa' : '#10200a88'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      return url(c, true);
    });
  }

  /* The carved frame, as a border image. Art is at twice the size it is shown at: 20 px of overhang for the leaves,
     then a 40 px bar, then 20 px where the corner plates reach over the contents. */
  function frame(id, rim) {
    return once('frame-' + id, () => {
      const N = 260, [c, g] = sheet(N, N), t = SCENES[id];
      const tone = (hex, k) => { const n = parseInt(hex.slice(1), 16), to = k > 0 ? 255 : 0, q = Math.abs(k); return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - q) + to * q).toString(16).padStart(2, '0')).join(''); };
      const ring = (inset, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(inset, inset, N - inset * 2, N - inset * 2, r); g.fill(); };
      ring(18, 26, INK); ring(23, 22, tone(rim, .55)); ring(28, 18, rim);
      const sh = g.createLinearGradient(0, 0, N, N); sh.addColorStop(0, tone(rim, .3)); sh.addColorStop(.5, rim); sh.addColorStop(1, tone(rim, -.3)); ring(31, 16, sh);
      ring(45, 10, tone(rim, -.38)); ring(50, 8, INK); ring(55, 5, '#00000000');
      // carved notches along the bar
      g.strokeStyle = tone(rim, -.3); g.lineWidth = 3; for (let i = 96; i < N - 90; i += 17) for (const [x, y, dx, dy] of [[i, 34, 6, 8], [i, N - 42, 6, 8], [34, i, 8, 6], [N - 42, i, 8, 6]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); }
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.roundRect(58, 58, N - 116, N - 116, 4); g.fill(); g.globalCompositeOperation = 'source-over';
      // corner plates with a bolt
      for (const [x, y] of [[40, 40], [N - 40, 40], [40, N - 40], [N - 40, N - 40]]) {
        for (const [r, col] of [[27, INK], [23, tone(rim, -.25)], [21, rim]]) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
        const b = g.createRadialGradient(x - 5, y - 6, 1, x, y, 15); b.addColorStop(0, '#fff'); b.addColorStop(.35, tone(rim, .45)); b.addColorStop(1, tone(rim, -.45)); g.fillStyle = INK; g.beginPath(); g.arc(x, y, 14.5, 0, 7); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(x, y, 11.5, 0, 7); g.fill();
      }
      // a sprig of leaves on two of the corners
      const [dark, lit] = [t.bank[2], t.bank[1]], leaf = (x, y, a, l) => { g.save(); g.translate(x, y); g.rotate(a); for (const [k, col] of [[1.3, INK], [1, t.bank[0]]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-3 * k, 0); g.quadraticCurveTo(l * .5, -l * .42 * k, l + (k - 1) * 16, 0); g.quadraticCurveTo(l * .5, l * .42 * k, -3 * k, 0); g.fill(); } g.fillStyle = lit; g.beginPath(); g.moveTo(2, -1); g.quadraticCurveTo(l * .5, -l * .36, l * .92, 0); g.fill(); g.strokeStyle = dark; g.lineWidth = 2; g.beginPath(); g.moveTo(3, 0); g.lineTo(l * .8, 0); g.stroke(); g.restore(); };
      for (const [x, y, f] of [[34, 34, 0], [N - 34, N - 34, Math.PI]]) { leaf(x, y, f - .12, 44); leaf(x, y, f + 1.69, 44); leaf(x, y, f + .78, 36); leaf(x, y, f - .75, 25); leaf(x, y, f + 2.32, 25); for (const [r, col] of [[9, INK], [6.5, t.bloom], [2.5, '#fff7d0']]) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
      return url(c);
    });
  }
  // leaves and flowers growing over the wood in a corner of the screen
  function vine(id) {
    return once('vine-' + id, () => {
      const [c, g] = sheet(420, 560), t = SCENES[id], rnd = dice(41), cols = [[t.bank[2], t.bank[0]], [t.leaf[1], t.bank[2]], [t.bank[0], t.bank[1]]];
      for (let i = 0; i < 46; i++) {
        const u = i / 46, side = i % 2, x = side ? 420 - rnd() * 60 : 420 - (1 - u) * 380 + rnd() * 30, y = side ? 560 - (1 - u) * 520 + rnd() * 30 : 560 - rnd() * 50, a = side ? Math.PI + (rnd() - .4) * 1.3 : -Math.PI / 2 + (rnd() - .6) * 1.3, l = 62 + u * 80 + rnd() * 26, w = l * .3, [d, b] = cols[Math.floor(rnd() * 3)];
        g.save(); g.translate(x, y); g.rotate(a); for (const [k, col] of [[7, INK], [0, d]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-k, 0); g.quadraticCurveTo(l * .45, -w - k, l + k, 0); g.quadraticCurveTo(l * .45, w + k, -k, 0); g.fill(); } g.fillStyle = b; g.beginPath(); g.moveTo(4, -1); g.quadraticCurveTo(l * .45, -w * .85, l * .94, 0); g.fill(); g.strokeStyle = INK + '77'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(4, 0); g.lineTo(l * .84, 0); g.stroke(); g.restore();
      }
      for (const [x, y, r] of [[262, 500, 30], [372, 372, 26], [352, 486, 36]]) for (const [k, col] of [[1.22, INK], [1, t.bloom], [.4, INK], [.3, '#ffe45c']]) { g.fillStyle = col; if (k < .5) { g.beginPath(); g.arc(x, y, r * k * 1.2, 0, 7); g.fill(); } else for (let i = 0; i < 6; i++) { const a = i * 1.0472; g.beginPath(); g.ellipse(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * .5 * k, r * .38 * k, a, 0, 7); g.fill(); } }
      return url(c);
    });
  }
  window.UIArt = { scene, frame, vine };
})();
