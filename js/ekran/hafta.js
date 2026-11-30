// Hafta görünümü: seçili günün haftası (Pazartesi–Pazar), her gün bir sütun, notlar tam satır (kalem).
// Notu tıklayınca açılır (o günün notları arasında tekerle gezilir); sürükle-bırak ve sağ tık → yeni not.
import { el } from '../ortak/dom.js';
import * as durum from '../ortak/durum.js';
import { etkinlikler, gunlereGore } from '../ortak/etkinlikler.js';
import { gorunsun } from '../filtre/filtre.js';
import { kalem } from '../ortak/kalem.js';
import { birakilir } from '../ortak/tasi.js';
import { gunEkle, haftaGunu, bugun, parcala, okunur, AYLAR, GUNLER_KISA } from '../ortak/tarih.js';
import { formAc } from './form.js';

export const haftaBasi = t => gunEkle(t, -(haftaGunu(t) - 1));

const kisa = t => { const { g, a } = parcala(t); return `${g} ${AYLAR[a - 1].slice(0, 3)}`; };
export function haftaBasligi(t) {
  const b = haftaBasi(t), s = gunEkle(b, 6);
  return `${kisa(b)} – ${kisa(s)} ${parcala(s).y}`;
}

export function haftaIzgara(secili) {
  const bas = haftaBasi(secili);
  const gunler = gunlereGore(etkinlikler(bas, gunEkle(bas, 6)).filter(gorunsun));
  const b = bugun();
  const yeni = (t, ev) => formAc({ tarih: t, kaynak: ev.currentTarget.getBoundingClientRect() });

  return el('div', { class: 'hafta' }, Array.from({ length: 7 }, (_, i) => {
    const t = gunEkle(bas, i);
    const liste = gunler.get(t) || [];
    const notlar = liste.filter(e => !e.hazir).map(e => e.notId);
    const ac = o => formAc({ ...o, liste: notlar });
    const sinif = ['hafta-gun', t === b && 'bugun', t === secili && 'secili', i >= 5 && 'haftasonu', liste.some(e => e.resmi) && 'tatil', liste.some(e => e.yarim) && 'yarim-tatil']
      .filter(Boolean).join(' ');
    return el('section', {
      class: sinif, 'data-tarih': t, 'aria-label': `${okunur(t)}, ${liste.length} not`,
      oncontextmenu: e => { e.preventDefault(); yeni(t, e); },
      ...birakilir(t),
    },
      el('button', { type: 'button', class: 'hafta-baslik', onclick: () => durum.degistir({ secili: t, ay: t.slice(0, 7) }) },
        el('span', { class: 'hafta-gunadi' }, GUNLER_KISA[i]),
        el('span', { class: 'hafta-sayi' }, parcala(t).g),
        t === b ? el('span', { class: 'bugun-etiket' }, 'Bugün') : null),
      liste.length ? el('ul', { class: 'kalemler' }, liste.map((e, j) => kalem(e, ac, { sira: j }))) : null,
      el('button', { type: 'button', class: 'hafta-ekle', 'aria-label': `${okunur(t)} için not ekle`, onclick: ev => yeni(t, ev) }, '+ Not'));
  }));
}
