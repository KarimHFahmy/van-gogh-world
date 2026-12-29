"""Cuts, cleans and levels the recordings in assets/sound.
usage: python tools/build_sounds.py SRC_DIR      (SRC_DIR holds raw/<id>.wav and dev.json, eval.json)
All are CC0 recordings from Freesound, taken from the FSD50K dataset (huggingface.co/datasets/Fhrozen/FSD50k).
Loops are joined end to end in the browser; the others are cut into single calls, listed in src/soundinfo.js."""
import json, os, subprocess, sys, numpy as np
from scipy.signal import butter, sosfiltfilt
SRC = sys.argv[1]; OUT = 'assets/sound'; SR = 44100
#        ids, high-pass Hz, seconds to use
LOOPS = {'bar': ('347537', 120, None), 'crickets': ('202749', 2200, None), 'cicadas': ('20062', 1400, (.6, 21)), 'waves': ('333923', 60, None), 'lapping': ('364694', 110, None),
         'bees': ('273214', 170, None), 'garden': ('207120', 900, (.3, 16.2)), 'leaves': ('347557', 300, None), 'clock': ('323626', 200, None)}
#        ids, high-pass, silence that separates calls, longest call, fade out, how far below its peak a call ends (dB)
CALLS = {'owl': ('415153 398734', 180, 1.6, 7, .3, 30), 'crow': ('389609 138344', 400, .42, 4, .1, 26), 'gull': ('174896 331685', 500, .5, 4, .15, 22), 'bell': ('219050', 90, 9, 9.5, 1.5, 40), 'farbell': ('321628', 90, 9, 7, 2.5, 45),
         'glass': ('119839 136469 119133 118199', 500, .25, 1.6, .25, 34), 'blackbird': ('394780', 900, .7, 4, .1, 26), 'finch': ('426237', 1200, .6, 3, .1, 28), 'horse': ('182504', 120, 9, 17, 4, 60), 'train': ('199828', 90, 9, 16, 6, 60),
         'stone': ('422756 422762', 90, .06, .35, .12, 26), 'wood': ('119132', 60, .12, .4, .08, 20), 'path': ('267499', 200, .1, .45, .1, 15), 'grass': ('362249', 250, .08, .4, .1, 12), 'sand': ('429802', 150, .12, .5, .12, 15)}
def load(i, hp):
    p = f'{SRC}/raw/{i}.wav'
    if not os.path.exists(p): return None
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(np.float64)
    return sosfiltfilt(butter(4, hp, 'high', fs=SR, output='sos'), a) if len(a) > 1000 else None
def soft(a, top=.9): return np.where(np.abs(a) > top*.7, np.sign(a)*(top*.7+top*.3*np.tanh((np.abs(a)-top*.7)/(top*.3))), a)
def save(n, a):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', f'{OUT}/{n}.mp3'], input=a.astype(np.float32).tobytes(), check=True)
def calls(a, gap, most, fade, floor):
    h = SR//100; e = np.sqrt((a[:len(a)//h*h].reshape(-1, h)**2).mean(1))+1e-9; db = 20*np.log10(e); on = db > max(np.percentile(db, 99.5)-floor, np.percentile(db, 15)+5); R = []; s = None; last = 0
    for i, v in enumerate(on):
        if v:
            if s is None: s = i
            elif i-last > gap*100 or (i-s) > most*100: R.append((s, last)); s = i
            last = i
    if s is not None: R.append((s, last))
    out = []
    for s, t in R:
        c = a[max(0, s*h-SR//100):min(len(a), t*h+int(fade*SR))][:int(most*SR)].copy()
        if len(c) < .05*SR: continue
        f = min(len(c)-1, int(fade*SR)); c[-f:] *= np.linspace(1, 0, f)**1.5; k = SR//200; c[:k] *= np.linspace(0, 1, k); out.append(c)
    return [max(out, key=len)] if gap == 9 else out          # 9: one long take
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); info = {}; used = []
    for n, (i, hp, cut) in LOOPS.items():
        a = load(i, hp); a = a[int(cut[0]*SR):int(cut[1]*SR)] if cut else a; used.append((n, i)); a = soft(a*10**(-23/20)/a.std()); L = len(a)/SR; extra = []
        if n == 'clock':   # a whole number of ticks
            h = SR//200; e = np.sqrt((a[:len(a)//h*h].reshape(-1, h)**2).mean(1)); e -= e.mean(); ac = np.correlate(e, e, 'full')[len(e)-1:]; lo = 1500; extra = [round((lo+int(ac[lo:len(e)-200].argmax()))/200, 3)]
        save(n, a); info[n] = [round(L, 2), *extra]
    for n, (ids, *q) in CALLS.items():
        P, cuts, t = [np.zeros(int(.1*SR))], [], .1
        for i in ids.split():
            a = load(i, q[0])
            if a is None: print(n, i, 'missing'); continue
            used.append((n, i))
            for c in calls(a, *q[1:])[:9]:
                loud = np.sort(np.abs(c))[-max(1, len(c)//50):].mean(); c = soft(c*.5/loud); P += [c, np.zeros(int(.12*SR))]; cuts.append([round(t, 3), round(len(c)/SR, 3)]); t += len(c)/SR+.12
        save(n, np.concatenate(P)); info[n] = cuts; print(n, len(cuts), 'calls', [c[1] for c in cuts])
    open('src/soundinfo.js', 'w').write('// made by tools/build_sounds.py: loops [seconds, loop length], calls [[start, length], ...]\nexport default '+json.dumps(info, separators=(',', ':'))+';\n')
    M = {**json.load(open(f'{SRC}/dev.json')), **json.load(open(f'{SRC}/eval.json'))}; assert all('zero' in M[i]['license'] for _, i in used)
    open(f'{OUT}/SOURCES.md', 'w').write('# Recordings\n\nAll public domain (CC0), from Freesound via the FSD50K dataset. Thank you to the people who made them.\n\n'+'\n'.join(f'- {n}: "{M[i]["title"]}" by {M[i]["uploader"]}, https://freesound.org/s/{i}/' for n, i in used)+'\n')
