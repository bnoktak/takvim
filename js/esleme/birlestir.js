// İki cihazın verisini birleştirir (ikisi de donustur'dan geçmiş, sürüm 3).
// Not bazında: daha yeni değişen kazanır; silme notun son değişiminden yeniyse not silinir.
// Ayarlar: daha yeni değişen kazanır. Eşitlikte içeriğe göre sabit seçim → iki cihaz hep aynı sonuca varır.
import { SURUM } from '../kayit/surum.js';

// Anahtar sırasından bağımsız metin (karşılaştırma için)
export function kanonik(x) {
  if (Array.isArray(x)) return `[${x.map(kanonik).join(',')}]`;
  if (x && typeof x === 'object') {
    return `{${Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${kanonik(x[k])}`).join(',')}}`;
  }
  return JSON.stringify(x) ?? 'null';
}

function yenisi(a, b) {
  if (!a) return b;
  if (!b) return a;
  if (a.degisti !== b.degisti) return b.degisti > a.degisti ? b : a;
  return kanonik(b) > kanonik(a) ? b : a;
}

export function birlestir(a, b) {
  const notlar = {}, silinenler = {};
  const idler = new Set([a, b].flatMap(v => [...Object.keys(v.notlar), ...Object.keys(v.silinenler)]));
  for (const id of idler) {
    const n = yenisi(a.notlar[id], b.notlar[id]);
    const sil = Math.max(a.silinenler[id] ?? -1, b.silinenler[id] ?? -1);
    if (n && n.degisti > sil) notlar[id] = structuredClone(n);
    else silinenler[id] = sil;
  }
  return { surum: SURUM, notlar, silinenler, ayarlar: structuredClone(yenisi(a.ayarlar, b.ayarlar)) };
}
