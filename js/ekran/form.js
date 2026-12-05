// Not ekleme / düzenleme penceresi.
// Modlar: 'yeni', 'tek' (tekrarsız not), 'tum' (tüm tekrarlar), 'yalniz' (tekrarlı notun yalnız bir günü)
import { el } from '../ortak/dom.js';
import { sor } from '../ortak/sor.js';
import { TURLER, FORM_TURLERI, OLCUMLER } from '../ortak/turler.js';
import { GUNLER_KISA, haftaGunu, okunur, ayEkle, aySayisi, gunEkle } from '../ortak/tarih.js';
import { tekrarliMi, hepsiAyni } from '../tekrar/tekrar.js';
import * as depo from '../kayit/depo.js';
import { paraKutusu, paraOku } from '../ortak/para.js';
import { gymAlani, gymOku } from '../gym/formAlani.js';

const TEKRARLAR = [['yok', 'Tekrar yok'], ['hafta', 'Haftanın günleri'], ['gun', 'Her gün'], ['ay', 'Her ay'], ['yil', 'Her yıl']];
const PARA_TUR = ['gelir', 'gider'];
const PARA_BICIM = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
const KREDILER = ['kredi', 'araba', 'genelKredi']; // taksit/faiz sorulan gider kategorileri
const sayiOku = d => (d == null || d === '' || !isFinite(Number(d)) || Number(d) < 0 ? null : Number(d));

// liste: o günün not kimlikleri (çift tıkla açılınca); tekerle aralarında gezilir.
// kaynak: tıklanan öğenin konumu (getBoundingClientRect); pencere oradan büyüyerek açılır.
// yon: tekerle gezinirken 1 = sonraki, -1 = önceki (yeni not o yönden kayarak gelir).
export async function formAc({ notId = null, tarih, liste = null, kaynak = null, yon = 0 }) {
  const gecis = { kaynak, yon };
  if (!notId) return goster('yeni', null, tarih, null, gecis);
  const not = depo.notAl(notId);
  if (!not) return;
  const gezinme = liste && liste.length > 1 ? { liste, i: liste.indexOf(notId), tarih } : null;
  if (!tekrarliMi(not)) return goster('tek', not, not.tarih, gezinme, gecis);
  if (hepsiAyni(not)) return goster('tum', not, tarih, gezinme, gecis);
  const mod = await sor('Bu tekrarlanan bir not. Neyi değiştirmek istiyorsun?', [
    { ad: `Yalnız bu günü (${okunur(tarih)})`, deger: 'yalniz', ana: true },
    { ad: 'Tüm tekrarları', deger: 'tum' },
    { ad: 'Vazgeç', deger: null },
  ]);
  if (mod) goster(mod, not, tarih, gezinme, gecis);
}

const GEZINME_MS = 400; // tekerle en fazla ~0,4 sn'de bir not
let sonGezinme = 0;

