import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ara } from '../js/arama/ara.js';

const not = (o) => ({ atlanan: [], yapilan: [], tekrar: { tip: 'yok' }, aciklama: '', ...o });

test('arama: Türkçe harf farkı gözetmez; yaklaşan önce, geçmiş sonra; hazır gün ilk günüyle', () => {
  const notlar = [
    not({ id: 'a', baslik: 'Ahmet doğum günü', tur: 'dogum', tarih: '1990-03-10', tekrar: { tip: 'yil' } }),
    not({ id: 'b', baslik: 'Dişçi', tur: 'yapilacak', tarih: '2026-05-01', aciklama: 'Doğum izni sonrası' }),
    not({ id: 'c', baslik: 'Market', tur: 'yapilacak', tarih: '2026-12-01' }),
  ];
  const hazirlar = [
    { id: 'ramazan', ad: 'Ramazan Bayramı 1. gün', tarih: '2027-03-20' },
    { id: 'ramazan', ad: 'Ramazan Bayramı 2. gün', tarih: '2027-03-21' },
  ];
  const s = ara(notlar, hazirlar, 'DOGUM', '2026-11-28');
  assert.deepEqual(s.map(x => [x.notId, x.tarih, x.gecmis]), [['a', '2027-03-10', false], ['b', '2026-05-01', true]]);
  assert.deepEqual(ara(notlar, hazirlar, 'bayram', '2026-11-28').map(x => x.tarih), ['2027-03-20']);
  assert.deepEqual(ara(notlar, hazirlar, 'm', '2026-11-28'), []); // tek harf aranmaz
  const isimli = [not({ id: 'z', baslik: 'Zeynep', tur: 'dogum', tarih: '1995-01-05', tekrar: { tip: 'yil' } }), not({ id: 'k', baslik: 'Ev', tur: 'gider', kategori: 'kredi', tarih: '2026-12-10' })];
  assert.deepEqual(ara(isimli, [], 'doğum günü', '2026-11-28').map(x => x.notId), ['z']); // tür adıyla
  assert.deepEqual(ara(isimli, [], 'ev kredisi', '2026-11-28').map(x => x.notId), ['k']); // kategori adıyla
});
