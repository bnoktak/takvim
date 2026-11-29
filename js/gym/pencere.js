// Menü › Gym programı: programlar (ör. Üst gün, Alt gün) ve hareketleri. Kaydet'e basınca ayarlara yazılır (eşlenir).
import { el } from '../ortak/dom.js';
import * as depo from '../kayit/depo.js';
import { hareketSatiri, satirBasligi, satirlariOku, silDugmesi } from './satir.js';
import { benzerAdlar } from './gym.js';

const yeniId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function programKutusu(p) {
  const satirlar = el('div', { class: 'gym-satirlar' }, satirBasligi(), p.hareketler.map(hareketSatiri));
  const kutu = el('section', { class: 'gym-program', 'data-id': p.id },
    el('div', { class: 'gym-program-ust' },
      el('label', {}, 'Program adı', el('input', { type: 'text', class: 'p-ad', maxlength: 60, value: p.ad, autocomplete: 'off' })),
      silDugmesi('Programı sil', () => kutu.remove())),
    satirlar,
    el('button', { type: 'button', class: 'kucuk', onclick: () => { const s = hareketSatiri(); satirlar.append(s); s.querySelector('.h-ad').focus(); } }, '+ Hareket'));
  return kutu;
}

export function ac() {
  const d = document.getElementById('sor');
  const liste = el('div', { class: 'gym-programlar' }, depo.ayarlar().gymProgramlari.map(programKutusu));
  const hata = el('p', { class: 'esleme-hata' });
  let uyarilan = '';
  const kaydet = () => {
    const programlar = [...liste.querySelectorAll('.gym-program')].map(k => ({
      id: k.dataset.id, ad: k.querySelector('.p-ad').value.trim(), hareketler: satirlariOku(k),
    }));
    if (programlar.some(p => !p.ad)) { hata.textContent = 'Her programa bir ad yaz.'; return; }
    // Göğüs / Gögüs gibi: bir kez uyarır; aynen yeniden Kaydet'e basılırsa kaydeder
    const hepsi = programlar.flatMap(p => p.hareketler);
    const benzer = [...benzerAdlar(hepsi.map(h => h.bolge)), ...benzerAdlar(hepsi.map(h => h.ad))];
    const imza = JSON.stringify(benzer);
    if (benzer.length && imza !== uyarilan) {
      uyarilan = imza;
      hata.textContent = `Benzer yazılmış adlar: ${benzer.map(g => g.join(' / ')).join(', ')}. Aynıysa düzelt; farklıysa yeniden Kaydet'e bas.`;
      return;
    }
    depo.ayarGuncelle({ gymProgramlari: programlar });
    d.close();
  };
  d.replaceChildren(el('div', { class: 'esleme gym-pencere' },
    el('p', { class: 'sor-baslik' }, 'Gym programı'),
    liste,
    hata,
    el('div', { class: 'dugmeler yan' },
      el('button', { type: 'button', onclick: () => {
        const k = programKutusu({ id: yeniId(), ad: '', hareketler: [{}] });
        liste.append(k); k.querySelector('.p-ad').focus();
      } }, '+ Program'),
      el('span', { class: 'bosluk' }),
      el('button', { type: 'button', onclick: () => d.close() }, 'Vazgeç'),
      el('button', { type: 'button', class: 'ana', onclick: kaydet }, 'Kaydet'))));
  d.showModal();
}
