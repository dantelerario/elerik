// REGOLE. Le forme delle stanze: di quali corpi sono fatte, quanto sono alte, dove il pavimento sale o scende. Solo numeri.
// Ogni forma è disegnata in caselle da 4 metri con il fondo verso +z; poi la pianta la gira come serve.
// parti: { i, j, w, d, h, volta, g, colonne }. Le parti con la stessa g sono un corpo solo; fra le altre corre un'arcata
// quote: { i, j, w, d, y } pavimento alzato o abbassato; scale: { i, j, l, y0, y1 } una casella di gradini, l: il lato verso cui si sale
const P = (i, j, w, d, h, o = {}) => ({ i, j, w, d, h, volta: 'crociera', ...o });
const fila = (i, n, j, l, y0, y1) => Array.from({ length: n }, (_, k) => ({ i: i + k, j, l, y0, y1 }));
const specchio = (L, w) => L.flatMap(q => [q, { ...q, i: w - q.i - (q.w ?? 1) }]);

// p: quanto spesso capita; max: quante in un piano; zone: dove sta volentieri; g: quante caselle di roccia attorno
export const FORME = {
  arrivo: { fai: () => ({ w: 5, d: 5, parti: [P(0, 0, 5, 5, 7.6)] }) },
  // la sala del guardiano: tre navate e un palco in fondo, da cui parte la scala
  trono: { fai: () => ({ w: 13, d: 14, parti: [P(2, 0, 9, 11, 15, { passo: 11 }), P(0, 0, 2, 11, 8, { passo: 11, arco: 11 }), P(11, 0, 2, 11, 8, { passo: 11, arco: 11 }), P(0, 11, 13, 3, 12.5, { camp: [[8, 36, 8], [12]] })], scale: fila(0, 13, 11, 2, 0, 1.2), quote: [{ i: 0, j: 12, w: 13, d: 2, y: 1.2 }] }) },
  rifugio: { fai: () => ({ w: 3, d: 4, parti: [P(0, 0, 3, 4, 4.8)] }) },
  segreta: { fai: r => r() < .5 ? { w: 3, d: 3, parti: [P(0, 0, 3, 3, 5)] } : { w: 3, d: 4, parti: [P(0, 0, 3, 4, 5.4)] } },
  // una chiesa intera: navata, due navatelle, transetto, coro rialzato
  chiesa: { p: 2.2, max: 2, zone: ['sacro', 'acqua'], fai: r => { const n = r.pick([6, 8]), w = r.pick([9, 11]), c = w >> 1, cap = r() < .6; return { w, d: n + 6, parti: [P(c - 1, 0, 3, n, 13, { passo: 8 }), P(c - 3, 0, 2, n, 7), P(c + 2, 0, 2, n, 7), P(0, n, w, 3, 13, { camp: [[w * 2 - 6, 12, w * 2 - 6], [12]] }), P(c - 1, n + 3, 3, 3, 11.4, { passo: 12 }), ...cap ? [P(c - 3, n + 3, 2, 2, 6.2), P(c + 2, n + 3, 2, 2, 6.2)] : []], scale: fila(c - 1, 3, n + 3, 2, 0, 1.2), quote: [{ i: c - 1, j: n + 4, w: 3, d: 2, y: 1.2 }], n }; } },
  // sale a colonne, a croce, con la fossa, con i palchi
  sala: { p: 2.6, fai: r => { const w = r.pick([6, 8]), d = r.pick([6, 8, 10]); return { w, d, parti: [P(0, 0, w, d, 8.4, { colonne: 'colonna' })] }; } },
  croce: { p: 2, zone: ['sacro', 'ossa'], fai: r => { const b = r.pick([2, 3]); return { w: 3 + 2 * b, d: 3 + 2 * b, parti: [P(b, b, 3, 3, 12.5, { volta: 'cupola', passo: 12 }), P(b, 0, 3, b, 7.6, { passo: 12 }), P(b, b + 3, 3, b, 7.6, { passo: 12 }), P(0, b, b, 3, 7.6, { passo: 12 }), P(b + 3, b, b, 3, 7.6, { passo: 12 })], b }; } },
  fossa: { p: 2, zone: ['acqua', 'ossa'], fai: r => { const d = r.pick([8, 10]), q = d - 4; return { w: 8, d, parti: [P(2, 2, 4, q, 11.5), P(0, 0, 8, 2, 7, { g: 1 }), P(0, d - 2, 8, 2, 7, { g: 1 }), P(0, 2, 2, q, 7, { g: 1 }), P(6, 2, 2, q, 7, { g: 1 })], scale: [...fila(3, 2, 2, 0, -1.2, 0), ...fila(3, 2, d - 3, 2, -1.2, 0)], quote: [{ i: 2, j: 2, w: 4, d: q, y: -1.2 }] }; } },
  palchi: { p: 1.8, zone: ['sacro', 'frana'], fai: r => { const d = r.pick([9, 11]); return { w: 8, d, parti: [P(2, 0, 4, d, 11.5), P(0, 0, 2, d, 8.4), P(6, 0, 2, d, 8.4)], scale: specchio([...fila(0, 2, 1, 2, 0, 1.2), ...fila(0, 2, 2, 2, 1.2, 2.4)], 8), quote: specchio([{ i: 0, j: 3, w: 2, d: d - 3, y: 2.4 }], 8) }; } },
  ossario: { p: 3, zone: ['ossa'], fai: r => { const f = r() < .5; return { w: 7, d: 8, parti: [P(0, 0, 4, 8, 5.8, { g: 1, colonne: 'pilone' }), P(4, f ? 0 : 4, 3, 4, 5.8, { g: 1 })] }; } },
  cisterna: { p: 1.6, max: 3, zone: ['acqua'], fai: r => { const w = r.i(7, 9), d = r.i(7, 9); return { w, d, parti: [P(0, 0, w, d, 8.6, { colonne: 'colonna', passo: 9.4 })] }; } },
  cappella: { p: 2.6, zone: ['sacro'], fai: r => { const d = r.i(5, 6); return { w: 6, d: d + 2, parti: [P(1, 0, 4, d, 8.4, { passo: 8 }), P(2, d, 2, 2, 6), P(0, 2, 1, 1, 4.7), P(5, 2, 1, 1, 4.7)], quote: [{ i: 2, j: d, w: 2, d: 2, y: .5 }], n: d }; } },
  rotonda: { p: 1.3, max: 2, fai: () => ({ w: 9, d: 9, parti: [P(0, 0, 9, 9, 13, { volta: 'rotonda' })] }) },
  // una lunga galleria con cappelle sui fianchi
  galleria: { p: 2.6, zone: ['ossa', 'sacro'], fai: r => { const n = r.pick([10, 13]), N = []; for (let j = 1; j < n; j += 3) N.push(P(0, j, 1, 1, 4.6), P(4, j, 1, 1, 4.6)); return { w: 5, d: n, parti: [P(1, 0, 3, n, 7, { camp: [[12], n === 10 ? [8, 8, 8, 8, 8] : [8, 12, 12, 12, 8]] }), ...N] }; } },
  biblioteca: { p: 2, max: 2, zone: ['sacro', 'acqua'], fai: r => { const d = r.pick([8, 10]); return { w: 7, d: d + 1, parti: [P(0, 0, 7, d, 8, { volta: 'travi', colonne: 'palo' }), P(2, d, 3, 1, 5.4, { passo: 12 })], n: d }; } },
  // celle sui due lati di un corridoio, e in fondo il posto di guardia
  celle: { p: 2, max: 2, zone: ['frana', 'acqua'], fai: r => { const n = r.pick([7, 9]), N = []; for (let j = 1; j < n; j += 2) N.push(P(0, j, 1, 1, 3.7, { volta: 'botte' }), P(3, j, 1, 1, 3.7, { volta: 'botte' })); return { w: 4, d: n + 3, parti: [P(1, 0, 2, n, 5.2, { camp: [[8], Array(n).fill(4)] }), P(0, n, 4, 3, 5.6, { volta: 'travi' }), ...N], n }; } },
  laboratorio: { p: 1.6, max: 2, zone: ['acqua', 'ossa'], fai: () => ({ w: 6, d: 7, parti: [P(0, 0, 6, 6, 7, { colonne: 'pilone' }), P(2, 6, 2, 1, 4.6, { volta: 'botte' })] }) },
  // un giro di portici attorno a un pozzo di luce
  chiostro: { p: 1.7, max: 2, zone: ['sacro', 'frana'], fai: () => ({ w: 9, d: 9, parti: [P(2, 2, 5, 5, 17, { volta: 'pozzo', arco: 4 }), ...[0, 7].map(j => P(0, j, 9, 2, 5.6, { g: 1, camp: [[8, 4, 4, 4, 4, 4, 8], [8]] })), ...[0, 7].map(i => P(i, 2, 2, 5, 5.6, { g: 1, camp: [[8], [4, 4, 4, 4, 4]] }))] }) },
  // il pavimento è franato: resta un ponte, e sotto c'è un altro piano da cui si risale per le rampe
  voragine: { p: 1.7, max: 2, zone: ['frana'], fai: r => { const q = r.pick([6, 8]), d = q + 4, S = []; for (let k = 0; k < 4; k++) S.push({ i: 0, j: 2 + k, l: 0, y0: -1.2 * (k + 1), y1: -1.2 * k }, { i: 7, j: d - 3 - k, l: 2, y0: -1.2 * (k + 1), y1: -1.2 * k }); return { w: 8, d, parti: [P(0, 0, 8, d, 12.5, { volta: 'roccia' })], quote: [{ i: 0, j: 2, w: 3, d: q, y: -4.8 }, { i: 5, j: 2, w: 3, d: q, y: -4.8 }], scale: S }; } },
  mausoleo: { p: 2, zone: ['sacro', 'ossa'], fai: r => { const n = r.pick([6, 8]); return { w: 5, d: n + 3, parti: [P(0, 0, 5, n, 9.4, { passo: 10 }), P(0, n, 5, 3, 9.4, { passo: 20, arco: 20 })], scale: fila(0, 5, n, 2, 0, 1.2), quote: [{ i: 0, j: n + 1, w: 5, d: 2, y: 1.2 }], n }; } },
  // una grotta aperta a forza nella roccia: niente pietre squadrate
  grotta: { p: 2.4, zone: ['frana'], fai: r => { const w = r.pick([6, 7]), a = r.i(0, 1); return { w, d: 9, parti: [P(a, 0, w - 2, 3, 7.2, { volta: 'roccia', g: 1 }), P(0, 3, w, 4, 7.2, { volta: 'roccia', g: 1 }), P(1 - a, 7, w - 2, 2, 7.2, { volta: 'roccia', g: 1 })] }; } },
};
// le quattro zone: ogni piano ne mescola tre
export const ZONE = ['sacro', 'ossa', 'acqua', 'frana'];

// Le costole delle volte scendono dove le campate si incontrano: lì sotto ci deve essere un muro, una colonna o la spalla di un'arcata. Per questo alcune parti danno le campate una per una (camp)
// gira una forma di g quarti di giro. Le caselle e i lati tornano in coordinate della griglia
export const gira = (i, j, w, d, g) => g === 0 ? [i, j] : g === 1 ? [j, w - 1 - i] : g === 2 ? [w - 1 - i, d - 1 - j] : [d - 1 - j, i];
export const giraLato = (l, g) => (l - g + 4) % 4;
