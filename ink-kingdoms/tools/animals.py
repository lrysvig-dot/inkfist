"""Animals: each one is modelled from soft shapes melted together, gets a skeleton, and learns to stand, walk, run, strike and fall.
   Feet follow the ground: a clip's `go` is how far the animal travels in one round, and the game plays it just that fast."""
from kit import *
from turns import q2m, m2q, between, unit, rx, ry, rz, key
from turns import qmul
from sculpt import Clay
import random
def mixb(V, seg, power=5, side=None, allow=None):
    """weights: every corner follows the bones it is closest to"""
    D = np.zeros((len(V), len(seg)))
    for j, (a, b) in enumerate(seg): a, b = np.array(a), np.array(b); d = b - a; t = np.clip(((V - a) @ d) / max(1e-9, d @ d), 0, 1); D[:, j] = np.linalg.norm(V - (a + t[:, None] * d), axis=1) + .02
    if allow is not None: D = np.where(allow, D, 99)
    W = D ** -power; o = np.argsort(-W, axis=1)[:, :3]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); return np.hstack([o, np.zeros((len(V), 1), int)]), np.hstack([w, np.zeros((len(V), 1))])
class Beast:
    """bones: [(name, parent, place, end)] in the animal's own directions"""
    def __init__(s, name, bones): s.name = name; s.names = [b[0] for b in bones]; s.i = {n: k for k, n in enumerate(s.names)}; s.par = [-1 if b[1] is None else s.i[b[1]] for b in bones]; s.at = np.array([b[2] for b in bones], float); s.end = np.array([b[3] for b in bones], float); s.t = np.array([s.at[k] - (s.at[p] if p >= 0 else 0) for k, p in enumerate(s.par)])
    def skel(s, pk):
        n = len(s.names); inv = np.zeros((n, 16))
        for k in range(n): M = np.eye(4); M[:3, 3] = -s.at[k]; inv[k] = M.T.reshape(16)
        pk.skel(s.name, s.names, s.par, s.t, np.tile([0, 0, 0, 1.], (n, 1)), inv)
    def skin(s, kit, V, F, c, paint=None, tight=None, **k):
        """the soft body"""
        kit.put(V, F, c, smooth=75, grad=.2, **k); m = kit.out[-1]; seg = list(zip(s.at, s.end)); allow = np.ones((len(m.v), len(seg)), bool)
        for j, n in enumerate(s.names):
            if n in ('root', 'jaw'): allow[:, j] = False
            if n[:2] in ('f_', 'h_'): allow[:, j] = (m.v[:, 0] * s.at[j][0] > 0) & (m.v[:, 1] < s.at[s.i[n[:3] + '_up']][1] + .12) & (np.sign(m.v[:, 2] - .0) == np.sign(s.at[j][2]))
        m.b, m.w = mixb(m.v, seg, tight or 5, allow=allow)
        if paint: paint(m)
    def frames(s, n): return np.tile([0, 0, 0, 1.], (n, len(s.names), 1)), np.repeat(s.t[None], n, 0)
    def world(s, Q, P):
        R = []; T = []
        for i, p in enumerate(s.par): r = q2m(Q[i]); a = (r, P[i]) if p < 0 else (R[p] @ r, R[p] @ P[i] + T[p]); R.append(a[0]); T.append(a[1])
        return R, T
    def turn(s, Q, n, x=0, y=0, z=0):
        if n in s.i: i = s.i[n]; Q[i] = qmul(Q[i], qmul(ry(y), qmul(rx(x), rz(z))))
    def foot(s, Q, P, leg, at, tilt=0):
        """puts a hoof somewhere. Front knees bend forwards, hind ones back"""
        u, l, f = (s.i[f'{leg}_{b}'] for b in ('up', 'lo', 'ft')); R, T = s.world(Q, P); B = R[s.par[u]]; a, b = np.linalg.norm(s.t[l]), np.linalg.norm(s.t[f]); S = T[u]; d = np.array(at, float) - S; L = np.linalg.norm(d); k = min(L, (a + b) * .9995); k = max(k, abs(a - b) + .02); d /= L; pole = np.array([0, 0, 1. if leg[0] == 'f' else -1.]); n = unit(pole - d * (pole @ d)); x = (a * a + k * k - b * b) / (2 * k); E = S + d * x + n * math.sqrt(max(0, a * a - x * x)); W = S + d * k; Ru = between(s.t[l], E - S); Rl = between(s.t[f], W - E); Q[u] = m2q(B.T @ Ru); Q[l] = m2q(Ru.T @ Rl); Q[f] = m2q(Rl.T @ q2m(rx(tilt)))
def four(b, pk, n=25, rig=None, go=None, duty=.6, lift=.22, phase=None, body=None, name='Walk', fps=24, h0=.0):
    """a gait. go: how far one round carries it, duty: how long each foot stays down, phase: when each foot lands, body(Q, P, u): the rest of it"""
    Q, P = b.frames(n); legs = ['f_l', 'f_r', 'h_l', 'h_r']
    for i in range(n):
        u = i / (n - 1); body(Q[i], P[i], u)
        for L in legs:
            f = b.at[b.i[L + '_ft']]; v = (u - phase[L]) % 1; reach = go * duty
            if v < duty: z = reach * (.5 - v / duty); y = 0; tilt = .0 if v < duty * .8 else (v / duty - .8) * 2.2
            else: w = (v - duty) / (1 - duty); e = w * w * (3 - 2 * w); z = reach * (e - .5); y = lift * math.sin(w * PI) ** .9; tilt = .9 * math.sin(w * PI) ** .8 * (1 - w * .4) + .44 * (1 - w) ** 3
            b.foot(Q[i], P[i], L, f + np.array([0, y, z]), tilt)
    pk.clip(b.name, name, fps, Q, P, go=round(go, 3))
def plant(b, Q, P, move=None):
    for L in ('f_l', 'f_r', 'h_l', 'h_r'): b.foot(Q, P, L, b.at[b.i[L + '_ft']] + (move.get(L, 0) if move else 0))
def quad(name, H, Z, X, hip, neck, head, nose, tail, chest=None):
    """H: how high the back is, Z: front and back legs, X: how far apart"""
    zf, zb = Z; kf = H * .47; fy = H * .11; B = [('root', None, (0, 0, 0), (0, .1, 0)), ('body', 'root', (0, H * .86, zb * .55), (0, H * .86, .05)), ('chest', 'body', (0, H * .86, .05), (0, H * .84, zf)), ('neck', 'chest', neck[0], neck[1]), ('head', 'neck', head, nose), ('tail1', 'body', tail[0], tail[1]), ('tail2', 'tail1', tail[1], tail[2])]
    for s, x in (('l', X), ('r', -X)): B += [(f'f_{s}_up', 'chest', (x, H * .72, zf), (x, kf, zf + .05)), (f'f_{s}_lo', f'f_{s}_up', (x, kf, zf + .05), (x, fy, zf)), (f'f_{s}_ft', f'f_{s}_lo', (x, fy, zf), (x, 0, zf + .1))]; B += [(f'h_{s}_up', 'body', (x, H * .74, zb + .06), (x, kf * 1.04, zb - .02)), (f'h_{s}_lo', f'h_{s}_up', (x, kf * 1.04, zb - .06), (x, fy, zb)), (f'h_{s}_ft', f'h_{s}_lo', (x, fy, zb), (x, 0, zb + .1))]
    return Beast(name, B)
