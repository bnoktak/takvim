// Özet: son 12 ayın kilo grafiği (tek çizgi). Üstüne gelince en yakın tartı gösterilir.
import { el } from '../ortak/dom.js';
import { gunEkle, gunFarki, parcala, AYLAR } from '../ortak/tarih.js';

const SAYI = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
const G = 640, Y = 190, SOL = 44, SAG = 14, UST = 14, ALT = 26; // çizim alanı ve kenar boşlukları
const kisa = t => { const { g, a } = parcala(t); return `${g} ${AYLAR[a - 1].slice(0, 3)}`; };

// seri: [{ tarih, kilo }] sıralı; bas/son: grafiğin tarih aralığı
export function kiloGrafik(seri, bas, son, birim = 'kg', bos = 'Son 12 ayda kayıt yok.') {
  if (seri.length < 2) {
    return el('p', { class: 'soluk' }, seri.length ? 'Grafik için en az iki kayıt gerekiyor.' : bos);
  }
  const gunSay = Math.max(1, gunFarki(bas, son));
  const kilolar = seri.map(s => s.kilo);
  let enAz = Math.min(...kilolar), enCok = Math.max(...kilolar);
  const pay = Math.max(0.5, (enCok - enAz) * 0.15);
  enAz -= pay; enCok += pay;
  const x = t => SOL + (gunFarki(bas, t) / gunSay) * (G - SOL - SAG);
  const y = k => UST + (1 - (k - enAz) / (enCok - enAz)) * (Y - UST - ALT);

  // Yatay ızgara: 3 çizgi; alt eksende ayların ilk günleri (iki ayda bir)
  const izgara = [0, 0.5, 1].map(o => {
    const k = enAz + o * (enCok - enAz);
    return `<line class="kg-izgara" x1="${SOL}" x2="${G - SAG}" y1="${y(k)}" y2="${y(k)}"/>`
      + `<text class="kg-eksen" x="${SOL - 6}" y="${y(k) + 4}" text-anchor="end">${SAYI.format(k)}</text>`;
  }).join('');
  const aylar = [];
  for (let t = gunEkle(bas, 0), i = 0; t <= son; t = gunEkle(t, 1)) {
    if (parcala(t).g !== 1) continue;
    if (i++ % 2 === 0) aylar.push(`<text class="kg-eksen" x="${x(t)}" y="${Y - 6}" text-anchor="middle">${AYLAR[parcala(t).a - 1].slice(0, 3)}</text>`);
  }
  const yol = seri.map((s, i) => `${i ? 'L' : 'M'}${x(s.tarih).toFixed(1)},${y(s.kilo).toFixed(1)}`).join(' ');
  const noktalar = seri.map(s => `<circle class="kg-nokta" cx="${x(s.tarih)}" cy="${y(s.kilo)}" r="4"/>`).join('');

  const kutu = el('div', { class: 'kilo-grafik' });
  kutu.innerHTML = `<svg viewBox="0 0 ${G} ${Y}" role="img" aria-label="Son 12 ayın kilo grafiği, ${seri.length} tartı">
    ${izgara}${aylar.join('')}
    <path class="kg-cizgi" d="${yol}"/>${noktalar}
    <line class="kg-imlec" y1="${UST}" y2="${Y - ALT}" visibility="hidden"/>
    <circle class="kg-secili" r="6" visibility="hidden"/>
  </svg>`;
  const ipucu = el('div', { class: 'kg-ipucu', hidden: true });
  kutu.append(ipucu);

  // Üstüne gelince: en yakın tartıya dikey çizgi + ipucu
  const svg = kutu.querySelector('svg');
  const imlec = svg.querySelector('.kg-imlec'), secili = svg.querySelector('.kg-secili');
  const gizle = () => { imlec.setAttribute('visibility', 'hidden'); secili.setAttribute('visibility', 'hidden'); ipucu.hidden = true; };
  svg.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect();
    const fx = ((e.clientX - r.left) / r.width) * G;
    const s = seri.reduce((a, b) => (Math.abs(x(b.tarih) - fx) < Math.abs(x(a.tarih) - fx) ? b : a));
    const sx = x(s.tarih), sy = y(s.kilo);
    imlec.setAttribute('x1', sx); imlec.setAttribute('x2', sx); imlec.setAttribute('visibility', 'visible');
    secili.setAttribute('cx', sx); secili.setAttribute('cy', sy); secili.setAttribute('visibility', 'visible');
    ipucu.textContent = `${SAYI.format(s.kilo)} ${birim} · ${kisa(s.tarih)}`;
    ipucu.hidden = false;
    const oran = r.width / G;
    ipucu.style.left = `${Math.min(Math.max(sx * oran, 50), r.width - 50)}px`;
    ipucu.style.top = `${sy * (r.height / Y)}px`;
  });
  svg.addEventListener('pointerleave', gizle);
  return kutu;
}
