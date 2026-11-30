// Yıl özeti: 12 ayın gelir/gider çubuk grafiği (ay başına yan yana iki çubuk). Tutarı girilmemiş kalemlerin
// tahmini çubuğun üstünde soluk parça olarak gösterilir. Üstüne gelince o ayın rakamları.
import { el } from '../ortak/dom.js';
import { AYLAR } from '../ortak/tarih.js';
import { PARA } from './ozetParca.js';

const KISA = new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 });
const G = 960, Y = 240, SOL = 46, SAG = 8, UST = 12, ALT = 24;

// aylar: [{ ay, gelir, gider, tahminGelir, tahminGider }] ×12
export function paraGrafik(aylar) {
  const enCok = Math.max(1, ...aylar.flatMap(a => [a.gelir + a.tahminGelir, a.gider + a.tahminGider]));
  const y = v => UST + (1 - v / enCok) * (Y - UST - ALT);
  const dilim = (G - SOL - SAG) / 12, bw = Math.min(16, dilim * 0.32), ara = 2;
  const cubuk = (x, deger, tahmin, sinif) => {
    const h = Y - ALT - y(deger), th = y(deger) - y(deger + tahmin);
    return (deger ? `<rect class="pg-${sinif}" x="${x}" y="${y(deger)}" width="${bw}" height="${h}" rx="2"/>` : '')
      + (tahmin ? `<rect class="pg-${sinif} pg-tahmin" x="${x}" y="${y(deger + tahmin)}" width="${bw}" height="${Math.max(th - (deger ? 1 : 0), 0)}" rx="2"/>` : '');
  };
  const izgara = [0, 0.5, 1].map(o => `<line class="kg-izgara" x1="${SOL}" x2="${G - SAG}" y1="${y(o * enCok)}" y2="${y(o * enCok)}"/>`
    + `<text class="kg-eksen" x="${SOL - 6}" y="${y(o * enCok) + 4}" text-anchor="end">${KISA.format(o * enCok)}</text>`).join('');
  const sutunlar = aylar.map((a, i) => {
    const orta = SOL + dilim * i + dilim / 2;
    return cubuk(orta - bw - ara / 2, a.gelir, a.tahminGelir, 'gelir') + cubuk(orta + ara / 2, a.gider, a.tahminGider, 'gider')
      + `<text class="kg-eksen" x="${orta}" y="${Y - 6}" text-anchor="middle">${AYLAR[i].slice(0, 3)}</text>`
      + `<rect class="pg-alan" data-i="${i}" x="${SOL + dilim * i}" y="${UST}" width="${dilim}" height="${Y - UST - ALT}"/>`;
  }).join('');

  const kutu = el('div', { class: 'kilo-grafik para-grafik' });
  kutu.innerHTML = `<svg viewBox="0 0 ${G} ${Y}" role="img" aria-label="Aylık gelir ve gider grafiği">${izgara}${sutunlar}</svg>`;
  const ipucu = el('div', { class: 'kg-ipucu', hidden: true });
  kutu.prepend(el('div', { class: 'pg-lejant' },
    el('span', { class: 'pg-l-gelir' }, 'Gelir'), el('span', { class: 'pg-l-gider' }, 'Gider'), el('span', { class: 'pg-l-tahmin' }, '~ tahmin')));
  kutu.append(ipucu);

  const svg = kutu.querySelector('svg');
  const yaz = (v, t) => `${PARA.format(v)}${t ? ` (+~${PARA.format(t)})` : ''}`;
  svg.addEventListener('pointermove', e => {
    const alan = e.target.closest?.('.pg-alan');
    if (!alan) { ipucu.hidden = true; return; }
    const i = Number(alan.dataset.i), a = aylar[i];
    ipucu.textContent = `${AYLAR[i]}: gelir ${yaz(a.gelir, a.tahminGelir)} · gider ${yaz(a.gider, a.tahminGider)}`;
    ipucu.hidden = false;
    const r = svg.getBoundingClientRect(), oran = r.width / G;
    ipucu.style.left = `${Math.min(Math.max((SOL + dilim * (i + 0.5)) * oran, 140), r.width - 140)}px`;
    ipucu.style.top = `${y(Math.max(a.gelir + a.tahminGelir, a.gider + a.tahminGider)) * (r.height / Y) + kutu.querySelector('.pg-lejant').offsetHeight}px`;
  });
  svg.addEventListener('pointerleave', () => { ipucu.hidden = true; });
  return kutu;
}
