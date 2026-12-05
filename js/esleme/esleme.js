// Telefon–bilgisayar eşlemesi, iki kanal (kanal.js): kişisel notlar özel takvim-veri deposunda, Gelir/Gider notları
// aileyle paylaşılan özel takvim-ortak deposunda (github.js). Her kanalın anahtarı ayrı, yalnız bu cihazın tarayıcısında;
// ikisi de isteğe bağlı (ör. babanın telefonunda yalnız ortak).
// Ne zaman: açılış, değişiklikten 5 sn sonra, sayfa açıkken her dakika, sayfaya dönünce/arka plana geçince, internet gelince.
// Her eşleme: uzaktakini oku → kanal payını birleştir → farklıysa burada uygula ve/veya oraya yaz (çakışırsa baştan).
import * as depo from '../kayit/depo.js';
import { donustur } from '../kayit/surum.js';
import { kanonik } from './birlestir.js';
import { kanalBirlestir } from './kanal.js';
import { githubDosya } from './github.js';

const BEKLE_MS = 5000, YOKLA_MS = 60000, DENEME = 3;

let depolama = null, getir, basladi = false;

// varsayilanDepo: kişiselde cihaz başka depo seçebilir (ör. annenin/babanın takvim-aile deposu); o zaman kanal
// Gelir/Gider dahil tüm notları taşır (aile birbirinin her notunu görür).
function kanalOlustur({ anahtar, depoAdi: varsayilanDepo, yol, ortak }) {
  let depoAdi = varsayilanDepo;
  const tumu = () => !ortak && depoAdi !== varsayilanDepo;
  let dosya = null;
  let durum = { acik: false, calisiyor: false, son: null, hata: null, internetYok: false };
  const dinleyiciler = new Set();
  let zaman = null, calisan = null, yeniden = false, uyguluyor = false;

  const guncelle = d => { durum = { ...durum, ...d }; dinleyiciler.forEach(f => f(durum)); };
  const kayitli = () => { try { return JSON.parse(depolama.getItem(anahtar)) || null; } catch { return null; } };
  const sakla = k => depolama.setItem(anahtar, JSON.stringify(k));

  const k = {
    get depoAdi() { return depoAdi; }, varsayilanDepo, ortak,
    durumAl: () => durum,
    durumDinle(f) { dinleyiciler.add(f); return () => dinleyiciler.delete(f); },

    yukle() {
      const x = kayitli();
      depoAdi = x?.depo || varsayilanDepo;
      if (x?.token) { dosya = githubDosya(x.token, getir, depoAdi, yol); guncelle({ acik: true, son: x.son ?? null }); }
      else { dosya = null; guncelle({ acik: false, son: null }); }
    },

    degisti() { if (!uyguluyor && dosya) { clearTimeout(zaman); zaman = setTimeout(k.esle, BEKLE_MS); } },

    esle() {
      if (!dosya) return Promise.resolve();
      if (calisan) { yeniden = true; return calisan; }
      clearTimeout(zaman);
      calisan = (async () => {
        guncelle({ calisiyor: true });
        try {
          for (let i = 0; ; i++) {
            const { veri: ham, sha } = await dosya.oku();
            const uzak = ham == null ? null : donustur(ham); // bozuk ya da daha yeni sürümse burada durur
            const yerel = depo.tumVeri(); // okumadan hemen sonra, araya bir şey girmeden
            const b = kanalBirlestir(yerel, uzak, ortak, tumu());
            if (kanonik(b.yerel) !== kanonik(yerel)) {
              uyguluyor = true;
              try { depo.eslemeden(b.yerel); } finally { uyguluyor = false; }
            }
            if (uzak && kanonik(b.uzak) === kanonik(uzak)) break;
            try { await dosya.yaz(b.uzak, sha); break; } catch (h) { if (!h.cakisma || i >= DENEME - 1) throw h; }
          }
          const son = Date.now();
          if (dosya) sakla({ ...kayitli(), son });
          guncelle({ calisiyor: false, son, hata: null, internetYok: false });
        } catch (h) {
          console.error(`Eşleme hatası (${depoAdi}):`, h);
          guncelle({ calisiyor: false, hata: h.message, internetYok: !!h.internet, yetki: !!h.yetki });
        } finally {
          calisan = null;
        }
        if (yeniden) { yeniden = false; k.esle(); }
      })();
      return calisan;
    },

    // Anahtarı dener; yetki/depo sorunu varsa kaydetmez. depo: 'sahip/ad' (yalnız kişiselde; boşsa varsayılan)
    async baglan(token, depo) {
      depoAdi = (!ortak && depo) || varsayilanDepo;
      dosya = githubDosya(token, getir, depoAdi, yol);
      sakla(depoAdi === varsayilanDepo ? { token } : { token, depo: depoAdi });
      guncelle({ acik: true, son: null, hata: null });
      await k.esle();
      if (durum.hata && durum.yetki) k.kaldir(durum.hata);
      return durum;
    },

    // Yalnız bu cihazdaki anahtarı siler; notlar burada ve GitHub'da kalır.
    kaldir(hata = null) {
      depolama.removeItem(anahtar);
      depoAdi = varsayilanDepo; dosya = null; clearTimeout(zaman);
      guncelle({ acik: false, son: null, hata, internetYok: false });
    },
  };
  return k;
}

export const kisisel = kanalOlustur({ anahtar: 'takvim-esleme', depoAdi: 'bnoktak/takvim-veri', yol: 'takvim.json', ortak: false });
export const ortak = kanalOlustur({ anahtar: 'takvim-esleme-ortak', depoAdi: 'bnoktak/takvim-ortak', yol: 'gelir-gider.json', ortak: true });
export const KANALLAR = [kisisel, ortak];

// Her iki kanalı da sırayla eşler (aynı anda okuyup birbirinin üzerine uygulamasınlar diye sırayla)
export async function esle() { for (const k of KANALLAR) await k.esle(); }

export function baslat({ yer = globalThis.localStorage, fetch: f } = {}) {
  depolama = yer; getir = f;
  KANALLAR.forEach(k => k.yukle());
  if (!basladi) {
    basladi = true;
    depo.abone(() => KANALLAR.forEach(k => k.degisti()));
    if (globalThis.document) {
      setInterval(() => { if (document.visibilityState === 'visible') esle(); }, YOKLA_MS);
      document.addEventListener('visibilitychange', () => esle());
      addEventListener('online', () => esle());
    }
  }
  return esle();
}
