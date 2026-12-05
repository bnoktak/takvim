// ayEkle: taksit sayısından bitiş tarihi (form.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ayEkle } from '../js/ortak/tarih.js';

test('ayEkle: ay ve yıl geçişi, ay sonu', () => {
  assert.equal(ayEkle('2026-12-05', 35), '2029-11-05'); // 36 taksit → son taksit
  assert.equal(ayEkle('2026-01-31', 1), '2026-02-28');
  assert.equal(ayEkle('2028-01-31', 1), '2028-02-29');
  assert.equal(ayEkle('2026-05-15', 0), '2026-05-15');
});
