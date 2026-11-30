import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aylikOzet, aylikPara } from '../js/ozet/hesap.js';
import { olusumlar } from '../js/tekrar/tekrar.js';

const not = (o) => ({ atlanan: [], yapilan: [], tekrar: { tip: 'yok' }, ...o });

test('tatil: başlangıç–bitiş arası her gün, ay sınırında kesilir', () => {
  const t = not({ tur: 'tatil', tarih: '2026-07-30', son: '2026-08-02' });
  assert.deepEqual(olusumlar(t, '2026-07-01', '2026-07-31'), ['2026-07-30', '2026-07-31']);
  assert.deepEqual(olusumlar(t, '2026-08-01', '2026-08-31'), ['2026-08-01', '2026-08-02']);
  assert.deepEqual(olusumlar({ ...t, atlanan: ['2026-08-01'] }, '2026-08-01', '2026-08-31'), ['2026-08-02']);
});

test('özet: gym + halısaha saatleri, Takip ölçümleri, kilo farkı; gelecek sayılmaz', () => {
  const notlar = [
    not({ tur: 'takip', tarih: '2026-10-20', olcum: { kilo: 82 } }),
    not({ tur: 'spor', tarih: '2026-11-03', sure: 1.5 }),
    not({ tur: 'takip', tarih: '2026-11-03', olcum: { kilo: 81, sinav: 30, kosu: 25 } }),
    not({ tur: 'spor', tarih: '2026-11-10', sure: 1 }),
    not({ tur: 'takip', tarih: '2026-11-10', olcum: { kilo: 80.4, sinav: 20, mekik: 40 } }),
    not({ tur: 'spor', tarih: '2026-11-11', sure: 0, olcum: { kilo: 50, sinav: 99 } }), // gym'de ölçüm sayılmaz
    not({ tur: 'halisaha', tarih: '2026-11-05', sure: 1, tekrar: { tip: 'hafta', gunler: [4] } }), // her perşembe
    not({ tur: 'spor', tarih: '2026-11-25', sure: 2 }), // bugünden sonra
    not({ tur: 'takip', tarih: '2026-11-25', olcum: { kilo: 70 } }),
    not({ tur: 'is', tarih: '2026-11-04', sure: 9 }),
  ];
  const o = aylikOzet(notlar, '2026-11', '2026-11-20');
  assert.equal(o.mac, 3); // 5, 12, 19 Kasım
  assert.equal(o.saat, 5.5);
  assert.equal(o.sporGunu, 3);
  assert.equal(o.sinav, 50);
  assert.equal(o.mekik, 40);
  assert.equal(o.kosu, 25);
  assert.equal(o.kilo.ilk.kilo, 81);
  assert.equal(o.kilo.son.kilo, 80.4);
  assert.equal(o.kilo.ayIci, -0.6);
  assert.equal(o.kilo.oncekiFark, -1.6);
  assert.equal(aylikOzet(notlar, '2026-09', '2026-11-20').kilo, null);
});

test('para özeti: ayın gelir/gider toplamı, kategoriler, tutarı girilmemiş kalemler', () => {
  const notlar = [
    not({ tur: 'gelir', kategori: 'maas', degisken: true, miktarlar: { '2026-11-13': 52000 }, tarih: '2026-10-15', tekrar: { tip: 'ay', isGunu: true } }),
    not({ tur: 'gelir', kategori: 'maas', degisken: true, miktarlar: {}, tarih: '2026-11-01', tekrar: { tip: 'yok' } }),
    not({ tur: 'gider', kategori: 'kart', miktar: 8000, tarih: '2026-11-20' }),
    not({ tur: 'gider', kategori: 'kredi', miktar: 3500, tarih: '2026-01-05', tekrar: { tip: 'ay' } }),
    not({ tur: 'gider', kategori: 'kart', miktar: 999, tarih: '2026-12-01' }),
  ];
  const p = aylikPara(notlar, '2026-11');
  assert.equal(p.gelir, 52000);
  assert.equal(p.gider, 11500);
  assert.equal(p.net, 40500);
  assert.deepEqual(p.kategori.gider, { kart: 8000, kredi: 3500 });
  assert.equal(p.eksik, 1);
});

test('tahmin: girilmemiş değişken tutar son girilenle dolar, tutarsız kalem sayılır', async () => {
  const { paraTahmini } = await import('../js/ozet/hesap.js');
  const notlar = [
    not({ tur: 'gelir', kategori: 'maas', degisken: true, miktarlar: { '2026-10-15': 50000 }, tarih: '2026-10-15', tekrar: { tip: 'ay' } }),
    not({ tur: 'gider', kategori: 'kart', degisken: true, miktarlar: {}, tarih: '2026-11-20', tekrar: { tip: 'ay' } }), // hiç girilmedi
    not({ tur: 'gider', kategori: 'kredi', miktar: 10000, tarih: '2026-11-05', tekrar: { tip: 'ay' } }),
  ];
  const ay = paraTahmini(notlar, '2026-11-01', '2026-11-30');
  assert.deepEqual(ay, { gelir: 50000, gider: 10000, net: 40000, tahminli: 1, eksik: 1 });
  const yil = paraTahmini(notlar, '2026-01-01', '2026-12-31');
  assert.equal(yil.gelir, 150000); // Eki (girildi) + Kas, Ara (tahmin)
  assert.equal(yil.gider, 20000); // Kas, Ara kredi
  assert.equal(yil.tahminli, 2);
  assert.equal(yil.eksik, 2); // kart Kas, Ara
});