def soft(k): return Kit() if k is None else k
def tubev(k, pts, r): k.tube('body', pts, r, seg=10)
S = math.sin; T2 = 2 * PI
# ---------- horse ----------
def horse(pk):
    b = quad('horse', 1.5, (.56, -.62), .25, .3, [(0, 1.42, .66), (0, 1.95, 1.02)], (0, 1.98, 1.04), (0, 1.66, 1.56), [(0, 1.4, -.86), (0, 1.1, -1.12), (0, .6, -1.2)]); b.skel(pk); e = Kit(); I = b.i
    c = Clay(); c.tag = 'body'; B_ = c.both
    c.egg((0, 1.175, -.06), (.335, .345, .66), .1); c.egg((0, 1.20, .40), (.275, .345, .36), .12); c.egg((0, 1.235, -.56), (.315, .325, .37), .1); c.egg((0, 1.43, .34), (.085, .115, .28), .12); B_(lambda c: c.egg((.13, 1.14, .62), (.125, .19, .13), .07))
    for p, r, q, r2 in (((0, 1.24, .50), .265, (0, 1.50, .745), .205), ((0, 1.50, .745), .205, (0, 1.76, .915), .158), ((0, 1.76, .915), .158, (0, 1.95, 1.0), .130)): c.limb((p[0] - .0, p[1], p[2]), q, r, r2, .07)
    c.egg((0, 1.985, 1.06), (.112, .135, .165), .05, turn=(.5, 0, 0)); c.limb((0, 1.935, 1.13), (0, 1.67, 1.475), .108, .070, .05); c.egg((0, 1.635, 1.52), (.076, .078, .088), .04, turn=(.5, 0, 0)); c.egg((0, 1.578, 1.475), (.050, .034, .060), .03, turn=(.7, 0, 0))
    B_(lambda c: (c.egg((.055, 1.845, 1.095), (.062, .135, .130), .045, turn=(.6, 0, 0)), c.limb((.088, 1.985, 1.145), (.082, 1.945, 1.235), .034, .022, .03), c.egg((.045, 1.655, 1.585), (.026, .034, .024), .025), c.egg((.055, 1.655, 1.605), (.011, .020, .014), .012, o=-1), c.egg((.128, 1.948, 1.178), (.030, .026, .034), .016, o=-1)))
    B_(lambda c: (c.egg((.072, 2.155, 1.005), (.040, .115, .030), .03, turn=(-.12, .3, -.14)), c.egg((.080, 2.165, 1.040), (.022, .080, .016), .012, turn=(-.12, .3, -.14), o=-1)))
    c.box((0, 1.598, 1.515), (.10, .0045, .065), .008, turn=(.72, 0, 0), o=-1)
    B_(lambda c: (c.egg((.185, 1.13, .46), (.125, .30, .205), .08, turn=(-.22, 0, 0)), c.limb((.205, 1.0, .52), (.235, .72, .60), .125, .070, .07), c.egg((.235, .695, .605), (.060, .078, .068), .04), c.limb((.238, .66, .60), (.245, .27, .565), .050, .042, .03), c.egg((.246, .245, .557), (.050, .055, .058), .03), c.limb((.246, .23, .56), (.25, .115, .605), .043, .055, .025)))
    B_(lambda c: (c.egg((.175, 1.10, -.56), (.150, .36, .27), .08, turn=(.16, 0, 0)), c.limb((.205, .95, -.56), (.235, .74, -.675), .140, .066, .07), c.egg((.236, .715, -.700), (.050, .085, .070), .04, turn=(-.35, 0, 0)), c.limb((.238, .68, -.690), (.245, .27, -.632), .052, .045, .03), c.egg((.246, .245, -.628), (.050, .055, .058), .03), c.limb((.246, .23, -.622), (.25, .115, -.575), .043, .055, .025)))
    V, N, F, T = c.skin((-.42, .07, -1.0), (.42, 2.32, 1.68), .0145, 3600)
    k = Kit(); b.skin(k, V, F, 'body'); m = k.out[-1]                     # the smooth surface straight from the clay
    y, z = m.v[:, 1], m.v[:, 2]; sock = (y < .33); nose = (z > 1.47) & (y < 1.74); m.s[sock | nose] = SI['body2']; m.c *= np.where((y > .33) & (y < .62), .80 + .20 * (y - .33) / .29, 1)[:, None]; m.c *= (1 - .10 * np.clip((1.0 - y) / .4, 0, 1) * (y > .62))[:, None]
    for L in ('f_l', 'f_r', 'h_l', 'h_r'): x, _, z = b.at[I[L + '_ft']]; k.cyl('hoof', (x, .060, z + .060), .088, .12, top=.066, seg=12, b=.008, bone=I[L + '_ft'])
    nk, hd = I['neck'], I['head']
    k.both(lambda k: (k.ball('#120d0a', (.113, 1.950, 1.180), (.046, .050, .060), sub=2, bone=hd), k.ball('#e8e4dc', (.1345, 1.962, 1.190), .010, sub=1, bone=hd), k.tube('body*.72', [(.118, 1.958, 1.145), (.130, 1.978, 1.175), (.122, 1.965, 1.212)], [.008, .012, .007], seg=5, bone=hd)))
    h = Clay(); h.tag = 'mane'; R = random.Random(4)                       # the mane falls to one side, the tail hangs in locks
    for i in range(19):
        u = i / 18; p = np.array([0, 1.475 + .625 * u, .40 + .535 * u - .10 * S(u * PI)]); L = .26 - .08 * u + R.uniform(-.03, .03); s = .125 + .035 * (1 - u); q = p + [s, -L * .35, .015]; h.path([p + [-.012, .018, 0], p + [.055, .012, .01], q, q + np.array([.030 - .02 * u, -L * .75, .05 + R.uniform(-.03, .03)])], [.032, .038, .034, .007], .022)
    h.path([(0, 2.10, 1.0), (.012, 2.10, 1.10), (.022, 2.02, 1.185), (.014, 1.90, 1.24)], [.034, .036, .030, .007], .02); h.path([(-.02, 2.10, 1.02), (-.035, 2.08, 1.11), (-.034, 1.99, 1.185), (-.028, 1.93, 1.215)], [.03, .032, .024, .006], .02)
    V, N, F, T = h.skin((-.12, 1.0, .2), (.34, 2.2, 1.32), .0105, 1100); k.put(V, F, 'mane', smooth=80, grad=.25); m = k.out[-1]; m.rigid(nk); up = m.v[:, 2] > .985; m.b[up, 0] = hd
    h = Clay(); h.tag = 'mane'
    for i in range(9): a = i / 9 * T2; x, zz = S(a) * .055, math.cos(a) * .045; h.path([(x * .4, 1.43, -.86), (x * .9, 1.36, -1.0), (x * 1.3, 1.08, -1.12 + zz), (x * 1.5, .78, -1.16 + zz * 1.3), (x * 1.1 + R.uniform(-.02, .02), .36 + R.uniform(-.06, .06), -1.10 + zz)], [.034, .042, .050, .044, .006], .03)
    V, N, F, T = h.skin((-.2, .2, -1.34), (.2, 1.54, -.76), .012, 700); k.put(V, F, 'mane', smooth=80, grad=.3); m = k.out[-1]; u = np.clip((1.16 - m.v[:, 1]) / .2, 0, 1); m.b = np.tile([I['tail1'], I['tail2'], 0, 0], (len(m.v), 1)); m.w = np.stack([1 - u, u, 0 * u, 0 * u], 1); pk.mesh('horse', k.done(ao=.45), skin=True)
    # what a horse can wear. Each is glued to the bones it lies on
    bd, ch = I['body'], I['chest']
    def wear(n, f):
        k = Kit(); f(k)
        for q in k.out:                                # made for a stouter horse: drawn in round the head and the neck
            for bn, A, B, s in ((hd, (0, 1.975, 1.05), (0, 1.645, 1.53), .70), (nk, (0, 1.30, .55), (0, 1.93, 1.0), .86)):
                w = q.b[:, 0] == bn
                if w.any(): A_ = np.array(A); d = unit(np.array(B) - A_); v = q.v[w] - A_; a = (v @ d)[:, None] * d; q.v[w] = A_ + a + (v - a) * s
            w = (q.b[:, 0] == bd) | (q.b[:, 0] == ch); q.v[w, 0] *= .84; up = w & (q.v[:, 1] > 1.14); q.v[up, 1] = 1.14 + (q.v[up, 1] - 1.14) * .93
        pk.mesh('horse_' + n, k.done(ao=.4), skin=True)
    def half(r, y0, z0, z1, w, lo=-.1, n=5, c='team', f=None): return [[(math.sin(a) * (w + .0), y0 + math.cos(a) * r, z0 + (z1 - z0) * j / n) for a in np.linspace(-PI / 2 - lo, PI / 2 + lo, 11)] for j in range(n + 1)]
    def saddle(k):
        k.grid('team', half(.46, 1.14, -.5, .32, .435, .25), .035, bone=bd); k.tube('team2', [(math.sin(a) * .455, 1.14 + math.cos(a) * .48, -.5) for a in np.linspace(-1.8, 1.8, 13)], .028, seg=5, bone=bd); k.grid('belt', [[(math.sin(a) * .3, 1.35 + math.cos(a) * .27 + .1 * (abs(j - 2) / 2) ** 2 * math.cos(a), -.34 + j * .15) for a in np.linspace(-1.5, 1.5, 7)] for j in range(5)], .06, bone=bd); k.tube('belt', [(math.sin(a) * .4, 1.13 + math.cos(a) * .42, .02) for a in np.linspace(0, T2, 19)], .035, seg=5, flat=.5, bone=bd)
        k.both(lambda k: (k.tube('belt', [(.4, 1.24, .05), (.47, .92, .07)], .02, seg=5, bone=bd), k.tube('metal', [(.47, .92, .0), (.5, .78, -.02), (.5, .76, .14), (.47, .92, .12)], .018, seg=5, bone=bd)))
    wear('saddle', saddle)
    def bridle(k): k.tube('belt', [(math.sin(a) * .185, 1.74 + math.cos(a) * .17, 1.44 + math.cos(a) * .12) for a in np.linspace(0, T2, 15)], .022, seg=5, bone=hd); k.tube('belt', [(math.sin(a) * .22, 1.98 + math.cos(a) * .22, 1.02 + math.cos(a) * .04) for a in np.linspace(0, T2, 15)], .022, seg=5, bone=hd); k.both(lambda k: (k.tube('belt', [(.2, 1.72, 1.44), (.215, 1.86, 1.22), (.21, 1.98, 1.03)], .018, seg=5, bone=hd), k.ball('gold', (.19, 1.72, 1.45), .07, sub=1, bone=hd), k.tube('belt', [(.19, 1.7, 1.42), (.3, 1.5, .9), (.17, 1.62, .32)], .016, seg=5, bone=nk)))
    wear('bridle', bridle)
    def trapper(k):                                    # a knight's long horse coat
        fold = lambda a, z: .03 * S(z * 11) * max(0, abs(a) - 1)
        for z0, z1, bone, n in ((-.98, -.02, bd, 7), (-.04, .8, ch, 6)): k.grid('team', [[((S(a) * (.46 + fold(a, z)) if abs(a) < 1.57 else math.copysign(.46 + fold(a, z) + (abs(a) - 1.57) * .08, a)), 1.14 + (math.cos(a) * .48 if abs(a) < 1.57 else -(abs(a) - 1.57) * .72), z) for a in np.linspace(-2.5, 2.5, 15)] for z in np.linspace(z0, z1, n)], .035, bone=bone); k.both(lambda k: k.tube('team2', [(.54 + fold(2.5, z), .48, z) for z in np.linspace(z0, z1, n)], .04, seg=5, bone=bone))
        k.grid('team', [[(S(a) * .5, 1.34 + math.cos(a) * .3 - .55 * j / 3, .82 + .02 * j) for a in np.linspace(-1.9, 1.9, 9)] for j in range(4)], .035, bone=ch); k.grid('team', [[(S(a) * r, y + math.cos(a) * r * .9, z + math.cos(a) * -.1) for a in np.linspace(-2.2, 2.2, 9)] for r, y, z in ((.4, 1.38, .62), (.31, 1.6, .8), (.26, 1.84, .96))], .035, bone=nk); k.grid('team', [[(S(a) * .47, 1.14 + math.cos(a) * .48, -.96 - .04 * j) for a in (-1.5, -.7, 0, .7, 1.5)] if j == 0 else [(S(a) * .44, 1.14 + math.cos(a) * .3 - .6 * j / 3, -1.0) for a in (-1.5, -.7, 0, .7, 1.5)] for j in range(4)], .035, bone=bd)
    wear('trapper', trapper)
    def chanfron(k): k.grid('metal', [[(S(a) * r, y + math.cos(a) * r * .6, z + math.cos(a) * r * .6) for a in np.linspace(-1.5, 1.5, 7)] for r, y, z in ((.19, 1.68, 1.58), (.175, 1.78, 1.4), (.25, 1.99, 1.13), (.24, 2.12, .99))], .035, bone=hd); k.lathe('gold', [(.05, 0), (.03, .16), (0, .3)], at=(0, 2.1, 1.3), rot=(.8, 0, 0), seg=6, bone=hd)
    wear('chanfron', chanfron)
    def plates(k):                                     # lamellar horse armour
        side = lambda a, r: (S(a) * r if a < 1.57 else r + (a - 1.57) * .1, 1.14 + (math.cos(a) * r * 1.03 if a < 1.57 else -(a - 1.57) * .5))
        for j in range(4):
            a = .5 + j * .46
            for z0, z1, bone in ((-.95, -.02, bd), (-.0, .7, ch)): k.both(lambda k: k.grid('coat2' if j % 2 else 'coat2*.82', [[(*side(a + v * .55, .49 + .03 * v + .006 * j), z) for v in (0, .5, 1)][::-1] for z in np.linspace(z0, z1, 5)], .035, bone=bone))
            k.grid('coat2' if j % 2 else 'coat2*.82', [[(S(b) * (.48 + .02 * v), 1.46 - j * .2 - v * .23, .6 + math.cos(b) * (.24 + .03 * v)) for b in np.linspace(-1.5, 1.5, 9)] for v in (0, 1)], .035, bone=ch)
        for j in range(3): r, y, z = ((.36, 1.5, .7), (.3, 1.68, .84), (.26, 1.86, .95))[j]; k.grid('coat2*.82' if j % 2 else 'coat2', [[(S(a) * (r + .05 * v), y + math.cos(a) * r * .85 - .1 * v, z - .1 * math.cos(a) - .1 * v) for a in np.linspace(-2, 2, 9)] for v in (1, 0)], .04, bone=nk)
        k.grid('team', half(.5, 1.14, -.52, .34, .46, .0), .04, bone=bd)
    wear('plates', plates)
    def bags(k): k.both(lambda k: (k.box('belt', (.5, 1.1, -.56), (.16, .34, .36), r=.05, seg=2, bone=bd), k.box('belt*1.2', (.585, 1.2, -.56), (.03, .16, .3), r=.02, bone=bd), k.ball('gold', (.605, 1.13, -.56), .05, sub=1, bone=bd))); k.cyl('cloth', (0, 1.63, -.55), .14, .74, rot=(0, 0, PI / 2), seg=10, bone=bd); [k.cyl('belt', (x, 1.63, -.55), .15, .05, rot=(0, 0, PI / 2), seg=10, bone=bd) for x in (-.2, .2)]
    wear('bags', bags)
    def fringe(k): [k.ball(['team', 'gold'][i % 2], (S(a) * .47, 1.5 + math.cos(a) * .42 - .28, .62 + .16 * math.cos(a)), .1, sub=1, bone=ch) for i, a in enumerate(np.linspace(-2.2, 2.2, 9))]; [k.ball(['gold', 'team'][i % 2], (S(a) * .22, 1.98 + math.cos(a) * .2, 1.07), .075, sub=1, bone=hd) for i, a in enumerate(np.linspace(-1.6, 1.6, 7))]
    wear('beads', fringe)
    moves(b, pk, go=(1.75, 3.5), head=.22)
