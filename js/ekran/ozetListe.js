// Özet › İş / Doğum günü / Tatil / Diğer / Hazır günler / Halısaha: dönemdeki kayıtlar tarih sırasıyla alt alta
// (yılda ay başlıklarıyla). Satır ortak kalem.js ile çizilir; tıklayınca not açılır.
import { el } from '../ortak/dom.js';
import { AYLAR } from '../ortak/tarih.js';
import { etkinlikler } from '../ortak/etkinlikler.js';
import { kalem } from '../ortak/kalem.js';
import { formAc } from './form.js';
import { TURLER } from '../ortak/turler.js';

// Özet sekmeleri: [anahtar, ad, simge]
export const SEKMELER = [['hepsi', 'Hepsi', ''], ['is', TURLER.is.ad, TURLER.is.simge], ['dogum', TURLER.dogum.ad, TURLER.dogum.simge],
  ['para', 'Gelir/Gider', '₺'], ['gym', 'Gym', TURLER.spor.simge], ['halisaha', TURLER.halisaha.ad, TURLER.halisaha.simge],
  ['kilo', 'Kilo/Takip', TURLER.takip.simge], ['tatil', TURLER.tatil.ad, TURLER.tatil.simge], ['diger', TURLER.diger.ad, TURLER.diger.simge],
  ['hazir', 'Hazır günler', TURLER.hazir.simge]];
const LISTE = { is: ['is'], dogum: ['dogum'], tatil: ['tatil'], diger: ['diger'], hazir: ['hazir'] };

// Liste sekmesiyse bölümü döndürür, değilse null
export function listeSekmesi(sekme, bas, son, yilMi) {
  if (!LISTE[sekme]) return null;
  const [, ad, simge] = SEKMELER.find(([k]) => k === sekme);
  return listeBolumu(`${simge} ${ad}`, LISTE[sekme], bas, son, yilMi);
}

// turler: tür anahtarları ('hazir' = hazır günler); bas/son: 'YYYY-MM-DD'
export function listeBolumu(baslik, turler, bas, son, yilMi) {
  const gorulen = new Set();
  const liste = etkinlikler(bas, son).filter(e => {
    if (!turler.includes(e.hazir ? 'hazir' : e.tur)) return false;
    if (e.tur !== 'tatil') return true;
    if (gorulen.has(e.notId)) return false; // tatil her gün değil, bir kez
    gorulen.add(e.notId);
    return true;
  });
  const isler = turler.includes('is') ? liste.filter(e => e.tur === 'is') : [];
  const ozet = isler.length ? `${isler.length} iş · ${isler.filter(e => e.yapildi).length} yapıldı` : `${liste.length} kayıt`;
  const ust = el('h4', { class: 'ozet-bolum' }, baslik, el('span', { class: 'soluk' }, ` · ${ozet}`));
  if (!liste.length) return el('section', {}, ust, el('p', { class: 'bos' }, yilMi ? 'Bu yıl kayıt yok.' : 'Bu ay kayıt yok.'));
  const satirlar = l => el('ul', { class: 'kalemler ozet-liste' }, l.map(e => kalem(e, formAc, { tarihGoster: true })));
  if (!yilMi) return el('section', {}, ust, satirlar(liste));
  const aylar = new Map();
  for (const e of liste) { const a = Number(e.tarih.slice(5, 7)); if (!aylar.has(a)) aylar.set(a, []); aylar.get(a).push(e); }
  return el('section', {}, ust, [...aylar].map(([a, l]) => [el('h5', { class: 'ozet-ara' }, `${AYLAR[a - 1]} · ${l.length}`), satirlar(l)]));
}
