"""Builds assets/models.js. Needs Python with numpy, scipy, scikit-image, numba, pillow and bpy (Blender as a module), and KayKit's free packs for buildings, nature and cars:
   git clone https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0 (also KayKit-Character-Pack-Adventures-1.0 and KayKit-City-Builder-Bits-1.0) into one folder.
   python build.py <that folder>        Everything made is kept in .made/ and only made again when its tool changes."""
import glob, hashlib, math, os, pickle, re, sys
from concurrent.futures import ProcessPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); MADE = os.path.join(HERE, '.made')
import bpy, numpy as np
from pack import *
S_ = 1.2; CHIN = 1.585; code = lambda *fs: ''.join(open(os.path.join(HERE, f + '.py')).read() for f in fs)
def warp(m, f, e=1e-3):
    """moves every corner with f and turns the normals along"""
    J = np.stack([(f(m.v + d * e) - f(m.v - d * e)) / (2 * e) for d in np.eye(3)], 2); m.n = np.einsum('nji,nj->ni', np.linalg.pinv(J), m.n); m.n /= np.maximum(1e-9, np.linalg.norm(m.n, axis=1, keepdims=True)); m.v = f(m.v); return m
HS = 1.07                                                                # heads a little bigger than life, to be seen from afar
def onto_head(v, big=1.):
    """hats are made round a big round head: this fits them to a real one, and keeps the skull inside"""
    x, y, z = v.T; r = np.hypot(x, z / .93); k = np.where(r > .57, (.57 + (r - .57) * .62) / np.maximum(r, 1e-6), 1); x, z = x * k, z * k; p = np.stack([x * .1490 * big, .1560 + np.where(y > .5, (y - .5) * .192, (y - .5) * .25), z * .2020 * (1 + (big - 1) * 1.5) - .0110], 1)
    c = np.array([0, .158, -.011]); q = (p - c) / [.0825, .0850, .1030]; d = np.linalg.norm(q, axis=1); u = np.where((p[:, 1] > .150) & (d > .3), (.93 + np.maximum(d - .93, 0) + np.exp(np.minimum(d - 1, 0) * 9) * .07 + .03 * np.minimum(d, 1) - .03) / np.maximum(d, 1e-6), 1); g = np.clip((p[:, 1] - .150) / .02, 0, 1); p = c + (p - c) * (1 + (u - 1) * g)[:, None]; return (p * HS + [0, CHIN, 0]) * S_
def made(V, n, F, C, s, off=(0, CHIN, 0), k=HS): m = Mesh(); m.v = (np.asarray(V) * k + off) * S_; m.n = np.asarray(n, float); m.f = np.asarray(F); m.c = np.asarray(C, float); m.s = np.array([SI[t if t else ''] for t in s]); return m
# ---------- the jobs: each makes a few named meshes ----------
_h = None
def face():
    global _h
    if _h is None: import heads; _h = heads.head()
    return _h
