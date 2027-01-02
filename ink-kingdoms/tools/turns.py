"""Small helpers for turning things, for the animals' animations (people have motion.py)."""
import math, bpy, numpy as np
from mathutils import Matrix
def m2q(M): q = Matrix(M.tolist()).to_quaternion(); return np.array([q.x, q.y, q.z, q.w])
def q2m(q): x, y, z, w = q / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])
def unit(v): v = np.array(v, float); return v / max(1e-9, np.linalg.norm(v))
def between(a, b):
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b
    if c < -.9999: return -np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def rx(a): return np.array([math.sin(a / 2), 0, 0, math.cos(a / 2)])
def ry(a): return np.array([0, math.sin(a / 2), 0, math.cos(a / 2)])
def rz(a): return np.array([0, 0, math.sin(a / 2), math.cos(a / 2)])
def key(t, ks):
    """a smooth path through (time, value) pairs"""
    T = [k[0] for k in ks]; i = max(0, min(len(T) - 2, int(np.searchsorted(T, t, 'right')) - 1)); u = np.clip((t - T[i]) / (T[i + 1] - T[i]), 0, 1); u = u * u * (3 - 2 * u); return np.array(ks[i][1], float) * (1 - u) + np.array(ks[i + 1][1], float) * u
def qmul(a, b): ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0); return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
