/* What things are made of: brick, stone, wood, plaster, felt, metal, leaves, grass... The pictures are photographs, baked by tools/surfaces.py.
   dress(material): lets a material read a corner's `stuff` (which of these it is made of) and adds the pattern, a little relief, and shine. */
(function () {
  'use strict';
  const T = window.THREE, Z = 512, NAMES = ['plain', 'brick', 'stone', 'plank', 'log', 'plaster', 'thatch', 'metal', 'concrete', 'cloth', 'rock', 'grass', 'dirt', 'leaf', 'cobble', 'glass', 'glow', 'steel', 'bark'], K = {}; NAMES.forEach((n, i) => { K[n] = i; });
  const WIDE = [1.6, 1.25, 2.5, 1.25, 1.25, 2.5, 1.25, 1.25, 2.5, .8, 3, 2.6, 2.6, 1.5, 1.6, 2.5, 2, 1, 1.3];      // how many metres one picture covers
  const SEED = 2147483647 / 3 | 0, noise = (x, y, n, s, ny = n) => {
    x *= n; y *= ny; const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), x0 = Math.imul((a % n + n) % n, 374761393), x1 = Math.imul(((a + 1) % n + n) % n, 374761393), y0 = Math.imul((b % ny + ny) % ny, 668265263), y1 = Math.imul(((b + 1) % ny + ny) % ny, 668265263), k = Math.imul(s + 7, SEED);
    let h = x0 ^ y0 ^ k; h = Math.imul(h ^ (h >>> 13), 1274126177); const A = (h ^ (h >>> 16)) >>> 0; h = x1 ^ y0 ^ k; h = Math.imul(h ^ (h >>> 13), 1274126177); const B = (h ^ (h >>> 16)) >>> 0; h = x0 ^ y1 ^ k; h = Math.imul(h ^ (h >>> 13), 1274126177); const C = (h ^ (h >>> 16)) >>> 0; h = x1 ^ y1 ^ k; h = Math.imul(h ^ (h >>> 13), 1274126177); const D = (h ^ (h >>> 16)) >>> 0;
    return ((A * (1 - p) + B * p) * (1 - q) + (C * (1 - p) + D * p) * q) / 4294967296;
  };
  const fbm = (x, y, n, s, k = 4) => { let v = 0, a = .5; for (let i = 0; i < k; i++) { v += noise(x, y, n << i, s + i) * a; a /= 2; } return v / (1 - a * 2 + 1e-9) * (1 - a * 2); }, sm = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  /* the pictures come from assets/surfaces.js, baked from photographs: sqrt(how much a dot differs from the average / 4), and its height. ready: when they can be seen */
  let atlas = null, done; const ready = new Promise(r => { done = r; });
  function pictures() {
    if (atlas) return atlas; const B = window.SURFACES, L = B.names.length, n = Z * Z * L * 4, d = new Uint8Array(n).fill(128); atlas = new T.DataArrayTexture(d, Z, Z, L); atlas.wrapS = atlas.wrapT = T.RepeatWrapping; atlas.minFilter = T.LinearMipmapLinearFilter; atlas.magFilter = T.LinearFilter; atlas.generateMipmaps = true; atlas.anisotropy = 4; atlas.needsUpdate = true;
    const read = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = Z; c.height = Z * L; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); ok(x.getImageData(0, 0, Z, Z * L).data); }; i.onerror = no; i.src = src; });
    Promise.all([read(B.colour), read(B.height)]).then(([c, h]) => { for (let i = 0; i < n; i += 4) { d[i] = c[i]; d[i + 1] = c[i + 1]; d[i + 2] = c[i + 2]; d[i + 3] = h[i]; } atlas.needsUpdate = true; window.SURFACES = { names: B.names }; }).catch(e => console.warn('no pictures of surfaces', e)).then(() => { window.Surface.seen = true; done(); }); return atlas;
  }
  const V0 = '#include <common>\nattribute float stuff; varying float vStuff; varying vec3 vAt; varying vec3 vUp; varying float vSize;', V1 = '#include <begin_vertex>\nvStuff = stuff; vAt = position; vUp = normal; vSize = 1.;\n#ifdef USE_INSTANCING\n vSize = length(instanceMatrix[0].xyz);\n#endif';
  const F0 = `#include <common>
    uniform highp sampler2DArray stuffs; uniform float wides[${NAMES.length}]; uniform float relief, wet, gloom; varying float vStuff; varying vec3 vAt; varying vec3 vUp; varying float vSize; float shine, gloss; vec2 uvS, dxS, dyS; float layS, farS, lodS;
    vec3 bumpIt(vec3 p, vec3 n, vec2 dh, float face){ vec3 sx = dFdx(p), sy = dFdy(p); vec3 a = cross(sy, n), b = cross(n, sx); float det = dot(sx, a) * face; vec3 g = sign(det) * (dh.x * a + dh.y * b); vec3 o = abs(det) * n - g; float l = dot(o, o); return l > 1e-24 ? o * inversesqrt(l) : n; }`;
  const F1 = `#include <color_fragment>
    { int k = int(vStuff + .5); layS = float(k); float w = 1. / wides[k]; vec3 q = vAt * w, n = abs(vUp); vec3 qx = dFdx(q), qy = dFdy(q); if (n.y > n.x && n.y > n.z) { uvS = q.xz; dxS = qx.xz; dyS = qy.xz; } else if (n.x > n.z) { uvS = q.zy; dxS = qx.zy; dyS = qy.zy; } else { uvS = q.xy; dxS = qx.xy; dyS = qy.xy; }
      vec4 pic = textureGrad(stuffs, vec3(uvS, layS), dxS, dyS); vec2 t = vec2(dot(pic.rgb, vec3(.3, .55, .15)), pic.a); diffuseColor.rgb *= pic.rgb * pic.rgb * 4. * (k == 0 || k > 14 && k < 18 ? 1. : .8 + .35 * t.g); farS = clamp(1. - length(vViewPosition) / 55., 0., 1.); shine = k == 7 || k == 17 ? .5 : k == 15 ? 1. : 0.; lodS = log2(max(1., 512. * sqrt(max(length(dxS) * length(dyS), 1e-9)))); vec2 big = textureLod(stuffs, vec3(uvS * .17 + .37, 0.), max(0., lodS - 2.5)).ra; gloss = k == 7 || k == 17 ? .55 : k == 10 || k == 2 || k == 14 ? .1 : k == 3 || k == 4 ? .09 : .04; if (k != 15 && k != 16) diffuseColor.rgb *= .86 + big.g * 1.1;
      if (k == 1 || k == 2 || k == 5 || k == 8) { float low = smoothstep(.75, 0., vAt.y + (t.r - .5) * .9) * step(-.2, vAt.y); diffuseColor.rgb *= mix(vec3(1.), vec3(.66, .62, .52), low * .8); }
      if (k == 10) { float up = smoothstep(.5, .86, normalize(vUp).y + (t.g - .5) * .55 + (big.g - .12) * 1.4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .135, .04) * (.5 + t.r), up * .72 * smoothstep(.95, 1., vSize)); } if (k == 13) diffuseColor.rgb *= .8 + .35 * clamp(vUp.y + .3, 0., 1.);
      if (wet > 0. && k < 15) { float soak = wet * (k == 7 ? .35 : .55 + .45 * smoothstep(.3, .7, big.g * 3. + t.g * .3)); diffuseColor.rgb *= 1. - soak * (k == 7 ? .16 : .36); gloss += soak * .2; } }`;
  const F2 = `#include <normal_fragment_maps>
    if (farS > 0. && layS < 14.5) { float h = textureLod(stuffs, vec3(uvS, layS), lodS).a, hx = textureLod(stuffs, vec3(uvS + dxS, layS), lodS).a, hy = textureLod(stuffs, vec3(uvS + dyS, layS), lodS).a; normal = bumpIt(-vViewPosition, normal, vec2(hx - h, hy - h) * relief * farS, faceDirection); }`;
  const F3 = `{ vec3 v = normalize(vViewPosition);
#if NUM_DIR_LIGHTS > 0
 vec3 L = directionalLights[0].direction; float lit = clamp(dot(reflectedLight.directDiffuse, vec3(1.)) / max(.02, dot(diffuseColor.rgb, vec3(1.))), 0., 1.), s = pow(max(0., dot(normal, normalize(v + L))), gloss > .3 ? 48. : 18.); outgoingLight += directionalLights[0].color * s * lit * gloss * (gloss > .3 ? diffuseColor.rgb * 1.6 + .12 : vec3(1.)) * .5;
#endif
 float rim = pow(1. - clamp(dot(v, normal), 0., 1.), 4.); outgoingLight += mix(vec3(.5, .68, .95) * .07, vec3(.6, .67, .74) * (.07 + wet * .2), min(1., wet * 2.)) * rim; }
    if (shine > 0.) { vec3 v = normalize(vViewPosition), r = reflect(-v, normal); float up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz == vec3(0.) ? 0. : dot(r, (viewMatrix * vec4(0., 1., 0., 0.)).xyz); vec3 sky = mix(vec3(.16, .17, .15), vec3(.62, .8, 1.), smoothstep(-.15, .5, up)); float f = pow(1. - clamp(dot(v, normal), 0., 1.), 3.); outgoingLight = mix(outgoingLight, sky, shine > .9 ? .32 + f * .5 : .05 + f * .22); }
    if (layS > 15.5 && layS < 16.5) { outgoingLight = diffuseColor.rgb * (1.25 + gloom * 1.1);\n#ifndef TONE_MAPPING\n outgoingLight *= 1.9;\n#endif\n }
    #include <opaque_fragment>`;
  function dress(m, more) {
    m.onBeforeCompile = s => { s.uniforms.stuffs = { value: pictures() }; s.uniforms.wides = { value: WIDE }; s.uniforms.relief = { value: .035 }; s.uniforms.wet = window.Air.wet; s.uniforms.gloom = window.Air.gloom; s.vertexShader = s.vertexShader.replace('#include <common>', V0).replace('#include <begin_vertex>', V1); s.fragmentShader = s.fragmentShader.replace('#include <common>', F0).replace('#include <color_fragment>', F1).replace('#include <normal_fragment_maps>', F2).replace('#include <opaque_fragment>', F3); if (more) more(s); }; m.customProgramCacheKey = () => 'stuff' + (more ? more.toString().length : ''); return m;
  }
  window.Surface = { K, dress, noise, fbm, pictures, ready, WIDE };
})();
