# 💜 Memora

Hatırlanması gereken tüm günleri tek ekranda toplayan kişisel hatırlatıcı (eski adı **TakeCar-e**). Doğum günü, yıldönümü, davet, randevu, ilaç/aşı, ödeme, abonelik, belge ve aracın MTV, muayene, sigorta, kasko, bakım, lastik tarihleri aynı listede; geri sayım, Google Takvim desteği ve araç gider raporu var. Berkay Çelik tarafından geliştirilmiştir.

Üst menü: **Aktif Hatırlatıcılar** · **Kategoriler** · **Geçmiş**
- **Otomatik tekrar:** her oluşturma penceresinde bir anahtar. Açıksa tarih geçince sayaç kendiliğinden baştan başlar (her gün / hafta / ay / yıl ya da “her 3 ayda bir” gibi özel aralık). Kartlarda yeşil LED = tekrar açık, gri LED = kapalı; LED'e tıklayınca değişir.
- **Geçmiş:** tekrarı kapalı ve tarihi geçmiş hatırlatıcılar. Tekrarı açınca ya da yeni tarih verince yeniden aktif olur.
- **Kategoriler:** yalnızca kategori simgeleri ızgarası: hazır kategoriler (Araç, Özel Günler, Etkinlik & Randevu, Sağlık (adet döngüsü dahil), Ödemeler, Belgeler, Diğer) ve kullanıcının açtığı kategoriler (ad, renk, simge). Bir kategoriye girince geri sayımları görünür, **Geri** ile ızgaraya dönülür. Araç kategorisinde araç seçici, km güncelleme ve araç giderleri de burada.
- **Adet döngüsü (Sağlık kategorisinde):** son adetin başladığı gün, ortalama döngü ve adet süresiyle sonraki adet, yumurtlama ve doğurgan dönem tahmin edilir. Kartta “Başladı” ile yeni başlangıç kaydedilir; en az 3 kayıttan sonra döngü süresi ortalamadan öğrenilir. Adet geçmişi menüden görülür.
- **Yeni +** düğmesi üst çubuğun tam ortasında; kısayolu `N`.
- **Dil:** Türkçe / İngilizce. Ayarlar'daki, kılavuzdaki ya da karşılama ekranındaki anahtarla anında değişir; seçim cihazda saklanır (senkronla taşınmaz). İlk açılışta tarayıcı dili Türkçe değilse İngilizce gelir.
- **Paylaşma:** kartın ⋮ menüsü → **Paylaş** telefonun paylaşım menüsünü açar (WhatsApp vb.). Bağlantı `…/memora/#s=<base64url JSON>` biçimindedir; veri `#` sonrasında olduğu için sunucuya gitmez. Açan kişi önizlemeyi görür, **Ekle** ile kendi listesine alır. Kaydın tamamı gider (tutar, km, dönem / adet geçmişi); araç kaydında araç da gider ve alıcıda aynı kimlik ya da plakadaki araca bağlanır, yoksa eklenir; kişisel kategori de oluşturulur. Paylaşım menüsü olmayan tarayıcılarda kopyala / WhatsApp / Telegram / e-posta penceresi açılır.
- **Temalar:** Sistem, Açık, Koyu, Karbon, Kum, Okyanus ve göz yormayan renk ağırlıklı Gün Batımı (turuncu), Orman (yeşil), Bordo ile sakin temalar Loş, Adaçayı, Kâğıt (düşük doygunluk, renkli gölge / parlama yok; `styles.css` içindeki `:is([data-theme="dim"], …)` kuralları).
- **Kullanım kılavuzu:** 17 bölümlük ayrıntılı kılavuz (TR/EN); alt bilgideki bağlantı, Ayarlar, Hakkında, karşılama ekranı ya da `?` tuşuyla açılır.
- **Tür ve kategori ayrı:** tür (doğum günü, kasko, abonelik…) formu ve varsayılanları belirler; kategori etikettir, istenen kategoriye taşınabilir.

Tek sayfalık bir web uygulaması (PWA). Google Drive'a bağlayınca bütün cihazlar aynı verileri görür; internet yokken de çalışır.
Uygulamanın sunucusu yoktur: her kullanıcının verisi **kendi Google Drive'ında** durur, geliştirici kimsenin verisini göremez.

- **Uygulama:** <https://memora.berkaycelik.net/> (8 Aralık 2026'ya kadar `berquai.github.io/memora`; eski adres buraya yönlenir)
- **Kod:** <https://github.com/berquai/memora> (7 Aralık 2026'ya kadar `berquai/take-care`)
- **Gizlilik:** <https://memora.berkaycelik.net/gizlilik.html>
- **Google Cloud projesi:** `take-care-2b3da` (görünen adı *take-care*; proje kimliği değiştirilemez)

