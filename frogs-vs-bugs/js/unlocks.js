/* What winning gives you: costumes for the heroes, more to say to the other player, and other ways to celebrate. Looks only: nothing
   here changes a match. The number of wins and what you wear are kept in this browser. */
(function () {
  'use strict';
  const SKINS = [
    { id: 'pirate', hero: 'croaks', name: 'Captain Croaks', wins: 3 },
    { id: 'space', hero: 'rocky', name: 'Cosmic Rocky', wins: 7 },
    { id: 'shark', hero: 'robo', name: 'Mecha Shark', wins: 15 },
    { id: 'samurai', hero: 'croaks', name: 'Shogun Croaks', wins: 25 },
    { id: 'pumpkin', hero: 'mort', name: 'Pumpkin King', wins: 35 }
  ];
  const svg = (id, k) => `<svg><use href="#i-${id}"/></svg>`, img = f => `<img alt="" src="${f()}">`, U = () => window.UpgradeArt;
  // the first four are free; both browsers must have the same list, because only the number is sent
  const SAYS = [
    { text: 'Good luck!', wins: 0 }, { text: 'Nice!', wins: 0 }, { text: 'Oops!', wins: 0 }, { text: 'Ha ha!', wins: 0 },
    { text: 'Ribbit!', wins: 1, pic: () => img(() => U().portraitOf('tongue', [0, 0, 0])) },
    { text: 'My eggs!', wins: 5, pic: () => svg('egg') },
    { text: 'Buzz off!', wins: 12, pic: () => img(() => U().oneBug(window.WaspArt.FIRST)) },
    { text: 'Bow down!', wins: 20, pic: () => svg('crown') },
    { text: 'Magic!', wins: 30, pic: () => img(() => U().portraitOf('wizard', [0, 0, 5])) }
  ];
  const PARTIES = [{ id: 'confetti', name: 'Confetti', wins: 0 }, { id: 'fireworks', name: 'Fireworks', wins: 2 }, { id: 'bubbles', name: 'Bubble bath', wins: 10 }, { id: 'eggs', name: 'Egg rain', wins: 18 }, { id: 'dance', name: 'Frog dance', wins: 28 }, { id: 'gold', name: 'Gold rush', wins: 50 }];
  let store = null; try { store = window.localStorage; } catch (e) { /* private browsing: kept until the page is closed */ }
  const read = k => { try { return store && store.getItem('frogs-vs-bugs-' + k); } catch (e) { return null; } }, write = (k, v) => { try { if (store) store.setItem('frogs-vs-bugs-' + k, v); } catch (e) { /* full */ } };
  let wins = Math.min(99999, Math.max(0, Math.floor(+read('wins')) || 0)), worn = {}, party = read('party');
  try { const w = JSON.parse(read('worn')); if (w && typeof w === 'object') worn = w; } catch (e) { /* not a list */ }
  const has = q => wins >= q.wins, skinOf = (hero, id) => SKINS.find(q => q.hero === hero && q.id === id), all = () => [...SKINS.map(q => Object.assign({ kind: 'skin' }, q)), ...SAYS.map((q, i) => Object.assign({ kind: 'say', i, name: `"${q.text}"` }, q)), ...PARTIES.map(q => Object.assign({ kind: 'party' }, q))].filter(q => q.wins).sort((a, b) => a.wins - b.wins);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* A celebration as HTML, for a box of any size: `k` makes the pieces bigger in a small box. */
  const some = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), any = (a, b) => (a + Math.random() * (b - a)).toFixed(2), COLORS = ['#ffd84a', '#69c847', '#ff6d52', '#49b2e0', '#ffb3d1'];
  const MAKE = {
    confetti: k => some(60 / k, i => `<i style="left:${any(0, 100)}%;background:${COLORS[i % 5]};animation-delay:${any(0, 2.5)}s;animation-duration:${any(2.2, 4.2)}s"></i>`),
    fireworks: k => some(Math.ceil(9 / k), n => { const c = COLORS[n % 5], d = any(0, 2.4); return `<b style="left:${any(8, 92)}%;top:${any(10, 62)}%;--s:${any(.7, 1.3)}">${some(14, i => `<i style="--a:${(i * 360 / 14).toFixed(0)}deg;--c:${i % 2 ? c : '#ffffff'};animation-delay:${d}s"></i>`)}</b>`; }),
    bubbles: k => some(34 / k, () => `<i style="left:${any(0, 100)}%;--s:${any(.5, 1.7)};animation-delay:${any(0, 4)}s;animation-duration:${any(3.4, 6)}s"></i>`),
    eggs: k => some(30 / k, () => `<i style="left:${any(0, 98)}%;--s:${any(.7, 1.3)};animation-delay:${any(0, 3)}s;animation-duration:${any(2, 3.4)}s">${svg('egg')}</i>`),
    gold: k => some(40 / k, i => `<i style="left:${any(0, 98)}%;--s:${any(.7, 1.3)};animation-delay:${any(0, 3)}s;animation-duration:${any(1.8, 3)}s">${svg(i % 6 ? 'coin' : 'crown')}</i>`),
    dance: k => { const w = U(), f = ['tongue', 'bubble', 'dart', 'ninja', 'wizard', 'farmer']; return some(k > 1 ? 2 : 6, i => `<i style="left:${k > 1 ? 4 + i * 48 : 1 + i * 16.6}%;animation-delay:${(i % 2 * .3).toFixed(2)}s"><img alt="" src="${w.wholeOf(f[i])}"></i>`); }
  };
  window.Unlocks = {
    SKINS, SAYS, PARTIES, has, all, get wins() { return wins; },
    /* Counts a win and returns what it unlocked. */
    win() { wins++; write('wins', wins); return all().filter(q => q.wins === wins); },
    next: () => all().find(q => q.wins > wins),
    skin(hero) { const q = skinOf(hero, worn[hero]); return q && has(q) ? q.id : ''; },
    wear(q) { if (!has(q)) return; worn[q.hero] = worn[q.hero] === q.id ? '' : q.id; write('worn', JSON.stringify(worn)); },
    get party() { const q = PARTIES.find(q => q.id === party); return q && has(q) ? q.id : 'confetti'; }, set party(id) { const q = PARTIES.find(q => q.id === id); if (q && has(q)) { party = id; write('party', id); } },
    // what the other browser says it wears: only what is on the lists counts
    clean: (o, hero) => ({ skin: o && typeof o === 'object' && skinOf(hero, o.skin) ? o.skin : '', party: o && typeof o === 'object' && PARTIES.some(q => q.id === o.party) ? o.party : 'confetti' }),
    bot: hero => { const own = SKINS.filter(q => q.hero === hero); return own.length && Math.random() < .4 ? pick(own).id : ''; },
    celebrate(box, id, side, k) { box.className = 'party ' + id + (side ? ' theirs' : ''); box.style.setProperty('--k', k || 1); box.innerHTML = MAKE[id](k || 1); }
  };
})();
