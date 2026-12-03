// Tutarı girilmedi / Bugün / Geciken / Yaklaşanlar (sonraki 7 gün). Telefonda küçültülebilir.
import { el } from '../ortak/dom.js';
import { etkinlikler, gecikenler, gunlereGore, eksikTutarlar } from '../ortak/etkinlikler.js';
import { kalem } from '../ortak/kalem.js';
import { gorunsun } from '../filtre/filtre.js';
import { bugun, gunEkle, gunFarki, kalanYazi, kisaOkunur } from '../ortak/tarih.js';
import { formAc } from './form.js';

const YAKIN_GUN = 7;
let kok;
let kucuk = localStorage.getItem('liste-kucuk') === '1';

export function kur(k) { kok = k; }

function katla() {
  kucuk = !kucuk;
  localStorage.setItem('liste-kucuk', kucuk ? '1' : '0');
  ciz();
}

export function ciz() {
  const b = bugun();
  const bugunler = etkinlikler(b, b).filter(gorunsun);
  const gec = gecikenler(b).filter(gorunsun);
  const eksik = eksikTutarlar(b).filter(gorunsun);
  // Tatil gibi aralıklı notlar yaklaşanlarda yalnız bir kez (bugün sürüyorsa hiç) görünür
  const goruldu = new Set(bugunler.filter(e => e.son).map(e => e.notId));
  const yakin = gunlereGore(etkinlikler(gunEkle(b, 1), gunEkle(b, YAKIN_GUN))
    .filter(e => gorunsun(e) && (!e.son || (!goruldu.has(e.notId) && goruldu.add(e.notId)))));
  const yarin = gunEkle(b, 1);

  const yakinBolum = [...yakin].map(([t, liste]) => {
    const fark = gunFarki(b, t);
    return [
      el('h4', {}, t === yarin ? 'Yarın' : kisaOkunur(t),
        t === yarin ? null : el('span', { class: `kalan${fark <= 3 ? ' yakin' : ''}` }, kalanYazi(fark))),
      el('ul', { class: 'kalemler' }, liste.map(e => kalem(e, formAc))),
    ];
  });

  kok.classList.toggle('kucuk', kucuk);
  kok.replaceChildren(
    el('div', { class: 'alan-ust' },
      el('h2', {}, 'Bugün', el('span', { class: 'sayac' }, bugunler.length + gec.length || '')),
      el('button', { type: 'button', class: 'kucuk katla', onclick: katla }, kucuk ? 'Göster' : 'Küçült')),
    el('div', { class: 'liste-govde' },
      // Günü geçmiş ama tutarı girilmemiş maaş / kredi kartı
      eksik.length ? [
        el('h3', { class: 'geciken' }, 'Tutarı girilmedi'),
        el('ul', { class: 'kalemler' }, eksik.map(e => kalem(e, formAc, { tarihGoster: true }))),
      ] : null,
      bugunler.length
        ? el('ul', { class: 'kalemler' }, bugunler.map(e => kalem(e, formAc)))
        : el('p', { class: 'bos' }, 'Bugün için not yok.'),
      gec.length ? [
        el('h3', { class: 'geciken' }, 'Geciken'),
        el('ul', { class: 'kalemler' }, gec.map(e => kalem(e, formAc, { tarihGoster: true }))),
      ] : null,
      el('h3', { class: 'yaklasan-baslik' }, 'Yaklaşanlar'),
      yakinBolum.length ? yakinBolum : el('p', { class: 'bos' }, `Önümüzdeki ${YAKIN_GUN} günde not yok.`),
    ),
  );
}
