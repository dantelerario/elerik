// Motore visivo: materiali dipinti, cielo, nebbia, post-elaborazione.
import * as THREE from 'three';
import { comprimi } from './comprime.js';
export { THREE };

export const U = { // uniformi condivise da tutti i materiali
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(.4, .5, .3).normalize() }, uSunCol: { value: new THREE.Color(1, .8, .6) },
  uFogA: { value: new THREE.Color(.2, .22, .28) }, uFogB: { value: new THREE.Color(.7, .5, .35) }, uFogP: { value: new THREE.Vector4(.004, .06, 0, .02) },
  uInvV: { value: new THREE.Matrix3() }, uWind: { value: new THREE.Vector2(.8, .5) }, uCam: { value: new THREE.Vector3() }, uRim: { value: new THREE.Color(.4, .5, .7) }, uWet: { value: 0 },
  uTexC: { value: null }, uTexN: { value: null }, uTexM: { value: null }, uTexD: { value: null }, uDet: { value: 1 }, uSnow: { value: 0 }, uNite: { value: 0 }, uCamD: { value: 7 }, uRain: { value: 0 }, uSkyT: { value: new THREE.Color(.3, .35, .4) }, uAmb: { value: new THREE.Color(1, 1, 1) }, uShd: { value: 0 }, uPud: { value: 0 }, uHaze: { value: 0 }, uLM: { value: null }, uLMp: { value: new THREE.Vector4() }, uLMh: { value: new THREE.Vector2() },
  uPom: { value: 1 }, uDng: { value: 0 }, uFill: { value: new THREE.Color(.2, .2, .2) }, uRimK: { value: 1 }, // solo personaggi: luce di riempimento e forza del contorno, legate all'ora (env.js)
};
export const NOISE_GLSL = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}`;
export const FOG_GLSL = `
uniform vec3 uFogA,uFogB,uSun; uniform vec4 uFogP;
vec3 fogTint(vec3 rd){ float s=max(dot(rd,normalize(vec3(uSun.x,uSun.y*.5,uSun.z))),0.); return mix(uFogA,uFogB,pow(s,5.)*.85+.1*s); }
vec3 applyFog(vec3 c,vec3 ro,vec3 wp){ vec3 d=wp-ro; float L=length(d); vec3 rd=d/max(L,.001);
  float f=1.-exp(-pow(L*uFogP.x,1.45)); float b=uFogP.y; float y0=ro.y-uFogP.z; float ry=abs(rd.y)<.001?.001:rd.y;
  float h=uFogP.w*exp(-max(y0,-8.)*b)*(1.-exp(-L*ry*b))/(ry*b); f=1.-(1.-f)*exp(-max(h,0.)); return mix(c,fogTint(rd),clamp(f,0.,1.)); }`;
THREE.ShaderChunk.fog_pars_vertex = `varying vec3 vFogV;`;
THREE.ShaderChunk.fog_vertex = `vFogV = mvPosition.xyz;`;
THREE.ShaderChunk.fog_pars_fragment = `varying vec3 vFogV; uniform mat3 uInvV;` + FOG_GLSL;
THREE.ShaderChunk.fog_fragment = `gl_FragColor.rgb = applyFog(gl_FragColor.rgb, cameraPosition, cameraPosition + uInvV * vFogV);`;

// le nuvole passano anche sul terreno: ombra morbida sulla sola luce diretta
THREE.ShaderChunk.fog_pars_fragment += `
uniform float uShd; float csh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float csv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(csh(i),csh(i+vec2(1,0)),f.x),mix(csh(i+vec2(0,1)),csh(i+vec2(1,1)),f.x),f.y);} uniform float uTimeC;
float cloudSh(){ vec3 q=cameraPosition+uInvV*vFogV; vec2 p=(q.xz+uSun.xz/max(uSun.y,.25)*(140.-q.y))*.0105+uTimeC*vec2(.021,.012); float n=csv(p)*.62+csv(p*2.3+7.)*.38; return 1.-uShd*smoothstep(.42,.68,n); }`;
// sotterranei: la luce di torce, bracieri e bagliori viene da una mappa vista dall'alto (luce.js)
// un fuoco è grande quanto una mano, non un punto: chi gli sta a ridosso non diventa bianco
THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace('max( pow( lightDistance, decayExponent ), 0.01 )', '( pow( lightDistance, decayExponent ) + 1.1 )');
THREE.ShaderChunk.fog_pars_fragment += `uniform sampler2D uLM; uniform vec4 uLMp; uniform vec2 uLMh; uniform float uDng;
vec3 lmLight(vec3 nv,out vec3 l,out vec3 c0){ vec3 p=cameraPosition+uInvV*vFogV, n=normalize(uInvV*nv); vec2 uv=(p.xz+n.xz*.9)*uLMp.x+.5; float e=uLMp.y; vec4 t=texture2D(uLM,uv); vec3 c=t.rgb; c*=c; p.y-=uLMh.x+t.a*uLMh.y; const vec3 w=vec3(.4,.4,.2);
 vec2 g=vec2(dot(texture2D(uLM,uv+vec2(e,0.)).rgb-texture2D(uLM,uv-vec2(e,0.)).rgb,w),dot(texture2D(uLM,uv+vec2(0.,e)).rgb-texture2D(uLM,uv-vec2(0.,e)).rgb,w));
 l=normalize(vec3(g.x*7.,clamp((2.6-p.y)*.35,-1.,1.)+.02,g.y*7.)); float h=(p.y-2.)/5.4; c0=c*uLMp.z*exp(-h*h); c0/=1.+.3*max(c0.r,c0.b); return c0*(.2+1.16*max(dot(n,l),0.)); }`;
THREE.ShaderChunk.lights_fragment_end += `
{ if(uLMp.z>0.){ vec3 _l,_c; reflectedLight.directDiffuse+=lmLight(normal,_l,_c)*material.diffuseColor*RECIPROCAL_PI*14.;
  #ifdef RE_IndirectSpecular
   vec3 _lv=normalize((viewMatrix*vec4(_l,0.)).xyz); float _nl=max(dot(normal,_lv),0.); reflectedLight.directSpecular+=_c*_nl*BRDF_GGX(_lv,geometryViewDir,normal,material)*1.7;
   if(uDng>0.) reflectedLight.indirectSpecular*=mix(vec3(1.),_c*1.5+.12,uDng);
  #endif
 } }`;
THREE.ShaderChunk.lights_fragment_end += `
{ float _cs=cloudSh(); reflectedLight.directDiffuse*=_cs; reflectedLight.directSpecular*=_cs; }`;
U.uTimeC = U.uTime;
export function patch(m, fn, key) { m.fog = true; m.onBeforeCompile = s => { for (const k in U) s.uniforms[k] = U[k]; fn && fn(s); }; m.customProgramCacheKey = () => key || m.type + (fn ? fn.toString().length : 0); return m; }

// ---------- strati ----------
// uno per materia, nell'ordine di tools/trame/materie.py: [ripetizioni al metro, forza del rilievo, profondità in metri per la parallasse, corsi che scorrono, con chi si mescola, grana, grane al metro, suo rilievo, suo colore]
// corsi: ogni fila di piastrelle slitta di lato per conto suo. Mescolarsi: a chiazze si passa a una copia specchiata della stessa materia, o di un'altra, e il passaggio segue le altezze. Così un muro lungo non si ripete
const PIE = 0, CAL = 1, FIB = 2, TEL = 3, GRA = 4, POR = 5, GRF = 6, SAB = 7, LAN = 8, RUM = 9; // grane, nell'ordine di GRANE
const STRATI = [
  [2.2, 1, 0, 0, -1, POR, 6.5, 1.1, .8], [2.6, .8, 0, 0, -1, TEL, 6.5, .75, .5], [1.9, .95, 0, 0, -1, GRA, 6, .6, .45], [4.6, 1, 0, 0, -1, GRF, 5, .3, .3], [1.5, .8, 0, 0, -1, GRF, 3.6, .6, .5], [2.2, .8, 0, 0, -1, LAN, 9, .4, .5], /* pelle, panno, cuoio, maglia, metallo, pelo */
  [.62, 1, .014, 0, -1, FIB, 2.1, .7, .7], [.36, 1, .06, 1, -1, PIE, 2.3, .6, .55], [.5, 1, .05, 0, 8, FIB, 2, 0, 0], [.5, 1, .035, 0, -1, FIB, 2, 0, 0], [.42, 1, .008, 0, 30, CAL, 1.7, .6, .5], [.7, 1, .05, 0, -1, PIE, 2, .3, .3], [.42, 1, .025, 0, 12, SAB, 1.9, .5, .5], [.33, 1, .03, 0, 13, SAB, 1.7, .6, .6], [.3, 1, .12, 0, 14, PIE, 1.5, .8, .7], [.3, 1, 0, 0, 15, SAB, 2, .2, .1], /* assi, conci, paglia, scandole, intonaco, corteccia, zolla, terra, roccia, neve */
  [.46, 1, .045, 0, 16, PIE, 2.3, .55, .5], [.6, 1, .03, 0, 17, PIE, 3, .4, .3], [1.1, .55, 0, 0, -1, PIE, 4.5, .15, .2], [.85, 1, .016, 0, -1, FIB, 1.9, .7, .7], [.4, 1, .05, 1, -1, PIE, 2.5, .5, .45], [.5, 1, .035, 1, -1, PIE, 3.1, .5, .45], [.42, 1, .08, 0, 31, PIE, 2.2, .6, .55], [.27, 1, .1, 0, -1, PIE, 2.9, .45, .45], [.5, 1, .05, 0, 24, PIE, 2.7, .5, .45], [.6, 1, .008, 0, 25, PIE, 2.4, .5, .5], [.3, .6, 0, 0, 26, PIE, 1, 0, .1], [.42, 1, .05, 0, 27, SAB, 1.9, .5, .5], [.8, .9, 0, 0, -1, GRF, 3, .5, .5], [.7, 1, .04, 0, 29, SAB, 3, .3, .3], /* lastre, ghiaia, osso, travi, basole, mattoni, pietrame, coppi, acciottolato, concia, marmo, fango, ferro, muschio */
  [.36, 1, .02, 0, 30, CAL, 1.7, .6, .5], [.45, 1, .08, 0, 31, PIE, 2.2, .6, .55], [.4, 1, .05, 1, -1, PIE, 2.3, .6, .5], [.42, 1, .008, 0, -1, PIE, 2.3, .5, .45], [1.15, .9, 0, 0, -1, GRA, 3.2, .7, .6], /* intonaco scrostato, pietrame a secco, conci consumati, lastra, pellaccia */
], NS = STRATI.length;
// le due tabelle viaggiano come uniformi, non come costanti nello shader: Direct3D ricopia una tabella costante per ogni punto disegnato, e su una scheda integrata costava un terzo del fotogramma.
// Nel quarto numero della prima stanno insieme la materia con cui ci si mescola (più uno) e, come mezzo, i corsi che scorrono
const TAB = { QA: { value: STRATI.map(x => new THREE.Vector4(x[0], x[1], x[2], x[4] + 1 + x[3] * .5)) }, QG: { value: STRATI.map(x => new THREE.Vector4(...x.slice(5, 9))) } };
let lato = 0, strette = false; // lato delle materie; strette: caricate in forma compressa
// tN legge tutto; tN2 il solo rilievo, e con le trame compresse prende ruvidità e ombra da una lettura già fatta
export const LEGGE_N = () => `uniform sampler2DArray uTexM; ${strette ? `vec4 tN(vec3 u,vec2 x,vec2 y){ return vec4(textureGrad(uTexN,u,x,y).rg,textureGrad(uTexM,u,x,y).rg); } vec4 tN2(vec3 u,vec2 x,vec2 y,vec2 m){ return vec4(textureGrad(uTexN,u,x,y).rg,m); }`
  : 'vec4 tN(vec3 u,vec2 x,vec2 y){ return textureGrad(uTexN,u,x,y); } vec4 tN2(vec3 u,vec2 x,vec2 y,vec2 m){ return textureGrad(uTexN,u,x,y); }'}`;
export function uber(o = {}) { // o.uv: coordinate esplicite; o.rim: contorno; o.frag, o.lights, o.out: aggiunte dopo il colore, dopo le luci e in uscita; o.metal: quanto metallo resta
  const m = new THREE.MeshStandardMaterial({ side: o.side || THREE.FrontSide, transparent: !!o.transparent });
  const rim = o.rim ?? .5;
  patch(m, s => {
    Object.assign(s.uniforms, TAB, o.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aCol; attribute vec4 aMat; ${o.cur ? 'attribute vec2 aCur;' : ''} ${o.uv ? 'attribute vec2 aUv; varying vec2 vUvx; varying vec3 vVO;' : ''} varying vec4 vCol; varying vec4 vMat; varying vec3 vOP; varying vec3 vON; varying vec3 vAx; varying vec3 vAy; flat varying int vLay; uniform float uTime; uniform vec2 uWind; ${o.vertPars || ''}`)
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
vCol=aCol; vCol.rgb=pow(vCol.rgb,vec3(2.2)); vMat=vec4(aMat.yzw,${o.cur ? 'aCur.x-aCur.y' : '0.'}); vLay=int(aMat.x*255.+.5);  vOP=position; vON=normal; vec3 _ax=vec3(1,0,0),_ay=vec3(0,1,0); ${o.uv ? 'vUvx=aUv; vVO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;' : ''}
#ifdef USE_SKINNING
 mat3 _sk=mat3(bindMatrixInverse*skinMatrix*bindMatrix); _ax=_sk*_ax; _ay=_sk*_ay;
