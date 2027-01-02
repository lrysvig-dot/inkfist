"""Sculpting in code: shapes that melt into each other like clay, cut out as one skin and then thinned to few triangles.
   Lengths are metres here (a grown man is 1.82), y up, z forwards, x to the left."""
import math, numpy as np
import bpy, bmesh
from mathutils import Matrix, Vector
from numba import njit, prange
from skimage.measure import marching_cubes
@njit(cache=True, parallel=True, fastmath=True)
def field(X, Y, Z, T, R, C, A, K, O, W):
    """how far each point is from the clay. T: kind, R: turned how, C: middle, A: sizes, K: how softly it melts, O: 1 adds, -1 cuts away, 2 keeps only what is inside"""
    nx, ny, nz = len(X), len(Y), len(Z); D = np.empty((nx, ny, nz), np.float32); N = np.empty((nx, ny, nz), np.int16); m = len(T)
    for i in prange(nx):
        for j in range(ny):
            for l in range(nz):
                d = 1e3; tag = 0; far = 1e3
                for q in range(m):
                    x, y, z = X[i] - C[q, 0], Y[j] - C[q, 1], Z[l] - C[q, 2]; a, b, c = A[q, 0], A[q, 1], A[q, 2]
                    u = R[q, 0, 0] * x + R[q, 1, 0] * y + R[q, 2, 0] * z; v = R[q, 0, 1] * x + R[q, 1, 1] * y + R[q, 2, 1] * z; w = R[q, 0, 2] * x + R[q, 1, 2] * y + R[q, 2, 2] * z
                    if T[q] == 0:                                     # egg
                        k0 = math.sqrt((u / a) ** 2 + (v / b) ** 2 + (w / c) ** 2); k1 = math.sqrt((u / (a * a)) ** 2 + (v / (b * b)) ** 2 + (w / (c * c)) ** 2); e = k0 * (k0 - 1) / k1 if k1 > 1e-9 else -min(a, b, c)
                    elif T[q] == 1:                                   # limb: from radius a to radius b over length c (up y); A3 squeezes it front to back
                        s = A[q, 3]; w = w / s; r = math.sqrt(u * u + w * w); bb = (a - b) / c; aa = math.sqrt(max(0., 1 - bb * bb)); kk = -r * bb + v * aa
                        e = math.sqrt(r * r + v * v) - a if kk < 0 else (math.sqrt(r * r + (v - c) ** 2) - b if kk > aa * c else r * aa + v * bb - a); e *= min(1., s)
                    else:                                             # box with round edges A3
                        g = A[q, 3]; px, py, pz = abs(u) - a + g, abs(v) - b + g, abs(w) - c + g; e = math.sqrt(max(px, 0.) ** 2 + max(py, 0.) ** 2 + max(pz, 0.) ** 2) + min(max(px, py, pz), 0.) - g
                    k = K[q]
                    if O[q] == 1:
                        if e < far: far = e; tag = W[q]
                        h = max(k - abs(d - e), 0.) / k if k > 0 else 0.; d = min(d, e) - h * h * k * .25
                    elif O[q] == -1: h = max(k - abs(d + e), 0.) / k if k > 0 else 0.; d = max(d, -e) + h * h * k * .25
                    else: h = max(k - abs(d - e), 0.) / k if k > 0 else 0.; d = max(d, e) + h * h * k * .25
                D[i, j, l] = d; N[i, j, l] = tag
    return D, N
