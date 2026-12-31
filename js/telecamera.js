// La telecamera sta alle spalle, un poco di lato, e guarda dove si mira. Se un muro la tocca si avvicina subito e si riallontana piano.
import { THREE, U } from './gfx.js';
import { clamp, damp } from './util.js';
const ALTA = 1.58, SPALLA = .52, MARGINE = .22;
export class Telecamera {
  constructor() { this.cam = new THREE.PerspectiveCamera(58, 1, .12, 1200); this.yaw = Math.PI; this.pitch = .16; this.dist = this.distV = 4.8; this.D = 4.8; this.f = null; this.scossa = 0; this.spinta = 0; this.ferma = null; }
  gira(dx, dy, sens = 1) { if (Math.abs(dx) > 14) this.volta = null; this.yaw -= dx * .0024 * sens; this.pitch = clamp(this.pitch + dy * .0021 * sens, -.85, 1.25); }
  // davanti a chi gioca, per guardarsi addosso: si sceglie il lato più libero
  // sposta: quanto a sinistra (positivo) o a destra sta la persona nell'inquadratura
  davanti(p, yaw, W, sposta = .62) { let b = null; for (const q of [.25, -.25, .7, -.7, 1.3, -1.3, 2, -2, 2.8]) { const a = yaw + q, d = W.O.raggio(p.x, p.y + 1.2, p.z, Math.sin(a), 0, Math.cos(a), 3.7, .3); if (!b || d > b.d + .5) b = { a, d }; if (d >= 3.6) break; } const D = Math.max(1.6, b.d), a = b.a, st = innerWidth / innerHeight, k = sposta * Math.min(1.5, st / 1.78) * D / 3.7, y = p.y + 1.0; this.guarda(p.x + Math.sin(a) * D, y + .14, p.z + Math.cos(a) * D, p.x + Math.cos(a) * k, y - .06, p.z - Math.sin(a) * k, 40); this.D = D; this.lato = a; }
  zoom(v) { this.distV = clamp(this.distV * (1 + v * .12), 2, 9); }
  // p: dove sta chi gioca in questo fotogramma
  update(dt, p, W, veloce = 0) {
    if (this.volta != null) { const d = Math.atan2(Math.sin(this.volta - this.yaw), Math.cos(this.volta - this.yaw)); this.yaw += d * (1 - Math.exp(-22 * dt)); if (Math.abs(d) < .03) this.volta = null; }
    const c = this.cam; this.dist = damp(this.dist, this.distV, 10, dt);
    // in altezza segue con un filo di ritardo: scalini e atterraggi non scuotono l'immagine
    const f = this.f ||= { x: p.x, y: p.y, z: p.z }; f.x = p.x; f.z = p.z; f.y = Math.abs(p.y - f.y) > 4 ? p.y : damp(f.y, p.y, 14, dt);
    const cp = Math.cos(this.pitch), dx = Math.sin(this.yaw) * cp, dy = -Math.sin(this.pitch), dz = Math.cos(this.yaw) * cp, rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);
    let ox = f.x, oy = f.y + ALTA, oz = f.z; const s = W.O.raggio(ox, oy, oz, rx, 0, rz, SPALLA, MARGINE); ox += rx * s; oz += rz * s;
    const D = Math.max(.5, W.O.raggio(ox, oy, oz, -dx, -dy, -dz, this.dist, MARGINE)); this.D = D < this.D ? damp(this.D, D, 40, dt) : damp(this.D, D, 5, dt); if (this.D > D + .3) this.D = D + .3;
    this.scossa = Math.max(0, this.scossa - dt * 1.6); const q = this.scossa * this.scossa * .3, r = () => (Math.random() - .5) * q;
    c.position.set(ox - dx * this.D + r(), oy - dy * this.D + r(), oz - dz * this.D + r()); const y = W.O.quota(c.position.x, c.position.z) + .2; if (c.position.y < y) c.position.y = y;
    this.spinta = damp(this.spinta, veloce, 7, dt); const fov = 58 + 6 * this.spinta; if (Math.abs(c.fov - fov) > .03) { c.fov = fov; c.updateProjectionMatrix(); }
    c.lookAt(c.position.x + dx, c.position.y + dy, c.position.z + dz); c.updateMatrixWorld(); U.uCamD.value = this.D;
  }
  // inquadratura fissa, per la schermata iniziale
  guarda(px, py, pz, tx, ty, tz, fov = 40) { const c = this.cam; c.position.set(px, py, pz); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } c.lookAt(tx, ty, tz); c.updateMatrixWorld(); U.uCamD.value = 3; this.f = null; }
}
