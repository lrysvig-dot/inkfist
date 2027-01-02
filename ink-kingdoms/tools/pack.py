"""Packs meshes, skeletons and clips into assets/models.js: one small file the game can load anywhere, also by opening index.html from a folder."""
import base64, json, math, numpy as np
SLOTS = ['', 'team', 'team2', 'skin', 'hair', 'coat', 'coat2', 'pants', 'boots', 'glove', 'belt', 'metal', 'under', 'hat', 'hat2', 'gold', 'wood', 'fur', 'mane', 'hoof', 'cloth', 'cloth2', 'body', 'body2', 'wall', 'roof', 'trim', 'glow', 'cape', 'badge', 'face', 'beard', 'eye', 'brow', 'tie']
SI = {k: i for i, k in enumerate(SLOTS)}; ONE = 170            # a slot's shade of 170 is exactly the palette's colour

class Mesh:
    """v: places, n: normals, c: colours 0-255, s: slots, b/w: bones and weights, f: triangles"""
    def __init__(s): s.v = np.zeros((0, 3)); s.n = np.zeros((0, 3)); s.c = np.zeros((0, 3)); s.s = np.zeros(0, int); s.f = np.zeros((0, 3), int); s.b = np.zeros((0, 4), int); s.w = np.zeros((0, 4))
    def join(s, o):
        k = len(s.v); s.v = np.vstack([s.v, o.v]); s.n = np.vstack([s.n, o.n]); s.c = np.vstack([s.c, o.c]); s.s = np.concatenate([s.s, o.s]); s.f = np.vstack([s.f, o.f + k]); s.b = np.vstack([s.b, o.b]); s.w = np.vstack([s.w, o.w]); return s
    def rigid(s, bone=0): s.b = np.zeros((len(s.v), 4), int); s.b[:, 0] = bone; s.w = np.zeros((len(s.v), 4)); s.w[:, 0] = 1; return s
    def moved(s, M): s.v = s.v @ M[:3, :3].T + M[:3, 3]; R = np.linalg.inv(M[:3, :3]); s.n = s.n @ R; s.n /= np.maximum(1e-9, np.linalg.norm(s.n, axis=1, keepdims=True)); return s

class Pack:
    def __init__(s): s.buf = bytearray(); s.meta = {'slots': SLOTS, 'meshes': {}, 'skels': {}, 'clips': {}}
    def put(s, a):
        while len(s.buf) % 4: s.buf.append(0)
        o = len(s.buf); s.buf += np.ascontiguousarray(a).tobytes(); return o
    def mesh(s, name, m, skin=False, **more):
        assert len(m.v) < 65536, name
        key = np.round(np.hstack([m.v * 2000, m.n * 60, m.c, m.s[:, None]] + ([m.b * (m.w > .02), m.w * 100] if skin else []))).astype(np.int64); _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True); back = back.reshape(-1); order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); first = first[order]; f = rank[back][m.f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
        v, n, c, sl = m.v[first], m.n[first], m.c[first], m.s[first]; lo = v.min(0); hi = v.max(0); e = {'n': len(v), 'k': len(f) * 3, 'lo': np.round(lo, 4).tolist(), 'hi': np.round(hi, 4).tolist()}; lo = np.array(e['lo']); hi = np.array(e['hi'])
        e['p'] = s.put(np.clip(np.round((v - lo) / np.maximum(hi - lo, 1e-6) * 65535), 0, 65535).astype('<u2').T); e['m'] = s.put(np.clip(np.round(n * 127), -127, 127).astype('i1').T); e['c'] = s.put(np.clip(np.round(c), 0, 255).astype('u1').T); e['s'] = s.put(sl.astype('u1')); e['f'] = s.put(f.astype('<u2'))
        if skin:
            w = m.w[first].copy(); b = m.b[first].copy(); o = np.argsort(-w, axis=1)[:, :3]; w = np.take_along_axis(w, o, 1); b = np.take_along_axis(b, o, 1); w /= w.sum(1, keepdims=True); b[w < .01] = 0; q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); e['b'] = s.put(b.astype('u1').T); e['w'] = s.put(q.astype('u1').T)
        e.update(more); s.meta['meshes'][name] = e; return e
    def skel(s, name, bones, parents, t, q, inv): s.meta['skels'][name] = {'bones': bones, 'parents': parents, 't': np.round(t, 5).tolist(), 'q': np.round(q, 6).tolist(), 'inv': np.round(inv, 6).reshape(len(bones), 16).tolist()}; s.meta['clips'][name] = {}
    def clip(s, skel, name, fps, q, t, **more):
        """q: frames x bones x 4, t: frames x bones x 3 (kept only for the bones that really move)"""
        rest = np.array(s.meta['skels'][skel]['t']); mv = [i for i in range(q.shape[1]) if np.abs(t[:, i] - rest[i]).max() > .002]; q = q.copy()
        for k in range(1, len(q)): q[k][(q[k] * q[k - 1]).sum(1) < 0] *= -1
        s.meta['clips'][skel][name] = {'n': len(q), 'fps': fps, 'q': s.put(np.round(q * 32767).astype('<i2')), 'mv': mv, 't': s.put(np.round(t[:, mv] * 8192).clip(-32767, 32767).astype('<i2')), **more}
    def save(s, path):
        open(path, 'w').write('/* Made by tools/build.py: do not edit. Characters, medieval buildings, cars and nature: KayKit by Kay Lousberg (CC0, www.kaylousberg.com). */\nwindow.INK_MODELS = { meta: ' + json.dumps(s.meta, separators=(',', ':')) + ", data: '" + base64.b64encode(bytes(s.buf)).decode() + "' };\n")
        print('packed', len(s.buf) // 1024, 'KB,', len(s.meta['meshes']), 'meshes')
