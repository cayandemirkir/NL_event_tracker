# Akşam · Randstad

[Canlı takvim](https://cayandemirkir.github.io/NL_event_tracker/) veya yerel site/index.html.
Hafta içi 17.30 dahil, hafta sonu tüm gün. Saat dilimi Europe/Amsterdam.
Şehir düğmeleri çoklu seçimlidir. Türkiye, şehirlerden bağımsız ek bir seçimdir.
Favoriler bu tarayıcıda kalır.

## Güncelleme

GitHub Actions her gün 04.21 ve 13.21 UTC için planlanmıştır. Actions → Randstad üzerinden de çalıştırılabilir.
Başarısız kaynaklardan kayıt taşınmaz. Son tarama 18 saatten eskiyse etkinlikler gizlenir.
Çevrimiçi sayfa açıldığında, yeniden görünür olduğunda ve 15 dakikada bir son veriyi kontrol eder.
Yerel dosya yalnız indirildiği tarihin görüntüsüdür. Yerel yenileme için Node 22 ile

    node test.cjs
    npm install --no-save playwright@1.56.1
    npx playwright install --with-deps chromium
    node collect.cjs

## Kaynaklar ve sınırlar

site/venues.js mekânları, collect.cjs program taramasını, enrich.cjs bilgi çıkarımını içerir.
Expat Cinema İngilizce altyazılı film seansları ve film künyeleri için taranır.
Yapım bölgesi yalnızca ülke alanı varsa gösterilir. Film dili yapım ülkesini belirlemez.
Türkiye ve tür etiketleri kaynak metinlerindeki sözcüklerden çıkarılır. Eksik ya da hatalı eşleşme mümkündür.
İngilizce stand-up için gösteri kartında açık bir dil işareti aranır. Çift dilli ve belirsiz gösteriler dışlanır.
Sergi listesi için başlangıç ve bitiş tarihleri gereklidir. Normal müze saatleri tatillerde değişebilir.
Her müze aynı veri biçimini sunmaz. Eksik takvimler için mekân bağlantılarını kontrol et.
Hiçbir ücretli API veya yapay zekâ anahtarı gerekmez.
