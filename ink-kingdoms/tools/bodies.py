"""Bodies and clothes, sculpted in metres on a man of 1.82 who stands with his arms half raised (that bends best). x is to the left, z forwards."""
import math, numpy as np
from sculpt import *
ARM = math.radians(48)                                                     # how far the arms hang down
SHO = np.array([.198, 1.480, -.012]); UP, LO, HA = .300, .262, .088        # shoulder, lengths: upper arm, lower arm, wrist to the middle of the grip
DIR = np.array([math.cos(ARM), -math.sin(ARM), 0.]); ELB = SHO + DIR * UP; WRI = ELB + DIR * LO; PALM = np.array([-math.sin(ARM), -math.cos(ARM), 0.])      # the palm faces down and in
HIP = np.array([.094, .945, -.004]); KNE = np.array([.099, .505, .008]); ANK = np.array([.102, .085, -.022]); TOE = np.array([.112, .022, .115]); NECK = np.array([0, 1.583, -.004]); CHIN = 1.585          # where the head's own 0 is
arm = lambda u, side=0., front=0.: SHO + DIR * (UP + LO) * u - PALM * side + np.array([0, 0, front])         # a place along the arm: u 0 is the shoulder, .534 the elbow, 1 the wrist
def torso(k, big=1.):
    k.tag = 'chest'; E, L, B = k.egg, k.limb, k.both
    E((0, 1.345, -.008), (.162, .165, .106), .0); E((0, 1.15, .0), (.130, .15, .092), .06); E((0, 1.00, -.006), (.140, .105, .098), .06, tag='hips')
    B(lambda k: (k.egg((.075, 1.385, .052), (.090, .066, .046), .045, turn=(.1, .35, -.15)),                                                               # chest muscles
                 k.egg((.118, 1.29, -.040), (.066, .140, .062), .05, turn=(0, 0, -.20)),                                                                      # the back's wings
                 k.limb((.03, 1.560, -.035), (.170, 1.505, -.022), .032, .038, .045), k.egg((.078, 1.475, -.060), (.082, .07, .045), .05),                    # shoulders and shoulder blades
                 k.limb((.018, 1.482, .040), (.165, 1.505, .010), .016, .018, .04),                                                                            # collar bones
                 k.egg((.100, 1.09, .010), (.034, .06, .065), .05), k.egg((.064, .965, -.058), (.072, .080, .066), .04, tag='hips')))                         # flanks and seat
    L((0, 1.50, -.035), (0, 1.60, -.032), .062, .057, .05, flat=.95, tag='neck')
def limbs(k, bulk=1.):
    def a(k):
        k.tag = 'arm'; k.egg(arm(.03, .004), (.070 * bulk, .072 * bulk, .068 * bulk), .05); k.limb(arm(.05), arm(.5), .056 * bulk, .043 * bulk, .03); k.egg(arm(.34, 0, .018), (.055, .040 * bulk, .036 * bulk), .03, turn=(0, 0, -ARM)); k.egg(arm(.30, 0, -.024), (.075, .038 * bulk, .034 * bulk), .03, turn=(0, 0, -ARM))
        k.limb(arm(.5), arm(1.0), .042 * bulk, .0285, .02); k.egg(arm(.66, .006, .004), (.072, .038 * bulk, .042 * bulk), .03, turn=(0, 0, -ARM))
    def l(k):
        k.tag = 'leg'; k.limb(HIP + [.002, -.01, 0], KNE, .088 * bulk, .055, .05); k.egg(HIP + [.012, -.19, .024], (.066 * bulk, .17, .062 * bulk), .04); k.egg(HIP + [.0, -.18, -.028], (.062 * bulk, .17, .055), .04); k.egg(KNE + [0, .01, .024], (.040, .045, .032), .03)
        k.limb(KNE, ANK, .054, .038, .04); k.egg(KNE + [.003, -.13, -.036], (.048 * bulk, .11, .046 * bulk), .035)
    k.both(a); k.both(l)
