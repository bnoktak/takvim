// Gym programı verisi: ayarlar.gymProgramlari = [{ id, ad, hareketler }], Gym notunda not.gym.
// Hareket: { bolge, ad, set, tekrar, kg } (bölge ve sayılar boş olabilir) (sayılar boş olabilir).
// not.gym = { program: id|null, programAd, hareketler (kayıt anındaki kopya), ekstra } — program sonradan değişse de o gün bozulmaz.
const sayi = d => (typeof d === 'number' && isFinite(d) && d >= 0 ? d : null);
const metin = (d, en) => (typeof d === 'string' ? d.trim().slice(0, en) : '');

export function hareketler(x) {
  if (!Array.isArray(x)) return [];
  return x.filter(h => h && typeof h === 'object' && metin(h.ad, 80))
    .map(h => ({ bolge: metin(h.bolge, 30) || null, ad: metin(h.ad, 80), set: sayi(h.set), tekrar: sayi(h.tekrar), kg: sayi(h.kg) }));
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

// Formdan: seçilen program (aynı program kaldıysa eski kopya korunur) + ekstra hareketler
export function gymOlustur(programId, liste, eski, ekstra) {
  const p = liste.find(x => x.id === programId);
  const ayni = programId && eski?.program === programId;
  return notGym({
    program: ayni || p ? programId : null,
    programAd: ayni ? eski.programAd : p?.ad,
    hareketler: ayni ? eski.hareketler : p?.hareketler,
    ekstra,
  });
}

// "3×10 · 40 kg"
export function hareketYaz(h) {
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
