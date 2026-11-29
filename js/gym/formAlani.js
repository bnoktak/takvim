// Gym notundaki alan: program seçimi (seçilenin hareketleri altında görünür) + istenirse ekstra hareketler.
import { el } from '../ortak/dom.js';
import * as depo from '../kayit/depo.js';
import { gymOlustur, hareketYaz } from './gym.js';
import { hareketSatiri, satirBasligi, satirlariOku } from './satir.js';

export function gymAlani(eski) {
  const liste = depo.ayarlar().gymProgramlari;
  const secili = eski?.program ?? '';
  // Silinmiş programla kaydedilmiş not: seçenek olarak yine görünsün
  const secenekler = [...liste.map(p => [p.id, p.ad]), ...(secili && !liste.some(p => p.id === secili) ? [[secili, eski.programAd]] : [])];
  const hareketler = el('ol', { class: 'gym-hareketler' });
  const goster = id => {
    const h = id && id === eski?.program ? eski.hareketler : liste.find(p => p.id === id)?.hareketler ?? [];
    hareketler.replaceChildren(...h.map(x => el('li', {}, hareketYaz(x))));
  };
  const ekstra = el('div', { class: 'gym-satirlar' }, satirBasligi(), (eski?.ekstra ?? []).map(hareketSatiri));
  const alan = el('div', { class: 'gym-alan' },
    el('fieldset', { class: 'secim', onchange: e => goster(e.target.value) }, el('legend', {}, 'Program'),
      [['', 'Yok'], ...secenekler].map(([id, ad]) => el('label', {},
        el('input', { type: 'radio', name: 'gymProgram', value: id, checked: id === secili }), ad))),
    liste.length || secili ? null : el('p', { class: 'soluk' }, 'Program eklemek için: Menü › Gym programı.'),
    hareketler,
    ekstra,
    el('button', { type: 'button', class: 'kucuk', onclick: () => { const s = hareketSatiri(); ekstra.append(s); s.querySelector('.h-ad').focus(); } }, '+ Ekstra hareket'));
  goster(secili);
  return alan;
}

export function gymOku(form, eski) {
  const alan = form.querySelector('.gym-alan');
  const id = form.querySelector('input[name=gymProgram]:checked')?.value || null;
  return gymOlustur(id, depo.ayarlar().gymProgramlari, eski, satirlariOku(alan.querySelector('.gym-satirlar')));
}
