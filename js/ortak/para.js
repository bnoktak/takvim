// Tutar kutusu: yazarken binlik nokta koyar ("60.000", "1.250,5"). Okurken sayıya çevirir.
export function paraOku(metin) {
  const s = String(metin ?? '').replace(/\./g, '').replace(',', '.').trim();
  if (s === '') return null;
  const n = Number(s);
  return isFinite(n) && n >= 0 ? n : null;
}

export function paraYaz(n) {
  if (n == null || n === '') return '';
  const [tam, kusur] = String(n).split('.');
  return tam.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (kusur ? `,${kusur.slice(0, 2)}` : '');
}

// Yazarken biçimle: yalnız rakam ve tek virgül (kuruş için en çok 2 hane)
export function paraBicimle(e) {
  const i = e.target;
  let [tam, ...kalan] = i.value.replace(/[^\d,]/g, '').split(',');
  tam = tam.replace(/^0+(?=\d)/, '');
  const kusur = kalan.length ? `,${kalan.join('').slice(0, 2)}` : '';
  i.value = tam.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + kusur;
}

// el() ile kullanılacak özellikler
export const paraKutusu = (ad, deger, ek = {}) => ({
  type: 'text', inputmode: 'decimal', autocomplete: 'off', name: ad, value: paraYaz(deger),
  pattern: '[0-9.]+(,[0-9]{1,2})?', oninput: paraBicimle, ...ek,
});

// Her ay değişen tutarda girilmemiş gün için tahmin: o günden önce girilen tutarların ortalaması
// (son 12 giriş; yoksa null). Zamanla girdi çoğaldıkça ortalamaya döner.
export const TAHMIN_GIRIS = 12;
export function sonTutar(n, t) {
  if (n.miktarlar?.[t] != null) return null;
  const once = Object.keys(n.miktarlar || {}).filter(g => g < t && n.miktarlar[g] != null).sort().slice(-TAHMIN_GIRIS);
  if (!once.length) return null;
  return Math.round(once.reduce((s, g) => s + n.miktarlar[g], 0) / once.length);
}
