/* Where my picked troops are going: a line on the ground along the way they will really walk, with arrows that move along it, and a marker where they will stand.
   It is laid over the finished picture, so the fog of war does not swallow it; behind hills, houses and people it only shines through.
   show(list): what to draw now, each { pts: [[x, z], ...], color, r: how wide the marker is, soft: what comes after that, later }. draw(): once a picture. */
(function () {
  'use strict';
  const T = window.THREE, MOST = 2600, COMMON = 'uniform float time; uniform sampler2D deep; uniform vec4 lens; uniform vec2 px; uniform float able; varying vec4 a; varying vec3 c; varying float back;\n';
  const VERT = `attribute vec4 what; attribute vec3 tone; attribute vec2 side; uniform float time; varying vec4 a; varying vec3 c; varying float back;
    void main(){ a = what; c = tone; vec3 p = position; float d = distance(cameraPosition, p); if (what.w < .5) p.xz += side * max(.42, d * .0115); else if (what.w < 1.5) p.xz += side * (1. + .05 * sin(time * 4.)); else { float s = max(1., d * .034); vec3 r = normalize(cross(vec3(0., 1., 0.), cameraPosition - p)); p += r * side.x * s; p.y += (side.y + .35 + .28 * abs(sin(time * 3.2))) * s; } vec4 v = viewMatrix * vec4(p, 1.); back = -v.z; gl_Position = projectionMatrix * v; }`;
  // what.w: 0 the line (x: metres along it, y: from side to side, z: how strong), 1 the ring on the ground (xy: place in it), 2 the arrow above it
  const FRAG = COMMON + `void main(){ float o = 0.; vec3 k = c; if (a.w < .5) { float s = abs(a.y), w = fwidth(a.y), m = a.x + s * .62 - time * 2.6, f = fract(m / 1.9), e = fwidth(m) / 1.9; float arrow = smoothstep(0., e * 1.5 + .02, f) * (1. - smoothstep(.46, .46 + e * 1.5 + .02, f)); float body = 1. - smoothstep(.74 - w, .74, s), rim = 1. - smoothstep(1. - w * 1.5, 1., s); o = mix(rim * .5, mix(.5, 1., arrow), body); k = mix(vec3(.02), mix(c * .55, mix(c, vec3(1.), .35), arrow), body); o *= a.z * smoothstep(0., 1.6, a.x); }
    else if (a.w < 1.5) { float d = length(a.xy), w = fwidth(d); float ring = smoothstep(.76 - w, .76, d) * (1. - smoothstep(.95 - w, .95, d)), rim = smoothstep(.7 - w, .7, d) * (1. - smoothstep(1. - w, 1., d)), t = fract(time * .8), pulse = smoothstep(.12, 0., abs(d - t * .76)) * (1. - t); o = max(max(rim * .55, ring), max(pulse * .7, (1. - smoothstep(.7, .76, d)) * .2)); k = mix(vec3(.02), c, max(max(ring, pulse), step(d, .7))); o *= a.z; }
    else { vec2 p = a.xy; float w = fwidth(p.y) * 1.2; /* a fat arrow that points down */ float head = max(abs(p.x) - p.y * .95, p.y - .72), stem = max(abs(p.x) - .26, abs(p.y - 1.05) - .42), d = min(head, stem); o = 1. - smoothstep(.02, .02 + w, d); k = mix(c, vec3(.02), smoothstep(-.1, -.1 + w, d)); k = mix(k, vec3(1.), .0); o *= a.z; }
    if (able > .5) { float z = texture2D(deep, gl_FragCoord.xy * px).r, far = lens.x * lens.y / (lens.y - z * (lens.y - lens.x)); if (back > far + .35 + far * .004) o *= a.w > 1.5 ? .6 : .3; } if (o < .01) discard; gl_FragColor = vec4(pow(k, vec3(1. / 2.2)), o); }`;
  window.Routes = function (lens) {
    const g = new T.BufferGeometry(), mk = n => { const q = new T.BufferAttribute(new Float32Array(MOST * n), n); q.setUsage(T.DynamicDrawUsage); return q; }, pos = mk(3), what = mk(4), tone = mk(3), side = mk(2), idx = new Uint16Array(MOST * 3); g.setAttribute('position', pos); g.setAttribute('what', what); g.setAttribute('tone', tone); g.setAttribute('side', side); g.setIndex(new T.BufferAttribute(idx, 1).setUsage(T.DynamicDrawUsage)); g.setDrawRange(0, 0);
    const m = new T.ShaderMaterial({ uniforms: Object.assign({ time: { value: 0 } }, lens.depth), vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, toneMapped: false }), mesh = new T.Mesh(g, m), scene = new T.Scene(), c = new T.Color(); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); let n = 0, k = 0, shown = [];
    const put = (x, y, z, a, b, s, kind, sx, sy) => { pos.setXYZ(n, x, y, z); what.setXYZW(n, a, b, s, kind); tone.setXYZ(n, c.r, c.g, c.b); side.setXY(n, sx, sy); return n++; }, quad = (a, b, d, e) => { idx[k++] = a; idx[k++] = b; idx[k++] = d; idx[k++] = b; idx[k++] = e; idx[k++] = d; };
    // corners become bends
    const bend = p => { for (let i = 0; i < 2 && p.length > 2; i++) { const q = [p[0]]; for (let j = 0; j < p.length - 1; j++) { const a = p[j], b = p[j + 1]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p[p.length - 1]); p = q; } return p; };
    return {
      scene, get shown() { return shown; },
      show(list) {
        n = k = 0; shown = list; for (const r of list) {
          const p = bend(r.pts); if (p.length < 2 || n + p.length * 2 + 8 > MOST) continue; c.set(r.color); const s = r.soft ? .5 : 1; let along = 0, last = -1; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; if (i) along += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const u = put(p[i][0], .13, p[i][1], along, -1, s, 0, -dz / l, dx / l); put(p[i][0], .13, p[i][1], along, 1, s, 0, dz / l, -dx / l); if (last >= 0) quad(last, last + 1, u, u + 1); last = u; }
          if (r.one) continue;      // another line already ends here
          const e = p[p.length - 1], R = r.r || 1.6; { const u = n; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(e[0], .15, e[1], x, z, s, 1, x * R, z * R); quad(u, u + 1, u + 2, u + 3); } if (!r.soft) { const u = n; for (const [x, y] of [[-.9, 0], [.9, 0], [-.9, 1.6], [.9, 1.6]]) put(e[0], r.y || .4, e[1], x, y, 1, 2, x, y); quad(u, u + 1, u + 2, u + 3); }
        }
        mesh.visible = k > 0; g.setDrawRange(0, k); if (k) { for (const q of [pos, what, tone, side, g.index]) q.needsUpdate = true; }
      },
      draw(time) { m.uniforms.time.value = time % 600; }
    };
  };
})();
