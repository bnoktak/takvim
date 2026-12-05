// Takvim alanı: üst çubuk (gezinme, Ay/Yıl/Özet) + ay görünümü (6 hafta x 7 gün, Pazartesi başlar).
// Yıl yil.js'de, özet ozet.js'de. kaydir/bugunGit klavye kısayollarında da kullanılır. Güne sağ tık → o güne yeni not.
import { el } from '../ortak/dom.js';
import * as durum from '../ortak/durum.js';
import { etkinlikler, gunlereGore } from '../ortak/etkinlikler.js';
import { gorunsun } from '../filtre/filtre.js';
import { suruklenir, birakilir } from '../ortak/tasi.js';
import { yap, parcala, gunEkle, haftaGunu, bugun, okunur, AYLAR, GUNLER_KISA } from '../ortak/tarih.js';
import { TURLER } from '../ortak/turler.js';
import { yilIzgara } from './yil.js';
import { ozetGorunum } from './ozet.js';
import { formAc } from './form.js';

let kok;
let yon = 0;            // son kaydırma yönü: 1 ileri, -1 geri (geçiş hareketi için)
let oncekiGorunus = null;
let oncekiSecili = null;

// Fare tekeri: bir hareket = bir ay (yıl görünümünde bir yıl). Sürekli çevirmede en fazla ~0,4 sn'de bir geçiş.
const ARA_MS = 250;
const EN_HIZLI_MS = 400;
let sonOlay = 0;
let sonGecis = 0;

function teker(e) {
  if (Math.abs(e.deltaY) < Math.abs(e.deltaX) || e.deltaY === 0) return;
  e.preventDefault();
  const simdi = Date.now();
  const yeniHareket = simdi - sonOlay > ARA_MS;
  sonOlay = simdi;
  if (!yeniHareket && simdi - sonGecis < EN_HIZLI_MS) return;
  sonGecis = simdi;
  kaydir(e.deltaY > 0 ? 1 : -1);
}

// Telefonda sağa/sola kaydırma: takvim parmağı izler (Ay'da yandaki ay da görünür); yeterince kaydırılınca
// önceki/sonraki ay (yılda yıl) gelir, az kaydırılınca yerine döner. Yana kayan tablo ve grafiklerde çalışmaz.
let dokunus = null, suruklendi = false;
const ESIK = 0.22; // genişliğin bu oranı kadar kaydırınca geçer
function dokunBasla(e) {
  const t = e.touches[0];
  const icerik = kok.lastElementChild;
  dokunus = e.touches.length === 1 && icerik && !e.target.closest('.ozet-tablo-kap, .para-grafik, input, textarea, .alan-ust')
    ? { x: t.clientX, y: t.clientY, icerik, yatay: null, dx: 0 } : null;
}
function komsuEkle(d) {
  if (durum.al().gorunum !== 'ay') return;
  const [y, a] = durum.al().ay.split('-').map(Number);
  for (const n of [-1, 1]) {
    const toplam = y * 12 + (a - 1) + n;
    const k = ayIzgara(Math.floor(toplam / 12), (toplam % 12) + 1, durum.al().secili);
    k.classList.add('komsu', n < 0 ? 'komsu-once' : 'komsu-sonra');
    k.setAttribute('aria-hidden', 'true');
    d.icerik.append(k);
  }
}
function dokunHareket(e) {
  const d = dokunus;
  if (!d) return;
  if (e.touches.length > 1) { birak(d, 0); dokunus = null; return; } // iki parmak: yakınlaştırma
  const t = e.touches[0], dx = t.clientX - d.x, dy = t.clientY - d.y;
  if (d.yatay === null) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    d.yatay = Math.abs(dx) > Math.abs(dy);
    if (!d.yatay) { dokunus = null; return; }
    d.icerik.classList.remove('kay-ileri', 'kay-geri', 'solarak');
    d.icerik.classList.add('surukle');
    komsuEkle(d);
  }
  e.preventDefault();
  d.dx = dx;
  d.icerik.style.transform = `translateX(${dx}px)`;
}
// n: 0 = yerine dön, ±1 = önceki/sonraki
function birak(d, n) {
  const g = d.icerik.offsetWidth + 16;
  d.icerik.style.transition = 'transform .22s ease-out';
  d.icerik.style.transform = `translateX(${-n * g}px)`;
  setTimeout(() => {
    if (n) { suruklendi = true; kaydir(n); return; }
    d.icerik.style.transition = d.icerik.style.transform = '';
    d.icerik.classList.remove('surukle');
    d.icerik.querySelectorAll(':scope > .komsu').forEach(k => k.remove());
  }, 220);
}
function dokunBitir() {
  const d = dokunus;
  dokunus = null;
  if (!d?.yatay) return;
  birak(d, Math.abs(d.dx) > d.icerik.offsetWidth * ESIK ? (d.dx < 0 ? 1 : -1) : 0);
}

