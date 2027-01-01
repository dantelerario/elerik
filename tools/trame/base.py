"""Mattoni per dipingere trame che si ripetono senza giunture: rumore spettrale, celle, corsi di pietre, rilievo."""
import numpy as np, cv2
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
N = 1024
Y, X = np.mgrid[0:N, 0:N].astype(np.float32)
_f = np.fft.fftfreq(N) * N; FY, FX = np.meshgrid(_f, _f, indexing='ij')

def rng(s): return np.random.default_rng(s)
def nz(a): a = a - a.mean(); return (a / (a.std() + 1e-9)).astype(np.float32)
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t
def clip(a, lo=0., hi=1.): return np.clip(a, lo, hi)
def norm01(a): return (a - a.min()) / (a.max() - a.min() + 1e-9)

def rumore(seme, beta=1.6, lo=1, hi=512, ax=1., ay=1.):
    """rumore a media 0 e scarto 1. lo, hi: cicli per piastrella; ax, ay: quanto si stira lungo x o y"""
    f = np.hypot(FX * ax, FY * ay); amp = np.where((f >= lo) & (f <= hi), np.maximum(f, 1e-6) ** -beta, 0.)
    return nz(np.fft.ifft2(np.fft.fft2(rng(seme).standard_normal((N, N))) * amp).real)
def creste(seme, beta=1.6, lo=1, hi=512, **k): return 1 - np.abs(rumore(seme, beta, lo, hi, **k))
def sfuma(a, s): return gaussian_filter(a.astype(np.float32), s, mode='wrap')
def sposta(a, dx, dy, ordine=1): return map_coordinates(a, [(Y + dy) % N, (X + dx) % N], order=ordine, mode='wrap').astype(np.float32)

def celle(n, seme, jit=.9, sx=1., sy=1., wx=0, wy=0, k=5, punti=None):
    """celle di Voronoi. Dà distanza dal bordo in punti, numero della cella, vettore dal centro. sx, sy: stiramento (metrica)"""
    r = rng(seme)
    if punti is None:
        nx, ny = max(1, round(n * sx)), max(1, round(n * sy)); gx, gy = np.meshgrid(np.arange(nx), np.arange(ny)); off = (gy % 2) * .5
        punti = np.stack([(gx + .5 + off + (r.random(gx.shape) - .5) * jit) / nx % 1, (gy + .5 + (r.random(gx.shape) - .5) * jit) / ny % 1], -1).reshape(-1, 2) * N
    box = np.array([N * sx, N * sy]); P = np.minimum(punti * [sx, sy], box * (1 - 1e-9)); T = cKDTree(P, boxsize=box)
    q = np.stack([((X + wx) % N) * sx, ((Y + wy) % N) * sy], -1).reshape(-1, 2).astype(np.float64); q = np.minimum(q, box * (1 - 1e-9)); _, I = T.query(q, k=k)
    def d(i): v = P[I[:, i]] - q; return v - box * np.round(v / box)
    a = d(0); e = np.full(len(q), 1e9)
    for i in range(1, k): b = d(i); m = (a + b) * .5; u = b - a; e = np.minimum(e, (m * u).sum(1) / (np.linalg.norm(u, axis=1) + 1e-9))
    return e.reshape(N, N).astype(np.float32), I[:, 0].reshape(N, N), -a.reshape(N, N, 2).astype(np.float32), len(punti)

def corsi(alt, largo, seme, wx=0, wy=0, tondo=6, sfalsa=None):
    """corsi di pietre: alt = altezze dei corsi (somma N), largo = (min, max) dei blocchi. Dà distanza dal bordo, numero, posto nel blocco (-1..1), misure"""
    r = rng(seme); x, y = (X + wx) % N, (Y + wy) % N; b = np.concatenate([[0], np.cumsum(alt)]); b = b * N / b[-1]; c = np.clip(np.searchsorted(b, y, 'right') - 1, 0, len(alt) - 1)
    D = np.zeros((N, N), np.float32); I = np.zeros((N, N), int); L = np.zeros((N, N, 2), np.float32); M = np.zeros((N, N, 2), np.float32); n = 0
    for i in range(len(alt)):
        h = b[i + 1] - b[i]; w = []; f = 1 if callable(largo) else 1; lo, hi = largo(h) if callable(largo) else largo
        while sum(w) < N - lo * .6: w.append(r.uniform(lo, hi))
        w = np.array(w) * N / sum(w); o = r.random() * N if sfalsa is None else sfalsa * (i % 2); bx = np.concatenate([[0], np.cumsum(w)]); m = c == i; xx = (x[m] - o) % N; j = np.clip(np.searchsorted(bx, xx, 'right') - 1, 0, len(w) - 1)
        cx = (bx[j] + bx[j + 1]) / 2; lx, ly, hx, hy = xx - cx, y[m] - (b[i] + b[i + 1]) / 2, w[j] / 2, h / 2; t = np.minimum(tondo, np.minimum(hx, hy) * .9); qx, qy = np.abs(lx) - hx + t, np.abs(ly) - hy + t
        D[m] = -(np.minimum(np.maximum(qx, qy), 0) + np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - t); I[m] = n + j; L[m] = np.stack([lx / hx, ly / hy], -1); M[m] = np.stack([hx, np.full(hx.shape, hy)], -1); n += len(w)
    return D, I, L, M, n
def altezze(n, seme, var=.35): a = rng(seme).uniform(1 - var, 1 + var, n); return a / a.sum() * N
def per(ids, n, seme, lo=0., hi=1.): return rng(seme).uniform(lo, hi, n)[ids].astype(np.float32)
def pernorm(ids, n, seme): return rng(seme).standard_normal(n)[ids].astype(np.float32)

def crepe(seme, n=5, forza=1., passi=420, rami=.02, largo=1.2):
    """linee sottili che camminano a caso e si diramano"""
    r = rng(seme); m = np.zeros((N * 2, N * 2), np.float32); K = [(r.random() * N, r.random() * N, r.random() * 6.28, passi, largo) for _ in range(n)]
    while K:
        x, y, a, p, w = K.pop()
        for i in range(int(p)):
            a += r.normal(0, .22); nx, ny = x + np.cos(a) * 2.2, y + np.sin(a) * 2.2; ww = w * (1 - i / p) ** .6
            cv2.line(m, (int(x % N * 2), int(y % N * 2)), (int((x % N + np.cos(a) * 2.2) * 2), int((y % N + np.sin(a) * 2.2) * 2)), 1., max(1, int(round(ww * 2))), cv2.LINE_AA); x, y = nx, ny
            if r.random() < rami and w > .5: K.append((x, y, a + r.choice([-1, 1]) * r.uniform(.5, 1.2), p * .5 * (1 - i / p), w * .7))
    return clip(cv2.resize(m, (N, N), interpolation=cv2.INTER_AREA) * forza)

def normale(h, forza):
    """h in unità libere; forza: pendenza"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5; nx, ny = -gx * forza, -gy * forza; k = 1 / np.sqrt(nx * nx + ny * ny + 1); return nx * k, ny * k, k
def ombra(h, forza=1., raggi=((2, 1.), (6, .9), (18, .7), (46, .45))):
    """occlusione: chi sta più in basso di ciò che ha attorno riceve meno luce"""
    o = np.zeros_like(h)
    for s, w in raggi: o += np.maximum(sfuma(h, s) - h, 0) * w
    return np.exp(-o * forza).astype(np.float32)
