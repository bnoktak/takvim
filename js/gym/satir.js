// Hareket satırı (bölge, ad, set, tekrar, kg, sil) ve bir kaptaki satırları okuma. Program penceresi ve Gym formu kullanır.
import { el } from '../ortak/dom.js';

export const BOLGELER = ['Göğüs', 'Sırt', 'Omuz', 'Biceps', 'Triceps', 'Bacak', 'Karın', 'Kardiyo'];
const ONERI = 'gym-bolgeler';

// Bölge önerileri (sayfada bir kez)
function oneriler() {
  if (!document.getElementById(ONERI)) document.body.append(el('datalist', { id: ONERI }, BOLGELER.map(b => el('option', { value: b }))));
  return ONERI;
}

const kutu = (sinif, etiket, deger, ek = {}) => el('input', { class: sinif, 'aria-label': etiket, placeholder: etiket, autocomplete: 'off', value: deger ?? '', ...ek });
const sayiKutu = (ad, etiket, deger, adim = 1) => kutu(`h-${ad}`, etiket, deger, { type: 'number', min: 0, step: String(adim), inputmode: 'decimal' });

// Sütun adları; satır yokken gizli
export const satirBasligi = () => el('div', { class: 'gym-satir-baslik', 'aria-hidden': 'true' },
  ['Bölge', 'Hareket', 'Set', 'Tekrar', 'kg'].map(a => el('span', {}, a)));

export const silDugmesi = (etiket, f) => el('button', { type: 'button', class: 'simge-dugme', 'aria-label': etiket, title: etiket, onclick: f }, '🗑️');

export function hareketSatiri(h = {}) {
  const satir = el('div', { class: 'gym-satir' },
    kutu('h-bolge', 'Bölge', h.bolge, { type: 'text', maxlength: 30, list: oneriler() }),
    kutu('h-ad', 'Hareket', h.ad, { type: 'text', maxlength: 80 }),
    sayiKutu('set', 'Set', h.set), sayiKutu('tekrar', 'Tekrar', h.tekrar), sayiKutu('kg', 'kg', h.kg, 0.5),
    silDugmesi('Hareketi sil', () => satir.remove()));
  return satir;
}

const oku = (k, s) => { const d = k.querySelector(s).value; return d === '' || !isFinite(Number(d)) || Number(d) < 0 ? null : Number(d); };

export function satirlariOku(kap) {
  return [...kap.querySelectorAll('.gym-satir')]
    .map(s => ({ bolge: s.querySelector('.h-bolge').value.trim() || null, ad: s.querySelector('.h-ad').value.trim(),
      set: oku(s, '.h-set'), tekrar: oku(s, '.h-tekrar'), kg: oku(s, '.h-kg') }))
    .filter(h => h.ad);
}
