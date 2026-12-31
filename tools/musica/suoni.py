# I suoni nuovi di Elerik: ferro della grata, ossa, lamenti, boss, capriola, oggetti. Usa gli attrezzi di fonti/sfx.py.
import re
src=open('sfx.py').read().split('\n'); i=[k for k,l in enumerate(src) if l.startswith('for v in range(4):')][0]
exec('\n'.join(src[:i]))
exec('\n'.join(l for l in src if l.startswith(('def voice','    t=T(d); x=t/d; f=f0','UH=','AF=','def sting','    L=k.t(k.end)+tail'))))
g=np.random.default_rng(37)
def at(L,*q):
    o=np.zeros(int(L*SR))
    for p,y in q: k=int(p*SR); y=np.asarray(y)[:max(0,len(o)-k)]; o[k:k+len(y)]+=y
    return o
def osso(f,d=.16,a=1.): return a*(modal(d,[f,f*2.31,f*3.9,f*5.2],[1,.7,.45,.25],[.022,.014,.009,.006])+bp(nz(d),1800,7000)*ex(d,.003)*.8)
def cassa(x,f=160,Q=3): return x+.6*reso(x,f,Q)
# --- la grata che sale: catena, ferro sulla pietra, il colpo in cima
d=4.2; t=T(d)
gr=tvbp(nz(d),700+260*np.sin(2*np.pi*3.1*t)+160*lo(nz(d),6)*20,5)*(.5+.5*np.clip(np.sin(2*np.pi*(5.2+.3*t)*t),0,1))*np.interp(t,[0,.12,3.3,3.45,d],[0,1,.9,0,0])
cat=[(k*.115+.02*g.random(),modal(.2,[1650+500*g.random(),2900,4700],[1,.6,.4],[.03,.02,.012])*(.35+.3*g.random())+lo(nz(.2),500)*ex(.2,.02)*.4) for k in range(29)]
fi=at(d,(3.42,modal(.78,[68,117,205,402,890,1540],[1.2,1,.7,.5,.3,.2],[.2,.16,.12,.2,.16,.1])*1.6+lo(nz(.78),1500)*ex(.78,.03)*1.6))
add('grata',gr*.9+at(d,*cat)+fi+lo(nz(d),140)*2.2*np.interp(t,[0,.2,3.3,3.6,d],[0,1,1,0,0]),.8,.1)
# --- capriola: stoffa, cuoio, ghiaia, spalla a terra
for v in range(3):
    d=.62; t=T(d); st=bp(nz(d),700,4800)*(gauss(d,.07,.05)+.8*gauss(d,.27,.09)+.5*gauss(d,.47,.05))*(.6+.4*np.abs(lo(nz(d),70)*9).clip(0,1.4))
    add('rotola',st*.8+at(d,(.16,sw(120,52,.2,.5)*ex(.2,.05)*1.2+lo(nz(.2),700)*ex(.2,.04)*1.3),(.40,lo(nz(.2),500)*ex(.2,.035)*1.1))+grains(d,34,1500,5200,.012,lambda t:np.exp(-((t-.24)/.13)**2))*.5,.42,.05)
