"""Last build step: turns the working images into what the site downloads.
  assets/tex/*.jpg|png  ->  assets/tex/*.webp (computers) + assets/tex/m/*.webp (phones, half size)
  assets/paintings/*.jpg -> assets/easel/*.webp + assets/easel/m/*.webp (the canvases on the easels, and thumbnails)
  src/texinfo.js            size and average colour of each, shown until the real thing arrives
Run after build_textures.py or build_faces.py: python3 tools/pack.py"""
import glob, json, os
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
KEEP = {'faces': .67, 'heads': 1, 'lamp': 1, 'stroke': 1, 'cloth': 1}       # phone scale where half would show

def save(m, path, q):
    os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'wb').write(cv2.imencode('.webp', m, [cv2.IMWRITE_WEBP_QUALITY, q])[1].tobytes())
def fit(m, k): return m if k >= 1 else cv2.resize(m, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
def one(job):
    kind, f = job; n = os.path.splitext(os.path.basename(f))[0]; m = cv2.imread(f, cv2.IMREAD_UNCHANGED); m = cv2.cvtColor(m, cv2.COLOR_GRAY2BGR) if m.ndim == 2 else m
    if kind == 'easel': m = fit(m, 1000/max(m.shape[:2]))
    if not f.endswith('.webp'): save(m, f'assets/{kind}/{n}.webp', 92 if n.startswith('flow') else 80)
    h, w = m.shape[:2]; k = KEEP.get(n, 1 if max(h, w) <= 512 and n.startswith('flow') else .5)
    if not f.endswith('.webp') or not os.path.exists(f'assets/{kind}/m/{n}.webp'): save(fit(m, k), f'assets/{kind}/m/{n}.webp', 92 if n.startswith('flow') else 80)   # packed already: leave it
    c = m[..., :3].reshape(-1, 3).mean(0)[::-1].round().astype(int).tolist() + [0 if m.ndim > 2 and m.shape[2] == 4 else 255]
    return kind, n, [w, h, *c]
if __name__ == '__main__':
    src = {os.path.splitext(os.path.basename(f))[0]: f for f in sorted(glob.glob('assets/tex/*.webp')) + sorted(glob.glob('assets/tex/*.png')) + sorted(glob.glob('assets/tex/*.jpg'))}
    jobs = [('tex', f) for f in src.values()] + [('easel', f) for f in sorted(glob.glob('assets/paintings/*.jpg'))]
    with ProcessPoolExecutor() as ex: out = list(ex.map(one, jobs))
    for f in src.values():
        if not f.endswith('.webp'): os.remove(f)
    info = {'tex': {}, 'easel': {}}
    for kind, n, v in out: info[kind][n] = v
    open('src/texinfo.js', 'w').write('// made by tools/pack.py: [width, height, average r, g, b, a]\nexport default ' + json.dumps(info, separators=(',', ':')) + ';\n')
