// Eşleme: birleştirme kuralı, GitHub dosyası (sahte sunucuyla) ve tam bir eşleme turu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { birlestir, kanonik } from '../js/esleme/birlestir.js';
import { githubDosya } from '../js/esleme/github.js';
import { donustur } from '../js/kayit/surum.js';
import * as depo from '../js/kayit/depo.js';
import * as esleme from '../js/esleme/esleme.js';
import { kanalBirlestir } from '../js/esleme/kanal.js';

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
  await esleme.kisisel.baglan('anahtar');
  assert.equal(esleme.kisisel.durumAl().hata, null);
  assert.deepEqual(depo.notlar().map(n => n.id).sort(), ['pc', 'telefon', 'ucuncu']);
  assert.deepEqual(Object.keys(JSON.parse(g.metin).notlar).sort(), ['pc', 'telefon', 'ucuncu']);
  assert.ok(JSON.parse(m.get('takvim-esleme')).token);
  const yazim = g.yazim;
  await esleme.kisisel.esle(); // değişiklik yoksa yazmaz
  assert.equal(g.yazim, yazim);
  esleme.kisisel.kaldir();
  assert.equal(m.get('takvim-esleme'), undefined);
  assert.equal(depo.notlar().length, 3); // notlar yerinde
});

const para = (id, degisti, tur = 'gelir') => ({ id, baslik: id, tarih: '2026-01-15', tur, miktar: 100, degisti });

test('kanallar: Gelir/Gider ortak dosyaya, diğerleri kişisel dosyaya; ayarlar yalnız kişiselde', () => {
  const yerel = v([not('kisi', 5), para('maas', 5), para('kart', 6, 'gider')], {}, { gizliOzelGunler: ['x'], degisti: 3 });
  const o = kanalBirlestir(yerel, null, true);
  assert.deepEqual(Object.keys(o.uzak.notlar).sort(), ['kart', 'maas']);
  assert.deepEqual(o.uzak.ayarlar.gizliOzelGunler, []);
  const k = kanalBirlestir(yerel, null, false);
  assert.deepEqual(Object.keys(k.uzak.notlar), ['kisi']);
  assert.deepEqual(k.uzak.ayarlar.gizliOzelGunler, ['x']);
  assert.equal(kanonik(o.yerel), kanonik(yerel)); // buradaki veri bozulmaz
  assert.equal(kanonik(k.yerel), kanonik(yerel));
});

test('kanallar: babanın telefonu yalnız ortak; kişisel notlar birbirine geçmez, gelir/gider iki yöne', () => {
  const ben = v([not('benim', 5), para('maas', 5)]);
  const baba = v([not('babanin', 5), para('kira', 7)]);
  let dosya = kanalBirlestir(ben, null, true).uzak;
  const b = kanalBirlestir(baba, dosya, true);
  assert.deepEqual(Object.keys(b.yerel.notlar).sort(), ['babanin', 'kira', 'maas']);
  dosya = b.uzak;
  assert.deepEqual(Object.keys(dosya.notlar).sort(), ['kira', 'maas']);
  const s = kanalBirlestir(ben, dosya, true);
  assert.deepEqual(Object.keys(s.yerel.notlar).sort(), ['benim', 'kira', 'maas']);
});

test('kanallar: ortakta silinen gelir burada da silinir; kişisel not ortak silmeyle silinmez', () => {
  const ben = v([not('benim', 5), para('maas', 5)]);
  const dosya = v([], { maas: 9, benim: 9 });
  const s = kanalBirlestir(ben, dosya, true);
  assert.equal(s.yerel.notlar.maas, undefined);
  assert.equal(s.yerel.silinenler.maas, 9);
  assert.ok(s.yerel.notlar.benim);
});

