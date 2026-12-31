// Nebbia bassa: larghi veli che strisciano a terra e si diradano quando ci si passa dentro. E i raggi che entrano da una finestra.
import { THREE, U, NOISE_GLSL, FOG_GLSL } from './gfx.js';
import { rng } from './util.js';
// L: [x, y, z, larghezza, fittezza]
export function nebbia(L, tinta = 0x8c94a8, forza = .5) {
  const g = new THREE.InstancedBufferGeometry(), r = rng(12); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(l => l.slice(0, 4))), 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(l => [r(), l[4] ?? 1])), 2)); g.instanceCount = L.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uTi: { value: new THREE.Color(tinta) }, uFo: { value: forza } },
    vertexShader: `attribute vec4 aP; attribute vec2 aS; varying vec2 v; varying float a,sd; varying vec3 vW; uniform float uTime; uniform vec2 uWind;
void main(){ v=position.xy; sd=aS.x*40.; float w=aP.w,h=w*.2+.8; float t=uTime*(.018+aS.x*.012)+aS.x*7.; vec3 c=aP.xyz+vec3(sin(t*6.28)*3.,0.,cos(t*4.7+aS.x*9.)*3.); vec3 R=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vW=c+R*position.x*w+vec3(0.,position.y*h-.25,0.); float d=length(vW-cameraPosition); a=aS.y*smoothstep(1.5,9.,d)*smoothstep(95.,45.,d)*(.7+.3*sin(t*9.)); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: `varying vec2 v; varying float a,sd; varying vec3 vW; uniform vec3 uTi; uniform float uFo,uTime; ${NOISE_GLSL} ${FOG_GLSL}
void main(){ float n=fbm(vec2(v.x*3.+sd+uTime*.03,v.y*1.3-uTime*.02+sd)); float e=smoothstep(.5,.12,abs(v.x))*smoothstep(1.,.15,v.y+(.5-n)*.8)*smoothstep(0.,.22,v.y+.06); float k=e*smoothstep(.22,.78,n)*a*uFo; vec3 c=applyFog(uTi*.22,cameraPosition,vW); gl_FragColor=vec4(c,k); }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 6; return me;
}
// raggi: da una finestra (centro c, raggio R) verso un punto p; polvere che gira dentro la luce
export function raggi(c, p, R, tinta, forza = .3) {
  const g = new THREE.BufferGeometry(), P = [], Q = [], ix = [], a = new THREE.Vector3(...c), b = new THREE.Vector3(...p), d = b.clone().sub(a).normalize(), u = new THREE.Vector3(0, 1, 0).cross(d).normalize(), w = d.clone().cross(u), n = 7;
  for (let i = 0; i < n; i++) { const t = i / n * Math.PI, x = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)), k = P.length / 3; for (const [q, s] of [[0, -1], [0, 1], [1, 1], [1, -1]]) { const z = (q ? b : a).clone().addScaledVector(x, s * R * (q ? 1.55 : 1)); P.push(z.x, z.y, z.z); Q.push(s, q, i); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U, uTi: { value: new THREE.Color(tinta).multiplyScalar(forza) } }, vertexShader: 'attribute vec3 q; varying vec3 v; varying float a; void main(){ v=q; vec4 e=viewMatrix*modelMatrix*vec4(position,1.); a=smoothstep(.4,3.5,-e.z); gl_Position=projectionMatrix*e; }',
    fragmentShader: `varying vec3 v; varying float a; uniform vec3 uTi; uniform float uTime; ${NOISE_GLSL} void main(){ float n=fbm(vec2(v.x*2.2+v.z*3.,v.y*1.4-uTime*.05+v.z)); float k=smoothstep(1.,.15,abs(v.x))*smoothstep(0.,.08,v.y)*pow(1.-v.y,1.3)*(.35+n*.9)*(.75+.25*sin(uTime*.5+v.z)); gl_FragColor=vec4(uTi*k*a,k); }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 6; return me;
}
