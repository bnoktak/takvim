// Taksit: ayEkle (taksitten bitiş, form.js) ve taksitNo (ödenen taksit sırası, etkinlikler.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ayEkle } from '../js/ortak/tarih.js';

test('ayEkle: ay ve yıl geçişi, ay sonu', () => {
  assert.equal(ayEkle('2026-12-05', 35), '2029-11-05'); // 36 taksit → son taksit
  assert.equal(ayEkle('2026-01-31', 1), '2026-02-28');
  assert.equal(ayEkle('2028-01-31', 1), '2028-02-29');
  assert.equal(ayEkle('2026-05-15', 0), '2026-05-15');
});

test('taksitNo: ödendi işaretli ayda o güne kadar ödenen sayısı', async () => {
  const depo = await import('../js/kayit/depo.js');
  const { etkinlikler } = await import('../js/ortak/etkinlikler.js');
  await depo.baslat?.({ oku: async () => null, yaz: async () => {} });
  const id = depo.notEkle({ baslik: 'K', tur: 'gider', kategori: 'genelKredi', miktar: 100, taksit: 10, tarih: '2026-01-05',
    tekrar: { tip: 'ay', gunler: [], bitis: '2026-10-05' }, yapilan: ['2026-01-05', '2026-03-05'] });
  const no = t => etkinlikler(t, t).find(e => e.notId === id).taksitNo;
  assert.equal(no('2026-01-05'), 1);
  assert.equal(no('2026-02-05'), null);
  assert.equal(no('2026-03-05'), 2);
});

test('aySayisi: başlangıçtan bitişe taksit sayısı', async () => {
  const { aySayisi } = await import('../js/ortak/tarih.js');
  assert.equal(aySayisi('2026-12-05', '2029-11-05'), 36);
  assert.equal(aySayisi('2026-12-05', '2029-11-04'), 35);
  assert.equal(aySayisi('2026-12-05', '2026-12-05'), 1);
  assert.equal(aySayisi('2026-12-05', '2026-11-05'), 0);
});
