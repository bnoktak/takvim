// Hareket satırı (tutamaç, bölge, ad, set, tekrar, kg, sil), satırları okuma ve sürükleyerek sıralama.
// Program penceresi ve Gym formu kullanır.
import { el } from '../ortak/dom.js';

const kutu = (sinif, etiket, deger, ek = {}) => el('input', { class: sinif, 'aria-label': etiket, placeholder: etiket, autocomplete: 'off', value: deger ?? '', ...ek });
const sayiKutu = (ad, etiket, deger, adim = 1) => kutu(`h-${ad}`, etiket, deger, { type: 'number', min: 0, step: String(adim), inputmode: 'decimal' });

// Sütun adları; satır yokken gizli
export const satirBasligi = () => el('div', { class: 'gym-satir-baslik', 'aria-hidden': 'true' },
  ['', 'Bölge', 'Hareket', 'Set', 'Tekrar', 'kg'].map(a => el('span', {}, a)));

export const silDugmesi = (etiket, f) => el('button', { type: 'button', class: 'simge-dugme', 'aria-label': etiket, title: etiket, onclick: f }, '🗑️');

export function hareketSatiri(h = {}) {
  const satir = el('div', { class: 'gym-satir' },
    el('span', { class: 'tutamac', title: 'Sürükleyerek taşı', 'aria-hidden': 'true', onpointerdown: e => surukle(e, satir) }, '⠿'),
    kutu('h-bolge', 'Bölge', h.bolge, { type: 'text', maxlength: 30 }),
    kutu('h-ad', 'Hareket', h.ad, { type: 'text', maxlength: 80 }),
    sayiKutu('set', 'Set', h.set), sayiKutu('tekrar', 'Tekrar', h.tekrar), sayiKutu('kg', 'kg', h.kg, 0.5),
    silDugmesi('Hareketi sil', () => satir.remove()));
  return satir;
}

// Tutamaçtan tutup yukarı/aşağı: üzerinden geçilen satırla yer değiştirir (fare ve dokunmatik)
function surukle(e, satir) {
  e.preventDefault();
  const tutamac = e.currentTarget;
  tutamac.setPointerCapture(e.pointerId);
  satir.classList.add('tasiniyor');
  const hareket = ev => {
    const kardesler = [...satir.parentElement.querySelectorAll(':scope > .gym-satir')];
    const hedef = kardesler.find(k => {
      const r = k.getBoundingClientRect();
      return k !== satir && ev.clientY > r.top && ev.clientY < r.bottom;
    });
    if (!hedef) return;
    if (kardesler.indexOf(hedef) > kardesler.indexOf(satir)) hedef.after(satir);
    else hedef.before(satir);
  };
  const birak = () => {
    satir.classList.remove('tasiniyor');
    tutamac.removeEventListener('pointermove', hareket);
  };
  tutamac.addEventListener('pointermove', hareket);
  tutamac.addEventListener('pointerup', birak, { once: true });
  tutamac.addEventListener('pointercancel', birak, { once: true });
}

const oku = (k, s) => { const d = k.querySelector(s).value; return d === '' || !isFinite(Number(d)) || Number(d) < 0 ? null : Number(d); };

export function satirlariOku(kap) {
  return [...kap.querySelectorAll('.gym-satir')]
    .map(s => ({ bolge: s.querySelector('.h-bolge').value.trim() || null, ad: s.querySelector('.h-ad').value.trim(),
      set: oku(s, '.h-set'), tekrar: oku(s, '.h-tekrar'), kg: oku(s, '.h-kg') }))
    .filter(h => h.ad);
}
