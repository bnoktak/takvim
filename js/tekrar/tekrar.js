// Tekrarlanan bir notun hangi günlere düştüğünü hesaplar.
// not.tekrar = { tip: 'yok'|'gun'|'hafta'|'ay'|'yil', gunler: [1..7] (hafta için), bitis: 'YYYY-MM-DD'|null }
// tekrar.isGunu (aylıkta): gün hafta sonu ya da resmî tatile denk gelirse önceki iş gününe çekilir (ör. maaş).
// Tekrarsız notta not.son varsa (tatil) tarih–son arasındaki her gün.
import { parcala, yap, gunEkle, haftaGunu, aydakiGun } from '../ortak/tarih.js';
import { ozelGunler } from '../ozelgunler/ozelgunler.js';
import { TURLER } from '../ortak/turler.js';

export function tekrarliMi(not) {
  return !!not.tekrar && !!not.tekrar.tip && not.tekrar.tip !== 'yok';
}

// Tüm tekrarları aynı not: doğum günü, "tutar her ay değişir" seçili olmayan Gelir → Maaş / Gider → Kart,
// ya da eski "Tüm tekrarlar aynı" işaretli not. Açarken / taşırken "yalnız bu gün mü?" sorulmaz, değişiklik hepsine uygulanır.
export function hepsiAyni(not) {
  const maasKart = (not.tur === 'gelir' && not.kategori === 'maas') || (not.tur === 'gider' && not.kategori === 'kart');
  return tekrarliMi(not) && (not.sabit === true || !!TURLER[not.tur]?.yillik || (maasKart && !not.degisken));
}

// Notun [bas, son] aralığındaki günleri (sıralı, atlananlar hariç) döndürür.
export function olusumlar(not, bas, son) {
  const t = not.tekrar || { tip: 'yok' };
  const ilk = not.tarih;
  if (!tekrarliMi(not)) {
    // Tatil gibi aralıklı not: başlangıçtan bitişe her gün
    const atla = new Set(not.atlanan || []);
    const s = not.son && not.son > ilk ? not.son : ilk;
    const a = ilk > bas ? ilk : bas;
    const b = s < son ? s : son;
    return a > b ? [] : herGun(a, b).filter(g => !atla.has(g));
  }

  if (t.tip === 'ay' && t.isGunu) return isGunuAylik(not, bas, son);
  const bitis = t.bitis && t.bitis < son ? t.bitis : son;
  const baslangic = ilk > bas ? ilk : bas;
  if (baslangic > bitis) return [];

  let gunler;
  switch (t.tip) {
    case 'gun': gunler = herGun(baslangic, bitis); break;
    case 'hafta': {
      const secili = t.gunler && t.gunler.length ? t.gunler : [haftaGunu(ilk)];
      gunler = herGun(baslangic, bitis).filter(g => secili.includes(haftaGunu(g)));
      break;
    }
    case 'ay': gunler = aylik(parcala(ilk).g, baslangic, bitis); break;
    case 'yil': gunler = yillik(parcala(ilk), baslangic, bitis); break;
    default: gunler = [];
  }
  const atla = new Set(not.atlanan || []);
  return gunler.filter(g => !atla.has(g));
}

// Notu tüm tekrarlarıyla `fark` gün kaydırır (sürükle-bırak). Değişen alanları döndürür.
export function tekrariKaydir(not, fark) {
  const k = t => gunEkle(t, fark);
  const t = not.tekrar || { tip: 'yok' };
  const tekrar = { ...t };
  if (t.tip === 'hafta' && t.gunler?.length) {
    tekrar.gunler = t.gunler.map(g => ((g - 1 + fark) % 7 + 7) % 7 + 1).sort((a, b) => a - b);
  }
  if (t.bitis) tekrar.bitis = k(t.bitis);
  const miktarlar = Object.fromEntries(Object.entries(not.miktarlar || {}).map(([g, d]) => [k(g), d]));
  return { tarih: k(not.tarih), son: not.son ? k(not.son) : null, tekrar, miktarlar, atlanan: (not.atlanan || []).map(k), yapilan: (not.yapilan || []).map(k) };
}

// Resmî tatil günleri, yıl yıl önbellekte
const tatilOnbellek = new Map();
function resmiTatilMi(t) {
  const y = t.slice(0, 4);
  if (!tatilOnbellek.has(y)) {
    tatilOnbellek.set(y, new Set(ozelGunler(`${y}-01-01`, `${y}-12-31`).filter(o => o.resmi).map(o => o.tarih)));
  }
  return tatilOnbellek.get(y).has(t);
}

export function oncekiIsGunu(t) {
  while (haftaGunu(t) >= 6 || resmiTatilMi(t)) t = gunEkle(t, -1);
  return t;
}

// Aylık, hafta sonu/resmî tatil → önceki iş günü. Çekme ay başını geçebileceği için bir sonraki ay da denenir.
function isGunuAylik(not, bas, son) {
  const gun = parcala(not.tarih).g;
  const sinir = not.tekrar.bitis || '9999-12-31';
  const atla = new Set(not.atlanan || []);
  const out = [];
  let { y, a } = parcala(bas > not.tarih ? bas : not.tarih);
  const s = parcala(gunEkle(son, 15));
  while (y < s.y || (y === s.y && a <= s.a)) {
    const asil = yap(y, a, Math.min(gun, aydakiGun(y, a)));
    if (asil >= not.tarih && asil <= sinir) {
      const t = oncekiIsGunu(asil);
      if (t >= bas && t <= son && !atla.has(t)) out.push(t);
    }
    if (++a > 12) { a = 1; y++; }
  }
  return out;
}

function herGun(bas, son) {
  const out = [];
  for (let t = bas; t <= son; t = gunEkle(t, 1)) out.push(t);
  return out;
}

// Ayda o gün yoksa (ör. 31) ayın son günü.
function aylik(gun, bas, son) {
  const out = [];
  let { y, a } = parcala(bas);
  const s = parcala(son);
  while (y < s.y || (y === s.y && a <= s.a)) {
    const t = yap(y, a, Math.min(gun, aydakiGun(y, a)));
    if (t >= bas && t <= son) out.push(t);
    if (++a > 12) { a = 1; y++; }
  }
  return out;
}

// 29 Şubat, artık olmayan yılda 28 Şubat.
function yillik({ a, g }, bas, son) {
  const out = [];
  for (let y = parcala(bas).y; y <= parcala(son).y; y++) {
    const t = yap(y, a, Math.min(g, aydakiGun(y, a)));
    if (t >= bas && t <= son) out.push(t);
  }
  return out;
}
