// Seçenekli soru penceresi. sor('Silinsin mi?', [{ ad: 'Sil', deger: true, ana: true }, { ad: 'Vazgeç', deger: null }])
import { el } from './dom.js';
import { paraKutusu, paraOku } from './para.js';

// Sayı sorar: sorSayi('Tutar', { deger, ipucu }) → sayı | null (boş = null, Vazgeç = undefined)
export function sorSayi(baslik, { deger = null, ipucu = '', sil = false } = {}) {
  return new Promise(coz => {
    const d = document.getElementById('sor');
    let sonuc;
    const input = el('input', paraKutusu('tutar', deger, { class: 'sor-sayi', placeholder: ipucu }));
    const form = el('form', { method: 'dialog' },
      el('p', { class: 'sor-baslik' }, baslik),
      input,
      el('div', { class: 'dugmeler yan' },
        sil ? el('button', { type: 'button', class: 'tehlike', onclick: () => { sonuc = null; d.close(); } }, 'Tutarı sil') : null,
        el('span', { class: 'bosluk' }),
        el('button', { type: 'button', onclick: () => d.close() }, 'Vazgeç'),
        el('button', { type: 'submit', class: 'ana' }, 'Kaydet')));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const s = paraOku(input.value);
      if (s == null) return input.focus();
      sonuc = s;
      d.close();
    });
    d.replaceChildren(form);
    d.addEventListener('close', () => coz(sonuc), { once: true });
    d.showModal();
    input.focus();
  });
}

export function sor(baslik, secenekler) {
  return new Promise(coz => {
    const d = document.getElementById('sor');
    d.replaceChildren(
      el('p', { class: 'sor-baslik' }, baslik),
      el('div', { class: 'dugmeler' }, secenekler.map(s =>
        el('button', { type: 'button', class: s.ana ? 'ana' : (s.tehlike ? 'tehlike' : ''), onclick: () => { coz(s.deger); d.close(); } }, s.ad))),
    );
    d.addEventListener('close', () => coz(null), { once: true });
    d.showModal();
  });
}
