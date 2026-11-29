// Menü > Eşleme penceresi (anahtar gir/kaldır, durum) ve eşleme sorununda uyarı.
import { el } from '../ortak/dom.js';
import { bildirimGoster } from '../ortak/bildirim.js';
import * as esleme from './esleme.js';
import { DEPO } from './github.js';

const zamanYaz = z => new Date(z).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });

// Yetki/depo sorunu ya da bozuk veri: kalıcı uyarı (internet yokluğu sessiz; düzelince kendisi eşler)
export function baslat() {
  let kutu = null, sonHata = null;
  esleme.durumDinle(d => {
    const sorun = d.acik && d.hata && !d.internetYok ? d.hata : null;
    if (sorun && sorun !== sonHata) { kutu?.remove(); kutu = bildirimGoster('Eşleme yapılamadı', `${sorun} (Menü › Eşleme)`, 0); }
    if (!sorun && kutu) { kutu.remove(); kutu = null; }
    sonHata = sorun;
  });
  esleme.baslat();
}

function durumMetni(d) {
  if (d.calisiyor) return 'Eşleniyor…';
  if (d.internetYok) return 'İnternet yok; bağlanınca kendiliğinden eşlenecek.';
  if (d.hata) return `Sorun: ${d.hata}`;
  return d.son ? `Son eşleme: ${zamanYaz(d.son)}` : 'Henüz eşlenmedi.';
}

function acikGorunum(d, kapat) {
  return el('div', { class: 'esleme' },
    el('p', { class: 'sor-baslik' }, 'Eşleme açık'),
    el('p', { class: 'soluk' }, `Notlar GitHub'daki özel ${DEPO} deposuyla eşleniyor. Diğer cihazda da aynı anahtarı gir.`),
    el('p', { class: d.hata && !d.internetYok ? 'esleme-hata' : '' }, durumMetni(d)),
    el('div', { class: 'dugmeler yan' },
      el('button', { type: 'button', class: 'tehlike', onclick: () => esleme.kaldir() }, 'Bağlantıyı kaldır'),
      el('span', { class: 'bosluk' }),
      el('button', { type: 'button', disabled: d.calisiyor, onclick: () => esleme.esle() }, 'Şimdi eşle'),
      el('button', { type: 'button', class: 'ana', onclick: kapat }, 'Kapat')));
}

function kurulum(hata, kapat) {
  const giris = el('input', { type: 'password', autocomplete: 'off', spellcheck: 'false' });
  const mesaj = el('p', { class: 'esleme-hata' }, hata);
  const dugme = el('button', { type: 'submit', class: 'ana' }, 'Bağlan');
  const form = el('form', { class: 'not-form esleme' },
    el('p', { class: 'sor-baslik' }, 'Eşleme: telefon ve bilgisayar'),
    el('p', { class: 'soluk' }, `Notlar GitHub'daki özel ${DEPO} deposunda tutulur. Anahtar yalnız bu cihazda saklanır.`),
    el('ol', { class: 'soluk' },
      el('li', {}, 'GitHub\'da özel (Private) "takvim-veri" deposu aç.'),
      el('li', {}, el('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, 'Yeni anahtar (fine-grained token)'),
        ': Repository access → Only select → takvim-veri; Permissions → Contents → Read and write.'),
      el('li', {}, 'Anahtarı aşağıya yapıştır.')),
    el('label', {}, 'Anahtar', giris),
    mesaj,
    el('div', { class: 'dugmeler yan' },
      el('span', { class: 'bosluk' }),
      el('button', { type: 'button', onclick: kapat }, 'Vazgeç'),
      dugme));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const token = giris.value.trim();
    if (!token) return giris.focus();
    dugme.disabled = true; dugme.textContent = 'Bağlanıyor…';
    await esleme.baglan(token); // pencere duruma göre yeniden çizilir; anahtar yanlışsa hata kurulumda görünür
  });
  setTimeout(() => giris.focus());
  return form;
}

export function ac() {
  const d = document.getElementById('sor');
  const kapat = () => d.close();
  let bicim = null;
  const ciz = () => {
    const durum = esleme.durumAl();
    if (!durum.acik && bicim === 'kurulum') return; // yazılan anahtar silinmesin
    bicim = durum.acik ? 'acik' : 'kurulum';
    d.replaceChildren(durum.acik ? acikGorunum(durum, kapat) : kurulum(durum.hata, kapat));
  };
  const birak = esleme.durumDinle(ciz);
  d.addEventListener('close', birak, { once: true });
  ciz();
  d.showModal();
}
