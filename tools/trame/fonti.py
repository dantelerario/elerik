"""Le scansioni da cui nascono le materie: dove stanno, chi le ha fatte, quanto misurano dal vero. Tutte CC0 (pubblico dominio).
   python3 fonti.py        scarica in fonti/ ciò che manca
   python3 fonti.py elenco la tabella per il README"""
import os, sys, json, subprocess, zipfile; from concurrent.futures import ThreadPoolExecutor
QUI = os.path.dirname(os.path.abspath(__file__)); DOVE = os.environ.get('FONTI', os.path.join(QUI, 'fonti'))
PH, ACG = 'Poly Haven', 'ambientCG'; RT = 'Rob Tuytel'; AK = 'Amal Kumar'; CM = 'colormass, Rico Cilliers'; LD = 'Lennart Demes'
# nome: (sito, autore, che cosa se ne fa)
FONTI = {
  'sandstone_blocks_05': (PH, RT, 'conci'), 'white_sandstone_blocks_02': (PH, RT, 'conci consumati'), 'medieval_blocks_05': (PH, RT, 'pietrame'), 'stone_wall': (PH, 'Dario Barresi, Charlotte Baglioni', 'pietrame a secco'), 'castle_brick_02_red': (PH, RT, 'mattoni'),
  'rock_tile_floor': (PH, 'Charlotte Baglioni', 'basole'), 'rock_boulder_dry': (PH, 'Dimitrios Savva, Rico Cilliers', 'lastre della piazza'), 'monastery_stone_floor': (PH, AK, 'lastre irregolari'), 'cobblestone_floor_08': (PH, RT, 'acciottolato'),
  'grey_plaster_02': (PH, RT, 'intonaco'), 'rough_plaster_broken': (PH, RT, 'intonaco che si stacca'),
  'brown_planks_03': (PH, RT, 'assi'), 'rough_wood': (PH, RT, 'travi'), 'fine_grained_wood': (PH, RT, 'fibra del legno'), 'roof_slates_02': (PH, RT, 'scandole'), 'bark_brown_02': (PH, RT, 'corteccia'), 'clay_roof_tiles_02': (PH, AK, 'coppi'),
  'dry_ground_rocks': (PH, RT, 'terra'), 'brown_mud_03': (PH, RT, 'fango'), 'ganges_river_pebbles': (PH, AK, 'ghiaia'), 'forrest_ground_01': (PH, RT, 'prato'),
  'rock_face_03': (PH, 'Dario Barresi, Rico Cilliers', 'roccia'), 'sandstone_cracks': (PH, RT, 'pietra lavorata'), 'medieval_wall_01': (PH, RT, 'osso'), 'rock_surface': (PH, AK, 'grana della pietra'), 'dirt_floor': (PH, 'eye-candy.xyz', 'grana della terra'),
  'hessian_380': (PH, CM, 'panno'), 'caban': (PH, CM, 'lana'), 'leather_white': (PH, RT, 'pori della pelle'), 'brown_leather': (PH, RT, 'grana del cuoio, pellaccia delle bestie'), 'fabric_leather_02': (PH, RT, 'cuoio'),
  'Chainmail004': (ACG, LD, 'maglia di ferro'), 'Metal003': (ACG, LD, 'acciaio'), 'Scratches003': (ACG, LD, 'graffi'), 'Metal022': (ACG, LD, 'ferro arrugginito'), 'Marble020': (ACG, LD, 'marmo'), 'Moss002': (ACG, LD, 'muschio'), 'Snow006': (ACG, LD, 'neve'), 'ThatchedRoof001A': (ACG, LD, 'paglia'),
}
def prendi(u, o=None):
    r = subprocess.run(['curl', '-sSL', '--fail', '-m', '240', '--retry', '2', u] + (['-o', o] if o else []), capture_output=True); return r.stdout if r.returncode == 0 else None
def scarica(n):
    d = f'{DOVE}/{n}'; os.makedirs(d, exist_ok=True)
    if any(f.startswith('nor_') for f in os.listdir(d)): return
    if FONTI[n][0] == PH:
        j = json.loads(prendi(f'https://api.polyhaven.com/files/{n}'))
        for m, K in (('diff', ('Diffuse', 'diff', 'col')), ('nor', ('nor_gl',)), ('rough', ('Rough', 'rough')), ('disp', ('Displacement', 'disp')), ('ao', ('AO',))):
            k = next((k for k in K if k in j), None) or next((k for k in j if k.lower().startswith(m)), None)
            if k: f = j[k]['2k']; e = next(x for x in (('png', 'jpg') if m == 'disp' else ('jpg', 'png')) if x in f); prendi(f[e]['url'], f'{d}/{m}_2k.{e}')
    else:
        for ris in ('2K', '1K'):
            if prendi(f'https://ambientcg.com/get?file={n}_{ris}-JPG.zip', f'{d}/z.zip') is None: continue
            with zipfile.ZipFile(f'{d}/z.zip') as z:
                for i in z.namelist():
                    for a, b in (('Color', 'diff'), ('NormalGL', 'nor'), ('Roughness', 'rough'), ('Displacement', 'disp'), ('AmbientOcclusion', 'ao'), ('Opacity', 'opa')):
                        if i.endswith(f'_{a}.jpg'): open(f'{d}/{b}_{ris.lower()}.jpg', 'wb').write(z.read(i))
            os.remove(f'{d}/z.zip'); break
def pagina(n): return f'https://polyhaven.com/a/{n}' if FONTI[n][0] == PH else f'https://ambientcg.com/view?id={n}'
if __name__ == '__main__':
    if sys.argv[1:] == ['elenco']: print('| Materiale | Fonte | Autore | Nel gioco |\n| --- | --- | --- | --- |\n' + '\n'.join(f'| [{n}]({pagina(n)}) | {s} | {a} | {u} |' for n, (s, a, u) in FONTI.items()))
    else:
        with ThreadPoolExecutor(4) as P: list(P.map(scarica, FONTI))
        print('pronte', len(FONTI), 'scansioni in', DOVE)
