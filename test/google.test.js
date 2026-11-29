// Google Takvim'e aktarılacak olaylar: saatler, kimlikler, tatil, hazır günler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as depo from '../js/kayit/depo.js';
import { olaylar, olayId } from '../js/google/olaylar.js';

const not = (id, o) => ({ id, baslik: id, tarih: '2026-12-01', tur: 'diger', tekrar: { tip: 'yok' }, ...o });
async function kur(notlar) {
  await depo.baslat({ oku: () => ({ surum: 3, notlar: Object.fromEntries(notlar.map(n => [n.id, n])), ayarlar: {} }), yaz() {} });
}

test('gelir 09:00, gider 19:00, diğer 09:00; kimlik yalnız 0-9 a-v; hazır günler yok', async () => {
  await kur([
    not('maas', { tur: 'gelir', kategori: 'maas', miktar: 50000 }),
    not('kart', { tur: 'gider', kategori: 'kart', tarih: '2026-12-05', tekrar: { tip: 'ay' }, degisken: true, miktarlar: { '2026-12-05': 1200 } }),
    not('ali', { tur: 'dogum', tarih: '1990-12-10', tekrar: { tip: 'yil' }, dogumYili: 1990 }),
  ]);
  const o = olaylar('2026-11-29');
  const bul = id => o.find(x => x.id === id).govde;
  assert.equal(bul(olayId('maas', '2026-12-01')).start.dateTime, '2026-12-01T09:00:00');
  assert.equal(bul(olayId('maas', '2026-12-01')).summary, 'maas · 50.000 ₺');
  assert.equal(bul(olayId('kart', '2026-12-05')).start.dateTime, '2026-12-05T19:00:00');
  assert.equal(bul(olayId('kart', '2027-01-05')).summary, 'kart · ~1.200 ₺'); // girilmemiş ay: tahmin
  assert.equal(bul(olayId('ali', '2026-12-10')).summary, 'ali (36)');
  assert.equal(o.filter(x => x.id.includes(Buffer.from('kart').toString('hex'))).length, 12); // 12 ay
  for (const x of o) assert.match(x.id, /^[0-9a-v]{5,}$/);
  assert.ok(!o.some(x => /Yılbaşı/.test(x.govde.summary)));
});

test('tatil tek tüm gün olay; yapıldı günde uyarı yok; içerik değişince özet değişir', async () => {
  await kur([
    not('tatil', { tur: 'tatil', tarih: '2026-12-20', son: '2026-12-25' }),
    not('is', { tur: 'yapilacak', yapilan: ['2026-12-01'] }),
  ]);
  const o = olaylar('2026-11-29');
  const t = o.filter(x => x.govde.summary === 'tatil');
  assert.equal(t.length, 1);
  assert.deepEqual([t[0].govde.start, t[0].govde.end], [{ date: '2026-12-20' }, { date: '2026-12-26' }]);
  const is = o.find(x => x.govde.summary.endsWith('is')).govde;
  assert.equal(is.summary, '✓ is');
  assert.deepEqual(is.reminders.overrides, []);
  const h = is.extendedProperties.private.h;
  depo.yapildiDegistir('is', '2026-12-01');
  assert.notEqual(olaylar('2026-11-29').find(x => x.id === olayId('is', '2026-12-01')).govde.extendedProperties.private.h, h);
});
