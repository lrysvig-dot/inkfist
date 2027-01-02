/* The camera's lens: what happens to a picture between drawing it and showing it.
   Soft darkness where things meet (corners, feet, under eaves), a glow round bright things, and the colours of film.
   Lens(gl): render(scene, cam) shows one picture. set(level): 2 everything, 1 without the dark corners, 0 only the colours. */
(function () {
  'use strict';
  // soft shadow edges are only worked out where there is an edge: five looks first, and where all agree that is the answer
  { const C = window.THREE.ShaderChunk, k = 'shadowmap_pars_fragment', at = 'if ( frustumTest ) {'; if (C[k].includes(at)) C[k] = C[k].replace(at, at + ' vec2 tq = vec2( 1.6 ) / shadowMapSize; float five = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + tq, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy - tq, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( tq.x, - tq.y ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( - tq.x, tq.y ), shadowCoord.z ); if ( five < .5 ) return 0.; if ( five > 4.5 ) return 1.;'); }
  const T = window.THREE, QUAD = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const DEEP = `uniform sampler2D deep; uniform vec4 lens; /* near, far, half width and half height of the picture one metre away */
    float away(vec2 p){ float z = textureLod(deep, p, 0.).r; return lens.x * lens.y / (lens.y - z * (lens.y - lens.x)); }
    vec3 place(vec2 p){ float d = away(p); return vec3((p * 2. - 1.) * lens.zw * d, -d); }`;
  // dark corners: how much of what is around a place is in front of it
  const SHADE = `varying vec2 u; uniform vec2 px; ${DEEP}
    void main(){ float d = away(u); if (d > 95.) { gl_FragColor = vec4(1., d, 0., 1.); return; } vec3 p = place(u), l = p - place(u - vec2(px.x, 0.)), r = place(u + vec2(px.x, 0.)) - p, b = p - place(u - vec2(0., px.y)), t = place(u + vec2(0., px.y)) - p; vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
      vec2 f = mod(gl_FragCoord.xy, 4.); float turn = (f.x * 4. + mod(f.y + f.x * 2., 4.)) / 16. * 6.2832, near = 0., wide = 0.; float size = clamp(1.05 / (lens.w * d), .004, .34); 
      for (int i = 0; i < 8; i++) { float k = (float(i) + .5) / 8., a = turn + float(i) * 2.3999; vec2 q = u + vec2(cos(a), sin(a)) * vec2(lens.w / lens.z, 1.) * size * k * k * .5 * 1.9; vec3 v = place(q) - p; float s = dot(v, v), h = dot(v, n) - .012 * d * .12 - .02; near += max(0., h) / (s + .09) * smoothstep(3.2, .2, s); }
      float o = clamp(1. - near * .232, 0., 1.); gl_FragColor = vec4(mix(o, 1., smoothstep(60., 95., d)), d, 0., 1.); }`;
  const CALM = `varying vec2 u; uniform sampler2D pic; uniform vec2 px; void main(){ vec2 c = texture2D(pic, u).rg; float s = 0., w = 0.; for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec2 t = texture2D(pic, u + (vec2(x, y) + .5) * px).rg; float k = max(.001, 1. - abs(t.g - c.g) / (.12 + c.g * .035)); s += t.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0., 1.); }`;
  // the glow: only what is brighter than white, spread out in ever smaller pictures
  const TAKE = `varying vec2 u; uniform sampler2D pic; uniform vec2 px; uniform float first; vec3 at(vec2 o){ vec3 c = min(texture2D(pic, u + o * px).rgb, vec3(24.)); if (!(c.r + c.g + c.b >= 0.)) c = vec3(0.); if (first > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.15, 2.6, l); c /= 1. + l * .12; } return c; }
    void main(){ gl_FragColor = vec4(at(vec2(0.)) * .25 + (at(vec2(-1.)) + at(vec2(1.)) + at(vec2(-1., 1.)) + at(vec2(1., -1.))) * .125 + (at(vec2(-2., 0.)) + at(vec2(2., 0.)) + at(vec2(0., 2.)) + at(vec2(0., -2.))) * .0625, 1.); }`;
  const GIVE = `varying vec2 u; uniform sampler2D pic; uniform vec2 px; void main(){ vec3 c = texture2D(pic, u).rgb * .25; for (int x = -1; x < 2; x += 2) for (int y = -1; y < 2; y += 2) c += texture2D(pic, u + vec2(x, y) * px).rgb * .1875; gl_FragColor = vec4(c, 1.); }`;
  const SHOW = `varying vec2 u; uniform sampler2D pic, dark, glow; uniform vec2 px; uniform vec3 use; uniform float time;
    vec3 film(vec3 c){ c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .432951) + .238081; c = a / b; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
    void main(){ vec3 c = texture2D(pic, u).rgb; if (use.z > 0.) { vec3 n = texture2D(pic, u + vec2(px.x, 0.)).rgb + texture2D(pic, u - vec2(px.x, 0.)).rgb + texture2D(pic, u + vec2(0., px.y)).rgb + texture2D(pic, u - vec2(0., px.y)).rgb; vec3 e = c - n * .25; c = max(c * .6, c + clamp(e, -.12, .12) * use.z); }
      if (use.x > 0.) { float o = texture2D(dark, u).r; c *= mix(vec3(1.), mix(vec3(.10, .12, .17), vec3(1.), o), use.x); } if (use.y > 0.) c += texture2D(glow, u).rgb * use.y;
      c = film(c * 1.72); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.1); c = mix(c * vec3(.965, .99, 1.06), c * vec3(1.03, 1.005, .955), smoothstep(.05, .75, l)); c = mix(c, c * c * (3. - 2. * c), .16);
      vec2 v = u - .5; c *= 1. - smoothstep(.16, .62, dot(v, v) * 1.25) * .34; c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`;

  window.Lens = function (gl) {
    let small = gl.capabilities.isWebGL2 && gl.extensions.has('EXT_color_buffer_float'), able = small || (gl.capabilities.isWebGL2 && gl.extensions.has('EXT_color_buffer_half_float')), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), stage = new T.Scene(), sheet = new T.Mesh(new T.PlaneGeometry(2, 2)), size = new T.Vector2(), LEVELS = 5; sheet.frustumCulled = false; stage.add(sheet);
    const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false }), lens = { value: new T.Vector4() }, deep = { value: null }, v = value => ({ value });
    const shade = pass(SHADE, { deep, lens, px: v(new T.Vector2()) }), calm = pass(CALM, { pic: v(null), px: v(new T.Vector2()) }), take = pass(TAKE, { pic: v(null), px: v(new T.Vector2()), first: v(0) }), give = pass(GIVE, { pic: v(null), px: v(new T.Vector2()) }), show = pass(SHOW, { pic: v(null), dark: v(null), glow: v(null), px: v(new T.Vector2()), use: v(new T.Vector3()), time: v(0) }); give.blending = T.CustomBlending; give.blendSrc = give.blendDst = T.OneFactor; give.transparent = true;
    let odd = false, level = 2, pic = null, dark = [], glow = [], W = 0, H = 0; /* small: bright colours in half the memory, where the computer can */ const sheetOf = (w, h, o) => new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), Object.assign({ type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, small ? { format: 'RGB' /* three.js has no other name for it */, internalFormat: 'R11F_G11F_B10F' } : {}, o));
    function drop() { if (pic) { pic.depthTexture.dispose(); pic.dispose(); } for (const t of [...dark, ...glow]) t.dispose(); pic = null; dark = []; glow = []; W = H = 0; }
    const works = t => { const c = gl.getContext(); gl.setRenderTarget(t); return c.checkFramebufferStatus(c.FRAMEBUFFER) === c.FRAMEBUFFER_COMPLETE; };
    /* makes the pictures in between, and makes sure this computer can draw on them: if not, a plainer kind, and if that fails too, straight to the screen */
    function make(w, h) { build(w, h); if ([pic, ...dark, ...glow].every(works)) return; if (small) { small = false; build(w, h); if ([pic, ...dark, ...glow].every(works)) return; } drop(); able = false; }
    function build(w, h) { drop(); W = w; H = h; pic = sheetOf(w, h, { depthBuffer: true, samples: level > 1 ? 4 : 2 }); pic.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); if (level > 1) dark = [0, 1].map(() => sheetOf(w >> 1, h >> 1, { format: T.RGFormat, internalFormat: null })); if (level) for (let i = 1; i <= LEVELS; i++) glow.push(sheetOf(w >> i, h >> i)); }
    function run(m, to, clear = true) { sheet.material = m; gl.setRenderTarget(to); const was = gl.autoClear; gl.autoClear = clear; gl.render(stage, flat); gl.autoClear = was; }
    return {
      get able() { return able; }, get small() { return small; }, set(n) { if (n !== level) { level = n; drop(); } }, get level() { return able ? level : -1; },
      render(scene, cam, dt = 1) { /* at a high speed shadows move on every second picture: nobody can tell, and it saves a lot */ if (gl.shadowMap.autoUpdate) gl.shadowMap.autoUpdate = false; odd = !odd; gl.shadowMap.needsUpdate = dt > .04 || odd;
        gl.info.autoReset = false; gl.info.reset(); if (!able) { gl.render(scene, cam); return; } gl.getDrawingBufferSize(size); if (size.x !== W || size.y !== H) make(size.x, size.y); if (!able) { gl.setRenderTarget(null); gl.render(scene, cam); return; } gl.setRenderTarget(pic); gl.render(scene, cam); 
        if (level > 1) { const t = Math.tan(cam.fov * Math.PI / 360); lens.value.set(cam.near, cam.far, t * cam.aspect, t); deep.value = pic.depthTexture; shade.uniforms.px.value.set(1 / W, 1 / H); run(shade, dark[0]); calm.uniforms.pic.value = dark[0].texture; calm.uniforms.px.value.set(2 / W, 2 / H); run(calm, dark[1]); }
        let from = pic; glow.forEach((t, i) => { take.uniforms.pic.value = from.texture; take.uniforms.px.value.set(1 / from.width, 1 / from.height); take.uniforms.first.value = i ? 0 : 1; run(take, t); from = t; }); for (let i = glow.length - 1; i > 0; i--) { give.uniforms.pic.value = glow[i].texture; give.uniforms.px.value.set(1 / glow[i].width, 1 / glow[i].height); run(give, glow[i - 1], false); }
        const s = show.uniforms; s.pic.value = pic.texture; s.dark.value = level > 1 ? dark[1].texture : null; s.glow.value = level ? glow[0].texture : null; s.px.value.set(1 / W, 1 / H); s.use.value.set(level > 1 ? 1 : 0, level ? .22 : 0, level > 1 ? .55 : level ? .3 : 0); run(show, null); 
      }
    };
  };
})();
