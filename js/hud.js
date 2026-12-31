// Ciò che sta davanti al gioco: caricamento, schermata iniziale, pausa, mirino, vigore, inviti e parole.
import { Tx } from './lingua.js';
import { MOTO } from './moto.js';
import { THREE } from './gfx.js';
import { CATENE, CURA } from './mosse.js';
import { icona } from './icone.js';
const $ = id => document.getElementById(id), sicuro = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TASTI = [['W A S D', Tx('Muoviti')], ['Mouse', Tx('Guarda e mira')], ['Clic sinistro', Tx('Attacca, tre colpi in catena')], ['Maiusc', Tx('Scatta, finché lo tieni')], ['V o clic destro', Tx('Schiva, anche all’indietro')], ['Spazio', Tx('Salta')], ['2 3 4 5, o Q E R T', Tx('Abilità dell’arma')], ['6 o C', Tx('Cura')], ['M o Tab', Tx('Mappa grande')], ['F', Tx('Parla, usa')], ['Rotella', Tx('Distanza della visuale')], ['Esc', Tx('Pausa e opzioni')]];
// il nome scende una scala, e a ogni gradino prende meno luce
const nome = [...'Elerik'].map((l, i) => `<span style="--i:${i}">${l}</span>`).join('');

export class Hud {
  constructor(G) { this.G = G; for (const id of ['luogo', 'avviso']) $(id).addEventListener('animationend', e => { if (e.target.id === id) e.target.classList.remove('su'); }); }
  carico(t, k) { if (t) $('ct').textContent = t; $('cb').style.transform = `scaleX(${k})`; }
  velo(si) { $('velo').classList.toggle('su', !!si); }

