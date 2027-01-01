// Il portale aperto da una pergamena: un arco di luce nell'aria, e dentro si vede il posto dall'altra parte.
import { THREE, U, NOISE_GLSL } from './gfx.js';
const L = 3.4, H = 4; // riquadro in cui si disegna
const VS = 'varying vec2 v; varying vec3 o; void main(){ v=position.xy; vec4 m=modelMatrix*vec4(position,1.); o=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*m; }';
// k: quanto è aperto; giu: 0 si vede il paese di sera, 1 si vedono le cripte
const FS = `varying vec2 v; varying vec3 o; uniform float uTime,k,giu; ${NOISE_GLSL}
float q1(float n){ return fract(sin(n*91.7)*437.58); }
float arco(vec2 p){ vec2 q=p-vec2(0.,1.35); return q.y<0. ? max(abs(q.x)-.86, -1.2-q.y) : length(q*vec2(1.,.72))-.86; }
// tetti scuri e finestre accese sotto l'ultima luce
vec3 borgo(vec2 p){ vec3 c=mix(vec3(.62,.27,.10),vec3(.05,.08,.20),smoothstep(.5,2.4,p.y)); c+=vec3(.5,.22,.06)*exp(-abs(p.y-.75)*3.);
 for(int i=0;i<3;i++){ float f=float(i),s=1.5-f*.35,x=p.x*s+f*3.7,n=floor(x*1.6),u=fract(x*1.6)-.5,h=.95-f*.28+.34*q1(n+f*7.),t=h+.16*(1.-abs(u)*2.); if(p.y<t){ c=vec3(.045,.035,.045)*(1.+f*.7); vec2 w=vec2(u*4.+.5*q1(n),(p.y-h+.5)*5.); vec2 e=abs(fract(w)-.5); if(p.y<h-.06 && e.x<.17&&e.y<.24&&q1(floor(w.x)+floor(w.y)*9.+n*3.+f)>.55) c=vec3(1.5,.74,.22); } }
 return c; }
// volte una dietro l'altra, con una torcia in fondo
vec3 cripte(vec2 p){ vec3 c=vec3(.02,.025,.035); float l=.1; for(int i=0;i<4;i++){ float f=float(i),s=1.+f*.55; vec2 q=(p-vec2(0.,.95))*s; float a=q.y<0.?abs(q.x)-.62:length(q*vec2(1.,.8))-.62; float m=smoothstep(.0,.05,a); vec3 w=mix(vec3(.20,.17,.15),vec3(.05,.055,.075),f/4.)*(.55+.45*step(.1,fract(q.y*3.+step(.5,fract(floor(q.y*3.)*.5))*.0))); c=mix(c,w*(.45+.55*l),m*(1.-f*.12)); l*=.9; }
 float t=length((p-vec2(.16,1.02))*vec2(1.3,1.)); c+=vec3(1.3,.62,.2)*exp(-t*7.)*(.85+.15*sin(uTime*9.)); c+=vec3(.20,.22,.05)*exp(-max(0.,p.y)*2.6); return c; }
void main(){
 vec2 p=v; float a=max(k,.02); vec2 c=vec2(0.,1.25); vec2 e=(p-c)/vec2(pow(a,.6),a)+c; float on=fbm(p*1.9+vec2(uTime*.3,-uTime*.5))-.5, d=arco(e+on*.10)*a; if(d>.75) discard;
 vec3 vr=normalize(vec3(v,0.)-o); vec2 par=vr.xy/max(.25,abs(vr.z))*1.3; vec2 w=p+par*(o.z>0.?1.:-1.)*vec2(.5,.35); float n=fbm(p*2.4+vec2(0.,-uTime*.35)),n2=fbm(p*3.1+vec2(uTime*.4,4.)); w+=(vec2(n,n2)-.5)*(.12+.5*smoothstep(-.35,0.,d));
 vec3 dentro=giu>.5?cripte(w)*.55:borgo(w)*.42; vec3 orlo=giu>.5?vec3(.80,.86,.30):vec3(1.,.66,.28);
 float in1=smoothstep(.02,-.02,d), bordo=exp(-abs(d)*(d<0.?15.:19.)), filo=smoothstep(.05,0.,abs(d+.015)); float vena=smoothstep(.55,.9,fbm(p*2.6+normalize(p-c+.001)*-uTime*.9));
 vec3 col=dentro*in1*(1.1+.25*n)+orlo*(bordo*(.4+.45*n2)+filo*1.25+vena*.16*exp(-abs(d)*6.)); float al=in1*.97; gl_FragColor=vec4(col*smoothstep(.02,.2,k),al*smoothstep(.02,.2,k)); }`;
