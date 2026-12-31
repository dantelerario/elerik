# La musica di Elerik. Tutto scritto da zero: nessun tema preso da altri giochi.
#   python3 brani.py [nome…]   →  out/<nome>.wav   (poi fogli.sh fa gli mp3)
from lib import *

# ---------------------------------------------------------------- la chitarra a dodici corde
# Accordatura con la sesta in re. Un accordo è una posizione: sei note, dalla corda grave all'acuta; None = corda ferma.
_=None
POS=dict(
    dm =[38,45,53,57,62,64], # re minore con la nona: il mi acuto resta fermo sotto tutto il giro
    dm2=[38,45,50,57,65,64],
    sib=[_,46,53,57,62,64],
    solm=[43,50,55,58,62,64],
    lab=[_,45,52,58,61,64],  # la maggiore con la nona abbassata: la porta che non si chiude
    la =[_,45,52,57,61,64],
    las=[_,45,52,57,62,64],
    fa =[41,48,53,57,60,64],
    mib=[_,_,51,58,62,67],
    mibb=[39,46,51,58,62,67],
    solb=[43,50,58,62,67,70],
    dod=[37,44,52,55,58,64],
    re5=[38,45,50,57,62,69])
def corda(k,b,d,nota,s,v,g=1.,pan=None,send=None):
    """una corda doppia: le quattro gravi hanno accanto l'ottava, le due acute l'unisono (già nel sintetizzatore)"""
    k.n('chit',b,d,nota,v,pan,send,g=g)
    if s<4: k.n('chit',b+.012*k.bpm/60,d*.8,nota+12,v*.62,(pan if pan is not None else -.12)+.16,send,g=g*.5)
def arpeggio(k,b,giro,trama,passo,v=.55,g=1.,send=None,pan=None):
    """giro: 'dm:6 sib:6 …' ; trama: per ogni passo un indice di corda (0 grave), una tupla (pizzico) o None"""
    for tok in giro.split():
        nome,du=tok.split(':'); du=float(du); P=POS[nome]; n=int(round(du/passo)); ev=[]
        for j in range(n):
            q=trama[j%len(trama)]
            if q is None: continue
            for w,s in enumerate(q if isinstance(q,tuple) else (q,)):
                if s==0: s=next(i for i,x in enumerate(P) if x is not None)   # il basso è sempre la corda più grave della posizione
                if P[s] is None: s=next(i for i in range(s,6) if P[i] is not None)
                ev.append((j*passo+w*.02*k.bpm/60,s))
        for i,(t,s) in enumerate(ev):
            # la corda suona finché non la si ripizzica o non cambia l'accordo
            fine=min([x for x,z in ev[i+1:] if z==s]+[du+.12]); acc=1.2 if t<1e-6 else 1.
            corda(k,b+t,max(.2,fine-t),P[s],s,v*acc*(.86+.2*k.R.random()),g,pan,send)
        b+=du
    return b
def pennata(k,b,nome,d,v=.6,giu=True,largo=.045,g=.8):
    P=[(i,x) for i,x in enumerate(POS[nome]) if x is not None]
    for w,(i,x) in enumerate(P if giu else P[::-1]): corda(k,b+w*largo*k.bpm/60,d-w*largo*k.bpm/60,x,i,v*(1-.05*w),g)
def voce_corda(k,b,txt,v=.6,oct=1,g=.95,pan=.18):
    """una melodia sulla chitarra: ogni nota tiene fino alla successiva"""
    last=1.
    for tok in txt.replace('|',' ').split():
        h,du=re.match(r'^(r|[b#]?-?\d+)(?::([\d.]+))?$',tok).groups(); du=float(du) if du else last; last=du
        if h!='r':
            acc=-1 if h[0]=='b' else 1 if h[0]=='#' else 0; m=k.m(int(h.lstrip('b#')),acc)+12*oct; corda(k,b,du*1.05,m,5,v,g,pan,.36)
        b+=du
    return b

