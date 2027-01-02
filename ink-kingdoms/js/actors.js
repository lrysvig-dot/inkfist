/* Living things on the map: soldiers, riders, horses, beasts, builders and the players' own characters.
   shape(): what somebody looks like (built once). make(): one of them, who walks, fights, waits and falls. begin() and end() go round a picture.
   Every bone of everybody is kept in one texture, so all who look the same are drawn in one go. Far away they get simpler shapes. */
(function () {
  'use strict';
  const T = window.THREE, Rig = window.Rig, People = window.People, WIDE = 96;
  const TAKE = `
    mat4 boneM(float b, int r){ int x = int(b + .5) * 3; return transpose(mat4(texelFetch(bones, ivec2(x, r), 0), texelFetch(bones, ivec2(x + 1, r), 0), texelFetch(bones, ivec2(x + 2, r), 0), vec4(0., 0., 0., 1.))); }
    mat4 pose(){ int r = int(instanceColor.x + .5); mat4 m = boneM(bone.x, r) * pull.x; if (pull.y > 0.) m += boneM(bone.y, r) * pull.y; if (pull.z > 0.) m += boneM(bone.z, r) * pull.z; return m; }`;
  const HEAD = '#include <common>\nattribute vec3 bone; attribute vec3 pull; uniform highp sampler2D bones;' + TAKE;

  // ---------- what somebody looks like: built once, then shared ----------
  const shapes = new Map(), BEAST = { wolf: 'wolf', lion: 'lion', eagle: 'eagle', dragon: 'dragon', cow: 'cow', sheep: 'cow', horse: 'horse' }, COAT = { cow: { body: '#7a4a2e', body2: '#e6dcc8', mane: '#4a3020', hoof: '#2a2420' }, sheep: { body: '#efe9da', body2: '#3a3230', mane: '#e6dfcc', hoof: '#2a2420' }, horse: { body: '#7a5232', body2: '#5b3d26', mane: '#2e2018', hoof: '#2a2420' },
    wolf: { body: '#6b7178', body2: '#c9c8c0', mane: '#3c424a', glow: '#ffcf40', gold: '#e0b040' }, lion: { body: '#c48e48', body2: '#e8cf9c', mane: '#6e3c18', glow: '#ffcf40', gold: '#e0b040' }, eagle: { body: '#553621', body2: '#6d4a2e', hat: '#f4f1e8', mane: '#2f211a', gold: '#eda92a' }, dragon: { body: '#23785a', body2: '#e6d196', mane: '#c22f24', gold: '#e3b23a', glow: '#ffd54a', team2: '#d9703c' } };
  const levels = g => { const a = [g, null, null]; return { get(i) { return a[i] || (a[i] = Rig.coarse(g, i > 1 ? .12 : .040)); }, g }; };
  function build(skel, parts) { const b = new Rig.Build(skel); for (const p of parts) b.add(...p); return levels(b.done()); }
  /* foot: without the horse */
  function shape(nation, troop, age, team, face = 0, foot = false, hat = '') {
    const key = [nation, troop, age, team, face, foot, hat].join(); let s = shapes.get(key); if (s !== undefined) return s; const P = People.person(nation, troop, age, team, face, hat); if (!P) { shapes.set(key, null); return null; }
    s = { key, P, skel: 'human', tall: P.tall, body: build('human', [...P.body, ...P.head]), mount: null }; if (P.horse && !foot) { const H = P.horse, mix = People.mix, l = Object.assign({}, H.look, { body: H.c, body2: mix(H.c, '#000000', .25), mane: mix(H.c, '#000000', .62), hoof: '#2a2420' }), k = ['horse', H.c, H.tack.join(), nation, age, team].join(); let h = shapes.get(k); if (!h) shapes.set(k, h = build('horse', [['horse', l], ...H.tack.map(t => ['horse_' + t, l])])); s.mount = h; }
    shapes.set(key, s); return s;
  }
  function beast(kind, look) { look = Object.assign({}, COAT[kind], look); const key = 'beast' + kind + JSON.stringify(look); let s = shapes.get(key); if (!s) shapes.set(key, s = { key, P: null, skel: BEAST[kind], beast: kind, tall: 1, body: build(BEAST[kind], [[kind, look]]), mount: null }); return s; }

  const SEAT = new T.Matrix4().makeTranslation(0, -.80, .16), m0 = new T.Matrix4(), m1 = new T.Matrix4(), ball = new T.Sphere(), at = new T.Vector3(), pick = a => a[Math.floor(Math.random() * a.length)];
  /* how something is drawn through what stands in front of it. First its inside (a faint blue), then its edge round that; the stencil makes sure that no dot of the picture is painted twice */
  const THROUGH = edge => ({ side: edge ? T.BackSide : T.FrontSide, depthWrite: false, depthFunc: T.GreaterDepth, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, stencilWrite: true, stencilFunc: T.NotEqualStencilFunc, stencilRef: 1, stencilZPass: T.ReplaceStencilOp });
  window.Actors = function (scene) {
    let rows = 64, data = new Float32Array(WIDE * 4 * rows), tex = null, frame = 0, lens = new T.Vector3(), view = null; const free = [], uBones = { value: null }; let top = 0;
    const fresh = () => { if (tex) tex.dispose(); tex = new T.DataTexture(data, WIDE, rows, T.RGBAFormat, T.FloatType); tex.needsUpdate = true; uBones.value = tex; }; fresh();
    function takeRow() { if (free.length) return free.pop(); if (top >= rows) { rows *= 2; const d = new Float32Array(WIDE * 4 * rows); d.set(data); data = d; fresh(); } return top++; }

    // ---------- materials: the usual ones, bent by bones ----------
    function bend(m) { m.onBeforeCompile = s => { s.uniforms.bones = uBones; if (!m.isMeshDepthMaterial) { s.uniforms.wet = window.Air.wet; s.uniforms.mudT = window.Air.mud; } s.vertexShader = s.vertexShader.replace('#include <common>', HEAD + (m.isMeshDepthMaterial ? '' : ' varying float vLow; uniform sampler2D mudT;')).replace('#include <beginnormal_vertex>', 'mat4 K = pose(); vec3 objectNormal = mat3(K) * normal;').replace('#include <begin_vertex>', (m.isMeshDepthMaterial ? 'mat4 K = pose(); ' : '') + 'vec3 transformed = (K * vec4(position, 1.)).xyz;' + (m.isMeshDepthMaterial ? '' : ` { vec4 wp = instanceMatrix * vec4(transformed, 1.); vLow = smoothstep(.75, .05, wp.y) * smoothstep(.05, .5, texture2D(mudT, wp.xz / vec2(${(window.Sim.W * 2).toFixed(1)}, ${(window.Sim.H * 2).toFixed(1)}) + .5).r); }`)).replace('#include <color_vertex>', 'vColor = mix(color * (1. - instanceColor.z), vec3(1., .22, .16), instanceColor.y);');
      // wet clothes are darker, and legs get muddy
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float wet; varying float vLow;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb * (1. - wet * .2), vec3(.085, .055, .032), vLow * .8);');
      // sunlight on shoulders and helmets, and a little sky round the edges
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 v = normalize(vViewPosition);\n#if NUM_DIR_LIGHTS > 0\n vec3 L = directionalLights[0].direction; float lit = clamp(dot(reflectedLight.directDiffuse, vec3(1.)) / max(.02, dot(diffuseColor.rgb, vec3(1.))), 0., 1.), grey = 1. - clamp((max(vColor.r, max(vColor.g, vColor.b)) - min(vColor.r, min(vColor.g, vColor.b))) * 7., 0., 1.); outgoingLight += directionalLights[0].color * lit * (pow(max(0., dot(normal, normalize(v + L))), 22.) * .045 + pow(max(0., dot(normal, normalize(v + L))), 60.) * grey * .16);\n#endif\n float rim = pow(1. - clamp(dot(v, normal), 0., 1.), 3.) * smoothstep(-.25, .05, dot(v, normal)); outgoingLight += (diffuseColor.rgb + .06) * vec3(.55, .72, 1.) * rim * (.42 + wet * .25); }\n#include <opaque_fragment>`); }; return m; }
    const solid = bend(new T.MeshLambertMaterial({ vertexColors: true })), ghost = bend(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .42 })), dark = bend(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }));
    const line = new T.ShaderMaterial({ side: T.BackSide, uniforms: { bones: uBones, c: { value: new T.Color(0x8fd4ff) } }, vertexShader: HEAD + `
      void main(){ mat4 K = pose(); vec4 p = modelViewMatrix * instanceMatrix * K * vec4(position, 1.); vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * mat3(K) * normal); p.xyz += n * min(.07, .008 + .0017 * -p.z); gl_Position = projectionMatrix * p; vec4 q = projectionMatrix * vec4(p.xy, p.z - .22, 1.); gl_Position.z = q.z / q.w * gl_Position.w; }`, fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.); \n#include <colorspace_fragment>\n }' });
    // my own troops behind a wall: their light blue edge, drawn only where something already stands in front. Drawn after the buildings and before all troops, so troops do not count as walls
    const through = edge => new T.ShaderMaterial(Object.assign({ uniforms: { bones: uBones, c: line.uniforms.c }, vertexShader: HEAD + `
      void main(){ mat4 K = pose(); vec4 p = modelViewMatrix * instanceMatrix * K * vec4(position, 1.); ${edge ? 'p.xyz += normalize(normalMatrix * mat3(instanceMatrix) * mat3(K) * normal) * min(.09, .012 + .0023 * -p.z);' : ''} gl_Position = projectionMatrix * p; }`, fragmentShader: `uniform vec3 c; void main(){ gl_FragColor = vec4(c, ${edge ? '.95' : '.2'}); \n#include <colorspace_fragment>\n }` }, window.Actors.THROUGH(edge))), seen = through(false), seenEdge = through(true);
    const pools = new Map([[seen, new Map()], [seenEdge, new Map()], [solid, new Map()], [ghost, new Map()], [line, new Map()]]), api = { reach: { x: 0, z: 0, r: 999 }, shadows: true, outline: true, detail: 1, drawn: 0 };
    function put(g, m, row, red, dim, mat, cast) {
      const pool = pools.get(mat); let e = pool.get(g); if (!e) pool.set(g, e = { n: 0, room: 0, mesh: null, used: 0, cast: false }); e.used = frame;
      if (e.n >= e.room) { const old = e.mesh, room = Math.max(4, e.room * 2), q = new T.InstancedMesh(g, mat, room); q.instanceColor = new T.InstancedBufferAttribute(new Float32Array(room * 3), 3); q.frustumCulled = false; q.matrixAutoUpdate = false; q.customDepthMaterial = dark; q.receiveShadow = mat === solid; q.renderOrder = mat === seen ? 4 : mat === seenEdge ? 5 : 6; if (old) { q.instanceMatrix.array.set(old.instanceMatrix.array); q.instanceColor.array.set(old.instanceColor.array); scene.remove(old); old.dispose(); } scene.add(q); e.mesh = q; e.room = room; }
      m.toArray(e.mesh.instanceMatrix.array, e.n * 16); const c = e.mesh.instanceColor.array, i = e.n * 3; c[i] = row; c[i + 1] = red; c[i + 2] = dim; e.cast = e.cast || cast; e.n++;
    }
    api.begin = (frustum, eye) => { frame++; view = frustum; lens.copy(eye); for (const p of pools.values()) for (const e of p.values()) { e.n = 0; e.cast = false; } api.drawn = 0; };
    api.end = () => { tex.needsUpdate = true; for (const p of pools.values()) for (const [g, e] of p) { const q = e.mesh; q.count = e.n; q.visible = e.n > 0; q.castShadow = e.cast && api.shadows; if (e.n) { q.instanceMatrix.needsUpdate = q.instanceColor.needsUpdate = true; } else if (frame - e.used > 1500) { scene.remove(q); q.dispose(); p.delete(g); } } };

    // ---------- one of them ----------
    class One {
      constructor(s, seed = Math.random()) {
        this.s = s; this.a = new Rig.Actor(s.skel); this.row = takeRow(); this.h = s.mount ? new Rig.Actor('horse') : null; this.hrow = s.mount ? takeRow() : -1; this.seed = seed; this.t = seed * 9; this.m = seed; this.v = 0; this.act = null; this.since = 99; this.wait = 1 + seed * 5; this.hwait = 2 + seed * 11; this.hact = null; this.last = ''; this.soft = false; this.change = 14 + seed * 20; this.dead = ''; this.nth = Math.floor(seed * 7); this.skip = Math.floor(seed * 3); this.late = 0; this.fresh = true; this.stance = s.P && s.P.set.idles ? s.P.set.idles[Math.floor(seed * 97) % s.P.set.idles.length] : ''; this.set = s.P ? s.P.set : { idle: 'Idle', ready: 'Idle', hit: ['Attack'], acts: s.skel === 'wolf' || s.skel === 'lion' ? ['Sniff'] : [], walk: 'Walk', run: s.skel === 'wolf' || s.skel === 'lion' ? 'Gallop' : 'Walk' };
      }
      free() { if (this.row >= 0) free.push(this.row); if (this.hrow >= 0) free.push(this.hrow); this.row = this.hrow = -1; }
      clip(n) { return this.a.k.clips[n]; }
      get blow() { const h = this.set.hit; return h[this.nth % h.length]; }
      /* something done once: a blow, a habit, a flinch */
      once(name, t = 0, kind = '') { const c = this.clip(name); if (c) this.act = { c, n: name, t, kind }; }
      /* the match says it has struck. Gives how many seconds until the blow lands in the picture */
      strike(rate = 1) {
        const A = this.act, h = A && A.kind === 'hit' ? A.c.hit : 0; this.rate = rate; this.since = 0; if (this.dead) return 0; if (h && Math.abs(A.t - h) < .2) return Math.max(0, h - A.t); if (h && A.t > h && rate < A.c.len * .7) { A.t = h - .03; return .03; }
        if (rate > .9) this.nth += 1 + (Math.random() < .3 ? 1 : 0); const c = this.clip(this.blow); if (!c) return 0; this.once(this.blow, Math.max(0, c.hit - .14), 'hit'); return Math.min(.14, c.hit);
      }
      /* still fighting, and ready again in cd seconds: starts swinging in time */
      soon(cd) { if (this.dead || this.since > (this.rate || 1) + .4 || (this.act && this.act.kind === 'hit' && this.act.t < this.act.c.len * .8)) return; const rate = this.rate || 1; if (rate < .7) return; const n = this.set.hit[(this.nth + 1) % this.set.hit.length], c = this.clip(n); if (c && cd > 0 && cd <= c.hit && cd < rate * .8) { this.nth++; this.once(this.blow, c.hit - cd, 'hit'); } }
      hurt() { if (!this.dead && !this.act && this.clip('Hit_A') && this.t - (this.ow || 0) > .7) { this.ow = this.t; this.once(Math.random() < .5 ? 'Hit_A' : 'Hit_B', 0, 'hurt'); } }
      die(how) { if (this.dead) return; this.act = null; this.dead = this.s.beast ? 'Fall' : this.h ? 'Fall_Horse' : how === 'blast' ? 'Blast' : pick(['Fall_Back', 'Fall_Knees', 'Fall_Spin', 'Fall_Side']); this.dt = 0; this.far = this.clip(this.dead).len; }
      /* dt seconds later, going v fast. pose: a clip that replaces standing (working, for instance) */
      step(dt, v, pose) {
        const S = this.set, a = this.a; this.t += dt; this.since += dt; this.late += dt; if (this.dead) { this.dt += dt; a.play(this.dead, this.dt, false, .1); a.top(); if (this.h) this.h.play('Fall', this.dt, false, .12); return; }
        this.v += (v - this.v) * Math.min(1, dt * 12); const go = this.v > .45, A = this.act; if (A) { A.t += dt; if (A.t >= A.c.len || (A.kind === 'habit' && (go || pose || this.since < 3))) this.act = null; } const calm = this.since > 4 && !go && !pose; if (calm) this.habit(dt); const act = this.act;
        if (this.h) {
          if (!calm) this.hact = null; else if (this.hact) { if ((this.hact.t += dt) >= this.h.k.clips[this.hact.n].len) this.hact = null; } else if ((this.hwait -= dt) < 0) { this.hwait = 5 + Math.random() * 11; this.hact = { n: pick(['Graze', 'Toss', 'Paw', 'Graze']), t: 0 }; }
          const n = go ? this.v > 3.4 ? 'Gallop' : 'Walk' : 'Idle', c = this.h.k.clips[n]; if (go) this.m += this.v * dt / c.go; const u = this.m % 1; if (this.hact) this.h.play(this.hact.n, this.hact.t, false, .35); else this.h.play(n, go ? u * c.len : this.t, true, .3); const r = go ? this.v > 3.4 ? 'Ride_Gallop' : 'Ride_Walk' : 'Ride'; a.play(r, go ? u * this.clip(r).len : this.t, true, .2);
          const k = go && this.v > 5 && S.charge ? S.charge : S.carry; if (act) this.over(act.n, act.t, false, .1); else if (k) this.over(k, this.t, true, .25); else this.over();
        } else if (go) {
          const n = pose && this.clip(pose).go ? pose : this.v < 2.5 ? S.walk || 'Walk' : this.v < 6 && !this.s.beast ? (S.run === 'Charge' ? 'Run' : S.run) : S.run || 'Charge', c = this.clip(n); this.m += this.v * dt / (c.go * this.s.tall || 2); a.play(n, (this.m % 1) * c.len, true, .18); if (act && !this.s.beast) a.top(act.n, act.t, false, .1); else if (S.carry) a.top(S.carry, this.t, true, .2); else a.top();
        } else {
          const rest = this.since > 4, still = pose || (rest ? this.stance || S.idle : S.ready || S.idle); if (act && !act.c.mask) { a.play(act.n, act.t, false, act.kind === 'hit' ? .09 : act.kind === 'habit' ? .35 : .2); this.over(); } else { a.play(still, this.t, true, rest ? .45 : .25); if (act) this.over(act.n, act.t, false, .1); else this.over(); }
        }
      }
      /* waiting: now and then a small habit, never the same twice in a row, and after a while another way of standing */
      habit(dt) {
        const S = this.set, own = S.acts || [], more = S.more || []; if (S.idles && S.idles.length > 1 && (this.change -= dt) < 0) { this.change = 16 + Math.random() * 24; this.stance = pick(S.idles.filter(n => n !== this.stance)); }
        if (this.act || !(own.length || more.length) || (this.wait -= dt) >= 0) return; this.wait = 2.5 + Math.random() * 6; let n = ''; for (let i = 0; i < 4 && (!n || n === this.last); i++) n = own.length && (!more.length || Math.random() < .4) ? pick(own) : pick(more); this.last = n; this.once(n, 0, 'habit');
      }
      /* the upper body: what it does, or nothing. Habits come and go softly */
      over(n, t, loop, fade) { const A = this.act; if (A && A.kind === 'habit') this.soft = true; else if (n || A) this.soft = false; this.a.top(n, t, loop, this.soft ? .42 : fade || .12); }
      /* m: where it stands. o: { mine: outlined, thru: something may stand in front, so it is drawn through that too, ghost, red, dim } */
      draw(m, o = {}) {
        const e = m.elements, s = this.s; at.set(e[12], e[13] + 1.2, e[14]); ball.center.copy(at); ball.radius = s.beast ? 4 : 3; if (view && !view.intersectsSphere(ball)) return false; const d = lens.distanceTo(at) / api.detail, lod = o.lod !== undefined ? o.lod : d < 12 ? 0 : d < 38 ? 1 : 2; api.drawn++;
        if (this.fresh || d < 36 || ++this.skip % (d > 75 ? 4 : 2) === 0) { const t = this.late; this.late = 0; this.fresh = false; if (this.h) { this.h.pose(t, data, this.hrow * WIDE * 4); Rig.boneAt(this.h.k.at.body, m0); this.seat = (this.seat || new T.Matrix4()).copy(m0).multiply(SEAT); } this.a.pose(t, data, this.row * WIDE * 4); }
        const mat = o.ghost ? ghost : solid, cast = !o.ghost && d < 70 && Math.hypot(e[12] - api.reach.x, e[14] - api.reach.z) < api.reach.r + 6, red = o.red || 0, dim = o.dim || 0, blue = o.mine && api.outline && !o.ghost, thru = blue && o.thru; m1.copy(m); if (this.h) { put(s.mount.get(lod), m, this.hrow, red, dim, mat, cast); if (blue) put(s.mount.get(Math.max(1, lod)), m, this.hrow, 0, 0, line, false); if (thru) for (const q of [seen, seenEdge]) put(s.mount.get(Math.min(2, lod + 1)), m, this.hrow, 0, 0, q, false); if (this.dead) { const k = Math.min(1, this.dt / .5); m0.copy(this.seat); m1.multiply(SEAT1.makeTranslation(0, .46 * (1 - k) * (1 - k), -.18)); } else m1.multiply(this.seat); }
        if (s.tall !== 1) m1.scale(at.setScalar(s.tall)); put(s.body.get(lod), m1, this.row, red, dim, mat, cast); if (blue) put(s.body.get(Math.max(1, lod)), m1, this.row, 0, 0, line, false); if (thru) for (const q of [seen, seenEdge]) put(s.body.get(Math.min(2, lod + 1)), m1, this.row, 0, 0, q, false); return true;
      }
      /* where a bone is now, in the world */
      bone(n, m, out) { const i = this.a.k.at[n], o = this.row * WIDE * 4 + i * 12, b = this.a.k.bind[i]; m0.set(data[o], data[o + 1], data[o + 2], data[o + 3], data[o + 4], data[o + 5], data[o + 6], data[o + 7], data[o + 8], data[o + 9], data[o + 10], data[o + 11], 0, 0, 0, 1).multiply(b); m1.copy(m); if (this.h && !this.dead && this.seat) m1.multiply(this.seat); if (this.s.tall !== 1) m1.scale(at.setScalar(this.s.tall)); return out.setFromMatrixPosition(m1.multiply(m0)); }
    }
    const SEAT1 = new T.Matrix4(); api.make = (s, seed) => new One(s, seed); api.ready = s => !!s; return api;
  };
  window.Actors.shape = shape; window.Actors.beast = beast; window.Actors.THROUGH = THROUGH;
})();