const C = [0xffb060, 0xd0d860];
export class Passaggio {
  constructor(G) { this.G = G; this.g = new THREE.Group(); const geo = new THREE.PlaneGeometry(L, H).translate(0, H / 2 - .15, 0); this.m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, k: { value: 0 }, giu: { value: 0 } }, vertexShader: VS, fragmentShader: FS })); this.m.renderOrder = 5; this.m.frustumCulled = false; this.g.add(this.m); this.g.visible = false; this.on = 0; this.k = 0; }
  // giu: dall'altra parte c'è il dungeon
  apri(x, y, z, yaw, giu) { const G = this.G; this.g.position.set(x, y, z); this.g.rotation.y = yaw; this.g.updateMatrixWorld(true); this.m.material.uniforms.giu.value = giu; this.giu = giu; this.on = 1; this.k = 0; this.t = 0; this.g.visible = true; const p = { x, y: y + 1.3, z }, c = C[giu]; G.snd.suona('urto_luc', { ...p, v: .8, r: .8, rif: 14 }); G.fx.luci.onda(p, 5, .02, .5); G.env.pulse(p, c, 7, .7); for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, q = .5 + Math.random() * .5, u = Math.cos(a) * .9 * q; G.fx.p(x + Math.cos(yaw) * u, y + 1.3 + Math.sin(a) * 1.3 * q, z - Math.sin(yaw) * u, Math.cos(yaw) * u * 2, Math.sin(a) * 2, -Math.sin(yaw) * u * 2, c, .14 + Math.random() * .12, .7 + Math.random() * .5, 0, 0, 1); } }
  chiudi(subito) { this.on = 0; if (subito) { this.k = 0; this.g.visible = false; } }
  update(dt) {
    const L2 = this.G.lettura, fx = this.G.fx; if (L2 && dt > 0) { const s = this.G.io.pos, k = L2.t / L2.T; for (let i = 0; i < 2; i++) { const a = this.G.tempo * 3.2 + i * Math.PI, r = 1.25 - k * .5; fx.p(s.x + Math.cos(a) * r, s.y + .1 + k * 1.7, s.z + Math.sin(a) * r, 0, .5, 0, 0xffc880, .2, .9, 0); } if (Math.random() < dt * 30 * k) { const a = Math.random() * 6.28; fx.p(s.x + Math.cos(a) * 1.3, s.y + .1, s.z + Math.sin(a) * 1.3, -Math.cos(a) * .5, 1.5 + Math.random(), -Math.sin(a) * .5, 0xffe0a0, .1, 1, 0); } if (Math.random() < dt * 5) this.G.env.pulse({ x: s.x, y: s.y + 1.4, z: s.z }, 0xffc070, 2 + k * 4, .35); }
    if (!this.g.visible) return; this.k = this.on ? Math.min(1, this.k + dt * 1.5) : Math.max(0, this.k - dt * 2.4); if (!this.k && !this.on) { this.g.visible = false; return; } this.m.material.uniforms.k.value = 1 - (1 - this.k) ** 3; if (dt <= 0) return; const p = this.g.position, y = this.g.rotation.y, c = C[this.giu];
    if (Math.random() < dt * 22) { const a = Math.random() * 6.28, u = Math.cos(a) * .92 * this.k, w = 1.25 + Math.sin(a) * 1.28 * this.k; fx.p(p.x + Math.cos(y) * u, p.y + w, p.z - Math.sin(y) * u, (Math.random() - .5) * .5, .3 + Math.random() * .5, (Math.random() - .5) * .5, c, .08 + Math.random() * .08, 1.1, 0); } if ((this.lt = (this.lt || 0) - dt) < 0) { this.lt = .16; const s = Math.random() < .5 ? 1 : -1; this.G.env.pulse({ x: p.x + Math.sin(y) * .6 * s, y: p.y + 1.5, z: p.z + Math.cos(y) * .6 * s }, c, 1.5 + Math.random() * .4, .5); }
    if ((this.t -= dt) < 0) { this.t = 2.4 + Math.random() * 1.6; this.G.snd.suona('lancio_luc', { x: p.x, y: p.y + 1.3, z: p.z, v: .22, r: .55, rif: 5 }); }
  }
}
