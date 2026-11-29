// Klavye kısayolları. Yazı yazılırken, bir pencere açıkken ya da Ctrl/Alt ile basılınca çalışmaz.
import * as durum from '../ortak/durum.js';
import { kaydir, bugunGit } from './takvim.js';
import { formAc } from './form.js';

// Menüde gösterilen liste
export const KISAYOLLAR = [
  ['N', 'Seçili güne yeni not'],
  ['← →', 'Önceki / sonraki (ay, hafta ya da yıl)'],
  ['T', 'Bugüne dön'],
  ['H A Y Ö', 'Hafta / Ay / Yıl / Özet'],
];

const GORUNUM = { h: 'hafta', a: 'ay', y: 'yil', 'ö': 'ozet' };

function yaziyor(e) {
  const h = e.target;
  return h.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(h.tagName);
}

function tus(e) {
  if (e.ctrlKey || e.altKey || e.metaKey || (e.repeat && e.key.length === 1)) return;
  if (yaziyor(e) || document.querySelector('dialog[open]')) return;
  const k = e.key.toLocaleLowerCase('tr');
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    kaydir(e.key === 'ArrowRight' ? 1 : -1);
  } else if (k === 'n') {
    formAc({ tarih: durum.al().secili });
  } else if (k === 't') {
    bugunGit();
  } else if (GORUNUM[k]) {
    durum.degistir({ gorunum: GORUNUM[k] });
  } else return;
  e.preventDefault();
}

export function baslat() {
  document.addEventListener('keydown', tus);
}
