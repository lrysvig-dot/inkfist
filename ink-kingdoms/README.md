# Ink Kingdoms

A 1v1 kingdom war that runs in the browser. Take spots on the map, build your own fortress, advance through three ages and destroy the other headquarters. There is no time limit. First version: plain blocks, no models.

Press **Play a friend** and send the code or link, or **Practise against a bot**. Your running character can't fight; it builds and gives orders.

- **Build anywhere** on your own land: ten kinds of pieces, each with three levels. Troops walk round walls if they can and break through if they can't
- **Change the map:** bridges over the streams, trenches, and burning forests down
- **Pick one of three upgrades** at every new age
- **Troops:** left click or drag a box to pick them, right click to send them anywhere, and tell them to hold their ground

**Play locally:** open `index.html` in a browser, with the `frogs-vs-bugs` folder next to this one (three.js and PeerJS are loaded from its `vendor` folder). There is nothing to install or build.

- `js/nations.js`: every country and every number. `BASE` is the standard game; a country's `rules` can change anything in it (names, prices, ages, troops, pieces, levels, upgrades, spots), `perks` multiply numbers and `power` is its own ability
- `js/sim.js`: how a match works, the map (`MAP`, streams, `FORESTS`), how troops find their way, and the bot
- `js/net.js`: online play. Raise `VERSION` whenever `nations.js` or `sim.js` change, so old and new pages don't play each other
- `js/game.js`: drawing, controls and menus

**Add a country:** copy the `usa` block in `js/nations.js` under a new key and change it. It appears in the menu by itself.
