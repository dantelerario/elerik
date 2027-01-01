// Ciò che sta davanti al gioco: caricamento, schermata iniziale, pausa, mirino, vigore, inviti e parole.
import { Tx } from './lingua.js';
import { MOTO } from './moto.js';
import { THREE } from './gfx.js';
import { attesa, ricarica } from './mosse.js';
import { ELEM } from './armi.js';
import { serve } from './oggetti.js';
import { quanti } from './eroi.js';
import { icona } from './icone.js';
const $ = id => document.getElementById(id), sicuro = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TASTI = [['W A S D', Tx('Muoviti')], ['Mouse', Tx('Guarda e mira')], ['Clic sinistro', Tx('Attacca, tienilo premuto')], ['Maiusc', Tx('Scatta, finché lo tieni')], ['V o clic destro', Tx('Schiva, anche all’indietro')], ['Spazio', Tx('Salta')], ['2 3 4 5, o Q E R T', Tx('Abilità delle armi')], ['7 8 9, o Z X G', Tx('Abilità di ciò che indossi')], ['6 o C', Tx('Cura')], ['0 o H', Tx('Bevi una pozione')], ['Tab o clic centrale', Tx('Cambia armi')], ['I o B', Tx('Zaino e corredo')], ['K', Tx('Le tue abilità')], ['M', Tx('Mappa grande')], ['F', Tx('Raccogli, parla, usa')], ['Rotella', Tx('Distanza della visuale')], ['Esc', Tx('Pausa e opzioni')]];
// il nome scende una scala, e a ogni gradino prende meno luce
const nome = [...'Elerik'].map((l, i) => `<span style="--i:${i}">${l}</span>`).join('');

export class Hud {
  constructor(G) { this.G = G; for (const id of ['luogo', 'avviso']) $(id).addEventListener('animationend', e => { if (e.target.id === id) e.target.classList.remove('su'); }); }
  carico(t, k) { if (t) $('ct').textContent = t; $('cb').style.transform = `scaleX(${k})`; }
  velo(si) { $('velo').classList.toggle('su', !!si); }

