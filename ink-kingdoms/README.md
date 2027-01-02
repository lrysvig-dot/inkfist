# Ink Kingdoms

A 1v1 kingdom war that runs in the browser. Take spots on the map, build your own fortress, advance through three ages and destroy the other headquarters. There is no time limit.

Press **Play a friend** and send the code or link, or **Practise against a bot**. Your running character can't fight; it builds and gives orders.

- **Four countries**, each with its own troops, buildings, power, upgrades and looks in every age:
  - **United States:** money and firepower. Stock exchange, airstrikes, Apache helicopters, missile silos
  - **England:** longbows and castles. Calls soldiers to where you click
  - **Japan:** samurai, ninjas nobody sees coming, gold from every spot it holds, typhoons
  - **Mongolia:** fast riders who shoot while they ride, gold for fallen enemies, a war horn, but no walls, gates or farms
- **Before the match** each player bans one troop or the power of the other
- **Barracks first:** troops are trained in a building in your base. Lose it and training stops. Builders come from the headquarters
- **Each new age has to be earned:** any three of four steps, different for every country (hold mines, build, win fights, destroy buildings...), then gold. The list is in the top left. A new age brings free troops and a lasting advantage
- **Secret goals:** one at a time, only you see yours, with a gold reward
- **Fog of war:** you see what your troops, buildings and your character are near. What you saw before stays grey, as you remember it; the rest is dark
- **Forests hide soldiers on foot:** enemies see them only from very close or when they shoot. Riders and machines can't go in, and fire hurts whoever is inside
- **The way your picked troops will go** is drawn on the ground, with a marker where they will stand
- **Builders:** buy them at your headquarters. Pick one or several, choose what to build and click where: they put it up, and they repair, upgrade and sell what you click on, one job after the other. By themselves they only help with what is right next to them
- **Squads:** pick troops and press Make a squad, then pick the whole squad with one click or its number. Builders can be a squad too
- **Your base:** a big area round your headquarters where only you can build. Farms earn gold, houses make room for more troops, and there are buildings for training, damage, sight and repairs
- **Build anywhere** on your own land: walls, gates, traps and guns, each with three levels. Drag to draw a wall: it turns corners, runs diagonally and joins up with towers and gates, and a gate or tower fits into a wall that stands. Everything can be rotated. Troops walk round walls if they can and break through if they can't
- **Weather:** clouds, rain and storms come and go, the same for both players. Rain turns paths to mud, and grass where troops walk. Mud slows soldiers by up to a quarter and heavy machines by up to 42%, then it dries. Flying machines don't mind
- **Change the map:** bridges over the streams, trenches, and burning forests down
- **Pick one of three upgrades** at every new age
- **Troops:** left click or drag a box to pick them, double click (or right click) what they should do: go there, take that spot, attack that troop or building. Train them from anywhere and plant a flag where new ones should go
- **Every troop beats another:** foot soldiers beat elite troops, elite troops beat heavy ones, heavy troops and siege beat groups of foot soldiers, riders hunt siege. The Train menu says what each one is good at
- **The bot** has three levels and plays a different plan each match

**Keys** (K shows them in the game): B build, T train, 1-9 pick what to build or train, or a saved troop group (hold the number to save), Tab next build tab, R rotate, U upgrade, X sell, Q all troops, G hold ground, C fall back, Shift while sending: do it after what they are doing now, N next age, V your country's power, H go home, M sound on or off.

**Play locally:** open `index.html` in a browser, with the `frogs-vs-bugs` folder next to this one (three.js and PeerJS are loaded from its `vendor` folder). There is nothing to install or build.

- `js/nations.js`: every country and every number. `BASE` is the standard game; a country's `rules` can change anything in it (names, prices, ages, troops, pieces, levels, upgrades, spots), `perks` multiply numbers and `power` is its own ability
- `js/sim.js`: how a match works, the map (`MAP`, streams, `FORESTS`), how troops find their way, and the bot
- `js/net.js`: online play. Raise `VERSION` whenever `nations.js` or `sim.js` change, so old and new pages don't play each other
- `js/models.js`, `kit.js`, `places.js`, `machines.js`: buildings, spots, headquarters, guns and vehicles of every country in every age, made from shapes by `maker.js`
- `js/people.js`: who every soldier is: face, hair, clothes, weapons, how they stand and fight. `actors.js` puts them together, `rig.js` moves their skeletons, `cast.js` decides who does what in a match
- `js/world.js`, `surface.js`, `leaves.js`: the land, what brick, wood, cloth and grass look like, and trees and plants
- `assets/surfaces.js`: what stone, brick, wood, bark, earth and grass look like, from free photo scans, made by `tools/surfaces.py`
- `js/lens.js`: the camera's lens: dark corners, glow, haze in the distance, the rolling mist of the fog of war, and film colours. The game makes the picture simpler by itself when a computer is slow (`STEPS` in `game.js`)
- `js/fog.js`: the fog of war: what I see, what I remember. Only for show, the match knows nothing of it
- `js/route.js`: the line and marker of where picked troops go
- `js/fx.js`: how machines move, smoke, shots and explosions. Only for show, it never touches the match
- `js/tones.js`, `music.js`: every sound effect, instrument and piece of music, worked out in code: no recordings. Each country has a calm and a battle piece for every age. `sound.js` plays them: distance, left and right, volume, and when the music changes. Also only for show
- `js/portrait.js`, `flags.js`: the small pictures in the buttons, and the flags
- `js/joins.js`: how walls, gates and towers join up
- `js/weather.js`: how rain, mud, puddle drops, footprints and lightning look. What the weather is comes from the match: `SKIES` (how long each lasts), `weather()` and `mire()` (how much mud slows troops) in `sim.js`
- `js/minimap.js`: the small map in the corner
- `js/game.js`: the picture, controls and menus
- `assets/models.js`: the sculpted bodies, clothes, animals, props and their animations. It is made by `tools/build.py`; the top of that file says what it needs
- `python3 tools/stamp.py`: run it before every publish. It writes `version.txt`, so that nobody keeps playing an old saved copy

**Add a country:** copy the `usa` block in `js/nations.js` under a new key and change it. It appears in the menu by itself. A country can change every number and name, add troops and buildings of its own (the United States has the Airfield), and take standard ones away with `null`. `need` in its `ages` is what the age asks for (`STEPS` in `js/sim.js`), `gift` and `boon` what it gives. `eras` holds what changes with each age. New troops without a look in `LOOK` in `js/models.js` get a plain one.

**Credits:** some buildings, props, trees and cars are based on free (CC0) packs by Kay Lousberg, www.kaylousberg.com, and the surfaces on free (CC0) photo scans from polyhaven.com and ambientcg.com; see `assets/CREDITS.txt`. People, clothes, weapons, animals, machines and all animations were made for this game.
