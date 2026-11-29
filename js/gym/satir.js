// Hareket satırı (tutamaç, bölge, ad, set/tekrar/kg ya da dk, ağırlık/süre düğmesi, sil), satırları okuma, sürükleyerek sıralama.
// Program penceresi ve Gym formu kullanır.
import { el } from '../ortak/dom.js';
import { kardiyoMu } from './gym.js';

const kutu = (sinif, etiket, deger, ek = {}) => el('input', { class: sinif, 'aria-label': etiket, placeholder: etiket, autocomplete: 'off', value: deger ?? '', ...ek });
const sayiKutu = (ad, etiket, deger, adim = 1) => kutu(`h-${ad}`, etiket, deger, { type: 'number', min: 0, step: String(adim), inputmode: 'decimal' });

// Sütun adları; satır yokken gizli
export const satirBasligi = () => el('div', { class: 'gym-satir-baslik', 'aria-hidden': 'true' },
  ['', 'Bölge', 'Hareket', 'Set', 'Tekrar', 'kg'].map(a => el('span', {}, a)));

// İnce kırmızı çöp kutusu çizimi
const COP = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h11M6 4V2.6h4V4M4 4l.7 9.4h6.6L12 4M6.6 6.6v4.6M9.4 6.6v4.6"/></svg>';
export function silDugmesi(etiket, f) {
  const d = el('button', { type: 'button', class: 'sil-dugme', 'aria-label': etiket, title: etiket, onclick: f });
  d.innerHTML = COP;
  return d;
}

export function hareketSatiri(h = {}) {
  const tipDugme = el('button', { type: 'button', class: 'tip-dugme', onclick: () => tipYap(!satir.classList.contains('sureli')) });
  const bolge = kutu('h-bolge', 'Bölge', h.bolge, { type: 'text', maxlength: 30 });
  const satir = el('div', { class: 'gym-satir' },
    el('span', { class: 'tutamac', title: 'Sürükleyerek taşı', 'aria-hidden': 'true', onpointerdown: e => surukle(e, satir) }, '⠿'),
    bolge,
    kutu('h-ad', 'Hareket', h.ad, { type: 'text', maxlength: 80 }),
    sayiKutu('set', 'Set', h.set), sayiKutu('tekrar', 'Tekrar', h.tekrar), sayiKutu('kg', 'kg', h.kg, 0.5),
    sayiKutu('dk', 'Süre (dk)', h.dk),
    tipDugme,
    silDugmesi('Hareketi sil', () => satir.remove()));
  const tipYap = sureli => {
    satir.classList.toggle('sureli', sureli);
    tipDugme.textContent = sureli ? '⏱️' : '🏋️';
    tipDugme.title = sureli ? 'Süreli (dk) — ağırlığa çevir' : 'Ağırlık (set/tekrar/kg) — süreye çevir';
  };
  // Bölgeye "Kardiyo" yazılınca kendiliğinden süreli olur
  bolge.addEventListener('change', () => { if (kardiyoMu(bolge.value)) tipYap(true); });
  tipYap(h.sure === true || (h.sure == null && h.set == null && h.tekrar == null && h.kg == null && kardiyoMu(h.bolge)));
  return satir;
}

// Tutamaçtan tutup istenen yere: satır imleci izler, üzerinden geçtiği satırlar kayarak yer açar (fare ve dokunmatik).
// Dinleyici belgede: satır DOM'da yer değiştirince tutma kaybolmasın diye.
function surukle(e, satir) {
  e.preventDefault();
  const kap = satir.parentElement;
  satir.classList.add('tasiniyor');
  let sonY = e.clientY;
  const kaydir = (oge, dy) => { // yer değiştiren satır eski yerinden yumuşakça gelir
    oge.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
  };
  const hareket = ev => {
    sonY = ev.clientY;
    const digerleri = [...kap.querySelectorAll(':scope > .gym-satir')].filter(k => k !== satir);
    const once = new Map(digerleri.map(k => [k, k.getBoundingClientRect().top]));
    const sonraki = digerleri.find(k => { const r = k.getBoundingClientRect(); return sonY < r.top + r.height / 2; });
    const simdikiSonraki = satir.nextElementSibling?.classList.contains('gym-satir') ? satir.nextElementSibling : null;
    if (sonraki === simdikiSonraki) return;
    if (sonraki) sonraki.before(satir); else (digerleri.at(-1) ?? satir).after(satir);
    for (const k of digerleri) { const dy = once.get(k) - k.getBoundingClientRect().top; if (dy) kaydir(k, dy); }
  };
  const birak = () => {
    satir.classList.remove('tasiniyor');
    document.removeEventListener('pointermove', hareket);
    document.removeEventListener('pointerup', birak);
    document.removeEventListener('pointercancel', birak);
  };
  document.addEventListener('pointermove', hareket);
  document.addEventListener('pointerup', birak);
  document.addEventListener('pointercancel', birak);
}

const oku = (k, s) => { const d = k.querySelector(s).value; return d === '' || !isFinite(Number(d)) || Number(d) < 0 ? null : Number(d); };

export function satirlariOku(kap) {
  return [...kap.querySelectorAll('.gym-satir')].map(s => {
    const t = { bolge: s.querySelector('.h-bolge').value.trim() || null, ad: s.querySelector('.h-ad').value.trim() };
    return s.classList.contains('sureli') ? { ...t, sure: true, dk: oku(s, '.h-dk') }
      : { ...t, set: oku(s, '.h-set'), tekrar: oku(s, '.h-tekrar'), kg: oku(s, '.h-kg') };
  }).filter(h => h.ad);
}
