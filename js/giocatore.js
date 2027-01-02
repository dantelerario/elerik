// Chi gioca: le regole danno la posizione, qui diventano un corpo che corre, rotola e colpisce.
import { THREE } from './gfx.js';
import { Actor, getModel } from './models.js';
import { corpo, muovi, MOTO } from './moto.js';
import { attacco, colpisci, corredo } from './mosse.js';
import { hitAt } from './rig.js';
import { ELEM } from './armi.js';
import { angDiff, clamp, damp, lerp } from './util.js';

export class Giocatore {
  constructor(d, G) { this.G = G; this.s = corpo(); this.p = { ...this.s }; this.at = attacco(corredo()); this.corpo(d); this.py = null; this.pos = new THREE.Vector3(); this.t = 0; }
  // cambiare un pezzo non rifà il corpo: il nuovo modello subentra appena è pronto
  corpo(d, ruolo = 'tank') {
    const a = this.a; if (a && a.d.race === d.race && a.d.sex === d.sex) { this.d = a.d = d; a.m = getModel(d); a.rig.stance = d.st || 'free'; } else { const g = a?.g.parent; a?.dispose(); this.d = d; this.a = new Actor(d, { hq: true, seed: 3.3 }); g?.add(this.a.g); }
    this.a.rig.ruolo(ruolo); this.a.rig.porta(...(d.porta || [])); this.a.m.need(1, 0); this.a.m.need(0, 0); this.a.m.need(3, 1); this.a.m.need(2, 1);
  }
  metti(x, y, z, yaw) { const s = this.s, { sta, staMax, mana, manaMax } = s; Object.assign(s, corpo(x, y, z, yaw), { sta, staMax, mana, manaMax, sorsoM: null, sicuro: 0, scudo: null, furie: [], velo: 0, agguato: 0, sorso: null, para: 0, preso: null }); this.at.m = null; this.p = { ...s }; this.py = null; this.pos.set(x, y, z); }

