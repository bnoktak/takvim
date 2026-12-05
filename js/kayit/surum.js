// Veri biçimi, sürüm ve dönüştürücü. Biçim değişirse SURUM artar ve donustur'e adım eklenir.
// Not alanları (türe göre): miktar ₺, kategori (gelir/gider), sure saat (spor; formda dakika gösterilir),
// olcum { kilo, sinav, mekik, barfiks, ip, kosu (dk), km (eski) } (takip; sürüm 3'e kadar spor'daydı), son = bitiş günü (tatil),
// degisken: tutar her ay değişir (gelir/gider) → miktarlar { 'YYYY-MM-DD': ₺ } o günün tutarı.
// gym: Gym notunda program + hareketler (js/gym/gym.js); ayarlar.gymProgramlari.
// dogumYili: doğum gününde isteğe bağlı yıl (yaş gösterilir).
// sabit: tekrarlı notun tüm tekrarları aynı (açarken/taşırken "yalnız bu gün" sorulmaz).
// Eşleme için (sürüm 3): not.degisti = son değişme zamanı (ms, 0 = bilinmiyor), veri.silinenler = { id: silinme zamanı },
// ayarlar.degisti = ayarların son değişme zamanı.
import { gecerliTarih } from '../ortak/tarih.js';
import { SECILEBILIR, TURLER, OLCUMLER } from '../ortak/turler.js';
import { notGym, programlar } from '../gym/gym.js';

export const SURUM = 5;

export function bosVeri() {
  return { surum: SURUM, notlar: {}, silinenler: {}, ayarlar: { gizliOzelGunler: [], ozelGunlerGizli: false, gymProgramlari: [], degisti: 0 } };
}

const sayi = d => (typeof d === 'number' && isFinite(d) && d >= 0 ? d : null);
const zaman = d => sayi(d) ?? 0;

// 1 → 2: randevu/özel gün "Diğer" olur; ödeme "Gider", gelir "Gelir" (kategori Diğer).
function v1den2ye(notlar) {
  for (const n of Object.values(notlar)) {
    if (!n || typeof n !== 'object') continue;
    if (n.tur === 'randevu' || n.tur === 'ozel') n.tur = 'diger';
    if (n.tur === 'odeme') n.tur = 'gider';
    if (n.tur === 'gelir' || n.tur === 'gider') n.kategori ??= 'diger';
  }
}

// 3 → 4: spor (Gym) notundaki ölçümler aynı günlere ayrı bir Takip notuna taşınır.
// Kimlik ve zaman sabit (id-takip, aynı degisti): iki cihaz ayrı dönüştürse de aynı sonuç çıkar.
function v3den4e(notlar) {
  for (const [id, n] of Object.entries(notlar)) {
    if (n?.tur !== 'spor' || !n.olcum || typeof n.olcum !== 'object') continue;
    const olcum = Object.fromEntries(Object.entries(n.olcum).filter(([, d]) => sayi(d) != null));
    delete n.olcum;
    const yeni = `${id}-takip`;
    if (!Object.keys(olcum).length || notlar[yeni]) continue;
    notlar[yeni] = {
      baslik: 'Ölçümler', tur: 'takip', tarih: n.tarih, olcum, aciklama: '',
      tekrar: structuredClone(n.tekrar ?? { tip: 'yok' }), atlanan: [...(n.atlanan ?? [])], yapilan: [], degisti: n.degisti,
    };
  }
}

// 4 → 5: Yapılacak türü kaldırıldı, yerine İş ('is')
function v4den5e(notlar) {
  for (const n of Object.values(notlar)) if (n?.tur === 'yapilacak') n.tur = 'is';
}

// Eski ya da eksik veriyi güncel biçime getirir; bozuksa hata verir. Gelen veriyi değiştirmez.
export function donustur(veri) {
  if (veri == null) return bosVeri();
  if (typeof veri !== 'object' || Array.isArray(veri)) throw new Error('Veri bozuk.');
  veri = structuredClone(veri);
  if (!veri.surum) veri.surum = 1;
  if (veri.surum > SURUM) throw new Error('Bu veri uygulamanın daha yeni bir sürümünden. Önce uygulamayı güncelle.');

  const notlar = veri.notlar ?? {};
  if (typeof notlar !== 'object' || Array.isArray(notlar)) throw new Error('Veri bozuk: notlar okunamadı.');
  if (veri.surum === 1) v1den2ye(notlar);
  if (veri.surum < 4) v3den4e(notlar);
  if (veri.surum < 5) v4den5e(notlar);

  for (const [id, n] of Object.entries(notlar)) {
    if (!n || typeof n.baslik !== 'string' || !gecerliTarih(n.tarih)) throw new Error('Veri bozuk: hatalı not var.');
    n.id = id;
    n.atlanan ??= [];
    n.yapilan ??= [];
    n.tekrar ??= { tip: 'yok' };
    if (!SECILEBILIR.includes(n.tur)) n.tur = 'diger'; // bilinmeyen türler "Diğer" olur
    const tur = TURLER[n.tur];
    n.miktar = sayi(n.miktar);
    n.onemli = n.onemli === true;
    n.sabit = n.sabit === true;
    for (const k of ['taksit', 'faiz']) if (n.tur !== 'gider' || sayi(n[k]) == null) delete n[k]; // kredi giderinde taksit sayısı, faiz %
    if (!Number.isFinite(n.sira)) delete n.sira; // gün içindeki elle sıra (yoksa alan hiç yok)
    n.kategori = tur.kategoriler ? (n.kategori in tur.kategoriler ? n.kategori : 'diger') : null;
    n.sure = tur.sureli ? sayi(n.sure) : null;
    if (n.tur === 'takip' && n.olcum && typeof n.olcum === 'object') {
      n.olcum = Object.fromEntries([...OLCUMLER.map(([k]) => k), 'km'].map(k => [k, sayi(n.olcum[k])]).filter(([, d]) => d != null));
    } else n.olcum = null;
    n.gym = n.tur === 'spor' ? notGym(n.gym) : null;
    n.degisken = !!tur.miktarli && n.degisken === true;
    n.miktarlar = n.degisken && n.miktarlar && typeof n.miktarlar === 'object'
      ? Object.fromEntries(Object.entries(n.miktarlar).filter(([t, d]) => gecerliTarih(t) && sayi(d) != null))
      : {};
    n.dogumYili = n.tur === 'dogum' && Number.isInteger(n.dogumYili) && n.dogumYili >= 1900 && n.dogumYili <= 2200 ? n.dogumYili : null;
    n.degisti = zaman(n.degisti); // 2 → 3: eski notlarda 0
    n.son = tur.aralik && gecerliTarih(n.son) && n.son >= n.tarih ? n.son : null;
  }
  const silinenler = veri.silinenler && typeof veri.silinenler === 'object' && !Array.isArray(veri.silinenler)
    ? Object.fromEntries(Object.entries(veri.silinenler).filter(([, z]) => sayi(z) != null))
    : {};
  const ayarlar = { ...bosVeri().ayarlar, ...veri.ayarlar };
  ayarlar.gymProgramlari = programlar(ayarlar.gymProgramlari);
  ayarlar.degisti = zaman(ayarlar.degisti);
  return { surum: SURUM, notlar, silinenler, ayarlar };
}
