// Arka uç: veriyi yerel sunucu üzerinden uygulama klasöründeki veri/takvim.json dosyasına kaydeder.
// Arayüz: { oku(), yaz(veri) }. Sürüm yedeğini ve günlük yedeği sunucu alır.
// eski: önceki arka uç (tarayıcı deposu); dosya henüz yoksa oradaki notlar bir kez dosyaya aktarılır
// (tarayıcıdaki kopya silinmez).
const SURE_MS = 10000;

export function dosyaArka({ adres = '/api/veri', eski = null, getir = globalThis.fetch?.bind(globalThis) } = {}) {
  let bekleyen = null; // gönderilmeyi bekleyen en son veri (metin)
  let gonderim = null;

  async function gonder(metin) {
    const y = await getir(adres, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: metin,
      signal: AbortSignal.timeout(SURE_MS), // sunucu yanıt vermezse takılı kalmasın
    }).catch(() => { throw new Error('Kayıt dosyasına ulaşılamadı.'); });
    if (!y.ok) throw new Error((await y.text()) || 'Kaydedilemedi.');
  }

  // Aynı anda tek gönderim; arada gelen değişikliklerden yalnız en sonuncusu gönderilir
  async function sirala() {
    while (bekleyen != null) {
      const metin = bekleyen;
      bekleyen = null;
      try { await gonder(metin); } catch (h) { bekleyen ??= metin; throw h; }
    }
  }

  const arka = {
    async oku() {
      let y;
      try { y = await getir(adres, { cache: 'no-store' }); } catch { throw new Error('Kayıt dosyasına ulaşılamadı. Uygulamayı baslat.bat ile aç.'); }
      if (y.status === 204) {
        const tarayicida = eski?.oku() ?? null;
        if (tarayicida) await arka.yaz(tarayicida);
        return tarayicida;
      }
      if (!y.ok) throw new Error((await y.text()) || 'Kayıt dosyası okunamadı.');
      return y.json();
    },
    yaz(veri) {
      bekleyen = JSON.stringify(veri);
      gonderim ??= sirala().finally(() => { gonderim = null; });
      return gonderim;
    },
  };
  return arka;
}
