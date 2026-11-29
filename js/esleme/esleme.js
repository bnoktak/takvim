// Telefon–bilgisayar eşlemesi: notlar özel GitHub deposunda (github.js). Anahtar yalnız bu cihazın tarayıcısında.
// Ne zaman: açılış, değişiklikten 5 sn sonra, sayfa açıkken her dakika, sayfaya dönünce/arka plana geçince, internet gelince.
// Her eşleme: uzaktakini oku → birleştir (birlestir.js) → farklıysa burada uygula ve/veya oraya yaz (çakışırsa baştan).
import * as depo from '../kayit/depo.js';
import { donustur } from '../kayit/surum.js';
import { birlestir, kanonik } from './birlestir.js';
import { githubDosya } from './github.js';

const ANAHTAR = 'takvim-esleme';
const BEKLE_MS = 5000, YOKLA_MS = 60000, DENEME = 3;

let depolama = null, getir;
let dosya = null;
let durum = { acik: false, calisiyor: false, son: null, hata: null, internetYok: false };
const dinleyiciler = new Set();
let zaman = null, calisan = null, yeniden = false, uyguluyor = false;

export function durumAl() { return durum; }
export function durumDinle(f) { dinleyiciler.add(f); return () => dinleyiciler.delete(f); }
function guncelle(d) { durum = { ...durum, ...d }; dinleyiciler.forEach(f => f(durum)); }

function kayitli() { try { return JSON.parse(depolama.getItem(ANAHTAR)) || null; } catch { return null; } }
function sakla(k) { depolama.setItem(ANAHTAR, JSON.stringify(k)); }

export function baslat({ yer = globalThis.localStorage, fetch: f } = {}) {
  depolama = yer; getir = f;
  const k = kayitli();
  if (k?.token) { dosya = githubDosya(k.token, getir); guncelle({ acik: true, son: k.son ?? null }); }
  depo.abone(() => { if (!uyguluyor && dosya) { clearTimeout(zaman); zaman = setTimeout(esle, BEKLE_MS); } });
  if (globalThis.document) {
    setInterval(() => { if (document.visibilityState === 'visible') esle(); }, YOKLA_MS);
    document.addEventListener('visibilitychange', () => esle());
    addEventListener('online', () => esle());
  }
  return esle();
}

export function esle() {
  if (!dosya) return Promise.resolve();
  if (calisan) { yeniden = true; return calisan; }
  clearTimeout(zaman);
  calisan = (async () => {
    guncelle({ calisiyor: true });
    try {
      for (let i = 0; ; i++) {
        const { veri: ham, sha } = await dosya.oku();
        const uzak = ham == null ? null : donustur(ham); // bozuk ya da daha yeni sürümse burada durur
        const yerel = depo.tumVeri();
        const b = uzak ? birlestir(yerel, uzak) : yerel;
        if (kanonik(b) !== kanonik(yerel)) {
          uyguluyor = true;
          try { depo.eslemeden(b); } finally { uyguluyor = false; }
        }
        if (uzak && kanonik(b) === kanonik(uzak)) break;
        try { await dosya.yaz(b, sha); break; } catch (h) { if (!h.cakisma || i >= DENEME - 1) throw h; }
      }
      const son = Date.now();
      if (dosya) sakla({ ...kayitli(), son });
      guncelle({ calisiyor: false, son, hata: null, internetYok: false });
    } catch (h) {
      console.error('Eşleme hatası:', h);
      guncelle({ calisiyor: false, hata: h.message, internetYok: !!h.internet, yetki: !!h.yetki });
    } finally {
      calisan = null;
    }
    if (yeniden) { yeniden = false; esle(); }
  })();
  return calisan;
}

// Anahtarı dener; yetki/depo sorunu varsa kaydetmez.
export async function baglan(token) {
  dosya = githubDosya(token, getir);
  sakla({ token });
  guncelle({ acik: true, son: null, hata: null });
  await esle();
  if (durum.hata && durum.yetki) kaldir(durum.hata);
  return durum;
}

// Yalnız bu cihazdaki anahtarı siler; notlar burada ve GitHub'da kalır.
export function kaldir(hata = null) {
  depolama.removeItem(ANAHTAR);
  dosya = null; clearTimeout(zaman);
  guncelle({ acik: false, son: null, hata, internetYok: false });
}
