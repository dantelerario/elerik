"""Le materie di Elerik, una per strato. Partono da superfici vere scansionate (fonti.py) e si adattano al gioco: colore a media 1, così la tinta la decide chi costruisce;
altezza liscia per la parallasse, rilievo dalla scansione, corsi di pietra allineati al bordo della piastrella. Ognuna dà: c colore (media 1), h altezza 0-1, n rilievo, r ruvidità, a occlusione."""
import os, glob
from base import *
from fonti import DOVE

def leggi(nome, mappa, gira=0, lato=N, zona=None):
    """una mappa della scansione, con la riga 0 in basso come nella scheda grafica. zona: (x, y, lato) in frazioni, per le grane"""
    f = sorted(glob.glob(f'{DOVE}/{nome}/{mappa}_2k.*')) or sorted(glob.glob(f'{DOVE}/{nome}/{mappa}_1k.*'))
    if not f: return None
    i = cv2.imread(f[0], cv2.IMREAD_UNCHANGED); i = i.astype(np.float32) / (65535 if i.dtype == np.uint16 else 255); i = i[..., :3][..., ::-1] if i.ndim == 3 else i
    if zona: q = i.shape[0]; x, y, l = (round(v * q) for v in zona); i = i[y:y + l, x:x + l]
    i = np.ascontiguousarray(np.flipud(i)); i = np.ascontiguousarray(np.rot90(i, gira)) if gira else i
    return cv2.resize(i, (lato, lato), interpolation=cv2.INTER_AREA)
def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def grigio(a): return a if a.ndim == 2 else a @ np.array([.3, .55, .15], np.float32)
def scansione(nome, gira=0, sat=.7, piano=.55, forza=1., contrasto=1., su=0., liscio=1.3, kn=1., sposta_v=None, tetto=3.2, freddo=.5, chiaro=.87):
    """sat: quanto colore proprio resta alla pietra; piano: quanto si tolgono le macchie larghe che tradirebbero la ripetizione; contrasto: fra fughe e facce; freddo: quanto restano i toni più azzurri della media; liscio: sfocatura dell'altezza, perché la parallasse non faccia peli"""
    c = lin(leggi(nome, 'diff', gira)); L = grigio(c); ba = sfuma(L, 90) ** piano; c = c / (ba[..., None] + 1e-4); c = c / c.mean((0, 1)); L = grigio(c)[..., None]; d = (c - L) * sat; d = d * np.where(d[..., 2:] > d[..., :1], freddo, 1.); c = clip(L + d, .02, 9); c = c ** contrasto; c = np.minimum(c, tetto); c = c / (np.maximum(grigio(c), 0) ** .7).mean() ** (1 / .7) * .985 # media come la vede l'occhio: una pietra piena di ombre non deve scurire il muro
    no = leggi(nome, 'nor', gira) * 2 - 1; nx, ny = no[..., 0], no[..., 1]
    for _ in range(gira % 4): nx, ny = -ny, nx
    h = leggi(nome, 'disp', gira)
    if h is None: h = .5 + .25 * nz(sfuma(L[..., 0], 1))
    h = grigio(h); h = h - sfuma(h, 150) * su; a, b = np.percentile(h, [.6, 99.4]); h = clip((h - a) / (b - a + 1e-6)); hl = sfuma(h, liscio); r = leggi(nome, 'rough', gira); r = np.full((N, N), .8, np.float32) if r is None else grigio(r); o = leggi(nome, 'ao', gira); o = np.ones((N, N), np.float32) if o is None else grigio(o)
    k = 1 / np.sqrt(np.maximum(1 - nx * nx - ny * ny, .08)); nx, ny = nx * k * kn, ny * k * kn; k = 1 / np.sqrt(1 + nx * nx + ny * ny); m = dict(c=c.astype(np.float32), h=hl, n=np.dstack([nx * k, ny * k]).astype(np.float32), r=r, a=pari(clip(o) * ombra(hl, .55 * forza), chiaro))
    if sposta_v == 'corsi': m = corsi_al_bordo(m)
    return m
def pari(a, media): # ombra nelle fughe, luce piena sulle facce: la scansione spesso scurisce tutto
    a = clip(a / np.percentile(a, 66)); lo, hi = .15, 2.5
    for _ in range(14): k = (lo + hi) / 2; lo, hi = (k, hi) if (a ** k).mean() > media else (lo, k)
    return (a ** k).astype(np.float32)