def hand(k, glove=0.):
    """a fist round a bar 3 cm thick that points forwards; also fine when it holds nothing"""
    g = glove; f = DIR; p = PALM; z = np.array([0, 0, 1.]); O = WRI; at = lambda a, b, c: O + f * a + p * b + z * c          # along the fingers, towards the palm, forwards (to the thumb)
    k.tag = 'hand'; k.limb(at(-.03, 0, 0), at(.02, 0, 0), .0275 + g, .029 + g, .0, flat=.95); k.box(at(.050, .000, .0), (.036 + g, .0155 + g, .038 + g), .018, turn=(0, 0, -ARM), round=.014)
    for i, (w, L0) in enumerate(((.031, .94), (.0105, 1.0), (-.0105, .96), (-.030, .82))):
        r = .0102 + g - .0006 * abs(i - 1.2); P = [at(.083, -.002, w), at(.083 + .030 * L0, .012, w), at(.083 + .029 * L0, .040 * L0, w), at(.083 + .006, .053 * L0, w * .98), at(.083 - .012, .046 * L0, w * .97)]; k.path(P, [r * 1.08, r, r * .97, r * .92, r * .82], .004)
    k.path([at(.018, .012, .032), at(.040, .030, .047), at(.066, .050, .046), at(.088, .058, .036)], [.0155 + g, .0140 + g, .0118 + g, .0095 + g], .010)
