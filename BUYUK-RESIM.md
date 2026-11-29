# Takvim (ileride: Takvim + Hesap)
**Ana fikir:** Günlere not (yapılacak iş, özel gün, doğum günü) eklenen, tekrarlanan notları kendisi hatırlayan ve zamanı gelince haber veren kişisel takvim.
**Kimin için / nerede:** Yalnız kullanıcı. Bilgisayarda ve telefonda tarayıcıdan açılan tek uygulama; notlar ücretsiz bulutta, iki cihazda aynı.
**İlk sürüm:** ay görünümü, gün ekranı; not ekle/düzenle/sil (başlık, tür, isteğe bağlı saat); tekrar (yok/hafta/ay/yıl); açılışta "Bugün" ve "Yaklaşanlar"; hazır resmî tatil ve özel günler (gizlenebilir); tek dosyalık yedek.
(dışarıda: telefona bildirim, hesap bölümü → 2. aşama)
**Başarı ölçütü:** Doğum günü bir kez girilir, her yıl o gün görünür; bilgisayarda eklenen not telefonda da görünür.

## Parçalar
1. Not yapısı + kayıt/eşitleme — notun alanları, bulutta saklama, yedek dosyası (netleşti)
   - Not: başlık, tarih, tür (yapılacak/randevu/ödeme-fatura/gelir/özel gün/doğum günü/diğer), miktar ₺ (yalnız ödeme ve gelir), saat?, uyarı zamanı?, açıklama?, tekrar, yapıldı (yalnız "yapılacak"). Veride sürüm alanı var.
   - Tekrarlanan "yapılacak"ta "yapıldı" her gün için ayrı tutulur (bu hafta yapıldı, gelecek hafta yine açık).
   - Yapılmayan eski işler "Bugün"de "geciken" olarak kalır.
   - Bulut: Google Firebase, Google hesabıyla giriş; internetsizken de çalışır, sonra eşitler.
   - Yedek: "Yedek al" düğmesi tek dosya indirir → proje içindeki `yedek/` klasörüne konur; "Yedekten yükle" ile geri gelir.
2. Tekrar kuralları — tekrarlanan notların düştüğü günler (netleşti)
   - Seçenekler: yok / her gün / haftanın seçilen günleri (ör. Pzt+Per) / her ay / her yıl.
   - Varsayılan sonsuz; istenirse bitiş tarihi.
   - Değiştir/sil: "Yalnız bu gün mü, tüm tekrarlar mı?" diye sorar.
   - Ayın 29-31'i olmayan ayda: ayın son günü. 29 Şubat yıllık not: artık olmayan yılda 28 Şubat.
   - Bu hesaplama için küçük test yazılacak (riskli kısım).
3. Takvim ekranları — ay görünümü, gün ekranı, not formu (netleşti)
   - Yalnız ay + gün ekranı (hafta görünümü, arama sonraya).
   - Gün kutusu: bilgisayarda kısa başlık, telefonda türe göre renkli nokta. Her türün kendi rengi/simgesi var.
   - Tema: koyu. Hafta Pazartesi başlar. Bugün belirgin; ay ileri/geri + "Bugün" düğmesi.
   - Telefonda: üstte ay, altında seçili günün notları. Bilgisayarda: solda ay, sağda gün.
   - Not formu: başlık, tür, tarih, saat?, açıklama?, tekrar (+ günler, bitiş). Aynı form düzenlemede de kullanılır.
4. Bugün / Yaklaşanlar — açılıştaki hatırlatma listesi (netleşti)
   - Bugün: bugünün notları + gecikenler. Yaklaşanlar: sonraki 7 gün (tüm türler).
   - Yer: takvimle birlikte sabit; bilgisayarda yanında, telefonda üstünde (küçültülebilir).
   - Saatli not uyarısı (uygulama açıkken, bilgisayar bildirimi): varsayılan tam saatinde; formda 15 dk / 1 saat / 1 gün önce seçilebilir.
5. Hazır özel günler — resmî tatiller, bayramlar, Öğretmenler Günü vb. (netleşti)
   - Kapsam: resmî tatiller, bayramlar, arifeler, kandiller, anma günleri (8 Mart, 18 Mart, 10 Kasım) + Anneler, Babalar, Öğretmenler, Sevgililer Günü, Yılbaşı.
   - Bayram/kandil: hicri takvimden hesaplanır (yıl sınırı yok).
   - Ayrı renkte, değiştirilemez; tek tek ya da toptan gizlenebilir (gizleme ayarı bulutta).
   - Fare tekeri ay görünümünde bir hareketle bir ay ileri/geri götürür.

## 2. aşama (takvim bitince)
- Hesap / bütçe: Ödeme/fatura ve Gelir notlarındaki miktarlarla aylık gelir-gider hesabı. (netleşmedi)

## Varsayımlar (onaylanmadı)
- Uygulama açıkken saatli notlar için ekranda uyarı; gerçek bildirim telefonla birlikte sonraki aşamada.
- Bulut için bir kez ücretsiz hesap açılacak.

## Sıradaki adım
Parça 1-5 ve takvimi derinleştirme kodlandı (veri şimdilik tarayıcıda). Sıra: (1) 2. aşama hesap/bütçe, (2) en son Firebase + internete koyma.
