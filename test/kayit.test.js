import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as depo from '../js/kayit/depo.js';
import { yerelArka } from '../js/kayit/yerel.js';
import { donustur, SURUM } from '../js/kayit/surum.js';
import { yedekOku } from '../js/kayit/yedek.js';

function sahteDepolama() {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
}
const bekle = () => new Promise(r => setTimeout(r, 0));

test('not eklenir, kaydedilir ve yeniden açılınca geri gelir', async () => {
  const d = sahteDepolama();
  await depo.baslat(yerelArka(d));
  const id = depo.notEkle({ baslik: 'Ali doğum günü', tur: 'dogum', tarih: '2026-11-24', tekrar: { tip: 'yil' } });
  depo.yapildiDegistir(id, '2026-11-24');
  depo.gunuAtla(id, '2027-11-24');
  await bekle();
  await depo.baslat(yerelArka(d));
  const n = depo.notAl(id);
  assert.equal(n.baslik, 'Ali doğum günü');
  assert.deepEqual(n.yapilan, ['2026-11-24']);
  assert.deepEqual(n.atlanan, ['2027-11-24']);
  depo.yapildiDegistir(id, '2026-11-24');
  assert.deepEqual(depo.notAl(id).yapilan, []);
});

test('sil ve ayar', async () => {
  await depo.baslat(yerelArka(sahteDepolama()));
  const id = depo.notEkle({ baslik: 'x', tur: 'is', tarih: '2026-11-20' });
  depo.notSil(id);
  assert.equal(depo.notAl(id), undefined);
  depo.ayarGuncelle({ gizliOzelGunler: ['sevgililer'] });
  assert.deepEqual(depo.ayarlar().gizliOzelGunler, ['sevgililer']);
  assert.equal(depo.ayarlar().ozelGunlerGizli, false);
});

test('dönüştürücü: sürümsüz eski veri, eksik alanlar', () => {
  const v = donustur({ notlar: { a: { baslik: 'x', tarih: '2026-01-01' } } });
  assert.equal(v.surum, SURUM);
  assert.deepEqual(v.notlar.a.atlanan, []);
  assert.deepEqual(v.notlar.a.tekrar, { tip: 'yok' });
  assert.deepEqual(v.ayarlar.gizliOzelGunler, []);
  assert.deepEqual(donustur(null).notlar, {});
});

test('dönüştürücü: kaldırılan tür "Diğer" olur, miktar sayı ya da boş', () => {
  const v = donustur({ notlar: {
    a: { baslik: 'x', tarih: '2026-01-01', tur: 'okul' },
    b: { baslik: 'y', tarih: '2026-01-01', tur: 'odeme', miktar: 1250.5 },
    c: { baslik: 'z', tarih: '2026-01-01', tur: 'gelir', miktar: 'abc' },
  } });
  assert.equal(v.notlar.a.tur, 'diger');
  assert.equal(v.notlar.b.miktar, 1250.5);
  assert.equal(v.notlar.c.miktar, null);
  assert.equal(v.notlar.a.onemli, false);
  assert.equal(donustur({ notlar: { a: { baslik: 'x', tarih: '2026-01-01', onemli: true } } }).notlar.a.onemli, true);
  // "tüm tekrarlar aynı": eski notta yok → false; yalnız true korunur
  assert.equal(v.notlar.a.sabit, false);
  assert.equal(donustur({ notlar: { a: { baslik: 'x', tarih: '2026-01-01', sabit: true } } }).notlar.a.sabit, true);
  assert.equal(donustur({ notlar: { a: { baslik: 'x', tarih: '2026-01-01', sabit: 'evet' } } }).notlar.a.sabit, false);
});

