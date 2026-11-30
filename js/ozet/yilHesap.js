// Yıl özeti hesabı: ay ay aylikOzet / aylikPara toplanır (hesap.js kuralları aynen geçerli).
import { aylikOzet, aylikPara, kiloSerisi } from './hesap.js';

const aylar = y => Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`);
const yuvarla = s => Math.round(s * 100) / 100;
const SPOR_ALANLARI = ['saat', 'sporGunu', 'mac', 'macSaat', 'sinav', 'mekik', 'barfiks', 'ip', 'kosu'];

// Spor: { aylar: [aylikOzet ×12], toplam: {saat, sporGunu, ...}, kilo: { ilk, son, fark } | null }
export function yillikSpor(notlar, y, bugunT) {
  const liste = aylar(y).map(ay => ({ ay, ...aylikOzet(notlar, ay, bugunT) }));
  const toplam = Object.fromEntries(SPOR_ALANLARI.map(k => [k, yuvarla(liste.reduce((s, o) => s + o[k], 0))]));
  const seri = kiloSerisi(notlar, `${y}-01-01`, `${y}-12-31`, bugunT);
  const kilo = seri.length ? { ilk: seri[0], son: seri.at(-1), fark: yuvarla(seri.at(-1).kilo - seri[0].kilo) } : null;
  return { aylar: liste, toplam, kilo, seri };
}

// Para: aylikPara ile aynı biçim (yıl toplamı) + aylar: [{ ay, gelir, gider, net, tahminGelir, tahminGider }]
// ve aySayisi (tutarı girilmiş en az bir kalemi olan ay sayısı; aylık ortalama için).
// sonAy ('YYYY-MM'): bundan sonraki aylar sayılmaz (gelecek: true, hepsi 0) — gelecek aylar gösterilmez.
export function yillikPara(notlar, y, sonAy = '9999-12') {
  const p = { gelir: 0, gider: 0, net: 0, notlar: { gelir: {}, gider: {} }, adet: { gelir: 0, gider: 0 }, eksik: 0, aylar: [], aySayisi: 0 };
  for (const ay of aylar(y)) {
    if (ay > sonAy) { p.aylar.push({ ay, gelir: 0, gider: 0, net: 0, tahminGelir: 0, tahminGider: 0, gelecek: true }); continue; }
    const a = aylikPara(notlar, ay);
    const tahmin = tur => yuvarla(Object.values(a.notlar[tur]).reduce((s, x) => s + (x.tahmin || 0), 0));
    p.aylar.push({ ay, gelir: a.gelir, gider: a.gider, net: a.net, tahminGelir: tahmin('gelir'), tahminGider: tahmin('gider') });
    if (a.adet.gelir || a.adet.gider) p.aySayisi++;
    p.gelir += a.gelir; p.gider += a.gider; p.eksik += a.eksik;
    for (const tur of ['gelir', 'gider']) {
      p.adet[tur] += a.adet[tur];
      for (const [id, x] of Object.entries(a.notlar[tur])) {
        const t = (p.notlar[tur][id] ??= { baslik: x.baslik, kategori: x.kategori, tutar: 0, eksik: 0, tahmin: null });
        t.tutar = yuvarla(t.tutar + x.tutar);
        t.eksik += x.eksik;
        if (x.tahmin != null) t.tahmin = yuvarla((t.tahmin || 0) + x.tahmin);
      }
    }
  }
  p.gelir = yuvarla(p.gelir);
  p.gider = yuvarla(p.gider);
  p.net = yuvarla(p.gelir - p.gider);
  return p;
}
