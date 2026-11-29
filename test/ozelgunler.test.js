import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ozelGunler } from '../js/ozelgunler/ozelgunler.js';

const tarihi = (bas, son, id) => ozelGunler(bas, son).filter(g => g.id === id).map(g => g.tarih);
const yil = (y, id) => tarihi(`${y}-01-01`, `${y}-12-31`, id);

test('Anneler Günü mayısın 2., Babalar Günü haziranın 3. pazarı', () => {
  assert.deepEqual(yil(2026, 'anneler'), ['2026-05-10']);
  assert.deepEqual(yil(2026, 'babalar'), ['2026-06-21']);
  assert.deepEqual(yil(2027, 'anneler'), ['2027-05-09']);
});

test('bayramlar ve arifeler (Diyanet 2026-2027)', () => {
  assert.deepEqual(yil(2026, 'ramazan'), ['2026-03-20', '2026-03-21', '2026-03-22']);
  assert.deepEqual(yil(2026, 'kurban'), ['2026-05-27', '2026-05-28', '2026-05-29', '2026-05-30']);
  assert.deepEqual(yil(2027, 'ramazan'), ['2027-03-09', '2027-03-10', '2027-03-11']);
  assert.deepEqual(yil(2027, 'kurban'), ['2027-05-16', '2027-05-17', '2027-05-18', '2027-05-19']);
  assert.deepEqual(yil(2026, 'arife-ramazan'), ['2026-03-19']);
  assert.deepEqual(yil(2026, 'arife-kurban'), ['2026-05-26']);
  assert.deepEqual(yil(2027, 'arife-kurban'), ['2027-05-15']);
  const g = ozelGunler('2026-03-21', '2026-03-21')[0];
  assert.equal(g.ad, 'Ramazan Bayramı 2. gün');
  assert.equal(g.tahmini, false);
});

test('kandiller (Diyanet 2026-2027)', () => {
  assert.deepEqual(yil(2026, 'mevlid'), ['2026-08-24']);
  assert.deepEqual(yil(2027, 'mevlid'), ['2027-08-13']);
  assert.deepEqual(tarihi('2026-12-01', '2027-12-31', 'regaip'), ['2026-12-10', '2027-12-02']);
  assert.deepEqual(tarihi('2026-12-01', '2027-12-31', 'mirac'), ['2027-01-04', '2027-12-24']);
  assert.deepEqual(yil(2027, 'berat'), ['2027-01-22']);
  assert.deepEqual(yil(2027, 'kadir'), ['2027-03-05']);
});

test('sonraki yıllarda bayramlar var ve tahmini işaretli', () => {
  for (let y = 2028; y <= 2040; y++) {
    assert.ok(yil(y, 'kurban').length >= 4, `${y} kurban`);
    assert.ok(yil(y, 'ramazan').length >= 3, `${y} ramazan`);
  }
  assert.equal(ozelGunler('2030-01-01', '2030-12-31').find(g => g.id === 'kurban').tahmini, true);
});

test('anma günleri', () => {
  assert.deepEqual(yil(2026, 'ataturk'), ['2026-11-10']);
  assert.deepEqual(yil(2027, 'canakkale'), ['2027-03-18']);
});
