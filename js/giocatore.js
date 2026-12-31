// Chi gioca: le regole danno la posizione, qui diventano un corpo che corre, rotola e colpisce.
import { THREE } from './gfx.js';
import { Actor } from './models.js';
import { corpo, muovi, MOTO } from './moto.js';
import { attacco, colpisci, colpiti, CATENE } from './mosse.js';
import { angDiff, clamp, damp, lerp } from './util.js';

export class Giocatore {
  constructor(d, G) { this.G = G; this.s = corpo(); this.p = { ...this.s }; this.at = attacco('spadone'); this.corpo(d); this.py = null; this.pos = new THREE.Vector3(); this.scia = false; this.t = 0; }
  corpo(d) { const g = this.a?.g.parent; this.a?.dispose(); this.d = d; this.a = new Actor(d, { hq: true, seed: 3.3 }); this.a.rig.ruolo('tank'); this.a.m.need(0, 0); this.a.m.need(3, 1); g?.add(this.a.g); }
  metti(x, y, z, yaw) { Object.assign(this.s, corpo(x, y, z, yaw)); this.p = { ...this.s }; this.py = null; this.pos.set(x, y, z); }

  // un passo delle regole
  passo(c, G, dt) {
    const s = this.s, r = this.a.rig, W = G.mondo; this.p.x = s.x; this.p.y = s.y; this.p.z = s.z; this.p.yaw = s.yaw; this.t += dt;
    const e = muovi(s, c, W.O, dt), k = colpisci(this.at, s, c.attacca, dt), m = this.at.m;
    if (e === 'capriola') { r.play('capriola', MOTO.capriola.t, { verso: s.cap.verso }); this.polvere(G, 9); G.snd.suona('rotola', { v: .8 }); }
    if (e === 'atterra') { this.polvere(G, 6); G.snd.suona('land', { v: .55 }); } if (e === 'salto') G.snd.suona('rotola', { v: .22, r: 1.6 });
    // chi ha corso a lungo, fermandosi riprende fiato
    if (s.corre) this.corsa = (this.corsa || 0) + dt; else { if (this.corsa > 4) G.snd.suona('fiato', { v: .5, r: this.d.sex ? 1.15 : .95, dopo: .15 }); this.corsa = 0; }
    if (k === 'inizio') { r.play(m.gesto, m.t); this.scia = true; s.yaw = c.mira; s.vx += Math.sin(s.yaw) * m.passo * 8; s.vz += Math.cos(s.yaw) * m.passo * 8; }
    if (m && this.scia && this.at.t > m.t * (m.colpo - .2)) { this.scia = false; G.snd.suona(m.forte ? 'fendente_p' : 'fendente', { v: .85 }); G.fx.trail(this.a, 'R', CATENE.spadone.lama, 0x8c867a, m.t * .32); }
    if (k === 'colpo') { const L = colpiti(s, m, W.cose.filter(q => q.k === 'fantoccio')); for (const f of L) G.urta(f, s, m); if (L.length) { G.tele.scossa = m.forte ? .62 : .42; r.hs = m.forte ? .07 : .045; /* la lama si ferma un istante su ciò che colpisce */ } }
    // polvere sotto i passi
    const v = Math.hypot(s.vx, s.vz); if (s.terra && !s.cap && v > 3) { this.str = (this.str || 0) + v * dt; if (this.str > (s.corre ? 1.3 : 2.1)) { this.str = 0; this.polvere(G, s.corre ? 2 : 1); } }
    return e || k;
  }
  polvere(G, n) { const s = this.s; for (let i = 0; i < n; i++) G.fx.p(s.x + (Math.random() - .5) * .7, s.y + .1, s.z + (Math.random() - .5) * .7, (Math.random() - .5) * 1.4 - s.vx * .06, .35 + Math.random() * .4, (Math.random() - .5) * 1.4 - s.vz * .06, 0x3c3a3c, .28 + Math.random() * .25, .5 + Math.random() * .3, 1, 0, 2); }

  // un fotogramma: k dice a che punto siamo fra due passi delle regole
  disegna(k, dt, tele, W) {
    const s = this.s, p = this.p, a = this.a, r = a.rig, x = lerp(p.x, s.x, k), y = lerp(p.y, s.y, k), z = lerp(p.z, s.z, k), yaw = p.yaw + angDiff(p.yaw, s.yaw) * k; this.pos.set(x, y, z);
    a.g.position.set(x, y, z); a.g.rotation.y = yaw; const wy = this.py == null || dt < 1e-4 ? 0 : clamp(angDiff(this.py, yaw) / dt, -9, 9); this.py = yaw;
    const c = Math.cos(yaw), n = Math.sin(yaw), vx = (s.x - p.x) * 60, vz = (s.z - p.z) * 60; // velocità vera: contro un muro i piedi non corrono
    r.war = s.guardia > 0 ? 1 : 0; r.air = s.terra ? 0 : 1; r.vy = s.vy; r.ozio = 1;
    const g = angDiff(yaw, tele.yaw); r.lkY = Math.abs(g) < 1.7 && !s.cap ? g : 0; r.lkP = Math.abs(g) < 1.7 ? -tele.pitch * .7 : 0;
    r.suolo = s.terra && !s.cap ? this._su ||= (u, v) => { const q = this.a.sc, C = Math.cos(this.py), N = Math.sin(this.py), P = this.pos; return (W.O.suolo(P.x + (u * C + v * N) * q, P.z + (v * C - u * N) * q, P.y + .2) - P.y) / q; } : null;
    a.update(dt, vx * c - vz * n, vx * n + vz * c, 1, true, wy);
    // un passo a ogni appoggio del piede
    const f = Math.floor(r.ph * 2), v = Math.hypot(vx, vz); if (f !== this.pf) { this.pf = f; if (v > .8 && s.terra && !s.cap && dt > 0) this.G.snd.suona(W.fondo(x, y, z), { v: clamp(.22 + v * .055, 0, .8), eco: 1.2 }); }
    // troppo vicino alla telecamera il corpo si dirada, poi sparisce
    this.vk = damp(this.vk || 0, tele.D < 1.7 ? 4 : tele.D < 2.3 ? 2 : 0, 12, dt); a.velo(Math.round(this.vk)); if (a.mesh) a.mesh.visible = tele.D > .8;
  }
}
