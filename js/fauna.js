// Corvi: stanno posati, girano la testa, saltellano; se ci si avvicina volano via gracchiando e dopo un po' tornano.
import { THREE, toGeo, uber } from './gfx.js';
import { Geo } from './build.js';
import { hex, damp, hyp } from './util.js';
const N = { c: hex(0x14151b), l: 0, r: .55, m: 0, e: 0 }, B = { c: hex(0x26262c), l: 0, r: .4, m: 0, e: 0 };
let forme = null; const forma = () => forme ||= (() => {
  const c = new Geo(), t = new Geo(), a = new Geo(); c.gy = t.gy = a.gy = () => -9;
  // corpo lungo circa 45 cm, coda, zampe
  const P = [[-.2, .02, .012], [-.13, .05, .045], [-.02, .075, .07], [.08, .1, .062], [.14, .13, .035]]; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], n = 7; for (let k = 0; k < n; k++) { const u = k / n * 6.283, w = (k + 1) / n * 6.283, V = (s, x) => [Math.cos(x) * s[2], .06 + s[1] + Math.sin(x) * s[2] * .92, s[0]]; c.poly([V(p, u), V(p, w), V(q, w), V(q, u)].reverse(), N, .8 + .3 * Math.sin((u + w) / 2)); } } c.poly([[-.035, .1, -.17], [.035, .1, -.17], [.055, .075, -.34], [-.055, .075, -.34]], N); c.poly([[-.055, .07, -.34], [.055, .07, -.34], [.035, .09, -.17], [-.035, .09, -.17]], N, .6); for (const s of [1, -1]) { c.beam([s * .03, .08, .0], [s * .035, 0, .02], .005, B, .005); c.beam([s * .035, .004, .02], [s * .035, .004, .06], .004, B, .004); }
  t.lathe(0, 0, [[-.045, .012], [-.02, .036], [.015, .04], [.042, .022], [.05, 0]], 8, N); t.beam([0, .0, .03], [0, -.012, .105], .011, B, .012); for (const s of [1, -1]) t.box(s * .033, .012, .018, .004, .006, .006, { c: [.8, .8, .7], l: 0, r: .3, m: 0, e: .1 }, { b: .002 });
  const W = [[0, 0, .06], [.22, .01, .07], [.42, 0, .0], [.4, 0, -.1], [.2, 0, -.13], [0, 0, -.11]]; a.poly(W.slice().reverse(), N); a.poly(W, N, .6);
  return [toGeo(c.bake()), toGeo(t.bake()), toGeo(a.bake())];
})();
export class Corvi {
  constructor(posti, W) { this.W = W; this.g = new THREE.Group(); this.m = uber({ uv: 1, rim: .8, side: THREE.DoubleSide }); this.L = posti.map(([x, y, z, ry], i) => { const [c, t, a] = forma(), o = new THREE.Group(), M = q => { const e = new THREE.Mesh(q, this.m); e.castShadow = true; return e; }, corpo = M(c), testa = M(t), d = M(a), s = M(a); testa.position.set(0, .235, .16); d.position.set(.045, .19, .02); s.position.set(-.045, .19, .02); s.scale.x = -1; o.add(corpo, testa, d, s); this.g.add(o); return { o, testa, ali: [d, s], x, y, z, ry, t: i * 1.7, st: 0, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(), g: 0, gT: 0 }; }); }
  update(dt, foc, snd) {
    for (const u of this.L) { const d = hyp(u.x, u.z, foc.x, foc.z); u.t += dt; const [a, b] = u.ali;
      if (u.st === 0) { u.o.visible = d < 60; if (u.t > u.gT) { u.gT = u.t + .5 + Math.random() * 2.4; u.g = (Math.random() - .5) * 2; if (Math.random() < .2) u.ry += (Math.random() - .5) * .8; if (Math.random() < .05) snd.suona('crow', { x: u.x, y: u.y, z: u.z, v: .8, rif: 9 }); } u.testa.rotation.y = damp(u.testa.rotation.y, u.g, 16, dt); u.testa.rotation.x = Math.sin(u.t * 1.3) * .08; u.o.position.copy(u.p); u.o.rotation.set(0, u.ry, 0); a.rotation.set(0, 1.35, 1.2); b.rotation.set(0, -1.35, -1.2);
        if (d < 5.5) { u.st = 1; u.t = 0; const q = Math.atan2(u.x - foc.x, u.z - foc.z) + (Math.random() - .5); u.v.set(Math.sin(q) * 4.2, 3, Math.cos(q) * 4.2); snd.suona('crow', { x: u.x, y: u.y, z: u.z, v: 1, rif: 9 }); snd.suona('wings', { x: u.x, y: u.y, z: u.z, v: 1, rif: 6 }); } }
      else if (u.st === 1) { u.v.y = 2.2 + Math.sin(u.t * 2) * .6; u.v.x += u.v.x * dt * .25; u.v.z += u.v.z * dt * .25; u.o.position.addScaledVector(u.v, dt); u.o.rotation.set(-.25, Math.atan2(u.v.x, u.v.z), Math.sin(u.t * 1.7) * .2); const f = Math.sin(u.t * 21) * .85; a.rotation.set(0, 0, f); b.rotation.set(0, 0, -f); u.testa.rotation.set(.2, 0, 0); if (u.t > 9) { u.o.visible = false; u.st = 2; u.t = 0; } }
      else if (u.t > 35 && d > 22) { u.st = 0; u.t = Math.random() * 3; u.gT = 0; } }
  }
}
// Un cane di nessuno: va da un punto all'altro del paese, si siede, annusa chi passa e abbaia a chi scende.
export class Cane {
  constructor(Actor, mete, W) { this.W = W; this.mete = mete; const d = { quad: 'dog', sc: .84, col: 0x3c332b, col2: 0x6e6252 }; this.d = d; this.a = new Actor(d, { seed: 2 }); [this.x, this.z] = mete[0]; this.i = 0; this.att = 3; this.yaw = 0; this.v = 0; }
  update(dt, foc, cam, snd) {
    const [mx, mz] = this.mete[this.i], d = hyp(this.x, this.z, foc.x, foc.z); let vx = 0, vz = 0; this.att -= dt; this.zitto = (this.zitto || 0) - dt;
    if (this.att > 0) { if (d < 6) { const q = Math.atan2(foc.x - this.x, foc.z - this.z), e = Math.atan2(Math.sin(q - this.yaw), Math.cos(q - this.yaw)); this.yaw += e * Math.min(1, dt * 3); if (this.zitto < 0) { this.zitto = 9 + Math.random() * 14; snd.suona('dog', { x: this.x, y: foc.y, z: this.z, v: .6, rif: 7 }); this.a.rig.play('raise'); } } }
    else { const q = Math.atan2(mx - this.x, mz - this.z), e = Math.atan2(Math.sin(q - this.yaw), Math.cos(q - this.yaw)); this.yaw += e * Math.min(1, dt * 4); this.v = damp(this.v, 2.1, 3, dt); vx = Math.sin(this.yaw) * this.v; vz = Math.cos(this.yaw) * this.v; this.x += vx * dt; this.z += vz * dt; const p = this.W.O.spingi({ x: this.x, z: this.z }, .35, this.a.g.position.y, .8); if (hyp(p.x, p.z, this.x, this.z) > .02) this.duro = (this.duro || 0) + dt; this.x = p.x; this.z = p.z; if (hyp(this.x, this.z, mx, mz) < .8 || this.duro > 1.2) { this.duro = 0; this.v = 0; this.i = (this.i + 1 + Math.floor(Math.random() * (this.mete.length - 1))) % this.mete.length; this.att = 3 + Math.random() * 9; } }
    const y = this.W.O.suolo(this.x, this.z, this.W.h(this.x, this.z) + .6); this.a.g.position.set(this.x, y, this.z); this.a.g.rotation.y = this.yaw; const c = Math.cos(this.yaw), n = Math.sin(this.yaw); this.a.update(dt, vx * c - vz * n, vx * n + vz * c, hyp(this.x, this.z, cam.x, cam.z), true, 0);
  }
}