def job(j):
    k, a = j; import bodies as B, motion; HB = B.BI['head']
    if k == 'head':
        import heads; V, N, F, g = face().skin((-.1, -.1, -.13), (.1, .25, .135), .002, 2900, heads.keep); C, s = heads.paint(V, N, g); m = made(V, N, F, C, s); w = B.follow(m.v / S_, sleeve=False, legs=False); up = m.v[:, 1] / S_ > 1.61; w[up] = 0; w[up, HB] = 1; import wardrobe; out = [('head', wardrobe.weights(m, w), 1)]
        e = Mesh(); [e.join(made(*heads.eyeball(q)).rigid(HB)) for q in (1, -1)]; return out + [('eyes', e, 1)]
    if k in ('hair', 'beard', 'brow'):
        import heads; r = heads.STYLES[a](face()) if k == 'hair' else heads.BEARDS[a](face()) if k == 'beard' else heads.brows(face(), a); return [(f'{k}_{a}', made(*r).rigid(HB), 1)]
    if k == 'hands':
        from sculpt import Clay; import wardrobe; c = Clay(); c.both(B.hand); V, N, F, g = c.skin((-.7, .7, -.12), (.7, 1.15, .12), .004, 1000); m = made(V, N, F, np.full((len(V), 3), 170.), ['glove'] * len(V), (0, 0, 0), 1); import kit; kit.shade(m, .55, .06); return [('hands', wardrobe.weights(m, B.follow(V)), 1)]
    if k == 'top':
        import wardrobe as W; t, *ov = a.split('+'); c, w, fl = W.make_top(t); n0 = len(w.out); base = list(w.out); out = [('t_' + t, W.finish(w, fl), 1)]
        for o in ov: w.out = list(base); W.OVER[o][2](w); out.append((f'o_{t}_{o}', W.finish(w, fl, n0), 1))
        return out
    if k == 'legs': import wardrobe as W; return [('l_' + a, W.make_legs(a), 1)]
    import gear; from kit import Kit; e = Kit()
    if k == 'hat': gear.HATS[a](e); return [('hat_' + a, warp(e.done(ao=.45), lambda v: onto_head(v, 1.13 if a in ('greathelm', 'kinghelm', 'oni', 'skullmask', 'mempo') else 1.09 if a == 'ninja' else 1.)).rigid(HB), 1)]
    if k == 'gear': b, f = gear.GEAR[a]; f(e); m = e.done(ao=.45); m.v = (m.v - [0, CHIN, 0]) * HS + [0, CHIN, 0] if a == 'shades' else m.v; m.v *= S_; return [('on_' + a, m.rigid(B.BI[b]), 1)]
    if k == 'cloth':
        gear.CLOTH[a](e); m = e.done(ao=.3); y = m.v[:, 1]; I = motion.I; m.b = np.tile([I['chest'], I['cape1'], I['cape2'], I['cape3']], (len(y), 1)); u = np.interp(y, [.60, .95, 1.28, 1.52], [3, 2, 1, 0]); m.w = np.maximum(0, 1 - np.abs(u[:, None] - np.arange(4)[None])); m.v *= S_; return [('cl_' + a, m, 1)]
    if k == 'hand':
        gear.HAND[a](e); more = {}; gun = a in ('musket', 'rifle', 'carbine', 'smg', 'sniper', 'longrifle', 'pistol', 'rocketgun', 'blackrifle'); bow = a in BOWS; sh = a in ('heater', 'roundshield', 'lionshield'); lead = a in ('excalibur', 'soulkatana', 'khanblade')
        z = (.60, .68, .90) if gun else (.62, .92, .60) if bow else (.66,) * 3 if sh else (.60, .78, .60) if lead or a in ('sabre', 'katana') else (.58, .92, .58) if a in ('spear', 'yari', 'halberd', 'naginata', 'glaive', 'lance', 'staff', 'rammer') else (.55, .55, .84) if a == 'arrow' else (.68,) * 3; z = np.array(z); m = warp(e.done(ao=.4), lambda v: v * z); out = []
        if bow:                                                            # the string: its ends sit on the bow, the middle follows the hand that pulls it
            A, D = np.array(e.ends[0]) * z, np.array(e.ends[1]) * z; mid = np.array([0, 0, -.18]); ring = [np.array([math.cos(i * 2.094), 0, math.sin(i * 2.094)]) * .006 for i in range(3)]; q = Mesh(); q.v = np.array([p + r for p in (A, mid, D) for r in ring]); q.n = np.array([r / .006 for _ in range(3) for r in ring]); q.c = np.full((9, 3), 235.); q.s = np.zeros(9, int); q.f = np.array([[s * 3 + i, s * 3 + 3 + i, s * 3 + (i + 1) % 3] for s in (0, 1) for i in range(3)] + [[s * 3 + (i + 1) % 3, s * 3 + 3 + i, s * 3 + 3 + (i + 1) % 3] for s in (0, 1) for i in range(3)])
            SL, ST = motion.I['handslot.l'], motion.I['string']; q.rigid(SL); q.b[3:6, 0] = ST; q.moved(np.linalg.inv(motion.bind()[SL].reshape(4, 4).T)); out.append(('string_' + a, q, 1))
        return out + [('in_' + a, m, 0)]
    if k == 'ksword':
        from glb import G; raise SystemExit
    raise KeyError(k)
