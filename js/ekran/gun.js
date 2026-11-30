// Seçili günün notları ve "Not ekle" düğmesi. Gün değişince notlar sırayla belirir.
import { el } from '../ortak/dom.js';
import * as durum from '../ortak/durum.js';
import { etkinlikler } from '../ortak/etkinlikler.js';
import { gorunsun } from '../filtre/filtre.js';
import { kalem } from '../ortak/kalem.js';
import { bugun, gunFarki, kalanYazi, okunur } from '../ortak/tarih.js';
import { formAc } from './form.js';

let kok;
let oncekiSecili = null;

export function kur(k) { kok = k; }

export function ciz() {
  const { secili } = durum.al();
  const liste = etkinlikler(secili, secili).filter(gorunsun);
  const fark = gunFarki(bugun(), secili);
  const akis = secili !== oncekiSecili;
  oncekiSecili = secili;
  kok.replaceChildren(
    el('div', { class: 'alan-ust' },
      el('div', { class: 'gun-baslik' },
        el('h2', {}, okunur(secili)),
        el('span', {}, el('span', { class: `kalan${fark === 0 ? ' yakin' : fark < 0 ? ' gecmis' : ''}` }, kalanYazi(fark)))),
      el('button', { type: 'button', class: 'ana', onclick: ev => formAc({ tarih: secili, kaynak: ev.currentTarget.getBoundingClientRect() }) }, '+ Not ekle')),
    liste.length
      ? el('ul', { class: `kalemler${akis ? ' akis' : ''}` }, liste.map((e, i) => kalem(e, formAc, { sira: i })))
      : el('p', { class: 'bos' }, 'Bu güne not yok.'),
  );
}
