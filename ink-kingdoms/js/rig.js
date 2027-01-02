/* The models: unpacks assets/models.js, puts outfits together, and poses skeletons.
   mesh(name): a shape from the file. Build: collects shapes (melted into one) and dresses them in colours.
   Actor: one living thing with a skeleton. It blends from one animation to the next, and its upper body can do something else than its legs. */
(function () {
  'use strict';
  const T = window.THREE, F = window.INK_MODELS, META = F.meta, raw = atob(F.data), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i); F.data = ''; const buf = bytes.buffer, SLOT = {}; META.slots.forEach((k, i) => SLOT[k] = i);
  const cache = new Map(), has = k => !!META.meshes[k];
  function mesh(k) {
    let m = cache.get(k); if (m) return m; const e = META.meshes[k]; if (!e) throw Error('no model ' + k); const n = e.n, P = new Uint16Array(buf, e.p, n * 3), N = new Int8Array(buf, e.m, n * 3), C = new Uint8Array(buf, e.c, n * 3); m = { n, p: new Float32Array(n * 3), m: new Float32Array(n * 3), c: new Uint8Array(n * 3), s: new Uint8Array(buf, e.s, n), f: new Uint16Array(buf, e.f, e.k), lo: e.lo, hi: e.hi, e };
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { m.p[i * 3 + a] = e.lo[a] + P[a * n + i] / 65535 * (e.hi[a] - e.lo[a]); m.m[i * 3 + a] = N[a * n + i] / 127; m.c[i * 3 + a] = C[a * n + i]; }
    if (e.b !== undefined) { const B = new Uint8Array(buf, e.b, n * 3), W = new Uint8Array(buf, e.w, n * 3); m.b = new Uint8Array(n * 3); m.w = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { m.b[i * 3 + a] = B[a * n + i]; m.w[i * 3 + a] = W[a * n + i] / 255; } } cache.set(k, m); return m;
  }

  // ---------- skeletons ----------
  const mat = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(1, 1, 1), skels = {};
  for (const k of Object.keys(META.skels)) {
    const S = META.skels[k], n = S.bones.length, K = { name: k, n, at: {}, parents: Int8Array.from(S.parents), t: Float32Array.from(S.t.flat()), q: Float32Array.from(S.q.flat()), inv: Float32Array.from(S.inv.flat()), bind: [], clips: {}, upper: new Uint8Array(n) }; S.bones.forEach((b, i) => K.at[b] = i);
    for (let i = 0; i < n; i++) K.bind.push(new T.Matrix4().fromArray(S.inv[i]).invert()); const from = K.at.spine; for (let i = 0; i < n; i++) K.upper[i] = from !== undefined && (i === from || (K.parents[i] >= 0 && K.upper[K.parents[i]])) ? 1 : 0;
    for (const c of Object.keys(META.clips[k])) { const e = META.clips[k][c]; K.clips[c] = { name: c, n: e.n, fps: e.fps, len: (e.n - 1) / e.fps, q: new Int16Array(buf, e.q, e.n * n * 4), mv: e.mv, t: new Int16Array(buf, e.t, e.n * e.mv.length * 3), hit: e.hit || 0, go: e.go || 0, mask: e.mask ? (() => { const m = new Uint8Array(n); for (const i of e.mask) m[i] = 1; return m; })() : null }; } skels[k] = K;
  }

  // ---------- putting shapes together ----------
  const col = new T.Color(), tmp = new T.Color(), lin = new Float32Array(256); for (let i = 0; i < 256; i++) lin[i] = tmp.setRGB(i / 255, 0, 0, T.SRGBColorSpace).r; const nm = new T.Matrix3(), COOL = [.86, .93, 1.1];
  const p0 = [0, 0, 0], p1 = [0, 0, 0], q0 = [0, 0, 0], q1 = [0, 0, 0], n0 = [0, 0, 0], J = new Float64Array(9), B0 = [0, 0, 0], W0 = [1, 0, 0];
  class Build {
    constructor(skel) { this.k = skel ? skels[skel] : null; this.p = []; this.m = []; this.c = []; this.f = []; this.b = []; this.w = []; }
    /* name: which shape, look: { slot: colour }, o: { bone: stick it to a bone, at, turn, s: size } */
    add(name, look = {}, o = {}) {
      const g = typeof name === 'string' ? mesh(name) : name, k = this.p.length / 3, sk = this.k; mat.compose(v3.fromArray(o.at || [0, 0, 0]), q4.setFromEuler(new T.Euler(...(o.turn || [0, 0, 0]), 'YXZ')), Array.isArray(o.s) ? s3.fromArray(o.s) : s3.setScalar(o.s || 1)); const bone = o.bone && sk.at[o.bone]; if (o.bone) mat.premultiply(sk.bind[bone]); nm.getNormalMatrix(mat); const own = !o.at && !o.turn && !o.s && !o.bone, flip = mat.determinant() < 0;
      const pal = META.slots.map(s => s && look[s] !== undefined ? col.set(look[s]).clone() : null);
      for (let i = 0; i < g.n; i++) {
        if (o.warp || o.dress) { const k3 = i * 3; for (let a = 0; a < 3; a++) { p0[a] = g.p[k3 + a]; n0[a] = g.m[k3 + a]; } this.bend(o.warp || o.dress, g, k3); }
        else if (own) { this.p.push(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]); this.m.push(g.m[i * 3], g.m[i * 3 + 1], g.m[i * 3 + 2]); } else { v3.fromArray(g.p, i * 3).applyMatrix4(mat); this.p.push(v3.x, v3.y, v3.z); v3.fromArray(g.m, i * 3).applyMatrix3(nm).normalize(); this.m.push(v3.x, v3.y, v3.z); }
        const P = pal[g.s[i]]; if (P) for (let a = 0; a < 3; a++) { const y = g.c[i * 3 + a] / 170, q = a ? a > 1 ? P.b : P.g : P.r; if (y >= 1) { const u = Math.min(1, (y - 1) * 1.1); this.c.push(q + (1 - q) * u * .32 + q * u * .25); } else this.c.push(q * y * y * (1 - (1 - y) * (a ? a > 1 ? -.3 : 0 : .1))); } else this.c.push(lin[g.c[i * 3]], lin[g.c[i * 3 + 1]], lin[g.c[i * 3 + 2]]);
        if (sk) { if (o.bone) { this.b.push(bone, 0, 0); this.w.push(1, 0, 0); } else if (g.b) { this.b.push(g.b[i * 3], g.b[i * 3 + 1], g.b[i * 3 + 2]); this.w.push(g.w[i * 3], g.w[i * 3 + 1], g.w[i * 3 + 2]); } else { this.b.push(0, 0, 0); this.w.push(1, 0, 0); } }
      }
      for (let i = 0; i < g.f.length; i += 3) this.f.push(k + g.f[i], k + g.f[i + (flip ? 2 : 1)], k + g.f[i + (flip ? 1 : 2)]); return this;
    }
    bend(f, g, k) {                                    // moves one corner with f, and turns its normal along
      const B = g.b, e = .002, b = B ? [B[k], B[k + 1], B[k + 2]] : B0, w = B ? [g.w[k], g.w[k + 1], g.w[k + 2]] : W0; f(p0, p1, b, w); this.p.push(p1[0], p1[1], p1[2]); for (let a = 0; a < 3; a++) { q0[0] = p0[0]; q0[1] = p0[1]; q0[2] = p0[2]; q0[a] += e; f(q0, q1, b, w); for (let d = 0; d < 3; d++) J[d * 3 + a] = (q1[d] - p1[d]) / e; }
      const x = n0[0], y = n0[1], z = n0[2], X = (J[4] * J[8] - J[5] * J[7]) * x + (J[5] * J[6] - J[3] * J[8]) * y + (J[3] * J[7] - J[4] * J[6]) * z, Y = (J[2] * J[7] - J[1] * J[8]) * x + (J[0] * J[8] - J[2] * J[6]) * y + (J[1] * J[6] - J[0] * J[7]) * z, Z = (J[1] * J[5] - J[2] * J[4]) * x + (J[2] * J[3] - J[0] * J[5]) * y + (J[0] * J[4] - J[1] * J[3]) * z, l = 1 / (Math.hypot(X, Y, Z) || 1); this.m.push(X * l, Y * l, Z * l);
    }
    done() {
      const g = new T.BufferGeometry(), F32 = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', F32(this.p, 3)); g.setAttribute('normal', F32(this.m, 3)); g.setAttribute('color', F32(this.c, 3)); g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.f, 1) : new T.Uint16BufferAttribute(this.f, 1));
      if (this.k) { g.setAttribute('bone', new T.Uint8BufferAttribute(this.b, 3)); g.setAttribute('pull', F32(this.w, 3)); } g.computeBoundingSphere(); return g;
    }
  }
  /* the same shape with far fewer triangles, for things far away: corners close together become one */
  function coarse(g, cell) {
    const P = g.attributes.position, C = g.attributes.color, B = g.attributes.bone, I = g.index.array, key = new Map(), to = new Uint32Array(P.count), out = []; for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) / cell) + '_' + Math.round(P.getY(i) / cell) + '_' + Math.round(P.getZ(i) / cell) + '_' + Math.round(C.getX(i) * 5) + '_' + Math.round(C.getZ(i) * 5) + (B ? '_' + B.getX(i) : ''); let j = key.get(k); if (j === undefined) key.set(k, j = i); to[i] = j; }
    for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); } const r = new T.BufferGeometry(); for (const k of Object.keys(g.attributes)) r.setAttribute(k, g.attributes[k]); r.setIndex(out); r.boundingSphere = g.boundingSphere; return r;
  }

  // ---------- posing ----------
  const MAXB = 64, A = new Float32Array(MAXB * 4), TA = new Float32Array(MAXB * 3), B4 = new Float32Array(MAXB * 4), TB = new Float32Array(MAXB * 3), W = new Float32Array(MAXB * 12);
  function read(K, c, t, loop, Q, P) {                 // where every bone is, t seconds into an animation
    const n = K.n, L = c.len; t = loop ? ((t % L) + L) % L : Math.max(0, Math.min(L, t)); const f = t * c.fps, a = Math.min(c.n - 1, f | 0), b = Math.min(c.n - 1, a + 1), u = (f - a) / 32767, w = 1 / 32767 - u, i0 = a * n * 4, i1 = b * n * 4, D = c.q; for (let i = 0; i < n * 4; i++) Q[i] = D[i0 + i] * w + D[i1 + i] * u;
    P.set(K.t); const m = c.mv, e = c.t, k = m.length, v = f - a; for (let j = 0; j < k; j++) { const o = m[j] * 3, x = (a * k + j) * 3, y = (b * k + j) * 3; for (let d = 0; d < 3; d++) P[o + d] = (e[x + d] + (e[y + d] - e[x + d]) * v) / 8192; }
  }
  function mix(K, Q, P, Q2, P2, w, only) { for (let i = 0; i < K.n; i++) { if (only && !only[i]) continue; const a = i * 4, b = i * 3, s = Q[a] * Q2[a] + Q[a + 1] * Q2[a + 1] + Q[a + 2] * Q2[a + 2] + Q[a + 3] * Q2[a + 3] < 0 ? -w : w, v = 1 - w; for (let d = 0; d < 4; d++) Q[a + d] = Q[a + d] * v + Q2[a + d] * s; for (let d = 0; d < 3; d++) P[b + d] = P[b + d] * v + P2[b + d] * w; } }
  function twist(Q, i, x, y, z) {                      // turn one bone a little more, in its parent's directions
    const l = Math.hypot(x, y, z); if (l < 1e-4) return; const s = Math.sin(l / 2) / l, bx = x * s, by = y * s, bz = z * s, bw = Math.cos(l / 2), a = i * 4, ax = Q[a], ay = Q[a + 1], az = Q[a + 2], aw = Q[a + 3]; Q[a] = bw * ax + bx * aw + by * az - bz * ay; Q[a + 1] = bw * ay - bx * az + by * aw + bz * ax; Q[a + 2] = bw * az + bx * ay - by * ax + bz * aw; Q[a + 3] = bw * aw - bx * ax - by * ay - bz * az;
  }
  function solve(K, out, o) {                          // bones to matrices: W is where each bone is, out is what the graphics card needs (3 rows of 4 each)
    for (let i = 0; i < K.n; i++) {
      const a = i * 4, b = i * 3; let x = A[a], y = A[a + 1], z = A[a + 2], w = A[a + 3]; const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); x *= l; y *= l; z *= l; w *= l; const r0 = 1 - 2 * (y * y + z * z), r1 = 2 * (x * y - w * z), r2 = 2 * (x * z + w * y), r4 = 2 * (x * y + w * z), r5 = 1 - 2 * (x * x + z * z), r6 = 2 * (y * z - w * x), r8 = 2 * (x * z - w * y), r9 = 2 * (y * z + w * x), r10 = 1 - 2 * (x * x + y * y), tx = TA[b], ty = TA[b + 1], tz = TA[b + 2], p = K.parents[i] * 12, m = i * 12;
      if (p < 0) { W[m] = r0; W[m + 1] = r1; W[m + 2] = r2; W[m + 3] = tx; W[m + 4] = r4; W[m + 5] = r5; W[m + 6] = r6; W[m + 7] = ty; W[m + 8] = r8; W[m + 9] = r9; W[m + 10] = r10; W[m + 11] = tz; } else for (let d = 0; d < 12; d += 4) { const e = W[p + d], f = W[p + d + 1], g = W[p + d + 2]; W[m + d] = e * r0 + f * r4 + g * r8; W[m + d + 1] = e * r1 + f * r5 + g * r9; W[m + d + 2] = e * r2 + f * r6 + g * r10; W[m + d + 3] = e * tx + f * ty + g * tz + W[p + d + 3]; }
      const I = K.inv, v = i * 16, t = o + m; for (let d = 0; d < 12; d += 4) { const e = W[m + d], f = W[m + d + 1], g = W[m + d + 2]; out[t + d] = e * I[v] + f * I[v + 1] + g * I[v + 2]; out[t + d + 1] = e * I[v + 4] + f * I[v + 5] + g * I[v + 6]; out[t + d + 2] = e * I[v + 8] + f * I[v + 9] + g * I[v + 10]; out[t + d + 3] = e * I[v + 12] + f * I[v + 13] + g * I[v + 14] + W[m + d + 3]; }
    }
  }
  const boneAt = (i, m) => m.set(W[i * 12], W[i * 12 + 1], W[i * 12 + 2], W[i * 12 + 3], W[i * 12 + 4], W[i * 12 + 5], W[i * 12 + 6], W[i * 12 + 7], W[i * 12 + 8], W[i * 12 + 9], W[i * 12 + 10], W[i * 12 + 11], 0, 0, 0, 1);      // where a bone was in the last pose
  const ease = u => u * u * (3 - 2 * u);
  class Actor {
    constructor(skel) { this.k = skels[skel]; this.a = null; this.b = null; this.u = null; this.v = null; this.uw = 0; }
    /* the whole body. t: how far into it, loop, fade: seconds to get there */
    play(clip, t, loop = true, fade = .18) { const c = this.k.clips[clip]; if (!c) throw Error('no animation ' + clip); if (!this.a || this.a.c !== c) { this.b = this.a && fade > 0 ? this.a : null; this.x = 0; this.f = fade; this.a = { c, t, loop }; } else { this.a.t = t; this.a.loop = loop; } }
    /* the upper body only; nothing: let go of it */
    top(clip, t = 0, loop = false, fade = .12) { if (!clip) { this.want = 0; this.uf = fade; return; } const c = this.k.clips[clip]; if (!this.u || this.u.c !== c) { this.v = this.u && this.uw > .3 ? this.u : null; this.y = 0; this.u = { c, t, loop }; } else { this.u.t = t; this.u.loop = loop; } this.want = 1; this.uf = fade; }
    pose(dt, out, o, extra) {
      const K = this.k, a = this.a; read(K, a.c, a.t, a.loop, A, TA); if (this.b) { this.x += dt; const u = this.x / this.f; if (u >= 1) this.b = null; else { this.b.t += this.b.still ? 0 : dt; read(K, this.b.c, this.b.t, this.b.loop, B4, TB); mix(K, A, TA, B4, TB, 1 - ease(u)); } }
      if (this.u) { this.uw += Math.max(-dt / this.uf, Math.min(dt / this.uf, this.want - this.uw)); if (this.uw <= 0 && !this.want) this.u = this.v = null; else { read(K, this.u.c, this.u.t, this.u.loop, B4, TB); if (this.v) { this.y += dt; const k = this.y / .15; if (k >= 1) this.v = null; else { this.v.t += dt; read(K, this.v.c, this.v.t, this.v.loop, TC, TD); mix(K, B4, TB, TC, TD, 1 - k); } } mix(K, A, TA, B4, TB, ease(this.uw), this.u.c.mask || K.upper); } }
      if (extra) extra(A, TA, K, twist); solve(K, out, o);
    }
  }
  const TC = new Float32Array(MAXB * 4), TD = new Float32Array(MAXB * 3);
  window.Rig = { mesh, has, Build, coarse, skels, Actor, boneAt, slots: META.slots, names: Object.keys(META.meshes) };
})();
