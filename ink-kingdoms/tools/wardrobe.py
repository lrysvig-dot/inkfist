"""Everything people wear on their bodies: coats, robes, armour, trousers and boots. Each makes clay (soft cloth) and lays trim, belts and plates onto it."""
from bodies import *
import bodies as B_
from pack import Mesh, SI, ONE
TOPS = {}; LEGS = {}; OVER = {}
def top(tris=1500, **f): return lambda g: TOPS.__setitem__(g.__name__, (tris, f, g)) or g
def low(tris=1100, **f): return lambda g: LEGS.__setitem__(g.__name__, (tris, f, g)) or g
def over(on='tunic', **f): return lambda g: OVER.__setitem__(g.__name__, (on, f, g)) or g
def mesh_of(V, N, F, tag, cav=None):
    m = Mesh(); m.v = V; m.n = N; m.f = F; c = np.array([t if t else 'coat' for t in tag]); m.s = np.array([SI[t] for t in c]); m.c = np.full((len(V), 3), float(ONE)) * (1 + .035 * (np.sin(V[:, 0] * 31 + 2 * np.sin(V[:, 1] * 17)) + np.sin(V[:, 1] * 43 + 2 * np.sin(V[:, 2] * 29))) + (0 if cav is None else np.clip(cav(*V.T) * 22, -.22, .16)))[:, None]; return m
# ---------- tops: each gets a Clay, then a Wrap to trim it ----------
def collar(w, c, h=.035, y=1.525, r=.066, flare=.006, gap=20, th=.008): A = np.radians(np.linspace(gap, 360 - gap, 17)); w._ax = lambda P: np.stack([0 * P[..., 0], P[..., 1], 0 * P[..., 2] - .03], -1); w.sheet(c, np.array([[(math.sin(a) * (r + flare * k), y + h * k - .022 * math.cos(a) * 1. + (.0), -.028 + math.cos(a) * (r + flare * k) * .95) for a in A] for k in (0, .5, 1)]), th); w._ax = None
@top()
def tunic(k):                                                              # the middle ages: wool to the thigh
    torso_cloth(k, 'coat', .012); sleeves(k, 'coat', .012, .96); skirt(k, 'coat', .70, .060, .018); k.bump = fold(creases(.005), pleats(9, .012, 1.02, .72))
    def t(w): w.belt('belt', 1.035, 1.08, .004, .008); w.pouch('metal', 0, 1.057, (.045, .048, .012), r=.004); w.strap('belt', [(8, 1.05), (11, .98), (12, .90)], .026, .004); w.cuff('coat2', 'arm', .90, .965, .002, .005); w.belt('coat2', .709, .735, .003, .005, n=36); w.pouch('belt', 60, .99, (.075, .085, .045), flap='belt*.8'); collar(w, 'coat2', .022, gap=12)
    return t
@top(1700)
def gambeson(k):                                                           # quilted: an archer's or militiaman's padding
    torso_cloth(k, 'coat', .020); sleeves(k, 'coat', .020, .95); skirt(k, 'coat', .74, .045, .018)
    q = lambda x, y, z: -.005 * np.abs(np.cos(np.arctan2(x, z + .005) * 13)) ** 8 * (np.abs(x) < .24); qa = lambda x, y, z: -.005 * np.abs(np.cos(((np.abs(x) - SHO[0]) * DIR[0] + (y - SHO[1]) * DIR[1]) * 62)) ** 8 * (np.abs(x) > .26); k.bump = fold(q, qa)
    def t(w): w.belt('belt', 1.035, 1.08, .004, .008); w.pouch('metal', 0, 1.057, (.045, .048, .012), r=.004); collar(w, 'coat', .045, gap=8, th=.014); [w.stud('metal', 0, y, .007) for y in np.linspace(1.14, 1.46, 7)]; w.belt('coat2', .750, .774, .003, .005, n=32); w.cuff('coat2', 'arm', .89, .95, .002, .005); w.pouch('belt', -62, .99, (.07, .09, .045), flap='belt*.8')
    return t
@top(1700)
def mail(k):                                                               # rings to the knee, padding at the wrists
    torso_cloth(k, 'metal', .016); sleeves(k, 'metal', .015, .74, flare=.016); k.both(lambda k: k.limb(arm(.6), arm(.97), .046, .040, .0, tag='coat')); skirt(k, 'metal', .66, .05, .014); k.bump = fold(creases(.004), pleats(8, .012, 1.0, .68))
    def t(w): w.belt('belt', 1.035, 1.078, .004, .008); w.pouch('gold', 0, 1.056, (.045, .046, .012), r=.004); w.strap('belt', [(8, 1.05), (11, .98), (12, .88)], .026, .004); w.cuff('coat2', 'arm', .92, .97, .002, .005); w.belt('metal*.7', .669, .684, .002, .004, n=36)
    return t
@top(1500)
def plate(k):                                                              # a knight's full harness
    torso_cloth(k, 'metal', .018, 1.535); k.egg((0, 1.33, .038), (.135, .150, .098), .04, tag='metal'); k.limb((0, 1.43, .105), (0, 1.19, .125), .010, .012, .035, tag='metal'); k.box((0, .96, 0), (.3, .07, .3), .004, o=-1, round=.002); sleeves(k, 'metal', .008, .98)
    def t(w):
        for i in range(5): y = 1.075 - i * .042; w.belt('metal' if i % 2 else 'metal*.9', y - .05, y, .006 + i * .007, .008, n=30, rows=2)
        w.belt('belt', 1.055, 1.085, .010, .007); w.pouch('gold', 0, 1.07, (.05, .045, .014), r=.005); w.belt('gold', 1.495, 1.512, .003, .006, a0=-58, a1=58, n=12)
        def sh(k):
            for i in (3, 2, 1, 0): R = (.118, .106, .098, .092)[i]; k.lathe('metal' if i % 2 == 0 else 'metal*.86', [(R * .97, -.050), (R, -.040), (R * .95, .0), (R * .78, .036), (R * .45, .060), (0, .068)], at=tuple(arm(.0 + i * .085, -.040 + i * .002)), rot=(0, 0, ARM - PI / 2 + .25 - i * .08), seg=12, sz=1.06, open=True)
            k.lathe('gold', [(.1185, -.052), (.1225, -.044), (.1185, -.036)], at=tuple(arm(0, -.040)), rot=(0, 0, ARM - PI / 2 + .25), seg=14, sz=1.06, open=True, hollow=True)
        w.both(sh)
        w.cuff('metal*1.1', 'arm', .46, .62, .008, .008, n=12, rows=3); w.cuff('gold', 'arm', .615, .632, .010, .006); w.cuff('metal', 'arm', .70, .99, .006, .006, flare=.012, rows=3); w.cuff('gold', 'arm', .975, .995, .018, .005)
        w.both(lambda k: k.ext('metal*1.1', [(-.055, -.02), (0, -.045), (.055, -.02), (.05, .035), (0, .055), (-.05, .035)], .016, at=tuple(w.limbspot('arm', .54, 90, .012)), rot=(-.0, PI / 2, 0)) if False else None); collar(w, 'metal', .045, gap=0, flare=.012, th=.008)
    return t