@njit(cache=True, parallel=True, fastmath=True)
def dist(P, T, R, C, A, K, O):
    """the same for single points"""
    D = np.empty(len(P), np.float64); m = len(T)
    for i in prange(len(P)):
        d = 1e3
        for q in range(m):
            x, y, z = P[i, 0] - C[q, 0], P[i, 1] - C[q, 1], P[i, 2] - C[q, 2]; a, b, c = A[q, 0], A[q, 1], A[q, 2]
            u = R[q, 0, 0] * x + R[q, 1, 0] * y + R[q, 2, 0] * z; v = R[q, 0, 1] * x + R[q, 1, 1] * y + R[q, 2, 1] * z; w = R[q, 0, 2] * x + R[q, 1, 2] * y + R[q, 2, 2] * z
            if T[q] == 0: k0 = math.sqrt((u / a) ** 2 + (v / b) ** 2 + (w / c) ** 2); k1 = math.sqrt((u / (a * a)) ** 2 + (v / (b * b)) ** 2 + (w / (c * c)) ** 2); e = k0 * (k0 - 1) / k1 if k1 > 1e-9 else -min(a, b, c)
            elif T[q] == 1:
                s = A[q, 3]; w = w / s; r = math.sqrt(u * u + w * w); bb = (a - b) / c; aa = math.sqrt(max(0., 1 - bb * bb)); kk = -r * bb + v * aa
                e = math.sqrt(r * r + v * v) - a if kk < 0 else (math.sqrt(r * r + (v - c) ** 2) - b if kk > aa * c else r * aa + v * bb - a); e *= min(1., s)
            else: g = A[q, 3]; px, py, pz = abs(u) - a + g, abs(v) - b + g, abs(w) - c + g; e = math.sqrt(max(px, 0.) ** 2 + max(py, 0.) ** 2 + max(pz, 0.) ** 2) + min(max(px, py, pz), 0.) - g
            k = K[q]
            if O[q] == 1: h = max(k - abs(d - e), 0.) / k if k > 0 else 0.; d = min(d, e) - h * h * k * .25
            elif O[q] == -1: h = max(k - abs(d + e), 0.) / k if k > 0 else 0.; d = max(d, -e) + h * h * k * .25
            else: h = max(k - abs(d - e), 0.) / k if k > 0 else 0.; d = max(d, e) + h * h * k * .25
        D[i] = d
    return D
