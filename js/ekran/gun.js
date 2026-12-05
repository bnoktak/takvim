// Seçili günün notları ve "Not ekle" düğmesi. Gün değişince notlar sırayla belirir.
// Notların sırası değiştirilebilir: bilgisayarda not başka notun üstüne sürüklenir, dokunmatikte ▲▼.
import { el } from '../ortak/dom.js';
import * as durum from '../ortak/durum.js';
import { etkinlikler } from '../ortak/etkinlikler.js';
import { gorunsun } from '../filtre/filtre.js';
import { kalem } from '../ortak/kalem.js';
import { bugun, gunFarki, kalanYazi, okunur } from '../ortak/tarih.js';
import { formAc } from './form.js';
import { siralanir } from '../ortak/tasi.js';
import * as depo from '../kayit/depo.js';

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
      ? el('ul', { class: `kalemler${akis ? ' akis' : ''}` }, liste.map((e, i) => satir(e, i, liste, secili)))
      : el('p', { class: 'bos' }, 'Bu güne not yok.'),
  );
}

// Sıralanabilen satır (hazır günler sabit, en üstte)
function satir(e, i, liste, tarih) {
  const li = kalem(e, formAc, { sira: i });
  const idler = liste.filter(x => !x.hazir).map(x => x.notId);
  if (e.hazir || idler.length < 2) return li;
  const yer = idler.indexOf(e.notId);
  const koy = (id, hedef) => { // id'yi idler içinde hedef konumuna koy
    const yeni = idler.filter(x => x !== id);
    yeni.splice(hedef, 0, id);
    depo.siraYaz(yeni);
  };
  for (const [k, f] of Object.entries(siralanir(tarih, (id, alta) => {
    const yeni = idler.filter(x => x !== id);
    yeni.splice(yeni.indexOf(e.notId) + (alta ? 1 : 0), 0, id);
    if (id !== e.notId) depo.siraYaz(yeni);
  }))) li[k] = f;
  li.append(el('span', { class: 'sira-ok' },
    el('button', { type: 'button', class: 'kucuk', 'aria-label': 'Yukarı', disabled: yer === 0, onclick: () => koy(e.notId, yer - 1) }, '▲'),
    el('button', { type: 'button', class: 'kucuk', 'aria-label': 'Aşağı', disabled: yer === idler.length - 1, onclick: () => koy(e.notId, yer + 1) }, '▼')));
  return li;
}