function goster(mod, not, tarih, gezinme = null, { kaynak = null, yon = 0 } = {}) {
  const d = document.getElementById('form');
  let v = not || { baslik: '', tur: 'is', saat: '', uyari: 0, aciklama: '', tekrar: { tip: 'yok' } };
  // Yalnız bir gün düzenlenirken tutarı değişen notta o günün tutarı gelir
  if (mod === 'yalniz' && v.degisken) v = { ...v, miktar: v.miktarlar?.[tarih] ?? null };
  const tekrar = mod === 'yalniz' ? { tip: 'yok' } : { gunler: [], bitis: '', ...v.tekrar };
  const gosterTarih = mod === 'tum' ? v.tarih : tarih;
  const secGunler = tekrar.gunler?.length ? tekrar.gunler : [haftaGunu(gosterTarih)];
  // Gider: açılan günün "ödendi" işareti (yapilan; tekrarlıda her gün ayrı)
  const odendi = !!v.yapilan?.includes(mod === 'tek' ? v.tarih : tarih);

  const form = el('form', { class: 'not-form' },
    el('div', { class: 'form-ust' },
      el('h2', {}, mod === 'yeni' ? (not ? 'Notun kopyası' : 'Yeni not') : mod === 'yalniz' ? 'Yalnız bu günü değiştir' : 'Notu düzenle'),
      gezinme ? el('span', { class: 'gezinme', title: 'Fare tekeriyle notlar arasında geç' }, `${gezinme.i + 1} / ${gezinme.liste.length}`) : null),
    el('label', { class: 'baslik-alan' }, 'Başlık', el('input', { name: 'baslik', required: true, maxlength: 120, value: v.baslik, autocomplete: 'off' })),
    el('fieldset', { class: 'secim tur-secim' }, el('legend', {}, 'Tür'),
      FORM_TURLERI.map(t => el('label', {}, el('input', { type: 'radio', name: 'tur', value: t.deger, checked: formTur(v.tur) === t.deger }),
        el('span', { class: 'tur-simge', 'aria-hidden': 'true' }, t.simge), t.ad))),
    ayrintiAlani(v, odendi),
    // Tek satır: tarih + tekrar + bitiş (tatilde tatilin bitişi, tekrarlıda tekrarın bitişi; boşsa sürekli)
    el('div', { class: 'satir' },
      el('label', {}, el('span', { class: 'tarih-ad' }, mod === 'tum' ? 'Başlangıç' : 'Tarih'),
        el('input', { type: 'date', name: 'tarih', required: true, value: gosterTarih })),
      mod === 'yalniz' ? null : el('label', { class: 'tekrar-alan' }, 'Tekrar',
        el('select', { name: 'tip' }, TEKRARLAR.map(([k, ad]) => el('option', { value: k, selected: tekrar.tip === k }, ad)))),
      el('label', { class: 'son-alan' }, 'Bitiş', el('input', { type: 'date', name: 'son', value: v.son || '' })),
      mod === 'yalniz' ? null
        : el('label', { class: 'bitis-alan', title: 'Boş bırakılırsa sürekli' }, 'Bitiş', el('input', { type: 'date', name: 'bitis', value: tekrar.bitis || '' })),
      // Kredi giderlerinde (ev/araba/kredi) taksit sayısı ve faiz oranı. Bilgisayarda alt satırda; telefonda Tekrar'ın yanında (stil.css)
      el('label', { class: 'kredi-alan' }, 'Vade (ay)', el('input', { type: 'number', name: 'taksit', min: 0, step: 1, inputmode: 'numeric', value: v.taksit ?? '' })),
      el('label', { class: 'kredi-alan' }, 'Faiz oranı (%)', el('input', { type: 'number', name: 'faiz', min: 0, step: 'any', inputmode: 'decimal', value: v.faiz ?? '' })),
      // Ödendi işaretlenen ay sayısı / toplam vade (ve tutarları); guncelle doldurur
      // Ödenen (bu güne kadar "Ödendi" işaretli aylar; elle değiştirilemez) ve toplam vade; guncelle doldurur
      el('label', { class: 'kredi-alan vade-kutu' }, 'Ödenen', el('input', { class: 'vade-odenen', readonly: true, tabindex: -1 })),
      el('label', { class: 'kredi-alan vade-kutu' }, 'Toplam', el('input', { class: 'vade-toplam', readonly: true, tabindex: -1 }))),
    mod === 'yalniz' ? null : [
      el('fieldset', { class: 'secim hafta-alan' }, el('legend', {}, 'Günler'),
        GUNLER_KISA.map((ad, i) => el('label', {}, el('input', { type: 'checkbox', name: 'gun', value: i + 1, checked: secGunler.includes(i + 1) }), ad))),
      el('label', { class: 'onemli-sec isgunu-alan' }, el('input', { type: 'checkbox', name: 'isGunu', checked: !!tekrar.isGunu }),
        'Tatilse önceki iş günü'),
    ],
    // en altta açıklama
    el('label', {}, 'Açıklama', el('textarea', { name: 'aciklama', rows: 2, maxlength: 500 }, v.aciklama || '')),
    el('div', { class: 'dugmeler' },
      mod === 'yeni' ? null : el('button', { type: 'button', class: 'tehlike', onclick: () => sil(mod, not, tarih, d) }, 'Sil'),
      // Çoğalt: aynı bilgilerle yeni not formu (eski not değişmez; tarih değiştirilip kaydedilir)
      mod === 'yeni' ? null : el('button', { type: 'button', title: 'Aynı bilgilerle yeni not', onclick: () => goster('yeni', kopya(v), tarih) }, 'Çoğalt'),
      el('span', { class: 'bosluk' }),
      el('button', { type: 'button', onclick: () => d.close() }, 'Vazgeç'),
      el('button', { type: 'submit', class: 'ana' }, 'Kaydet')),
  );

  const alan = ad => form.elements[ad];
  let oncekiTur = formTur(v.tur); // Gelir/Gider'e geçilince tekrar kendiliğinden "Her ay"
  let sonKilit = null; // guncelle: en son kendiliğinden konan tekrar ('yil' | 'ay')
  const ac = (sec, acik) => { form.querySelectorAll(sec).forEach(x => { x.hidden = !acik; }); };
  const guncelle = () => {
    // Türe göre ayrıntılar sırayla açılır: Gelir/Gider → kategori → miktar
    const ft = form.querySelector('input[name=tur]:checked')?.value;
    const yon = form.querySelector('input[name=yon]:checked')?.value;
    const kat = !!yon && !!form.querySelector(`input[name=kat-${yon}]:checked`);
    ac('.para-alan', ft === 'para');
    for (const p of PARA_TUR) ac(`.kat-${p}`, ft === 'para' && yon === p);
    // Tekrarlı notta "tutar her ay değişir" seçilirse miktar sorulmaz (yalnız Gelir → Maaş ve Gider → Kart)
    // "Önceki iş gününe çek" yalnız Gelir → Maaş'ta
    const maas = ft === 'para' && yon === 'gelir' && form.querySelector('input[name=kat-gelir]:checked')?.value === 'maas';
    const kart = ft === 'para' && yon === 'gider' && form.querySelector('input[name=kat-gider]:checked')?.value === 'kart';
    // Doğum günü hep "Her yıl", maaş ve kart hep "Her ay": tekrar seçimi gösterilmez; bu türden çıkınca "Tekrar yok"a döner
    const yillik = !!TURLER[ft]?.yillik;
    const kilit = yillik ? 'yil' : maas || kart ? 'ay' : null;
    if (alan('tip')) {
      if (kilit) alan('tip').value = kilit;
      else if (sonKilit && alan('tip').value === sonKilit && ft !== 'para') alan('tip').value = 'yok'; // Gelir/Gider içinde "Her ay" kalır
    }
    sonKilit = kilit;
    if (alan('tip') && ft === 'para' && oncekiTur !== 'para' && alan('tip').value === 'yok') alan('tip').value = 'ay';
    oncekiTur = ft;
    const tekrarli = (alan('tip')?.value || 'yok') !== 'yok';
    ac('.degisken-alan', (maas || kart) && tekrarli);
    const degisken = (maas || kart) && tekrarli && alan('degisken').checked;
    // Tutar her ay değişirse miktar sorulmaz; kutu yerini korur (satır kaymasın)
    ac('.miktar-alan', ft === 'para' && kat);
    // Tutar her ay değişirse miktar kutusu taralı ve kapalı (yeri boş kalmasın)
    alan('miktar').disabled = degisken;
    form.querySelector('.miktar-alan').classList.toggle('kapali', degisken);
    const vade = Number(alan('taksit').value), gun = mod === 'tek' ? v.tarih : tarih,
      odenen = (v.yapilan ?? []).filter(x => x !== gun && x < gun).length + (alan('odendi').checked ? 1 : 0), tutar = paraOku(alan('miktar').value);
    const tl = x => PARA_BICIM.format(x);
    const yaz = (n, s) => (vade > 0 ? `${s} ay${tutar ? ` · ${tl(s * tutar)}` : ''}` : '');
    form.querySelector('.vade-odenen').value = yaz(vade, odenen);
    form.querySelector('.vade-toplam').value = yaz(vade, vade);
    ac('.odendi-alan', ft === 'para' && yon === 'gider');
    ac('.kredi-alan', ft === 'para' && yon === 'gider' && KREDILER.includes(form.querySelector('input[name=kat-gider]:checked')?.value));
    ac('.miktar-satir', ft === 'para' && (yon === 'gider' || kat));
    form.querySelectorAll('input[name=yon]').forEach(i => { i.required = ft === 'para'; });
    alan('miktar').required = ft === 'para' && kat && !degisken;
    ac('.sure-alan', !!TURLER[ft]?.sureli);
    ac('.olcum-alan', ft === 'takip');
    ac('.gym-alan', ft === 'spor');
    ac('.baslik-alan', ft !== 'spor'); // Gym'in başlığı hep "Gym"
    alan('baslik').required = ft !== 'spor';
    ac('.dogum-alan', ft === 'dogum');
    const tatil = ft === 'tatil';
    ac('.son-alan', tatil);
    alan('son').required = tatil;
    alan('son').min = alan('tarih').value;
    form.querySelector('.tarih-ad').textContent = tatil || mod === 'tum' || (alan('tip')?.value || 'yok') !== 'yok' ? 'Başlangıç' : 'Tarih';
    const tekrarAlan = form.querySelector('.tekrar-alan');
    if (tekrarAlan) tekrarAlan.hidden = tatil || !!kilit;
    if (tatil && alan('tip')) alan('tip').value = 'yok';
    const tip = alan('tip')?.value || 'yok';
    const hafta = form.querySelector('.hafta-alan');
    if (hafta) hafta.hidden = tip !== 'hafta';
    const isGunu = form.querySelector('.isgunu-alan');
    if (isGunu) isGunu.hidden = !(maas && tip === 'ay');
    const bitis = form.querySelector('.bitis-alan');
    if (bitis) bitis.hidden = tip === 'yok' || yillik || ft === 'halisaha'; // halısaha: tek tarih
  };
  form.addEventListener('input', guncelle);
  // Kredi + "Her ay": taksit yazılınca bitiş = son taksidin tarihi (36 → başlangıç + 35 ay); bitiş elle seçilince
  // taksit = başlangıçtan bitişe kadarki ay sayısı. Başlangıç değişince taksit korunur, bitiş yeniden hesaplanır.
  const aylik = () => alan('tip')?.value === 'ay' && !form.querySelector('.kredi-alan').hidden && alan('tarih').value;
  const taksitBitis = () => {
    const n = Number(alan('taksit').value);
    if (aylik() && Number.isInteger(n) && n > 0) alan('bitis').value = ayEkle(alan('tarih').value, n - 1);
  };
  alan('taksit').addEventListener('input', taksitBitis);
  alan('bitis')?.addEventListener('change', guncelle);
  alan('tarih').addEventListener('change', () => { if (alan('taksit').value) taksitBitis(); });
  alan('bitis')?.addEventListener('change', () => {
    if (aylik() && alan('bitis').value) { const n = aySayisi(alan('tarih').value, alan('bitis').value); alan('taksit').value = n || ''; }
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    kaydet(mod, not, tarih, new FormData(form), form);
    d.close();
  });

  // Tarih kutusuna tıklanınca hep gün kısmından başlasın (gün → ay → yıl, soldan sağa).
  // Sağdaki takvim simgesine tıklama olduğu gibi kalır.
  form.querySelectorAll('input[type=date]').forEach(i => i.addEventListener('mousedown', e => {
    if (e.clientX > i.getBoundingClientRect().right - 36) return;
    e.preventDefault();
    i.blur();
    i.focus();
  }));
  // Pencerenin dışına (karartılmış boşluğa) tıklanınca kapanır
  d.onclick = e => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  };
  // Teker aşağı → sonraki not, yukarı → önceki; baştan sona dönmez
  d.onwheel = gezinme ? e => {
    e.preventDefault();
    if (Date.now() - sonGezinme < GEZINME_MS || !e.deltaY) return;
    const j = gezinme.i + (e.deltaY > 0 ? 1 : -1);
    if (j < 0 || j >= gezinme.liste.length) return;
    sonGezinme = Date.now();
    formAc({ notId: gezinme.liste[j], tarih: gezinme.tarih, liste: gezinme.liste, yon: j > gezinme.i ? 1 : -1 });
  } : null;
  d.classList.remove('geciyor'); // önceki geçiş yarım kaldıysa takılı kalmasın
  if (d.open && yon && hareketVar()) {
    // Tekerle geçiş: yeni not yukarıdan/aşağıdan kayarak gelir (kayarken kaydırma çubuğu çıkmasın)
    form.classList.add(yon > 0 ? 'gec-sonraki' : 'gec-onceki');
    d.classList.add('geciyor');
    form.addEventListener('animationend', e => { if (e.target === form) d.classList.remove('geciyor'); });
  }
  d.replaceChildren(form);
  guncelle();
  // Dokunmatikte başlığa odaklanma: klavye kendiliğinden açılmasın. showModal ilk kutuya odaklanmasın diye
  // odak açılırken pencerenin kendisine verilir (autofocus); sonradan odak taşımak iPhone'da klavyeyi açabiliyor.
  const dokunmatik = matchMedia('(hover: none), (pointer: coarse)').matches;
  d.tabIndex = -1;
  d.toggleAttribute('autofocus', dokunmatik);
  if (!d.open) {
    d.classList.toggle('buyu', hareketVar() && !!kaynak?.width);
    d.showModal();
    if (d.classList.contains('buyu')) buyut(d, kaynak);
  }
  if (dokunmatik) { if (document.activeElement !== d) d.focus(); } else alan('baslik').focus();
}

