// Un luogo: geometrie, luci, fuochi e ostacoli. La parte che si vede sta qui, quella che si tocca in ostacoli.js.
import { THREE, U, uber, toGeo } from './gfx.js';
import { Geo } from './build.js';
import { Ostacoli } from './ostacoli.js';

export class Mondo {
  constructor(id, Z) { this.id = id; this.Z = Z; this.g = new THREE.Group(); this.lights = []; this.fires = []; this.smoke = []; this.banners = []; this.spins = []; this.cose = []; this.gente = []; this.T = null; this.S = null; this.O = null; }
  // si chiama quando il terreno c'è già: da qui in poi gli ostacoli hanno una quota
  terreno(T, lim) { this.T = T; this.O = new Ostacoli((x, z) => T.height(x, z), lim); return this; }
  h(x, z) { return this.T.height(x, z); }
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
