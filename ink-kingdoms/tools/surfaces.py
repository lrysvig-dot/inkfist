"""Bakes assets/surfaces.js: what brick, stone, wood, cloth, ground... look like, 19 pictures of 512 x 512 dots with colour and height.
   python3 -I surfaces.py RAW OUT.js      needs numpy, Pillow and node
   RAW: a folder with NAME.c.png (colour) and NAME.n.png (normal map) of the free scans named in assets/CREDITS.txt (from Poly Haven and ambientCG, CC0).
   Colours are stored as how much a dot differs from the average, so that a building's own colour still decides: sqrt(difference / 4), 128 is average."""
import sys, os, io, base64, subprocess, tempfile
import numpy as np
from PIL import Image
Z, RAW, OUT = 512, sys.argv[1], sys.argv[2]
NAMES = 'plain brick stone plank log plaster thatch metal concrete cloth rock grass dirt leaf cobble glass glow steel bark'.split()
with tempfile.TemporaryDirectory() as t:
    f = os.path.join(t, 'p.raw'); subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'patterns.js'), f], check=True, stdout=subprocess.DEVNULL)
    PAT = np.fromfile(f, np.uint8).reshape(-1, Z, Z, 2).astype(float) / [127.5, 255]
fx, fy = np.meshgrid(np.fft.fftfreq(Z), np.fft.fftfreq(Z)); F2 = fx * fx + fy * fy
def blur(a, s): return np.stack([np.fft.ifft2(np.fft.fft2(a[..., i]) * np.exp(-2 * np.pi ** 2 * s * s * F2)).real for i in range(a.shape[2])], 2)
def load(n, k, turn): a = np.asarray(Image.open(f'{RAW}/{n}.{k}.png').convert('RGB').resize((Z, Z), Image.LANCZOS)).astype(float) / 255; return np.rot90(a) if turn else a
def colour(n, flat=.7, chroma=.6, punch=1., turn=False):
    """how much each dot differs from the average. flat: how much of the slow light and dark patches goes away; chroma: how much of the differences in hue stays"""
    c = load(n, 'c', turn) ** 2.2; c = c / np.maximum(blur(c, 60), 1e-3) ** flat; c /= c.mean((0, 1)); l = c @ [.3, .55, .15]; c = l[..., None] + (c - l[..., None]) * chroma; return np.maximum(c, .002) ** punch
def height(n, turn=False):
    """adds up the slopes of a normal map. Which way its green goes differs: the right way is the one whose slopes agree with each other"""
    m = load(n, 'n', False) * 2 - 1; gx, g = -m[..., 0] / np.maximum(m[..., 2], .2), m[..., 1] / np.maximum(m[..., 2], .2); gx -= gx.mean(); g -= g.mean(); best = None
    for s in (1, -1):
        X, Y = np.fft.fft2(gx), np.fft.fft2(g * s); sx, sy = np.sin(2 * np.pi * fx), np.sin(2 * np.pi * fy); D = sx * sx + sy * sy; D[D < 1e-9] = 1; bad = (abs(sy * X - sx * Y) ** 2).sum()
        if best is None or bad < best[0]: best = (bad, np.fft.ifft2((-1j * sx * X - 1j * sy * Y) / D * (1 - np.exp(-2 * np.pi ** 2 * 22 ** 2 * F2))).real)   # only what is small: no slow hills
    h = best[1]; a, b = np.percentile(h, [1, 99]); h = np.clip((h - a) / max(b - a, 1e-6), 0, 1); return np.rot90(h) if turn else h
def pat(n): p = PAT[NAMES.index(n)]; return np.repeat(p[..., :1], 3, 2) / max(p[..., 0].mean(), .01), p[..., 1]
def photo(n, turn=False, **k): return colour(n, turn=turn, **k), height(n, turn)
def both(a, b, ca=1., cb=1., h=.65): return np.maximum(a[0], .002) ** ca * np.maximum(b[0], .002) ** cb, a[1] * h + b[1] * (1 - h)
rock = photo('rock_05', chroma=.5); steel = photo('Metal009', punch=1.6); sand = photo('sandstone_cracks', chroma=.3, punch=1.5); PICS = {
    'plain': pat('plain'), 'brick': photo('wall.brick-red', flat=.5, chroma=.8), 'stone': both(pat('stone'), rock, .9, .75), 'plank': photo('WoodFloor041', flat=.3, chroma=.5, punch=.8), 'log': photo('wall.oak', turn=True, punch=1.7, flat=.4),
    'plaster': photo('wall.plaster-white', flat=.7, chroma=.35, punch=.7), 'thatch': pat('thatch'), 'metal': both(pat('metal'), steel, 1, .8, .8), 'concrete': both(pat('concrete'), photo('wall.plaster-white', flat=.7, chroma=.35, punch=.75), 1, 1, .7), 'cloth': photo('fabric.linen', punch=1.6),
    'rock': both(rock, sand, 1.1, .7, .45), 'grass': photo('aerial_grass_rock', flat=.85, chroma=.3), 'dirt': photo('forrest_ground_03', flat=.8, chroma=.8, punch=1.15), 'leaf': pat('leaf'), 'cobble': both(pat('cobble'), rock, 1, .6, .75),
    'glass': (np.ones((Z, Z, 3)), np.full((Z, Z), .5)), 'glow': (np.ones((Z, Z, 3)), np.full((Z, Z), .5)), 'steel': steel, 'bark': photo('bark_brown_02', flat=.75, chroma=.35)}
C, H = [], []
for n in NAMES: c, h = PICS[n]; c = c / c.mean((0, 1)); C.append(np.sqrt(np.clip(c / 4, 0, 1))); H.append(np.clip(h, 0, 1))
def pack(a, q): b = io.BytesIO(); Image.fromarray((a * 255 + .5).astype(np.uint8)).save(b, 'WEBP', quality=q, method=6); return base64.b64encode(b.getvalue()).decode()
c, h = pack(np.concatenate(C), 84), pack(np.concatenate(H), 78); open(OUT, 'w').write(f'/* Made by tools/surfaces.py. Scans: see CREDITS.txt */\nwindow.SURFACES = {{ names: {NAMES}, size: {Z}, colour: "data:image/webp;base64,{c}", height: "data:image/webp;base64,{h}" }};\n'); print(len(c) // 1024, len(h) // 1024, 'kB')
if len(sys.argv) > 3: Image.fromarray((np.concatenate([np.concatenate([x[:256, :256] for x in C], 1), np.concatenate([np.repeat(x[:256, :256, None], 3, 2) for x in H], 1)]) * 255).astype(np.uint8)).save(sys.argv[3])