test('kanallar: türü değişen not eski kanaldan kalkar, geri gelmez', () => {
  // Gelir → Diğer: ortak dosyada eski hâli var; burada daha yeni
  const ben = v([{ ...not('x', 20), tur: 'diger' }]);
  const o = kanalBirlestir(ben, v([para('x', 10)]), true);
  assert.equal(o.yerel.notlar.x.tur, 'diger');
  assert.equal(o.uzak.notlar.x, undefined);
  assert.equal(o.uzak.silinenler.x, 20); // öbür telefondan da kalksın
  assert.equal(o.yerel.silinenler.x, undefined);
  const tekrar = kanalBirlestir(ben, o.uzak, true); // sonraki eşleme de notu silmez
  assert.equal(tekrar.yerel.notlar.x.tur, 'diger');
  // Diğer → Gelir: kişisel dosyada eski hâli var; işaretsiz çıkarılır
  const ben2 = v([para('y', 20)]);
  const k = kanalBirlestir(ben2, v([{ ...not('y', 10), tur: 'diger' }]), false);
  assert.equal(k.yerel.notlar.y.tur, 'gelir');
  assert.equal(k.uzak.notlar.y, undefined);
  assert.equal(k.uzak.silinenler.y, undefined);
  // Öbür cihaz sonradan yine Gelir'e çevirdiyse o kazanır
  const k2 = kanalBirlestir(v([{ ...not('z', 10), tur: 'diger' }]), v([para('z', 30)]), true);
  assert.equal(k2.yerel.notlar.z.tur, 'gelir');
});

test('kanallar: eski kişisel dosyadaki gelir/gider notları oradan çıkar, burada kalır', () => {
  const ben = v([not('benim', 5), para('maas', 5)]);
  const k = kanalBirlestir(ben, ben, false);
  assert.deepEqual(Object.keys(k.uzak.notlar), ['benim']);
  assert.equal(k.uzak.silinenler.maas, undefined);
  assert.ok(k.yerel.notlar.maas);
});

test('eşleme turu: iki depo ayrı anahtarla; gelir/gider ortak dosyaya gider', async () => {
  const ki = sahteGithub(), or = sahteGithub();
  const fetch = (a, o) => (a.includes('takvim-ortak') ? or : ki).fetch(a, o);
  await depo.baslat({ oku: () => v([not('pc', 5), para('maas', 5)]), yaz() {} });
  const m = new Map();
  const yer = { getItem: k => m.get(k) ?? null, setItem: (k, d) => m.set(k, d), removeItem: k => m.delete(k) };
  await esleme.baslat({ yer, fetch });
  await esleme.ortak.baglan('ortak-anahtar');
  assert.equal(esleme.ortak.durumAl().hata, null);
  assert.equal(ki.metin, null); // kişisel bağlı değil: hiç yazılmadı
  assert.deepEqual(Object.keys(JSON.parse(or.metin).notlar), ['maas']);
  assert.ok(JSON.parse(m.get('takvim-esleme-ortak')).token);
  assert.equal(m.get('takvim-esleme'), undefined);
  esleme.ortak.kaldir();
});

test('kanallar: aile deposu (tumu) Gelir/Gider dahil her şeyi taşır', () => {
  const baba = v([not('babanin', 5), para('maas', 5)]);
  const dosya = kanalBirlestir(baba, null, false, true).uzak;
  assert.deepEqual(Object.keys(dosya.notlar).sort(), ['babanin', 'maas']);
  const anne = kanalBirlestir(v([not('annenin', 5)]), dosya, false, true);
  assert.deepEqual(Object.keys(anne.yerel.notlar).sort(), ['annenin', 'babanin', 'maas']);
  const sil = kanalBirlestir(baba, v([], { maas: 9 }), false, true); // annede silinen gelir babada da silinir
  assert.equal(sil.yerel.notlar.maas, undefined);
});

test('eşleme turu: kişiselde başka depo seçilince oraya ve tüm notlarla eşler', async () => {
  const aile = sahteGithub();
  let adres = '';
  await depo.baslat({ oku: () => v([not('babanin', 5), para('maas', 5)]), yaz() {} });
  const m = new Map();
  const yer = { getItem: k => m.get(k) ?? null, setItem: (k, d) => m.set(k, d), removeItem: k => m.delete(k) };
  await esleme.baslat({ yer, fetch: (a, o) => { adres = a; return aile.fetch(a, o); } });
  await esleme.kisisel.baglan('aile-anahtar', 'bnoktak/takvim-aile');
  assert.match(adres, /takvim-aile/);
  assert.deepEqual(Object.keys(JSON.parse(aile.metin).notlar).sort(), ['babanin', 'maas']);
  assert.equal(JSON.parse(m.get('takvim-esleme')).depo, 'bnoktak/takvim-aile');
  await esleme.baslat({ yer, fetch: aile.fetch }); // yeniden açılışta depo hatırlanır
  assert.equal(esleme.kisisel.depoAdi, 'bnoktak/takvim-aile');
  esleme.kisisel.kaldir();
  assert.equal(esleme.kisisel.depoAdi, 'bnoktak/takvim-veri');
});
