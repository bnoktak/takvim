// Gym notundaki alan: program seçimi → programın hareketleri düzenlenebilir satırlar olarak gelir (o günün değerleri),
// istenirse ekstra hareketler. Program aynı kalır.
import { el } from '../ortak/dom.js';
import * as depo from '../kayit/depo.js';
import { gymOlustur } from './gym.js';
import { hareketSatiri, satirBasligi, satirlariOku } from './satir.js';

export function gymAlani(eski) {
  const liste = depo.ayarlar().gymProgramlari;
  const secili = eski?.program ?? '';
  // Silinmiş programla kaydedilmiş not: seçenek olarak yine görünsün
  const secenekler = [...liste.map(p => [p.id, p.ad]), ...(secili && !liste.some(p => p.id === secili) ? [[secili, eski.programAd]] : [])];
  const programSatirlari = el('div', { class: 'gym-satirlar gym-gunun' });
  const goster = id => {
    const h = id && id === eski?.program ? eski.hareketler : liste.find(p => p.id === id)?.hareketler ?? [];
    programSatirlari.replaceChildren(satirBasligi(), ...h.map(hareketSatiri));
  };
  const ekstra = el('div', { class: 'gym-satirlar gym-ekstra' }, satirBasligi(), (eski?.ekstra ?? []).map(hareketSatiri));
  const alan = el('div', { class: 'gym-alan' },
    el('fieldset', { class: 'secim', onchange: e => { if (e.target.name === 'gymProgram') goster(e.target.value); } }, el('legend', {}, 'Program'),
      [['', 'Yok'], ...secenekler].map(([id, ad]) => el('label', {},
        el('input', { type: 'radio', name: 'gymProgram', value: id, checked: id === secili }), ad))),
    liste.length || secili ? null : el('p', { class: 'soluk' }, 'Program eklemek için: Menü › Gym programı.'),
    programSatirlari,
    ekstra,
    el('button', { type: 'button', class: 'kucuk', onclick: () => { const s = hareketSatiri(); ekstra.append(s); s.querySelector('.h-ad').focus(); } }, '+ Ekstra hareket'));
  goster(secili);
  return alan;
}

export function gymOku(form, eski) {
  const id = form.querySelector('input[name=gymProgram]:checked')?.value || null;
  return gymOlustur(id, depo.ayarlar().gymProgramlari, eski,
    satirlariOku(form.querySelector('.gym-gunun')), satirlariOku(form.querySelector('.gym-ekstra')));
}