const hareketVar = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Pencere tıklanan öğenin yerinden ve boyundan büyüyerek açılır.
function buyut(d, r) {
  const s = d.getBoundingClientRect();
  const dx = r.left + r.width / 2 - (s.left + s.width / 2);
  const dy = r.top + r.height / 2 - (s.top + s.height / 2);
  d.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${r.width / s.width}, ${r.height / s.height})`, opacity: 0 },
    { opacity: 1, offset: 0.4 },
    { transform: 'none', opacity: 1 },
  ], { duration: 300, easing: 'cubic-bezier(.2, .8, .2, 1)' });
}

function kaydet(mod, not, tarih, fd, form) {
  const saat = not?.saat || null; // saat formdan kalktı; eski notlarda korunur
  const tip = fd.get('tip') || 'yok';
  const ft = fd.get('tur') || 'is';
  const tur = ft === 'para' ? fd.get('yon') : ft;
  const t = TURLER[tur];
  const maas = tur === 'gelir' && fd.get('kat-gelir') === 'maas';
  const kart = tur === 'gider' && fd.get('kat-gider') === 'kart';
  const olcum = Object.fromEntries(OLCUMLER.map(([k]) => [k, sayiOku(fd.get(k))]).filter(([, d]) => d != null));
  const deger = {
    baslik: tur === 'spor' ? TURLER.spor.ad : fd.get('baslik').trim(),
    tur,
    onemli: !!not?.onemli, // işaret formdan kalktı; eski notlarda korunur
    // "Tüm tekrarlar aynı" seçeneği kalktı (Maaş/Kart'ta "tutar her ay değişir" seçili değilse zaten hepsi aynı); eski işaret korunur
    sabit: mod === 'yalniz' ? false : tip !== 'yok' && !t.aralik && !!not?.sabit && fd.get('degisken') !== 'on',
    degisken: (maas || kart) && tip !== 'yok' && fd.get('degisken') === 'on',
    miktar: t.miktarli ? paraOku(fd.get('miktar')) : null,
    kategori: t.kategoriler ? fd.get(`kat-${tur}`) || 'diger' : null,
    sure: t.sureli && sayiOku(fd.get('sure')) != null ? sayiOku(fd.get('sure')) / 60 : null, // formda dakika, kayıtta saat
    olcum: tur === 'takip' && (Object.keys(olcum).length || not?.olcum?.km != null)
      ? { ...(not?.olcum?.km != null ? { km: not.olcum.km } : {}), ...olcum } : null,
    gym: tur === 'spor' ? gymOku(form, not?.gym) : null,
    son: t.aralik ? fd.get('son') || null : null,
    dogumYili: tur === 'dogum' && Number.isInteger(sayiOku(fd.get('dogumYili'))) ? sayiOku(fd.get('dogumYili')) : null,
    ...(tur === 'gider' && KREDILER.includes(fd.get('kat-gider')) ? { taksit: sayiOku(fd.get('taksit')) ?? undefined, faiz: sayiOku(fd.get('faiz')) ?? undefined } : { taksit: undefined, faiz: undefined }),
    tarih: fd.get('tarih'),
    saat,
    uyari: saat ? not.uyari ?? 0 : null,
    aciklama: (fd.get('aciklama') || '').trim(),
    tekrar: tip === 'yok' || t.aralik ? { tip: 'yok' } : {
      tip,
      gunler: tip === 'hafta' ? fd.getAll('gun').map(Number) : [],
      ...(maas && tip === 'ay' && fd.get('isGunu') === 'on' ? { isGunu: true } : {}),
      bitis: t.yillik || tur === 'halisaha' ? null : fd.get('bitis') || null,
    },
  };
  const odendi = tur === 'gider' ? fd.get('odendi') === 'on' : null; // gider: formdaki "Ödendi"
  if (mod === 'yeni') return depo.notEkle(odendi ? { ...deger, yapilan: [deger.tarih] } : deger);
  if (mod === 'tum') {
    const yapilan = odendi == null ? not.yapilan : [...not.yapilan.filter(x => x !== tarih), ...(odendi ? [tarih] : [])];
    return depo.notGuncelle(not.id, { ...deger, yapilan });
  }
  // Tarih değişirse "yapıldı" işareti yeni tarihe taşınır
  const yapildi = odendi ?? not.yapilan.includes(mod === 'tek' ? not.tarih : tarih);
  if (mod === 'tek') return depo.notGuncelle(not.id, { ...deger, yapilan: yapildi ? [deger.tarih] : [], atlanan: [] });
  // yalniz: o gün atlanır, yerine ayrı tek not
  depo.gunuAtla(not.id, tarih);
  depo.notEkle({ ...deger, yapilan: yapildi ? [deger.tarih] : [] });
}

// Çoğaltılacak notun bilgileri: kimlik, yapıldı/atlanan işaretleri ve aylık tutarlar alınmaz
function kopya(v) {
  const { id, yapilan, atlanan, miktarlar, ...gerisi } = v;
  return gerisi;
}

const formTur = tur => (PARA_TUR.includes(tur) ? 'para' : tur);

// Türün hemen altında, yalnız o türde görünen alanlar
function ayrintiAlani(v, odendi) {
  const sayiAlan = (ad, etiket, adim, deger, { placeholder, ...ek } = {}) => el('label', ek, etiket,
    el('input', { type: 'number', name: ad, min: 0, step: String(adim), inputmode: 'decimal', placeholder, value: deger ?? '' }));
  return el('div', { class: 'ayrinti' },
    el('div', { class: 'para-alan' },
      el('fieldset', { class: 'secim' }, el('legend', {}, 'Gelir mi, gider mi?'),
        PARA_TUR.map(p => el('label', {}, el('input', { type: 'radio', name: 'yon', value: p, checked: v.tur === p }),
          `${TURLER[p].simge} ${TURLER[p].ad}`))),
      PARA_TUR.map(p => el('fieldset', { class: `secim kat-${p}` }, el('legend', {}, 'Kategori'),
        Object.entries(TURLER[p].kategoriler).map(([k, ad]) => el('label', {},
          el('input', { type: 'radio', name: `kat-${p}`, value: k, checked: v.tur === p && v.kategori === k }), ad)))),
      // Solda Miktar, sağında "Tutar her ay değişir" (Maaş/Kart) ve "Ödendi" (gider) aynı satırda
      el('div', { class: 'miktar-satir' },
        el('label', { class: 'miktar-alan' }, 'Miktar (₺)',
          el('input', paraKutusu('miktar', v.miktar))),
        el('label', { class: 'onemli-sec degisken-alan' }, el('input', { type: 'checkbox', name: 'degisken', checked: !!v.degisken }),
          'Tutar her ay değişir'),
        el('label', { class: 'onemli-sec odendi-alan' }, el('input', { type: 'checkbox', name: 'odendi', checked: odendi }), 'Ödendi'))),
    el('label', { class: 'dogum-alan' }, 'Doğum yılı',
      el('input', { type: 'number', name: 'dogumYili', min: 1900, max: new Date().getFullYear(), step: 1, inputmode: 'numeric', value: v.dogumYili ?? '' })),
    gymAlani(v.gym),
    sayiAlan('sure', 'Süre', 5, v.sure != null ? Math.round(v.sure * 60) : null, { class: 'sure-alan', placeholder: 'dakika' }),
    el('details', { class: 'olcum-alan', open: true },
      el('summary', {}, 'Ölçümler'),
      el('div', { class: 'olcum-izgara' }, OLCUMLER.map(([k, ad, adim]) => sayiAlan(k, ad, adim, v.olcum?.[k])))),
  );
}

// Tekrarlı notta: yalnız bu gün / bu gün ve sonrası (bitiş bir gün öncesine çekilir) / tümü
async function sil(mod, not, tarih, d) {
  if (mod !== 'tek' && tekrarliMi(not)) {
    const secim = await sor(`"${not.baslik}" tekrarlanan bir not. Ne silinsin?`, [
      { ad: `Yalnız bu günü (${okunur(tarih)})`, deger: 'yalniz' },
      { ad: 'Bu günü ve sonrasını', deger: 'sonrasi' },
      { ad: 'Tüm tekrarları', deger: 'tum', tehlike: true },
      { ad: 'Vazgeç', deger: null },
    ]);
    if (!secim) return;
    if (secim === 'yalniz') depo.gunuAtla(not.id, tarih);
    else if (secim === 'tum' || tarih <= not.tarih) depo.notSil(not.id); // ilk günden itibaren = tümü
    else {
      const bitis = gunEkle(tarih, -1);
      depo.notGuncelle(not.id, { tekrar: { ...not.tekrar, bitis: not.tekrar.bitis && not.tekrar.bitis < bitis ? not.tekrar.bitis : bitis } });
    }
    return d.close();
  }
  const evet = await sor(mod === 'tum' ? 'Bu not tüm tekrarlarıyla silinsin mi?' : 'Bu not silinsin mi?', [
    { ad: 'Sil', deger: true, tehlike: true },
    { ad: 'Vazgeç', deger: null },
  ]);
  if (evet) {
    depo.notSil(not.id);
    d.close();
  }
}
