# Yapılacaklar

## Sıradaki iş
- Ertelendi (kullanıcı: şimdilik kalsın): simgeler telefonda ve bilgisayarda farklı (emoji cihazın çizimi). Çözüm: kendi tek tip SVG simgeleri (bağımlılıksız).
- Ortak Gelir/Gider (takvim-ortak) ve aile deposu (takvim-aile) kodu hazır; kullanıcı depoları + anahtarları açıp cihazlara girecek (baba: ortak; anne kullanmayacak, aile deposu gerekmez); gerçek anahtarla deneme bekleniyor.
- EŞLEME bitti (ESLEME.md): eşleme, PWA, site, Google Takvim aktarma çalışıyor. Kullanıcı ilk hatırlatmanın (gelir 09:00 / gider 19:00) iPhone'da gelip gelmediğini söyleyecek. Kod değişince: commit + kullanıcı git push.
- Kullanıcı deneyecek: klavye kısayolları, Çoğalt, doğum yılı/yaş, "Tutarı girilmedi" listesi.
- Reddedildi: geri al, spor hedef/seri, PDF/çıktı.
- SEÇİLDİ: A) Google Takvim'e otomatik aktarma (tek yön: uygulama → Google Takvim; telefonun kendi takvimi hatırlatır) + B) GitHub'a yedek (özel depo, geçmişli). Önce plan + onay. Kullanıcıya sorulacak: GitHub hesabı var mı; telefon Android mi iPhone mu; Google hesabı telefonda takvimle bağlı mı. Telefondan eklenen not uygulamaya gelmez (iki yönlü eşleme ayrı, büyük iş) — kullanıcıya açıklandı.
- Cevaplar: GitHub hesabı var; telefon iPhone; Google hesabı telefonda giriş yapılı.
- Kullanıcı İspanyolca uygulamasını hatırlattı (telefon + bilgisayar, GitHub ile eşleme). Önerilen yeni model: uygulama GitHub Pages'ta, veri özel GitHub deposunda (her cihazda bir kez anahtar/token) → telefondan da ekle/sil + internette geçmişli yedek; hatırlatma için Google Takvim aktarması (tarayıcıdan, sunucusuz). Yerel dosya kaydı yedek olarak kalabilir. Kullanıcı onayı ve ayrıntılı plan bekleniyor.
- İspanyolca uygulaması (D:\1-Harddisk\Claude Apps\ispanyolca) incelendi: kod herkese açık depo + GitHub Pages; veri gizli Gist (js/senkron.js: token yalnız cihazda, her eşitlemede birleştirme, açılışta/20 sn boşta/arka plana geçince); PWA (sw.js, manifest). Takvim için öneri: aynı yapı ama veri gizli Gist yerine ÖZEL depoda (gizli Gist bağlantıyı bilen herkese açık; maaş/kredi bilgisi var). Not bazında birleştirme için notlara değişme zamanı + silinenler listesi → surum 3 dönüştürücü. veri/ yedek/ .gitignore'da. Önerilen: (1) otomatik yedeği OneDrive/Google Drive klasörüne de yaz (küçük iş); (2) notları Google Takvim'e otomatik aktar (telefonda takvimin kendi hatırlatması; Google Cloud projesi + Google girişi gerekir; telefonda yalnız görüntüleme); (3) telefondan not eklemek istenirse sonra Firebase. GitHub: yedek/geçmiş olur, bildirim olmaz. .ics abonelik: herkese açık adres gerekir, Google geç yeniler.
- Görsel inceleme (kullanıcı istedi, başlanmadı): ekranları tek tek ekran görüntüsüyle gözden geçir (takvim, yıl, özet, form, listeler, telefon görünümü); sorunları ve önerileri kullanıcıya sun, onayla uygula.
- Kullanıcı yeni türleri, formu, Özet'i, sağ tıkı, sütun daraltmayı, maaş seçeneklerini (iş günü, değişken tutar) ve binlik noktalı tutarı deneyecek; geri bildirime göre düzeltme.
- Tarih girişi için seçenekler sunuldu (hızlı düğmeler, temaya uygun mini takvim, okunur gösterim vb.); kullanıcı henüz seçmedi.

- Kullanıcı masaüstü kısayolunu (penceresiz açılış) ve Menü > "Uygulamayı kapat"ı deneyecek.
- Kullanıcı yeni formu (tek satır tarih/tekrar/bitiş, maaş kilidi, ölçümler), aramayı ve kilo grafiğini deneyecek.

## Sonra
- 2. aşama: hesap/bütçe (gelir/gider miktarları, kategoriler ve maaşın aylık tutarlarıyla aylık hesap). Netleşmedi.
- En son: Firebase (Google girişi) + internete koyma; telefonda kullanım. Yeni araç (firebase-tools) gerekir: önce izin.
