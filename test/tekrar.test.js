import { test } from 'node:test';
import assert from 'node:assert/strict';
import { olusumlar, tekrariKaydir } from '../js/tekrar/tekrar.js';

const not = (tarih, tekrar = { tip: 'yok' }, ek = {}) => ({ tarih, tekrar, ...ek });

test('tekrarsız: yalnız kendi günü', () => {
  assert.deepEqual(olusumlar(not('2026-11-20'), '2026-11-01', '2026-11-30'), ['2026-11-20']);
  assert.deepEqual(olusumlar(not('2026-12-01'), '2026-11-01', '2026-11-30'), []);
});

test('her gün, bitiş tarihine kadar', () => {
  const n = not('2026-11-28', { tip: 'gun', bitis: '2026-12-02' });
  assert.deepEqual(olusumlar(n, '2026-11-01', '2026-12-31'),
    ['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
});

test('başlangıçtan önce görünmez', () => {
  assert.deepEqual(olusumlar(not('2026-11-25', { tip: 'gun' }), '2026-11-20', '2026-11-26'), ['2026-11-25', '2026-11-26']);
});

test('hafta: seçilen günler (Pzt + Per)', () => {
  const n = not('2026-11-02', { tip: 'hafta', gunler: [1, 4] }); // 2 Kasım 2026 Pazartesi
  assert.deepEqual(olusumlar(n, '2026-11-01', '2026-11-12'), ['2026-11-02', '2026-11-05', '2026-11-09', '2026-11-12']);
});

test('hafta: gün seçilmezse başlangıcın günü', () => {
  const n = not('2026-11-04', { tip: 'hafta', gunler: [] }); // Çarşamba
  assert.deepEqual(olusumlar(n, '2026-11-01', '2026-11-20'), ['2026-11-04', '2026-11-11', '2026-11-18']);
});

test('ay: 31 olmayan ayda ayın son günü', () => {
  const n = not('2027-01-31', { tip: 'ay' });
  assert.deepEqual(olusumlar(n, '2027-01-01', '2027-04-30'), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.deepEqual(olusumlar(not('2028-01-31', { tip: 'ay' }), '2028-02-01', '2028-02-29'), ['2028-02-29']);
});

test('yıl: 29 Şubat artık olmayan yılda 28 Şubat', () => {
  const n = not('2024-02-29', { tip: 'yil' });
  assert.deepEqual(olusumlar(n, '2026-01-01', '2028-12-31'), ['2026-02-28', '2027-02-28', '2028-02-29']);
});

test('yıl: ay sınırı doğru (Aralık → Ocak aralığı)', () => {
  const n = not('1990-12-31', { tip: 'yil' });
  assert.deepEqual(olusumlar(n, '2026-12-28', '2027-01-03'), ['2026-12-31']);
});

test('atlanan günler çıkar', () => {
  const n = not('2026-11-01', { tip: 'gun' }, { atlanan: ['2026-11-02'] });
  assert.deepEqual(olusumlar(n, '2026-11-01', '2026-11-03'), ['2026-11-01', '2026-11-03']);
});

test('sürükle-bırak: tüm tekrarlar kaydırılır (haftanın günleri, bitiş, işaretler)', () => {
  const n = { tarih: '2026-11-02', tekrar: { tip: 'hafta', gunler: [1, 7], bitis: '2026-12-31' },
    atlanan: ['2026-11-09'], yapilan: ['2026-11-05'] };
  const k = tekrariKaydir(n, 1);
  assert.equal(k.tarih, '2026-11-03');
  assert.deepEqual(k.tekrar.gunler, [1, 2]);
  assert.equal(k.tekrar.bitis, '2027-01-01');
  assert.deepEqual(k.atlanan, ['2026-11-10']);
  assert.deepEqual(k.yapilan, ['2026-11-06']);
  assert.deepEqual(tekrariKaydir(n, -1).tekrar.gunler, [6, 7]);
});

test('aylık iş günü: hafta sonuna denk gelen gün önceki iş gününe çekilir', () => {
  const n = not('2026-01-15', { tip: 'ay', isGunu: true });
  // 2026: 15 Şubat Pazar → 13 Şubat; 15 Mart Pazar → 13 Mart; 15 Ağustos Cumartesi → 14 Ağustos
  assert.deepEqual(olusumlar(n, '2026-02-01', '2026-03-31'), ['2026-02-13', '2026-03-13']);
  assert.deepEqual(olusumlar(n, '2026-08-01', '2026-08-31'), ['2026-08-14']);
  assert.deepEqual(olusumlar(n, '2026-04-01', '2026-04-30'), ['2026-04-15']); // Çarşamba: aynen
  // Ay başı: 1 Kasım 2026 Pazar → 30 Ekim Cuma (önceki aya geçer)
  const b = not('2026-10-01', { tip: 'ay', isGunu: true });
  assert.deepEqual(olusumlar(b, '2026-10-25', '2026-10-31'), ['2026-10-30']);
  assert.deepEqual(olusumlar(b, '2026-11-01', '2026-11-30'), []);
});

test('aylık iş günü: resmî tatil de atlanır (arife iş günü sayılır)', () => {
  // 29 Ekim 2026 Perşembe Cumhuriyet Bayramı → 28 Ekim
  assert.deepEqual(olusumlar(not('2026-01-29', { tip: 'ay', isGunu: true }), '2026-10-01', '2026-10-31'), ['2026-10-28']);
  // Ramazan Bayramı 20-22 Mart 2026 (Cuma-Pazar) → 19 Mart Perşembe (arife)
  assert.deepEqual(olusumlar(not('2026-01-21', { tip: 'ay', isGunu: true }), '2026-03-01', '2026-03-31'), ['2026-03-19']);
});

test('hepsiAyni: işaretli tekrarlı not ve doğum günü; tekrarsız not hayır', async () => {
  const { hepsiAyni } = await import('../js/tekrar/tekrar.js');
  const n = o => ({ tur: 'diger', tarih: '2026-01-01', atlanan: [], yapilan: [], tekrar: { tip: 'ay' }, ...o });
  assert.equal(hepsiAyni(n({ sabit: true })), true);
  assert.equal(hepsiAyni(n({})), false);
  assert.equal(hepsiAyni(n({ tur: 'dogum', tekrar: { tip: 'yil' } })), true);
  assert.equal(hepsiAyni(n({ sabit: true, tekrar: { tip: 'yok' } })), false);
  // Maaş / Kart: tutar her ay değişmiyorsa hepsi aynı, değişiyorsa sorulur
  assert.equal(hepsiAyni(n({ tur: 'gelir', kategori: 'maas' })), true);
  assert.equal(hepsiAyni(n({ tur: 'gider', kategori: 'kart', degisken: true })), false);
  assert.equal(hepsiAyni(n({ tur: 'gider', kategori: 'kredi' })), false);
});