@top(1700)
def frock(k):                                                              # 18th century: an open coat with tails over a waistcoat
    torso_cloth(k, 'coat', .016); sleeves(k, 'coat', .012, .93, flare=.006); skirt(k, 'coat', .56, .055, .014); k.p.append((2, np.eye(3), np.array([0, .92, .17]), np.array([.072, .24, .15, .02]), .01, -1, 0)); k.egg((0, 1.34, .018), (.128, .15, .100), .003, tag='under'); k.egg((0, 1.14, .012), (.118, .15, .096), .02, tag='under'); k.egg((0, .99, .012), (.118, .085, .102), .02, tag='under'); k.bump = fold(creases(.004), pleats(7, .014, 1.0, .58, 1.5))
    def t(w):
        w.both(lambda k: w.strap('coat2', [(13, 1.50), (19, 1.40), (24, 1.28), (25, 1.15), (26, 1.04)], .052, .005, .006)); w.both(lambda k: [w.stud('gold', a, y, .0075) for a, y in ((23, 1.44), (28, 1.36), (32, 1.28), (34, 1.20), (34, 1.12), (34, 1.04))]); [w.stud('gold', 0, y, .006) for y in np.linspace(1.0, 1.38, 8)]
        w.cuff('coat2', 'arm', .76, .93, .004, .008, flare=.008, n=12); w.both(lambda k: [k.cyl('gold', tuple(w.limbspot('arm', .84, a, .016)), .007, .006, rot=(PI / 2, 0, 0), seg=7) for a in (0, 50)]); collar(w, 'coat2', .040, gap=30, th=.009); w.path_tie = 1
        w.tube('#f4f2ea', [(-.03, 1.525, .045), (0, 1.505, .066), (.03, 1.525, .045)], .016, seg=6); w.ext('#f4f2ea', [(-.022, 0), (.022, 0), (.034, -.10), (0, -.13), (-.034, -.10)], .016, at=(0, 1.505, .088), rot=(-.18, 0, 0)); w.both(lambda k: w.pouch('coat*.9', 62, .96, (.12, .045, .016), r=.006))
    return t
@top(1500)
def uniform(k):                                                            # 19th century: buttoned to the chin
    torso_cloth(k, 'coat', .015); sleeves(k, 'coat', .012, .95); skirt(k, 'coat', .80, .046, .020); k.bump = fold(creases(.005), pleats(7, .006, 1.0, .82))
    def t(w): collar(w, 'coat2', .045, gap=6, th=.008); [w.stud('gold', 0, y, .008) for y in (1.12, 1.18, 1.24, 1.30, 1.36, 1.42, 1.475)]; w.stud('gold', 0, .97, .008); w.belt('belt', 1.03, 1.075, .004, .008); w.pouch('gold', 0, 1.052, (.065, .046, .012), r=.005); w.cuff('coat2', 'arm', .85, .95, .002, .005); w.belt('coat2', .808, .822, .002, .004, n=32); w.pouch('belt*.7', -55, 1.0, (.085, .075, .045), flap='belt*.55'); w.both(lambda k: w.tube('coat2', [tuple(w.spot(a, y, .010)) for a, y in ((62, 1.535), (72, 1.548), (80, 1.545))], [.018, .020, .018], seg=6, flat=.35) if False else None)
    return t
@top(1700)
def combat(k):                                                             # today: a loose field jacket full of pockets
    torso_cloth(k, 'coat', .018); sleeves(k, 'coat', .016, .95, elbow=.005); skirt(k, 'coat', .83, .040, .026); k.bump = fold(creases(.0075), pleats(5, .006, 1.0, .85))
    def t(w): collar(w, 'coat*.92', .040, gap=26, th=.011, flare=.012); w.both(lambda k: (w.pouch('coat', 27, 1.335, (.095, .10, .018), flap='coat*.88', r=.006), w.pouch('coat', 33, .935, (.11, .12, .018), flap='coat*.88', r=.006))); w.strap('coat*.86', [(0, 1.47), (0, 1.3), (0, 1.1), (0, .86)], .03, .002, .004); w.cuff('coat*.88', 'arm', .88, .95, .002, .005); w.cuff('coat', 'arm', .16, .30, .002, .012, a0=45, a1=135, n=4)
    return t
@top(1700, loose=1.4)
def kimono(k):                                                             # crossed over the chest, wide sleeves
    torso_cloth(k, 'coat', .016, 1.52); k.both(lambda k: (k.egg(arm(.02, .004), (.09, .09, .085), .05, tag='coat'), k.limb(arm(.05), arm(.5), .078, .078, .03, tag='coat'), k.box(arm(.62, -.045), (.085, .092, .040), .05, turn=(0, 0, -ARM), tag='coat', round=.035), k.limb(arm(.5), arm(.97), .040, .030, .0, tag='coat2'), k.box(arm(.88, 0), (.0015, .2, .2), .0, turn=(0, 0, -ARM), o=-1, round=.001))); skirt(k, 'coat', .76, .012, .006); k.bump = creases(.005)
    def t(w): w.strap('coat2', [(-62, 1.545), (-30, 1.49), (-8, 1.37), (16, 1.24), (40, 1.13)], .044, .010, .007); w.strap('coat2', [(62, 1.545), (30, 1.49), (8, 1.37), (-16, 1.24), (-40, 1.13)], .044, .004, .007); w.strap('coat2', [(62, 1.545), (110, 1.55), (180, 1.555), (250, 1.55), (298, 1.545)], .036, .002, .009); w.belt('belt', 1.03, 1.125, .004, .010, rows=3); w.belt('coat2', 1.066, 1.084, .014, .005); w.pouch('coat2', 12, 1.07, (.05, .04, .025), r=.01); [w.tube('coat2', [tuple(w.spot(12, 1.06, .012)), tuple(w.spot(12 + s * 4, .99, .014)), tuple(w.spot(12 + s * 6, .90, .012))], [.010, .014, .010], seg=5, flat=.4) for s in (-1, 1)]
    return t
@top(1700, loose=1.4)
def deel(k):                                                               # Mongol: wrapped to one side, a broad sash, flaring to the knee
    torso_cloth(k, 'coat', .020, 1.53); sleeves(k, 'coat', .018, .97, flare=-.002); skirt(k, 'coat', .52, .085, .018, flat=.86); k.bump = fold(creases(.006), pleats(8, .015, 1.0, .55)); k.box((-.02, .50, .24), (.006, .30, .14), .012, turn=(0, 0, .10), o=-1, round=.004)
    def t(w): w.strap('coat2', [(0, 1.515), (-14, 1.47), (-40, 1.43), (-66, 1.38)], .045, .005, .007); w.strap('coat2', [(-66, 1.38), (-74, 1.25), (-76, 1.13)], .036, .005, .007); w.strap('coat2', [(-9, 1.0), (-7, .85), (-6, .70), (-5, .54)], .034, .005, .006); collar(w, 'coat2', .042, gap=6, th=.011); w.belt('belt', 1.02, 1.135, .005, .012, rows=3); w.belt('belt*.75', 1.06, 1.072, .016, .004); w.belt('belt*.75', 1.095, 1.105, .016, .004); w.cuff('coat2', 'arm', .87, .97, .002, .008); w.belt('coat2', .530, .562, .003, .006, n=40); [w.stud('gold', a, y, .010) for a, y in ((-8, 1.49), (-40, 1.43), (-68, 1.37), (-76, 1.2))]; w.pouch('belt*.6', 60, .97, (.06, .09, .04), r=.014)
    return t
