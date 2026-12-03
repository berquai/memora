# 🚗 TakeCar-e

Araçlarla ilgili tüm önemli tarihleri (MTV, muayene, trafik sigortası, kasko, bakım, lastik, akü…) tek ekranda toplayan kişisel takip uygulaması. Geri sayım, km'ye göre bakım tahmini, gider raporu ve Google Takvim desteği var. Berkay Çelik tarafından geliştirilmiştir.

Tek sayfalık bir web uygulaması (PWA). Google ile giriş yapınca bütün cihazlar aynı verileri görür; internet yokken de çalışır.

- **Uygulama:** <https://berquai.github.io/take-care/>
- **Kod:** <https://github.com/berquai/take-care>
- **Firebase projesi:** `take-care-2b3da` (görünen adı *take-care*; KaloriBank'ın projesinden ayrı)

## Dosyalar
| Dosya | Görevi |
|---|---|
| `index.html` | Sayfa iskeleti ve ikon seti |
| `assets/app.js` | Uygulamanın mantığı ve arayüzü. Yerel kopya: `localStorage['takecare.data']` |
| `assets/sync.js` | Google girişi + Firestore senkronu; ilk girişte taşıma ve doğrulama |
| `assets/config.js` | Firebase web yapılandırması ve yayın adresi (gizli bilgi değildir; erişimi kurallar korur) |
| `assets/styles.css`, `assets/icon.svg`, `assets/takecare.ico` | Görünüm, tema ve ikonlar |
| `sw.js`, `manifest.webmanifest` | Çevrimdışı açılış ve "uygulama olarak yükle" |
| `firestore.rules` | Veritabanı güvenlik kuralları (konsolda yayınlanmış hali) |
| `_eski-surum-v1/` (yalnızca Drive'daki kopyada) | Senkron öncesi sürümün kodu, yedek olarak |

Kişisel veri dosyaları (`takecare.json`, `takecare-verileri.json`, `takecare-yedek-*.json`) repoya girmez (`.gitignore`).

---

## Kurulum (yapıldı, 3 Aralık 2026)
1. **GitHub Pages:** repo `berquai/take-care` (Public) → Settings → Pages → `main` / root.
2. **Firebase** (`take-care-2b3da`, Spark / ücretsiz plan, Analytics ve Gemini kapalı):
   - Authentication → Google ile giriş açık. Yetkili alanlar: `localhost`, `berquai.github.io`.
   - Firestore → Standard edition, bölge `eur3` (Avrupa), production mode.
   - Firestore → Rules: `firestore.rules` içeriği.
   - Proje ayarları → Web uygulaması *TakeCar-e Web* → değerler `assets/config.js` içinde.

## Cihazlara ekle
- **Bilgisayar (Edge):** Masaüstündeki ve DriveLab'deki **TakeCar-e** kısayolları artık online adresi açar:
  `msedge.exe --app="https://berquai.github.io/take-care/" --window-size=1360,900`.
  Alternatif: Edge/Chrome adres çubuğundaki "Uygulamayı yükle" simgesi.
- **Telefon:** adresi aç → Menü / Paylaş → **Ana ekrana ekle** → uygulamayı aç → Google ile giriş yap.
  iPhone'da ana ekran uygulamasının oturumu Safari'den ayrıdır; gerekirse ikisinde de bir kez giriş yap.

Her tarayıcı/cihaz ayrı bir oturumdur: ilk açılışta bir kez **Google ile giriş yap** demek yeterli; kayıtlar kendiliğinden gelir.

## Senkron nasıl çalışır
- Uygulama her zaman yerel kopyayla açılır; giriş yapılmışsa bulut hali üzerine uygulanır. Üst çubuktaki bulut simgesi durumu gösterir:
  yeşil = senkron, mavi yanıp sönen = gönderiliyor, turuncu = çevrimdışı (değişiklikler bağlantı gelince gönderilir), üstü çizili = giriş yok.
- Firestore yapısı (her kullanıcı yalnızca kendi ağacına erişir):
  ```
  users/{uid}/vehicles/{id}   araç (+ ord: sıra)
  users/{uid}/items/{id}      kayıt
  users/{uid}/meta/settings   ortak ayarlar (tema, bildirim)
  users/{uid}/meta/migration  ilk taşımanın kaydı
  ```
- Her değişiklikte yalnızca değişen araç/kayıt belgesi yazılır; iki cihazdan aynı anda farklı kayıtlar girilse de birbirini ezmez.
- **Bir cihazda ilk giriş:** cihazdaki veri önce `takecare.backup` anahtarına yedeklenir → buluta kopyalanır → sunucudan geri okunup birebir karşılaştırılır → ancak eşleşirse cihaz buluta bağlanır. Cihaz ve bulut farklıysa *Birleştir / Buluttakini kullan / Vazgeç* sorulur.
- Ayarlar → Senkronizasyon: hesap, son eşitleme, **Şimdi doğrula** (bulutla karşılaştırır) ve **Çıkış yap** (veriler cihazda kalır).

## Taşıma kaydı (3 Aralık 2026)
- Eski sürüm Edge'de `file://` adresinden açılıyor, veriyi o tarayıcı deposunda ve isteğe bağlı olarak `takecare.json` dosyasında tutuyordu.
- Yeni kodun `file://` sürümündeki **Verilerimi online sürüme taşı** düğmesiyle veri online sürüme aktarıldı, Google girişiyle buluta kopyalandı ve doğrulandı: **1 araç, 5 kayıt** (`meta/migration`, 12:14). İkinci tarayıcıda (Chrome) kendiliğinden göründüğü kontrol edildi.
- Silinen bir şey yok: `file://` deposundaki kopya, `takecare.json`, `takecare-verileri.json`, masaüstündeki JSON ve `TakeCar-e.rar` yerinde duruyor. Birkaç hafta sorunsuz kullandıktan sonra istersen temizleyebilirsin.

## Yedek
Ayarlar → **Manuel yedek → Dışa aktar** bir JSON dosyası verir; **İçe aktar** geri yükler (giriş yapılıysa bulutu ve diğer cihazları da günceller, öncesinde mevcut veri `takecare.backup.import` anahtarına kopyalanır). Ayda bir dışa aktarıp Drive'a koymak iyi bir alışkanlık.

## Bilgisayarda deneme
`python -m http.server 8765 --bind 127.0.0.1` ile klasörü sun, `http://localhost:8765` adresini aç (`localhost` yetkili alan olduğundan Google girişi de çalışır).
Değişiklikleri yayınlamak: `git push` → GitHub Pages birkaç dakikada günceller. Çevrimdışı önbellek yüzünden eski sürüm görürsen sayfayı bir kez daha yenile; `sw.js` içindeki `CACHE` adını artırmak da günceller.
