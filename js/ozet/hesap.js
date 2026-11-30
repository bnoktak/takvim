// Ay sonu özeti hesabı.
// Spor: gym + halısaha saatleri, maçlar, Takip notlarındaki ölçüm toplamları, maçlar, ölçüm toplamları, kilo değişimi; yalnız bugüne kadarki günler sayılır.
// Para: ayın tamamındaki gelir/gider (ileri tarihli olanlar dahil), kategoriye göre.
// Tahmin: ay / yıl sonunda gelir − gider; tutarı girilmemiş günde son girilen tutar kullanılır.
import { aydakiGun, parcala, yap } from '../ortak/tarih.js';
import { olusumlar } from '../tekrar/tekrar.js';
import { TURLER } from '../ortak/turler.js';
import { sonTutar } from '../ortak/para.js';

const ayAraligi = ay => {
  const { y, a } = parcala(`${ay}-01`);
  return [yap(y, a, 1), yap(y, a, aydakiGun(y, a))];
};
const oncekiAy = ay => {
  const { y, a } = parcala(`${ay}-01`);
  return a === 1 ? `${y - 1}-12` : `${y}-${String(a - 1).padStart(2, '0')}`;
};

// [bas, son] arasındaki tartılar (bugünden sonrası yok), tarihe göre sıralı: [{ tarih, kilo }]
export function kiloSerisi(notlar, bas, son, bugunT) {
  const out = [];
  for (const n of notlar) {
    if (n.tur !== 'takip' || n.olcum?.kilo == null) continue;
    for (const t of olusumlar(n, bas, son < bugunT ? son : bugunT)) out.push({ tarih: t, kilo: n.olcum.kilo });
  }
  return out.sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
}
const OLCUM_TOPLAM = ['sinav', 'mekik', 'barfiks', 'ip', 'kosu'];
const tartilar = (notlar, ay, bugunT) => kiloSerisi(notlar, ...ayAraligi(ay), bugunT);

// ay: 'YYYY-MM'
export function aylikOzet(notlar, ay, bugunT) {
  const [bas, sonGun] = ayAraligi(ay);
  const son = sonGun < bugunT ? sonGun : bugunT;
  const o = { saat: 0, sporGunu: 0, mac: 0, macSaat: 0, sinav: 0, mekik: 0, barfiks: 0, ip: 0, kosu: 0, kilo: null };
  for (const n of notlar) {
    if (n.tur !== 'spor' && n.tur !== 'halisaha' && n.tur !== 'takip') continue;
    for (const _ of olusumlar(n, bas, son)) {
      if (n.tur === 'takip') { for (const k of OLCUM_TOPLAM) o[k] += n.olcum?.[k] || 0; continue; }
      const sure = n.tur === 'halisaha' ? TURLER.halisaha.sabitSure : n.sure || 0;
      o.saat += sure;
      if (n.tur === 'halisaha') { o.mac++; o.macSaat += sure; continue; }
      o.sporGunu++;
    }
  }
  o.saat = yuvarla(o.saat);
  o.macSaat = yuvarla(o.macSaat);

  const bu = tartilar(notlar, ay, bugunT);
  if (bu.length) {
    const onceki = tartilar(notlar, oncekiAy(ay), bugunT).at(-1) ?? null;
    const ilk = bu[0], sonT = bu.at(-1);
    o.kilo = {
      ilk, son: sonT, ayIci: yuvarla(sonT.kilo - ilk.kilo),
      onceki, oncekiFark: onceki ? yuvarla(sonT.kilo - onceki.kilo) : null,
    };
  }
  return o;
}

// Gelir/gider: tutarı girilmemiş (her ay değişen) günler toplamlara girmez, sayılır.
export function aylikPara(notlar, ay) {
  const [bas, son] = ayAraligi(ay);
  // notlar: not başına toplam { gelir: { id: { baslik, kategori, tutar, eksik (girilmemiş gün), tahmin } }, gider: {...} }
  const p = { gelir: 0, gider: 0, net: 0, kategori: { gelir: {}, gider: {} }, notlar: { gelir: {}, gider: {} }, adet: { gelir: 0, gider: 0 }, eksik: 0 };
  for (const n of notlar) {
    if (n.tur !== 'gelir' && n.tur !== 'gider') continue;
    for (const t of olusumlar(n, bas, son)) {
      const m = n.degisken ? n.miktarlar?.[t] ?? null : n.miktar;
      const k = n.kategori || 'diger';
      const nt = (p.notlar[n.tur][n.id] ??= { baslik: n.baslik, kategori: k, tutar: 0, eksik: 0, tahmin: null });
      if (m == null) {
        p.eksik++;
        nt.eksik++;
        const tm = n.degisken ? sonTutar(n, t) : null;
        if (tm != null) nt.tahmin = yuvarla((nt.tahmin || 0) + tm);
        continue;
      }
      p[n.tur] += m;
      p.adet[n.tur]++;
      p.kategori[n.tur][k] = yuvarla((p.kategori[n.tur][k] || 0) + m);
      nt.tutar = yuvarla(nt.tutar + m);
    }
  }
  p.gelir = yuvarla(p.gelir);
  p.gider = yuvarla(p.gider);
  p.net = yuvarla(p.gelir - p.gider);
  return p;
}

// [bas, son] arasında gelir − gider tahmini. tahminli: son tutarla doldurulan, eksik: hiç tutarı olmayan kalem sayısı.
export function paraTahmini(notlar, bas, son) {
  const p = { gelir: 0, gider: 0, net: 0, tahminli: 0, eksik: 0 };
  for (const n of notlar) {
    if (n.tur !== 'gelir' && n.tur !== 'gider') continue;
    for (const t of olusumlar(n, bas, son)) {
      let m = n.degisken ? n.miktarlar?.[t] ?? null : n.miktar;
      if (m == null && n.degisken) {
        m = sonTutar(n, t);
        if (m != null) p.tahminli++;
      }
      if (m == null) { p.eksik++; continue; }
      p[n.tur] += m;
    }
  }
  p.gelir = yuvarla(p.gelir);
  p.gider = yuvarla(p.gider);
  p.net = yuvarla(p.gelir - p.gider);
  return p;
}

const yuvarla = s => Math.round(s * 100) / 100;
