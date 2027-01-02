/* Everybody who lives in the kingdom: troops (people, riders, beasts and machines with their crews), those who work in and guard the buildings,
   and the fallen. It picks the animation that fits what the match says and tells fx.js when shots leave the gun. Nothing here changes the match. */
(function () {
  'use strict';
  const T = window.THREE, M = window.Models, PI = Math.PI, NEAR = 62, BIG = { eagle: 1.75, lion: 1.9, dragon: 1.6, wolf: 2.1 }, HIGH = { eagle: 2.2, dragon: 1.2 }, KIND = { usa: 'eagle', england: 'lion', japan: 'dragon', mongolia: 'wolf' };
  const MACHINES = { usa: { artillery: 0, rocket: 0, copter: 0, tank: 0, scout: 2 }, england: { artillery: 0 }, japan: { artillery: 0, repeater: 0 }, mongolia: { artillery: 0, ram: 0, firecart: 0 } }, isMachine = (n, k, age) => k in (MACHINES[n] || {}) && age >= MACHINES[n][k];
  const turn = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k), rnd = (a, b) => a + Math.random() * (b - a), hex = c => '#' + c.toString(16).padStart(6, '0');
  window.Cast = function (scene, fx) {
    const A = window.Actors(scene), m0 = new T.Matrix4(), m1 = new T.Matrix4(), q0 = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), v0 = new T.Vector3(), s0 = new T.Vector3(), machines = new Map(), fallen = []; let eye = new T.Vector3(), clock = 0, me = -1;
    const stand = (m, x, y, z, ry, s) => m.compose(v0.set(x, y, z), q0.setFromAxisAngle(UP, ry), s0.setScalar(s)), machine = (n, k, age, c) => { const key = [n, k, age, c].join(); let m = machines.get(key); if (!m) machines.set(key, m = M.machine(n, k, age, c)); return m; };
    const faces = id => (id >> 1) % 3;

    // ---------- one troop ----------
    const hear = window.Sound ? window.Sound.at : () => {}, CRY = { eagle: 'eagle', lion: 'roar', dragon: 'dragon', wolf: 'howl' }, BLOW = { sword: 'sword', katana: 'blade', spear: 'spear', pole: 'spear', lance: 'spear', staff: 'spear', hammer: 'clang', axe: 'clang', shovel: 'clang' }, GUN = { musket: 'musket', rifle: 'rifle', auto: 'auto', pistol: 'pistol' };
    class Fighter {
      /* o: nation, k: troop, age, color, id, mine */
      constructor(o) {
        Object.assign(this, { x: 0, y: 0, z: 0, ry: 0, v: 0, aim: 0, h: 9, roll: 0, w: 0, red: 0, face: null, ta: 0, bank: 0 }, o); this.n = (o.id * .618) % 1; this.size = .82 * (.97 + this.n * .06); this.look();
      }
      look() {
        this.free(); const { nation: n, k, age, color: c } = this;
        if (k === 'beast') { this.kind = 'beast'; const b = KIND[n]; this.a = A.make(window.Actors.beast(b, { team: hex(c) }), this.n); this.size = BIG[b]; this.fly = HIGH[b] || 0; this.tall = b === 'eagle' || b === 'dragon' ? 4.4 : 3.6; this.wide = 2.4; this.fire = ''; }
        else if (isMachine(n, k, age)) { this.kind = 'machine'; const m = this.m = machine(n, k, age, c); this.size = 1; this.fly = m.y; this.tall = m.h + m.y; this.wide = m.wide; this.fire = m.fire; this.many = m.many || 1; this.crew = [...m.crew, ...(m.people || [])].map((p, i) => { const s = window.Actors.shape(n, p.who, age, hex(c), (i + this.id) % 3, true), a = s && A.make(s, (this.n + i * .37) % 1); if (a) a.set = Object.assign({}, a.set, { carry: p.job === 'Load_Carry' ? 'Load_Carry' : 'Push', acts: ['Wipe_Brow', 'Scratch', 'Stretch'], more: ['Look_Round', 'Talk', 'Listen', 'Shoulders', 'Shade_Eyes', 'Kick_Dirt'] }); return { p, a }; }).filter(q => q.a); }
        else { this.kind = 'person'; const s = window.Actors.shape(n, k, age, hex(c), faces(this.id)); if (!s) { this.kind = 'person'; this.a = A.make(window.Actors.shape(n, 'infantry', age, hex(c), 0), this.n); } else this.a = A.make(s, this.n); const P = this.a.s.P, K = P.kind; this.lead = P.lead; this.fly = 0; this.tall = (this.a.h ? 2.45 : 1.85) * (P.tall || 1); this.wide = this.a.h ? 1.5 : .62 * (P.tall || 1); this.fire = K === 'bow' ? (n === 'mongolia' && age > 1 && k === 'infantry' ? 'arrow' : 'arrow') : P.far ? 'bullet' : ''; this.size = .82 * (this.lead ? 1 : .97 + this.n * .06); }
      }
      free() { if (this.a) this.a.free(); if (this.crew) for (const q of this.crew) q.a.free(); this.a = this.crew = this.m = null; }
      /* the match says it struck: at a place { x, y, z }, once every `rate` seconds. land(): called when the blow or shot should be seen to hit */
      strike(to, rate, splash, land) {
        this.h = 0; this.face = Math.atan2(to.x - this.x, to.z - this.z); this.aimAt = this.face;
        if (this.kind === 'machine') {
          const slow = this.fire === 'stone' ? .16 : this.k === 'ram' ? .14 : 0, m = this.m; fx.after(slow, () => { if (!this.m) return; if (this.k === 'ram') { hear('ram', to.x, to.z); fx.dust(to.x, to.z, 8, 1.4); fx.many(8, to.x, 1, to.z, { c: 0x8a7a5a, v: 3, up: 3, g: 12, life: .8, s: .2, k: 'cube', spin: 8 }); fx.shake(.12 * Math.max(0, 1 - Math.hypot(this.x - eye.x, this.z - eye.z) / 40)); land(); return; } const many = this.many; for (let i = 0; i < many; i++) fx.after(i * .07, () => { const f = this.ry + (m.parts.some(p => p.move === 'turret') ? this.ta : 0), s = Math.sin(f), c = Math.cos(f), [a, b, d] = m.muzzle, e = many > 1 ? rnd(-.35, .35) : 0, j = many > 1 ? 1.6 : 0; fx.shoot(m.small && i % 2 ? 'rocket' : this.fire, [this.x + (a + e) * c + d * s, this.y + b + e * .5, this.z - (a + e) * s + d * c], [to.x + rnd(-j, j), to.y, to.z + rnd(-j, j)], splash, this.fire === 'bullet' ? 'auto' : undefined); if (!i) land(); }); if (this.fire === 'shell' || this.fire === 'ball') fx.dust(this.x, this.z, 7, 2); }); return;
        }
        const wait = this.a.strike(rate); fx.after(wait, () => { if (!this.a) return; if (!this.fire) { const hard = this.lead || this.kind === 'beast'; if (this.kind === 'beast') { this.cry(.7); hear('hit', to.x, to.z, 1.3); } else { hear(BLOW[this.a.s.P.kind] || 'hit', to.x, to.z, hard ? 1.3 : 1); if (Math.random() < .5) hear('hit', to.x, to.z, .8); } fx.many(hard ? 9 : 4, to.x, to.y + .1, to.z, { c: 0xffe2a8, v: hard ? 4 : 2.6, up: 2, g: 8, life: .2, s: hard ? .13 : .08, hot: true }); if (this.kind === 'beast') { fx.dust(to.x, to.z, 10, 2); fx.shake(.16 * Math.max(0, 1 - Math.hypot(this.x - eye.x, this.z - eye.z) / 40)); } else if (this.lead) fx.wave(to.x, to.z, 1.9, this.color, .3); land(); return; } this.hand(v0); const d = Math.hypot(to.x - this.x, to.z - this.z) || 1; fx.shoot(this.fire, [v0.x + (to.x - this.x) / d * (this.fire === 'bullet' ? .85 : .25), v0.y + .06, v0.z + (to.z - this.z) / d * (this.fire === 'bullet' ? .85 : .25)], [to.x, to.y, to.z], splash, this.fire === 'bullet' ? GUN[this.a.s.P.kind] : undefined); land(); });
      }
      /* an animal is heard */
      cry(loud) { if (this.kind === 'beast') hear(CRY[KIND[this.nation]], this.x, this.z, loud); }
      hand(out) { stand(m1, this.x, this.y, this.z, this.ry, this.size); return this.a.bone(this.fire === 'arrow' ? 'handslot.l' : 'handslot.r', m1, out); }
      hurt(part) { this.red = .14; const how = part > .12; if (this.a) { if (how || Math.random() < .35) this.a.hurt(); } else if (this.m) fx.many(3, this.x, this.y + 1, this.z, { c: 0xffd890, v: 2, up: 2, g: 8, life: .25, s: .1, hot: true }); }
      /* x, z: where it is, go: how fast. cd: seconds until it can strike again; busy: what it is doing instead ('Hammer') */
      step(dt, x, z, go, dir, cd, busy, toward) {
        this.h += dt; this.red = Math.max(0, this.red - dt); this.v += (go - this.v) * Math.min(1, dt * 10); const moving = this.v > .5, fights = this.h < 1.1 && this.face !== null; this.roll += go * dt; this.w = Math.min(1, this.v / 6); this.x = x; this.z = z;
        const turret = this.m && this.m.parts.some(p => p.move === 'turret'), want = busy && toward !== undefined ? toward : fights && !(turret && moving) && !(turret && this.k === 'tank') ? this.face : moving ? dir : this.ry, was = this.ry; this.ry = turn(this.ry, want, dt * (this.kind === 'machine' ? 4 : 9)); if (turret) this.ta = turn(this.ta, this.h < 5 ? this.face - this.ry : 0, dt * 5); if (this.fly && this.m) this.bank += (-Math.atan2(Math.sin(this.ry - was), Math.cos(this.ry - was)) / Math.max(dt, .001) * .12 - this.bank) * Math.min(1, dt * 4);
        this.y = this.fly ? this.fly + Math.sin(clock * 1.3 + this.n * 9) * .12 : 0;
        if (this.a) { if (cd !== undefined) this.a.soon(cd); this.a.step(dt, this.v, moving ? undefined : busy || undefined); }
        else for (const { p, a } of this.crew) { const C = a.a.k.clips, job = p.pose ? p.pose : this.h < .9 ? 'Cover' : this.h < 6 ? (C[p.job] && !C[p.job].mask ? p.job : 'Pull') : undefined; a.since = this.h; a.step(dt, p.pose ? 0 : this.v, p.pose || (moving ? undefined : job)); }
      }
      /* o: { mine, ghost } */
      draw(o) {
        o.red = this.red * 4; const far = Math.hypot(this.x - eye.x, this.z - eye.z);
        if (this.m) {
          const q = { t: clock, n: this.n * 7, w: this.w, st: 0, roll: this.roll, h: this.h, a: 0, open: 0, ta: this.ta, bank: this.bank, color: this.color }; fx.model(this.m, { x: this.x, y: this.y, z: this.z, ry: this.ry, s: 1 }, q, o.ghost ? 2 : false, this.red ? HURT : undefined, { mine: o.mine, troop: true, thru: o.thru }); if (far > 130) return; const s = Math.sin(this.ry), c = Math.cos(this.ry);
          for (const { p, a } of this.crew) { let [px, py, pz] = p.at, r = p.ry || 0; if (p.on) { const t = this.ta, cx = 0, cz = -.2, dx = px - cx, dz = pz - cz; px = cx + dx * Math.cos(t) + dz * Math.sin(t); pz = cz - dx * Math.sin(t) + dz * Math.cos(t); r += t; } stand(m1, this.x + px * c + pz * s, this.y + py, this.z - px * s + pz * c, this.ry + (this.v > .5 && !p.on ? 0 : r), p.s || .82); a.draw(m1, { mine: o.mine, thru: o.thru, ghost: o.ghost, red: o.red }); }
          if (this.m.dust && this.w > .25 && Math.random() < .3 && far < 80) fx.bit(this.x - s * 1.6 + rnd(-.8, .8), .2, this.z - c * 1.6 + rnd(-.8, .8), { c: 0xb8a684, v: .4, up: .5, life: 1.3, s: .25, to: 1.1, thin: .4 }); if (this.flies && far < 60 && Math.random() < .3) fx.bit(this.x + rnd(-2, 2), .1, this.z + rnd(-2, 2), { c: 0xb8a684, v: 3, up: .2, life: .9, s: .3, to: 1, thin: .22 });
        } else { stand(m1, this.x, this.y, this.z, this.ry, this.size); this.a.draw(m1, o); if (this.lead && !o.ghost && far < 80) { if (Math.random() < .22) fx.bit(this.x + rnd(-.7, .7), rnd(.1, 1), this.z + rnd(-.7, .7), { c: Math.random() < .5 ? 0xffc860 : this.color, up: 1.3, life: 1.1, s: .1, hot: true }); fx.line(this.x, this.z, 1.05 + Math.sin(clock * 3) * .05, 0xffd060, .07); } }
      }
      /* how: 'blast' when an explosion did it */
      fall(how) {
        this.t = 0; fallen.push(this); if (this.m) { fx.boom(this.x, this.y + .6, this.z, this.fly ? 2.6 : 2.1, 0x3a4048); this.crew.forEach(q => { q.a.die('blast'); q.x = this.x + rnd(-1.6, 1.6); q.z = this.z + rnd(-1.6, 1.6); q.r = rnd(0, 6); }); this.y0 = this.y; }
        else { this.a.die(how); this.y0 = this.y; if (how === 'blast') this.ry = rnd(0, 6.28); this.cry(1); fx.after(.55, () => hear('body', this.x, this.z, this.kind === 'beast' ? 1.6 : 1)); fx.after(.55, () => fx.dust(this.x, this.z, this.kind === 'beast' ? 16 : 4, this.kind === 'beast' ? 2.4 : .7)); } while (fallen.length > 70) fallen.shift().free();
      }
    }
    const HURT = new T.Color(1.7, .6, .55), WRECK = new T.Color(.24, .22, .21);
    function drawFallen(dt) {
      for (let i = fallen.length - 1; i >= 0; i--) {
        const f = fallen[i], lie = f.m ? 9 : f.kind === 'beast' ? 7 : 6.5; f.t += dt; const down = Math.max(0, f.t - lie) * .55; if (f.t > lie + 2.2) { f.free(); fallen.splice(i, 1); continue; }
        if (f.m) { const k = Math.min(1, f.t * 2.4), y = f.y0 * Math.max(0, 1 - f.t * f.t * 1.4); if (f.y0 && y <= 0 && !f.crashed) { f.crashed = true; fx.boom(f.x, .3, f.z, 2.8, 0x3a4048); } fx.model(f.m, { x: f.x, y: y - down - (f.fly ? 0 : .1 * k), z: f.z, ry: f.ry + (y > 0 ? f.t * 3 : f.y0 ? 2.5 : 0), tip: .1 * k, roll: .16 * k, s: 1 }, { t: f.fly ? f.t * .1 : 0, n: 0, w: 0, roll: f.roll, h: 9, ta: f.ta + .4 * k, open: 0, color: 0x333333, calm: true }, false, WRECK); if (Math.random() < dt * 9 * (1 - f.t / (lie + 2))) fx.bit(f.x + rnd(-.5, .5), 1.2, f.z + rnd(-.5, .5), { c: 0x2b2927, v: .3, vx: .4, up: 1.9, life: 2.6, s: .4, to: 1.6, thin: .7 }); if (f.t < 4.5 && Math.random() < dt * 16) fx.bit(f.x + rnd(-.7, .7), rnd(.6, 1.3), f.z + rnd(-.7, .7), { c: 0xff8a24, v: .3, up: 2, life: .5, s: .6, hot: true }); for (const q of f.crew) { q.a.step(dt, 0); stand(m1, q.x, -down, q.z, q.r, .82); q.a.draw(m1, {}); } }
        else { f.a.step(dt, 0); stand(m1, f.x, f.y0 * Math.max(0, 1 - f.t * 1.8) - down * (f.kind === 'beast' ? 2 : .5), f.z, f.ry, f.size); f.a.draw(m1, { dim: Math.min(.45, f.t * .09) }); }
      }
    }

    // ---------- those who work in a building, guard it or live there ----------
    /* store: keeps them between pictures. w: where the building stands (as for fx.model), o: { nation, age, color, mine, q: the building's state, hide } */
    function folk(store, m, w, o, dt) {
      const list = m.people; if (!list || !list.length || o.hide || Math.hypot(w.x - eye.x, w.z - eye.z) > NEAR) { if (store.folk) gone(store); return; }
      const key = [o.nation, o.age, o.color].join(); if (store.folkOf !== m || store.folkKey !== key) { gone(store); store.folkOf = m; store.folkKey = key; store.folk = list.map((p, i) => { const s = p.beast ? window.Actors.beast(p.beast, Object.assign({ team: hex(o.color) }, p.look)) : window.Actors.shape(o.nation, p.who, p.age === undefined ? o.age : p.age, hex(o.color), p.f === undefined ? (i + (w.x | 0) + 300) % 3 : p.f % 3, !!p.foot); return s ? { p, a: A.make(s, (i * .37 + Math.abs(w.x) * .13) % 1), t: i * .7, x: 0, z: 0, r: i * 2 } : null; }).filter(Boolean); }
      const S = w.s || 1, sin = Math.sin(w.ry || 0), cos = Math.cos(w.ry || 0), q = o.q;
      for (const f of store.folk) {
        const p = f.p; let [px, py, pz] = p.at, r = p.ry || 0, pose = p.pose, v = 0; f.t += dt; py *= w.sy === undefined ? 1 : w.sy;
        if (p.beast) { const b = (f.t + (p.n || 0) * 3) % 14, walks = b > 9 && b < 12; if (walks) { f.r += dt * .45; v = .55; f.x += Math.sin(f.r) * v * dt; f.z += Math.cos(f.r) * v * dt; const l = Math.hypot(f.x, f.z); if (l > .45) { f.x *= .45 / l; f.z *= .45 / l; } } px += f.x; pz += f.z; r = f.r; pose = walks ? undefined : b < 7 && f.a.a.k.clips.Graze ? 'Graze' : undefined; }
        else if (p.aim) { const a = q.a - (w.ry || 0) - p.ry * 0, c = Math.cos(a), s = Math.sin(a), x = px * c + pz * s; pz = -px * s + pz * c; px = x; r = a + (p.ry || 0); if (p.fire && q.h < 1.6) pose = p.fire; if (p.shoots) { if (q.h < (f.shot === undefined ? 9 : f.shot) - .001 && q.h < .2) f.a.strike(p.shoots); f.shot = q.h; if (q.h < p.shoots + 1) f.a.soon(p.shoots - q.h); pose = q.h < 4 ? f.a.set.ready : undefined; } }
        if (p.every) { const n = Math.floor((f.t + .01) / p.every); if (n !== f.beat) { f.beat = n; f.a.strike(p.every); } f.a.soon(p.every - f.t % p.every); }
        f.a.step(dt, v * 1.6, v ? undefined : pose); if (p.spark && pose) { const c = f.a.a.k.clips[pose], h = c && c.hit; if (h) { const k = f.a.t % c.len, k0 = (f.a.t - dt) % c.len; if (k >= h && (k0 < h || k0 > k)) { const [a, b, d] = p.spark; fx.sparks(w.x + (a * cos + d * sin) * S, b * S, w.z + (-a * sin + d * cos) * S, p.spark[3]); } } }
        stand(m1, w.x + (px * cos + pz * sin) * S, (w.y || 0) + py * S, w.z + (-px * sin + pz * cos) * S, (w.ry || 0) + r, (p.s || (p.beast ? .55 : .8)) * S); f.a.draw(m1, { mine: o.mine && !p.beast });
      }
    }
    const gone = store => { if (store.folk) for (const f of store.folk) f.a.free(); store.folk = null; store.folkOf = null; };

    return { A, Fighter, isMachine, fallen, folk, gone, begin(time, frustum, cam) { clock = time; eye.copy(cam.position); A.begin(frustum, cam.position); }, end(dt) { drawFallen(dt); A.end(); }, clear() { for (const f of fallen) f.free(); fallen.length = 0; }, stand, tidy() { if (machines.size > 60) machines.clear(); } };
  };
  window.Cast.isMachine = isMachine;
})();
