// Hazır özel günler: resmî tatiller, bayramlar, arifeler, kandiller, anma günleri.
import { yap, parcala, gunEkle, haftaGunu } from '../ortak/tarih.js';
import { hicri, destekli } from './hicri.js';

// Diyanet takvimiyle karşılaştırılıp doğrulanan son yıl; sonrası "tahmini" gösterilir.
const DOGRULANAN_SON_YIL = 2027;

const SABIT = [
  { id: 'yilbasi', ad: 'Yılbaşı', ay: 1, gun: 1, resmi: true },
  { id: 'sevgililer', ad: 'Sevgililer Günü', ay: 2, gun: 14 },
  { id: 'kadinlar', ad: 'Dünya Kadınlar Günü', ay: 3, gun: 8 },
  { id: 'canakkale', ad: 'Çanakkale Zaferi ve Şehitleri Anma Günü', ay: 3, gun: 18 },
  { id: 'cocuk', ad: 'Ulusal Egemenlik ve Çocuk Bayramı', ay: 4, gun: 23, resmi: true },
  { id: 'emek', ad: 'Emek ve Dayanışma Günü', ay: 5, gun: 1, resmi: true },
  { id: 'genclik', ad: "Atatürk'ü Anma, Gençlik ve Spor Bayramı", ay: 5, gun: 19, resmi: true },
  { id: 'demokrasi', ad: 'Demokrasi ve Millî Birlik Günü', ay: 7, gun: 15, resmi: true },
  { id: 'zafer', ad: 'Zafer Bayramı', ay: 8, gun: 30, resmi: true },
  { id: 'arife-cumhuriyet', ad: 'Cumhuriyet Bayramı arifesi', ay: 10, gun: 28, aciklama: 'Öğleden sonra yarım gün tatil', yarim: true },
  { id: 'cumhuriyet', ad: 'Cumhuriyet Bayramı', ay: 10, gun: 29, resmi: true },
  { id: 'ataturk', ad: "Atatürk'ü Anma Günü", ay: 11, gun: 10 },
  { id: 'ogretmenler', ad: 'Öğretmenler Günü', ay: 11, gun: 24 },
];

// Ayın kaçıncı pazarı
const KURALLI = [
  { id: 'anneler', ad: 'Anneler Günü', ay: 5, pazar: 2 },
  { id: 'babalar', ad: 'Babalar Günü', ay: 6, pazar: 3 },
];

// Hicri tarihe bağlı günler. Kandil tarihi = gecesi o akşam başlayan gün.
// eslesir(h, yarin, t): h = o günün hicrisi, yarin = ertesi günün hicrisi
const HICRI = [
  { id: 'ramazan', ad: 'Ramazan Bayramı', resmi: true, eslesir: h => h.a === 10 && h.g <= 3, gunlu: h => h.g },
  { id: 'kurban', ad: 'Kurban Bayramı', resmi: true, eslesir: h => h.a === 12 && h.g >= 10 && h.g <= 13, gunlu: h => h.g - 9 },
  { id: 'arife-ramazan', ad: 'Ramazan Bayramı arifesi', aciklama: 'Yarım gün tatil', yarim: true, eslesir: (h, y) => y.a === 10 && y.g === 1 },
  { id: 'arife-kurban', ad: 'Kurban Bayramı arifesi', aciklama: 'Yarım gün tatil', yarim: true, eslesir: h => h.a === 12 && h.g === 9 },
  { id: 'regaip', ad: 'Regaip Kandili', eslesir: (h, y, t) => haftaGunu(t) === 4 && y.a === 7 && y.g <= 7 },
  { id: 'mirac', ad: 'Miraç Kandili', eslesir: h => h.a === 7 && h.g === 26 },
  { id: 'berat', ad: 'Berat Kandili', eslesir: h => h.a === 8 && h.g === 14 },
  { id: 'kadir', ad: 'Kadir Gecesi', eslesir: h => h.a === 9 && h.g === 26 },
  { id: 'mevlid', ad: 'Mevlid Kandili', eslesir: h => h.a === 3 && h.g === 11 },
];

// Gizleme ayarı için tüm hazır günlerin listesi
export const OZEL_GUN_LISTESI = [
  ...SABIT, ...KURALLI, ...HICRI,
].map(({ id, ad }) => ({ id, ad }));

function nPazar(y, ay, n) {
  const ilk = yap(y, ay, 1);
  return gunEkle(ilk, (7 - haftaGunu(ilk)) + 7 * (n - 1));
}

// [bas, son] aralığındaki hazır günler: { id, ad, tarih, resmi, yarim (yarım gün tatil), aciklama, tahmini }
export function ozelGunler(bas, son) {
  const out = [];
  const ekle = g => { if (g.tarih >= bas && g.tarih <= son) out.push({ resmi: false, yarim: false, aciklama: '', tahmini: false, ...g }); };

  for (let y = parcala(bas).y; y <= parcala(son).y; y++) {
    for (const s of SABIT) ekle({ id: s.id, ad: s.ad, tarih: yap(y, s.ay, s.gun), resmi: !!s.resmi, yarim: !!s.yarim, aciklama: s.aciklama || '' });
    for (const k of KURALLI) ekle({ id: k.id, ad: k.ad, tarih: nPazar(y, k.ay, k.pazar) });
  }

  if (destekli) {
    for (let t = bas; t <= son; t = gunEkle(t, 1)) {
      const h = hicri(t);
      const yarin = hicri(gunEkle(t, 1));
      for (const k of HICRI) {
        if (!k.eslesir(h, yarin, t)) continue;
        ekle({
          id: k.id, tarih: t, resmi: !!k.resmi, yarim: !!k.yarim, aciklama: k.aciklama || '',
          ad: k.gunlu ? `${k.ad} ${k.gunlu(h)}. gün` : k.ad,
          tahmini: parcala(t).y > DOGRULANAN_SON_YIL,
        });
      }
    }
  }

  return out.sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
}
