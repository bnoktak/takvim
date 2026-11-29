import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paraOku, paraYaz } from '../js/ortak/para.js';

test('tutar: binlik noktayla yazılır ve geri okunur', () => {
  assert.equal(paraYaz(60000), '60.000');
  assert.equal(paraYaz(1250.5), '1.250,5');
  assert.equal(paraYaz(null), '');
  assert.equal(paraOku('60.000'), 60000);
  assert.equal(paraOku('1.250,75'), 1250.75);
  assert.equal(paraOku(''), null);
  assert.equal(paraOku('abc'), null);
});
