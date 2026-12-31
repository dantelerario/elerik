# Sceglie dai fogli solo i suoni che il gioco usa davvero e li mette in fila: foglio.wav + foglio.json {nome:[[inizio,durata],…]}
import json,wave,numpy as np
from scipy.signal import resample_poly
SR=44100
SCELTI=dict(
 sfx='swing hit step_g step_s land ugh ughf die dief crow drip creak wind fire thunder level loot heal anvil equip sel ok no growl beastdie hiss wolf breach',
 ambienti='owl dog campana step_w scopa ascia wings gallo',
 battaglia='fendente fendente_p carne cotta piastra critico lama scudo scocca ferraglia urto_fuo urto_omb urto_gel lancio_fuo lancio_omb lancio_gel cura forza pagina monete',
 suoni_n='*')
buf=[]; pos=int(.15*SR); m=np.zeros(pos); m[int(.05*SR):int(.05*SR)+3]=[.6,.95,.6]; buf.append(m); MAP={}
for f,L in SCELTI.items():
    M=json.load(open(f+'.json')); w=wave.open(f+'.wav'); sr=w.getframerate(); z=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768
    for n in (M if L=='*' else L.split()):
        assert n not in MAP,n; MAP[n]=[]
        for a,d in M[n]:
            giro=n in('wind','fire'); y=z[int(a*sr):int((a+d)*sr)]
            if giro: k=int(.06*sr); y=np.concatenate([y[-k:],y,y[:k]])        # i suoni a giro hanno il margine per l'mp3
            if sr!=SR: y=resample_poly(y,SR//100,sr//100)
            k=int(.06*SR) if giro else 0; MAP[n].append([round((pos+k)/SR,4),round((len(y)-2*k)/SR,4)]); buf+=[y,np.zeros(int(.05*SR))]; pos+=len(y)+int(.05*SR)
z=np.concatenate(buf); w=wave.open('foglio.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(z,-1,1)*32767).astype('<i2').tobytes()); w.close()
json.dump(MAP,open('foglio.json','w'),separators=(',',':')); print(round(len(z)/SR,1),'s',len(MAP),'suoni',sum(map(len,MAP.values())),'varianti')
