// Icone delle abilità, a tratto: si leggono anche piccole. Riquadro 32 x 32
const P = {
  lama: 'M8 24 L23 6 L25 8 L11 26 Z M6 21 L12 27', giro: 'M16 5 A11 11 0 1 1 6 11 M16 5 L11 3 M16 5 L12 9 M12 20 L21 12', carica: 'M4 22 L22 12 L27 6 L25 14 Z M4 12 H11 M3 17 H9', terra: 'M16 3 V17 M12 6 H20 M4 24 L10 20 L14 25 L18 19 L22 25 L28 21 M8 29 H24', sentenza: 'M16 3 L20 16 L16 22 L12 16 Z M16 22 V29 M7 27 H25', fiato: 'M16 27 C6 20 5 13 9 9 C12 6 15 8 16 11 C17 8 20 6 23 9 C27 13 26 20 16 27 Z M16 14 V21 M12.5 17.5 H19.5',
};
export const icona = k => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${P[k]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
