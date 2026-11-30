// Tür filtresi: üst çubuktaki kutucuklar. Tiki kaldırılan türler takvimde ve listelerde gizlenir
// (Özet, arama ve Google aktarma etkilenmez). Seçim bu cihazda (localStorage) hatırlanır, veriye yazılmaz.
import { el } from '../ortak/dom.js';

const ANAHTAR = 'takvim-filtre';
export const GRUPLAR = [
  ['yapilacak', '📝', 'Yapılacak', ['yapilacak']],
  ['dogum', '🎂', 'Doğum günü', ['dogum']],
  ['para', '🪙', 'Gelir/Gider', ['gelir', 'gider']],
  ['spor', '🏋️', 'Spor', ['spor', 'takip', 'halisaha']],
  ['tatil', '🏖️', 'Tatil', ['tatil']],
  ['diger', '📌', 'Diğer', ['diger']],
  ['hazir', '📅', 'Hazır günler', []],
];
const TURDEN = Object.fromEntries(GRUPLAR.flatMap(([g, , , turler]) => turler.map(t => [t, g])));

let gizli = new Set();
try { gizli = new Set(JSON.parse(localStorage.getItem(ANAHTAR) || '[]')); } catch { /* bozuksa hepsi açık */ }
const dinleyiciler = new Set();
export const abone = f => dinleyiciler.add(f);

// Etkinlik görünsün mü
export const gorunsun = e => !gizli.has(e.hazir ? 'hazir' : TURDEN[e.tur] ?? 'diger');

function degistir(grup, acik) {
  if (acik) gizli.delete(grup); else gizli.add(grup);
  localStorage.setItem(ANAHTAR, JSON.stringify([...gizli]));
  dinleyiciler.forEach(f => f());
}

export function kutucuklar() {
  return el('div', { class: 'filtre', role: 'group', 'aria-label': 'Gösterilen türler' },
    GRUPLAR.map(([g, simge, ad]) => el('label', { class: 'filtre-kutu', title: ad },
      el('input', { type: 'checkbox', checked: !gizli.has(g), onchange: e => degistir(g, e.target.checked) }),
      el('span', { 'aria-hidden': 'true' }, simge), el('span', { class: 'filtre-ad' }, ad))));
}
