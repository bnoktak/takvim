// GitHub'daki özel depoda tek dosya: oku → { veri, sha } (dosya yoksa veri null), yaz(veri, sha).
// sha uyuşmazsa (başka cihaz araya girdiyse) hata.cakisma = true. İnternet yoksa hata.internet = true.
// Yetki/depo sorununda hata.yetki = true.
export const DEPO = 'bnoktak/takvim-veri';

const b64 = metin => {
  const b = new TextEncoder().encode(metin);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};
const b64coz = c => new TextDecoder().decode(Uint8Array.from(atob(c.replace(/\s/g, '')), h => h.charCodeAt(0)));

function hata(y, depo) {
  const ad = depo.split('/')[1];
  const yetki = {
    401: 'GitHub anahtarı geçersiz ya da süresi dolmuş.',
    403: `Anahtarın ${ad} deposuna yazma izni yok (Contents: Read and write olmalı).`,
    404: `${ad} deposu bulunamadı ya da anahtar bu depoya izinli değil.`,
  }[y.status];
  if (yetki) return Object.assign(new Error(yetki), { yetki: true });
  if (y.status === 409 || y.status === 422) return Object.assign(new Error('Başka bir cihaz aynı anda kaydetti.'), { cakisma: true });
  return new Error(`GitHub şu an yanıt vermiyor (${y.status}).`);
}

// depo: 'sahip/ad', yol: depodaki dosya
export function githubDosya(token, getir = (...a) => fetch(...a), depo = DEPO, yol = 'takvim.json') {
  const adres = `https://api.github.com/repos/${depo}/contents/${yol}`;
  async function istek(method, govde, kabul = 'application/vnd.github+json') {
    try {
      return await getir(adres, {
        method, cache: 'no-store', signal: AbortSignal.timeout(20000),
        headers: { Authorization: `Bearer ${token}`, Accept: kabul, 'X-GitHub-Api-Version': '2022-11-28' },
        body: govde && JSON.stringify(govde),
      });
    } catch {
      throw Object.assign(new Error('İnternet bağlantısı yok.'), { internet: true });
    }
  }

  return {
    async oku() {
      const y = await istek('GET');
      if (y.status === 404) return { veri: null, sha: null }; // dosya yok (depo yoksa yazarken anlaşılır)
      if (!y.ok) throw hata(y, depo);
      const j = await y.json();
      let metin;
      if (j.encoding === 'base64') metin = b64coz(j.content);
      else { // 1 MB üstü dosyada içerik ayrıca istenir
        const h = await istek('GET', null, 'application/vnd.github.raw+json');
        if (!h.ok) throw hata(h, depo);
        metin = await h.text();
      }
      try { return { veri: JSON.parse(metin), sha: j.sha }; }
      catch { throw new Error(`GitHub'daki ${yol} bozuk; üzerine yazılmadı.`); }
    },
    async yaz(veri, sha) {
      const y = await istek('PUT', { message: 'Takvim eşleme', content: b64(JSON.stringify(veri, null, 2)), ...(sha ? { sha } : {}) });
      if (!y.ok) throw hata(y, depo);
      return (await y.json()).content.sha;
    },
  };
}
