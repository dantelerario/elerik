// Ciò che è caduto a terra: la cosa vera, il fascio del suo colore, il nome quando si è vicini. E i forzieri, che si aprono.
import { THREE } from './gfx.js';
import { pezzoDi } from './pezzi3d.js';
import { COLORI, nomeDi } from './oggetti.js';
import { hyp, clamp } from './util.js';
import { Tx } from './lingua.js';
const GEO = new THREE.CylinderGeometry(.09, .16, 1, 10, 1, true).translate(0, .5, 0);
const VS = 'varying vec2 v; varying vec3 n; varying vec3 w; void main(){ v=uv; vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); w=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', FS = 'varying vec2 v; varying vec3 n; varying vec3 w; uniform vec3 c; uniform float k; void main(){ float f=pow(abs(dot(n,w)),1.6); float a=pow(1.-v.y,1.8)*f*k; gl_FragColor=vec4(c*a,1.); }';
const M = {}, fascio = q => M[q] ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(COLORI[q].c) }, k: { value: [.0, .3, .6, .9, 1.15, 1.5][q] } }, vertexShader: VS, fragmentShader: FS });
export class Bottino {
  constructor(G) { this.G = G; this.g = new THREE.Group(); this.A = new Map(); this.L = []; }
  svuota() { for (const [, a] of this.A) a.removeFromParent(); this.A.clear(); for (const e of this.L) e.hidden = true; }
  crea(b) {
    const g = new THREE.Group(), o = b.og || { t: 'uso', f: 'oro', q: 1, l: 1 }, m = pezzoDi(o), c = new THREE.Group(); m.geometry.boundingBox || m.geometry.computeBoundingBox(); const B = m.geometry.boundingBox, a = b.id * 2.4; if (o.t === 'arma') { m.position.set(0, -(B.min.y + B.max.y) / 2, 0); c.rotation.set(Math.PI / 2 - .12, 0, a); c.position.y = .1; c.scale.setScalar(.95); } else if (o.f === 'oro') { c.scale.setScalar(1.2); c.position.y = .07; m.position.y = .06; } else { const s = { anello: 1.1, ciondolo: 1.2, collana: 1.1, mantello: 1.5 }[o.f] || 1.25; c.scale.setScalar(s); m.position.y = -B.min.y; c.rotation.y = a; if (o.t === 'gioia' || o.f === 'mantello') { c.rotation.set(-1.2, 0, a); m.position.y = -(B.min.y + B.max.y) / 2; c.position.y = .1; } }
    c.add(m); g.add(c); g.userData = { c, y0: c.position.y, b }; if (b.og && o.q > 0) { const f = new THREE.Mesh(GEO, fascio(o.q)); f.scale.set(1, [0, .8, 1.5, 2.3, 3.4, 5][o.q], 1); f.renderOrder = 7; g.add(f); g.userData.f = f; } this.g.add(g); this.A.set(b.id, g); return g;
  }
  update(M2, dt, cam, t) {
    const vivi = new Set(), p = this.G.io.pos, fx = this.G.fx; for (const b of M2.bottino) { const d = hyp(b.x, b.z, p.x, p.z); if (d > 46) continue; vivi.add(b.id); const g = this.A.get(b.id) || this.crea(b), k = clamp(b.t / .45), u = g.userData; g.position.set(b.da[0] + (b.x - b.da[0]) * k, b.y, b.da[2] + (b.z - b.da[2]) * k); u.c.position.y = u.y0 + (k < 1 ? Math.sin(k * Math.PI) * 1.1 + (1 - k) * .6 : 0); if (u.f) { u.f.visible = k >= 1; u.f.rotation.y = t; } const q = b.og?.q; if (q > 2 && dt > 0 && k >= 1 && Math.random() < dt * (q - 1) * 4) fx.p(b.x + (Math.random() - .5) * .5, b.y + .1, b.z + (Math.random() - .5) * .5, 0, .7 + Math.random() * .8, 0, COLORI[q].c, .1, 1.3, 0); if (q > 3 && dt > 0 && Math.random() < dt * 1.6) this.G.env.pulse({ x: b.x, y: b.y + .8, z: b.z }, COLORI[q].c, 2.4, .7); }
    for (const [k, g] of this.A) if (!vivi.has(k)) { g.removeFromParent(); this.A.delete(k); }
    // nomi: solo i più vicini, e non uno sopra l'altro
    const N = []; for (const b of M2.bottino) { const d = hyp(b.x, b.z, p.x, p.z); if (d < 8 && Math.abs(b.y - p.y) < 3 && b.t > .4) N.push([d, b]); } N.sort((a, b) => a[0] - b[0]); N.length = Math.min(N.length, 9); const box = this.box ||= document.getElementById('terra'), v = this.v ||= new THREE.Vector3(), P = [];
    N.forEach(([, b], i) => { let e = this.L[i]; if (!e) { e = document.createElement('b'); box.append(e); this.L.push(e); } v.set(b.x, b.y + .42, b.z).project(cam); if (v.z > 1) { e.hidden = true; return; } const x = (v.x * .5 + .5) * innerWidth; let y = (.5 - v.y * .5) * innerHeight; for (let g = 0; g < 9; g++) { const c = P.find(q => Math.abs(q[0] - x) < 170 && Math.abs(q[1] - y) < 23); if (!c) break; y = c[1] - 24; } P.push([x, y]); const n = b.og ? nomeDi(b.og) + (b.og.n > 1 ? ` ×${b.og.n}` : '') : Tx`${b.oro} monete`; if (e._n !== n) { e._n = n; e.textContent = n; e.style.color = b.og ? COLORI[b.og.q].c : '#e8c860'; } e.hidden = false; e.classList.toggle('primo', i === 0); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; });
    for (let i = N.length; i < this.L.length; i++) this.L[i].hidden = true;
  }
}
