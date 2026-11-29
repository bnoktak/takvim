// Geniş ekranda sol (Bugün/Yaklaşanlar) ve sağ (seçili gün) sütunu ince şeride daraltma.
// Seçim bu cihazda hatırlanır. Diğer ekranlar çizildikten sonra düğmeleri ekler.
import { el } from '../ortak/dom.js';

const SUTUNLAR = [['liste', 'sol', 'Bugün ve yaklaşanlar'], ['gun', 'sag', 'Seçili gün']];
const ANAHTAR = 'daraltilan-sutunlar';
let kok;
let dar = new Set(JSON.parse(localStorage.getItem(ANAHTAR) || '[]'));

export function kur(k) { kok = k; }

function degistir(id) {
  dar.has(id) ? dar.delete(id) : dar.add(id);
  localStorage.setItem(ANAHTAR, JSON.stringify([...dar]));
  ciz();
}

export function ciz() {
  for (const [id, yan, ad] of SUTUNLAR) {
    const bolum = document.getElementById(id);
    const kapali = dar.has(id);
    kok.classList.toggle(`${id}-dar`, kapali);
    bolum.classList.toggle('dar', kapali);
    bolum.dataset.ad = ad;
    bolum.querySelector(':scope > .daralt')?.remove();
    const ok = (yan === 'sol') === kapali ? '›' : '‹';
    bolum.prepend(el('button', {
      type: 'button', class: `daralt ${yan}`, title: kapali ? `${ad}: aç` : `${ad}: daralt`,
      'aria-expanded': String(!kapali), onclick: e => { e.stopPropagation(); degistir(id); },
    }, ok));
    bolum.onclick = kapali ? () => degistir(id) : null; // daralmış şeridin tamamı tıklanır
  }
}
