# Frogs vs Bugs

A 1v1 tower defense game that runs in the browser. Two players, two separate tracks: place frogs and one hero to protect your eggs, and send bugs at the other player to raise your income.

Press **Quick match** to play whoever else is looking (or a bot if nobody is), **Play a friend** to make a game and send your friend the code or link, or **Play a bot**. Winning unlocks hero costumes, victory animations and quick messages; they change nothing in a match and are kept in the browser.

**Play locally:** open `index.html` in a browser. There is nothing to install or build.

## Where things are

- `js/sim.js`: all the rules and numbers (maps, frogs and their upgrade paths, bugs, sends, the 100 rounds, bot)
- `js/net.js`: online 1v1. The two browsers connect directly to each other and only swap moves; the free public [PeerJS](https://peerjs.com) server introduces them. If the rules in `sim.js` change, raise `VERSION` here so old and new pages don't play each other
- `js/frog.js`: the Tongue Frog, with a look for every upgrade path and tier
- `js/heroes.js`: how each hero looks, sculpted and drawn; their numbers, levels and abilities are the `HEROES` table in `sim.js`
- `js/rocky.js`: Rocky Ribbit, the rock star hero
- `js/necro.js`: Mortimer Croak, the necromancer hero; `js/bones.js`: his skeletons and dragon
- `js/robot.js`: Ribbit-9000, the robot hero with three forms
- `js/finals.js`: the shows of the final upgrades and of the heroes' big moments; what they do is `superMove` in `sim.js`
- `js/maps.js`: how each map is painted (colours, water, trees, path)
- `js/farmer.js`, `js/bubble.js`, `js/dart.js`, `js/chopper.js`, `js/jet.js`, `js/drum.js`, `js/ninja.js`, `js/wizard.js`, `js/general.js`, `js/sabo.js`: the other frogs, sculpted and drawn
- `js/troops.js`: the General's soldiers, tanks and airship, and how they move
- `js/skins.js`: the hero costumes; `js/unlocks.js`: what each number of wins unlocks
- `js/beetle.js`: the Beetle, the boss bug, and how his shell breaks; `js/bugs.js`: the bugs' icons
- `js/wasp.js`: the Wasp, calm and angry
- `js/ant.js`: the Red Ant and its armour, `js/art.js`: the drawn upgrade pictures, `js/pops.js`: the splats of a popped or hit bug, `js/glow.js`: bloom and the range circle, `js/sound.js`: every sound and the music, made in the browser
- `js/ui.js`: the painted title scenes, frames and leaves
- `js/game.js`: drawing, controls and menus
- `style.css`: look of the panels
- `vendor/three.min.js`: three.js r159 (MIT licence), used for the 3D view
- `vendor/peerjs.min.js`: PeerJS 1.5.5 (MIT licence), used for the online connection
- `vendor/lilita-one.woff2`: the Lilita One font (SIL Open Font License)

## Heroes

Before each match you pick a team: one hero and three of the eleven frogs (Tongue, Wizard, Ninja, Bubble, Dart, Chopper, Fighter Jet, General, Saboteur, Drummer, Farmer). The General Frog hardly fights himself: he calls troops who walk the path towards the bugs, and his paths decide which ones (infantry, tanks, or troops from the sky). The Orders button in his menu says how they fight (`STANCES` in `sim.js`), which of the kinds he knows come, and where on the path they wait. The Farmer Frog earns money in three ways: quick hands (sweeping up many lilies in one go pays more, and rainbow lilies burst into gold ones), patience (a bank whose interest grows while it is left alone), or farmhands (ducks that pick up, and a tractor that mows bugs on the path for cash). The Saboteur Frog throws sticky bombs and works against the other player: he steals their cash, jams their frogs, or smuggles extra bugs onto their side. The Drummer Frog makes the frogs near him better; tap him to see which. The Chopper Frog flies after bugs by himself; drag him somewhere and he stays there. The Fighter Jet Frog never stops: he flies attack runs through the bugs, and with the red pin in his menu you draw the line he attacks along. Each of his three paths turns him into something else, with its own ability: a bomber that sets the ground on fire, a bird of prey with missiles and two young birds beside him, or a flying saucer that stops flying runs, hovers over the bugs, burns and slows them and throws lightning. The Ninja Frog leaps off his mat from bug to bug, every cut in a row faster than the last, and his smoke makes bugs turn round and walk back. The Wizard Frog learns one of three schools: fire (he turns into a dragon), time (his spells echo and the clock stops) or tricks (bugs become snails). There are four heroes: Sir Croaks the knight, Rocky Ribbit, a rock star whose lightning jumps from bug to bug, Mortimer Croak, a necromancer who raises an army of seven kinds of skeletons, some with moves of their own that open as he levels up (`js/necro.js`, `js/bones.js`), and Ribbit-9000, a robot whose form (Blaster, Shock or Cannon) the player changes in the middle of a fight, with the buttons on the map or Q, W and E, and who jumps as a giant to a spot the player picks (`js/robot.js`). A hero is placed once, gains XP every round however many bugs he pops, and goes up to level 20; cash buys the XP that is still missing. Their abilities (Shield bash and Royal charge; Dance party and Monster solo; Super magnet and Giant robot, for example) open at levels 3 and 10, are free and recharge. Every final upgrade of a fighting frog, and level 20 of a hero, has a move of its own that goes off by itself every few seconds. Frogs that see camo have a "Camo first" switch.

## Bugs

Wasps come from round 5, every third round: fast, nothing slows them, and a hurt one gets angry and faster (bubbles, sleep and shoves still work). Ants get tougher every round, and some rounds bring camo or armoured ones. From round 25, every fifth round also brings a Beetle (two from round 65): slow, as tough as seven ants, and it bursts into four when it goes down. A Beetle can be sent too, but it does not raise your income.

Both players of an online match need the same `VERSION` in `js/net.js`; raise it whenever the rules in `js/sim.js` change.
