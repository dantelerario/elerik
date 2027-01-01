"""python3 fai.py            tutte le trame in tex/ (griglia di 1024, sei per riga)
   python3 fai.py prova a b  anteprima illuminata delle materie nominate in /tmp/f/trame.jpg"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from materie import *; from base import *; from concurrent.futures import ProcessPoolExecutor; import cv2
COL = 6
def uno(i): f = STRATI[i]; m = f(); c = clip(m['c'] * .5); nx, ny, _ = normale(m['h'], m['k'] * 2.2); return np.dstack([c, m['h']]).astype(np.float32), np.dstack([nx * .5 + .5, ny * .5 + .5, m['r'], m['a']]).astype(np.float32)
B = lambda a: (clip(a) * 255 + .5).astype(np.uint8)
def luce(c, n, tinta=(.62, .6, .57)): # anteprima: luce calda radente da sinistra in alto, un poco di lucido
    nx, ny = n[..., 0] * 2 - 1, n[..., 1] * 2 - 1; nz_ = np.sqrt(clip(1 - nx * nx - ny * ny)); L = np.array([-.55, .6, .58]); L /= np.linalg.norm(L); d = clip(nx * L[0] + ny * L[1] + nz_ * L[2]); H = L + [0, 0, 1]; H /= np.linalg.norm(H); g = 2 / np.maximum(n[..., 2], .15) ** 4; s = clip(nx * H[0] + ny * H[1] + nz_ * H[2]) ** g * (g + 2) / 60 * .12; o = ((c[..., :3] * 2 * tinta) ** 2.2 * (d * 2.1 + .32 * n[..., 3])[..., None] + s[..., None]); return np.flipud(clip(o) ** (1 / 2.2))
if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'prova':
        nomi = a[1:]; ids = [k for k, f in enumerate(STRATI) if not nomi or f.__name__ in nomi]
        with ProcessPoolExecutor(2) as p: R = list(p.map(uno, ids))
        k = min(4, len(R)); q = 512 if len(R) > 6 else 700; T = [np.ascontiguousarray(B(cv2.resize(luce(*r).astype(np.float32), (q, q), interpolation=cv2.INTER_AREA))) for r in R]; [cv2.putText(t, STRATI[i].__name__, (8, 26), 0, .8, (255, 255, 0), 2) for t, i in zip(T, ids)]; T += [np.zeros((q, q, 3), np.uint8)] * (-len(T) % k); cv2.imwrite('/tmp/f/trame.jpg', np.vstack([np.hstack(T[j:j + k]) for j in range(0, len(T), k)])[..., ::-1], [1, 88])
    else:
        from PIL import Image; n = len(STRATI); r = -(-n // COL); A, Q, S = (np.zeros((r * N, COL * N, 3), np.uint8) for _ in range(3)); t = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tex')
        with ProcessPoolExecutor(2) as p:
            for i, (c, m) in enumerate(p.map(uno, range(n))): s = np.s_[i // COL * N:(i // COL + 1) * N, i % COL * N:(i % COL + 1) * N]; A[s] = B(c[..., :3]); Q[s] = B(np.dstack([m[..., 0], m[..., 1], np.full((N, N), .5)])); S[s] = B(np.dstack([c[..., 3], m[..., 2], m[..., 3]]))
        for k, d, q in (('colore', A, 82), ('rilievo', Q, 62), ('materia', S, 78)): Image.fromarray(d).save(f'{t}/{k}.webp', quality=q, method=6); print(k, os.path.getsize(f'{t}/{k}.webp') // 1024, 'KB')
