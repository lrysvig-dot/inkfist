/* The Beetle, the boss bug: a big rhino beetle, sculpted with the tools from frog.js and ant.js. His looks come after the ants' in
   AntArt.LOOKS and show how badly his shell is hurt: whole, cracked, broken, and hanging off with the horn snapped. */
(function () {
  'use strict';
  const T = window.THREE, { egg, limb, blend, skin, slice, put } = window.FrogArt.tools, { wear, stick, mark, line, stand, once, small, ball, dot8, cone } = window.AntArt.tools, V = (x, y, z) => new T.Vector3(x, y, z), up = V(0, 1, 0);
  const FIRST = AntArt.LOOKS.length, STAGES = 4, NAVY = 0x3d5fb0, DEEP = 0x1b2c63, HOT = 0xff8a1f, FLESH = 0xc86a9a, LEG = 0x141d40;
  for (const name of ['Beetle', 'Cracked beetle', 'Broken beetle', 'Beaten beetle']) AntArt.LOOKS.push({ name, from: 0, size: 1.72, shell: NAVY, trim: HOT });
  const look = (hp, full) => FIRST + Math.min(STAGES - 1, Math.floor((1 - hp / full) * STAGES));

  const soft = egg(0, .56, -.5, .68, .5, .86), shell = (x, y, z) => soft(x, y, z) - .1, collar = egg(0, .52, .4, .66, .46, .4), skull = blend(.1, egg(0, .5, .84, .5, .4, .34), egg(0, .36, 1.02, .36, .22, .22));
  const ROOM = [[-.8, 0, -1.48], [.8, 1.18, .5]];
  // where the shell is gone: [x, z, how wide], more of them at every stage
  const HOLES = [[], [], [[.42, -.78, .27], [-.5, -.18, .2]], [[.42, -.7, .46], [.3, -.2, .3], [-.5, -.2, .25], [-.3, -1.1, .3]]];
  const CRACKS = [[[.12, .1], [.3, -.08], [.2, -.26], [.42, -.44]], [[-.62, -.5], [-.4, -.62], [-.46, -.82], [-.2, -.95]], [[-.1, .1], [-.24, -.12], [-.12, -.3], [-.34, -.44]], [[.2, -.95], [.34, -1.05], [.26, -1.2]]];
  const indexed = g => { if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return g; };
  const cases = n => once('beetle' + n, () => {
    const gone = (x, y, z) => HOLES[n].reduce((m, [a, b, r]) => { const q = Math.atan2(z - b, x - a); return Math.max(m, r * (1 + .2 * Math.sin(q * 5 + a * 9)) - Math.hypot(x - a, z - b)); }, -1);
    const [on, , rim] = slice(skin(shell, ROOM[0], ROOM[1], .125), (x, y, z) => Math.max(.34 - y, gone(x, y, z)), .16);
    // two hot bands with a jagged edge
    const jag = x => Math.abs(((x * 3.2) % 1 + 1) % 1 - .5) * .16, [band, rest] = on.attributes.position.count ? slice(indexed(on), (x, y, z) => Math.min(Math.abs(z + .2 + jag(x)), Math.abs(z + .86 + jag(x))) - .105) : [on, on]; return [band, rest, rim];
  });

  function build(stage, frame) {
    const g = new T.Group(), step = frame / AntArt.FRAMES * Math.PI * 2, beaten = stage === 3;
    for (const e of [-1, 1]) for (const i of [0, 1, 2]) {
      const a = step + ((i + (e > 0 ? 1 : 0)) % 2) * Math.PI, lift = Math.max(0, Math.sin(a)) * .15, swing = Math.cos(a) * .13, z = [.5, -.15, -.75][i], out = [.34, .02, -.34][i];
      const knee = [e * .8, .4 + lift, z + out * .6 + swing * .5], foot = [e * .94, .06 + lift, z + out * 1.15 + swing];
      stick(g, [e * .4, .34, z], knee, .1, LEG); stick(g, knee, foot, .08, LEG); put(g, dot8, HOT, { p: knee, s: [.12, .12, .12], edge: LEG }); put(g, dot8, LEG, { p: foot, s: [.12, .08, .15] });
    }
    // the soft body, and the wing cases over it with their thickness showing at every break
    put(g, once('beetlesoft', () => skin(soft, ROOM[0], ROOM[1], .14)), stage > 1 ? FLESH : DEEP);
    if (stage > 1) for (const z of [-.95, -.62, -.3]) line(g, (x, y, z) => soft(x, y, z) - .005, [[-.55, .7, z], [0, 1.1, z], [.55, .7, z]], .022, 0x8f3d6c);
    const [band, rest, rim] = cases(stage); put(g, rest, NAVY); put(g, band, HOT); put(g, rim, DEEP, { flat: true });
    line(g, (x, y, z) => shell(x, y, z) - .006, (beaten ? [-1.24, -1.12, -1] : [-1.3, -.9, -.45, 0]).map(z => [0, 1.1, z]), .028, DEEP);
    const cracks = [0, 2, 3, 4][stage]; for (const c of CRACKS.slice(0, cracks)) if (!HOLES[stage].some(([a, b, r]) => c.some(q => Math.hypot(q[0] - a, q[1] - b) < r + .03))) line(g, (x, y, z) => shell(x, y, z) - .012, c.map(q => [q[0], 1, q[1]]), .03, 0x0b1230);
    if (stage < 2) mark(g, shell, [-.26, 1.6, -.52], [0, -1, 0], .06, .15, 0xa9c4ff);
    put(g, once('beetlecollar', () => skin(collar, [-.7, .02, -.02], [.7, 1.02, .84], .135)), NAVY); line(g, (x, y, z) => collar(x, y, z) - .01, [[-.62, .5, .32], [-.4, .85, .26], [0, 1, .24], [.4, .85, .26], [.62, .5, .32]], .05, HOT);
    // head: the ants' cross eyes, a horn that bends forwards, heavy jaws
    const from = g.children.length; put(g, once('beetleskull', () => skin(skull, [-.54, .08, .46], [.54, .94, 1.28], .125)), NAVY);
    const horn = once('beetlehorn' + beaten, () => beaten ? slice(skin(limb([0, .7, .66], [0, 1.24, .62], .19, .15), [-.24, .5, .4], [.24, 1.4, .9], .09), (x, y, z) => y - 1.16 - Math.sin(x * 22) * .05, .3)[0]
      : skin(blend(.07, limb([0, .7, .66], [0, 1.3, .6], .19, .15), limb([0, 1.3, .6], [0, 1.72, .84], .15, .05)), [-.24, .5, .4], [.24, 1.82, .96], .09)); put(g, horn, HOT);
    if (beaten) put(g, dot8, 0xffe0b0, { p: [0, 1.14, .62], s: [.14, .04, .14], flat: true });
    for (const e of [-1, 1]) {
      const p = V(e * .27, .74, 1), gaze = V(-e * .06, .64, .76).normalize(); put(g, ball, 0xffffff, { p: p.toArray(), s: [.25, .255, .25], edge: DEEP });
      const dot = (r, x, y, k, col) => { const m = put(g, small, col, { s: [r, .025, r * 1.25], flat: true }); m.position.copy(p).addScaledVector(gaze, k); m.position.x += x; m.position.y += y; m.quaternion.setFromUnitVectors(up, gaze); };
      dot(.13, -e * .045, -.02, .226, HOT); dot(.075, -e * .045, -.02, .245, 0x120a08); dot(.035, -e * .045 - .035, .035, .262, 0xffffff);
      const lid = put(g, once('lid', () => new T.SphereGeometry(.276, 14, 4, 0, Math.PI * 2, 0, 1.12)), DEEP, { p: p.toArray(), s: [1.05, 1.05, 1.05] }); lid.rotation.set(beaten && e > 0 ? -.35 : -.75, 0, e * .5);
      const bite = Math.sin(step) * .06, a = [e * .24, .3, 1.14], b = [e * (.36 + bite), .26, 1.38], c = [e * (.1 + bite), .24, 1.52]; stick(g, a, b, .095, HOT); stick(g, b, c, .07, HOT); put(g, dot8, HOT, { p: b, s: [.1, .1, .1] });
    }
    const head = new T.Group(), hang = new T.Group(); for (const o of g.children.slice(from)) head.add(o); hang.position.set(0, .5 + Math.sin(step * 2) * .02, .5); head.position.set(0, -.5, -.5); hang.rotation.set(Math.sin(step * 2) * .05, Math.sin(step) * .08, 0); hang.add(head); g.add(hang);
    g.userData.edge = .058; return g;
  }
  const ants = AntArt.build; AntArt.build = (n, frame) => n >= FIRST ? build(n - FIRST, frame) : ants(n, frame);
  window.BeetleArt = { FIRST, STAGES, look };
})();
