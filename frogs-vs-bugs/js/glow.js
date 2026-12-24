/* Light effects: the bloom and the range circle.
   Bloom: whatever is on LAYER is drawn a second time, small and on black, blurred twice and laid over the picture as light.
   Only things meant to shine are on that layer, so the painted map keeps its own colours. */
(function () {
  'use strict';
  const T = window.THREE, LAYER = 1, SIZE = .25;
  function bloom(renderer) {
    const kind = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float') ? T.HalfFloatType : T.UnsignedByteType;
    const buffer = depth => new T.WebGLRenderTarget(4, 4, { type: kind, depthBuffer: depth }), src = buffer(true), swap = buffer(false), tight = buffer(false), wide = buffer(false), all = [src, swap, tight, wide];
    const vertexShader = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', cam = new T.Camera(), stage = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; stage.add(quad);
    const blur = new T.ShaderMaterial({ vertexShader, uniforms: { map: { value: null }, by: { value: new T.Vector2() } }, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D map; uniform vec2 by; varying vec2 v; void main() { vec3 c = texture2D(map, v).rgb * .1964; c += (texture2D(map, v + by * 1.41).rgb + texture2D(map, v - by * 1.41).rgb) * .2969; c += (texture2D(map, v + by * 3.29).rgb + texture2D(map, v - by * 3.29).rgb) * .0945; c += (texture2D(map, v + by * 5.18).rgb + texture2D(map, v - by * 5.18).rgb) * .0104; gl_FragColor = vec4(c, 1.); }' });
    const lay = new T.ShaderMaterial({ vertexShader, uniforms: { a: { value: tight.texture }, b: { value: wide.texture }, power: { value: 1 } }, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      fragmentShader: 'uniform sampler2D a, b; uniform float power; varying vec2 v; void main() { vec3 c = texture2D(a, v).rgb * .45 + texture2D(b, v).rgb * 1.15; gl_FragColor = vec4((1. - exp(-c * power)) * .85, 0.); }' });
    const pass = (from, to, x, y) => { blur.uniforms.map.value = from.texture; blur.uniforms.by.value.set(x / from.width, y / from.height); quad.material = blur; renderer.setRenderTarget(to); renderer.render(stage, cam); };
    return {
      on: true, lay, size() { const v = renderer.getDrawingBufferSize(new T.Vector2()); for (const q of all) q.setSize(Math.max(4, Math.round(v.x * SIZE)), Math.max(4, Math.round(v.y * SIZE))); },
      render(scene, camera) {
        const auto = renderer.shadowMap.autoUpdate, k = src.height / 200; renderer.shadowMap.autoUpdate = false;
        camera.layers.set(LAYER); renderer.setRenderTarget(src); renderer.render(scene, camera); camera.layers.set(0);
        pass(src, swap, k, 0); pass(swap, tight, 0, k); pass(tight, swap, k * 2.6, 0); pass(swap, wide, 0, k * 2.6); pass(wide, swap, k * 4.5, 0); pass(swap, wide, 0, k * 4.5);
        renderer.setRenderTarget(null); renderer.autoClear = false; quad.material = lay; renderer.render(stage, cam); renderer.autoClear = true; renderer.shadowMap.autoUpdate = auto;
      }
    };
  }

  /* The range circle: a bright rim with turning dashes, waves running outwards and a ring around the frog's feet. */
  function range() {
    const u = { color: { value: new T.Color() }, t: { value: 0 }, r: { value: 3 }, glow: { value: 0 }, bad: { value: 0 } };
    const m = new T.Mesh(new T.PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 color; uniform float t, r, glow, bad; varying vec2 p;
        float band(float x, float a, float b) { float w = fwidth(x); return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }
        void main() {
          float q = length(p), d = q * r, e = r - d, turn = atan(p.y, p.x) / 6.28318, n = floor(r * 6.28318 / .6);
          float inside = 1. - smoothstep(-.01, .01, -e), dash = smoothstep(.0, .06, .3 - abs(fract(turn * n + t * .7) - .5));
          float rim = band(e, 0., .11), ticks = band(e, .23, .33) * dash, foot = band(d, .82, .9) * (.75 + .25 * sin(t * 5.));
          float run = fract(t * .42), wave = smoothstep(.22, 0., abs(q - run)) * step(q, run) * (1. - run) * .4;
          float cross_ = bad * smoothstep(.1, .2, abs(fract((p.x + p.y) * r * .9 + t * .25) - .5)) * .14;
          float fill = (.07 + .3 * pow(q, 4.) + wave + cross_ + bad * .1) * inside, light = max(rim, max(ticks * .85, foot * .8));
          float ink = max(band(e, -.06, .17), band(d, .77, .95)) * .5;
          if (glow > .5) { gl_FragColor = vec4(color * (light * .5 + wave * inside * .35), 1.); return; }
          float a = max(light, max(ink, fill)); if (a < .004) discard;
          gl_FragColor = vec4(mix(mix(color, vec3(.05, .1, .04), step(fill, ink) * (1. - light)), mix(color, vec3(1.), .55), light), a);
        }` }));
    m.position.y = .06; m.visible = false; m.layers.enable(LAYER); m.userData.u = u; return m;
  }
  window.Glow = { LAYER, bloom, range };
})();