def moves(b, pk, go, head=.2, lift=(.24, .34), gallop=True, graze=True, attack=True, n=(25, 15)):
    tail = lambda Q, u, a=1.: (b.turn(Q, 'tail1', x=-.06 * a + .05 * a * S(u * T2), z=.12 * a * S(u * T2)), b.turn(Q, 'tail2', x=.07 * a * S(u * T2 - 1), z=.16 * a * S(u * T2 - 1)))
    # standing: breathing, the tail flicks, the head looks about
    N = 97; Q, P = b.frames(N)
    for i in range(N): u = i / (N - 1); P[i, 1, 1] += .006 * S(u * T2 * 2); b.turn(Q[i], 'neck', x=.03 * S(u * T2), y=.1 * S(u * T2)); b.turn(Q[i], 'head', x=.04 * S(u * T2 * 2), y=.1 * S(u * T2 + .6)); tail(Q[i], u * 3, .9 if .3 < u < .9 else .5); plant(b, Q[i], P[i])
    for i in range(N): Q[i] = Q[i] / np.linalg.norm(Q[i], axis=1, keepdims=True)
    Q[-1] = Q[0]; pk.clip(b.name, 'Idle', 24, Q, P)
    def walk(Q, P, u): P[1, 1] += .025 * S(u * 2 * T2) - .015; b.turn(Q, 'body', z=.02 * S(u * T2), y=.025 * S(u * T2)); b.turn(Q, 'chest', y=-.05 * S(u * T2)); b.turn(Q, 'neck', x=head * .5 * S(u * 2 * T2 + 1)); b.turn(Q, 'head', x=-head * .35 * S(u * 2 * T2 + 1)); tail(Q, u)
    four(b, pk, n[0], go=go[0], duty=.62, lift=lift[0], phase={'h_l': 0, 'f_l': .25, 'h_r': .5, 'f_r': .75}, body=walk, name='Walk')
    if gallop:
        def run(Q, P, u): P[1, 1] += .1 * S(u * T2 - .6) + .02; b.turn(Q, 'body', x=.14 * S(u * T2 + .9)); b.turn(Q, 'chest', x=-.13 * S(u * T2 + .5)); b.turn(Q, 'neck', x=.2 - head * .9 * S(u * T2 + .4)); b.turn(Q, 'head', x=-.12 + head * .7 * S(u * T2 + .4)); b.turn(Q, 'tail1', x=.75 + .15 * S(u * T2)); b.turn(Q, 'tail2', x=.35 * S(u * T2 - 1.2), z=.1 * S(u * T2))
        four(b, pk, n[1], go=go[1], duty=.36, lift=lift[1], phase={'h_l': .0, 'h_r': .12, 'f_l': .42, 'f_r': .55}, body=run, name='Gallop')
    if graze:
        N = 121; Q, P = b.frames(N)
        for i in range(N): u = i / (N - 1); d = float(key(u, [(0, 0), (.18, 1), (.75, 1), (.95, 0), (1, 0)])); nib = S(u * 60) * .05 * d; b.turn(Q[i], 'neck', x=1.25 * d + nib * .4); b.turn(Q[i], 'head', x=-.25 * d + nib); b.turn(Q[i], 'chest', x=.1 * d); tail(Q[i], u * 4, .7); plant(b, Q[i], P[i], {'f_l': np.array([0, 0, .12 * d])})
        pk.clip(b.name, 'Graze', 24, Q, P)
    if graze and attack:                               # a horse that waits: it tosses its head, and paws the ground
        N = 49; Q, P = b.frames(N)
        for i in range(N): t = i / 24; d = float(key(t, [(0, 0), (.3, -.5), (.55, 1), (.8, -.3), (1.05, .8), (1.35, -.15), (1.7, 0), (2, 0)])); b.turn(Q[i], 'neck', x=-.30 * d, z=.08 * d); b.turn(Q[i], 'head', x=-.34 * d, z=-.12 * d); tail(Q[i], t, 1.2); plant(b, Q[i], P[i])
        pk.clip(b.name, 'Toss', 24, Q, P); N = 73; Q, P = b.frames(N)
        for i in range(N): t = i / 24; d = float(key(t, [(0, 0), (.35, 1), (2.4, 1), (3, 0)])); v = (t - .35) / .62; w = v % 1 if 0 <= v < 3 else 0; z = (.26 * S(w / .4 * PI / 2) if w < .4 else .26 - .44 * (w - .4) / .6 if 0 < w else 0); y = .24 * S(min(1, w / .45) * PI) if w < .45 else .02 * (w > 0); z *= 1 if w < .9 else (1 - w) * 10; b.turn(Q[i], 'neck', x=.45 * d + .05 * S(w * T2)); b.turn(Q[i], 'head', x=.10 * d); tail(Q[i], t * 1.3, 1.); plant(b, Q[i], P[i], {'f_l': np.array([0, y, z])})
        pk.clip(b.name, 'Paw', 24, Q, P)
    if attack and not graze:                           # a hunter that waits: nose up, it tests the air to both sides, then low over the ground
        N = 97; Q, P = b.frames(N)
        for i in range(N): t = i / 24; a = float(key(t, [(0, 0), (.6, 1), (1.9, 1), (2.5, -1), (3.4, -1), (4, 0)])); y = float(key(t, [(0, 0), (.7, 1), (1.2, .8), (1.9, -1), (2.6, 0), (4, 0)])); s = .03 * S(t * 26) * abs(a); b.turn(Q[i], 'neck', x=-.28 * a if a > 0 else -.55 * a, y=.35 * y); b.turn(Q[i], 'head', x=-.14 * a + s, y=.30 * y); tail(Q[i], t * .8, 1.1); plant(b, Q[i], P[i])
        pk.clip(b.name, 'Sniff', 24, Q, P)
    if attack:                                         # crouch, spring, bite
        N = 22; Q, P = b.frames(N)
        for i in range(N):
            t = i / 24; d = float(key(t, [(0, 0), (.2, -1), (.36, 1), (.52, .8), (.88, 0)])); j = float(key(t, [(0, 0), (.24, 0), (.36, 1), (.5, .2), (.6, 0), (.9, 0)])); P[i, 1, 2] += .34 * d; P[i, 1, 1] += -.1 * (d < 0) * -d * -1 if False else (-.12 * abs(min(0, d)) + .12 * j); b.turn(Q[i], 'body', x=-.3 * j + .08 * min(0, d)); b.turn(Q[i], 'neck', x=.5 * max(0, d) - .3 * max(0, -d)); b.turn(Q[i], 'head', x=-.3 * max(0, d) - .2 * max(0, -d)); b.turn(Q[i], 'jaw', x=.75 * float(key(t, [(0, 0), (.16, .6), (.3, 1), (.4, 0), (.9, 0)]))); b.turn(Q[i], 'tail1', x=.4 * max(0, d))
            plant(b, Q[i], P[i], {L: np.array([0, (.34 if L[0] == 'f' else 0) * j, .4 * max(0, d) * (L[0] == 'f')]) for L in ('f_l', 'f_r', 'h_l', 'h_r')})
        pk.clip(b.name, 'Attack', 24, Q, P, hit=.36)
    # falling over, legs going stiff
    N = 30; Q, P = b.frames(N); H = b.at[1][1]; wide = .36
    for i in range(N):
        t = i / 24; d = float(key(t, [(0, 0), (.3, .25), (.72, 1), (1.3, 1)])); bump = .05 * S(max(0, t - .72) * 18) * math.exp(-max(0, t - .72) * 7) * (t > .72); plant(b, Q[i], P[i], {'f_l': np.array([0, .2 * d, .1 * d]), 'h_l': np.array([0, .2 * d, -.1 * d])}); P[i, 0] = [-.35 * d * H, wide * d + bump, 0]; Q[i, 0] = rz(1.5 * d); b.turn(Q[i], 'neck', x=.35 * d, y=.0); b.turn(Q[i], 'head', x=.1 * d, z=-.1 * d)
    pk.clip(b.name, 'Fall', 24, Q, P)
