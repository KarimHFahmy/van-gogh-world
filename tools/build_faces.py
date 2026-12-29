"""Unwraps faces from Van Gogh's portraits onto the head sculpted in src/people.js.

usage: python tools/build_faces.py SRC_DIR
SRC_DIR holds full/<id>.jpg and yunet.onnx (opencv/face_detection_yunet on Hugging Face, MIT).
Eyes, nose and mouth corners give the pose of the sitter's head; every point of the 3D head is
then looked up in the painting, and the side turned away borrows from the side we can see.
"""
import sys, os, cv2, numpy as np
from build_textures import quilt
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tex'); TW, TH, COLS = 320, 400, 6
FACES = '014626 003892 014525 014811 001621 005067 002216 014434 012835 003329 014760 014508 005568 014490 009817 012391 014653 010454 005152 014737 002700 000345 009001'.split()   # then Roulin, Vincent himself, three peasants

def head(th, y):  # keep in step with skull() in src/people.js
    t = np.clip((y-1.635)/.125, -1, 1); p = np.sqrt(np.maximum(0, 1-np.abs(t)**2.4)); w = p*np.where(t < 0, 1-.16*t*t, 1)
    x = .076*w*np.sin(th); z = .012+.092*p*np.cos(th)
    n = np.exp(-(x/.012)**2)*np.where(y > 1.607, np.exp(-((y-1.607)/.030)**2), np.exp(-((y-1.607)/.009)**2))*(np.cos(th) > 0)
    return x, z+.022*n-.007*np.exp(-((np.abs(x)-.031)/.013)**2-((y-1.645)/.010)**2)

def face(i):
    m = cv2.imread(f'{SRC}/full/{i}.jpg'); H, W = m.shape[:2]; s = 720/max(H, W); q = cv2.resize(m, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    d = cv2.FaceDetectorYN.create(f'{SRC}/yunet.onnx', '', q.shape[1::-1], .5); r = d.detect(q)[1]; r = max(r, key=lambda r: r[2]*r[14])
    P = r[4:14].reshape(5, 2)/s                                          # eyes, nose, mouth corners
    X = np.array([-.031, .031, 0, -.023, .023]); Y = np.array([1.645, 1.645, 1.607, 1.572, 1.572]); Z = head(np.arcsin(X/.072), Y)[1]
    A = np.c_[np.ones(5), X, Y-1.6, Z-.09]; reg = np.diag([0, 0, 0, 1e-5]); M = np.linalg.solve(A.T@A+reg, A.T@P)
    v, u = np.mgrid[0:TH, 0:TW].astype(np.float32); th = (u/(TW-1)-.5)*2.7; y = 1.5+(1-v/(TH-1))*.26; x, z = head(th, y)
    uv = np.stack([np.ones_like(x), x, y-1.6, z-.09], -1)@M; k = max(1., np.linalg.norm(M[1])*.2/TW)
    src = cv2.GaussianBlur(m, (0, 0), .45*k) if k > 1.2 else m
    g = cv2.remap(src, uv[..., 0].astype(np.float32), uv[..., 1].astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    turn = np.arctan2(M[3, 0], M[1, 0]); see = np.clip((np.cos(th+turn)-.3)/.35, .001, 1)[..., None]; g = (g*see**2+g[:, ::-1]*see[:, ::-1]**2*.25)/(see**2+see[:, ::-1]**2*.25)
    ck = (np.abs(np.abs(th)-.62) < .2) & (np.abs(y-1.612) < .014); skin = np.median(g[ck], 0)
    e = np.clip((1.3-.3*np.clip((1.585-y)/.06, 0, 1)-np.abs(th))/.32, 0, 1)*np.clip((y-1.502)/.012, 0, 1)*np.clip((1.735-y)/.02, 0, 1); e = (e*e*(3-2*e))[..., None]
    grain = (g.mean(2)-cv2.GaussianBlur(g.mean(2), (0, 0), 6))[..., None]; print(i, 'turn %.2f' % turn, 'skin', skin[::-1].astype(int))
    o = g*e+(skin*.93+np.roll(grain, 90, 1)*.6)*(1-e); l = o.mean(); o = np.clip(o*np.clip(138/l, .9, 1.4), 0, 255); return np.clip(o*.86+o.mean(2, keepdims=True)*.14, 0, 255).astype(np.uint8)

if __name__ == '__main__':
    F = [face(i) for i in FACES]; F += [F[0]*0+128]*(-len(F) % COLS); cv2.imwrite(f'{OUT}/faces.jpg', np.vstack([np.hstack(F[i:i+COLS]) for i in range(0, len(F), COLS)]), [cv2.IMWRITE_JPEG_QUALITY, 88])
    m = cv2.imread(f'{SRC}/full/001621.jpg'); h, w = m.shape[:2]; c = m[int(h*.8):int(h*.98), int(w*.05):int(w*.36)]   # Dr Rey's coat, without its blue
    g = cv2.cvtColor(quilt(c), cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32); g -= cv2.GaussianBlur(g, (0, 0), 50); g /= g.std()+1; g = 205+np.where(g > 0, 22*np.tanh(g*.7), g*20); g = np.clip(g, 90, 255)
    cv2.imwrite(f'{OUT}/cloth.jpg', g.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 82])
