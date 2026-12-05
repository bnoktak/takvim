// Menü > Eşleme penceresi: iki bölüm (kişisel notlar, ortak Gelir/Gider), her birinde anahtar gir/kaldır ve durum;
// eşleme sorununda uyarı.
import { el } from '../ortak/dom.js';
import { bildirimGoster } from '../ortak/bildirim.js';
import * as esleme from './esleme.js';

const zamanYaz = z => new Date(z).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });

const BILGI = {
  kisisel: {
    baslik: 'Kişisel notlar', ad: 'takvim-veri',
    aciklama: 'Gelir/Gider dışındaki notların ve ayarların. Yalnız kendi cihazlarına gir.',
  },
  ortak: {
    baslik: 'Ortak Gelir/Gider', ad: 'takvim-ortak',
    aciklama: 'Yalnız Gelir/Gider notları; bu anahtarı giren herkes (ör. ailen) aynı gelir/giderleri görür ve düzenler.',
  },
};
const bilgi = k => BILGI[k.ortak ? 'ortak' : 'kisisel'];

// Yetki/depo sorunu ya da bozuk veri: kalıcı uyarı (internet yokluğu sessiz; düzelince kendisi eşler)
export function baslat() {
  for (const k of esleme.KANALLAR) {
    let kutu = null, sonHata = null;
    k.durumDinle(d => {
      const sorun = d.acik && d.hata && !d.internetYok ? d.hata : null;
      if (sorun && sorun !== sonHata) {
        kutu?.remove();
        kutu = bildirimGoster(`Eşleme yapılamadı (${bilgi(k).baslik})`, `${sorun} (Menü › Eşleme)`, 0);
      }
      if (!sorun && kutu) { kutu.remove(); kutu = null; }
      sonHata = sorun;
    });
  }
  esleme.baslat();
}

function durumMetni(d) {
  if (d.calisiyor) return 'Eşleniyor…';
  if (d.internetYok) return 'İnternet yok; bağlanınca kendiliğinden eşlenecek.';
  if (d.hata) return `Sorun: ${d.hata}`;
  return d.son ? `Son eşleme: ${zamanYaz(d.son)}` : 'Henüz eşlenmedi.';
}

function acikGorunum(k, d) {
  const b = bilgi(k);
  return el('div', { class: 'esleme' },
    el('p', { class: 'sor-baslik' }, `${b.baslik}: eşleme açık`),
    el('p', { class: 'soluk' }, k.ortak || k.depoAdi === k.varsayilanDepo ? `${b.aciklama} Depo: ${k.depoAdi}.`
      : `Aile deposu ${k.depoAdi}: Gelir/Gider dahil tüm notlar bu depoyu kullanan herkesle paylaşılır.`),
    el('p', { class: d.hata && !d.internetYok ? 'esleme-hata' : '' }, durumMetni(d)),
    el('div', { class: 'dugmeler yan' },
      el('button', { type: 'button', class: 'tehlike', onclick: () => k.kaldir() }, 'Bağlantıyı kaldır'),
      el('span', { class: 'bosluk' }),
      el('button', { type: 'button', disabled: d.calisiyor, onclick: () => k.esle() }, 'Şimdi eşle')));
}

function kurulum(k, hata) {
  const b = bilgi(k);
  const giris = el('input', { type: 'password', autocomplete: 'off', spellcheck: 'false' });
  // Kişiselde depo seçilebilir: kendi cihazlarında takvim-veri; annenin/babanın telefonunda takvim-aile
  const depo = k.ortak ? null : el('input', { type: 'text', value: k.depoAdi.split('/')[1], autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' });
  const dugme = el('button', { type: 'submit', class: 'ana' }, 'Bağlan');
  const form = el('form', { class: 'not-form esleme' },
    el('p', { class: 'sor-baslik' }, `${b.baslik}: eşleme kapalı`),
    el('p', { class: 'soluk' }, `${b.aciklama} Anahtar yalnız bu cihazda saklanır.`),
    el('details', {},
      el('summary', { class: 'soluk' }, 'Anahtar nasıl alınır?'),
      el('ol', { class: 'soluk' },
        el('li', {}, `GitHub'da özel (Private) "${b.ad}" deposu aç.`),
        el('li', {}, el('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, 'Yeni anahtar (fine-grained token)'),
          `: Repository access → Only select → ${b.ad}; Permissions → Contents → Read and write.`),
        el('li', {}, 'Anahtarı aşağıya yapıştır.'))),
    depo ? el('label', {}, 'Depo adı', depo) : null,
    depo ? el('p', { class: 'soluk' }, 'Kendi cihazlarında takvim-veri. Başka bir depo yazılırsa (ör. takvim-aile) Gelir/Gider dahil tüm notlar o depoyla eşlenir.') : null,
    el('label', {}, 'Anahtar', giris),
    el('p', { class: 'esleme-hata' }, hata),
    el('div', { class: 'dugmeler yan' }, el('span', { class: 'bosluk' }), dugme));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const token = giris.value.trim();
    if (!token) return giris.focus();
    dugme.disabled = true; dugme.textContent = 'Bağlanıyor…';
    const ad = depo?.value.trim();
    await k.baglan(token, ad ? (ad.includes('/') ? ad : `${k.varsayilanDepo.split('/')[0]}/${ad}`) : null); // bölüm duruma göre yeniden çizilir; anahtar yanlışsa hata kurulumda görünür
  });
  return form;
}

// Bir kanalın bölümü: durum değişince yeniden çizilir (kurulumda yazılan anahtar silinmesin diye kurulum kalırsa çizilmez)
function bolum(k) {
  const kap = el('div', { class: 'esleme-bolum' });
  let bicim = null;
  const ciz = d => {
    if (!d.acik && bicim === 'kurulum' && !d.hata) return;
    bicim = d.acik ? 'acik' : 'kurulum';
    kap.replaceChildren(d.acik ? acikGorunum(k, d) : kurulum(k, d.hata));
  };
  ciz(k.durumAl());
  return { kap, birak: k.durumDinle(ciz) };
}

export function ac() {
  const d = document.getElementById('sor');
  const kapat = () => d.close();
  const bolumler = esleme.KANALLAR.map(bolum);
  d.addEventListener('close', () => bolumler.forEach(b => b.birak()), { once: true });
  d.replaceChildren(el('div', { class: 'esleme-pencere' },
    el('p', { class: 'sor-baslik' }, 'Eşleme: telefon ve bilgisayar'),
    bolumler.map(b => b.kap),
    el('div', { class: 'dugmeler yan' }, el('span', { class: 'bosluk' }), el('button', { type: 'button', class: 'ana', onclick: kapat }, 'Kapat'))));
  d.showModal();
}
