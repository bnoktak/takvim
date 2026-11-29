// Menü > Google Takvim penceresi: aktar düğmesi, durum.
import { el } from '../ortak/dom.js';
import * as aktar from './aktar.js';
import { SAATLER } from './olaylar.js';

const zamanYaz = z => new Date(z).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });

function durumMetni(d) {
  if (d.calisiyor) return d.ilerleme ? `Aktarılıyor… ${d.ilerleme}` : 'Aktarılıyor…';
  if (d.hata) return `Sorun: ${d.hata}`;
  if (!d.son) return 'Henüz aktarılmadı.';
  return `Son aktarma: ${zamanYaz(d.son)}${aktar.guncelMi() ? ' (güncel)' : ' — sonra değişiklik oldu, yeniden aktar.'}`;
}

export function ac() {
  const d = document.getElementById('sor');
  let oauth2 = null;
  const ciz = () => {
    const s = aktar.durumAl();
    const kurulu = !!aktar.ISTEMCI;
    d.replaceChildren(el('div', { class: 'esleme' },
      el('p', { class: 'sor-baslik' }, 'Google Takvim'),
      el('p', { class: 'soluk' }, `Notlar Google'da ayrı "Takvim (uygulama)" takvimine aktarılır (12 ay); telefonun takvimi hatırlatır: `
        + `gelir ${SAATLER.gelir}, gider ${SAATLER.gider}, diğerleri 09:00. Hazır günler aktarılmaz. Giriş 1 saat geçerli; bu sürede değişiklikler kendiliğinden aktarılır.`),
      el('p', { class: s.hata ? 'esleme-hata' : '' }, kurulu ? durumMetni(s) : 'Kurulum bekleniyor (Google istemci kimliği girilmedi).'),
      el('div', { class: 'dugmeler yan' },
        el('span', { class: 'bosluk' }),
        el('button', { type: 'button', onclick: () => d.close() }, 'Kapat'),
        el('button', {
          type: 'button', class: 'ana', disabled: !kurulu || s.calisiyor || (!oauth2 && !aktar.girisli()),
          onclick: async () => {
            try { if (!aktar.girisli()) await aktar.girisYap(oauth2); } catch (h) { return bildir(h.message); }
            aktar.aktar();
          },
        }, 'Aktar'))));
  };
  const bildir = m => { ciz(); d.querySelector('.esleme > p:nth-of-type(3)').textContent = m; };
  if (aktar.ISTEMCI) aktar.hazirla().then(o => { oauth2 = o; ciz(); }, h => bildir(h.message));
  const birak = aktar.durumDinle(ciz);
  d.addEventListener('close', birak, { once: true });
  ciz();
  d.showModal();
}