# ---------- wolf, lion ----------
def clayskin(b, k, c, lo, hi, cell, tris, grad=.2):
    """a body cut from clay; every corner keeps the colour name of the clay it came from"""
    from scipy.spatial import cKDTree
    V, N, F, T = c.skin(lo, hi, cell, tris); b.skin(k, V, F, 'body', None); m = k.out[-1]; _, q = cKDTree(V).query(m.v); m.s = np.array([SI[T[i] or 'body'] for i in q]); return m
def tufts(amp, f=1.): return lambda x, y, z: amp * (np.abs(np.sin(x * 23 * f + 2 * np.sin(y * 19 * f) + z * 9)) + np.abs(np.sin(z * 27 * f + y * 21 * f - 2 * np.sin(x * 17 * f))) - 1.1)
def hunter(pk, name, lion):
    h = 1.25; b = quad(name, h, (.6, -.66), .24, .3, [(0, 1.15, .64), (0, 1.36, .96)], (0, 1.38, .98), (0, 1.26, 1.5), [(0, 1.1, -.84), (0, 1.12 if not lion else .9, -1.3), (0, .95 if not lion else .62, -1.72)]); jaw = (0, 1.27, 1.08); b = Beast(name, [(n, None if b.par[i] < 0 else b.names[b.par[i]], b.at[i], b.end[i]) for i, n in enumerate(b.names)] + [('jaw', 'head', jaw, (0, 1.2, 1.5))]); b.skel(pk); I = b.i; hd = I['head']; jw = I['jaw']; k = Kit(); w = 1.22 if lion else 1.
    c = Clay(); c.tag = 'body'
    c.egg((0, .96, .38), (.205 * w, .29 * (1.05 if lion else 1), .36), .08); c.egg((0, .99, .0), (.200 * w, .245, .50), .1); c.egg((0, 1.025, -.38), (.170 * w, .190, .36), .1); c.egg((0, 1.01, -.62), (.185 * w, .21, .26), .08); c.limb((0, 1.04, .50), (0, 1.30, .90), .20 * w, .155 * w, .08)
    if not lion: c.egg((0, .90, .02), (.15, .20, .46), .08, tag='body2')
    c.egg((0, 1.395, 1.01), (.140 * w, .130 * w, .165 * w), .06); mz = (.082, .056) if not lion else (.118, .092); c.limb((0, 1.365, 1.13), (0, 1.315, 1.45 if not lion else 1.36), *mz, .05); c.limb((0, 1.45, 1.10), (0, 1.365, 1.44 if not lion else 1.37), .045 * w, .026 * w, .04)
    c.both(lambda c: (c.egg((.060 * w, 1.452, 1.125), (.045 * w, .024, .050), .03, turn=(.35, .3, -.28)), c.egg((.095 * w, 1.345, 1.03), (.062 * w, .085, .105), .05), c.egg((.034 * w, 1.305, 1.41 if not lion else 1.355), (.040 * w, .038 * w, .055), .03, tag='body2')))
    c.both(lambda c: (c.egg((.145 * w, .93, .47), (.095 * w, .25, .165), .07, turn=(-.2, 0, 0)), c.limb((.17, .85, .555), (.232, .585, .632), .090 * w, .056 * w, .06), c.limb((.232, .59, .632), (.24, .15, .604), .054 * w, .044 * w, .03), c.egg((.24, .068, .655), (.068 * w, .058, .105), .03), [c.egg((.24 + x * w, .046, .735 - abs(x) * .35), (.024 * w, .038, .045), .015) for x in (-.045, -.015, .015, .045)]))
    c.both(lambda c: (c.egg((.135 * w, .90, -.58), (.105 * w, .265, .20), .07, turn=(.25, 0, 0)), c.limb((.17, .80, -.58), (.232, .61, -.712), .105 * w, .052 * w, .06), c.limb((.232, .615, -.718), (.24, .15, -.660), .047 * w, .041 * w, .03), c.egg((.24, .066, -.61), (.064 * w, .056, .10), .03), [c.egg((.24 + x * w, .044, -.535 - abs(x) * .35), (.023 * w, .036, .042), .015) for x in (-.045, -.015, .015, .045)]))
    if not lion:
        c.both(lambda c: (c.limb((.082, 1.46, .965), (.112, 1.665, .945), .062, .016, .03, flat=.62), c.egg((.095, 1.545, 1.003), (.024, .065, .016), .010, turn=(-.1, .2, -.12), o=-1)))
        c.egg((0, 1.15, .66), (.215, .235, .235), .08, tag='mane'); c.egg((0, 1.18, .34), (.125, .135, .34), .09, tag='mane'); c.egg((0, 1.15, -.15), (.075, .095, .42), .08, tag='mane'); c.both(lambda c: c.egg((.130, 1.315, .935), (.062, .125, .095), .05, tag='mane')); c.egg((0, .93, .66), (.14, .24, .13), .07, tag='body2')
        c.path([(0, 1.07, -.78), (0, 1.06, -1.02), (0, 1.05, -1.28), (0, .98, -1.54), (0, .93, -1.76)], [.055, .088, .112, .088, .010], .05, tag='mane'); g = tufts(.011); c.bump = lambda x, y, z: g(x, y, z) * np.clip(np.exp(-((z - .62) / .36) ** 2) * (y > .7) * 1.4 + np.exp(-((z + 1.3) / .42) ** 2) * 1.6 + .35 * (y > .75) * (z < 1.05), 0, 1.7)
    else:
        c.both(lambda c: (c.egg((.135, 1.555, .975), (.055, .058, .026), .02), c.egg((.137, 1.555, .999), (.034, .036, .014), .01, o=-1)))
        R = random.Random(3); c.egg((0, 1.28, .80), (.31, .35, .21), .08, tag='mane'); c.egg((0, 1.03, .68), (.24, .33, .21), .09, tag='mane')
        for r, zz, n, L in ((.25, .965, 15, .20), (.30, .80, 15, .24), (.24, .62, 11, .24)):
            for i in range(n): a = (i + R.uniform(-.2, .2)) / n * T2; d = np.array([S(a), math.cos(a) * 1.02, 0]); p = np.array([0, 1.30 - (.965 - zz) * .5, zz]) + d * r * .82; L2 = L * (1.25 if math.cos(a) < -.2 else .85); c.path([p, p + d * L2 * .45 + [0, -.02, -.05], p + d * L2 * .8 + [0, -L2 * .55, -.12]], [.062, .052, .008], .035, tag='mane')
        c.path([(0, 1.08, -.78), (0, 1.02, -1.02), (0, .88, -1.28), (0, .70, -1.48), (0, .65, -1.64)], [.055, .036, .030, .028, .028], .03); c.egg((0, .645, -1.73), (.055, .060, .115), .03, tag='mane'); g = tufts(.010); c.bump = lambda x, y, z: g(x, y, z) * np.clip((z > .45) * (np.hypot(x, (y - 1.3) * .9) > .17) * np.exp(-((z - .75) / .30) ** 2) * 1.5, 0, 1)
    m = clayskin(b, k, c, (-.55, 0, -1.92), (.55, 1.86, 1.62), .0155, 3800 if lion else 3600); m.c *= (1 - .22 * np.clip((.55 - m.v[:, 1]) / .5, 0, 1))[:, None] if not lion else 1
    nz = 1.505 if not lion else 1.455; k.ball('#171214', (0, 1.335 if not lion else 1.345, nz - .012), (.055 * w, .042, .040), sub=2, bone=hd)
    q = Clay(); q.tag = 'body2'; q.limb((0, 1.268, 1.06), (0, 1.245, 1.39 if not lion else 1.32), .062 * w, .036 * w, .02, flat=.7); q.box((0, 1.30, 1.22), (.2, .032, .3), .006, o=-1); V, N, F, T = q.skin((-.12, 1.12, .9), (.12, 1.36, 1.5), .009, 240); k.put(V, F, 'body2', smooth=70, bone=jw); k.box('#7a2626', (0, 1.272, 1.24), (.060 * w, .014, .26), r=.006, bone=jw)
    for s in (1, -1):
        e = c.out([(s * .02, 1.415, 1.05)], unit(np.array([s * .62 * (1.1 if lion else 1), .07, .78])), .4)[0]; d = unit(np.array([s * .62, .1, .78])); k.ball('#0e0b0a', e - d * .010, (.046, .036, .046), sub=2, bone=hd); k.ball('#d9a032' if lion else 'glow', e + d * .002, (.030, .028, .030), sub=2, bone=hd); k.ball('#0e0b0a', e + d * .0125, (.013, .017, .013), sub=1, bone=hd)
        k.lathe('#efe8d4', [(.0125, 0), (0, -.062)][::-1], at=(s * .034 * w, 1.290, (1.445 if not lion else 1.385)), seg=6, bone=hd); k.lathe('#efe8d4', [(.010, 0), (0, .045)], at=(s * .026 * w, 1.262, (1.405 if not lion else 1.335)), seg=6, bone=jw)
        for z, L in ((.745, 'f_'), (-.525, 'h_')):
            for x in (-.045, -.015, .015, .045): k.lathe('#1b1718', [(.010, 0), (0, .045)], at=(s * .24 + x * w, .036, z + .022 - abs(x) * .35), rot=(1.95, 0, 0), seg=5, bone=I[L + ('l' if s > 0 else 'r') + '_ft'])
    if not lion: k.tube('team', [(S(a) * .236, 1.135 + math.cos(a) * .245, .715 - .09 * math.cos(a)) for a in np.linspace(0, T2, 25)], .030, seg=7, flat=.6, bone=I['neck']); [k.lathe('gold', [(.020, 0), (0, .065)], at=(S(a) * .262, 1.135 + math.cos(a) * .268, .715 - .09 * math.cos(a)), rot=(0, 0, -a), seg=6, bone=I['neck']) for a in np.linspace(0, T2, 13)[:-1]]
    else: R_ = lambda a, r: (S(a) * (.262 + r), .985 + math.cos(a) * (.262 + r)); k.grid('team', [[(*R_(a, 0), z) for a in np.linspace(-1.75, 1.75, 13)] for z in (-.42, -.22, 0, .2)], .022, bone=I['body']); [k.tube('gold', [(*R_(a, .012), z) for a in np.linspace(-1.75, 1.75, 15)], .014, seg=5, bone=I['body']) for z in (-.42, .2)]
    pk.mesh(name, k.done(ao=.45), skin=True); moves(b, pk, go=(1.5, 3.3), head=.16, lift=(.17, .26), graze=False)
