"""The skeleton and every animation of people. A pose says where hips, feet, chest, head and hands are; arms and legs are worked out from that.
   Game sizes (a man is 2.18 tall). Hand places are measured from the chest: x left, y up, z forwards (shoulders .24 out and .25 up, eyes .52 up, belt -.26).
   A hand holds a bar: b is where the thumb's end of the bar points (a blade goes that way), d where the back of the hand points, aim where a gun points."""
import math, numpy as np
import bodies as B
S = 1.2; PI = math.pi
BONES = B.BONES + ['string', 'arrow', 'cape1', 'cape2', 'cape3']; I = {b: i for i, b in enumerate(BONES)}
PAR = [BONES.index(p) if p else -1 for p in '- root hips spine chest upperarm.l lowerarm.l wrist.l hand.l chest upperarm.r lowerarm.r wrist.r hand.r chest hips upperleg.l lowerleg.l foot.l hips upperleg.r lowerleg.r foot.r handslot.l chest chest cape1 cape2'.replace('-', '').split(' ')]
ARM_ = [f'{b}' for b in ('upperarm', 'lowerarm', 'wrist', 'hand', 'handslot')]
def unit(v): v = np.array(v, float); return v / max(1e-9, np.linalg.norm(v))
def Rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def ypr(p=0, y=0, r=0): return Ry(y) @ Rx(p) @ Rz(r)
def m2q(M):
    t = np.trace(M)
    if t > 0: s = math.sqrt(t + 1) * 2; return np.array([(M[2, 1] - M[1, 2]) / s, (M[0, 2] - M[2, 0]) / s, (M[1, 0] - M[0, 1]) / s, s / 4])
    i = int(np.argmax(np.diag(M))); j, k = (i + 1) % 3, (i + 2) % 3; s = math.sqrt(max(1e-12, M[i, i] - M[j, j] - M[k, k] + 1)) * 2; q = np.zeros(4); q[i] = s / 4; q[j] = (M[j, i] + M[i, j]) / s; q[k] = (M[k, i] + M[i, k]) / s; q[3] = (M[k, j] - M[j, k]) / s; return q
def between(a, b):
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b
    if c < -.9999: return -np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
SLOT = np.stack([[-1., 0, 0], [0, 0, 1.], [0, 1., 0]], 1)                       # a grip at rest (arms out, palms down): x, the bar (y), the back of the hand (z)
m = lambda p: np.array(p, float) * S
def rest():
    """where the bones are with the arms straight out"""
    T = {'root': (0, 0, 0), 'hips': (0, .95, 0), 'spine': (0, 1.08, 0), 'chest': (0, 1.27, 0), 'head': (0, 1.60, -.010)}; x, y, z = B.SHO
    for s, k in (('l', 1), ('r', -1)):
        T.update({'upperarm.' + s: (k * x, y, z), 'lowerarm.' + s: (k * (x + B.UP), y, z), 'wrist.' + s: (k * (x + B.UP + B.LO), y, z), 'hand.' + s: (k * (x + B.UP + B.LO + .03), y, z), 'handslot.' + s: (k * (x + B.UP + B.LO + .066), y - .032, z)})
        T.update({a + s: (k * p[0], p[1], p[2]) for a, p in (('upperleg.', B.HIP), ('lowerleg.', B.KNE), ('foot.', B.ANK), ('toes.', (B.ANK[0] + .006, .025, .062)))})
    T['string'] = T['handslot.l']; T['arrow'] = T['chest']; T['cape1'] = (0, 1.50, -.125); T['cape2'] = (0, 1.10, -.185); T['cape3'] = (0, .66, -.215); return np.array([m(T[b]) for b in BONES])
W0 = rest(); R0 = np.array([SLOT if b.startswith('handslot') or b == 'string' else np.eye(3) for b in BONES]); t0 = np.array([W0[i] if p < 0 else R0[p].T @ (W0[i] - W0[p]) for i, p in enumerate(PAR)]); q0 = np.array([m2q(R0[i] if p < 0 else R0[p].T @ R0[i]) for i, p in enumerate(PAR)])
def bind():
    """the sculpted pose: arms half down. Turned into the matrices that take a corner from there into its bone"""
    out = []
    for i, b in enumerate(BONES):
        R, p = R0[i].copy(), W0[i].copy()
        if b.split('.')[0] in ARM_ or b == 'string': k = 1 if b.endswith('.l') or b == 'string' else -1; c = W0[I['upperarm.l' if k > 0 else 'upperarm.r']]; Q = Rz(-k * B.ARM); R = Q @ R; p = Q @ (p - c) + c
        M = np.eye(4); M[:3, :3] = R.T; M[:3, 3] = -R.T @ p; out.append(M.T.reshape(-1))
    return np.array(out)
