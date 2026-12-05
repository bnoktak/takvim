// Tarih yardımcıları. Tarihler hep 'YYYY-MM-DD' metni; hesaplar UTC ile yapılır (saat kayması olmaz).
export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const GUNLER_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const GUN_MS = 86400000;

export function parcala(t) {
  const [y, a, g] = t.split('-').map(Number);
  return { y, a, g };
}

export function yap(y, a, g) {
  return `${y}-${String(a).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
}

function ms(t) {
  const { y, a, g } = parcala(t);
  return Date.UTC(y, a - 1, g);
}

function metin(m) {
  const d = new Date(m);
  return yap(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function gunEkle(t, n) { return metin(ms(t) + n * GUN_MS); }

// b - a (gün)
// n ay sonrası; ayda o gün yoksa ayın son günü (31 Ocak + 1 ay = 28/29 Şubat)
export function ayEkle(t, n) {
  const { y, a, g } = parcala(t);
  const d = new Date(Date.UTC(y, a - 1 + n, 1));
  return yap(d.getUTCFullYear(), d.getUTCMonth() + 1, Math.min(g, aydakiGun(d.getUTCFullYear(), d.getUTCMonth() + 1)));
}

// bas'tan son'a (dahil) her ay bas'ın gününde kaç tarih var (taksit sayısı)
export function aySayisi(bas, son) {
  let n = 0;
  while (n < 1200 && ayEkle(bas, n) <= son) n++;
  return n;
}

export function gunFarki(a, b) { return Math.round((ms(b) - ms(a)) / GUN_MS); }

// 1 = Pazartesi ... 7 = Pazar
export function haftaGunu(t) {
  const g = new Date(ms(t)).getUTCDay();
  return g === 0 ? 7 : g;
}

export function aydakiGun(y, a) { return new Date(Date.UTC(y, a, 0)).getUTCDate(); }

export function bugun(simdi = new Date()) {
  return yap(simdi.getFullYear(), simdi.getMonth() + 1, simdi.getDate());
}

export function gecerliTarih(t) {
  if (typeof t !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const { y, a, g } = parcala(t);
  return a >= 1 && a <= 12 && g >= 1 && g <= aydakiGun(y, a);
}

// "20 Kasım 2026, Cuma"
// Bugünden uzaklık yazısı: "Bugün", "Yarın", "3 gün kaldı", "2 gün önce"
export function kalanYazi(fark) {
  if (fark === 0) return 'Bugün';
  if (fark === 1) return 'Yarın';
  if (fark === -1) return 'Dün';
  return fark > 0 ? `${fark} gün kaldı` : `${-fark} gün önce`;
}

export function okunur(t) {
  const { y, a, g } = parcala(t);
  return `${g} ${AYLAR[a - 1]} ${y}, ${GUNLER[haftaGunu(t) - 1]}`;
}

// "20 Kasım Cuma"
export function kisaOkunur(t) {
  const { a, g } = parcala(t);
  return `${g} ${AYLAR[a - 1]} ${GUNLER[haftaGunu(t) - 1]}`;
}