  // un passo delle regole
  passo(c, G, dt) {
    const s = this.s, r = this.a.rig, W = G.mondo, M = G.mischia, at = this.at; this.p.x = s.x; this.p.y = s.y; this.p.z = s.z; this.p.yaw = s.yaw; this.t += dt;
    if (s.morto) { c = { x: 0, z: 0, mira: s.yaw }; at.m = null; s.freno = 1; s.slancio = null; }
    const inizia = at.m; if (inizia?.canale && c.schiva) r.stop(); const k = colpisci(at, s, c.attacca, dt, c.chiede), m = at.m; if (k === 'manca') G.manca(at.manca, c.chiede);
    if (k === 'inizio') { at.mira = c.mira; if (m.arco || m.tiro || m.zona || m.raggio || m.lampo || m.vola) s.yaw = c.mira; M.inizia(s, m); this.p.x = s.x; this.p.z = s.z; this.p.y = s.y; }
    if (inizia && inizia.cura && !m && s.cap) r.stop(); const e = muovi(s, c, W.O, dt);
    if (e === 'capriola') { G.tele.colpo(-.14, 0); r.play('capriola', MOTO.capriola.t, { verso: s.cap.verso }); this.polvere(G, 9); G.snd.suona('rotola', { v: .8 }); if (s.arti?.includes('brina') && !s.tregua && !(this.brinaT > this.t)) { this.brinaT = this.t + 4; const b = { danno: .7, el: 'gel', gela: .8, r: 4, arco: 7, onda: 'gel' }; M.esegui(s, b); } }
    if (e === 'atterra') { this.polvere(G, 9); G.tele.colpo(-.3, 0); G.snd.suona('land', { v: .55 }); } if (e === 'salto') G.snd.suona('rotola', { v: .22, r: 1.6 });
    // chi ha corso a lungo, fermandosi riprende fiato
    if (s.corre) this.corsa = (this.corsa || 0) + dt; else { if (this.corsa > 4) G.snd.suona('fiato', { v: .5, r: this.d.sex ? 1.15 : .95, dopo: .15 }); this.corsa = 0; }
    if (k === 'inizio') {
      const L = m.colpi || [m.colpo], q = L[0] * m.t; if (m.canale) r.play(m.gesto, .9); else r.play(m.gesto, m.ripete ? this.passoGesto(m, 0) : m.colpi || m.para ? m.t : Math.min(q / hitAt(m.gesto), m.t * 1.3));
      this.scia = !!m.arco && !m.onda && !m.vampa && at.kit.lama > .3 && !m.tiro; this.giri = 0; if (m.arco && m.passo) { s.vx += Math.sin(s.yaw) * m.passo * 8; s.vz += Math.cos(s.yaw) * m.passo * 8; } if (at.k > 1 && m.arco && m.forte) G.snd.suona(this.d.sex ? 'ughf' : 'ugh', { v: .45 }); if (m.dash || m.vola) { G.snd.suona('rotola', { v: .7, r: 1.25 }); this.polvere(G, 8); }
    }
    if (m && this.scia && at.t > m.t * ((m.colpi?.[0] ?? m.colpo) - .2)) { this.scia = false; const c1 = m.el || at.kit.el; G.snd.suona(m.forte ? 'fendente_p' : 'fendente', { v: .85, r: at.kit.lama < .6 ? 1.25 : 1 }); G.fx.trail(this.a, m.gesto === 'offhand' || m.gesto === 'bash' ? 'L' : 'R', at.kit.lama || .6, c1 && c1 !== 'fis' ? new THREE.Color(ELEM[c1].c).multiplyScalar(.7).getHex() : at.k > 1 ? 0xb8b06a : 0x8c867a, m.colpi && !m.ripete ? m.t * .6 : Math.min(.3, m.t * .32)); }
    if (k === 'colpo') {
      const i = at.fatti; if (m.ripete && i < m.colpi.length) { r.play(typeof m.ripete === 'string' && i % 2 ? m.ripete : m.gesto, this.passoGesto(m, i)); this.scia = !!m.arco && at.kit.lama > .3; }
      const n = M.esegui(s, m, i); if (i === 1 && at.k > 1 && (m.ripete2 || s.arti?.includes('eco') && m.danno && !m.para && !m.canale && !m.torretta && Math.random() < .25)) M.eco(s, m, m.ripete2 ? .5 : .7);
      if (m.colpi && !m.ripete && this.giri++) G.snd.suona('fendente_p', { v: .8 }); if (n) { G.tele.scossa = Math.max(G.tele.scossa, m.forte ? .5 : .28); { const la = (this.gi = -(this.gi || 1)); G.tele.colpo(m.forte ? -.42 : -.16, la * (m.forte ? .34 : .13)); } r.hs = m.forte ? .085 : .05; /* la lama si ferma un istante su ciò che colpisce */ }
      if ((m.centro || m.vola || m.gesto === 'slam' && m.arco) && !m.onda) this.schianto(G, m);
    }
    // frenata dallo scatto: il piede gratta la terra
    { const v = Math.hypot(s.vx, s.vz), L = Math.hypot(c.x, c.z); if (s.terra && !s.cap && v > 3.8 && this.va > 5.6 && (L < .1 || (s.vx * c.x + s.vz * c.z) / v < -.2)) { if (!this.gratta) { G.snd.suona('rotola', { v: .35, r: 1.5 }); this.gratta = .22; } } if (this.gratta > 0) { this.gratta = Math.max(0, this.gratta - dt); this.polvere(G, 1); } this.va = v > (this.va || 0) ? v : Math.max(v, (this.va || 0) - 14 * dt); }
    // polvere sotto i passi
    const v = Math.hypot(s.vx, s.vz); if (s.terra && !s.cap && v > 3) { this.str = (this.str || 0) + v * dt; if (this.str > (s.corre ? 1.3 : 2.1)) { this.str = 0; this.polvere(G, s.corre ? 2 : 1); } }
    return e || k;
  }
  // quanto dura un gesto che si ripete a ogni colpo
  passoGesto(m, i) { const L = m.colpi, d = ((L[i] ?? 1) - (i ? L[i - 1] : 0)) * m.t; return Math.min(d / hitAt(m.gesto), d * 2.2); }
  schianto(G, m) { const s = this.s, x = s.x + Math.sin(s.yaw) * (m.centro || 0), z = s.z + Math.cos(s.yaw) * (m.centro || 0); G.snd.suona('schianto', { v: .55, r: 1.25 }); G.tele.scossa = Math.max(G.tele.scossa, .6); G.env.pulse({ x, y: s.y + .8, z }, 0xe0d070, 5, .3); for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, d = m.r * Math.sqrt(Math.random()); G.fx.p(x + Math.sin(a) * d, s.y + .12, z + Math.cos(a) * d, Math.sin(a) * 1.6, 1.4 + Math.random() * 2.6, Math.cos(a) * 1.6, i % 3 ? 0x5e564a : 0xc8c060, i % 3 ? .5 : .14, .6, i % 3 ? 1 : 0, -3, 1.4); } G.fx.ring({ x, y: s.y + .1, z }, m.r, 0xa89860, .5); }
  // preso: il corpo cede dal lato giusto e la voce si sente
  ferito(e) { const s = this.s, r = this.a.rig, q = angDiff(s.yaw, e.a + Math.PI); if (!s.cap && !(this.at.m && !e.m?.spinta)) r.play(Math.abs(q) < .8 ? 'hit' : Math.abs(q) > 2.3 ? 'hitB' : q > 0 ? 'hitL' : 'hitR', .34); this.G.snd.suona('carne', { v: .6, r: .9 }); if (s.vita > 0 && Math.random() < .6) this.G.snd.suona(this.d.sex ? 'ughf' : 'ugh', { v: .7, minimo: .3 }); this.G.fx.blood({ x: s.x, y: s.y + 1.2, z: s.z }, Math.sin(e.a), Math.cos(e.a), 6); }
  polvere(G, n) { const s = this.s; for (let i = 0; i < n; i++) G.fx.p(s.x + (Math.random() - .5) * .7, s.y + .1, s.z + (Math.random() - .5) * .7, (Math.random() - .5) * 1.4 - s.vx * .06, .35 + Math.random() * .4, (Math.random() - .5) * 1.4 - s.vz * .06, 0x3c3a3c, .28 + Math.random() * .25, .5 + Math.random() * .3, 1, 0, 2); }

  // un fotogramma: k dice a che punto siamo fra due passi delle regole
  disegna(k, dt, tele, W) {
    const s = this.s, p = this.p, a = this.a, r = a.rig, x = lerp(p.x, s.x, k), y = lerp(p.y, s.y, k), z = lerp(p.z, s.z, k), yaw = p.yaw + angDiff(p.yaw, s.yaw) * k; this.pos.set(x, y, z);
    a.g.position.set(x, y, z); a.g.rotation.y = yaw; const wy = this.py == null || dt < 1e-4 ? 0 : clamp(angDiff(this.py, yaw) / dt, -9, 9); this.py = yaw;
    const c = Math.cos(yaw), n = Math.sin(yaw), vx = (s.x - p.x) * 60, vz = (s.z - p.z) * 60; // velocità vera: contro un muro i piedi non corrono
    r.war = s.guardia > 0 && !s.morto && !s.corre ? 1 : 0; r.air = s.terra ? 0 : 1; r.vy = s.vy; r.ozio = 1; r.lento = !s.corre;
    const g = angDiff(yaw, tele.yaw); r.lkY = Math.abs(g) < 1.7 && !s.cap && !tele.ferma ? g : 0; r.lkP = Math.abs(g) < 1.7 && !tele.ferma ? -tele.pitch * .7 : 0;
    r.suolo = s.terra && !s.cap ? this._su ||= (u, v) => { const q = this.a.sc, C = Math.cos(this.py), N = Math.sin(this.py), P = this.pos; return (this.G.mondo.O.suolo(P.x + (u * C + v * N) * q, P.z + (v * C - u * N) * q, P.y + .2) - P.y) / q; } : null;
    a.update(dt, vx * c - vz * n, vx * n + vz * c, 1, true, wy);
    // un passo a ogni appoggio del piede
    const f = Math.floor(r.ph * 2), v = Math.hypot(vx, vz); if (f !== this.pf) { this.pf = f; if (v > .8 && v < 40 && s.terra && !s.cap && dt > 0) this.G.snd.suona(W.fondo(x, y, z), { v: clamp(.22 + v * .055, 0, .8), eco: 1.2 }); }
    // troppo vicino alla telecamera il corpo si dirada, poi sparisce. Chi è velato si intravede
    this.vk = damp(this.vk || 0, s.velo > 0 ? 3.4 : tele.ferma ? 0 : tele.D < 1.7 ? 4 : tele.D < 2.3 ? 2 : 0, 12, dt); a.velo(Math.round(this.vk)); if (a.mesh) a.mesh.visible = tele.D > .8 || !!tele.ferma;
  }
}