# ---------- cow, sheep ----------
def cow(pk):
    b = quad('cow', 1.25, (.5, -.56), .24, .3, [(0, 1.1, .62), (0, 1.2, .92)], (0, 1.24, .9), (0, 1.02, 1.42), [(0, 1.16, -.82), (0, .85, -.94), (0, .45, -.94)]); b.skel(pk); I = b.i; hd = I['head']
    def legs(c, w, tag=None):
        c.both(lambda c: (c.egg((.17, .88, .44), (.11 * w, .26, .17 * w), .07, turn=(-.15, 0, 0), tag=tag), c.limb((.20, .78, .47), (.235, .56, .54), .095 * w, .058 * w, .06, tag=tag), c.egg((.235, .55, .545), (.056 * w, .065, .060 * w), .03, tag=tag), c.limb((.237, .53, .54), (.24, .10, .520), .047 * w, .043 * w, .03, tag=tag), c.egg((.24, .14, .51), (.052 * w, .050, .056 * w), .02, tag=tag)))
        c.both(lambda c: (c.egg((.17, .90, -.54), (.125 * w, .29, .22 * w), .07, turn=(.15, 0, 0), tag=tag), c.limb((.20, .78, -.54), (.235, .60, -.625), .11 * w, .058 * w, .06, tag=tag), c.egg((.236, .585, -.635), (.046 * w, .070, .060 * w), .03, tag=tag), c.limb((.237, .56, -.625), (.24, .10, -.545), .047 * w, .043 * w, .03, tag=tag), c.egg((.24, .14, -.56), (.052 * w, .050, .056 * w), .02, tag=tag)))
    def hooves(k, w, col):
        for L in ('f_l', 'f_r', 'h_l', 'h_r'): x, _, z = b.at[I[L + '_ft']]; [k.cyl(col, (x + q * .026 * w, .050, z + .022), .036 * w, .10, top=.027 * w, seg=8, b=.006, bone=I[L + '_ft']) for q in (1, -1)]
    k = Kit(); c = Clay(); c.tag = 'body'
    c.egg((0, .96, .02), (.325, .325, .54), .1); c.egg((0, 1.0, -.48), (.290, .285, .36), .1); c.egg((0, .98, .40), (.25, .32, .30), .1); c.box((0, 1.245, -.16), (.05, .03, .55), .08, round=.03); c.both(lambda c: c.egg((.15, 1.205, -.56), (.075, .055, .10), .08)); c.limb((0, 1.02, .55), (0, 1.17, .90), .225, .150, .1, flat=.9); c.egg((0, .78, .56), (.060, .20, .17), .1)
    c.egg((0, 1.235, .98), (.130, .120, .150), .05, turn=(.5, 0, 0)); c.limb((0, 1.20, 1.04), (0, 1.045, 1.30), .112, .085, .05); c.egg((0, 1.01, 1.345), (.092, .076, .078), .04, turn=(.5, 0, 0), tag='skin'); c.egg((0, .965, 1.28), (.06, .035, .08), .03, turn=(.5, 0, 0)); c.both(lambda c: (c.egg((.040, 1.03, 1.412), (.014, .018, .014), .012, o=-1), c.egg((.100, 1.235, 1.075), (.030, .024, .038), .03), c.egg((.115, 1.222, 1.095), (.024, .022, .026), .012, o=-1), c.egg((.215, 1.245, .935), (.105, .034, .020), .02, turn=(0, .25, -.18), tag='body2'))); c.box((0, .985, 1.375), (.08, .004, .06), .006, turn=(.5, 0, 0), o=-1); legs(c, 1.)
    m = clayskin(b, k, c, (-.42, .04, -.98), (.42, 1.42, 1.48), .0145, 2400); v = m.v; spot = (np.sin(v[:, 2] * 4.1 + 1) + np.sin(v[:, 1] * 5.3 + v[:, 0] * 3.7 + 2) > .55) & (v[:, 1] > .5) & (m.s == SI['body']); m.s[spot | ((np.abs(v[:, 0]) > .06) & (v[:, 2] > .93) & (v[:, 1] > 1.13) & (m.s == SI['body']))] = SI['body2']
    k.both(lambda k: (k.ball('#120d0a', (.108, 1.224, 1.088), (.044, .044, .050), sub=2, bone=hd), k.ball('#e8e4dc', (.129, 1.234, 1.096), .008, sub=1, bone=hd), k.tube('#d8ccb0', [(.075, 1.325, .94), (.150, 1.365, .945), (.200, 1.430, .985), (.195, 1.49, 1.03)], [.028, .025, .017, .004], seg=8, bone=hd))); hooves(k, 1.25, 'hoof')
    k.ball('#d9a098', (0, .655, -.34), (.24, .16, .27), sub=2, bone=I['body']); k.both(lambda k: [k.cyl('#c98a84', (.06, .575, z), .014, .06, seg=6, bone=I['body']) for z in (-.28, -.41)]); k.tube('body', [(0, 1.20, -.80), (0, 1.12, -.87), (0, .84, -.90)], .020, seg=6, bone=I['tail1']); k.tube('body', [(0, .85, -.90), (0, .56, -.91)], .016, seg=6, bone=I['tail2']); k.ball('body2', (0, .50, -.91), (.06, .20, .06), sub=2, bone=I['tail2']); k.cyl('gold', (0, .865, .80), .042, .075, top=.026, seg=9, bone=I['neck']); k.tube('belt', [(S(a) * .205, 1.08 + math.cos(a) * .205, .76 - .08 * math.cos(a)) for a in np.linspace(0, T2, 21)], .018, seg=5, flat=.6, bone=I['neck']); pk.mesh('cow', k.done(ao=.45), skin=True)
    k = Kit(); c = Clay(); c.tag = 'fur'                                   # a sheep on the same skeleton
    c.egg((0, .99, -.04), (.345, .335, .60), .1); c.egg((0, 1.02, -.46), (.325, .310, .36), .1); c.egg((0, 1.02, .40), (.29, .31, .30), .1); c.limb((0, 1.08, .55), (0, 1.20, .84), .225, .165, .1); c.egg((0, 1.335, .90), (.115, .070, .100), .05); c.egg((0, 1.06, -.84), (.06, .15, .05), .05); c.both(lambda c: (c.egg((.19, .80, .45), (.11, .17, .14), .07), c.egg((.19, .80, -.55), (.12, .20, .17), .07)))
    c.both(lambda c: (c.limb((.225, .72, .50), (.24, .10, .520), .052, .038, .02, tag='mane'), c.limb((.225, .70, -.58), (.24, .10, -.545), .055, .038, .02, tag='mane'), c.egg((.165, 1.225, .955), (.095, .030, .020), .02, turn=(0, .3, .25), tag='mane')))
    c.egg((0, 1.225, 1.0), (.095, .105, .140), .03, turn=(.55, 0, 0), tag='mane'); c.limb((0, 1.20, 1.06), (0, 1.075, 1.255), .080, .054, .04, tag='mane'); g = lambda x, y, z: .017 * (np.abs(np.sin(x * 26 + 1.5 * np.sin(z * 15))) * np.abs(np.sin(y * 27 + 1.5 * np.sin(x * 14))) + np.abs(np.sin(z * 25 + 1.3 * np.sin(y * 16))) * .8 - .9); c.bump = lambda x, y, z: -g(x, y, z) * ((y > .62) & (z < .95) | (y > 1.29))
    clayskin(b, k, c, (-.44, .04, -.98), (.44, 1.46, 1.36), .0145, 2800); k.both(lambda k: (k.ball('#c9a24a', (.072, 1.215, 1.085), (.028, .026, .030), sub=1, bone=hd), k.ball('#0e0b0a', (.083, 1.215, 1.090), (.014, .012, .018), sub=1, bone=hd))); hooves(k, 1., '#1b1718')
    pk.mesh('sheep', k.done(ao=.4), skin=True); moves(b, pk, go=(1.2, 2.5), head=.14, lift=(.14, .2), gallop=False, attack=False)
