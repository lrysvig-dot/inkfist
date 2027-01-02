"""Everything people wear and carry. Hats are made round the head bone (eyes at .36, brow .5, top of the head 1.0), weapons round the hand.
   Blades point up (y). Guns point forwards (z) and are held at 0."""
from kit import *
STEEL = '#aab6c0'; DARK = '#3c444d'; IRON = '#59636e'; GOLD = '#e8b83a'; WOOD = '#8a5a34'; WOOD2 = '#6b4226'; ROPE = '#c9ab74'; WHITE = '#f2f1ec'; BLACK = '#2a2c33'; RED = '#d23b32'; BRASS = '#c9973f'; LEATHER = '#7d4f31'
SZ = .93
def skull(p=0, y0=.5, top=0): return [(.565 + p, y0), (.575 + p, .6), (.555 + p, .76), (.47 + p, .91 + top * .5), (.27 + p, 1.02 + top + p * .5), (0, 1.06 + top + p)]
def ring(r, y, n=28, sz=SZ, f=None): return [(math.sin(i / n * 2 * PI) * r, y + (f(i / n * 2 * PI) if f else 0), math.cos(i / n * 2 * PI) * r * sz) for i in range(n + 1)]
HATS = {}; GEAR = {}; HAND = {}; CLOTH = {}
def hat(f): HATS[f.__name__] = f; return f
def gear(f): GEAR[f.__name__] = f; return f
def hand(f): HAND[f.__name__] = f; return f
def cloth(f): CLOTH[f.__name__] = f; return f
def brim(k, c, r0, y0, shape, n=42, th=.035, rings=4, sz=SZ):
    """a hat's brim. shape(angle) -> (how wide, how far the edge bends up)"""
    rows = []
    for i in range(rings + 1):
        u = i / rings; row = []
        for j in range(n + 1): a = j / n * 2 * PI; R, up = shape(a); r = r0 + (R - r0) * u; row.append((math.sin(a) * r, y0 + up * u ** 1.8, math.cos(a) * r * sz))
        rows.append(row)
    k.grid(c, rows[::-1], th)
    return rows[-1]
# ---------- hats ----------
@hat
def tricorn(k):
    k.lathe('hat', skull(.01, .56, -.02), sz=SZ); c = lambda a: (1 + math.cos(3 * a)) / 2
    e = brim(k, 'hat', .56, .6, lambda a: (.66 + .3 * c(a) ** 1.5, .36 - .3 * c(a) ** 1.3)); k.tube('#efe3c2', e, .024, seg=6); k.cyl('team', (-.42, .86, .42), .11, .05, rot=(PI / 2, -.75, 0), seg=10); k.cyl(WHITE, (-.44, .86, .445), .05, .05, rot=(PI / 2, -.75, 0), seg=8)
@hat
def kepi(k):
    k.lathe('hat', [(.57, .5), (.575, .62), (.52, .86), (.5, 1.0)], sz=SZ, hollow=True, f=lambda a, r, y: (r, y + (.5 - .5 * math.cos(a)) * .16 * max(0, (y - .5) * 2) - .04 * math.cos(a) * (y > .8))); k.lathe('hat*.8', [(.525, -.05), (.53, 0), (.49, .03), (0, .01)], at=(0, 1.055, 0), rot=(.155, 0, 0), sz=SZ); k.lathe('hat2', [(.585, .5), (.59, .6)], sz=SZ); visor(k); k.tube(GOLD, [(math.sin(a) * .595, .625, math.cos(a) * .595 * SZ) for a in np.linspace(-1.5, 1.5, 15)], .018, seg=5); k.cyl('badge', (0, .82, .5), .1, .04, rot=(PI / 2 - .25, 0, 0), seg=8)
def visor(k, c=BLACK, y=.52, r=.3):
    rows = []
    for u in (1, .5, 0): rows.append([(math.sin(a) * (.57 + u * r * .55 * math.cos(a) ** .6), y - .1 * u * math.cos(a), math.cos(a) * (.57 + u * r) * SZ) for a in np.linspace(-1.05, 1.05, 13)])
    k.grid(c, rows, .03)
@hat
def m1(k):
    k.lathe('hat', [(.655, .44), (.64, .5), (.6, .62), (.585, .78), (.5, .95), (.3, 1.07), (0, 1.12)], sz=.98, f=lambda a, r, y: (r + (.05 * max(0, math.cos(a)) if y < .46 else 0), y + (.03 * math.cos(a) if y < .5 else 0))); k.tube('hat*.72', ring(.615, .6, sz=.98), .02, seg=5); k.box('team', (0, .76, .565), (.24, .17, .03), rot=(-.14, 0, 0)); k.tube(LEATHER, [(.55, .46, .1), (.53, .12, .16), (.3, -.03, .34), (0, -.06, .42), (-.3, -.03, .34), (-.53, .12, .16), (-.55, .46, .1)], .02, seg=5)
@hat
def medic(k): m1(k); k.cyl(WHITE, (0, .78, .575), .17, .04, rot=(PI / 2 - .16, 0, 0), seg=16); k.box(RED, (0, .785, .6), (.22, .07, .03), rot=(-.16, 0, 0), r=.005); k.box(RED, (0, .785, .6), (.07, .22, .03), rot=(-.16, 0, 0), r=.005)
@hat
def seal(k):
    k.lathe('hat', [(.61, .42), (.6, .6), (.575, .8), (.48, .97), (.28, 1.07), (0, 1.1)], sz=.97); k.both(lambda k: k.box('hat*.8', (.6, .42, -.02), (.08, .34, .3), r=.03)); k.box(DARK, (0, .82, .56), (.2, .2, .08), rot=(-.2, 0, 0)); k.box(DARK, (0, .78, .68), (.34, .08, .16))
    for x in (-.11, .11): k.cyl(BLACK, (x, .78, .8), .085, .2, rot=(PI / 2, 0, 0), seg=10); k.cyl('#7dffb0', (x, .78, .9), .06, .02, rot=(PI / 2, 0, 0), seg=10)
    k.box('team', (0, .98, -.2), (.3, .05, .3), rot=(-.35, 0, 0))
@hat
def coonskin(k):
    k.lathe('fur', [(.6, .46), (.63, .55), (.62, .74), (.58, .9), (.4, 1.03), (0, 1.06)], sz=SZ, seg=20, noise=.014, smooth=25); k.lathe('fur*.75', [(.62, .44), (.655, .52), (.63, .62)], sz=SZ, seg=20, noise=.014, smooth=25)
    for i in range(6): a = i / 6; k.ball('fur' if i % 2 else 'fur*.45', (.18, .5 - a * .72, -.62 - .1 * math.sin(a * 3)), (.2 - .04 * (i == 5), .17, .18), sub=1, noise=.01)
@hat
def cowboy(k):
    k.lathe('hat', [(.57, .56), (.56, .7), (.53, .95), (.5, 1.16), (.36, 1.24), (0, 1.16)], sz=SZ, f=lambda a, r, y: (r * (1 - .18 * max(0, math.cos(a)) ** 3 * max(0, (y - .7) * 2)), y)); k.lathe('hat2', [(.585, .6), (.58, .72)], sz=SZ); k.box(GOLD, (0, .66, .55), (.14, .12, .04)); e = brim(k, 'hat', .56, .58, lambda a: (.98, .3 * abs(math.sin(a)) ** 3 - .06 * abs(math.cos(a)))); k.tube('hat*.8', e, .022, seg=5)
