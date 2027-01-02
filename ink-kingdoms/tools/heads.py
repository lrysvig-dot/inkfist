"""Faces. One sculpted head, in metres: y 0 is the chin, .235 the top of the skull, z forwards, x to the left. Every face is that head pulled into another shape (MORPHS)."""
import math, numpy as np
from sculpt import *
EYE = np.array([.0315, .1165, .0745]); ER = .0122
def head():
    k = Clay(); k.tag = 'skin'; E = k.egg; L = k.limb; B = k.both
    # skull
    E((0, .158, -.014), (.0735, .0755, .0935), 0, tag='skin'); E((0, .165, .028), (.064, .058, .062), .03); E((0, .135, -.05), (.066, .065, .055), .03)
    B(lambda k: k.egg((.058, .145, .018), (.018, .04, .04), .03))                                       # temples
    # face block and jaw
    E((0, .098, .03), (.056, .062, .052), .03); E((0, .05, .045), (.040, .046, .040), .03)
    B(lambda k: (k.limb((.056, .092, .0), (.0475, .040, .006), .0105, .0105, .03), k.limb((.0475, .039, .006), (.018, .013, .068), .0115, .0125, .028), k.egg((.034, .060, .036), (.0215, .034, .035), .028)))
    E((0, .011, .072), (.0205, .0145, .0155), .018); B(lambda k: k.egg((.012, .008, .073), (.0105, .009, .010), .012))    # chin
    # cheekbones and cheeks
    B(lambda k: (k.limb((.033, .0925, .0725), (.0615, .098, .028), .0105, .0085, .022), k.egg((.032, .066, .056), (.021, .024, .022), .022)))
    # brow ridge, forehead
    B(lambda k: (k.limb((.008, .1335, .0865), (.032, .1385, .0835), .0085, .0085, .012), k.limb((.032, .1385, .0835), (.053, .131, .060), .0085, .007, .012)))
    E((0, .165, .050), (.047, .032, .036), .02)
    # eye sockets, then two eyelids round the eyeball with an almond-shaped opening between them
    B(lambda k: k.egg(EYE + [-.001, .0005, .0145], (.0175, .0115, .0115), .012, turn=(0, .25, -.08), o=-1))
    B(lambda k: k.egg(EYE + [0, 0, -.001], (ER + .0026, ER + .0018, ER + .0022), .004))
    B(lambda k: k.limb(EYE + [-.0125, .0052, .0100], EYE + [.0138, .0062, .0070], .0027, .0024, .004))              # the fold over the upper lid
    B(lambda k: k.egg(EYE + [-.0003, -.0009, .0135], (.0128, .0043, .0105), .0012, turn=(0, .2, .07), o=-1, tag='lid'))
    # nose
    L((0, .128, .0845), (0, .0850, .1075), .0062, .0080, .012); E((0, .0822, .1078), (.0092, .0082, .0098), .007); B(lambda k: (k.egg((.0108, .0795, .0968), (.0062, .0070, .0098), .006, turn=(0, .3, 0)), k.limb((.005, .125, .081), (.012, .088, .092), .005, .006, .012)))
    L((0, .0765, .104), (0, .073, .0925), .0042, .004, .005)
    B(lambda k: k.egg((.0058, .0742, .1005), (.0030, .0024, .0044), .003, turn=(0, .35, 0), o=-1, tag='dark'))
    # mouth
    E((0, .0560, .0745), (.0370, .0235, .0180), .022)
    B(lambda k: k.limb((.0040, .0566, .0918), (.0262, .0532, .0815), .0034, .0018, .007, tag='lip')); L((-.0170, .0492, .0868), (.0170, .0492, .0868), .0036, .0036, .009, tag='lip'); E((0, .0486, .0882), (.0150, .0042, .0046), .008, tag='lip')
    B(lambda k: k.limb((0, .0529, .0962), (.0285, .0517, .0825), .0011, .0009, .0020, o=-1, tag='dark'))
    E((0, .0385, .0905), (.0135, .0036, .0046), .009, o=-1); E((0, .0675, .0975), (.0020, .0050, .0022), .004, o=-1)        # under the lip, and the groove above it
    B(lambda k: k.limb((.0190, .078, .0905), (.0345, .054, .0770), .0012, .0010, .007, o=-1))                          # the line from nose to mouth
    B(lambda k: k.egg((.052, .064, .050), (.008, .014, .007), .02, o=-1))                                             # hollow cheeks
    # ears
    def ear(k):
        a = (.12, -.50, -.16); k.egg((.0800, .1120, -.014), (.0052, .0315, .0190), .004, turn=a, tag='ear'); k.egg((.0865, .1150, -.008), (.0052, .0195, .0098), .003, turn=a, o=-1, tag='ear'); k.limb((.0800, .104, -.013), (.0830, .128, -.019), .0026, .0022, .003, tag='ear'); k.egg((.0745, .0855, -.003), (.0050, .0085, .0068), .004, tag='ear'); k.egg((.0735, .108, .004), (.004, .0065, .0035), .003, tag='ear')
    B(ear)
    # neck
    L((0, .065, -.026), (0, -.11, -.028), .0445, .0560, .02, flat=.98); B(lambda k: k.limb((.047, .07, -.022), (.012, -.088, .014), .0095, .0105, .022)); E((0, .0, .018), (.011, .018, .013), .02)
    L((0, .09, -.060), (0, -.10, -.048), .032, .043, .035)
    return k