UPL, LOL = np.linalg.norm(W0[I['lowerleg.l']] - W0[I['upperleg.l']]), np.linalg.norm(W0[I['foot.l']] - W0[I['lowerleg.l']]); UPA, LOA = B.UP * S, B.LO * S; ANKY = W0[I['foot.l']][1]
# ---------- a pose ----------
ZERO = dict(H=(0, 0, 0), HR=(0, 0, 0), S=(0, 0, 0), N=(0, 0, 0), FL=(.13, .02, 0, 0, .18), FR=(-.13, .02, 0, 0, -.18), string=(0, 0, 0), cape=(0, 0, 0), nock=0.)
# hands: p place, b bar, d back of the hand, e elbow. Instead of these, L may be { on: how far along R's bar } or { gun: how far along R's gun }
HANG = dict(R=dict(p=(-.31, -.40, .04), b=(.10, -.12, 1), d=(-1, 0, .15)), L=dict(p=(.31, -.40, .04), b=(-.10, -.12, 1), d=(1, 0, .15)))
def hand_frame(h, side):
    if 'aim' in h: x = unit(h['aim']); y = np.array(h.get('up', (0, 1, 0)), float); y = unit(y - x * (y @ x)); return np.stack([x, y, np.cross(x, y)], 1)
    y = unit(h['b']); z = np.array(h['d'], float); z = unit(z - y * (z @ y)); return np.stack([np.cross(y, z), y, z], 1)
def level(p):
    """hands given with w=1 are measured as if the chest looked straight ahead"""
    C = ypr(*p['HR']) @ ypr(*[q * .45 for q in p['S']]) @ ypr(*[q * .55 for q in p['S']]); out = dict(p)
    for s in 'RL':
        h = p[s]
        if h.get('w'): out[s] = {**{k: v for k, v in h.items() if k != 'w'}, **{k: tuple(C.T @ np.array(h[k], float)) for k in ('p', 'b', 'd', 'aim', 'up', 'e') if k in h}}
    return out
def resolve(pose):
    """both hands as (place, directions, elbow)"""
    R = pose['R']; rp, rf = np.array(R['p'], float), hand_frame(R, 'r'); L = pose['L']
    if 'on' in L: p = rp + rf[:, 1] * L['on']; b = rf[:, 1] * L.get('way', 1); d = np.array(L.get('d', (.6, .2, .6)), float); f = hand_frame(dict(b=b, d=d), 'l')
    elif 'gun' in L: a = rf[:, 0]; p = rp + a * L['gun'] + rf[:, 1] * L.get('dy', .035); f = hand_frame(dict(b=a * L.get('way', 1), d=L.get('d', -rf[:, 1] * .8 + np.array([.75, 0, 0]))), 'l')
    else: p, f = np.array(L['p'], float), hand_frame(L, 'l')
    return dict(r=(rp, rf, np.array(R.get('e', (-.75, -.8, -.45)), float)), l=(p, f, np.array(L.get('e', (.75, -.8, -.45)), float)))
def nlerp(A, C, u):
    M = A * (1 - u) + C * u; y = unit(M[:, 1]); x = M[:, 0] - y * (M[:, 0] @ y); n = np.linalg.norm(x)
    if n < .15: q = A if u < .5 else C; x = q[:, 0] - y * (q[:, 0] @ y)
    x = unit(x); return np.stack([x, y, np.cross(x, y)], 1)
