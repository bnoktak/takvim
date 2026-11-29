// Gym programı: veri temizleme, notta program kopyası, kayıtta korunma.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programlar, notGym, gymOlustur, hareketYaz, benzerAdlar, hareketler } from '../js/gym/gym.js';
import { hareketOzeti, hareketSerisi } from '../js/ozet/gymHesap.js';
import { donustur } from '../js/kayit/surum.js';

const ust = { id: 'u', ad: 'Üst gün', hareketler: [{ bolge: 'Göğüs', ad: 'Şınav', set: 3, tekrar: 10, kg: null }] };

test('program listesi: adsız, aynı kimlikli ve bozuk hareketler atılır', () => {
  const p = programlar([ust, { id: 'u', ad: 'kopya' }, { id: 'x', ad: ' ' }, { id: 'a', ad: ' Alt ', hareketler: [{ ad: '' }, { ad: 'Squat', set: -1, kg: 40 }] }]);
  assert.deepEqual(p.map(x => x.ad), ['Üst gün', 'Alt']);
  assert.deepEqual(p[1].hareketler, [{ bolge: null, ad: 'Squat', set: null, tekrar: null, kg: 40 }]);
  assert.deepEqual(programlar('bozuk'), []);
});

test('notta o günün hareketleri (düzenlenmiş) saklanır; program silinse de adı kalır; boşsa null', () => {
  const gunun = [{ ...ust.hareketler[0], kg: 5 }];
  const g = gymOlustur('u', [ust], null, gunun, []);
  assert.equal(g.programAd, 'Üst gün');
  assert.equal(g.hareketler[0].kg, 5);
  assert.equal(ust.hareketler[0].kg, null); // program değişmez
  assert.equal(gymOlustur('u', [], g, gunun, []).programAd, 'Üst gün');
  assert.equal(gymOlustur(null, [ust], g, [], []), null);
  assert.equal(gymOlustur(null, [ust], null, [], [{ ad: 'Barfiks', set: 3, tekrar: 8, kg: null }]).ekstra.length, 1);
  const kosu = hareketler([{ bolge: 'Kardiyo', ad: 'Koşu', sure: true, dk: 20, kg: 9 }]);
  assert.deepEqual(kosu, [{ bolge: 'Kardiyo', ad: 'Koşu', sure: true, dk: 20 }]);
  assert.equal(hareketYaz(kosu[0]), 'Kardiyo: Koşu — 20 dk');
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

test('özet: hareket adına göre (büyük/küçük farkı yok), en çok kg, geçen aya fark, kardiyo dk, gelecek sayılmaz', () => {
  const gym = (tarih, hareketler, ekstra = []) => ({ tur: 'spor', tarih, tekrar: { tip: 'yok' }, atlanan: [], yapilan: [], gym: { program: 'u', programAd: 'Üst', hareketler, ekstra } });
  const notlar = [
    gym('2026-10-10', [{ bolge: 'Göğüs', ad: 'Bench', set: 3, tekrar: 10, kg: 55 }]),
    gym('2026-11-03', [{ bolge: 'Göğüs', ad: 'Bench', set: 3, tekrar: 10, kg: 60 }], [{ bolge: 'Kardiyo', ad: 'Koşu', sure: true, dk: 20 }]),
    gym('2026-11-10', [{ bolge: 'Göğüs', ad: 'bench ', set: 4, tekrar: 8, kg: 62.5 }], [{ bolge: 'Kardiyo', ad: 'Koşu', sure: true, dk: 25 }]),
    gym('2026-11-12', [{ bolge: 'Göğüs', ad: 'Bençh', set: 1, tekrar: 1, kg: 99 }]), // yanlış yazım ayrı satır
    gym('2026-11-25', [{ bolge: 'Göğüs', ad: 'Bench', set: 1, tekrar: 1, kg: 100 }]), // gelecek
  ];
  const o = hareketOzeti(notlar, '2026-11-01', '2026-11-30', '2026-10-01', '2026-10-31', '2026-11-20');
  const bench = o.find(x => x.anahtar === 'bench');
  assert.equal(bench.gun, 2);
  assert.equal(bench.enCok, 62.5);
  assert.equal(bench.fark, 7.5);
  assert.equal(bench.son.tekrar, 8);
  assert.ok(o.some(x => x.ad === 'Bençh'));
  const kosu = o.find(x => x.anahtar === 'koşu');
  assert.equal(kosu.sure, true);
  assert.equal(kosu.toplamDk, 45);
  assert.deepEqual(hareketSerisi(notlar, 'bench', '2026-01-01', '2026-11-30', '2026-11-20').map(s => s.kilo), [55, 60, 62.5]);
});
