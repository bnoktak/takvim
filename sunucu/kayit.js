// Sunucu tarafı kayıt: notlar uygulama klasöründe veri/takvim.json dosyasında.
// Güvenli yazma: önce geçici dosya, bitince eskisinin yerine. Her gün ilk kayıtta eski dosya
// yedek/otomatik/ klasörüne kopyalanır (son GUN_SAYI gün kalır); sürüm yükselirken ayrıca sürüm yedeği.
import { mkdir, readFile, writeFile, rename, copyFile, readdir, unlink, access } from 'node:fs/promises';
import path from 'node:path';

const GUN_SAYI = 30;
const GUNLUK = /^takvim-\d{4}-\d{2}-\d{2}\.json$/;
const bekle = ms => new Promise(r => setTimeout(r, ms));
const varMi = d => access(d).then(() => true, () => false);

function bugunYazi(t = new Date()) {
  const s = n => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${s(t.getMonth() + 1)}-${s(t.getDate())}`;
}

// Gelen metin takvim verisi mi? Değilse hata (dosyaya hiç dokunulmaz).
export function dogrula(metin) {
  let v;
  try { v = JSON.parse(metin); } catch { throw new Error('Gelen veri okunamadı.'); }
  if (!v || typeof v !== 'object' || Array.isArray(v) || typeof v.surum !== 'number'
    || !v.notlar || typeof v.notlar !== 'object' || Array.isArray(v.notlar)) throw new Error('Gelen veri takvim verisi değil.');
  return v;
}

// kok: uygulama klasörü; simdi: test için tarih verilebilir
export function dosyaKayit(kok, simdi = () => new Date()) {
  const veriKlasor = path.join(kok, 'veri');
  const dosya = path.join(veriKlasor, 'takvim.json');
  const yedekKlasor = path.join(kok, 'yedek', 'otomatik');
  let sira = Promise.resolve(); // yazmalar sırayla; biri bitmeden öteki başlamaz

  async function oku() {
    try { return await readFile(dosya, 'utf8'); } catch (h) { if (h.code === 'ENOENT') return null; throw h; }
  }

  async function yedekAl(yeni) {
    const eski = await oku();
    if (eski == null) return;
    await mkdir(yedekKlasor, { recursive: true });
    const gunluk = path.join(yedekKlasor, `takvim-${bugunYazi(simdi())}.json`);
    if (!(await varMi(gunluk))) await copyFile(dosya, gunluk);
    let eskiSurum = null;
    try { eskiSurum = JSON.parse(eski).surum || 1; } catch { /* bozuk eski dosya: günlük yedek yeter */ }
    const surumYedek = path.join(yedekKlasor, `takvim-surum${eskiSurum}.json`);
    if (eskiSurum != null && eskiSurum < yeni.surum && !(await varMi(surumYedek))) await copyFile(dosya, surumYedek);
    const gunlukler = (await readdir(yedekKlasor)).filter(a => GUNLUK.test(a)).sort();
    for (const a of gunlukler.slice(0, Math.max(0, gunlukler.length - GUN_SAYI))) await unlink(path.join(yedekKlasor, a));
  }

  async function yazAsil(metin) {
    const yeni = dogrula(metin);
    await mkdir(veriKlasor, { recursive: true });
    await yedekAl(yeni);
    const gecici = `${dosya}.gecici`;
    await writeFile(gecici, metin, 'utf8');
    // Windows'ta dosya anlık kilitliyse (virüs tarayıcı vb.) birkaç kez dene
    for (let i = 0; ; i++) {
      try { return await rename(gecici, dosya); } catch (h) { if (i >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(h.code)) throw h; await bekle(100); }
    }
  }

  function yaz(metin) {
    const is = sira.then(() => yazAsil(metin));
    sira = is.catch(() => {});
    return is;
  }

  // Elle alınan yedek (menü > Yedek al): yedek/takvim-yedek-YYYY-AA-GG.json; o gün varsa -2, -3 … eklenir (üzerine yazılmaz)
  async function yedekYaz(metin) {
    dogrula(metin);
    const klasor = path.join(kok, 'yedek');
    await mkdir(klasor, { recursive: true });
    const ad = `takvim-yedek-${bugunYazi(simdi())}`;
    for (let i = 1; ; i++) {
      const dosyaAdi = i === 1 ? `${ad}.json` : `${ad}-${i}.json`;
      try { await writeFile(path.join(klasor, dosyaAdi), metin, { encoding: 'utf8', flag: 'wx' }); return dosyaAdi; }
      catch (h) { if (h.code !== 'EEXIST') throw h; }
    }
  }

  // Süren yazmalar bitince çözülür (kapatmadan önce)
  const bitir = () => sira;

  return { oku, yaz, yedekYaz, bitir, dosya };
}
