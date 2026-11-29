// Yedek al (yedek/ klasörüne JSON yazar) ve yedekten yükle.
import { tumVeri, veriDegistir } from './depo.js';
import { donustur } from './surum.js';
import { YEREL_SUNUCU } from '../ortak/ortam.js';
import { bugun } from '../ortak/tarih.js';

// Bilgisayarda uygulama klasöründeki yedek/ klasörüne yazar (yerel sunucu); telefonda dosya olarak indirir.
// Dönen: yedeğin nerede olduğu (kullanıcıya gösterilir)
export async function yedekAl() {
  const metin = JSON.stringify(tumVeri(), null, 2);
  if (!YEREL_SUNUCU) {
    const ad = `takvim-yedek-${bugun()}.json`;
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([metin], { type: 'application/json' })), download: ad });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return `İndirilenler › ${ad}`;
  }
  const y = await fetch('/api/yedek', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: metin })
    .catch(() => { throw new Error('Uygulamaya ulaşılamadı. Uygulama açık mı?'); });
  if (!y.ok) throw new Error((await y.text()) || 'Yedek alınamadı.');
  return `Takvim klasörü › yedek › ${await y.text()}`;
}

// Metni okur, doğrular; bozuksa anlaşılır hata verir.
export function yedekOku(metin) {
  let veri;
  try { veri = JSON.parse(metin); } catch { throw new Error('Bu dosya bir takvim yedeği değil.'); }
  if (!veri || typeof veri !== 'object' || !('notlar' in veri)) throw new Error('Bu dosya bir takvim yedeği değil.');
  return donustur(veri);
}

export async function yedekYukle(dosya) {
  veriDegistir(yedekOku(await dosya.text()));
}
