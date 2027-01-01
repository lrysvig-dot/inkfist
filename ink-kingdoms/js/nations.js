/* Every country. To add one, copy the `usa` block, give it a new key and change what you like: it shows up in the menu by itself.

   rules:  anything in BASE below can be changed here (names, prices, strengths, ages, spots, even new troops). What you leave out stays as in BASE.
   perks:  shown in the menu. `mult` multiplies one of the numbers in MULT; several perks on the same number stack.
   power:  the country's own ability, aimed at a spot. kind 'strike' is the only kind so far (see `power` in sim.js). */
(function (root) {
  'use strict';
  const BASE = {
    gold: 120, income: 3, cap: 60,                                   // gold at the start, gold a second, most troops at once
    // power multiplies the health and damage of everything you have
    ages: [{ name: 'Age 1', power: 1 }, { name: 'Age 2', cost: 600, time: 30, power: 1.25 }, { name: 'Age 3', cost: 1800, time: 45, power: 1.6 }],
    /* cost in gold, time in seconds to train, rate: seconds between shots, age: the age it opens at (0 is the first),
       siege: how much of its damage counts against a headquarters, so a starter army can't win the match,
       forges: how many forges you must hold, size and shape: how the block looks (box, cone, cylinder) */
    troops: {
      infantry: { name: 'Infantry', cost: 30, time: 3, hp: 100, dmg: 9, rate: .8, range: 6, speed: 5, siege: .05, age: 0, size: 1, shape: 'box' },
      scout: { name: 'Scout', cost: 25, time: 2, hp: 60, dmg: 6, rate: .6, range: 5, speed: 8.5, siege: .03, age: 0, size: .8, shape: 'cone' },
      artillery: { name: 'Artillery', cost: 90, time: 6, hp: 80, dmg: 40, rate: 2.4, range: 15, speed: 3.2, siege: 2.5, age: 1, size: 1.3, shape: 'cylinder' },
      tank: { name: 'Tank', cost: 160, time: 9, hp: 480, dmg: 34, rate: 1.3, range: 8, speed: 4, siege: 2, age: 2, size: 2, shape: 'box' },
      elite: { name: 'Elite', cost: 110, time: 5, hp: 220, dmg: 24, rate: .6, range: 8, speed: 7, siege: .5, age: 1, forges: 2, size: 1.2, shape: 'cone' },
      beast: { name: 'Beast', hp: 1500, dmg: 60, rate: .9, range: 7, speed: 6, siege: .5, age: 0, free: true, size: 3.4, shape: 'cone' }   // never trained: the nest gives it
    },
    // each can be built `max` times on every spot; hp is what one adds to the spot
    defenses: {
      wall: { name: 'Wall', cost: 60, hp: 500, max: 5 },
      turret: { name: 'Turret', cost: 90, hp: 150, dmg: 12, rate: .6, range: 14, max: 5 },
      garrison: { name: 'Garrison', cost: 70, hp: 100, heal: 5, max: 5 }
    },
    // has: what stands there from the start; armor: the part of every hit that gets through
    spots: {
      hq: { name: 'Headquarters', hp: 12000, armor: .2, has: { turret: 3, garrison: 2 }, sight: 22 },
      gold: { name: 'Gold mine', income: 1.5, sight: 16 },
      tower: { name: 'Watchtower', sight: 44 },
      barracks: { name: 'Barracks', sight: 16 },
      forge: { name: 'Forge', dmg: .1, sight: 16 },
      nest: { name: 'Nest', hold: 150, gives: 'beast', sight: 16 }
    }
  };
  const MULT = ['income', 'troopCost', 'troopTime', 'troopHp', 'troopDmg', 'troopSpeed', 'buildCost', 'buildHp', 'turretDmg', 'capture', 'ageCost', 'ageTime'];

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
        defenses: { wall: { name: 'Sandbags' }, turret: { name: 'Machine gun nest' }, garrison: { name: 'Field hospital' } },
        spots: { hq: { name: 'Capitol' }, nest: { name: 'Eagle\'s nest' } }
      }
    }
  };

  // BASE with a country's own changes laid over it
  const over = (a, b) => {
    if (b === undefined) return a;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return b;
    const out = Array.isArray(b) ? [] : {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = over(a[k], b[k]); return out;
  };
  const made = {};
  function rules(id) {
    if (made[id]) return made[id];
    const n = NATIONS[id], r = over(BASE, n.rules || {}); r.id = id; r.power = n.power || null; r.mult = {};
    for (const k of MULT) r.mult[k] = (n.perks || []).reduce((v, p) => v * ((p.mult || {})[k] || 1), 1);
    return (made[id] = r);
  }
  const known = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(NATIONS, id) ? id : Object.keys(NATIONS)[0];
  root.Nations = { all: NATIONS, rules, known };
})(typeof window === 'undefined' ? globalThis : window);