def corsi_al_bordo(m):
    """porta una fuga orizzontale esattamente sul bordo: così ogni fila di piastrelle può scorrere di lato per conto suo e il muro non si ripete"""
    y = int(np.argmin(sfuma(np.repeat(m['h'].mean(1)[:, None], 9, 1), 3)[:, 4])); return {k: np.roll(v, -y, 0) for k, v in m.items()}
def pendenza(h, k): x, y, _ = normale(h, k); return np.dstack([x, y])
def somma(n, d, k=1.): """due rilievi uno sull'altro"""; v = n + d * k; return (v / np.sqrt(np.maximum((v ** 2).sum(-1, keepdims=True), 1))).astype(np.float32)
def tingi(m, *col):
    for t, rgb in col: m['c'] = m['c'] * (1 + (np.array(rgb, np.float32) - 1) * t[..., None])
    return m
def dipinta(c, h, k, r, a=None): c = c if c.ndim == 3 else np.repeat(c[..., None], 3, -1); return dict(c=(c / c.mean()).astype(np.float32), h=clip(h), n=pendenza(clip(h), k * 2.2).astype(np.float32), r=clip(np.zeros((N, N), np.float32) + r), a=ombra(clip(h)) if a is None else a)

# ---------- pelle, stoffe, cuoio, metalli ----------
def pelle(): # pori e grana da una pelle conciata finissima; chiazze di sangue e di sole, più chiare dove la cute è tesa
    m = scansione('leather_white', sat=0, piano=1, kn=1.25, liscio=.8); ro, gi, li = sstep(.1, 1.7, rumore(5, 1.8, 2, 30)), sstep(.3, 2, rumore(6, 1.9, 2, 20)), sstep(1.5, 2.6, rumore(7, .9, 20, 120)); m['c'] = 1 + (m['c'] - 1) * .8 + .03 * rumore(4, 1.5, 3, 90)[..., None]
    m = tingi(m, (ro, (1.07, .9, .87)), (gi, (1.03, 1.0, .9)), (li, (.82, .7, .62))); m['r'] = clip(.5 + .07 * rumore(8, 1.4, 3, 90) - .1 * ro); m['a'] = np.ones((N, N), np.float32); return m
def panno(): # tela grossa tessuta a mano: fili di spessore diverso, tinta che non ha preso ovunque allo stesso modo
    m = scansione('hessian_380', sat=.35, piano=1, kn=1.5, liscio=.7, contrasto=1.25); w = rumore(10, 1.9, 1, 14); m['c'] = m['c'] * (1 + .1 * w + .05 * rumore(11, 1.2, 8, 90, ax=.15))[..., None]; m['r'] = clip(.84 + .06 * w); return m
def cuoio(): # graffi, pieghe e una cucitura vera
    m = scansione('fabric_leather_02', sat=.45, piano=.5, kn=1.5, contrasto=1.5, liscio=1); g = leggi('brown_leather', 'nor') * 2 - 1; m['n'] = somma(m['n'], g[..., :2], .55); m['r'] = clip(.28 + .75 * (m['r'] - m['r'].min())); return m
def maglia():
    m = scansione('Chainmail004', sat=.5, piano=1, kn=1.3, liscio=.6, contrasto=1.1); o = leggi('Chainmail004', 'opa'); o = np.ones((N, N)) if o is None else grigio(o); m['a'] = clip(m['a'] * mix(.25, 1, o)); m['c'] = m['c'] * mix(.22, 1, o)[..., None]; m['c'] /= m['c'].mean(); m['c'] = np.minimum(m['c'], 2.1); m['r'] = clip(m['r'] * .8 + .2 + .3 * (1 - o)); return m
def metallo(): # acciaio usato: graffi, ammaccature, macchie d'unto
    m = scansione('Metal003', sat=.4, piano=.9, contrasto=1.6, kn=1.6); m['c'] = np.maximum(m['c'], .5); s = leggi('Scratches003', 'opa'); s = clip(grigio(s) * 1.6); e, i, v, n = celle(26, 23, .9); b = np.exp(-((v ** 2).sum(-1)) / 420.) * per(i, n, 24, .2, 1); b = sfuma(b, 7); m['n'] = somma(somma(m['n'], pendenza(-b, 9)), pendenza(-sfuma(s, .7), 3)); un = sstep(.2, 2, rumore(28, 1.8, 2, 40)); m['c'] = m['c'] * (1 + .5 * s - .22 * un)[..., None]; m['c'] /= m['c'].mean(); m['r'] = clip(.3 + .1 * nz(m['r']) + .22 * un + .1 * s, .16, .85); m['h'] = clip(.6 - .2 * b); m['a'] = ombra(m['h'], .5); return m
