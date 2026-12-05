// Eşleme iki depoya ayrılır: ortak (Gelir/Gider notları; aileyle paylaşılan depo) ve kişisel (geri kalan notlar + ayarlar).
// Yerelde tüm notlar tek veride durur; her kanal yalnız kendi payını birleştirir ve kendi dosyasına yazar.
// Tür değişip öbür kanala geçen not: ortak dosyada "silindi" olarak işaretlenir (başka telefondan da kalksın);
// kişisel dosyadan işaretsiz çıkarılır (eski uygulamalı cihazlar notu silmesin).
import { birlestir } from './birlestir.js';
import { bosVeri } from '../kayit/surum.js';

export const ortakMi = n => n.tur === 'gelir' || n.tur === 'gider';
// tumu: aile deposu gibi her şeyi (Gelir/Gider dahil) taşıyan kişisel kanal
const kanalda = (n, ortak, tumu) => tumu || ortakMi(n) === ortak;

// yerel, uzak: donustur'dan geçmiş veri (uzak dosya yoksa null). ortak: true = Gelir/Gider kanalı; tumu: kişisel kanal Gelir/Gider'i de taşır.
// Döner: { yerel: buradaki yeni veri, uzak: kanal dosyasına yazılacak veri }
export function kanalBirlestir(yerel, uzak, ortak, tumu = false) {
  uzak ??= bosVeri();
  const pay = { notlar: {}, silinenler: { ...yerel.silinenler } };
  for (const [id, n] of Object.entries(yerel.notlar)) if (kanalda(n, ortak, tumu)) pay.notlar[id] = n;
  const uzakNotlar = {};
  for (const [id, r] of Object.entries(uzak.notlar)) {
    const l = yerel.notlar[id];
    if (l && !kanalda(l, ortak, tumu) && l.degisti >= r.degisti) { // burada öbür kanala geçmiş, buradaki daha yeni
      if (ortak) pay.silinenler[id] = Math.max(pay.silinenler[id] ?? 0, l.degisti);
      continue;
    }
    uzakNotlar[id] = r;
  }
  const bosAyar = bosVeri().ayarlar; // ortak dosyada ayar yok
  const b = birlestir({ ...pay, ayarlar: ortak ? bosAyar : yerel.ayarlar },
    { notlar: uzakNotlar, silinenler: uzak.silinenler, ayarlar: ortak ? bosAyar : uzak.ayarlar });

  const yeni = structuredClone(yerel);
  for (const [id, n] of Object.entries(b.notlar)) { yeni.notlar[id] = n; delete yeni.silinenler[id]; }
  for (const [id, z] of Object.entries(b.silinenler)) {
    const l = yeni.notlar[id];
    if (l && !kanalda(l, ortak, tumu)) continue; // öbür kanalın notu: ona bu kanal karar vermez
    delete yeni.notlar[id];
    yeni.silinenler[id] = Math.max(yeni.silinenler[id] ?? 0, z);
  }
  if (!ortak) yeni.ayarlar = b.ayarlar;

  const yaz = { surum: b.surum, notlar: {}, silinenler: b.silinenler, ayarlar: b.ayarlar };
  for (const [id, n] of Object.entries(b.notlar)) if (kanalda(n, ortak, tumu)) yaz.notlar[id] = n;
  return { yerel: yeni, uzak: yaz };
}
