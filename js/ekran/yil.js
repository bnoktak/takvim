// Yıl görünümü: 12 küçük ay. Notlu günler renkli noktalı; aya ya da güne tıklayınca ay görünümüne geçer.
import { el } from '../ortak/dom.js';
import * as durum from '../ortak/durum.js';
import { etkinlikler, gunlereGore } from '../ortak/etkinlikler.js';
import { gorunsun } from '../filtre/filtre.js';
import { yap, gunEkle, haftaGunu, aydakiGun, bugun, okunur, AYLAR, GUNLER_KISA } from '../ortak/tarih.js';

export function yilIzgara(y) {
  const gunler = gunlereGore(etkinlikler(yap(y, 1, 1), yap(y, 12, 31)).filter(gorunsun));
  const { secili } = durum.al();
  const bugunT = bugun();
  const ayaGit = (a, t) => durum.degistir({ gorunum: 'ay', ay: yap(y, a, 1).slice(0, 7), ...(t ? { secili: t } : {}) });

  const aylar = AYLAR.map((ad, i) => {
    const a = i + 1;
    const ilk = yap(y, a, 1);
    const izgara = el('div', { class: 'mini-izgara' },
      GUNLER_KISA.map(g => el('span', { class: 'mini-gun-adi' }, g[0])),
      Array.from({ length: haftaGunu(ilk) - 1 }, () => el('span', { class: 'mini-gun bos-gun' })));
    for (let g = 0; g < aydakiGun(y, a); g++) {
      const t = gunEkle(ilk, g);
      const liste = gunler.get(t) || [];
      const ilkNot = liste.find(e => !e.hazir) || liste[0];
      const sinif = ['mini-gun', haftaGunu(t) >= 6 && 'haftasonu', liste.some(e => e.resmi) && 'tatil', liste.some(e => e.yarim) && 'yarim-tatil',
        ilkNot && `dolu tur-${ilkNot.tur} ${ilkNot.renk || ""}`, t === bugunT && 'bugun', t === secili && 'secili'].filter(Boolean).join(' ');
      izgara.append(el('button', {
        type: 'button', class: sinif,
        title: [okunur(t), ...liste.map(e => e.baslik)].join('\n'),
        onclick: () => ayaGit(a, t),
      }, g + 1));
    }
    return el('div', { class: `mini-ay${bugunT.slice(0, 7) === ilk.slice(0, 7) ? ' bu-ay' : ''}` },
      el('button', { type: 'button', class: 'mini-ay-baslik', onclick: () => ayaGit(a) }, ad),
      izgara);
  });
  return el('div', { class: 'yil-izgara' }, aylar);
}
