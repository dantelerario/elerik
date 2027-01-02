// Misura dei fotogrammi: quanti al secondo, quanto pesano i momenti peggiori, chi fa aspettare.
// Conta solo il gioco vero: niente caricamenti, pause o scheda del browser nascosta.
import { Tx, LOCALE } from './lingua.js';
const N = 7200, QUAL = [Tx('bassa'), Tx('media'), Tx('alta'), Tx('massima')], it = (v, d = 0) => v.toLocaleString(LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d });
export class Misura {
  constructor(G) { this.G = G; this.dt = new Float32Array(N); this.ms = new Float32Array(N); this.zero(); }
  zero() { this.i = this.n = 0; this.last = null; this.tri = this.call = 0; this.mostra = 0; }
  // t: istante del fotogramma; calc: millisecondi di calcolo appena spesi
  giro(t, calc) {
    const G = this.G; if (G.stato !== 'gioco' || G.pausa || document.hidden) { this.last = null; return; }
    const k = [G.opt.q, G.post.w, G.post.h].join(); if (k !== this.k) { this.zero(); this.k = k; this.salta = 30; }
    const d = this.last == null ? 0 : t - this.last; this.last = t; if (!(d > 0) || d > 1000) return; if (this.salta > 0) { this.salta--; return; }
    this.dt[this.i] = d; this.ms[this.i] = calc; this.i = (this.i + 1) % N; this.n = Math.min(N, this.n + 1); const r = G.r.info.render; this.tri = Math.max(this.tri, r.triangles); this.call = Math.max(this.call, r.calls);
    if (G.opt.fps && t > this.mostra) { this.mostra = t + 500; this.scrivi(); }
  }
  // riassunto degli ultimi s secondi
  conto(s = 60) { const D = []; let T = 0, M = 0; for (let j = 0; j < this.n && T < s * 1000; j++) { const q = (this.i - 1 - j + N) % N; D.push(this.dt[q]); T += this.dt[q]; M += this.ms[q]; } if (!D.length) return null; D.sort((a, b) => b - a); const p = Math.max(1, Math.ceil(D.length / 100)); let w = 0; for (let j = 0; j < p; j++) w += D[j]; return { sec: T / 1000, media: D.length * 1000 / T, peggio: 1000 * p / w, passo: T / D.length, calc: M / D.length }; }
  scrivi() { const e = document.getElementById('fps'), a = this.conto(1), G = this.G, r = G.r.info.render; if (!e || !a) return; const p = this.ping == null ? '–' : `${it(this.ping)} ms`, riga = Tx`${it(a.media)} FPS   ping ${p}`; if (G.opt.fps < 2) { e.textContent = riga; return; }
    const b = this.conto(30); e.textContent = riga + '\n' + Tx`${it(b.peggio)} FPS nei momenti peggiori\ncalcolo ${it(a.calc, 1)} ms su ${it(a.passo, 1)}\n${it(r.triangles / 1e6, 2)} M triangoli, ${it(r.calls)} chiamate\nqualità ${QUAL[G.opt.q]}, ${G.post.w} × ${G.post.h}\n${this.scheda()}`; }
  accendi() { const e = document.getElementById('fps'); e.hidden = !this.G.opt.fps; e.textContent = ''; this.mostra = 0; clearInterval(this.giroP); this.ping = null; if (this.G.opt.fps) { this.sonda(); this.giroP = setInterval(() => this.sonda(), 4000); } }
  // ping: andata e ritorno verso il sito del gioco, finché non c'è un server di partita. Si tiene il migliore degli ultimi tre, perché il primo apre anche la connessione
  async sonda() { if (document.hidden || this.inVolo) return; this.inVolo = 1; try { const t = performance.now(), r = await fetch(new URL('../css/ui.css', import.meta.url), { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(3500) }), d = performance.now() - t; if (!r.ok) throw 0; this.pi = [...(this.pi || []), d].slice(-3); this.ping = Math.min(...this.pi); } catch { this.pi = []; this.ping = null; } this.inVolo = 0; }
  // la scheda grafica come la dichiara il browser
  scheda() { if (this.gpu != null) return this.gpu; let s = ''; try { const g = this.G.r.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); s = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); } catch { } const m = /^ANGLE \((.*)\)$/.exec(s); if (m) s = m[1].split(', ')[1] || m[1]; return this.gpu = s.replace(/\s*\(0x[0-9a-f]+\)/gi, '').replace(/ (Direct3D|OpenGL|Vulkan|vs_).*$/, '').trim().slice(0, 80); }
  integrata() { return /\b(U?HD|Iris)\b.*Graphics|Intel.*Graphics|Radeon(\(TM\))? (Vega \d+ )?Graphics/i.test(this.scheda()) && !/\bArc\b/i.test(this.scheda()) || this.lenta(); }
  lenta() { return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(this.scheda()); }
}
