// Chi gioca: le regole danno la posizione, qui diventano un corpo che corre, rotola e colpisce.
import { THREE } from './gfx.js';
import { Actor } from './models.js';
import { corpo, muovi, MOTO } from './moto.js';
import { attacco, colpisci, colpiti, CATENE } from './mosse.js';
import { hitAt } from './rig.js';
import { angDiff, clamp, damp, lerp } from './util.js';

export class Giocatore {
  constructor(d, G) { this.G = G; this.s = corpo(); this.p = { ...this.s }; this.at = attacco('spadone'); this.corpo(d); this.py = null; this.pos = new THREE.Vector3(); this.scia = false; this.t = 0; }
  corpo(d) { const g = this.a?.g.parent; this.a?.dispose(); this.d = d; this.a = new Actor(d, { hq: true, seed: 3.3 }); this.a.rig.ruolo('tank'); this.a.m.need(0, 0); this.a.m.need(3, 1); g?.add(this.a.g); }
  metti(x, y, z, yaw) { Object.assign(this.s, corpo(x, y, z, yaw)); this.p = { ...this.s }; this.py = null; this.pos.set(x, y, z); }

  // un passo delle regole
  passo(c, G, dt) {
    const s = this.s, r = this.a.rig, W = G.mondo; this.p.x = s.x; this.p.y = s.y; this.p.z = s.z; this.p.yaw = s.yaw; this.t += dt;
    if (s.morto) { c = { x: 0, z: 0, mira: s.yaw }; this.at.m = null; s.freno = 1; s.slancio = null; }
    const inizia = this.at.m, k = colpisci(this.at, s, c.attacca, dt, c.chiede), m = this.at.m; if (k === 'inizio') this.at.mira = c.mira; if (inizia && inizia.cura && !m && s.cap) r.stop(); const e = muovi(s, c, W.O, dt);
    if (e === 'capriola') { r.play('capriola', MOTO.capriola.t, { verso: s.cap.verso }); this.polvere(G, 9); G.snd.suona('rotola', { v: .8 }); }
    if (e === 'atterra') { this.polvere(G, 6); G.snd.suona('land', { v: .55 }); } if (e === 'salto') G.snd.suona('rotola', { v: .22, r: 1.6 });
    // chi ha corso a lungo, fermandosi riprende fiato
    if (s.corre) this.corsa = (this.corsa || 0) + dt; else { if (this.corsa > 4) G.snd.suona('fiato', { v: .5, r: this.d.sex ? 1.15 : .95, dopo: .15 }); this.corsa = 0; }
    if (k === 'inizio') { const q = (m.colpi?.[0] ?? m.colpo) * m.t; r.play(m.gesto, m.colpi || m.cura ? m.t : Math.min(q / hitAt(m.gesto), m.t * 1.25)); this.scia = !m.cura; this.giri = 0; if (m.cura) G.snd.suona('sorso', { v: .8 }); else { s.yaw = c.mira; s.vx += Math.sin(s.yaw) * m.passo * 8; s.vz += Math.cos(s.yaw) * m.passo * 8; } if (this.at.k > 1 && !m.cura) G.snd.suona(this.d.sex ? 'ughf' : 'ugh', { v: .45 }); if (m.dash) { G.snd.suona('rotola', { v: .7, r: 1.25 }); this.polvere(G, 8); } }
    if (m && this.scia && this.at.t > m.t * ((m.colpi?.[0] ?? m.colpo) - .2)) { this.scia = false; G.snd.suona(m.forte ? 'fendente_p' : 'fendente', { v: .85 }); G.fx.trail(this.a, 'R', CATENE.spadone.lama, this.at.k > 1 ? 0xb8b06a : 0x8c867a, m.t * (m.colpi ? .6 : .32)); }
    if (k === 'colpo') {
      if (m.cura) { const v = Math.round(Math.min(s.vitaMax - s.vita, s.vitaMax * m.cura)); s.vita += v; G.snd.suona('heal', { v: .8 }); G.fx.rise({ x: s.x, y: s.y, z: s.z }, 0xd8d070, 22, .6); if (v) G.hud.numero({ x: s.x, y: s.y, z: s.z, h: 1.9 }, '+' + v, 0, 1); }
      else {
        if (m.colpi && this.giri++) G.snd.suona('fendente_p', { v: .8 });
        const M = G.mischia, B = M ? M.nem.filter(u => !u.morto && u.vita > 0) : W.cose.filter(q => q.k === 'fantoccio'), L = colpiti(s, m, B); for (const f of L) M ? M.colpisce(s, m, f) : G.urta(f, s, m); if (L.length) { G.tele.scossa = Math.max(G.tele.scossa, m.forte ? .58 : .36); r.hs = m.forte ? .07 : .045; /* la lama si ferma un istante su ciò che colpisce */ }
        if (m.centro) { const x = s.x + Math.sin(s.yaw) * m.centro, z = s.z + Math.cos(s.yaw) * m.centro; G.snd.suona('schianto', { v: .55, r: 1.25 }); G.tele.scossa = Math.max(G.tele.scossa, .6); G.env.pulse({ x, y: s.y + .8, z }, 0xe0d070, 5, .3); for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28, d = m.r * Math.sqrt(Math.random()); G.fx.p(x + Math.sin(a) * d, s.y + .12, z + Math.cos(a) * d, Math.sin(a) * 1.6, 1.4 + Math.random() * 2.6, Math.cos(a) * 1.6, i % 3 ? 0x5e564a : 0xc8c060, i % 3 ? .5 : .14, .6, i % 3 ? 1 : 0, -3, 1.4); } }
      }
    }
    // polvere sotto i passi
    const v = Math.hypot(s.vx, s.vz); if (s.terra && !s.cap && v > 3) { this.str = (this.str || 0) + v * dt; if (this.str > (s.corre ? 1.3 : 2.1)) { this.str = 0; this.polvere(G, s.corre ? 2 : 1); } }
    return e || k;
  }
  // preso: il corpo cede dal lato giusto e la voce si sente
  ferito(e) { const s = this.s, r = this.a.rig, q = angDiff(s.yaw, e.a + Math.PI); if (!s.cap && !(this.at.m && !e.m?.spinta)) r.play(Math.abs(q) < .8 ? 'hit' : Math.abs(q) > 2.3 ? 'hitB' : q > 0 ? 'hitL' : 'hitR', .34); this.G.snd.suona('carne', { v: .6, r: .9 }); if (s.vita > 0 && Math.random() < .6) this.G.snd.suona(this.d.sex ? 'ughf' : 'ugh', { v: .7, minimo: .3 }); this.G.fx.blood({ x: s.x, y: s.y + 1.2, z: s.z }, Math.sin(e.a), Math.cos(e.a), 6); }
  polvere(G, n) { const s = this.s; for (let i = 0; i < n; i++) G.fx.p(s.x + (Math.random() - .5) * .7, s.y + .1, s.z + (Math.random() - .5) * .7, (Math.random() - .5) * 1.4 - s.vx * .06, .35 + Math.random() * .4, (Math.random() - .5) * 1.4 - s.vz * .06, 0x3c3a3c, .28 + Math.random() * .25, .5 + Math.random() * .3, 1, 0, 2); }

  // un fotogramma: k dice a che punto siamo fra due passi delle regole
  disegna(k, dt, tele, W) {
    const s = this.s, p = this.p, a = this.a, r = a.rig, x = lerp(p.x, s.x, k), y = lerp(p.y, s.y, k), z = lerp(p.z, s.z, k), yaw = p.yaw + angDiff(p.yaw, s.yaw) * k; this.pos.set(x, y, z);
    a.g.position.set(x, y, z); a.g.rotation.y = yaw; const wy = this.py == null || dt < 1e-4 ? 0 : clamp(angDiff(this.py, yaw) / dt, -9, 9); this.py = yaw;
    const c = Math.cos(yaw), n = Math.sin(yaw), vx = (s.x - p.x) * 60, vz = (s.z - p.z) * 60; // velocità vera: contro un muro i piedi non corrono
    r.war = s.guardia > 0 && !s.morto && !s.corre ? 1 : 0; r.air = s.terra ? 0 : 1; r.vy = s.vy; r.ozio = 1;
    const g = angDiff(yaw, tele.yaw); r.lkY = Math.abs(g) < 1.7 && !s.cap ? g : 0; r.lkP = Math.abs(g) < 1.7 ? -tele.pitch * .7 : 0;
    r.suolo = s.terra && !s.cap ? this._su ||= (u, v) => { const q = this.a.sc, C = Math.cos(this.py), N = Math.sin(this.py), P = this.pos; return (this.G.mondo.O.suolo(P.x + (u * C + v * N) * q, P.z + (v * C - u * N) * q, P.y + .2) - P.y) / q; } : null;
    a.update(dt, vx * c - vz * n, vx * n + vz * c, 1, true, wy);
    // un passo a ogni appoggio del piede
    const f = Math.floor(r.ph * 2), v = Math.hypot(vx, vz); if (f !== this.pf) { this.pf = f; if (v > .8 && s.terra && !s.cap && dt > 0) this.G.snd.suona(W.fondo(x, y, z), { v: clamp(.22 + v * .055, 0, .8), eco: 1.2 }); }
    // troppo vicino alla telecamera il corpo si dirada, poi sparisce
    this.vk = damp(this.vk || 0, tele.D < 1.7 ? 4 : tele.D < 2.3 ? 2 : 0, 12, dt); a.velo(Math.round(this.vk)); if (a.mesh) a.mesh.visible = tele.D > .8;
  }
}