def keep(V):
    """where the triangles go: eyes, nose and mouth"""
    w = .12 + .9 * np.maximum(np.maximum(gauss(np.abs(V) * [1, 1, 1], EYE + [0, 0, .01], (.03, .018, .03)), gauss(V, (0, .055, .09), (.032, .02, .03))), gauss(V, (0, .085, .1), (.022, .025, .03))); ear = gauss(V * [0, 1, 1] + np.abs(V) * [1, 0, 0], (.078, .11, -.006), (.014, .035, .025)); w = np.maximum(w, .45 * ear); w = np.maximum(w, .4 * gauss(V, (0, .1, .08), (.06, .1, .06))); w[V[:, 2] < -.03] *= .35; w[V[:, 1] < -.02] = .05; return w

# ---------- what makes one face different from another ----------
def side(V): return np.sign(V[:, :1]) * np.array([[1., 0, 0]])
A_ = lambda V: np.abs(V) * [1, 0, 0] + V * [0, 1, 1]
def M(f): MORPHS[f.__name__] = f; return f
MORPHS = {}
X, Y, Z = np.eye(3)
g_ = lambda V, c, r: gauss(A_(V), c, r)[:, None]
@M
def jaw(V): return side(V) * .0075 * g_(V, (.05, .03, .01), (.03, .035, .05)) + side(V) * .003 * g_(V, (.02, .01, .07), (.02, .02, .03))            # a wide, heavy jaw
@M
def chin(V): return (Z * .006 - Y * .007) * g_(V, (0, .008, .07), (.03, .03, .04))
@M
def cheek(V): return (side(V) * .006 + Z * .003 + Y * .001) * g_(V, (.055, .095, .045), (.022, .018, .035))
@M
def gaunt(V): return -(side(V) * .0075 + Z * .003) * g_(V, (.048, .062, .045), (.02, .022, .03)) - side(V) * .003 * g_(V, (.066, .135, .03), (.02, .02, .03))
@M
def heavy(V): return (side(V) * .011 - Y * .002) * g_(V, (.05, .05, .03), (.03, .035, .06)) + (Z * .009 - Y * .006) * g_(V, (0, -.012, .035), (.04, .025, .04)) + side(V) * .010 * g_(V, (.05, -.06, -.02), (.04, .05, .08))
@M
def nosewide(V): return side(V) * .0042 * g_(V, (.011, .080, .098), (.010, .014, .02))
@M
def noselong(V): return (Z * .006 - Y * .0045) * g_(V, (0, .080, .108), (.016, .02, .025))
@M
def hook(V): return Z * .0055 * g_(V, (0, .104, .1), (.012, .012, .025)) - Y * .003 * g_(V, (0, .078, .11), (.012, .01, .015))
@M
def flatnose(V): return -Z * .0055 * g_(V, (0, .110, .095), (.013, .018, .02)) - Z * .003 * g_(V, (0, .082, .108), (.014, .012, .015))
@M
def brow(V): return (Z * .006 - Y * .0032) * g_(V, (.022, .1345, .086), (.026, .009, .02))                                                            # a dark, low brow
@M
def frown(V): return (-Y * .0042 + Z * .0015) * g_(V, (.012, .134, .088), (.010, .008, .02)) + Y * .0018 * g_(V, (.045, .135, .07), (.012, .008, .02))
@M
def narrow(V): d = A_(V) - EYE; return (-Y * .0026) * np.where(d[:, 1:2] > -.001, 1, -.55) * g_(V, EYE + [0, .0015, .01], (.016, .006, .02))                                     # narrowed eyes
@M
def slant(V): return Y * .0030 * g_(V, EYE + [.014, 0, 0], (.009, .010, .02)) - Y * .0016 * g_(V, EYE + [-.013, 0, .01], (.007, .007, .02)) + Z * .003 * g_(V, EYE + [0, .006, .006], (.018, .007, .02))
@M
def wideset(V): return side(V) * .0035 * g_(V, EYE, (.022, .02, .04))
@M
def lips(V): d = V[:, 1:2] - .0532; return (Z * .003 + Y * np.sign(d) * .0018) * g_(V, (0, .0535, .092), (.022, .008, .015))
@M
def mouthwide(V): return side(V) * .005 * g_(V, (.024, .053, .085), (.010, .010, .02))
@M
def sneer(V): return -Y * .0035 * g_(V, (.0255, .0525, .085), (.007, .007, .02))                                                                       # the corners of the mouth pulled down
@M
def long(V): return -Y * .010 * soft(.095, .03, V[:, 1])[:, None] * soft(-.06, .0, V[:, 1])[:, None]
@M
def old(V): return -(Z * .0030) * g_(V, (.026, .070, .088), (.006, .018, .02)) - Z * .003 * g_(V, EYE + [0, -.012, .006], (.016, .005, .02)) + (-Y * .004 + side(V) * .002) * g_(V, (.036, .035, .055), (.015, .015, .03)) - Z * .0015 * np.maximum(0, np.sin((V[:, 1:2] - .15) * 560)) * g_(V, (0, .165, .08), (.035, .018, .03))
@M
def bull(V): return side(V) * .014 * g_(V, (.05, -.06, -.02), (.04, .07, .08)) + np.sign(V[:, 2:3]) * Z * .007 * g_(V, (0, -.07, -.03), (.09, .05, .09))         # a thick neck
@M
def broad(V): return side(V) * .0045 * g_(V, (.07, .15, 0), (.04, .06, .09))
# ---------- where the colours go ----------
def paint(V, N, tag):
    """each corner's shade for (red, green, blue), and which slot: skin, face (where a beard grows), mane (where hair grows)"""
    Q = A_(V); n = len(V); c = np.full((n, 3), 170.); s = np.full(n, 'skin', object); w = lambda *a: gauss(Q, *a)[:, None]
    c *= 1 - w(EYE + [0, .003, .006], (.019, .010, .02)) * [.20, .30, .28]; c *= 1 - w(EYE + [0, -.012, .006], (.014, .005, .02)) * [.10, .18, .14]
    c *= 1 + (w((.042, .078, .065), (.020, .016, .03)) * [.01, -.06, -.07] + w((0, .082, .11), (.014, .010, .012)) * [.02, -.13, -.15] + w((.078, .11, -.005), (.012, .03, .02)) * [.0, -.10, -.12])
    c *= 1 - w((.0125, .139, .09), (.0035, .009, .015)) * .10; c *= 1 - w((0, .0415, .09), (.018, .0035, .015)) * .13; c *= 1 - w((.0, .070, .1), (.003, .005, .01)) * .08; c *= 1 - w((.026, .068, .088), (.005, .014, .02)) * .12
    q = np.clip(1 - (Q[:, 0] / .0272) ** 2, 0, 1); lu = .0528 - .0018 * (1 - q) + (.0072 * q ** .75 - .0014 * np.exp(-(Q[:, 0] / .0035) ** 2)); ld = .0528 - .0018 * (1 - q) - .0088 * q ** .8; lip = (q > 0) & (V[:, 1] < lu) & (V[:, 1] > ld) & (V[:, 2] > .07); c[lip] *= [.90, .71, .70]; c[tag == 'dark'] *= [.42, .30, .30]; c[tag == 'lid'] *= [.72, .58, .56]; c *= (.80 + .20 * soft(-.03, .03, V[:, 1]) + .0)[:, None]
    under = (V[:, 1] < .060) & (V[:, 1] > -.018 + .25 * np.maximum(0, .05 - V[:, 2])) & (V[:, 2] > -.005) | (Q[:, 0] < .032) & (V[:, 1] > .058) & (V[:, 1] < .0715) & (V[:, 2] > .07)
    s[under & ~lip & (tag == 'skin')] = 'face'
    line = np.interp(V[:, 2], [-.1, -.045, -.012, .012, .035, .05, .075], [.045, .055, .10, .132, .146, .176, .180]); s[(V[:, 1] > line) & (tag == 'skin')] = 'mane'; return c, s