## Dosyalar
| Dosya | Görevi |
|---|---|
| `index.html` | Sayfa iskeleti ve ikon seti |
| `assets/app.js` | Uygulamanın mantığı ve arayüzü. Yerel kopya: `localStorage['takecare.data']` (anahtar adı eski kaldı ki tarayıcılardaki veri korunsun) |
| `assets/i18n.js` | İngilizce metinler. Anahtar, uygulamadaki Türkçe asıl metindir (`t('…')`); eksikler İngilizce modda `Memora.missing()` ile listelenir |
| `assets/guide.js` | Kullanım kılavuzunun Türkçe ve İngilizce içeriği |
| `assets/sync.js` | Google Drive senkronu (Google Identity Services + Drive REST v3, kayıt bazında birleştirme) |
| `assets/config.js` | Yayın adresi ve Google OAuth istemci kimliği (gizli bilgi değildir) |
| `gizlilik.html` | Gizlilik politikası (OAuth onay ekranında bağlantısı var) |
| `assets/styles.css`, `assets/icon.svg`, `assets/memora.ico`, `assets/*.png` | Görünüm, tema ve simgeler (PNG/ICO, `icon.svg`'den üretildi) |
| `sw.js`, `manifest.webmanifest` | Çevrimdışı açılış ve "uygulama olarak yükle" |
| `firestore.rules` | Eski Firestore yedeğinin kuralları (yalnızca sahibi okuyabilir, yazma kapalı) |
| `_eski-surum-v1/` (yalnızca Drive'daki kopyada) | Senkron öncesi sürümün kodu, yedek olarak |

Kişisel veri dosyaları (`takecare*.json`, `memora-yedek-*.json`) repoya girmez (`.gitignore`).

## Veri modeli (sürüm 3)
Her hatırlatıcı tek tiptir: `cat` (tür), `category` (boşsa türün kategorisi), `date`, `auto` (otomatik tekrar), `rep` (`{n, u}`: u = d/w/m/y), `rule` (Anneler Günü gibi “ayın n. pazarı”), araç türlerinde `vehicleId`, `start`, `cost`, `history`, `periodKm`/`startKm`. Tekrarlar her seferinde ilk tarihten hesaplanır (31 Ocak + 6 ay = 31 Temmuz, kayma olmaz). TakeCar-e verisi (araç kayıtlarında `due`/`periodMonths`, hatırlatıcılarda `repeatMonths`) açılışta kendiliğinden ve her cihazda aynı biçimde dönüştürülür. Kullanıcı kategorileri `categories` dizisinde, senkronla birlikte taşınır.

---

## Alan adı (8 Aralık 2026)
- `memora.berkaycelik.net`: Cloudflare DNS'te `CNAME memora → berquai.github.io`, **DNS only** (proxy kapalı; açılırsa GitHub sertifika alamaz). Repoda `CNAME` dosyası, Pages ayarında özel alan adı ve **Enforce HTTPS**.
- GitHub'da `berkaycelik.net` doğrulanmış alan adı (Cloudflare'de `_github-pages-challenge-berquai` TXT kaydı; silinmemeli).
- Tarayıcılar veriyi adrese göre ayrı tuttuğundan eski adresteki yerel veri yeni adreste görünmez; eski adresi kullanan olmadığı için taşıma sayfası kaldırıldı. Drive'a bağlı olanlar yeni adreste yeniden bağlanır.
- Telefona yüklü eski uygulama eski adrese bağlıdır; yeni adresten yeniden yüklenmeli.

## Neden Firestore değil de Google Drive?
Uygulama herkese açık yayında. Firestore'da bütün kullanıcıların verisi geliştiricinin projesinde birikir: kota tek projeden harcanır, herkese açık apiKey ile kötüye kullanılabilir ve veri sorumluluğu (KVKK) geliştiriciye düşer. Drive modelinde her kullanıcı kendi Drive'ını kullanır; kota ve veri onundur.
İlk sürüm (3 Aralık 2026 sabahı) Firestore ile kuruldu, aynı gün Drive'a geçildi. Firestore'daki veri yedek olarak kilitli duruyor (aşağıda).

## Kurulum (yapıldı, 3 Aralık 2026)
1. **GitHub Pages:** repo `berquai/memora` (Public) → Settings → Pages → `main` / root.
2. **Google Cloud** (`take-care-2b3da`):
   - APIs & Services → **Google Drive API** etkin.
   - Google Auth Platform → **Branding:** uygulama adı (Memora'ya çevrilmeli), ana sayfa ve gizlilik adresi yukarıdaki gibi (`/memora/`), yetkili alan `berquai.github.io`. Logo yüklenmedi (logo doğrulama incelemesi gerektirir).
   - **Audience:** External, **In production** (Testing modunda 100 kullanıcı sınırı olur ve oturumlar 7 günde düşer).
   - **Data Access:** yalnızca `.../auth/drive.file` (hassas olmayan izin, Google incelemesi gerekmez).
   - **Clients:** Web uygulaması *TakeCar-e Web*; yetkili JavaScript kaynakları `https://memora.berkaycelik.net`, `https://berquai.github.io` (eski adres), `http://localhost:8765`. İstemci kimliği `assets/config.js` içinde. İstemci gizli anahtarı (secret) kullanılmıyor ve hiçbir yere yazılmadı.

## Cihazlara ekle
- **Bilgisayar (Edge):** kısayol online adresi uygulama penceresi olarak açar:
  `msedge.exe --app="https://memora.berkaycelik.net/" --window-size=1360,900`.
- **Telefon:** adresi aç → Menü / Paylaş → **Ana ekrana ekle** → uygulamayı aç → **Google Drive'a bağlan**.

Her tarayıcı/cihazda bir kez **Google Drive'a bağlan** demek yeterli (Google hesabını seç, "Google Drive" iznini işaretle). Kayıtlar kendiliğinden gelir.

## Senkron nasıl çalışır
- Veriler Drive'da tek dosyada: **`memora-senkron.json`** (Drive kökünde). TakeCar-e döneminden kalan `takecare-senkron.json` ilk eşitlemede yeniden adlandırılır (içerik ve kimlik aynı). `drive.file` izniyle uygulama yalnızca bu dosyayı görebilir.
- Uygulama her zaman yerel kopyayla açılır. Değişiklikten ~2,5 sn sonra, uygulamaya her dönüşte, internet geri gelince ve açıkken dakikada bir Drive ile eşitlenir.
- **Birleştirme kayıt bazında üç yönlüdür:** son eşitlemedeki hal, bu cihaz ve Drive karşılaştırılır. Yalnızca bir tarafta değişen araç/hatırlatıcı/kategori o taraftan alınır; iki cihazda farklı kayıtlar girilse de birbirini ezmez. Aynı kayıt iki cihazda farklı değiştiyse eşitlemeyi yapan cihazdaki geçerli olur.
- **Bir cihazda ilk bağlanış:** cihazdaki veri önce `takecare.backup` anahtarına yedeklenir → Drive'daki dosyayla birleştirilir → yazılır → geri okunup doğrulanır.
- Google'ın erişim izni 1 saat geçerlidir; süresi dolunca uygulamada herhangi bir yere ilk dokunuşta sessizce yenilenir (sunucusuz uygulamanın sınırı). Bu arada yapılan değişiklikler cihazda bekler, kaybolmaz.
- Üst çubuktaki bulut simgesi durumu gösterir: yeşil = Drive ile eşit, mor = gönderilecek, turuncu = çevrimdışı, üstü çizili = bağlı değil.
- Ayarlar → Senkronizasyon: hesap, son eşitleme, **Şimdi doğrula** ve **Bağlantıyı kes** (veriler cihazda ve Drive'da kalır).

## Taşıma kaydı (3 Aralık 2026)
- Eski sürüm Edge'de `file://` adresinden açılıyor, veriyi o tarayıcı deposunda ve `takecare.json` dosyasında tutuyordu.
- **Verilerimi online sürüme taşı** düğmesiyle online sürüme aktarıldı, önce Firestore'a kopyalanıp doğrulandı: **1 araç, 5 kayıt** (12:14).
- Aynı gün Drive senkronuna geçildi: cihazdaki (Firestore ile eşit) kopya Drive'a yüklenip doğrulandı.
- Silinen bir şey yok: `file://` deposundaki kopya, `takecare.json`, `takecare-verileri.json`, `TakeCar-e.rar` ve **Firestore'daki kopya** (`users/{uid}/…`, kurallarla yalnızca sahibi okuyabilir, yazma kapalı) yerinde duruyor. Birkaç hafta sorunsuz kullandıktan sonra istersen temizleyebilirsin.

## Yedek
Ayarlar → **Manuel yedek → Dışa aktar** bir JSON dosyası verir; **İçe aktar** geri yükler (Drive'a bağlıysa Drive'ı ve diğer cihazları da günceller, öncesinde mevcut veri `takecare.backup.import` anahtarına kopyalanır). Ayda bir dışa aktarıp Drive'a koymak iyi bir alışkanlık.

## Bilgisayarda deneme
`python -m http.server 8765 --bind 127.0.0.1` ile klasörü sun, `http://localhost:8765` adresini aç (`http://localhost:8765` OAuth istemcisinde yetkili kaynak olduğundan Drive bağlantısı da çalışır).
Değişiklikleri yayınlamak: `index.html` içindeki `?v=` sürümünü, `app.js` içindeki `APP.version`'ı ve `sw.js` içindeki `CACHE` adını artır → `git push` → GitHub Pages birkaç dakikada günceller. Böylece tarayıcılar eski CSS/JS kopyasını kullanmaz.
