// Uygulamayı bu bilgisayarda açmak için küçük yerel sunucu (ek kurulum gerektirmez).
// Notları veri/takvim.json dosyasına kaydeder (sunucu/kayit.js).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dosyaKayit } from './sunucu/kayit.js';

const KOK = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080; // deneme için PORT ile değiştirilebilir
const kayit = dosyaKayit(KOK);
const EN_BUYUK = 50 * 1024 * 1024; // gelen veri sınırı
// Yalnız bu bilgisayardaki takvim sayfası veriye erişebilsin (başka siteler değil)
const IZINLI = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
const izinli = istek => IZINLI.has(istek.headers.host)
  && (!istek.headers.origin || IZINLI.has(istek.headers.origin.replace(/^http:\/\//, '')));

function govdeOku(istek) {
  return new Promise((tamam, hata) => {
    const parcalar = []; let boy = 0;
    istek.on('data', p => { boy += p.length; if (boy > EN_BUYUK) { hata(new Error('Veri çok büyük.')); istek.destroy(); } else parcalar.push(p); });
    istek.on('end', () => tamam(Buffer.concat(parcalar).toString('utf8')));
    istek.on('error', hata);
  });
}

// /api/veri: GET okur (yoksa 204), PUT kaydeder; /api/yedek: PUT yedek/ klasörüne yedek dosyası yazar; /api/kapat: POST sunucuyu kapatır
async function api(istek, yanit) {
  if (!izinli(istek)) { yanit.writeHead(403); return yanit.end(); }
  try {
    if (istek.url === '/api/kapat' && istek.method === 'POST') {
      await kayit.bitir();
      yanit.writeHead(204); yanit.end();
      return setTimeout(() => process.exit(0), 100);
    }
    if (istek.url === '/api/yedek') {
      if (istek.method !== 'PUT') { yanit.writeHead(405); return yanit.end(); }
      const ad = await kayit.yedekYaz(await govdeOku(istek));
      yanit.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); return yanit.end(ad);
    }
    if (istek.method === 'GET') {
      const metin = await kayit.oku();
      if (metin == null) { yanit.writeHead(204, { 'Cache-Control': 'no-store' }); return yanit.end(); }
      yanit.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      return yanit.end(metin);
    }
    if (istek.method === 'PUT') {
      await kayit.yaz(await govdeOku(istek));
      yanit.writeHead(204); return yanit.end();
    }
    yanit.writeHead(405); yanit.end();
  } catch (h) {
    console.error('Kayıt hatası:', h.message);
    yanit.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    yanit.end(h.message);
  }
}

const TURLER = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

http.createServer(async (istek, yanit) => {
  let yol = decodeURIComponent(new URL(istek.url, 'http://yerel').pathname);
  if (['/api/veri', '/api/yedek', '/api/kapat'].includes(yol)) return api(istek, yanit);
  if (yol.endsWith('/')) yol += 'index.html';
  const dosya = path.join(KOK, path.normalize(yol));
  // Not ve yedek dosyaları yalnız /api/veri ile okunur
  const ilk = path.relative(KOK, dosya).split(path.sep)[0].toLowerCase();
  if (!dosya.startsWith(KOK) || ilk === 'veri' || ilk === 'yedek') { yanit.writeHead(403); return yanit.end(); }
  try {
    const icerik = await readFile(dosya);
    yanit.writeHead(200, {
      'Content-Type': TURLER[path.extname(dosya)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    yanit.end(icerik);
  } catch {
    yanit.writeHead(404);
    yanit.end('Bulunamadı');
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Takvim açık: http://localhost:${PORT}  (kapatmak için bu pencereyi kapat)`);
});
