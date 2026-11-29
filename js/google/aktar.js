// Notları Google Takvim'e aktarır (tek yön). Google'da uygulamanın açtığı ayrı "Takvim (uygulama)" takvimine yazar;
// kullanıcının kendi takvimlerine dokunamaz (izin: calendar.app.created). Giriş Google Identity Services ile, sunucusuz.
// Giriş 1 saat geçerli; o sürede notlar değişince kendiliğinden yeniden aktarılır (yalnız değişen olaylar).
import * as depo from '../kayit/depo.js';
import { bugun } from '../ortak/tarih.js';
import { olaylar, ZAMAN_DILIMI } from './olaylar.js';

// Google Cloud'daki OAuth istemci kimliği (gizli değil). Boşsa aktarma kapalı.
export const ISTEMCI = '1094168023956-8q5ulnds19hhb6ve66bikduql4ormfmm.apps.googleusercontent.com';
const KAPSAM = 'https://www.googleapis.com/auth/calendar.app.created';
const API = 'https://www.googleapis.com/calendar/v3';
const TAKVIM_ADI = 'Takvim (uygulama)';
const ANAHTAR = 'takvim-google';
const BEKLE_MS = 15000, ESZAMANLI = 4;

let gis = null, token = null, tokenBitis = 0, zaman = null, calisan = null;
let durum = { calisiyor: false, ilerleme: null, hata: null, son: null };
const dinleyiciler = new Set();
export function durumAl() { return durum; }
export function durumDinle(f) { dinleyiciler.add(f); return () => dinleyiciler.delete(f); }
function guncelle(d) { durum = { ...durum, ...d }; dinleyiciler.forEach(f => f(durum)); }