def pelo():
    a = rumore(30, 2, 1, 5) * 24; h = np.zeros((N, N), np.float32)
    for k, (s, f) in enumerate([(31, 1.), (32, .8), (33, .6)]): q = sposta(rumore(s, .25, 14, 420, ay=.09), a * (1 + k * .3), 0); h = np.maximum(h, clip(.5 + q * .28) * f)
    ci = sposta(rumore(34, 1.2, 4, 40, ay=.4), a, 0); h = clip(h * .8 + .12 * ci + .1); ch = sstep(.3, 2, rumore(35, 1.7, 2, 30)); d = dipinta((.5 + .85 * h + .1 * ci) * (1 - .22 * ch), h, 6, .8 + .1 * (1 - h), ombra(h, 1.6)); d = {q: np.ascontiguousarray(np.swapaxes(v, 0, 1)) for q, v in d.items()}; d['n'] = d['n'][..., ::-1].copy(); return d
# ---------- legno ----------
def assi(): return scansione('brown_planks_03', gira=1, sat=.8, piano=.3, kn=1.25, contrasto=1.15) # la vena corre lungo x
def travi(): return scansione('rough_wood', sat=.9, piano=.45, kn=1.3, contrasto=1.1)
def corteccia(): return scansione('bark_brown_02', sat=.35, piano=.6, kn=1.1)

# ---------- pietra ----------
def conci(): return fughe(scansione('sandstone_blocks_05', sat=1., piano=.35, kn=1.2, contrasto=1.25, su=.6, sposta_v='corsi'), .4, .12, .42)
def conci2(): return levigata(scansione('white_sandstone_blocks_02', sat=1.2, piano=.6, kn=1.2, contrasto=1.35, sposta_v='corsi'), .56)
def mattoni(): return scansione('castle_brick_02_red', sat=.5, piano=.55, kn=1.1, sposta_v='corsi')
def pietrame(): return scansione('medieval_blocks_05', sat=.7, piano=.5, kn=1.1, contrasto=1.1, su=.5)
def pietrame2(): return scansione('stone_wall', sat=1.1, piano=.5, kn=1.25, contrasto=1.2)
def lastre(): return levigata(fughe(scansione('monastery_stone_floor', sat=1., piano=.25, kn=1.3, contrasto=1.3, su=.6), .32, .25, .62, 1.12), 0.46)
def basole(): return levigata(fughe(scansione('rock_tile_floor', sat=1.3, piano=.2, kn=1.1, contrasto=.95, su=.6, sposta_v='corsi'), .28, .2, .5, 1.12), 0.42)
def lastra(): return levigata(scansione('rock_boulder_dry', sat=.9, piano=.65, kn=1.3, contrasto=.9, su=.7), 0.52) # una lastra sola, senza fughe: le fughe della piazza sono vere
def acciottolato(): return levigata(fughe(scansione('cobblestone_floor_08', sat=1.2, piano=.3, kn=1.2, contrasto=1.2), .45, .2, .5), 0.5)
def concia(): # pietra lavorata: archi, colonne, cornici. Nessuna fuga: la grana del calcare e, sopra, i colpi della gradina
    m = scansione('sandstone_cracks', sat=1., piano=.7, kn=.5, contrasto=1.05, su=.9); a = rumore(210, 1.6, 2, 16) * 8; tr = mix(sposta(rumore(211, .3, 30, 170, ay=.22), a, a), sposta(rumore(212, .3, 30, 170, ax=.22), a, a), sstep(-.4, .4, rumore(213, 1.8, 2, 14))); sc = sstep(1.5, 2.6, rumore(214, 1.1, 5, 90)); cr = crepe(216, 4, .8, 170, .02, .8); mac = sstep(.2, 2, rumore(218, 2, 1, 30))
    h = .035 * tr - .2 * sc - .3 * cr; m['n'] = somma(m['n'], pendenza(h, 9)); m['c'] = m['c'] * ((1 + .05 * tr - .25 * sc - .5 * cr) * (1 - .16 * mac))[..., None]; m['c'] = (m['c'] / m['c'].mean()).astype(np.float32); m['h'] = clip(.75 + h); m['a'] = pari(m['a'] * ombra(h, 1.), .92); m['r'] = clip(.74 + .05 * tr + .12 * sc); return m
