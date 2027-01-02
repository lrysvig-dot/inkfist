/* Small pictures of troops, buildings and machines, taken of the real 3D models: get() gives a picture's address, or '' until it has been taken (one each frame). */
(function () {
  'use strict';
  const T = window.THREE, M = window.Models, SIZE = 112, hex = c => '#' + c.toString(16).padStart(6, '0');
  window.Portraits = function (gl) {
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, .05, 200), mat = window.Surface.dress(new T.MeshLambertMaterial({ vertexColors: true })), A = window.Actors(scene), done = new Map(), todo = new Map(), pic = document.createElement('canvas'), x = pic.getContext('2d'), m4 = new T.Matrix4(); pic.width = pic.height = SIZE; A.outline = A.shadows = false;
    scene.add(new T.HemisphereLight(0xe8f1ff, 0x8a7f68, 2)); const sun = new T.DirectionalLight(0xfff0d8, 3); sun.position.set(-2, 3, 3); scene.add(sun); scene.background = new T.Color(0x9fb6c8);
    const KIND = { usa: 'eagle', england: 'lion', japan: 'dragon', mongolia: 'wolf' };
    function look(tx, ty, tz, r, yaw, up) { const d = r / Math.sin(10 * Math.PI / 180); cam.position.set(tx + Math.sin(yaw) * Math.cos(up) * d, ty + Math.sin(up) * d, tz + Math.cos(yaw) * Math.cos(up) * d); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); }
    function take(q) {
      const [what, nation, k, age, color, P, lv] = q, group = new T.Group(), c = color; scene.add(group); A.begin(null, cam.position); let a = null, model = null;
      if (what === 'troop' && k !== 'beast' && !window.Cast.isMachine(nation, k, age)) { const s = window.Actors.shape(nation, k, age, hex(c), 0); if (s) { a = A.make(s, .3); a.step(.1, 0, s.mount ? undefined : a.set.ready); a.draw(m4.identity(), { lod: 0 }); const t = s.P.tall || 1; if (s.mount) look(0, 1.95, .35, 1.12, .75, .08); else look(0, 1.72 * t, .04, .5 * t, .42, .03); } }
      else if (what === 'troop' && k === 'beast') { const b = KIND[nation]; a = A.make(window.Actors.beast(b, { team: hex(c) }), .3); a.step(.1, 0); a.draw(m4.identity(), { lod: 0 }); look(0, b === 'eagle' || b === 'dragon' ? 1 : .8, .5, b === 'dragon' ? 1.3 : .9, .75, .12); }
      else model = what === 'troop' ? M.machine(nation, k, age, c) : what === 'spot' ? M.spot(k, nation, age, c, lv || 0) : M.piece(nation, k, P, age, c, lv || 0);
      if (model) { const L = []; for (const p of model.parts) { if (!p.g) { L.push(null); continue; } const o = new T.Mesh(p.g, mat); o.position.set(...p.at); o.rotation.set(p.rx || 0, p.ry || 0, 0); if (p.g.leaves) o.add(new T.Mesh(p.g.leaves, window.Leaves.leafy())); (p.on !== undefined ? L[p.on] : group).add(o); L.push(o); } const b = new T.Box3().setFromObject(group), m = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()), r = Math.max(s.x * .62, s.y * .62, s.z * .56, .5); look(m.x, m.y, m.z, r, what === 'piece' && /wall|steel|fort/.test(k) ? 1.1 : .7, .32); }
      A.end(); const pr = gl.getPixelRatio(), h = gl.domElement.height, side = Math.min(SIZE, h); gl.setViewport(0, 0, side / pr, side / pr); gl.setScissor(0, 0, side / pr, side / pr); gl.setScissorTest(true); gl.render(scene, cam); gl.setScissorTest(false); gl.setViewport(0, 0, gl.domElement.width / pr, h / pr);
      x.drawImage(gl.domElement, 0, h - side, side, side, 0, 0, SIZE, SIZE); scene.remove(group); if (a) a.free(); if (model) for (const p of model.parts) if (p.g) { p.g.dispose(); if (p.g.leaves) p.g.leaves.dispose(); } return new Promise(ok => pic.toBlob(b => ok(b ? URL.createObjectURL(b) : ''), 'image/jpeg', .88));
    }
    return {
      n: 0, get(what, nation, k, age, color, P, lv = 0) { const key = [what, nation, k, age, color, lv].join(), got = done.get(key); if (got !== undefined) return got; if (!todo.has(key)) todo.set(key, [what, nation, k, age, color, P, lv]); return ''; },
      work() { if (!window.Surface.seen) return false; for (const [key, q] of todo) { todo.delete(key); done.set(key, ''); this.n++; try { window.Air.indoors(() => take(q)).then(u => done.set(key, u)); } catch (e) { console.error(e); } if (done.size > 500) { const k = done.keys().next().value, u = done.get(k); done.delete(k); if (u) setTimeout(() => URL.revokeObjectURL(u), 2000); } return true; } return false; }
    };
  };
})();
