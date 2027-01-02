"""Buildings, props, trees, rocks and cars from KayKit's packs, with their colours sorted into slots (roof, stone, wood...) so that every country can have its own."""
import glob, colorsys, numpy as np
from glb import G
from pack import Mesh, SI, ONE
def node_m(n):
    M = np.eye(4); t = n.get('translation', [0, 0, 0]); q = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1]); x, y, z, w = q
    M[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]]) * np.array(s); M[:3, 3] = t; return M
def load(path, size=1., slots='roof wall wood', only=None, skip=()):
    """only, skip: names of the model's parts"""
    g = G(path); j = g.j; out = Mesh()
    def go(i, M):
        n = j['nodes'][i]; M = M @ node_m(n); nm = n.get('name', '')
        if 'mesh' in n and not (only and not any(o in nm for o in only)) and not any(o in nm for o in skip):
            for pr in j['meshes'][n['mesh']]['primitives']:
                a = pr['attributes']; m = Mesh(); m.v = g.acc(a['POSITION']).astype(float); m.n = g.acc(a['NORMAL']).astype(float); m.c = g.sample(g.acc(a['TEXCOORD_0'])).astype(float); m.f = g.acc(pr['indices']).reshape(-1, 3).astype(int); m.s = np.zeros(len(m.v), int)
                tri = m.c[m.f].mean(1); kind = {}
                for k, c in enumerate(m.c):
                    h, l, s = colorsys.rgb_to_hls(*(c / 255)); v = c.max(); s2 = (v - c.min()) / max(1, v)
                    q = 'roof' if .5 < h < .68 and s2 > .5 else 'wood' if (h < .09 or h > .97) and .3 < s2 < .72 and v < 215 else 'wall' if s2 < .2 and v < 190 else 'leaf' if .25 < h < .5 and s2 > .4 else ''
                    if q and q in slots: m.s[k] = SI['team' if q == 'roof' and 'team' in slots else 'body' if q == 'leaf' else q]; kind.setdefault(q, []).append(k)
                mid = {'roof': 128., 'wood': 112., 'wall': 128., 'leaf': 92.}
                for q, ks in kind.items(): L = m.c[ks] @ [.3, .59, .11]; m.c[ks] = np.clip(ONE * (L / mid[q]), 30, 250)[:, None]
                m.rigid(0); m.moved(M); out.join(m)
        for c in n.get('children', []): go(c, M)
    for i in j['scenes'][j.get('scene', 0)]['nodes']: go(i, np.eye(4))
    out.v *= size; return out
def make(pk, K, shade):
    find = lambda n: sorted(p for p in glob.glob(f'{K}/**/{n}.gltf', recursive=True))[0]; S = 2.3
    def add(name, file, size=S, **o): more = o.pop('more', {}); m = load(find(file), size, **o); pk.mesh(name, m, **more)
    for n in 'archeryrange barracks blacksmith castle church home_A home_B market tower_A tower_B tower_base well windmill watermill'.split(): add('b_' + n, f'building_{n}_blue', skip=('fan', 'wheel', 'blade', 'top_fan'))
    for n in ('windmill',): add('b_' + n + '_fan', f'building_{n}_blue', only=('fan', 'blade'))
    add('b_destroyed', 'building_destroyed'); [add('b_stage_' + c, 'building_stage_' + c) for c in 'ABC']
    for n in 'barrel bucket_arrows bucket_water crate_A_big crate_B_big crate_long_A crate_long_B crate_long_C crate_open ladder pallet resource_lumber resource_stone sack target tent weaponrack wheelbarrow'.split(): add('p_' + n, n, slots='roof team wood')
    for n in ('tree_single_A', 'tree_single_B'): add('n_' + n, n, slots='leaf')
    for n in 'A B C D E'.split(): add('n_rock_' + n, 'rock_single_' + n, slots='wall')
    add('n_mountain', 'mountain_A', slots='wall'); add('n_cloud_big', 'cloud_big'); add('n_cloud_small', 'cloud_small')
    for n in 'ABCDEFGH': add('c_' + n, 'building_' + n, 1.15, slots='')
    for n in ('hatchback', 'sedan', 'stationwagon', 'taxi', 'police'): add('c_' + n, 'car_' + n, 1.7, slots='')
    for n in ('watertower', 'bush', 'streetlight', 'bench', 'box_A', 'dumpster', 'firehydrant'): add('c_' + n, n, 1.7 if n != 'bush' else 2, slots='')
