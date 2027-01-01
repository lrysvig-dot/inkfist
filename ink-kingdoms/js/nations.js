/* Every country. To add one, copy the `usa` block, give it a new key and change what you like: it shows up in the menu by itself.

   rules:  anything in BASE below can be changed here (names, prices, strengths, ages, spots, even new troops). What you leave out stays as in BASE, and null takes
           something away (troops: { scout: null }). A troop or piece that BASE doesn't have is that country's own, and the menu says so.
   perks:  shown in the menu. `mult` multiplies one of the numbers in MULT; several perks on the same number stack.
   paths:  (in rules) three upgrades for each new age; the player picks one. They use `mult` like the perks.
   power:  the country's own ability, aimed at a spot. kind 'strike' is the only kind so far (see `power` in sim.js). */
(function (root) {
  'use strict';
  const BASE = {
    gold: 120, income: 3, cap: 60, start: ['infantry', 'infantry', 'infantry', 'infantry'],      // gold at the start, gold a second, most troops at once, the first troops
    // power multiplies the health and damage of everything you have
    ages: [{ name: 'Age 1', power: 1 }, { name: 'Age 2', cost: 600, time: 30, power: 1.25 }, { name: 'Age 3', cost: 1800, time: 45, power: 1.6 }],
    /* cost in gold, time in seconds to train, rate: seconds between shots, age: the age it opens at (0 is the first),
       siege: how much of its damage counts against a headquarters, so a starter army can't win the match,
       strong: times the damage against those troops, splash: a shot also hits everyone that close to the target, breaks: times the damage against pieces,
       heavy: counts for heavyCost, forges: how many forges you must hold, size and shape: how the block looks (box, cone, cylinder) */
    troops: {
      infantry: { name: 'Infantry', cost: 30, time: 3, hp: 100, dmg: 9, rate: .8, range: 6, speed: 5, siege: .05, strong: { elite: 1.5 }, age: 0, size: 1, shape: 'box' },
      scout: { name: 'Scout', cost: 25, time: 2, hp: 70, dmg: 6, rate: .6, range: 5, speed: 8.5, siege: .03, strong: { artillery: 6 }, age: 0, size: .8, shape: 'cone' },
      artillery: { name: 'Artillery', cost: 90, time: 6, hp: 70, dmg: 26, rate: 2.4, range: 16, speed: 3.2, splash: 2, breaks: 2, siege: 2.5, heavy: true, age: 1, size: 1.3, shape: 'cylinder' },
      tank: { name: 'Tank', cost: 160, time: 9, hp: 560, dmg: 40, rate: 1.3, range: 8, speed: 4, splash: 1.2, siege: 1.6, heavy: true, age: 2, size: 2, shape: 'box' },
      elite: { name: 'Elite', cost: 110, time: 5, hp: 270, dmg: 29, rate: .6, range: 8, speed: 7, siege: .5, strong: { tank: 3 }, age: 1, forges: 2, size: 1.2, shape: 'cone' },
      beast: { name: 'Beast', hp: 1500, dmg: 60, rate: .9, range: 7, speed: 6, siege: .5, age: 0, free: true, size: 3.4, shape: 'cone' }   // never trained: the nest gives it
    },
    /* What players place on their own land, one grid square each. age: when it opens. solid: enemy troops can't walk through it, gate: your own can.
       dmg with range: it shoots, one shot every `rate` seconds; splash: a shot also hits everyone that close to the target. heal with range: it
       heals. uses: it hurts who steps on it and is gone after that many. slow: how fast enemies still go on it. hides: the enemy can't see it.
       base: only in your own base, the area round your headquarters where nobody else can ever build. limit: how many you can have, more: how much
       dearer each next one gets. income: gold a second, room: more troops, mult: like the perks (# in its text becomes the percentage), sight: how far it sees, repair: health a second for
       every piece in range. */
    pieces: {
      farm: { name: 'Farm', cost: 80, hp: 150, income: .6, base: true, limit: 12, more: .2, age: 0 },
      house: { name: 'House', cost: 120, hp: 300, solid: true, room: 4, base: true, limit: 4, more: .25, age: 0 },
      school: { name: 'School', cost: 150, hp: 300, solid: true, mult: { troopTime: .92 }, text: 'Troops train #% faster', base: true, limit: 2, more: .5, age: 0 },
      radar: { name: 'Radar', cost: 150, hp: 200, solid: true, sight: 50, base: true, limit: 1, age: 1 },
      armory: { name: 'Armory', cost: 250, hp: 350, solid: true, mult: { troopDmg: 1.06 }, text: 'Troops do #% more damage', base: true, limit: 2, more: .5, age: 1 },
      workshop: { name: 'Workshop', cost: 180, hp: 300, solid: true, repair: 6, range: 12, base: true, limit: 3, age: 1 },
      wall: { name: 'Wall', cost: 10, hp: 200, solid: true, age: 0 },
      steel: { name: 'Steel wall', cost: 35, hp: 650, solid: true, age: 1 },
      gate: { name: 'Gate', cost: 15, hp: 200, solid: true, gate: true, age: 0 },
      wire: { name: 'Barbed wire', cost: 12, hp: 80, slow: .45, age: 0 },
      trap: { name: 'Spike trap', cost: 25, hp: 100, dmg: 40, uses: 10, age: 0 },
      mine: { name: 'Mine', cost: 40, hp: 40, dmg: 130, splash: 4, uses: 1, hides: true, age: 1 },
      turret: { name: 'Turret', cost: 90, hp: 300, solid: true, dmg: 12, rate: .6, range: 14, age: 0 },
      sniper: { name: 'Sniper tower', cost: 130, hp: 220, solid: true, dmg: 60, rate: 2.5, range: 24, age: 1 },
      mortar: { name: 'Mortar', cost: 170, hp: 260, solid: true, dmg: 32, splash: 4, rate: 3, range: 19, age: 1 },
      garrison: { name: 'Garrison', cost: 70, hp: 200, solid: true, heal: 5, range: 9, age: 0 }
    },
    // every piece can go up in level. cost: times the piece's own price, hp and power: times what the first level has (power is damage, healing, repair or income; room, sight and mult count once more)
    levels: [{ hp: 1, power: 1 }, { cost: 1, hp: 1.8, power: 1.5 }, { cost: 2, hp: 3, power: 2.2 }],
    most: 200, buildTime: 2, land: 15.6, base: 44, back: 18,                // land: how far round your spots you can build, base: how big your own base is, back: how far its middle lies behind the headquarters
    // what changes the map itself, for both players
    tools: { bridge: { name: 'Bridge', cost: 60, hp: 400 }, trench: { name: 'Trench', cost: 15, speed: .4 }, burn: { name: 'Burn forest', cost: 40, time: 5 } },
    // for every age after the first: the upgrades to pick one from
    paths: [],
    // guns: how many guns are built into it, and gun: what each is like; heal: health a second for it and the troops there; armor: the part of every hit that gets through
    spots: {
      hq: { name: 'Headquarters', hp: 12000, armor: .2, guns: 3, gun: { dmg: 12, rate: .6, range: 14 }, heal: 10, sight: 22 },
      gold: { name: 'Gold mine', income: 1.5, sight: 16 },
      tower: { name: 'Watchtower', sight: 44 },
      barracks: { name: 'Barracks', sight: 16 },
      forge: { name: 'Forge', dmg: .1, sight: 16 },
      nest: { name: 'Nest', hold: 150, gives: 'beast', sight: 16 }
    }
  };
  const MULT = ['income', 'troopCost', 'troopTime', 'troopHp', 'troopDmg', 'troopSpeed', 'buildCost', 'buildHp', 'wallHp', 'turretDmg', 'heavyCost', 'powerCool', 'capture', 'ageCost', 'ageTime', 'farm', 'room', 'heal'];      // farm: what farms earn, room: what houses hold, heal: healing and repairs

  const NATIONS = {
    usa: {
      name: 'United States', flag: '🇺🇸',
      perks: [
        { name: 'Land of opportunity', text: '+15% gold', mult: { income: 1.15 } },
        { name: 'Arsenal of democracy', text: 'Troops train 20% faster', mult: { troopTime: .8 } }
      ],
      power: { name: 'Airstrike', kind: 'strike', age: 1, cool: 60, delay: 2, radius: 9, dmg: 120, spotDmg: 350 },
      rules: {
        ages: [{ name: 'Colonial' }, { name: 'Industrial' }, { name: 'Modern' }],
        troops: {
          infantry: { name: 'Minuteman' }, scout: { name: 'Ranger' }, artillery: { name: 'Howitzer' },
          tank: { name: 'Abrams tank' }, elite: { name: 'Navy SEAL' }, beast: { name: 'Giant eagle', speed: 9 }
        },
        pieces: { turret: { name: 'Machine gun' }, garrison: { name: 'Field hospital' }, school: { name: 'Boot camp' }, workshop: { name: 'Engineers' },
          airfield: { name: 'Airfield', cost: 300, hp: 400, solid: true, mult: { powerCool: .8 }, text: 'Airstrikes recharge #% faster', base: true, limit: 2, more: .5, age: 1 } },
        paths: [null, [
          { name: 'Steelworks', text: 'Walls and gates +50% health', mult: { wallHp: 1.5 } },
          { name: 'Railroads', text: 'Troops move 25% faster', mult: { troopSpeed: 1.25 } },
          { name: 'Wall Street', text: '+25% gold', mult: { income: 1.25 } }
        ], [
          { name: 'Air Force', text: 'Airstrikes recharge twice as fast', mult: { powerCool: .5 } },
          { name: 'Arsenal', text: 'Howitzers and tanks cost 25% less', mult: { heavyCost: .75 } },
          { name: 'Homeland', text: 'Machine guns +40% damage', mult: { turretDmg: 1.4 } }
        ]],
        spots: { hq: { name: 'Capitol' }, nest: { name: 'Eagle\'s nest' } }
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
  function rules(id) {
    if (made[id]) return made[id];
    const n = NATIONS[id], r = over(BASE, n.rules || {}); r.id = id; r.power = n.power || null; r.mult = {};
    for (const list of [r.troops, r.pieces]) for (const k of Object.keys(list)) if (!list[k]) delete list[k];
    for (const g of ['troops', 'pieces', 'spots']) { const keys = [...new Set(Object.values(r[g]).flatMap(v => Object.keys(v)))]; for (const k of Object.keys(r[g])) { const v = {}; for (const q of keys) v[q] = r[g][k][q]; r[g][k] = v; } }      // all with the same fields in the same order: browsers read that much faster
    r.ages = r.ages.filter(Boolean);
    r.boosts = {}; for (const k of MULT) r.boosts[k] = Object.values(r.pieces).some(p => p.mult && p.mult[k]);      // which numbers a building can change
    for (const k of MULT) r.mult[k] = (n.perks || []).reduce((v, p) => v * ((p.mult || {})[k] || 1), 1);
    return (made[id] = r);
  }
  const known = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(NATIONS, id) ? id : Object.keys(NATIONS)[0];
  // the troops and pieces only this country has
  const own = id => { const r = rules(id); return [...Object.keys(r.troops).filter(k => !BASE.troops[k]).map(k => r.troops[k].name), ...Object.keys(r.pieces).filter(k => !BASE.pieces[k]).map(k => r.pieces[k].name)]; };
  root.Nations = { all: NATIONS, rules, known, own };
})(typeof window === 'undefined' ? globalThis : window);
