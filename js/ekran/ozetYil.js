// Özet › Yıl: yılın spor (ay ay tablo, kilo), Gym hareketleri ve gelir/gider (12 ay grafik + tablo, kalem dağılımı) özeti.
import { el } from '../ortak/dom.js';
import { kisaOkunur, AYLAR } from '../ortak/tarih.js';
import { yillikSpor, yillikPara } from '../ozet/yilHesap.js';
import { kiloGrafik } from './kiloGrafik.js';
import { gymYilBolumu } from './ozetGym.js';
import { listeSekmesi } from './ozetListe.js';
import { paraGrafik } from './paraGrafik.js';
import { SAYI, PARA, sureYaz, farkEtiket, sporKutulari, paraKutulari, paraDagilimlari } from './ozetParca.js';

const tablo = (basliklar, satirlar) => el('div', { class: 'ozet-tablo-kap' },
  el('table', { class: 'ozet-tablo' },
    el('thead', {}, el('tr', {}, basliklar.map(b => el('th', {}, b)))),
    el('tbody', {}, satirlar.map(s => el('tr', {}, s.map(h => el('td', {}, h)))))));

const SPOR_BASLIK = { hepsi: '🏋️ Spor', gym: '🏋️ Gym', halisaha: '⚽ Halısaha', kilo: '📏 Kilo/Takip' };

// sekme: ozetListe.SEKMELER anahtarı
export function yilOzeti(notlar, y, bugunT, sekme = 'hepsi') {
  const liste = listeSekmesi(sekme, `${y}-01-01`, `${y}-12-31`, true);
  if (liste) return liste;
  if (sekme === 'para') return paraBolumu(notlar, y, sonrakiAy(bugunT));
  const buYil = Number(bugunT.slice(0, 4));
  const parca = SPOR_BASLIK[sekme] ? sekme : 'hepsi'; // 'spor' = hepsi
  const spor = y > buYil ? el('section', {}, el('h4', { class: 'ozet-bolum' }, SPOR_BASLIK[parca]), el('p', { class: 'bos' }, 'Bu yıl henüz gelmedi.'))
    : sporBolumu(notlar, y, bugunT, y === buYil, parca);
  const gym = y > buYil ? null : gymYilBolumu(notlar, y, bugunT);
  if (sekme === 'gym' || sekme === 'spor') return [spor, gym];
  if (sekme === 'halisaha' || sekme === 'kilo') return spor;
  return [spor, gym, paraBolumu(notlar, y, sonrakiAy(bugunT))];
}

// Bugünden sonra yalnız bir sonraki ay gösterilir (tahminle); daha ilerisi yok
const sonrakiAy = t => { const y = Number(t.slice(0, 4)), a = Number(t.slice(5, 7)); return a === 12 ? `${y + 1}-01` : `${y}-${String(a + 1).padStart(2, '0')}`; };

const OLCUM_SUTUN = [['sinav', 'Şınav'], ['mekik', 'Mekik'], ['barfiks', 'Barfiks'], ['ip', 'İp'], ['kosu', 'Koşu dk']];

