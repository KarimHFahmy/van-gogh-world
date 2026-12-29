"""Turns scans of Van Gogh paintings into the textures the world is built from.

usage: python tools/build_textures.py SRC_DIR [names...]
SRC_DIR holds full/<id>.jpg (scans), full2/<id>.jpg (the same at twice the size,
made by sharpen.py) and mask_<id>.png (figure mattes).
Rects/quads are in percent of the painting's width and height.
"""
import sys, json, os
import numpy as np, cv2
from concurrent.futures import ProcessPoolExecutor
SRC = sys.argv[1]; ONLY = set(sys.argv[2:])   # also imported by build_faces.py
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets')

P = dict(cafe='011203', church='002887', bedroom='003302', nightcafe='012083', yellow='014389',
  starry='004106', rhone='006255', crows='001644', boats='004833', cypress='014671', olive='014720',
  sower='003511', irises='001537', sunflowers='005531', sunflowers2='010421', peach='005576',
  tarascon='006831', roulin='010412', sowerman='005756', reaper='002139')
_c = {}
def img(k):
    if k not in _c: _c[k] = cv2.imread(f'{SRC}/full/{P[k]}.jpg')
    return _c[k]
def img2(k):
    if (k, 2) not in _c: _c[k, 2] = cv2.imread(f'{SRC}/full2/{P[k]}.jpg')
    return _c[k, 2]
def crop(k, r, hi=False):
    m = (img2 if hi else img)(k); h, w = m.shape[:2]
    return m[int(r[1]*h/100):int(r[3]*h/100), int(r[0]*w/100):int(r[2]*w/100)].copy()

