# TakeCar-e

Araç tarih, km ve masraf takibi — MTV, muayene, sigorta, kasko, bakım, lastik, akü…
Berkay Çelik tarafından geliştirilmiştir.

**Uygulama:** https://berquai.github.io/take-care/

## Özellikler
- Google ile giriş, cihazlar arası otomatik senkron (Cloud Firestore)
- Çevrimdışı çalışma: veriler cihazda da tutulur, bağlantı gelince buluta gönderilir
- Km'ye göre bakım tahmini, dönem yenileme, gider raporu, Google Takvim / .ics
- Manuel JSON dışa / içe aktarma (yedek)

## Yapı
| Dosya | Görev |
|---|---|
| `index.html` | Sayfa iskeleti, ikonlar |
| `assets/app.js` | Uygulama mantığı ve arayüz (yerel kopya: `localStorage['takecare.data']`) |
| `assets/sync.js` | Google girişi + Firestore senkronu, ilk girişte taşıma ve doğrulama |
| `assets/config.js` | Firebase web yapılandırması ve yayın adresi |
| `sw.js`, `manifest.webmanifest` | Çevrimdışı açılış ve "uygulama olarak yükle" |
| `firestore.rules` | Güvenlik kuralları (Firebase konsoluna yapıştırılmış hali) |

## Veri modeli (Firestore, proje `take-care-2b3da`)
```
users/{uid}/vehicles/{id}   araç (+ ord: sıra)
users/{uid}/items/{id}      kayıt
users/{uid}/meta/settings   ortak ayarlar (tema, bildirim)
users/{uid}/meta/migration  ilk taşımanın kaydı
```
Her kullanıcı yalnızca kendi `users/{uid}` ağacına erişebilir. Firebase web yapılandırması gizli bilgi değildir;
erişimi güvenlik kuralları korur.

## Senkron nasıl çalışır
- Uygulama her zaman yerel kopyayla açılır; giriş yapılmışsa Firestore dinleyicileri bulut halini uygular.
- Her değişiklik yalnızca değişen araç/kayıt belgeleri olarak yazılır; iki cihazdan farklı kayıtlar aynı anda girilse de çakışmaz.
- Çevrimdışı yazılanlar Firestore'un kalıcı önbelleğinde bekler ve bağlantı gelince gönderilir.
- **İlk giriş (taşıma):** yerel veri `takecare.backup` anahtarına yedeklenir → buluta kopyalanır → sunucudan geri okunup
  birebir karşılaştırılır → ancak eşleşirse cihaz buluta bağlanır. Yerel ve bulut farklıysa Birleştir / Buluttakini kullan sorulur.
- Eski `file://` sürümdeki veriler, o sürümdeki **Verilerimi online sürüme taşı** düğmesiyle (postMessage) ya da
  JSON yedeği içe aktarılarak taşınır. Kaynak veriler silinmez.

## Yerel geliştirme
```
python -m http.server 8765 --bind 127.0.0.1
```
`http://localhost:8765` — Google girişi için `localhost` Firebase'de yetkili alan olarak ekli.
