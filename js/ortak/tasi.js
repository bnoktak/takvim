// Sürükle-bırak: notu başka güne taşır. Tekrarlı notta "yalnız bu gün / tümü" sorar.
import { sor } from './sor.js';
import { okunur, gunFarki } from './tarih.js';
import { tekrarliMi, tekrariKaydir, hepsiAyni } from '../tekrar/tekrar.js';
import * as depo from '../kayit/depo.js';

const TIP = 'text/x-takvim-not';

// Sürüklenebilir öğe için özellikler (el() ile kullanılır).
export function suruklenir(e) {
  if (e.hazir || !e.notId) return {};
  return {
    draggable: 'true',
    ondragstart: ev => {
      ev.stopPropagation();
      ev.dataTransfer.setData(TIP, JSON.stringify({ notId: e.notId, tarih: e.tarih }));
      ev.dataTransfer.effectAllowed = 'move';
      ev.currentTarget.classList.add('surukleniyor');
    },
    ondragend: ev => ev.currentTarget.classList.remove('surukleniyor'),
  };
}

// Bırakma hedefi (gün kutusu) için özellikler.
export function birakilir(hedefTarih) {
  const uygun = ev => ev.dataTransfer.types.includes(TIP);
  return {
    ondragover: ev => {
      if (!uygun(ev)) return;
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'move';
      ev.currentTarget.classList.add('birak-hedef');
    },
    ondragleave: ev => ev.currentTarget.classList.remove('birak-hedef'),
    ondrop: ev => {
      ev.currentTarget.classList.remove('birak-hedef');
      if (!uygun(ev)) return;
      ev.preventDefault();
      try {
        const { notId, tarih } = JSON.parse(ev.dataTransfer.getData(TIP));
        tasi(notId, tarih, hedefTarih).then(tasindi => { if (tasindi) nabiz(hedefTarih); });
      } catch { /* bozuk veri: yok say */ }
    },
  };
}

// Gün listesinde sıralama hedefi: aynı güne ait not üstüne bırakılınca birak(notId, alta) çağrılır.
export function siralanir(tarih, birak) {
  const uygun = ev => ev.dataTransfer.types.includes(TIP);
  const alta = ev => { const r = ev.currentTarget.getBoundingClientRect(); return ev.clientY > r.top + r.height / 2; };
  const temizle = ev => ev.currentTarget.classList.remove('sira-ust', 'sira-alt');
  return {
    ondragover: ev => {
      if (!uygun(ev)) return;
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'move';
      ev.currentTarget.classList.toggle('sira-alt', alta(ev));
      ev.currentTarget.classList.toggle('sira-ust', !alta(ev));
    },
    ondragleave: temizle,
    ondrop: ev => {
      temizle(ev);
      if (!uygun(ev)) return;
      ev.preventDefault();
      try {
        const v = JSON.parse(ev.dataTransfer.getData(TIP));
        if (v.tarih === tarih) birak(v.notId, alta(ev));
      } catch { /* bozuk veri: yok say */ }
    },
  };
}

// Taşıma bitince (takvim yeniden çizildikten sonra) bırakılan gün kısaca nabız atar.
function nabiz(tarih) {
  const h = document.querySelector(`.hucre[data-tarih="${tarih}"], .hafta-gun[data-tarih="${tarih}"]`);
  if (!h) return;
  h.classList.add('birakildi');
  h.addEventListener('animationend', e => { if (e.target === h) h.classList.remove('birakildi'); });
}

// Taşındıysa true döner (vazgeçilirse false).
export async function tasi(notId, kaynak, hedef) {
  const not = depo.notAl(notId);
  if (!not || kaynak === hedef) return false;
  const yapildi = not.yapilan.includes(kaynak);
  if (not.son && !tekrarliMi(not)) { // tatil: tümü kayar
    depo.notGuncelle(notId, tekrariKaydir(not, gunFarki(kaynak, hedef)));
    return true;
  }
  if (!tekrarliMi(not)) {
    depo.notGuncelle(notId, { tarih: hedef, yapilan: yapildi ? [hedef] : [], atlanan: [] });
    return true;
  }
  const mod = hepsiAyni(not) ? 'tum' : await sor(`"${not.baslik}" tekrarlanan bir not. Ne taşınsın?`, [
    { ad: `Yalnız bu günü (${okunur(kaynak)} → ${okunur(hedef)})`, deger: 'yalniz', ana: true },
    { ad: `Tüm tekrarları ${Math.abs(gunFarki(kaynak, hedef))} gün ${gunFarki(kaynak, hedef) > 0 ? 'ileri' : 'geri'} kaydır`, deger: 'tum' },
    { ad: 'Vazgeç', deger: null },
  ]);
  if (mod === 'tum') {
    depo.notGuncelle(notId, tekrariKaydir(not, gunFarki(kaynak, hedef)));
    return true;
  }
  if (mod === 'yalniz') {
    const { id, atlanan, yapilan, miktarlar, ...kalan } = not;
    depo.gunuAtla(notId, kaynak);
    const tutar = not.degisken ? { degisken: false, miktarlar: {}, miktar: miktarlar?.[kaynak] ?? null } : {};
    depo.notEkle({ ...kalan, ...tutar, tarih: hedef, tekrar: { tip: 'yok' }, yapilan: yapildi ? [hedef] : [] });
    return true;
  }
  return false;
}
