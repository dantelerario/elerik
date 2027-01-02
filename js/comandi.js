// Tastiera e mouse. Le regole chiedono «che cosa vuole chi gioca», non quali tasti sono premuti.
import { Tx } from './lingua.js';
// azione: [nome, tasti di partenza]. I codici indicano la posizione del tasto, così valgono su ogni tastiera
export const AZIONI = {
  avanti: [Tx('Avanti'), 'KeyW', 'ArrowUp'], indietro: [Tx('Indietro'), 'KeyS', 'ArrowDown'], sinistra: [Tx('Sinistra'), 'KeyA', 'ArrowLeft'], destra: [Tx('Destra'), 'KeyD', 'ArrowRight'],
  attacca: [Tx('Attacca'), 'Mouse0', 'Digit1'], corre: [Tx('Scatta'), 'ShiftLeft', 'ShiftRight'], schiva: [Tx('Schiva'), 'KeyV', 'Mouse2'], salta: [Tx('Salta'), 'Space'], ab2: [Tx('Seconda abilità'), 'Digit2', 'KeyQ'], ab3: [Tx('Terza abilità'), 'Digit3', 'KeyE'], ab4: [Tx('Quarta abilità'), 'Digit4', 'KeyR'], ab5: [Tx('Quinta abilità'), 'Digit5', 'KeyT'], ab6: [Tx('Cura'), 'Digit6', 'KeyC'], ab7: [Tx('Settima abilità'), 'Digit7', 'KeyZ'], ab8: [Tx('Ottava abilità'), 'Digit8', 'KeyX'], ab9: [Tx('Nona abilità'), 'Digit9', 'KeyG'], sorso: [Tx('Pozione di vita'), 'Digit0', 'KeyH'], sorsoM: [Tx('Pozione di mana'), 'KeyJ', 'Minus'], portale: [Tx('Pergamena del portale'), 'KeyP'], scambia: [Tx('Cambia armi'), 'Tab', 'Mouse1'], zaino: [Tx('Zaino'), 'KeyI', 'KeyB'], abilita: [Tx('Abilità'), 'KeyK'], mappa: [Tx('Mappa'), 'KeyM'], usa: [Tx('Usa'), 'KeyF'], misura: [Tx('FPS e ping'), 'F9'],
};
const MEMO = .16; // secondi in cui un tasto premuto un attimo troppo presto vale ancora
export class Comandi {
  constructor(cv, G) {
    this.G = G; this.cv = cv; this.giuS = new Set(); this.di = new Map(); this.att = {}; this.trascina = false; this.preso = false; this.dx = this.dy = 0;
    for (const a in AZIONI) for (const t of AZIONI[a].slice(1)) this.di.set(t, a);
    const premi = (t, e) => { const a = this.di.get(t); if (!a) return; if (G.stato === 'gioco' && !G.pausa) e.preventDefault?.(); if (!this.giuS.has(t)) this.att[a] = MEMO; this.giuS.add(t); if (a === 'misura') G.misura(); if (a === 'mappa') G.hud.mappa(); if (a === 'zaino' || a === 'abilita') G.finestra(a); }, lascia = t => this.giuS.delete(t);
    addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (/^(INPUT|SELECT)$/.test(e.target?.tagName)) return; if (e.code === 'Escape' && G.stato === 'gioco') return G.fin.k ? G.chiudi() : G.ferma(!G.pausa); premi(e.code, e); }); addEventListener('keyup', e => lascia(e.code));
    addEventListener('blur', () => this.giuS.clear()); cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mousedown', e => { if (G.stato !== 'gioco' || G.pausa) return; if (!this.preso) { this.trascina = true; if (!this.senza) { this.prendi(); return; } } premi('Mouse' + e.button, e); });
    addEventListener('mouseup', e => { this.trascina = false; lascia('Mouse' + e.button); });
    addEventListener('mousemove', e => { if (G.stato !== 'gioco' || G.pausa || !(this.preso || this.trascina)) return; /* qualche browser, appena preso il mouse, manda un salto enorme */ if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; this.dx += e.movementX; this.dy += e.movementY; });
    cv.addEventListener('wheel', e => { e.preventDefault(); if (G.stato === 'gioco' && !G.pausa) G.tele.zoom(Math.sign(e.deltaY)); }, { passive: false });
    document.addEventListener('pointerlockchange', () => { const p = document.pointerLockElement === cv, prima = this.preso; this.preso = p; this.giuS.clear(); if (!p) this.uscita = performance.now(); else this.falliti = 0; if (prima && !p && G.stato === 'gioco' && !G.fin.k) G.ferma(true); });
  }
  // il mouse resta dentro il gioco. Dove il browser non lo permette (senza) si gira la visuale trascinando
  async prendi() {
    if (this.preso) return; try { await this.cv.requestPointerLock({ unadjustedMovement: true }); return; } catch { try { await this.cv.requestPointerLock(); return; } catch { } }
    // dopo Esc i browser rifiutano il mouse per poco più di un secondo: si riprova da soli. Se rifiutano ancora, si gioca trascinando
    const da = performance.now() - (this.uscita ?? -1e9); if (da < 1500) setTimeout(() => this.G.stato === 'gioco' && !this.G.pausa && this.prendi(), 1600 - da); else if ((this.falliti = (this.falliti || 0) + 1) > 1) this.senza = true;
  }
  libera() { if (document.pointerLockElement) document.exitPointerLock(); }
  giu(a) { return AZIONI[a].slice(1).some(t => this.giuS.has(t)); }
  // una pressione vale una volta sola
  colto(a) { if (!(this.att[a] > 0)) return false; this.att[a] = 0; return true; }
  // dove si vuole andare, nel mondo
  verso(mira) { const f = this.giu('avanti') - this.giu('indietro'), s = this.giu('destra') - this.giu('sinistra'), c = Math.cos(mira), n = Math.sin(mira), L = Math.hypot(f, s) || 1; return { x: (n * f - c * s) / L, z: (c * f + n * s) / L, mira }; }
  passo(dt) { for (const a in this.att) if (this.att[a] > 0) this.att[a] -= dt; }
}