test('dönüştürücü 1→2: eski türler yeni türlere geçer, yeni alanlar temizlenir', () => {
  const eski = { surum: 1, notlar: {
    a: { baslik: 'r', tarih: '2026-01-01', tur: 'randevu' },
    b: { baslik: 'o', tarih: '2026-01-01', tur: 'ozel' },
    c: { baslik: 'f', tarih: '2026-01-01', tur: 'odeme', miktar: 500 },
    d: { baslik: 'g', tarih: '2026-01-01', tur: 'gelir', miktar: 900 },
  } };
  const v = donustur(eski);
  assert.equal(v.surum, SURUM);
  assert.equal(v.notlar.a.tur, 'diger');
  assert.equal(v.notlar.b.tur, 'diger');
  assert.equal(v.notlar.c.tur, 'gider');
  assert.equal(v.notlar.c.kategori, 'diger');
  assert.equal(v.notlar.c.miktar, 500);
  assert.equal(v.notlar.d.tur, 'gelir');
  assert.equal(v.notlar.d.kategori, 'diger');
  assert.equal(eski.notlar.c.tur, 'odeme'); // gelen veri değişmez
  const s = donustur({ surum: 2, notlar: {
    s: { baslik: 's', tarih: '2026-01-01', tur: 'spor', sure: 1.5, olcum: { kilo: 80, sinav: 'x' } },
    t: { baslik: 't', tarih: '2026-01-05', tur: 'tatil', son: '2026-01-01' },
    k: { baslik: 'k', tarih: '2026-01-01', tur: 'gider', kategori: 'maas' },
  } }).notlar;
  assert.equal(s.s.olcum, null); // 3 → 4: ölçüm Takip notuna taşındı
  assert.deepEqual(s['s-takip'].olcum, { kilo: 80 });
  assert.equal(s.s.sure, 1.5);
  assert.equal(s.t.son, null); // bitiş başlangıçtan önce olamaz
  assert.equal(s.k.kategori, 'diger'); // giderde "maaş" yok
});

test('4 → 5: Yapılacak notları İş olur', () => {
  const v = donustur({ surum: 4, notlar: { a: { baslik: 'a', tarih: '2026-01-01', tur: 'yapilacak' } } });
  assert.equal(v.notlar.a.tur, 'is');
  assert.equal(donustur({ surum: 5, notlar: { a: { baslik: 'a', tarih: '2026-01-01', tur: 'yapilacak' } } }).notlar.a.tur, 'diger');
});

test('3 → 4: Gym ölçümleri aynı günlere Takip notuna taşınır, iki cihazda aynı sonuç', () => {
  const eski = { surum: 3, notlar: {
    g: { baslik: 'Gym', tarih: '2026-03-02', tur: 'spor', sure: 1, degisti: 7, olcum: { kilo: 81, barfiks: 10, km: 3 },
      tekrar: { tip: 'hafta', gunler: [1] }, atlanan: ['2026-03-09'] },
    h: { baslik: 'Gym', tarih: '2026-03-03', tur: 'spor', sure: 1, olcum: {} },
  } };
  const v = donustur(eski);
  assert.equal(v.surum, SURUM);
  assert.equal(v.notlar.g.olcum, null);
  assert.equal(v.notlar.g.sure, 1);
  const t = v.notlar['g-takip'];
  assert.equal(t.tur, 'takip');
  assert.deepEqual(t.olcum, { kilo: 81, barfiks: 10, km: 3 });
  assert.deepEqual(t.tekrar, eski.notlar.g.tekrar);
  assert.deepEqual(t.atlanan, ['2026-03-09']);
  assert.equal(t.degisti, 7);
  assert.equal(v.notlar['h-takip'], undefined); // ölçümü yoksa not açılmaz
  assert.deepEqual(donustur(eski), v);
  assert.deepEqual(donustur(v), v); // ikinci kez değişmez
});

test('açılışta eski sürüm: önce ayrı anahtara yedek, sonra yeni biçim kaydedilir', async () => {
  const d = sahteDepolama();
  const eski = { surum: 1, notlar: { a: { baslik: 'x', tarih: '2026-01-01', tur: 'odeme', miktar: 5 } }, ayarlar: {} };
  d.setItem('takvim-veri', JSON.stringify(eski));
  await depo.baslat(yerelArka(d));
  assert.deepEqual(JSON.parse(d.getItem('takvim-veri-yedek-surum1')), eski);
  assert.equal(JSON.parse(d.getItem('takvim-veri')).surum, SURUM);
  assert.equal(depo.notAl('a').tur, 'gider');
});

test('dönüştürücü: daha yeni sürüm ve bozuk veri reddedilir', () => {
  assert.throws(() => donustur({ surum: SURUM + 1, notlar: {} }), /daha yeni/);
  assert.throws(() => donustur({ notlar: { a: { baslik: 'x', tarih: '2026-02-30' } } }), /bozuk/);
});

