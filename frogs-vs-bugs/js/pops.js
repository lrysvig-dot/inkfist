/* The pictures of a pop and of a hit, drawn like a cartoon: a splat with an ink outline that swells, breaks and flies apart.
   PopArt.splat(color, i) is step i of STEPS in a bug's own colour, PopArt.spark(i) a small white hit. All square canvases. */
(function () {
  'use strict';
  const N = 160, STEPS = 4, INK = '#1b2016', made = {};
  const hex = c => '#' + c.toString(16).padStart(6, '0'), mix = (c, k) => '#' + [16, 8, 0].map(s => { const v = c >> s & 255; return Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
  const sheet = (key, draw) => made[key] || (made[key] = (() => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.translate(N / 2, N / 2); g.lineJoin = g.lineCap = 'round'; draw(g); return c; })());
  // uneven points, the same every time, so a splat looks drawn and not stamped out
  const LONG = [1, .8, .94, .74, 1, .86, .78, .97, .82, .9];
  const star = (r, dip) => { const p = new Path2D(), n = LONG.length; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, l = r * (i % 2 ? dip : LONG[i / 2]); p[i ? 'lineTo' : 'moveTo'](Math.sin(a) * l, -Math.cos(a) * l); } p.closePath(); return p; };
  const fill = (g, p, c, ink) => { if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(p); } g.fillStyle = c; g.fill(p); };
  // a drop flying outwards, fat end first
  const drop = (a, r, l, w) => { const s = Math.sin(a), c = -Math.cos(a), p = new Path2D(); p.moveTo(s * (r - l), c * (r - l)); p.quadraticCurveTo(s * r - c * w * 1.4, c * r + s * w * 1.4, s * (r + w), c * (r + w)); p.quadraticCurveTo(s * r + c * w * 1.4, c * r - s * w * 1.4, s * (r - l), c * (r - l)); p.closePath(); return p; };
  const splat = (color, i) => sheet('s' + color + i, g => {
    const body = hex(color), pale = mix(color, .55);
    if (i === 0) { fill(g, star(46, .62), pale, 9); fill(g, star(32, .62), '#fff'); }
    else if (i === 1) { fill(g, star(68, .6), body, 10); fill(g, star(54, .6), pale); fill(g, star(38, .62), '#fff'); }
    else { const far = i === 3; if (!far) { const p = star(62, .72), h = new Path2D(); h.addPath(p); h.arc(5, -4, 34, 0, 7, true); g.globalAlpha = .85; g.fillStyle = pale; g.fill(h, 'evenodd'); g.globalAlpha = 1; }
      for (let n = 0; n < 7; n++) { const k = LONG[n], a = (n + .3 + k * .3) * Math.PI * 2 / 7; fill(g, drop(a, (far ? 68 : 60) * (.82 + k * .18), (far ? 9 : 20) * k, (far ? 3.5 : 6) * k), n % 2 ? body : '#fff', far ? 4 : 5); } }
  });
  const spark = i => sheet('h' + i, g => { if (!i) { const p = new Path2D(); for (let n = 0; n < 12; n++) { const a = n * Math.PI / 6, r = n % 2 ? 24 : n % 4 ? 52 : 70; p[n ? 'lineTo' : 'moveTo'](Math.sin(a) * r, -Math.cos(a) * r); } p.closePath(); fill(g, p, '#ffd84a', 7); g.scale(.6, .6); fill(g, p, '#fff'); } else for (let n = 0; n < 6; n++) fill(g, drop(n * Math.PI / 3, 62, 24, 5), '#fff', 5); });
  window.PopArt = { STEPS, splat, spark };
})();
