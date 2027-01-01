"""python3 fai.py            tutte le trame in tex/ (piastrelle di 1024, sei per riga) e le grane (512, cinque per riga)
   python3 fai.py prova a b  anteprima illuminata delle materie nominate in /tmp/f/trame.jpg
   python3 fai.py grane      solo le grane, con anteprima in /tmp/f/grane.jpg. Prima, una volta sola: python3 fonti.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from materie import *; from base import *; from concurrent.futures import ProcessPoolExecutor; import cv2
COL = 6
# il gioco legge k = 2c e moltiplica la tinta per .35k² + .65k: qui si fa il conto al contrario, così la luce della pietra è quella misurata
def verso(L): return (-.65 + np.sqrt(.4225 + 1.4 * np.maximum(L, 0))) / .7 * .5
def uno(i): m = STRATI[i](); return np.dstack([clip(verso(m['c'])), m['h']]).astype(np.float32), np.dstack([m['n'] * .5 + .5, m['r'], m['a']]).astype(np.float32)
B = lambda a: (clip(a) * 255 + .5).astype(np.uint8)
def luce(c, n, tinta=(.42, .39, .35)): # anteprima: luce calda radente da sinistra in alto, un poco di lucido
    k = c[..., :3] * 2; nx, ny = n[..., 0] * 2 - 1, n[..., 1] * 2 - 1; nz_ = np.sqrt(clip(1 - nx * nx - ny * ny)); L = np.array([-.55, .6, .58]); L /= np.linalg.norm(L); d = clip(nx * L[0] + ny * L[1] + nz_ * L[2]); H = L + [0, 0, 1]; H /= np.linalg.norm(H); g = 2 / np.maximum(n[..., 2], .15) ** 4; s = clip(nx * H[0] + ny * H[1] + nz_ * H[2]) ** g * (g + 2) / 60 * .12; o = np.array(tinta) * (k * k * .35 + k * .65) * (d * 1.5 + .3 * n[..., 3])[..., None] + s[..., None]; return np.flipud(clip(o) ** (1 / 2.2))
def foglio(T, k, f): T += [np.zeros_like(T[0])] * (-len(T) % k); os.makedirs('/tmp/f', exist_ok=True); cv2.imwrite(f, np.vstack([np.hstack(T[j:j + k]) for j in range(0, len(T), k)])[..., ::-1], [1, 88])
def grane(t):
    from PIL import Image; G = [B(f()) for _, f in GRANE]; q = 512; r = -(-len(G) // 5); A, Q = (np.zeros((r * q, 5 * q, 3), np.uint8) for _ in range(2))
    for i, g in enumerate(G): s = np.s_[i // 5 * q:(i // 5 + 1) * q, i % 5 * q:(i % 5 + 1) * q]; A[s] = g[..., :3]; Q[s] = np.repeat(g[..., 3:], 3, 2)
    for k, d, z in (('grana', A, 84), ('grana2', Q, 74)): Image.fromarray(d).save(f'{t}/{k}.webp', quality=z, method=6); print(k, os.path.getsize(f'{t}/{k}.webp') // 1024, 'KB')
    T = [];
    for (n, _), g in zip(GRANE, G): p = np.ascontiguousarray(g[..., :3]); cv2.putText(p, n, (8, 26), 0, .8, (255, 255, 0), 2); T.append(p)
    foglio(T, 5, '/tmp/f/grane.jpg')
if __name__ == '__main__':
    a = sys.argv[1:]; t = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tex')
    if a and a[0] == 'prova':
        nomi = a[1:]; ids = [k for k, f in enumerate(STRATI) if not nomi or f.__name__ in nomi]
        with ProcessPoolExecutor(2) as p: R = list(p.map(uno, ids))
        k = min(4, len(R)) if len(R) < 20 else 6; q = 420 if len(R) > 12 else 640; T = [np.ascontiguousarray(B(cv2.resize(luce(*r).astype(np.float32), (q, q), interpolation=cv2.INTER_AREA))) for r in R]; [cv2.putText(t_, STRATI[i].__name__, (8, 26), 0, .8, (255, 255, 0), 2) for t_, i in zip(T, ids)]; foglio(T, k, '/tmp/f/trame.jpg')
    elif a and a[0] == 'grane': grane(t)
    else:
        from PIL import Image; n = len(STRATI); r = -(-n // COL); A, Q, S = (np.zeros((r * N, COL * N, 3), np.uint8) for _ in range(3))
        with ProcessPoolExecutor(2) as p:
            for i, (c, m) in enumerate(p.map(uno, range(n))): s = np.s_[i // COL * N:(i // COL + 1) * N, i % COL * N:(i % COL + 1) * N]; A[s] = B(c[..., :3]); Q[s] = B(np.dstack([m[..., 0], m[..., 1], np.full((N, N), .5)])); S[s] = B(np.dstack([c[..., 3], m[..., 2], m[..., 3]]))
        for k, d, q in (('colore', A, 82), ('rilievo', Q, 78), ('materia', S, 78)): Image.fromarray(d).save(f'{t}/{k}.webp', quality=q, method=6); print(k, os.path.getsize(f'{t}/{k}.webp') // 1024, 'KB')
        grane(t)
