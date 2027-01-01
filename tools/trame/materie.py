"""Le materie di Elerik, una per strato. Ognuna dà: c colore (media 1), h altezza 0-1, k pendenza del rilievo, r ruvidità, a occlusione."""
from base import *

def tinta(m, *col, forza=None):
    """tinge un grigio con una o più tinte; m: (N,N); col: (maschera, (r,g,b))"""
    c = np.repeat(m[..., None], 3, -1)
    for t, rgb in col: c = c * (1 + (np.array(rgb, np.float32) - 1) * t[..., None])
    return c
def fuori(c, h, k, r, a=None, tieni=1.): c = c / (c.mean() + 1e-6) * tieni; return dict(c=c.astype(np.float32), h=clip(h), k=k, r=clip(np.zeros((N, N), np.float32) + r), a=ombra(h) if a is None else a)

# ---------- pelle, stoffe, cuoio, metalli ----------
def pelle():
    e, i, v, n = celle(150, 1, .95); h = .5 + .22 * sstep(0, 3, e) + .06 * rumore(2, 1.1, 40, 300) + .05 * rumore(3, 1.6, 3, 40)
    return fuori(tinta(1 + .035 * rumore(4, 1.4, 4, 200), (sstep(0, 2, rumore(5, 1.8, 3, 40)), (1.05, .97, .95))), h, 1.6, .5 + .06 * rumore(6, 1.3, 6, 200))