def blend(a, b, u):
    out = {k: np.array(a[k], float) * (1 - u) + np.array(b[k], float) * u for k in ZERO}; A, C = resolve(a), resolve(b); out['hands'] = {}
    if ('on' in b['L'] or 'gun' in b['L']) and ('on' in a['L'] or 'gun' in a['L']):    # both hands stay on the weapon all the way
        rp = A['r'][0] * (1 - u) + C['r'][0] * u; rf = nlerp(A['r'][1], C['r'][1], u); k = 'on' if 'on' in b['L'] else 'gun'; mix = {k: a['L'].get(k, b['L'][k]) * (1 - u) + b['L'][k] * u}; [mix.__setitem__(q, b['L'][q]) for q in ('way', 'dy') if q in b['L']]; da, db = A['l'][1][:, 2], C['l'][1][:, 2]; mix['d'] = da * (1 - u) + db * u; f = resolve(dict(R=dict(p=rp, b=rf[:, 1], d=rf[:, 2]) if k == 'on' else dict(p=rp, aim=rf[:, 0], up=rf[:, 1]), L=mix)); out['hands'] = dict(r=(rp, rf, A['r'][2] * (1 - u) + C['r'][2] * u), l=(f['l'][0], f['l'][1], A['l'][2] * (1 - u) + C['l'][2] * u)); return out
    for s in 'rl': p0, f0, e0 = A[s]; p1, f1, e1 = C[s]; out['hands'][s] = (p0 * (1 - u) + p1 * u, nlerp(f0, f1, u), e0 * (1 - u) + e1 * u)
    return out
