/* Every country. To add one, copy the `usa` block, give it a new key and change what you like: it shows up in the menu by itself.

   rules:  anything in BASE below can be changed here (names, prices, strengths, ages, spots, even new troops). What you leave out stays as in BASE, and null takes
           something away (troops: { scout: null }). A troop or piece that BASE doesn't have is that country's own, and the menu says so.
   perks:  shown in the menu. `mult` multiplies one of the numbers in MULT; several perks on the same number stack.
   paths:  (in rules) three upgrades for each new age; the player picks one. They use `mult` like the perks.
   eras:   (in rules) one more set of changes for each age, laid on top while the player is in it: mostly names, but anything in BASE works.
   ways:   shown in the menu: what makes the country different.
   power:  the country's own ability. kind 'strike' bombs a place, 'call' brings troops, 'storm' slows and hurts enemies in a place, 'rush' makes all troops
           faster and stronger for a while (see `power` in sim.js). */
(function (root) {
  'use strict';
  const BASE = {
    gold: 100, income: 1.5, cap: 60, start: ['infantry', 'infantry'], crew: 2,      // gold at the start, gold a second, most troops at once, the first troops and builders
    // a match starts slowly and speeds up with every age. power multiplies the health and damage of everything you have, earn your gold, pace the time troops take to train, dear what they cost (not builders)
    ages: [{ name: 'Age 1', power: 1, earn: .8, pace: 5.2, dear: 1.8 }, { name: 'Age 2', cost: 850, time: 75, power: 1.25, earn: 1.2, pace: 3.1, dear: 1.45 }, { name: 'Age 3', cost: 2400, time: 110, power: 1.6, earn: 1.7, pace: 1.9, dear: 1.2 }],
    /* A new age has to be earned. Each country's ages say how (need): any `of` of these, counted in STEPS in sim.js, then the gold. Once reached, a step stays reached.
       What a new age gives at once: gift: these troops, free, and boon: a lasting advantage (mult works like a perk's), besides what opens with it. */
    of: 3,
    hall: 'hall',      // the building troops are trained in: without one only builders can be trained
    /* cost in gold, time in seconds to train, rate: seconds between shots, age: the age it opens at (0 is the first),
       siege: how much of its damage counts against a headquarters, so a starter army can't win the match,
       strong: times the damage against those troops, splash: a shot also hits everyone that close to the target, breaks: times the damage against pieces,
       heals: health a second for troops near it, flies: over walls, water and traps, moves: it shoots while it walks, hides: unseen until it is close or strikes, aura: troops near it do more damage and are faster (pieces can have it too),
       as: which standard troop it counts as for `strong`, limit: how many at once, needs: only after an upgrade that `opens` it,
       builds: puts up buildings and repairs them, never fights and takes no room in the army, heavy: counts for heavyCost, forges: how many forges you must hold, size and shape: how the block looks (box, cone, cylinder),
       wide: how much ground it takes, from its middle to its side, as big as its model (a list: one for each age). Left out: a person on foot */
    troops: {
      infantry: { name: 'Infantry', cost: 30, time: 3, hp: 100, dmg: 9, rate: .8, range: 6, speed: 5, siege: .05, strong: { elite: 1.5 }, age: 0, size: 1, shape: 'box' },
      scout: { wide: 1.15, name: 'Scout', cost: 25, time: 2, hp: 70, dmg: 6, rate: .6, range: 5, speed: 8.5, siege: .03, strong: { artillery: 6 }, age: 0, size: .8, shape: 'cone' },
      artillery: { wide: 1.15, name: 'Artillery', cost: 90, time: 6, hp: 70, dmg: 26, rate: 2.4, range: 16, speed: 3.2, splash: 2, breaks: 2, siege: 2.5, heavy: true, age: 1, size: 1.3, shape: 'cylinder' },
      tank: { wide: 1.15, name: 'Tank', cost: 160, time: 9, hp: 560, dmg: 40, rate: 1.3, range: 8, speed: 4, splash: 1.2, siege: 1.6, heavy: true, age: 2, size: 2, shape: 'box' },
      elite: { name: 'Elite', cost: 110, time: 5, hp: 270, dmg: 29, rate: .6, range: 8, speed: 7, siege: .5, strong: { tank: 3 }, age: 1, forges: 2, size: 1.2, shape: 'cone' },
      medic: { name: 'Medic', cost: 60, time: 4, hp: 90, dmg: 3, rate: 1, range: 6, speed: 5, siege: 0, heals: { hp: 5, range: 7 }, age: 1, size: 1, shape: 'box' },
      builder: { name: 'Builder', cost: 45, time: 4, hp: 70, dmg: 0, rate: 1, range: 1, speed: 5, siege: 0, builds: 1, limit: 10, age: 0, size: 1, shape: 'box' },
      beast: { wide: 2.3, name: 'Beast', hp: 1500, dmg: 60, rate: .9, range: 7, speed: 6, siege: .5, age: 0, free: true, size: 3.4, shape: 'cone' }   // never trained: the nest gives it
    },
    /* What players place on their own land, one grid square each. age: when it opens. solid: enemy troops can't walk through it, gate: your own can.
       dmg with range: it shoots, one shot every `rate` seconds; splash: a shot also hits everyone that close to the target. heal with range: it
       heals. uses: it hurts who steps on it and is gone after that many. slow: how fast enemies still go on it. hides: the enemy can't see it.
       base: only in your own base, the area round your headquarters where nobody else can ever build. limit: how many you can have, more: how much
       dearer each next one gets. income: gold a second, grow: it rises to so many times that in so many seconds, room: more troops, mult: like the perks (# in its text becomes the percentage), sight: how far it sees, repair: health a second for
       every piece in range. */
    pieces: {
      hall: { name: 'Barracks', cost: 80, hp: 650, solid: true, trains: true, base: true, limit: 2, more: .5, age: 0 },
      farm: { name: 'Farm', cost: 80, hp: 150, income: .5, base: true, limit: 12, more: .2, age: 0 },
      house: { name: 'House', cost: 120, hp: 300, solid: true, room: 4, base: true, limit: 4, more: .25, age: 0 },
      school: { name: 'School', cost: 150, hp: 300, solid: true, mult: { troopTime: .92 }, text: 'Troops train #% faster', base: true, limit: 2, more: .5, age: 0 },
      radar: { name: 'Radar', cost: 150, hp: 200, solid: true, sight: 50, base: true, limit: 1, age: 1 },
      armory: { name: 'Armory', cost: 250, hp: 350, solid: true, mult: { troopDmg: 1.06 }, text: 'Troops do #% more damage', base: true, limit: 2, more: .5, age: 1 },
      workshop: { name: 'Workshop', cost: 180, hp: 300, solid: true, repair: 6, range: 12, base: true, limit: 3, age: 1 },
      market: { name: 'Market', cost: 220, hp: 300, solid: true, income: 2, base: true, limit: 3, more: .4, age: 1 },
      factory: { name: 'Factory', cost: 400, hp: 600, solid: true, income: 1.5, mult: { heavyCost: .9 }, text: 'Heavy troops cost #% less', base: true, limit: 2, more: .5, age: 2 },
      monument: { name: 'Monument', cost: 1200, hp: 2500, solid: true, income: 5, aura: { dmg: 1.25, speed: 1.1, range: 30 }, base: true, limit: 1, age: 2 },
      wall: { name: 'Wall', cost: 10, hp: 200, solid: true, age: 0 },
      steel: { name: 'Steel wall', cost: 35, hp: 650, solid: true, age: 1 },
      fort: { name: 'Fortress wall', cost: 80, hp: 1500, solid: true, age: 2 },
      gate: { name: 'Gate', cost: 15, hp: 200, solid: true, gate: true, age: 0 },
      wire: { name: 'Barbed wire', cost: 12, hp: 80, slow: .45, age: 0 },
      trap: { name: 'Spike trap', cost: 25, hp: 100, dmg: 40, uses: 10, age: 0 },
      mine: { name: 'Mine', cost: 40, hp: 40, dmg: 130, splash: 4, uses: 1, hides: true, age: 1 },
      turret: { name: 'Turret', cost: 90, hp: 300, solid: true, dmg: 12, rate: .6, range: 14, age: 0 },
      sniper: { name: 'Sniper tower', cost: 130, hp: 220, solid: true, dmg: 60, rate: 2.5, range: 24, age: 1 },
      mortar: { name: 'Mortar', cost: 170, hp: 260, solid: true, dmg: 32, splash: 4, rate: 3, range: 19, age: 1 },
      bunker: { name: 'Bunker', cost: 260, hp: 900, solid: true, dmg: 26, rate: .5, range: 15, age: 2 },
      flamer: { name: 'Fire tower', cost: 120, hp: 350, solid: true, dmg: 14, splash: 2.5, rate: .5, range: 8, age: 1 },
      garrison: { name: 'Garrison', cost: 70, hp: 200, solid: true, heal: 5, range: 9, age: 0 }
    },
    // every piece can go up in level. cost: times the piece's own price, hp and power: times what the first level has (power is damage, healing, repair or income; room, sight and mult count once more)
    levels: [{ hp: 1, power: 1 }, { cost: 1, hp: 1.8, power: 1.5 }, { cost: 2, hp: 3, power: 2.2 }],
    most: 200, work: .25, mend: 14, land: 15.6, base: 44, back: 6,                // work: seconds one builder needs for every gold a piece costs, mend: health a second a builder repairs, land: how far round your spots you can build, base: how big your own base is, back: how far its middle lies behind the headquarters
    // what changes the map itself, for both players
    tools: { bridge: { name: 'Bridge', cost: 60, hp: 400 }, trench: { name: 'Trench', cost: 15, speed: .4 }, burn: { name: 'Burn forest', cost: 40, time: 5 } },
    tribute: 0, loot: 0,                                             // gold a second for every spot held, and the part of a fallen enemy troop's price that you get
    // for every age after the first: the upgrades to pick one from
    paths: [],
    // every spot but the headquarters can be fortified (fort): each level adds guns and makes it harder to take. up: what making it better costs, each: what that multiplies (gold: income, barracks: training time, forge: damage)
    // guns: how many guns are built into it, and gun: what each is like; heal: health a second for it and the troops there; armor: the part of every hit that gets through
    fort: [{ cost: 90, work: 22, guns: 1, slow: 1.6 }, { cost: 220, work: 40, guns: 2, slow: 2.4 }, { cost: 480, work: 65, guns: 3, slow: 3.5 }], post: { dmg: 11, rate: .7, range: 14 },      // slow: times as long to take, post: what each gun is like
    spots: {
      hq: { name: 'Headquarters', hp: 14000, armor: .18, guns: 3, gun: { dmg: 12, rate: .6, range: 14 }, heal: 10, sight: 22 },
      gold: { name: 'Gold mine', income: .9, up: [{ cost: 130, work: 30 }, { cost: 380, work: 60 }], each: [1, 1.8, 3], sight: 16 },
      tower: { name: 'Watchtower', sight: 44 },
      barracks: { name: 'Barracks', up: [{ cost: 120, work: 26 }, { cost: 300, work: 50 }], each: [1, .75, .55], sight: 16 },
      forge: { name: 'Forge', dmg: .1, up: [{ cost: 200, work: 40 }, { cost: 450, work: 65 }], each: [1, 1.5, 2], sight: 16 },
      nest: { name: 'Nest', hold: 150, gives: 'beast', sight: 16 }
    }
  };
  const MULT = ['income', 'troopCost', 'troopTime', 'troopHp', 'troopDmg', 'troopSpeed', 'buildCost', 'buildHp', 'wallHp', 'turretDmg', 'heavyCost', 'powerCool', 'capture', 'ageCost', 'ageTime', 'farm', 'room', 'heal', 'loot'];      // farm: what farms earn, room: what houses hold, heal: healing and repairs

  const NATIONS = {
    usa: {
      name: 'United States', flag: '🇺🇸', style: 'Money and firepower',
      ways: ['Stock exchange: earns more the longer it stands', 'Navy SEALs, and rocket launchers in the last age', 'Airstrikes, and airfields to call them sooner'],
      perks: [{ name: 'Land of opportunity', text: '+15% gold', mult: { income: 1.15 } }, { name: 'Arsenal of democracy', text: 'Troops train 20% faster', mult: { troopTime: .8 } }],
      power: { name: 'Airstrike', kind: 'strike', text: 'Bombs the place you click', age: 1, cool: 60, delay: 2, radius: 9, dmg: 120, spotDmg: 350 },
      rules: {
        ages: [{ name: 'Colonial' },
          { name: 'Industrial', need: [{ t: 'has', k: 'exchange', n: 2 }, { t: 'mines', n: 4 }, { t: 'has', k: 'farm', n: 4 }, { t: 'kills', n: 10 }], gift: ['elite', 'elite', 'medic'], boon: { name: 'Mass production', text: 'Buildings cost 15% less', mult: { buildCost: .85 } } },
          { name: 'Modern', need: [{ t: 'earned', n: 6000 }, { t: 'spots', n: 12 }, { t: 'level', n: 6 }, { t: 'kills', n: 45 }], gift: ['tank', 'copter'], boon: { name: 'Superpower', text: 'Troops do 10% more damage', mult: { troopDmg: 1.1 } } }],
        troops: {
          infantry: { name: 'Minuteman' }, scout: { wide: [.62, 1.15, 1.4], name: 'Ranger' }, artillery: { name: 'Howitzer' }, tank: { wide: 2, name: 'Abrams tank' }, elite: { wide: [1.15, 1.15, .62], name: 'Navy SEAL' }, beast: { name: 'Giant eagle', speed: 9 },
          frontier: { name: 'Frontiersman', as: 'infantry', cost: 48, time: 4, hp: 75, dmg: 24, rate: 1.9, range: 11, speed: 5.5, siege: .05, age: 0, size: .9, shape: 'cone' },
          trooper: { wide: 1.15, name: 'Cavalry trooper', as: 'scout', cost: 75, time: 5, hp: 170, dmg: 16, rate: .8, range: 6, speed: 8, moves: true, siege: .15, strong: { artillery: 2.5 }, age: 1, size: 1.3, shape: 'box' },
          copter: { wide: 1.9, name: 'Apache helicopter', as: 'elite', cost: 230, time: 11, hp: 380, dmg: 42, rate: .9, range: 10, speed: 9, flies: true, moves: true, siege: .8, strong: { tank: 1.6 }, heavy: true, age: 2, size: 1.8, shape: 'box' },
          rocket: { wide: 1.7, name: 'Rocket launcher', as: 'artillery', needs: true, cost: 150, time: 8, hp: 110, dmg: 46, rate: 3, range: 21, speed: 3.4, splash: 3.2, breaks: 2, siege: 2, heavy: true, age: 2, size: 1.5, shape: 'cylinder' }
        },
        pieces: {
          turret: { name: 'Machine gun' }, garrison: { name: 'Field hospital' }, school: { name: 'Boot camp' }, workshop: { name: 'Engineers' },
          exchange: { name: 'Stock exchange', cost: 150, hp: 250, solid: true, income: .7, grow: { to: 3, time: 240 }, base: true, limit: 3, more: .4, age: 0 },
          airfield: { name: 'Airfield', cost: 300, hp: 400, solid: true, mult: { powerCool: .8 }, text: 'Airstrikes recharge #% faster', base: true, limit: 2, more: .5, age: 1 },
          silo: { name: 'Missile silo', cost: 450, hp: 500, solid: true, dmg: 150, splash: 5, rate: 9, range: 42, base: true, limit: 2, more: .5, age: 2 },
          monument: { name: 'Statue of Liberty' }, factory: { name: 'Car factory' }, fort: { name: 'Armored wall' }, market: { name: 'General store' },
          gatling: { name: 'Gatling gun', needs: true, cost: 140, hp: 320, solid: true, dmg: 7, rate: .15, range: 12, age: 1 }
        },
        paths: [null, [
          { name: 'Gatling works', text: 'You can build Gatling guns', mult: {}, opens: 'gatling' },
          { name: 'Railroads', text: 'Troops move 25% faster', mult: { troopSpeed: 1.25 } },
          { name: 'Wall Street', text: '+25% gold', mult: { income: 1.25 } }
        ], [
          { name: 'Air Force', text: 'Airstrikes recharge twice as fast', mult: { powerCool: .5 } },
          { name: 'Arsenal', text: 'Howitzers and tanks cost 25% less', mult: { heavyCost: .75 } },
          { name: 'Rocket program', text: 'You can train Rocket launchers', mult: {}, opens: 'rocket' }
        ]],
        eras: [
          { troops: { infantry: { name: 'Minuteman' }, scout: { name: 'Scout' } },
            pieces: { hall: { name: 'Militia hall' }, house: { name: 'Log cabin' }, farm: { name: 'Corn field' }, turret: { name: 'Musket post' }, wall: { name: 'Log wall' }, gate: { name: 'Log gate' }, garrison: { name: 'Field surgeon' }, school: { name: 'Drill yard' } } },
          { troops: { infantry: { name: 'Union soldier' }, scout: { name: 'Cowboy' }, artillery: { name: 'Field gun' }, elite: { name: 'Rough Rider' }, medic: { name: 'Field medic' } },
            pieces: { hall: { name: 'Army barracks' }, house: { name: 'Brick house' }, farm: { name: 'Ranch' }, turret: { name: 'Machine gun' }, wall: { name: 'Brick wall' }, gate: { name: 'Iron gate' }, sniper: { name: 'Rifle tower' }, garrison: { name: 'Field hospital' }, school: { name: 'Boot camp' } } },
          { troops: { infantry: { name: 'Marine' }, scout: { name: 'Humvee' }, artillery: { name: 'Howitzer' }, elite: { name: 'Navy SEAL' }, medic: { name: 'Combat medic' } },
            pieces: { hall: { name: 'Training base' }, house: { name: 'Skyscraper' }, farm: { name: 'Solar farm' }, turret: { name: 'Auto turret' }, wall: { name: 'Concrete wall' }, gate: { name: 'Blast gate' }, sniper: { name: 'Sniper tower' }, garrison: { name: 'Hospital' }, school: { name: 'Academy' } } }
        ],
        spots: { hq: { name: 'Capitol' }, nest: { name: 'Eagle\'s nest' } }
      }
    },
    england: {
      name: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', style: 'Longbows and castles',
      ways: ['Longbowmen shoot from twice as far as other soldiers', 'Castles: they shoot, heal and hold any land you own', 'Call to arms: soldiers appear where you click'],
      perks: [{ name: 'Green fields', text: 'Farms cost 25% less and earn 40% more', mult: { farm: 1.4 } }, { name: 'Stone masons', text: 'Walls and gates +30% health', mult: { wallHp: 1.3 } }],
      power: { name: 'Call to arms', kind: 'call', text: 'Soldiers appear where you click, but not in the enemy base', age: 1, cool: 80, troop: 'infantry', count: 9 },
      rules: {
        start: ['infantry', 'longbow'],
        ages: [{ name: 'Medieval' },
          { name: 'Tudor', need: [{ t: 'has', k: 'manor', n: 2 }, { t: 'fort', n: 2 }, { t: 'spots', n: 7 }, { t: 'kills', n: 10 }], gift: ['halberd', 'halberd', 'halberd', 'medic'], boon: { name: 'Crown masons', text: 'Buildings and walls have 20% more health', mult: { buildHp: 1.2 } } },
          { name: 'Imperial', need: [{ t: 'has', k: 'castle', n: 2 }, { t: 'fort', n: 7 }, { t: 'army', n: 36 }, { t: 'kills', n: 45 }], gift: ['lancer', 'lancer', 'tank'], boon: { name: 'The sun never sets', text: '+15% gold', mult: { income: 1.15 } } }],
        troops: {
          infantry: { name: 'Man-at-arms', hp: 125, dmg: 10, speed: 5 }, scout: { name: 'Hobelar' }, artillery: { wide: [1.4, 1.4, 1.15], name: 'Trebuchet', range: 18, speed: 3 }, tank: { name: 'Armoured knight', hp: 600, speed: 5.4, range: 5 }, elite: { name: 'Royal guard' }, beast: { name: 'Giant lion' },
          longbow: { name: 'Longbowman', as: 'infantry', cost: 42, time: 4, hp: 78, dmg: 17, rate: 1.1, range: 12, speed: 5, siege: .05, age: 0, size: .9, shape: 'cone' },
          halberd: { name: 'Halberdier', as: 'infantry', cost: 65, time: 4, hp: 190, dmg: 20, rate: 1, range: 4, speed: 5, siege: .3, strong: { tank: 2.5, scout: 2 }, age: 1, size: 1.1, shape: 'box' },
          lancer: { wide: 1.15, name: 'Lancer', as: 'scout', cost: 110, time: 6, hp: 300, dmg: 38, rate: 1, range: 4, speed: 8.5, siege: .5, strong: { artillery: 2, infantry: 1.3 }, age: 2, size: 1.5, shape: 'cone' },
          redcoat: { name: 'Redcoat', as: 'infantry', needs: true, cost: 60, time: 3, hp: 170, dmg: 20, rate: 1, range: 9, speed: 5, siege: .3, strong: { infantry: 1.4, elite: 1.4 }, age: 2, size: 1.1, shape: 'box' },
          champion: { wide: 1.15, name: 'Knight of the Round Table', as: 'elite', needs: true, limit: 3, cost: 220, time: 12, hp: 900, dmg: 45, rate: .8, range: 4, speed: 6, siege: .6, aura: { dmg: 1.2, speed: 1, range: 9 }, age: 1, size: 1.8, shape: 'cone' }
        },
        pieces: {
          farm: { cost: 60 }, turret: { name: 'Archer tower' }, sniper: { name: 'Crossbow tower' }, mortar: { name: 'Mangonel' }, mine: { name: 'Powder barrel' }, garrison: { name: 'Abbey' }, school: { name: 'Archery range' }, radar: { name: 'Beacon' }, steel: { name: 'Thick stone wall' }, workshop: { name: 'Masons\' lodge' },
          manor: { name: 'Manor', cost: 130, hp: 350, solid: true, income: .5, room: 3, base: true, limit: 3, more: .3, age: 0 },
          clock: { name: 'Clock tower', cost: 350, hp: 600, solid: true, sight: 40, mult: { troopTime: .8 }, text: 'Troops train #% faster', base: true, limit: 1, age: 2 },
          monument: { name: 'Great cathedral' }, factory: { name: 'Steam mill' }, fort: { name: 'Bastion wall' }, bunker: { name: 'Naval gun' },
          castle: { name: 'Castle', cost: 320, hp: 1500, solid: true, dmg: 20, rate: .7, range: 16, heal: 5, limit: 3, more: .4, age: 1 }
        },
        paths: [null, [
          { name: 'Round Table', text: 'You can train 3 knights who make troops near them fight harder', mult: {}, opens: 'champion' },
          { name: 'Star forts', text: 'Walls and gates +50% health, towers +20% damage', mult: { wallHp: 1.5, turretDmg: 1.2 } },
          { name: 'Wool trade', text: '+25% gold', mult: { income: 1.25 } }
        ], [
          { name: 'Redcoats', text: 'You can train Redcoats', mult: {}, opens: 'redcoat' },
          { name: 'Crown levy', text: 'Call to arms recharges twice as fast', mult: { powerCool: .5 } },
          { name: 'Siege masters', text: 'Trebuchets and knights cost 25% less', mult: { heavyCost: .75 } }
        ]],
        eras: [
          { troops: { infantry: { name: 'Man-at-arms' }, scout: { name: 'Hobelar' } },
            pieces: { hall: { name: 'Muster hall' }, house: { name: 'Cottage' }, farm: { name: 'Field' }, turret: { name: 'Archer tower' }, wall: { name: 'Palisade' }, gate: { name: 'Wooden gate' }, garrison: { name: 'Abbey' }, school: { name: 'Archery range' } } },
          { troops: { infantry: { name: 'Pikeman' }, scout: { name: 'Light horse' }, artillery: { name: 'Trebuchet' }, elite: { name: 'Yeoman of the Guard' }, medic: { name: 'Monk' } },
            pieces: { hall: { name: 'Guards\' barracks' }, house: { name: 'Timber house' }, farm: { name: 'Sheep farm' }, turret: { name: 'Crossbow tower' }, wall: { name: 'Stone wall' }, gate: { name: 'Portcullis' }, sniper: { name: 'Musket tower' }, garrison: { name: 'Almshouse' }, school: { name: 'Tiltyard' } } },
          { troops: { infantry: { name: 'Line soldier' }, scout: { name: 'Hussar' }, artillery: { name: 'Royal cannon' }, elite: { name: 'Royal guard' }, medic: { name: 'Surgeon' } },
            pieces: { hall: { name: 'Regiment barracks' }, house: { name: 'Town house' }, farm: { name: 'Steam farm' }, turret: { name: 'Gun tower' }, wall: { name: 'Brick wall' }, gate: { name: 'Iron gate' }, sniper: { name: 'Rifle tower' }, garrison: { name: 'Infirmary' }, school: { name: 'Barrack square' } } }
        ],
        spots: { hq: { name: 'Palace' }, nest: { name: 'Lion\'s den' } }
      }
    },
    japan: {
      name: 'Japan', flag: '🇯🇵', style: 'Samurai, ninjas and land',
      ways: ['Every spot you hold pays gold, not only the mines', 'Ninjas can\'t be seen until they are close or strike', 'Typhoon: slows and hurts everyone in it'],
      perks: [{ name: 'Land tax', text: 'Every spot you hold pays 0.2 gold a second', mult: {} }, { name: 'Discipline', text: 'Troops take spots 30% faster', mult: { capture: 1.3 } }],
      power: { name: 'Typhoon', kind: 'storm', text: 'A storm where you click: enemies in it are slow and get hurt', age: 1, cool: 70, radius: 11, time: 10, slow: .45, dmg: 9 },
      rules: {
        tribute: .2,
        ages: [{ name: 'Sengoku' },
          { name: 'Edo', need: [{ t: 'has', k: 'shrine', n: 2 }, { t: 'spots', n: 8 }, { t: 'goals', n: 2 }, { t: 'kills', n: 12 }], gift: ['elite', 'elite', 'naginata'], boon: { name: 'The long peace', text: 'Healing works 50% better, and troops have 8% more health', mult: { heal: 1.5, troopHp: 1.08 } } },
          { name: 'Meiji', need: [{ t: 'has', k: 'tea', n: 3 }, { t: 'spots', n: 14 }, { t: 'forges', n: 3 }, { t: 'kills', n: 45 }], gift: ['repeater', 'repeater', 'elite'], boon: { name: 'Rich country, strong army', text: 'Troops train 20% faster', mult: { troopTime: .8 } } }],
        troops: {
          infantry: { name: 'Ashigaru', cost: 27, hp: 90 }, scout: { name: 'Yabusame rider' }, artillery: { name: 'Ozutsu cannon' }, tank: { name: 'Heavy cavalry', hp: 540, speed: 5 }, elite: { name: 'Samurai', hp: 340, dmg: 40, rate: .7, range: 3.5, speed: 6.5, forges: 1 }, beast: { name: 'Giant dragon' },
          ninja: { wide: .62, name: 'Ninja', as: 'scout', cost: 65, time: 5, hp: 85, dmg: 26, rate: .7, range: 4, speed: 7.5, hides: true, breaks: 1.5, siege: .2, strong: { artillery: 2 }, age: 0, size: .8, shape: 'box' },
          naginata: { name: 'Naginata guard', as: 'infantry', cost: 60, time: 4, hp: 170, dmg: 21, rate: .9, range: 4, speed: 5.6, siege: .3, strong: { tank: 2.5, scout: 1.5 }, age: 1, size: 1, shape: 'cone' },
          repeater: { wide: 1.05, name: 'Gatling team', as: 'artillery', cost: 130, time: 7, hp: 170, dmg: 9, rate: .18, range: 11, speed: 4, siege: .3, strong: { infantry: 1.3 }, age: 2, size: 1.4, shape: 'cylinder' },
          rifle: { name: 'Meiji rifleman', as: 'infantry', needs: true, cost: 65, time: 4, hp: 130, dmg: 24, rate: 1, range: 10, speed: 5, siege: .3, strong: { tank: 1.5 }, age: 2, size: 1, shape: 'box' },
          ronin: { name: 'Master ronin', as: 'elite', needs: true, limit: 4, cost: 190, time: 10, hp: 620, dmg: 60, rate: .7, range: 4, speed: 7.5, splash: 1.8, siege: .5, age: 1, size: 1.5, shape: 'cone' }
        },
        pieces: {
          farm: { name: 'Rice field', limit: 8 }, turret: { name: 'Arrow tower' }, sniper: { name: 'Matchlock tower' }, mortar: { name: 'Fire thrower' }, mine: { name: 'Fire mine' }, garrison: { name: 'Bath house' }, school: { name: 'Dojo' }, radar: { name: 'Signal tower' }, steel: { name: 'Castle wall' }, workshop: { name: 'Carpenters' },
          tea: { name: 'Tea house', cost: 140, hp: 250, solid: true, income: .9, heal: 4, range: 10, base: true, limit: 3, more: .3, age: 1 },
          silkmill: { name: 'Silk mill', cost: 320, hp: 450, solid: true, income: 2, grow: { to: 2.5, time: 200 }, base: true, limit: 2, more: .5, age: 2 },
          monument: { name: 'Great Buddha' }, factory: { name: 'Iron works' }, fort: { name: 'Citadel wall' }, bunker: { name: 'Coastal gun' }, market: { name: 'Rice market' },
          shrine: { name: 'Shrine', cost: 120, hp: 250, solid: true, aura: { dmg: 1.2, speed: 1.15, range: 12 }, limit: 5, more: .2, age: 0 }
        },
        paths: [null, [
          { name: 'Way of the sword', text: 'You can train 4 Master ronin, who strike whole groups', mult: {}, opens: 'ronin' },
          { name: 'Bushido', text: 'Troops do 12% more damage', mult: { troopDmg: 1.12 } },
          { name: 'Tea trade', text: '+20% gold', mult: { income: 1.2 } }
        ], [
          { name: 'New army', text: 'You can train Meiji riflemen', mult: {}, opens: 'rifle' },
          { name: 'Divine wind', text: 'Typhoons recharge twice as fast', mult: { powerCool: .5 } },
          { name: 'Foundries', text: 'Cannons and heavy cavalry cost 25% less', mult: { heavyCost: .75 } }
        ]],
        eras: [
          { troops: { infantry: { name: 'Ashigaru' }, scout: { name: 'Messenger rider' } },
            pieces: { hall: { name: 'Ashigaru barracks' }, house: { name: 'Farmhouse' }, farm: { name: 'Rice field' }, turret: { name: 'Arrow tower' }, wall: { name: 'Bamboo wall' }, gate: { name: 'Bamboo gate' }, garrison: { name: 'Bath house' }, school: { name: 'Dojo' } } },
          { troops: { infantry: { name: 'Musket ashigaru' }, scout: { name: 'Yabusame rider' }, artillery: { name: 'Ozutsu cannon' }, elite: { name: 'Samurai' }, medic: { name: 'Healer' } },
            pieces: { hall: { name: 'Samurai barracks' }, house: { name: 'Town house' }, farm: { name: 'Terraced rice' }, turret: { name: 'Matchlock tower' }, wall: { name: 'White wall' }, gate: { name: 'Castle gate' }, sniper: { name: 'Long-gun tower' }, garrison: { name: 'Medicine house' }, school: { name: 'Sword school' } } },
          { troops: { infantry: { name: 'Imperial soldier' }, scout: { name: 'Imperial cavalry' }, artillery: { name: 'Field cannon' }, elite: { name: 'Imperial guard' }, medic: { name: 'Army doctor' } },
            pieces: { hall: { name: 'Imperial barracks' }, house: { name: 'Brick house' }, farm: { name: 'Silk farm' }, turret: { name: 'Gun tower' }, wall: { name: 'Brick wall' }, gate: { name: 'Iron gate' }, sniper: { name: 'Rifle tower' }, garrison: { name: 'Army hospital' }, school: { name: 'Officer school' } } }
        ],
        spots: { hq: { name: 'Imperial castle' }, nest: { name: 'Dragon\'s lair' } }
      }
    },
    mongolia: {
      name: 'Mongolia', flag: '🇲🇳', style: 'Fast riders and raids',
      ways: ['No walls, gates or farms: pastures can stand on any land you own', 'Mangudai shoot while they ride', 'You get gold for every enemy troop that falls', 'War horn: all your troops ride and hit faster for a while'],
      perks: [{ name: 'Raiders', text: '35% of the price of every enemy troop that falls', mult: {} }, { name: 'Born riders', text: 'Troops move 10% faster and have 12% more health', mult: { troopSpeed: 1.1, troopHp: 1.12 } }],
      power: { name: 'War horn', kind: 'rush', text: 'All your troops are faster and stronger for a while', age: 0, cool: 75, time: 12, speed: 1.35, dmg: 1.12 },
      rules: {
        loot: .35, start: ['infantry', 'scout'],
        ages: [{ name: 'Clans' },
          { name: 'Khanate', need: [{ t: 'has', k: 'pasture', n: 5 }, { t: 'spots', n: 7 }, { t: 'army', n: 16 }, { t: 'kills', n: 14 }], gift: ['lancer', 'lancer', 'lancer'], boon: { name: 'The Yam', text: 'Fresh horses everywhere: troops move 8% faster', mult: { troopSpeed: 1.08 } } },
          { name: 'Empire', need: [{ t: 'has', k: 'post', n: 3 }, { t: 'wrecks', n: 12 }, { t: 'army', n: 40 }, { t: 'kills', n: 55 }], gift: ['tank', 'tank', 'firecart'], boon: { name: 'Tribute of kings', text: '+15% gold', mult: { income: 1.15 } } }],
        troops: {
          infantry: { name: 'Tribesman', hp: 95 }, scout: { name: 'Steppe rider', cost: 22, hp: 80 }, artillery: { wide: 1.4, name: 'Catapult' }, tank: { name: 'Keshik', hp: 540, speed: 6, range: 5 }, elite: { name: 'Khan\'s guard' }, beast: { name: 'Giant wolf', speed: 9 },
          mangudai: { wide: 1.15, name: 'Mangudai', as: 'scout', cost: 50, time: 4, hp: 82, dmg: 10.2, rate: .7, range: 8, speed: 7.5, moves: true, siege: .05, strong: { artillery: 2 }, age: 0, size: 1, shape: 'cone' },
          lancer: { wide: 1.15, name: 'Heavy lancer', as: 'scout', cost: 85, time: 5, hp: 240, dmg: 28, rate: 1, range: 4, speed: 7.5, siege: .3, strong: { artillery: 2, infantry: 1.3 }, age: 1, size: 1.4, shape: 'cone' },
          firecart: { wide: 1.2, name: 'Fire arrow cart', as: 'artillery', cost: 140, time: 7, hp: 160, dmg: 30, rate: 2.2, range: 16, speed: 4.5, splash: 3.5, breaks: 1.5, siege: 1.4, heavy: true, age: 2, size: 1.5, shape: 'cylinder' },
          ram: { wide: 1.6, name: 'Battering ram', as: 'artillery', needs: true, cost: 110, time: 7, hp: 620, dmg: 30, rate: 1.5, range: 4, speed: 4.5, breaks: 5, siege: 4, heavy: true, age: 1, size: 1.8, shape: 'box' },
          khan: { wide: 1.15, name: 'Great Khan', as: 'elite', needs: true, limit: 1, cost: 350, time: 15, hp: 1800, dmg: 60, rate: .7, range: 7, speed: 7.5, moves: true, aura: { dmg: 1.25, speed: 1.15, range: 14 }, siege: .6, age: 2, size: 2.2, shape: 'cone' }
        },
        pieces: {
          wall: null, steel: null, fort: null, gate: null, farm: null,
          pasture: { name: 'Pasture', cost: 75, hp: 170, income: .68, limit: 12, more: .2, age: 0 },
          post: { name: 'Trade post', cost: 170, hp: 250, solid: true, income: 1, grow: { to: 2.5, time: 200 }, limit: 5, more: .3, age: 1 },
          court: { name: 'Khan\'s court', cost: 400, hp: 800, solid: true, mult: { troopTime: .75 }, text: 'Troops train #% faster', room: 8, base: true, limit: 1, age: 2 },
          monument: { name: 'Great stupa' }, factory: { name: 'Royal workshops' }, bunker: { name: 'Bombard' }, market: { name: 'Bazaar' },
          house: { name: 'Ger', cost: 90, limit: 5 }, turret: { name: 'Archer post' }, sniper: { name: 'Lookout post' }, mortar: { name: 'Fire pot thrower' }, mine: { name: 'Fire pit' }, garrison: { name: 'Healer\'s ger' }, school: { name: 'Horse pens' }, radar: { name: 'Eagle hunters' }, workshop: { name: 'Craftsmen' }
        },
        paths: [null, [
          { name: 'Siege engineers', text: 'You can train Battering rams', mult: {}, opens: 'ram' },
          { name: 'Spoils of war', text: 'Twice as much gold for enemy troops that fall', mult: { loot: 2 } },
          { name: 'Silk Road', text: '+25% gold', mult: { income: 1.25 } }
        ], [
          { name: 'Great Khan', text: 'You can train the Great Khan. Troops near him fight harder', mult: {}, opens: 'khan' },
          { name: 'Endless horde', text: 'Troops cost 15% less', mult: { troopCost: .85 } },
          { name: 'Thunder of hooves', text: 'The war horn recharges twice as fast', mult: { powerCool: .5 } }
        ]],
        eras: [
          { troops: { infantry: { name: 'Tribesman' }, scout: { name: 'Steppe rider' } },
            pieces: { hall: { name: 'Warrior tents' }, house: { name: 'Ger' }, pasture: { name: 'Pasture' }, turret: { name: 'Archer post' }, garrison: { name: 'Healer\'s ger' }, school: { name: 'Horse pens' } } },
          { troops: { infantry: { name: 'Foot archer' }, scout: { name: 'Arrow rider' }, artillery: { name: 'Catapult' }, elite: { name: 'Khan\'s guard' }, medic: { name: 'Shaman' } },
            pieces: { hall: { name: 'Khan\'s war camp' }, house: { name: 'Great ger' }, pasture: { name: 'Horse pasture' }, turret: { name: 'Fire-arrow post' }, sniper: { name: 'Lookout post' }, garrison: { name: 'Herb garden' }, school: { name: 'Riding ground' } } },
          { troops: { infantry: { name: 'Imperial footman' }, scout: { name: 'Imperial messenger' }, artillery: { name: 'Great trebuchet' }, elite: { name: 'Golden guard' }, medic: { name: 'Court healer' } },
            pieces: { hall: { name: 'Imperial war camp' }, house: { name: 'Silk pavilion' }, pasture: { name: 'Royal herd' }, turret: { name: 'Cannon post' }, sniper: { name: 'Siege crossbow' }, garrison: { name: 'Healing court' }, school: { name: 'War camp' } } }
        ],
        spots: { hq: { name: 'Golden tent' }, nest: { name: 'Wolf\'s den' } }
      }
    }
  };

  // BASE with a country's own changes laid over it
  const over = (a, b) => {
    if (b === undefined) return a;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || (Array.isArray(b) && b.every(v => typeof v === 'string'))) return b;      // a list of names is replaced whole
    const out = Array.isArray(b) ? [] : {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = over(a[k], b[k]); return out;
  };
  const made = {};
  function rules(id, age = 0) {
    const m = made[id] || (made[id] = []); if (m[age]) return m[age];
    const n = NATIONS[id], own = n.rules || {}, r = over(over(BASE, own), (own.eras || [])[age] || {}); delete r.eras; r.id = id; r.power = n.power || null; r.mult = {};
    for (const list of [r.troops, r.pieces]) for (const k of Object.keys(list)) if (!list[k]) delete list[k];
    for (const g of ['troops', 'pieces', 'spots']) { const keys = [...new Set(Object.values(r[g]).flatMap(v => Object.keys(v)))]; for (const k of Object.keys(r[g])) { const v = {}; for (const q of keys) v[q] = r[g][k][q]; r[g][k] = v; } }      // all with the same fields in the same order: browsers read that much faster
    r.ages = r.ages.filter(Boolean);
    r.boosts = {}; for (const k of MULT) r.boosts[k] = Object.values(r.pieces).some(p => p.mult && p.mult[k]);      // which numbers a building can change
    for (const k of MULT) r.mult[k] = (n.perks || []).reduce((v, p) => v * ((p.mult || {})[k] || 1), 1);
    return (m[age] = r);
  }
  const known = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(NATIONS, id) ? id : Object.keys(NATIONS)[0];
  // the troops and pieces only this country has
  const own = id => { const r = rules(id); return [...Object.keys(r.troops).filter(k => !BASE.troops[k]).map(k => r.troops[k].name), ...Object.keys(r.pieces).filter(k => !BASE.pieces[k]).map(k => r.pieces[k].name)]; };
  const without = id => { const r = rules(id); return [...Object.keys(BASE.troops).filter(k => !r.troops[k]).map(k => BASE.troops[k].name), ...Object.keys(BASE.pieces).filter(k => !r.pieces[k]).map(k => BASE.pieces[k].name)]; };      // the standard ones it lacks
  root.Nations = { all: NATIONS, rules, known, own, without };
})(typeof window === 'undefined' ? globalThis : window);
