// The small map in the corner: the land, the spots in the colour of who owns them, and where all my own troops are.
// The other side's troops are not on it.
(function () {
  'use strict';
  const S = window.Sim, WIDE = S.W * 2, LONG = S.H * 2, MINE = '#8fd4ff';
  window.Minimap = function (canvas) {
    const x = canvas.getContext('2d'), land = document.createElement('canvas'), css = c => '#' + c.toString(16).padStart(6, '0'); let W = 0, H = 0, one = 1, wet = -99; const mud = document.createElement('canvas'), mx = mud.getContext('2d'), dots = mx.createImageData(S.COLS, S.CELLS / S.COLS); mud.width = S.COLS; mud.height = S.CELLS / S.COLS;
    const X = a => (a / WIDE + .5) * W, Y = b => (b / LONG + .5) * H;
    function dot(x, a, b, r) { x.beginPath(); x.arc(X(a), Y(b), r, 0, 7); x.fill(); }
    function size() {                                 // the land never changes, so it is drawn once for every size
      const d = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d); if (!w || !h) return false; if (w === W && h === H) return true;
      W = canvas.width = land.width = w; H = canvas.height = land.height = h; one = w / 190; const q = land.getContext('2d'); q.fillStyle = '#4d6b3c'; q.fillRect(0, 0, W, H);
      const c = S.C / WIDE * W; for (let i = 0; i < S.CELLS; i++) { const wet = S.WATER[i], wood = S.WOOD[i] >= 0; if (!wet && !wood) continue; const p = S.mid(i); q.fillStyle = wet ? '#6fa3c4' : '#33502b'; q.fillRect(X(p.x) - c / 2 - .5, Y(p.z) - c / 2 - .5, c + 1, c + 1); }
      return true;
    }
    /* g: the match, me: my side, you: where I walk and look, chosen: the troops I picked, color: a side's colour */
    return { draw(g, me, you, yaw, chosen, color) {
      if (!size()) return; x.drawImage(land, 0, 0);
      if (g.sky.mud) { if (g.n < wet || g.n - wet > 30) { wet = g.n; for (let c = 0; c < S.CELLS; c++) { const i = c * 4; dots.data[i] = 104; dots.data[i + 1] = 70; dots.data[i + 2] = 40; dots.data[i + 3] = Math.max(0, Math.min(215, (g.mud[c] - S.FIRM) * .5)); } mx.putImageData(dots, 0, 0); } x.drawImage(mud, 0, 0, W, H); }      // brown where mud slows troops
      g.spots.forEach(p => { const r = (p.k === 'hq' ? 5 : 2.6) * one, a = X(p.x), b = Y(p.z); x.fillStyle = '#0008'; x.fillRect(a - r - one, b - r - one, r * 2 + one * 2, r * 2 + one * 2); x.fillStyle = p.o < 0 ? '#c9ccd0' : css(color(p.o)); x.fillRect(a - r, b - r, r * 2, r * 2); });
      const own = g.units.filter(u => u.s === me); x.fillStyle = '#0b1a28'; for (const u of own) dot(x, u.x, u.z, 2.9 * one); x.fillStyle = MINE; for (const u of own) if (!chosen.has(u.id)) dot(x, u.x, u.z, 2 * one); x.fillStyle = '#fff'; for (const u of own) if (chosen.has(u.id)) dot(x, u.x, u.z, 2.3 * one);
      x.save(); x.translate(X(you.x), Y(you.z)); x.rotate(Math.PI - yaw); x.beginPath(); x.moveTo(0, -6.5 * one); x.lineTo(4.4 * one, 5 * one); x.lineTo(0, 2.6 * one); x.lineTo(-4.4 * one, 5 * one); x.closePath(); x.fillStyle = '#ffd54a'; x.strokeStyle = '#1b2430'; x.lineWidth = 1.6 * one; x.stroke(); x.fill(); x.restore();
    } };
  };
})();
