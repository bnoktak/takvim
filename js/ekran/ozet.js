// Özet görünümü: üstte Ay | Yıl seçimi ve Yazdır / PDF; ay özeti burada, yıl özeti ozetYil.js'de
// (hesap: js/ozet/hesap.js, yilHesap.js; ortak parçalar: ozetParca.js).
import { el } from '../ortak/dom.js';
import { bugun, kisaOkunur, AYLAR, aydakiGun, gunEkle } from '../ortak/tarih.js';
import { aylikOzet, aylikPara, kiloSerisi } from '../ozet/hesap.js';
import { kiloGrafik } from './kiloGrafik.js';
import { gymBolumu } from './ozetGym.js';
import { yilOzeti } from './ozetYil.js';
import { SAYI, farkEtiket, sporKutulari, paraKutulari, paraDagilimlari } from './ozetParca.js';
import * as depo from '../kayit/depo.js';
import * as durum from '../ortak/durum.js';

function ozetUst(baslik) {
  const yil = !!durum.al().ozetYil;
  const sec = (deger, ad) => el('button', { type: 'button', class: yil === deger ? 'etkin' : null, onclick: () => durum.degistir({ ozetYil: deger }) }, ad);
  return el('div', { class: 'ozet-ust' },
    el('h3', {}, baslik),
    el('div', { class: 'gorunum-sec', role: 'group', 'aria-label': 'Özet dönemi' }, sec(false, 'Ay'), sec(true, 'Yıl')),
    el('button', { type: 'button', class: 'kucuk ozet-yazdir', title: 'Yazdırma penceresinde "PDF olarak kaydet" seçilebilir', onclick: () => window.print() }, '🖨️ Yazdır / PDF'));
}

export function ozetGorunum(y, a) {
  const bugunT = bugun();
  const notlar = depo.notlar();
  if (durum.al().ozetYil) return el('div', { class: 'ozet' }, ozetUst(`${y} yılı özeti`), yilOzeti(notlar, y, bugunT));
  const ay = `${y}-${String(a).padStart(2, '0')}`;
  return el('div', { class: 'ozet' },
    ozetUst(`${AYLAR[a - 1]} ${y} özeti`),
    sporBolumu(notlar, ay, bugunT),
    ay > bugunT.slice(0, 7) ? null : gymBolumu(notlar, ay, bugunT),
    paraBolumu(notlar, ay));
}

// Görünen ayın sonuna (bugünü geçmeden) kadarki son 12 ayın kilo grafiği
function kiloBolumu(notlar, ay, bugunT) {
  const [y, a] = ay.split('-').map(Number);
  const ayson = `${ay}-${String(aydakiGun(y, a)).padStart(2, '0')}`;
  const son = ayson < bugunT ? ayson : bugunT;
  const bas = gunEkle(son, -365);
  return [el('h5', { class: 'ozet-ara' }, 'Son 12 ay'), kiloGrafik(kiloSerisi(notlar, bas, son, bugunT), bas, son)];
}

function sporBolumu(notlar, ay, bugunT) {
  const baslik = el('h4', { class: 'ozet-bolum' }, '🏋️ Spor', ay === bugunT.slice(0, 7) ? el('span', { class: 'soluk' }, ' (bugüne kadar)') : null);
  if (ay > bugunT.slice(0, 7)) return el('section', {}, baslik, el('p', { class: 'bos' }, 'Bu ay henüz gelmedi.'));
  const o = aylikOzet(notlar, ay, bugunT);
  const k = o.kilo;
  if (!o.saat && !o.mac && !o.sporGunu && !k && !o.sinav && !o.mekik && !o.barfiks && !o.ip && !o.kosu) {
    return el('section', {}, baslik, el('p', { class: 'bos' }, 'Bu ay Gym, Halısaha ya da Takip notu yok.'),
      el('div', { class: 'ozet-kilo' }, el('h4', {}, '⚖️ Kilo'), kiloBolumu(notlar, ay, bugunT)));
  }
  return el('section', {}, baslik,
    sporKutulari(o),
    el('div', { class: 'ozet-kilo' },
      el('h4', {}, '⚖️ Kilo'),
      k ? [
        el('p', {}, `İlk tartı: ${SAYI.format(k.ilk.kilo)} kg (${kisaOkunur(k.ilk.tarih)}) · Son tartı: ${SAYI.format(k.son.kilo)} kg (${kisaOkunur(k.son.tarih)})`),
        el('p', {},
          k.ilk.tarih !== k.son.tarih ? farkEtiket(k.ayIci, 'bu ay içinde') : null, ' ',
          k.onceki ? farkEtiket(k.oncekiFark, `geçen aya göre (${SAYI.format(k.onceki.kilo)} kg)`) : el('span', { class: 'soluk' }, 'Geçen ay tartı yok.')),
      ] : el('p', { class: 'soluk' }, 'Bu ay tartı girilmedi. Takip notuna kilonu yazabilirsin.'),
      kiloBolumu(notlar, ay, bugunT)));
}

function paraBolumu(notlar, ay) {
  const p = aylikPara(notlar, ay);
  const baslik = el('h4', { class: 'ozet-bolum' }, '🪙 Gelir/Gider');
  if (!p.adet.gelir && !p.adet.gider && !p.eksik) {
    return el('section', {}, baslik, el('p', { class: 'bos' }, 'Bu ay gelir ya da gider notu yok.'));
  }
  return el('section', {}, baslik, paraKutulari(p), paraDagilimlari(p));
}