export function kur(k) {
  kok = k;
  kok.addEventListener('wheel', teker, { passive: false });
  kok.addEventListener('touchstart', dokunBasla, { passive: true });
  kok.addEventListener('touchmove', dokunHareket, { passive: false });
  kok.addEventListener('touchend', dokunBitir, { passive: true });
  kok.addEventListener('touchcancel', dokunBitir, { passive: true });

}

// Yıl adımı: Yıl görünümü ya da Özet › Yıl
const yilMi = () => durum.al().gorunum === 'yil' || (durum.al().gorunum === 'ozet' && durum.al().ozetYil);

// Bir adım ileri/geri: yılda bir yıl, diğerlerinde bir ay
export function kaydir(n) {
  n = yilMi() ? n * 12 : n;
  yon = Math.sign(n);
  const [y, a] = durum.al().ay.split('-').map(Number);
  const toplam = y * 12 + (a - 1) + n;
  durum.degistir({ ay: yap(Math.floor(toplam / 12), (toplam % 12) + 1, 1).slice(0, 7) });
}

export function bugunGit() {
  const b = bugun();
  const ay = b.slice(0, 7);
  const simdiki = durum.al().ay;
  yon = ay > simdiki ? 1 : ay < simdiki ? -1 : 0;
  durum.degistir({ secili: b, ay });
}

function ustCubuk(y, a) {
  const yil = yilMi();
  const adim = yil ? 'yıl' : 'ay';
  const gorunumDugme = (deger, ad) => el('button', {
    type: 'button', class: durum.al().gorunum === deger ? 'etkin' : null,
    onclick: () => durum.degistir({ gorunum: deger }),
  }, ad);
  return el('div', { class: 'alan-ust' },
    el('button', { type: 'button', class: 'kucuk', 'aria-label': `Önceki ${adim}`, onclick: () => kaydir(-1) }, '‹'),
    el('h2', { class: 'ay-adi' }, yil ? String(y) : `${AYLAR[a - 1]} ${y}`),
    el('button', { type: 'button', class: 'kucuk', 'aria-label': `Sonraki ${adim}`, onclick: () => kaydir(1) }, '›'),
    el('div', { class: 'gorunum-sec bugun-dugme' }, gorunumDugme('ay', 'Ay'), gorunumDugme('yil', 'Yıl'), gorunumDugme('ozet', 'Özet')),
    el('button', { type: 'button', class: 'kucuk', onclick: bugunGit }, 'Bugün'));
}

export function ciz() {
  const { ay, secili, gorunum } = durum.al();
  const [y, a] = ay.split('-').map(Number);
  const icerik = gorunum === 'yil' ? yilIzgara(y) : gorunum === 'ozet' ? ozetGorunum(y, a) : ayIzgara(y, a, secili);

  // Geçiş hareketi yalnız görünen ay/yıl değişince
  const gorunus = gorunum === 'yil' ? `yil|${y}` : yilMi() ? `ozet-yil|${y}` : `${gorunum}|${ay}`;
  if (oncekiGorunus && gorunus !== oncekiGorunus && !suruklendi) {
    const ayniTur = oncekiGorunus.split('|')[0] === gorunus.split('|')[0];
    icerik.classList.add(ayniTur && yon ? (yon > 0 ? 'kay-ileri' : 'kay-geri') : 'solarak');
  }
  oncekiGorunus = gorunus;
  oncekiSecili = secili;
  yon = 0; suruklendi = false;
  kok.replaceChildren(ustCubuk(y, a), icerik);
}

