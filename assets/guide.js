/*
 * Memora — Kullanım kılavuzu / User guide
 * Uygulama içinde Hakkında, Ayarlar, karşılama ekranı, alt bilgi ve "?" kısayolundan açılır.
 * Her bölüm: { icon, title, html }. Dil anahtarına göre tr / en gösterilir.
 */
'use strict';
window.MEMORA_GUIDE = {
  tr: [
    { icon: 'i-info', title: 'Memora nedir?', html: `
      <p>Memora, hatırlanması gereken her günü tek yerde toplayan, geri sayımlı bir hatırlatıcıdır: doğum günleri, yıldönümleri, davetler, sağlık randevuları, ilaçlar, faturalar, abonelikler, belgeler ve aracının vergi, muayene, sigorta, bakım tarihleri. Adet döngüsünü de takip edebilir.</p>
      <ul>
        <li>Ücretsiz ve reklamsızdır; hesap açmanı istemez.</li>
        <li>Veriler önce cihazında saklanır. İstersen <b>kendi Google Drive’ına</b> bağlayıp tüm cihazlarında eşitleyebilirsin.</li>
        <li>İnternet yokken de açılır ve çalışır.</li>
      </ul>` },
    { icon: 'i-plus', title: 'Hızlı başlangıç', html: `
      <ol>
        <li>Üst çubuğun ortasındaki <b>Yeni +</b> düğmesine dokun (bilgisayarda <kbd>N</kbd> tuşu).</li>
        <li>“Ne hatırlatılsın?” bölümünden önce kategoriyi (ör. <i>Özel Günler</i>), sonra türü (ör. <i>Doğum Günü</i>) seç.</li>
        <li>Başlığı ve tarihi gir. Gerekirse saat, yer, not ve “Kaç gün önce uyarılsın?” alanlarını doldur.</li>
        <li><b>Kaydet</b>’e bas. İstersen <b>Kaydet + Takvim</b> ile aynı anda Google Takvim’e de ekleyebilirsin.</li>
      </ol>
      <p>Kayıt hemen <b>Aktif</b> ekranında ve kendi kategorisinde görünür.</p>` },
    { icon: 'i-bell', title: 'Ekranlar', html: `
      <h4>Aktif</h4>
      <p>Genel bakış ekranıdır.</p>
      <ul>
        <li><b>Sıradaki</b> kutusu tarihi en yakın hatırlatıcıyı canlı sayaçla (gün, saat, dakika, saniye) gösterir. Altındaki satır bugün, 7 gün ve 30 gün içindeki ve toplam aktif hatırlatıcı sayısını verir.</li>
        <li><b>Yaklaşanlar</b>: uyarı süresine girmiş hatırlatıcılar tam kart olarak listelenir.</li>
        <li><b>Tüm hatırlatıcılar</b>: her kategori tek satırda, katlanmış durur; satırda hatırlatıcı sayısı ve en yakın olanı görünür. Satıra dokununca o kategorinin hatırlatıcıları kısa satırlar halinde açılır; kısa satıra dokununca tam kart açılır.</li>
        <li>Arama kutusuna yazdığında (isim, plaka, yer, not) sonuçlar düz liste olarak gelir. Bilgisayarda <kbd>/</kbd> tuşu aramaya gider.</li>
      </ul>
      <h4>Kategoriler</h4>
      <p>Yalnızca kategori simgelerinden oluşan bir ızgaradır; her simgede o kategorideki aktif hatırlatıcı sayısı, çok yakın olan varsa kırmızı rozet görünür. Bir kategoriye dokununca içine girersin: geri sayım kartları, arama ve süzgeçler (Tümü / Yaklaşan / Tekrarlanan) orada. Sol üstteki <b>‹ Kategoriler</b> ile ızgaraya dönersin.</p>
      <h4>Geçmiş</h4>
      <p>Tarihi geçmiş ve tekrar etmeyen hatırlatıcılar burada birikir. Bir kayda yeniden tarih verirsen ya da tekrarı açarsan tekrar aktif olur. <b>Geçmişi temizle</b> hepsini kalıcı olarak siler.</p>` },
    { icon: 'i-cal', title: 'Hatırlatıcı kartı', html: `
      <ul>
        <li><b>Halka</b>: kalan gün sayısını ve dönemin ne kadarının geçtiğini gösterir.</li>
        <li><b>Renkler</b>: yeşil “Zamanı var”, sarı “Yaklaşıyor” (uyarı süresi içinde), kırmızı “Çok yakın / Bugün”, gri “Süresi doldu”.</li>
        <li><b>Tekrar</b> ışığı: yeşilse otomatik tekrar açık, griyse tek seferlik. Işığa dokunarak açıp kapatabilirsin; yanlışlıkla değiştirirsen çıkan bildirimde <b>Geri al</b> var.</li>
        <li><b>Takvim</b> düğmesi etkinliği Google Takvim’de hazır doldurulmuş olarak açar.</li>
        <li><b>Kalem</b> düzenler; <b>⋮</b> menüsünde .ics indirme, silme ve türe özel işlemler (araçta “Yeni döneme geçir”, “Dönemler ve harcamalar”; adet döngüsünde “Adet geçmişi”) bulunur.</li>
      </ul>` },
    { icon: 'i-refresh', title: 'Otomatik tekrar', html: `
      <p>Formdaki <b>Otomatik tekrar</b> anahtarı açıksa tarih geçtiğinde sayaç kendiliğinden bir sonraki tekrara geçer; hatırlatıcı Geçmiş’e düşmez.</p>
      <ul>
        <li>Hazır aralıklar: her hafta, 2 haftada bir, her ay, 3 ayda bir, 6 ayda bir, her yıl, 2 yılda bir.</li>
        <li><b>Özel aralık</b>: istediğin sayı ve birim (gün / hafta / ay / yıl), ör. “45 günde bir”.</li>
        <li>Tekrarlar hep ilk tarihten hesaplanır; 31 Ocak + 1 ay = 28/29 Şubat, ardından yine 31 Mart olur, kayma birikmez.</li>
        <li>Doğum günü, yıldönümü ve özel günler her yıl kendiliğinden tekrarlar.</li>
        <li>Anahtar kapalıysa hatırlatıcı tek seferliktir; tarih geçince Geçmiş’e taşınır.</li>
      </ul>` },
    { icon: 'i-tag', title: 'Kategoriler ve türler', html: `
      <p>Hazır kategoriler: <b>Araç, Özel Günler, Etkinlik & Randevu, Sağlık, Ödemeler, Belgeler, Diğer</b>. Her kategorinin altında türler vardır; tür formdaki alanları ve varsayılanları belirler.</p>
      <ul>
        <li><b>Özel Günler</b>: Doğum Günü, Yıldönümü, Özel Gün (Yılbaşı, Sevgililer Günü, Anneler / Babalar Günü gibi hazır günler).</li>
        <li><b>Etkinlik & Randevu</b>: davet / etkinlik (saat ve yer ile).</li>
        <li><b>Sağlık</b>: Randevu / Kontrol, İlaç / Aşı ve Adet Döngüsü.</li>
        <li><b>Ödemeler</b>: Ödeme / Fatura, Abonelik (tutar ile).</li>
        <li><b>Belgeler</b>: Ehliyet yenileme, Belge / Garanti (pasaport, kimlik, garanti belgesi…).</li>
        <li><b>Araç</b>: MTV, muayene, trafik sigortası, kasko, bakım, lastikler, akü, yangın tüpü, ilk yardım çantası, HGS / OGS.</li>
      </ul>
      <h4>Kendi kategorilerin</h4>
      <p>Kategoriler ekranındaki <b>Yeni kategori</b> kutusuyla ya da formdaki Kategori listesinden “＋ Yeni kategori…” ile kendi kategorini açabilirsin (ad, renk, simge). Bir hatırlatıcıyı türünden bağımsız olarak istediğin kategoriye koyabilirsin. Kendi kategorini içine girip kalem düğmesiyle düzenleyebilir ya da silebilirsin; silince içindeki hatırlatıcılar silinmez, varsayılan kategorilerine döner.</p>` },
    { icon: 'g-dogum', title: 'Özel günler', html: `
      <ul>
        <li><b>Doğum günü</b>: doğum yılını girersen kartta “kaç yaşına giriyor” görünür. Yılı bilmiyorsan bu yılı seçmen yeterli.</li>
        <li><b>Yıldönümü</b>: ilk günün tarihini gir (ör. evlilik tarihi); kaçıncı yıl olduğu hesaplanır.</li>
        <li><b>Özel gün</b>: hazır listeden bir gün seçince tarih kendiliğinden dolar. Anneler Günü (Mayıs’ın 2. pazarı) ve Babalar Günü (Haziran’ın 3. pazarı) gibi her yıl değişen günler doğru hesaplanır.</li>
      </ul>` },
    { icon: 'i-car', title: 'Araç takibi', html: `
      <ol>
        <li>Kategoriler → <b>Araç</b>’a gir ve <b>Araçlar</b> düğmesinden araç ekle (ad, plaka, marka, model, km, renk).</li>
        <li>Yeni araç eklerken <b>Hızlı kurulum</b> bölümü muayene, trafik sigortası, kasko, son bakım ve MTV taksitlerini tek seferde oluşturur; boş bıraktıkların oluşturulmaz.</li>
        <li>Birden fazla aracın varsa üstteki araç çiplerinden birini seçerek yalnızca onun hatırlatıcılarını görebilirsin.</li>
      </ol>
      <ul>
        <li><b>Km güncelle</b>: güncel kilometreyi gir. En az 2 hafta arayla iki giriş olunca günlük ortalama hesaplanır.</li>
        <li><b>Bakım</b>: süre ya da kilometre, hangisi önce dolarsa o esas alınır; km dolacağı gün ortalamaya göre tahmin edilir.</li>
        <li><b>Lastik</b>: DOT kodunun son 4 hanesini (ör. 2423 = 2023’ün 24. haftası) gir; “DOT + 6 yıl” düğmesi son tarihi hesaplar.</li>
        <li><b>MTV</b>: Ocak ve Temmuz sonu taksitleri kendiliğinden sıralanır.</li>
        <li><b>Yenile</b>: dönem bitince karttaki Yenile ile ödenen tutarı ve dönemi geçmişe yaz; hatırlatıcı yeni döneme geçer.</li>
        <li><b>Giderler</b>: Araç kategorisindeki ya da Ayarlar’daki Araç giderleri penceresi yıl ve araca göre toplam, kalem / araç / yıl dağılımını gösterir; <b>CSV indir</b> ile Excel’e aktarabilirsin.</li>
      </ul>` },
    { icon: 'g-dongu', title: 'Adet döngüsü', html: `
      <p>Sağlık kategorisinde <b>Adet Döngüsü</b> türünü seç.</p>
      <ol>
        <li>Son adetinin başladığı günü, ortalama döngü süresini (genelde 21–35 gün) ve adet süreni gir.</li>
        <li>Kartta sonraki adet tarihi, döngünün kaçıncı günü olduğun, tahmini yumurtlama günü ve doğurgan dönem görünür (istersen formdan kapatabilirsin).</li>
        <li>Adetin her başladığında kartta <b>Başladı</b>’ya dokun. “Döngü süresini kayıtlarımdan öğren” açıksa en az 3 kayıttan sonra döngü süresi ortalamana göre kendiliğinden güncellenir.</li>
        <li>⋮ menüsündeki <b>Adet geçmişi</b> tüm başlangıçları ve döngü sürelerini listeler; hatalı kaydı oradan silebilirsin.</li>
      </ol>
      <p class="note">Tahminler yalnızca bilgi amaçlıdır; tıbbi tavsiye ya da doğum kontrol yöntemi yerine geçmez.</p>` },
    { icon: 'i-alert', title: 'Uyarılar ve bildirimler', html: `
      <ul>
        <li>Her türün varsayılan bir uyarı süresi vardır (ör. doğum günü 7 gün, kasko 15 gün). Formdaki <b>Kaç gün önce uyarılsın?</b> ile değiştirebilirsin.</li>
        <li>Uygulama açıldığında yaklaşan ve çok yakın hatırlatıcılar için kısa bir uyarı çıkar; Aktif sekmesindeki kırmızı rozet çok yakın olanların sayısıdır.</li>
        <li>Ayarlar → <b>Bildirimler</b>’den tarayıcı bildirimine izin verirsen uygulama açıldığında günde bir kez özet bildirim gelir.</li>
        <li>Uygulama kapalıyken de bildirim almak için hatırlatıcıları Google Takvim’e ekle (sonraki bölüm).</li>
      </ul>` },
    { icon: 'i-share', title: 'Paylaşma', html: `
      <ul>
        <li>Bir hatırlatıcıyı başkasının da hatırlamasını istiyorsan kartın <b>⋮</b> menüsünden <b>Paylaş</b>’a dokun. Telefonda telefonun kendi paylaşım menüsü açılır: WhatsApp, Mesajlar, Telegram, e-posta…</li>
        <li>Giden mesajda başlık, tarih ve bir bağlantı olur. Karşı taraf bağlantıya dokununca Memora açılır ve hatırlatıcıyı önizler; <b>Ekle</b> ile kendi listesine alır ya da <b>Düzenleyip ekle</b> ile önce değiştirir. Memora’yı daha önce hiç kullanmamış olması sorun değil.</li>
        <li>Kaydın tamamı gider: başlık, tür, tarih ve saat, tekrar, yer, ayrıntı, not, uyarı süresi, tutar, km bilgileri ve dönem geçmişi.</li>
        <li><b>Araç kayıtları:</b> araç (ad, plaka, marka, model, km) de gider. Karşı tarafta aynı araç varsa (aynı kayıt ya da aynı plaka) ona bağlanır, yoksa araçlarına eklenir. Örneğin eşinin aracının muayene, sigorta ve bakım tarihlerini ikiniz de takip edebilirsiniz; her kaydı bir kez paylaşman yeterli.</li>
        <li><b>Adet döngüsü:</b> döngü ayarları ve önceki adet kayıtları da gider; böylece döngünü başka bir cihazında (ya da Drive senkronu olmayan bir tarayıcıda) aynı geçmişle takip edebilirsin. Bu bilgi kişisel olduğu için bağlantıyı yalnızca güvendiğin yere gönder.</li>
        <li>Kişisel bir kategorideki kaydı paylaşırsan o kategori de karşı tarafta oluşturulur (aynı adda bir kategori varsa ona girer).</li>
        <li>Gönderilen kopya bağımsızdır: sonradan sen değiştirirsen (yenileme, km, “Başladı”) onunki değişmez. Sürekli aynı veriyi görmek için iki cihazı aynı Google hesabıyla Drive’a bağlamak daha doğrudur. Aynı bağlantı ikinci kez açılırsa uygulama “sende zaten var” diye uyarır.</li>
        <li>Gizlilik: hatırlatıcının bilgisi bağlantının <b>#</b> işaretinden sonraki kısmındadır; tarayıcı bu kısmı hiçbir sunucuya göndermez. Bilgiyi yalnızca bağlantıyı gönderdiğin kişiler (ve kullandığın mesajlaşma uygulaması) görür.</li>
        <li>Android’de Memora telefona yüklüyse bağlantı genelde doğrudan uygulamada açılır. iPhone’da bağlantılar Safari’de açılır; Safari ile ana ekrandaki uygulamanın depoları ayrıdır, bu yüzden iPhone’da Google Drive senkronunu açık tut ki eklenen hatırlatıcı her yerde görünsün.</li>
        <li>Telefon paylaşım menüsü olmayan tarayıcılarda (çoğu bilgisayar) bağlantı, kopyala düğmesi ve WhatsApp / Telegram / e-posta kısayolları olan küçük bir pencere açılır.</li>
      </ul>` },
    { icon: 'i-cal', title: 'Google Takvim ve .ics', html: `
      <ul>
        <li>Karttaki <b>takvim</b> düğmesi Google Takvim’i başlık, tarih, saat, yer ve tekrar dolu olarak açar; sadece <b>Kaydet</b>’e basarsın.</li>
        <li>İpucu: Google Takvim’de “Memora” adında ayrı bir takvim aç ve tüm gün etkinlikleri için varsayılan bildirimleri (ör. 7 gün ve 1 gün önce) ayarla. Etkinlikleri o takvime kaydedersen telefonuna bildirim gelir.</li>
        <li>⋮ menüsündeki <b>.ics dosyası indir</b> ya da Ayarlar’daki <b>Tüm aktif hatırlatıcıları .ics olarak indir</b> ile Apple Takvim, Outlook gibi uygulamalara da aktarabilirsin.</li>
      </ul>` },
    { icon: 'i-cloud-check', title: 'Google Drive senkronu ve yedek', html: `
      <ul>
        <li>Ayarlar → <b>Google Drive’a bağlan</b>. Giriş penceresinde Drive iznini işaretle.</li>
        <li>Veriler <b>senin Drive’ında</b> tek bir dosyada (memora-senkron.json) durur. Uygulamanın sunucusu yoktur; geliştirici dahil kimse verilerini göremez. Uygulama Drive’ında yalnızca kendi açtığı bu dosyayı görebilir.</li>
        <li>Aynı Google hesabıyla bağladığın her cihaz kendiliğinden eşitlenir. Çevrimdışıyken yapılan değişiklikler bağlantı gelince gönderilir.</li>
        <li>Üst çubuktaki bulut simgesi durumu gösterir: tikli bulut eşit, yeşil nokta bağlı, üstü çizili bulut yalnızca bu cihazda.</li>
        <li><b>Manuel yedek</b>: Ayarlar → Dışa aktar ile JSON dosyası indir, İçe aktar ile geri yükle. Eski TakeCar-e yedekleri de yüklenebilir.</li>
      </ul>` },
    { icon: 'i-download', title: 'Telefona uygulama olarak ekleme', html: `
      <ul>
        <li><b>iPhone / iPad (Safari)</b>: Paylaş düğmesi → <b>Ana Ekrana Ekle</b>.</li>
        <li><b>Android (Chrome)</b>: sağ üstteki ⋮ menüsü → <b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b>.</li>
        <li><b>Bilgisayar (Chrome / Edge)</b>: adres çubuğundaki yükle simgesi.</li>
      </ul>
      <p>Böylece Memora tam ekran, kendi simgesiyle ve internetsiz de açılır.</p>` },
    { icon: 'i-palette', title: 'Tema ve dil', html: `
      <ul>
        <li>Ayarlar → <b>Tema</b>: Sistem, Açık, Koyu, Karbon, Kum, Okyanus, Loş, Adaçayı, Kâğıt, Gün Batımı, Orman, Bordo.</li>
        <li>Sevdiğin bir rengin baskın olmasını istersen <b>Gün Batımı</b> (turuncu), <b>Orman</b> (yeşil) ya da <b>Bordo</b> temasını dene.</li>
        <li>Parlak renkler ve ışıltılı düğmeler gözünü yoruyorsa <b>Loş</b>, <b>Adaçayı</b> (koyu) ya da <b>Kâğıt</b> (açık) temasını seç: renkleri soluk, metinleri yumuşaktır; düğmelerde ve kartlarda parlama yoktur.</li>
        <li><b>Dil</b>: Ayarlar’daki, Hakkında’daki ya da bu kılavuzun başındaki <b>TR / EN</b> anahtarıyla Türkçe ve İngilizce arasında anında geçersin. Seçim bu cihazda hatırlanır.</li>
        <li>Kendi yazdığın başlık, not ve kategori adları çevrilmez; uygulamanın kendi metinleri, tür ve kategori adları değişir.</li>
      </ul>` },
    { icon: 'i-search', title: 'Klavye kısayolları', html: `
      <ul>
        <li><kbd>N</kbd> — yeni hatırlatıcı</li>
        <li><kbd>/</kbd> — aramaya git</li>
        <li><kbd>?</kbd> — bu kılavuz</li>
        <li><kbd>Esc</kbd> — açık pencereyi ya da menüyü kapat</li>
      </ul>` },
    { icon: 'i-history', title: 'Sık sorulanlar', html: `
      <h4>Hatırlatıcım neden Geçmiş’e gitti?</h4>
      <p>Tekrarı kapalıydı ve tarihi geçti. Düzenleyip yeni bir tarih ver ya da tekrarı aç; yeniden aktif olur.</p>
      <h4>Verilerim başka cihazda görünmüyor.</h4>
      <p>İki cihazda da aynı Google hesabıyla Drive’a bağlı olduğundan emin ol; Ayarlar’daki <b>Şimdi doğrula</b> eşitlemeyi hemen yapar.</p>
      <h4>Bir hatırlatıcıyı yanlışlıkla sildim.</h4>
      <p>Silme geri alınamaz. Dışa aktardığın bir yedek varsa İçe aktar ile geri yükleyebilirsin; düzenli yedek almanı öneririz.</p>
      <h4>Bildirim gelmiyor.</h4>
      <p>Tarayıcı bildirimleri yalnızca uygulama açıldığında gelir. Uygulama kapalıyken hatırlatma için Google Takvim’i kullan.</p>
      <h4>Geri bildirim</h4>
      <p>Öneri ve hata bildirimleri için Hakkında penceresindeki Instagram ya da e-posta düğmelerini kullanabilirsin.</p>` },
  ],
  en: [
    { icon: 'i-info', title: 'What is Memora?', html: `
      <p>Memora is a countdown reminder that keeps every day worth remembering in one place: birthdays, anniversaries, invitations, medical appointments, medication, bills, subscriptions, documents and your car's tax, inspection, insurance and service dates. It can also track your menstrual cycle.</p>
      <ul>
        <li>It is free and ad-free, and doesn't ask you to create an account.</li>
        <li>Your data is stored on your device first. If you like, connect <b>your own Google Drive</b> to sync it across all your devices.</li>
        <li>It opens and works offline too.</li>
      </ul>` },
    { icon: 'i-plus', title: 'Quick start', html: `
      <ol>
        <li>Tap the <b>New +</b> button in the middle of the top bar (<kbd>N</kbd> on a computer).</li>
        <li>Under “What should be remembered?” pick a category first (e.g. <i>Special Days</i>), then a type (e.g. <i>Birthday</i>).</li>
        <li>Enter the title and date. Fill in time, place, note and “Warn how many days before?” if needed.</li>
        <li>Press <b>Save</b>. Use <b>Save + Calendar</b> to add it to Google Calendar at the same time.</li>
      </ol>
      <p>The reminder appears right away on the <b>Active</b> screen and in its category.</p>` },
    { icon: 'i-bell', title: 'Screens', html: `
      <h4>Active</h4>
      <p>The overview screen.</p>
      <ul>
        <li>The <b>Up next</b> box shows the nearest reminder with a live countdown (days, hours, minutes, seconds). The line below it counts reminders due today, within 7 days, within 30 days, and all active ones.</li>
        <li><b>Upcoming</b>: reminders inside their warning period are listed as full cards.</li>
        <li><b>All reminders</b>: each category is one collapsed row showing how many reminders it has and the nearest one. Tap a row to open its reminders as short rows; tap a short row to open the full card.</li>
        <li>Type in the search box (name, plate, place, note) to get a flat list of results. On a computer <kbd>/</kbd> jumps to search.</li>
      </ul>
      <h4>Categories</h4>
      <p>A grid made only of category icons; each shows its number of active reminders and a red badge if any are very close. Tap a category to open it: the countdown cards, search and filters (All / Upcoming / Repeating) are inside. Use <b>‹ Categories</b> at the top left to go back to the grid.</p>
      <h4>History</h4>
      <p>Reminders whose date has passed and that don't repeat collect here. Give one a new date or turn repeat on and it becomes active again. <b>Clear history</b> deletes them all permanently.</p>` },
    { icon: 'i-cal', title: 'The reminder card', html: `
      <ul>
        <li><b>Ring</b>: shows the days left and how much of the period has passed.</li>
        <li><b>Colours</b>: green “Plenty of time”, yellow “Coming up” (inside the warning period), red “Very close / Today”, grey “Expired”.</li>
        <li><b>Repeat</b> light: green means auto-repeat is on, grey means one-time. Tap the light to toggle it; if you change it by mistake, the message that appears has <b>Undo</b>.</li>
        <li>The <b>calendar</b> button opens the event in Google Calendar, already filled in.</li>
        <li>The <b>pencil</b> edits; the <b>⋮</b> menu has .ics download, delete and type-specific actions (for vehicles “Start a new period” and “Periods and spending”; for the cycle “Period history”).</li>
      </ul>` },
    { icon: 'i-refresh', title: 'Auto-repeat', html: `
      <p>If the <b>Auto-repeat</b> switch in the form is on, the countdown moves to the next occurrence by itself when the date passes; the reminder doesn't go to History.</p>
      <ul>
        <li>Presets: every week, every 2 weeks, every month, every 3 months, every 6 months, every year, every 2 years.</li>
        <li><b>Custom</b>: any number and unit (days / weeks / months / years), e.g. “every 45 days”.</li>
        <li>Occurrences are always calculated from the first date, so 31 January + 1 month = 28/29 February, then 31 March again; no drift builds up.</li>
        <li>Birthdays, anniversaries and special days repeat every year automatically.</li>
        <li>With the switch off the reminder is one-time and moves to History when the date passes.</li>
      </ul>` },
    { icon: 'i-tag', title: 'Categories and types', html: `
      <p>Built-in categories: <b>Vehicle, Special Days, Events & Appointments, Health, Payments, Documents, Other</b>. Each category has types; the type decides the form fields and defaults.</p>
      <ul>
        <li><b>Special Days</b>: Birthday, Anniversary, Special Day (presets such as New Year's Day, Valentine's Day, Mother's / Father's Day).</li>
        <li><b>Events & Appointments</b>: invitation / event (with time and place).</li>
        <li><b>Health</b>: Appointment / Check-up, Medication / Vaccine and Menstrual Cycle.</li>
        <li><b>Payments</b>: Payment / Bill, Subscription (with amount).</li>
        <li><b>Documents</b>: Driving licence renewal, Document / Warranty (passport, ID card, warranty…).</li>
        <li><b>Vehicle</b>: vehicle tax, inspection, liability insurance, comprehensive insurance, service, tyres, battery, fire extinguisher, first aid kit, toll tag.</li>
      </ul>
      <h4>Your own categories</h4>
      <p>Create your own category (name, colour, icon) with the <b>New category</b> tile on the Categories screen, or with “＋ New category…” in the form's Category list. You can put any reminder in any category regardless of its type. Open your category and use the pencil to edit or delete it; deleting keeps its reminders, which go back to their default category.</p>` },
    { icon: 'g-dogum', title: 'Special days', html: `
      <ul>
        <li><b>Birthday</b>: enter the birth year and the card shows the age they turn. If you don't know the year, just pick this year.</li>
        <li><b>Anniversary</b>: enter the date of the first day (e.g. the wedding date); the year number is calculated.</li>
        <li><b>Special day</b>: pick a preset and the date fills in. Days that move every year, like Mother's Day (2nd Sunday of May) and Father's Day (3rd Sunday of June), are calculated correctly.</li>
      </ul>` },
    { icon: 'i-car', title: 'Vehicle tracking', html: `
      <ol>
        <li>Open Categories → <b>Vehicle</b> and add a vehicle with the <b>Vehicles</b> button (name, plate, make, model, mileage, colour).</li>
        <li>When adding a new vehicle, <b>Quick setup</b> creates inspection, liability insurance, comprehensive insurance, last service and vehicle tax instalments in one go; anything left blank isn't created.</li>
        <li>With several vehicles, choose one of the vehicle chips at the top to see only its reminders.</li>
      </ol>
      <ul>
        <li><b>Update km</b>: enter the current mileage. Once there are two entries at least 2 weeks apart, a daily average is calculated.</li>
        <li><b>Service</b>: time or mileage, whichever comes first; the day the mileage will be reached is estimated from the average.</li>
        <li><b>Tyres</b>: enter the last 4 digits of the DOT code (e.g. 2423 = week 24 of 2023); “DOT + 6 years” calculates the end date.</li>
        <li><b>Vehicle tax (MTV)</b>: the end-of-January and end-of-July instalments follow automatically.</li>
        <li><b>Renew</b>: when a period ends, use Renew on the card to record the amount paid and the period; the reminder moves to a new period.</li>
        <li><b>Expenses</b>: the Vehicle expenses window (in the Vehicle category or Settings) shows totals by year and vehicle and the split by item / vehicle / year; export with <b>Download CSV</b>.</li>
      </ul>` },
    { icon: 'g-dongu', title: 'Menstrual cycle', html: `
      <p>Choose the <b>Menstrual Cycle</b> type in the Health category.</p>
      <ol>
        <li>Enter the first day of your last period, your average cycle length (usually 21–35 days) and period length.</li>
        <li>The card shows the next period date, which day of the cycle you're on, the estimated ovulation day and the fertile window (you can turn these off in the form).</li>
        <li>Each time your period starts, tap <b>Started</b> on the card. With “Learn cycle length from my records” on, after at least 3 entries the cycle length updates from your average.</li>
        <li><b>Period history</b> in the ⋮ menu lists all starts and cycle lengths; you can delete a wrong entry there.</li>
      </ol>
      <p class="note">Estimates are for information only; they are not medical advice or a method of contraception.</p>` },
    { icon: 'i-alert', title: 'Warnings and notifications', html: `
      <ul>
        <li>Each type has a default warning period (e.g. 7 days for birthdays, 15 for comprehensive insurance). Change it with <b>Warn how many days before?</b> in the form.</li>
        <li>When the app opens, a short message lists upcoming and very close reminders; the red badge on the Active tab is the number of very close ones.</li>
        <li>Allow browser notifications in Settings → <b>Notifications</b> to get a summary once a day when the app opens.</li>
        <li>To be notified while the app is closed, add reminders to Google Calendar (next section).</li>
      </ul>` },
    { icon: 'i-share', title: 'Sharing', html: `
      <ul>
        <li>Want someone else to remember something too? Tap <b>Share</b> in the card’s <b>⋮</b> menu. On a phone your phone’s own share menu opens: WhatsApp, Messages, Telegram, email…</li>
        <li>The message contains the title, the date and a link. When the other person taps the link, Memora opens and previews the reminder; <b>Add</b> puts it in their list, <b>Edit and add</b> lets them change it first. It doesn’t matter if they have never used Memora before.</li>
        <li>The whole record goes: title, type, date and time, repeat, place, details, notes, warning period, amount, mileage data and period history.</li>
        <li><b>Vehicle reminders:</b> the vehicle (name, plate, make, model, mileage) goes too. If the other person already has the same vehicle (same record or same plate) the reminder is linked to it; otherwise it is added to their vehicles. For example, you can both follow the inspection, insurance and service dates of your partner’s car; share each reminder once.</li>
        <li><b>Menstrual cycle:</b> the cycle settings and earlier periods go too, so you can track your cycle on another device (or a browser without Drive sync) with the same history. This is personal information, so only send the link somewhere you trust.</li>
        <li>If the reminder is in one of your own categories, that category is created on their side too (or matched by name).</li>
        <li>The copy they receive is independent: if you change yours later (renewal, mileage, “Started”), theirs stays the same. To always see the same data, connecting both devices to Drive with the same Google account is the better way. If the same link is opened twice, the app warns “you already have this”.</li>
        <li>Privacy: the reminder’s data lives in the part of the link after the <b>#</b> sign, which browsers never send to any server. Only the people you send the link to (and the messaging app you use) can see it.</li>
        <li>On Android, if Memora is installed, the link usually opens straight in the app. On iPhone links open in Safari, which keeps its storage separate from the home-screen app, so keep Google Drive sync on to see the added reminder everywhere.</li>
        <li>In browsers without a share menu (most computers) a small window opens with the link, a copy button and WhatsApp / Telegram / email shortcuts.</li>
      </ul>` },
    { icon: 'i-cal', title: 'Google Calendar and .ics', html: `
      <ul>
        <li>The <b>calendar</b> button on a card opens Google Calendar with title, date, time, place and repeat filled in; you just press <b>Save</b>.</li>
        <li>Tip: create a separate “Memora” calendar in Google Calendar and set default notifications for its all-day events (e.g. 7 days and 1 day before). Save events to that calendar and your phone will notify you.</li>
        <li>Use <b>Download .ics file</b> in the ⋮ menu, or <b>Download all active reminders as .ics</b> in Settings, to import into Apple Calendar, Outlook and others.</li>
      </ul>` },
    { icon: 'i-cloud-check', title: 'Google Drive sync and backup', html: `
      <ul>
        <li>Settings → <b>Connect Google Drive</b>. Tick the Drive permission in the sign-in window.</li>
        <li>Your data lives in a single file (memora-senkron.json) <b>in your own Drive</b>. The app has no server; nobody, not even the developer, can see your data. The app can only see the one file it created in your Drive.</li>
        <li>Every device connected with the same Google account syncs automatically. Changes made offline are sent when you're back online.</li>
        <li>The cloud icon in the top bar shows the status: a ticked cloud means in sync, a green dot means connected, a crossed-out cloud means this device only.</li>
        <li><b>Manual backup</b>: Settings → Export downloads a JSON file, Import loads it back. Old TakeCar-e backups can be loaded too.</li>
      </ul>` },
    { icon: 'i-download', title: 'Install on your phone', html: `
      <ul>
        <li><b>iPhone / iPad (Safari)</b>: Share button → <b>Add to Home Screen</b>.</li>
        <li><b>Android (Chrome)</b>: ⋮ menu at the top right → <b>Install app</b> or <b>Add to Home screen</b>.</li>
        <li><b>Computer (Chrome / Edge)</b>: the install icon in the address bar.</li>
      </ul>
      <p>Memora then opens full screen, with its own icon, even offline.</p>` },
    { icon: 'i-palette', title: 'Theme and language', html: `
      <ul>
        <li>Settings → <b>Theme</b>: System, Light, Dark, Carbon, Sand, Ocean, Dim, Sage, Paper, Sunset, Forest, Burgundy.</li>
        <li>For a theme dominated by one colour, try <b>Sunset</b> (orange), <b>Forest</b> (green) or <b>Burgundy</b>.</li>
        <li>If bright colours and glowing buttons strain your eyes, pick <b>Dim</b>, <b>Sage</b> (dark) or <b>Paper</b> (light): muted colours, softer text and no glow on buttons or cards.</li>
        <li><b>Language</b>: the <b>TR / EN</b> switch in Settings, in About or at the top of this guide changes between Turkish and English instantly. Your choice is remembered on this device.</li>
        <li>Titles, notes and category names you typed yourself aren't translated; the app's own texts and the type and category names change.</li>
      </ul>` },
    { icon: 'i-search', title: 'Keyboard shortcuts', html: `
      <ul>
        <li><kbd>N</kbd> — new reminder</li>
        <li><kbd>/</kbd> — go to search</li>
        <li><kbd>?</kbd> — this guide</li>
        <li><kbd>Esc</kbd> — close the open window or menu</li>
      </ul>` },
    { icon: 'i-history', title: 'FAQ', html: `
      <h4>Why did my reminder go to History?</h4>
      <p>Repeat was off and the date passed. Edit it and give a new date, or turn repeat on; it becomes active again.</p>
      <h4>My data doesn't show on another device.</h4>
      <p>Make sure both devices are connected to Drive with the same Google account; <b>Verify now</b> in Settings syncs immediately.</p>
      <h4>I deleted a reminder by mistake.</h4>
      <p>Deleting can't be undone. If you have an exported backup, load it with Import; taking regular backups is a good idea.</p>
      <h4>I don't get notifications.</h4>
      <p>Browser notifications only arrive when the app is opened. Use Google Calendar for reminders while the app is closed.</p>
      <h4>Feedback</h4>
      <p>For suggestions and bug reports, use the Instagram or email buttons in the About window.</p>` },
  ],
};