# ---------------------------------------------------------------- il paese sopra la cripta
def malpasso():
    k=Tk('malpasso',126,50,'eol',21,'sala',-19.5,1.05)      # sei ottavi lenti: il battito dell'elenco è l'ottavo
    GA='dm:6 sib:6 solm:6 lab:6 dm:6 fa:6 mib:6 las:3 la:3'; GB='solm:6 solb:6 dm:6 dm2:6 sib:6 mibb:6 lab:6 la:6'
    T1=[0,2,3,4,5,4]; T2=[0,3,(4,5),2,4,3]; T3=[0,2,4,3,5,2,4,3,5,4,3,2]
    FA="r:2 5:3 4:1 | 3:4 2:1 3:1 | 4:3 6:2 5:1 | 5:5 r:1 | r:2 8:3 7:1 | 5:3 7:2 6:1 | 4:3 b2:3 | 2:3 #0:2.6 r:.4"
    FB="6:3 5:1 4:2 | 9:4 8:1 6:1 | 5:3 8:2 5:1 | 3:5 r:1 | 6:2 5:1 3:3 | b5:2 4:1 b2:3 | 4:2 2:1 #0:3 | 2:5 r:1"
    k.air('vento',0,410,380,.75); k.air('rimb',0,410,46,.35)
    # apertura: armonici radi e un basso che non si decide
    for b,s,m in((1,5,76),(4,4,69),(9,5,74),(13,5,75),(16,4,69),(21,5,73)): corda(k,b,5,m,5,.42,.8,.25,.6)
    corda(k,0,11,38,0,.55); corda(k,12,11,39,0,.5); k.n('bassi',0,23,38,.22); k.n('cupa',22,2,50,.22)
    b=24
    arpeggio(k,b,GA,T1,1,.52); k.pad('du',b+24,'1:6 3:6 2o:6 5M:6',.16,57,70,3); b+=48
    arpeggio(k,b,GA,T1,1,.55); k.mel('fla',b,FA,.44,1,g=.62,send=.7); k.raw('gran',b,52,.3,send=.9); k.raw('gran',b+24,50,.34,send=.9); k.pad('bassi',b,'1:6 6:6 4:6 5M:6 1:6 3:6 4:6 5M:6',.2,36,48,1); b+=48
    # seconda idea: il giro si allarga, tamburi lontani
    TA="X.....o...x.|o.....x..o.o"
    arpeggio(k,b,GB,T2,1,.56); k.dr('gran',b,TA,.5,54,4,.36,send=.8); k.dr('bod',b,"..o..o..o.xo",.5,84,8,.24,send=.6); voce_corda(k,b,"r:3 8:2 9:1 | 10:4 9:2 | 8:3 5:3 | 8:6 | 10:3 9:2 8:1 | b9:4 8:1 6:1 | 5:3 b6:3 | #7:6",.5); b+=48
    arpeggio(k,b,GB,T3,.5,.44); k.dr('gran',b,TA,.5,54,4,.42,send=.8); k.dr('bod',b,"x.o..o..o.xo",.5,84,8,.3,send=.6); k.mel('fla',b,FB,.46,1,g=.64,send=.7); k.pad('bassi',b,'4:12 1:12 6:6 2:6 5M:12',.26,36,50,1); k.pad('du',b,'4:12 1:12 6:6 4:6 5M:12',.18,57,71,3); b+=48
    # la crepa: niente giro, solo semitoni e la campana
    c=b; k.n('cupa',c,2,38,.4); k.n('cupa',c+24,2,39,.32); k.n('bord',c,46,38,.16); k.pad('archi',c+6,'1o:12 1o:6',.2,50,63,3,g=.8); k.mel('tagel',c+18,"b2:5 1:4 | #0:3 1:6",.3,0,send=.8)
    for x,n,v in((0,'dod',.42),(9,'dm',.4),(18,'mibb',.42),(27,'dod',.36),(33,'mib',.36)): pennata(k,c+x,n,8,v,x!=18,.11,.75)
    for x,m in((5,76),(7,75),(14,76),(16,73),(24,75),(26,74),(31,79),(39,76),(41,75)): corda(k,c+x,4,m,5,.4,.8,.3,.62)
    k.air('suss',c+4,30,900,.32); k.dr('gran',c,"X.......x...|........o...|X.....o.....|....x.......",1,46,1,.38,send=.95); b+=48
    # ritorno, più nudo
    arpeggio(k,b,GA,T1,1,.5); k.mel('low',b,FA,.4,0,g=.7,send=.6); k.pad('co',b+24,'1:6 3:6 2o:6 5M:6',.16,45,57,3); b+=48
    arpeggio(k,b,GB,T2,1,.5); k.mel('fla',b,FB,.36,1,g=.55,send=.75); k.dr('gran',b,TA,.5,54,3,.3,send=.9); b+=48
    corda(k,b,14,38,0,.5); 
    for x,m in((1,53),(2,57),(3,62),(4,64),(7,76),(10,69)): corda(k,b+x,12,m,3 if m<60 else 5,.4-.02*x,.85,None,.5)
    k.n('cupa',b+6,2,38,.25); k.end=b+14
    return k