@top(1700, loose=1.6, skirt=.8)
def robe(k):                                                               # a monk's or healer's, to the ankle
    torso_cloth(k, 'coat', .020, 1.53); k.both(lambda k: (k.egg(arm(.02, .004), (.094, .094, .09), .05, tag='coat'), k.limb(arm(.05), arm(.5), .078, .072, .03, tag='coat'), k.limb(arm(.5), arm(.93), .070, .098, .03, tag='coat'), k.limb(arm(.55), arm(1.1), .064, .088, .0, o=-1, tag='coat2') if False else k.limb(arm(.5), arm(.99), .042, .032, .0, tag='coat2'), k.box(arm(.90 + .1), (.0562, .2, .2), .003, turn=(0, 0, -ARM), o=-1, round=.001), k.limb(arm(.5), arm(.99), .042, .031, .0, tag='coat2'))); skirt(k, 'coat', .10, .075, .018, flat=.86); k.bump = fold(creases(.005), pleats(8, .018, 1.0, .25))
    def t(w): w.belt('belt', 1.045, 1.072, .004, .012); w.tube('belt', [tuple(w.spot(14, 1.05, .010)), tuple(w.spot(16, .9, .014)), tuple(w.spot(15, .68, .014))], .011, seg=6); [w.ball('belt', tuple(w.spot(15, y, .014)), .032, sub=1) for y in (.86, .68)]; w.belt('coat2', .110, .145, .003, .005, n=36); collar(w, 'coat2', .03, gap=10)
    return t
@top(1700)
def buckskin(k):                                                           # a frontiersman's leather shirt with fringes
    torso_cloth(k, 'coat', .016); sleeves(k, 'coat', .014, .95); skirt(k, 'coat', .74, .044, .020); k.bump = creases(.006)
    def t(w):
        w.belt('belt', 1.03, 1.075, .004, .008); w.pouch('metal', 0, 1.052, (.05, .045, .012), r=.004); w.both(lambda k: w.strap('coat2', [(12, 1.50), (8, 1.42), (2, 1.34)], .03, .003, .006)); collar(w, 'coat2', .028, gap=24, flare=.014)
        for a in range(0, 360, 12): p, q = w.spot(a, .755, .004), w.spot(a, .745, .006); w.ext('coat*.85', [(-.010, 0), (.010, 0), (.004, -.055), (-.004, -.055)], .005, at=tuple(q), rot=(0, math.radians(a), 0))
        w.both(lambda k: [k.tube('coat*.85', [tuple(w.limbspot('arm', u, -75, .0)), tuple(w.limbspot('arm', u, -75, .03)), tuple(w.limbspot('arm', u, -75, .055) + [0, -.01, 0])], [.007, .006, .002], seg=4) for u in np.linspace(.12, .88, 11)]); w.pouch('belt', 70, .98, (.08, .09, .05), flap='belt*.8'); w.strap('belt*.9', [(-60, 1.50), (-20, 1.38), (20, 1.24), (62, 1.06)], .03, .006)
    return t
@top(1500)
def waistcoat(k):                                                          # cowboy: a shirt, a leather waistcoat, a neckerchief
    torso_cloth(k, 'coat', .024); k.both(lambda k: k.egg(arm(.10), (.095, .13, .10), .004, o=-1)); k.box((0, 1.25, .2), (.030, .4, .2), .01, o=-1, round=.01); k.both(lambda k: k.box((.030, 1.47, .2), (.050, .10, .2), .01, turn=(0, 0, .55), o=-1, round=.01)); torso_cloth(k, 'under', .010); sleeves(k, 'under', .014, .95, elbow=.004); k.bump = creases(.005)
    def t(w): w.belt('belt', 1.00, 1.045, .004, .009, tilt=-.0); w.pouch('gold', 0, 1.02, (.06, .046, .014), r=.005); w.both(lambda k: (w.strap('coat2', [(16, 1.46), (17, 1.30), (17, 1.10)], .022, .004, .006), w.pouch('coat*.85', 38, 1.16, (.07, .05, .010), r=.004))); [w.stud('coat2', 0, y, .006) for y in np.linspace(1.1, 1.42, 6)]; w.lathe('team', [(.066, 1.50), (.082, 1.515), (.078, 1.545), (.064, 1.555)], at=(0, 0, -.026), seg=14, hollow=True, open=True); w.ext('team', [(-.075, .02), (.075, .02), (.0, -.11)], .018, at=(0, 1.505, .088), rot=(-.20, 0, 0), r=.006); w.cuff('coat2', 'arm', .84, .95, .002, .008)
    return t
@top(1400)
def wraps(k):                                                              # a ninja's: close, tied at the forearms
    torso_cloth(k, 'coat', .012, 1.545); sleeves(k, 'coat', .010, .95); skirt(k, 'coat', .84, .034, .020); k.bump = creases(.006)
    def t(w):
        w.strap('coat2', [(-60, 1.545), (-28, 1.48), (-8, 1.36), (16, 1.22), (40, 1.12)], .036, .008, .006); w.strap('coat2', [(60, 1.545), (28, 1.48), (8, 1.36), (-16, 1.22), (-40, 1.12)], .036, .003, .006); w.belt('belt', 1.03, 1.11, .004, .010); w.belt('belt*.7', 1.065, 1.075, .014, .004)
        for i in range(5): w.cuff('coat2', 'arm', .58 + i * .075, .65 + i * .075, .002 + .002 * (i % 2), .005, slant=.02)
        [w.tube('belt', [tuple(w.spot(-20, 1.06, .012)), tuple(w.spot(-20 + s * 5, .97, .016)), tuple(w.spot(-20 + s * 7, .86, .014))], [.010, .016, .008], seg=5, flat=.4) for s in (-1, 1)]; w.strap('belt', [(-60, 1.50), (-20, 1.38), (20, 1.24), (62, 1.06)], .026, .010)
    return t
# ---------- legs ----------
@low()
def trousers(k): legs(k, 'pants', .012, .09, low=.008); boot(k, 'boots'); k.both(lambda k: k.box((.103, .0, 0), (.1, .066, .2), .0, o=1) if False else None); k.bump = creases(.007); return lambda w: soles(w)
@low()
def breeches(k):                                                           # to the knee, then white stockings or gaiters
    legs(k, 'pants', .012, .44, baggy=.004, high=.455); k.both(lambda k: (k.limb(KNE + [0, -.01, 0], ANK + [0, .0, 0], .058, .042, .0, tag='under'), k.egg(KNE + [.003, -.13, -.036], (.050, .11, .048), .035, tag='under'))); boot(k, 'boots'); k.bump = creases(.004)
    def t(w): soles(w); w.cuff('belt', 'leg', .535, .56, .003, .006); w.both(lambda k: [k.cyl('gold', tuple(w.limbspot('leg', u, 90)), .006, .006, rot=(0, 0, PI / 2), seg=6) for u in np.linspace(.60, .92, 7)]); w.both(lambda k: k.box('gold', (.112, .077, .082), (.040, .012, .030), r=.004, rot=(.5, .1, 0)))
    return t
