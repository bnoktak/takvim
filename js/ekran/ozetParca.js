// Özet'in ay ve yıl görünümünde ortak parçalar: sayı biçimleri, kutular, para kutuları ve kalem dağılımı.
import { el } from '../ortak/dom.js';
import { TURLER } from '../ortak/turler.js';
import { sadelestir } from '../arama/ara.js';

export const SAYI = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
export const PARA = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
export const sureYaz = saat => {
  const dk = Math.round(saat * 60);
  return dk < 60 ? `${dk} dk` : `${Math.floor(dk / 60)} sa${dk % 60 ? ` ${dk % 60} dk` : ''}`;
};

const isaretli = d => (d > 0 ? `+${SAYI.format(d)}` : SAYI.format(d));
// Kilo farkı rozeti (eksi = yeşil)
export const farkEtiket = (fark, metin) => el('span', { class: `ozet-fark ${fark < 0 ? 'azaldi' : fark > 0 ? 'artti' : ''}` },
  `${isaretli(fark)} kg ${metin}`);

export const kutu = (simge, deger, ad, alt, sinif = '') => el('div', { class: `ozet-kutu ${sinif}` },
  el('span', { class: 'ozet-simge', 'aria-hidden': 'true' }, simge),
  el('span', { class: 'ozet-deger' }, deger),
  el('span', { class: 'ozet-ad' }, ad),
  alt ? el('span', { class: 'ozet-alt' }, alt) : null);

// Spor toplamları (aylikOzet ya da yıl toplamı biçiminde); parca: 'hepsi' | 'gym' | 'halisaha' | 'kilo'
const takip = o => [
  kutu('💪', o.sinav, 'Şınav'),
  kutu('🔥', o.mekik, 'Mekik'),
  kutu('🧗', o.barfiks, 'Barfiks'),
  kutu('🪢', o.ip, 'İp atlama'),
  kutu('🏃', `${SAYI.format(o.kosu)} dk`, 'Koşu / yürüyüş')];
export const sporKutulari = (o, parca = 'hepsi') => el('div', { class: 'ozet-izgara' },
  parca === 'gym' ? [kutu(TURLER.spor.simge, o.sporGunu, 'Gym günü'), kutu('⏱️', sureYaz(o.saat - o.macSaat), 'Gym süresi')]
    : parca === 'halisaha' ? [kutu(TURLER.halisaha.simge, o.mac, 'Halısaha maçı'), kutu('⏱️', sureYaz(o.macSaat), 'Halısaha süresi')]
      : parca === 'kilo' ? takip(o)
        : [kutu('⏱️', sureYaz(o.saat), 'Toplam spor', o.macSaat ? `${sureYaz(o.macSaat)} halısaha dahil` : null),
          kutu(TURLER.spor.simge, o.sporGunu, 'Gym günü'),
          kutu(TURLER.halisaha.simge, o.mac, 'Halısaha maçı'), takip(o)]);

const tahminToplam = (p, tur) => Object.values(p.notlar[tur]).reduce((s, x) => s + (x.tahmin || 0), 0);

// Gerçek toplamlar solda; tutarı girilmemiş kalem varsa sağa dayalı "Tahmini" kutuları (girilen + ortalama tahmin).
// alt: { gelir, gider } kutuların alt yazısı (varsayılan kalem sayısı)
export function paraKutulari(p, alt = {}) {
  const tg = p.gelir + tahminToplam(p, 'gelir'), tc = p.gider + tahminToplam(p, 'gider'), tn = tg - tc;
  const tahminVar = tg !== p.gelir || tc !== p.gider;
  return el('div', { class: 'ozet-izgara para-izgara' },
    kutu(TURLER.gelir.simge, PARA.format(p.gelir), 'Toplam gelir', alt.gelir ?? `${p.adet.gelir} kalem`, 'tur-gelir'),
    kutu(TURLER.gider.simge, PARA.format(p.gider), 'Toplam gider', alt.gider ?? `${p.adet.gider} kalem`, 'tur-gider'),
    kutu(p.net >= 0 ? '✅' : '⚠️', `${p.net > 0 ? '+' : ''}${PARA.format(p.net)}`, p.net >= 0 ? 'Artan' : 'Açık',
      p.gelir ? `Harcanan: gelirin %${Math.round((p.gider / p.gelir) * 100)}` : null, p.net >= 0 ? 'tur-gelir' : 'tur-gider'),
    tahminVar ? [
      kutu(TURLER.gelir.simge, `~${PARA.format(tg)}`, 'Tahmini gelir', 'girilmeyen: ortalama', 'tur-gelir ozet-tahmin tahmin-ilk'),
      kutu(TURLER.gider.simge, `~${PARA.format(tc)}`, 'Tahmini gider', 'girilmeyen: ortalama', 'tur-gider ozet-tahmin'),
      kutu(tn >= 0 ? '✅' : '⚠️', `~${PARA.format(tn)}`, tn >= 0 ? 'Tahmini artan' : 'Tahmini açık',
        tg ? `Harcanan: gelirin %${Math.round((tc / tg) * 100)}` : null, `${tn >= 0 ? 'tur-gelir' : 'tur-gider'} ozet-tahmin`),
    ] : null);
}

// Her not ayrı satır (ör. iki kredi ayrı ayrı), yanında kategorisi. Girilmiş tutarlar büyükten küçüğe;
// yalnız tahmini olanlar en altta, soluk. Kısmen girilmişte tahmin ayrıca "+~" ile yazılır.
function dagilim(p, tur) {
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
      el('span', { class: 'dagilim-tutar', title: tahmin != null ? 'Tutarı girilmemiş günler: bu yılın ortalaması' : null },
        m ? PARA.format(m) : tahmin != null ? `~${PARA.format(tahmin)}` : 'girilmedi',
        m && tahmin != null ? el('span', { class: 'soluk' }, ` +~${PARA.format(tahmin)}`) : null))));
}

export const paraDagilimlari = p => el('div', { class: 'ozet-dagilimlar' }, dagilim(p, 'gelir'), dagilim(p, 'gider'));