def solve(p):
    """a pose to bones"""
    if 'hands' not in p: p = dict(p, hands=resolve(p))
    n = len(BONES); R = [np.eye(3)] * n; T = [np.zeros(3)] * n; out = lambda b, M: R.__setitem__(I[b], M); H = ypr(*p['HR']); Hp = W0[I['hips']] + np.array(p['H']); out('hips', H); T[I['hips']] = Hp
    sp, sy, sr = p['S']; s1 = H @ ypr(sp * .45, sy * .45, sr * .45); T[I['spine']] = Hp + H @ t0[I['spine']]; out('spine', s1); T[I['chest']] = T[I['spine']] + s1 @ t0[I['chest']]; C = s1 @ ypr(sp * .55, sy * .55, sr * .55); out('chest', C); ct = T[I['chest']]; T[I['head']] = ct + C @ t0[I['head']]; out('head', ypr(*p['N']) if not p.get('limp') else C @ ypr(*p['N'])); T[0] = np.zeros(3)
    for s, k in (('l', 1), ('r', -1)):
        x, z, up, pitch, yaw = p['FL' if s == 'l' else 'FR']; u, l, f, to = (I[f'{b}.{s}'] for b in ('upperleg', 'lowerleg', 'foot', 'toes')); F = Ry(yaw) @ Rx(pitch); ball = .135; an = np.array([x, ANKY + up + ball * math.sin(max(0, pitch)) * .9 + .05 * max(0, -math.sin(pitch)), z]) + Ry(yaw) @ np.array([0, 0, ball * (1 - math.cos(pitch)) if pitch > 0 else 0]); St = Hp + H @ t0[u]; d = an - St; L = np.linalg.norm(d); kk = min(L, (UPL + LOL) * .9985); d = d / L; pole = H @ np.array([k * .18 + math.sin(yaw) * .5, 0, 1.]) if not p.get('knee') else H @ np.array([k * p['knee'][0], p['knee'][1], p['knee'][2]], float); nn = unit(pole - d * (pole @ d)); q = (UPL ** 2 + kk * kk - LOL ** 2) / (2 * kk); E = St + d * q + nn * math.sqrt(max(0, UPL ** 2 - q * q)); an = St + d * kk; side = unit(np.cross(nn, d)) * -1.
        def bone(a, b, rest): y = unit(b - a); base = between(rest, y); xa = base[:, 0]; w = unit(np.cross(d, nn)); w = w if w @ xa > 0 else -w; w = unit(w - y * (w @ y)); xa = unit(xa - y * (xa @ y)); ang = math.atan2(np.cross(xa, w) @ y, xa @ w); K = np.array([[0, -y[2], y[1]], [y[2], 0, -y[0]], [-y[1], y[0], 0]]); return (np.eye(3) + math.sin(ang) * K + (1 - math.cos(ang)) * K @ K) @ base
        T[u], T[l], T[f] = St, E, an; out(f'upperleg.{s}', bone(St, E, t0[l])); out(f'lowerleg.{s}', bone(E, an, t0[f])); out(f'foot.{s}', F); T[to] = an + F @ t0[to]; out(f'toes.{s}', Ry(yaw) @ Rx(min(pitch, 0) + max(0, pitch) * .15) if up < .03 else F)
        hp, hf, e = p['hands'][s]; u, l, w, h, g = (I[f'{b}.{s}'] for b in ARM_); G = C @ hf; pg = C @ hp + ct; Rw = G @ SLOT.T; pw = pg - Rw @ (t0[g] + t0[h]); Sh = ct + C @ t0[u]; d = pw - Sh; L = np.linalg.norm(d); kk = min(L, (UPA + LOA) * .9985); d = d / max(L, 1e-6)
        shrug = C @ np.array([0, .03, .02]) * np.clip((hp[1] - .25) * 2.2, 0, 1); Sh = Sh + shrug; d = pw - Sh; L = np.linalg.norm(d); kk = min(L, (UPA + LOA) * .9985); d = d / max(L, 1e-6); e = C @ unit(e); nn = unit(e - d * (e @ d)); q = (UPA ** 2 + kk * kk - LOA ** 2) / (2 * kk); E = Sh + d * q + nn * math.sqrt(max(0, UPA ** 2 - q * q)); pw = Sh + d * kk; ax = np.array([float(k), 0, 0])
        hinge = unit(np.cross(d, nn)) * k; Ru = np.eye(3)
        def turnto(y, h0):                                                     # the arm's own twist: the elbow bends around 'hinge'
            base = between(ax, y); up = base @ np.array([0, 1., 0]); w = unit(h0 - y * (h0 @ y)); ang = math.atan2(np.cross(up, w) @ y, up @ w); K = np.array([[0, -y[2], y[1]], [y[2], 0, -y[0]], [-y[1], y[0], 0]]); return (np.eye(3) + math.sin(ang) * K + (1 - math.cos(ang)) * K @ K) @ base
        yu, yl = unit(E - Sh), unit(pw - E); hin = unit(np.cross(yu, yl) if np.linalg.norm(np.cross(yu, yl)) > .08 else np.cross(d, nn) * 1.) * (1 if np.cross(yu, yl) @ np.cross(d, nn) >= 0 or True else 1); hin = hin * -k
        natural = turnto(yu, hin * 1.); Ru = natural; Rl = turnto(yl, hin); a1 = Rw @ np.array([0, 1., 0]); a1 = a1 - yl * (a1 @ yl); a2 = Rl @ np.array([0, 1., 0]); ang = math.atan2(np.cross(a2, unit(a1)) @ yl, a2 @ unit(a1)) if np.linalg.norm(a1) > .05 else 0; ang = np.clip(ang, -2.6, 2.6) * .55; K = np.array([[0, -yl[2], yl[1]], [yl[2], 0, -yl[0]], [-yl[1], yl[0], 0]]); Rl = (np.eye(3) + math.sin(ang) * K + (1 - math.cos(ang)) * K @ K) @ Rl
        au = Rl @ np.array([0, 1., 0]); T[u], T[l], T[w] = Sh, E, pw; out(f'upperarm.{s}', Ru); out(f'lowerarm.{s}', Rl); out(f'wrist.{s}', Rw); out(f'hand.{s}', Rw); T[h] = pw + Rw @ t0[h]; T[g] = T[h] + Rw @ t0[g]; out(f'handslot.{s}', Rw @ SLOT)
    i = I['string']; T[i] = T[I['handslot.l']] + R[I['handslot.l']] @ np.array(p['string'], float); out('string', R[I['handslot.l']])
    nk = float(p['nock']); a = I['arrow']; gl = R[I['handslot.l']]; bow = T[I['handslot.l']]; quiver = ct + C @ np.array([-.075, -.14, -.215])
    if nk > .01: tip = gl[:, 2]; hand = T[I['handslot.r']]; way = unit(tip * nk + C @ np.array([.1, 1., -.2]) * (1 - nk)); y = np.cross(way, [1., 0, 0]); y = unit(y); out('arrow', np.stack([np.cross(y, way), y, way], 1)); T[a] = hand
    else: way = C @ unit([-.25, 1, -.15]); y = unit(np.cross(way, C @ np.array([1., 0, 0]))); out('arrow', np.stack([np.cross(y, way), y, way], 1)); T[a] = quiver
    cp, cy, cr = p['cape']; M = C @ ypr(cp * .3 - sp * .35, cy * .3, cr * .3); T[I['cape1']] = ct + C @ t0[I['cape1']]; out('cape1', M); M2 = M @ ypr(cp * .45, cy * .5, cr * .4); T[I['cape2']] = T[I['cape1']] + M @ t0[I['cape2']]; out('cape2', M2); T[I['cape3']] = T[I['cape2']] + M2 @ t0[I['cape3']]; out('cape3', M2 @ ypr(cp * .45, cy * .6, cr * .5))
    Q = np.array([m2q(R[i] if p_ < 0 else R[p_].T @ R[i]) for i, p_ in enumerate(PAR)]); P = np.array([T[i] if p_ < 0 else R[p_].T @ (T[i] - T[p_]) for i, p_ in enumerate(PAR)]); return Q, P