def eyeball(s):
    n = 12; A = [0, .20, .47, .55, .95, 1.5]; P = np.array([[math.sin(a) * math.cos(j / n * 2 * math.pi), math.sin(a) * math.sin(j / n * 2 * math.pi), math.cos(a)] for a in A for j in range(n)]); F = [f for i in range(len(A) - 1) for j in range(n) for f in ([i * n + j, i * n + n + j, i * n + (j + 1) % n], [i * n + (j + 1) % n, i * n + n + j, i * n + n + (j + 1) % n])]
    C = np.array([[16, 13, 12], [30, 22, 18], [170, 170, 170], [226, 218, 208], [214, 202, 192], [190, 170, 160]], float)[np.arange(len(P)) // n]; S = np.where((np.arange(len(P)) // n == 2), 'eye', ''); return EYE * [s, 1, 1] + P * (ER + .0004), P, np.array(F), C, S.astype(object)
# ---------- hair: it grows out of the skin, thicker away from the hairline ----------
STYLES = {}; BEARDS = {}
def H(f): STYLES[f.__name__] = f; return f
def W(f): BEARDS[f.__name__] = f; return f
def grow(face, T, lo, hi, cell, tris, extra=None, tag='hair', lift=0.):
    """T(x, y, z) -> (how thick the hair is there, how light or dark). Less than nothing: bare skin. extra: clay that is melted in"""
    ax = [np.arange(a, b + cell, cell) for a, b in zip(lo, hi)]; X_ = np.meshgrid(*ax, indexing='ij'); D, _ = face.eval(*ax); th, _ = T(*X_); D = D - th; N = None
    if extra is not None: E, N = extra.eval(*ax); k = .008; h = np.maximum(k - np.abs(D - E), 0) / k; near = E < D; D = np.minimum(D, E) - h * h * k * .25
    V, F, _, _ = marching_cubes(D.astype(np.float32), 0., spacing=(cell,) * 3); V = V + np.array(lo); F = F[:, ::-1]; ok = T(*V.T)[0] > .0003
    if extra is not None: ok |= extra.at(V) < .0035
    F = F[ok[F].sum(1) >= 2]; use = np.unique(F); ix = np.full(len(V), -1); ix[use] = np.arange(len(use)); V = V[use]; F = ix[F]
    F = clean(F, len(V)); V, F = thin(V, F, tris); g = [np.gradient(D, cell, axis=a) for a in range(3)]; from scipy.ndimage import map_coordinates
    n = np.stack([map_coordinates(q, ((V - np.array(lo)) / cell).T, order=1, mode='nearest') for q in g], 1); n /= np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True)); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if (c * n[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    s = np.full(len(V), tag, object); sh = T(*V.T)[1]; C = np.repeat((170. * np.clip(sh, .45, 1.3))[:, None], 3, 1)
    if extra is not None:
        j = np.clip(np.round((V - np.array(lo)) / cell).astype(int), 0, np.array(D.shape) - 1); q = np.array(extra.tags, object)[N[j[:, 0], j[:, 1], j[:, 2]]]; m = (q != '') & (q != tag) & (extra.at(V) < .0035); s[m] = q[m]; C[m] = 170.
    return V, n, F, C, s
def clean(F, n, least=60):
    """leaves out crumbs"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, lab = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (n, n)), False); c = np.bincount(lab[F[:, 0]], minlength=lab.max() + 1); return F[c[lab[F[:, 0]]] > least]
def thin(V, F, tris):
    if len(F) <= tris: return V, F
    me = bpy.data.meshes.new('m'); me.from_pydata(V.tolist(), [], F.tolist()); ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = tris / len(F); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2 = e.to_mesh(); m2.calc_loop_triangles(); V = np.array([v.co[:] for v in m2.vertices]); F = np.array([t.vertices[:] for t in m2.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return V, F
def wob(x, y, z, s=1.): return np.sin(x * 61 * s + 2 * np.sin(z * 47 * s) + y * 23 * s) * .5 + np.sin(z * 83 * s + 2 * np.sin(y * 59 * s) - x * 37 * s) * .5
def line(x, y, z, temple=0., high=0.):
    """how far inside the hairline a place is (metres): forehead with receding corners, in front of the ears, round behind them, and the nape"""
    a = np.abs(x); front = y - (.1760 + high + .012 * np.exp(-((a - .040) / .016) ** 2) * (1 + temple) - .55 * np.maximum(0, .046 - z) * (z > -.01) * 0) - .0025 * wob(x * 3, y, z * 2)
    edge = np.interp(z, [-.10, -.055, -.035, -.022, -.008, .012, .020, .030, .044, .056, .064], [.030, .040, .060, .135, .150, .149, .124, .128, .148, .168, .1785]); side = y - edge - high * .4 - .002 * wob(x, y * 2, z * 3); u = soft(.036, .060, z); d = front * u + side * (1 - u); ear = 1 - np.sqrt(((a - .0895) / .0165) ** 2 + ((y - .112) / .040) ** 2 + ((z + .020) / .036) ** 2); return np.where(ear > 0, -.01, d)
def locks(p, w=.0045, sharp=1.6):
    """rows of locks: 0 in the gap between two, 1 on top. p: a place across the combing direction"""
    u = np.abs(np.sin(p * PI_ / w * .5)); return u ** (1 / sharp)
PI_ = math.pi
def style(thick, across, temple=0., high=0., soft_=.014, rough=.0035, w=.0085):
    """thick(x,y,z): how thick; across(x,y,z): a number that stays the same along each lock"""
    def T(x, y, z):
        d = line(x, y, z, temple, high); u = np.clip(d / soft_, -1, 1); g = np.where(u > 0, u * (2 - u), u); p = across(x, y, z); k = .62 * locks(p + .0016 * wob(x, y, z), w) + .38 * locks(p + .003 * wob(y, z, x, .7), w * .43); h = thick(x, y, z) * g + rough * (k - .5) * np.clip(u * 3, 0, 1); return np.where(d > 0, h, d * .25 - .0005), .66 + .52 * k - .10 * np.clip((.13 - y) * 8, 0, 1)
    return T
HB = ((-.11, -.02, -.15), (.11, .285, .115))
back_ = lambda x, y, z: np.where(y > .17, x * (1 + 1.2 * np.clip(.2 - np.hypot(x, z), 0, 1)), np.arctan2(x, -z - .03) * .09)                     # combed straight back
down = lambda x, y, z: np.arctan2(x, z + .015) * .085                                                                                          # falling down all round from the crown
side_ = lambda x, y, z: z * .8 + .35 * x + .012 * np.sin(x * 30)                                                                              # combed across
@H
def crop(f): return grow(f, style(lambda x, y, z: .0045 + .0035 * np.clip((y - .17) * 18, 0, 1), down, rough=.0016, w=.006, soft_=.009), *HB, .0027, 1000)
@H
def short(f): return grow(f, style(lambda x, y, z: .0065 + .0125 * soft(.15, .215, y) + .004 * soft(.02, .07, z) * soft(.17, .2, y), lambda x, y, z: x * .9 + .25 * z, rough=.0062), *HB, .0027, 1300)
@H
def parted(f): return grow(f, style(lambda x, y, z: (.0065 + .0135 * soft(.14, .21, y)) * (1 - .75 * np.exp(-((x + .030) / .0045) ** 2) * (y > .18) * (z > -.05)) + .0035 * soft(.01, .07, z) * soft(.17, .2, y), side_, temple=.3, rough=.0052), *HB, .0027, 1300)
@H
def swept(f):
    k = Clay(); k.tag = 'hair'; k.both(lambda k: [k.path([(.010 + i * .013, .205 - i * .006, -.088 + i * .003), (.012 + i * .011, .145 - i * .006, -.112 + i * .006), (.012 + i * .010, .085 + i * .003, -.103 + i * .008), (.010 + i * .009, .048 + i * .006, -.090 + i * .008)], [.010, .012, .010, .003], .006) for i in range(4)])
    return grow(f, style(lambda x, y, z: .007 + .013 * soft(.13, .21, y) + .006 * np.exp(-((z - .055) / .025) ** 2) * (y > .17), back_, temple=.5, rough=.0055), *HB, .0027, 1400, k)
@H
def longhair(f):
    k = Clay(); k.tag = 'hair'; k.both(lambda k: [k.path([(.030 + i * .010, .222 - i * .012, .020 - i * .018), (.068 + .002 * (i < 2) - i * .002, .175 - i * .010, .004 - i * .020), (.081 - i * .004, .110, -.010 - i * .020), (.079 - i * .006, .045, -.022 - i * .017), (.071 - i * .008, -.010 - .012 * (i % 2), -.024 - i * .015), (.064 - i * .008, -.055 - .014 * (i % 3), -.016 - i * .013)], [.008, .013, .0145, .0145, .012, .002], .007) for i in range(5)]); k.egg((0, .06, -.090), (.045, .09, .020), .02)
    return grow(f, style(lambda x, y, z: .008 + .012 * soft(.15, .22, y), lambda x, y, z: z * .9 + .02 * np.abs(x), temple=.2, rough=.0055), (-.115, -.09, -.15), (.115, .285, .115), .003, 1700, k)
@H
def topknot(f):                                                                  # a samurai's: the crown shaved, a folded tail on top
    k = Clay(); k.tag = 'hair'; k.egg((0, .236, -.078), (.0155, .016, .0155), .008); k.path([(0, .240, -.080), (0, .258, -.074), (0, .264, -.048), (0, .259, -.016)], [.0095, .0120, .0125, .0095], .004); k.path([(-.013, .250, -.079), (0, .246, -.064), (.013, .250, -.079), (0, .254, -.094), (-.013, .250, -.079)], .0036, .002, tag='tie')
    base = style(lambda x, y, z: .0075 + .003 * soft(.1, .18, y), back_, rough=.0035, w=.007)
    def T(x, y, z): h, c = base(x, y, z); bare = (np.hypot(x / .043, (z - .030) / .080) - 1) * .03; return np.where((y > .17) & (bare < .006), np.minimum(h, bare * .9 - .0005), h), c
    return grow(f, T, *HB, .0027, 1300, k)
@H
def bun(f): k = Clay(); k.tag = 'hair'; k.egg((0, .254, -.050), (.027, .023, .027), .008); k.path([(-.017, .243, -.050), (0, .239, -.030), (.017, .243, -.050), (0, .243, -.072), (-.017, .243, -.050)], .0042, .002, tag='tie'); return grow(f, style(lambda x, y, z: .0075, back_, temple=.3, rough=.0035, w=.007), *HB, .0027, 1200, k)
@H
def braids(f):                                                                   # Mongol: shaved crown, a forelock, looped plaits behind the ears
    k = Clay(); k.tag = 'hair'; k.path([(0, .222, .058), (.003, .207, .080), (.006, .188, .0885)], [.011, .008, .002], .006)
    def b(k):
        P = [np.array(p) for p in ((.068, .085, -.040), (.077, .05, -.040), (.077, .005, -.030), (.070, -.035, -.014), (.063, -.075, .004))]
        for i in range(14): u = i / 13 * 4; j = min(3, int(u)); p = P[j] + (P[j + 1] - P[j]) * (u - j); k.egg(p + [.0032 * (-1) ** i, 0, .0032 * (-1) ** i], (.0102 - i * .0002, .0085, .0102 - i * .0002), .0025)
        k.egg(P[4] + [0, -.007, 0], (.0085, .007, .0085), .002, tag='tie')
    k.both(b); base = style(lambda x, y, z: .007, back_, rough=.0035, w=.007)
    def T(x, y, z): h, c = base(x, y, z); bare = (np.hypot(x / .052, (z - .0) / .105) - 1) * .035; return np.where((y > .165) & (bare < .006), np.minimum(h, bare * .9 - .0005), h), c
    return grow(f, T, (-.11, -.09, -.15), (.11, .285, .115), .0028, 1500, k)
@H
def fringe(f):                                                                   # bald on top
    base = style(lambda x, y, z: .0085, down, rough=.0045, w=.008)
    def T(x, y, z): h, c = base(x, y, z); d = .165 - .012 * soft(-.06, .02, z) - y + .0045 * wob(x * 1.4, y, z * 1.4) + .003 * np.sin(np.arctan2(x, z) * 31); return np.where(d < .012, np.minimum(h, d * .6), h), c
    return grow(f, T, *HB, .0027, 900)
@H
def shaggy(f):
    k = Clay(); k.tag = 'hair'; k.both(lambda k: [k.path([(.040 + i * .006, .215 - i * .01, .03 - i * .022), (.073 - i * .001, .172 - i * .006, .014 - i * .024), (.082 - i * .005, .115 - .012 * (i % 2), -.004 - i * .022), (.077 - i * .008, .055 - .014 * (i % 2), -.012 - i * .020)], [.009, .014, .013, .002], .006) for i in range(5)]); [k.path([(x, .228, .05), (x * 1.15 + .004, .212, .076), (x * 1.3 + .010, .178 - .01 * (i % 2), .087 - abs(x) * .3)], [.009, .009, .0015], .006) for i, x in enumerate((-.040, -.024, -.008, .010, .026, .041))]
    return grow(f, style(lambda x, y, z: .011 + .013 * soft(.14, .21, y), lambda x, y, z: x + .5 * z, rough=.0085, w=.012), (-.115, -.02, -.15), (.115, .285, .115), .0029, 1600, k)
@H
def under(f): return grow(f, lambda x, y, z: (lambda h: (np.minimum(h[0], (.168 - y) * .8), h[1]))(style(lambda x, y, z: .0055, down, rough=.002, w=.006, soft_=.008)(x, y, z)), *HB, .0027, 500)                  # what shows under a hat
# ---------- beards ----------
def zone(*spots):
    """a patch of skin made of soft spots: (centre, size, how thick)"""
    def Z(x, y, z):
        a = np.abs(x); best = np.full(np.shape(x), -1.)
        for c, r, h in spots: u = 1 - np.sqrt(((a - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2); best = np.maximum(best, np.where(u > 0, h * np.clip(u * 3, 0, 1) ** .7, u * .006))
        return best
    return Z
MOUTH = lambda x, y, z: np.where((np.abs(x) < .0295) & (z > .06), 1 - np.hypot(x / .0295, (y - .0515) / .0088), -1)
STACHE = [((.006, .0645, .095), (.011, .0055, .02), .0046), ((.016, .0625, .09), (.012, .0055, .02), .0050), ((.0265, .0580, .083), (.009, .0065, .02), .0042)]
def beard(f, spots, tris=800, extra=None, keep_mouth=True, rough=.0024, lo=-.03, flow=None, w=.0042):
    Z_ = zone(*spots)
    def T(x, y, z):
        h = Z_(x, y, z); 
        if keep_mouth: m = MOUTH(x, y, z); h = np.where(m > 0, -.002, h)
        p = (flow or (lambda x, y, z: x * .9 + .25 * z * np.sign(x)))(x, y, z); k = .6 * locks(p + .0014 * wob(x, y, z, 1.6), w) + .4 * locks(p + .002 * wob(y, z, x, 1.3), w * .45); return np.where(h > 0, h + rough * (k - .5) * np.clip(h / .003, 0, 1), h - .0004), .66 + .5 * k
    return grow(f, T, (-.085, lo, -.03), (.085, .14, .12), .0022, tris, extra, 'beard')
JAW = [((.066, .100, .014), (.012, .032, .014), .0036), ((.060, .070, .018), (.014, .030, .022), .0062), ((.050, .042, .030), (.018, .026, .030), .0088), ((.034, .022, .055), (.022, .024, .030), .0100), ((.014, .012, .075), (.022, .024, .024), .0115), ((.030, .042, .072), (.011, .020, .022), .0070), ((0, .034, .088), (.014, .012, .014), .0060), ((.030, -.004, .040), (.030, .016, .030), .0060)]
@W
def moustache(f): return beard(f, STACHE, 420, flow=lambda x, y, z: y * .9 - np.abs(x) * .25)
@W
def handlebar(f): k = Clay(); k.tag = 'beard'; k.both(lambda k: k.path([(.016, .0620, .0985), (.029, .0570, .0885), (.0395, .0600, .0815), (.0445, .0680, .0790)], [.0040, .0042, .0026, .0006], .004)); return beard(f, STACHE, 560, k, flow=lambda x, y, z: y * .9 - np.abs(x) * .25)
@W
def horseshoe(f): return beard(f, STACHE + [((.0325, .046, .077), (.0065, .018, .02), .0044), ((.0325, .026, .072), (.0065, .018, .02), .0044), ((.030, .008, .066), (.0060, .014, .02), .0038)], 560)
@W
def goatee(f): k = Clay(); k.tag = 'beard'; k.path([(0, .014, .0885), (0, -.010, .0900), (0, -.030, .0850)], [.0120, .0090, .0010], .008); return beard(f, STACHE + [((0, .016, .085), (.017, .020, .02), .0070), ((0, .036, .088), (.007, .010, .014), .0036)], 640, k, lo=-.045)
@W
def wisp(f):                                                                     # thin and long: an old master's
    k = Clay(); k.tag = 'beard'; k.both(lambda k: k.path([(.008, .0640, .0990), (.024, .0580, .0910), (.0355, .044, .0830), (.039, .015, .0810), (.037, -.024, .0800)], [.0026, .0032, .0028, .0022, .0005], .003)); [k.path([(x, .016, .0870), (x * .9, -.012, .0910), (x * .6 + .002, -.055, .0880), (x * .2, -.105 + abs(x), .0800)], [.006, .0060, .0045, .0006], .005) for x in (-.006, 0, .006)]; return beard(f, [((.006, .0645, .095), (.009, .004, .02), .0026), ((0, .016, .085), (.013, .014, .02), .0040)], 620, k, lo=-.115)
@W
def full(f): return beard(f, STACHE + JAW, 1000, lo=-.045, rough=.0034, w=.0062)
@W
def great(f):                                                                    # a beard down to the chest
    k = Clay(); k.tag = 'beard'; k.both(lambda k: [k.path([(.008 + i * .014, .008 + i * .008, .083 - i * .013), (.010 + i * .013, -.035, .095 - i * .013), (.008 + i * .010, -.085 + i * .012, .090 - i * .010), (.004 + i * .006, -.128 + i * .020, .078 - i * .006)], [.0125, .0140, .0105, .0012], .006) for i in range(4)]); return beard(f, STACHE + JAW, 1300, k, lo=-.14, rough=.0034, w=.0062)
@W
def chops(f): return beard(f, [(c, r, h * 1.15) for c, r, h in STACHE] + [((.067, .108, .012), (.012, .030, .014), .0050), ((.062, .078, .018), (.014, .028, .022), .0092), ((.056, .055, .028), (.015, .022, .026), .0115), ((.048, .045, .046), (.014, .018, .024), .0100), ((.038, .050, .066), (.010, .012, .020), .0066)], 900, rough=.0036, w=.0062, flow=lambda x, y, z: y * .5 + z * .6)
@W
def plait(f): k = Clay(); k.tag = 'beard'; [k.egg((.0032 * (-1) ** i, -.006 - i * .0130, .0885 - i * .0006), (.0125 - i * .0007, .0092, .0115 - i * .0007), .0025) for i in range(8)]; k.egg((0, -.082, .083), (.0085, .0065, .0085), .002, tag='tie'); k.path([(0, -.088, .083), (0, -.11, .080)], [.008, .001], .002); return beard(f, STACHE + JAW, 1200, k, lo=-.12, rough=.0034, w=.0062)
def brows(f, heavy_=1.):
    X = np.array([.006, .014, .024, .036, .046, .0545]); mid = lambda a: np.interp(a, X, [.1305, .1335, .1368, .1396, .1388, .1340]); wide = lambda a: np.interp(a, X, np.array([.0008, .0040, .0044, .0036, .0024, .0004]) * heavy_)
    def T(x, y, z): a = np.abs(x); d = 1 - np.abs(y - mid(a)) / np.maximum(wide(a), 1e-4); ok = (a > .006) & (a < .0545) & (z > .03); k = locks(a * .75 - (y - .13) * .9, .0030); h = np.where(ok, np.where(d > 0, .0019 * np.sqrt(np.clip(d, 0, 1)) * (.7 + .5 * k), -.001), -.002); return h, .7 + .4 * k
    return grow(f, T, (-.060, .120, .045), (.060, .152, .105), .0011, 300, tag='brow')
