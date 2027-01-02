/* The countries' flags, drawn: Windows shows no flag emojis. */
window.Flags = (() => {
  const svg = (w, h, inside) => `<svg class="flag" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${inside}</svg>`, bar = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const star = (x, y, r) => `<path fill="#fff" d="M${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r * .4 : r; return (x + Math.sin(a) * q).toFixed(2) + ' ' + (y - Math.cos(a) * q).toFixed(2); }).join('L')}z"/>`;
  let stars = ''; for (let j = 0; j < 9; j++) for (let i = 0; i < (j % 2 ? 5 : 6); i++) stars += star(1.3 + i * 2.55 + (j % 2 ? 1.27 : 0), 1.1 + j * 1.45, .62);
  const gold = '#f9cf02', soyombo = `<g fill="${gold}"><path d="M5 3.2c1 1 .9 1.6.5 2 .5-.2.8-.7.8-1 .7 1.200.2 2.300-1.300 2.300s-2-1.100-1.300-2.300c0 .3.3.8.8 1-.4-.4-.5-1 .5-2z"/><circle cx="5" cy="7.700" r=".8"/><path d="M3.300 8.500a1.900 1.900 0 0 0 3.400 0 2.300 2.300 0 0 1-3.400 0z"/>${''}</g>${bar(2.600, 10.400, 1, 6.800, gold)}${bar(6.400, 10.400, 1, 6.800, gold)}<path fill="${gold}" d="M3.900 10.400h2.200L5 11.700zM3.900 15.900h2.200L5 17.200z"/>${bar(3.900, 12, 2.200, .5, gold)}${bar(3.900, 15.100, 2.200, .5, gold)}<circle cx="5" cy="13.800" r="1" fill="${gold}"/>`;
  return {
    usa: svg(38, 20, Array.from({ length: 13 }, (_, i) => bar(0, i * 20 / 13, 38, 20 / 13 + .05, i % 2 ? '#fff' : '#b22234')).join('') + bar(0, 0, 15.2, 20 * 7 / 13, '#3c3b6e') + stars.replace(/#fff/g, '#fff')),
    england: svg(30, 18, bar(0, 0, 30, 18, '#fff') + bar(13.2, 0, 3.6, 18, '#ce1124') + bar(0, 7.2, 30, 3.6, '#ce1124')),
    japan: svg(30, 20, bar(0, 0, 30, 20, '#fff') + '<circle cx="15" cy="10" r="6" fill="#bc002d"/>'),
    mongolia: svg(30, 20, bar(0, 0, 30, 20, '#c4272f') + bar(10, 0, 10, 20, '#015197') + soyombo)
  };
})();
