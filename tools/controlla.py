"""Controllo prima di pubblicare. Ogni modulo sta nell'elenco di index.html ed è raggiungibile dal gioco; nessuna chiave e nessun nome di Brumaferro è rimasto."""
import glob, os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
S = {os.path.basename(f)[:-3]: open(f, encoding='utf8').read() for f in glob.glob(R + '/js/*.js')}
html = open(R + '/index.html', encoding='utf8').read()
elenco = set(re.search(r"for \(const m of '([^']+)'", html).group(1).split())
ATTESA = {'nav'}  # moduli del motore copiati, che servono da una fase successiva
err = [f'fuori da index.html: {m}' for m in S if m not in elenco] + [f'in elenco ma senza file: {m}' for m in elenco - set(S)]
visti, coda = set(), ['main', 'worker']
while coda:
    m = coda.pop()
    if m in visti or m not in S: continue
    visti.add(m); coda += re.findall(r"from '\./([\w-]+)\.js", S[m]) + re.findall(r"import(?:\(| )'\./([\w-]+)\.js", S[m])
err += [f'mai collegato al gioco: {m}' for m in S if m not in visti | ATTESA]
# ogni nome importato deve esistere nel modulo da cui arriva
def nomi(t): return set(re.findall(r'export\s+(?:async\s+)?(?:function\*?|class|const|let|var)\s+([\w$]+)', t)) | {n.strip().split(' as ')[-1].strip() for g in re.findall(r'export\s*\{([^}]*)\}', t) for n in g.split(',') if n.strip()} | {n for d in re.findall(r'export\s+(?:const|let|var)\s+([^;\n]+)', t) for n in re.findall(r'(?:^|,)\s*([\w$]+)\s*=', d)}
E = {m: nomi(t) for m, t in S.items()}
for m, t in S.items():
    for g, da in re.findall(r"import\s*(?:\w+\s*,\s*)?\{([^}]*)\}\s*from '\./([\w-]+)\.js", t):
        for n in g.split(','):
            n = n.strip().split(' as ')[0].strip()
            if n and da in E and n not in E[da]: err.append(f'{m} importa da {da} un nome che non esiste: {n}')
# le regole devono girare anche sul server: niente grafica, niente pagina
for m in ('doti', 'ostacoli', 'moto', 'armi', 'mosse', 'poteri', 'oggetti', 'livello', 'piante', 'nemici'):
    if re.search(r"three|gfx|\bdocument\b|\bwindow\b|localStorage", S[m]): err.append(f'regola che tocca la pagina o la grafica: {m}')
VIETATI = r'brumaferro|\b(gaelt|saxe|suth|fomor|selkar|wode|niht|jotun|ulfhed|luacra|fearn|aelf|dverg|nisse|d[uú]nmorra|wealdmere|skarnheim|nerofondo|hersir|cantaossa|sidhe)\b'
for m, s in {**S, 'index.html': html}.items():
    if m in ('testa', 'mano', 'marcia'): continue  # dati codificati
    for q in re.findall(VIETATI, s, re.I): err.append(f'nome di Brumaferro in {m}: {q}')
    for k in re.findall(r"(?:local|session)Storage\.\w+\(['\"]([^'\"]+)", s):
        if not k.startswith('elerik:'): err.append(f'chiave del browser senza prefisso in {m}: {k}')
print('\n'.join(err) or f'tutto collegato: {len(S)} moduli'); sys.exit(bool(err))
