// Not türleri. Renkler css/stil.css'te (.tur-<anahtar>).
// yillik: seçilince tekrar kendiliğinden "Her yıl". miktarli: miktar (₺) zorunlu; isaret: listede + / −
// kategoriler: Gelir/Gider alt seçenekleri. sureli: süre (saat) sorulur; sabitSure: süre sorulmaz, hep bu kadar. aralik: başlangıç–bitiş.
export const TURLER = {
  is: { ad: 'İş', simge: '🏢' }, // sürüm 5'e kadar 'yapilacak' (Yapılacak)
  dogum: { ad: 'Doğum günü', simge: '🎂', yillik: true },
  gelir: { ad: 'Gelir', simge: '💵', miktarli: true, isaret: '+', kategoriler: { maas: 'Maaş', kira: 'Kira', emekli: 'Emekli maaşı', oyak: 'OYAK', diger: 'Diğer' } },
  gider: { ad: 'Gider', simge: '💸', miktarli: true, isaret: '−', kategoriler: { kredi: 'Ev kredisi', araba: 'Araba kredisi', kart: 'Kredi kartı', genelKredi: 'Kredi', yatirim: 'Yatırım', diger: 'Diğer' } }, // 'kredi' anahtarı eski notlar için korunur
  spor: { ad: 'Gym', simge: '🏋️', sureli: true }, // anahtar 'spor' kalır (eski notlar)
  takip: { ad: 'Takip', simge: '📏' }, // ölçümler (OLCUMLER)
  halisaha: { ad: 'Halısaha', simge: '⚽', sabitSure: 1 }, // her maç 1 saat
  tatil: { ad: 'Tatil', simge: '🏖️', aralik: true },
  diger: { ad: 'Diğer', simge: '📌' },
  hazir: { ad: 'Hazır gün', simge: '📅' },
};

// Kaydedilebilen türler
export const SECILEBILIR = ['is', 'dogum', 'gelir', 'gider', 'spor', 'takip', 'halisaha', 'tatil', 'diger'];

// Formdaki tür seçenekleri: 'para' seçilince Gelir | Gider sorulur
export const FORM_TURLERI = [
  ['is'], ['dogum'], ['para', 'Gelir/Gider', '₺'], ['spor'], ['takip'], ['halisaha'], ['tatil'], ['diger'],
].map(([k, ad, simge]) => ({ deger: k, ad: ad ?? TURLER[k].ad, simge: simge ?? TURLER[k].simge }));

// Takip notunda ölçümler. (Eski 'km' alanı kayıtta korunur, gösterilmez.)
// Formda ilk ikisi yan yana geniş, kalan dördü tek satırda küçük kutu
export const OLCUMLER = [['kilo', 'Vücut ağırlığı (kg)', 0.1], ['kosu', 'Koşu / yürüyüş (dk)', 1],
  ['mekik', 'Mekik', 1], ['barfiks', 'Barfiks', 1], ['sinav', 'Şınav', 1], ['ip', 'İp atlama', 1]];
