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

// Her ay değişen tutarda girilmemiş gün için tahmin: o yıl o günden önce girilen tutarların ortalaması;
// o yıl henüz hiç girilmemişse geçen yılın ortalaması (yoksa null).
export function sonTutar(n, t) {
  const m = n.miktarlar || {};
  if (m[t] != null) return null;
  const y = Number(t.slice(0, 4));
  const ort = gunler => gunler.length ? Math.round(gunler.reduce((s, g) => s + m[g], 0) / gunler.length) : null;
  const girilen = Object.keys(m).filter(g => m[g] != null);
  return ort(girilen.filter(g => g < t && Number(g.slice(0, 4)) === y))
    ?? ort(girilen.filter(g => Number(g.slice(0, 4)) === y - 1));
}
