/*
 * TakeCar-e yapılandırması.
 * Firebase web yapılandırması gizli değildir; erişimi Firestore güvenlik kuralları korur
 * (her kullanıcı yalnızca users/{kendi uid}/ altını okuyup yazabilir).
 */
window.TAKECARE_CONFIG = {
  // Uygulamanın yayınlandığı adres (GitHub Pages)
  onlineUrl: 'https://berquai.github.io/take-care/',
  // Firebase konsolu → Proje ayarları → Web uygulaması yapılandırması (proje: take-care)
  firebase: {
    apiKey: 'AIzaSyB87pD4TXdXlnaVAJ6_5fipsw2JI1aLtwc',
    authDomain: 'take-care-2b3da.firebaseapp.com',
    projectId: 'take-care-2b3da',
    storageBucket: 'take-care-2b3da.firebasestorage.app',
    messagingSenderId: '193998766064',
    appId: '1:193998766064:web:ace0adfaba55a495bda735',
  },
};