# ---------- laying things exactly onto a shape ----------
from kit import Kit, hexc, PI
UPY = np.array([0, 1., 0])
class Wrap(Kit):
    """a Kit that knows the shape underneath (a Clay): bands, straps, plates and buttons follow it. Angles go round from the front: 0 front, 90 left, 180 back"""
    def __init__(s, clay): super().__init__(); s.on = clay
    def spot(s, a, y, off=0., cx=0., cz=-.005):
        """on the chest or hips: angle in degrees, height"""
        a = np.radians(np.asarray(a, float)); y = np.asarray(y, float); a, y = np.broadcast_arrays(a, y); D = np.stack([np.sin(a), 0 * a, np.cos(a)], -1).reshape(-1, 3); O = np.stack([0 * a + cx, y, 0 * a + cz], -1).reshape(-1, 3); q = np.where(O[:, 1] > .84, .25, .34); return (s.on.out(O, D, q) + D * off).reshape(a.shape + (3,))
    def limbspot(s, which, u, a, off=0.):
        """on the left arm or leg. u: how far along (arm: 0 shoulder, 1 wrist; leg: 0 hip, .5 knee, 1 ankle), a: degrees round it (0 front, 90 outside)"""
        a = np.radians(np.asarray(a, float)); u = np.asarray(u, float); a, u = np.broadcast_arrays(a, u)
        if which == 'arm': O = np.stack([arm(x) for x in u.reshape(-1)]); f, o = np.array([0, 0, 1.]), -PALM
        else: O = np.stack([HIP + (KNE - HIP) * min(1, x * 2) + (ANK - KNE) * max(0, x * 2 - 1) for x in u.reshape(-1)]); f, o = np.array([0, 0, 1.]), np.array([1., 0, 0])
        b = a.reshape(-1); D = np.cos(b)[:, None] * f + np.sin(b)[:, None] * o; off = np.broadcast_to(np.asarray(off, float), a.shape + (1,)).reshape(-1, 1) if np.ndim(off) == 3 else off; far = .17 if which == 'arm' else np.clip((O[:, 0] - .002) / np.maximum(1e-6, -D[:, 0]), .01, .17) * (D[:, 0] < 0) + .17 * (D[:, 0] >= 0); return (s.on.out(O, D, far) + D * off).reshape(a.shape + (3,))
    def sheet(s, c, P, th=.006, loop=False, **k):
        """P: rows of places (rows x along x 3): a thick band of cloth or metal"""
        P = np.asarray(P, float); R, N = P.shape[:2]
        if loop: P = np.concatenate([P, P[:, :1]], 1); N += 1
        n = np.zeros_like(P); du = P[:, np.minimum(np.arange(N) + 1, N - 1)] - P[:, np.maximum(np.arange(N) - 1, 0)]; dv = P[np.minimum(np.arange(R) + 1, R - 1)] - P[np.maximum(np.arange(R) - 1, 0)]
        if loop: du[:, 0] = du[:, -1] = P[:, 1] - P[:, -2]
        n = np.cross(dv, du); n /= np.maximum(1e-9, np.linalg.norm(n, axis=-1, keepdims=True)); mid = P.reshape(-1, 3).mean(0); 
        if (n * (P - s.axis(P))).sum() < 0: n = -n
        up = P + n * th; V = np.concatenate([up.reshape(-1, 3), P.reshape(-1, 3)]); o = R * N; I = lambda i, j: i * N + j; F = []
        for i in range(R - 1):
            for j in range(N - 1): F.append([I(i, j), I(i, j + 1), I(i + 1, j + 1), I(i + 1, j)])
        edge = ([] if th < .0045 else [(I(0, j), I(0, j + 1)) for j in range(N - 1)] + [(I(R - 1, j + 1), I(R - 1, j)) for j in range(N - 1)]) + ([] if loop or th < .0045 else [(I(i, N - 1), I(i + 1, N - 1)) for i in range(R - 1)] + [(I(i + 1, 0), I(i, 0)) for i in range(R - 1)])
        F += [[b, a, a + o, b + o] for a, b in edge]; f0 = F[0]; nn = np.cross(V[f0[1]] - V[f0[0]], V[f0[2]] - V[f0[0]])
        if nn @ n.reshape(-1, 3)[f0[0]] < 0: F = [f[::-1] for f in F]
        return s.put(V, F, c, smooth=k.pop('smooth', 40), grad=k.pop('grad', .10), **k)
    def axis(s, P): q = P.copy(); m = np.abs(P[..., 0]).mean(); q[..., 0] = P[..., 0].mean() if m > .09 and np.abs(P[..., 0]).min() > .03 and P[..., 0].std() < .09 else 0; q[..., 2] = -.005; return q if s._ax is None else s._ax(P)
    _ax = None
    def belt(s, c, y0, y1, off=.004, th=.006, a0=0, a1=360, n=28, tilt=0., rows=2, **k):
        full = a1 - a0 >= 359; A = np.linspace(a0, a1, n + 1)[:n if full else None]; Y = np.linspace(y0, y1, rows); return s.sheet(c, s.spot(A[None], Y[:, None] + tilt * np.cos(np.radians(A[None])), off), th, loop=full, **k)
    def cuff(s, c, which, u0, u1, off=.003, th=.006, n=12, a0=0, a1=360, flare=0., rows=2, both=True, slant=0., **k):
        full = a1 - a0 >= 359; A = np.linspace(a0, a1, n + 1)[:n if full else None]; U = np.linspace(u0, u1, rows); P = s.limbspot(which, U[:, None] + slant * np.cos(np.radians(A[None])), A[None], off + np.linspace(0, flare, rows)[:, None, None] * 1.)
        def f(k_):
            s._ax = (lambda P: np.stack([arm(float(np.clip((p - SHO) @ DIR / (UP + LO), -.2, 1.2))) for p in P.reshape(-1, 3)]).reshape(P.shape)) if which == 'arm' else (lambda P: np.stack([np.full(P.shape[:-1], .1), P[..., 1], np.full(P.shape[:-1], -.005)], -1)); s.sheet(c, P, th, loop=full, **dict(k)); s._ax = None
        s.both(f) if both else f(s); return s
    def onto(s, Q, off=0.):
        """pushes places onto the cloth: straight out from the middle of the body, and upwards on the shoulders"""
        Q = np.asarray(Q, float).reshape(-1, 3); u = soft(1.43, 1.505, Q[:, 1]); O = np.stack([Q[:, 0] * u, Q[:, 1] * (1 - u) + 1.40 * u, np.full(len(Q), -.010)], 1); D = Q - O; D /= np.maximum(1e-9, np.linalg.norm(D, axis=1, keepdims=True)); return s.on.out(O, D, .30) + D * off
    def strap(s, c, pts, w=.035, off=.004, th=.005, n=5, **k):
        """a strap lying on the body through (angle, height) points. Above 1.475 it goes over the shoulder"""
        K = []
        for a, y in pts:
            if y < 1.475 or abs(a) < 20: K.append(s.spot(a, y)); continue
            t = math.radians(np.interp(abs(a), [25, 62, 90, 120, 160], [42, 90, 95, 125, 150])); X = math.copysign(.112, a if abs(a) < 181 else -a); K.append(s.on.out(np.array([[X, 1.40, -.012]]), np.array([[0, math.sin(t), math.cos(t)]]), .30)[0])
        K = np.array(K); P = []; m = len(K); cr = lambda p, q, r, t_, u: .5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - t_) * u * u + (3 * q - p - 3 * r + t_) * u ** 3)
        for i in range(m - 1): P += [cr(K[max(i - 1, 0)], K[i], K[i + 1], K[min(i + 2, m - 1)], j / n) for j in range(n)]
        P = s.onto(np.array(P + [K[-1]]), off); d = np.gradient(P, axis=0); d /= np.maximum(1e-9, np.linalg.norm(d, axis=1, keepdims=True)); u = soft(1.43, 1.505, P[:, 1])[:, None]; o = (P - [0, 0, -.005]) * [1, 0, 1]; o /= np.maximum(1e-9, np.linalg.norm(o, axis=1, keepdims=True)); o = o * (1 - u) + np.array([0, 1., 0]) * u; side = np.cross(d, o); side /= np.maximum(1e-9, np.linalg.norm(side, axis=1, keepdims=True))
        return s.sheet(c, np.array([s.onto(P + side * w * q, off) for q in (-.5, .5)]), th, **k)
    def stud(s, c, a, y, r=.008, h=.005, **k): p = s.spot(a, y); d = np.array([math.sin(math.radians(a)), 0, math.cos(math.radians(a))]); return s.cyl(c, tuple(p + d * h * .5), r, h, rot=(PI / 2, math.radians(a), 0), seg=7, b=.002, **k)
    def pouch(s, c, a, y, size, out=.0, flap=None, r=.008, rz=0, **k):
        """a pocket or pouch standing on the surface"""
        p = s.spot(a, y); d = np.array([math.sin(math.radians(a)), 0, math.cos(math.radians(a))]); q = p + d * (size[2] * .5 - .004 + out); s.box(c, tuple(q), size, r=r, rot=(0, math.radians(a), rz), **k)
        if flap: s.box(flap, tuple(q + [0, size[1] * .30, 0] + d * .003), (size[0] * 1.06, size[1] * .42, size[2] * 1.06), r=r * .8, rot=(0, math.radians(a), rz))
        return s
