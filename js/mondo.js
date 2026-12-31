// Un luogo: geometrie, luci, fuochi e ostacoli. La parte che si vede sta qui, quella che si tocca in ostacoli.js.
import { THREE, U, uber, toGeo } from './gfx.js';
import { Geo } from './build.js';
import { Ostacoli } from './ostacoli.js';

export class Mondo {
  constructor(id, Z) { this.id = id; this.Z = Z; this.g = new THREE.Group(); this.lights = []; this.fires = []; this.smoke = []; this.banners = []; this.spins = []; this.cose = []; this.gente = []; this.T = null; this.S = null; this.O = null; }
  // si chiama quando il terreno c'è già: da qui in poi gli ostacoli hanno una quota
  terreno(T, lim) { this.T = T; this.O = new Ostacoli((x, z) => T.height(x, z), lim); return this; }
  h(x, z) { return this.T.height(x, z); }
  // che rumore fa il suolo in questo punto
  fondo(x, y, z) { return 'step_s'; }
  // pianta per la mappa di luce, ricavata dagli ostacoli più alti di una persona
  rileva(passo = .5) {
    const S = this.Z.size, n = Math.round(S / passo), M = new Uint8Array(n * n);
    for (const o of this.O.L) { if (o.t || o.vetro || Math.min(o.hx, o.hz) < .2) continue; const y = this.h(o.x, o.z); if (o.y1 < y + 1.8 || o.y0 > y + 1.4) continue; const R = Math.hypot(o.hx, o.hz) + passo, i0 = Math.floor((o.x - R + S / 2) / passo), i1 = Math.ceil((o.x + R + S / 2) / passo), j0 = Math.floor((o.z - R + S / 2) / passo), j1 = Math.ceil((o.z + R + S / 2) / passo);
      for (let j = Math.max(0, j0); j <= Math.min(n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(n - 1, i1); i++) { const x = (i + .5) * passo - S / 2 - o.x, z = (j + .5) * passo - S / 2 - o.z; if (Math.abs(x * o.c - z * o.s) < o.hx && Math.abs(x * o.s + z * o.c) < o.hz) M[j * n + i] = 1; } }
    return { muro: (x, z) => { const i = Math.floor((x + S / 2) / passo), j = Math.floor((z + S / 2) / passo); return i < 0 || j < 0 || i >= n || j >= n || M[j * n + i] === 1; }, quota: (x, z) => this.h(x, z) };
  }
  mats() { return this._m ||= { u: uber({ uv: 1, rim: .35 }) }; }
  // un cantiere vuoto; ciò che ci si costruisce segue il terreno
  geo() { const g = new Geo(); g.gy = (x, z) => this.h(x, z); return g; }
  // il cantiere finito diventa una sola geometria, con le sue luci e i suoi ostacoli
  posa(g, ombra = true) {
    this.O.metti(g.col); this.lights.push(...g.lights); this.fires.push(...g.fires); this.smoke.push(...g.smoke); this.banners.push(...g.banners);
    if (!g.ix.length) return null;
    const m = new THREE.Mesh(toGeo(g.bake()), this.mats().u); m.castShadow = ombra; m.receiveShadow = true; m.matrixAutoUpdate = false; this.g.add(m); return m;
  }
  // un pezzo che si muove da solo: ha la sua geometria e il suo perno
  pezzo(g, x, y, z, ry = 0) { const m = new THREE.Mesh(toGeo(g.bake()), this.mats().u); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); m.rotation.y = ry; this.g.add(m); return m; }
  tick(dt) { for (const s of this.spins) s.m.rotation.z += s.w * dt * (.5 + U.uWind.value.x * .7); }
}
