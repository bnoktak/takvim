// Notlar + hazır günler → tarih aralığındaki etkinlikler (ekranların ortak kaynağı).
import * as depo from '../kayit/depo.js';
import { olusumlar, tekrarliMi } from '../tekrar/tekrar.js';
import { ozelGunler } from '../ozelgunler/ozelgunler.js';
import { sonTutar } from './para.js';
import { gunEkle } from './tarih.js';

// Etkinlik: { anahtar, tarih, baslik, tur, saat, uyari, aciklama, notId?, ozelId?, hazir, resmi, tekrarli, yapildi, onemli }
export function etkinlikler(bas, son) {
  const liste = [];
  for (const n of depo.notlar()) {
    for (const t of olusumlar(n, bas, son)) liste.push(nottan(n, t));
  }
  const ay = depo.ayarlar();
  { // hepsini gizleme artık üstteki tür filtresinde (filtre.js)
    for (const o of ozelGunler(bas, son)) {
      if (ay.gizliOzelGunler.includes(o.id)) continue;
      const aciklama = [o.resmi ? 'Resmî tatil' : null, o.aciklama || null, o.tahmini ? 'tarih tahmini' : null].filter(Boolean).join(' · ');
      liste.push({
        anahtar: `oz|${o.id}|${o.tarih}`, tarih: o.tarih, baslik: o.ad, tur: 'hazir', saat: '',
        aciklama, ozelId: o.id, renk: hazirRenk(o), hazir: true, resmi: o.resmi, yarim: !!o.yarim, tekrarli: false, yapildi: false,
      });
    }
  }
  return liste.sort(sirala);
}

// Hazır günün renk grubu: dinî (bayram, arife, kandil), resmî tatil, diğer özel günler
const DINI = ['ramazan', 'kurban', 'arife-ramazan', 'arife-kurban', 'regaip', 'mirac', 'berat', 'kadir', 'mevlid'];
function hazirRenk(o) {
  if (o.yarim) return 'hazir-resmi'; // yarım gün tatil: turuncu
  return DINI.includes(o.id) ? 'hazir-dini' : o.resmi ? 'hazir-resmi' : 'hazir-ozel';
}

function nottan(n, t) {
  return {
    anahtar: `${n.id}|${t}`, tarih: t, baslik: n.baslik, tur: n.tur, saat: n.saat || '',
    uyari: n.uyari ?? 0, miktar: n.degisken ? n.miktarlar?.[t] ?? null : n.miktar ?? null,
    degisken: !!n.degisken, tahmin: n.degisken ? sonTutar(n, t) : null, aciklama: n.aciklama || '', notId: n.id, hazir: false, resmi: false,
    onemli: !!n.onemli, taksit: n.taksit ?? null,
    // Ödenen taksidin sırası: bu güne kadar (dahil) ödendi işaretlenen gün sayısı (3/36 gibi)
    taksitNo: n.taksit && n.yapilan.includes(t) ? n.yapilan.filter(x => x <= t).length : null, faiz: n.faiz ?? null, sira: n.sira ?? null, kategori: n.kategori ?? null, sure: n.sure ?? null, olcum: n.olcum ?? null, gym: n.gym ?? null, son: n.son ?? null, tarihBas: n.tarih,
    tekrarli: tekrarliMi(n), yapildi: n.yapilan.includes(t), yas: yas(n, t),
  };
}

// Doğum gününde o yıl kaç yaşına girdiği (doğum yılı girilmişse)
export function yas(n, t) {
  return n.tur === 'dogum' && n.dogumYili ? Number(t.slice(0, 4)) - n.dogumYili : null;
}

// Tarih → hazır günler → elle verilen sıra (gun.js) → önemliler → saatsizler → saate göre
function sirala(a, b) {
  if (a.tarih !== b.tarih) return a.tarih < b.tarih ? -1 : 1;
  if (a.hazir !== b.hazir) return a.hazir ? -1 : 1;
  const sa = a.sira ?? Infinity, sb = b.sira ?? Infinity;
  if (sa !== sb) return sa < sb ? -1 : 1;
  if (!!a.onemli !== !!b.onemli) return a.onemli ? -1 : 1;
  return a.saat.localeCompare(b.saat);
}

export function gunlereGore(liste) {
  const m = new Map();
  for (const e of liste) {
    if (!m.has(e.tarih)) m.set(e.tarih, []);
    m.get(e.tarih).push(e);
  }
  return m;
}

// Geçmiş tarihli, yapılmamış, tekrarsız "yapılacak"lar
export function gecikenler(bugunT) {
  return depo.notlar()
    .filter(n => n.tur === 'is' && !tekrarliMi(n) && n.tarih < bugunT && !n.yapilan.includes(n.tarih)
      && !n.atlanan.includes(n.tarih))
    .map(n => nottan(n, n.tarih))
    .sort(sirala);
}

// Tutarı her ay değişen notlarda (maaş, kredi kartı) günü geçmiş ama tutarı girilmemiş günler (son EKSIK_GUN gün)
const EKSIK_GUN = 60;
export function eksikTutarlar(bugunT) {
  const liste = [];
  for (const n of depo.notlar()) {
    if (!n.degisken) continue;
    for (const t of olusumlar(n, gunEkle(bugunT, -EKSIK_GUN), gunEkle(bugunT, -1))) {
      if (n.miktarlar?.[t] == null) liste.push(nottan(n, t));
    }
  }
  return liste.sort(sirala);
}
