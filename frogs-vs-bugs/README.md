# Frogs vs Bugs

A 1v1 tower defense game that runs in the browser. Two players, two separate tracks: place frogs to protect your eggs, and send bugs at the other player to raise your income.

This is an early test version: placeholder shapes, and the opponent is a bot. Online 1v1 is not in yet.

**Play locally:** open `index.html` in a browser. There is nothing to install or build.

## Where things are

- `js/sim.js`: all the rules and numbers (maps, frogs and their upgrade paths, bugs, sends, the 100 rounds, bot)
- `js/frog.js`: the Tongue Frog, with a look for every upgrade path and tier
- `js/maps.js`: how each map is painted (colours, water, trees, path)
- `js/ui.js`: the painted title scenes, frames and leaves
- `js/game.js`: drawing, controls and menus
- `style.css`: look of the panels
- `vendor/three.min.js`: three.js r159 (MIT licence), used for the 3D view
- `vendor/lilita-one.woff2`: the Lilita One font (SIL Open Font License)