# ---------------------------------------------------------------- le cripte, primo bioma
def cripte():
    k=Tk('cripte',54,38,'fri',22,'grotta',-22.5,.95)
    k.air('rimb',0,170,44,1.); k.air('suss',8,34,820,.55); k.air('suss',74,40,1150,.5); k.air('vento',40,60,240,.6)
    k.n('bord',0,150,38,.2)
    for b,d,m,v in((2,13,38,.32),(18,13,39,.3),(34,15,38,.32),(52,14,36,.3),(68,14,37,.3),(86,16,38,.34),(106,14,39,.3),(124,18,38,.32)): k.n('bassi',b,d,m,v)
    for b,m,v in((1,38,.45),(20,45,.25),(41,39,.36),(61,38,.4),(83,44,.26),(101,38,.4),(121,39,.34),(139,38,.42)): k.n('cupa',b,2,m,v)
    # voci che salgono e si pentono
    k.pad('co',10,'1o:7 2:7',.3,38,52,3,g=.9); k.pad('du',30,'2:6 b7:6'.replace('b7','7')+' 1o:7',.2,55,70,3); k.pad('co',62,'1o:8 7:5 2:6 1o:8',.34,38,54,3); k.pad('du',110,'1o:6 2:6 1o:8',.22,57,72,3)
    k.mel('da',44,"5:3 6:2 5:5 | 4:2 b5:3 2:5",.22,2,g=.6,send=1.); k.mel('co',92,"1:3 2:2 1:2 -1:5",.4,0,g=.8,x=0)
    k.n('gola',24,7,38,.26); k.n('gola',98,8,38,.3)
    # la chitarra del paese, sentita da sotto la terra
    for b,P in((36,'dm'),(76,'mibb'),(116,'dod')):
        for j,s in enumerate([0,2,3,4,5,4,3]):
            m=POS[P][s]; 
            if m: corda(k,b+j*.62,4,m,s,.30-.015*j,.7,-.4,.95)
    k.mel('tagel',56,"1:4 2:2 1:3 | 0:3 1:5",.26,1,send=.85); k.mel('tagel',128,"b5:3 4:2 2:3 1:6",.24,1,send=.9)
    # ferro e pietra
    for i in range(16): k.raw('gran',5+i*9.1+k.R.random()*3,k.R.choice([40,44,47]),.18+.18*k.R.random(),send=.95)
    for i in range(9): k.raw('inc',11+i*15.3+k.R.random()*6,k.R.choice([410,530,610]),.05+.05*k.R.random(),pan=k.R.uniform(-.9,.9),send=1.)
    for i in range(26): k.n('ice',3+i*5.4+k.R.random()*3,1,k.m(k.R.choice([1,2,5,6,8,9]))+k.R.choice([36,48]),.10+.10*k.R.random(),pan=k.R.uniform(-.9,.9),send=.95)
    for r in range(5):  # un battito, ogni tanto, che smette appena lo si nota
        b=14+r*29
        for q in range(4): k.raw('bod',b+q*1.5,58,.30-.05*q,pan=.3,send=.7); k.raw('bod',b+q*1.5+.42,54,.2-.04*q,pan=.3,send=.7)
    k.end=150; return k

# ---------------------------------------------------------------- chi guarda la scala
def guardiano():
    k=Tk('guardiano',168,38,'fri',23,'grotta',-16.5,.55)     # sette ottavi
    O="1.:1 1. 2. 1. 4. 3. 2. | 1. 1. 2. 1. b5. 4. 2. | 1. 1. 2. 1. 4. 3. 2. | 0. 0. 2. 0. b5. 4. 2."
    def colpi(b,n,p=1): k.dr('gran',b,"X..X.x. X..X.xx",1,56,n,.8,g=.6); p and k.dr('bod',b,"xoxxoxo xoxxoxx",1,86,n,.45); p and k.dr('rul',b,"....x.. ....x.o",1,170,n,.32)
    def bassi(b,n):
        for i in range(n): k.mel('archi',b+i*28,O,.66,0,x=.7,leg=False,g=.95); k.mel('bassi',b+i*28,"1:3 1:2 1:2 | 1:3 b5:4 | 1:3 1:2 1:2 | 0:3 b5:4",.5,0,g=.75)
    CO='1o:7 2:7 1o:7 7:7'
    b=0; bassi(b,2); colpi(b+28,2,0); b=56
    bassi(b,2); colpi(b,4); k.pad('co',b,CO+' '+CO,.62,45,60,4); b+=56
    bassi(b,2); colpi(b,4); k.mel('ott',b,"5:7 | 6:3 5:4 | 4:7 | b5:3 2:4 | 5:7 | 8:3 7:4 | 6:3 5:2 4:2 | b5:3 4:2 2:2",.62,1,g=.75); k.pad('ca',b,CO+' '+CO,.5,57,72,4); b+=56
    # respiro: solo tamburi e voci
    k.dr('gran',b,"X..x.xx X......",1,50,2,.85,g=.7); k.pad('co',b,'1o:14 2:14',.7,43,58,4); k.n('gola',b,26,38,.5); [corda(k,b+i*3.5,3,m,5,.55,.9,.2,.5) for i,m in enumerate((62,63,69,68,62,63,57,56))]; b+=28
    bassi(b,2); colpi(b,4); k.mel('tagel',b,"5:3 6:2 5:2 | 8:3 9:4 | 8:3 6:2 5:2 | b5:3 4:4 | 5:3 6:2 5:2 | 8:3 b12:4 | 11:3 9:2 8:2 | 6:3 5:4",.72,1,x=.6); k.pad('ca',b,CO+' '+CO,.66,50,69,4); k.mel('ott',b+28,"1:7 2:7 4:7 b5:7",.6,0,g=.7); b+=56
    k.end=b; return k

ALL=[malpasso,cripte,guardiano]
if __name__=='__main__':
    import sys; from multiprocessing import Pool
    w=sys.argv[1:]; L=[f for f in ALL if not w or f.__name__ in w]
    def go(f): return render(f())
    with Pool(2) as p:
        for r in p.imap(go,L): print(json.dumps(r),flush=True)