function sporBolumu(notlar, y, bugunT, buYil, parca = 'hepsi') {
  const s = yillikSpor(notlar, y, bugunT);
  const t = s.toplam, k = s.kilo;
  const baslik = el('h4', { class: 'ozet-bolum' }, SPOR_BASLIK[parca], buYil ? el('span', { class: 'soluk' }, ' (bugüne kadar)') : null);
  const sonAy = buYil ? Number(bugunT.slice(5, 7)) : 12;
  const olcumler = OLCUM_SUTUN.filter(([a]) => t[a]);
  const bos = v => (v ? v : '–');
  const kiloSon = o => (o.kilo ? SAYI.format(o.kilo.son.kilo) : '–');
  // Tablo sütunları: [başlık, ay → hücre]; sekmeye göre
  const sure = v => (v ? sureYaz(v) : '–');
  const SUTUN = {
    gym: [['Gym günü', o => bos(o.sporGunu)], ['Gym süresi', o => sure(o.saat - o.macSaat)]],
    halisaha: [['Maç', o => bos(o.mac)], ['Süre', o => sure(o.macSaat)]],
    olcum: olcumler.map(([a, ad]) => [ad, o => bos(o[a] ? SAYI.format(o[a]) : 0)]),
  };
  const sutunlar = parca === 'gym' ? SUTUN.gym : parca === 'halisaha' ? SUTUN.halisaha
    : parca === 'kilo' ? [...SUTUN.olcum, ['Kilo (son)', kiloSon]]
      : [['Gym günü', o => bos(o.sporGunu)], ['Halısaha', o => bos(o.mac)], ['Toplam', o => sure(o.saat)], ...SUTUN.olcum, ['Kilo (son)', kiloSon]];
  const kiloPaneli = parca === 'hepsi' || parca === 'kilo';
  return el('section', {}, baslik,
    sporKutulari(t, parca),
    t.saat || t.mac || t.sporGunu || olcumler.length || k ? tablo(
      ['Ay', ...sutunlar.map(([ad]) => ad)],
      s.aylar.slice(0, sonAy).map((o, i) => [AYLAR[i], ...sutunlar.map(([, f]) => f(o))]),
    ) : el('p', { class: 'bos' }, 'Bu yıl Gym, Halısaha ya da Takip notu yok.'),
    !kiloPaneli ? null : el('div', { class: 'ozet-kilo' },
      el('h4', {}, '⚖️ Kilo'),
      k ? [
        el('p', {}, `İlk tartı: ${SAYI.format(k.ilk.kilo)} kg (${kisaOkunur(k.ilk.tarih)}) · Son tartı: ${SAYI.format(k.son.kilo)} kg (${kisaOkunur(k.son.tarih)})`),
        k.ilk.tarih !== k.son.tarih ? el('p', {}, farkEtiket(k.fark, 'bu yıl içinde')) : null,
      ] : el('p', { class: 'soluk' }, 'Bu yıl tartı girilmedi.'),
      kiloGrafik(s.seri, `${y}-01-01`, buYil ? bugunT : `${y}-12-31`, 'kg', 'Bu yıl kayıt yok.')));
}

function paraBolumu(notlar, y, sonAy) {
  const baslik = el('h4', { class: 'ozet-bolum' }, '₺ Gelir/Gider');
  if (`${y}-01` > sonAy) return el('section', {}, baslik, el('p', { class: 'bos' }, 'Bu yıl henüz gelmedi.'));
  const p = yillikPara(notlar, y, sonAy);
  if (!p.adet.gelir && !p.adet.gider && !p.eksik) {
    return el('section', {}, baslik, el('p', { class: 'bos' }, 'Bu yıl gelir ya da gider notu yok.'));
  }
  const n = Math.max(1, p.aySayisi);
  const tah = v => (v ? el('span', { class: 'soluk' }, ` +~${PARA.format(v)}`) : null);
  return el('section', {}, baslik,
    paraKutulari(p, { gelir: `ayda ort. ${PARA.format(p.gelir / n)}`, gider: `ayda ort. ${PARA.format(p.gider / n)}` }),
    el('div', { class: 'ozet-kilo' }, el('h4', {}, '📊 Ay ay'), paraGrafik(p.aylar)),
    tablo(['Ay', 'Gelir', 'Gider', 'Artan'], p.aylar.filter(a => !a.gelecek).map((a, i) => {
      const hic = !a.gelir && !a.gider && !a.tahminGelir && !a.tahminGider;
      return [AYLAR[i],
        hic ? '–' : [PARA.format(a.gelir), tah(a.tahminGelir)],
        hic ? '–' : [PARA.format(a.gider), tah(a.tahminGider)],
        hic ? '–' : el('span', { class: a.net >= 0 ? 'artan' : 'acik' }, `${a.net > 0 ? '+' : ''}${PARA.format(a.net)}`)];
    })),
    el('h5', { class: 'ozet-ara' }, 'Kalemler (yıl toplamı)'),
    paraDagilimlari(p));
}