  titolo(L, h) {
    $('carico').hidden = true; $('hud').hidden = true; const m = $('menu'), G = this.G, d = h.disc; m.hidden = false; m.className = 'iniziale';
    m.innerHTML = `<div class="col"><h1 aria-label="Elerik">${nome}</h1><div class="eroi" role="radiogroup" aria-label="${Tx('Chi scende')}">${L.map((q, i) => `<button role="radio" aria-checked="${q === h}" data-e="${i}"><b>${sicuro(q.nome)}</b><span>${q.disc ? Tx`Livello ${q.lv}, si riposa al piano ${q.disc.piano}` : Tx`Livello ${q.lv}, sceso fino al piano ${q.fondo}`}</span></button>`).join('')}</div>
${d ? `<button class="vai" id="ripr">${Tx`Riprendi dal piano ${d.piano}`}</button><button class="piano" id="vai">${Tx('Entra a Malpasso e abbandona la discesa')}</button>` : `<button class="vai" id="vai">${Tx('Entra a Malpasso')}</button>`}<p class="righe">${L.length < 8 ? `<button class="piano" id="nuo">${Tx('Nuovo personaggio')}</button>` : ''}<button class="piano" id="eli">${Tx`Elimina ${sicuro(h.nome)}`}</button></p>${this.tasti()}${this.opzioni()}<p class="nota">${Tx`Versione ${window.V}. I personaggi restano in questo browser.`}</p></div>`;
    for (const b of m.querySelectorAll('[data-e]')) b.onclick = () => { const q = L[+b.dataset.e]; if (q !== h) { G.scegli(q); this.titolo(L, q); } };
    $('vai').onclick = () => G.entra(); if (d) $('ripr').onclick = () => { G.com.prendi(); G.scendi({ ...d }); }; if ($('nuo')) $('nuo').onclick = () => G.nuovoEroe(); const e = $('eli'); e.onclick = () => { if (e.dataset.si) return G.elimina(h); e.dataset.si = 1; e.textContent = Tx('Premi ancora: non si torna indietro'); e.classList.add('male'); }; this.lega();
  }
  pausa(sotto) {
    $('hud').hidden = true; const m = $('menu'), G = this.G; m.hidden = false; m.className = 'pausa'; m.innerHTML = `<div class="col"><h2>${Tx('Pausa')}</h2><button class="vai" id="vai">${Tx('Riprendi')}</button>${this.tasti(1)}${this.opzioni()}<button class="piano" id="esci">${sotto ? Tx('Esci: tieni gli oggetti, la discesa ricomincia dal primo piano') : Tx('Torna alla schermata iniziale')}</button></div>`;
    $('vai').onclick = () => G.ferma(false); $('esci').onclick = () => { G.pausa = false; G.titolo(); }; this.lega();
  }
  tasti(aperti) { return `<details${aperti ? ' open' : ''}><summary>${Tx('Comandi')}</summary><dl class="tasti">${TASTI.map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join('')}</dl></details>`; }
  opzioni() { const o = this.G.opt, q = o.man ? o.q : -1; return `<details${this.G.stato === 'gioco' ? ' open' : ''}><summary>${Tx('Opzioni')}</summary><div class="opz"><label>${Tx('Qualità')}<select id="oq">${[[-1, Tx('Automatica')], [0, Tx('Bassa')], [1, Tx('Media')], [2, Tx('Alta')], [3, Tx('Massima')]].map(([v, n]) => `<option value="${v}"${v === q ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>${Tx('Velocità del mouse')}<input id="os" type="range" min=".3" max="2.5" step=".1" value="${o.sens}"></label><label>${Tx('Musica')}<input id="om" type="range" min="0" max="1" step=".05" value="${o.vm}"></label><label>${Tx('Effetti')}<input id="oe" type="range" min="0" max="1" step=".05" value="${o.ve}"></label><label>${Tx('Ora in paese')}<select id="on"><option value="0"${o.notte ? '' : ' selected'}>${Tx('Il tempo passa')}</option><option value="1"${o.notte ? ' selected' : ''}>${Tx('Sempre notte')}</option></select></label></div></details>`; }
  lega() { const G = this.G; $('oq').onchange = e => G.qualita(+e.target.value); $('os').oninput = e => { G.opt.sens = +e.target.value; G.scrivi(); }; for (const [id, k] of [['om', 'vm'], ['oe', 've']]) { $(id).oninput = e => { G.opt[k] = +e.target.value; G.snd.volumi(); G.scrivi(); }; } $('oe').onchange = () => G.snd.suona('fendente'); $('on').onchange = e => { G.opt.notte = +e.target.value; G.orario(); G.scrivi(); }; for (const b of $('menu').querySelectorAll('button')) b.addEventListener('pointerenter', () => G.snd.suona('sel', { v: .7 })); }

  gioco() { $('menu').hidden = true; $('hud').hidden = false; this.barra(); $('fps').hidden = !this.G.opt.fps; document.activeElement?.blur?.(); }
  // ---------- la discesa ----------
  sotto(si) { this.giu = si; $('mappa').hidden = $('meta').hidden = !si; this.grande(false); $('capo').hidden = true; $('bersaglio').hidden = true; this.capoU = this.bersU = null; for (const e of $('numeri').children) e.className = ''; this.barra(); }
  // la barra: catena, armi, cura, oggetti indossati, pozione
  barra(forza) {
    const K = this.G.io?.at.kit; if (!K || this.fatta === K && !forza) return; this.fatta = K; const c = m => { const e = m.el || K.el; return e && e !== 'fis' ? `;--c:#${ELEM[e].c.toString(16).padStart(6, '0')}` : ''; };
    const L = [{ ic: K.d ? 'lama' : 'pugno', k: 1 }, ...[2, 3, 4, 5, 6, 7, 8, 9].map(k => ({ m: K.ab[k], k }))]; $('abil').innerHTML = L.map(({ m, ic, k }) => `<li class="${k === 6 ? 'cura' : k === 7 ? 'doni' : ''}${!m && !ic ? ' vuota' : ''}" style="order:${k}${m ? c(m) : ''}"><span>${m || ic ? icona(m?.ic || ic) : ''}</span><i></i><em></em><kbd>${k}</kbd></li>`).join('') + `<li class="sorso" style="order:10"><span>${icona('pozione')}</span><i></i><em></em><b></b><kbd>0</kbd></li>`;
    this.slot = [...$('abil').children].map((e, i) => ({ e, k: i + 1, i: e.querySelector('i'), t: e.querySelector('em'), v: -1 })); this.poz = -1;
  }
  // l'abilità non è pronta: la sua casella trema
  nega(k) { const q = this.slot?.[k - 1]; if (!q || !this.G.io.at.kit.ab[k] || this.G.io.at.m === this.G.io.at.kit.ab[k]) return; q.e.classList.remove('nega'); void q.e.offsetWidth; q.e.classList.add('nega'); }
  // ciò che si è appena raccolto
  preso(t, c) { const b = $('presi'), e = document.createElement('li'); e.textContent = t; e.style.color = c; b.append(e); while (b.children.length > 7) b.firstChild.remove(); setTimeout(() => e.remove(), 4200); }
  scendendo(p) { $('menu').hidden = true; $('hud').hidden = true; $('carico').hidden = false; $('carico').classList.add('giu'); $('cl').hidden = false; $('cl').textContent = Tx`Piano ${p}`; this.carico(Tx('Si scava'), .02); }
  fineCarico() { $('carico').hidden = true; $('cl').hidden = true; }
  mappa() { if (!this.giu || this.G.stato !== 'gioco' || this.G.pausa) return; this.grande(!this.G.mappa.grande); this.G.snd.suona('pagina', { v: .7 }); }
  grande(si) { const m = this.G.mappa, c = $('mappa'); m.grande = si; m.t = 0; c.classList.toggle('grande', si); $('legenda').hidden = !si; const n = si ? Math.min(innerWidth, innerHeight) * .86 : 210; c.width = c.height = Math.round(n * Math.min(2, devicePixelRatio || 1)); c.style.width = c.style.height = n + 'px'; }
  capo(u) { this.capoU = u; const e = $('capo'); e.hidden = !u; if (u) { e.querySelector('b').textContent = u.D.n; this.capoV = -1; } }
  bersaglio(u) { if (u.D.capo) return; this.bersU = u; this.bersT = 4; const e = $('bersaglio'); e.hidden = false; e.querySelector('b').textContent = u.D.n; this.bersV = -1; }
  avviso(t) { const e = $('avviso'); e.textContent = t; e.classList.remove('su'); void e.offsetWidth; e.classList.add('su'); }
  // numeri che salgono dal punto colpito
  numero(u, v, crit, bene, q0) { const L = this.num ||= Array.from({ length: 26 }, () => { const e = document.createElement('b'); $('numeri').append(e); return { e, t: 0 }; }), q = L.reduce((a, b) => a.t <= b.t ? a : b); q.t = q0 ? .7 : .9; q.x = u.x + (Math.random() - .5) * .7; q.y = u.y + (u.h || 1.8) * (u.D?.capo ? .75 : 1) + .1; q.z = u.z + (Math.random() - .5) * .7; q.e.textContent = v; q.e.className = bene ? 'su bene' : q0 ? 'su ' + q0 : crit ? 'su crit' : 'su'; }
  volano(dt) { if (!this.num) return; const c = this.G.tele.cam, p = this._p ||= new THREE.Vector3(); for (const q of this.num) { if (q.t <= 0) continue; if ((q.t -= dt) <= 0) { q.e.className = ''; continue; } p.set(q.x, q.y + (.9 - q.t) * 1.1, q.z).project(c); if (p.z > 1) { q.e.style.opacity = 0; continue; } q.e.style.opacity = Math.min(1, q.t * 3); q.e.style.transform = `translate(${((p.x * .5 + .5) * innerWidth).toFixed(1)}px,${((.5 - p.y * .5) * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; } }
  vita(dt) {
    const s = this.G.io.s, a = this.G.io.at, v = Math.ceil(s.vita ?? 1000), m = s.vitaMax || 1000; if (v !== this.vv || m !== this.vm) { const k = Math.max(0, v / m); $('vita').style.setProperty('--k', k); $('vn').textContent = v; $('vita').classList.toggle('poca', k < .3); this.vv = v; this.vm = m; } this.vl = Math.max(v / m, (this.vl ?? 1) - dt * .35); $('vita').style.setProperty('--l', this.vl.toFixed(3));
    if (this.slot) for (const q of this.slot) { const m = a.kit.ab[q.k], poz = q.k === 10, t = poz ? Math.max(0, (this.G.sorsoT || 0) - this.G.tempo) : q.k > 1 && m ? attesa(a, q.k) : 0, w = Math.ceil(t * 10); if (w === q.v) continue; if (q.v > 0 && w === 0) { q.e.classList.remove('pronta'); void q.e.offsetWidth; q.e.classList.add('pronta'); } q.v = w; q.i.style.setProperty('--r', t > 0 ? t / (poz ? 12 : ricarica(a, m)) : 0); q.t.textContent = t > 0 ? t > 1 ? Math.ceil(t) : t.toFixed(1) : ''; q.e.classList.toggle('attesa', t > 0); }
    { const h = this.G.eroe; if (h) { if ((this.qt = (this.qt || 0) - dt) < 0) { this.qt = .25; const n = quanti(h, 'pozione'); if (n !== this.poz) { this.poz = n; const e = this.slot?.[9]?.e; if (e) { e.querySelector('b').textContent = n; e.classList.toggle('vuota', !n); } } $('esp').style.setProperty('--k', h.xp / serve(h.lv)); const g = Tx`Livello ${h.lv}` + '|' + h.oro; if (g !== this.gv) { this.gv = g; $('grado').textContent = Tx`Livello ${h.lv}`; $('oro').textContent = Tx`${h.oro} monete`; } } } const k = s.scudo ? Math.min(1, s.scudo.v / m) : 0; if (k !== this.sk) { this.sk = k; $('vita').style.setProperty('--s', k); } $('mira').classList.toggle('preso', !!s.preso); }
    const u = this.capoU; if (u) { const k = Math.max(0, u.vita / u.max); if (k !== this.capoV) { this.capoV = k; $('capo').style.setProperty('--k', k); $('capo').classList.toggle('rabbia', !!u.fase); } if (u.stato === 'torna' || u.stato === 'fermo') { this.capo(null); this.G.snd.musica('cripte'); } }
    const b = this.bersU; if (b) { this.bersT -= dt; if (this.bersT <= 0 || b.morto > .8) { this.bersU = null; $('bersaglio').hidden = true; } else { const k = Math.max(0, b.vita / b.max); if (k !== this.bersV) { this.bersV = k; $('bersaglio').style.setProperty('--k', k); } } }
  }
  morte(p, chi, persi = []) { const m = $('menu'), G = this.G; $('hud').hidden = true; m.hidden = false; m.className = 'morte'; m.innerHTML = `<div class="col"><h2>${Tx('Sei caduto')}</h2><p class="sotto">${chi ? Tx`Piano ${p}. Ti ha fermato: ${chi}.` : Tx`Piano ${p}.`}</p>${persi.length ? `<p class="nota">${Tx('Resta laggiù, con tutto il resto:')}</p><ul class="persi">${persi.map(o => `<li style="color:${o.c}">${sicuro(o.n)}</li>`).join('')}</ul>` : ''}<p class="nota">${Tx('Restano a te il livello, l’esperienza e ciò che hai messo nel forziere. Il fabbro ti presta di che ricominciare.')}</p><button class="vai" id="vai">${Tx('Torna a Malpasso')}</button></div>`; $('vai').onclick = () => { this.velo(1); G.com.prendi(); setTimeout(() => G.inPaese(), 420); }; $('vai').focus(); }

  luogo(n, s) { const e = $('luogo'); e.innerHTML = `<b>${sicuro(n)}</b><span>${sicuro(s)}</span>`; e.classList.remove('su'); void e.offsetWidth; e.classList.add('su'); }
  invito(t) { const e = $('invito'); e.hidden = !t; e.classList.toggle('basso', this.G.cosa?.k === 'terra'); e.classList.remove('zitto'); if (t) e.innerHTML = `<kbd>F</kbd> ${sicuro(t)}`; else if (!this.resta) $('voce').classList.remove('su'); }
  // resta: le parole restano anche se ciò che le ha dette non è più lì
  dice(chi, t, resta) { this.resta = resta; const e = $('voce'); e.innerHTML = `${chi ? `<b>${sicuro(chi)}</b>` : ''}<span>${sicuro(t)}</span>`; e.classList.add('su'); $('invito').classList.add('zitto'); this.voceT = 2.5 + t.length * .06; }
  update(dt) {
    if (this.voceT > 0 && (this.voceT -= dt) <= 0) { this.resta = 0; $('voce').classList.remove('su'); $('invito').classList.remove('zitto'); }
    this.vita(dt); this.volano(dt); if (this.giu && this.G.disc) { const c = this.G.mischia?.cadutoCapo, d = Math.round((this.G.mappa.dist || 0) / 5) * 5, t = c ? Tx`La scala è aperta, a ${d} metri` : Tx`Il guardiano è a ${d} metri`; if (t !== this.metaT) { this.metaT = t; const e = $('meta'); e.textContent = t; e.classList.toggle('aperta', !!c); } }
    // vigore: due tacche, una per schivata. Sparisce quando è pieno da un po'
    const v = this.G.io.s.vig, K = MOTO.capriola.costo; if (v !== this.v) { this.v = v; for (let i = 0; i < 2; i++) { const k = Math.max(0, Math.min(1, (v - i * K) / K)), e = $('v' + i); e.style.setProperty('--k', k); e.classList.toggle('piena', k === 1); } }
    this.pieno = v >= MOTO.vigore ? (this.pieno || 0) + dt : 0; $('vigore').classList.toggle('su', this.pieno < 1.5);
  }
}