# ---------- eagle, dragon ----------
def flyer(pk, name, dragon):
    Y = 1.3; W = [(.32, 1.56, .2), (1.15, 1.72, .22), (2.1, 1.66, -.02), (3.0, 1.5, -.5)] if not dragon else [(.3, 1.6, .25), (1.1, 2.0, .3), (2.2, 1.86, .1), (3.1, 1.5, -.5)]
    nk = [(0, 1.5, .55), (0, 1.75, .85), (0, 1.8, 1.45)] if not dragon else [(0, 1.45, .6), (0, 1.9, 1.05), (0, 2.1, 1.3)]; B = [('root', None, (0, 0, 0), (0, .1, 0)), ('body', 'root', (0, Y, -.1), (0, Y + .1, .4)), ('neck', 'body', nk[0], nk[1]), ('head', 'neck', nk[1], nk[2]), ('jaw', 'head', (0, nk[1][1] - .03, nk[1][2] + .2), (0, nk[1][1] - .1, nk[1][2] + .6)), ('tail1', 'body', (0, 1.25, -.65), (0, 1.2, -1.3)), ('tail2', 'tail1', (0, 1.2, -1.3), (0, 1.15, -2.0)), ('tail3', 'tail2', (0, 1.15, -2.0), (0, 1.1, -2.7))]
    for s, q in (('l', 1), ('r', -1)):
        m = lambda p: (p[0] * q, p[1], p[2])
        for i in range(3): B.append((f'w{i}_{s}', 'body' if i == 0 else f'w{i - 1}_{s}', m(W[i]), m(W[i + 1])))
        B += [(f'leg_{s}', 'body', (q * .25, 1.0, -.15), (q * .27, .6, -.1)), (f'claw_{s}', f'leg_{s}', (q * .27, .6, -.1), (q * .28, .2, .05))]
    b = Beast(name, B); b.skel(pk); I = b.i; k = Kit(); e = Kit()
    def one(nm, **o): return dict(bone=I[nm], **o)
    if not dragon:
        e.ball('body', (0, 1.3, -.1), (.84, .86, 1.5)); e.ball('body', (0, 1.42, .36), (.72, .76, .7)); e.tube('body', [(0, 1.46, .5), (0, 1.72, .84)], [.32, .27], seg=10); V, F = blob(e, .06, 4, .28)
        def paint(m): m.s[(m.v[:, 2] > .56) & (m.v[:, 1] > 1.5)] = SI['hat']; q = (m.n[:, 1] < -.1) & (m.s == SI['body']); m.s[q] = SI['body2']
        k.put(V, F, 'body', smooth=75, grad=.2); m = k.out[-1]; allow = np.zeros((len(m.v), len(B)), bool); allow[:, [I['body'], I['neck'], I['tail1']]] = True; m.b, m.w = mixb(m.v, list(zip(b.at, b.end)), 5, allow=allow); paint(m)
        k.ball('hat', (0, 1.84, .98), (.62, .6, .66), **one('head')); [k.ball('hat', (S(a) * .22, 1.72 + math.cos(a) * .2, .68 - i * .0), (.24, .2, .46), sub=1, rot=(.5, 0, 0), noise=.015, **one('head')) for i, a in enumerate(np.linspace(-2, 2, 7))]
        k.tube('gold', [(0, 1.84, 1.24), (0, 1.84, 1.5), (0, 1.74, 1.66), (0, 1.58, 1.68)], [.17, .14, .09, .01], seg=8, **one('head')); k.box('gold*.85', (0, 1.7, 1.38), (.17, .07, .3), r=.03, taper=(1.1, 1), **one('jaw'))
        for s in (1, -1): k.ball('#1c1a1e', (s * .24, 1.9, 1.2), (.09, .13, .12), sub=1, **one('head')); k.ball('#ffd54a', (s * .265, 1.9, 1.215), (.05, .1, .09), sub=1, **one('head')); k.ball('#1c1a1e', (s * .285, 1.9, 1.225), (.03, .055, .05), sub=1, **one('head')); k.box('hat*.9', (s * .23, 1.99, 1.2), (.13, .05, .26), rot=(.25, s * -.15, s * .3), r=.02, **one('head'))
        k.grid('team', [[(S(a) * r, y + math.cos(a) * r * .95, z - .12 * math.cos(a)) for a in np.linspace(-PI, PI, 15)] for r, y, z in ((.38, 1.5, .48), (.34, 1.58, .62))], .05, **one('neck')); k.ext('gold', [(0, .16), (.05, .05), (.15, .05), (.07, -.03), (.1, -.14), (0, -.07), (-.1, -.14), (-.07, -.03), (-.15, .05), (-.05, .05)], .05, at=(0, 1.2, .78), rot=(.35, 0, 0), **one('neck'))
        for i in range(7): a = (i - 3) * .2; k.ext('hat', [(-.1, 0), (.1, 0), (.14, .8), (0, .98), (-.14, .8)], .045, at=(S(a) * .1, 1.22 - abs(a) * .1, -.66), rot=(-PI / 2 - .08, a, 0), **one('tail1'))
        for s, q in (('l', 1), ('r', -1)):
            k.tube('body', [(q * .25, 1.05, -.15), (q * .28, .66, -.08)], [.2, .12], seg=8, **one('leg_' + s)); k.tube('gold', [(q * .28, .68, -.08), (q * .28, .36, .0)], .055, seg=6, **one('claw_' + s))
            for a in (-.5, 0, .5, PI): k.tube('gold', [(q * .28, .38, 0), (q * .28 + S(a) * .17, .36, math.cos(a) * .2), (q * .28 + S(a) * .25, .24, math.cos(a) * .28)], [.045, .045, .03], seg=5, **one('claw_' + s)); k.lathe('#2a2628', [(.03, 0), (0, .13)], at=(q * .28 + S(a) * .25, .25, math.cos(a) * .28), rot=(PI - .5 * math.cos(a), 0, 0), seg=5, **one('claw_' + s))
            def feather(x, z, L, w, c, bone, tilt=0., y=1.6, droop=0): k.ext(c, [(-w / 2, 0), (w / 2, 0), (w * .56, L * .75), (w * .1, L), (-w * .5, L * .8)], .035, at=(q * x, y, z), rot=(-PI / 2, q * tilt, 0), r=.008, bone=bone)
            for i in range(3): a, c_ = W[i], W[i + 1]; k.tube('body', [(q * a[0], a[1], a[2]), (q * (a[0] + c_[0]) / 2, (a[1] + c_[1]) / 2 + .02, (a[2] + c_[2]) / 2 + .03), (q * c_[0], c_[1], c_[2])], [.15 - i * .035, .14 - i * .035, .11 - i * .04], seg=7, flat=.6, **one(f'w{i}_{s}'))
            for i in range(5): u = i / 5; feather(.3 + u * .9, .14, .95, .25, 'body*.85' if i % 2 else 'body', I['w0_' + s], .0, 1.57 + u * .14); feather(.3 + u * .9, .2, .5, .25, 'body*1.15', I['w0_' + s], 0, 1.63 + u * .13)
            for i in range(5): u = i / 5; feather(1.18 + u * .95, .14 - u * .12, 1.0, .26, 'body*.85' if i % 2 else 'body', I['w1_' + s], -.08 - u * .12, 1.7 - u * .04); feather(1.18 + u * .95, .2 - u * .15, .5, .26, 'body*1.15', I['w1_' + s], -.08, 1.76 - u * .06)
            for i in range(7): u = i / 6; feather(2.1 + u * .78, .0 - u * .42, 1.15 - .2 * u, .22, 'mane' if i > 1 else 'body*.85', I['w2_' + s], -.25 - u * .75, 1.66 - u * .14)
        flap = dict(up=.75, dn=-.6)
    else:
        e.ball('body', (0, 1.25, -.1), (.84, .8, 1.5)); e.ball('body', (0, 1.32, .38), (.78, .8, .7)); e.tube('body', [(0, 1.4, .5), (0, 1.66, .85), (0, 1.95, 1.05), (0, 2.1, 1.2)], [.32, .26, .22, .22], seg=10); e.tube('body', [(0, 1.25, -.6), (0, 1.2, -1.3), (0, 1.15, -2), (0, 1.1, -2.7)], [.33, .22, .14, .05], seg=10); e.ball('body', (0, 2.14, 1.26), (.52, .48, .56)); e.tube('body', [(0, 2.12, 1.4), (0, 2.08, 1.72)], [.2, .16], seg=10)
        for s in (1, -1): e.tube('body', [(s * .24, 1.1, -.15), (s * .34, .72, .0), (s * .3, .46, -.14), (s * .3, .28, -.05)], [.24, .17, .1, .1], seg=8); e.ball('body', (s * .3, .24, .06), (.25, .17, .38))
        V, F = blob(e, .055, 4, .28); k.put(V, F, 'body', smooth=75, grad=.2); m = k.out[-1]; allow = np.zeros((len(m.v), len(B)), bool); allow[:, [I[n] for n in ('body', 'neck', 'head', 'tail1', 'tail2', 'tail3', 'leg_l', 'leg_r', 'claw_l', 'claw_r')]] = True
        for n in ('leg_l', 'claw_l'): allow[:, I[n]] = (m.v[:, 0] > 0) & (m.v[:, 1] < 1.05) & (m.v[:, 2] > -.6)
        for n in ('leg_r', 'claw_r'): allow[:, I[n]] = (m.v[:, 0] < 0) & (m.v[:, 1] < 1.05) & (m.v[:, 2] > -.6)
        m.b, m.w = mixb(m.v, list(zip(b.at, b.end)), 5, allow=allow); m.s[(m.n[:, 1] < -.3) & (m.v[:, 1] > .7) | ((m.n[:, 2] > .55) & (m.v[:, 2] < 1.1) & (m.v[:, 2] > .3))] = SI['body2']
        k.box('body', (0, 1.98, 1.58), (.28, .09, .42), r=.035, seg=2, **one('jaw')); k.box('#c0402a', (0, 2.03, 1.58), (.2, .03, .36), r=.01, **one('jaw'))
        for s in (1, -1):
            k.ball('#1c1a1e', (s * .2, 2.22, 1.44), (.1, .13, .1), sub=1, **one('head')); k.ball('glow', (s * .215, 2.225, 1.465), (.06, .09, .07), sub=1, **one('head')); k.box('body*.7', (s * .2, 2.31, 1.44), (.16, .06, .2), rot=(.2, 0, s * .35), r=.02, **one('head')); k.tube('gold', [(s * .15, 2.3, 1.14), (s * .22, 2.5, .95), (s * .2, 2.6, .68), (s * .26, 2.72, .5)], [.07, .06, .045, .01], seg=6, **one('head')); k.tube('team', [(s * .13, 2.08, 1.84), (s * .3, 2.0, 1.96), (s * .42, 1.82, 1.84), (s * .5, 1.7, 1.6)], [.03, .028, .024, .01], seg=5, **one('head')); k.ball('#1c1a1e', (s * .07, 2.15, 1.88), (.05, .04, .03), sub=1, **one('head'))
            for j in range(3): k.lathe('#f6f0e0', [(.025, 0), (0, .09)], at=(s * .12, 2.02, 1.5 + j * .11), seg=5, **one('jaw'))
        for i in range(6): a = i / 5 * PI - PI / 2; k.ball('mane', (S(a) * .22, 2.06 + math.cos(a) * .16, .98), (.16, .18, .4), sub=1, rot=(.35, a * .3, 0), noise=.012, **one('head'))
        spine = [(1.62, .5, 'neck'), (1.84, .76, 'neck'), (1.72, .24, 'body'), (1.68, -.02, 'body'), (1.66, -.28, 'body'), (1.6, -.54, 'body'), (1.5, -.84, 'tail1'), (1.42, -1.14, 'tail1'), (1.36, -1.44, 'tail2'), (1.3, -1.74, 'tail2'), (1.24, -2.04, 'tail3')]
        for i, (y, z, n) in enumerate(spine): k.ext('team', [(-.16, 0), (.14, 0), (-.16, .32 - i * .014)], .06, at=(0, y - .06, z), rot=(0, -PI / 2, 0), **one(n))
        k.ext('team', [(-.05, 0), (.05, 0), (.28, .3), (.05, .24), (0, .6), (-.05, .24), (-.28, .3)], .05, at=(0, 1.12, -2.55), rot=(-PI / 2, 0, 0), **one('tail3'))
        for s, q in (('l', 1), ('r', -1)):
            for a in (-.35, 0, .35): k.lathe('gold', [(.04, 0), (0, .16)], at=(q * .3 + S(a) * .14, .2, .2), rot=(1.9, a, 0), seg=5, **one('claw_' + s))
            for i in range(3): a, c_ = W[i], W[i + 1]; k.tube('body', [(q * a[0], a[1], a[2]), (q * c_[0], c_[1], c_[2])], [.12 - i * .03, .09 - i * .03], seg=7, **one(f'w{i}_{s}'))
            E_ = [(.3, 1.4, -.55), (1.05, 1.62, -.9), (2.0, 1.5, -1.15), (3.1, 1.5, -.5)]
            for i in range(3):
                a, c_, d_, f_ = (np.array(x) for x in (W[i], W[i + 1], E_[i], E_[i + 1])); rows = []
                for v in np.linspace(0, 1, 5): p, r = a + (c_ - a) * v, d_ + (f_ - d_) * v; sag = .2 * S(v * PI) * (1 if i < 2 else .5); rows.append([((p + (r - p) * u)[0] * q, (p + (r - p) * u)[1] - .05 * S(u * PI), (p + (r - p) * u)[2] + sag * u * u) for u in (0, .33, .67, 1)][::int(q)])
                k.grid('team2' if i % 2 else 'team2*.9', rows, .03, **one(f'w{i}_{s}'))
                if i < 2: k.tube('body', [(q * c_[0], c_[1], c_[2]), (q * f_[0], f_[1], f_[2])], [.045, .015], seg=5, **one(f'w{i}_{s}'))
            k.lathe('gold', [(.04, 0), (0, .2)], at=(q * W[1][0], W[1][1] + .03, W[1][2] + .05), rot=(.6, 0, 0), seg=5, **one('w1_' + s))
        flap = dict(up=.7, dn=-.55)
    pk.mesh(name, k.done(ao=.35), skin=True)
    def wings(Q, a, fold=0.):
        """a: where in the beat"""
        up = flap['dn'] + (flap['up'] - flap['dn']) * (.5 + .5 * math.cos(a)); lag = .5 + .5 * math.cos(a - .9); lag2 = .5 + .5 * math.cos(a - 1.7)
        for s, q in (('l', 1), ('r', -1)): b.turn(Q, 'w0_' + s, z=q * up * (1 - fold), x=.14 * S(a) * (1 - fold), y=q * .9 * fold); b.turn(Q, 'w1_' + s, z=q * (.35 - .75 * lag) * (1 - fold) if True else 0, y=q * .5 * fold); b.turn(Q, 'w2_' + s, z=q * (.35 - .8 * lag2) * (1 - fold), y=q * .4 * fold)
    def beat(nm, n, lean, rounds=1, glide=0., tuck=.3, **mo):
        Q, P = b.frames(n)
        for i in range(n):
            u = i / (n - 1); a = u * T2 * rounds; wings(Q[i], a); P[i, 1, 1] += .14 * S(a + .4); b.turn(Q[i], 'body', x=lean + .05 * S(a)); b.turn(Q[i], 'neck', x=-lean * .5 - .07 * S(a)); b.turn(Q[i], 'head', x=-lean * .4 - .03 * S(a - .6))
            for j, t in enumerate(('tail1', 'tail2', 'tail3')): b.turn(Q[i], t, x=.1 * S(a - 1 - j * .9) * (1.6 if dragon else .6) - lean * .3 * (j == 0), y=.12 * S(u * T2 - j) * dragon)
            for s in 'lr': b.turn(Q[i], 'leg_' + s, x=tuck + .1 * S(a)); b.turn(Q[i], 'claw_' + s, x=tuck * .8)
        pk.clip(name, nm, 24, Q, P, **mo)
    beat('Idle', 25, -.05, tuck=.1); beat('Walk', 21, .14, tuck=.8, go=3.2)
    n = 26; Q, P = b.frames(n)
    for i in range(n):
        t = i / 24; d = float(key(t, [(0, 0), (.24, -1), (.42, 1), (.6, .7), (1.05, 0)])); wings(Q[i], t / 1.04 * T2)
        b.turn(Q[i], 'body', x=-.5 * max(0, d) * (not dragon) + .25 * min(0, d)); P[i, 1, 2] += .5 * d * (not dragon); P[i, 1, 1] += .3 * max(0, -d) - .25 * max(0, d) * (not dragon); b.turn(Q[i], 'neck', x=-.45 * max(0, -d) + .5 * max(0, d)); b.turn(Q[i], 'head', x=.25 * max(0, -d) - .2 * max(0, d)); b.turn(Q[i], 'jaw', x=.7 * float(key(t, [(0, 0), (.3, .2), (.4, 1), (.75, .8), (.95, 0), (1.1, 0)])))
        for s in 'lr': b.turn(Q[i], 'leg_' + s, x=.3 - (1.5 * max(0, d)) * (not dragon)); b.turn(Q[i], 'claw_' + s, x=.3 * max(0, -d) - .2 * max(0, d))
        for j, tt in enumerate(('tail1', 'tail2', 'tail3')): b.turn(Q[i], tt, x=.2 * d)
    pk.clip(name, 'Attack', 24, Q, P, hit=.42); n = 34; Q, P = b.frames(n)
    for i in range(n): t = i / 24; d = float(key(t, [(0, 0), (.7, 1), (1.45, 1)])); wings(Q[i], t * 3 + 1, min(1, d * 1.05)); P[i, 1, 1] += -.75 * d; b.turn(Q[i], 'body', x=.35 * d - .3 * d * d, z=.55 * d); b.turn(Q[i], 'neck', x=.55 * d); b.turn(Q[i], 'head', x=.2 * d, z=.3 * d); [b.turn(Q[i], tt, x=.12 * d, y=.25 * d) for tt in ('tail1', 'tail2', 'tail3')]; [b.turn(Q[i], 'leg_' + s, x=1.0 * d) for s in 'lr']
    pk.clip(name, 'Fall', 24, Q, P)
def make(pk): horse(pk); hunter(pk, 'wolf', False); hunter(pk, 'lion', True); cow(pk); flyer(pk, 'eagle', False); flyer(pk, 'dragon', True)
