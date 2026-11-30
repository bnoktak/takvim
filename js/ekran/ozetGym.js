// Özet › Gym hareketleri: görünen ayda (ya da yılda) yapılan hareketler bölgeye göre; tıklayınca grafik
// (ayda son 12 ay, yılda o yıl). Fark: önceki aya / önceki yıla göre en yüksek kg.
import { el } from '../ortak/dom.js';
import { aydakiGun, gunEkle } from '../ortak/tarih.js';
import { hareketOzeti, hareketSerisi } from '../ozet/gymHesap.js';
import { kiloGrafik } from './kiloGrafik.js';

const SAYI = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
const ayAraligi = (y, a) => [`${y}-${String(a).padStart(2, '0')}-01`, `${y}-${String(a).padStart(2, '0')}-${String(aydakiGun(y, a)).padStart(2, '0')}`];

function sonYaz(o) {
  const h = o.son;
  return [h.set != null && h.tekrar != null ? `${h.set}×${h.tekrar}` : null, h.kg != null ? `${SAYI.format(h.kg)} kg` : null].filter(Boolean).join(' · ');
}

export function gymBolumu(notlar, ay, bugunT) {
  const [y, a] = ay.split('-').map(Number);
  const [bas, son] = ayAraligi(y, a);
  const [ob, os] = a === 1 ? ayAraligi(y - 1, 12) : ayAraligi(y, a - 1);
  const grafikSon = son < bugunT ? son : bugunT;
  return bolum(notlar, bugunT, bas, son, ob, os, gunEkle(grafikSon, -365), grafikSon, 'Bu ay');
}

export function gymYilBolumu(notlar, y, bugunT) {
  const son = `${y}-12-31`;
  return bolum(notlar, bugunT, `${y}-01-01`, son, `${y - 1}-01-01`, `${y - 1}-12-31`, `${y}-01-01`, son < bugunT ? son : bugunT, 'Bu yıl');
}

function bolum(notlar, bugunT, bas, son, ob, os, grafikBas, grafikSon, donem) {
  const liste = hareketOzeti(notlar, bas, son, ob, os, bugunT);
  const baslik = el('h4', { class: 'ozet-bolum' }, '🏋️ Gym hareketleri');
  if (!liste.length) return el('section', {}, baslik, el('p', { class: 'bos' }, `${donem} programlı ya da hareketli Gym notu yok.`));

  const gruplar = new Map();
  for (const o of liste) { const b = o.bolge ?? 'Bölgesiz'; if (!gruplar.has(b)) gruplar.set(b, []); gruplar.get(b).push(o); }
  return el('section', {}, baslik,
    [...gruplar].map(([bolge, hareketler]) => el('div', { class: 'gym-ozet-grup' },
      el('h5', { class: 'ozet-ara' }, bolge),
      hareketler.map(o => {
        const grafik = el('div', { class: 'gym-ozet-grafik', hidden: true });
        const birim = 'kg';
        const satir = el('button', {
          type: 'button', class: 'gym-ozet-satir', 'aria-expanded': 'false',
          onclick: () => {
            const ac = grafik.hidden;
            if (ac && !grafik.firstChild) grafik.append(kiloGrafik(hareketSerisi(notlar, o.anahtar, grafikBas, grafikSon, bugunT), grafikBas, grafikSon, birim));
            grafik.hidden = !ac;
            satir.setAttribute('aria-expanded', String(ac));
          },
        },
        el('span', { class: 'gym-ozet-ad' }, o.ad, el('span', { class: 'soluk' }, ` · ${o.gun} gün`)),
        el('span', { class: 'soluk' }, sonYaz(o)),
        el('span', {}, o.enCok != null ? `en çok ${SAYI.format(o.enCok)} kg` : ''),
        o.fark ? el('span', { class: o.fark > 0 ? 'gym-artti' : 'gym-azaldi' }, `${o.fark > 0 ? '↑' : '↓'} ${SAYI.format(Math.abs(o.fark))} ${birim}`) : el('span'));
        return [satir, grafik];
      }))));
}
