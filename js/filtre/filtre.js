// Tür filtresi: üst çubuktaki kutucuklar. Tiki kaldırılan türler takvimde ve listelerde gizlenir;
// Özet'te o türün bölümü gösterilmez (arama ve Google aktarma etkilenmez). Seçim bu cihazda (localStorage) hatırlanır, veriye yazılmaz.
import { el } from '../ortak/dom.js';

const ANAHTAR = 'takvim-filtre';
export const GRUPLAR = [
  ['is', '🏢', 'İş', ['is']],
  ['dogum', '🎂', 'Doğum günü', ['dogum']],
  ['para', '₺', 'Gelir/Gider', ['gelir', 'gider']],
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

// Grup açık mı (Özet bölümleri için)
export const grupAcik = g => !gizli.has(g);

// Etkinlik görünsün mü
export const gorunsun = e => !gizli.has(e.hazir ? 'hazir' : TURDEN[e.tur] ?? 'diger');

function kaydet() {
  localStorage.setItem(ANAHTAR, JSON.stringify([...gizli]));
  dinleyiciler.forEach(f => f());
}

// "Hepsi": hepsi açıkken tıklanınca hepsi kapanır, değilse hepsi açılır
export function kutucuklar() {
  const kutular = new Map();
  const guncelle = () => {
    for (const [g, i] of kutular) i.checked = g === '*' ? gizli.size === 0 : !gizli.has(g);
  };
  const kutu = (g, simge, ad, onchange) => {
    const i = el('input', { type: 'checkbox', onchange: e => { onchange(e.target.checked); guncelle(); kaydet(); } });
    kutular.set(g, i);
    return el('label', { class: `filtre-kutu${g === '*' ? ' filtre-hepsi' : ''}`, title: ad }, i,
      simge ? el('span', { 'aria-hidden': 'true' }, simge) : null, el('span', { class: g === '*' ? null : 'filtre-ad' }, ad));
  };
  const alan = el('div', { class: 'filtre', role: 'group', 'aria-label': 'Gösterilen türler' },
    kutu('*', null, 'Hepsi', acik => { gizli = acik ? new Set() : new Set(GRUPLAR.map(([g]) => g)); }),
    GRUPLAR.map(([g, simge, ad]) => kutu(g, simge, ad, acik => { if (acik) gizli.delete(g); else gizli.add(g); })));
  guncelle();
  return alan;
}
