// Doğum gününde yaş ve tutarı girilmemiş ödemeler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as depo from '../js/kayit/depo.js';
import { donustur } from '../js/kayit/surum.js';
import { eksikTutarlar, etkinlikler } from '../js/ortak/etkinlikler.js';

const not = (id, o) => ({ id, baslik: id, tarih: '2026-01-15', tur: 'diger', tekrar: { tip: 'yok' }, ...o });
async function kur(notlar) {
  const veri = { surum: 2, notlar: Object.fromEntries(notlar.map(n => [n.id, n])), ayarlar: { ozelGunlerGizli: true } };
  await depo.baslat({ oku: () => veri, yaz() {} });
}

test('doğum yılı varsa o yılki yaş hesaplanır, yoksa yaş yok', async () => {
  await kur([
    not('ali', { tur: 'dogum', tarih: '1996-03-10', tekrar: { tip: 'yil' }, dogumYili: 1996 }),
    not('ayse', { tur: 'dogum', tarih: '2000-03-10', tekrar: { tip: 'yil' } }),
  ]);
  const e = etkinlikler('2026-03-10', '2026-03-10');
  assert.equal(e.find(x => x.notId === 'ali').yas, 30);
  assert.equal(e.find(x => x.notId === 'ayse').yas, null);
});

test('doğum yılı yükleniyorken doğrulanır', () => {
  const v = donustur({ surum: 2, notlar: {
    a: not('a', { tur: 'dogum', dogumYili: 1990 }),
    b: not('b', { tur: 'dogum', dogumYili: 'bozuk' }),
    c: not('c', { tur: 'diger', dogumYili: 1990 }),
  } });
  assert.equal(v.notlar.a.dogumYili, 1990);
  assert.equal(v.notlar.b.dogumYili, null);
  assert.equal(v.notlar.c.dogumYili, null);
});

test('günü geçmiş, tutarı girilmemiş maaş/kart günleri bulunur (son 60 gün, bugün hariç)', async () => {
  await kur([
    not('kart', { tur: 'gider', kategori: 'kart', tarih: '2026-01-05', tekrar: { tip: 'ay' }, degisken: true,
      miktarlar: { '2026-10-05': 1000 } }),
    not('sabit', { tur: 'gider', kategori: 'kredi', tarih: '2026-01-05', tekrar: { tip: 'ay' }, miktar: 500 }),
  ]);
  const e = eksikTutarlar('2026-11-28');
  assert.deepEqual(e.map(x => `${x.notId} ${x.tarih}`), ['kart 2026-11-05']); // 10-05 girilmiş, 12-05 henüz gelmedi
  assert.deepEqual(eksikTutarlar('2026-11-05').map(x => x.tarih), []); // ödeme günü bugünse henüz eksik sayılmaz
});