@low(1300)
def cargo(k):                                                              # today: pockets on the thigh, tucked into boots, knee pads
    legs(k, 'pants', .018, .20, low=.022, baggy=.008); boot(k, 'boots', fat=.005); k.both(lambda k: k.limb((.102, .12, -.02), (.101, .225, -.016), .052, .056, .01, tag='boots')); k.bump = creases(.009)
    def t(w):
        soles(w, '#15130f', .004); w.both(lambda k: (k.box('pants', tuple(w.limbspot('leg', .30, 90, .006)), (.030, .15, .12), r=.008, rot=(0, 0, .02)), k.box('pants*.86', tuple(w.limbspot('leg', .235, 90, .010)), (.034, .045, .125), r=.006, rot=(0, 0, .02)))); w.cuff('belt', 'leg', .435, .560, .004, .016, a0=-62, a1=62, n=6, rows=4); [w.cuff('belt*.8', 'leg', u, u + .02, .002, .005) for u in (.44, .535)]; w.both(lambda k: [k.box('#2a2620', (.110, .075 + i * .030, .082 - i * .027 + .004 * (i > 2)), (.05, .008, .012), r=.003, rot=(.6, 0, 0)) for i in range(4)])
    return t
@low()
def riding(k):                                                             # breeches in tall boots
    legs(k, 'pants', .016, .40, baggy=.012); boot(k, 'boots', high=.455, t=.006); k.bump = creases(.005)
    def t(w): soles(w); w.cuff('boots*1.25', 'leg', .545, .585, .004, .008, flare=.004); w.both(lambda k: (k.tube('gold', [(.062, .075, -.050), (.10, .078, -.090), (.145, .075, -.050)], .006, seg=5), k.cyl('gold', (.10, .078, -.108), .016, .006, rot=(0, 0, PI / 2), seg=8)))
    return t
@low()
def hose(k):                                                               # the middle ages: wool on the legs, soft leather shoes
    legs(k, 'pants', .006, .10); boot(k, 'boots', high=.0); k.both(lambda k: k.limb((.102, .12, -.02), (.101, .235, -.016), .046, .053, .01, tag='boots')); k.bump = creases(.005)
    def t(w): soles(w, '#2e2118'); [w.cuff('belt', 'leg', u, u + .022, .003, .005, slant=s) for u, s in ((.80, .01), (.86, -.01), (.92, .01))]; w.cuff('boots*1.2', 'leg', .765, .80, .003, .008)
    return t
@low(1300)
def hakama(k):                                                             # pleated, wide, over sandals
    k.both(lambda k: (k.limb((.080, .945, -.004), (.125, .20, -.004), .128, .150, .03, tag='pants', flat=.98),)); k.egg((0, .99, -.006), (.172, .09, .142), .05, tag='pants'); k.box((0, .16 - .25, 0), (.6, .25, .6), .004, o=-1, round=.002); k.both(lambda k: (k.limb(KNE, ANK, .045, .034, .0, tag='under'), k.egg((.110, .045, .045), (.042, .036, .098), .02, turn=(0, .1, 0), tag='under'), k.egg((.103, .05, -.03), (.036, .045, .046), .02, tag='under'), k.box((.11, -.04, .03), (.12, .060, .3), .003, o=-1, round=.001))); k.bump = lambda x, y, z: (.014 * np.sin(np.arctan2(np.abs(x) - .10, z) * 9) * np.clip((.95 - y) * 1.6, 0, 1)) * (y > .15) + .0 * x
    def t(w): w.both(lambda k: (k.box('wood', (.110, .012, .036), (.090, .016, .235), r=.006, rot=(0, .09, 0)), k.tube('belt', [(.070, .025, .05), (.108, .090, .085), (.150, .025, .05)], .007, seg=5), k.tube('belt', [(.108, .088, .085), (.112, .035, .135)], .007, seg=5))); w.belt('pants*.8', 1.0, 1.05, .004, .008)
    return t
@low(1200)
def suneate(k):                                                            # a samurai's: short trousers and iron shins
    k.both(lambda k: (k.limb((.092, .95, -.004), (.108, .54, .0), .105, .098, .03, tag='pants'), k.limb((.108, .56, .0), (.104, .42, -.002), .098, .062, .03, tag='pants'), k.limb(KNE, ANK, .054, .038, .0, tag='under'), k.egg(KNE + [.003, -.13, -.036], (.050, .11, .048), .035, tag='under'))); k.egg((0, .99, -.008), (.150, .09, .116), .05, tag='pants'); boot(k, 'under'); k.bump = fold(creases(.006), lambda x, y, z: .007 * np.sin(np.arctan2(np.abs(x) - .1, z) * 8) * np.exp(-((y - .58) / .14) ** 2))
    def t(w):
        w.cuff('metal', 'leg', .60, .94, .006, .007, a0=-78, a1=84, n=8, rows=3); w.cuff('metal*1.1', 'leg', .50, .605, .012, .008, a0=-58, a1=58, n=6, rows=3); [w.cuff('team', 'leg', u, u + .022, .010, .006) for u in (.66, .84)]; [w.cuff('gold', 'leg', u, u + .012, .012, .005, a0=-78, a1=84, n=8) for u in (.60, .93)]
        w.both(lambda k: (k.box('wood', (.110, .010, .036), (.092, .018, .235), r=.006, rot=(0, .09, 0)), k.tube('belt', [(.066, .025, .05), (.108, .096, .085), (.154, .025, .05)], .007, seg=5)))
    return t
@low(1100)
def greaves(k):                                                            # a knight's steel legs
    legs(k, 'metal', .010, .10); boot(k, 'metal', fat=.003); k.both(lambda k: k.limb(KNE + [0, -.04, .030], ANK + [0, .06, .030], .018, .012, .03, tag='metal'))
    def t(w):
        w.cuff('metal', 'leg', .16, .41, .006, .007, a0=-80, a1=120, n=9, rows=3); w.cuff('gold', 'leg', .40, .415, .010, .006, a0=-80, a1=120, n=9); w.cuff('metal*1.1', 'leg', .435, .565, .010, .009, a0=-80, a1=80, n=8, rows=4); w.both(lambda k: k.ext('metal*1.05', [(-.05, -.03), (.0, -.05), (.05, -.03), (.06, .03), (0, .05), (-.06, .03)], .010, at=(.165, KNE[1], .012), rot=(0, PI / 2, 0))); w.cuff('gold', 'leg', .575, .59, .008, .006); w.cuff('belt', 'leg', .70, .725, .004, .005); w.cuff('metal*.9', 'leg', .93, .97, .008, .006)
        w.both(lambda k: [k.box('metal' if i % 2 else 'metal*.88', (.110 + i * .0015, .082 - i * .012, .035 + i * .030), (.100 - i * .004, .016, .040), r=.006, rot=(.42, .09, 0)) for i in range(4)])
    return t
