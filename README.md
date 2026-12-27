# Akşam · Randstad

Türkçe kültür takvimi. Yerelde site/index.html dosyasını aç. Harici sunucu gerektirmez.
Saat dilimi Europe/Amsterdam. Favoriler tarayıcının yerel depolamasında tutulur.

## Otomatik derleme

GitHub Pages kaynağını GitHub Actions olarak ayarla. Randstad iş akışı main dalına gönderimlerde,
elle çalıştırıldığında ve 04.21 / 13.21 UTC zamanlamasıyla çalışır. Yalnız site dizini yayımlanır.
Derleyici son yedi günlük görünümü site/data.js içinde tutar. Okunamayan kaynaklar için
önceki taramadan kalan ileri tarihli kayıtlar korunur. Kaynakların çalışma durumunu siteden izle.

## Yerel yenileme (Node 22)

    node test.cjs
    npm install --no-save playwright@1.56.1
    npx playwright install chromium
    node collect.cjs

## Kaynaklar ve sınırlar

site/venues.js doğrudan program dizinidir. Dizin tüm programların otomatik aktarılacağını garanti etmez.
İngilizce altyazılı sinema için https://www.expatcinema.com/ ve Schiedam için Wenneker Cinema kullanılır.
İngilizce konuşulan filmler ayrıca tüm salonlardan taranmaz. Konser ve sahnede kaynakların
Schema.org Event verileri ve tarihli kartları, Schiedam için ayrıca Theater aan de Schie okunur.
Sergiler için gün ve saat bilgisi gerekir. Kunsthal için normal hafta sonu saatleri uygulanır.
Diğer müzelerin çoğu yalnız bağlantı olarak görünebilir. Etkinlik görseli, fiyat, tür açıklaması,
tükenme bilgisi ve doğrudan bilet bağlantıları kaynağa bağlıdır. Kaynak değişiklikleri, tatil günleri,
sayfalama, gecikmeler ve iptaller eksik veya hatalı sonuç üretebilir. Gitmeden önce bağlantıyı aç.
İlk seçki 27 Aralık 2026 tarihinde Expat Cinema, De Doelen, Theater aan de Schie ve Kunsthal
programlarından derlenmiştir. Her kaydın kaynak bağlantısı kartında yer alır.
