// Hareket satırı (ad, set, tekrar, kg, sil) ve bir kaptaki satırları okuma. Program penceresi ve Gym formu kullanır.
import { el } from '../ortak/dom.js';

const sayiKutu = (ad, etiket, deger, adim = 1) => el('input', {
  type: 'number', class: `h-${ad}`, min: 0, step: String(adim), inputmode: 'decimal', placeholder: etiket, 'aria-label': etiket, value: deger ?? '',
});

// Sütun adları (kutular dolunca örnek yazı kaybolduğu için); satır yokken gizli
export const satirBasligi = () => el('div', { class: 'gym-satir-baslik', 'aria-hidden': 'true' },
  el('span', {}, 'Hareket'), el('span', {}, 'Set'), el('span', {}, 'Tekrar'), el('span', {}, 'kg'));

export function hareketSatiri(h = {}) {
  const satir = el('div', { class: 'gym-satir' },
    el('input', { type: 'text', class: 'h-ad', maxlength: 80, placeholder: 'Hareket', 'aria-label': 'Hareket', autocomplete: 'off', value: h.ad ?? '' }),
    sayiKutu('set', 'Set', h.set), sayiKutu('tekrar', 'Tekrar', h.tekrar), sayiKutu('kg', 'kg', h.kg, 0.5),
    el('button', { type: 'button', class: 'kucuk tehlike', 'aria-label': 'Hareketi sil', onclick: () => satir.remove() }, '×'));
  return satir;
}

const oku = (k, s) => { const d = k.querySelector(s).value; return d === '' || !isFinite(Number(d)) || Number(d) < 0 ? null : Number(d); };

export function satirlariOku(kap) {
  return [...kap.querySelectorAll('.gym-satir')]
    .map(s => ({ ad: s.querySelector('.h-ad').value.trim(), set: oku(s, '.h-set'), tekrar: oku(s, '.h-tekrar'), kg: oku(s, '.h-kg') }))
    .filter(h => h.ad);
}
