// Listede tek etkinlik satırı. ac({ notId, tarih }) düzenleme penceresini açar.
import { el } from './dom.js';
import { TURLER, OLCUMLER } from './turler.js';
import { kisaOkunur } from './tarih.js';
import { suruklenir } from './tasi.js';
import { sorSayi } from './sor.js';
import * as depo from '../kayit/depo.js';

const PARA = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });
const ISARET_MS = 450; // "yapıldı" hareketi bitince kaydedilir

export function kalem(e, ac, { tarihGoster = false, sira = 0 } = {}) {
  const alt = [tarihGoster && !e.son ? kisaOkunur(e.tarih) : null, e.saat || null, ...ayrinti(e), e.tekrarli ? '↻ tekrarlı' : null, e.aciklama || null]
    .filter(Boolean).join(' · ');
  const govde = [el('span', { class: 'kalem-baslik' }, e.baslik), alt ? el('span', { class: 'kalem-alt' }, alt) : null];

  return el('li', {
    class: `kalem tur-${e.tur} ${e.renk || ''}${e.yapildi ? ' yapildi' : ''}${e.onemli ? ' onemli' : ''}`, style: `--i:${sira}`,
    ...suruklenir(e),
  },
    e.tur === 'is'
      ? el('input', { type: 'checkbox', checked: e.yapildi, 'aria-label': 'Yapıldı', onchange: ev => isaretle(ev, e) })
      : el('span', { class: 'simge', 'aria-hidden': 'true' }, TURLER[e.tur].simge),
    e.hazir
      ? el('div', { class: 'kalem-govde' }, govde)
      : el('button', { type: 'button', class: 'kalem-govde', onclick: ev => ac({ notId: e.notId, tarih: e.tarih, kaynak: ev.currentTarget.getBoundingClientRect() }) }, govde),
    e.onemli ? el('span', { class: 'onem-isaret', title: 'Önemli' }, '★') : null,
    miktarAlani(e),
    e.hazir
      ? el('button', { type: 'button', class: 'kucuk', title: 'Bu günü her yıl gizle', onclick: () => gizle(e.ozelId) }, 'Gizle')
      : null,
  );
}

// Tutar: sabit tutar yazılır. Her ay değişen tutarda o günün tutarı (tıklanınca düzeltilir),
// girilmemişse soluk tahmin (önceki tutarların ortalaması) ve "Tutarı gir" düğmesi.
function miktarAlani(e) {
  const isaret = TURLER[e.tur].isaret || '';
  if (!e.degisken) return e.miktar != null ? el('span', { class: 'kalem-miktar' }, `${isaret}${PARA.format(e.miktar)}`) : null;
  const gir = () => tutarGir(e);
  if (e.miktar != null) {
    return el('button', { type: 'button', class: 'kalem-miktar duzelt', title: 'Bu ayın tutarını değiştir', onclick: gir },
      `${isaret}${PARA.format(e.miktar)}`);
  }
  return el('button', {
    type: 'button', class: 'kalem-miktar tutar-gir', onclick: gir,
    title: e.tahmin != null ? 'Tahmin (bu yıl girilenlerin ortalaması). Tıkla, bu ayın tutarını gir.' : 'Bu ayın tutarını gir',
  }, e.tahmin != null ? `~${PARA.format(e.tahmin)}` : 'Tutarı gir');
}

async function tutarGir(e) {
  const deger = await sorSayi(`${e.baslik} · ${kisaOkunur(e.tarih)} tutarı (₺)`, {
    deger: e.miktar, ipucu: e.tahmin != null ? `ortalama: ${PARA.format(e.tahmin)}` : 'ör. 52.000', sil: e.miktar != null,
  });
  if (deger !== undefined) depo.miktarGir(e.notId, e.tarih, deger);
}

const SAYI = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
const OLCUM_KISA = { kilo: 'kg', sinav: 'şınav', mekik: 'mekik', barfiks: 'barfiks', kosu: 'dk koşu', ip: 'ip atlama' };

// Türe özel kısa bilgiler: kategori, süre, tatil aralığı, ölçümler
function ayrinti(e) {
  const t = TURLER[e.tur];
  const out = [];
  if (e.yas != null) out.push(`${e.yas} yaşında`);
  if (t.kategoriler && e.kategori) out.push(`${t.ad}: ${t.kategoriler[e.kategori]}`);
  if (e.taksit != null) out.push(e.taksitNo ? `${e.taksitNo}/${e.taksit} taksit` : `${e.taksit} taksit`);
  if (e.faiz != null) out.push(`%${SAYI.format(e.faiz)} faiz`);
  if (e.son) out.push(`${kisaOkunur(e.tarihBas ?? e.tarih)} – ${kisaOkunur(e.son)}`);
  if (e.gym?.programAd) out.push(e.gym.programAd);
  if (e.gym?.ekstra.length) out.push(`+${e.gym.ekstra.length} ekstra`);
  if (e.sure) out.push(`${Math.round(e.sure * 60)} dk`);
  if (e.olcum) for (const [k] of OLCUMLER) if (e.olcum[k] != null) out.push(`${SAYI.format(e.olcum[k])} ${OLCUM_KISA[k]}`);
  return out;
}

// İşaretlenince önce küçük bir hareket, sonra kayıt. Hareket sırasında geri alınırsa kayıt iptal.
function isaretle(ev, e) {
  const li = ev.target.closest('.kalem');
  if (li.zamanlayici) {
    clearTimeout(li.zamanlayici);
    li.zamanlayici = null;
    li.classList.remove('tamamlaniyor');
    return;
  }
  if (!ev.target.checked) return depo.yapildiDegistir(e.notId, e.tarih);
  li.classList.add('tamamlaniyor');
  li.zamanlayici = setTimeout(() => depo.yapildiDegistir(e.notId, e.tarih), ISARET_MS);
}

function gizle(id) {
  const g = depo.ayarlar().gizliOzelGunler;
  if (!g.includes(id)) depo.ayarGuncelle({ gizliOzelGunler: [...g, id] });
}
