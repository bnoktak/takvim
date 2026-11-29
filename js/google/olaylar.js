// Google Takvim'e aktarılacak olaylar: bugünden itibaren 12 ay, her tekrar ayrı olay. Hazır günler aktarılmaz.
// Hatırlatma aynı gün: gelir 09:00, gider 19:00, diğerleri 09:00 (o saatte 30 dk'lık olay, anında uyarı).
// Yapıldı işaretli günde uyarı yok. Tatil: tüm gün, başlangıç–bitiş, uyarısız.
// Olay kimliği notId + tarihten → aynı gün hep aynı olay (yalnız değişenler yazılır).
import { etkinlikler } from '../ortak/etkinlikler.js';
import { gunEkle } from '../ortak/tarih.js';
import { paraYaz } from '../ortak/para.js';

export const SAATLER = { gelir: '09:00', gider: '19:00' };
const VARSAYILAN_SAAT = '09:00';
const SURE_DK = 30;
export const ZAMAN_DILIMI = 'Europe/Istanbul';
const GUN = 365;

// Google olay kimliği yalnız 0-9 ve a-v harfleri olabilir
const onaltilik = s => [...new TextEncoder().encode(s)].map(b => b.toString(16).padStart(2, '0')).join('');
export const olayId = (notId, tarih) => `tk${onaltilik(notId)}${tarih.replaceAll('-', '')}`;

// Değişti mi diye karşılaştırmak için kısa özet (olayın içinde saklanır)
function ozet(metin) {
  let h = 5381;
  for (let i = 0; i < metin.length; i++) h = (h * 33 + metin.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

function saatEkle(saat, dk) {
  const [s, d] = saat.split(':').map(Number);
  const t = s * 60 + d + dk;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

function baslik(e) {
  const tutar = e.miktar != null ? ` · ${paraYaz(e.miktar)} ₺` : e.tahmin != null ? ` · ~${paraYaz(e.tahmin)} ₺` : '';
  return `${e.yapildi ? '✓ ' : ''}${e.baslik}${e.yas != null ? ` (${e.yas})` : ''}${tutar}`;
}

function govde(e) {
  const g = {
    summary: baslik(e),
    description: [e.aciklama, 'Takvim uygulamasından aktarıldı; değiştirmek için uygulamayı kullan.'].filter(Boolean).join('\n\n'),
    status: 'confirmed',
  };
  if (e.tur === 'tatil') {
    Object.assign(g, { start: { date: e.tarihBas }, end: { date: gunEkle(e.son || e.tarihBas, 1) }, reminders: { useDefault: false, overrides: [] } });
  } else {
    const saat = SAATLER[e.tur] || VARSAYILAN_SAAT;
    Object.assign(g, {
      start: { dateTime: `${e.tarih}T${saat}:00`, timeZone: ZAMAN_DILIMI },
      end: { dateTime: `${e.tarih}T${saatEkle(saat, SURE_DK)}:00`, timeZone: ZAMAN_DILIMI },
      reminders: { useDefault: false, overrides: e.yapildi ? [] : [{ method: 'popup', minutes: 0 }] },
    });
  }
  g.extendedProperties = { private: { h: ozet(JSON.stringify(g)) } };
  return g;
}

// → [{ id, govde }] (govde.extendedProperties.private.h = içerik özeti)
export function olaylar(bugunT) {
  const liste = [];
  for (const e of etkinlikler(bugunT, gunEkle(bugunT, GUN))) {
    if (e.hazir) continue;
    // Tatil her gün için ayrı gelir: yalnız aralıktaki ilk günü tek olay yap
    if (e.tur === 'tatil' && e.tarih !== (e.tarihBas > bugunT ? e.tarihBas : bugunT)) continue;
    const id = olayId(e.notId, e.tur === 'tatil' ? e.tarihBas : e.tarih);
    liste.push({ id, govde: { ...govde(e), id } });
  }
  return liste;
}
