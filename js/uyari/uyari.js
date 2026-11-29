// Saatli notlar için uyarı (yalnız uygulama açıkken). Her etkinlik için bir kez gösterilir.
import { etkinlikler } from '../ortak/etkinlikler.js';
import { bildirimGoster } from '../ortak/bildirim.js';
import { bugun, gunEkle } from '../ortak/tarih.js';

const ANAHTAR = 'uyari-gosterilen';
const SONRA_MS = 60 * 60000; // olaydan 1 saat sonrasına kadar hâlâ uyarır
let gosterilen = new Set(JSON.parse(localStorage.getItem(ANAHTAR) || '[]'));

export function baslat() {
  // Tarayıcı izni yalnız bir tıklamadan sonra istenebilir
  if ('Notification' in window && Notification.permission === 'default') {
    document.addEventListener('click', () => Notification.requestPermission(), { once: true });
  }
  kontrol();
  setInterval(kontrol, 30000);
}

export function kontrol() {
  const simdi = Date.now();
  const b = bugun();
  for (const e of etkinlikler(b, gunEkle(b, 1))) {
    if (!e.saat || e.hazir || e.yapildi || gosterilen.has(e.anahtar)) continue;
    const olay = new Date(`${e.tarih}T${e.saat}`).getTime();
    const alarm = olay - (e.uyari || 0) * 60000;
    if (simdi >= alarm && simdi < olay + SONRA_MS) {
      gosterilen.add(e.anahtar);
      kaydet(gunEkle(b, -1));
      bildir(e);
    }
  }
}

function bildir(e) {
  const metin = [e.tarih === bugun() ? `Bugün ${e.saat}` : `Yarın ${e.saat}`, e.aciklama].filter(Boolean).join(' · ');
  bildirimGoster(`⏰ ${e.baslik}`, metin, 0);
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(e.baslik, { body: metin, tag: e.anahtar });
  }
}

// Eski kayıtları temizleyip saklar (anahtarın son parçası tarih)
function kaydet(enEski) {
  gosterilen = new Set([...gosterilen].filter(a => a.split('|').pop() >= enEski));
  localStorage.setItem(ANAHTAR, JSON.stringify([...gosterilen]));
}