# ---------- animations: poses at times ----------
EASE = {'s': lambda u: u * u * (3 - 2 * u), 'i': lambda u: u ** 2.4, 'o': lambda u: 1 - (1 - u) ** 2.4, 'l': lambda u: u, 'b': lambda u: (lambda v: 1 + 2.2 * v ** 3 + 1.2 * v * v)(u - 1)}
UPPER = ['spine', 'chest', 'head', *[f'{b}.{s}' for s in 'lr' for b in ARM_], 'string', 'arrow', 'cape1', 'cape2', 'cape3']; ARMS = [f'{b}.{s}' for s in 'lr' for b in ARM_] + ['string', 'arrow']; RIGHT = [b + '.r' for b in ARM_]; LEFT = [b + '.l' for b in ARM_]
class Maker:
    def __init__(s, pk): s.pk = pk; s.poses = {}
    def clip(s, name, L, f, only=None, fps=24, **more):
        """f(t) -> pose"""
        n = int(round(L * fps)) + 1; Q = np.zeros((n, len(BONES), 4)); P = np.zeros((n, len(BONES), 3))
        for i in range(n): Q[i], P[i] = solve(f(i / fps))
        if only: P[:, :] = np.where(np.isin(np.arange(len(BONES)), [I[b] for b in only])[None, :, None], P, t0[None]); more['mask'] = [I[b] for b in only]
        s.pk.clip('human', name, fps, Q, P, **more)
    def keys(s, name, ks, only=None, live=None, **more):
        """ks: (time, changes, easing). Each keeps what the one before had. live(t, pose): small extra life"""
        full = []; cur = {**ZERO, **HANG}
        for k in ks: cur = {**cur, **k[1]}; full.append((k[0], level(cur), k[2] if len(k) > 2 else 's'))
        L = full[-1][0]
        def f(t):
            i = max(0, min(len(full) - 2, sum(1 for k in full if k[0] <= t + 1e-9) - 1)); a, b = full[i], full[i + 1]; u = EASE[b[2]](min(1, max(0, (t - a[0]) / max(1e-6, b[0] - a[0])))); p = blend(a[1], b[1], u); return live(t, p) if live else p
        s.clip(name, L, f, only, **more)
def add(p, **k):
    for a, v in k.items(): p[a] = np.array(p[a], float) + np.array(v, float)
    return p
def lift(p, r=(0, 0, 0), l=(0, 0, 0)):
    for s, v in (('r', r), ('l', l)): a = p['hands'][s]; p['hands'][s] = (a[0] + np.array(v, float), a[1], a[2])
    return p
def breathe(L, deep=1., sway=1., look=0., seed=0.):
    """standing still is never quite still: breathing, weight going from foot to foot, a look around"""
    def f(t, p): a = 2 * PI * t / L; n = max(1, round(L / 2.6)); b = math.sin(a * n + seed); w = math.sin(a + seed); add(p, H=(.014 * sway * w, -.006 * sway * abs(w) - .002 * b, 0), HR=(0, .03 * sway * w, -.012 * sway * w), S=(-.018 * deep * b, -.02 * sway * w, .010 * sway * w), N=(.012 * b, look * (math.sin(a) + .35 * math.sin(2 * a + 1)) / 1.2, .02 * w), cape=(.03 * b + .04 * math.sin(a * 2), .03 * w, .03 * w)); return lift(p, (0, .006 * deep * b, 0), (0, .006 * deep * b, 0))
    return f
