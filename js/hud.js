// Ciò che sta davanti al gioco: caricamento, schermata iniziale, pausa, mirino, vigore, inviti e parole.
import { Tx } from './lingua.js';
import { MOTO } from './moto.js';
const $ = id => document.getElementById(id), sicuro = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TASTI = [['W A S D', Tx('Muoviti')], ['Mouse', Tx('Guarda e mira')], ['Clic sinistro', Tx('Attacca, tre colpi in catena')], ['Maiusc', Tx('Scatta, finché lo tieni')], ['V o clic destro', Tx('Schiva, anche all’indietro')], ['Spazio', Tx('Salta')], ['F', Tx('Parla, usa')], ['Rotella', Tx('Distanza della visuale')], ['Esc', Tx('Pausa e opzioni')]];
// il nome scende una scala, e a ogni gradino prende meno luce
const nome = [...'Elerik'].map((l, i) => `<span style="--i:${i}">${l}</span>`).join('');

export class Hud {
  constructor(G) { this.G = G; }
  carico(t, k) { if (t) $('ct').textContent = t; $('cb').style.transform = `scaleX(${k})`; }
  velo(si) { $('velo').classList.toggle('su', !!si); }

  titolo() {
    $('carico').hidden = true; $('hud').hidden = true; const m = $('menu'), G = this.G; m.hidden = false; m.className = 'iniziale';
    m.innerHTML = `<div class="col"><h1 aria-label="Elerik">${nome}</h1><p class="sotto">${Tx('Cento livelli sotto una chiesa in rovina. In fondo ce n’è uno che aspetta.')}</p>
<div class="scelta" role="radiogroup" aria-label="${Tx('Chi scende')}">${[Tx('Uomo'), Tx('Donna')].map((n, i) => `<button role="radio" aria-checked="${G.opt.sesso === i}" data-s="${i}">${n}</button>`).join('')}</div>
<button class="vai" id="vai">${Tx('Entra a Malpasso')}</button>${this.tasti()}${this.opzioni()}<p class="nota">${Tx`Versione ${window.V}. La grata sotto la chiesa si aprirà con la prossima.`}</p></div>`;
    for (const b of m.querySelectorAll('[data-s]')) b.onclick = () => { G.aspetto(+b.dataset.s); for (const q of m.querySelectorAll('[data-s]')) q.setAttribute('aria-checked', q === b); };
    $('vai').onclick = () => G.entra(); this.lega();
  }
  pausa() {
    $('hud').hidden = true; const m = $('menu'), G = this.G; m.hidden = false; m.className = 'pausa'; m.innerHTML = `<div class="col"><h2>${Tx('Pausa')}</h2><button class="vai" id="vai">${Tx('Riprendi')}</button>${this.tasti()}${this.opzioni()}<button class="piano" id="esci">${Tx('Torna alla schermata iniziale')}</button></div>`;
    $('vai').onclick = () => G.ferma(false); $('esci').onclick = () => { G.pausa = false; G.titolo(); }; this.lega();
  }
  tasti() { return `<dl class="tasti">${TASTI.map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join('')}</dl>`; }
  opzioni() { const o = this.G.opt, q = o.man ? o.q : -1; return `<div class="opz"><label>${Tx('Qualità')}<select id="oq">${[[-1, Tx('Automatica')], [0, Tx('Bassa')], [1, Tx('Media')], [2, Tx('Alta')], [3, Tx('Massima')]].map(([v, n]) => `<option value="${v}"${v === q ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>${Tx('Velocità del mouse')}<input id="os" type="range" min=".3" max="2.5" step=".1" value="${o.sens}"></label><label>${Tx('Musica')}<input id="om" type="range" min="0" max="1" step=".05" value="${o.vm}"></label><label>${Tx('Effetti')}<input id="oe" type="range" min="0" max="1" step=".05" value="${o.ve}"></label></div>`; }
  lega() { const G = this.G; $('oq').onchange = e => G.qualita(+e.target.value); $('os').oninput = e => { G.opt.sens = +e.target.value; G.scrivi(); }; for (const [id, k] of [['om', 'vm'], ['oe', 've']]) { $(id).oninput = e => { G.opt[k] = +e.target.value; G.snd.volumi(); G.scrivi(); }; } $('oe').onchange = () => G.snd.suona('fendente'); for (const b of $('menu').querySelectorAll('button')) b.addEventListener('pointerenter', () => G.snd.suona('sel', { v: .7 })); }

  gioco() { $('menu').hidden = true; $('hud').hidden = false; $('fps').hidden = !this.G.opt.fps; document.activeElement?.blur?.(); }
  luogo(n, s) { const e = $('luogo'); e.innerHTML = `<b>${sicuro(n)}</b><span>${sicuro(s)}</span>`; e.classList.remove('su'); void e.offsetWidth; e.classList.add('su'); }
  invito(t) { const e = $('invito'); e.hidden = !t; e.classList.remove('zitto'); if (t) e.innerHTML = `<kbd>F</kbd> ${sicuro(t)}`; else $('voce').classList.remove('su'); }
  dice(chi, t) { const e = $('voce'); e.innerHTML = `${chi ? `<b>${sicuro(chi)}</b>` : ''}<span>${sicuro(t)}</span>`; e.classList.add('su'); $('invito').classList.add('zitto'); this.voceT = 2.5 + t.length * .06; }
  update(dt) {
    if (this.voceT > 0 && (this.voceT -= dt) <= 0) { $('voce').classList.remove('su'); $('invito').classList.remove('zitto'); }
    // vigore: due tacche, una per schivata. Sparisce quando è pieno da un po'
    const v = this.G.io.s.vig, K = MOTO.capriola.costo; if (v !== this.v) { this.v = v; for (let i = 0; i < 2; i++) { const k = Math.max(0, Math.min(1, (v - i * K) / K)), e = $('v' + i); e.style.setProperty('--k', k); e.classList.toggle('piena', k === 1); } }
    this.pieno = v >= MOTO.vigore ? (this.pieno || 0) + dt : 0; $('vigore').classList.toggle('su', this.pieno < 1.5);
  }
}