#endif
#ifdef USE_INSTANCING
 _ax=mat3(instanceMatrix)*_ax; _ay=mat3(instanceMatrix)*_ay;
#endif
vAx=normalize(normalMatrix*_ax); vAy=normalize(normalMatrix*_ay);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${o.cloth ? 'float _w=clamp(aUv.y,0.,1.); vec3 _wp=(modelMatrix*vec4(position,1.)).xyz; float _p=dot(_wp,vec3(.9,.4,.7)); transformed+=normal*(sin(uTime*2.6+_p*2.2)*.16+sin(uTime*4.7+_p*4.1)*.07)*_w;' : ''}${o.vert || ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uTexC,uTexN,uTexD; uniform vec3 uRim,uSunCol,uFill; uniform float uRimK; uniform float uTime,uSnow,uNite,uWet,uPom,uDet;
varying vec4 vCol; varying vec4 vMat; varying vec3 vOP; varying vec3 vON; varying vec3 vAx; varying vec3 vAy; flat varying int vLay; ${o.uv ? 'varying vec2 vUvx; varying vec3 vVO;' : ''}
uniform vec4 QA[${NS}],QG[${NS}];
${LEGGE_N()}
vec3 dN; vec3 gN; float dR,dA=1.,gMe=1.; ${o.fragPars || ''}`)
      .replace('#include <color_fragment>', `
{ vec4 A=QA[vLay],gq=QG[vLay]; float sc=A.x,bp=A.y; vec3 on=normalize(vON); vec4 t; float L=float(vLay);
${o.uv ? `vec2 m=vUvx,mx=dFdx(m),my=dFdy(m),u=m*sc,ux=mx*sc,uy=my*sc; vec3 dp1=dFdx(vOP),dp2=dFdy(vOP); float D=length(vVO);
 // base tangente ricavata dalle coordinate: vale per ogni faccia, comunque sia stesa la trama
 vec3 q1=cross(dp2,on),q2=cross(on,dp1); vec3 T=q1*mx.x+q2*my.x,Bt=q1*mx.y+q2*my.y; float im=inversesqrt(max(max(dot(T,T),dot(Bt,Bt)),1e-20)); T*=im; Bt*=im;
 if(fract(A.w)>.25){ float r=floor(u.y); u.x+=fract(sin(r*12.9898+4.1)*437.5453); }
 // la seconda copia: specchiata, spostata, scelta a chiazze larghe qualche metro
 int l2=uDet>.5?int(A.w)-1:-1; float mk=-1.,gi=1.,go=-1.,sd=sc,L2=L; vec2 v2=u;
 if(l2>=0){ mk=(textureLod(uTexD,vec3(m*.083+.31,${RUM}.),1.).g-.5)*4.6-(l2==vLay?0.:.55); sd=QA[l2].x; L2=float(l2); v2=vec2(-m.x,m.y)*sd+vec2(.37,.21); if(mk>0.){ vec2 w=u; u=v2; v2=w; float e=L; L=L2; L2=e; e=sc; sc=sd; sd=e; gi=-1.; go=1.; ux=mx*sc*vec2(-1.,1.); uy=my*sc*vec2(-1.,1.); A=QA[l2]; } mk=abs(mk); }
 vec2 sp=vec2(0.); { float pk=A.z*uPom*smoothstep(13.,7.,D); vec3 V=vVO/D; float vz=max(dot(V,on),.0);
  if(pk>.001&&vz>.06){ vec2 sg=vec2(gi,1.)*sc, st=-vec2(dot(V,T),dot(V,Bt))/max(vz,.28)*pk*sg; float n=floor(mix(12.,6.,vz)),k=1./n,ld=max(.25*log2(dot(ux,ux)*dot(uy,uy)+1e-20)+${(Math.log2(lato) + .6).toFixed(1)},0.); vec2 w=u; float z=0.,a=1.-textureLod(uTexC,vec3(w,L),ld).a,a0=a; for(int i=0;i<12;i++){ if(z>=a||float(i)>=n) break; a0=a; z+=k; w+=st*k; a=1.-textureLod(uTexC,vec3(w,L),ld).a; } float e=a-z,f=(a0-(z-k)),g=clamp(e/(e-f-1e-5),0.,1.); w=w-st*k*g; sp=(w-u)/sg; u=w; } }
 t=textureGrad(uTexC,vec3(u,L),ux,uy); vec4 n=tN(vec3(u,L),ux,uy); n.xy=(n.xy*2.-1.)*vec2(gi,1.);
 float fa=mix(1.,.3,smoothstep(8.,26.,D)); if(l2>=0&&mk<.42*fa){ vec2 sg=vec2(go,1.)*sd,w=v2+sp*sg; vec4 c2=textureGrad(uTexC,vec3(w,L2),mx*sg,my*sg),n2=tN2(vec3(w,L2),mx*sg,my*sg,n.zw); n2.xy=(n2.xy*2.-1.)*vec2(go,1.); float k=smoothstep(.3,.7,.5+mk/fa*1.19+(t.a-c2.a)*1.3); t=mix(c2,t,k); n=mix(n2,n,k); }
 dR=n.z; dA=n.w;
 // la grana: entra da vicino, quando la scansione da sola comincerebbe a sfocarsi
 float gk=uDet*smoothstep(8.5,2.,D); if(gk>.01&&gq.z+gq.w>.01){ bool ri=vLay==${19}||vLay==9||vLay==8; vec2 w=(m+sp)*gq.y; vec4 g=textureGrad(uTexD,vec3(ri?w.yx:w,gq.x),(ri?mx.yx:mx)*gq.y,(ri?my.yx:my)*gq.y); vec2 r=g.xy*2.-1.; if(ri) r=r.yx; n.xy+=r*gq.z*gk; t.rgb*=1.+(g.z*2.-1.)*gq.w*gk; dR=clamp(dR+(g.w-.5)*.5*gk,.05,1.); }
 dN=normalize(on+(T*n.x+Bt*n.y)*bp*1.12);
 // macchie larghe, colature e sporco al piede: rompono la ripetizione da un muro all'altro e posano i muri sul pavimento
 if(vLay>5&&vCol.a<.5){ vec2 mq=vOP.xz+vOP.yy*vec2(.73,-.41); vec4 m1=textureLod(uTexD,vec3(mq*.047,${RUM}.),1.),m2=textureLod(uTexD,vec3(mq.yx*.0143+.3,${RUM}.),0.); float mv=m1.g+m2.g-1.; t.rgb*=1.+clamp(mv*.85,-.34,.34); dR=clamp(dR+mv*.12,.05,1.);
  if(uDet>.5){ float mu=1.-smoothstep(.3,.6,abs(on.y)); if(mu>.01&&vLay!=23){ float oz=dot(vOP.xz,vec2(-on.z,on.x)); float co=textureLod(uTexD,vec3(oz*.21,vOP.y*.055,${RUM}.),0.).b, q=smoothstep(.56,.86,co+mv*.2)*mu; t.rgb*=mix(vec3(1.),vec3(.66,.64,.6),q*.75);
   if(uLMp.z>0.&&vLay!=18&&vLay!=26&&vLay!=28){ vec3 P=cameraPosition+uInvV*vFogV; float fy=P.y-(uLMh.x+textureLod(uLM,(P.xz+on.xz*.5)*uLMp.x+.5,0.).a*uLMh.y), k=smoothstep(.95+mv*.8,-.1,fy+(m1.a-.5)*.5)*mu*step(-.6,fy); t.rgb=mix(t.rgb,t.rgb*mix(vec3(.56,.5,.42),vec3(.58,.66,.38),smoothstep(.46,.6,m2.a+mv*.2)),k*.62); dR=mix(dR,min(1.,dR+.08),k); } } } }`
        : `if(vLay==14) sc*=3.4; vec3 w=max(pow(abs(on),vec3(5.))-.03,0.); w/=w.x+w.y+w.z; vec3 p=vOP*sc,px=dFdx(p),py=dFdy(p); t=vec4(0.); vec4 a=vec4(.5,.5,0.,0.),b=a,c=a; // i lati che pesano poco non si leggono: due letture invece di sei, quasi ovunque
 if(w.x>0.){ t+=textureGrad(uTexC,vec3(p.zy,L),px.zy,py.zy)*w.x; a=tN2(vec3(p.zy,L),px.zy,py.zy,vec2(.5,1.)); }
 if(w.y>0.){ t+=textureGrad(uTexC,vec3(p.xz,L),px.xz,py.xz)*w.y; b=tN2(vec3(p.xz,L),px.xz,py.xz,vec2(.5,1.)); }
 if(w.z>0.){ t+=textureGrad(uTexC,vec3(p.xy,L),px.xy,py.xy)*w.z; c=tN2(vec3(p.xy,L),px.xy,py.xy,vec2(.5,1.)); }
 ${strette ? '{ bool k1=w.x>=w.y&&w.x>=w.z,k2=w.y>=w.z; vec2 g=k1?p.zy:k2?p.xz:p.xy,gx=k1?px.zy:k2?px.xz:px.xy,gy=k1?py.zy:k2?py.xz:py.xy; a.zw=b.zw=c.zw=textureGrad(uTexM,vec3(g,L),gx,gy).rg; }' : ''} dR=a.z*w.x+b.z*w.y+c.z*w.z; dA=a.w*w.x+b.w*w.y+c.w*w.z; a.xy=a.xy*2.-1.;b.xy=b.xy*2.-1.;c.xy=c.xy*2.-1.;
 { float gk=uDet*smoothstep(5.5,1.6,length(vViewPosition)); if(gk>.01&&gq.z+gq.w>.01){ float kg=gq.y/sc; vec3 g=p*kg,gx=px*kg,gy=py*kg; vec4 s=vec4(0.),e; float kn=gq.z*gk; if(w.x>.05){ e=textureGrad(uTexD,vec3(g.zy,gq.x),gx.zy,gy.zy); a.xy+=(e.xy*2.-1.)*kn; s+=e*w.x; } if(w.y>.05){ e=textureGrad(uTexD,vec3(g.xz,gq.x),gx.xz,gy.xz); b.xy+=(e.xy*2.-1.)*kn; s+=e*w.y; } if(w.z>.05){ e=textureGrad(uTexD,vec3(g.xy,gq.x),gx.xy,gy.xy); c.xy+=(e.xy*2.-1.)*kn; s+=e*w.z; } t.rgb*=1.+(s.z*2.-1.)*gq.w*gk; dR=clamp(dR+(s.w-.5)*.5*gk,.05,1.); } }
 dN=normalize(on+(vec3(0,a.y,a.x)*w.x+vec3(b.x,0,b.y)*w.y+vec3(c.x,c.y,0)*w.z)*bp*1.12);`}
 
#ifdef USE_SKINNING
 if(vLay==0){ t.rgb=mix(vec3(.5),t.rgb,vMat.y>.57&&vMat.y<.67?.95:.15); dA=1.; } // lo strato 0 è pelle, ma anche capelli, denti e occhi: le chiazze toccano solo la pelle
#endif
 vec3 k=t.rgb*2.; float em=vCol.a; diffuseColor.rgb=vCol.rgb*mix(k*k*.35+k*.65,vec3(1.),em*.8); dA=mix(dA,1.,em);
 ${o.uv ? 'if(uSnow>.01){ float sn=smoothstep(.3,.72,dN.y+(k.r-1.)*.35)*uSnow*(1.-em); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.6,.74),sn); }' : ''} ${o.pre || ''} vec3 X=normalize(vAx),Y=normalize(vAy),Z=cross(X,Y); gN=normalize(X*dN.x+Y*dN.y+Z*dN.z); } ${o.frag || ''}`)
      .replace('#include <roughnessmap_fragment>', `float _su=inverseTransformDirection(normalize(gN),viewMatrix).y, _wet=uWet*(.3+.7*smoothstep(-.1,.85,_su))*(1.-vCol.a); diffuseColor.rgb*=1.-.36*_wet; float roughnessFactor=mix(vMat.y,dR,.62)*(1.-.62*_wet);
 { vec3 _f=fwidth(gN); roughnessFactor=clamp(sqrt(roughnessFactor*roughnessFactor+min(dot(_f,_f)*.35,.22)),.09,1.); } // dove il rilievo è più fitto dei punti lo specchio si allarga: niente sfarfallio`).replace('#include <metalnessmap_fragment>', `float metalnessFactor=vMat.x*gMe${o.metal ? '*' + o.metal.toFixed(2) : ''};`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (o.lights || ''))
      .replace('#include <normal_fragment_maps>', 'normal=normalize(gN);\n#ifdef DOUBLE_SIDED\n normal*=faceDirection;\n#endif')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=vCol.rgb*vCol.a*${(o.glow ?? 3.2).toFixed(2)}${o.uv ? '*mix(.4,1.25,uNite)' : ''};`)
      .replace('#include <aomap_fragment>', 'float _ao=vMat.z*dA; reflectedLight.indirectDiffuse*=_ao; reflectedLight.indirectSpecular*=_ao*_ao; reflectedLight.directDiffuse*=mix(1.,dA,.6); reflectedLight.directSpecular*=dA;')
      .replace('#include <opaque_fragment>', `{ vec3 V=normalize(vViewPosition); float f=pow(1.-max(dot(V,normal),0.),3.); float up=(inverseTransformDirection(normal,viewMatrix).y*.5+.5); outgoingLight+=uRim*f*${rim.toFixed(2)}*(.25+.75*up)*(.35+diffuseColor.rgb)*vMat.z; ${o.out || ''} }
#include <opaque_fragment>
${o.uv && !o.transparent ? 'gl_FragColor.a=1.-clamp((.62-roughnessFactor)*1.9,0.,1.)*smoothstep(.35,.8,_su)*(1.-metalnessFactor)*(1.-vCol.a);' : ''}`); // nel quarto canale: quanto specchia
  }, 'ub' + JSON.stringify({ ...o, uniforms: 0 }));
  return m;
}
// divide una geometria grande in riquadri di tot metri: stessi vertici, indici separati. Di una stanza la scheda disegna così solo i riquadri in vista
export function spezza(g, lato = 10) {
  const I = g.index.array, n = I.length / 3; if (n < 6000) return [g]; const p = g.attributes.position.array, di = new Uint16Array(n), K = new Map(), conta = [];
  for (let t = 0, i = 0; t < n; t++, i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, k = Math.floor((p[a] + p[b] + p[c]) / 3 / lato) * 4096 + Math.floor((p[a + 2] + p[b + 2] + p[c + 2]) / 3 / lato); let q = K.get(k); if (q === undefined) { K.set(k, q = K.size); conta.push(0); } di[t] = q; conta[q]++; }
  if (K.size < 2) return [g]; const Q = conta.map(c => ({ ix: new I.constructor(c * 3), n: 0, m: [1e9, 1e9, 1e9], M: [-1e9, -1e9, -1e9] }));
  for (let t = 0, i = 0; t < n; t++) { const q = Q[di[t]]; for (let j = 0; j < 3; j++, i++) { const v = I[i]; q.ix[q.n++] = v; for (let k = 0; k < 3; k++) { const x = p[v * 3 + k]; if (x < q.m[k]) q.m[k] = x; if (x > q.M[k]) q.M[k] = x; } } }
  return Q.map(q => { const r = new THREE.BufferGeometry(); for (const k in g.attributes) r.setAttribute(k, g.attributes[k]); r.setIndex(new THREE.BufferAttribute(q.ix, 1)); r.boundingBox = new THREE.Box3(new THREE.Vector3(...q.m), new THREE.Vector3(...q.M)); r.boundingSphere = r.boundingBox.getBoundingSphere(new THREE.Sphere()); return r; });
}
export function toGeo(g) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(g.pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(g.nor, 3, true)); b.setAttribute('aCol', new THREE.BufferAttribute(g.col, 4, true)); b.setAttribute('aMat', new THREE.BufferAttribute(g.mat, 4, true));
  if (g.cur) b.setAttribute('aCur', new THREE.BufferAttribute(g.cur, 2, true)); if (g.uv) b.setAttribute('aUv', new THREE.BufferAttribute(g.uv, 2)); if (g.si) { b.setAttribute('skinIndex', new THREE.BufferAttribute(g.si, 4)); b.setAttribute('skinWeight', new THREE.BufferAttribute(g.sw, 4, true)); } b.setIndex(new THREE.BufferAttribute(g.idx, 1)); b.computeBoundingSphere(); return b; }

// tre fogli di piastrelle (sei per riga) diventano due pile: colore + altezza, rilievo + ruvidità + ombra
const COL6 = 6, NG = 10, COLG = 5, LG = 512;
const immagine = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
const tex3 = (d, l = lato, n = NS) => { const t = new THREE.DataArrayTexture(d, l, l, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; }; // caricate sulla scheda, in memoria non servono più
// finezza di lettura di sbieco (anisotropia) per qualità: colore, rilievo, ruvidità, grana. three la scrive solo al caricamento, quindi qui si scrive a mano
const SBIECO = { uTexC: [2, 4, 8, 16], uTexN: [2, 2, 4, 8], uTexM: [1, 1, 2, 4], uTexD: [1, 2, 4, 8] };
export function trame(q, r) {
  U.uPom.value = q > 1 ? 1 : 0; U.uDet.value = q > 0 ? 1 : 0; const g = r.getContext(), e = g.getExtension('EXT_texture_filter_anisotropic'), m = r.capabilities.getMaxAnisotropy();
  for (const k in SBIECO) { const t = U[k].value, v = Math.min(m, SBIECO[k][q]); if (!t) continue; const w = r.properties.get(t).__webglTexture; if (e && w && t.anisotropy !== v) { r.state.bindTexture(g.TEXTURE_2D_ARRAY, w); g.texParameterf(g.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, v); } t.anisotropy = v; }
}
// una materia per volta: colore e altezza in un blocco, rilievo, ruvidità e ombra nell'altro
function* materie([a, b, m]) { const c = document.createElement('canvas'), s = a.width / COL6; c.width = c.height = lato; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; const px = (f, i) => { x.drawImage(f, i % COL6 * s, (i / COL6 | 0) * s, s, s, 0, 0, lato, lato); return new Uint8Array(x.getImageData(0, 0, lato, lato).data.buffer); };
  for (let i = 0; i < NS; i++) { const C = px(a, i), R = px(b, i), M = px(m, i); for (let k = 0; k < C.length; k += 4) { C[k + 3] = M[k]; R[k + 2] = M[k + 1]; R[k + 3] = M[k + 2]; } yield [i, C, R]; } c.width = 0; }
// compresse: il lavoro si divide fra più lavoratori; se non partono lo fa il filo principale
async function stringi(fogli) {
  const pile = [null, null, null], posa = (i, f) => f.forEach((m, p) => { pile[p] ||= m.map((d, l) => ({ data: new Uint8Array(d.length * NS), width: Math.max(1, (p === 2 ? lato >> 1 : lato) >> l), height: Math.max(1, (p === 2 ? lato >> 1 : lato) >> l) })); m.forEach((d, l) => pile[p][l].data.set(d, i * d.length)); });
  const coda = materie(fogli), n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)); const resti = [];
  await Promise.all(Array.from({ length: n }, () => new Promise(fine => {
    let w, mano = null; const chiudi = () => { w?.terminate(); fine(); }, avanti = () => { const v = coda.next(); if (v.done) return chiudi(); const [i, c, r] = v.value; mano = i; w.postMessage({ i, c, r, l: lato }, [c.buffer, r.buffer]); };
    try { w = new Worker(new URL('./comprime.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module', name: 'comprime' }); } catch { return fine(); }
    w.onmessage = e => { posa(e.data.i, e.data.f); mano = null; avanti(); }; w.onerror = () => { if (mano !== null) resti.push(mano); chiudi(); }; avanti(); })));
  for (const [i, c, r] of coda) { posa(i, comprimi(c, r, lato)); await new Promise(k => setTimeout(k)); }
  if (resti.length) for (const [i, c, r] of materie(fogli)) if (resti.includes(i)) posa(i, comprimi(c, r, lato));
  return pile.map((m, p) => { const t = new THREE.CompressedArrayTexture(m, m[0].width, m[0].height, NS, p ? THREE.RED_GREEN_RGTC2_Format : THREE.RGBA_S3TC_DXT5_Format, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.onUpdate = () => { for (const q of m) q.data = null; t.onUpdate = null; }; return t; });
}
// r: chi disegna; q: qualità. Dove la scheda accetta le trame compresse si carica sempre il lato pieno, che pesa quanto prima il mezzo lato; altrove si sceglie secondo la qualità
export async function loadTextures(base, prog, q, r) {
  strette = !/[?&]grezze/.test(location.search) && r.extensions.has('WEBGL_compressed_texture_s3tc') && r.extensions.has('EXT_texture_compression_rgtc'); lato = strette || q > 1 ? 1024 : 512; const V = window.V ? '?v=' + VT : '';
  const fogli = await Promise.all(['colore', 'rilievo', 'materia'].map(f => immagine(base + f + '.webp' + V).then(i => (prog?.(), i))));
  if (strette) [U.uTexC.value, U.uTexN.value, U.uTexM.value] = await stringi(fogli);
  else { const n = lato * lato * 4, C = new Uint8Array(n * NS), R = new Uint8Array(n * NS); for (const [i, c, r] of materie(fogli)) { C.set(c, i * n); R.set(r, i * n); } U.uTexC.value = tex3(C); U.uTexN.value = tex3(R); }
  // le grane: dieci piastrelle piccole, cinque per riga; rilievo e colore in un foglio, ruvidità nell'altro
  const [g1, g2] = await Promise.all([immagine(base + 'grana.webp' + V), immagine(base + 'grana2.webp' + V)]), c = document.createElement('canvas'); c.width = c.height = LG; const x = c.getContext('2d', { willReadFrequently: true }), G = new Uint8Array(LG * LG * 4 * NG);
  for (let i = 0; i < NG; i++) for (const [m, k0] of [[g1, 0], [g2, 3]]) { x.drawImage(m, i % COLG * LG, (i / COLG | 0) * LG, LG, LG, 0, 0, LG, LG); const s = x.getImageData(0, 0, LG, LG).data, o = i * LG * LG * 4; for (let k = 0; k < s.length; k += 4) if (k0) G[o + k + 3] = s[k]; else { G[o + k] = s[k]; G[o + k + 1] = s[k + 1]; G[o + k + 2] = s[k + 2]; } }
  U.uTexD.value = tex3(G, LG, NG); trame(q, r);
}
const VT = 3; // cambia solo quando cambiano le immagini in tex/

// ---------- cielo ----------
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() }, uCloudD: { value: new THREE.Color() }, uAur: { value: new THREE.Color(0, 0, 0) }, uMoon: { value: new THREE.Color(1, 1, 1) }, uDisc: { value: new THREE.Vector2(.03, 1) }, uCov: { value: .5 }, uStars: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uTop,uMid,uCloud,uCloudD,uAur,uMoon,uSunCol; uniform vec2 uDisc; uniform float uTime,uCov,uStars,uHaze; ${NOISE_GLSL} ${FOG_GLSL}
void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); vec3 hz=fogTint(d); vec3 c=mix(hz,uMid,smoothstep(0.,.22,h)); c=mix(c,uTop,smoothstep(.15,.75,h));
 float sd=dot(d,uSun);
 if(uStars>0.){ vec2 q=d.xz/(d.y+.35)*70.; vec2 id=floor(q); float r=h21(id); vec2 f=fract(q)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.7; c+=uStars*smoothstep(.09,.0,length(f))*step(.86,r)*smoothstep(.08,.4,h)*(.6+.4*sin(uTime*2.+r*90.)); }
 float ang=acos(clamp(sd,-1.,1.)); float disc=smoothstep(uDisc.x,uDisc.x*.94,ang); if(ang<uDisc.x*1.1&&uDisc.y>.5){ vec3 up=abs(uSun.y)>.9?vec3(1,0,0):vec3(0,1,0); vec3 X=normalize(cross(up,uSun)),Y=cross(uSun,X); vec2 mq=vec2(dot(d,X),dot(d,Y))/uDisc.x; float cr=fbm(mq*2.6+4.)*.6+fbm(mq*7.)*.4; float limb=sqrt(max(1.-dot(mq,mq),0.)); c=mix(c,uMoon*(.45+.75*cr)*(.35+.65*limb)*2.2,disc); } else c+=uMoon*disc*4.;
 c+=uSunCol*(pow(max(sd,0.),220.)*.6+pow(max(sd,0.),18.)*.16+pow(max(sd,0.),4.)*.05);
 if(uAur.r+uAur.g+uAur.b>.01&&h>.02){ vec2 p=d.xz/(d.y+.25); float a=0.; for(int i=0;i<3;i++){ float k=float(i); float l=p.y*1.1+sin(p.x*1.3+uTime*.05+k*2.)*.5+fbm(p*1.2+k*5.+uTime*.02)*1.3-1.+k*.55; a+=exp(-l*l*26.)*(.55+.45*vn(vec2(p.x*9.+k*7.,uTime*.25)))+.35*exp(-max(l,0.)*3.2)*step(0.,l)*(.5+.5*vn(vec2(p.x*16.,uTime*.3+k))); } c+=mix(uAur,uAur.brg,smoothstep(.25,.8,h)*.5)*a*smoothstep(.04,.3,h)*(1.-smoothstep(.75,1.,h)); }
 if(d.y>.01){ vec2 p=d.xz/(d.y+.12); vec2 w=uTime*vec2(.006,.0035); float n=fbm(p*.9+w+fbm(p*1.7-w*1.5)*.9); float n2=fbm(p*.9+w+uSun.xz*.14+fbm(p*1.7-w*1.5)*.9); float cv=smoothstep(1.-uCov-.12,1.-uCov+.3,n); float lit=clamp((n-n2)*4.+.5,0.,1.); vec3 cl=mix(uCloudD,uCloud,lit*.8+.2*(1.-cv)); cl+=uSunCol*pow(max(sd,0.),7.)*.45*(1.-cv*.6); c=mix(c,cl,cv*smoothstep(.015,.2,d.y)*.93); }
 c=mix(c,hz,uHaze*smoothstep(.62,.12,d.y));
 gl_FragColor=vec4(c,1.); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); s.frustumCulled = false; s.renderOrder = 9; return s; // per ultimo: si calcola solo il cielo che si vede
}

// ---------- post ----------
const QV = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
// dalla luce ai colori dello schermo: la stessa curva per il gioco e per l'anteprima dei cavalli
export const TONI = `float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
 vec3 tm(vec3 x){ x*=uExp; mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777); mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=A*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081); return clamp(B*x,0.,1.); }`;
export class Post {
  constructor(r) { this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const M = (f, u) => new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.pre = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0); for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; vec3 s=texture2D(t,v+o*px).rgb; s=clamp(s,vec3(0.),vec3(24.)); if(isnan(s.x+s.y+s.z)) s=vec3(0.); c+=s/(1.+max(s.r,max(s.g,s.b))); } c*=.25; c=c/(1.-min(max(c.r,max(c.g,c.b)),.98)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.75,2.2,l),1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.dn = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,v).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; c+=texture2D(t,v+o*px).rgb*3.; } gl_FragColor=vec4(c/16.,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.up = M(`varying vec2 v; uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 c=texture2D(t,v).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; c+=texture2D(t,v+o*px).rgb+2.*texture2D(t,v+(i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.))*px).rgb; } gl_FragColor=vec4(c/16.*.85+texture2D(b,v).rgb,1.); }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    this.ao = M(`varying vec2 v; uniform sampler2D d; uniform vec4 p; uniform vec2 px; uniform float uN;
 vec3 P(vec2 q){ float z=texture2D(d,q).r*2.-1.; float e=2.*p.z*p.w/(p.w+p.z-z*(p.w-p.z)); return vec3((q*2.-1.)*p.xy*e,-e); }
 void main(){ vec3 c=P(v); if(-c.z>90.){ gl_FragColor=vec4(1.,-c.z/200.,0.,1.); return; } vec3 l=P(v-vec2(px.x,0.)),r=P(v+vec2(px.x,0.)),u=P(v+vec2(0.,px.y)),b=P(v-vec2(0.,px.y)); vec3 dx=abs(l.z-c.z)<abs(r.z-c.z)?c-l:r-c,dy=abs(b.z-c.z)<abs(u.z-c.z)?c-b:u-c; vec3 n=normalize(cross(dx,dy));
  float R=1.15,sr=clamp(R/(p.y*-c.z)*.5,.0,.16); float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; float o=0.; for(int i=0;i<12;i++){ if(float(i)>=uN) break; float k=(float(i)+.5)/uN; float t=a+float(i)*2.39996; vec2 q=v+vec2(cos(t)*p.y/p.x,sin(t))*sr*sqrt(k); vec3 s=P(q)-c; float d2=dot(s,s); float h=max(dot(s,n)-.035-.0022*-c.z,0.)/sqrt(d2+.02); o+=h*smoothstep(R*R*1.6,.1,d2); } o=1.-o/uN*2.1; gl_FragColor=vec4(clamp(o,0.,1.),-c.z/200.,0.,1.); }`, { d: { value: null }, p: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() }, uN: { value: 12 } });
    this.ab = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec2 c=texture2D(t,v).rg; float s=c.r*.2,w=.2; for(int i=1;i<4;i++) for(int j=-1;j<2;j+=2){ vec2 q=texture2D(t,v+px*float(i*j)*1.3).rg; float k=.14*exp(-abs(q.g-c.g)/(c.g*.06+.0006)); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    // sfocatura che non passa sopra gli spigoli: z ha la profondità nel secondo canale
    this.sf = M(`varying vec2 v; uniform sampler2D t,z; uniform vec2 px; void main(){ float d=texture2D(z,v).g; vec4 s=texture2D(t,v)*.2; float w=.2; for(int i=1;i<5;i++) for(int j=-1;j<2;j+=2){ vec2 p=v+px*float(i*j)*1.4; float k=.16*exp(-float(i*i)*.09-abs(texture2D(z,p).g-d)/(d*.07+.0008)); s+=texture2D(t,p)*k; w+=k; } gl_FragColor=s/w; }`, { t: { value: null }, z: { value: null }, px: { value: new THREE.Vector2() } });
    // aria: la luce dei fuochi (mappa di luce) e della luna (mappa d'ombra) si vede nella polvere e nella nebbia
    this.aria = M(`precision highp sampler2DArray; varying vec2 v; uniform sampler2D d,uLM,sm; uniform sampler2DArray uTexD; uniform vec4 p,uLMp; uniform vec2 uLMh; uniform mat4 uW,sM; uniform vec3 ro,uSun,cL,cA; uniform float uTime,dens,uPassi; ${''}
 float zD(vec2 q){ float z=texture2D(d,q).r*2.-1.; return 2.*p.z*p.w/(p.w+p.z-z*(p.w-p.z)); }
 float uD(vec4 c){ return dot(c,vec4(1.,1./256.,1./65536.,1./16777216.))*(256./255.); }
 void main(){ float e=zD(v); vec3 l=vec3((v*2.-1.)*p.xy,-1.); float kl=length(l); vec3 rd=normalize(mat3(uW)*l); float L=min(e*kl,46.); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 s=vec3(0.); float n=uPassi, od=0.; float g=dot(rd,uSun), ph=.22+1.6*pow(max(g,0.),6.);
  for(int i=0;i<28;i++){ if(float(i)>=n) break; float a=(float(i)+j)/n,b=(float(i)+1.+j)/n; float t=L*a*a*.6+L*a*.4, ds=L*(b*b*.6+b*.4)-t; vec3 q=ro+rd*t; vec2 uv=q.xz*uLMp.x+.5; vec4 m=texture2D(uLM,uv); float h=q.y-(uLMh.x+m.a*uLMh.y);
   float no=textureLod(uTexD,vec3(q.xz*.047+vec2(uTime*.004,q.y*.05),${RUM}.),1.).r+textureLod(uTexD,vec3(q.zy*.09+vec2(q.x*.03,-uTime*.007),${RUM}.),.5).r; float de=dens*(exp(-max(h,0.)*.62)*1.5+.32)*clamp(.25+(no-.8)*2.6,.12,2.2);
   vec3 c=m.rgb*m.rgb*uLMp.z*exp(-pow((h-1.8)/3.4,2.)); s+=c*de*ds*exp(-od);
   if(cL.r>.001){ vec4 w=sM*vec4(q,1.); w.xyz/=w.w; float o=1.; if(all(greaterThan(w.xy,vec2(0.)))&&all(lessThan(w.xy,vec2(1.)))) o=step(w.z-.002,uD(texture2D(sm,w.xy))); s+=cL*ph*o*de*ds*exp(-od); }
   s+=cA*de*ds*exp(-od); od+=de*ds*.35; }
  gl_FragColor=vec4(s,1.-exp(-od)); }`, { d: { value: null }, sm: { value: null }, p: { value: new THREE.Vector4() }, uW: { value: new THREE.Matrix4() }, sM: { value: new THREE.Matrix4() }, ro: { value: new THREE.Vector3() }, cL: { value: new THREE.Color(0, 0, 0) }, cA: { value: new THREE.Color(0, 0, 0) }, dens: { value: .02 }, uPassi: { value: 16 }, uLM: U.uLM, uLMp: U.uLMp, uLMh: U.uLMh, uSun: U.uSun, uTime: U.uTime, uTexD: U.uTexD });
    // specchio: ciò che è bagnato riflette ciò che si vede sullo schermo. Quanto, sta nel quarto canale della scena
    this.spe = M(`varying vec2 v; uniform sampler2D t,d; uniform vec4 p; uniform vec2 px; uniform mat4 pr; uniform vec3 su;
 vec3 P(vec2 q){ float z=texture2D(d,q).r*2.-1.; float e=2.*p.z*p.w/(p.w+p.z-z*(p.w-p.z)); return vec3((q*2.-1.)*p.xy*e,-e); }
 void main(){ float m=clamp(1.-texture2D(t,v).a,0.,1.); gl_FragColor=vec4(0.); if(m<.03) return; vec3 c=P(v); if(-c.z>70.) return; vec3 V=normalize(c), n=su; float f=.05+.95*pow(1.-max(dot(-V,n),0.),4.); vec3 r=reflect(V,n); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float s=.12+.1*j-c.z*.006, k=0.; vec2 q; float a=0.; for(int i=0;i<26;i++){ vec3 b=c+r*s; if(b.z>-.05) break; vec4 w=pr*vec4(b,1.); q=w.xy/w.w*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) break; float z=P(q).z, dz=z-b.z; if(dz>.02&&dz<.35+s*.22){ float lo=a,hi=s; for(int u=0;u<5;u++){ float h=(lo+hi)*.5; vec3 e=c+r*h; vec4 y=pr*vec4(e,1.); q=y.xy/y.w*.5+.5; if(P(q).z>e.z) hi=h; else lo=h; } k=1.; break; } a=s; s=s*1.2+.05; }
  if(k>0.){ vec2 g=smoothstep(vec2(0.),vec2(.09),q)*smoothstep(vec2(0.),vec2(.09),1.-q); k*=g.x*g.y*smoothstep(26.,12.,s); vec3 C=texture2D(t,q).rgb; if(isnan(C.x+C.y+C.z)) C=vec3(0.); gl_FragColor=vec4(min(C,vec3(9.)),1.)*k*f*m; } }`, { t: { value: null }, d: { value: null }, p: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() }, pr: { value: new THREE.Matrix4() }, su: { value: new THREE.Vector3(0, 1, 0) } });
    this.fin = M(`varying vec2 v; uniform sampler2D ao,ar,sp,dz; uniform float uAO,uAr,uSp; uniform vec4 uOn[4],pp; uniform vec3 uDof; uniform sampler2D t,bl; uniform vec2 px; uniform float uB,uExp,uSat,uT,uHurt,uGrey; uniform vec3 uLift,uGain,uOmb,uLuc; uniform vec2 uRay; uniform vec3 uRayC;
 ${TONI}
 vec3 S(vec2 p){ vec3 c=texture2D(t,p).rgb; return isnan(c.x+c.y+c.z)?vec3(0.):clamp(c,vec3(0.),vec3(400.)); }
 float zD(vec2 q){ float z=texture2D(dz,q).r*2.-1.; return 2.*pp.z*pp.w/(pp.w+pp.z-z*(pp.w-pp.z)); }
 void main(){ vec2 v0=v,v=v0; float asp=px.y/px.x; // le onde d'urto piegano l'immagine per un istante
  for(int i=0;i<4;i++) if(uOn[i].w!=0.){ vec2 d=(v0-uOn[i].xy)*vec2(asp,1.); float l=length(d)+1e-4, g=(l-uOn[i].z)/(.035+uOn[i].z*.16); v-=d/l*vec2(1./asp,1.)*uOn[i].w*exp(-g*g); }
  vec3 c=S(v);
  if(uDof.z>0.){ float D=zD(v), k=clamp(abs(D-uDof.x)/max(D,.1)*uDof.y-.12,0.,1.)*uDof.z; if(k>.02){ vec3 s=c; float w=1.; for(int i=0;i<18;i++){ float a=float(i)*2.39996,r=sqrt((float(i)+.5)/18.)*k*.013; vec2 q=v+vec2(cos(a)/asp,sin(a))*r; float D2=zD(q); float g=D2>uDof.x-.35?1.:.15; vec3 x=S(q); x=min(x,vec3(6.)); s+=x*g; w+=g; } c=s/w; } }
  if(uAO>.01){ vec2 q=texture2D(ao,v).rg; float D=q.g*200.; float k=mix(1.,q.r,uAO*smoothstep(70.,18.,D)); vec3 a=mix(vec3(k),pow(vec3(k),vec3(.82,.95,1.08)),.6); c*=mix(a,vec3(1.),smoothstep(1.2,3.5,lum(c))); }
  if(uSp>.01){ vec4 r=texture2D(sp,v); c=c*(1.-r.a*.55)+r.rgb*uSp; }
  if(uAr>.01){ vec4 a=texture2D(ar,v); c=c*(1.-a.a*.6)+a.rgb*uAr; }
  vec3 b=texture2D(bl,v).rgb; c+=b*uB;
  if(uRayC.r>.001){ vec2 d=(uRay-v)*.055; vec2 p=v; vec3 a=vec3(0.); float q=1.; for(int i=0;i<14;i++){ p+=d; a+=texture2D(bl,p).rgb*q; q*=.9; } c+=a*uRayC*.07; }
  c=tm(c); c=pow(c,vec3(1./2.35)); float l=lum(c),cr=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); c=max(vec3(0.),mix(vec3(l),c,uSat*(1.+.34*(1.-smoothstep(.0,.55,cr)))*(1.-uGrey))); c=c*uGain+uLift*(1.-c); c=mix(c*uOmb,c*uLuc,smoothstep(.06,.62,l)); c=mix(c,c*c*(3.-2.*c),.36);
  vec2 q=v-.5; float vg=dot(q,q); c*=1.-vg*.5; c=mix(c,vec3(.45,.02,.02),uHurt*.75*smoothstep(.16,.55,vg)); c=clamp(c,0.,1.); gl_FragColor=vec4(c,sqrt(lum(c))); }`,
      { ao: { value: null }, ar: { value: null }, sp: { value: null }, dz: { value: null }, uAr: { value: 0 }, uSp: { value: 0 }, uOn: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, pp: { value: new THREE.Vector4() }, uDof: { value: new THREE.Vector3(3, 1, 0) }, uOmb: { value: new THREE.Vector3(.94, .985, 1.06) }, uLuc: { value: new THREE.Vector3(1.03, 1.0, .96) }, uAO: { value: 0 }, t: { value: null }, bl: { value: null }, px: { value: new THREE.Vector2() }, uB: { value: .55 }, uExp: { value: 1.15 }, uSat: { value: .99 }, uT: { value: 0 }, uHurt: { value: 0 }, uGrey: { value: 0 }, uLift: { value: new THREE.Vector3(0, 0, 0) }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uRay: { value: new THREE.Vector2(.5, .8) }, uRayC: { value: new THREE.Vector3() } });
    // bordi: antialias sull'immagine già colorata (la luminosità sta nel canale alfa). Trova il bordo, ne cerca i due capi e sposta la lettura quanto basta
    this.aa = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; float L(vec2 p){ return textureLod(t,p,0.).a; }
 void main(){ vec4 c=textureLod(t,v,0.); float m=c.a,n=L(v+vec2(0,px.y)),s=L(v-vec2(0,px.y)),e=L(v+vec2(px.x,0)),w=L(v-vec2(px.x,0)); float hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w))),r=hi-lo; if(r<max(.035,hi*.09)){ gl_FragColor=c; return; }
  float ne=L(v+px),nw=L(v+vec2(-px.x,px.y)),se=L(v+vec2(px.x,-px.y)),sw=L(v-px); float eh=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e),ev=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s); bool h=eh>=ev;
  float a=h?s:w,b=h?n:e,ga=abs(a-m),gb=abs(b-m); float st=h?px.y:px.x; bool g=ga>=gb; if(g) st=-st; float gr=.25*max(ga,gb),av=.5*((g?a:b)+m);
  vec2 q=v; if(h) q.y+=st*.5; else q.x+=st*.5; vec2 o=h?vec2(px.x,0.):vec2(0.,px.y); vec2 p1=q-o,p2=q+o; float l1=L(p1)-av,l2=L(p2)-av; bool d1=abs(l1)>=gr,d2=abs(l2)>=gr;
  float k=1.; for(int i=0;i<9;i++){ if(d1&&d2) break; k=i<3?1.:i<6?2.:4.; if(!d1){ p1-=o*k; l1=L(p1)-av; d1=abs(l1)>=gr; } if(!d2){ p2+=o*k; l2=L(p2)-av; d2=abs(l2)>=gr; } }
  float x1=h?v.x-p1.x:v.y-p1.y,x2=h?p2.x-v.x:p2.y-v.y; float x=min(x1,x2),f=-x/(x1+x2)+.5; bool ok=((x1<x2?l1:l2)<0.)!=(m-av<0.); f=ok?f:0.;
  float mid=(2.*(n+s+e+w)+ne+nw+se+sw)/12.; float u=clamp(abs(mid-m)/r,0.,1.); u=(-2.*u+3.)*u*u; f=max(f,u*u*.6); vec2 z=v; if(h) z.y+=f*st; else z.x+=f*st; gl_FragColor=textureLod(t,z,0.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    // uscita: ingrandimento morbido sui bordi e deciso nei dettagli, poi una passata di nitidezza che non crea aloni; il retino finissimo evita le strisce nel cielo
    this.esce = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float uN,uZ;
 vec3 T(vec2 p){ return textureLod(t,p,0.).rgb; }
 vec3 cub(vec2 uv){ vec2 s=uv/px,c=floor(s-.5)+.5,f=s-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2; vec2 a=(c-1.)*px,b=(c+w2/w12)*px,d=(c+2.)*px; vec3 o=T(vec2(b.x,a.y))*(w12.x*w0.y)+T(vec2(a.x,b.y))*(w0.x*w12.y)+T(b)*(w12.x*w12.y)+T(vec2(d.x,b.y))*(w3.x*w12.y)+T(vec2(b.x,d.y))*(w12.x*w3.y); return o/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y); }
 void main(){ vec3 c=uZ>.5?cub(v):T(v),n=T(v+vec2(0,px.y)),s=T(v-vec2(0,px.y)),e=T(v+vec2(px.x,0)),w=T(v-vec2(px.x,0)); vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w))); vec3 a=sqrt(clamp(min(lo,1.-hi)/max(hi,1e-3),0.,1.)); float k=-min(a.r,min(a.g,a.b))*uN; c=clamp((c+(n+s+e+w)*k)/(1.+4.*k),lo,hi);
  c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, uN: { value: .12 }, uZ: { value: 0 } }); }
  size(w, h, msaa = 4, W = w) { this.fin.uniforms.px.value.set(1 / w, 1 / h); this.rt?.dispose(); for (const x of this.ld || []) x.dispose(); this.ld = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false })); this.esce.uniforms.uZ.value = W > w ? 1 : 0; this.esce.uniforms.uN.value = W > w ? .17 : .1; (this.m || []).forEach(x => x.dispose()); (this.n || []).forEach(x => x.dispose()); const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: msaa }); (this.aos || []).forEach(x => x.dispose()); this.aos = null; this.rt.depthTexture?.dispose(); if (this.aoOn) { this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); const q = { depthBuffer: false, type: THREE.HalfFloatType, format: THREE.RGBAFormat }; this.aos = [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(w >> 1, h >> 1, q)); } this.m = []; this.n = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && a > 4 && b > 4; i++) { this.m.push(new THREE.WebGLRenderTarget(a, b, o)); this.n.push(new THREE.WebGLRenderTarget(a, b, o)); a >>= 1; b >>= 1; } this.w = w; this.h = h; }
  pass(m, out) { this.q.material = m; this.r.setRenderTarget(out); this.r.render(this.s, this.cam); }
  render(scene, cam) { const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); const ac = r.autoClear; r.autoClear = false;
    const { pre, dn, up, fin, m, n } = this, F = fin.uniforms, ricco = this.aos && this.q2; F.uAO.value = this.aos ? .92 : 0; F.uAr.value = this.aos && this.ariaK ? 1 : 0; F.uSp.value = ricco && this.speK ? this.speK : 0; F.uDof.value.z = this.aos ? this.dof || 0 : 0;
    if (this.aos) {
      const [A, B, C, D, E] = this.aos, W = A.width, H = A.height, e = cam.projectionMatrix.elements, dz = this.rt.depthTexture, pv = x => x.value.set(1 / e[0], 1 / e[5], cam.near, cam.far), sf = (src, tmp, kx = 1, ky = 1) => { const s = this.sf.uniforms; s.z.value = A.texture; s.t.value = src.texture; s.px.value.set(kx / W, 0); this.pass(this.sf, tmp); s.t.value = tmp.texture; s.px.value.set(0, ky / H); this.pass(this.sf, src); };
      this.ao.uniforms.d.value = dz; this.ao.uniforms.uN.value = this.q2 ? 12 : 8; pv(this.ao.uniforms.p); this.ao.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.ao, A); this.ab.uniforms.t.value = A.texture; this.ab.uniforms.px.value.set(1 / W, 0); this.pass(this.ab, B); this.ab.uniforms.t.value = B.texture; this.ab.uniforms.px.value.set(0, 1 / H); this.pass(this.ab, A); F.ao.value = A.texture; F.dz.value = dz; pv(F.pp);
      if (F.uAr.value) { const u = this.aria.uniforms, s = this.sole; u.d.value = dz; pv(u.p); u.uW.value.copy(cam.matrixWorld); u.ro.value.setFromMatrixPosition(cam.matrixWorld); u.uPassi.value = this.q2 > 1 ? 24 : this.q2 ? 15 : 10; const sm = s?.shadow.map?.texture; u.sm.value = sm || null; if (sm) u.sM.value.copy(s.shadow.matrix); else u.cL.value.setRGB(0, 0, 0); this.pass(this.aria, C); sf(C, B); F.ar.value = C.texture; }
      if (F.uSp.value) { const u = this.spe.uniforms; u.t.value = this.rt.texture; u.d.value = dz; pv(u.p); u.pr.value.copy(cam.projectionMatrix); u.su.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); this.pass(this.spe, D); sf(D, E, .7, 2); F.sp.value = D.texture; } }
    pre.uniforms.t.value = this.rt.texture; pre.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(pre, m[0]);
    for (let i = 1; i < m.length; i++) { dn.uniforms.t.value = m[i - 1].texture; dn.uniforms.px.value.set(1 / m[i - 1].width, 1 / m[i - 1].height); this.pass(dn, m[i]); }
    let prev = m[m.length - 1]; for (let i = m.length - 2; i >= 0; i--) { up.uniforms.t.value = prev.texture; up.uniforms.b.value = m[i].texture; up.uniforms.px.value.set(1 / prev.width, 1 / prev.height); this.pass(up, n[i]); prev = n[i]; }
    fin.uniforms.t.value = this.rt.texture; fin.uniforms.bl.value = prev.texture; fin.uniforms.px.value.set(1 / this.w, 1 / this.h); const [A, B] = this.ld; this.pass(fin, A); this.aa.uniforms.t.value = A.texture; this.aa.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.aa, B); this.esce.uniforms.t.value = B.texture; this.esce.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.esce, null); r.autoClear = ac; }
}