@low(1200)
def steppe(k):                                                             # Mongol: full trousers in felt boots with turned-up toes
    legs(k, 'pants', .022, .36, baggy=.022); boot(k, 'boots', high=.42, toe=1, fat=.006, t=.010); k.bump = creases(.008)
    def t(w): w.both(lambda k: k.box('#e8dcc0', (.110, .012, .036), (.104, .024, .24), r=.01, rot=(0, .09, 0))); w.cuff('coat2', 'leg', .585, .64, .004, .008); w.cuff('gold', 'leg', .645, .66, .004, .006); w.both(lambda k: k.tube('coat2', [tuple(w.limbspot('leg', u, 0, .004)) for u in (.66, .78, .9)], .008, seg=5)); w.cuff('belt', 'leg', .90, .93, .004, .006)
    return t
@low(1100)
def tabi(k):                                                               # a ninja's: wrapped shins, split-toed socks
    legs(k, 'pants', .014, .40, baggy=.012); k.both(lambda k: k.limb(KNE + [0, -.03, 0], ANK, .056, .042, .01, tag='under')); boot(k, 'boots'); k.bump = creases(.006)
    def t(w): soles(w, '#17161a'); [w.cuff('under', 'leg', .60 + i * .055, .65 + i * .055, .002 + .002 * (i % 2), .005, slant=.014) for i in range(6)]
    return t
def ruffle(k, r, y, thick, drop):
    P = [(math.sin(a) * r, y + .020 * math.cos(a + PI) * 1.2 - (drop * .35 if abs(math.sin(a)) > .5 else 0), -.030 + math.cos(a) * r * .86) for a in np.linspace(0, 2 * PI, 15)]; k.path(P, [thick] * 15, .012, tag='fur')
def pelt(w, f, amp=.011, tris=1000):
    """thick fur: clay with tufts hanging down"""
    k = Clay(); k.tag = 'fur'; f(k); k.bump = lambda x, y, z: (lambda a: amp * (np.abs(np.sin(a * 17 + 2.2 * np.sin(y * 46) + y * 30)) + .8 * np.abs(np.sin(a * 29 - 2.6 * np.sin(y * 38 + 1) - y * 55)) - 1.05))(np.arctan2(x, z + .03)); V, N, F, T = k.skin((-.42, 1.18, -.26), (.42, 1.66, .22), .0075, tris); w.out.append(mesh_of(V, N, F, T, k.bump))
# ---------- laid over a top ----------
def lames(w, c, y0, y1, n, off=.010, a0=0, a1=360, grow=.0, lace='team', edge=None, N=20, th=.008):
    """rows of small plates laced together, one over the other from the top down"""
    h = (y1 - y0) / n
    for i in range(n):
        y = y1 - h * i; w.belt(c if i % 2 else c + '*.90', y - h * 1.12, y, off + grow * i, th, a0=a0, a1=a1, n=N, rows=2)
        w.belt(lace, y - h * .34, y - h * .20, off + grow * i + th * .9, .003, a0=a0 + 1, a1=a1 - 1 if a1 - a0 < 359 else a1, n=N)
    if edge: w.belt(edge, y1 - h * n - h * .14, y1 - h * n + h * .10, off + grow * (n - 1) + .002, th + .002, a0=a0, a1=a1, n=N)
@over('kimono')
def yoroi(w):                                                              # samurai armour
    lames(w, 'metal', 1.11, 1.40, 7, .012, edge='gold'); w.belt('metal*1.08', 1.39, 1.475, .012, .010, a0=-52, a1=52, n=12, rows=3); w.belt('gold', 1.468, 1.482, .013, .010, a0=-52, a1=52, n=12); w.belt('metal', 1.39, 1.50, .012, .010, a0=128, a1=232, n=12, rows=3); w.both(lambda k: w.strap('belt', [(40, 1.47), (56, 1.535), (80, 1.55), (118, 1.545), (138, 1.49)], .045, .012, .010))
    for a in (0, 52, 104, 156, 208, 260, 312):
        for i in range(4): y = 1.04 - i * .062; w.belt('metal' if i % 2 else 'metal*.9', y - .068, y, .020 + i * .012, .008, a0=a - 23 - i * .6, a1=a + 23 + i * .6, n=5); w.belt('team', y - .022, y - .012, .029 + i * .012, .003, a0=a - 22, a1=a + 22, n=5)
        w.belt('gold', .782, .796, .058, .010, a0=a - 25, a1=a + 25, n=5)
    w.belt('belt', 1.045, 1.10, .016, .010); w.ext('gold', [(0, .042), (.030, .021), (.030, -.021), (0, -.042), (-.030, -.021), (-.030, .021)], .012, at=tuple(w.spot(0, 1.43, .024)), rot=(-.1, 0, 0))
@over('kimono', sleeve=True)
def sode(w):                                                               # big square shoulder guards
    def one(k):
        c = arm(.16, -.080); R = (0, 0, PI / 2 - ARM)
        for i in range(5): q = arm(-.02 + i * .085, -.080 - i * .005); k.box('metal' if i % 2 else 'metal*.9', tuple(q), (.014, .052, .205), r=.005, rot=(0, 0, PI / 2 - ARM + .06)); k.box('team', tuple(q + np.array(-PALM) * .008 - DIR * .008), (.006, .010, .19), r=.002, rot=(0, 0, PI / 2 - ARM + .06))
        k.box('gold', tuple(arm(.375, -.100)), (.018, .014, .212), r=.004, rot=(0, 0, PI / 2 - ARM + .06)); k.box('gold', tuple(arm(-.065, -.076)), (.020, .018, .21), r=.005, rot=(0, 0, PI / 2 - ARM + .06))
    w.both(one)
@over('kimono')
def kote(w): w.cuff('metal', 'arm', .62, .96, .006, .006, a0=10, a1=170, n=6, rows=3); [w.cuff('team', 'arm', u, u + .03, .003, .007) for u in (.68, .86)]; w.cuff('gold', 'arm', .95, .97, .006, .006, a0=0, a1=180, n=6)           # forearm guards
@over('deel')
def lamellar(w):                                                           # Mongol: a coat of leather and iron scales
    lames(w, 'metal', 1.13, 1.47, 7, .008, lace='belt', edge='coat2'); w.both(lambda k: w.strap('metal*.9', [(40, 1.46), (56, 1.53), (80, 1.55), (118, 1.545), (138, 1.49)], .075, .008, .010))
    for a in (66, 180, 294):
        for i in range(6): y = 1.03 - i * .060; w.belt('metal' if i % 2 else 'metal*.9', y - .067, y, .014 + i * .006, .008, a0=a - 44, a1=a + 44, n=9); w.belt('belt', y - .022, y - .012, .022 + i * .006, .003, a0=a - 43, a1=a + 43, n=9)
        w.belt('coat2', .655, .672, .046, .010, a0=a - 45, a1=a + 45, n=9)
    for i in range(4): w.cuff('metal' if i % 2 else 'metal*.9', 'arm', -.06 + i * .085, .04 + i * .085, .014 + i * .002, .007, a0=-55, a1=185, n=10); w.cuff('belt', 'arm', .005 + i * .085, .018 + i * .085, .021 + i * .002, .003, a0=-54, a1=184, n=10)
    w.cuff('coat2', 'arm', .29, .31, .022, .008, a0=-56, a1=186, n=10); w.belt('belt', 1.04, 1.115, .018, .012, rows=3); w.ball('gold', tuple(w.spot(0, 1.34, .012)), (.10, .10, .028), sub=2); w.ball('gold*.8', tuple(w.spot(0, 1.34, .022)), (.05, .05, .024), sub=1)
