// Dosyaya kayıt: sunucu tarafı (güvenli yazma, yedekler) ve tarayıcı tarafı (aktarma, sıralı gönderim).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, writeFile, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { dosyaKayit } from '../sunucu/kayit.js';
import { dosyaArka } from '../js/kayit/dosya.js';

const veri = (surum, ad = 'a') => JSON.stringify({ surum, notlar: { x: { baslik: ad } }, ayarlar: {} });

async function gecici(f) {
  const kok = await mkdtemp(path.join(tmpdir(), 'takvim-'));
  try { await f(kok); } finally { await rm(kok, { recursive: true, force: true }); }
}

test('dosya yoksa oku null; yazınca klasör oluşur ve okunur', () => gecici(async kok => {
  const k = dosyaKayit(kok);
  assert.equal(await k.oku(), null);
  await k.yaz(veri(2));
  assert.equal(await k.oku(), veri(2));
  assert.deepEqual(await readdir(path.join(kok, 'veri')), ['takvim.json']); // geçici dosya kalmaz
}));

test('bozuk veri yazılmaz, eski dosya korunur', () => gecici(async kok => {
  const k = dosyaKayit(kok);
  await k.yaz(veri(2, 'eski'));
  await assert.rejects(k.yaz('bozuk{'));
  await assert.rejects(k.yaz(JSON.stringify({ surum: 2, notlar: [] })));
  assert.equal(await k.oku(), veri(2, 'eski'));
}));

test('günde bir yedek; eski günlük yedekler 30 günde silinir', () => gecici(async kok => {
  let gun = new Date(2026, 0, 1);
  const k = dosyaKayit(kok, () => gun);
  await k.yaz(veri(2, 'ilk')); // ilk kayıtta yedeklenecek eski dosya yok
  await k.yaz(veri(2, 'iki'));
  await k.yaz(veri(2, 'uc'));
  const yk = path.join(kok, 'yedek', 'otomatik');
  assert.deepEqual(await readdir(yk), ['takvim-2026-01-01.json']);
  assert.equal(await readFile(path.join(yk, 'takvim-2026-01-01.json'), 'utf8'), veri(2, 'ilk')); // günün ilk hâli
  for (let i = 2; i <= 40; i++) { gun = new Date(2026, 0, i); await k.yaz(veri(2, `g${i}`)); }
  const kalan = await readdir(yk);
  assert.equal(kalan.length, 30);
  assert.equal(kalan.sort()[0], 'takvim-2026-01-11.json');
}));

test('sürüm yükselirken eski sürüm ayrıca yedeklenir', () => gecici(async kok => {
  await mkdir(path.join(kok, 'veri'));
  await writeFile(path.join(kok, 'veri', 'takvim.json'), veri(1, 'v1'));
  await dosyaKayit(kok).yaz(veri(2, 'v2'));
  assert.equal(await readFile(path.join(kok, 'yedek', 'otomatik', 'takvim-surum1.json'), 'utf8'), veri(1, 'v1'));
}));

test('yazmalar sırayla: son yazılan kalır', () => gecici(async kok => {
  const k = dosyaKayit(kok);
  await Promise.all(Array.from({ length: 10 }, (_, i) => k.yaz(veri(2, `n${i}`))));
  assert.equal(await k.oku(), veri(2, 'n9'));
}));

// Tarayıcı tarafı: sahte sunucu
function sahteSunucu(baslangic = null) {
  const s = { metin: baslangic, gonderimler: 0, bozuk: false };
  s.getir = async (_adres, sec = {}) => {
    if (sec.method === 'PUT') {
      await new Promise(r => setTimeout(r, 5));
      if (s.bozuk) return { ok: false, status: 500, text: async () => 'disk dolu' };
      s.gonderimler++; s.metin = sec.body;
      return { ok: true, status: 204, text: async () => '' };
    }
    return s.metin == null ? { ok: true, status: 204 } : { ok: true, status: 200, json: async () => JSON.parse(s.metin) };
  };
  return s;
}

test('dosya yoksa tarayıcıdaki notlar bir kez aktarılır, tarayıcıdaki kopya kalır', async () => {
  const s = sahteSunucu();
  const tarayici = { surum: 2, notlar: { a: { baslik: 'x' } }, ayarlar: {} };
  const eski = { oku: () => structuredClone(tarayici), yaz: () => assert.fail('tarayıcıya yazılmamalı') };
  assert.deepEqual(await dosyaArka({ getir: s.getir, eski }).oku(), tarayici);
  assert.deepEqual(JSON.parse(s.metin), tarayici);
  // dosya artık var: tarayıcıya bakılmaz
  const eski2 = { oku: () => assert.fail('okunmamalı') };
  assert.deepEqual(await dosyaArka({ getir: s.getir, eski: eski2 }).oku(), tarayici);
});

test('ikisi de boşsa null', async () => {
  assert.equal(await dosyaArka({ getir: sahteSunucu().getir, eski: { oku: () => null } }).oku(), null);
});

test('art arda yazmalarda en son veri gider, ara değerler atlanır', async () => {
  const s = sahteSunucu();
  const a = dosyaArka({ getir: s.getir });
  const isler = [1, 2, 3, 4].map(i => a.yaz({ surum: 2, notlar: {}, i }));
  await Promise.all(isler);
  assert.equal(JSON.parse(s.metin).i, 4);
  assert.ok(s.gonderimler <= 2);
});

test('kaydedilemezse hata verir; sonra yeniden yazınca en son veri gider', async () => {
  const s = sahteSunucu();
  const a = dosyaArka({ getir: s.getir });
  s.bozuk = true;
  await assert.rejects(a.yaz({ surum: 2, notlar: {}, i: 1 }), /disk dolu/);
  s.bozuk = false;
  await a.yaz({ surum: 2, notlar: {}, i: 2 });
  assert.equal(JSON.parse(s.metin).i, 2);
});

test('elle yedek: yedek/ klasörüne yazılır, aynı gün ikincisi üzerine yazmaz', () => gecici(async kok => {
  const k = dosyaKayit(kok, () => new Date(2026, 10, 28));
  assert.equal(await k.yedekYaz(veri(2, 'bir')), 'takvim-yedek-2026-11-28.json');
  assert.equal(await k.yedekYaz(veri(2, 'iki')), 'takvim-yedek-2026-11-28-2.json');
  assert.equal(await readFile(path.join(kok, 'yedek', 'takvim-yedek-2026-11-28.json'), 'utf8'), veri(2, 'bir'));
  await assert.rejects(k.yedekYaz('bozuk'));
}));
