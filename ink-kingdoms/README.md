# Ink Kingdoms

A 1v1 kingdom war that runs in the browser. Take spots on the map, fortify them, advance through three ages and destroy the other headquarters. There is no time limit. First version: plain blocks, no models.

Press **Play a friend** and send the code or link, or **Practise against a bot**. Your running character is only for show; it changes nothing in the match.

**Play locally:** open `index.html` in a browser, with the `frogs-vs-bugs` folder next to this one (three.js and PeerJS are loaded from its `vendor` folder). There is nothing to install or build.

- `js/nations.js`: every country and every number. `BASE` is the standard game; a country's `rules` can change anything in it (names, prices, ages, troops, defenses, spots), `perks` multiply numbers and `power` is its own ability
- `js/sim.js`: how a match works, the map (`MAP`) and the bot
- `js/net.js`: online play. Raise `VERSION` whenever `nations.js` or `sim.js` change, so old and new pages don't play each other
- `js/game.js`: drawing, controls and menus

**Add a country:** copy the `usa` block in `js/nations.js` under a new key and change it. It appears in the menu by itself.