@over('deel')
def golden(w):                                                             # the khan's own guard: gold scales, lion shoulders
    lames(w, 'gold', 1.13, 1.47, 8, .010, lace='metal', edge='team', th=.009); w.both(lambda k: w.strap('gold', [(40, 1.46), (56, 1.53), (80, 1.55), (118, 1.545), (138, 1.49)], .08, .010, .012))
    for a in (60, 120, 180, 240, 300):
        for i in range(7): y = 1.03 - i * .060; w.belt('gold' if i % 2 else 'gold*.86', y - .067, y, .014 + i * .007, .008, a0=a - 27, a1=a + 27, n=6); w.belt('metal', y - .022, y - .012, .022 + i * .007, .003, a0=a - 26, a1=a + 26, n=6)
        w.belt('team', .590, .612, .058, .012, a0=a - 29, a1=a + 29, n=6)
    for i in range(5): w.cuff('gold' if i % 2 else 'gold*.86', 'arm', -.08 + i * .08, .02 + i * .08, .022 + i * .001, .008, a0=-70, a1=195, n=11)
    w.both(lambda k: (k.ball('gold*1.1', tuple(arm(.02, -.092)), (.100, .080, .110), sub=2), [k.tube('gold', [tuple(arm(-.02 + .03 * q, -.13, q * .03)), tuple(arm(-.06, -.175, q * .05)), tuple(arm(-.10, -.215, q * .05))], [.020, .014, .002], seg=6) for q in (-1, 0, 1)])); w.belt('belt', 1.04, 1.115, .022, .013, rows=3); w.ball('gold*1.1', tuple(w.spot(0, 1.075, .03)), (.11, .09, .05), sub=2); w.ball('glow', tuple(w.spot(0, 1.35, .020)), (.06, .075, .03), sub=1); w.ext('gold*.8', [(0, .07), (.055, .03), (.055, -.03), (0, -.07), (-.055, -.03), (-.055, .03)], .012, at=tuple(w.spot(0, 1.35, .016)), rot=(-.05, 0, 0))
@over('combat')
def carrier(w):                                                            # a soldier's plate carrier with magazine pouches
    w.belt('belt', 1.13, 1.435, .008, .030, a0=-50, a1=50, n=10, rows=5); w.belt('belt', 1.13, 1.47, .008, .030, a0=130, a1=230, n=10, rows=5); w.belt('belt*.9', 1.15, 1.27, .006, .018, a0=48, a1=132, n=8, rows=3); w.belt('belt*.9', 1.15, 1.27, .006, .018, a0=228, a1=312, n=8, rows=3); w.both(lambda k: w.strap('belt*.9', [(22, 1.43), (34, 1.52), (70, 1.555), (120, 1.55), (150, 1.47)], .055, .010, .016))
    [w.pouch('belt*.86', a, 1.205, (.066, .125, .036), out=.034, flap='belt*.74', r=.007) for a in (-27, 0, 27)]; [w.belt('belt*.78', y, y + .012, .038, .004, a0=-44, a1=44, n=8) for y in (1.30, 1.345)]; w.pouch('badge', 20, 1.395, (.055, .038, .006), out=.036, r=.003); w.pouch('belt*.7', -28, 1.375, (.040, .085, .030), out=.034, r=.006); w.tube('#15161a', [tuple(w.spot(-29, 1.41, .06)), tuple(w.spot(-31, 1.50, .065)), tuple(w.spot(-31, 1.60, .055))], [.005, .004, .003], seg=5); [w.pouch('belt*.84', a, 1.17, (.075, .10, .045), out=.022, flap='belt*.72', r=.008) for a in (78, -78)]; w.pouch('belt*.9', 180, 1.31, (.20, .22, .06), out=.034, r=.02); w.pouch('belt*.8', 180, 1.20, (.17, .09, .05), out=.075, r=.015)
    w.belt('belt*.8', 1.02, 1.065, .004, .010); [w.pouch('belt*.72', a, .99, (.07, .085, .042), flap='belt*.64', r=.008) for a in (52, 100, -100)]
@over('combat')
def webbing(w):                                                            # 1940s: a belt full of pouches, straps and a canteen
    w.belt('belt', 1.02, 1.07, .004, .009); w.pouch('metal', 0, 1.045, (.06, .05, .012), r=.004); [w.pouch('belt', a, 1.035, (.062, .078, .035), out=.006, flap='belt*.85', r=.006) for a in (-62, -42, -23, 23, 42, 62)]; w.both(lambda k: w.strap('belt', [(24, 1.06), (21, 1.25), (22, 1.42), (38, 1.53), (80, 1.555), (140, 1.52), (165, 1.38), (172, 1.2), (172, 1.06)], .034, .004, .006)); w.pouch('pants*.8', -112, .975, (.11, .15, .06), r=.03); w.pouch('belt*.9', 180, 1.33, (.24, .25, .09), flap='belt*.8', r=.02); w.cyl('pants', tuple(w.spot(180, 1.49, .06)), .05, .30, rot=(0, 0, PI / 2), seg=10, b=.015)