# --- fiato corto dello scatto finito
for v in range(2): d=.95; add('fiato',tvbp(nz(d),np.interp(T(d),[0,.35,.45,d],[900,1500,1100,700]),1.6)*(gauss(d,.2,.12)+.8*gauss(d,.62,.16)),.2,.1)
# --- ossa: passo, colpo, crollo
for v in range(4): add('ossa_p',at(.24,(.0,osso(900+500*g.random())),(.05+.03*g.random(),osso(1300+600*g.random(),a=.6)),(.0,lo(nz(.2),420)*ex(.2,.02)*.7)),.26)
for v in range(4): add('ossa_c',at(.42,(.0,cassa(osso(520+160*g.random(),.2)+lo(nz(.2),900)*ex(.2,.02)*1.4)),*[(.03+.24*g.random(),osso(900+1400*g.random(),a=.35)) for _ in range(5)]),.62)
for v in range(3): add('ossa_m',at(1.35,(.0,cassa(osso(430,.3,1.4)+lo(nz(.3),700)*ex(.3,.04)*1.6)),*[(.05+abs(.42*g.standard_normal()),osso(620+1600*g.random(),a=.25+.6*g.random())) for _ in range(30)],(.35,lo(nz(.4),400)*ex(.4,.06)*1.2)),.62,.15)
# --- chi è rimasto sotto: lamenti, attacchi, morte
MO=[(420,4,1),(880,5,.55),(2300,7,.12)]
for v,(a,b,d) in enumerate(((98,72,1.5),(84,96,1.7),(112,70,1.25))): t=T(d); add('lamento',voice(d,a,b,MO,.55,.05,.25,.5)*(.8+.2*np.sin(2*np.pi*(4+v)*t))+bp(nz(d),500,1800)*np.sin(np.pi*t/d)**2*.12,.34,.15)
for v,(a,b,d) in enumerate(((150,95,.55),(130,170,.5),(165,88,.62))): add('assale',voice(d,a,b,[(620,3,1),(1250,4,.8),(2700,6,.35)],.8,.09,.03,.2)*(.7+.3*np.sin(2*np.pi*(31+4*v)*T(d))),.46,.08)
for v,(a,b,d) in enumerate(((140,52,1.1),(120,46,1.3))): add('trapassa',voice(d,a,b,MO,.7,.08,.02,.7)*(.7+.3*np.sin(2*np.pi*(23-6*T(d))*T(d))),.44,.2)
# --- il guardiano: ruggito, passo, colpo a terra, morte
def rug(d,a,b): t=T(d); return voice(d,a,b,[(300,3,1.2),(640,4,.9),(1450,4,.5),(2600,6,.2)],1.0,.14,.10,d*.45)*(.6+.4*np.sin(2*np.pi*27*t+3*np.sin(2*np.pi*2.2*t)))+.5*voice(d,a*.5,b*.5,[(180,2.5,1),(420,4,.6)],.4,.1,.1,d*.45)
for v in range(2): add('ruggito',rug(1.9+.3*v,86-8*v,54),.8,.25)
for v in range(3): d=.7; add('passone',sw(72,34,d,.5)*ex(d,.13)*1.6+lo(nz(d),700)*ex(d,.05)*1.2+grains(d,14,900,3600,.02,lambda t:np.exp(-t/.14))*.35,.6,.1)
for v in range(2): d=1.5; add('schianto',sw(88,28,d,.45)*ex(d,.3)*1.7+lo(nz(d),900)*ex(d,.08)*1.6+modal(d,[63,101,166,290],[1,.8,.6,.4],[.24,.18,.12,.08])+grains(d,80,600,4200,.03,lambda t:np.exp(-t/.3))*.8,.95,.2)
d=3.6; add('cade_boss',at(d,(0,rug(2.0,92,34)*.9),(1.35,sw(80,26,1.8,.45)*ex(1.8,.4)*2+lo(nz(1.8),700)*ex(1.8,.12)*1.6+grains(1.8,120,500,3800,.035,lambda t:np.exp(-t/.4)))),.9,.3)
# --- vita bassa, cura, oggetti a terra
d=1.0; add('cuore',at(d,(.02,sw(74,42,.2,.6)*ex(.2,.05,.008)*1.3),(.27,sw(66,38,.24,.6)*ex(.24,.05,.008))),.55)
for v in range(2): add('sorso',at(.9,*[(.05+.17*i+.02*g.random(),sw(210+40*i,430+70*i,.1)*ex(.1,.035)+lo(nz(.1),900)*ex(.1,.02)*.5) for i in range(4)],(.72,tvbp(nz(.17),np.linspace(1500,900,int(.17*SR)),2)*.25)),.36)
def tintin(f,n,d,q=.28): return at(d,*[(.055*i,modal(d-.055*i,[f*r for r in(1,2.76,5.4)],[1,.4,.15],[q,q*.5,q*.25])*(1-.12*i)) for i in range(n)])
add('cade_1',at(.6,(0,modal(.4,[1350,2210,3580],[1,.6,.4],[.06,.04,.03])+lo(nz(.4),700)*ex(.4,.03)),(.13,modal(.3,[1420,2300],[.4,.3],[.04,.03]))),.34)
add('cade_2',tintin(1244,2,.9)+at(.9,(0,lo(nz(.3),700)*ex(.3,.03)*.7)),.32,.1)
add('cade_3',tintin(1480,3,1.4,.4)+at(1.4,(0,lo(nz(.3),700)*ex(.3,.03)*.7)),.34,.2)
d=2.6; add('cade_4',tintin(1108,5,d,.7)+.5*sum(np.sin(2*np.pi*f*T(d))*np.interp(T(d),[0,.3,1,d],[0,.4,.25,0]) for f in(277,415,554,831)),.4,.4)
# --- la scala: aria che risale da sotto e un colpo lontano
d=3.4; t=T(d); add('scala',tvbp(nz(d),np.interp(t,[0,1.6,d],[620,240,150]),1.4)*np.interp(t,[0,.7,2.2,d],[0,1,.6,0])*1.6+at(d,(1.9,sw(60,30,1.4,.5)*ex(1.4,.35)*1.6))+lo(nz(d),110)*3*np.interp(t,[0,1,2.6,d],[0,1,.7,0]),.6,.4)
# --- avviso d'area: aria che si tende
d=1.1; t=T(d); add('monito',tvbp(nz(d),np.interp(t,[0,d],[180,900]),4)*(t/d)**1.4*1.6+np.sin(2*np.pi*np.cumsum(np.interp(t,[0,d],[55,110]))/SR)*(t/d)**2,.34,.04)
# --- magia che mancava: fulmine e luce; la balestra; i forzieri; un oggetto raro che cade
def scossa(d,f,k): t=T(d); return np.sign(np.sin(2*np.pi*f*t+6*np.sin(2*np.pi*(37+20*k)*t)))*(.5+.5*np.sign(lo(nz(d),90)))*bp(nz(d),1800,9000)
for v in range(3): d=.95; add('urto_spi',hi(nz(d),1400)*ex(d,.012)*2.2+scossa(d,118+30*v,g.random())*ex(d,.13)*1.1+grains(d,46,2600,9000,.008,lambda t:np.exp(-t/.2))*.8+sw(150,46,d,.5)*ex(d,.07)*1.5+lo(nz(d),500)*ex(d,.05)*.9,.62,.12)
for v in range(2): d=.6; t=T(d); add('lancio_spi',scossa(d,210+50*v,.5)*np.interp(t,[0,.05,.22,d],[0,.5,1,0])*.9+tvbp(nz(d),np.interp(t,[0,.2,d],[900,5200,2400]),3)*np.interp(t,[0,.18,.26,d],[0,1,.4,0]),.4,.08)
for v in range(2): d=1.0; t=T(d); add('lancio_luc',at(d,*[(.045*i,modal(d-.045*i,[f,f*2.01,f*3.02],[1,.35,.12],[.3,.16,.08])*.5) for i,f in enumerate((587*(1+.12*v),740*(1+.12*v),880*(1+.12*v),1175*(1+.12*v)))])+tvbp(nz(d),np.interp(t,[0,.25,d],[1200,4200,2600]),2)*np.interp(t,[0,.12,d],[0,.35,0]),.34,.2)
for v in range(2): d=1.3; add('urto_luc',at(d,(0,modal(d,[440,659,880,1318,1760],[1,.8,.6,.35,.2],[.36,.3,.22,.14,.09])*.6),(0,hi(nz(.5),2400)*ex(.5,.05)*.8),(0,sw(180,70,.5,.5)*ex(.5,.07)*1.3+lo(nz(.5),700)*ex(.5,.05)))+grains(d,30,3200,9000,.02,lambda t:np.exp(-t/.4))*.35,.5,.2)
for v in range(3): d=.42; add('balestra',at(d,(0,osso(380+40*v,.2,1.2)+lo(nz(.2),1100)*ex(.2,.014)*1.7),(.004,modal(.38,[146+12*v,293,611],[1,.5,.2],[.07,.04,.02])*.9),(.012,bp(nz(.3),900,3600)*ex(.3,.03)*.5)),.5,.05)
d=1.5; t=T(d); add('forziere',at(d,(0,modal(.4,[820,1730,2950],[1,.6,.4],[.05,.03,.02])*.7+lo(nz(.4),800)*ex(.4,.03)),(.14,tvbp(nz(.7),np.interp(T(.7),[0,.35,.7],[420,760,560]),9)*np.interp(T(.7),[0,.1,.55,.7],[0,1,.7,0])*(.5+.5*np.sign(np.sin(2*np.pi*(26+18*T(.7))*T(.7))))*1.3),(.82,cassa(lo(nz(.5),420)*ex(.5,.06)*2.4,110,3))),.55,.12)
d=2.2; add('raro',at(d,*[(.09*i,modal(d-.09*i,[f,f*2.0,f*3.01,f*4.2],[1,.42,.2,.08],[.7,.4,.22,.12])*(.8-.06*i)) for i,f in enumerate((440,659.3,880,1108.7,1318.5))])+grains(d,26,4200,10000,.03,lambda t:np.interp(t,[0,.3,1.4],[0,1,0]))*.2,.4,.4)
# --- motivi brevi: guardiano desto, guardiano caduto, scoperta del livello
k=Tk('a',100,38,'fri',2); k.pad('co',0,"1o:3",.8,38,55,4); k.pad('ca',.05,"2:2.6",.6,50,64,3); k.raw('gran',0,44,1.); k.raw('gran',.02,56,.8); k.n('cupa',0,2,38,.7); sting('desto',k,2.2,.7,.7)
k=Tk('a',84,50,'eol',2); [k.n('chit',b,2.5,m,.6) for b,m in((0,38),(.1,45),(.2,50),(.3,57),(.4,62),(.5,66),(1.2,74))]; k.pad('ca',.4,"1:3",.5,50,66,3); k.n('cupa',0,2,38,.6); sting('vinto',k,2.6,.6,.6)
k=Tk('a',70,50,'eol',2); [k.n('chit',b,2.5,m,.5) for b,m in((0,38),(.12,53),(.24,57),(.36,64))]; k.n('cupa',0,2,26+12,.4); sting('sotto',k,2.4,.4,.7)
gap=np.zeros(int(.06*SR)); MAP={}; buf=[]; pos=0
for n,L in OUT.items():
    MAP[n]=[]
    for y in L: MAP[n].append([round(pos/SR,4),round(len(y)/SR,4)]); buf+=[y,gap]; pos+=len(y)+len(gap)
z=np.concatenate(buf); assert not np.isnan(z).any(); w=wave.open('suoni_n.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(z,-1,1)*32767).astype('<i2').tobytes()); w.close(); json.dump(MAP,open('suoni_n.json','w')); print(len(z)/SR,'s',len(MAP),'suoni nuovi')
