# Harita (dosya → ne yapar → bağlı olduğu dosyalar)

## Sayfa
- index.html → iskelet: #ust, main#ana (#liste, #takvim, #gun), pencereler #form, #sor → stil.css, main.js
- css/stil.css → gece mavisi tema, tür renkleri (.tur-*), geçişler, yerleşim (3 sütun / ≤1150 iki / ≤760 tek), form ayrıntıları, özet
- js/main.js → bağlantı noktası: kaydı başlatır, EKRANLAR'ı kurar, her değişiklikte hepsini çizer → depo, dosya, yerel, durum, ekran/*, uyari; kaydedilemezse kalıcı uyarı (depo.kayitDinle)

## Kayıt (js/kayit)
- depo.js → tüm veri işlemleri (miktarGir: tek günün tutarı), abonelik, kayitDinle (kayıt hatası; 5 sn'de bir yeniden dener); açılışta eski sürümse önce yedekle sonra dönüştürüp yaz → surum.js
- surum.js → veri biçimi (SURUM 4: not.degisti, silinenler, ayarlar.degisti — eşleme için; 3→4 Gym ölçümleri → Takip notu), dönüştürücü 1→2→3→4, doğrulama → turler.js, tarih.js
- dosya.js → asıl arka uç: /api/veri (GET/PUT) → veri/takvim.json; sıralı gönderim; dosya yoksa tarayıcıdaki notları bir kez aktarır
- yerel.js → (eski) localStorage `takvim-veri`; eski sürüm kopyası `takvim-veri-yedek-surumN` (üzerine yazılmaz)
- yedek.js → Yedek al: /api/yedek ile yedek/ klasörüne yazar; yedekten yükle → depo, surum

## Eşleme (js/esleme) — telefon/bilgisayar, özel GitHub deposu (ESLEME.md)
- esleme.js → iki kanal: kisisel (takvim-veri ya da cihazın seçtiği depo, ör. takvim-aile → tüm notlar; localStorage `takvim-esleme`) ve ortak (takvim-ortak/gelir-gider.json, `takvim-esleme-ortak`); ne zaman eşleneceği, oku → kanal payını birleştir → uygula/yaz (çakışınca yeniden) → depo (eslemeden), github.js, kanal.js
- kanal.js → notları kanala ayırır (Gelir/Gider ortak, gerisi + ayarlar kişisel), tür değişen notun eski kanaldan çıkışı → birlestir.js
- birlestir.js → not bazında yeni olan kazanır, silme yeniyse silinir; kanonik (karşılaştırma)
- github.js → bnoktak/takvim-veri/takvim.json okuma/yazma (sha), hata türleri
- pencere.js → Menü > Eşleme penceresi (iki bölüm, ayrı anahtar), sorun uyarısı; main.js ve ust.js bağlar

## Google Takvim (js/google) — tek yön aktarma (ESLEME.md)
- olaylar.js → 12 aylık olay listesi (saatler: gelir 09, gider 19, diğer 09; kimlik notId+tarih; içerik özeti) → etkinlikler.js
- aktar.js → Google girişi (GIS, 1 saat), "Takvim (uygulama)" takvimi, fark aktarma (ekle/güncelle/sil); ISTEMCI sabiti → depo
- pencere.js → Menü > Google Takvim; ust.js bağlar, main.js baslat

## Filtre (js/filtre)
- filtre.js → üst çubukta tür kutucukları (ust.js), gorunsun(e): takvim.js, yil.js, gun.js, liste.js süzer; değişince main.js yeniden çizer

## Gym programı (js/gym)
- gym.js → program/hareket doğrulama, not.gym (program kopyası + ekstra), hareketYaz, benzerAdlar (Türkçe harf/büyük-küçük farkı); surum.js kullanır
- satir.js → hareket satırı (⠿ sürükle, bölge, ad, set, tekrar, kg, 🗑️) + sütun başlığı, satırları okuma
- pencere.js → Menü › Gym programı (ayarlara yazar); ust.js bağlar
- formAlani.js → Gym notunda program seçimi (hareketler düzenlenebilir) + ekstra hareket; form.js bağlar

## Ortak (js/ortak)
- ortam.js → YEREL_SUNUCU (bilgisayar/telefon sürümü), telefonHazirla (sw.js kaydı); main.js, yedek.js, ust.js kullanır
- turler.js → türler (ad, simge, miktarli, kategoriler, sureli, aralik), FORM_TURLERI, OLCUMLER
- tarih.js → 'YYYY-MM-DD' hesapları, Türkçe adlar, kalanYazi
- durum.js → seçili gün, görünen ay, görünüm ('hafta'|'ay'|'yil'|'ozet'), ozetYil (Özet › Yıl)
- etkinlikler.js → notlar + hazır günler → aralıktaki etkinlikler (doğum gününde yas); gecikenler; eksikTutarlar (günü geçmiş, tutarı girilmemiş) → depo, tekrar, ozelgunler
- kalem.js → listede tek satır (kategori, süre, ölçüm, tatil aralığı; değişken tutarda tahmin + "Tutarı gir") → turler, tasi, depo, sor
- tasi.js → sürükle-bırak (tekrarlıda sorar, tatil tümüyle kayar; bırakılan gün nabız atar) → tekrar, depo, sor
- para.js → tutar kutusu: binlik nokta, virgüllü kuruş; paraOku/paraYaz
- para.js ayrıca sonTutar (değişken tutarda tahmin) → etkinlikler, ozet/hesap
- dom.js (`el()`), sor.js (seçenekli soru, sorSayi: sayı sorma), bildirim.js (kısa mesaj)

## Hesap
- js/tekrar/tekrar.js → hepsiAyni (sabit/doğum günü: sormadan tümü); notun düştüğü günler (tekrar; aylıkta isteğe bağlı hafta sonu/resmî tatil → önceki iş günü; tatilde tarih–son arası), tekrariKaydir → tarih.js, ozelgunler.js
- js/ozet/yilHesap.js → yillikSpor, yillikPara (ay ay aylikOzet/aylikPara toplamı) → hesap.js
- js/ozet/hesap.js → aylikOzet (gym+halısaha saati, maç; Takip notlarından şınav/mekik/barfiks/ip/koşu dk, kilo ilk/son/geçen ay farkı; yalnız bugüne kadar → tekrar.js
- js/arama/ara.js → not + hazır gün arama (Türkçe harf farkı yok; yaklaşan önce) → tekrar.js; kutu.js → üst çubuktaki kutu + sonuç listesi (ust.js .arama'yı korur) → ara, depo, durum, form, ozelgunler
- js/ozelgunler/ozelgunler.js, hicri.js → hazır günler, bayram/kandil (tarayıcının hicri takvimi)

## Ekranlar (js/ekran)
- ust.js → başlık, menü (yedek, hazır günler, uygulamayı kapat)
- takvim.js → üst çubuk (‹ › Hafta/Ay/Yıl/Özet Bugün; kaydir/bugunGit dışa açık), ay ızgarası (simgeli başlıklar), sağ tık → yeni not, çift tık → o günün notları (formda tekerle gezinme) → yil.js, ozet.js, form.js, tasi.js
- yil.js → 12 küçük ay
- kisayol.js → klavye kısayolları (main.js'de başlatılır; KISAYOLLAR menüde) → takvim, form, durum
- ozet.js → özet görünümü: üstte Ay | Yıl, Yazdır / PDF; bölümler üstteki tür filtresine göre (filtre.grupAcik); ay özeti (Spor, Gym, Gelir/Gider) → ozet/hesap.js, ozetParca.js, ozetYil.js, kiloGrafik.js
- ozetYil.js → yıl özeti (spor tablosu, kilo, Gym, gelir/gider grafik + tablo + kalemler) → ozet/yilHesap.js, paraGrafik.js, ozetGym.js, ozetParca.js
- ozetListe.js → Özet liste bölümleri (İş, Doğum günü, Tatil, Diğer, Hazır günler, maçlar) → etkinlikler, kalem, form
- ozetParca.js → ay/yıl ortak: sayı biçimleri, kutu, spor kutuları, para kutuları (tahminli), kalem dağılımı
- paraGrafik.js → 12 ay gelir/gider çubuk grafiği (tahmin soluk, üstüne gelince rakamlar)
- ozetGym.js → Özet › Gym hareketleri, ay ve yıl (bölgeye göre, tıklayınca grafik) → ozet/gymHesap.js (hareketOzeti, hareketSerisi), kiloGrafik
- kiloGrafik.js → son 12 ay çizgi grafiği (birim parametresi) (SVG, üstüne gelince değer)
- gun.js → seçili günün notları; sıralama (sürükle: tasi.siralanir, dokunmatikte ▲▼) → kalem, form, depo.siraYaz
- liste.js → Tutarı girilmedi / Bugün / Geciken / Yaklaşanlar (tatil bir kez) → kalem, form
- form.js → not penceresi (Çoğalt düğmesi; doğum gününde doğum yılı); türün altında yalnız o türün alanları (Gelir/Gider → kategori → miktar; gym süre; takip ölçümler; halısaha süre; tatil bitiş); tıklanan yerden büyüyerek açılır, tekerle notlar arası kayarak geçer → turler, depo
- daralt.js → geniş ekranda sol/sağ sütunu ince şeride daraltır (bu cihazda hatırlanır; main.js'de en son çizilir)
- js/uyari/uyari.js → saatli not uyarısı (uygulama açıkken)

## Diğer
- baslat.vbs → penceresiz başlatıcı (masaüstü kısayolu); baslat.bat → siyah pencereli
- sunucu.js → yerel sunucu (127.0.0.1:8080), /api/veri, /api/yedek, /api/kapat; veri/ ve yedek/ dışarıdan okunamaz
- sunucu/kayit.js → veri/takvim.json güvenli yazma (geçici dosya → yerine), yedek/otomatik/ günlük yedek (30 gün) + sürüm yedeği; yedekYaz: elle yedek
- simge/ → takvim.ico (masaüstü kısayolu), takvim.png (sekme simgesi), takvim-180/192/512.png (telefon, tam kare)
- sw.js → telefonda dosyaları saklar (önce internet, yoksa saklanan); manifest.webmanifest → ana ekrana ekleme
- test/ → etkinlikler (yaş, eksik tutar), kayit (dönüştürücü, yedek), dosya (dosyaya kayıt, aktarma), tekrar, ozet (tatil günleri, özet hesabı, tahmin, kilo serisi), arama, esleme (birleştirme, GitHub, kanallar, eşleme turu), pwa (sw.js listesi), gym (program verisi), google (olay listesi)
- BUYUK-RESIM.md → uzun vadeli plan (yeni parça/özellikte oku); TODOLIST.md → bekleyen işler

- takvim ziple.bat → ziple.ps1: uygulamayı ../ZİP/ klasörüne zipler
- BENI-OKU.txt → kullanıcı için taşıma/kurulum/kullanım notu (zipte gider)