def rot(rx=0, ry=0, rz=0): return np.array(Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X') @ Matrix.Rotation(rz, 3, 'Z'))
def along(a, b):
    """a turn that makes y point from a to b, keeping z as forward as it can"""
    y = np.array(b, float) - np.array(a, float); L = np.linalg.norm(y); y /= L; f = np.array([0, 0, 1.]) if abs(y[2]) < .95 else np.array([0, 1., 0]); z = f - y * (f @ y); z /= np.linalg.norm(z); return np.stack([np.cross(y, z), y, z], 1), L
class Clay:
    def __init__(s): s.p = []; s.tags = ['']; s.tag = ''; s.warp = None; s.bump = None
    def _(s, t, R, c, a, k, o, tag):
        tag = s.tag if tag is None else tag
        if tag not in s.tags: s.tags.append(tag)
        s.p.append((t, np.array(R, float), np.array(c, float), np.array(list(a) + [0] * (4 - len(a)), float), k, o, s.tags.index(tag))); return s
    def egg(s, c, r, k=.02, turn=(0, 0, 0), o=1, tag=None): r = (r,) * 3 if np.ndim(r) == 0 else r; return s._(0, rot(*turn), c, r, k, o, tag)
    def limb(s, a, b, ra, rb, k=.02, flat=1, o=1, tag=None, roll=0):
        R, L = along(a, b); R = R @ rot(0, roll, 0)
        if abs(ra - rb) > L * .95: L = abs(ra - rb) / .95
        return s._(1, R, a, (ra, rb, L, flat), k, o, tag)
    def path(s, pts, rs, k=.01, join=.0, **m):
        """a limb through many points"""
        rs = [rs] * len(pts) if np.ndim(rs) == 0 else rs
        for i in range(len(pts) - 1): s.limb(pts[i], pts[i + 1], rs[i], rs[i + 1], k=k, **m)
        return s
    def box(s, c, r, k=.01, turn=(0, 0, 0), round=.005, o=1, tag=None): return s._(2, rot(*turn), c, (*r, round), k, o, tag)
    def both(s, f):
        """f puts clay on the left side (x > 0); the right side gets the same"""
        n = len(s.p); f(s)
        for t, R, c, a, k, o, w in s.p[n:]: M = np.diag([-1., 1, 1]); s.p.append((t, M @ R @ M, M @ c, a, k, o, w))
        return s
    def eval(s, X, Y, Z): T, R, C, A, K, O, W = zip(*s.p); return field(np.asarray(X, float), np.asarray(Y, float), np.asarray(Z, float), np.array(T), np.array(R), np.array(C), np.array(A), np.array(K, float), np.array(O), np.array(W))
    def at(s, P):
        """how far these single points are from the clay"""
        T, R, C, A, K, O, W = zip(*s.p); P = np.ascontiguousarray(np.asarray(P, float).reshape(-1, 3)); d = dist(P, np.array(T), np.array(R), np.array(C), np.array(A), np.array(K, float), np.array(O)); return d if s.bump is None else d + s.bump(*P.T)
    def out(s, P, D, far=.6):
        """from far outside back towards P along D: where the surface is met. Gives the places"""
        P = np.asarray(P, float).reshape(-1, 3); D = np.broadcast_to(np.asarray(D, float), P.shape); t = np.broadcast_to(np.asarray(far, float), (len(P),)).copy()
        for _ in range(60): t = np.maximum(0, t - np.clip(s.at(P + D * t[:, None]), 0, .05) * .9)
        return P + D * t[:, None]
    def skin(s, lo, hi, cell, tris=None, keep=None, smooth=0):
        """cuts the surface out. Gives corners, normals, triangles and each corner's tag. keep(V): 0..1, how much a place must keep its detail"""
        ax = [np.arange(a, b + cell, cell) for a, b in zip(lo, hi)]; D, N = s.eval(*ax)
        if s.bump is not None: D = D + s.bump(*np.meshgrid(*ax, indexing='ij')).astype(np.float32)
        V, F, _, _ = marching_cubes(D, 0., spacing=(cell,) * 3); V = V + np.array(lo); F = F[:, ::-1]
        # exact smooth normals from the field itself
        from scipy.ndimage import map_coordinates
        n0 = lambda V: (lambda q: -q / np.maximum(1e-9, np.linalg.norm(q, axis=1, keepdims=True)))(np.stack([map_coordinates(D, ((V - np.array(lo)) / cell - np.eye(3)[a] * .7).T, order=1, mode='nearest') - map_coordinates(D, ((V - np.array(lo)) / cell + np.eye(3)[a] * .7).T, order=1, mode='nearest') for a in range(3)], 1)) * 1.
        if tris and len(F) > tris:
            me = bpy.data.meshes.new('m'); me.from_pydata(V.tolist(), [], F.tolist()); ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob)
            md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = tris / len(F)
            if keep is not None:
                g = ob.vertex_groups.new(name='k'); w = np.clip(keep(V), 0, 1); q = np.round(w * 20).astype(int)
                for v in np.unique(q): g.add(np.nonzero(q == v)[0].tolist(), float(v) / 20, 'REPLACE')
                md.vertex_group = 'k'; md.invert_vertex_group = True; md.vertex_group_factor = 1.
            e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2 = e.to_mesh(); m2.calc_loop_triangles(); V = np.array([v.co[:] for v in m2.vertices]); F = np.array([t.vertices[:] for t in m2.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
        nn = n0(V); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        if (c * nn[F[:, 0]]).sum() < 0: F = F[:, ::-1]
        ix = np.clip(np.round((V - np.array(lo)) / cell).astype(int), 0, np.array(D.shape) - 1); tag = np.array(s.tags, object)[N[ix[:, 0], ix[:, 1], ix[:, 2]]]
        return V, nn, F, tag
def soft(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def gauss(P, c, r): return np.exp(-(((P - np.array(c)) / np.array(r)) ** 2).sum(-1))