// Çift tık kendimiz sayılır: ilk tıkta takvim yeniden çizildiği için tarayıcının dblclick'i gelmez.
// Aynı güne 400 ms içinde ikinci tık → o günün notları sırayla açılır (pencerede tekerle ileri/geri).
const CIFT_TIK_MS = 400;
let sonTik = { t: null, an: 0 };
function ciftTik(t, kaynak) {
  const simdi = Date.now();
  const cift = sonTik.t === t && simdi - sonTik.an < CIFT_TIK_MS;
  sonTik = cift ? { t: null, an: 0 } : { t, an: simdi };
  if (!cift) return false;
  const liste = etkinlikler(t, t).filter(x => !x.hazir && gorunsun(x)).map(x => x.notId);
  if (liste.length) formAc({ notId: liste[0], tarih: t, liste, kaynak });
  return true;
}

// Gelir/Gider etiketinin başında silik kategori (Diğer ve başlıkla aynıysa yazılmaz): "Kredi TEB"; dar hücre için kısaltmalar
const KAT_KISA = { kart: 'KK' };
function katOnek(e) {
  const k = e.kategori && e.kategori !== 'diger' ? KAT_KISA[e.kategori] ?? TURLER[e.tur].kategoriler?.[e.kategori] : null;
  return k && k.toLocaleLowerCase('tr') !== e.baslik.toLocaleLowerCase('tr') ? el('span', { class: 'kisa-kat' }, `${k} `) : null;
}

function ayIzgara(y, a, secili) {
  const ilk = yap(y, a, 1);
  const bas = gunEkle(ilk, -(haftaGunu(ilk) - 1));
  const gunler = gunlereGore(etkinlikler(bas, gunEkle(bas, 41)).filter(gorunsun));
  const bugunT = bugun();
  const yeniSecim = oncekiSecili !== null && oncekiSecili !== secili;

  const izgara = el('div', { class: 'izgara' }, GUNLER_KISA.map((g, i) => el('div', { class: i >= 5 ? 'gun-adi haftasonu' : 'gun-adi' }, g)));
  for (let i = 0; i < 42; i++) {
    const t = gunEkle(bas, i);
    const liste = gunler.get(t) || [];
    const disari = parcala(t).a !== a;
    const sinif = ['hucre', disari && 'disari', haftaGunu(t) >= 6 && 'haftasonu', t === bugunT && 'bugun',
      t === secili && 'secili', t === secili && yeniSecim && 'yeni-secim', liste.some(e => e.resmi) && 'tatil', liste.some(e => e.yarim) && 'yarim-tatil'].filter(Boolean).join(' ');
    // Konum, takvim yeniden çizilmeden önce alınır (pencere o günden büyüyerek açılsın)
    const sec = ev => { if (!ciftTik(t, ev?.currentTarget.getBoundingClientRect())) durum.degistir(disari ? { secili: t, ay: t.slice(0, 7) } : { secili: t }); };
    izgara.append(el('div', {
      class: sinif, role: 'button', tabindex: '0', 'data-tarih': t, 'aria-label': `${okunur(t)}, ${liste.length} not`,
      onclick: sec,
      oncontextmenu: e => { e.preventDefault(); const kaynak = e.currentTarget.getBoundingClientRect(); sec(); formAc({ tarih: t, kaynak }); },
      onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(); } },
      ...birakilir(t),
    },
      el('span', { class: 'hucre-ust' },
        el('span', { class: 'sayi' }, parcala(t).g),
        t === bugunT ? el('span', { class: 'bugun-etiket' }, 'Bugün') : null),
      el('span', { class: 'basliklar' },
        liste.slice(0, 3).map(e => el('span', {
          class: `kisa tur-${e.tur} ${e.renk || ''}${e.yapildi ? ' yapildi' : ''}${e.onemli ? ' onemli' : ''}`, title: e.baslik, ...suruklenir(e),
        }, e.hazir ? null : el('span', { class: 'kisa-simge', 'aria-hidden': 'true' }, TURLER[e.tur].simge), katOnek(e), e.yas != null ? `${e.baslik} (${e.yas})` : e.gym?.programAd ? `${e.baslik} · ${e.gym.programAd}` : e.baslik)),
        liste.length > 3 ? el('span', { class: 'fazla' }, `+${liste.length - 3}`) : null),
      el('span', { class: 'noktalar' }, liste.slice(0, 4).map(e => el('span', { class: `nokta tur-${e.tur} ${e.renk || ''}${e.yapildi ? ' yapildi' : ''}` }))),
    ));
  }
  return izgara;
}
