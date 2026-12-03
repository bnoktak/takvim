// Telefonda (GitHub Pages) uygulama dosyalarını saklar → internetsiz de açılır. Yerel sürümde (localhost) kullanılmaz.
// Önce internetten taze dosya (gelirse saklanan güncellenir), gelmezse saklanan. Sürüm numarası gerekmez.
// Yeni dosya eklenince DOSYALAR'a da ekle (test/pwa.test.js kontrol eder).
const ONBELLEK = 'takvim-v1';
const BEKLE_MS = 4000;

const DOSYALAR = [
  './',
  'manifest.webmanifest',
  'simge/takvim.png',
  'simge/takvim-180.png',
  'simge/takvim-192.png',
  'simge/takvim-512.png',
  'css/stil.css',
  'js/arama/ara.js',
  'js/arama/kutu.js',
  'js/ekran/daralt.js',
  'js/ekran/form.js',
  'js/ekran/gun.js',
  'js/ekran/hafta.js',
  'js/ekran/kiloGrafik.js',
  'js/ekran/kisayol.js',
  'js/ekran/liste.js',
  'js/ekran/ozet.js',
  'js/ekran/takvim.js',
  'js/ekran/ust.js',
  'js/ekran/yil.js',
  'js/esleme/birlestir.js',
  'js/esleme/esleme.js',
  'js/esleme/github.js',
  'js/esleme/kanal.js',
  'js/esleme/pencere.js',
  'js/google/aktar.js',
  'js/google/olaylar.js',
  'js/gym/gym.js',
  'js/filtre/filtre.js',
  'js/ozet/gymHesap.js',
  'js/ekran/ozetGym.js',
  'js/ekran/ozetListe.js',
  'js/ekran/ozetParca.js',
  'js/ekran/ozetYil.js',
  'js/ekran/paraGrafik.js',
  'js/ozet/yilHesap.js',
  'js/gym/satir.js',
  'js/gym/pencere.js',
  'js/gym/formAlani.js',
  'js/google/pencere.js',
  'js/kayit/depo.js',
  'js/kayit/dosya.js',
  'js/kayit/surum.js',
  'js/kayit/yedek.js',
  'js/kayit/yerel.js',
  'js/main.js',
  'js/ortak/bildirim.js',
  'js/ortak/dom.js',
  'js/ortak/durum.js',
  'js/ortak/etkinlikler.js',
  'js/ortak/kalem.js',
  'js/ortak/ortam.js',
  'js/ortak/para.js',
  'js/ortak/sor.js',
  'js/ortak/tarih.js',
  'js/ortak/tasi.js',
  'js/ortak/turler.js',
  'js/ozelgunler/hicri.js',
  'js/ozelgunler/ozelgunler.js',
  'js/ozet/hesap.js',
  'js/tekrar/tekrar.js',
  'js/uyari/uyari.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(ONBELLEK).then(c => c.addAll(DOSYALAR.map(d => new Request(d, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(adlar => Promise.all(adlar.filter(a => a.startsWith('takvim-') && a !== ONBELLEK).map(a => caches.delete(a))))
    .then(() => self.clients.claim()));
});

async function getir(istek) {
  const c = await caches.open(ONBELLEK);
  const anahtar = istek.mode === 'navigate' ? './' : istek;
  const ag = fetch(istek, { cache: 'no-cache' }).then(y => {
    if (y.ok) c.put(anahtar, y.clone());
    return y;
  });
  const sure = new Promise(coz => setTimeout(coz, BEKLE_MS));
  const y = await Promise.race([ag.catch(() => null), sure]);
  return y || (await c.match(anahtar, { ignoreSearch: true })) || ag;
}

self.addEventListener('fetch', e => {
  const istek = e.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return; // GitHub istekleri dokunulmaz
  e.respondWith(getir(istek));
});