def quilt(src, out=512, step=64, ov=30, seed=1, k=1.0):
    """Toroidal image quilting (Efros & Freeman): a seamless tile made of real brushwork."""
    rng = np.random.default_rng(seed); B = step+ov
    need = B*1.45; s = max(k, need/min(src.shape[:2]))
    if s != 1: src = cv2.resize(src, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC if s > 1 else cv2.INTER_AREA)
    # even out large-scale brightness so the repeat does not show
    f = src.astype(np.float32); low = cv2.GaussianBlur(f, (0, 0), B*.8); f = np.clip(f-(low-f.mean((0, 1)))*.55, 0, 255)
    acc = np.zeros((out, out, 3), np.float32); have = np.zeros((out, out), bool); n = out//step
    z = 2 if out > 512 else 1; small = f[::z, ::z] if z == 1 else cv2.resize(f, (f.shape[1]//2, f.shape[0]//2), interpolation=cv2.INTER_AREA)   # big tiles: search at half size
    for j in range(n):
        for i in range(n):
            ys = (np.arange(B)+j*step) % out; xs = (np.arange(B)+i*step) % out; ix = np.ix_(ys, xs)
            old, m = acc[ix], have[ix]
            if m.any():
                e = cv2.matchTemplate(small, old[::z, ::z], cv2.TM_SQDIFF, mask=np.repeat(m[::z, ::z, None], 3, 2).astype(np.float32))
                e = np.nan_to_num(e, nan=1e12); t = np.partition(e.ravel(), min(12, e.size-1))[min(12, e.size-1)]
                c = np.argwhere(e <= max(t, e.min()*1.05)); y, x = c[rng.integers(len(c))]*z
            else: y, x = rng.integers(f.shape[0]-B+1), rng.integers(f.shape[1]-B+1)
            new = f[y:y+B, x:x+B]; d = ((new-old)**2).sum(2); keep = np.zeros((B, B), bool)
            def cut(E):  # min-error path down a B x ov strip -> column per row
                D = E.copy()
                for r in range(1, B):
                    p = np.pad(D[r-1], 1, constant_values=1e18); D[r] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
                q = [int(D[-1].argmin())]
                for r in range(B-2, -1, -1):
                    a = max(0, q[-1]-1); q.append(a+int(D[r, a:q[-1]+2].argmin()))
                return np.array(q[::-1])
            C = np.arange(ov)[None]
            if m[ov:-ov, :ov].all(): keep[:, :ov] |= C < cut(d[:, :ov])[:, None]
            if m[ov:-ov, -ov:].all(): keep[:, -ov:] |= C > cut(d[:, -ov:])[:, None]
            if m[:ov, ov:-ov].all(): keep[:ov] |= (C < cut(d[:ov].T)[:, None]).T
            if m[-ov:, ov:-ov].all(): keep[-ov:] |= (C > cut(d[-ov:].T)[:, None]).T
            keep &= m; a = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 1.2)[..., None]*m[..., None]
            acc[ix] = old*a+new*(1-a); have[ix] = True
    return np.clip(acc, 0, 255).astype(np.uint8)

def rectify(k, quad, w, h):
    m = img2(k); w, h = int(w*1.7), int(h*1.7); H, W = m.shape[:2]
    q = np.float32([[x*W/100, y*H/100] for x, y in quad])
    M = cv2.getPerspectiveTransform(q, np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
    o = cv2.warpPerspective(m, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return cv2.bilateralFilter(o, 9, 38, 5) if k == 'yellow' else o   # calm the canvas weave, which this scan exaggerates
def save(name, im, q=86):
    if im.ndim == 3 and im.shape[2] == 4: cv2.imwrite(f'{OUT}/tex/{name}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 88])
    else: cv2.imwrite(f'{OUT}/tex/{name}.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, q])

# name: (painting, rect, scale)
TILES = dict(
  cobble=('cafe', (46, 83, 97, 99), 1), awning=('cafe', (29, 33, 52, 46), 1), cafewall=('cafe', (13.5, 32, 22, 49), 1),
  night=('cafe', (59, 38, 70, 50), 1), lilac=('cafe', (22, 1, 32, 12), 1), nightleaf=('cafe', (82, 12, 99, 33), 1),
  sand=('yellow', (44, 80, 88, 97), 1), ywall=('yellow', (40.5, 49.6, 53, 53.8), 1), roof=('yellow', (46, 26.8, 62, 29.2), 1),
  shade=('yellow', (14, 77, 36, 90), 1),
  stone=('church', (72, 60, 86, 66), 1), stone2=('church', (24, 60, 47, 64.5), 1), slate=('church', (27, 36.6, 33.6, 40), 1),
  redroof=('church', (72, 35, 84, 41), 1), grass=('church', (46, 71, 72, 86), 1), path=('church', (30, 82, 50, 99), 1),
  wheat=('crows', (66, 62, 92, 78), 1), track=('crows', (22, 84, 48, 97), 1), wgreen=('crows', (10, 62, 20, 84), 1),
  gold=('cypress', (12, 80, 66, 90), 1), bluehill=('starry', (56, 72, 97, 79), 1), meadow=('cypress', (75, 84, 98, 98), 1),
  soil=('olive', (28, 80, 72, 99), 1), soilblue=('olive', (52, 70, 72, 88), 1), sower=('sower', (36, 72, 70, 97), 1),
  beach=('boats', (4, 80, 24, 97), 1), sea=('boats', (62, 74, 95, 95), 1), seafar=('boats', (62, 53, 95, 63), 1),
  water=('rhone', (1, 60, 14, 78), 1), bank=('rhone', (22, 85, 68, 99), 1),
  village=('starry', (45, 92, 62, 99), 1), dark=('starry', (13, 60, 21, 97), 1),
  floor=('bedroom', (20, 68, 52, 97), 1), bluewall=('bedroom', (43.8, 1, 47.8, 21), 1), wood=('bedroom', (64, 42, 90, 68), 1),
  blanket=('bedroom', (56, 42, 61.5, 55), 1), linen=('bedroom', (61.5, 31.6, 67.5, 35), 1), rush=('bedroom', (4, 62, 14, 71), 1),
  redwall=('nightcafe', (58, 13, 73, 27), 1), greenceil=('nightcafe', (8, 0.6, 22, 4.6), 1), cafefloor=('nightcafe', (20.5, 53, 32, 70), 1),
  wainscot=('nightcafe', (80, 38, 99, 41.5), 1), felt=('nightcafe', (44, 45, 60, 55), 1), counter=('nightcafe', (34, 36, 49, 47), 1),
  bloomground=('peach', (3, 72, 40, 95), 1), irisleaf=('irises', (2, 48, 36, 68), 1), irissoil=('irises', (2, 86, 45, 98), 1),
  bark=('sower', (62, 50, 74, 75), 1), trunk=('olive', (22.5, 70, 27.5, 79), 1),
)
# seen from arm's length: twice the resolution
FINE = set('cobble awning cafewall sand path track wheat soil irissoil beach meadow bloomground floor bluewall wood blanket linen rush redwall greenceil cafefloor wainscot felt lilac stone stone2 ywall roof slate bark trunk bluehill'.split())
# painted skies: pano = the sky as it hangs on the canvas, tile = same brushwork for the zenith
SKIES = dict(
  starry=('starry', (24, 0.4, 99.6, 53)), rhone=('rhone', (0.5, 0.5, 99.5, 29)), crows=('crows', (0.8, 2, 99.3, 36)),
  church=('church', (1, 1, 49, 28)), cypress=('cypress', (1, 1, 77, 45)), olive=('olive', (1, 0.5, 99, 15)),
  beach=('boats', (62, 2, 96, 27)),
)
QUADS = dict(  # name: (painting, TL TR BR BL, w, h)
  yfront=('yellow', [(37.4, 41.3), (54.2, 41.3), (54.2, 69.4), (37.4, 68.6)], 640, 640),
  yside=('yellow', [(54.2, 41.0), (59.6, 42.6), (59.9, 65.2), (54.2, 69.4)], 384, 640),
  ygable=('yellow', [(37.4, 34.3), (54.2, 34.3), (54.2, 41.3), (37.4, 41.3)], 640, 230),
  pinkshop=('yellow', [(14.6, 39.6), (30.6, 39.6), (30.6, 67.2), (14.6, 63.2)], 640, 640),
  tallside=('yellow', [(65.2, 29.4), (73.6, 31.2), (73.2, 64), (65.2, 65.6)], 512, 1024),
  tallfront=('yellow', [(51, 30), (65, 28.8), (65, 41), (51, 38.6)], 768, 384),
  shutter=('cafe', [(13.8, 0.3), (22.2, 0.3), (22.2, 9.6), (13.8, 10.3)], 256, 384),
  cafedoor=('cafe', [(21.8, 43), (26, 46), (26, 66), (22.6, 68)], 192, 448),
  shopwin=('cafe', [(79, 47.5), (98.6, 47), (98.6, 59), (79, 58)], 640, 256),
  bluefront=('cafe', [(0, 26), (15.5, 33), (13.2, 87), (4.6, 89.5)], 256, 768),
  cwin1=('church', [(27.2, 45), (34.6, 45), (34.6, 60), (27.2, 60)], 256, 512),
  cwin2=('church', [(38.6, 43.6), (46.6, 43.6), (46.6, 59.4), (38.6, 59.4)], 256, 512),
  cwin3=('church', [(53, 43.6), (60, 43.6), (60, 58.6), (53, 58.6)], 256, 512),
  belfry=('church', [(52, 14), (69, 14), (71, 31), (51.4, 31)], 512, 512),
  bwin=('bedroom', [(28, 0), (43.2, 0), (42.2, 30.6), (27.6, 29.6)], 384, 512),
  bdoorL=('bedroom', [(0, 0), (8, 0), (8.6, 58), (0, 72)], 256, 640),
  bdoorR=('bedroom', [(96, 3), (100, 2), (100, 76), (96.2, 70)], 192, 640),
  footboard=('bedroom', [(63, 32), (94.5, 30), (95, 78), (63.5, 82)], 640, 560),
  bedside=('bedroom', [(51.5, 52), (62, 61), (64.5, 88), (51.5, 58)], 512, 192),
  headboard=('bedroom', [(50.8, 27.2), (72, 27.2), (72, 33.5), (50.8, 33.5)], 512, 160),
  pillow=('bedroom', [(53, 31), (69.5, 29.8), (68, 36), (53.4, 40)], 384, 224),
  pic1=('bedroom', [(18.8, 11.8), (25.6, 11.8), (25.8, 25.2), (18.9, 25.2)], 192, 288),
  pic2=('bedroom', [(48, 10.4), (60.4, 10.4), (60.2, 21.6), (48.2, 21.6)], 320, 224),
  pic3=('bedroom', [(67.4, 0.2), (76.2, 0.2), (78.8, 13), (69.8, 15.4)], 256, 320),
  pic4=('bedroom', [(80, 0), (90.8, 0), (91.2, 10.4), (82.4, 12.8)], 256, 288),
  pic5=('bedroom', [(71.2, 19.2), (79.2, 18), (80.4, 28.8), (73, 29.6)], 224, 256),
  pic6=('bedroom', [(78.2, 20), (90, 18), (91.4, 28.2), (79.6, 29.4)], 320, 224),
  mirror=('nightcafe', [(75, 11), (83.6, 12), (84.4, 35.6), (75.4, 35)], 224, 512),
  clock=('nightcafe', [(23.4, 0), (40.4, 0), (40.6, 17.4), (24, 17)], 384, 384),
  backdoor=('nightcafe', [(24.4, 20), (32.6, 20), (32.6, 46.6), (24.4, 46.6)], 256, 512),
  bottles=('nightcafe', [(32.8, 21.8), (48.4, 21.8), (48.4, 34.2), (32.8, 34.2)], 384, 288),
  starlight=('starry', [(28.5, 44), (41, 44), (41, 65), (28.5, 65)], 256, 256),
)

def matte(k, a, rect=None, H=640):
    m = img2(k); h, w = m.shape[:2]; a = cv2.resize(a, (w, h), interpolation=cv2.INTER_CUBIC); a = np.clip((a.astype(np.float32)/255-.35)/.4, 0, 1)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > .5).astype(np.uint8))
    big = 1+st[1:, 4].argmax(); keep = cv2.dilate((lab == big).astype(np.uint8), np.ones((5, 5))); a = a*keep
    ys, xs = np.where(a > .5); y0, y1, x0, x1 = ys.min(), ys.max()+1, xs.min(), xs.max()+1
    # bleed figure colour outwards so edges have no background fringe
    hard = (a > .9).astype(np.uint8); _, li = cv2.distanceTransformWithLabels(1-hard, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    yy, xx = np.where(hard); lut = np.zeros((li.max()+1, 3), np.uint8); lut[li[yy, xx]] = m[yy, xx]
    rgb = np.where(hard[..., None] > 0, m, lut[li]); o = np.dstack([rgb, (a*255).astype(np.uint8)])[y0:y1, x0:x1]
    s = min(1.4, H/o.shape[0]); return cv2.resize(o, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)

def flowmap(im, swirl):
    """Brushstroke direction from the structure tensor; sign from a guide field of vortices."""
    g = cv2.cvtColor(cv2.resize(im, (512, 256)), cv2.COLOR_BGR2GRAY).astype(np.float32)
    gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1); b = lambda a: cv2.GaussianBlur(a, (0, 0), 7)
    th = .5*np.arctan2(2*b(gx*gy), b(gx*gx)-b(gy*gy))+np.pi/2; vx, vy = np.cos(th), np.sin(th)
    Y, X = np.mgrid[0:256, 0:512].astype(np.float32); X /= 512; Y /= 256; rx, ry = np.full_like(X, .35), np.zeros_like(X)
    for (cx, cy, r, s) in swirl:
        dx, dy = (X-cx)*2, Y-cy; d = np.hypot(dx, dy)+1e-4; w = np.exp(-(d/r)**2)*3*s; rx += -dy/d*w; ry += dx/d*w
    sg = np.where(vx*rx+vy*ry < 0, -1, 1); vx, vy = vx*sg*.6+rx/np.hypot(rx, ry)*.4, vy*sg*.6+ry/np.hypot(rx, ry)*.4
    vx, vy = cv2.GaussianBlur(vx, (0, 0), 3), cv2.GaussianBlur(vy, (0, 0), 3)
    return np.dstack([np.zeros_like(vx), vy*.5+.5, vx*.5+.5])*255

SWIRL = dict(starry=[(.32, .5, .32, 1), (.58, .88, .2, 1), (.9, .16, .22, -1), (.62, .28, .1, 1), (.07, .97, .14, 1), (.11, .5, .07, -1)],
  crows=[(.58, .72, .3, 1), (.24, .8, .2, 1)], church=[(.4, .3, .3, 1)], cypress=[(.3, .3, .3, 1), (.75, .1, .3, -1), (.55, .5, .25, 1)],
  olive=[(.555, .4, .5, 1)], rhone=[], beach=[])

def job(a):
    kind, n = a
    if kind == 'tile':
        k, r, s = TILES[n]
        if n in FINE: save(n, quilt(crop(k, r, True), 1024, 128, 60, k=s), 80)
        else: save(n, quilt(crop(k, r), k=s))
    elif kind == 'sky':
        k, r = SKIES[n]; c = crop(k, r); big = crop(k, r, True)
        if n == 'beach': p = quilt(c, 1024, 128, 60, k=1.3)[:512]; p = cv2.resize(p, (1024, 512))
        else: p = cv2.resize(big, (2560, round(2560*c.shape[0]/c.shape[1])), interpolation=cv2.INTER_AREA)
        save('sky_'+n, p, 82); save('flow_'+n, flowmap(p, SWIRL[n]).astype(np.uint8), 90)
        z = c
        if n == 'starry': z = crop('starry', (1, 1, 12, 40))
        if n == 'olive': z = crop('olive', (2, 1, 46, 15))
        if n == 'rhone': z = crop('rhone', (1, 14, 32, 30))
        if n == 'crows': z = crop('crows', (1, 2, 20, 34))
        save('zen_'+n, quilt(z, 512, 64, 40))
    elif kind == 'quad': k, q, w, h = QUADS[n]; save(n, rectify(k, q, w, h), 88)
    elif kind == 'cut':
        if n in ('roulin', 'sowerman', 'reaper', 'tarascon', 'sunflowers', 'sunflowers2'):
            m = cv2.imread(f'{SRC}/mask_{P[n]}.png', 0)
            if n.startswith('sunflowers'):  # matte plus colour key against the flat background
                l = cv2.cvtColor(img(n), cv2.COLOR_BGR2LAB).astype(np.float32); H, W = m.shape
                bg = np.median(l[int(H*.02):int(H*.5), :int(W*.05)].reshape(-1, 3), 0)
                key = np.linalg.norm((l-bg)*[.6, 1, 1], axis=2); key = cv2.GaussianBlur(np.clip((key-14)/16, 0, 1), (0, 0), 2)
                key[int(H*.785):] = 0; key[int(H*.62):int(H*.785), :int(W*.12)] = 0; m = np.maximum(m, (key*255).astype(np.uint8))
            save('cut_'+n, matte(n, m, H=1200 if n == 'roulin' else 1000))
        elif n == 'heads':
            m = img('sunflowers2'); o = np.zeros((256, 512, 4), np.uint8)
            for i, (cx, cy, r) in enumerate([(69.5, 11.5, 12.5), (81.5, 34.5, 12)]):
                H, W = m.shape[:2]; R = int(r*W/100); x, y = int(cx*W/100), int(cy*H/100)
                c = cv2.copyMakeBorder(m, R, R, R, R, cv2.BORDER_REPLICATE)[y:y+2*R, x:x+2*R]
                hsv = cv2.cvtColor(c, cv2.COLOR_BGR2HSV); a = ((hsv[..., 0] < 32) | (hsv[..., 2] < 90)).astype(np.float32)
                Y, X = np.mgrid[-1:1:2*R*1j, -1:1:2*R*1j]; ang = np.arctan2(Y, X); a *= np.hypot(X, Y) < .9+.1*np.sin(ang*13)
                a = cv2.GaussianBlur(cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((5, 5))), (0, 0), 1)
                o[:, i*256:i*256+256] = cv2.resize(np.dstack([c, (a*255).astype(np.uint8)]), (256, 256), interpolation=cv2.INTER_AREA)
            save('heads', o)
        elif n == 'iris':
            o = np.zeros((256, 1024, 4), np.uint8)
            for i, r in enumerate([(19.5, 32, 31, 47), (65, 0.5, 76.5, 13.5), (46, 22, 57, 40), (11, 19, 21, 36)]):
                c = cv2.resize(crop('irises', r), (256, 256), interpolation=cv2.INTER_AREA); hsv = cv2.cvtColor(c, cv2.COLOR_BGR2HSV)
                if i < 3: a = ((hsv[..., 0] > 108) & (hsv[..., 0] < 160) & (hsv[..., 1] > 50)) | (cv2.cvtColor(c, cv2.COLOR_BGR2GRAY) < 38)
                else: a = (hsv[..., 1] < 95) & (hsv[..., 2] > 120)
                a = cv2.morphologyEx(a.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((15, 15))); a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((13, 13)))
                k, lab, st, _ = cv2.connectedComponentsWithStats(a); a = (lab == 1+st[1:, 4].argmax()).astype(np.float32)
                a[:4] = a[-4:] = 0; a[:, :4] = a[:, -4:] = 0
                o[:, i*256:i*256+256] = np.dstack([c, (cv2.GaussianBlur(a, (0, 0), 1.2)*255).astype(np.uint8)])
            save('iris', o)
        elif n == 'lamp':
            c = cv2.resize(crop('nightcafe', (46.5, 6.5, 65.5, 30)), (256, 256)); Y, X = np.mgrid[-1:1:256j, -1:1:256j]
            a = np.clip((1-np.hypot(X, Y))*2.2, 0, 1); hsv = cv2.cvtColor(c, cv2.COLOR_BGR2HSV)
            y = cv2.GaussianBlur(((hsv[..., 0] > 13) & (hsv[..., 0] < 45)).astype(np.float32), (0, 0), 1.5); a *= np.maximum(y, np.hypot(X, Y) < .3)
            save('lamp', np.dstack([c, (a*255).astype(np.uint8)]))
        elif n == 'plain':  # neutral brushwork, to be tinted
            g = cv2.cvtColor(quilt(crop('yellow', (56, 3, 94, 22))), cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32)
            g = (g-cv2.GaussianBlur(g, (0, 0), 40)); g = np.clip(214+g*2.0, 60, 255); save('plain', g.astype(np.uint8)[..., None].repeat(3, 2))
        elif n == 'stroke': save('stroke', strokes())
        elif n == 'blades': save('blades', blades())

def strokes():
    """Four loaded-brush marks: alpha = paint, rgb = bristle relief (tinted at runtime)."""
    r = np.random.default_rng(4); o = np.zeros((256, 512, 4), np.uint8); W, H = 256, 128
    for i in range(4):
        Y, X = np.mgrid[-1:1:H*1j, -1:1:W*1j]; br = cv2.GaussianBlur(r.normal(size=(H, W)).astype(np.float32), (0, 0), sigmaX=30, sigmaY=1.3); br /= br.std()
        lo = cv2.GaussianBlur(r.normal(size=(1, W)).astype(np.float32), (0, 0), 24); lo = lo/lo.std()*.08
        wid = np.clip(1-np.abs(X)**3.2, 0, 1)**.5*.72; e = wid-np.abs(Y-lo-.12*(X**2-.4)*(1 if i % 2 else -1))+br*.05-np.clip(X-.35, 0, 1)*np.abs(br)*.28
        a = np.clip(e*14, 0, 1); a[:, :3] = a[:, -3:] = 0; a[:3] = a[-3:] = 0
        rim = np.exp(-((e-.1)/.09)**2); g = np.clip(200+br*17+rim*np.where(Y < 0, 42, -62), 70, 255)
        y, x = i//2*H, i % 2*W; o[y:y+H, x:x+W, :3] = g[..., None]; o[y:y+H, x:x+W, 3] = a*255
    return o
def blades():
    """Clumps painted stroke by stroke with colours lifted from the paintings: wheat, grass, iris leaves, reeds."""
    r = np.random.default_rng(7); S = 3; o = np.zeros((256, 1024, 4), np.uint8)
    for i, (k, rc, n, w, lean) in enumerate([('crows', (66, 56, 95, 78), 70, 5, 40), ('cypress', (75, 84, 98, 98), 60, 6, 60), ('irises', (4, 48, 38, 66), 26, 15, 70), ('cypress', (12, 78, 66, 90), 70, 5, 35)]):
        px = cv2.GaussianBlur(crop(k, rc), (0, 0), 2).reshape(-1, 3); c = np.zeros((256*S, 256*S, 4), np.uint8)
        for j in range(n):
            x0 = r.uniform(70, 186); top = r.uniform(10, 130) if i != 2 else r.uniform(8, 110); dx = r.normal(0, lean)*(1-top/256)+(x0-128)*.5
            t = np.linspace(0, 1, 14); xs = x0+dx*t**1.8; ys = 254-(254-top)*t; col = px[r.integers(len(px))].astype(int); sh = .62+.38*j/n
            xs = np.clip(xs, 8, 248)
            for pas, (ww, cc) in enumerate([(w+3, (col*.35)), (w, np.clip(col*sh*1.08, 0, 255))]):
                for a in range(13):
                    th = max(1, int(ww*S*(1-t[a]**2*.8))); cv2.line(c, (int(xs[a]*S), int(ys[a]*S)), (int(xs[a+1]*S), int(ys[a+1]*S)), (*map(int, cc), 255), th, cv2.LINE_AA)
            if i in (0, 3):  # ears of wheat
                for e in range(6):
                    x, y = xs[-1]+r.normal(0, 3), ys[-1]+e*7; col2 = np.clip(col*1.25+20, 0, 255); s = 1 if e % 2 else -1
                    cv2.line(c, (int(x*S), int(y*S)), (int((x+s*7)*S), int((y-9)*S)), (*map(int, col2), 255), 4*S, cv2.LINE_AA)
        d = cv2.resize(c, (256, 256), interpolation=cv2.INTER_AREA).astype(np.float32); al = d[..., 3:]/255; d[..., :3] = np.where(al > .02, d[..., :3]/np.maximum(al, .02), px.mean(0)*.7)
        o[:, i*256:i*256+256] = np.clip(d, 0, 255)
    return o

PAL = dict(cypress=('cypress', (83, 12, 89, 60)), starcypress=('starry', (14, 45, 21, 95)), olive=('olive', (4, 32, 44, 55)), peach=('peach', (15, 18, 85, 50)),
  blossom=('peach', (60, 12, 70, 50)), nightleaf=('cafe', (84, 14, 99, 34)), startree=('starry', (78, 82, 98, 92)), bush=('cypress', (12, 62, 36, 78)),
  yellowtree=('yellow', (2, 26, 13, 40)), wheat=('crows', (55, 40, 98, 78)), trunk=('olive', (22, 60, 28, 80)), reflect=('rhone', (45, 52, 47, 68)))
def palettes():
    r = np.random.default_rng(3); o = {}
    for n, (k, rc) in PAL.items():
        px = cv2.GaussianBlur(crop(k, rc), (0, 0), 1.6).reshape(-1, 3)
        if n == 'reflect': px = px[(px[:, 2] > 150)]
        o[n] = ['#%02x%02x%02x' % (int(c[2]), int(c[1]), int(c[0])) for c in px[r.integers(len(px), size=64)]]
    json.dump(o, open(f'{OUT}/palettes.json', 'w'), indent=0)

if __name__ == '__main__':
    J = [('tile', n) for n in TILES]+[('sky', n) for n in SKIES]+[('quad', n) for n in QUADS]+[('cut', n) for n in ('roulin', 'sowerman', 'reaper', 'tarascon', 'sunflowers', 'sunflowers2', 'heads', 'iris', 'lamp', 'plain', 'stroke', 'blades')]
    if ONLY: J = [j for j in J if j[1] in ONLY]
    else:
        palettes()
        for k in P:
            m = img(k); s = 1280/max(m.shape[:2]); cv2.imwrite(f'{OUT}/paintings/{k}.jpg', cv2.resize(m, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 85])
            if k in ('sower', 'sunflowers2', 'roulin', 'sowerman', 'reaper'): continue   # no place of their own
            s = min(1, 2200/max(m.shape[:2])); cv2.imwrite(f'{OUT}/large/{k}.jpg', cv2.resize(m, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 84])   # shown in the painting dialog
    cv2.setNumThreads(1)
    with ProcessPoolExecutor(4) as e: list(e.map(job, J))
