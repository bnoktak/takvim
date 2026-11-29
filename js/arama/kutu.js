// Üst çubuktaki arama kutusu: yazdıkça sonuçlar açılır; tıklayınca o güne gider, not ise açar.
// Klavye: ↓/↑ sonuçlar arasında, Enter aç, Esc temizle.
import { el } from '../ortak/dom.js';
import { TURLER } from '../ortak/turler.js';
import { bugun, gunEkle, gunFarki, kalanYazi, kisaOkunur } from '../ortak/tarih.js';
import { ozelGunler } from '../ozelgunler/ozelgunler.js';
import * as depo from '../kayit/depo.js';
import * as durum from '../ortak/durum.js';
import { formAc } from '../ekran/form.js';
import { ara } from './ara.js';

let kutu, giris, panel;
let sonuclar = [], secili = 0;
let hazirOnbellek = { gun: null, liste: [] };

// Hazır günler (önümüzdeki bir yıl) günde bir kez hesaplanır; hicri takvim hesabı yavaştır
function hazirlar(b) {
  if (hazirOnbellek.gun !== b) hazirOnbellek = { gun: b, liste: ozelGunler(b, gunEkle(b, 366)) };
  const ay = depo.ayarlar();
  return ay.ozelGunlerGizli ? [] : hazirOnbellek.liste.filter(o => !ay.gizliOzelGunler.includes(o.id));
}

// ust: üst çubuk; kutu orada kalır (ust.js yeniden çizerken .arama'yı korur)
export function kur(ust) {
  giris = el('input', {
    type: 'search', class: 'arama-giris', placeholder: 'Ara… (not, doğum günü, bayram)', autocomplete: 'off',
    'aria-label': 'Notlarda ara', oninput: () => { secili = 0; goster(); }, onkeydown: tus, onfocus: goster,
  });
  panel = el('ul', { class: 'arama-sonuc', hidden: true, role: 'listbox' });
  kutu = el('div', { class: 'arama' }, giris, panel);
  ust.append(kutu);
  document.addEventListener('pointerdown', e => { if (!kutu.contains(e.target)) kapat(); });
}

// Veri değişince açık sonuçlar tazelenir
export function ciz() { if (!panel.hidden) goster(); }

function kapat() { panel.hidden = true; }

function goster() {
  const b = bugun();
  const q = giris.value.trim();
  sonuclar = ara(depo.notlar(), hazirlar(b), q, b);
  if (q.length < 2) return kapat();
  secili = Math.min(secili, Math.max(0, sonuclar.length - 1));
  panel.replaceChildren(...(sonuclar.length
    ? sonuclar.map((s, i) => {
      const fark = gunFarki(b, s.tarih);
      return el('li', { role: 'option', 'aria-selected': i === secili ? 'true' : 'false' },
        el('button', { type: 'button', class: `arama-satir tur-${s.tur}${i === secili ? ' secili' : ''}`, onclick: ev => sec(s, ev) },
          el('span', { class: 'arama-simge', 'aria-hidden': 'true' }, TURLER[s.tur]?.simge || '📌'),
          el('span', { class: 'arama-baslik' }, s.baslik),
          el('span', { class: 'arama-tarih' }, s.gecmis ? `${kisaOkunur(s.tarih)} (geçti)` : `${kisaOkunur(s.tarih)} · ${kalanYazi(fark)}`)));
    })
    : [el('li', { class: 'arama-bos' }, 'Sonuç yok.')]));
  panel.hidden = false;
}

function sec(s, ev) {
  kapat();
  const kaynak = ev?.currentTarget?.getBoundingClientRect?.() ?? null;
  durum.degistir({ secili: s.tarih, ay: s.tarih.slice(0, 7), gorunum: 'ay' });
  if (s.notId) formAc({ notId: s.notId, tarih: s.tarih, kaynak });
}

function tus(e) {
  if (e.key === 'Escape') { giris.value = ''; kapat(); giris.blur(); return; }
  if (panel.hidden || !sonuclar.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    secili = (secili + (e.key === 'ArrowDown' ? 1 : -1) + sonuclar.length) % sonuclar.length;
    goster();
    panel.querySelector('.secili')?.scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') {
    e.preventDefault();
    sec(sonuclar[secili], { currentTarget: panel.querySelector('.secili') });
  }
}
