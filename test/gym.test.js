// Gym programı: veri temizleme, notta program kopyası, kayıtta korunma.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programlar, notGym, gymOlustur, hareketYaz, benzerAdlar } from '../js/gym/gym.js';
import { donustur } from '../js/kayit/surum.js';

const ust = { id: 'u', ad: 'Üst gün', hareketler: [{ bolge: 'Göğüs', ad: 'Şınav', set: 3, tekrar: 10, kg: null }] };

test('program listesi: adsız, aynı kimlikli ve bozuk hareketler atılır', () => {
  const p = programlar([ust, { id: 'u', ad: 'kopya' }, { id: 'x', ad: ' ' }, { id: 'a', ad: ' Alt ', hareketler: [{ ad: '' }, { ad: 'Squat', set: -1, kg: 40 }] }]);
  assert.deepEqual(p.map(x => x.ad), ['Üst gün', 'Alt']);
  assert.deepEqual(p[1].hareketler, [{ bolge: null, ad: 'Squat', set: null, tekrar: null, kg: 40 }]);
  assert.deepEqual(programlar('bozuk'), []);
});

test('notta program kopyası: aynı program kaldıysa eski kopya, değiştiyse yenisi; boşsa null', () => {
  const g = gymOlustur('u', [ust], null, []);
  assert.equal(g.programAd, 'Üst gün');
  assert.equal(g.hareketler[0].ad, 'Şınav');
  const degismis = [{ ...ust, ad: 'Yeni ad', hareketler: [] }];
  assert.deepEqual(gymOlustur('u', degismis, g, []).hareketler, g.hareketler); // geçmiş bozulmaz
  assert.equal(gymOlustur('u', [], g, []).programAd, 'Üst gün'); // program silinse de
  assert.equal(gymOlustur(null, [ust], g, []), null);
  assert.deepEqual(gymOlustur(null, [ust], null, [{ ad: 'Barfiks', set: 3, tekrar: 8, kg: null }]).ekstra.length, 1);
  assert.equal(notGym({ program: '', programAd: 'x', hareketler: [{ ad: 'a' }] }), null);
});

test('kayıt: gym yalnız Gym notunda kalır, programlar ayarlarda temizlenir', () => {
  const v = donustur({ surum: 4, notlar: {
    a: { baslik: 'Gym', tarih: '2026-01-01', tur: 'spor', gym: { program: 'u', programAd: 'Üst gün', hareketler: ust.hareketler, ekstra: [] } },
    b: { baslik: 'x', tarih: '2026-01-01', tur: 'yapilacak', gym: { program: 'u' } },
  }, ayarlar: { gymProgramlari: [ust, null] } });
  assert.equal(v.notlar.a.gym.programAd, 'Üst gün');
  assert.equal(v.notlar.b.gym, null);
  assert.deepEqual(v.ayarlar.gymProgramlari, [ust]);
  assert.deepEqual(donustur({ surum: 4, notlar: {} }).ayarlar.gymProgramlari, []);
});

test('hareket yazısı', () => {
  assert.equal(hareketYaz({ ad: 'Bench', set: 4, tekrar: 8, kg: 62.5 }), 'Bench — 4×8 · 62,5 kg');
  assert.equal(hareketYaz({ ad: 'Plank', set: null, tekrar: null, kg: null }), 'Plank');
  assert.equal(hareketYaz({ bolge: 'Göğüs', ad: 'Bench', set: 4, tekrar: 8, kg: null }), 'Göğüs: Bench — 4×8');
});

test('benzer adlar: Türkçe harf, büyük/küçük, boşluk farkı yakalanır', () => {
  assert.deepEqual(benzerAdlar(['Göğüs', 'Gögüs', 'göğüs ', 'Sırt', 'Sirt', 'Bacak', 'Bacak', null]), [['Göğüs', 'Gögüs', 'göğüs'], ['Sırt', 'Sirt']]);
  assert.deepEqual(benzerAdlar(['Bench press', 'Benchpress']), [['Bench press', 'Benchpress']]);
  assert.deepEqual(benzerAdlar(['Omuz', 'Kol']), []);
});