# ---------- how cloth and skin follow the bones ----------
BONES = ['root', 'hips', 'spine', 'chest', 'upperarm.l', 'lowerarm.l', 'wrist.l', 'hand.l', 'handslot.l', 'upperarm.r', 'lowerarm.r', 'wrist.r', 'hand.r', 'handslot.r', 'head', 'upperleg.l', 'lowerleg.l', 'foot.l', 'toes.l', 'upperleg.r', 'lowerleg.r', 'foot.r', 'toes.r']
BI = {b: i for i, b in enumerate(BONES)}; _T = Clay(); torso(_T); _T2 = Clay(); limbs(_T2); _T2.p = [p for p in _T2.p if p[2][1] > 1.0]
def follow(V, skirt=.95, loose=1., sleeve=True, neck=True, legs=True):
    """weights for each corner"""
    n = len(V); W = np.zeros((n, 23)); x, y, z = V.T; L = x >= 0; Q = V * [[1, 1, 1]]; Q = np.stack([np.abs(x), y, z], 1); u = (Q - SHO) @ DIR; ur = u / (UP + LO)
    dt = _T.at(Q); da = _T2.at(Q); arm_ = soft(-.030, .030, dt - da) * soft(-.045, .05, u) if sleeve else np.zeros(n); arm_ = np.where(y < .80, 0, arm_)
    lo = soft(-.035, .035, u - UP); ha = soft(-.016, .012, u - UP - LO)
    body = 1 - arm_; hip = soft(1.10, .98, y); ch = soft(1.10, 1.26, y); hd = soft(1.555, 1.612, y) if neck else 0 * y; leg = soft(.985, .84, y) * skirt * body if legs else 0 * y; kn = soft(KNE[1] + .05, KNE[1] - .05, y); ft = soft(ANK[1] + .045, ANK[1] - .005, y); to = soft(.055, .085, z) * ft; sl = soft(-.05 * loose, .05 * loose, x)
    W[:, BI['hips']] = body * hip - leg; W[:, BI['spine']] = body * (1 - hip) * (1 - ch); W[:, BI['chest']] = body * ch * (1 - hd); W[:, BI['head']] = body * ch * hd
    for s, k in (('l', sl), ('r', 1 - sl)):
        m = L if s == 'l' else ~L; W[:, BI['upperarm.' + s]] = arm_ * m * (1 - lo); W[:, BI['lowerarm.' + s]] = arm_ * m * lo * (1 - ha); W[:, BI['wrist.' + s]] = arm_ * m * lo * ha
        W[:, BI['upperleg.' + s]] = leg * k * (1 - kn); W[:, BI['lowerleg.' + s]] = leg * k * kn * (1 - ft); W[:, BI['foot.' + s]] = leg * k * kn * (ft - to); W[:, BI['toes.' + s]] = leg * k * kn * to
    return np.maximum(W, 0)