const kayitli = () => { try { return JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch { return {}; } };

export function baslat() {
  guncelle({ son: kayitli().son ?? null });
  depo.abone(() => {
    if (girisli()) { clearTimeout(zaman); zaman = setTimeout(aktar, BEKLE_MS); }
  });
}

export const girisli = () => token && Date.now() < tokenBitis;

// Son aktarmadan sonra not değişti mi
export function guncelMi() {
  const son = durum.son;
  if (!son) return false;
  const v = depo.tumVeri();
  return Math.max(0, ...Object.values(v.notlar).map(n => n.degisti), ...Object.values(v.silinenler)) <= son;
}

// Google giriş kitaplığını önceden yükler (giriş penceresi tıklamayla hemen açılsın diye)
export function hazirla() {
  gis ??= new Promise((coz, red) => {
    const s = Object.assign(document.createElement('script'), { src: 'https://accounts.google.com/gsi/client', async: true });
    s.onload = () => coz(globalThis.google.accounts.oauth2);
    s.onerror = () => { gis = null; red(new Error('Google\'a ulaşılamadı. İnternet var mı?')); };
    document.head.append(s);
  });
  return gis;
}

// Tıklamayla çağrılmalı (Google giriş penceresi açar). hazirla() önceden bitmiş olmalı.
export function girisYap(oauth2) {
  return new Promise((coz, red) => {
    oauth2.initTokenClient({
      client_id: ISTEMCI, scope: KAPSAM,
      callback: y => {
        if (y.error || !oauth2.hasGrantedAllScopes(y, KAPSAM)) return red(new Error('Google izni verilmedi.'));
        token = y.access_token; tokenBitis = Date.now() + (Number(y.expires_in) - 60) * 1000;
        coz();
      },
      error_callback: () => red(new Error('Google girişi kapatıldı.')),
    }).requestAccessToken({ prompt: '' });
  });
}

async function istek(yontem, yol, govde, deneme = 0) {
  const y = await fetch(API + yol, {
    method: yontem,
    headers: { Authorization: `Bearer ${token}`, ...(govde ? { 'Content-Type': 'application/json' } : {}) },
    body: govde && JSON.stringify(govde),
  }).catch(() => { throw new Error('İnternet bağlantısı yok.'); });
  if ((y.status === 429 || y.status === 403) && deneme < 4) { // çok hızlı: biraz bekleyip yeniden
    const metin = await y.text();
    if (y.status === 429 || /rate|quota|Limit/i.test(metin)) {
      await new Promise(r => setTimeout(r, 2000 * (deneme + 1)));
      return istek(yontem, yol, govde, deneme + 1);
    }
    throw new Error(`Google izin vermedi (403).`);
  }
  if (y.status === 401) { token = null; throw new Error('Google oturumu sona erdi; yeniden "Aktar"a bas.'); }
  if (!y.ok) { const h = new Error(`Google hatası (${y.status}).`); h.durum = y.status; throw h; }
  return y.status === 204 ? null : y.json();
}

async function takvimBul() {
  const id = depo.ayarlar().googleTakvimId;
  if (id) {
    try { await istek('GET', `/calendars/${encodeURIComponent(id)}`); return id; } catch (h) { if (h.durum !== 404) throw h; }
  }
  const t = await istek('POST', '/calendars', { summary: TAKVIM_ADI, timeZone: ZAMAN_DILIMI });
  depo.ayarGuncelle({ googleTakvimId: t.id }); // eşlemeyle diğer cihaz da aynı takvimi kullanır
  return t.id;
}

async function mevcutOlaylar(yol) {
  const m = new Map();
  let sayfa = '';
  do {
    const s = new URLSearchParams({ maxResults: '2500', timeMin: `${bugun()}T00:00:00+03:00`, fields: 'items(id,extendedProperties),nextPageToken' });
    if (sayfa) s.set('pageToken', sayfa);
    const y = await istek('GET', `${yol}?${s}`);
    for (const o of y.items || []) m.set(o.id, o.extendedProperties?.private?.h ?? null);
    sayfa = y.nextPageToken;
  } while (sayfa);
  return m;
}

export function aktar() {
  if (calisan) return calisan;
  clearTimeout(zaman);
  calisan = (async () => {
    guncelle({ calisiyor: true, hata: null, ilerleme: null });
    try {
      if (!girisli()) throw new Error('Google girişi gerekli; "Aktar"a bas.');
      const baslangic = Date.now();
      const yol = `/calendars/${encodeURIComponent(await takvimBul())}/events`;
      const mevcut = await mevcutOlaylar(yol);
      const istenen = olaylar(bugun());
      const isler = [];
      for (const o of istenen) {
        const h = mevcut.get(o.id);
        if (!mevcut.has(o.id)) isler.push(() => istek('POST', yol, o.govde).catch(e => {
          if (e.durum === 409) return istek('PUT', `${yol}/${o.id}`, o.govde); // önceden silinmiş olay: geri getir
          throw e;
        }));
        else if (h !== o.govde.extendedProperties.private.h) isler.push(() => istek('PUT', `${yol}/${o.id}`, o.govde));
        mevcut.delete(o.id);
      }
      for (const id of mevcut.keys()) isler.push(() => istek('DELETE', `${yol}/${id}`).catch(e => { if (e.durum !== 410 && e.durum !== 404) throw e; }));
      let biten = 0;
      guncelle({ ilerleme: isler.length ? `0 / ${isler.length}` : null });
      const sira = [...isler];
      await Promise.all(Array.from({ length: ESZAMANLI }, async () => {
        while (sira.length) { await sira.shift()(); guncelle({ ilerleme: `${++biten} / ${isler.length}` }); }
      }));
      localStorage.setItem(ANAHTAR, JSON.stringify({ son: baslangic }));
      guncelle({ calisiyor: false, ilerleme: null, son: baslangic });
    } catch (h) {
      console.error('Google aktarma hatası:', h);
      guncelle({ calisiyor: false, ilerleme: null, hata: h.message });
    } finally {
      calisan = null;
    }
  })();
  return calisan;
}
