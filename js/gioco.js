// La partita: carica il luogo, fa avanzare le regole a passi uguali e disegna quando lo schermo è pronto.
import { THREE, Post, loadTextures, trame } from './gfx.js';
import { Env } from './env.js';
import { FX } from './fx.js';
import { loadLeaves } from './flora.js';
import { initPool, ombreLeggere, dettaglio, Actor, preload } from './models.js';
import { Misura } from './misura.js';
import { Telecamera } from './telecamera.js';
import { Comandi } from './comandi.js';
import { Giocatore } from './giocatore.js';
import { Hud } from './hud.js';
import { Suoni } from './suoni.js';
import { paese } from './paese.js';
import { PASSO } from './moto.js';
import { clamp, damp, hyp, angDiff } from './util.js';
import { Tx } from './lingua.js';

const CHIAVE = 'elerik:opzioni';
// chi si vede entrando: per ora si sceglie solo fra uomo e donna, il resto arriva con la creazione del personaggio
export const ASPETTI = [
  { race: 'umano', sex: 0, cls: 'disceso', seed: 4, sk: 2, hc: 1, hs: 1, bd: 1, fc: 1, st: 'two', wp: 'spadone.1' },
  { race: 'umano', sex: 1, cls: 'disceso', seed: 4, sk: 1, hc: 6, hs: 3, bd: 0, fc: 0, st: 'two', wp: 'spadone.1' },
];

