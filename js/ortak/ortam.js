// Uygulama nerede açık: bilgisayardaki yerel sürüm (sunucu.js, veri dosyaya) mı, telefon/internet sürümü (GitHub Pages, veri tarayıcıda) mı.
export const YEREL_SUNUCU = ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname);

// Telefon sürümü: dosyaları sakla (internetsiz açılış), tarayıcı veriyi kendiliğinden silmesin
export function telefonHazirla() {
  if (YEREL_SUNUCU || location.protocol !== 'https:') return;
  navigator.serviceWorker?.register('sw.js').catch(h => console.error('Service worker:', h));
  navigator.storage?.persist?.();
}
