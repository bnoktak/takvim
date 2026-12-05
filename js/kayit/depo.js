// Tüm veri işlemleri burada. Ekranlar veriye yalnız bu modülle dokunur.
// Arka uç (nerede saklandığı) değiştirilebilir: { oku(), yaz(veri), yedekle?(eski), dinle?(cb) }
import { bosVeri, donustur, SURUM } from './surum.js';

let arka = null;
let veri = bosVeri();
const aboneler = new Set();

export async function baslat(yeniArka) {
  arka = yeniArka;
  const ham = await arka.oku();
  const yeni = donustur(ham); // bozuksa burada durur, eski veriye dokunulmaz
  if (ham && (ham.surum || 1) < SURUM) {
    await arka.yedekle?.(ham);
    await arka.yaz(yeni);
  }
  veri = yeni;
  arka.dinle?.(gelen => { veri = donustur(gelen); haber(); });
  haber();
}

export function abone(f) { aboneler.add(f); return () => aboneler.delete(f); }

function haber() { aboneler.forEach(f => f()); }

// Kayıt durumu dinleyicileri: f(hata) — hata null ise kayıt başarılı
const kayitDinleyicileri = new Set();
export function kayitDinle(f) { kayitDinleyicileri.add(f); return () => kayitDinleyicileri.delete(f); }

let tekrarZamani = null;
const TEKRAR_MS = 5000; // kaydedilemezse bu aralıkla yeniden denenir

function yazdir() {
  clearTimeout(tekrarZamani);
  Promise.resolve()
    .then(() => arka?.yaz(veri))
    .then(() => kayitDinleyicileri.forEach(f => f(null)), h => {
      console.error('Kayıt hatası:', h);
      kayitDinleyicileri.forEach(f => f(h));
      clearTimeout(tekrarZamani);
      tekrarZamani = setTimeout(yazdir, TEKRAR_MS);
    });
}

function kaydet() {
  haber();
  yazdir();
}

// Eşleme için: değişen notun zamanı (bkz. surum.js)
function degisti(n) { n.degisti = Date.now(); }

function yeniId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function notlar() { return Object.values(veri.notlar); }
export function notAl(id) { return veri.notlar[id]; }

export function notEkle(n) {
  const id = yeniId();
  veri.notlar[id] = { atlanan: [], yapilan: [], ...n, id, degisti: Date.now() };
  kaydet();
  return id;
}

export function notGuncelle(id, degisiklik) {
  if (!veri.notlar[id]) return;
  veri.notlar[id] = { ...veri.notlar[id], ...degisiklik, id, degisti: Date.now() };
  kaydet();
}

// Gün içindeki sıra: idler bu sırayla 0, 1, 2… alır (tek kayıt)
export function siraYaz(idler) {
  let degisen = false;
  idler.forEach((id, i) => {
    const n = veri.notlar[id];
    if (!n || n.sira === i) return;
    veri.notlar[id] = { ...n, sira: i, degisti: Date.now() };
    degisen = true;
  });
  if (degisen) kaydet();
}

export function notSil(id) {
  if (!veri.notlar[id]) return;
  delete veri.notlar[id];
  veri.silinenler[id] = Date.now();
  kaydet();
}

// Tekrarlanan notun tek bir gününü kaldırır.
export function gunuAtla(id, tarih) {
  const n = veri.notlar[id];
  if (!n) return;
  if (!n.atlanan.includes(tarih)) n.atlanan = [...n.atlanan, tarih];
  degisti(n);
  kaydet();
}

// "Yapıldı" işareti her gün için ayrı tutulur.
export function yapildiDegistir(id, tarih) {
  const n = veri.notlar[id];
  if (!n) return;
  n.yapilan = n.yapilan.includes(tarih) ? n.yapilan.filter(t => t !== tarih) : [...n.yapilan, tarih];
  degisti(n);
  kaydet();
}

// Tutarı her ay değişen notta yalnız o günün tutarı (null = sil).
export function miktarGir(id, tarih, miktar) {
  const n = veri.notlar[id];
  if (!n) return;
  const m = { ...(n.miktarlar || {}) };
  if (miktar == null) delete m[tarih]; else m[tarih] = miktar;
  n.miktarlar = m;
  degisti(n);
  kaydet();
}

export function ayarlar() { return veri.ayarlar; }

export function ayarGuncelle(degisiklik) {
  veri.ayarlar = { ...veri.ayarlar, ...degisiklik, degisti: Date.now() };
  kaydet();
}

export function tumVeri() { return structuredClone(veri); }

// Eşlemeden gelen birleşik veri (zamanlar olduğu gibi kalır; bkz. js/esleme)
export function eslemeden(yeni) {
  veri = donustur(structuredClone(yeni));
  kaydet();
}

// Yedekten yükleme: yedek her şeyin yerini alır. Eşlemede de kazansın diye tüm notlar "şimdi değişti",
// yedekte olmayan notlar "şimdi silindi" sayılır.
export function veriDegistir(yeni) {
  const v = donustur(structuredClone(yeni));
  const simdi = Date.now();
  for (const id of Object.keys(veri.notlar)) if (!v.notlar[id]) v.silinenler[id] = simdi;
  for (const n of Object.values(v.notlar)) { n.degisti = simdi; delete v.silinenler[n.id]; }
  v.ayarlar.degisti = simdi;
  veri = v;
  kaydet();
}
