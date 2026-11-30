// Özet görünümü: görünen ayın spor ve para özeti (hesap: js/ozet/hesap.js).
import { el } from '../ortak/dom.js';
import { bugun, kisaOkunur, AYLAR, aydakiGun, gunEkle } from '../ortak/tarih.js';
import { TURLER } from '../ortak/turler.js';
import { aylikOzet, aylikPara, kiloSerisi } from '../ozet/hesap.js';
import { kiloGrafik } from './kiloGrafik.js';
import { gymBolumu } from './ozetGym.js';
import { sadelestir } from '../arama/ara.js';
import * as depo from '../kayit/depo.js';

const SAYI = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
const PARA = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
const isaretli = d => (d > 0 ? `+${SAYI.format(d)}` : SAYI.format(d));
const sureYaz = saat => {
  const dk = Math.round(saat * 60);
  return dk < 60 ? `${dk} dk` : `${Math.floor(dk / 60)} sa${dk % 60 ? ` ${dk % 60} dk` : ''}`;
};

const kutu = (simge, deger, ad, alt, sinif = '') => el('div', { class: `ozet-kutu ${sinif}` },
  el('span', { class: 'ozet-simge', 'aria-hidden': 'true' }, simge),
  el('span', { class: 'ozet-deger' }, deger),
  el('span', { class: 'ozet-ad' }, ad),
  alt ? el('span', { class: 'ozet-alt' }, alt) : null);

const farkEtiket = (fark, metin) => el('span', { class: `ozet-fark ${fark < 0 ? 'azaldi' : fark > 0 ? 'artti' : ''}` },
  `${isaretli(fark)} kg ${metin}`);

export function ozetGorunum(y, a) {
  const ay = `${y}-${String(a).padStart(2, '0')}`;
  const bugunT = bugun();
  const notlar = depo.notlar();
  return el('div', { class: 'ozet' },
    el('h3', {}, `${AYLAR[a - 1]} ${y} özeti`),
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
    el('div', { class: 'ozet-izgara' },
      kutu('⏱️', sureYaz(o.saat), 'Toplam spor', o.macSaat ? `${sureYaz(o.macSaat)} halısaha dahil` : null),
      kutu('🏋️', o.sporGunu, 'Gym günü'),
      kutu('⚽', o.mac, 'Halısaha maçı'),
      kutu('💪', o.sinav, 'Şınav'),
      kutu('🔥', o.mekik, 'Mekik'),
      kutu('🧗', o.barfiks, 'Barfiks'),
      kutu('🪢', o.ip, 'İp atlama'),
      kutu('🏃', `${SAYI.format(o.kosu)} dk`, 'Koşu / yürüyüş')),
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
  // Her not ayrı satır (ör. iki kredi ayrı ayrı); yanında kategorisi
  const dagilim = tur => {
    // girilmiş tutarlar büyükten küçüğe; yalnız tahmini olanlar en altta, soluk
    const kalemler = Object.values(p.notlar[tur]).sort((x, y) => (!x.tutar - !y.tutar) || (y.tutar || y.tahmin || 0) - (x.tutar || x.tahmin || 0));
    if (!kalemler.length) return null;
    const enBuyuk = Math.max(p[tur], ...kalemler.map(x => x.tahmin || 0), 1);
    return el('div', { class: `ozet-dagilim tur-${tur}` },
      el('h5', {}, TURLER[tur].ad),
      kalemler.map(({ baslik, kategori: k, tutar: m, tahmin }) => el('div', { class: `dagilim-satir${m ? '' : ' dagilim-tahmin'}` },
        el('span', { class: 'dagilim-ad', title: baslik }, baslik,
          sadelestir(baslik) === sadelestir(TURLER[tur].kategoriler[k] || k) ? null
            : el('span', { class: 'soluk' }, ` · ${TURLER[tur].kategoriler[k] || k}`)),
        el('span', { class: 'dagilim-cubuk' }, el('span', { style: `width:${Math.round(((m || tahmin || 0) / enBuyuk) * 100)}%` })),
        el('span', { class: 'dagilim-tutar', title: m ? null : 'Tutar girilmedi; önceki ayların ortalaması' },
          m ? PARA.format(m) : tahmin != null ? `~${PARA.format(tahmin)}` : 'girilmedi'))));
  };
  // Tahmini toplam: girilenler + girilmeyenlerin ortalama tahmini (yalnız tahmin varsa)
  const ek = tur => Object.values(p.notlar[tur]).reduce((s, x) => s + (x.tahmin || 0), 0);
  const tg = p.gelir + ek('gelir'), tc = p.gider + ek('gider'), tn = tg - tc;
  const tahminVar = tg !== p.gelir || tc !== p.gider;
  return el('section', {}, baslik,
    el('div', { class: 'ozet-izgara para-izgara' },
      kutu(TURLER.gelir.simge, PARA.format(p.gelir), 'Toplam gelir', `${p.adet.gelir} kalem`, 'tur-gelir'),
      kutu(TURLER.gider.simge, PARA.format(p.gider), 'Toplam gider', `${p.adet.gider} kalem`, 'tur-gider'),
      kutu(p.net >= 0 ? '✅' : '⚠️', `${p.net > 0 ? '+' : ''}${PARA.format(p.net)}`, p.net >= 0 ? 'Artan' : 'Açık',
        p.gelir ? `Harcanan: gelirin %${Math.round((p.gider / p.gelir) * 100)}` : null, p.net >= 0 ? 'tur-gelir' : 'tur-gider'),
      tahminVar ? [
        kutu(TURLER.gelir.simge, `~${PARA.format(tg)}`, 'Tahmini gelir', 'girilmeyen: ortalama', 'tur-gelir ozet-tahmin tahmin-ilk'),
        kutu(TURLER.gider.simge, `~${PARA.format(tc)}`, 'Tahmini gider', 'girilmeyen: ortalama', 'tur-gider ozet-tahmin'),
        kutu(tn >= 0 ? '✅' : '⚠️', `~${PARA.format(tn)}`, tn >= 0 ? 'Tahmini artan' : 'Tahmini açık',
          tg ? `Harcanan: gelirin %${Math.round((tc / tg) * 100)}` : null, `${tn >= 0 ? 'tur-gelir' : 'tur-gider'} ozet-tahmin`),
      ] : null),
    el('div', { class: 'ozet-dagilimlar' }, dagilim('gelir'), dagilim('gider')));
}