test('yedek: geçerli dosya okunur, bozuk dosya reddedilir', () => {
  const v = yedekOku(JSON.stringify({ surum: 2, notlar: { a: { baslik: 'x', tarih: '2026-01-01' } }, ayarlar: {} }));
  assert.equal(v.notlar.a.baslik, 'x');
  assert.throws(() => yedekOku('merhaba'), /yedeği değil/);
  assert.throws(() => yedekOku('{"a":1}'), /yedeği değil/);
});

test('tutarı her ay değişen not: o günün tutarı, yoksa önceki tutarların ortalaması tahmin', async () => {
  const { etkinlikler } = await import('../js/ortak/etkinlikler.js');
  await depo.baslat(yerelArka(sahteDepolama()));
  const id = depo.notEkle({ baslik: 'Maaş', tur: 'gelir', kategori: 'maas', degisken: true, miktar: null,
    tarih: '2026-09-15', tekrar: { tip: 'ay' } });
  depo.miktarGir(id, '2026-09-15', 50000);
  depo.miktarGir(id, '2026-10-15', 52500);
  const [eyl, eki, kas] = etkinlikler('2026-09-01', '2026-11-30').filter(e => !e.hazir);
  assert.equal(eyl.miktar, 50000);
  assert.equal(eki.miktar, 52500);
  assert.equal(eki.tahmin, null);
  assert.equal(kas.miktar, null);
  assert.equal(kas.tahmin, 51250); // (50000 + 52500) / 2
  depo.miktarGir(id, '2026-10-15', null);
  assert.deepEqual(depo.notAl(id).miktarlar, { '2026-09-15': 50000 });
  const v = donustur({ notlar: {
    a: { baslik: 'x', tarih: '2026-01-01', tur: 'gelir', degisken: true, miktarlar: { '2026-01-01': 5, 'kötü': 3, '2026-02-01': 'x' } },
    b: { baslik: 'y', tarih: '2026-01-01', tur: 'spor', degisken: true, miktarlar: { '2026-01-01': 5 } },
  } }).notlar;
  assert.deepEqual(v.a.miktarlar, { '2026-01-01': 5 });
  assert.equal(v.b.degisken, false);
  assert.deepEqual(v.b.miktarlar, {});
});

test('sürüm 3: değişme zamanı ve silinenler (eşleme için)', async () => {
  const v = donustur({ surum: 2, notlar: { a: { baslik: 'x', tarih: '2026-01-01' } }, ayarlar: {} });
  assert.equal(v.notlar.a.degisti, 0); // eski notun zamanı bilinmiyor
  assert.deepEqual(v.silinenler, {});
  assert.equal(v.ayarlar.degisti, 0);
  assert.deepEqual(donustur({ surum: 3, notlar: {}, silinenler: { a: 5, b: 'x' } }).silinenler, { a: 5 });

  await depo.baslat(yerelArka(sahteDepolama()));
  const once = Date.now();
  const id = depo.notEkle({ baslik: 'x', tur: 'is', tarih: '2026-11-20' });
  assert.ok(depo.notAl(id).degisti >= once);
  depo.notSil(id);
  assert.ok(depo.tumVeri().silinenler[id] >= once);
  depo.ayarGuncelle({ ozelGunlerGizli: true });
  assert.ok(depo.ayarlar().degisti >= once);
});

test('yedekten yükleme: yedekteki notlar yeni sayılır, yedekte olmayanlar silinmiş', async () => {
  await depo.baslat(yerelArka(sahteDepolama()));
  const eski = depo.notEkle({ baslik: 'eski', tur: 'is', tarih: '2026-11-20' });
  const once = Date.now();
  depo.veriDegistir({ surum: 2, notlar: { y: { baslik: 'yedek', tarih: '2026-01-01', degisti: 1 } }, silinenler: { y: 1 }, ayarlar: {} });
  const v = depo.tumVeri();
  assert.ok(v.notlar.y.degisti >= once);
  assert.equal(v.silinenler.y, undefined);
  assert.ok(v.silinenler[eski] >= once);
});