export class Gioco {
  constructor(cv) {
    this.cv = cv; this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; ombreLeggere(this.r); this.r.info.autoReset = false; this.r.toneMapping = THREE.NoToneMapping;
    this.opt = { q: 2, man: 0, gr: 0, sens: 1, sesso: 0, fps: 0, vm: .6, ve: .8, ...this.leggi() }; this.stato = 'carico'; this.pausa = false; this.tempo = 0; this.resto = 0; this.attese = [];
    this.post = new Post(this.r); this.env = new Env(this.r, this.post); this.tele = new Telecamera(); this.mis = new Misura(this); this.snd = new Suoni(this); this.hud = new Hud(this); this.com = new Comandi(cv, this);
    if (!this.opt.man) [this.opt.q, this.scala] = this.gradini()[this.opt.gr] || [2, 1]; this.taglia(); addEventListener('resize', () => this.taglia());
  }
  leggi() { try { return JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch { return {}; } }
  scrivi() { try { localStorage.setItem(CHIAVE, JSON.stringify(this.opt)); } catch { /* senza memoria si gioca lo stesso */ } }

  // la scena si disegna a fattore «scala» e poi si ingrandisce con cura: cala solo se la scheda grafica non ce la fa
  taglia() {
    const w = innerWidth, h = innerHeight, q = this.opt.q, pr = Math.min(devicePixelRatio || 1, [1, 1.25, 1.5, 2][q]), k = this.scala || 1, W = Math.round(w * pr), H = Math.round(h * pr);
    this.r.setPixelRatio(1); this.r.setSize(W, H, false); trame(q); this.post.aoOn = q > 1; this.post.size(Math.round(W * k), Math.round(H * k), q > 1 ? 4 : q ? 2 : 0, W);
    this.tele.cam.aspect = w / h; this.tele.cam.updateProjectionMatrix(); const s = this.env.sun.shadow, m = [1536, 2048, 2048, 4096][q]; if (s.mapSize.x !== m) { s.mapSize.set(m, m); s.map?.dispose(); s.map = null; }
    this.env.R = [26, 34, 42, 50][q]; dettaglio(q); this.mondo?.T.fitta?.(q);
  }
  // qualità automatica: un gradino per volta, prima la risoluzione e poi il dettaglio; quando c'è margine riprova a salire
  gradini() { return this.opt.man ? [[this.opt.q, 1], [this.opt.q, .85], [this.opt.q, .75]] : [[2, 1], [2, .85], [1, 1], [1, .85], [0, 1], [0, .85], [0, .7]]; }
  gradino(i) { const L = this.gradini(), g = clamp(i, 0, L.length - 1); [this.opt.q, this.scala] = L[g]; this.opt.gr = g; this.ema = .016; this.lento = this.svelto = 0; this.quiete = 3; this.taglia(); this.scrivi(); }
  qualita(q) { this.opt.man = q < 0 ? 0 : 1; if (q >= 0) this.opt.q = q; this.gradino(0); }
  andatura(dt, calc) {
    if (this.stato !== 'gioco' || this.pausa || document.hidden) { this.quiete = 2; return; } if ((this.quiete = (this.quiete ?? 6) - dt) > 0 || dt > .4) return;
    this.ema = damp(this.ema ?? .016, dt, 1.5, dt); this.emc = damp(this.emc ?? .005, calc / 1000, 1.5, dt); const i = this.opt.gr || 0, n = this.gradini().length;
    if (this.ema > .029 && this.emc < this.ema * .6) { this.svelto = 0; if ((this.lento = (this.lento || 0) + dt) > 3 && i < n - 1) { if (this.tempo - (this.salito ?? -99) < 20) this.tetto = this.tempo + 240; this.gradino(i + 1); } }
    else { this.lento = Math.max(0, (this.lento || 0) - dt); if (this.ema < .0185 && i > 0 && this.tempo > (this.tetto || 0)) { if ((this.svelto = (this.svelto || 0) + dt) > 25) { this.salito = this.tempo; this.gradino(i - 1); } } else this.svelto = 0; }
  }
  misura() { this.opt.fps ^= 1; this.mis.accendi(); this.scrivi(); }

  async avvia() {
    let n = 0; const H = this.hud; H.carico(Tx('Si scava'), .04); await Promise.all([initPool(), loadTextures('tex/', () => H.carico(null, .05 + .1 * ++n)), loadLeaves()]);
    const W = this.mondo = await paese((t, k) => { H.carico(Tx(t), .25 + k * .6); return new Promise(r => setTimeout(r, 16)); }, this.opt.q);
    this.scena = new THREE.Scene(); this.scena.fog = new THREE.Fog(0); this.scena.add(W.g); this.fx = new FX(); this.scena.add(this.fx.g);
    Object.assign(this.env.day, { fix: 20.35, calm: 1, wx: 'sereno' }); this.env.set(this.scena, W); this.fx.suolo(W);
    this.io = new Giocatore(ASPETTI[this.opt.sesso], this); this.scena.add(this.io.a.g);
    this.gente = W.gente.map(p => { const a = new Actor(p.d, { seed: p.d.seed }), y = W.O.suolo(p.x, p.z, W.h(p.x, p.z) + .8); a.g.position.set(p.x, y, p.z); a.g.rotation.y = p.ry; a.rig.ruolo(p.ruolo || 'folk'); this.scena.add(a.g); W.O.metti([{ t: 1, x: p.x, z: p.z, r: .32, y0: y - .5, y1: y + 1.8, tronco: 1, vetro: 1 }]); W.cose.push({ k: 'persona', x: p.x, y, z: p.z, r: 2.6, p }); return { p, a, t: Math.random() }; });
    H.carico(Tx('Qualcuno aspetta alla porta'), .9); await preload([this.io.d, ...W.gente.map(p => p.d)], k => H.carico(null, .9 + .1 * k));
    this.titolo(); this.giro(performance.now());
  }
  // schermata iniziale: chi scenderà, davanti alla chiesa
  titolo() { this.stato = 'titolo'; this.snd.musica('malpasso'); this.pausa = false; const W = this.mondo, x = -1.25, z = -20; this.io.metti(x, W.O.suolo(x, z, 99), z, .5); this.hud.titolo(); }
  aspetto(s) { this.opt.sesso = s; this.io.corpo(ASPETTI[s]); this.scrivi(); }
  entra() {
    const W = this.mondo, n = W.nascita; this.hud.velo(1); this.snd.suona('ok'); this.snd.suona('campana', { v: .5, dopo: .9 }); setTimeout(() => { this.io.metti(n.x, W.O.suolo(n.x, n.z, 99), n.z, n.yaw); Object.assign(this.tele, { yaw: n.yaw, pitch: .12, f: null, D: this.tele.distV }); this.stato = 'gioco'; this.resto = 0; this.hud.gioco(); this.hud.luogo(W.Z.n, Tx('L’ultima porta prima di scendere')); this.hud.velo(0); }, 420); this.com.prendi();
  }
  ferma(si) { if (this.stato !== 'gioco' || this.pausa === si) return; this.snd.suona(si ? 'pagina' : 'ok', { v: .7 }); this.pausa = si; this.com.giuS.clear(); if (si) { this.com.libera(); this.hud.pausa(); } else { this.hud.gioco(); this.com.prendi(); } }

  giro(t) {
    requestAnimationFrame(q => this.giro(q)); const vero = clamp((t - (this.ultimo || t)) / 1000 || .016, .001, 1); this.ultimo = t; if (document.hidden) return;
    const t0 = performance.now(); this.fotogramma(Math.min(vero, .1)); const ms = performance.now() - t0; this.mis.giro(t, ms); this.andatura(vero, ms);
  }
  // un passo delle regole: sempre lo stesso tempo, così il risultato non dipende dallo schermo
  passo() {
    const C = this.com, c = C.verso(this.tele.yaw); this.tempo += PASSO; c.corre = C.giu('corre'); c.salta = C.colto('salta'); c.schiva = C.colto('schiva'); c.attacca = C.colto('attacca') || C.giu('attacca'); C.passo(PASSO);
    this.io.passo(c, this, PASSO); this.vicino(); if (C.colto('usa') && this.cosa) this.usa(this.cosa);
    for (const f of this.mondo.cose) if (f.m && (f.a || f.v)) { f.v += (-130 * f.a - 6.5 * f.v) * PASSO; f.a += f.v * PASSO; if (Math.abs(f.a) + Math.abs(f.v) < 2e-3) f.a = f.v = 0; }
  }
  fotogramma(dt) {
    const T = this.tele, W = this.mondo, gioca = this.stato === 'gioco', corre = gioca && !this.pausa, d = this.pausa ? 0 : dt;
    if (corre) { T.gira(this.com.dx, this.com.dy, this.opt.sens); this.com.dx = this.com.dy = 0; this.resto += dt; let n = 0; while (this.resto >= PASSO && n++ < 8) { this.resto -= PASSO; this.passo(); } if (n > 8) this.resto = 0; }
    if (gioca) { this.io.disegna(corre ? clamp(this.resto / PASSO) : 1, d, T, W); if (corre) T.update(dt, this.io.pos, W, this.io.s.cap ? 1 : this.io.s.corre && Math.hypot(this.io.s.vx, this.io.s.vz) > 7 ? .8 : 0); }
    else if (this.stato === 'titolo') { const t = this.ora = (this.ora || 0) + dt, p = this.io.s, a = Math.sin(t * .11) * .05, st = innerWidth / innerHeight; this.io.disegna(1, dt, { yaw: p.yaw + .1, pitch: 0, D: 4 }, W); T.guarda(.35 + a * 5, p.y + 1.3, p.z + 4.5, .35 - (st > 1.2 ? 3.7 : 1.6), p.y + 2.35, p.z - 5.5, 46); }
    if (this.attese.length) { const L = this.attese; this.attese = []; for (const e of L) if ((e.t -= d) > 0) this.attese.push(e); else e.f(); }
    const foc = this.io.pos; for (const u of this.gente) this.anima(u, d, foc);
    for (const f of W.cose) if (f.m) { const q = f.m.quaternion; f.b ||= q.clone(); q.setFromAxisAngle(ASSE.set(f.dz, 0, -f.dx).normalize(), f.a).multiply(f.b); }
    W.corvi?.update(d, foc, this.snd); W.cane?.update(d, foc, T.cam.position, this.snd);
    this.env.update(d, T.cam, foc); W.tick(d); this.fx.update(d, T.cam); W.T.erba?.(T.cam); if (!((this.lodT = (this.lodT || 0) - dt) > 0)) { this.lodT = .3; W.T.lod(T.cam.position); W.S.lod(T.cam.position, [.55, .8, 1, 1.4][this.opt.q]); }
    W.T.feet?.forEach((v, i) => i ? v.set(0, -999, 0) : v.copy(foc)); this.r.info.reset(); this.post.render(this.scena, T.cam); this.snd.update(dt, T.cam, W, this.pausa); if (gioca) this.hud.update(dt);
  }
  // abitanti: girano la testa verso chi passa, qualcuno lavora
  anima(u, dt, foc) {
    const { p, a } = u, d = hyp(p.x, p.z, foc.x, foc.z), g = angDiff(p.ry, Math.atan2(foc.x - p.x, foc.z - p.z)); a.rig.lkY = d < 7 && Math.abs(g) < 1.4 && this.stato === 'gioco' ? g : 0;
    if (p.fa && (u.t -= dt) < 0) { u.t = p.fa[1] + .25; if (d > 4 || this.stato !== 'gioco') { a.rig.play(p.fa[0], p.fa[1]); if (d < 60) this.dopo(() => { const q = { x: p.x + Math.sin(p.ry) * .75, y: a.g.position.y + .98, z: p.z + Math.cos(p.ry) * .75 }; if (d < 40) this.fx.sparks(q, 7); this.snd.suona('anvil', { ...q, v: .8, rif: 7 }); }, p.fa[1] * .54); } }
    a.update(dt, 0, 0, hyp(p.x, p.z, this.tele.cam.position.x, this.tele.cam.position.z), true, 0);
  }
  // qualcosa che succede fra t secondi di gioco: la pausa ferma anche l'attesa
  dopo(f, t) { this.attese.push({ f, t }); }

  // il colpo arriva: il fantoccio si piega nella direzione della lama
  urta(f, s, m) { const dx = f.x - s.x, dz = f.z - s.z, l = Math.hypot(dx, dz) || 1, k = m.gesto === 'slash' ? .5 : m.gesto === 'slash2' ? -.5 : 0; f.dx = dx / l + dz / l * k; f.dz = dz / l - dx / l * k; f.v += m.forte ? 5.2 : 3.4; const p = { x: f.x - dx / l * .3, y: f.y + 1.15, z: f.z - dz / l * .3 }; this.fx.impatto(p, 'fis', dx, dz, m.forte); this.snd.suona('hit', { v: m.forte ? 1 : .8, r: m.forte ? .8 : 1 }); this.snd.suona('scopa', { v: .9, r: 1.5 }); for (let i = 0; i < (m.forte ? 14 : 8); i++) this.fx.p(p.x, p.y, p.z, f.dx * 2 + (Math.random() - .5) * 4, 1 + Math.random() * 2.4, f.dz * 2 + (Math.random() - .5) * 4, 0x8a7040, .07 + Math.random() * .06, .7, 3, -9, 1); }
  // ciò che si può usare qui vicino
  vicino() { const s = this.io.s; let b = null, bd = 9; for (const q of this.mondo.cose) if (q.k !== 'fantoccio') { const d = hyp(q.x, q.z, s.x, s.z); if (d < q.r && Math.abs(q.y - s.y) < 2.2 && d < bd) { b = q; bd = d; } } if (b !== this.cosa) { this.cosa = b; this.hud.invito(b && (b.k === 'persona' ? Tx`Parla con ${b.p.n[0].toLowerCase() + b.p.n.slice(1)}` : Tx('Guarda oltre la grata'))); } }
  usa(q) { if (q.k === 'persona') { const L = q.p.dice; q.i = ((q.i ?? -1) + 1) % L.length; this.hud.dice(q.p.n, L[q.i]); this.snd.suona('pagina', { v: .8 }); } else { const L = [Tx('La grata è chiusa a chiave dall’interno.'), Tx('Dietro le sbarre la scala continua. La luce respira piano, come qualcuno che dorme.'), Tx('Non è ancora ora di scendere.')]; q.i = ((q.i ?? -1) + 1) % L.length; this.hud.dice('', L[q.i]); } }
}
const ASSE = new THREE.Vector3();
