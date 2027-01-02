"""Shapes for making models in code: everything gets rounded edges, smooth shading, a light-to-dark blend like KayKit's, and baked soft shadows.
   y is up, z is forwards. A colour is '#rrggbb' or the name of a slot (pack.SLOTS), which the game fills in later."""
import math, random, numpy as np
import bpy, bmesh
from mathutils import Matrix, Euler, Vector
from mathutils.bvhtree import BVHTree
from pack import Mesh, SI, ONE
PI = math.pi
def turn(rx=0, ry=0, rz=0): return np.array((Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X') @ Matrix.Rotation(rz, 3, 'Z')))
def place(at=(0, 0, 0), rot=(0, 0, 0), s=1): M = np.eye(4); M[:3, :3] = turn(*rot) * (np.array(s) if np.ndim(s) else s); M[:3, 3] = at; return M
def hexc(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
class Kit:
    def __init__(s, bone=0): s.out = []; s.bone = bone; s.rnd = random.Random(7)
    def put(s, V, F, c, at=(0, 0, 0), rot=(0, 0, 0), smooth=38, grad=.16, bone=None, s_=1, noise=0):
        """V: corners, F: faces (any number of corners), turned outwards"""
        V = np.array(V, float); T = []; V = V * s_ if np.ndim(s_) == 0 else V * np.array(s_); V = V @ turn(*rot).T + np.array(at)
        if noise: V = V + np.array([[s.rnd.uniform(-noise, noise) for _ in range(3)] for _ in V])
        key = {}; ids = [key.setdefault(tuple(np.round(v, 5)), len(key)) for v in V]; V = np.array(list(key)); F = [[ids[i] for i in f] for f in F]; fan = []; fn = []
        for f in F:
            g = [f[i] for i in range(len(f)) if f[i] != f[i - 1]]
            if len(g) < 3: continue
            p = V[g]; n = np.zeros(3)
            for i in range(len(g)): a, b = p[i], p[(i + 1) % len(g)]; n += np.cross(a, b)
            l = np.linalg.norm(n)
            if l < 1e-10: continue
            fan.append(g); fn.append(n)
        at_v = {}
        for i, g in enumerate(fan):
            for v in g: at_v.setdefault(v, []).append(i)
        U = [n / np.linalg.norm(n) for n in fn]; cosv = math.cos(math.radians(smooth)); P = []; N = []; tri = []
        for i, g in enumerate(fan):
            k = len(P)
            for v in g: n = sum((fn[j] for j in at_v[v] if U[i] @ U[j] > cosv), np.zeros(3)); P.append(V[v]); N.append(n / max(1e-9, np.linalg.norm(n)))
            tri += [[k, k + a, k + a + 1] for a in range(1, len(g) - 1)]
        m = Mesh(); m.v = np.array(P); m.n = np.array(N); m.f = np.array(tri); y = m.v[:, 1]; lo, hi = y.min(), y.max(); u = (y - lo) / max(hi - lo, 1e-6) if hi - lo > .02 else np.full(len(y), .6); sh = 1 - grad * .62 + grad * u
        if c[0] == '#': b = hexc(c); m.c = np.clip(b[None] * sh[:, None] + (sh[:, None] > 1) * 6, 0, 255); m.s = np.zeros(len(P), int)
        else: nm, _, k = c.partition('*'); m.s = np.full(len(P), SI[nm]); m.c = np.repeat(np.clip(ONE * sh * float(k or 1), 0, 255)[:, None], 3, 1)
        m.rigid(s.bone if bone is None else bone); s.out.append(m); return s
    def bm(s, bm, c, **k): bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.ensure_lookup_table(); bm.verts.index_update(); V = [tuple(v.co) for v in bm.verts]; F = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return s.put(V, F, c, **k)
    def box(s, c, at, size, r=.02, seg=1, taper=(1, 1), rot=(0, 0, 0), shift=(0, 0), **k):
        """at: the middle. taper: how wide the top is, shift: how far the top is moved (x, z)"""
        w, h, d = np.array(size) / 2; b = bmesh.new(); q = [b.verts.new((x * w * (taper[0] if y > 0 else 1) + (shift[0] if y > 0 else 0), y * h, z * d * (taper[1] if y > 0 else 1) + (shift[1] if y > 0 else 0))) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): b.faces.new([q[i] for i in f])
        r = min(r, .45 * min(size) * min(1, *taper))
        if r > .001: bmesh.ops.bevel(b, geom=list(b.edges), offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        return s.bm(b, c, at=at, rot=rot, **k)
    def lathe(s, c, prof, at=(0, 0, 0), rot=(0, 0, 0), seg=14, sx=1, sz=1, f=None, arc=None, **k):
        """prof: (radius, height) from the bottom up. f(angle, radius, height) may bend it"""
        V = []; F = []; n = len(prof); full = arc is None; m = seg if full else seg + 1
        for i in range(m):
            a = (i / seg) * 2 * PI if full else arc[0] + (arc[1] - arc[0]) * i / seg
            for r, y in prof:
                p = (r, y) if f is None else f(a, r, y); V.append((math.sin(a) * p[0] * sx, p[1], math.cos(a) * p[0] * sz))
        for i in range(seg):
            a, b = i * n, ((i + 1) % m) * n
            for j in range(n - 1): F.append([a + j, b + j, b + j + 1, a + j + 1])
        if full:
            if prof[0][0] > 1e-4 and not k.pop('open', False): F.append([i * n for i in range(m)][::-1])
            if prof[-1][0] > 1e-4 and not k.pop('hollow', False): F.append([i * n + n - 1 for i in range(m)])
        k.pop('open', 0); k.pop('hollow', 0); return s.put(V, F, c, at=at, rot=rot, **k)
    def cyl(s, c, at, r, h, rot=(0, 0, 0), seg=12, b=.02, top=None, **k):
        """at: the middle; the axis is y before turning"""
        t = r if top is None else top; b = min(b, h * .3, max(r, t) * .4); return s.lathe(c, [(r - b, -h / 2), (r, -h / 2 + b), (t, h / 2 - b), (max(t - b, 0), h / 2)], at=at, rot=rot, seg=seg, **k)
    def tube(s, c, pts, r, seg=7, caps=True, flat=1, **k):
        """a bent pipe through points; r: one number or one for each point; flat: squeezed in its own sideways direction"""
        P = np.array(pts, float); n = len(P); R = np.full(n, r) if np.ndim(r) == 0 else np.array(r, float); V = []; F = []; up = None
        for i in range(n):
            d = P[min(i + 1, n - 1)] - P[max(i - 1, 0)]; d /= max(1e-9, np.linalg.norm(d))
            if up is None: a = np.array([0, 0, 1.]) if abs(d[2]) < .9 else np.array([0, 1., 0]); up = a
            up = up - d * (up @ d); up /= max(1e-9, np.linalg.norm(up)); side = np.cross(d, up)
            for j in range(seg): a = j / seg * 2 * PI; V.append(P[i] + R[i] * (math.cos(a) * up + math.sin(a) * side * flat))
        for i in range(n - 1):
            for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; F.append([a, b, b + seg, a + seg])
        if caps: F.append([j for j in range(seg)][::-1]); F.append([(n - 1) * seg + j for j in range(seg)])
        return s.put(V, F, c, smooth=k.pop('smooth', 50), **k)
    def ext(s, c, pts, d, at=(0, 0, 0), rot=(0, 0, 0), r=.01, **k):
        """a flat outline (x, y) made d thick along z"""
        b = bmesh.new(); A = sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts))); pts = pts if A > 0 else pts[::-1]; lo = [b.verts.new((x, y, -d / 2)) for x, y in pts]; hi = [b.verts.new((x, y, d / 2)) for x, y in pts]; n = len(pts); b.faces.new(lo[::-1]); b.faces.new(hi)
        for i in range(n): j = (i + 1) % n; b.faces.new([lo[i], lo[j], hi[j], hi[i]])
        if r: bmesh.ops.bevel(b, geom=[e for e in b.edges if len(e.link_faces) == 2 and abs(e.link_faces[0].normal.dot(e.link_faces[1].normal)) < .8] if False else [e for e in b.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6], offset=r, segments=1, affect='EDGES', clamp_overlap=True)
        bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4]); return s.bm(b, c, at=at, rot=rot, **k)
    def ball(s, c, at, size, sub=2, **k): b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=.5); return s.bm(b, c, at=at, s_=size if np.ndim(size) else (size,) * 3, smooth=k.pop('smooth', 60), **k)
    def grid(s, c, rows, thick=.03, **k):
        """cloth: rows of points, made thick"""
        R = np.array(rows, float); a, b = R.shape[:2]; n = np.zeros_like(R)
        for i in range(a):
            for j in range(b): u = R[min(i + 1, a - 1), j] - R[max(i - 1, 0), j]; v = R[i, min(j + 1, b - 1)] - R[i, max(j - 1, 0)]; w = np.cross(v, u); n[i, j] = w / max(1e-9, np.linalg.norm(w))
        V = list((R + n * thick / 2).reshape(-1, 3)) + list((R - n * thick / 2).reshape(-1, 3)); F = []; o = a * b; I = lambda i, j: i * b + j
        for i in range(a - 1):
            for j in range(b - 1): q = [I(i, j), I(i, j + 1), I(i + 1, j + 1), I(i + 1, j)]; F.append(q); F.append([x + o for x in q[::-1]])
        edge = [I(0, j) for j in range(b)] + [I(i, b - 1) for i in range(1, a)] + [I(a - 1, j) for j in range(b - 2, -1, -1)] + [I(i, 0) for i in range(a - 2, 0, -1)]
        for i in range(len(edge)): p, q = edge[i], edge[(i + 1) % len(edge)]; F.append([q, p, p + o, q + o])
        return s.put(V, F, c, smooth=k.pop('smooth', 50), **k)
    def use(s, m, at=(0, 0, 0), rot=(0, 0, 0), s_=1, bone=None): import copy; q = copy.deepcopy(m); q.moved(place(at, rot, s_)); q.rigid(s.bone if bone is None else bone); s.out.append(q); return s
    def both(s, f):
        """makes something on the right, and the same mirrored on the left"""
        k = len(s.out); f(s)
        for m in s.out[k:]:
            import copy
            q = copy.deepcopy(m); q.v[:, 0] *= -1; q.n[:, 0] *= -1; q.f = q.f[:, ::-1]; s.out.append(q)
        return s
    def done(s, ao=.5, far=None, floor=False):
        m = Mesh()
        for q in s.out: m.join(q)
        return shade(m, ao, far, floor) if ao else m
