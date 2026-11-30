// Başlık ve menü: yedek al/yükle, eşleme, hazır günleri göster/gizle, uygulamayı kapat.
import { el } from '../ortak/dom.js';
import { sor } from '../ortak/sor.js';
import { bildirimGoster } from '../ortak/bildirim.js';
import * as depo from '../kayit/depo.js';
import { yedekAl, yedekYukle } from '../kayit/yedek.js';
import { OZEL_GUN_LISTESI } from '../ozelgunler/ozelgunler.js';
import { KISAYOLLAR } from './kisayol.js';
import { YEREL_SUNUCU } from '../ortak/ortam.js';
import * as esleme from '../esleme/pencere.js';
import * as google from '../google/pencere.js';
import * as gym from '../gym/pencere.js';
import { kutucuklar } from '../filtre/filtre.js';

let kok;
let dosyaSecici;

export function kur(k) {
  kok = k;
  dosyaSecici = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: yukle });
  // Menü dışına tıklayınca kapanır
  document.addEventListener('click', e => { if (!e.target.closest('details.menu')) menuKapat(); });
}

async function yukle(e) {
  const dosya = e.target.files[0];
  e.target.value = '';
  if (!dosya) return;
  const evet = await sor('Yedek yüklenince şu anki tüm notların yerini alır. Devam edilsin mi?', [
    { ad: 'Yükle', deger: true, tehlike: true }, { ad: 'Vazgeç', deger: null }]);
  if (!evet) return;
  try {
    await yedekYukle(dosya);
    bildirimGoster('Yedek yüklendi.');
  } catch (h) {
    bildirimGoster('Yedek yüklenemedi', h.message, 0);
  }
}

// Arka plandaki sunucuyu kapatır (kayıtlar bitince); sonra sekme kapatılabilir
async function kapat() {
  const evet = await sor('Takvim kapatılsın mı? Yeniden açmak için masaüstündeki Takvim simgesine tıkla.', [
    { ad: 'Kapat', deger: true }, { ad: 'Vazgeç', deger: null }]);
  if (!evet) return;
  try {
    await fetch('/api/kapat', { method: 'POST' });
    document.body.replaceChildren(el('p', { class: 'kapandi' }, 'Takvim kapatıldı. Bu sekmeyi kapatabilirsin.'));
  } catch {
    bildirimGoster('Kapatılamadı', 'Uygulama zaten kapalı olabilir.', 0);
  }
}

function menuKapat() { kok.querySelector('details.menu')?.removeAttribute('open'); }

export function ciz() {
  const ay = depo.ayarlar();
  const gizliAdlar = OZEL_GUN_LISTESI.filter(o => ay.gizliOzelGunler.includes(o.id)).map(o => o.ad);
  const islem = (ad, f) => el('button', { type: 'button', onclick: () => { menuKapat(); f(); } }, ad);
  const ayar = (ad, f) => el('button', { type: 'button', onclick: f }, ad); // menü açık kalır
  const acikti = !!kok.querySelector('details.menu')?.open; // ayar değişince yeniden çizilir: açık kalsın

  const arama = kok.querySelector('.arama'); // arama kutusu (js/arama/kutu.js) yerinde kalır
  kok.replaceChildren(...[
    el('h1', {}, 'Takvim'),
    arama,
    kutucuklar(),
    el('details', { class: acikti ? 'menu kal' : 'menu', open: acikti },
      el('summary', { 'aria-label': 'Menü' }, '☰ Menü'),
      el('div', { class: 'menu-icerik' },
        islem('Gym programı', gym.ac),
        el('hr'),
        islem('Yedek al', () => yedekAl().then(
          yer => bildirimGoster('Yedek alındı', yer),
          h => bildirimGoster('Yedek alınamadı', h.message, 0))),
        islem('Yedekten yükle', () => dosyaSecici.click()),
        islem('Eşleme (telefon)', esleme.ac),
        islem('Google Takvim', google.ac),
        el('hr'),
        ayar(ay.ozelGunlerGizli ? 'Hazır günleri göster' : 'Hazır günlerin hepsini gizle',
          () => depo.ayarGuncelle({ ozelGunlerGizli: !ay.ozelGunlerGizli })),
        gizliAdlar.length
          ? ayar(`Gizlenenleri geri getir (${gizliAdlar.length})`, () => {
            depo.ayarGuncelle({ gizliOzelGunler: [] });
            bildirimGoster('Geri getirildi', gizliAdlar.join(', '));
          })
          : null,
        el('hr'),
        el('div', { class: 'kisayollar', tabindex: 0 }, '⌨️ Klavye kısayolları',
          el('div', { class: 'kisayol-liste' }, KISAYOLLAR.map(([tus, ne]) => el('div', {}, el('kbd', {}, tus), ne)))),
        YEREL_SUNUCU ? el('hr') : null,
        YEREL_SUNUCU ? islem('Uygulamayı kapat', kapat) : null,
      )),
    dosyaSecici,
  ].filter(Boolean));
}