def marmo(): # alle vene sottili della scansione si aggiungono quelle grandi, che si leggono da in piedi
    m = scansione('Marble020', sat=1.1, piano=1., contrasto=3.2); ve = np.zeros((N, N), np.float32)
    for k, f, a, b in ((231, 1., 1, 1), (232, .7, 2, -1), (233, .5, 3, 2)): t = (X * a + Y * b) / N + .1 * rumore(k, 1.9, 1, 10) + .02 * rumore(k + 5, 1.4, 8, 90); q = np.abs((t % 1) - .5) * N / 6; ve = np.maximum(ve, (np.exp(-q / (1.5 + 2.5 * f)) + .14 * np.exp(-q / (14 * f + 3))) * f * sstep(-1., .8, rumore(k + 10, 1.8, 1, 8)))
    m = tingi(m, (clip(ve), (.42, .36, .3))); m['c'] = (m['c'] / m['c'].mean()).astype(np.float32); m['r'] = clip(.16 + .12 * np.clip(nz(m['r']), -1, 1) + .1 * ve); m['h'] = np.full((N, N), .8, np.float32); m['a'] = np.ones((N, N), np.float32); return m
def roccia(): return scansione('rock_face_03', sat=.8, piano=.6, kn=1.25, contrasto=1.2, su=.3)
def ossame(): # osso vecchio: poroso, scavato, scuro negli incavi
    m = scansione('medieval_wall_01', sat=.55, piano=.95, kn=.32, contrasto=.65, su=.6); cr = crepe(262, 10, .9, 170, .04, .7); m['c'] = m['c'] * (1 - .35 * cr)[..., None]; m['n'] = somma(m['n'], pendenza(-cr, 4)); m['r'] = clip(.66 + .2 * m['r']); return m

def fughe(m, buio=.45, lo=.18, hi=.5, chiaro=1.06): # nelle scansioni la malta è quasi chiara come la pietra: da lontano il disegno sparirebbe
    t = sstep(lo, hi, sfuma(m['h'], 1.5)); c = m['c'] * mix(buio, 1, t)[..., None]; m['c'] = (c / (grigio(c) ** .7).mean() ** (1 / .7) * chiaro).astype(np.float32); return m
def levigata(m, lucido=.42, opaco=.92): # i passi lucidano il colmo delle pietre, la terra nelle fughe resta opaca
    t = sstep(.25, .75, m['h']); m['r'] = clip(mix(opaco, lucido, t) + .09 * nz(m['r']) + .05 * rumore(610, 1.6, 2, 40)); return m

# ---------- intonaco, tetti, terra ----------
def intonaco(): return scansione('grey_plaster_02', sat=.9, piano=.45, kn=1.15, contrasto=1.15, su=.9)
def intonaco2(): return scansione('rough_plaster_broken', sat=.9, piano=.5, kn=1.2, contrasto=1.1, su=.5)
def coppi(): return scansione('clay_roof_tiles_02', sat=.45, piano=.5, kn=1.1)
def scandole(): return scansione('roof_slates_02', sat=1., piano=.5, kn=1.3, contrasto=1.3, su=.8)
def paglia(): return scansione('ThatchedRoof001A', sat=.9, piano=.6, kn=1.2, contrasto=1.3)
def terra(): return scansione('dry_ground_rocks', sat=.7, piano=.3, kn=1.5, contrasto=1.45, su=.6)
def zolla(): return scansione('forrest_ground_01', sat=.4, piano=.5, kn=1.3, contrasto=1.1, su=.7)
def neve(): return scansione('Snow006', sat=.3, piano=.8)
def ghiaia(): return scansione('ganges_river_pebbles', sat=.9, piano=.4, kn=1.1)
def fango(): # terra battuta e bagnata: l'acqua ristagna nei bassi
    m = scansione('brown_mud_03', sat=.8, piano=.35, kn=1.2, su=.5, contrasto=1.3); ba = sstep(.36, .24, m['h'] + .03 * rumore(381, 1.2, 8, 90)); m['c'] = m['c'] * (1 - .38 * ba)[..., None]; m['n'] = m['n'] * (1 - .92 * ba)[..., None]; m['r'] = mix(m['r'] * .9, .14, ba); return m
def ferro(): m = scansione('Metal022', sat=.6, piano=.4, kn=1.3, contrasto=.9); ru = sstep(-.2, .9, nz(m['c'][..., 0] / (m['c'][..., 2] + .05))); m['r'] = clip(mix(.38, .88, ru) + .05 * nz(m['r'])); m['n'] = somma(m['n'], pendenza(ru * rumore(394, .9, 40, 420) * .1, 8)); return m
def muschio(): return scansione('Moss002', sat=.5, piano=.5, kn=1.2)
def pellaccia(): # pelle di bestia e di morto: spessa, rugosa, a chiazze
    m = scansione('brown_leather', sat=.2, piano=.9, kn=2.2, contrasto=1.7); w = rumore(400, 1.9, 1, 16); ru = np.maximum(creste(401, 1.7, 2, 26, ax=.5) - .8, 0) * 4; m['c'] = m['c'] * (1 + .12 * w - .16 * clip(ru))[..., None]; m['n'] = somma(m['n'], pendenza(-clip(ru) + .3 * w, 4)); m['r'] = clip(.62 + .08 * w); return m