def dirs(n=40):
    g = (1 + 5 ** .5) / 2; return [Vector((math.cos(2 * PI * i / g) * math.sqrt(1 - z * z), math.sin(2 * PI * i / g) * math.sqrt(1 - z * z), z)) for i in range(n) for z in [1 - (2 * i + 1) / n]]
DIRS = dirs()
def shade(m, k=.5, far=None, floor=False):
    """darkens corners and gaps: for every corner, how much of its view is blocked nearby"""
    size = np.linalg.norm(m.v.max(0) - m.v.min(0)); far = far or size * .22; V = [Vector(v) for v in m.v]; tree = BVHTree.FromPolygons(V, [list(map(int, f)) for f in m.f]); seen = {}
    for i in range(len(V)):
        key = (tuple(np.round(m.v[i], 3)), tuple(np.round(m.n[i], 1)))
        if key not in seen:
            n = Vector(m.n[i]); p = V[i] + n * (size * .004); hit = tot = 0
            for d in DIRS:
                c = d.dot(n)
                if c <= .05: continue
                tot += c; h = tree.ray_cast(p, d, far)
                if h[0] is not None: hit += c * (1 - .6 * h[3] / far)
                elif floor and d.y < 0 and (p.y / -d.y) < far: hit += c * (1 - .6 * (p.y / -d.y) / far)
            seen[key] = 1 - k * hit / max(tot, 1e-6)
        m.c[i] *= seen[key]
    return m
def blob(parts, voxel=.03, smooth=6, keep=.35):
    """melts shapes into one smooth body (for animals). parts: a Kit. Returns corners and faces"""
    m = Mesh()
    for q in parts.out: m.join(q)
    me = bpy.data.meshes.new('b'); me.from_pydata([tuple(v) for v in m.v], [], [tuple(map(int, f)) for f in m.f]); me.validate(); o = bpy.data.objects.new('b', me); bpy.context.collection.objects.link(o)
    a = o.modifiers.new('r', 'REMESH'); a.mode = 'VOXEL'; a.voxel_size = voxel; b = o.modifiers.new('s', 'SMOOTH'); b.factor = .5; b.iterations = smooth; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = keep; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = [tuple(v.co) for v in e.vertices]; F = [list(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); return V, F