@hat
def beret(k): k.lathe('hat', [(.57, .52), (.62, .6), (.7, .7), (.66, .8), (.4, .88), (0, .9)], sz=SZ, rot=(0, 0, .16), at=(.06, .03, 0)); k.lathe('hat*.7', [(.57, .46), (.59, .5), (.6, .7)], sz=SZ); k.ext(GOLD, [(-.08, .09), (.08, .09), (.07, -.02), (0, -.1), (-.07, -.02)], .03, at=(-.24, .7, .5), rot=(-.15, -.35, 0)); k.box('team', (.3, .66, .53), (.2, .1, .03), rot=(0, .45, 0))
@hat
def cap(k): k.lathe('hat', [(.57, .5), (.575, .6), (.57, .76), (.5, .86), (0, .9)], sz=SZ); k.lathe('hat2', [(.585, .5), (.585, .6)], sz=SZ); visor(k); k.cyl('badge', (0, .7, .535), .09, .04, rot=(PI / 2, 0, 0), seg=5)
@hat
def peaked(k): k.lathe('hat', [(.565, .5), (.57, .64), (.68, .78), (.66, .84), (0, .9)], sz=SZ, f=lambda a, r, y: (r, y + .06 * math.cos(a) * (y > .7))); k.lathe('hat2', [(.58, .5), (.58, .63)], sz=SZ); visor(k); k.cyl('badge', (0, .72, .57), .09, .04, rot=(PI / 2 + .3, 0, 0), seg=5)
@hat
def brodie(k): k.lathe('hat', [(.58, .56), (.575, .68), (.52, .86), (.34, .98), (0, 1.02)], sz=SZ); brim(k, 'hat', .55, .6, lambda a: (.86, -.07)); k.box('team', (0, .76, .52), (.2, .15, .03), rot=(-.25, 0, 0))
@hat
def kettle(k): k.lathe('metal', [(.58, .58), (.575, .7), (.52, .88), (.32, 1.0), (0, 1.04)], sz=SZ); e = brim(k, 'metal', .55, .62, lambda a: (.84, -.13)); k.tube('metal*.8', e, .024, seg=6); k.tube('metal*1.15', [(0, .7, .56), (0, .92, .46), (0, 1.05, .2), (0, 1.07, 0), (0, 1.05, -.2), (0, .92, -.46), (0, .7, -.56)], .035, seg=6); k.lathe('team', [(.585, .64), (.58, .71)], sz=SZ)
@hat
def greathelm(k):
    k.lathe('metal', [(.55, -.16), (.6, 0), (.62, .4), (.6, .8), (.48, .98), (0, 1.05)], sz=.99, seg=18, f=lambda a, r, y: (r + .05 * max(0, math.cos(a)) ** 4, y)); k.box(GOLD, (0, .45, .67), (.1, 1.0, .05), r=.015); k.box(GOLD, (0, .4, .63), (.86, .1, .07), r=.015); k.box(BLACK, (.22, .4, .655), (.28, .05, .06), r=.01, rot=(0, .3, 0)); k.box(BLACK, (-.22, .4, .655), (.28, .05, .06), r=.01, rot=(0, -.3, 0))
    for i in range(6): k.cyl(BLACK, (.16 + .1 * (i % 3), .02 + .12 * (i // 3), .63 - .03 * (i % 3)), .024, .05, rot=(PI / 2, .3, 0), seg=6)
    k.lathe('metal*.8', [(.615, .78), (.63, .84), (.6, .9)], sz=.99, seg=18)
def plume(k, c='team', at=(0, 1.0, -.05), h=.5, n=5, back=.5):
    for i in range(n): u = i / (n - 1); a = .5 - u * 1.9; k.tube(c if i % 2 == 0 else c + '*.85' if c[0] != '#' else c, [(at[0], at[1], at[2]), (at[0], at[1] + h * .6 * math.cos(a * .5), at[2] + h * .5 * math.sin(a)), (at[0], at[1] + h * math.cos(a) * .8, at[2] + h * (math.sin(a)) * 1.2 - .1)], [.05, .1, .03], seg=6)
@hat
def crest(k): plume(k, at=(0, 1.14, -.1), h=.55)
@hat
def bearskin(k):
    k.lathe('hat', [(.56, .46), (.63, .55), (.65, .8), (.62, 1.1), (.51, 1.34), (.28, 1.46), (0, 1.48)], sz=.95, seg=22, noise=.016, smooth=25); k.tube(GOLD, [(.5, .46, .32), (.42, .12, .44), (.25, -.03, .5), (0, -.07, .54), (-.25, -.03, .5), (-.42, .12, .44), (-.5, .46, .32)], .026, seg=6); k.tube('team', [(.6, .62, .1), (.68, .85, .1), (.67, 1.08, .08)], [.05, .08, .03], seg=7)
@hat
def shako(k):
    k.lathe('hat', [(.565, .5), (.55, .7), (.56, 1.0), (.6, 1.16), (.57, 1.2), (0, 1.2)], sz=SZ); k.lathe('hat2', [(.6, 1.06), (.62, 1.16)], sz=SZ); k.lathe('hat2', [(.58, .5), (.575, .58)], sz=SZ); visor(k); k.ext(GOLD, [(0, .17), (.05, .06), (.16, .05), (.07, -.02), (.1, -.14), (0, -.07), (-.1, -.14), (-.07, -.02), (-.16, .05), (-.05, .06)], .04, at=(0, .86, .535)); k.tube('team', [(0, 1.1, .55), (0, 1.35, .6), (0, 1.52, .56)], [.05, .09, .03], seg=7); k.tube(WHITE, [(math.sin(a) * .6, .95 - .14 * math.cos(a), math.cos(a) * .58) for a in np.linspace(-1.4, 1.4, 12)], .02, seg=5)
@hat
def jingasa(k): k.lathe('hat', [(.9, .5), (.93, .53), (.6, .74), (.3, .96), (.05, 1.06), (0, 1.06)], sz=.96, seg=18); k.tube(GOLD, ring(.92, .515, sz=.96), .02, seg=5); k.cyl('team', (0, .76, .6), .14, .03, rot=(PI / 2 - .72, 0, 0), seg=14); k.cyl(WHITE, (0, .767, .607), .07, .035, rot=(PI / 2 - .72, 0, 0), seg=10); k.tube('hat*.6', [(.5, .55, .1), (.46, .08, .2), (.2, -.06, .42), (0, -.07, .46), (-.2, -.06, .42), (-.46, .08, .2), (-.5, .55, .1)], .02, seg=5)
@hat
def kabuto(k):
    k.lathe('hat', skull(.035, .5), sz=.97, seg=16, smooth=15); k.tube(GOLD, [(0, .74, .56), (0, .95, .44), (0, 1.1, .1), (0, 1.1, -.1)], .03, seg=6)
    for i in range(4): k.lathe('hat' if i % 2 else 'team', [(.67 + i * .075, .36 - i * .12), (.6 + i * .06, .5 - i * .12)], sz=1, arc=(1.05, 2 * PI - 1.05), seg=16, open=True, hollow=True); k.lathe('hat*.5', [(.59 + i * .06, .5 - i * .12), (.66 + i * .075, .36 - i * .12)], sz=1, arc=(1.05, 2 * PI - 1.05), seg=16, open=True, hollow=True)
    rows = [[(math.sin(a) * (.58 + u * .26), .56 - u * .1 * math.cos(a), math.cos(a) * (.58 + u * .26)) for a in np.linspace(-1, 1, 11)] for u in (1, 0)]; k.grid('hat*.8', rows, .035)
    for s in (-1, 1): k.ext(GOLD, [(0, 0), (s * .1, .02), (s * .34, .3), (s * .42, .72), (s * .26, .42), (s * .05, .18), (0, .16)], .035, at=(0, .62, .62), rot=(-.12, 0, 0))
    k.cyl(GOLD, (0, .7, .645), .1, .05, rot=(PI / 2, 0, 0), seg=14)
    k.both(lambda k: k.ext('team', [(0, 0), (.24, .06), (.26, .3), (.06, .24)], .05, at=(.56, .42, .2), rot=(0, 1.1, 0)))
@hat
def mempo(k): k.lathe('hat2', [(.36, -.16), (.5, .02), (.56, .16), (.53, .27)], sz=1.02, arc=(-1.15, 1.15), seg=12, open=True, hollow=True); k.lathe('hat2*.5', [(.52, .27), (.55, .16), (.49, .02), (.35, -.16)], sz=1.02, arc=(-1.15, 1.15), seg=12, open=True, hollow=True); k.ext('hat2', [(-.09, -.1), (.09, -.1), (0, .14)], .14, at=(0, .25, .57)); k.both(lambda k: k.tube(WHITE, [(.04, .17, .6), (.2, .13, .57), (.36, .2, .48)], [.035, .035, .01], seg=5)); k.box('#5a1c18', (0, .06, .55), (.26, .05, .04), rot=(.3, 0, 0))
@hat
def straw(k):
    k.lathe('hat', [(.98, .42), (1.0, .46), (.7, .68), (.35, .92), (.06, 1.08), (0, 1.08)], sz=.97, seg=20)
    for r, y in ((.86, .565), (.66, .712), (.46, .85), (.26, .985)): k.tube('hat*.8', ring(r, y, sz=.97), .018, seg=5)
    k.tube('team', [(.5, .55, .1), (.46, .08, .2), (.2, -.06, .42), (0, -.07, .46), (-.2, -.06, .42), (-.46, .08, .2), (-.5, .55, .1)], .022, seg=5)
@hat
def ninja(k):
    k.lathe('hat', skull(.02, .52), sz=.95, seg=18); k.lathe('hat', [(.44, -.16), (.55, 0), (.575, .2), (.565, .27)], sz=.98, seg=18, f=lambda a, r, y: (r, y - (.02 * max(0, math.cos(a)) if y > .2 else 0))); k.lathe('hat', [(.57, .2), (.58, .4), (.585, .6)], sz=.95, arc=(.95, 2 * PI - .95), seg=14, open=True, hollow=True); k.lathe('hat*.9', [(.6, .54), (.615, .6), (.6, .66)], sz=.95, seg=18, open=True, hollow=True); k.box(IRON, (0, .6, .56), (.34, .14, .04)); k.ball('hat', (0, .6, -.58), (.16, .14, .12), sub=1); k.both(lambda k: k.tube('team', [(.02, .6, -.6), (.1, .45, -.74), (.07, .22, -.8), (.14, 0, -.9)], [.05, .06, .06, .02], seg=6, flat=.35))
@hat
def headband(k): k.lathe('team', [(.56, .5), (.58, .54), (.575, .62), (.55, .65)], sz=SZ, seg=18, open=True, hollow=True); k.cyl(RED, (0, .58, .535), .06, .03, rot=(PI / 2, 0, 0), seg=12); k.ball('team', (0, .57, -.56), (.13, .11, .1), sub=1); k.both(lambda k: k.tube('team', [(.02, .57, -.58), (.1, .42, -.68), (.08, .22, -.7)], [.04, .05, .02], seg=6, flat=.35))
@hat
def furhat(k):
    k.lathe('hat', [(.55, .6), (.5, .8), (.34, 1.02), (.12, 1.2), (.06, 1.24), (0, 1.24)], sz=SZ, seg=12, smooth=20); k.ball('team', (0, 1.29, 0), .15, sub=1); k.lathe('fur', [(.57, .48), (.68, .52), (.71, .64), (.66, .76), (.54, .76)], sz=.96, seg=22, noise=.018, smooth=25); k.both(lambda k: k.ball('fur', (.57, .3, -.06), (.16, .5, .34), sub=2, noise=.014, smooth=25))
    for i in range(4): a = i * PI / 2 + PI / 4; k.tube('team', [(math.sin(a) * .5, .8, math.cos(a) * .47), (math.sin(a) * .33, 1.04, math.cos(a) * .31), (0, 1.24, 0)], .022, seg=5)
@hat
def spikehelm(k):
    k.lathe('metal', [(.585, .5), (.59, .62), (.54, .82), (.36, 1.02), (.14, 1.18), (.06, 1.36), (.02, 1.56), (0, 1.56)], sz=.95, seg=14, smooth=22); k.lathe('fur', [(.57, .46), (.66, .5), (.68, .58), (.62, .66), (.56, .66)], sz=.96, seg=22, noise=.014, smooth=25); k.ball('badge', (0, 1.2, 0), .15, sub=1)
    for i in range(5): a = i / 5 * 2 * PI; k.tube('team', [(0, 1.44, 0), (math.sin(a) * .1, 1.5, math.cos(a) * .1 - .05), (math.sin(a) * .17, 1.3, math.cos(a) * .17 - .2)], [.03, .05, .015], seg=5)
    for i in range(3): k.lathe('metal*.75' if i % 2 else 'metal', [(.63 + i * .03, .32 - i * .15), (.6 + i * .025, .5 - i * .15)], sz=.97, arc=(1.1, 2 * PI - 1.1), seg=14, open=True, hollow=True); k.lathe('under', [(.59 + i * .025, .5 - i * .15), (.62 + i * .03, .32 - i * .15)], sz=.97, arc=(1.1, 2 * PI - 1.1), seg=14, open=True, hollow=True)
    k.ext('badge', [(-.09, .12), (.09, .12), (.1, -.06), (0, -.16), (-.1, -.06)], .05, at=(0, .8, .52), rot=(-.3, 0, 0))
@hat
def crown(k):
    k.lathe(GOLD, [(.56, .56), (.6, .58), (.6, .7), (.57, .72)], sz=SZ, seg=24, open=True, hollow=True); k.lathe('#a8781c', [(.55, .74), (.55, .56)], sz=SZ, seg=24, open=True, hollow=True)
    for i in range(8): a = i / 8 * 2 * PI; k.ext(GOLD, [(-.15, 0), (.15, 0), (.05, .12), (0, .3), (-.05, .12)], .05, at=(math.sin(a) * .575, .68, math.cos(a) * .575 * SZ), rot=(.1, a, 0)); k.ball(['#d8343a', '#3a78d8'][i % 2], (math.sin(a) * .6, .66, math.cos(a) * .6 * SZ), .09, sub=1); k.ball(WHITE, (math.sin(a) * .6, .99, math.cos(a) * .6 * SZ), .075, sub=1)
    k.lathe('team', [(.55, .66), (.53, .8), (.36, .94), (0, .98)], sz=SZ, seg=16)
@hat
def antlers(k):
    k.lathe('fur', [(.57, .42), (.63, .5), (.62, .72), (.54, .9), (.32, 1.03), (0, 1.06)], sz=.95, seg=20, noise=.02, smooth=25)
    def horn(k): k.tube('#e6d9bd', [(.3, .9, 0), (.5, 1.12, .02), (.62, 1.4, -.04), (.56, 1.68, 0)], [.06, .055, .045, .015], seg=6); k.tube('#e6d9bd', [(.5, 1.12, .02), (.72, 1.2, .1), (.84, 1.36, .1)], [.045, .04, .012], seg=6); k.tube('#e6d9bd', [(.61, 1.36, -.03), (.78, 1.5, -.05), (.84, 1.66, -.02)], [.04, .03, .01], seg=6); k.ball('fur', (.58, .28, -.04), (.14, .5, .3), sub=2, noise=.014)
    k.both(horn); k.box('team', (0, .58, .58), (.5, .1, .05)); [k.ball(['#3aa8a0', '#e0703a', '#3aa8a0'][i], (-.15 + i * .15, .58, .62), .09, sub=1) for i in range(3)]
@hat
def bonnet(k):
    k.lathe('hat', [(.57, .52), (.66, .62), (.68, .74), (.58, .84), (0, .88)], sz=SZ, seg=16, smooth=22); e = brim(k, 'hat', .55, .56, lambda a: (.8, .05)); k.tube('hat*.7', e, .02, seg=5); k.lathe('team', [(.59, .56), (.62, .64)], sz=SZ); k.tube(WHITE, [(.45, .66, .3), (.7, .95, .1), (.66, 1.12, -.25), (.5, 1.05, -.5)], [.04, .09, .1, .02], seg=7, flat=.4)
    for i in range(8): a = i / 8 * 2 * PI; k.ball(['team', GOLD][i % 2], (math.sin(a) * .62, .62, math.cos(a) * .58), .1, sub=1)
@hat
def tophat(k): k.lathe('hat', [(.55, .56), (.54, .8), (.56, 1.3), (.58, 1.44), (.54, 1.46), (0, 1.46)], sz=SZ, seg=18); e = brim(k, 'hat', .54, .58, lambda a: (.84, .09 * abs(math.sin(a)) ** 2)); k.tube('hat*.8', e, .022, seg=5); k.lathe('team', [(.56, .62), (.555, .8)], sz=SZ, seg=18)
@hat
def miner(k): k.lathe('hat', [(.62, .54), (.6, .66), (.55, .84), (.34, 1.0), (0, 1.04)], sz=.97); brim(k, 'hat', .58, .56, lambda a: (.68 + .12 * max(0, math.cos(a)), -.02)); k.cyl(DARK, (0, .78, .57), .1, .1, rot=(PI / 2, 0, 0), seg=10); k.cyl('#fff3a8', (0, .78, .63), .075, .03, rot=(PI / 2, 0, 0), seg=10); [k.tube('hat*1.15', [(x, .72, .52), (x, .95, .36), (x, 1.06, 0), (x, .95, -.36), (x, .72, -.52)], .025, seg=5) for x in (-.14, .14)]
@hat
def moustache(k): k.both(lambda k: k.tube('beard', [(0, .22, .5), (.1, .2, .53), (.22, .2, .5), (.32, .27, .44)], [.05, .06, .045, .01], seg=6))
@hat
def goatee(k): k.both(lambda k: k.tube('beard', [(.02, .24, .51), (.14, .18, .52), (.2, .06, .47)], [.03, .03, .01], seg=5)); k.tube('beard', [(0, .02, .47), (0, -.1, .5), (0, -.24, .48)], [.06, .06, .01], seg=6)
@hat
def shades(k): k.box(BLACK, (0, .38, .5), (.9, .05, .04)); k.both(lambda k: k.box(BLACK, (.22, .35, .5), (.3, .2, .06), r=.05)); k.both(lambda k: k.box('#5a7c9a', (.18, .39, .535), (.1, .04, .01), r=.005, rot=(0, 0, .5))); k.both(lambda k: k.box(BLACK, (.5, .38, .26), (.04, .05, .5)))
@hat
def scarf(k): k.lathe('team', [(.34, -.2), (.46, -.16), (.5, -.04), (.44, .06), (.34, .06)], sz=.95, seg=16, open=True, hollow=True); k.tube('team', [(.2, -.1, -.4), (.3, -.28, -.55), (.24, -.5, -.66), (.34, -.74, -.78)], [.08, .1, .1, .03], seg=6, flat=.35)
# ---------- worn on the back: made in metres where the body stands (see bodies.py) ----------
def on(bone): return lambda f: GEAR.__setitem__(f.__name__, (bone, f)) or f
@on('chest')
def backbanner(k): k.tube(WOOD2, [(0, 1.02, -.165), (0, 2.42, -.235)], .011, seg=6); k.tube(WOOD2, [(0, 2.40, -.234), (.30, 2.40, -.234)], .008, seg=6); k.grid('team', [[(x, y, -.190 - (y - 1.5) * .049 + .014 * math.sin(y * 8 + x * 9)) for x in (.012, .08, .15, .22, .29)] for y in np.linspace(1.62, 2.39, 9)], .008); k.cyl(WHITE, (.150, 2.16, -.224), .078, .024, rot=(PI / 2, 0, 0), seg=16); k.cyl('team', (.150, 2.16, -.224), .040, .032, rot=(PI / 2, 0, 0), seg=12); k.box(LEATHER, (0, 1.24, -.170), (.07, .10, .03), r=.01)
@on('chest')
def warbanner(k):
    k.tube('gold', [(0, 1.0, -.175), (0, 2.62, -.26)], .013, seg=7); k.tube('gold', [(-.25, 2.44, -.25), (.25, 2.44, -.25)], .011, seg=6); k.grid('team', [[(x, y - (.05 * abs(x) * 4 if i == 6 else 0), -.235 - (y - 2) * .03 + .016 * math.sin(y * 8 + x * 8)) for x in (-.22, -.11, 0, .11, .22)] for i, y in enumerate(np.linspace(2.43, 1.80, 7))], .008); k.cyl('gold', (0, 2.16, -.225), .088, .012, rot=(PI / 2, 0, 0), seg=16); k.ball('glow', (0, 2.16, -.220), (.075, .075, .03), sub=1); k.ext('gold', [(0, .22), (.045, .07), (.022, 0), (-.022, 0), (-.045, .07)], .02, at=(0, 2.61, -.26)); k.box(LEATHER, (0, 1.24, -.180), (.08, .12, .03), r=.01)
    for i in range(9): a = i / 9 * 2 * PI; k.tube('#1d1a1c' if i % 2 else 'team', [(0, 2.60, -.26), (math.sin(a) * .055, 2.58, -.26 + math.cos(a) * .055), (math.sin(a) * .075, 2.38, -.28 + math.cos(a) * .06)], [.010, .022, .004], seg=5)
@on('chest')
def ruff(k): k.lathe(WHITE, [(.062, 1.548), (.125, 1.562), (.135, 1.575), (.125, 1.588), (.062, 1.590)], at=(0, 0, -.022), seg=40, f=lambda a, r, y: (r, y + (.010 * math.sin(a * 14) if r > .1 else 0)), smooth=20)
@on('chest')
def neckscarf(k): k.lathe('team', [(.066, 1.53), (.088, 1.54), (.094, 1.56), (.084, 1.585), (.064, 1.585)], at=(0, 0, -.022), seg=18, sz=1.05, open=True, hollow=True); k.tube('team', [(.03, 1.55, .066), (.05, 1.49, .098), (.045, 1.40, .118)], [.018, .026, .010], seg=6, flat=.5)
@on('chest')
def shades(k): k.box(BLACK, (0, 1.706, .086), (.030, .005, .006)); k.both(lambda k: (k.box(BLACK, (.0325, 1.700, .0895), (.045, .024, .007), r=.006, rot=(0, .22, 0)), k.tube(BLACK, [(.055, 1.707, .080), (.076, 1.708, .02), (.080, 1.704, -.008)], .0025, seg=4)))
# ---------- carried ----------
def grip(k, c=LEATHER, a=-.3, b=.14, r=.05): k.tube(c, [(0, a, 0), (0, b, 0)], r, seg=8)
def pole(k, c=WOOD, a=-1.1, b=1.3, r=.042): k.tube(c, [(0, a, 0), (0, b, 0)], r, seg=8)
@hand
def sabre(k): k.ext('metal', [(-.05, .15), (.05, .15), (.06, .6), (.01, 1.05), (-.09, 1.34), (-.03, 1.0), (-.03, .6)], .035); grip(k, BLACK); k.tube(GOLD, [(0, -.28, 0), (.16, -.2, 0), (.17, .05, 0), (.03, .15, 0)], .025, seg=6); k.box(GOLD, (0, .15, 0), (.22, .05, .14))
@hand
def katana(k): k.ext('#e4ebf0', [(-.035, .16), (.045, .16), (.05, .6), (.0, 1.1), (-.1, 1.5), (-.13, 1.5), (-.075, 1.1), (-.03, .6)], .03); k.cyl(GOLD, (0, .15, 0), .12, .035, seg=14); grip(k, '#262a38', -.4, .14, .045); [k.cyl('team', (0, -.33 + i * .1, 0), .052, .03, seg=8, b=.005) for i in range(5)]
@hand
def spear(k): pole(k, WOOD, -1.1, 1.35); k.ext('metal', [(0, .52), (.1, .14), (.05, 0), (-.05, 0), (-.1, .14)], .05, at=(0, 1.38, 0)); k.cyl(IRON, (0, 1.36, 0), .06, .12, seg=8); k.tube('team', [(0, 1.28, 0), (.08, 1.18, .02), (.06, 1.0, .03)], [.05, .07, .02], seg=6)
@hand
def yari(k): pole(k, '#4a2020', -1.2, 1.5, .036); k.ext('#e4ebf0', [(0, .46), (.045, .32), (.04, 0), (-.04, 0), (-.045, .32)], .035, at=(0, 1.52, 0)); k.cyl(GOLD, (0, 1.5, 0), .055, .1, seg=8); k.grid('team', [[(x, y, 0) for x in (.03, .16, .28)] for y in (1.12, 1.26, 1.4)], .02)
@hand
def halberd(k): pole(k, WOOD, -1.1, 1.3); k.ext('metal', [(.04, -.18), (.36, -.3), (.44, 0), (.36, .3), (.04, .16)], .045, at=(0, 1.2, 0)); k.ext('metal', [(-.04, .1), (-.3, .0), (-.04, -.1)], .045, at=(0, 1.2, 0)); k.ext('metal', [(0, .5), (.06, .1), (.04, 0), (-.04, 0), (-.06, .1)], .045, at=(0, 1.34, 0)); k.cyl(GOLD, (0, 1.0, 0), .06, .07, seg=8); k.tube('team', [(0, .96, 0), (.06, .86, .03), (.04, .72, .03)], [.05, .06, .02], seg=6)
@hand
def naginata(k): pole(k, '#6a2620', -1.1, 1.05); k.ext('#e4ebf0', [(-.05, 0), (.05, 0), (.07, .35), (.0, .7), (-.16, .9), (-.07, .55), (-.04, .3)], .035, at=(0, 1.1, 0)); k.cyl(GOLD, (0, 1.08, 0), .08, .05, seg=10); k.tube('team', [(0, 1.0, 0), (.08, .9, .02), (.06, .74, .03)], [.05, .06, .02], seg=6)
@hand
def glaive(k): pole(k, WOOD2, -1.1, 1.0); k.ext('metal', [(-.05, 0), (.06, 0), (.2, .3), (.16, .62), (-.02, .86), (-.03, .4)], .045, at=(0, 1.04, 0)); k.cyl('badge', (0, 1.02, 0), .075, .08, seg=8); [k.tube('team', [(0, .96, 0), (.05 * s, .84, .05), (.07 * s, .64, .05)], [.04, .06, .02], seg=6) for s in (-1, 1)]
@hand
def lance(k): k.tube('team', [(0, -.5, 0), (0, .1, 0)], .05, seg=8); k.lathe(WHITE, [(.06, .14), (.085, .2), (.07, 1.1), (.035, 2.1)], seg=10); k.lathe('metal', [(.17, .1), (.13, .2), (.06, .34)], seg=12); k.lathe('metal', [(.05, 2.06), (.06, 2.16), (0, 2.45)], seg=8); [k.tube('team', [(math.cos(i * .8) * (.085 - i * .003), .3 + i * .11, math.sin(i * .8) * (.085 - i * .003)) for i in range(16)], .022, seg=5)]; k.grid('team', [[(x, y - x * .1, 0) for x in (.03, .2, .38)] for y in (1.62, 1.75, 1.9)], .02)
@hand
def staff(k): pole(k, WOOD, -.95, 1.0, .045); k.tube(WOOD, [(0, .95, 0), (.14, 1.1, 0), (.14, 1.3, 0), (0, 1.4, 0), (-.1, 1.34, 0)], [.05, .05, .045, .04, .02], seg=7); k.ball('#7ff0a0', (.0, 1.2, 0), .2, sub=2); k.tube('team', [(0, .84, 0), (.08, .7, .03), (.05, .5, .04)], [.05, .06, .02], seg=6)
@hand
def hammer(k): pole(k, WOOD, -.22, .5, .035); k.box(IRON, (0, .52, 0), (.36, .17, .17), r=.025)
@hand
def pickaxe(k): pole(k, WOOD, -.4, .74, .04); k.tube(IRON, [(-.46, .58, 0), (-.24, .74, 0), (0, .78, 0), (.24, .74, 0), (.46, .58, 0)], [.012, .05, .065, .05, .012], seg=6); k.box(DARK, (0, .77, 0), (.14, .15, .14))
@hand
def wrench(k): pole(k, STEEL, -.16, .42, .035); k.ext(STEEL, [(-.05, 0), (.05, 0), (.13, .12), (.1, .26), (.04, .2), (.04, .12), (-.04, .12), (-.04, .2), (-.1, .26), (-.13, .12)], .06, at=(0, .4, 0))
@hand
def torch(k): pole(k, WOOD, -.3, .4, .035); k.cyl(DARK, (0, .46, 0), .075, .16, seg=8, top=.1); k.ball('#ffb030', (0, .66, 0), (.2, .34, .2), sub=2); k.ball('#fff0a0', (0, .6, 0), (.11, .2, .11), sub=1)
@hand
def rammer(k): pole(k, WOOD, -.9, 1.1, .03); k.cyl('#d8cdb8', (0, 1.16, 0), .08, .24, seg=9)
# guns: z is forwards
def barrel(k, a, b, r, c=DARK, y=.05): k.tube(c, [(0, y, a), (0, y, b)], r, seg=8)
@hand
def musket(k): k.ext(WOOD, [(-.62, -.17), (-.6, .03), (-.3, .05), (-.1, .02), (1.0, .03), (1.0, -.05), (.1, -.07), (-.1, -.09), (-.32, -.12)], .085, rot=(0, -PI / 2, 0), r=.02); barrel(k, 0, 1.42, .032, '#6a7580'); [k.cyl(BRASS, (0, .03, z), .05, .05, rot=(PI / 2, 0, 0), seg=8) for z in (.35, .7, .98)]; k.box(IRON, (-.055, .03, 0), (.03, .09, .16)); k.ext(IRON, [(0, 0), (.05, .1), (.11, .12), (.07, .02)], .03, at=(-.055, .05, -.02), rot=(0, -PI / 2, 0)); k.tube(BRASS, [(0, -.08, .08), (0, -.15, .03), (0, -.15, -.05), (0, -.08, -.08)], .014, seg=5); k.ext(STEEL, [(-.012, 0), (.03, 0), (.01, .42), (-.01, .42)], .03, at=(0.0, .02, 1.36), rot=(PI / 2, 0, 0), r=.004)
@hand
def rifle(k): k.ext(WOOD2, [(-.6, -.19), (-.6, .0), (-.28, .05), (-.06, .03), (.62, .03), (.62, -.06), (.08, -.08), (-.1, -.1), (-.3, -.13)], .09, rot=(0, -PI / 2, 0), r=.02); barrel(k, 0, 1.12, .034); k.box(IRON, (0, .065, -.02), (.07, .07, .26)); k.tube(STEEL, [(.03, .06, -.06), (.11, .04, -.06)], .018, seg=6); k.ball(STEEL, (.125, .03, -.06), .05, sub=1); k.box(DARK, (0, -.13, .07), (.06, .12, .12)); [k.cyl(BRASS, (0, .03, z), .052, .04, rot=(PI / 2, 0, 0), seg=8) for z in (.34, .58)]; k.box(DARK, (0, .1, 1.08), (.02, .05, .03))
@hand
def carbine(k): k.ext('#50545a', [(-.5, -.2), (-.5, -.02), (-.2, .05), (.28, .05), (.28, -.07), (-.06, -.09), (-.22, -.1)], .09, rot=(0, -PI / 2, 0), r=.02); k.box(DARK, (0, -.01, .44), (.1, .12, .34)); barrel(k, .5, .92, .026, y=.01); k.cyl(DARK, (0, .01, .9), .04, .1, rot=(PI / 2, 0, 0), seg=8); k.box(BLACK, (0, -.2, .1), (.065, .26, .12), rot=(-.22, 0, 0)); k.box(BLACK, (0, -.16, -.08), (.06, .16, .08), rot=(.3, 0, 0)); k.cyl(BLACK, (0, .12, .08), .045, .18, rot=(PI / 2, 0, 0), seg=8); k.cyl('#ff5040', (0, .12, .175), .03, .01, rot=(PI / 2, 0, 0), seg=8); k.box(DARK, (0, -.1, .5), (.05, .12, .05))
@hand
def smg(k): k.ext(WOOD2, [(-.5, -.18), (-.5, -.02), (-.2, .04), (-.16, -.07)], .085, rot=(0, -PI / 2, 0), r=.02); k.box(DARK, (0, .0, .1), (.085, .12, .56)); barrel(k, .36, .88, .034, y=.01); [k.cyl(DARK, (0, .01, .48 + i * .07), .05, .025, rot=(PI / 2, 0, 0), seg=8) for i in range(5)]; k.cyl(BLACK, (0, -.16, .16), .13, .09, rot=(0, 0, PI / 2), seg=14); k.box(WOOD2, (0, -.14, -.1), (.06, .17, .08), rot=(.3, 0, 0)); k.box(WOOD2, (0, -.11, .42), (.06, .14, .07))
@hand
def sniper(k): k.ext('#5d6a4a', [(-.62, -.17), (-.62, .03), (-.3, .05), (.3, .04), (.3, -.06), (-.06, -.08), (-.3, -.1)], .09, rot=(0, -PI / 2, 0), r=.02); barrel(k, .2, 1.5, .03, y=.02); k.cyl(DARK, (0, .02, 1.5), .05, .14, rot=(PI / 2, 0, 0), seg=8); k.cyl(BLACK, (0, .15, .06), .05, .42, rot=(PI / 2, 0, 0), seg=10); k.cyl('#8fd0ff', (0, .15, .275), .042, .01, rot=(PI / 2, 0, 0), seg=10); [k.tube(DARK, [(0, -.02, .7), (s * .14, -.3, .74)], .016, seg=5) for s in (-1, 1)]
@hand
def longrifle(k): k.ext(WOOD, [(-.66, -.2), (-.64, .0), (-.3, .05), (-.08, .02), (1.3, .03), (1.3, -.04), (.1, -.06), (-.1, -.08), (-.34, -.12)], .075, rot=(0, -PI / 2, 0), r=.018); barrel(k, 0, 1.62, .03, '#6a7580'); k.box(BRASS, (-.045, -.06, -.42), (.012, .09, .17)); [k.cyl(BRASS, (0, .03, z), .046, .04, rot=(PI / 2, 0, 0), seg=8) for z in (.4, .85, 1.25)]; k.box(IRON, (-.05, .03, 0), (.03, .09, .16)); k.ext(IRON, [(0, 0), (.05, .1), (.11, .12), (.07, .02)], .03, at=(-.05, .05, -.02), rot=(0, -PI / 2, 0)); k.tube('team', [(0, -.06, .5), (.03, -.2, .5), (.02, -.32, .47)], [.03, .04, .01], seg=5)
@hand
def pistol(k): k.ext(WOOD2, [(-.06, -.24), (.06, -.24), (.06, -.02), (.16, .04), (-.04, .05)], .07, rot=(0, -PI / 2, 0), r=.015); barrel(k, .0, .48, .035, y=.04); k.cyl(IRON, (0, .03, .1), .065, .13, rot=(PI / 2, 0, 0), seg=8); k.box(DARK, (0, .1, -.05), (.03, .06, .04))
@hand
def rocketgun(k): k.tube('#5d6a4a', [(0, .12, -.7), (0, .12, .8)], .085, seg=10); k.cyl(DARK, (0, .12, -.72), .12, .1, rot=(PI / 2, 0, 0), seg=10); k.lathe(RED, [(.07, 0), (.12, .1), (.09, .24), (0, .4)], at=(0, .12, .78), rot=(PI / 2, 0, 0), seg=10); k.box(BLACK, (0, -.06, .02), (.06, .2, .08)); k.box(DARK, (.12, .16, .1), (.08, .12, .16))
def bow(k, h, c, tip, back=0):
    """held in the left hand; z is forwards (where the arrow goes)"""
    p = [(0, h * math.sin(a) * 1.0, -.34 * h * (1 - math.cos(a * 1.0)) * 1.6 + (tip * max(0, abs(a) - .95))) for a in np.linspace(-1.25, 1.25, 15)]; k.tube(c, p, [.014 + .03 * math.cos(a * 1.1) for a in np.linspace(-1.25, 1.25, 15)], seg=7); k.tube(LEATHER, [(0, -.12, .0), (0, .12, .0)], .048, seg=8); return p
for nm, h, c, tip in (('shortbow', .66, '#8a5230', .0), ('longbow', 1.05, '#a8763e', .0), ('recurve', .62, '#5a2c20', .75), ('yumi', 1.15, '#2c2a30', .25)):
    def mk(k, h=h, c=c, tip=tip, nm=nm):
        p = bow(k, h, c, tip); [k.cyl('team' if nm != 'longbow' else GOLD, (0, s * .2, -.005), .05, .05, seg=8) for s in (-1, 1)]; k.ends = (p[0], p[-1])
    HAND[nm] = mk
@hand
def arrow(k): k.tube(WOOD, [(0, 0, 0), (0, 0, .95)], .016, seg=5); k.lathe(IRON, [(.03, 0), (.045, .03), (0, .15)], at=(0, 0, .94), rot=(PI / 2, 0, 0), seg=6); [k.box('team', (0, 0, .1), (.1, .012, .17), rot=(0, 0, a), r=.003) for a in (0, 2.09, 4.19)]
@hand
def heater(k):
    o = [(-.42, .44), (.42, .44), (.42, .05), (.28, -.3), (0, -.56), (-.28, -.3), (-.42, .05)]; k.ext('metal', o, .07, r=.02); k.ext('team', [(x * .87, y * .87) for x, y in o], .1, r=.015); k.box(GOLD, (0, .0, .05), (.09, .76, .03), r=.008); k.box(GOLD, (0, .1, .05), (.66, .09, .03), r=.008)
@hand
def roundshield(k): k.cyl(WOOD2, (0, 0, 0), .46, .07, rot=(PI / 2, 0, 0), seg=20); k.cyl('team', (0, 0, .03), .4, .06, rot=(PI / 2, 0, 0), seg=20); k.tube('metal', [(math.cos(a) * .45, math.sin(a) * .45, .03) for a in np.linspace(0, 2 * PI, 25)], .03, seg=6); k.ball('badge', (0, 0, .07), (.24, .24, .16), sub=2); [k.ball('badge', (math.cos(a) * .3, math.sin(a) * .3, .06), .07, sub=1) for a in np.linspace(0, 2 * PI, 7)[:-1]]
@hand
def book(k): k.box('#8a2c2c', (0, 0, 0), (.34, .42, .1), r=.015); k.box(WHITE, (.01, 0, 0), (.33, .39, .07), r=.005); k.box(GOLD, (0, 0, .052), (.05, .24, .01), r=.003); k.box(GOLD, (0, .04, .052), (.16, .05, .01), r=.003)
@hand
def bag(k): k.box(WHITE, (0, -.26, 0), (.4, .3, .18), r=.04, seg=2); k.tube(LEATHER, [(-.1, -.12, 0), (-.08, .02, 0), (.08, .02, 0), (.1, -.12, 0)], .025, seg=6); [k.box(RED, (0, -.26, s * .095), (.2, .06, .01), r=.003) for s in (-1, 1)]; [k.box(RED, (0, -.26, s * .095), (.06, .2, .01), r=.003) for s in (-1, 1)]
@hand
def horn(k): k.tube('#efe3c8', [(0, 0, -.1), (0, .02, .1), (0, .12, .3), (0, .3, .42)], [.02, .04, .07, .12], seg=9); k.cyl(GOLD, (0, .07, .22), .07, .05, rot=(1.1, 0, 0), seg=9)
@hand
def bucket(k): k.cyl(WOOD, (0, -.34, 0), .15, .28, seg=10, top=.19); k.cyl('#7ec4e8', (0, -.21, 0), .16, .01, seg=10); k.tube(IRON, [(-.18, -.22, 0), (-.1, -.03, 0), (.1, -.03, 0), (.18, -.22, 0)], .014, seg=5); [k.cyl(IRON, (0, y, 0), .175 + y * .0, .03, seg=10) for y in (-.28,)]
@hand
def shovel(k): pole(k, WOOD, -.5, .8, .035); k.ext(STEEL, [(-.14, 0), (.14, 0), (.14, .26), (0, .4), (-.14, .26)], .04, at=(0, .8, 0)); k.tube(WOOD, [(-.1, -.5, 0), (.1, -.5, 0)], .035, seg=6)
@hand
def scythe(k): pole(k, WOOD, -.7, .9, .035); k.tube(STEEL, [(0, .9, 0), (-.25, 1.0, 0), (-.5, .96, 0), (-.7, .8, 0)], [.05, .06, .05, .01], seg=6, flat=.25)

# ---------- for the great ones: one of a kind ----------
def horns(k, c, pts, r): k.both(lambda k: k.tube(c, pts, r, seg=7))
@hat
def khanhelm(k):
    k.lathe('gold', [(.6, .48), (.61, .6), (.57, .8), (.42, 1.02), (.2, 1.18), (.09, 1.36), (.05, 1.62), (0, 1.66)], sz=.96, seg=16, smooth=24); k.lathe('fur', [(.58, .42), (.72, .46), (.76, .57), (.7, .7), (.57, .7)], sz=.97, seg=24, noise=.02, smooth=25)
    for i in range(8): a = i / 8 * 2 * PI; k.tube('metal*.6', [(math.sin(a) * .6, .66, math.cos(a) * .58), (math.sin(a) * .45, 1.0, math.cos(a) * .43), (math.sin(a) * .1, 1.3, math.cos(a) * .1)], .022, seg=5)
    for i in range(9): a = i / 9 * 2 * PI; k.tube('#1d1a1c' if i % 3 else 'team', [(0, 1.6, 0), (math.sin(a) * .14, 1.74, math.cos(a) * .14 - .08), (math.sin(a) * .2, 1.5, math.cos(a) * .14 - .36), (math.sin(a) * .16, 1.12, math.cos(a) * .1 - .6), (math.sin(a) * .1, .7, -.72)], [.03, .06, .06, .05, .015], seg=5)
    horns(k, '#f2e8d0', [(.5, .68, .1), (.78, .76, .12), (.96, 1.0, .16), (.96, 1.3, .2)], [.1, .09, .06, .012]); k.both(lambda k: k.cyl('gold*.8', (.6, .7, .11), .12, .08, rot=(0, 0, 1.3), seg=10))
    k.ext('gold*1.15', [(0, .3), (.13, .12), (.2, -.1), (0, -.2), (-.2, -.1), (-.13, .12)], .06, at=(0, .84, .56), rot=(-.28, 0, 0)); k.ball('glow', (0, .85, .61), (.11, .15, .07), sub=1)
    for i in range(3): k.lathe('gold*.8' if i % 2 else 'metal*.55', [(.67 + i * .05, .3 - i * .15), (.62 + i * .04, .5 - i * .15)], sz=.97, arc=(1.05, 2 * PI - 1.05), seg=16, open=True, hollow=True); k.lathe('under', [(.61 + i * .04, .5 - i * .15), (.66 + i * .05, .3 - i * .15)], sz=.97, arc=(1.05, 2 * PI - 1.05), seg=16, open=True, hollow=True)
@hat
def kinghelm(k):
    k.lathe('metal', [(.54, -.18), (.61, -.02), (.63, .38), (.6, .78), (.47, 1.0), (.2, 1.1), (0, 1.12)], sz=1.0, seg=20, f=lambda a, r, y: (r + .1 * max(0, math.cos(a)) ** 5 * (1 if y < .7 else .3), y)); k.box('#15171c', (0, .4, .69), (.84, .1, .1), r=.02); k.both(lambda k: k.box('glow', (.17, .4, .735), (.2, .05, .03), r=.01, rot=(0, .25, 0)))
    k.box('gold', (0, .5, .735), (.1, .95, .05), r=.015, rot=(-.03, 0, 0)); k.lathe('gold', [(.64, .6), (.655, .66), (.64, .74)], sz=1.0, seg=20); k.lathe('gold*.8', [(.6, -.16), (.625, -.1), (.63, -.02)], sz=1.03, seg=20)
    for i in range(8): a = i / 8 * 2 * PI; w = .25; k.ext('gold', [(-.13, 0), (.13, 0), (.1, .2), (.0, .36), (-.1, .2)], .05, at=(math.sin(a) * .62, .7, math.cos(a) * .62), rot=(-.12, a, 0)); k.ball(['glow', '#e0382c'][i % 2], (math.sin(a) * .655, .83, math.cos(a) * .655), .09, sub=1)
    for j, c in ((-1, 'team'), (0, '#f4f2ec'), (1, 'team')):
        for i in range(4): a = .25 - i * .55; k.tube(c if i % 2 else c + ('*.82' if c == 'team' else ''), [(j * .07, 1.06, -.06), (j * .13, 1.06 + .5 * math.cos(a * .6), -.06 + .42 * math.sin(a)), (j * .17, 1.06 + .74 * math.cos(a), -.12 + .84 * math.sin(a)), (j * .17, .9 + .7 * math.cos(a), -.26 + 1.0 * math.sin(a))], [.05, .11, .1, .02], seg=6)
@hat
def oni(k):                                                                   # a demon's mask with horns, and a wild white mane
    k.lathe('hat', [(.4, -.14), (.54, 0), (.59, .2), (.6, .42), (.57, .56)], sz=1.03, arc=(-1.05, 1.05), seg=16, open=True, hollow=True); k.lathe('hat*.5', [(.55, .56), (.58, .42), (.57, .2), (.52, 0), (.38, -.14)], sz=1.03, arc=(-1.05, 1.05), seg=16, open=True, hollow=True); k.ext('hat*1.1', [(-.1, -.1), (.1, -.1), (0, .16)], .16, at=(0, .24, .6)); k.both(lambda k: k.box('#120c0e', (.2, .36, .57), (.22, .1, .08), rot=(0, .35, -.22), r=.02)); k.both(lambda k: k.ball('glow', (.2, .36, .605), (.13, .07, .06), sub=1)); k.both(lambda k: k.tube('hat*.6', [(.04, .43, .64), (.2, .5, .62), (.38, .58, .5)], [.05, .06, .02], seg=6)); k.box('#1a0d0f', (0, .03, .57), (.36, .1, .08), rot=(.3, 0, 0), r=.02)
    k.both(lambda k: k.tube('#f6f0de', [(.13, -.02, .6), (.16, .1, .65), (.15, .2, .62)], [.045, .035, .006], seg=6)); k.both(lambda k: k.tube('#f6f0de', [(.06, .06, .6), (.06, -.01, .62)], [.03, .005], seg=5)); horns(k, 'gold', [(.24, .6, .5), (.34, .84, .56), (.32, 1.08, .5), (.22, 1.26, .36)], [.1, .085, .055, .01])
    k.lathe('hair', skull(.03, .5), sz=.95, seg=16, noise=.012)
    for i in range(13): a = (i - 6) / 6 * 2.2 + PI; r = .5; s = (i * 7 % 5) * .05; k.tube('hair' if i % 2 else 'hair*.86', [(math.sin(a) * .36, 1.0, math.cos(a) * .34), (math.sin(a) * .62, .74, math.cos(a) * .6), (math.sin(a) * .7, .3, math.cos(a) * .68), (math.sin(a) * (.62 + s), -.22 - s * 2, math.cos(a) * (.68 + s)), (math.sin(a) * (.7 + s), -.5 - s * 3, math.cos(a) * (.84 + s))], [.12, .15, .14, .1, .01], seg=6)
    for i in range(5): k.tube('hair' if i % 2 else 'hair*1.1', [((i - 2) * .16, .98, .2), ((i - 2) * .2, 1.14, .02), ((i - 2) * .26, 1.1, -.3), ((i - 2) * .28, .9, -.6)], [.08, .13, .12, .02], seg=6)
@hat
def skullmask(k):
    k.lathe('#16181c', [(.44, -.17), (.55, -.01), (.58, .19), (.57, .26)], sz=1.0, seg=18, f=lambda a, r, y: (r, y - (.02 * max(0, math.cos(a)) if y > .2 else 0))); k.ext('#eceae2', [(-.2, .1), (.2, .1), (.24, .02), (.17, -.12), (-.17, -.12), (-.24, .02)], .03, at=(0, .05, .565), rot=(.22, 0, 0)); [k.box('#16181c', ((i - 2) * .075, .03, .59), (.018, .17, .03), rot=(.22, 0, 0), r=.004) for i in range(5)]; k.box('#16181c', (0, .04, .592), (.4, .016, .03), rot=(.22, 0, 0), r=.004); k.ext('#eceae2', [(-.05, 0), (.05, 0), (0, .1)], .03, at=(0, .16, .59))
@hand
def excalibur(k):
    o = [(-.1, .2), (.1, .2), (.12, .5), (.1, 1.45), (0, 1.86), (-.1, 1.45), (-.12, .5)]; k.ext('metal*1.25', o, .05, r=.018); k.ext('glow', [(x * .42, .24 + (y - .2) * .9) for x, y in o], .075, r=.008); k.both(lambda k: k.tube('gold', [(.03, .17, 0), (.24, .16, 0), (.4, .25, 0), (.46, .4, 0)], [.06, .055, .05, .012], seg=7)); k.ball('glow', (0, .17, 0), (.14, .14, .16), sub=1); k.cyl('gold', (0, .17, 0), .11, .09, rot=(PI / 2, 0, 0), seg=10); grip(k, '#23408c', -.34, .1, .05); [k.cyl('gold', (0, -.26 + i * .11, 0), .058, .025, seg=8, b=.005) for i in range(3)]; k.ball('gold', (0, -.4, 0), .15, sub=1)
@hand
def soulkatana(k):
    b = [(-.04, .16), (.05, .16), (.055, .7), (.0, 1.3), (-.13, 1.78), (-.17, 1.78), (-.1, 1.3), (-.04, .7)]; k.ext('#eef4f8', b, .03); k.ext('glow', [(.03, .2), (.075, .2), (.085, .72), (.025, 1.32), (-.15, 1.84), (-.115, 1.7), (-.02, 1.26), (.035, .7)], .04, r=.004); k.cyl('gold', (0, .15, 0), .14, .04, seg=6); grip(k, '#1a1a22', -.46, .14, .047); [k.cyl('glow', (0, -.38 + i * .11, 0), .054, .025, seg=8, b=.004) for i in range(5)]; k.tube('team', [(0, -.46, 0), (.08, -.6, .03), (.04, -.78, .05)], [.03, .05, .012], seg=6)
@hand
def khanblade(k):
    b = [(-.07, .16), (.07, .16), (.11, .6), (.13, 1.0), (.06, 1.42), (-.16, 1.78), (-.12, 1.36), (-.1, .9), (-.09, .5)]; k.ext('metal*1.2', b, .05, r=.015); k.ext('glow', [(.05, .22), (.1, .22), (.145, .62), (.165, 1.0), (.09, 1.46), (-.15, 1.84), (.03, 1.38), (.1, 1.0), (.08, .6)], .06, r=.006); [k.cyl('gold', (-.02, .5 + i * .3, 0), .045, .08, rot=(PI / 2, 0, 0), seg=8) for i in range(3)]; k.tube('gold', [(-.2, .22, 0), (-.1, .14, 0), (.1, .14, 0), (.22, .24, 0)], [.03, .06, .06, .03], seg=7); grip(k, '#3a1a1a'); k.ball('gold', (0, -.34, 0), .15, sub=1); k.tube('team', [(0, -.38, 0), (.1, -.52, .03), (.05, -.74, .06)], [.04, .06, .015], seg=6)
@hand
def blackrifle(k):
    K = '#23262c'; k.box(K, (0, .0, .1), (.1, .15, .62), r=.02); k.box('#31353d', (0, .01, .56), (.085, .11, .4), r=.015); k.cyl('#15171b', (0, .02, 1.02), .05, .5, rot=(PI / 2, 0, 0), seg=10); k.box(K, (0, -.02, -.4), (.075, .17, .36), r=.02); k.box(K, (0, -.18, .22), (.065, .28, .12), rot=(.25, 0, 0), r=.015); k.box(K, (0, -.14, -.06), (.06, .2, .09), rot=(-.3, 0, 0), r=.015); k.box('#31353d', (0, -.14, .6), (.055, .18, .07), r=.015); k.cyl('#15171b', (0, .15, .16), .06, .34, rot=(PI / 2, 0, 0), seg=10); k.cyl('glow', (0, .15, .335), .045, .02, rot=(PI / 2, 0, 0), seg=10); k.box('#31353d', (.075, .03, .6), (.05, .06, .16), r=.01); k.cyl('glow', (.075, .03, .69), .02, .02, rot=(PI / 2, 0, 0), seg=6)
@hand
def lionshield(k):
    o = [(-.5, .52), (-.2, .62), (.2, .62), (.5, .52), (.5, .05), (.34, -.4), (0, -.74), (-.34, -.4), (-.5, .05)]; k.ext('gold', o, .08, r=.025); k.ext('team', [(x * .87, y * .87) for x, y in o], .11, r=.015)
    for i in range(12): a = i / 12 * 2 * PI; k.ext('gold', [(-.05, 0), (.05, 0), (0, .17)], .03, at=(-math.sin(a) * .2, .08 + math.cos(a) * .2, .065), rot=(0, 0, a))
    k.ball('gold*1.1', (0, .08, .07), (.36, .36, .14), sub=2); k.both(lambda k: k.ball('#2a1c10', (.07, .13, .135), .05, sub=1)); k.ball('#2a1c10', (0, .04, .15), (.08, .06, .04), sub=1); k.both(lambda k: k.ball('glow', (.3, .36, .06), (.1, .1, .06), sub=1))
@on('chest')
def mantle(k): k.lathe('fur', [(.3, 1.08), (.5, 1.06), (.6, 1.14), (.56, 1.27), (.4, 1.34), (.26, 1.32)], seg=24, noise=.026, smooth=22); k.both(lambda k: k.ball('fur*.92', (.44, 1.18, 0), (.34, .22, .5), sub=2, noise=.02, smooth=22)); k.ball('gold', (0, 1.1, .47), (.15, .15, .08), sub=1); k.ball('glow', (0, 1.1, .51), (.08, .08, .05), sub=1); k.tube('gold', [(-.3, 1.15, .42), (0, 1.07, .5), (.3, 1.15, .42)], .022, seg=5)
@on('upperarm.r')
def spaulder_r(k): [k.lathe('gold' if i % 2 else 'metal', [(.24 - i * .02, -.03), (.25 - i * .02, .04), (.17 - i * .02, .13), (0, .17)], at=(-.36 - i * .05, 1.12 - i * .07, 0), rot=(0, 0, .5), seg=12, sz=1.1) for i in range(3)][:0]; k.cyl('gold', (-.38, 1.2, 0), .07, .05, rot=(0, 0, .6), seg=8); k.tube('gold', [(-.4, 1.2, 0), (-.5, 1.34, 0), (-.52, 1.5, 0)], [.06, .045, .005], seg=6)
@on('upperarm.l')
def spaulder_l(k): [k.lathe('gold' if i % 2 else 'metal', [(.24 - i * .02, -.03), (.25 - i * .02, .04), (.17 - i * .02, .13), (0, .17)], at=(.36 + i * .05, 1.12 - i * .07, 0), rot=(0, 0, -.5), seg=12, sz=1.1) for i in range(3)][:0]; k.cyl('gold', (.38, 1.2, 0), .07, .05, rot=(0, 0, -.6), seg=8); k.tube('gold', [(.4, 1.2, 0), (.5, 1.34, 0), (.52, 1.5, 0)], [.06, .045, .005], seg=6)
@on('chest')
def warbanner(k):
    k.tube('gold', [(0, .7, -.42), (0, 3.0, -.5)], .035, seg=7); k.tube('gold', [(-.4, 2.78, -.5), (.4, 2.78, -.5)], .03, seg=6); k.grid('team', [[(x, y, -.47 + .04 * math.sin(y * 5 + x * 4)) for x in (-.36, -.18, 0, .18, .36)] for y in (2.76, 2.5, 2.25, 2.0, 1.86 )], .025); k.cyl('gold', (0, 2.34, -.43), .18, .03, rot=(PI / 2, 0, 0), seg=14); k.ball('glow', (0, 2.34, -.42), (.16, .16, .06), sub=1); k.ext('gold', [(0, .4), (.1, .12), (.05, 0), (-.05, 0), (-.1, .12)], .05, at=(0, 3.0, -.5))
    for i in range(7): a = i / 7 * 2 * PI; k.tube('#1d1a1c' if i % 2 else 'team', [(0, 2.98, -.5), (math.sin(a) * .1, 2.95, -.5 + math.cos(a) * .1), (math.sin(a) * .13, 2.62, -.56 + math.cos(a) * .1)], [.02, .045, .01], seg=5)
# ---------- cloth that moves: made in metres where the body stands ----------
def drape(k, c, w0, w1, y1, n=13, wave=.018, edge=None, tear=0, shift=0., out=0.):
    back = lambda y: -np.interp(y, [.0, .35, .7, .95, 1.1, 1.3, 1.45, 1.52], [.335, .285, .230, .195, .180, .182, .165, .125]) - out; rows = []
    for i in range(n):
        u = i / (n - 1); y = 1.525 + (y1 - 1.525) * u; w = w0 + (w1 - w0) * min(1, u * 1.15) ** .8; f = min(1, u * 2.5); rows.append([(x * w + shift * u, y + (tear * (math.sin(x * 11 + 1) + math.sin(x * 23)) if i == n - 1 else 0) - .045 * x * x * (1 - f), back(y) + (.105 * (1 - f) + .060 * f) * x * x + wave * f * math.cos(x * 9.5 + .6 * math.sin(u * 5))) for x in np.linspace(-1, 1, 15)][::-1])
    k.grid(c, rows, .010, smooth=70)
    if edge: k.tube(edge, [(x, y, z) for x, y, z in rows[-1]], .009, seg=5); [k.tube(edge, [r[a] for r in rows], .007, seg=5) for a in (0, -1)]
    k.both(lambda k: k.cyl('gold', (w0 * .86, 1.508, .0 - .035), .022, .014, rot=(.9, .5, 0), seg=10))
@cloth
def cape(k): drape(k, 'cape', .185, .27, .30, tear=.012)
@cloth
def royal(k): drape(k, 'cape', .195, .34, .12, n=15, wave=.024, edge='gold', out=.012); k.tube('fur', [(-.19, 1.50, -.02), (-.13, 1.545, -.085), (0, 1.56, -.125), (.13, 1.545, -.085), (.19, 1.50, -.02)], [.030, .038, .042, .038, .030], seg=8, noise=.006)
@cloth
def half(k): drape(k, 'cape', .17, .20, .80, n=8)
@cloth
def torn(k): drape(k, 'cape', .185, .25, .42, tear=.045, wave=.022)
@cloth
def scarves(k):
    for s, x in ((1, .03), (-1, -.05)): k.grid('cape' if s > 0 else 'cape*.8', [[(x + s * .05 * u + q * (.035 + .015 * u), 1.545 - u * (.72 if s > 0 else .55), -.095 - .13 * min(1, u * 2.2) - .05 * u + .012 * math.sin(u * 9 + s)) for q in (1, 0, -1)] for u in np.linspace(0, 1, 11)], .008, smooth=70)
