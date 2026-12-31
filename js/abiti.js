// Abiti di base e corpi non umani. Un abito è il punto di partenza: i pezzi indossati lo cambiano uno per uno (vesti in char.js).
// a: busto (plate mail scale leather light coat robe folk dead); pal: tessuto, tessuto2, cuoio, metallo, fregio, bagliore;
// hel: testa; sho: spalle; ck: mantello; w: armi [destra, sinistra]; bo: braccia nude; msc: volto coperto
export const ABITI = {
  popolano: { a: 'folk', pal: [0x6a5a40, 0x4a4034, 0x4e3a28, 0x77736a, 0x8a7a58, 0xffc070], hel: 'none', sho: 'none', ck: 'none', w: [] },
  // chi scende per la prima volta: cuoio consumato, mantello corto, niente di lucido
  disceso: { a: 'leather', pal: [0x5a4636, 0x35302c, 0x4a3424, 0x7d7a74, 0x8c7448, 0xd8c860], hel: 'none', sho: 'fur', ck: 'short', w: ['spadone.1'] },
  maglia: { a: 'mail', pal: [0x4a4a4c, 0x2e2c2c, 0x46341f, 0x84858a, 0x9a8a60, 0xd8c860], hel: 'nasale', sho: 'plates', ck: 'cloak', w: ['spada.1', 'scudom.1'] },
  piastre: { a: 'plate', pal: [0x3e3a44, 0x24222a, 0x3a2c22, 0x9aa0a6, 0xa89058, 0xd8c860], hel: 'barbuta', sho: 'plates', ck: 'cloak', w: ['mazza.2', 'scudog.2'] },
  tonaca: { a: 'robe', pal: [0x3c3f4a, 0x5a4e3e, 0x3e3026, 0x8a8478, 0xa08a58, 0xd8c860], hel: 'hood', sho: 'none', ck: 'none', w: ['verga.1.teschio'] },
  guardia: { a: 'mail', pal: [0x4a4038, 0x2e2a28, 0x46341f, 0x7c7e7e, 0x9a8a60, 0xffc070], hel: 'kettle', sho: 'none', ck: 'cloak', w: ['spear'] },
  mastro: { a: 'folk', pal: [0x5c4a3a, 0x3a3029, 0x3a2a20, 0x6a6864, 0x7a6248, 0xff9040], hel: 'none', sho: 'none', ck: 'none', w: ['hammer'] },
  // creature
  predone: { a: 'light', msc: 1, pal: [0x4c3c34, 0x2d2826, 0x46352a, 0x6d6a66, 0x7a6248, 0xff5a40], hel: 'hood', sho: 'fur', ck: 'none', w: ['sciabola.0'] },
  adepto: { a: 'robe', msc: 1, pal: [0x2c2028, 0x6b2430, 0x2a2024, 0x6a6468, 0x9a4a50, 0xff4a60], hel: 'hood', sho: 'none', ck: 'none', w: ['verga.0.teschio'] },
  morto: { a: 'dead', pal: [0x3c3a34, 0x2c2a26, 0x3a3026, 0x5c5a50, 0x6a6250, 0xd8e060], hel: 'none', sho: 'none', ck: 'none', w: ['spada.0'] },
  remorto: { a: 'dead', pal: [0x2c3a40, 0x20262a, 0x322a24, 0x5a6064, 0x8a7a50, 0xd8e060], hel: 'crownhelm', sho: 'plates', ck: 'ragged', w: ['spadone.0'] },
};
// proporzioni e tinte dei corpi non umani, per creature e capi
export const CORPI = {
  folletto: { s: .76, sh: .92, bu: .94, ch: .94, wa: .98, hi: .96, hd: 1.3, ear: .05, skins: [0xe0a888, 0xc88a64, 0xf0c4a4], hairs: [0xc8501c, 0x8a3a16, 0x4a6a2a, 0xe0a040], eye: 0x80e060, glow: .3 }, arboreo: { s: 1.05, sh: .98, bu: .92, ch: .96, wa: .88, hi: .96, hd: 1.04, ear: .02, twig: 1, skins: [0x7a7a50, 0x8a6c48, 0x5e6a44], hairs: [0x5a7a2c, 0x8a8a34, 0xa05a2a], eye: 0xc0ff70, glow: .5 },
  eterno: { s: 1.07, sh: .94, bu: .86, ch: .92, wa: .86, hi: .92, hd: 1.04, ear: .045, skins: [0xecd8c4, 0xe4ccb8, 0xf2e4d6], hairs: [0xe8dcb8, 0xc8b070, 0xa8a8b0], eye: 0xa0d0ff, glow: .25 },
  tozzo: { s: .84, sh: 1.22, bu: 1.36, ch: 1.24, wa: 1.26, hi: 1.16, hd: 1.24, nose: 1, beard: 2, skins: [0xd8a888, 0xc08e70, 0xa87a60], hairs: [0xa04a1c, 0x5a3a20, 0xc8a060, 0x7a7a7a], eye: 0x9ac0d0 }, gnomo: { s: .74, sh: .9, bu: .96, ch: .92, wa: 1, hi: .96, hd: 1.36, ear: .1, nose: 1, skins: [0x6a8eb0, 0x5a7ea8, 0x86a4bc], hairs: [0xe8ecf0, 0x30405a, 0xc0c8d0], eye: 0xfff080, glow: .5 },
};
