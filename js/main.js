// Bağlantı noktası: kaydı başlatır, ekranları kurar ve her değişiklikte yeniden çizer.
// Yeni ekran eklemek: modülü yaz, EKRANLAR listesine ekle.
import * as depo from './kayit/depo.js';
import { yerelArka } from './kayit/yerel.js';
import { dosyaArka } from './kayit/dosya.js';
import { bildirimGoster } from './ortak/bildirim.js';
import { YEREL_SUNUCU, telefonHazirla } from './ortak/ortam.js';
import * as durum from './ortak/durum.js';
import { bugun } from './ortak/tarih.js';
import * as ust from './ekran/ust.js';
import * as arama from './arama/kutu.js';
import * as takvim from './ekran/takvim.js';
import * as gun from './ekran/gun.js';
import * as liste from './ekran/liste.js';
import * as daralt from './ekran/daralt.js';
import * as uyari from './uyari/uyari.js';
import * as kisayol from './ekran/kisayol.js';
import * as esleme from './esleme/pencere.js';
import * as google from './google/aktar.js';
import * as filtre from './filtre/filtre.js';

const EKRANLAR = [[ust, 'ust'], [arama, 'ust'], [liste, 'liste'], [takvim, 'takvim'], [gun, 'gun'], [daralt, 'ana']]; // daralt en sonda

function hepsiniCiz() {
  for (const [ekran] of EKRANLAR) ekran.ciz();
}

// Kaydedilemezse kalıcı uyarı; kayıt düzelince kalkar. Kaydedilmemiş değişiklik varken sayfa kapatılırsa tarayıcı sorar.
function kayitUyarisi() {
  let kutu = null;
  depo.kayitDinle(hata => {
    if (hata && !kutu?.isConnected) kutu = bildirimGoster('Kaydedilemedi', YEREL_SUNUCU
      ? 'Değişiklikler dosyaya yazılamadı, yeniden deneniyor. Sayfayı kapatma; uygulama açık mı?'
      : 'Değişiklikler bu cihaza kaydedilemedi, yeniden deneniyor.', 0);
    if (!hata && kutu) { kutu.remove(); kutu = null; bildirimGoster('Kaydedildi.'); }
  });
  addEventListener('beforeunload', e => { if (kutu?.isConnected) e.preventDefault(); });
}

async function basla() {
  for (const [ekran, id] of EKRANLAR) ekran.kur(document.getElementById(id));
  depo.abone(hepsiniCiz);
  durum.abone(hepsiniCiz);
  filtre.abone(hepsiniCiz);
  kayitUyarisi();
  telefonHazirla();
  // Bilgisayarda notlar veri/takvim.json (ilk açılışta tarayıcıdakiler aktarılır); telefonda tarayıcının deposu (+ eşleme)
  await depo.baslat(YEREL_SUNUCU ? dosyaArka({ eski: yerelArka() }) : yerelArka());
  uyari.baslat();
  kisayol.baslat();
  esleme.baslat(); // GitHub eşlemesi (anahtar girildiyse)
  // Telefonda iki parmakla yakınlaştırılabilir; parmaklar kalkınca eski boyuta döner
  // (görünüm ayarını kısa süre "en çok 1x" yapmak yakınlaştırmayı sıfırlar)
  const vp = document.querySelector('meta[name=viewport]');
  document.addEventListener('touchend', e => {
    if (e.touches.length || !(globalThis.visualViewport?.scale > 1.01)) return;
    const eski = vp.content;
    vp.content = `${eski}, maximum-scale=1`;
    setTimeout(() => { vp.content = eski; }, 300);
  }, { passive: true });
  google.baslat(); // Google Takvim'e aktarma (girişliyken değişiklikte)

  // Gece yarısı "bugün" değişince yeniden çiz
  let sonGun = bugun();
  setInterval(() => {
    if (bugun() !== sonGun) { sonGun = bugun(); hepsiniCiz(); }
  }, 60000);
}

basla().catch(h => {
  console.error(h);
  document.body.prepend(Object.assign(document.createElement('p'), { className: 'hata', textContent: `Uygulama açılamadı: ${h.message}` }));
});
