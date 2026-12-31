// prova di fumo nel browser: entra, percorre il paese, scende fino alla grata, combatte, parla. Segnala errori e numeri impossibili
T.ferma(); const out = { ok: true }, no = t => { out.ok = false; (out.guasti ||= []).push(t); }, s = G.io.s, t0 = performance.now();
const sano = () => { if (![s.x, s.y, s.z, s.vx, s.vz, G.tele.cam.position.x].every(isFinite) || [...G.io.a.rig.cur].some(v => !isFinite(v))) no('numero impossibile'); };
T.entra(); T.run(.5); sano(); const a = { x: s.x, z: s.z }; T.tieni('avanti'); T.run(1.5); T.tieni(); if (a.z - s.z < 6) no('non corre'); sano(); { const z = s.z; T.tieni('avanti', 'corre'); T.run(1); T.tieni(); if (z - s.z < 7.6) no('non scatta'); sano(); }
// giro a caso per il paese, con salti e capriole: mai fuori dal muro, mai sotto terra
let r = 7; const caso = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 40; i++) { G.tele.yaw = caso() * 6.28; T.tieni('avanti', caso() < .4 ? 'destra' : 'attacca'); if (caso() < .5) T.premi('schiva'); if (caso() < .4) T.premi('salta'); T.run(.8, 1 / 30); sano(); const d = Math.hypot(s.x, s.z), g = G.mondo.O.quota(s.x, s.z); if (d > 74.5) no('fuori dal paese'); if (s.y < g - .3) no(`sotto terra a ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`); } T.tieni();
// la chiesa
T.entra(0, -27); T.tieni('avanti'); T.run(5); T.tieni(); T.run(.4); out.grata = G.cosa?.k; if (G.cosa?.k !== 'grata') no(`non arriva alla grata: ${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}`); else { T.premi('usa'); T.run(.1); if (!document.getElementById('voce').classList.contains('su')) no('la grata non risponde'); }
// i fantocci
const f = G.mondo.cose.find(q => q.k === 'fantoccio'); T.entra(f.x, f.z + 1.6); T.premi('attacca'); let m = 0; for (let i = 0; i < 30; i++) { T.run(1 / 30); m = Math.max(m, Math.abs(f.a)); } out.piega = +m.toFixed(2); if (m < .1) no('il fantoccio non sente il colpo');
for (const p of G.gente) { T.entra(p.p.x + Math.sin(p.p.ry) * 1.4, p.p.z + Math.cos(p.p.ry) * 1.4); T.run(.2); if (G.cosa?.p !== p.p) no('non si parla con: ' + p.p.n); }
// le chiavi del browser: solo quelle di questo gioco
G.scrivi(); for (let i = 0; i < localStorage.length; i++) if (!localStorage.key(i).startsWith('elerik:')) no('chiave estranea: ' + localStorage.key(i));
T.foto(); out.info = T.info(); out.secondi = Math.round((performance.now() - t0) / 1000); return out;
