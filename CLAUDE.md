# Takvim
Kişisel takvim: günlere not (iş, doğum günü, gelir/gider, gym, takip (ölçümler), halısaha, tatil, diğer), tekrar,
Bugün/Yaklaşanlar, saatli uyarı, hazır özel günler, ay/yıl görünümü, aylık spor özeti.
İleride: hesap/bütçe, en son Firebase + telefon. Uzun vadeli plan: BUYUK-RESIM.md (yeni parça/özellikte oku).
Harita: MINDMAP.md. Bekleyen işler: TODOLIST.md.

## Teknoloji
Düz HTML/CSS/JS (ES modülleri), derleme yok, bağımlılık yok (kurulum yok, taşınabilir). Node yalnız test ve yerel sunucu için.
Git: commit kimliği bk / noreply (depo ayarı); push'u Claude yapar (bilgisayardaki kayıtlı GitHub girişiyle), ama her küçük değişiklikte değil: birkaç değişiklik birikince ya da kullanıcı isteyince. Kişisel veri (veri/, yedek/) .gitignore'da.
Çalıştır: masaüstü kısayolu → `baslat.vbs` (sunucuyu penceresiz başlatır, açıksa yalnız tarayıcıyı açar) → http://localhost:8080. Menü > "Uygulamayı kapat" sunucuyu kapatır. Telefon sürümü (GitHub Pages, PWA): sw.js + manifest.webmanifest; yeni js/css dosyası sw.js listesine eklenir (test/pwa.test.js). Siyah pencereli: `baslat.bat` (hata ayıklama).

## Kayıt kararı
- Şimdi: uygulama klasöründe `veri/takvim.json` (yerel sunucu yazar; klasörü kopyalamak taşımaya yeter). Uygulama kısayol/baslat.vbs ile açılmalı. Eski localStorage notları dosya yokken bir kez aktarılır, tarayıcıdaki kopya silinmez. Sonra: Firebase (Google girişi), tek belge.
- Güvenli yazma: geçici dosya → yerine koy. Otomatik yedek: `yedek/otomatik/` (günde bir, son 30 gün; sürüm değişince `takvim-surumN.json`).
- Biçim: `{ surum: 5, notlar: {id: not}, silinenler: {id: zaman}, ayarlar }`; her notta `degisti` (ms). depo.js değişince zamanı yazar; yedekten yükleme her şeyi "şimdi" sayar. Biçim değişirse surum.js'de dönüştürücü; açılışta eski veri önce yedeklenir.
- Yedek: "Yedek al" sunucu üzerinden `yedek/takvim-yedek-TARIH.json` yazar (aynı gün ikincisi -2, üzerine yazmaz). Simge: `simge/` (masaüstü kısayolu takvim.ico).
- Eşleme: iki özel GitHub deposu, ayrı anahtarlar (ikisi de isteğe bağlı): kişisel `bnoktak/takvim-veri` (takvim.json; Gelir/Gider dışı notlar + ayarlar) ve ortak `bnoktak/takvim-ortak` (gelir-gider.json; yalnız Gelir/Gider, aileyle paylaşılır; babanın telefonunda yalnız bu, kişisel notları yalnız onun telefonunda). Yerelde veri tek; ayırma yalnız eşlemede (js/esleme/kanal.js). Anahtar yalnız cihazın tarayıcısında, asla dosyaya/depoya yazılmaz. Ayrıntı: ESLEME.md, kod js/esleme/.
- Arka uç arayüzü: `{ oku(), yaz(veri), yedekle?(eski), dinle?(cb) }`.
- Ekran tercihleri (sütun daraltma, liste küçültme) veride değil, cihazın localStorage'ında.

## Test
`npm test` (yalnız biri: `node --test test/ozet.test.js`)

