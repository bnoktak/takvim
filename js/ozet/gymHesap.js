// Özet: Gym hareketlerinin hareket adına göre takibi (yalnız bugüne kadarki Gym notları).
// Ağırlıklı harekette ölçü en yüksek kg, süreli (kardiyo) harekette toplam dk.
import { olusumlar } from '../tekrar/tekrar.js';
import { hareketAnahtari } from '../gym/gym.js';

// [bas, son] arasında (bugünden sonrası yok) her Gym gününün hareketleri: [{ tarih, h }]
function yapilanlar(notlar, bas, son, bugunT) {
  const out = [];
  const bitis = son < bugunT ? son : bugunT;
  for (const n of notlar) {
    if (n.tur !== 'spor' || !n.gym) continue;
    for (const t of olusumlar(n, bas, bitis)) for (const h of [...n.gym.hareketler, ...n.gym.ekstra]) out.push({ tarih: t, h });
  }
  return out.sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
}

const deger = h => (h.sure ? h.dk : h.kg);

// Ayın hareketleri: [{ anahtar, ad, bolge, sure, gun, son, enCok, toplamDk, oncekiEnCok, fark }], bölge ve ada göre sıralı
export function hareketOzeti(notlar, bas, son, oncekiBas, oncekiSon, bugunT) {
  const m = new Map();
  for (const { tarih, h } of yapilanlar(notlar, bas, son, bugunT)) {
    const k = hareketAnahtari(h.ad);
    const o = m.get(k) ?? { anahtar: k, ad: h.ad, bolge: null, sure: false, gunler: new Set(), son: null, enCok: null, toplamDk: 0 };
    o.ad = h.ad; // en son yazılış
    o.bolge = h.bolge ?? o.bolge;
    o.sure = !!h.sure;
    o.gunler.add(tarih);
    o.son = { ...h, tarih };
    if (deger(h) != null) o.enCok = Math.max(o.enCok ?? 0, deger(h));
    if (h.sure) o.toplamDk += h.dk || 0;
    m.set(k, o);
  }
  const onceki = new Map();
  for (const { h } of yapilanlar(notlar, oncekiBas, oncekiSon, bugunT)) {
    const k = hareketAnahtari(h.ad);
    if (deger(h) != null) onceki.set(k, Math.max(onceki.get(k) ?? 0, deger(h)));
  }
  return [...m.values()].map(({ gunler, ...o }) => {
    const ok = onceki.get(o.anahtar) ?? null;
    return { ...o, gun: gunler.size, oncekiEnCok: ok, fark: ok != null && o.enCok != null ? Math.round((o.enCok - ok) * 100) / 100 : null };
  }).sort((a, b) => (a.bolge ?? '￿').localeCompare(b.bolge ?? '￿', 'tr') || a.ad.localeCompare(b.ad, 'tr'));
}

// Bir hareketin gün gün değeri (grafik için): [{ tarih, kilo }] — günde birden çok varsa en yüksek
export function hareketSerisi(notlar, anahtar, bas, son, bugunT) {
  const gun = new Map();
  for (const { tarih, h } of yapilanlar(notlar, bas, son, bugunT)) {
    if (hareketAnahtari(h.ad) !== anahtar || deger(h) == null) continue;
    gun.set(tarih, Math.max(gun.get(tarih) ?? 0, deger(h)));
  }
  return [...gun].map(([tarih, kilo]) => ({ tarih, kilo }));
}
