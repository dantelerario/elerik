// Tutto ciò che si sente: effetti da un foglio solo, letti d'ambiente, voci lontane e musica.
// I browser tengono muto l'audio fino al primo gesto: si parte al primo clic o tasto, ovunque sia.
import { FOGLIO } from './foglio.js';
import { clamp, damp } from './util.js';

const VERSIONE = '2'; // cambia solo quando cambiano i file in audio/: così non si riscaricano a ogni pubblicazione
const URLA = n => new URL(`../audio/${n}.mp3?v=${VERSIONE}`, import.meta.url).href;
// brani: quanto dura la parte suonata, e quanti secondi di solo ambiente prima di ricominciare (0: gira senza pause)
const BRANI = { malpasso: { d: 178.1, pausa: 11, v: 1 }, cripte: { d: 166.7, pausa: 8, v: 1.25 }, guardiano: { d: 90.05, pausa: 0, v: .8 } };
// volume di partenza dei suoni che nel foglio stanno troppo avanti o troppo indietro
const PESO = { hit: .55, carne: .5, critico: .6, piastra: .55, cotta: .7, schianto: .75, breach: .6, passone: .55, cade_boss: .8, level: .55, desto: .75, urto_omb: .6, urto_spi: .6, urto_luc: .55, raro: .8, urto_fuo: .6, lancio_omb: .6, step_s: .5, step_g: .55, step_w: .6, ossa_p: .5, wolf: .4, owl: .35, crow: .55, dog: .5, campana: .8, thunder: .5, ferraglia: .5, sel: .7, fiato: .8, creak: .8 };
// ciò che ogni tanto si sente in lontananza: [suono, ogni quanti secondi, volume, distanza]
const LONTANO = {
  paese: [['crow', 17, .5, 26], ['owl', 23, .5, 30], ['dog', 41, .5, 38], ['wolf', 58, .6, 60], ['creak', 19, .5, 12], ['wings', 37, .5, 14], ['thunder', 96, .3, 70]],
  cripta: [['drip', 4.2, .55, 9], ['lamento', 27, .55, 34], ['ossa_p', 21, .5, 20], ['ferraglia', 33, .6, 24], ['breach', 61, .22, 60], ['creak', 29, .5, 22], ['wolf', 140, .1, 80]],
};