## Kısıtlar ve kararlar
- Yalnız Gelir → Maaş notunda: aylık tekrarda "önceki iş gününe çek" (tekrar.isGunu): hafta sonu ya da resmî tatile denk gelen gün önceki iş gününe kayar (maaş). Arife iş günü sayılır; gizlenen hazır günler de hesaba girer.
- Tekrarlı notta "Tüm tekrarlar aynı" (`sabit`) işaretliyse ya da doğum günüyse açarken/taşırken sorulmaz, hepsi değişir (tekrar.hepsiAyni).
- Tekrarlanan notu değiştirirken "yalnız bu gün / tüm tekrarlar" sorulur; "yalnız bu gün" = o gün atlanır + ayrı tek not (başlangıç bozulmasın).
- İş (`is`, gümüş beyaz, 🏢; sürüm 5'te Yapılacak kaldırılıp yerine geldi): ✓ ile yapıldı işaretlenir, yeni notta varsayılan tür. Gecikenler yalnız tekrarsız İş notları (tekrarlılar zaten yine gelir).
- Bayram/kandil tarayıcının hicri takviminden; 2026-2027 Diyanet'le doğrulandı, sonrası "tahmini".
- Bilinmeyen/kaldırılan tür yüklenirken "Diğer" olur (sürüm 1'de randevu/özel gün → Diğer, ödeme → Gider).
- Gelir/Gider: kategori (gelir: maaş/kira/emekli maaşı (`emekli`)/OYAK (`oyak`)/diğer; gider: ev kredisi (`kredi`)/araba kredisi/kredi kartı (`kart`)/yatırım/diğer) + zorunlu miktar ₺; 2. aşama bütçe bunları kullanacak.
- Yalnız tekrarlı Gelir → Maaş ve Gider → Kart notunda "tutar her ay değişir" (degisken): miktar sorulmaz; her günün tutarı `miktarlar[tarih]`e listeden "Tutarı gir" ile girilir. Girilmemiş günde o yıl daha önce girilen tutarların ortalaması (yılın ilk girişinden önce geçen yılın ortalaması) soluk tahmin (~) olarak görünür (takvimde ve Özet'te). Tümünü düzenleyip tarihi değiştirince eski tutarlar eski günlerde kalır.
- Doğum günü hep "Her yıl", bitişsiz; Gelir → Maaş ve Gider → Kart hep "Her ay"; ikisinde formda tekrar seçimi gösterilmez. Halısaha'da bitiş yok.
- "Tutar her ay değişir" ile "Tüm tekrarlar aynı" birlikte seçilemez.
- Gym (kayıtta tür anahtarı `spor` kalır): başlık sorulmaz, hep "Gym"; süre (formda dakika, kayıtta saat) + isteğe bağlı program (Menü › Gym programı, `ayarlar.gymProgramlari`; hareket: bölge/ad/set/tekrar/kg; ⠿ ile sürükleyip sıralanır; bölge serbest yazılır, Göğüs/Gögüs gibi benzer adlarda kaydederken bir kez uyarılır) ve ekstra hareketler. Notta seçilen programın hareketleri düzenlenebilir satır olarak gelir (o günün kg/tekrarı, `not.gym`); program değişmez. Kardiyo Gym'de yok (kullanıcı isteği): Takip notuna (koşu dk) girilir. Setler ayrı ayrı tutulmaz (kullanıcı ortalama girer). Özet › Gym hareketleri: hareket adına göre (büyük/küçük farkı yok, Türkçe harf farkı ayrı → yanlış yazım göze çarpar), tıklayınca 12 ay grafiği. Takip (`takip`, mavi): ölçümler (kilo, koşu, mekik, barfiks, şınav, ip atlama adet); koşu dakika (`kosu`; eski `km` korunur, gösterilmez); "kilo" = vücut ağırlığı. Sürüm 4'te eski Gym ölçümleri aynı günlere `<id>-takip` notuna taşındı. Halısaha her maç 1 saat (sorulmaz), spor saatine sayılır.
- Tatil: başlangıç–bitiş (`son`), tekrar yok; Yaklaşanlar'da bir kez görünür; sürüklenince tümü kayar.
- Özet iki bölüm: Spor (gym+halısaha saati, Takip ölçümleri; yalnız bugüne kadarki günler; son 12 ay kilo grafiği) ve Para (ayın tamamı; tutarı girilmemiş kalemler toplama girmez, listede en altta soluk ~tahminle görünür; kesikli çerçeveli "Tahmini gelir/gider/artan" kutuları (girilen + ortalama tahmin); kutular bilgisayarda 3x2 (altta tahmini), telefonda 2x3 (sağda tahmini)). Dağılımda her not ayrı satır. Ay/yıl sonu tahmini kullanıcı isteğiyle Özet'ten kaldırıldı (hesap.paraTahmini duruyor).
- Özet bölümleri üstteki tür filtresine bağlı (Özet'in kendi sekmesi yok): açık her grup bir bölüm (İş, Doğum günü, Gelir/Gider, Spor = spor+Gym hareketleri, Tatil, Diğer, Hazır günler). Liste bölümleri dönemin kayıtlarını tarih sırasıyla (yılda ay başlıklı, tatil bir kez, aralıklıda tarih tekrarlanmaz) kalem satırı olarak gösterir; İş'te yapılan sayısı. Yazdır yalnız görünen bölümleri basar.
- Özet'te Ay | Yıl seçimi (`durum.ozetYil`; yılda ‹ › birer yıl). Yıl özeti: spor toplamı + ay ay tablo + yılın kilo grafiği, Gym hareketleri (geçen yıla göre), gelir/gider kutuları (ayda ortalama = tutarı girilmiş ay sayısına bölünür) + 12 ay çubuk grafik + tablo + yıllık kalemler. Gelecek aylar gösterilmez: bugünden sonra yalnız bir sonraki ay (tahminle) sayılır; daha ilerideki yıl "henüz gelmedi". Ay sonu ayrıca kaydedilmez (kullanıcı kararı); "Yazdır / PDF" tarayıcının yazdırma penceresini açar, @media print yalnız Özet'i açık zeminde basar.
- Formda saat, uyarı ve "önemli" işareti yok (kullanıcı isteği); eski notlardaki değerler korunur. Form sırası: tür ayrıntıları → tarih + tekrar + bitiş (tek satır) → açıklama. Tekrar sırası: yok, haftanın günleri, her gün, her ay, her yıl. Kutu içi örnek yazısı yok.
- Renkler: gider kırmızı, gelir yeşil, tatil sarı, doğum günü pembe; hazır günler resmî (turuncu) / dinî (turkuaz) / diğer özel (lila). Hafta sonu hücreleri belirgin mor; resmî tatil günü turuncu zemin + çerçeve; yarım gün tatil (bayram arifeleri, 28 Ekim öğleden sonra; `yarim`) hücre köşeden köşeye çapraz yarısı turuncu, etiketi turuncu. Takvim etiketlerinde yazı düz (beyaz), tür rengi zeminde (`--renk`). Simgeler: gelir 💵, gider 💸, Gelir/Gider ₺.
- Sürükle-bırak ve sütun daraltma yalnız bilgisayarda (geniş ekran).
- Görünümler: Ay / Yıl / Özet (Hafta kullanıcı isteğiyle kaldırıldı). Telefonda sağa/sola kaydırınca önceki/sonraki ay (yılda yıl); yakınlaştırma kapalı (yazı kutuları 16px). Telefonda üst çubuk iki satır, sabit değil; arama kutusunda yalnız "…". Klavye: N yeni not, ←/→ önceki/sonraki, T bugün, A/Y/Ö görünüm (yazarken ve pencere açıkken çalışmaz); liste menüde, üzerine gelince açılır (dokunmatikte gizli). Menüde hazır günleri hepsini gizleme yok (tür filtresinde; eski `ozelGunlerGizli` kullanılmıyor); "Gizlenenleri geri getir" menüyü kapatmaz; menü dışına tıklayınca kapanır. Görünüm sade: kutu içi örnek yazı yok (yalnız dar ekranda hareket kutularında), sil = 🗑️, sayı kutularında ok yok.
- Tür filtresi: arama kutusunun yanında kutucuklar (başta "Hepsi": hepsini açar/kapatır; İş, Doğum günü, Gelir/Gider, Spor=gym+takip+halısaha, Tatil, Diğer, Hazır günler); tiki kaldırılan takvimde (Ay/Hafta/Yıl), seçili günde ve sol listede gizlenir; Özet'te yalnız açık türlerin bölümü görünür; arama, Google aktarma etkilenmez. Arama tür ve kategori adıyla da bulur ("doğum günü" → tüm doğum günleri). Seçim cihazın localStorage'ında (`takvim-filtre`). Dar ekranda yalnız simge.
- Doğum gününde isteğe bağlı doğum yılı (`dogumYili`) → "30 yaşında" (takvimde "Ad (30)").
- Notu çoğalt: formda "Çoğalt" → aynı bilgilerle yeni not (yapıldı işaretleri ve aylık tutarlar alınmaz).
- Sol listenin en üstünde "Tutarı girilmedi": günü geçmiş (son 60 gün, bugün hariç), tutarı girilmemiş değişken tutarlı notlar.
- Güne çift tık: o günün notları üstteki ilkten açılır; teker aşağı = sonraki, yukarı = önceki, sondan başa dönmez. Tekrarlı notta yine "yalnız bu gün / tümü" sorulur.