def fold(*fs): return lambda x, y, z: sum(f(x, y, z) for f in fs)
def creases(amp=.004, seed=0):
    """wrinkles at the elbows, the waist and the knees"""
    def f(x, y, z):
        ax = np.abs(x); u = ((ax - SHO[0]) * DIR[0] + (y - SHO[1]) * DIR[1]); isarm = (ax > .24) | ((ax > .2) & (y < 1.36)); g = lambda v, c, w: np.exp(-((v - c) / w) ** 2); w = .6 * g(u, UP, .07) + .5 * g(u, UP + LO - .03, .05) + .35 * g(u, .12, .07)
        a = isarm * w * np.sin(u * 150 + 2.2 * np.sin(z * 60 + seed) + ax * 9); b = (~isarm) * (.55 * g(y, 1.13, .07) * np.sin(y * 130 + 2.5 * np.sin(x * 26 + z * 20 + seed)) + .6 * g(y, .50, .07) * np.sin(y * 130 + 3 * np.sin(x * 40 + z * 40)) + .5 * g(y, .19, .07) * np.sin(y * 150 + 3 * np.sin(x * 50 + z * 30)) + .35 * g(y, .88, .06) * np.sin(y * 90 + ax * 60)); return amp * (a + b)
    return f
def pleats(n, amp, y0, y1, phase=0.): return lambda x, y, z: amp * np.sin(np.arctan2(x, z + .005) * n + phase + .6 * np.sin(y * 14)) * np.clip((y0 - y) / (y0 - y1), 0, 1) * (np.abs(x) < .46)
# ---------- clay clothes ----------
def torso_cloth(k, c, t=.010, neck=1.53):
    """the chest in cloth t thick"""
    p = len(k.p); torso(k); k.tag = c
    k.p = k.p[:p] + [(a, R, C, (A + [t, t, t, 0] if a == 0 else A + [t, t, 0, 0]), K, o, 0) for a, R, C, A, K, o, w in k.p[p:]]; k.tags.append(c) if c not in k.tags else 0; w = k.tags.index(c); k.p = k.p[:p] + [q[:6] + (w,) for q in k.p[p:]]; k.limb((0, neck + .02, -.030), (0, neck + .3, -.030), .060, .30, .008, o=-1)
