// Not ve hazır gün arama (ekrandan bağımsız, test edilebilir).
// Büyük/küçük harf ve Türkçe harf farkı gözetmez: "dogum" → "Doğum günü". Tür ve kategori adıyla da bulur ("doğum günü" → tüm doğum günleri).
import { olusumlar } from '../tekrar/tekrar.js';
import { gunEkle } from '../ortak/tarih.js';
import { TURLER } from '../ortak/turler.js';

const ILERI_GUN = 400; // sonraki tarih bu kadar gün içinde aranır (yıllık notlar dahil)
const EN_COK = 60;
const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
export const sadelestir = s => String(s ?? '').toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, h => HARF[h]);

// notlar: kayıttaki notlar; hazirlar: [{ id, ad, tarih }] (gizlenenler çıkarılmış, sıralı)
// Sonuç: [{ notId?, ozelId?, baslik, tur, tarih, gecmis }] — önce yaklaşanlar (yakından uzağa), sonra geçmiş (yeniden eskiye)
export function ara(notlar, hazirlar, sorgu, bugunT) {
  const q = sadelestir(sorgu).trim();
  if (q.length < 2) return [];
  const ileri = [], gecmis = [];
  for (const n of notlar) {
    const tur = TURLER[n.tur];
    if (!sadelestir(`${n.baslik} ${n.aciklama || ''} ${tur?.ad ?? ''} ${tur?.kategoriler?.[n.kategori] ?? ''}`).includes(q)) continue;
    const sonraki = olusumlar(n, bugunT, gunEkle(bugunT, ILERI_GUN))[0];
    if (sonraki) { ileri.push({ notId: n.id, baslik: n.baslik, tur: n.tur, tarih: sonraki, gecmis: false }); continue; }
    const onceki = n.tarih < bugunT ? olusumlar(n, n.tarih, gunEkle(bugunT, -1)).at(-1) : null;
    if (onceki) gecmis.push({ notId: n.id, baslik: n.baslik, tur: n.tur, tarih: onceki, gecmis: true });
  }
  const goruldu = new Set();
  for (const h of hazirlar) {
    if (goruldu.has(h.id) || !sadelestir(h.ad).includes(q)) continue;
    goruldu.add(h.id); // bayram gibi birkaç günlükse ilk günü
    ileri.push({ ozelId: h.id, baslik: h.ad, tur: 'hazir', tarih: h.tarih, gecmis: false });
  }
  ileri.sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
  gecmis.sort((a, b) => (a.tarih > b.tarih ? -1 : a.tarih < b.tarih ? 1 : 0));
  return [...ileri, ...gecmis].slice(0, EN_COK);
}
