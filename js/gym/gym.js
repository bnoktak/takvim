// Gym programı verisi: ayarlar.gymProgramlari = [{ id, ad, hareketler }], Gym notunda not.gym.
// Hareket: { bolge, ad, set, tekrar, kg } ya da süreli (kardiyo): { bolge, ad, sure: true, dk }. Bölge ve sayılar boş olabilir.
// not.gym = { program: id|null, programAd, hareketler (o günün değerleri; programdan kopyalanıp notta düzenlenir), ekstra }.
const sayi = d => (typeof d === 'number' && isFinite(d) && d >= 0 ? d : null);
const metin = (d, en) => (typeof d === 'string' ? d.trim().slice(0, en) : '');

export function hareketler(x) {
  if (!Array.isArray(x)) return [];
  return x.filter(h => h && typeof h === 'object' && metin(h.ad, 80))
    .map(h => {
      const t = { bolge: metin(h.bolge, 30) || null, ad: metin(h.ad, 80) };
      return h.sure === true ? { ...t, sure: true, dk: sayi(h.dk) } : { ...t, set: sayi(h.set), tekrar: sayi(h.tekrar), kg: sayi(h.kg) };
    });
}

export function programlar(x) {
  if (!Array.isArray(x)) return [];
  const goruldu = new Set();
  return x.filter(p => p && typeof p.id === 'string' && p.id && metin(p.ad, 60) && !goruldu.has(p.id) && goruldu.add(p.id))
    .map(p => ({ id: p.id, ad: metin(p.ad, 60), hareketler: hareketler(p.hareketler) }));
}

// Notun gym alanı: boşsa null
export function notGym(x) {
  if (!x || typeof x !== 'object') return null;
  const g = {
    program: typeof x.program === 'string' && x.program ? x.program : null,
    programAd: metin(x.programAd, 60) || null,
    hareketler: hareketler(x.hareketler),
    ekstra: hareketler(x.ekstra),
  };
  if (!g.program) { g.programAd = null; g.hareketler = []; }
  return g.program || g.ekstra.length ? g : null;
}

// Formdan: seçilen program + o günün (düzenlenmiş) hareketleri + ekstra. Program silinmişse eski adı kalır.
export function gymOlustur(programId, liste, eski, hareketListesi, ekstra) {
  const p = liste.find(x => x.id === programId);
  return notGym({
    program: programId,
    programAd: p?.ad ?? (eski?.program === programId ? eski.programAd : null) ?? 'Program',
    hareketler: hareketListesi,
    ekstra,
  });
}

// "3×10 · 40 kg"
export function hareketYaz(h) {
  if (h.sure) return `${h.bolge ? `${h.bolge}: ` : ''}${h.ad}${h.dk != null ? ` — ${String(h.dk).replace('.', ',')} dk` : ''}`;
  const sayilar = [h.set != null && h.tekrar != null ? `${h.set}×${h.tekrar}` : h.set != null ? `${h.set} set` : h.tekrar != null ? `${h.tekrar} tekrar` : null,
    h.kg != null ? `${String(h.kg).replace('.', ',')} kg` : null].filter(Boolean);
  const ad = h.bolge ? `${h.bolge}: ${h.ad}` : h.ad;
  return sayilar.length ? `${ad} — ${sayilar.join(' · ')}` : ad;
}

// Yazımı farklı ama aynı olabilecek adlar (Göğüs / Gögüs / göğüs): Türkçe harf, büyük/küçük ve boşluk farkı
const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i' };
const sade = s => s.toLocaleLowerCase('tr').replace(/[çğıöşüâî]/g, h => HARF[h]).replace(/\s+/g, '');
export function benzerAdlar(adlar) {
  const gruplar = new Map();
  for (const a of adlar) {
    if (!a) continue;
    const k = sade(a);
    if (!gruplar.has(k)) gruplar.set(k, new Set());
    gruplar.get(k).add(a.trim());
  }
  return [...gruplar.values()].filter(g => g.size > 1).map(g => [...g]);
}

// Bölgeye "kardiyo" yazılınca satır süreliye döner
export const kardiyoMu = bolge => !!bolge && sade(bolge) === 'kardiyo';

// Özet'te aynı hareket sayılması için anahtar: büyük/küçük ve boşluk farkı yok (Türkçe harf farkı ayrı → yanlış yazım göze çarpar)
export const hareketAnahtari = ad => ad.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