def sleeves(k, c, t=.012, end=.97, flare=0., elbow=0.):
    def f(k): k.egg(arm(.03, .0), (.062 + t, .060 + t, .060 + t), .045, tag=c); k.limb(arm(.05), arm(.5), .051 + t, .042 + t + elbow, .03, tag=c); k.limb(arm(.5), arm(end), .043 + t + elbow, .032 + t + flare, .02, tag=c); k.box(arm(end + .1), (.0562, .2, .2), .002, turn=(0, 0, -ARM), o=-1, round=.001)
    k.both(f)
def skirt(k, c, y1, r=.05, t=.012, top=1.03, split=None, flat=.82):
    """cloth hanging from the waist down to y1, r wider at the hem"""
    k.limb((0, y1, -.004), (0, top, -.004), .158 + r, .135 + t, .03, flat=flat, tag=c); k.egg((0, .97, -.01), (.150 + t, .10, .118 + t), .03, tag=c); k.box((0, y1 - .25, 0), (.6, .25, .6), .004, o=-1, round=.002)
    if split is not None: [k.box((x, y1, z), (w, h, d), .006, o=-1, round=.004) for x, z, w, h, d in split]
def legs(k, c, t=.010, end=.06, low=.0, baggy=0., shoe='boots', sole=True, high=0.):
    """trousers, and boots that reach up to high"""
    def f(k): k.limb(HIP + [.004, .01, 0], KNE + [0, .0, 0], .090 + t, .058 + t + baggy, .05, tag=c); k.egg(HIP + [.006, -.17, .0], (.068 + t + baggy, .18, .070 + t + baggy), .04, tag=c); k.limb(KNE + [0, .01, 0], ANK * [1, 0, 1] + [0, max(end, .08) + .02, 0], .056 + t + baggy, .044 + t + low, .04, tag=c)
    k.both(f); k.box((0, .585, 0), (.007, .265, .3), .012, o=-1, round=.002); k.egg((0, .985, -.008), (.143 + t, .09, .104 + t), .05, tag=c); k.both(lambda k: k.egg((.062, .955, -.055), (.074 + t, .082, .066 + t), .04, tag=c))
    if high: k.both(lambda k: k.box((.1, high * .5 - .3, 0), (.14, high * .5 + .3, .2), .004, o=-1, round=.002))
def boot(k, c='boots', high=.0, fat=.0, toe=0., t=.0):
    def f(k):
        k.egg((.108, .040, .045), (.046 + fat, .046 + fat, .098 + fat), .02, turn=(0, .09, 0), tag=c); k.egg((.103, .060, -.035), (.040 + fat, .055, .050 + fat), .03, tag=c); k.egg((.113, .032, .105), (.044 + fat, .032 + fat, .052 + fat), .02, turn=(0, .12, 0), tag=c); k.limb((.102, .07, -.022), (.101, .17, -.018), .043 + fat, .045 + fat + t, .03, tag=c)
        if high > .2: k.limb((.101, .17, -.018), KNE + [.002, high - KNE[1] - .0, -.012], .044 + fat + t, .061 + fat + t, .03, tag=c); k.egg((.102, .37, -.030), (.052 + t, .10, .050 + t), .03, tag=c)
        if toe: k.path([(.114, .035, .13), (.117, .050, .165), (.117, .085, .178)], [.024, .016, .005], .012, tag=c)
        k.box((.11, -.04, .03), (.12, .0405, .3), .003, o=-1, round=.001); 
    k.both(f)
def soles(k, c='#1b1814', fat=.0): k.both(lambda k: k.ext(c, [(.108 + x * (1 + fat * 6), z) for x, z in ((-.040, -.075), (.030, -.078), (.040, -.02), (.052, .06), (.050, .12), (.022, .158), (-.018, .152), (-.038, .10), (-.036, .02))], .018, at=(0, .009, 0), rot=(PI / 2, 0, 0)) if False else k.box(c, (.110, .010, .036), (.088 + fat * 2, .020, .228 + fat * 2), r=.008, rot=(0, .09, 0)))