# ordine degli strati: i primi 30 hanno lo stesso significato di sempre
STRATI = [pelle, panno, cuoio, maglia, metallo, pelo, assi, conci, paglia, scandole, intonaco, corteccia, zolla, terra, roccia, neve, lastre, ghiaia, ossame, travi, basole, mattoni, pietrame, coppi, acciottolato, concia, marmo, fango, ferro, muschio, intonaco2, pietrame2, conci2, lastra, pellaccia]

# ---------- grane: il dettaglio fine che compare da vicino, e il rumore che macchia i muri e l'aria ----------
def _grana(nome, zona=None, gira=0, kn=1.4, kc=1., lato=512):
    c = lin(leggi(nome, 'diff', gira, lato * 2, zona)); L = grigio(c); g = cv2.GaussianBlur; L = L / (g(L, (0, 0), 40) + 1e-4); no = leggi(nome, 'nor', gira, lato * 2, zona) * 2 - 1; r = leggi(nome, 'rough', gira, lato * 2, zona); nx, ny = no[..., 0], no[..., 1]
    for _ in range(gira % 4): nx, ny = -ny, nx
    nx, ny = nx - g(nx, (0, 0), 40), ny - g(ny, (0, 0), 40); r = np.full_like(L, .5) if r is None else grigio(r); r = .5 + r - g(r, (0, 0), 60); m = np.dstack([nx * kn * .5 + .5, ny * kn * .5 + .5, clip(.5 + (L - 1) * .5 * kc), clip(r)])
    if zona: # il ritaglio non combacia ai bordi: si sfuma con sé stesso spostato di mezza piastrella
        q = lato * 2; t = np.minimum(np.minimum(*np.mgrid[0:q, 0:q]), np.minimum(*np.mgrid[q - 1:-1:-1, q - 1:-1:-1])) / (q * .12); t = sstep(0, 1, t)[..., None]; d = np.roll(m, (q // 2, q // 2), (0, 1)); k = 1 / np.sqrt(t * t + (1 - t) ** 2); m = .5 + ((m - .5) * t + (d - .5) * (1 - t)) * k
    return cv2.resize(clip(m).astype(np.float32), (lato, lato), interpolation=cv2.INTER_AREA)
def _rumore(): # R: nubi (le stesse di sempre, per la polvere nell'aria), G: chiazze, B: colature in verticale, A: screzi
    def q(a, s): return clip(.5 + a * s)
    nubi = .55 * rumore(330, 1.7, 2, 60) + .4 * rumore(331, 1.1, 20, 90); m = np.dstack([q(nubi, .1), q(rumore(501, 1.9, 2, 40), .2), q(rumore(502, 1.3, 3, 90, ax=.07), .2), q(rumore(503, .7, 12, 200), .2)]); return cv2.resize(m.astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA)
GRANE = [('pietra', lambda: _grana('rock_surface', (.1, .1, .3), kn=2.6, kc=1.6)), ('calce', lambda: _grana('grey_plaster_02', (.55, .05, .36), kn=1.1, kc=.75)), ('fibra', lambda: _grana('fine_grained_wood', gira=1, kn=1.8, kc=1.1)), ('tela', lambda: _grana('hessian_380', (.1, .1, .42), kn=1.5, kc=1.2)), ('grana', lambda: _grana('brown_leather', (.1, .1, .5), kn=1.9, kc=1.2)), ('pori', lambda: _grana('leather_white', (.2, .2, .5), kn=4.5, kc=2.2)), ('graffi', lambda: _graffi()), ('sabbia', lambda: _grana('dirt_floor', (.3, .1, .3), kn=2., kc=1.5)), ('lana', lambda: _grana('caban', (.1, .1, .45), kn=3.6, kc=2.)), ('rumore', _rumore)]
def _graffi():
    s = clip(grigio(leggi('Scratches003', 'opa')) * 1.8); m = leggi('Metal003', 'rough'); m = grigio(m); n = pendenza(-sfuma(s, .6), 5); o = np.dstack([n * .5 + .5, clip(.5 + .3 * s), clip(.5 + .5 * (m - sfuma(m, 40)) * 2 + .25 * s)]); return cv2.resize(o.astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA)
