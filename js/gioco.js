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
import { cripta } from './cripta.js';
import { Livello } from './livello.js';
import { Mischia } from './nemici.js';
import { Creature } from './creature.js';
import { Segni } from './segni.js';
import { Mappa } from './mappa.js';
import * as partita from './partita.js';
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
    this.post = new Post(this.r); this.env = new Env(this.r, this.post); this.tele = new Telecamera(); this.mis = new Misura(this); this.snd = new Suoni(this); this.hud = new Hud(this); this.com = new Comandi(cv, this); this.creature = new Creature(this); this.segni = new Segni(); this.mappa = new Mappa(document.getElementById('mappa')); this.dolore = 0;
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
    this.fx = new FX(); Object.assign(this.env.day, { fix: 20.35, calm: 1, wx: 'sereno' }); this.casa = W; this.scena = W.scena = this.nuovaScena(W); this.io = new Giocatore(ASPETTI[this.opt.sesso], this); this.abita(W);
    this.gente = W.gente.map(p => { const a = new Actor(p.d, { seed: p.d.seed }), y = W.O.suolo(p.x, p.z, W.h(p.x, p.z) + .8); a.g.position.set(p.x, y, p.z); a.g.rotation.y = p.ry; a.rig.ruolo(p.ruolo || 'folk'); this.scena.add(a.g); W.O.metti([{ t: 1, x: p.x, z: p.z, r: .32, y0: y - .5, y1: y + 1.8, tronco: 1, vetro: 1 }]); W.cose.push({ k: 'persona', x: p.x, y, z: p.z, r: 2.6, p }); return { p, a, t: Math.random() }; });
    H.carico(Tx('Qualcuno aspetta alla porta'), .9); await preload([this.io.d, ...W.gente.map(p => p.d)], k => H.carico(null, .9 + .1 * k));
    this.titolo(); this.giro(performance.now());
  }
  nuovaScena(W) { const s = new THREE.Scene(); s.fog = new THREE.Fog(0); s.add(W.g); return s; }
  // si passa in un altro luogo: scena, luci, suoni ed effetti lo seguono
  abita(W) {
    this.mondo = W; this.scena = W.scena; this.scena.add(this.fx.g, this.segni.g, this.io.a.g); this.env.set(this.scena, W); this.fx.suolo(W); this.attese = []; this.cosa = null; this.creature.svuota(); this.segni.svuota(); const sotto = !!W.L; this.snd.ambiente(sotto ? 'cripta' : 'paese'); this.mappa.entra(W.L || null, this.disc?.visto); this.hud.sotto(sotto); this.taglia();
  }
  libera(W) { if (!W || W === this.casa) return; W.scena.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.geometry && !this.fx.g.getObjectById(o.id) && !this.segni.g.getObjectById(o.id) && o !== this.env.sky) o.geometry.dispose(); }); }

  // schermata iniziale: chi scenderà, davanti alla chiesa
  titolo() { this.stato = 'titolo'; this.pausa = false; if (this.mondo !== this.casa) { const v = this.mondo; this.mischia = null; this.disc = null; this.abita(this.casa); this.libera(v); } this.ristora(); this.snd.musica('malpasso'); const W = this.mondo, x = -1.25, z = -20; this.io.metti(x, W.O.suolo(x, z, 99), z, .5); this.hud.titolo(partita.legge()); }
  aspetto(s) { this.opt.sesso = s; this.io.corpo(ASPETTI[s]); this.scrivi(); }
  // vita e forza di chi non è in discesa
  ristora() { const s = this.io.s; s.vitaMax = s.vita = 1000; s.forza = 100; s.morto = 0; this.io.at.rec.fill(0); this.dolore = 0; }
  entra() { this.hud.velo(1); this.snd.suona('ok'); this.snd.suona('campana', { v: .5, dopo: .9 }); setTimeout(() => this.inPaese(), 420); this.com.prendi(); }
  inPaese(da) {
    const v = this.mondo; if (v !== this.casa) { this.mischia = null; this.abita(this.casa); this.libera(v); } this.disc = null; const W = this.casa, n = da === 'scala' ? { x: 0, z: -35.5, yaw: 0 } : W.nascita; this.ristora(); W.chiudi?.(); this.io.metti(n.x, W.O.suolo(n.x, n.z, 99), n.z, n.yaw); Object.assign(this.tele, { yaw: n.yaw, pitch: .12, f: null, D: this.tele.distV }); this.stato = 'gioco'; this.resto = 0; this.snd.musica('malpasso'); this.hud.gioco(); this.hud.luogo(W.Z.n, Tx('L’ultima porta prima di scendere')); this.hud.velo(0);
  }
  ferma(si) { if (this.stato !== 'gioco' || this.pausa === si || this.io.s.morto || this.viaggio) return; this.snd.suona(si ? 'pagina' : 'ok', { v: .7 }); this.pausa = si; this.com.giuS.clear(); if (si) { this.com.libera(); this.hud.pausa(!!this.disc); } else { this.hud.gioco(); this.com.prendi(); } }

  // ---------- la discesa ----------
  // d: una discesa (partita.js); si costruisce il suo livello e ci si entra
  async scendi(d) {
    if (this.viaggio) return; this.viaggio = true; const H = this.hud, ripresa = !!d.dove; H.velo(1); this.snd.suona('scala'); this.snd.musica(null); await new Promise(r => setTimeout(r, 450)); H.scendendo(d.piano); H.velo(0); const s = this.io.s, prima = this.mondo;
    try {
      const avanza = (t, k) => { H.carico(t && Tx(t), k); return new Promise(r => setTimeout(r, 16)); }; await avanza('Si scava', .05); const L = new Livello(d.seme, d.piano), W = await cripta(L, avanza); W.scena = this.nuovaScena(W); const M = new Mischia(L, W.O, d.piano, { morti: d.morti }); await this.creature.prepara(M, k => H.carico(Tx('Qualcosa si muove, là sotto'), .82 + .16 * k));
      this.disc = d; this.abita(W); if (prima !== this.casa) this.libera(prima); this.mischia = M; if (M.cadutoCapo) this.apri(true);
      const p = d.dove || L.nascita, o = this.io, v = s.vita, f = d.vita; o.metti(p.x, W.O.suolo(p.x, p.z, L.quota(p.x, p.z) + .5), p.z, p.yaw); o.s.vitaMax = partita.vitaMax(d.segni); o.s.forza = partita.forza(d.segni); o.s.vita = Math.min(o.s.vitaMax, f ?? (d.piano > 1 ? v : 1e9)); M.entra(o.s); d.dove = null; d.vita = null;
      const c = this.cose(L); W.cose = c; Object.assign(this.tele, { yaw: p.yaw, pitch: .12, f: null, D: this.tele.distV }); this.stato = 'gioco'; this.resto = 0; this.pausa = false; partita.cancella();
      H.gioco(); H.velo(1); H.fineCarico(); setTimeout(() => H.velo(0), 60); this.snd.suona('sotto', { v: .8, dopo: .3 }); this.snd.musica('cripte'); H.luogo(Tx`Livello ${d.piano}`, ripresa ? Tx('Il fuoco è ancora acceso') : W.Z.n); if (d.piano === 1 && !ripresa) this.dopo(() => H.dice('', Tx('Il pavimento è crepato, e da sotto sale luce. Le crepe corrono verso il guardiano: è lui che tiene chiusa la scala.'), 1), 6);
    } catch (e) { console.error(e); H.fineCarico(); this.inPaese(); throw e; } finally { this.viaggio = false; }
  }
  cose(L) { const [a, b] = L.salita.c[2], o = [{ k: 'risalita', x: L.x(a), y: L.quota(L.x(a), L.x(b)), z: L.x(b), r: 3.2 }]; for (const R of L.rifugi || []) o.push({ k: 'rifugio', x: R.x, y: R.y, z: R.z, r: 3.4 }); { const [i, j] = L.discesa.c[0]; o.push({ k: 'grataGiu', x: L.grata.x, y: L.stanze[1].y, z: L.grata.z, r: 3.4 }); void i; void j; } return o; }
  // la grata della discesa sale quando il guardiano è caduto
  apri(subito) { const g = this.mondo.grata; if (!g || g.su) return; g.su = subito ? 1 : .001; this.mondo.O.togli(g.o); if (!subito) this.snd.suona('grata', { x: g.o.x, y: g.y + 2, z: g.o.z, v: 1.1, rif: 16 }); }
  salvaQui() { const d = this.disc, s = this.io.s; const ok = partita.salva({ ...d, morti: this.caduti(), visto: [...this.mappa.v], vita: s.vita, dove: { x: s.x, z: s.z, yaw: this.tele.yaw } }); this.snd.suona('cura', { v: .8 }); if (!ok) return this.hud.dice('', Tx('Il browser non permette di salvare. Se esci, la discesa si perde.')); this.hud.velo(1); setTimeout(() => { this.com.libera(); this.titolo(); this.hud.velo(0); }, 450); }
  caduti() { return [...new Set(this.disc.morti)]; }

  giro(t) {
    requestAnimationFrame(q => this.giro(q)); const vero = clamp((t - (this.ultimo || t)) / 1000 || .016, .001, 1); this.ultimo = t; if (document.hidden) return;
    const t0 = performance.now(); this.fotogramma(Math.min(vero, .1)); const ms = performance.now() - t0; this.mis.giro(t, ms); this.andatura(vero, ms);
  }
  // un passo delle regole: sempre lo stesso tempo, così il risultato non dipende dallo schermo
  passo() {
    const C = this.com, c = C.verso(this.tele.yaw); this.tempo += PASSO; c.corre = C.giu('corre'); c.salta = C.colto('salta'); c.schiva = C.colto('schiva'); c.attacca = C.colto('attacca') || C.giu('attacca'); C.passo(PASSO);
    c.chiede = 0; for (let k = 2; k < 7; k++) if (C.colto('ab' + k)) c.chiede = k; const M = this.mischia; if (M) for (const u of M.vivi || []) { u.px = u.x; u.py = u.y; u.pz = u.z; u.pyaw = u.yaw; }
    this.io.passo(c, this, PASSO); if (M) { M.passo(PASSO); const E = M.ev; M.ev = []; for (const e of E) this.evento(e); this.luoghi(); } else if (this.casa.soglia?.(this.io.s) && !this.viaggio) this.scendi(partita.nuova()); this.vicino(); if (C.colto('usa') && this.cosa) this.usa(this.cosa);
    for (const f of this.mondo.cose) if (f.m && (f.a || f.v)) { f.v += (-130 * f.a - 6.5 * f.v) * PASSO; f.a += f.v * PASSO; if (Math.abs(f.a) + Math.abs(f.v) < 2e-3) f.a = f.v = 0; }
  }
  // ciò che è successo nella mischia in questo passo
  evento(e) {
    const s = this.snd, io = this.io, mio = e.s === io.s; this.creature.evento(e); switch (e.k) {
      case 'desto': if (e.u.D.capo && this.snd.nome !== 'guardiano') { s.suona('desto', { v: 1 }); s.musica('guardiano'); this.hud.capo(e.u); } break;
      case 'colpito': this.hud.numero(e.u, e.d, e.crit); this.hud.bersaglio(e.u); break;
      case 'ferito': if (mio) { io.ferito(e); this.dolore = Math.min(1, this.dolore + .35 + e.d / io.s.vitaMax * 2); this.tele.scossa = Math.max(this.tele.scossa, .3 + e.d / io.s.vitaMax * 1.6); } break;
      case 'schivato': if (mio && !(this.schivT > this.tempo)) { this.schivT = this.tempo + .5; this.hud.avviso(Tx('Schivato')); s.suona('swing', { v: .5, r: 1.3 }); } break;
      case 'morto': if (e.u.nome !== 'servo') this.disc.morti.push(e.u.nome); break;
      case 'globo': s.suona('heal', { v: .7 }); this.fx.rise({ x: io.s.x, y: io.s.y, z: io.s.z }, 0xff5040, 10, .5); break;
      case 'capoCaduto': this.disc.segni++; io.s.vitaMax = partita.vitaMax(this.disc.segni); io.s.forza = partita.forza(this.disc.segni); s.musica(null); s.suona('vinto', { v: 1, dopo: 1.2 }); this.hud.capo(null); this.dopo(() => { this.apri(); this.hud.luogo(Tx('La grata si alza'), Tx`${e.u.D.n} è caduto. Senti il suo peso nelle braccia: sei più forte.`); this.dopo(() => s.musica('cripte'), 7); }, 2.6); break;
      case 'caduto': if (mio) this.muori(e.da); break;
    }
  }
  muori(da) { const io = this.io; io.a.rig.play('deathB', 1.1); this.snd.suona(io.d.sex ? 'dief' : 'die', { v: .9 }); this.snd.musica(null); this.snd.suona('campana', { v: .7, r: .7, dopo: 1.2 }); const p = this.disc.piano; partita.cancella(); this.hud.capo(null); this.dopo(() => { this.com.libera(); this.hud.morte(p, da?.D?.n); }, 2.2); }
  // rifugi: il fuoco cura e tiene fuori chi insegue; in fondo alla scala si scende
  luoghi() {
    const L = this.mondo.L, s = this.io.s, c = L.casella(L.i(s.x), L.i(s.z)); if (s.morto) return; if (c?.R?.k === 'rifugio') { this.goccia = (this.goccia || 0) + s.vitaMax * .07 * PASSO; if (this.goccia > 1) { s.vita = Math.min(s.vitaMax, s.vita + Math.floor(this.goccia)); this.goccia %= 1; } for (const u of this.mischia.vivi) if (u.stato === 'caccia') { u.stato = 'torna'; u.chi = null; u.m = null; } if (!this.alFuoco) { this.alFuoco = 1; this.hud.luogo(Tx('Rifugio'), Tx('Qui non ti seguono. Il fuoco rimette in piedi.')); } } else this.alFuoco = 0;
    if (c && c.p === L.discesa && c.k >= 2 && !this.viaggio) { const d = this.disc; if (d.piano >= 10) { if (!this.detto) { this.detto = 1; this.hud.dice('', Tx('Da qui in giù la scala è crollata. Il resto del pozzo si apre con le prossime versioni.')); } return; } this.scendi({ ...d, piano: d.piano + 1, morti: [], visto: [], vita: s.vita, dove: null }); }
  }
  fotogramma(dt) {
    const T = this.tele, W = this.mondo, gioca = this.stato === 'gioco', corre = gioca && !this.pausa, d = this.pausa ? 0 : dt;
    if (corre) { T.gira(this.com.dx, this.com.dy, this.opt.sens); this.com.dx = this.com.dy = 0; this.resto += dt; let n = 0; while (this.resto >= PASSO && n++ < 8) { this.resto -= PASSO; this.passo(); } if (n > 8) this.resto = 0; }
    if (this.viaggio) return; if (this.mondo.grata?.su > 0 && this.mondo.grata.su < 1) { const g = this.mondo.grata; g.su = Math.min(1, g.su + d / 3.4); } if (this.mondo.grata) this.mondo.grata.m.position.y = this.mondo.grata.y + (this.mondo.grata.su || 0) * (this.mondo.grata.corsa || 4.1);
    if (gioca) { this.io.disegna(corre ? clamp(this.resto / PASSO) : 1, d, T, W); if (corre) T.update(dt, this.io.pos, W, this.io.s.cap ? 1 : this.io.s.corre && Math.hypot(this.io.s.vx, this.io.s.vz) > 7 ? .8 : 0); }
    else if (this.stato === 'titolo') { const t = this.ora = (this.ora || 0) + dt, p = this.io.s, a = Math.sin(t * .11) * .05, st = innerWidth / innerHeight; this.io.disegna(1, dt, { yaw: p.yaw + .1, pitch: 0, D: 4 }, W); T.guarda(.35 + a * 5, p.y + 1.3, p.z + 4.5, .35 - (st > 1.2 ? 3.7 : 1.6), p.y + 2.35, p.z - 5.5, 46); }
    if (this.attese.length) { const L = this.attese; this.attese = []; for (const e of L) if ((e.t -= d) > 0) this.attese.push(e); else e.f(); }
    const foc = this.io.pos; if (W === this.casa) for (const u of this.gente) this.anima(u, d, foc); if (this.mischia && gioca) this.creature.update(this.mischia, corre ? clamp(this.resto / PASSO) : 1, d, T.cam.position); this.segni.update(gioca ? this.mischia : null, d, this.fx, this.tempo); if (gioca) this.mappa.update(d || dt, foc.x, foc.z, T.yaw, this.mischia);
    { const F = this.post.fin.uniforms, s = this.io.s; this.dolore = Math.max(0, this.dolore - d * 1.4); const basso = gioca && !s.morto ? clamp(1 - s.vita / s.vitaMax / .3) : 0; F.uHurt.value = Math.min(1, this.dolore + basso * (.45 + .2 * Math.sin(this.tempo * 6))); F.uGrey.value = damp(F.uGrey.value, gioca && s.morto ? .85 : 0, 2, dt); if (basso > 0 && d && (this.cuoreT = (this.cuoreT || 0) - d) <= 0) { this.cuoreT = 1.05 - .3 * basso; this.snd.suona('cuore', { v: .6 + .4 * basso, vario: 0, eco: 0 }); } }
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
  vicino() { const s = this.io.s; let b = null, bd = 9; if (s.morto) { b = null; } else for (const q of this.mondo.cose) if (q.k !== 'fantoccio' && !(q.k === 'grataGiu' && this.mondo.grata?.su) && !(q.k === 'grata' && this.mondo.grata?.su)) { const d = hyp(q.x, q.z, s.x, s.z); if (d < q.r && Math.abs(q.y - s.y) < 2.2 && d < bd) { b = q; bd = d; } } if (b !== this.cosa) { this.cosa = b; this.hud.invito(b && (b.k === 'persona' ? Tx`Parla con ${b.p.n[0].toLowerCase() + b.p.n.slice(1)}` : { grata: Tx('Alza la grata'), rifugio: Tx('Dormi: salva ed esci'), risalita: Tx('Torna a Malpasso'), grataGiu: Tx('Guarda oltre la grata') }[b.k])); } }
  usa(q) {
    if (q.k === 'persona') { const L = q.p.dice; q.i = ((q.i ?? -1) + 1) % L.length; this.hud.dice(q.p.n, L[q.i]); this.snd.suona('pagina', { v: .8 }); }
    else if (q.k === 'grata') { this.apri(); this.tele.scossa = .25; this.hud.dice('', Tx('La grata sale. Dietro, la scala continua. Quando sei pronto, scendi.'), 1); }
    else if (q.k === 'grataGiu') this.hud.dice('', Tx('Oltre le sbarre la scala scende ancora. Finché il guardiano di questo livello è in piedi, non si apre.'));
    else if (q.k === 'risalita') { if (!q.certo || q.certo < this.tempo) { q.certo = this.tempo + 6; this.hud.dice('', Tx('Se torni su, la prossima volta riparti dal primo livello, e sarà diverso. Premi ancora F per risalire.')); } else { this.hud.velo(1); setTimeout(() => this.inPaese('scala'), 450); } }
    else if (q.k === 'rifugio') { if (this.mischia.vivi?.some(u => !u.morto && u.stato === 'caccia' && hyp(u.x, u.z, q.x, q.z) < 14)) return this.hud.dice('', Tx('C’è qualcuno troppo vicino per dormire.')); if (!q.certo || q.certo < this.tempo) { q.certo = this.tempo + 6; this.hud.dice('', Tx('Il giaciglio è asciutto. Premi ancora F per dormire: la discesa si salva qui e il gioco torna alla schermata iniziale.')); } else this.salvaQui(); }
  }
}
const ASSE = new THREE.Vector3();