export class Suoni {
  constructor(G) {
    this.G = G; this.c = null; this.nome = null; this.luogo = 'paese'; this.letti = []; this.tempi = {}; this.ultimi = {}; this.voci = 0; this.x = this.y = this.z = 0; this.rx = 1; this.rz = 0;
    for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => this.sveglia(), { passive: true });
    document.addEventListener('visibilitychange', () => { if (!this.c) return; if (document.hidden) { this.c.suspend(); this.brani?.forEach(b => b.el.pause()); } else { this.c.resume(); this.brani?.forEach(b => b.via && b.el.play().catch(() => { })); } });
  }
  async sveglia() {
    if (this.c) { if (this.c.state !== 'running' && !document.hidden) this.c.resume().catch(() => { }); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A({ latencyHint: 'interactive' }), o = c.createDynamicsCompressor(); o.threshold.value = -14; o.knee.value = 12; o.ratio.value = 5; o.attack.value = .004; o.release.value = .2; o.connect(c.destination);
    const bus = v => { const g = c.createGain(); g.gain.value = v; g.connect(o); return g; }; this.eff = bus(0); this.mus = bus(0); this.eco = c.createConvolver(); this.ecoG = c.createGain(); this.ecoG.connect(this.eco); this.eco.connect(this.eff); this.stanza(); this.volumi();
    c.resume().catch(() => { }); if (this.nome) { const n = this.nome; this.nome = null; this.musica(n); }
    try {
      const b = await c.decodeAudioData(await (await fetch(URLA('suoni'))).arrayBuffer());
      // l'mp3 aggiunge un po' di silenzio in testa, diverso da browser a browser: un impulso a 50 ms dice quanto
      const z = b.getChannelData(0); let m = 0, k = 0; for (let i = 0; i < b.sampleRate * .15; i++) if (Math.abs(z[i]) > m) { m = Math.abs(z[i]); k = i; } this.scarto = k / b.sampleRate - .05; this.b = b; this.ambiente(this.luogo);
    } catch (e) { console.warn('Effetti non caricati:', e.message); }
  }
  // volumi scelti da chi gioca, da 0 a 1
  volumi() { if (!this.c) return; const o = this.G.opt, t = this.c.currentTime; this.eff.gain.setTargetAtTime(o.ve ** 1.6 * 1.5, t, .05); this.mus.gain.setTargetAtTime(o.vm ** 1.6 * 1.7, t, .08); }
  // il riverbero del posto: breve all'aperto, lungo e scuro sotto terra
  stanza() {
    const c = this.c, [T, tono, q] = this.luogo === 'paese' ? [.9, .55, .12] : [2.9, .24, .34], n = Math.round(c.sampleRate * T), b = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let z = 0; for (let i = 0; i < n; i++) { const t = i / n, a = tono * (1 - t * .75); z += ((Math.random() * 2 - 1) - z) * a; d[i] = z * (1 - t) ** 2.4 * Math.min(1, i / 300); } } this.eco.buffer = b; this.ecoG.gain.value = q;
  }

  // ---------- un suono ----------
  // o: v volume; x, y, z dove (se manca, sta addosso a chi gioca); r intonazione; rif distanza a cui comincia a calare; dopo ritardo; eco quanto riverbero
  suona(n, o = {}) {
    const L = FOGLIO[n]; if (!this.b || !L || this.c.state !== 'running' || this.voci > 40) return null;
    const c = this.c, t = c.currentTime + (o.dopo || 0); if (!o.dopo && t - (this.ultimi[n] || -1) < (o.minimo ?? .035)) return null; this.ultimi[n] = t;
    let v = (o.v ?? 1) * (PESO[n] ?? 1), pan = 0, lp = 0; if (o.x != null) { const dx = o.x - this.x, dy = (o.y ?? this.y) - this.y, dz = o.z - this.z, d = Math.hypot(dx, dy, dz), f = o.rif || 6; if (d > f * 11) return null; v /= 1 + (d / f) ** 1.7; if (v < .006) return null; pan = clamp((dx * this.rx + dz * this.rz) / Math.max(2, d) * .8, -.85, .85); lp = d > 9 ? Math.max(700, 13000 * Math.exp(-d / 26)) : 0; }
    let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === this['_' + n]) i = (i + 1) % L.length; this['_' + n] = i; const [a, d] = L[i];
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.b; s.playbackRate.value = (o.r || 1) * (1 + (Math.random() - .5) * (o.vario ?? .07)); g.gain.value = v; let q = s;
    if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; q.connect(f); q = f; } if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; q.connect(p); q = p; }
    q.connect(g); g.connect(this.eff); const e = c.createGain(); e.gain.value = o.eco ?? 1; g.connect(e); e.connect(this.ecoG); this.voci++; s.onended = () => { this.voci--; g.disconnect(); e.disconnect(); }; s.start(t, a + this.scarto, d + .03); return s;
  }
  giro(n, v = 0, lp = 0) { // un letto continuo
    const c = this.c, s = c.createBufferSource(), g = c.createGain(), [a, d] = FOGLIO[n][0]; s.buffer = this.b; s.loop = true; s.loopStart = a + this.scarto; s.loopEnd = a + d + this.scarto; g.gain.value = v; let q = s; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f); q = f; } q.connect(g); g.connect(this.eff); s.start(0, a + this.scarto + Math.random() * d); return { s, g, lp: q };
  }

  // ---------- dove siamo ----------
  ambiente(l) {
    this.luogo = l; if (!this.c) return; this.stanza(); if (!this.b) return; for (const q of this.letti) { q.g.gain.setTargetAtTime(0, this.c.currentTime, .4); q.s.stop(this.c.currentTime + 2); } this.letti = []; this.tempi = {};
    for (const [n, t] of LONTANO[l]) this.tempi[n] = t * (.2 + Math.random()); this.vento = this.giro('wind', 0, l === 'paese' ? 900 : 260); this.fuoco = this.giro('fire'); this.letti.push(this.vento, this.fuoco);
  }
  // cam: da dove si ascolta; dt: secondi veri. In pausa la musica resta, il resto tace piano
  update(dt, cam, W, pausa) {
    const m = cam.matrixWorld.elements; this.x = cam.position.x; this.y = cam.position.y; this.z = cam.position.z; this.rx = m[0]; this.rz = m[2]; if (!this.c) return; this.giraBrani(dt); if (!this.b || !this.vento) return;
    const t = this.c.currentTime, aperto = this.luogo === 'paese', a = this.fiato = (this.fiato || 0) + dt; this.vento.g.gain.setTargetAtTime(pausa ? .02 : aperto ? .13 + .07 * Math.sin(a * .23) + .05 * Math.sin(a * .61) : .30 + .1 * Math.sin(a * .17), t, .5);
    let v = 0; for (const f of W.fires) { if (f.s < .3) continue; const d = Math.hypot(f.p[0] - this.x, f.p[1] - this.y, f.p[2] - this.z); if (d < 22) v += Math.min(1, f.s) / (1 + (d / 3) ** 2); } this.fuoco.g.gain.setTargetAtTime(pausa ? 0 : Math.min(1.1, v * 1.5), t, .25); if (pausa) return;
    for (const [n, ogni, vol, dist] of LONTANO[this.luogo]) if ((this.tempi[n] -= dt) < 0) { this.tempi[n] = ogni * (.5 + Math.random()); const q = Math.random() * 6.28; this.suona(n, { v: vol * (.6 + .4 * Math.random()), x: this.x + Math.sin(q) * dist, z: this.z + Math.cos(q) * dist, rif: dist * 1.2, eco: 2.2, minimo: 0 }); }
  }

  // ---------- musica ----------
  // cambia brano sfumando; null: silenzio. Se l'audio dorme ancora, si ricorda che cosa deve partire
  musica(n) {
    if (n === this.nome) return; this.nome = n; if (!this.c) return; const c = this.c, t = c.currentTime;
    for (const b of this.brani || []) if (b.via) { b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, n === 'guardiano' ? .5 : 1.3); b.via = false; b.fine = 6; } if (n) this.parte(n, 1.6); this.attesa = 0;
  }
  parte(n, sfuma) {
    const c = this.c; this.brani ||= []; let b = this.brani.find(q => !q.via && !(q.fine > 0) && q.n === n) || this.brani.find(q => !q.via && !(q.fine > 0));
    if (!b) { const el = new Audio(); el.preload = 'auto'; b = { el, g: c.createGain(), via: false, fine: 0 }; c.createMediaElementSource(el).connect(b.g); b.g.connect(this.mus); this.brani.push(b); }
    if (b.n !== n) { b.el.src = URLA(n); b.n = n; } b.via = true; b.fine = 0; try { b.el.currentTime = 0; } catch { } const t = c.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(sfuma ? 0 : BRANI[n].v, t); if (sfuma) b.g.gain.setTargetAtTime(BRANI[n].v, t, sfuma / 2); b.el.play().catch(() => { b.via = false; if (this.nome === n) this.nome = null; this.ritenta = n; }); this.ora = b;
  }
  giraBrani(dt) {
    for (const b of this.brani || []) if (!b.via && b.fine > 0 && (b.fine -= dt) <= 0) b.el.pause();
    if (this.ritenta && !this.nome && this.c.state === 'running') { const n = this.ritenta; this.ritenta = null; this.musica(n); return; }
    if (!this.nome || !this.ora) return; const B = BRANI[this.nome], b = this.ora;
    if (this.attesa > 0) { if ((this.attesa -= dt) <= 0) this.parte(this.nome, 0); } else if (b.via && b.el.currentTime >= B.d) { b.via = false; b.fine = 5.5; if (B.pausa) this.attesa = B.pausa; else this.parte(this.nome, 0); }
  }
}