test('kilo serisi: aralıktaki tartılar sıralı, bugünden sonrası yok', async () => {
  const { kiloSerisi } = await import('../js/ozet/hesap.js');
  const notlar = [
    not({ tur: 'takip', tarih: '2026-03-01', olcum: { kilo: 84 } }),
    not({ tur: 'takip', tarih: '2025-01-01', olcum: { kilo: 90 } }), // aralık dışı
    not({ tur: 'takip', tarih: '2026-11-25', olcum: { kilo: 79 } }), // gelecek
    not({ tur: 'takip', tarih: '2026-06-10', olcum: { kilo: 82 } }),
  ];
  assert.deepEqual(kiloSerisi(notlar, '2025-11-20', '2026-11-30', '2026-11-20').map(s => s.kilo), [84, 82]);
});

test('para özeti: girilmemiş kalem listede, tahmin önceki tutarların ortalaması', () => {
  const notlar = [
    not({ id: 'k', tur: 'gider', kategori: 'kart', degisken: true, miktarlar: { '2026-09-20': 6000, '2026-10-20': 9000 }, tarih: '2026-09-20', tekrar: { tip: 'ay' } }),
  ];
  const p = aylikPara(notlar, '2026-11');
  assert.equal(p.gider, 0);
  assert.equal(p.eksik, 1);
  assert.deepEqual(p.notlar.gider.k, { baslik: undefined, kategori: 'kart', tutar: 0, eksik: 1, tahmin: 7500 });
});

test('tahmin o yılı baz alır; yılın ilk ayında geçen yılın ortalaması', async () => {
  const { sonTutar } = await import('../js/ortak/para.js');
  const n = { miktarlar: { '2025-11-20': 1000, '2025-12-20': 3000, '2026-01-20': 9000, '2026-02-20': 11000 } };
  assert.equal(sonTutar(n, '2026-01-10'), 2000); // 2026'da önce yok → 2025 ortalaması
  assert.equal(sonTutar(n, '2026-03-20'), 10000); // yalnız 2026
  assert.equal(sonTutar(n, '2026-02-20'), null); // girilmiş
  assert.equal(sonTutar({ miktarlar: {} }, '2026-03-20'), null);
});

test('yıl özeti: aylar toplanır, tahmin ay ay, aylık ortalama için ay sayısı', async () => {
  const { yillikPara, yillikSpor } = await import('../js/ozet/yilHesap.js');
  const notlar = [
    not({ id: 'm', tur: 'gelir', kategori: 'maas', degisken: true, miktarlar: { '2026-01-15': 100, '2026-02-15': 300 }, tarih: '2026-01-15', tekrar: { tip: 'ay', bitis: '2026-03-31' } }),
    not({ id: 'k', tur: 'gider', kategori: 'kredi', miktar: 50, tarih: '2026-01-05', tekrar: { tip: 'ay', bitis: '2026-02-28' } }),
    not({ tur: 'spor', tarih: '2026-03-03', sure: 1 }),
    not({ tur: 'takip', tarih: '2026-01-10', olcum: { kilo: 80 } }),
    not({ tur: 'takip', tarih: '2026-06-10', olcum: { kilo: 77.5 } }),
  ];
  const p = yillikPara(notlar, 2026);
  assert.equal(p.gelir, 400);
  assert.equal(p.gider, 100);
  assert.equal(p.aySayisi, 2);
  assert.equal(p.aylar[2].tahminGelir, 200); // Mart: (100 + 300) / 2
  assert.equal(p.notlar.gelir.m.tutar, 400);
  assert.equal(p.notlar.gelir.m.tahmin, 200);
  const s = yillikSpor(notlar, 2026, '2026-12-01');
  assert.equal(s.toplam.sporGunu, 1);
  assert.equal(s.kilo.fark, -2.5);
});

test('yıl özeti: sonAy sonrası aylar sayılmaz', async () => {
  const { yillikPara } = await import('../js/ozet/yilHesap.js');
  const notlar = [not({ tur: 'gider', kategori: 'kredi', miktar: 10, tarih: '2027-01-05', tekrar: { tip: 'ay' } })];
  const p = yillikPara(notlar, 2027, '2027-01');
  assert.equal(p.gider, 10);
  assert.equal(p.aylar.filter(a => a.gelecek).length, 11);
});
