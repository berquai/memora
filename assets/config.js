/*
 * Memora yapılandırması.
 * Google OAuth istemci kimliği gizli değildir; her web uygulamasının sayfasında görünür.
 * Yalnızca aşağıdaki yetkili adreslerden kullanılabilir ve yalnızca "drive.file" izni ister:
 * uygulama kullanıcının Drive'ında yalnızca kendi oluşturduğu dosyayı görebilir.
 */
window.MEMORA_CONFIG = {
  // Uygulamanın yayınlandığı adres (GitHub Pages)
  onlineUrl: 'https://berquai.github.io/memora/',
  // Google Cloud projesi take-care-2b3da → Google Auth Platform → Clients → "TakeCar-e Web" (istemcinin adı eski kaldı; kimlik aynı)
  // Yetkili JavaScript kaynakları: https://berquai.github.io, http://localhost:8765
  googleClientId: '193998766064-1oj17gd5pfl4mom06dtle9evki2ca0oq.apps.googleusercontent.com',
};
