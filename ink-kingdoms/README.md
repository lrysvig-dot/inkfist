# Ink Kingdoms

A 1v1 kingdom war that runs in the browser. Take spots on the map, build your own fortress, advance through three ages and destroy the other headquarters. There is no time limit. First version: plain blocks, no models.

Press **Play a friend** and send the code or link, or **Practise against a bot**. Your running character can't fight; it builds and gives orders.

- **Your base:** a big area round your headquarters where only you can build. Farms earn gold, houses make room for more troops, and there are buildings for training, damage, sight and repairs
- **Build anywhere** on your own land: walls, gates, traps and guns, each with three levels. Troops walk round walls if they can and break through if they can't
- **Change the map:** bridges over the streams, trenches, and burning forests down
- **Pick one of three upgrades** at every new age
- **Troops:** left click or drag a box to pick them, double click (or right click) what they should do: go there, take that spot, attack that troop or building. Train them from anywhere and plant a flag where new ones should go

- **Every troop beats another:** Minutemen beat SEALs, SEALs beat tanks, tanks and howitzers beat groups of Minutemen, Rangers hunt howitzers. Howitzers also outrange machine guns
- **The bot** has three levels and plays a different plan each match

**Keys** (K shows them in the game): B build, T train, 1-9 pick what to build or train, or a saved troop group (hold the number to save), Tab next build tab, R upgrade, X remove, Q all troops, G hold ground, C fall back, Shift while sending: do it after what they are doing now, N next age, V airstrike, H go home.

**Play locally:** open `index.html` in a browser, with the `frogs-vs-bugs` folder next to this one (three.js and PeerJS are loaded from its `vendor` folder). There is nothing to install or build.

- `js/nations.js`: every country and every number. `BASE` is the standard game; a country's `rules` can change anything in it (names, prices, ages, troops, pieces, levels, upgrades, spots), `perks` multiply numbers and `power` is its own ability
- `js/sim.js`: how a match works, the map (`MAP`, streams, `FORESTS`), how troops find their way, and the bot
- `js/net.js`: online play. Raise `VERSION` whenever `nations.js` or `sim.js` change, so old and new pages don't play each other
- `js/game.js`: drawing, controls and menus

**Add a country:** copy the `usa` block in `js/nations.js` under a new key and change it. It appears in the menu by itself. A country can change every number and name, add troops and buildings of its own (the United States has the Airfield), and take standard ones away with `null`.