@over('uniform')
def crossbelts(w): w.strap('#f2f0e8', [(-62, 1.53), (-22, 1.40), (20, 1.23), (64, 1.02)], .042, .005, .006); w.strap('#f2f0e8', [(62, 1.53), (22, 1.40), (-20, 1.23), (-64, 1.02)], .042, .009, .006); w.strap('#f2f0e8', [(-62, 1.53), (-120, 1.5), (-168, 1.36), (-205, 1.2), (-250, 1.03)], .042, .005, .006); w.strap('#f2f0e8', [(62, 1.53), (120, 1.5), (168, 1.36), (205, 1.2), (250, 1.03)], .042, .009, .006); w.pouch('gold', 0, 1.315, (.055, .065, .012), out=.014, r=.006); w.pouch('#23201d', -110, .985, (.15, .11, .055), flap='#16130f', r=.01); w.pouch('coat*.7', 180, 1.33, (.26, .24, .10), flap='coat*.55', r=.015)
@over('uniform')
def bandolier(w): w.strap('belt', [(-62, 1.53), (-22, 1.40), (20, 1.23), (64, 1.02)], .045, .005, .007); w.strap('belt', [(-62, 1.53), (-120, 1.5), (-168, 1.36), (-205, 1.2), (-250, 1.03)], .045, .005, .007); [w.pouch('gold', -48 + i * 12.5, 1.487 - i * .0485, (.012, .050, .012), out=.012, r=.004, rz=-.5) for i in range(9)]
@over('uniform')
def epaulets(w): w.both(lambda k: (k.cyl('gold', tuple(arm(.02, -.078)), .060, .016, rot=(0, 0, -.75), seg=14), [k.tube('gold', [tuple(arm(.02, -.076) + np.array([math.cos(a) * .050 * .8, -.01 - .0 * math.cos(a), math.sin(a) * .058])), tuple(arm(.06, -.088) + np.array([math.cos(a) * .050 + .012, -.055, math.sin(a) * .064]))], [.008, .007], seg=4) for a in np.linspace(-1.9, 1.9, 12)], w.tube('gold', [tuple(w.spot(62, 1.545, .004)), tuple(arm(-.10, -.072)), tuple(arm(.0, -.084))], [.012, .016, .02], seg=6, flat=.4)))
@over('uniform')
def frogging(w): [(w.belt('gold', y, y + .010, .003, .006, a0=-26 - i * 1.6, a1=26 + i * 1.6, n=9), [w.stud('gold', s * (28 + i * 1.6), y + .005, .009, .009) for s in (-1, 1)]) for i, y in enumerate(np.linspace(1.11, 1.45, 8))]; w.cuff('gold', 'arm', .82, .84, .003, .006); w.cuff('gold', 'arm', .78, .79, .003, .005)                                # a hussar's braid
@over('uniform')
def sash(w): w.belt('team', 1.02, 1.12, .006, .012, rows=3); w.strap('team', [(50, 1.07), (54, .97), (55, .84)], .05, .014, .008); w.strap('team*.85', [(60, 1.07), (66, .98), (68, .88)], .045, .012, .008)
@over('uniform')
def baldric(w): w.strap('team', [(-62, 1.53), (-22, 1.40), (20, 1.23), (64, 1.02)], .062, .005, .007); w.strap('team', [(-62, 1.53), (-120, 1.5), (-168, 1.36), (-205, 1.2), (-250, 1.03)], .062, .005, .007); w.strap('gold', [(-62, 1.53), (-22, 1.40), (20, 1.23), (64, 1.02)], .012, .012, .003); w.pouch('gold', 0, 1.315, (.045, .045, .012), out=.01, r=.012, rz=.78)
@over('mail', skirt=.9, loose=1.)
def tabard(w):                                                             # the kingdom's colours over the mail
    for a0, a1 in ((-46, 46), (134, 226)):
        Y = np.array([1.535, 1.47, 1.36, 1.22, 1.08, .97, .84, .70, .60]); A = np.linspace(a0, a1, 11); W = np.array([.55, .80, 1, 1, 1, 1, 1.05, 1.1, 1.12]); m = (a0 + a1) / 2; P = np.array([w.spot(m + (A - m) * q, y, .012 + .006 * math.sin(i) * (y < 1)) for i, (y, q) in enumerate(zip(Y, W))]); P[-3:, :, 2] += np.sin(A * .16)[None] * .010 * np.array([.4, .8, 1])[:, None]; w.sheet('team', P, .007); w.belt('gold', .600, .622, .020, .009, a0=m + (a0 - m) * 1.12, a1=m + (a1 - m) * 1.12, n=10)
    w.both(lambda k: w.strap('team', [(26, 1.53), (60, 1.556), (100, 1.56), (150, 1.535)], .08, .012, .007)); w.belt('belt', 1.035, 1.078, .022, .008); w.pouch('gold', 0, 1.056, (.048, .05, .012), out=.02, r=.004)
    w.ext('badge', [(.022, .10), (-.022, .10), (-.022, .022), (-.085, .022), (-.085, -.022), (-.022, -.022), (-.022, -.13), (.022, -.13), (.022, -.022), (.085, -.022), (.085, .022), (.022, .022)], .008, at=tuple(w.spot(0, 1.30, .034)), rot=(-.02, 0, 0))
@over('gambeson')
def brigandine(w): w.belt('team', 1.09, 1.475, .006, .012, a0=-62, a1=62, n=12, rows=6); w.belt('team', 1.09, 1.49, .006, .012, a0=118, a1=242, n=12, rows=6); w.both(lambda k: (w.belt('belt', 1.13, 1.155, .006, .007, a0=60, a1=120, n=5), w.belt('belt', 1.26, 1.285, .006, .007, a0=60, a1=120, n=5), w.strap('team', [(30, 1.46), (50, 1.53), (80, 1.555), (118, 1.55), (140, 1.49)], .06, .006, .012))); [w.stud('gold', a, y, .006, .032) for a in (-48, -30, -12, 12, 30, 48) for y in (1.13, 1.20, 1.27, 1.34, 1.41)]
@over('gambeson')
def cuirass(w):                                                            # a pikeman's polished breast and back
    Y = [1.075, 1.12, 1.20, 1.30, 1.39, 1.45, 1.49]; bulge = [.012, .018, .030, .034, .028, .020, .014]
    for a0, a1 in ((-72, 72), (108, 252)): A = np.linspace(a0, a1, 15); m = (a0 + a1) / 2; w.sheet('metal', np.array([w.spot(m + (A - m) * (1 if y < 1.42 else .74), y, b * (1 + .5 * np.cos(np.radians(A - m) * 2)[:, None]) if m == 0 else b * .5) for y, b in zip(Y, bulge)]), .010)
    w.belt('gold', 1.072, 1.088, .020, .010); w.both(lambda k: w.strap('belt', [(30, 1.46), (50, 1.54), (80, 1.56), (118, 1.555), (140, 1.49)], .05, .012, .010)); [w.belt('metal' if i % 2 else 'metal*.9', 1.03 - i * .045, 1.082 - i * .045, .016 + i * .010, .008, a0=s * 46 - 40, a1=s * 46 + 40, n=8) for i in range(4) for s in (-1, 1)]