  titolo(disc) {
    $('carico').hidden = true; $('hud').hidden = true; const m = $('menu'), G = this.G; m.hidden = false; m.className = 'iniziale';
    m.innerHTML = `<div class="col"><h1 aria-label="Elerik">${nome}</h1><p class="sotto">${Tx('Cento livelli sotto una chiesa in rovina. In fondo ce n’è uno che aspetta.')}</p>
<div class="scelta" role="radiogroup" aria-label="${Tx('Chi scende')}">${[Tx('Uomo'), Tx('Donna')].map((n, i) => `<button role="radio" aria-checked="${G.opt.sesso === i}" data-s="${i}">${n}</button>`).join('')}</div>
${disc ? `<button class="vai" id="ripr">${Tx`Riprendi dal livello ${disc.piano}`}</button><button class="piano" id="vai">${Tx('Entra a Malpasso e abbandona la discesa salvata')}</button>` : `<button class="vai" id="vai">${Tx('Entra a Malpasso')}</button>`}${this.tasti()}${this.opzioni()}<p class="nota">${Tx`Versione ${window.V}. Dieci livelli di cripte, diversi a ogni discesa. In ogni livello un guardiano tiene chiusa la scala.`}</p></div>`;
    for (const b of m.querySelectorAll('[data-s]')) b.onclick = () => { G.aspetto(+b.dataset.s); for (const q of m.querySelectorAll('[data-s]')) q.setAttribute('aria-checked', q === b); };
    $('vai').onclick = () => G.entra(); if (disc) $('ripr').onclick = () => { G.com.prendi(); G.scendi(disc); }; this.lega();
  }
  pausa(sotto) {
    $('hud').hidden = true; const m = $('menu'), G = this.G; m.hidden = false; m.className = 'pausa'; m.innerHTML = `<div class="col"><h2>${Tx('Pausa')}</h2><button class="vai" id="vai">${Tx('Riprendi')}</button>${this.tasti(1)}${this.opzioni()}<button class="piano" id="esci">${sotto ? Tx('Esci e perdi la discesa: per salvarla serve un rifugio') : Tx('Torna alla schermata iniziale')}</button></div>`;
    $('vai').onclick = () => G.ferma(false); $('esci').onclick = () => { G.pausa = false; G.titolo(); }; this.lega();
  }
  tasti(aperti) { return `<details${aperti ? ' open' : ''}><summary>${Tx('Comandi')}</summary><dl class="tasti">${TASTI.map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join('')}</dl></details>`; }
  opzioni() { const o = this.G.opt, q = o.man ? o.q : -1; return `<details${this.G.stato === 'gioco' ? ' open' : ''}><summary>${Tx('Opzioni')}</summary><div class="opz"><label>${Tx('Qualità')}<select id="oq">${[[-1, Tx('Automatica')], [0, Tx('Bassa')], [1, Tx('Media')], [2, Tx('Alta')], [3, Tx('Massima')]].map(([v, n]) => `<option value="${v}"${v === q ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>${Tx('Velocità del mouse')}<input id="os" type="range" min=".3" max="2.5" step=".1" value="${o.sens}"></label><label>${Tx('Musica')}<input id="om" type="range" min="0" max="1" step=".05" value="${o.vm}"></label><label>${Tx('Effetti')}<input id="oe" type="range" min="0" max="1" step=".05" value="${o.ve}"></label></div></details>`; }
  lega() { const G = this.G; $('oq').onchange = e => G.qualita(+e.target.value); $('os').oninput = e => { G.opt.sens = +e.target.value; G.scrivi(); }; for (const [id, k] of [['om', 'vm'], ['oe', 've']]) { $(id).oninput = e => { G.opt[k] = +e.target.value; G.snd.volumi(); G.scrivi(); }; } $('oe').onchange = () => G.snd.suona('fendente'); for (const b of $('menu').querySelectorAll('button')) b.addEventListener('pointerenter', () => G.snd.suona('sel', { v: .7 })); }

  gioco() { $('menu').hidden = true; $('hud').hidden = false; this.barra(); $('fps').hidden = !this.G.opt.fps; document.activeElement?.blur?.(); }
  // ---------- la discesa ----------
  sotto(si) { this.giu = si; $('mappa').hidden = $('meta').hidden = !si; this.grande(false); $('capo').hidden = true; $('bersaglio').hidden = true; this.capoU = this.bersU = null; for (const e of $('numeri').children) e.className = ''; this.barra(); }
  barra() { const C = CATENE[this.G.io?.at.arma || 'spadone'], L = [{ n: Tx('Catena'), ic: 'lama' }, ...C.abilita, CURA]; if (this.fatta === C) return; this.fatta = C; $('abil').innerHTML = L.map((a, i) => `<li${i === 5 ? ' class="cura"' : ''}><span>${icona(a.ic)}</span><i></i><em></em><kbd>${i + 1}</kbd></li>`).join(''); this.slot = [...$('abil').children].map(e => ({ e, i: e.querySelector('i'), t: e.querySelector('em'), v: -1 })); }
  scendendo(p) { $('menu').hidden = true; $('hud').hidden = true; $('carico').hidden = false; $('carico').classList.add('giu'); $('cl').hidden = false; $('cl').textContent = Tx`Livello ${p}`; this.carico(Tx('Si scava'), .02); }
  fineCarico() { $('carico').hidden = true; $('cl').hidden = true; }
  mappa() { if (!this.giu || this.G.stato !== 'gioco' || this.G.pausa) return; this.grande(!this.G.mappa.grande); this.G.snd.suona('pagina', { v: .7 }); }
  grande(si) { const m = this.G.mappa, c = $('mappa'); m.grande = si; m.t = 0; c.classList.toggle('grande', si); $('legenda').hidden = !si; const n = si ? Math.min(innerWidth, innerHeight) * .86 : 210; c.width = c.height = Math.round(n * Math.min(2, devicePixelRatio || 1)); c.style.width = c.style.height = n + 'px'; }
  capo(u) { this.capoU = u; const e = $('capo'); e.hidden = !u; if (u) { e.querySelector('b').textContent = u.D.n; this.capoV = -1; } }
  bersaglio(u) { if (u.D.capo) return; this.bersU = u; this.bersT = 4; const e = $('bersaglio'); e.hidden = false; e.querySelector('b').textContent = u.D.n; this.bersV = -1; }
  avviso(t) { const e = $('avviso'); e.textContent = t; e.classList.remove('su'); void e.offsetWidth; e.classList.add('su'); }
  // numeri che salgono dal punto colpito
  numero(u, v, crit, bene) { const L = this.num ||= Array.from({ length: 26 }, () => { const e = document.createElement('b'); $('numeri').append(e); return { e, t: 0 }; }), q = L.reduce((a, b) => a.t <= b.t ? a : b); q.t = .9; q.x = u.x + (Math.random() - .5) * .7; q.y = u.y + (u.h || 1.8) * (u.D?.capo ? .75 : 1) + .1; q.z = u.z + (Math.random() - .5) * .7; q.e.textContent = v; q.e.className = bene ? 'su bene' : crit ? 'su crit' : 'su'; }
  volano(dt) { if (!this.num) return; const c = this.G.tele.cam, p = this._p ||= new THREE.Vector3(); for (const q of this.num) { if (q.t <= 0) continue; if ((q.t -= dt) <= 0) { q.e.className = ''; continue; } p.set(q.x, q.y + (.9 - q.t) * 1.1, q.z).project(c); if (p.z > 1) { q.e.style.opacity = 0; continue; } q.e.style.opacity = Math.min(1, q.t * 3); q.e.style.transform = `translate(${((p.x * .5 + .5) * innerWidth).toFixed(1)}px,${((.5 - p.y * .5) * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; } }
  vita(dt) {
    const s = this.G.io.s, a = this.G.io.at, v = Math.ceil(s.vita ?? 1000), m = s.vitaMax || 1000; if (v !== this.vv || m !== this.vm) { const k = Math.max(0, v / m); $('vita').style.setProperty('--k', k); $('vn').textContent = v; $('vita').classList.toggle('poca', k < .3); this.vv = v; this.vm = m; } this.vl = Math.max(v / m, (this.vl ?? 1) - dt * .35); $('vita').style.setProperty('--l', this.vl.toFixed(3));
    const L = [{ rec: 0 }, ...CATENE[a.arma].abilita, CURA]; if (this.slot) this.slot.forEach((q, i) => { const t = i ? a.rec[i + 1] : 0, w = Math.ceil(t * 10); if (w === q.v) return; if (q.v > 0 && w === 0) { q.e.classList.remove('pronta'); void q.e.offsetWidth; q.e.classList.add('pronta'); } q.v = w; q.i.style.setProperty('--r', i ? t / L[i].rec : 0); q.t.textContent = t > 0 ? t > 1 ? Math.ceil(t) : t.toFixed(1) : ''; q.e.classList.toggle('attesa', t > 0); });
    const u = this.capoU; if (u) { const k = Math.max(0, u.vita / u.max); if (k !== this.capoV) { this.capoV = k; $('capo').style.setProperty('--k', k); $('capo').classList.toggle('rabbia', !!u.fase); } if (u.stato === 'torna' || u.stato === 'fermo') { this.capo(null); this.G.snd.musica('cripte'); } }
    const b = this.bersU; if (b) { this.bersT -= dt; if (this.bersT <= 0 || b.morto > .8) { this.bersU = null; $('bersaglio').hidden = true; } else { const k = Math.max(0, b.vita / b.max); if (k !== this.bersV) { this.bersV = k; $('bersaglio').style.setProperty('--k', k); } } }
  }
  morte(p, chi) { const m = $('menu'), G = this.G; $('hud').hidden = true; m.hidden = false; m.className = 'morte'; m.innerHTML = `<div class="col"><h2>${Tx('Sei caduto')}</h2><p class="sotto">${chi ? Tx`Livello ${p}. Ti ha fermato: ${chi}.` : Tx`Livello ${p}.`}</p><p class="nota">${Tx('Ciò che avevi addosso resta laggiù, con i segni dei guardiani. La prossima discesa riparte dal primo livello, e non sarà lo stesso.')}</p><button class="vai" id="vai">${Tx('Torna a Malpasso')}</button></div>`; $('vai').onclick = () => { this.velo(1); G.com.prendi(); setTimeout(() => G.inPaese(), 420); }; $('vai').focus(); }

  luogo(n, s) { const e = $('luogo'); e.innerHTML = `<b>${sicuro(n)}</b><span>${sicuro(s)}</span>`; e.classList.remove('su'); void e.offsetWidth; e.classList.add('su'); }
  invito(t) { const e = $('invito'); e.hidden = !t; e.classList.remove('zitto'); if (t) e.innerHTML = `<kbd>F</kbd> ${sicuro(t)}`; else if (!this.resta) $('voce').classList.remove('su'); }
  // resta: le parole restano anche se ciò che le ha dette non è più lì
  dice(chi, t, resta) { this.resta = resta; const e = $('voce'); e.innerHTML = `${chi ? `<b>${sicuro(chi)}</b>` : ''}<span>${sicuro(t)}</span>`; e.classList.add('su'); $('invito').classList.add('zitto'); this.voceT = 2.5 + t.length * .06; }
  update(dt) {
    if (this.voceT > 0 && (this.voceT -= dt) <= 0) { this.resta = 0; $('voce').classList.remove('su'); $('invito').classList.remove('zitto'); }
    this.vita(dt); this.volano(dt); if (this.giu) { const c = this.G.mischia?.cadutoCapo, d = Math.round((this.G.mappa.dist || 0) / 5) * 5, t = c ? Tx`La scala è aperta, a ${d} metri` : Tx`Il guardiano è a ${d} metri`; if (t !== this.metaT) { this.metaT = t; const e = $('meta'); e.textContent = t; e.classList.toggle('aperta', !!c); } }
    // vigore: due tacche, una per schivata. Sparisce quando è pieno da un po'
    const v = this.G.io.s.vig, K = MOTO.capriola.costo; if (v !== this.v) { this.v = v; for (let i = 0; i < 2; i++) { const k = Math.max(0, Math.min(1, (v - i * K) / K)), e = $('v' + i); e.style.setProperty('--k', k); e.classList.toggle('piena', k === 1); } }
    this.pieno = v >= MOTO.vigore ? (this.pieno || 0) + dt : 0; $('vigore').classList.toggle('su', this.pieno < 1.5);
  }
}