BOWS = ('shortbow', 'longbow', 'recurve', 'yumi')
NEED = {'head': 'heads sculpt bodies motion', 'hair': 'heads sculpt', 'beard': 'heads sculpt', 'brow': 'heads sculpt', 'hands': 'bodies sculpt', 'top': 'wardrobe bodies sculpt kit', 'legs': 'wardrobe bodies sculpt kit', 'hat': 'gear kit', 'gear': 'gear kit', 'cloth': 'gear kit', 'hand': 'gear kit motion'}
def part_of(mod, name):
    """the part of a tool's text that makes one named thing, so that changing one hat does not remake them all"""
    t = open(os.path.join(HERE, mod + '.py')).read(); q = re.split(r'\n(?=@|# ------)', t); own = [p for p in q if re.search(r'def ' + re.escape(name) + r'\(', p)]; plain = [p for p in q if not p.startswith('@')]; return ''.join(plain + own)
t_ = open(__file__).read().split('HS =')[1].split('# ------')[0]
def stamp(j): k, a = j; mods = NEED[k].split(); first = ''.join(part_of(mods[0], n) for n in str(a).split('+')) if k in ('top', 'legs', 'hat', 'gear', 'cloth', 'hand', 'hair', 'beard') else code(mods[0]); return hashlib.sha1((repr(j) + str(HS) + (t_ if k in ('hat', 'head', 'hair', 'beard', 'brow') else '') + first + code(*mods[1:]) + open(__file__).read().split('# ---------- the jobs')[1].split('NEED =')[0]).encode()).hexdigest()
def run(j):
    f = os.path.join(MADE, stamp(j) + '.pkl')
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    r = job(j); pickle.dump(r, open(f, 'wb')); print('made', *j, [(n, len(m.f)) for n, m, _ in r], flush=True); return r
if __name__ == '__main__':
    os.makedirs(MADE, exist_ok=True); import gear, heads, wardrobe
    js = open(os.path.join(HERE, '..', 'js', 'people.js')).read(); tops = {}
    for t in re.findall(r"'((?:" + '|'.join(wardrobe.TOPS) + r")(?:\+[a-z]+)*)'", js): a, *o = t.split('+'); [tops.setdefault(a, []).append(x) for x in o if x not in tops.setdefault(a, [])]; tops.setdefault(a, [])
    for a, o in tops.items(): assert all(x in wardrobe.OVER for x in o), (a, o)
    jobs = [('head', 0), ('hands', 0)] + [('hair', a) for a in heads.STYLES] + [('beard', a) for a in heads.BEARDS] + [('brow', 1), ('brow', 1.35)] + [('top', '+'.join([a] + sorted(o))) for a, o in tops.items()] + [('legs', a) for a in wardrobe.LEGS] + [('hat', a) for a in gear.HATS if a not in ('moustache', 'goatee', 'shades', 'scarf')] + [('gear', a) for a in gear.GEAR] + [('cloth', a) for a in gear.CLOTH] + [('hand', a) for a in gear.HAND]; jobs.sort(key=lambda j: -(j[0] == 'top') * 2 - (j[0] in ('head', 'hair', 'beard', 'legs')))
    with ProcessPoolExecutor(4) as ex: res = list(ex.map(run, jobs))
    keep = {stamp(j) + '.pkl' for j in jobs}; [os.remove(f) for f in glob.glob(MADE + '/*.pkl') if os.path.basename(f) not in keep]
    import motion, moves; pk = Pack(); pk.skel('human', motion.BONES, motion.PAR, motion.t0, motion.q0, motion.bind()); moves.make(pk)
    for r in res:
        for n, m, skin in r: pk.mesh(n, m, skin=bool(skin))
    import animals, kit, props; props.make(pk, sys.argv[1], kit.shade); animals.make(pk); pk.save(os.path.join(HERE, '..', 'assets', 'models.js'))
