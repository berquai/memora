# 🚗 TakeCar-e

Araçlarla ilgili tüm önemli tarihleri (MTV, muayene, trafik sigortası, kasko, bakım, lastik, akü…) tek ekranda toplayan kişisel takip uygulaması. Araçlardan bağımsız **Diğer Hatırlatıcılar** bölümünde doğum günü, yıldönümü, davet/etkinlik, özel gün, ödeme/abonelik ve sağlık randevuları da tutulur; tekrar edenler her yıl/ay kendiliğinden yenilenir. Açılışta **Tümü** sekmesi iki bölümü birlikte gösterir. Geri sayım, km'ye göre bakım tahmini, gider raporu ve Google Takvim desteği (başlık, tarih, saat, yer ve tekrar dolu açılır) var. Berkay Çelik tarafından geliştirilmiştir.

Tek sayfalık bir web uygulaması (PWA). Google Drive'a bağlayınca bütün cihazlar aynı verileri görür; internet yokken de çalışır.
Uygulamanın sunucusu yoktur: her kullanıcının verisi **kendi Google Drive'ında** durur, geliştirici kimsenin verisini göremez.

- **Uygulama:** <https://berquai.github.io/take-care/>
- **Kod:** <https://github.com/berquai/take-care>
- **Gizlilik:** <https://berquai.github.io/take-care/gizlilik.html>
- **Google Cloud projesi:** `take-care-2b3da` (görünen adı *take-care*)

## Dosyalar
| Dosya | Görevi |
|---|---|
| `index.html` | Sayfa iskeleti ve ikon seti |
| `assets/app.js` | Uygulamanın mantığı ve arayüzü. Yerel kopya: `localStorage['takecare.data']` |
| `assets/sync.js` | Google Drive senkronu (Google Identity Services + Drive REST v3, kayıt bazında birleştirme) |
| `assets/config.js` | Yayın adresi ve Google OAuth istemci kimliği (gizli bilgi değildir) |
| `gizlilik.html` | Gizlilik politikası (OAuth onay ekranında bağlantısı var) |
| `assets/styles.css`, `assets/icon.svg`, `assets/takecare.ico` | Görünüm, tema ve ikonlar |
| `sw.js`, `manifest.webmanifest` | Çevrimdışı açılış ve "uygulama olarak yükle" |
| `firestore.rules` | Eski Firestore yedeğinin kuralları (yalnızca sahibi okuyabilir, yazma kapalı) |
| `_eski-surum-v1/` (yalnızca Drive'daki kopyada) | Senkron öncesi sürümün kodu, yedek olarak |

Kişisel veri dosyaları (`takecare.json`, `takecare-verileri.json`, `takecare-yedek-*.json`) repoya girmez (`.gitignore`).

---

## Neden Firestore değil de Google Drive?
Uygulama herkese açık yayında. Firestore'da bütün kullanıcıların verisi geliştiricinin projesinde birikir: kota tek projeden harcanır, herkese açık apiKey ile kötüye kullanılabilir ve veri sorumluluğu (KVKK) geliştiriciye düşer. Drive modelinde her kullanıcı kendi Drive'ını kullanır; kota ve veri onundur.
İlk sürüm (3 Aralık 2026 sabahı) Firestore ile kuruldu, aynı gün Drive'a geçildi. Firestore'daki veri yedek olarak kilitli duruyor (aşağıda).

## Kurulum (yapıldı, 3 Aralık 2026)
1. **GitHub Pages:** repo `berquai/take-care` (Public) → Settings → Pages → `main` / root.
2. **Google Cloud** (`take-care-2b3da`):
   - APIs & Services → **Google Drive API** etkin.
   - Google Auth Platform → **Branding:** uygulama adı TakeCar-e, ana sayfa ve gizlilik adresi yukarıdaki gibi, yetkili alan `berquai.github.io`. Logo yüklenmedi (logo doğrulama incelemesi gerektirir).
   - **Audience:** External, **In production** (Testing modunda 100 kullanıcı sınırı olur ve oturumlar 7 günde düşer).
   - **Data Access:** yalnızca `.../auth/drive.file` (hassas olmayan izin, Google incelemesi gerekmez).
   - **Clients:** Web uygulaması *TakeCar-e Web*; yetkili JavaScript kaynakları `https://berquai.github.io`, `http://localhost:8765`. İstemci kimliği `assets/config.js` içinde. İstemci gizli anahtarı (secret) kullanılmıyor ve hiçbir yere yazılmadı.

## Cihazlara ekle
- **Bilgisayar (Edge):** Masaüstündeki ve DriveLab'deki **TakeCar-e** kısayolları online adresi açar:
  `msedge.exe --app="https://berquai.github.io/take-care/" --window-size=1360,900`.
- **Telefon:** adresi aç → Menü / Paylaş → **Ana ekrana ekle** → uygulamayı aç → **Google Drive'a bağlan**.

Her tarayıcı/cihazda bir kez **Google Drive'a bağlan** demek yeterli (Google hesabını seç, "Google Drive" iznini işaretle). Kayıtlar kendiliğinden gelir.

## Senkron nasıl çalışır
- Veriler Drive'da tek dosyada: **`takecare-senkron.json`** (Drive kökünde). `drive.file` izniyle uygulama yalnızca bu dosyayı görebilir.
- Uygulama her zaman yerel kopyayla açılır. Değişiklikten ~2,5 sn sonra, uygulamaya her dönüşte, internet geri gelince ve açıkken dakikada bir Drive ile eşitlenir.
- **Birleştirme kayıt bazında üç yönlüdür:** son eşitlemedeki hal, bu cihaz ve Drive karşılaştırılır. Yalnızca bir tarafta değişen araç/kayıt o taraftan alınır; iki cihazda farklı kayıtlar girilse de birbirini ezmez. Aynı kayıt iki cihazda farklı değiştiyse eşitlemeyi yapan cihazdaki geçerli olur.
- **Bir cihazda ilk bağlanış:** cihazdaki veri önce `takecare.backup` anahtarına yedeklenir → Drive'daki dosyayla birleştirilir → yazılır → geri okunup doğrulanır.
- Google'ın erişim izni 1 saat geçerlidir; süresi dolunca uygulamada herhangi bir yere ilk dokunuşta sessizce yenilenir (sunucusuz uygulamanın sınırı). Bu arada yapılan değişiklikler cihazda bekler, kaybolmaz.
- Üst çubuktaki bulut simgesi durumu gösterir: yeşil = Drive ile eşit, mavi = gönderilecek, turuncu = çevrimdışı, üstü çizili = bağlı değil.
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
Değişiklikleri yayınlamak: `index.html` içindeki `?v=` sürümünü ve `sw.js` içindeki `CACHE` adını artır → `git push` → GitHub Pages birkaç dakikada günceller. Böylece tarayıcılar eski CSS/JS kopyasını kullanmaz.
