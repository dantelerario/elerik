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
import { Livello, GEN } from './livello.js';
import { Mischia } from './nemici.js';
import { Creature } from './creature.js';
import { Segni } from './segni.js';
import { Mappa } from './mappa.js';
import { Effetti } from './effetti.js';
import { Bottino } from './bottino.js';
import { Finestre, banco } from './finestre.js';
import { Passaggio } from './passaggio.js';
import * as eroi from './eroi.js';
import { conta, kitDi, potere, nomeDi, COLORI } from './oggetti.js';
import { attesa, inTregua, tregua } from './mosse.js';
import { posaDi, ARMI } from './armi.js';
import * as partita from './partita.js';
import { PASSO } from './moto.js';
import { clamp, damp, hyp, angDiff } from './util.js';
import { Tx } from './lingua.js';
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0]; // lati delle caselle, come in livello.js

const CHIAVE = 'elerik:opzioni';
// in paese gira la stessa mischia di sotto, ma c'è tregua: armi e magie si provano solo nel cortile dei fantocci
const PAGLIA = { n: Tx('Fantoccio'), fantoccio: 1, vita: 1e6, v: 0, r: .34, h: 1.8, vista: 0, pausa: [9, 9], mosse: [], voce: '' };

export class Gioco {
  constructor(cv) {
    this.cv = cv; this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; ombreLeggere(this.r); this.r.info.autoReset = false; this.r.toneMapping = THREE.NoToneMapping;
    // gli aiuti per chi sviluppa si accendono con ?dev nell'indirizzo e si spengono con ?dev=0
    this.opt = { q: 2, man: 0, gr: 0, sens: 1, sesso: 0, fps: 0, vm: .6, ve: .8, ...this.leggi() }; { const q = new URLSearchParams(location.search); if (q.has('dev')) { this.opt.dev = q.get('dev') === '0' ? 0 : 1; this.scrivi(); } } this.stato = 'carico'; this.pausa = false; this.tempo = 0; this.resto = 0; this.attese = [];
    this.post = new Post(this.r); this.env = new Env(this.r, this.post); this.tele = new Telecamera(); this.mis = new Misura(this); this.snd = new Suoni(this); this.hud = new Hud(this); this.com = new Comandi(cv, this); this.creature = new Creature(this); this.eff = new Effetti(this); this.bott = new Bottino(this); this.fin = new Finestre(this); this.porta = new Passaggio(this); this.libro = eroi.leggi(); this.eroe = null; this.merci = {}; addEventListener('pagehide', () => this.registra(1)); document.addEventListener('visibilitychange', () => document.hidden && this.registra(1)); this.segni = new Segni(); this.mappa = new Mappa(document.getElementById('mappa')); this.dolore = 0;
    // chi arriva la prima volta con una scheda integrata parte da Media a tre quarti di risoluzione. Il gradino trovato si riprende anche con la qualità scelta a mano: fino alla 0.9.2 alla riapertura tornava la risoluzione piena, e da lì non scendeva più
    if (!('gr' in this.leggi()) && this.mis.integrata()) this.opt.gr = 4; this.opt.gr = clamp(this.opt.gr || 0, 0, this.gradini().length - 1); [this.opt.q, this.scala] = this.gradini()[this.opt.gr]; this.taglia(); addEventListener('resize', () => this.taglia());
  }
  leggi() { try { return JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch { return {}; } }
  scrivi() { try { localStorage.setItem(CHIAVE, JSON.stringify(this.opt)); } catch { /* senza memoria si gioca lo stesso */ } }

  // la scena si disegna a fattore «scala» e poi si ingrandisce con cura: cala se la scheda grafica non ce la fa, e sugli schermi molto fitti non passa mai un certo numero di punti
  taglia() {
    const w = innerWidth, h = innerHeight, q = this.opt.q, pr = Math.min(devicePixelRatio || 1, [1, 1.25, 1.5, 2][q]), W = Math.round(w * pr), H = Math.round(h * pr), k = Math.min(this.scala || 1, Math.sqrt([2.1e6, 2.8e6, 3.2e6, 9e6][q] / (W * H)));
    this.r.setPixelRatio(1); this.r.setSize(W, H, false); trame(q, this.r); this.post.aoOn = q > 0; this.post.q2 = q > 1 ? q - 1 : 0; this.post.size(Math.round(W * k), Math.round(H * k), q > 2 ? 4 : q ? 2 : 0, W);
    this.tele.cam.aspect = w / h; this.tele.cam.updateProjectionMatrix(); const s = this.env.sun.shadow, m = [1536, 2048, 2048, 4096][q]; if (s.mapSize.x !== m) { s.mapSize.set(m, m); s.map?.dispose(); s.map = null; }
    this.env.R = [26, 34, 42, 50][q]; dettaglio(q); this.mondo?.T.fitta?.(q);
  }
  // qualità automatica: un gradino per volta, prima la risoluzione e poi il dettaglio; quando c'è margine riprova a salire
  gradini() { return this.opt.man ? [1, .85, .75, .65, .55].map(k => [this.opt.q, k]) : [[2, 1], [2, .85], [1, 1], [1, .85], [1, .75], [1, .65], [0, .85], [0, .7], [0, .55]]; }
  gradino(i) { const L = this.gradini(), g = clamp(i, 0, L.length - 1); [this.opt.q, this.scala] = L[g]; this.opt.gr = g; this.ema = .016; this.lento = this.svelto = 0; this.quiete = 3; this.taglia(); this.scrivi(); }
  qualita(q) { this.opt.man = q < 0 ? 0 : 1; this.opt.cima = 0; this.fermo = 0; this.calo = null; if (q >= 0) this.opt.q = q; this.gradino(0); }
  // sotto i 44 fotogrammi al secondo scende, tanto più in fretta quanto più è lento. Se dopo due gradini non è cambiato niente, il limite non è la scheda grafica (risparmio di batteria, schermo a 30): torna dov'era
  andatura(dt, calc) {
    if (this.stato !== 'gioco' || this.pausa || document.hidden) { this.quiete = 2; return; } if ((this.quiete = (this.quiete ?? 6) - dt) > 0 || dt > .4) return;
    const e = this.ema = damp(this.ema ?? .016, dt, 1.5, dt); this.emc = damp(this.emc ?? .005, calc / 1000, 1.5, dt); const o = this.opt, i = o.gr || 0, n = this.gradini().length;
    if (e > .0225 && this.emc < e * .6) { this.svelto = 0; if ((this.lento = (this.lento || 0) + dt) < (e > .034 ? 1.2 : 2.5) || i >= n - 1 || this.fermo) return;
      const c = this.calo; if (c && e > c.e * .93) { if (++c.n > 1) { this.fermo = 1; this.calo = null; return this.gradino(c.da); } } else this.calo = { da: i, e, n: 0 };
      const g = Math.min(n - 1, i + (e > .045 ? 2 : 1)); if (this.tempo - (this.salito ?? -99) < 40) { o.cima = g; o.cimaV = window.V; } this.gradino(g); }
    // chi è già sceso da un gradino appena ritentato non ci riprova più, fino alla versione dopo o finché non si sceglie la qualità a mano
    else { this.lento = Math.max(0, (this.lento || 0) - dt); if (e < .0205 && i > (o.cimaV === window.V ? o.cima || 0 : 0)) { if ((this.svelto = (this.svelto || 0) + dt) > 25) { this.salito = this.tempo; this.calo = null; this.gradino(i - 1); } } else this.svelto = 0; }
  }
  misura(v = (this.opt.fps + 1) % 3) { this.opt.fps = v; this.mis.accendi(); this.scrivi(); } // 0 niente, 1 fps e ping, 2 con i dettagli

  async avvia() {
    let n = 0; const H = this.hud; H.carico(Tx('Si scava'), .04); await Promise.all([initPool(), loadTextures('tex/', () => H.carico(null, .05 + .06 * ++n), this.opt.q, this.r), loadLeaves()]);
    const W = this.mondo = await paese((t, k) => { H.carico(Tx(t), .25 + k * .6); return new Promise(r => setTimeout(r, 16)); }, this.opt.q);
    this.fx = new FX(); this.env.day.t = 18.5; this.orario(); this.casa = W; this.scena = W.scena = this.nuovaScena(W); this.eroe = this.libro.L.find(h => h.id === this.libro.ultimo) || this.libro.L[0] || null; this.io = new Giocatore(eroi.aspettoDi(this.eroe || eroi.nuovo('', eroi.casoAspetto(), 0)), this); this.abita(W);
    this.gente = W.gente.map(p => { const a = new Actor(p.d, { seed: p.d.seed }), y = W.O.suolo(p.x, p.z, W.h(p.x, p.z) + .8); a.g.position.set(p.x, y, p.z); a.g.rotation.y = p.ry; a.rig.ruolo(p.ruolo || 'folk'); this.scena.add(a.g); W.O.metti([{ t: 1, x: p.x, z: p.z, r: .32, y0: y - .5, y1: y + 1.8, tronco: 1, vetro: 1 }]); W.cose.push({ k: 'persona', x: p.x, y, z: p.z, r: 2.6, p }); return { p, a, t: Math.random() }; });
    H.carico(Tx('Qualcuno aspetta alla porta'), .9); await preload([this.io.d, ...W.gente.map(p => p.d)], k => H.carico(null, .9 + .1 * k));
    this.titolo(); this.giro(performance.now());
  }
  nuovaScena(W) { const s = new THREE.Scene(); s.fog = new THREE.Fog(0); s.add(W.g); return s; }
  // si passa in un altro luogo: scena, luci, suoni ed effetti lo seguono
  abita(W) {
    this.mondo = W; this.scena = W.scena; this.scena.add(this.fx.g, this.segni.g, this.io.a.g, this.eff.g, this.bott.g, this.porta.g); this.env.set(this.scena, W); this.fx.suolo(W); this.attese = []; this.cosa = null; this.hud.invito(null); this.creature.svuota(); this.segni.svuota(); this.eff.svuota(); this.bott.svuota(); this.porta.chiudi(1); this.lettura = null; this.aiuti(); const sotto = !!W.L; this.snd.ambiente(sotto ? 'cripta' : 'paese'); this.mappa.entra(W.L || null, this.disc?.visto); this.hud.sotto(sotto); this.taglia();
  }
  // la strada segnata e la direzione del guardiano: solo per chi sviluppa
  get dev() { return !!this.opt.dev; }
  aiuti() { if (this.mondo?.guida) this.mondo.guida.visible = this.dev && !!this.opt.via; }
  libera(W) { if (!W || W === this.casa) return; W.scena.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.geometry && !this.fx.g.getObjectById(o.id) && !this.segni.g.getObjectById(o.id) && !this.eff.g.getObjectById(o.id) && !this.bott.g.getObjectById(o.id) && !this.porta.g.getObjectById(o.id) && o !== this.env.sky) o.geometry.dispose(); }); }

  // schermata iniziale: chi scenderà, davanti alla chiesa
  titolo() {
    this.registra(1); this.stato = 'titolo'; this.pausa = false; this.lascia(); if (this.mondo !== this.casa) { const v = this.mondo; this.disc = null; this.abita(this.casa); this.libera(v); } this.disc = null; this.mischia = null; this.ristora(); this.orario(); this.snd.musica('malpasso'); const W = this.mondo, x = 1.5, z = 25.6; // in piazza, con la scala e la torre alle spalle
    this.io.metti(x, W.O.suolo(x, z, 99), z, .5);
    if (!this.libro.L.length) return this.nuovoEroe(); if (!this.eroe) this.eroe = this.libro.L[0]; this.rivesti(); this.hud.titolo(this.libro.L, this.eroe);
  }
  // l'ora del paese: passa (un giorno dura 48 minuti, con il suo tempo che fa), oppure resta sempre notte. Nella schermata iniziale è sempre sera
  orario(dopo = 0) { const D = this.env.day, notte = this.opt.notte || this.stato !== 'gioco'; D.fix = notte ? 20.35 : null; D.calm = notte ? 1 : 0; if (notte) D.wx = 'sereno'; else if (dopo) D.t = (D.t + dopo) % 24; }
  scegli(h) { this.eroe = h; this.libro.ultimo = h.id; this.rivesti(); }
  nuovoEroe() { const torna = this.libro.L.length ? () => this.titolo() : null; this.fin.crea(h => { this.libro.L.push(h); this.scegli(h); this.registra(1); this.entra(); }, torna); }
  elimina(h) { this.libro.L = this.libro.L.filter(q => q !== h); if (this.eroe === h) this.eroe = null; eroi.scrivi(this.libro); this.titolo(); }
  mostra(h) { this.io.corpo(eroi.aspettoDi(h), ARMI[h.E.dx.f].ruolo); }
  // i personaggi si salvano da soli: subito se conta, altrimenti ogni pochi secondi
  registra(subito) { if (subito || this.sporco) { this.sporco = 0; if (this.eroe && this.libro.L.length) eroi.scrivi(this.libro); } }
  // ciò che si indossa diventa numeri, abilità e aspetto
  rivesti() {
    const h = this.eroe, io = this.io, s = io.s; if (!h) return; const S = this.stat = conta(h.E, h.w, h.lv, h.car), K = kitDi(h.E, h.w, h.doni, S.C), q = s.vitaMax ? s.vita / s.vitaMax : 1; Object.assign(s, S, { el: K.el, elS: K.elS || K.el, schiena: K.schiena, urto: K.urto, magico: K.mana, sta: Math.min(s.sta, S.staMax), mana: Math.min(s.mana, S.manaMax), vita: Math.max(s.morto ? 0 : 1, Math.round(Math.min(1, q || 0) * S.vitaMax)) }); io.at.kit = K; io.at.ric = S.ricarica; const D = h.E[h.w ? 'dx2' : 'dx']; io.corpo(eroi.aspettoDi(h), ARMI[D?.f]?.ruolo || 'melee'); this.hud.barra(1); }
  ristora() { const s = this.io.s; s.morto = 0; s.vitaMax ||= 1000; s.vita = s.vitaMax; s.sta = s.staMax; s.mana = s.manaMax; this.io.at.rec = {}; this.dolore = 0; }
  entra() { this.hud.velo(1); this.snd.suona('ok'); this.snd.suona('campana', { v: .5, dopo: .9 }); setTimeout(() => this.inPaese(), 420); this.com.prendi(); }
  // da: 'scala' se si risale a piedi, 'portale' se si arriva da una pergamena. Con un portale aperto la discesa resta in attesa
  inPaese(da) {
    const v = this.mondo, h = this.eroe, W = this.casa, aperto = !!h.disc?.portale; if (!aperto) { this.lascia(); h.disc = null; } if (v !== W) { this.mischia = null; this.disc = null; this.abita(W); if (v !== this.sospeso?.W) this.libera(v); } this.disc = null;
    const P = W.portale, n = da === 'scala' ? { x: 0, z: -35.5, yaw: 0 } : aperto ? { x: P.x + Math.sin(P.yaw) * .8 - Math.cos(P.yaw) * 2.3, z: P.z + Math.cos(P.yaw) * .8 + Math.sin(P.yaw) * 2.3, yaw: P.yaw } : W.nascita; this.rivesti(); this.ristora(); W.chiudi?.(); this.io.metti(n.x, W.O.suolo(n.x, n.z, 99), n.z, n.yaw); this.palestra(); this.merci = {};
    W.cose = W.cose.filter(q => q.k !== 'portale'); if (aperto) { const y = W.O.suolo(P.x, P.z, 99); W.cose.push({ k: 'portale', x: P.x, y, z: P.z, r: 2.6 }); this.porta.apri(P.x, y, P.z, P.yaw, 1); }
    Object.assign(this.tele, { yaw: n.yaw, pitch: .12, f: null, D: this.tele.distV, volta: null, ferma: null }); this.stato = 'gioco'; this.orario(da === 'scala' ? 2 + Math.random() * 7 : 0); this.env.bakeSky(); this.resto = 0; this.snd.musica('malpasso'); this.hud.sotto(false); this.hud.gioco(); this.hud.luogo(W.Z.n, aperto ? Tx`Il portale per il piano ${h.disc.piano} resta aperto` : Tx('L’ultima porta prima di scendere')); this.hud.velo(0); const primo = !h.avviato, punti = eroi.liberi(h);
    if (primo) { h.avviato = 1; this.dopo(() => this.hud.dice('', Tx('Passata la porta c’è la piazza, e dietro la torre si esce verso la chiesa. Fabbro, guaritrice e ostessa comprano e vendono. In paese non si combatte: armi e magie si provano solo accanto ai fantocci, ai piedi della torre.'), 1), 5.5); } if (punti) this.dopo(() => this.hud.dice('', Tx`Punti da mettere nelle tue caratteristiche: ${punti}. Premi I, e ricorda che ogni arma cresce con una di loro.`, 1), primo ? 17 : 5.5); this.registra(1);
  }
  palestra() { const W = this.casa, M = this.mischia = new Mischia({ seme: 1, gruppi: [], quota: (x, z) => W.h(x, z) }, W.O, 1); M.cortile = W.cortile; for (const q of W.cose) if (q.k === 'fantoccio') { const u = M.nuovo('fantoccio', PAGLIA, q.x, q.z, 0, -1, 'f'); u.y = q.y; u.q = q; } M.entra(this.io.s); }
  merce(chi) { return this.merci[chi] ||= banco(chi, this.eroe.fondo, Math.floor(Math.random() * 1e9)); }
  // finestre: il gioco da soli si ferma e la telecamera gira davanti
  finestra(k, q = null) { if (this.stato !== 'gioco' || this.viaggio || this.io.s.morto) return; if (this.fin.k) { if (this.fin.k === k || k === 'zaino') return this.chiudi(); } else if (this.pausa) return; if (q && !this.fin.k) { const s = this.io.s; s.yaw += Math.PI; this.io.p.yaw = s.yaw; this.tele.volta = null; } this.pausa = true; this.com.giuS.clear(); this.fin.apri(k, q); this.com.libera(); this.tele.ferma = 1; this.hud.grande(false); $h().hidden = true; }
  chiudi() { if (!this.fin.k) return; this.fin.chiudi(); this.tele.ferma = null; this.tele.f = null; this.pausa = false; this.hud.gioco(); this.com.prendi(); this.registra(1); }
  // cambia coppia di armi: in mezzo alla mischia serve un respiro
  scambia() { const h = this.eroe, s = this.io.s, b = h.w ? '' : '2'; if (s.morto) return; if (!h.E['dx' + b] && !h.E['sx' + b]) return this.hud.avviso(Tx('Il secondo corredo è vuoto')); if (this.scambioT > this.tempo) return; this.scambioT = this.tempo + (s.guardia > 0 ? 4 : .4); this.io.at.m = null; s.freno = 1; s.slancio = null; h.w ^= 1; this.snd.suona('equip', { v: .9 }); this.rivesti(); this.sporco = 1; }
  bevi(f) {
    const h = this.eroe, s = this.io.s; if (s.morto) return; if (f === 'sacco') return this.stendi(); if (f === 'portale') return this.legge(); if (!eroi.quanti(h, f)) return this.hud.avviso(f === 'pozione' ? Tx('Non hai pozioni di vita') : f === 'mana' ? Tx('Non hai pozioni di mana') : Tx('Non ne hai'));
    if (f === 'pozione') { if (this.sorsoT > this.tempo) return; if (s.vita >= s.vitaMax) return this.hud.avviso(Tx('Sei già in piena salute')); this.sorsoT = this.tempo + 12; s.sorso = { v: s.vitaMax * .5 / 3, t: 3 }; } else if (f === 'mana') { if (this.sorsoMT > this.tempo) return; if (s.mana >= s.manaMax) return this.hud.avviso(Tx('Il mana è già pieno')); this.sorsoMT = this.tempo + 12; s.sorsoM = { v: s.manaMax * .5 / 3, t: 3 }; } else if (f === 'furore') { s.furie = (s.furie || []).filter(q => q.id !== 'furore'); s.furie.push({ id: 'furore', t: 30, T: 30, forza: 1.2 }); } else if (f === 'scorza') s.scudo = { v: s.vitaMax * .4, t: 20, T: 20 };
    eroi.consuma(h, f); this.snd.suona('sorso', { v: 1 }); this.io.a.rig.play('drink', .9); this.sporco = 1;
  }
  // ---------- il portale ----------
  // la pergamena si legge in tre secondi: chi si muove, colpisce o viene ferito deve ricominciare
  legge() {
    const s = this.io.s; if (!this.disc) return this.hud.dice('', Tx('Sei già a Malpasso. La pergamena serve laggiù.'), 1); if (this.lettura || s.cap || !s.terra || s.stordito > 0) return; if (!eroi.quanti(this.eroe, 'portale')) return this.hud.avviso(Tx('Non hai pergamene del portale'));
    this.lettura = { t: 0, T: 3, x: s.x, z: s.z, v: s.vita }; this.io.at.m = null; s.freno = 1; s.slancio = null; this.snd.suona('pagina', { v: .9 }); this.snd.suona('lancio_luc', { v: .5, r: .7 }); this.io.a.rig.play('coro', 3.1);
  }
  leggendo(c) {
    const L = this.lettura, s = this.io.s; if (!L) return; L.t += PASSO; const via = s.morto || s.cap || c.attacca || c.chiede || c.schiva || c.salta || hyp(s.x, s.z, L.x, L.z) > .3 || s.vita < L.v; L.v = Math.max(L.v, s.vita); if (via) { this.lettura = null; this.io.a.rig.stop?.(); this.snd.suona('no'); return this.hud.avviso(Tx('Lettura interrotta')); } if (L.t < L.T) return;
    this.lettura = null; eroi.consuma(this.eroe, 'portale'); this.sporco = 1; const W = this.mondo, C = this.mischia.campo; let a = this.tele.yaw, d = 2.4; for (const q of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.14]) { const b = this.tele.yaw + q; if ([1, 1.8, 2.4, 3].every(e => C.libero(s.x + Math.sin(b) * e, s.z + Math.cos(b) * e))) { a = b; break; } if (q === 3.14) d = .9; }
    const x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d, y = W.O.suolo(x, z, s.y + .8); W.cose = W.cose.filter(q => q.k !== 'portale'); W.cose.push({ k: 'portale', x, y, z, r: 3, yaw: a + Math.PI }); this.porta.apri(x, y, z, a + Math.PI, 0);
  }
  // si passa: di sotto tutto resta com'è, e la discesa si salva, così si può anche uscire dal gioco
  attraversa(q) {
    if (this.viaggio || this.passa) return; this.passa = 1; const d = this.disc, s = this.io.s, h = this.eroe; this.snd.suona('lancio_luc', { v: 1, r: .6 }); this.snd.suona('scala', { v: .5 }); this.hud.velo(1); s.evita = 2;
    setTimeout(() => {
      this.passa = 0; if (s.morto) return this.hud.velo(0);
      if (d) { const M = this.mischia, visto = [...this.mappa.v]; d.visto = visto; h.disc = { ...d, morti: this.caduti(), visto, vita: 1, portale: 1, dove: { x: q.x + Math.sin(q.yaw) * 1.5, z: q.z + Math.cos(q.yaw) * 1.5, yaw: q.yaw } }; this.mondo.cose = this.mondo.cose.filter(c => c !== q); for (const k of ['tiri', 'dardi', 'aree', 'anelli', 'zone', 'torrette', 'pozze', 'dopo']) M[k] = []; for (const u of M.nem) if (u.stato === 'caccia') { u.stato = 'torna'; u.chi = null; u.m = null; } this.sospeso = { W: this.mondo, M, d, id: h.id }; this.hud.capo(null); this.inPaese('portale'); }
      else this.ritorna();
    }, 450);
  }
  ritorna() {
    const h = this.eroe, S = this.sospeso, d = h.disc; if (!d) return this.hud.velo(0); if (!S || S.id !== h.id) return this.scendi({ ...d }); // dopo un'uscita dal gioco il piano si ricostruisce dal seme
    this.sospeso = null; h.disc = null; this.disc = S.d; this.abita(S.W); this.mischia = S.M; const p = d.dove, o = this.io; o.metti(p.x, S.W.O.suolo(p.x, p.z, S.W.L.quota(p.x, p.z) + .5), p.z, p.yaw); this.rivesti(); Object.assign(this.tele, { yaw: p.yaw, pitch: .12, f: null, D: this.tele.distV }); this.resto = 0; this.registra(1); this.hud.gioco(); this.hud.luogo(Tx`Piano ${d.piano}`, Tx('Il passaggio si richiude alle tue spalle')); this.snd.musica('cripte'); this.hud.velo(0);
  }
  // il piano lasciato in attesa si dimentica: la memoria della scheda grafica torna libera
  lascia() { const S = this.sospeso; this.sospeso = null; if (S && S.W !== this.mondo) this.libera(S.W); }
  stendi() { const s = this.io.s; if (!this.disc) return this.hud.dice('', Tx('Qui c’è una locanda. Il sacco a pelo serve laggiù.'), 1); if (this.mischia.vivi.some(u => !u.morto && (u.stato === 'caccia' && hyp(u.x, u.z, s.x, s.z) < 30 || hyp(u.x, u.z, s.x, s.z) < 9))) return this.hud.dice('', Tx('C’è qualcuno troppo vicino per dormire.'), 1); eroi.consuma(this.eroe, 'sacco'); this.salvaQui(); }
  ferma(si) { if (this.stato !== 'gioco' || this.fin.k || this.pausa === si || this.io.s.morto || this.viaggio) return; this.snd.suona(si ? 'pagina' : 'ok', { v: .7 }); this.pausa = si; this.com.giuS.clear(); if (si) { this.com.libera(); this.hud.pausa(!!this.disc); } else { this.hud.gioco(); this.com.prendi(); } }

  // ---------- la discesa ----------
  // d: una discesa (partita.js); si costruisce il suo livello e ci si entra
  async scendi(d) {
    // se le regole che generano i livelli sono cambiate, il rifugio di prima non c'è più: si riparte dall'inizio dello stesso piano
    if (this.viaggio) return; this.viaggio = true; const mutato = d.gen !== GEN && !!d.dove; if (mutato) Object.assign(d, { dove: null, morti: [], visto: [] }); d.gen = GEN; this.lascia(); const H = this.hud, ripresa = !!d.dove, portale = d.portale; delete d.portale; this.casa.cose = this.casa.cose.filter(q => q.k !== 'portale'); H.velo(1); this.snd.suona('scala'); this.snd.musica(null); await new Promise(r => setTimeout(r, 450)); H.scendendo(d.piano); H.velo(0); const s = this.io.s, prima = this.mondo;
    try {
      const avanza = (t, k) => { H.carico(t && Tx(t), k); return new Promise(r => setTimeout(r, 16)); }; await avanza('Si scava', .05); const L = new Livello(d.seme, d.piano), W = await cripta(L, avanza); W.scena = this.nuovaScena(W); const M = new Mischia(L, W.O, d.piano, { morti: d.morti }); await this.creature.prepara(M, k => H.carico(Tx('Qualcosa si muove, là sotto'), .82 + .16 * k));
      this.disc = d; this.abita(W); if (prima !== this.casa) this.libera(prima); this.mischia = M; if (M.cadutoCapo) this.apri(true); for (const f of W.finti) if (d.morti.includes('s' + f.n)) this.sfonda(f, true);
      const p = d.dove || L.nascita, o = this.io, v = s.vita, f = d.vita; o.metti(p.x, W.O.suolo(p.x, p.z, L.quota(p.x, p.z) + .5), p.z, p.yaw); this.rivesti(); o.s.vita = Math.round(f != null ? f * o.s.vitaMax : d.piano > 1 ? v : o.s.vitaMax); M.entra(o.s); this.eroe.fondo = Math.max(this.eroe.fondo, d.piano); this.eroe.disc = null; M.forzieri.forEach((q, i) => { if (q.aperto) { const c = W.coperchi[i]; c.rotation.order = 'YXZ'; c.rotation.x = -1.7; } }); d.dove = null; d.vita = null;
      const c = this.cose(L); W.cose = c; Object.assign(this.tele, { yaw: p.yaw, pitch: .12, f: null, D: this.tele.distV }); this.stato = 'gioco'; this.resto = 0; this.pausa = false; this.registra(1);
      H.gioco(); H.velo(1); H.fineCarico(); setTimeout(() => H.velo(0), 60); this.snd.suona('sotto', { v: .8, dopo: .3 }); this.snd.musica('cripte'); H.luogo(Tx`Piano ${d.piano}`, portale ? Tx('Il passaggio si richiude alle tue spalle') : ripresa ? Tx('Il fuoco è ancora acceso') : W.Z.n); if (mutato) this.dopo(() => H.dice('', Tx('Mentre dormivi il sottosuolo si è mosso: le stanze non sono più quelle. Riparti dall’inizio di questo piano.'), 1), 4); else if (d.piano === 1 && !ripresa) this.dopo(() => H.dice('', Tx('Da qualche parte, in fondo, un guardiano tiene chiusa la scala. Sulla mappa le porte che pulsano sono quelle da cui non sei ancora passato.'), 1), 6);
    } catch (e) { console.error(e); H.fineCarico(); this.inPaese(); throw e; } finally { this.viaggio = false; }
  }
  cose(L) { const [a, b] = L.salita.c[2], o = [{ k: 'risalita', x: L.x(a), y: L.quota(L.x(a), L.x(b)), z: L.x(b), r: 3.2 }]; for (const R of L.rifugi || []) o.push({ k: 'rifugio', x: R.x, y: R.y, z: R.z, r: 3.4 }); { const [i, j] = L.discesa.c[0]; o.push({ k: 'grataGiu', x: L.grata.x, y: L.quota(L.x(i), L.x(j)), z: L.grata.z, r: 3.4 }); } for (const f of this.mondo.finti || []) if (!f.su) o.push({ k: 'murato', f, x: f.x - DX[f.l] * .6, y: f.y, z: f.z - DZ[f.l] * .6, r: 2.6 }); return o; }
  // la grata della discesa sale quando il guardiano è caduto
  apri(subito) { const g = this.mondo.grata; if (!g || g.su) return; g.su = subito ? 1 : .001; this.mondo.O.togli(g.o); if (!subito) this.snd.suona('grata', { x: g.o.x, y: g.y + 2, z: g.o.z, v: 1.1, rif: 16 }); }
  // un arco murato crolla: dietro c'è una stanza che la mappa non mostrava
  sfonda(f, subito) {
    if (f.su) return; f.su = 1; f.m.visible = false; f.p.aperto = 1; this.mondo.O.togli(f.o); this.mappa.conta(); if (subito) return; this.disc.morti.push('s' + f.n); const s = this.snd, q = { x: f.x, y: f.y + 1.5, z: f.z, rif: 14 }, dx = DX[f.l], dz = DZ[f.l]; s.suona('schianto', { ...q, v: 1, r: .8 }); s.suona('grata', { ...q, v: .5, r: .7 }); this.tele.scossa = .7; this.env.pulse({ x: f.x, y: f.y + 1.6, z: f.z }, 0xffb060, 5, .6);
    for (let i = 0; i < 120; i++) { const a = (Math.random() - .5) * 3, y = Math.random() * 3.6, v = Math.random(); this.fx.p(f.x + dz * a, f.y + y, f.z + dx * a, (v - .7) * dx * 3 + (Math.random() - .5), Math.random() * 1.6 - .4, (v - .7) * dz * 3 + (Math.random() - .5), i % 3 ? 0x4a4640 : 0x6a6256, .3 + Math.random() * .5, .9 + Math.random() * 1.2, 1, i % 3 ? 0 : 7, 1.6); }
    this.eff.macerie?.(f.x, f.y, f.z, dx, dz); this.cosa = null; this.mondo.cose = this.mondo.cose.filter(c => c.f !== f); this.hud.avviso(Tx('Una stanza nascosta'));
  }
  salvaQui() { const d = this.disc, s = this.io.s, h = this.eroe; h.disc = { ...d, morti: this.caduti(), visto: [...this.mappa.v], vita: s.vita / s.vitaMax, dove: { x: s.x, z: s.z, yaw: this.tele.yaw } }; this.snd.suona('cura', { v: .8 }); if (!eroi.scrivi(this.libro)) return this.hud.dice('', Tx('Il browser non permette di salvare. Se esci, la discesa si perde.'), 1); this.disc = null; this.hud.velo(1); this.stato = 'attesa'; setTimeout(() => { this.com.libera(); this.titolo(); this.hud.velo(0); }, 450); }
  caduti() { return [...new Set(this.disc.morti)]; }

  giro(t) {
    requestAnimationFrame(q => this.giro(q)); const vero = clamp((t - (this.ultimo || t)) / 1000 || .016, .001, 1); this.ultimo = t; if (document.hidden) return;
    const t0 = performance.now(); this.fotogramma(Math.min(vero, .1)); const ms = performance.now() - t0; this.mis.giro(t, ms); this.andatura(vero, ms);
  }
  // un passo delle regole: sempre lo stesso tempo, così il risultato non dipende dallo schermo
  // non c'è di che pagare un'abilità
  manca(che, k) { this.hud.nega(k); this.hud.povero(che); if (!(this.noT > this.tempo)) { this.noT = this.tempo + .5; this.snd.suona('no', { v: .6 }); } }
  // dentro o fuori dal cortile dei fantocci. Chi entra a piedi lo viene a sapere; chi esce non si porta dietro il colpo già chiesto
  cortile() { const s = this.io.s, a = this.io.at, C = this.mischia?.cortile, t = inTregua(C, s.x, s.z); if (s.tregua && !t && !(this.cortT > this.tempo)) this.hud.avviso(Tx('Qui puoi provare armi e magie'), 1); if (C && !t) this.cortT = this.tempo + 20; if (t && a.coda && a.coda !== 6) a.coda = 0; s.tregua = t; }
  // in paese non si combatte: lo si dice a chi ci prova, senza insistere
  vietato(k) { if (k) this.hud.nega(k); if (this.vietT > this.tempo) return; this.vietT = this.tempo + 1.2; this.snd.suona('no', { v: .6 }); this.hud.avviso(Tx('In paese attacchi e magie solo accanto ai fantocci')); }
  passo() {
    const C = this.com, c = C.verso(this.tele.yaw); this.tempo += PASSO; c.corre = C.giu('corre'); c.salta = C.colto('salta'); c.schiva = C.colto('schiva'); const clic = C.colto('attacca'); c.attacca = clic || C.giu('attacca'); if (this.fin.k) return; C.passo(PASSO);
    c.chiede = 0; for (let k = 2; k < 10; k++) if (C.colto('ab' + k)) { c.chiede = k; if (attesa(this.io.at, k) > .5) this.hud.nega(k); } this.cortile(); if (this.io.s.tregua) { const k = c.chiede === 6 ? 0 : c.chiede; if (tregua(c) && (k || clic && !C.senza)) this.vietato(k); } if (C.colto('sorso')) this.bevi('pozione'); if (C.colto('sorsoM')) this.bevi('mana'); if (C.colto('portale')) this.bevi('portale'); this.leggendo(c); if (C.colto('scambia')) this.scambia(); this.mira(); const M = this.mischia; if (M) for (const u of M.vivi || []) { u.px = u.x; u.py = u.y; u.pz = u.z; u.pyaw = u.yaw; }
    this.io.passo(c, this, PASSO); if (M) { M.passo(PASSO); const E = M.ev; M.ev = []; for (const e of E) this.evento(e); if (this.disc) this.luoghi(); else if (this.casa.soglia?.(this.io.s) && !this.viaggio) this.scendi(partita.nuova()); }  this.vicino(); if (C.colto('usa') && this.cosa) this.usa(this.cosa);
    for (const f of this.mondo.cose) if (f.m && (f.a || f.v)) { f.v += (-130 * f.a - 6.5 * f.v) * PASSO; f.a += f.v * PASSO; if (Math.abs(f.a) + Math.abs(f.v) < 2e-3) f.a = f.v = 0; }
  }
  // dove si mira: il primo nemico sulla linea del mirino, oppure il punto del muro o del pavimento
  mira() {
    const T = this.tele, s = this.io.s, c = T.cam.position, cp = Math.cos(T.pitch), dx = Math.sin(T.yaw) * cp, dy = -Math.sin(T.pitch), dz = Math.cos(T.yaw) * cp, a = T.D * .9, ox = c.x + dx * a, oy = c.y + dy * a, oz = c.z + dz * a; let L = this.mondo.O.raggio(ox, oy, oz, dx, dy, dz, 60), u0 = null, v0 = 1e9;
    if (!s.tregua) for (const u of this.mischia.bersagli()) { const hc = u.h * .55, t = (u.x - ox) * dx + (u.y + hc - oy) * dy + (u.z - oz) * dz; if (t < .3 || t > L + u.r + .3) continue; const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, d = hyp(x, z, u.x, u.z) - u.r, tol = .16 + t * .016; if (d > tol || y < u.y - tol || y > u.y + u.h + tol) continue; const v = t + Math.max(0, d) * 9; if (v < v0) { v0 = v; u0 = u; this._t = t; } }
    if (u0) L = Math.min(L, this._t); s.punto = { x: ox + dx * L, y: oy + dy * L, z: oz + dz * L }; s.preso = u0;
  }
  // ciò che è successo nella mischia in questo passo
  evento(e) {
    const s = this.snd, io = this.io, mio = e.s === io.s; this.eff.evento(e); if (!e.u?.D?.fantoccio) this.creature.evento(e); switch (e.k) {
      case 'desto': if (e.u.D.capo && this.snd.nome !== 'guardiano') { s.suona('desto', { v: 1 }); s.musica('guardiano'); this.hud.capo(e.u); } break;
      case 'colpito': this.hud.numero(e.u, e.d, e.crit, 0, 0, e.peso); if (e.u.q) { this.urta(e.u.q, io.s, e.m, e.el); break; } this.hud.bersaglio(e.u); break;
      case 'esperienza': if (mio) { const n = eroi.impara(this.eroe, e.v); this.sporco = 1; if (n) { this.rivesti(); io.s.vita = io.s.vitaMax; io.s.sta = io.s.staMax; io.s.mana = io.s.manaMax; s.suona('level', { v: 1 }); this.hud.luogo(Tx`Livello ${this.eroe.lv}`, Tx`${eroi.liberi(this.eroe)} punti da mettere. Premi I`); this.fx.rise({ x: io.s.x, y: io.s.y, z: io.s.z }, 0xffe080, 60, .8, { h: 2.4 }); this.fx.ring({ x: io.s.x, y: io.s.y + .1, z: io.s.z }, 4, 0xffe080, .9); this.env.pulse({ x: io.s.x, y: io.s.y + 1.5, z: io.s.z }, 0xffe080, 9, .9); } } break;
      case 'cade': { const q = e.b.og?.q ?? 0; if (q > 2) this.dopo(() => { s.suona('raro', { x: e.b.x, y: e.b.y, z: e.b.z, v: q > 3 ? 1.1 : .6, r: [1, 1, 1, 1, .84, .7][q], rif: 14 }); if (q > 4) s.suona('campana', { v: .5, r: 1.5 }); }, .3); break; }
      case 'forziere': { const c = this.mondo.coperchi?.[e.f.i]; this.disc.morti.push('f' + e.f.i); s.suona('forziere', { v: 1 }); if (c) { c.rotation.order = 'YXZ'; this.apro = [...(this.apro || []).filter(q => q.c !== c), { c, t: 0 }]; } for (let i = 0; i < 20; i++) this.fx.p(e.f.x + (Math.random() - .5), e.f.y + .6, e.f.z + (Math.random() - .5), 0, .8 + Math.random() * 1.4, 0, 0xffe090, .14, 1, 0); this.env.pulse({ x: e.f.x, y: e.f.y + 1.2, z: e.f.z }, 0xffd070, 5, .8); break; }
      case 'ferito': if (mio) { io.ferito(e); { const q = angDiff(this.tele.yaw, e.a); this.tele.colpo(Math.cos(q) * .28, Math.sin(q) * .5); } this.dolore = Math.min(1, this.dolore + .35 + e.d / io.s.vitaMax * 2); this.tele.scossa = Math.max(this.tele.scossa, .3 + e.d / io.s.vitaMax * 1.6); } break;
      case 'schivato': if (mio && !(this.schivT > this.tempo)) { this.schivT = this.tempo + .5; this.hud.avviso(Tx('Schivato')); s.suona('swing', { v: .5, r: 1.3 }); } break;
      case 'perfetta': if (mio) { this.hud.avviso(e.para ? Tx('Parata perfetta') : Tx('Schivata perfetta'), 1); s.suona('critico', { v: .7, r: 1.5 }); this.fx.ring({ x: io.s.x, y: io.s.y + .1, z: io.s.z }, 2.2, 0xffe9a0, .5); this.env.pulse({ x: io.s.x, y: io.s.y + 1.3, z: io.s.z }, 0xffe9b0, 5, .3); if (io.s.arti?.includes('danza')) for (const k in io.at.rec) io.at.rec[k] -= 2; } break;
      case 'spezzato': if (e.u.D.capo || e.u.D.campione || hyp(e.u.x, e.u.z, io.s.x, io.s.z) < 14) { this.hud.scritta(e.u, Tx('Spezzato'), 'rotto'); s.suona('schianto', { x: e.u.x, y: e.u.y + 1, z: e.u.z, v: .9, r: 1.3, rif: 12 }); s.suona('scudo', { x: e.u.x, y: e.u.y + 1, z: e.u.z, v: 1, r: .7, rif: 12 }); this.tele.scossa = Math.max(this.tele.scossa, .55); } break;
      case 'scudato': if (mio && !(this.scudT > this.tempo)) { this.scudT = this.tempo + .35; this.hud.scritta(e.u, Tx('Parato'), 'muro'); } this.hud.bersaglio(e.u); break;
      case 'riparato': if (e.s === io.s) this.hud.avviso(Tx('Al riparo')); break;
      case 'tramortito': if (mio) { s.suona('schianto', { v: .5, r: 1.6 }); this.tele.scossa = .8; } break;
      case 'mossa': if (e.m.condanna) { this.hud.dice(e.u.D.n, Tx('Sta pronunciando la sentenza. Spezzalo, o mettiti dietro un pilastro.'), 1, 1); s.suona('ruggito', { x: e.u.x, y: e.u.y + 2, z: e.u.z, v: 1, r: .6, rif: 20 }); } break;
      case 'morto': if (e.u.nome !== 'servo') this.disc.morti.push(e.u.nome); break;
      case 'globo': s.suona('heal', { v: .7 }); this.fx.rise({ x: io.s.x, y: io.s.y, z: io.s.z }, 0xff5040, 10, .5); break;
      case 'capoCaduto': s.musica(null); s.suona('vinto', { v: 1, dopo: 1.2 }); this.hud.capo(null); this.dopo(() => { this.apri(); this.hud.luogo(Tx('La grata si alza'), Tx`${e.u.D.n} è caduto. La scala è libera.`); this.dopo(() => s.musica('cripte'), 7); }, 2.6); break;
      case 'caduto': if (mio) this.muori(e.da); break;
    }
  }
  muori(da) { const io = this.io, h = this.eroe; io.a.rig.play('deathB', 1.1); this.snd.suona(io.d.sex ? 'dief' : 'die', { v: .9 }); this.snd.musica(null); this.snd.suona('campana', { v: .7, r: .7, dopo: 1.2 }); const p = this.disc.piano, persi = [...Object.values(h.E), ...h.Z].filter(o => o && o.t !== 'uso' && o.t !== 'roba').sort((a, b) => b.q - a.q || potere(b) - potere(a)).slice(0, 5); eroi.perdi(h); this.registra(1); this.hud.capo(null); this.dopo(() => { this.com.libera(); this.hud.morte(p, da?.D?.n, persi.map(o => ({ n: nomeDi(o), c: COLORI[o.q].c }))); }, 2.2); }
  // rifugi: il fuoco cura e tiene fuori chi insegue; in fondo alla scala si scende
  luoghi() {
    const L = this.mondo.L, s = this.io.s, c = L.casella(L.i(s.x), L.i(s.z)); if (s.morto) return; if (c?.R?.k === 'rifugio') { this.goccia = (this.goccia || 0) + s.vitaMax * .07 * PASSO; if (this.goccia > 1) { s.vita = Math.min(s.vitaMax, s.vita + Math.floor(this.goccia)); this.goccia %= 1; } for (const u of this.mischia.vivi) if (u.stato === 'caccia') { u.stato = 'torna'; u.chi = null; u.m = null; } if (!this.alFuoco) { this.alFuoco = 1; this.hud.luogo(Tx('Rifugio'), Tx('Qui non ti seguono. Il fuoco rimette in piedi.')); } } else this.alFuoco = 0;
    if (c && c.p === L.discesa && c.k >= 2 && !this.viaggio) { const d = this.disc; if (d.piano >= 10) { if (!this.detto) { this.detto = 1; this.hud.dice('', Tx('Da qui in giù la scala è crollata. Il resto del pozzo si apre con le prossime versioni.')); } return; } this.scendi({ ...d, piano: d.piano + 1, morti: [], visto: [], vita: null, dove: null }); }
  }
  fotogramma(dt) {
    const T = this.tele, W = this.mondo, gioca = this.stato === 'gioco', corre = gioca && !this.pausa, d = this.pausa ? 0 : dt;
    if (corre) { T.gira(this.com.dx, this.com.dy, this.opt.sens); this.com.dx = this.com.dy = 0; this.resto += dt; let n = 0; while (this.resto >= PASSO && n++ < 8) { this.resto -= PASSO; this.passo(); } if (n > 8) this.resto = 0; }
    if (this.viaggio) return; if (this.mondo.grata?.su > 0 && this.mondo.grata.su < 1) { const g = this.mondo.grata; g.su = Math.min(1, g.su + d / 3.4); } if (this.mondo.grata) this.mondo.grata.m.position.y = this.mondo.grata.y + (this.mondo.grata.su || 0) * (this.mondo.grata.corsa || 4.1);
    if (gioca) { this.io.disegna(corre ? clamp(this.resto / PASSO) : 1, this.fin.k ? dt : d, T, W); if (this.fin.k) { T.davanti(this.io.pos, this.io.s.yaw, W, { zaino: .62, abilita: -1.1 }[this.fin.k] ?? .98); if ((this.luceT = (this.luceT || 0) - dt) < 0) { this.luceT = .18; const p = this.io.pos, a = T.lato; this.env.pulse({ x: p.x + Math.sin(a + .7) * 2, y: p.y + 2.1, z: p.z + Math.cos(a + .7) * 2 }, 0xffe2c0, 3.4, .5); } } if (corre) { const q = this.io.s, v = q.terra && !q.cap ? Math.hypot(q.vx, q.vz) : 0; T.update(dt, this.io.pos, W, this.io.s.cap ? 1 : this.io.s.corre && Math.hypot(this.io.s.vx, this.io.s.vz) > 5 ? .3 : 0, { v: clamp((v - 1) / 9), ph: this.io.a.rig.ph, lato: q.vx * Math.cos(T.yaw) - q.vz * Math.sin(T.yaw) }); } }
    else if (this.stato === 'titolo') { const t = this.ora = (this.ora || 0) + dt, p = this.io.s, a = Math.sin(t * .11) * .05, st = innerWidth / innerHeight; this.io.disegna(1, dt, { yaw: p.yaw + .1, pitch: 0, D: 4 }, W); if (this.inq === 'volto') { this.io.a.fuori = 0; T.guarda(p.x + .75, p.y + 1.66, p.z + 1.25, p.x - .1 - (st > 1.2 ? .46 : 0), p.y + 1.6, p.z, 38); } else if (this.inq) T.guarda(p.x + 1.5, p.y + 1.25, p.z + 2.9, p.x - .1 - (st > 1.2 ? 1.05 : 0), p.y + 1.02, p.z, 42); else T.guarda(p.x + 1.6 + a * 5, p.y + 1.2, p.z + 4.5, p.x + 1.6 - (st > 1.2 ? 3.7 : 1.6), p.y + 3.1, p.z - 5.5, 50); }
    if (this.attese.length) { const L = this.attese; this.attese = []; for (const e of L) if ((e.t -= d) > 0) this.attese.push(e); else e.f(); }
    const foc = this.io.pos; if (W === this.casa) for (const u of this.gente) this.anima(u, d, foc); if (this.mischia && this.disc && gioca) this.creature.update(this.mischia, corre ? clamp(this.resto / PASSO) : 1, d, T.cam.position); this.segni.update(gioca ? this.mischia : null, d, this.fx, this.tempo); this.porta.update(d, this.tempo); if (gioca && this.mischia) { this.eff.update(this.mischia, d, T.cam.position); this.bott.update(this.mischia, d, T.cam, this.tempo); if ((this.salvaT = (this.salvaT || 0) + d) > 4) { this.salvaT = 0; this.registra(); } } if (this.apro?.length) this.apro = this.apro.filter(q => { q.t += d * 1.7; const k = Math.min(1, q.t); q.c.rotation.x = -1.7 * (1 - (1 - k) ** 3); return k < 1; }); if (gioca && this.disc) { const q = this.porta; this.mappa.segnati = q.on ? [{ x: q.g.position.x, z: q.g.position.z, c: '#ffc070', r: 5 }] : null; this.mappa.update(d || dt, foc.x, foc.z, T.yaw, this.mischia, this.dev && this.opt.meta); }
    { const F = this.post.fin.uniforms, s = this.io.s; this.dolore = Math.max(0, this.dolore - d * 1.4); const basso = gioca && !s.morto ? clamp(1 - s.vita / s.vitaMax / .3) : 0; F.uHurt.value = Math.min(1, this.dolore + basso * (.45 + .2 * Math.sin(this.tempo * 6))); F.uGrey.value = damp(F.uGrey.value, gioca && s.morto ? .85 : 0, 2, dt); if (basso > 0 && d && (this.cuoreT = (this.cuoreT || 0) - d) <= 0) { this.cuoreT = 1.05 - .3 * basso; this.snd.suona('cuore', { v: .6 + .4 * basso, vario: 0, eco: 0 }); } }
    for (const f of W.cose) if (f.m) { const q = f.m.quaternion; f.b ||= q.clone(); q.setFromAxisAngle(ASSE.set(f.dz, 0, -f.dx).normalize(), f.a).multiply(f.b); }
    W.corvi?.update(d, foc, this.snd); W.cane?.update(d, foc, T.cam.position, this.snd);
    this.env.update(d, T.cam, foc); W.tick(d); this.fx.post = this.post; this.fx.update(d, T.cam); W.T.erba?.(T.cam); if (!((this.lodT = (this.lodT || 0) - dt) > 0)) { this.lodT = .3; W.T.lod(T.cam.position); W.S.lod(T.cam.position, [.55, .8, 1, 1.4][this.opt.q]); }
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
  urta(f, s, m, el = 'fis') { if (this.urtoT === this.tempo && f === this.urtoF) return; this.urtoT = this.tempo; this.urtoF = f; const dx = f.x - s.x, dz = f.z - s.z, l = Math.hypot(dx, dz) || 1, k = m.gesto === 'slash' ? .5 : m.gesto === 'slash2' ? -.5 : 0; f.dx = dx / l + dz / l * k; f.dz = dz / l - dx / l * k; f.v += m.forte ? 5.2 : 3.4; const p = { x: f.x - dx / l * .3, y: f.y + 1.15, z: f.z - dz / l * .3 }; this.fx.impatto(p, el, dx, dz, m.forte); this.snd.suona('hit', { v: m.forte ? 1 : .8, r: m.forte ? .8 : 1 }); this.snd.suona('scopa', { v: .9, r: 1.5 }); for (let i = 0; i < (m.forte ? 14 : 8); i++) this.fx.p(p.x, p.y, p.z, f.dx * 2 + (Math.random() - .5) * 4, 1 + Math.random() * 2.4, f.dz * 2 + (Math.random() - .5) * 4, 0x8a7040, .07 + Math.random() * .06, .7, 3, -9, 1); }
  // ciò che si può usare qui vicino
  vicino() { const s = this.io.s; let b = null, bd = 9; if (s.morto) { b = null; } else for (const q of this.mondo.cose) if (q.k !== 'fantoccio' && !(q.k === 'grataGiu' && this.mondo.grata?.su) && !(q.k === 'grata' && this.mondo.grata?.su)) { const d = hyp(q.x, q.z, s.x, s.z), v = q.k === 'portale' ? d - 4 : d; /* il portale vince su ciò che ha accanto */ if (d < q.r && Math.abs(q.y - s.y) < 2.2 && v < bd) { b = q; bd = v; } } if (!s.morto) { const T = this.terra ||= { k: 'terra' }; this.raccogli(0); if (this.mischia.bottino.some(q => !q.oro && q.t > .35 && hyp(q.x, q.z, s.x, s.z) < 4.2 && Math.abs(q.y - s.y) < 2.4)) b = T; else if (!b) for (const f of this.mischia.forzieri || []) if (!f.aperto && hyp(f.x, f.z, s.x, s.z) < 2.1 && Math.abs(f.y - s.y) < 2) b = f.cosa ||= { k: 'forziere', f }; }
    if (b !== this.cosa) { this.cosa = b; this.hud.invito(b && (b.k === 'persona' ? b.p.vende ? Tx`Compra e vendi ${b.p.da}` : Tx`Parla con ${b.p.n[0].toLowerCase() + b.p.n.slice(1)}` : { portale: this.disc ? Tx('Attraversa il portale per Malpasso') : Tx`Torna al piano ${this.eroe?.disc?.piano}`, grata: Tx('Alza la grata'), rifugio: Tx('Dormi: salva ed esci'), risalita: Tx('Torna a Malpasso'), grataGiu: Tx('Guarda oltre la grata'), murato: Tx('Sfonda l’arco murato'), terra: Tx('Raccogli'), forziere: Tx('Apri il forziere'), banco: Tx('Apri il tuo forziere') }[b.k])); } }
  // raccoglie: le monete da sole, il resto con F
  raccogli(tutto) {
    const h = this.eroe, s = this.io.s, H = this.hud; return this.mischia.raccoglie(s, tutto ? 4.2 : 2.4, b => { if (b.oro) { h.oro += b.oro; this.snd.suona('monete', { v: .5 }); H.preso(Tx`${b.oro} monete`, '#e8c860'); this.sporco = 1; return true; } const n = nomeDi(b.og), c = COLORI[b.og.q].c, k = b.og.n || 1; if (!eroi.aggiungi(h, b.og)) { if (!(this.pienoT > this.tempo)) { this.pienoT = this.tempo + 1.5; H.avviso(Tx('Lo zaino è pieno')); this.snd.suona('no'); } return false; } this.snd.suona('equip', { v: .6 }); H.preso(k > 1 ? `${n} ×${k}` : n, c); this.sporco = 1; return true; }, tutto ? null : b => b.oro);
  }
  usa(q) {
    if (q.k === 'terra') { this.raccogli(1); this.io.a.rig.play('raccogli', .5); return; } if (q.k === 'forziere') return this.mischia.apreForziere(q.f, this.io.s); if (q.k === 'banco') return this.finestra('banco', q); if (q.k === 'persona' && q.p.vende) { this.snd.suona('pagina', { v: .8 }); return this.finestra('mercante', q); }
    if (q.k === 'portale') return this.attraversa(q);
    if (q.k === 'persona') { const L = q.p.dice; q.i = ((q.i ?? -1) + 1) % L.length; this.hud.dice(q.p.n, L[q.i]); this.snd.suona('pagina', { v: .8 }); }
    else if (q.k === 'grata') { if (this.eroe.disc?.portale && !(q.certo > this.tempo)) { q.certo = this.tempo + 9; return this.hud.dice('', Tx`In piazza c’è ancora il portale per il piano ${this.eroe.disc.piano}. Se scendi da qui si chiude, e ricominci dal primo piano. Premi ancora F per alzare la grata.`, 1); } this.apri(); this.tele.scossa = .25; this.hud.dice('', Tx('La grata sale. Dietro, la scala continua. Quando sei pronto, scendi.'), 1); }
    else if (q.k === 'grataGiu') this.hud.dice('', Tx('Oltre le sbarre la scala scende ancora. Finché il guardiano di questo livello è in piedi, non si apre.'));
    else if (q.k === 'murato') { this.io.a.rig.play('raccogli', .4); this.sfonda(q.f); }
    else if (q.k === 'risalita') { if (!q.certo || q.certo < this.tempo) { q.certo = this.tempo + 6; this.hud.dice('', Tx('Se torni su, la prossima volta riparti dal primo piano, e sarà diverso. Premi ancora F per risalire.')); } else { this.hud.velo(1); setTimeout(() => this.inPaese('scala'), 450); } }
    else if (q.k === 'rifugio') { if (this.mischia.vivi?.some(u => !u.morto && u.stato === 'caccia' && hyp(u.x, u.z, q.x, q.z) < 14)) return this.hud.dice('', Tx('C’è qualcuno troppo vicino per dormire.')); if (!q.certo || q.certo < this.tempo) { q.certo = this.tempo + 6; this.hud.dice('', Tx('Il giaciglio è asciutto. Premi ancora F per dormire: la discesa si salva qui e il gioco torna alla schermata iniziale.')); } else this.salvaQui(); }
  }
}
const ASSE = new THREE.Vector3(), $h = () => document.getElementById('hud'); void posaDi;
