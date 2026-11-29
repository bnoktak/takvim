// Eşleme: birleştirme kuralı, GitHub dosyası (sahte sunucuyla) ve tam bir eşleme turu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { birlestir, kanonik } from '../js/esleme/birlestir.js';
import { githubDosya } from '../js/esleme/github.js';
import { donustur } from '../js/kayit/surum.js';
import * as depo from '../js/kayit/depo.js';
import * as esleme from '../js/esleme/esleme.js';

const not = (id, degisti, baslik = id) => ({ id, baslik, tarih: '2026-01-15', degisti });
const v = (notlar, silinenler = {}, ayarlar = {}) => donustur({ surum: 3, notlar: Object.fromEntries(notlar.map(n => [n.id, n])), silinenler, ayarlar });

test('birleştirme: yeni değişen kazanır, iki taraftaki yeni notlar birleşir', () => {
  const a = v([not('x', 10, 'eski'), not('a', 1)]);
  const b = v([not('x', 20, 'yeni'), not('b', 1)]);
  const s = birlestir(a, b);
  assert.deepEqual(Object.keys(s.notlar).sort(), ['a', 'b', 'x']);
  assert.equal(s.notlar.x.baslik, 'yeni');
  assert.equal(kanonik(birlestir(b, a)), kanonik(s)); // sıra fark etmez
});

test('birleştirme: silme nottan yeniyse silinir, not sonra değiştiyse kalır', () => {
  const s = birlestir(v([not('x', 10), not('y', 30)]), v([], { x: 20, y: 25 }));
  assert.equal(s.notlar.x, undefined);
  assert.equal(s.silinenler.x, 20);
  assert.equal(s.notlar.y.degisti, 30);
  assert.equal(s.silinenler.y, undefined);
});

test('birleştirme: aynı zamanda farklı içerik → iki tarafta da aynı sonuç; ayarlar yenisi', () => {
  const a = v([not('x', 0, 'A')], {}, { ozelGunlerGizli: true, degisti: 5 });
  const b = v([not('x', 0, 'B')], {}, { ozelGunlerGizli: false, degisti: 9 });
  assert.equal(birlestir(a, b).notlar.x.baslik, birlestir(b, a).notlar.x.baslik);
  assert.equal(birlestir(a, b).ayarlar.ozelGunlerGizli, false);
});

// Bellekte sahte GitHub: tek dosya, her yazışta sha değişir
function sahteGithub() {
  const s = { metin: null, sha: 0, yazim: 0, araya: null };
  s.fetch = async (adres, o) => {
    assert.match(o.headers.Authorization, /^Bearer /);
    if (o.method === 'GET') {
      if (s.metin == null) return new Response('', { status: 404 });
      const content = Buffer.from(s.metin).toString('base64').replace(/(.{60})/g, '$1\n');
      return Response.json({ sha: String(s.sha), encoding: 'base64', content });
    }
    const g = JSON.parse(o.body);
    if (s.araya) { s.araya(); s.araya = null; } // başka cihaz araya giriyor
    if ((s.metin == null && g.sha) || (s.metin != null && g.sha !== String(s.sha))) return new Response('', { status: 409 });
    s.metin = Buffer.from(g.content, 'base64').toString('utf8'); s.sha++; s.yazim++;
    return Response.json({ content: { sha: String(s.sha) } });
  };
  return s;
}

test('GitHub dosyası: yoksa boş, Türkçe karakterler bozulmaz, eski sha ile yazış çakışma verir', async () => {
  const g = sahteGithub();
  const d = githubDosya('t', g.fetch);
  assert.deepEqual(await d.oku(), { veri: null, sha: null });
  await d.yaz({ a: 'Doğum günü ğüşıöç' }, null);
  const { veri, sha } = await d.oku();
  assert.equal(veri.a, 'Doğum günü ğüşıöç');
  await d.yaz({ a: 1 }, sha);
  await assert.rejects(d.yaz({ a: 2 }, sha), h => h.cakisma === true);
  await assert.rejects(githubDosya('t', async () => new Response('', { status: 401 })).oku(), h => h.yetki === true);
  await assert.rejects(githubDosya('t', async () => { throw new TypeError('ağ'); }).oku(), h => h.internet === true);
});

test('eşleme turu: uzaktaki ve buradaki notlar birleşir, çakışmada yeniden dener', async () => {
  const g = sahteGithub();
  g.metin = JSON.stringify(v([not('telefon', 5)]));
  await depo.baslat({ oku: () => v([not('pc', 5)]), yaz() {} });
  const m = new Map();
  const yer = { getItem: k => m.get(k) ?? null, setItem: (k, d) => m.set(k, d), removeItem: k => m.delete(k) };
  g.araya = () => { g.metin = JSON.stringify(v([not('telefon', 5), not('ucuncu', 6)])); g.sha++; };
  await esleme.baslat({ yer, fetch: g.fetch });
  await esleme.baglan('anahtar');
  assert.equal(esleme.durumAl().hata, null);
  assert.deepEqual(depo.notlar().map(n => n.id).sort(), ['pc', 'telefon', 'ucuncu']);
  assert.deepEqual(Object.keys(JSON.parse(g.metin).notlar).sort(), ['pc', 'telefon', 'ucuncu']);
  assert.ok(JSON.parse(m.get('takvim-esleme')).token);
  const yazim = g.yazim;
  await esleme.esle(); // değişiklik yoksa yazmaz
  assert.equal(g.yazim, yazim);
  esleme.kaldir();
  assert.equal(m.get('takvim-esleme'), undefined);
  assert.equal(depo.notlar().length, 3); // notlar yerinde
});
