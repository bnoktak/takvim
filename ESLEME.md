# Eşleme planı (telefon + bilgisayar + Google Takvim) — ONAYLANDI, uygulanacak

Örnek: İspanyolca uygulaması (D:\1-Harddisk\Claude Apps\ispanyolca, js/senkron.js, sw.js). Fark: veri gizli Gist değil ÖZEL depoda.

## Yapı
- Kod: herkese açık depo `takvim` → GitHub Pages (bnoktak.github.io/takvim). `.gitignore`: veri/, yedek/.
- Veri: özel depo `takvim-veri` → `takvim.json`. Token (yalnız bu depo, Contents okuma/yazma) her cihazda bir kez girilir, yalnız o cihazın tarayıcısında durur.
- Her cihazda yerel kopya (tarayıcı); internetsiz çalışır, internet gelince eşler.
- Bilgisayar: yerel sürüm (kısayol, localhost) kalır → veri/takvim.json + otomatik yedek + GitHub eşleme. Telefon: Pages sitesi, ana ekrana eklenir (PWA).

## Adımlar
1. ✅ YAPILDI — Veri biçimi surum 3: notlara `degisti` (zaman), `silinenler {id: zaman}`, ayarlara zaman. Dönüştürücü 2→3, önce yedek.
2. ✅ YAPILDI (js/esleme/; gerçek anahtarla henüz denenmedi) — js/kayit/senkron.js: GitHub içerik API'si (oku: içerik+sha; yaz: sha ile; çakışırsa yeniden oku → birleştir → yaz). Birleştirme: not bazında yeni olan kazanır; silme daha yeniyse silinir. Ne zaman: açılış, değişiklikten ~5 sn sonra, arka plana geçince, internet gelince. Menü > "Eşleme": token gir/sil, son eşleme zamanı, hata uyarısı.
3. ✅ YAPILDI — PWA: manifest, service worker, iPhone simgesi.
4. ✅ YAPILDI (site: https://bnoktak.github.io/takvim/; güncellemek için commit + kullanıcı push eder) — Git + GitHub: depo, Pages yayını (push kullanıcının girişiyle, Terminal'de).
5. ✅ YAPILDI (aktarma çalıştı, iPhone takviminde görünüyor, 2026-11-29; iPhone için calendar.google.com/calendar/syncselect işaretlenmeli) — Google Takvim aktarması (tek yön): Google Identity Services (tarayıcıdan, sunucusuz). Uygulama Google'da ayrı "Takvim" takvimi açar (kullanıcının kendi takvimine dokunmaz). Önümüzdeki 12 ayın olayları tek tek, tüm gün; olay kimliği notId+tarih'ten → yalnız değişenler yazılır, kalkanlar silinir. Hazır günler aktarılmaz. Uygulanan: tüm gün yerine hatırlatma saatinde 30 dk'lık olay (API tüm gün olayda "aynı gün 09:00" uyarısı veremez); tatil tüm gün, uyarısız; yapıldı günde uyarı yok. Giriş 1 saat (sunucusuz olduğu için); o sürede değişiklik kendiliğinden aktarılır, sonra Menü > Google Takvim > Aktar. Takvim kimliği ayarlar.googleTakvimId (eşlenir).
6. Testler (birleştirme, dönüştürücü, olay listesi), notlar.

## Kullanıcının yapacakları (adım adım anlatılacak)
- GitHub: özel `takvim-veri` deposu, ince ayarlı token. (Kod deposu `takvim` push ile.)
- Google Cloud: proje + OAuth istemci kimliği (izinli adresler: bnoktak.github.io, localhost:8080), Takvim API açık.
- iPhone: Ayarlar > Takvim > Hesaplar > Google'da takvimler açık; Safari'de site → Paylaş → Ana Ekrana Ekle → token gir.

## Kararlar (onaylandı)
- Hatırlatma: tüm Gelirler → aynı gün 09:00. Tüm Giderler → aynı gün 19:00. Diğer notlar → aynı gün 09:00.
- Yerel sürüm bilgisayarda kalır.
- Telefon sürümü (localhost dışı): veri tarayıcıda (localStorage) + eşleme, "Yedek al" dosya indirir, "Uygulamayı kapat" yok (js/ortak/ortam.js). sw.js yalnız https'te.
- Eşleme gerçek anahtarla doğrulandı (telefon ↔ bilgisayar çalışıyor, 2026-11-29).
- Plan tamamlandı. Kalan: uyarının o saatte iPhone'da gerçekten geldiği kullanıcıdan teyit edilecek.

## Ortak Gelir/Gider (2026-12-03)
- Baba da telefonda kullanır; yalnız Gelir/Gider ortak. Ortak depo `takvim-ortak` → `gelir-gider.json` (ayar yok). Anahtarlar: kullanıcının ve babanın ayrı, ikisi de yalnız takvim-ortak'a izinli (Contents: Read and write).
- Babanın telefonunda kişisel eşleme yok: kendi notları yalnız telefonunda (ara sıra Yedek al).
- Tür değişip ortaktan çıkan not ortak dosyada silindi işaretlenir; kişiselden çıkan işaretsiz çıkarılır (eski sürümlü cihaz silmesin).
- Bildirim için baba kendi Google hesabıyla Aktar yapar (Google Cloud'da test kullanıcısı eklemek gerekebilir).
- Anne de kullanır (2026-12-05): anne ve baba ortak kişisel depo `takvim-aile` (Eşleme › Kişisel › Depo adı; localStorage'da `depo`). Varsayılandan farklı depoda kişisel kanal Gelir/Gider dahil her şeyi taşır. Baba: takvim-ortak + takvim-aile; anne: yalnız takvim-aile.