def panno():
    # saia: trama e ordito che si alternano in diagonale, con fili di spessore diverso
    p = 8; u, v = X / p, Y / p; iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - iu - .5, v - iv - .5; su = (iu + iv) % 4 < 2; r = rng(7); fx, fy = r.uniform(.82, 1.12, N // p), r.uniform(.82, 1.12, N // p)
    tw = np.sqrt(clip(1 - (2.05 * fu) ** 2)) * fx[iu % (N // p)]; tv = np.sqrt(clip(1 - (2.05 * fv) ** 2)) * fy[iv % (N // p)]; bw = np.cos(fv * 2.2); bv = np.cos(fu * 2.2)
    h = np.where(su, np.maximum(tw * bw, tv * .55), np.maximum(tv * bv, tw * .55)); pelo = rumore(8, .3, 90, 500, ax=.35) * .5 + rumore(9, .3, 90, 500, ay=.35) * .5; pieghe = rumore(10, 2.2, 1, 9)
    h = .25 + .5 * h + .05 * pelo + .05 * pieghe; m = (.62 + .5 * h) * (1 + .06 * pelo + .05 * rumore(11, 1.6, 2, 30)) * np.where(su, 1.03, .96)
    return fuori(tinta(m), h, 5, .86 + .05 * pelo, ombra(h, 1.1, ((2, 1.), (4, .5))))
def cuoio():
    e, i, v, n = celle(74, 12, .95, wx=5 * rumore(13, 1.8, 3, 40), wy=5 * rumore(14, 1.8, 3, 40)); e2, *_ = celle(170, 15, .95); g = sstep(0, 4.5, e) * .7 + sstep(0, 2.2, e2) * .18; p = rumore(16, 2, 1, 14); u = np.maximum(creste(17, 2, 2, 24) - .82, 0) * 5; h = .3 + .42 * g + .07 * p - .25 * clip(u) + .02 * rumore(18, 1, 60, 400)
    lis = sstep(.4, 1.6, p); m = (.8 + .22 * g) * (1 + .07 * rumore(19, 1.7, 2, 60)) * (1 + .1 * lis) * (1 - .22 * clip(u))
    return fuori(tinta(m, (sstep(.2, 1.8, -p), (.93, .9, .86))), h, 2.8, .62 - .14 * lis + .06 * rumore(20, 1.4, 6, 90) + .12 * (1 - g))
def maglia():
    # anelli quattro in uno: ogni anello passa in quelli della fila accanto
    c = N / 40; H = np.zeros((N, N), np.float32)
    for k, (ox, oy, lato) in enumerate([(0, 0, 1), (.5, .5, -1)]):
        u, v = ((X / c + ox) % 1 - .5) * 2, ((Y / c + oy) % 1 - .5) * 2; r = np.hypot(u, v * 1.06); q = np.sqrt(clip(1 - ((r - .72) / .2) ** 2)); H = np.maximum(H, q * (.62 + .38 * lato * u))
    h = clip(H); m = .28 + 1.0 * h ** .8; m = m * (1 + .06 * rumore(21, 1.6, 3, 60)); return fuori(tinta(m, (sstep(.5, 0, h), (.8, .82, .9))), h, 7, .34 + .3 * (1 - h) + .04 * rumore(22, 1.2, 9, 200), ombra(h, 1.6, ((2, 1.), (5, .9))))
def metallo():
    e, i, v, n = celle(34, 23, .9); b = np.exp(-((v ** 2).sum(-1)) / 300.) * per(i, n, 24, .2, 1); gr = rumore(25, .4, 60, 500, ay=.05) * .5 + rumore(26, .4, 60, 500, ax=.05) * .3; gf = np.zeros((N, N), np.float32); r = rng(27)
    for _ in range(170): x, y, a, l = r.random() * N, r.random() * N, r.random() * 6.28, r.uniform(12, 130); [cv2.line(gf, (int(x + ox), int(y + oy)), (int(x + ox + np.cos(a) * l), int(y + oy + np.sin(a) * l)), float(r.uniform(.25, 1)), 1, cv2.LINE_AA) for ox in (0, -N, N) for oy in (0, -N, N)]
    w = rumore(28, 2, 1, 20); h = .6 - .22 * b + .07 * w + .012 * gr - .1 * gf; sp = sstep(1., 3., rumore(29, 1.5, 3, 160)); m = 1 + .03 * gr + .05 * w + .12 * gf - .16 * sp - .05 * b
    return fuori(tinta(m, (sp, (.99, .94, .88))), h, 5, .3 + .06 * gr + .07 * w + .3 * sp + .12 * gf, ombra(h, .5))
def pelo():
    a = rumore(30, 2, 1, 5) * 24; h = np.zeros((N, N), np.float32)
    for k, (s, f) in enumerate([(31, 1.), (32, .8), (33, .6)]): q = sposta(rumore(s, .25, 14, 420, ay=.09), a * (1 + k * .3), 0); h = np.maximum(h, clip(.5 + q * .28) * f)
    ci = sposta(rumore(34, 1.2, 4, 40, ay=.4), a, 0); h = clip(h * .8 + .12 * ci + .1); d = fuori(tinta(.55 + .75 * h + .07 * ci), h, 6, .8 + .1 * (1 - h), ombra(h, 1.6)); return {q: (np.ascontiguousarray(np.swapaxes(v, 0, 1)) if isinstance(v, np.ndarray) else v) for q, v in d.items()}

# ---------- legno ----------
def vena(seme, fitta=26, storta=9., nodi=0):
    """venatura per il lungo dell'asse x: anelli tagliati di costa, fibre sottili, nodi"""
    r = rng(seme); y = Y / N; s = storta * rumore(seme + 1, 2.2, 1, 12, ay=.16) + 2.2 * rumore(seme + 2, 1.6, 6, 60, ay=.1); d = (Y + s * 3); buchi = np.zeros((N, N), np.float32)
    for _ in range(nodi):
        cx, cy, q = r.random() * N, r.random() * N, r.uniform(9, 20); dx = (X - cx + N / 2) % N - N / 2; dy = (Y - cy + N / 2) % N - N / 2; g = np.exp(-((dx / (q * 4.2)) ** 2 + (dy / (q * 2.2)) ** 2)); d = d + np.sign(dy) * g * q * 2.6 * (1 - np.exp(-np.abs(dy) / 3)); buchi = np.maximum(buchi, np.exp(-((dx / q) ** 2 + (dy / (q * .72)) ** 2) * 1.6))
    f = np.round(fitta); an = (d / N * f) % 1; an = np.where(an < .78, an / .78, (1 - an) / .22) ** 1.6; fib = rumore(seme + 3, .35, 60, 500, ay=.035); por = sstep(1.1, 2.4, rumore(seme + 4, .2, 70, 500, ay=.06)); return an, fib, por, buchi
def assi():
    n = 5; hs = altezze(n, 40, .16); D, I, L, M, k = corsi(hs, (520, 1000), 41, tondo=2, wy=1.4 * rumore(42, 1.8, 2, 30, ay=.3)); an, fib, por, _ = vena(43, 34, 10); an2, fib2, por2, bu = vena(47, 22, 16, 9); sc = per(I, k, 51) > .5; an, fib, por, bu = np.where(sc, an, an2), np.where(sc, fib, fib2), np.where(sc, por, por2), np.where(sc, 0, bu)
    sm = sstep(0, 7, D + 1.2 * rumore(52, 1.4, 8, 120)); fes = np.maximum(creste(53, 1.2, 3, 60, ay=.05) - .93, 0) * 12 * (per(I, k, 54) > .55); h = sm * (.62 + .1 * per(I, k, 55, -1, 1) - .16 * an - .05 * por + .035 * fib - .4 * clip(fes) - .1 * bu + .05 * L[..., 0] * per(I, k, 56, -1, 1))
    ch = np.zeros((N, N), np.float32)
    for s in (-1, 1): px = np.abs(np.abs(L[..., 0] * M[..., 0]) - (M[..., 0] - 24)); py = np.abs(L[..., 1] * M[..., 1] - s * M[..., 1] * .52); ch = np.maximum(ch, sstep(6.5, 4.8, np.hypot(px, py)))
    h = mix(h, .52, ch); m = (.55 + .6 * sm) * (1.1 - .42 * an - .22 * por + .06 * fib) * (1 + .13 * pernorm(I, k, 57)) * (1 - .55 * bu) * (1 - .6 * clip(fes)) * (1 + .06 * rumore(58, 1.8, 2, 16)); m = m * (1 - .72 * ch); al = np.exp(-np.maximum(np.hypot(np.abs(np.abs(L[..., 0] * M[..., 0]) - (M[..., 0] - 24)), 0) - 4, 0) / 30) * .12
    return fuori(tinta(m * (1 - al), (sstep(0, 1, an), (.96, .9, .82)), (per(I, k, 59), (1.05, 1., .94))), h, 7, .74 - .1 * (1 - an) + .1 * por + .1 * (1 - sm) - .28 * ch)
def travi():
    an, fib, por, bu = vena(60, 30, 13, 4); fes = clip(np.maximum(creste(64, 1.3, 2, 40, ay=.045) - .9, 0) * 10); asc = rumore(65, 1.6, 2, 18, ay=.5); h = .66 - .17 * an - .06 * por + .04 * fib + .07 * asc - .5 * fes - .1 * bu
    m = (1.1 - .4 * an - .22 * por + .07 * fib) * (1 - .62 * fes) * (1 - .5 * bu) * (1 + .07 * rumore(66, 1.8, 2, 20)); d = fuori(tinta(m, (an, (.96, .9, .82))), h, 8, .78 - .1 * (1 - an) + .1 * fes)
    return {q: (np.ascontiguousarray(np.swapaxes(v, 0, 1)) if isinstance(v, np.ndarray) else v) for q, v in d.items()} # le travi hanno la vena per il lungo in piedi
def corteccia():
    w = 16 * rumore(67, 1.8, 2, 20); e, i, v, n = celle(15, 68, .95, sy=.34, wx=w, wy=w * .5); e2, *_ = celle(44, 69, .95, sy=.4, wx=w); h = sstep(0, 20, e) * .62 + sstep(0, 6, e2) * .22 + .07 * rumore(70, 1.4, 8, 200, ay=.5) + .1 * per(i, n, 71, -1, 1)
    m = (.45 + .7 * h) * (1 + .09 * pernorm(i, n, 72)); lic = sstep(.9, 1.8, rumore(73, 1.7, 3, 60)) * sstep(.4, .7, h); return fuori(tinta(m + .16 * lic, (lic, (.96, 1., .92))), h, 11, .9 - .08 * h)

# ---------- pietra ----------
def _butt(seme, D, duro=3., fondo=9.): # bordo consumato di una pietra: scheggiato, poi tondo
    return sstep(0, fondo, D - duro + 2.4 * rumore(seme, 1.3, 8, 160) + 1.6 * rumore(seme + 1, 1., 30, 300))
def _faccia(seme): # superficie di calcare: grumi, buchi, scalfitture
    g = .55 * rumore(seme, 1.6, 4, 60) + .42 * rumore(seme + 1, 1.1, 24, 420) + .25 * np.maximum(creste(seme + 7, 1.3, 6, 120), -1); g = g - g.mean(); b = sstep(1.6, 2.9, rumore(seme + 2, .9, 24, 220)) + .6 * sstep(1.2, 2.2, rumore(seme + 9, 1.5, 6, 60)) * sstep(0, 1.5, rumore(seme + 8, .9, 30, 300)); return g, clip(b)
def conci():
    # corsi regolari di pietra squadrata, spigoli vecchi
    hs = altezze(8, 80, .2); D, I, L, M, n = corsi(hs, lambda h: (h * 1.1, h * 2.5), 81, wx=2.2 * rumore(82, 1.6, 2, 24), wy=2.2 * rumore(83, 1.6, 2, 24), tondo=12); e = _butt(84, D, 3.5, 13); g, b = _faccia(86); inc = L[..., 0] * per(I, n, 87, -1, 1) + L[..., 1] * per(I, n, 88, -1, 1); q = per(I, n, 89, -1, 1); mal = 1 - e
    cr = crepe(90, 7, .9, 150, .02, .9); h = mix(.16 + .03 * rumore(91, 1.1, 20, 300), .66 + .1 * q + .06 * inc + .045 * g - .12 * b - .22 * cr, e); m = mix(.6 + .05 * rumore(92, 1.2, 10, 200), (1 + .08 * pernorm(I, n, 93)) * (1 + .11 * g - .24 * b - .4 * cr) * (.86 + .2 * sstep(4, 30, D)), e); col = pernorm(I, n, 94)
    spo = sstep(.5, 1.9, rumore(95, 1.9, 2, 40)); return fuori(tinta(m * (1 - .15 * spo), (clip(col * .4 + .2) * e, (1.04, 1., .93)), (clip(-col * .4) * e, (.97, .99, 1.02)), (spo, (.93, .96, .9)), (mal, (.96, .93, .88))), h, 13, mix(.93, .7 + .07 * g + .1 * b - .07 * per(I, n, 96), e))
def mattoni():
    D, I, L, M, n = corsi([N / 16] * 16, (112, 144), 100, wx=1.5 * rumore(101, 1.5, 3, 40), wy=1.5 * rumore(102, 1.5, 3, 40), tondo=6); e = _butt(103, D, 2.6, 7); g, b = _faccia(105); cotto = pernorm(I, n, 106); rot = (per(I, n, 107) > .93) * sstep(-.4, .5, rumore(108, 1.5, 4, 60)); h = mix(.22 + .04 * rumore(109, 1, 30, 300), .7 + .08 * per(I, n, 110, -1, 1) + .035 * g - .12 * b - .28 * rot, e)
    m = mix(1.12 + .07 * rumore(111, 1.2, 10, 200), (1 + .14 * cotto) * (1 + .06 * g - .2 * b - .18 * rot), e); return fuori(tinta(m, (clip(-cotto * .5) * e, (.9, .9, .97)), (clip(cotto * .5) * e, (1.06, .99, .92)), (1 - e, (.98, .97, .93))), h, 10, mix(.94, .8 + .06 * g, e))
def pietrame():
    # muro di borgo: calcare a pezzi di ogni misura, malta di calce larga e chiara
    r = rng(120); P = []; griglia = {}
    def libero(x, y, d): return all(min(abs(x - a), N - abs(x - a)) ** 2 + (min(abs(y - b), N - abs(y - b)) * 1.5) ** 2 > ((d + c) * .5) ** 2 for a, b, c in P)
    for d, t in ((150, 60), (104, 260), (72, 900), (46, 2600), (32, 3000)):
        for _ in range(t):
            x, y = r.random() * N, r.random() * N
            if libero(x, y, d): P.append((x, y, d))
    pt = np.array([(a, b) for a, b, _ in P]); w = 5 * rumore(121, 1.7, 3, 40); D, I, v, n = celle(0, 0, sx=1., sy=1.45, punti=pt, wx=w, wy=4 * rumore(122, 1.7, 3, 40)); e = _butt(123, D, 3.2, 12); g, b = _faccia(125); q = per(I, n, 127, -1, 1); inc = (v[..., 0] * per(I, n, 128, -1, 1) + v[..., 1] * per(I, n, 129, -1, 1)) / 60
    cal = .5 * rumore(130, 1.3, 6, 200) + .5 * rumore(131, .8, 40, 400); vuoto = sstep(.7, 1.8, rumore(132, 1.6, 4, 50)); h = mix(.4 + .035 * cal - .2 * vuoto, .66 + .13 * q + .07 * inc + .05 * g - .12 * b, e); col = pernorm(I, n, 133)
    m = mix(1.02 + .06 * cal - .3 * vuoto, (1 + .11 * pernorm(I, n, 134)) * (1 + .11 * g - .22 * b), e); mus = sstep(.6, 1.9, rumore(135, 1.8, 2, 40)); return fuori(tinta(m * (1 - .12 * mus), (clip(col * .5) * e, (1.06, .99, .9)), (clip(-col * .5) * e, (.95, .98, 1.02)), (1 - e, (1.03, 1., .93)), (mus, (.92, .96, .87))), h, 13, mix(.95, .76 + .06 * g + .1 * b, e))
def lastre():
    # lastricato a pezzi irregolari, consumato in mezzo
    w = 7 * rumore(140, 1.8, 2, 24); D, I, v, n = celle(7.2, 141, .92, wx=w, wy=7 * rumore(142, 1.8, 2, 24)); e = _butt(143, D, 5, 13); g, b = _faccia(145); q = per(I, n, 147, -1, 1); inc = (v[..., 0] * per(I, n, 148, -1, 1) + v[..., 1] * per(I, n, 149, -1, 1)) / 90; cr = crepe(150, 6, .9, 130, .02, .9)
    ter = .5 * rumore(151, 1.2, 8, 260) + .5 * rumore(152, .7, 60, 400); us = sstep(6, 70, D); h = mix(.24 + .06 * ter, .68 + .07 * q + .07 * inc + .03 * g - .09 * b - .2 * cr - .05 * us, e); col = pernorm(I, n, 153); m = mix(.62 + .1 * ter, (1 + .08 * pernorm(I, n, 154)) * (1 + .1 * g - .2 * b - .4 * cr) * (.93 + .1 * us), e)
    return fuori(tinta(m, (clip(col * .4 + .1) * e, (1.04, 1., .94)), (clip(-col * .4) * e, (.97, .99, 1.02)), (1 - e, (1., .93, .82))), h, 12, mix(.96, .72 - .22 * us + .05 * g + .1 * b, e))
def basole():
    # pavimento di grandi lastre squadrate, angoli rotti, sporco nelle fughe
    hs = altezze(5, 160, .14); D, I, L, M, n = corsi(hs, lambda h: (h * .95, h * 1.75), 161, wx=1.8 * rumore(162, 1.7, 2, 20), wy=1.8 * rumore(163, 1.7, 2, 20), tondo=7); an = np.hypot(np.abs(L[..., 0] * M[..., 0]) - M[..., 0], np.abs(L[..., 1] * M[..., 1]) - M[..., 1]); se = (np.floor(L[..., 0] + 1).astype(int) * 2 + np.floor(L[..., 1] + 1).astype(int)) % 4; rt = per(I * 4 + se, n * 4 + 4, 164); D = np.minimum(D, np.where(rt > .8, an - 44 * (rt - .3) + 8 * rumore(165, 1.4, 6, 90), 1e3))
    e = _butt(166, D, 3.5, 10); g, b = _faccia(168); q = per(I, n, 170, -1, 1); inc = L[..., 0] * per(I, n, 171, -1, 1) + L[..., 1] * per(I, n, 172, -1, 1); sp = (per(I, n, 173) > .72); cr = np.maximum(crepe(174, 5, 1., 260, .03, 1.3) * 1., crepe(175, 9, 1., 170, .03, 1.) * sp); ter = .5 * rumore(176, 1.2, 8, 260) + .5 * rumore(177, .7, 60, 400); us = sstep(8, 80, D)
    h = mix(.22 + .06 * ter, .7 + .05 * q + .045 * inc + .022 * g - .1 * b - .28 * cr - .03 * us, e); m = mix(.55 + .09 * ter, (1 + .07 * pernorm(I, n, 178)) * (1 + .1 * g - .2 * b - .5 * cr) * (.9 + .12 * us), e); mac = sstep(.3, 1.8, rumore(179, 2, 1, 24)); col = pernorm(I, n, 180)
    return fuori(tinta(m * (1 - .2 * mac), (clip(col * .4) * e, (1.03, 1., .95)), (clip(-col * .4) * e, (.97, .99, 1.02)), (1 - e, (1., .94, .85)), (mac, (.95, .95, .92))), h, 11, mix(.95, .6 - .2 * us + .16 * mac + .05 * g + .1 * b, e))
def acciottolato():
    # ciottoli di fiume piantati di costa nella malta
    D, I, v, n = celle(15, 190, .78, sy=1.0); Ri = np.zeros(n, np.float32); np.maximum.at(Ri, I.ravel(), D.ravel()); d = np.hypot(v[..., 0], v[..., 1]); D = np.minimum(D, 1.32 * Ri[I] - d - 1); r0 = d + np.maximum(D, 0); tondo = np.sqrt(clip(1 - (d / (r0 * .98 + 1e-3)) ** 2)); e = sstep(1, 6, D + 1.2 * rumore(191, 1.2, 10, 120)); g, b = _faccia(193); q = per(I, n, 195, -1, 1); ter = .5 * rumore(196, 1.2, 8, 260) + .5 * rumore(197, .7, 60, 400)
    h = mix(.2 + .05 * ter, .36 + .42 * tondo ** .8 + .07 * q + .015 * g, e); col = pernorm(I, n, 198); m = mix(.72 + .1 * ter, (1 + .13 * pernorm(I, n, 199)) * (1 + .09 * g) * (.72 + .38 * tondo), e); return fuori(tinta(m, (clip(col * .5) * e, (1.06, .99, .9)), (clip(-col * .5) * e, (.94, .98, 1.03)), (1 - e, (1.02, .95, .84))), h, 13, mix(.95, .56 + .08 * g, e))
def concia():
    # pietra lavorata a gradina: archi, colonne, cornici. Nessuna fuga
    a = rumore(210, 1.6, 2, 16) * 8; tr = sposta(rumore(211, .3, 30, 170, ay=.22), a, a) ; tr2 = sposta(rumore(212, .3, 30, 170, ax=.22), a, a); z = sstep(-.4, .4, rumore(213, 1.8, 2, 14)); g, b = _faccia(214); cr = crepe(216, 4, .8, 170, .02, .8); h = .62 + .035 * mix(tr, tr2, z) + .05 * g - .16 * b - .25 * cr + .05 * rumore(217, 2, 1, 10); mac = sstep(.2, 2, rumore(218, 2, 1, 30))
    m = 1 + .05 * g + .03 * mix(tr, tr2, z) - .22 * b - .4 * cr - .13 * mac; return fuori(tinta(m, (mac, (.96, .95, .9)), (sstep(0, 1.6, rumore(219, 1.9, 1, 12)), (1.04, 1., .94))), h, 9, .74 + .06 * g + .1 * b)
def marmo():
    w = 40 * rumore(230, 1.9, 1, 12); ve = np.zeros((N, N), np.float32)
    for k, f, a, b in ((231, 1., 2, 1), (232, .55, 3, 2), (233, .35, 5, 3), (234, .3, -4, 3)): t = (X * a + Y * b) / N + .11 * rumore(k, 1.9, 1, 10) + .02 * rumore(k + 5, 1.4, 8, 90); q = np.abs((t % 1) - .5) * N / 6; ve = np.maximum(ve, (np.exp(-q / (1.2 + 2.2 * f)) + .3 * np.exp(-q / (14 * f + 3))) * f * sstep(-1., .8, rumore(k + 10, 1.8, 1, 8)))
    nu = rumore(236, 1.8, 1, 30); cr = crepe(237, 3, .7, 200, .02, .7); h = .7 + .01 * nu - .04 * ve - .2 * cr; return fuori(tinta(1 + .06 * nu - .42 * ve - .4 * cr, (clip(nu * .4), (1.03, 1., .95)), (ve, (1.02, .95, .85))), h, 5, .24 + .05 * nu + .15 * ve + .3 * cr, ombra(h, .5))
def roccia():
    w = 26 * rumore(240, 1.8, 1, 16); e, i, v, n = celle(7, 241, .95, sy=1.35, wx=w, wy=26 * rumore(242, 1.8, 1, 16)); pi = (v[..., 0] * per(i, n, 243, -1, 1) + v[..., 1] * per(i, n, 244, -1, 1)) / 85; e2, i2, v2, n2 = celle(19, 245, .95, sy=1.3, wx=w * .6, wy=w * .4); p2 = (v2[..., 0] * per(i2, n2, 246, -1, 1) + v2[..., 1] * per(i2, n2, 247, -1, 1)) / 30
    stra = sposta(rumore(248, 1.1, 5, 60, ay=.14), w * .3, w * .5); h = .52 + .17 * per(i, n, 249, -1, 1) + .2 * pi + .07 * p2 + .05 * per(i2, n2, 250, -1, 1) + .035 * stra + .05 * rumore(251, 1.4, 12, 400) - .1 * sstep(6, 0, e); h = sfuma(h, .8)
    m = (.78 + .42 * h) * (1 + .06 * stra + .06 * rumore(252, 1.4, 6, 200)) * (1 + .06 * pernorm(i, n, 253)); lic = sstep(1., 2., rumore(254, 1.8, 3, 60)); return fuori(tinta(m + .05 * lic, (sstep(.2, 1.6, rumore(255, 1.9, 1, 14)), (1.04, .99, .92)), (lic, (.97, 1., .93))), h, 13, .82 - .1 * h + .04 * stra)
def ossame():
    # pietra d'osso liscia e crepata
    g, b = _faccia(260); cr = crepe(262, 12, .9, 150, .05, .7); po = sstep(1.1, 2.2, rumore(263, .5, 60, 300)); h = .7 + .035 * g - .2 * cr - .08 * po - .08 * b; return fuori(tinta(1 + .07 * g - .4 * cr - .16 * po - .12 * b, (sstep(0, 1.8, rumore(264, 1.9, 1, 20)), (1.02, .95, .82))), h, 7, .58 + .1 * g + .2 * cr)

# ---------- intonaco, tetti, terra ----------
def intonaco():
    on = rumore(270, 1.9, 1, 10); gr = rumore(271, .7, 50, 420); sp = sposta(rumore(272, .9, 6, 70, ax=.4), 20 * on, 20 * on); cr = crepe(273, 9, .9, 240, .03, .8); cad = sstep(.9, 1.15, .9 * rumore(274, 1.8, 2, 40) + .25 * rumore(275, 1.2, 12, 160)); bo = cad * (1 - cad) * 4
    h = .72 + .045 * on + .03 * sp + .014 * gr - .16 * cr - cad * (.22 - .05 * rumore(276, 1.1, 20, 300)); mac = sstep(.2, 2., rumore(277, 2, 1, 30)); col = sstep(.4, 2.2, rumore(278, 1.5, 2, 60, ax=.14)); m = 1 + .035 * on + .03 * sp + .02 * gr - .4 * cr - .1 * mac - .1 * col - .2 * cad + .06 * bo
    return fuori(tinta(m, (mac, (.98, .94, .86)), (cad, (.92, .86, .78)), (col, (.94, .93, .9))), h, 9, .88 + .05 * cad)
def coppi():
    # tegole curve: file di canali e di coperti che si accavallano. Alto = colmo
    nx, ny = 8, 5; pw, ph = N / nx, N / ny; r = rng(290); u = X / pw + .018 * rumore(291, 1.7, 2, 20); iu = np.floor(u).astype(int); fu = u - iu; cop = fu < .56; cu = np.where(cop, (fu - .28) / .28, (fu - .78) / .22); arc = np.sqrt(clip(1 - cu ** 2)); sh = r.uniform(-.09, .09, nx * 2)[(iu % nx) * 2 + cop]; v = Y / ph + np.where(cop, 0, .5) + sh + .05 * (cu ** 2) * np.where(cop, 1, -1); iv = np.floor(v).astype(int); fv = v - iv; idt = ((iv % ny) * nx * 2 + (iu % nx) * 2 + cop); n = nx * ny * 2; q = per(idt, n, 292, -1, 1); inc = per(idt, n, 293, -1, 1)
    h = np.where(cop, .5 + .34 * arc, .3 - .16 * arc); h = h + .13 * (1 - fv) - .1 * sstep(.035, 0, fv) + .035 * q + .03 * inc * cu; g, b = _faccia(294); h = h + .012 * g - .03 * b; bor = sstep(.05, .0, fv); col = pernorm(idt, n, 296); lic = sstep(.75, 1.9, rumore(297, 1.7, 3, 70)) * sstep(.25, .6, h)
    m = (1 + .09 * pernorm(idt, n, 298)) * (1 + .055 * g - .12 * b) * (.62 + .5 * sstep(.05, .75, h)) * (1 - .35 * bor) * (.88 + .16 * fv); return fuori(tinta(m + .09 * lic, (clip(col * .5), (1.05, 1., .93)), (clip(-col * .5), (.93, .94, .97)), (lic, (.94, .99, .9))), h, 15, .84 + .05 * g)
def scandole():
    ny = 9; D, I, L, M, n = corsi([N / ny] * ny, (56, 104), 300, wx=1.2 * rumore(301, 1.5, 3, 40), tondo=3); _, fib, por, _ = vena(302, 30, 8); fib = fib.T; por = por.T; y = (L[..., 1] + 1) * .5; q = per(I, n, 306, -1, 1); y2 = y + .05 * q; e = sstep(0, 5, D); fes = clip(np.maximum(creste(307, 1.2, 4, 60, ax=.05) - .93, 0) * 10); h = e * (.78 - .42 * y2 + .05 * q + .035 * fib - .03 * por - .25 * fes); lic = sstep(1., 2., rumore(308, 1.7, 3, 60)) * e
    m = mix(.4, (1 + .15 * pernorm(I, n, 309)) * (1 + .07 * fib - .14 * por) * (.72 + .4 * (1 - y2)) * (1 - .5 * fes), e); return fuori(tinta(m + .12 * lic, (per(I, n, 310), (.94, .97, 1.03)), (lic, (.95, 1., .91))), h, 11, .84)
def paglia():
    h = np.zeros((N, N), np.float32); a = 14 * rumore(320, 1.8, 2, 16)
    for k in range(4): h = np.maximum(h, clip(.45 + .3 * sposta(rumore(321 + k, .3, 16, 300, ax=.05), a * (1 + k * .5), 0)) * (1 - .12 * k))
    y = (Y / N * 5 + .03 * rumore(326, 1.4, 4, 60)) % 1; h = clip(h * .7 + .28 * (1 - y)); return fuori(tinta((.42 + .85 * h) * (.75 + .35 * (1 - y)), (sstep(.3, 0, h), (.8, .78, .7))), h, 9, .92)
def terra():
    g = .55 * rumore(330, 1.7, 2, 60) + .4 * rumore(331, 1.1, 20, 400); H = .42 + .08 * g; m = 1 + .11 * g + .05 * rumore(332, .5, 80, 500); c = tinta(m, (sstep(.2, 1.8, rumore(333, 1.9, 1, 20)), (.86, .84, .82)))
    for nn, s, p, t in ((26, 334, .34, .2), (58, 340, .4, .12)):
        D, I, v, n = celle(nn, s, .95); k = per(I, n, s + 1) < p; R = per(I, n, s + 2, .35, .8); d = np.hypot(v[..., 0], v[..., 1] * 1.2) / (N / nn * .5 * R); e = sstep(1., .8, d + .12 * rumore(s + 3, 1.3, 10, 160)) * k; to = np.sqrt(clip(1 - d ** 2)); H = mix(H, H + t * (.35 + .9 * to), e); m2 = (1.05 + .22 * pernorm(I, n, s + 4)) * (.75 + .4 * to); c = mix(c, tinta(m2, (per(I, n, s + 5), (1.02, .98, .92))), e[..., None])
    return fuori(c, H, 13, .94 - .05 * sstep(.5, .8, H))
def zolla():
    c = 0; H = np.zeros((N, N), np.float32); a = 30 * rumore(350, 1.6, 2, 14)
    for k in range(5): q = sposta(rumore(351 + k, .4, 16, 420, ay=.2 + .1 * k), a * (1 + .4 * k), a * .5 * k); H = np.maximum(H, clip(.42 + .28 * q) * (1 - .06 * k))
    g = rumore(357, 1.6, 2, 40); return fuori(tinta(.42 + .85 * H + .07 * g, (sstep(-.2, 2.4, g), (1.05, 1., .84)), (sstep(.35, .1, H), (.9, .78, .66))), H, 10, .93)
def neve(): g = rumore(360, 2, 1, 40); f = rumore(361, .6, 60, 500); h = .6 + .1 * g + .02 * f; return fuori(tinta(1 + .025 * g + .02 * f), h, 7, .62 + .06 * f)
def ghiaia():
    D, I, v, n = celle(34, 370, .95); D2, I2, v2, n2 = celle(80, 371, .95); d = np.hypot(v[..., 0], v[..., 1]); to = np.sqrt(clip(1 - (d / (d + D + 1e-3)) ** 2)); e = sstep(1, 5, D) * (per(I, n, 372) < .72); t2 = sstep(0, 5, D2); h = mix(.22 + .16 * t2, .36 + .4 * to + .08 * per(I, n, 373, -1, 1), e); m = mix((.7 + .3 * t2) * (1 + .16 * pernorm(I2, n2, 374)), (1 + .19 * pernorm(I, n, 375)) * (.72 + .36 * to), e); col = pernorm(I, n, 376); return fuori(tinta(m, (clip(col * .5) * e, (1.08, .98, .86)), (clip(-col * .5) * e, (.92, .98, 1.05))), h, 12, .84)
def fango():
    # terra bagnata e battuta: orme, solchi, acqua che ristagna nei bassi
    g = rumore(380, 1.9, 1, 24); f = rumore(381, 1.2, 16, 400); D, I, v, n = celle(9, 382, .95, sy=.7); k = per(I, n, 383) < .5; d = np.hypot(v[..., 0] / 34, v[..., 1] / 52); im = sstep(1.2, .7, d) * k; bor = np.exp(-((d - 1.15) / .16) ** 2) * k; h = .5 + .13 * g + .035 * f - .16 * im + .08 * bor; ba = sstep(.46, .34, h); m = 1 + .1 * f + .08 * g - .32 * ba; return fuori(tinta(m, (ba, (.9, .92, .96))), h, 11, .86 - .55 * ba)
def ferro():
    # ferro battuto e arrugginito
    e, i, v, n = celle(22, 390, .9); b = np.exp(-((v ** 2).sum(-1)) / 700.) * per(i, n, 391, .3, 1); ru = sstep(-.3, 1., .7 * rumore(392, 1.7, 2, 60) + .4 * rumore(393, 1., 20, 300)); g = rumore(394, .9, 40, 420); h = .58 - .17 * b + .05 * ru + .05 * ru * g; m = mix(1 - .08 * b + .03 * g, .95 + .14 * g, ru); return fuori(tinta(m, (ru, (1.16, .9, .72))), h, 8, mix(.42, .9, ru) + .04 * g)
def muschio():
    h = np.zeros((N, N), np.float32)
    for k, nn in enumerate((38, 62, 96)): D, I, v, n = celle(nn, 400 + k, .95); d = np.hypot(v[..., 0], v[..., 1]) / (N / nn * .62); h = np.maximum(h, np.sqrt(clip(1 - d ** 2)) * per(I, n, 410 + k, .5, 1) * (1 - .15 * k))
    g = rumore(415, 1.7, 2, 30); f = rumore(416, .5, 90, 500); h = clip(.15 + .6 * h + .1 * g + .04 * f); return fuori(tinta(.45 + .85 * h + .06 * f, (sstep(-.4, 2.4, g), (1.05, 1.01, .84))), h, 11, .95)

# ordine degli strati: i primi 22 hanno lo stesso significato di sempre
STRATI = [pelle, panno, cuoio, maglia, metallo, pelo, assi, conci, paglia, scandole, intonaco, corteccia, zolla, terra, roccia, neve, lastre, ghiaia, ossame, travi, basole, mattoni, pietrame, coppi, acciottolato, concia, marmo, fango, ferro, muschio]
