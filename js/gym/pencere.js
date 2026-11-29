// Menü › Gym programı: programlar (ör. Üst gün, Alt gün) ve hareketleri. Kaydet'e basınca ayarlara yazılır (eşlenir).
import { el } from '../ortak/dom.js';
import * as depo from '../kayit/depo.js';
import { hareketSatiri, satirBasligi, satirlariOku } from './satir.js';

const yeniId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function programKutusu(p) {
  const satirlar = el('div', { class: 'gym-satirlar' }, satirBasligi(), p.hareketler.map(hareketSatiri));
  const kutu = el('section', { class: 'gym-program', 'data-id': p.id },
    el('div', { class: 'gym-program-ust' },
      el('input', { type: 'text', class: 'p-ad', maxlength: 60, placeholder: 'Program adı (ör. Üst gün)', 'aria-label': 'Program adı', value: p.ad, autocomplete: 'off' }),
      el('button', { type: 'button', class: 'kucuk tehlike', onclick: () => kutu.remove() }, 'Programı sil')),
    satirlar,
    el('button', { type: 'button', class: 'kucuk', onclick: () => { const s = hareketSatiri(); satirlar.append(s); s.querySelector('.h-ad').focus(); } }, '+ Hareket'));
  return kutu;
}

export function ac() {
  const d = document.getElementById('sor');
  const liste = el('div', { class: 'gym-programlar' }, depo.ayarlar().gymProgramlari.map(programKutusu));
  const hata = el('p', { class: 'esleme-hata' });
  const kaydet = () => {
    const programlar = [...liste.querySelectorAll('.gym-program')].map(k => ({
      id: k.dataset.id, ad: k.querySelector('.p-ad').value.trim(), hareketler: satirlariOku(k),
    }));
    if (programlar.some(p => !p.ad)) { hata.textContent = 'Her programa bir ad yaz.'; return; }
    depo.ayarGuncelle({ gymProgramlari: programlar });
    d.close();
  };
  d.replaceChildren(el('div', { class: 'esleme gym-pencere' },
    el('p', { class: 'sor-baslik' }, 'Gym programı'),
    el('p', { class: 'soluk' }, 'Gym notunda programı seçince hareketleri o güne kaydedilir. Programı sonradan değiştirmek geçmiş günleri bozmaz.'),
    liste,
    el('button', { type: 'button', class: 'kucuk', onclick: () => {
      const k = programKutusu({ id: yeniId(), ad: '', hareketler: [{}] });
      liste.append(k); k.querySelector('.p-ad').focus();
    } }, '+ Program'),
    hata,
    el('div', { class: 'dugmeler yan' },
      el('span', { class: 'bosluk' }),
      el('button', { type: 'button', onclick: () => d.close() }, 'Vazgeç'),
      el('button', { type: 'button', class: 'ana', onclick: kaydet }, 'Kaydet'))));
  d.showModal();
}
