// Sağ altta kısa mesaj kutusu. sure=0 ise kullanıcı kapatana kadar kalır. Kutuyu döndürür (kodla kaldırmak için).
import { el } from './dom.js';

export function bildirimGoster(baslik, metin = '', sure = 4000) {
  const kutu = document.getElementById('bildirimler');
  const b = el('div', { class: 'bildirim', role: 'status' },
    el('div', {}, el('strong', {}, baslik), metin ? el('div', { class: 'soluk' }, metin) : null),
    el('button', { type: 'button', class: 'kucuk', 'aria-label': 'Kapat', onclick: () => b.remove() }, '✕'));
  kutu.append(b);
  if (sure) setTimeout(() => b.remove(), sure);
  return b;
}
