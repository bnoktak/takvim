// Ekran durumu: seçili gün, görünen ay ('YYYY-MM') ve görünüm ('hafta' | 'ay' | 'yil' | 'ozet').
import { bugun } from './tarih.js';

const durum = { secili: bugun(), ay: bugun().slice(0, 7), gorunum: 'ay', ozetYil: false }; // ozetYil: Özet'te yıl özeti
const aboneler = new Set();

export function al() { return durum; }

export function degistir(d) {
  Object.assign(durum, d);
  aboneler.forEach(f => f());
}

export function abone(f) { aboneler.add(f); }