@over('tunic')
def backpack(w): w.pouch('coat2', 180, 1.30, (.27, .32, .13), flap='coat2*.85', r=.03); w.cyl('pants', tuple(w.spot(180, 1.50, .07)), .055, .33, rot=(0, 0, PI / 2), seg=10, b=.015); w.both(lambda k: w.strap('belt', [(27, 1.16), (30, 1.34), (36, 1.47), (60, 1.55), (110, 1.555), (146, 1.47)], .034, .006, .007))
@over('tunic')
def medbag(w): w.strap('#e9e6da', [(62, 1.53), (22, 1.40), (-20, 1.23), (-64, 1.02)], .036, .008, .006); w.strap('#e9e6da', [(62, 1.53), (120, 1.5), (168, 1.36), (205, 1.2), (250, 1.03)], .036, .008, .006); w.pouch('#f0ede2', -72, .96, (.17, .15, .075), flap='#dcd8ca', r=.014); [w.pouch('#c62f2a', -72, .945, s, out=.072, r=.002) for s in ((.075, .022, .006), (.022, .075, .006))]; w.cuff('#f0ede2', 'arm', .24, .36, .003, .006); w.both(lambda k: [k.box('#c62f2a', tuple(w.limbspot('arm', .30, 90, .009)), s, r=.002, rot=(0, 0, PI / 2 - ARM)) for s in ((.006, .050, .016), (.006, .016, .050))])
@over('tunic')
def quiver(w): w.strap('belt', [(-62, 1.53), (-22, 1.40), (20, 1.23), (64, 1.02)], .030, .008, .006); w.cyl('belt', (-.055, 1.34, -.205), .048, .46, rot=(-.12, 0, .38), seg=10, top=.055); w.cyl('gold', (-.135, 1.545, -.230), .060, .03, rot=(-.12, 0, .38), seg=10); [w.tube('wood', [(-.13 + dx, 1.53, -.23 + dz), (-.165 + dx * 1.3, 1.66, -.245 + dz * 1.3)], .005, seg=4) for dx, dz in ((-.02, 0), (.02, .01), (0, .025), (.0, -.02), (.025, -.015), (-.02, .02))]; [w.ext('team' if i % 2 else '#eceade', [(-.016, 0), (.016, 0), (.016, .06), (0, .075), (-.016, .06)], .004, at=(-.160 + dx * 1.3, 1.63, -.243 + dz * 1.3), rot=(-.1, i * 1.1, .30), r=0) for i, (dx, dz) in enumerate(((-.02, 0), (.02, .01), (0, .025), (.0, -.02), (.025, -.015), (-.02, .02)))]
@over('deel')
def hipquiver(w): w.cyl('belt*.8', (-.235, .90, -.05), .052, .38, rot=(.35, 0, -.16), seg=9, top=.065); w.cyl('gold', (-.205, 1.07, .02), .070, .025, rot=(.35, 0, -.16), seg=9); [w.ext('team' if i % 2 else '#eceade', [(-.016, 0), (.016, 0), (.016, .06), (0, .075), (-.016, .06)], .004, at=(-.205 + dx, 1.13, .045 + dz), rot=(.35, i * 1.1, -.1), r=0) for i, (dx, dz) in enumerate(((-.03, 0), (.03, .01), (0, .035), (.0, -.03), (.03, -.025), (-.03, .025)))]
@over('deel')
def furs(w):                                                               # a collar of thick fur
    pelt(w, lambda k: ruffle(k, .140, 1.520, .052, .030), .010)
@over('deel')
def bearcloak(w): pelt(w, lambda k: (ruffle(k, .165, 1.515, .066, .034), k.both(lambda k: (k.egg(arm(.02, -.028), (.112, .080, .112), .04, turn=(0, 0, -ARM * .8)), k.egg(arm(.18, -.022), (.090, .068, .098), .03, turn=(0, 0, -ARM)))), k.egg((0, 1.43, -.150), (.15, .10, .045), .04)), .013, 1500); w.both(lambda k: k.ball('gold', tuple(w.spot(20, 1.45, .02)), (.06, .06, .03), sub=1)); w.tube('gold', [tuple(w.spot(-20, 1.45, .03)), tuple(w.spot(0, 1.42, .04)), tuple(w.spot(20, 1.45, .03))], .008, seg=5)
@over('uniform')
def scabbard(w): w.tube('belt*.6', [(.20, 1.03, .03), (.225, .80, -.10), (.215, .52, -.26)], [.024, .022, .016], seg=7, flat=.5); w.cyl('gold', (.20, 1.02, .035), .027, .03, rot=(-.5, 0, 0), seg=8); w.ball('gold', (.214, .515, -.265), .035, sub=1)
@over('kimono')
def daisho(w): [w.tube(c, [(.13 + i * .03, 1.06 + i * .015, .16 - i * .02), (.19 + i * .02, 1.03 + i * .01, -.02), (.21 + i * .02, .93 + i * .03, -.28 + i * .1), (.20, .86 + i * .05, -.44 + i * .17)], [.019, .020, .018, .014], seg=7, flat=.65) for i, c in enumerate(('metal*.6', 'team*.55'))]; w.tube('#1b1b22', [(.10, 1.085, .30), (.13, 1.06, .16)], .014, seg=6); w.cyl('gold', (.128, 1.062, .168), .034, .008, rot=(PI / 2 - .2, -.25, 0), seg=10)
@over('waistcoat')
def holsters(w): w.belt('belt*.8', .955, 1.0, .006, .010, tilt=.0); [w.stud('gold', a, .978, .006, .018) for a in range(-150, -30, 12)]; w.both(lambda k: (k.box('belt*.7', (.190, .855, .015), (.045, .20, .075), r=.014, rot=(-.10, 0, .05)), k.tube('wood', [(.190, .945, .005), (.196, .985, -.012), (.198, 1.005, -.045)], [.016, .018, .014], seg=6), k.box('metal*.7', (.190, .955, .022), (.026, .035, .06), r=.006, rot=(-.1, 0, .05)))); w.pouch('gold', 0, .978, (.065, .055, .016), r=.006)
# ---------- putting them on the bones ----------
SCALE = 1.2
def weights(m, W): o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= np.maximum(1e-9, w.sum(1, keepdims=True)); m.b = o; m.w = w; return m
def solid(parts, bodyW):
    """small hard things (buttons, pouches, buckles) turn as one piece, so they don't bend: each takes the weights of its middle"""
    return parts
def make_top(name, over_=()):
    tris, fl, g = TOPS[name]; k = Clay(); trim = g(k); V, N, F, T = k.skin((-.66, .05, -.30), (.66, 1.66, .30), .0085, tris); w = Wrap(k); w.out.append(mesh_of(V, N, F, T, k.bump)); trim(w); return k, w, fl
def finish(w, fl, first=0, ao=.5, cast=None):
    """shadows baked in, weights, game size"""
    import kit
    hard = [len(q.v) for q in w.out]; big = [np.linalg.norm(q.v.max(0) - q.v.min(0)) for q in w.out]; m = Mesh(); [m.join(q) for q in w.out]; kit.shade(m, ao, .22); W = follow(m.v, **{k: v for k, v in fl.items()}); o = 0
    for n, b in zip(hard, big):
        if b < .13: c = follow(m.v[o:o + n].mean(0, keepdims=True), **fl); W[o:o + n] = c
        o += n
    if first: cut = sum(hard[:first]); keep = (m.f >= cut).all(1); m.f = m.f[keep] - cut; m.v, m.n, m.c, m.s, W = m.v[cut:], m.n[cut:], m.c[cut:], m.s[cut:], W[cut:]
    weights(m, W); m.v = m.v * SCALE; return m

def make_legs(name): tris, fl, g = LEGS[name]; k = Clay(); trim = g(k); V, N, F, T = k.skin((-.35, -.01, -.26), (.35, 1.10, .26), .0075, tris); w = Wrap(k); w.out.append(mesh_of(V, N, F, T, k.bump)); trim(w); return finish(w, dict(fl, sleeve=False, neck=False))
