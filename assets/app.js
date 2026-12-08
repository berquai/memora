/*
 * Memora — hatırlanması gereken her gün için geri sayımlı hatırlatıcı
 * Berkay Çelik tarafından geliştirilmiştir.
 */
'use strict';
(() => {
  const APP = { name: 'Memora', version: '3.6.0', author: 'Berkay Çelik', year: 2026 };
  // Yerel depo anahtarları eski (TakeCar-e) adlarıyla kalır: aynı tarayıcıdaki veriler kaybolmasın
  const LS_KEY = 'takecare.data';
  const CFG = window.MEMORA_CONFIG || {};
  const IS_WEB = /^https?:$/.test(location.protocol);
  const ONLINE_URL = CFG.onlineUrl || '';
  const ONLINE_ORIGIN = ONLINE_URL ? new URL(ONLINE_URL).origin : '';

  /* ================= Kategoriler ve türler =================
   * Kategori: hatırlatıcının etiketi (Kategoriler sekmesinde süzülür). Hazır kategoriler + kullanıcının açtıkları.
   * Tür: formu ve varsayılanları belirleyen şablon (doğum günü, kasko, abonelik…). Her türün varsayılan bir kategorisi vardır;
   * kullanıcı hatırlatıcıyı istediği kategoriye taşıyabilir. */
  const GROUPS = {
    arac:     { name: 'Araç',                icon: 'i-car',     color: '#2f6bff' },
    ozel:     { name: 'Özel Günler',         icon: 'g-dogum',   color: '#ec4899' },
    etkinlik: { name: 'Etkinlik & Randevu',  icon: 'g-davet',   color: '#7c5cff' },
    saglik:   { name: 'Sağlık',              icon: 'g-saglik',  color: '#10b981' },
    odeme:    { name: 'Ödemeler',            icon: 'g-odeme',   color: '#14b8a6' },
    belge:    { name: 'Belgeler',            icon: 'i-file',    color: '#6366f1' },
    diger:    { name: 'Diğer',               icon: 'g-diger',   color: '#64748b' },
  };
  const CAT_COLORS = ['#7c5cff', '#ec4899', '#e5484d', '#ff7a00', '#f59e0b', '#12a46b', '#14b8a6', '#0ea5e9', '#2f6bff', '#64748b'];
  const CAT_ICONS = ['i-tag', 'g-ozel', 'g-yildonumu', 'c-ev', 'c-is', 'c-okul', 'c-hediye', 'c-ucak', 'c-yaprak', 'c-spor', 'i-pin', 'g-diger'];

  const Y = n => ({ n, u: 'y' }), M = n => ({ n, u: 'm' });
  /* rep: varsayılan tekrar aralığı, auto: otomatik tekrar varsayılan açık mı.
   * car: araç seçilir, tutar / gider raporu / dönem yenileme. req: başlık zorunlu. who/ph: başlık etiketi ve örneği.
   * time/place: saat ve yer alanları. nth: yıllık tekrarda kaçıncı yıl olduğu. */
  const TYPES = {
    mtv:        { group: 'arac', car: true, name: 'Motorlu Taşıt Vergisi', short: 'MTV', icon: 'c-mtv', color: '#7c5cff', lead: 15, rep: M(6), auto: true, mtv: true,
                  hint: 'MTV her yıl iki taksitte ödenir: 1. taksit Ocak, 2. taksit Temmuz sonuna kadar. Tarih otomatik hesaplanır.' },
    muayene:    { group: 'arac', car: true, name: 'Araç Muayenesi', short: 'Muayene', icon: 'c-muayene', color: '#0ea5e9', lead: 30, rep: Y(2), auto: true,
                  hint: 'Hususi otomobillerde ilk muayene 3 yıl sonra, ardından 2 yılda bir yapılır.' },
    trafik:     { group: 'arac', car: true, name: 'Zorunlu Trafik Sigortası', short: 'Trafik sigortası', icon: 'c-trafik', color: '#ff7a00', lead: 15, rep: Y(1), auto: true },
    kasko:      { group: 'arac', car: true, name: 'Kasko', short: 'Kasko', icon: 'c-kasko', color: '#e5484d', lead: 15, rep: Y(1), auto: true },
    bakim:      { group: 'arac', car: true, name: 'Periyodik Bakım', short: 'Bakım', icon: 'c-bakim', color: '#12a46b', lead: 20, rep: Y(1), auto: true, km: 15000, usesKm: true,
                  hint: 'Süre veya kilometre — hangisi önce dolarsa o esas alınır. Km tahmini için aracın km bilgisini güncel tut.' },
    lastik_yaz: { group: 'arac', car: true, name: 'Yazlık Lastik', short: 'Yazlık lastik', icon: 'c-lastik', color: '#f59e0b', lead: 45, rep: Y(6), auto: false, tire: true,
                  hint: 'DOT kodunun son 4 hanesi üretim haftası ve yılıdır (ör. 2423 → 2023, 24. hafta). Lastikler genelde 5–6 yılda yenilenir.' },
    lastik_kis: { group: 'arac', car: true, name: 'Kışlık Lastik', short: 'Kışlık lastik', icon: 'c-kislastik', color: '#38bdf8', lead: 45, rep: Y(6), auto: false, tire: true,
                  hint: 'DOT kodunun son 4 hanesi üretim haftası ve yılıdır. Kışlık lastikler genellikle Aralık–Nisan arasında kullanılır.' },
    aku:        { group: 'arac', car: true, name: 'Akü', short: 'Akü', icon: 'c-aku', color: '#94a3b8', lead: 30, rep: Y(4), auto: false,
                  hint: 'Akü ömrü kullanıma göre genellikle 3–5 yıldır. Garanti bitiş tarihini son tarih olarak girebilirsin.' },
    yangin:     { group: 'arac', car: true, name: 'Yangın Söndürücü', short: 'Yangın tüpü', icon: 'c-yangin', color: '#ef4444', lead: 15, rep: Y(1), auto: true,
                  hint: 'Tüp üzerindeki dolum / kontrol tarihini takip et.' },
    ilkyardim:  { group: 'arac', car: true, name: 'İlk Yardım Çantası', short: 'İlk yardım', icon: 'c-ilkyardim', color: '#10b981', lead: 30, rep: Y(1), auto: false,
                  hint: 'Çanta içindeki malzemelerin en erken son kullanma tarihini gir.' },
    hgs:        { group: 'arac', car: true, name: 'HGS / OGS', short: 'HGS', icon: 'c-hgs', color: '#14b8a6', lead: 15, rep: Y(1), auto: false },
    diger:      { group: 'arac', car: true, name: 'Diğer araç kaydı', short: 'Araç', icon: 'c-diger', color: '#64748b', lead: 15, rep: Y(1), auto: false },

    g_dogum:     { group: 'ozel', req: true, name: 'Doğum Günü', short: 'Doğum günü', icon: 'g-dogum', color: '#ec4899', lead: 7, rep: Y(1), auto: true, emoji: '🎂', nth: 'yaş', fixedRep: true, notePh: 'ör. Hediye fikri, sevdiği şeyler…',
                   who: 'Kimin doğum günü?', ph: 'ör. Ayşe', blankDate: true, dateLbl: 'Doğum tarihi',
                   hint: 'Doğum yılını biliyorsan gir, kaç yaşına gireceği kartta görünür. Bilmiyorsan bu yılı seçmen yeterli.' },
    g_yildonumu: { group: 'ozel', req: true, name: 'Yıldönümü', short: 'Yıldönümü', icon: 'g-yildonumu', color: '#e5484d', lead: 14, rep: Y(1), auto: true, emoji: '💍', nth: 'yıl', fixedRep: true, notePh: 'ör. Hediye fikri, rezervasyon…',
                   who: 'Ne yıldönümü?', ph: 'ör. Evlilik yıldönümümüz', blankDate: true, dateLbl: 'İlk tarih',
                   hint: 'İlk günün tarihini (ör. evlilik tarihi) gir; her yıl kendiliğinden tekrarlanır ve kaçıncı yıl olduğu hesaplanır.' },
    g_ozel:      { group: 'ozel', req: true, name: 'Özel Gün', short: 'Özel gün', icon: 'g-ozel', color: '#f59e0b', lead: 7, rep: Y(1), auto: true, emoji: '⭐', presets: true, fixedRep: true, notePh: 'ör. Kimleri arayacağım, hediye fikri…',
                   who: 'Özel gün', ph: 'ör. Anneler Günü',
                   hint: 'Hazır günlerden birini seçersen tarih otomatik dolar; Anneler / Babalar Günü gibi her yıl değişen günler de doğru hesaplanır.' },
    g_davet:     { group: 'etkinlik', req: true, name: 'Davet / Etkinlik', short: 'Etkinlik', icon: 'g-davet', color: '#7c5cff', lead: 3, rep: Y(1), auto: false, emoji: '🎉', time: true, place: true,
                   who: 'Etkinlik', ph: 'ör. Ali ile Zeynep’in düğünü', dateLbl: 'Etkinlik günü', placePh: 'ör. Kuğulu Park Düğün Salonu',
                   notePh: 'ör. Hediye, kıyafet, getirilecekler…' },
    g_saglik:    { group: 'saglik', req: true, name: 'Randevu / Kontrol', short: 'Randevu', icon: 'g-saglik', color: '#10b981', lead: 2, rep: M(6), auto: false, emoji: '🩺', time: true, place: true,
                   who: 'Randevu', ph: 'ör. Diş hekimi kontrolü', dateLbl: 'Randevu günü', det: ['Doktor / bölüm', 'ör. Dr. Ayşe Yılmaz, Diş'],
                   placeLbl: 'Hastane / klinik', placePh: 'ör. Şehir Hastanesi', notePh: 'ör. Yanıma alacağım tahliller, sorular…' },
    g_ilac:      { group: 'saglik', req: true, name: 'İlaç / Aşı', short: 'İlaç / aşı', icon: 'c-ilkyardim', color: '#0ea5e9', lead: 3, rep: M(1), auto: true, emoji: '💊',
                   who: 'Ne?', ph: 'ör. Grip aşısı, reçete yenileme', dateLbl: 'Sıradaki doz / yenileme günü', det: ['Doz / kullanım', 'ör. Günde 1 tablet, sabah'],
                   notePh: 'ör. Eczane, reçete bilgisi…' },
    adet:        { group: 'saglik', name: 'Adet Döngüsü', short: 'Adet döngüsü', icon: 'g-dongu', color: '#e8557a', lead: 2, rep: { n: 28, u: 'd' }, auto: true, emoji: '🌸', cycle: true, notePh: 'ör. Belirtiler, hatırlatmak istediklerin…',
                   who: 'Başlık', ph: 'Adet döngüm', blankDate: true, dateLbl: 'Son adetin başladığı gün',
                   hint: 'Son adetinin başladığı günü, ortalama döngü ve adet süreni gir; sonraki adet, yumurtlama ve doğurgan dönem tahmin edilir. Adetin başladığında kartta “Başladı”ya dokun: ortalama döngü kayıtlı adetlerinden kendiliğinden hesaplanır. Tahminler yalnızca bilgi amaçlıdır; tıbbi tavsiye ya da doğum kontrol yöntemi yerine geçmez.' },
    g_odeme:     { group: 'odeme', req: true, name: 'Ödeme / Fatura', short: 'Ödeme', icon: 'g-odeme', color: '#14b8a6', lead: 3, rep: M(1), auto: true, emoji: '💳', cost: true,
                   who: 'Ne ödemesi?', ph: 'ör. İnternet faturası', dateLbl: 'Son ödeme günü', det: ['Kurum / abone no', 'ör. Türk Telekom · 123456'],
                   notePh: 'ör. Otomatik ödeme talimatı var mı…' },
    g_abonelik:  { group: 'odeme', req: true, name: 'Abonelik', short: 'Abonelik', icon: 'i-refresh', color: '#0891b2', lead: 3, rep: M(1), auto: true, emoji: '🔁', cost: true,
                   who: 'Hangi abonelik?', ph: 'ör. Müzik, spor salonu', dateLbl: 'Yenilenme günü', det: ['Plan / hesap', 'ör. Aile planı'],
                   notePh: 'ör. İptal etmek için son gün…' },
    ehliyet:     { group: 'belge', name: 'Ehliyet Yenileme', short: 'Ehliyet', icon: 'c-ehliyet', color: '#6366f1', lead: 60, rep: Y(10), auto: true, emoji: '🪪',
                   who: 'Başlık', ph: 'Ehliyet yenileme', dateLbl: 'Geçerlilik bitişi', det: ['Ehliyet sınıfı', 'ör. B'],
                   notePh: 'ör. Sağlık raporu, fotoğraf…' },
    b_belge:     { group: 'belge', req: true, name: 'Belge / Garanti', short: 'Belge', icon: 'i-file', color: '#8b5cf6', lead: 30, rep: Y(10), auto: false, emoji: '📄',
                   who: 'Ne yenilenecek?', ph: 'ör. Pasaport, kimlik kartı, garanti', dateLbl: 'Son geçerlilik tarihi', det: ['Belge no / satıcı', 'isteğe bağlı'],
                   notePh: 'ör. Yenileme için gerekenler…',
                   hint: 'Pasaport, kimlik, garanti belgesi gibi bitiş tarihi olan her şey.' },
    g_diger:     { group: 'diger', req: true, name: 'Genel hatırlatıcı', short: 'Hatırlatıcı', icon: 'g-diger', color: '#64748b', lead: 3, rep: Y(1), auto: false, emoji: '🔔', time: true, place: true,
                   who: 'Başlık', ph: 'ör. Bitkileri sula' },
  };
  const typeOf = it => TYPES[it?.cat] || TYPES.g_diger;
  const typesOf = g => Object.entries(TYPES).filter(([, t]) => t.group === g);
  const firstTypeOf = g => (typesOf(g)[0] || ['g_diger'])[0];
  const allCats = () => [...Object.entries(GROUPS).map(([id, c]) => ({ id, ...c, builtin: true })), ...S.data.categories];
  const catById = id => GROUPS[id] ? { id, ...GROUPS[id], builtin: true } : S.data.categories.find(c => c.id === id) || null;
  const catOf = it => (it.category && catById(it.category)) ? it.category : typeOf(it).group;

  /* Tekrar aralıkları */
  const UNIT = { d: ['gün', 'günde', 'Her gün'], w: ['hafta', 'haftada', 'Her hafta'], m: ['ay', 'ayda', 'Her ay'], y: ['yıl', 'yılda', 'Her yıl'] };
  const REP_PRESETS = [[1, 'w'], [2, 'w'], [1, 'm'], [3, 'm'], [6, 'm'], [1, 'y'], [2, 'y']];
  const UNIT_EN = { d: ['day', 'days', 'Every day'], w: ['week', 'weeks', 'Every week'], m: ['month', 'months', 'Every month'], y: ['year', 'years', 'Every year'] };
  const repText = r => !r || !UNIT[r.u] ? t('Tek seferlik') : LANG === 'en' ? (+r.n === 1 ? UNIT_EN[r.u][2] : `Every ${r.n} ${UNIT_EN[r.u][1]}`) : +r.n === 1 ? UNIT[r.u][2] : `${r.n} ${UNIT[r.u][1]} bir`;
  /** Formdaki özel aralık seçeneği: "ayda bir" / "months" */
  const unitOpt = u => LANG === 'en' ? UNIT_EN[u][1] : `${UNIT[u][1]} bir`;
  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const DAYS = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
  const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const ruleText = rule => { const [m, n, d] = String(rule).split(':').map(Number); return LANG === 'en' ? `the ${['1st', '2nd', '3rd', '4th', '5th'][n - 1]} ${DAYS_EN[d]} of ${MONTHS_EN[m - 1]}` : `${MONTHS[m - 1]} ayının ${n}. ${DAYS[d]} günü`; };
  /* Özel gün hazır listesi. rule: "ay:hafta:gün" → o ayın n. haftasının günü (0 = pazar); her yıl yeniden hesaplanır. */
  const PRESETS = [
    { t: 'Yılbaşı', md: '01-01' },
    { t: 'Sevgililer Günü', md: '02-14' },
    { t: 'Dünya Kadınlar Günü', md: '03-08' },
    { t: 'Anneler Günü', rule: '5:2:0' },
    { t: 'Babalar Günü', rule: '6:3:0' },
    { t: 'Öğretmenler Günü', md: '11-24' },
  ];
  const VCOLORS = ['#2f6bff', '#00b3a4', '#ff7a00', '#e5484d', '#7c5cff', '#12a46b', '#f59e0b', '#ec4899', '#64748b'];
  const THEMES = [
    { id: 'system', name: 'Sistem',  p: ['linear-gradient(90deg,#f1eff9 50%,#0e0b1a 50%)', '#8b86a8', '#7048ff'] },
    { id: 'light',  name: 'Açık',    p: ['#f1eff9', '#ffffff', '#6a42f5'] },
    { id: 'dark',   name: 'Koyu',    p: ['#0e0b1a', '#1d1830', '#a284ff'] },
    { id: 'carbon', name: 'Karbon',  p: ['#0a0a0b', '#1b1b1e', '#ff3b30'] },
    { id: 'sand',   name: 'Kum',     p: ['#f4efe6', '#fffcf7', '#c2581b'] },
    { id: 'ocean',  name: 'Okyanus', p: ['#071a24', '#112d3c', '#22c3ff'] },
  ];

  /* ================= Dil (Türkçe / English) =================
   * Metinler Türkçe yazılır ve t('…') ile sarılır; İngilizce karşılıkları assets/i18n.js'te (MEMORA_I18N.en).
   * Tür, kategori, hazır gün ve tema adları İngilizcede yerinde değiştirilir (Türkçe asılları saklanır). Dil anında değişir. */
  let LANG = 'tr';
  const I18N = window.MEMORA_I18N || {};
  const LOC = () => LANG === 'en' ? 'en-GB' : 'tr-TR';
  const MISSING = new Set();
  function t(s, v) {
    // "bağlam|metin" anahtarları aynı Türkçe sözcüğün farklı çevirileri içindir (ör. cd|Saat → Hours, Saat → Time)
    let r = s.replace(/^[a-z]+\|/, '');
    if (LANG === 'tr') { const k = I18N.tr?.s?.[s]; if (k != null) r = k; }   // uzun paragraflar anahtarla tutulur (WELCOME_P vb.)
    if (LANG === 'en') { const d = I18N.en?.s || {}, e = (v && +v.n === 1 && d[s + '#1']) || d[s]; if (e != null) r = e; else MISSING.add(s); }   // '#1': İngilizce tekil biçim
    return v ? r.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '') : r;
  }
  const TXT_BASE = { types: JSON.parse(JSON.stringify(TYPES)), groups: JSON.parse(JSON.stringify(GROUPS)), presets: PRESETS.map(p => p.t), themes: THEMES.map(x => x.name) };
  function applyLang(lang) {
    LANG = lang === 'en' ? 'en' : 'tr';
    const en = LANG === 'en' ? (I18N.en || {}) : {};
    for (const k in TYPES) {
      const base = TXT_BASE.types[k], ov = en.types?.[k] || {};
      for (const f of ['name', 'short', 'hint', 'who', 'ph', 'dateLbl', 'det', 'placeLbl', 'placePh', 'notePh']) { if (f in ov) TYPES[k][f] = ov[f]; else if (f in base) TYPES[k][f] = base[f]; else delete TYPES[k][f]; }
    }
    for (const k in GROUPS) GROUPS[k].name = en.groups?.[k] || TXT_BASE.groups[k].name;
    PRESETS.forEach((p, i) => { p.t = en.presets?.[i] || TXT_BASE.presets[i]; });
    THEMES.forEach((x, i) => { x.name = en.themes?.[x.id] || TXT_BASE.themes[i]; });
    document.documentElement.lang = LANG;
    // index.html'deki sabit metinler: data-i18n (metin) ve data-i18n-title (ipucu); anahtar Türkçe asıldır
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
    document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  }
  const defaultLang = () => /^tr\b/i.test(navigator.language || 'tr') ? 'tr' : 'en';
  /** Dil anahtarı (TR ⇄ EN). Sayfada nerede olursa olsun data-act="lang" ile çalışır. */
  const langSwitchHTML = (cls = '') => `<label class="lang-switch ${cls}" title="Dil / Language"><span class="${LANG === 'tr' ? 'on' : ''}">TR</span>
      <span class="switch"><input type="checkbox" data-lang-toggle ${LANG === 'en' ? 'checked' : ''} aria-label="English"><i></i></span><span class="${LANG === 'en' ? 'on' : ''}">EN</span></label>`;
  function setLang(lang) {
    S.data.settings.lang = lang; saveLocal();
    applyLang(lang); render(); paintSync();
    // Açık pencereler yeni dille yeniden çizilir
    if (settingsOv && document.body.contains(settingsOv)) { settingsOv.querySelector('.modal-head h3').textContent = t('Ayarlar'); settingsOv.querySelector('[data-close]').title = t('Kapat'); drawSettings(settingsOv); }
    if (guideOv && document.body.contains(guideOv)) openGuide(guideOv.dataset.sec);
    else if ($('#modal-root .about')) openAbout();
  }

  /* ================= Yardımcılar ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const icon = (id, cls = 'i') => `<svg class="${cls}"><use href="#${id}"/></svg>`;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
  const clone = o => JSON.parse(JSON.stringify(o));

  const pad = n => String(n).padStart(2, '0');
  const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const ymd = d => toISO(d).replace(/-/g, '');
  const parseISO = s => { if (!s) return null; const [y, m, d] = String(s).split('-').map(Number); return y && m && d ? new Date(y, m - 1, d) : null; };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const addMonths = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth() + n, 1); const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), last)); return x; };
  const diffDays = (a, b) => Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86400000);
  const fmtDate = d => d ? d.toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const fmtShort = d => d ? d.toLocaleDateString(LOC(), { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
  const fmtMoney = n => (Number(n) || 0).toLocaleString(LOC(), { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
  const fmtNum = n => Math.round(Number(n) || 0).toLocaleString(LOC());

  /* ---- Tekrar hesabı: her tekrar başlangıç tarihinden yeniden hesaplanır (31 Ocak + 6 ay = 31 Temmuz, kayma olmaz) ---- */
  const stepDate = (base, k, r) => r.u === 'd' ? addDays(base, k * r.n) : r.u === 'w' ? addDays(base, 7 * k * r.n) : addMonths(base, k * r.n * (r.u === 'y' ? 12 : 1));
  const repDays = r => r.n * ({ d: 1, w: 7, m: 30.44, y: 365.25 }[r.u] || 365);
  const isLoop = it => !!it.auto && (!!it.rule || (!!it.rep && +it.rep.n > 0 && !!UNIT[it.rep.u]));
  function nextMtv(after) {
    const y = after.getFullYear();
    return [new Date(y, 0, 31), new Date(y, 6, 31), new Date(y + 1, 0, 31), new Date(y + 1, 6, 31)].find(d => d > after);
  }
  /** Başlangıç tarihinden bir sonraki dönem sonu (araç kayıtları). */
  function computeNext(type, startISO, rep) {
    const s = parseISO(startISO); if (!s) return '';
    if (TYPES[type]?.mtv) return toISO(nextMtv(s));
    if (!rep || !(+rep.n > 0)) return '';
    return toISO(stepDate(s, 1, rep));
  }
  function ruleDate(rule, y) {
    const [m, n, dow] = String(rule).split(':').map(Number);
    const first = new Date(y, m - 1, 1);
    return new Date(y, m - 1, 1 + ((dow - first.getDay() + 7) % 7) + (n - 1) * 7);
  }
  /** from tarihinden (dahil) sonraki ilk tekrar; step = kaç tekrar ileri/geri. Tekrar kapalıysa tarihin kendisi. */
  function occurrence(it, from, step = 0) {
    const loop = isLoop(it);
    if (loop && it.rule) {
      let y = from.getFullYear();
      if (ruleDate(it.rule, y) < from) y++;
      return ruleDate(it.rule, y + step);
    }
    const base = parseISO(it.date); if (!base) return null;
    if (!loop) return step ? null : base;
    const r = it.rep;
    let k = 0;
    if (base < from) {
      k = Math.max(0, Math.floor(diffDays(from, base) / repDays(r)) - 1);
      while (stepDate(base, k, r) < from) k++;
    }
    return stepDate(base, k + step, r);
  }

  /* ================= Durum ================= */
  const S = {
    data: null,
    view: { mod: 'active', cat: '', vehicle: 'all', filter: 'all', q: '' },
    open: { cats: {}, items: {} },   // Aktif sekmesinde açılmış kategori grupları ve kısa satırlar
    sync: { state: IS_WEB ? 'connecting' : 'local', user: null, error: '', note: '', lastSync: 0, pending: false },
    lastDay: toISO(today()),
  };
  const defaultData = () => ({ app: APP.name, version: 2, updatedAt: 0, settings: { theme: 'system', notify: true, lastVehicle: 'all', syncBannerDismissed: false }, vehicles: [], items: [], categories: [] });
  const repOf = m => !m ? null : m % 12 === 0 ? Y(m / 12) : M(m);
  /** TakeCar-e (v1) kayıtlarını tek tip hatırlatıcıya çevirir. Belirlenimci: her cihaz aynı sonucu üretir (senkron çakışmaz). */
  function migrateItem(i) {
    if (!i || typeof i !== 'object' || !i.id) return null;
    // 3.3.0: Döngü Takibi kategorisi Sağlık'ın içine alındı
    if (i.v === 2) { const o = { history: [], ...i }; if (o.category === 'dongu') o.category = ''; return o; }
    const o = { history: [], ...i, v: 2 };
    if (!TYPES[o.cat]) o.cat = 'g_diger';
    const ty = TYPES[o.cat];
    if ('due' in i || 'periodMonths' in i) {          // eski araç kaydı: start → due, periodMonths
      const m = ty.mtv ? 6 : +i.periodMonths || 0;
      o.date = i.due || '';
      o.rep = repOf(m) || { ...ty.rep };
      o.auto = !!m && !!o.date;
    } else {                                          // eski diğer hatırlatıcı: date + repeatMonths / rule
      const m = +i.repeatMonths || 0;
      o.rep = i.rule ? Y(1) : repOf(m) || { ...ty.rep };
      o.auto = !!(i.rule || m);
    }
    delete o.due; delete o.periodMonths; delete o.repeatMonths;
    return o;
  }
  function normalize(d) {
    const base = defaultData();
    d = d && typeof d === 'object' ? d : {};
    const arr = a => Array.isArray(a) ? a : [];
    return {
      ...base, ...d, app: APP.name, version: 2,
      settings: { ...base.settings, ...(d.settings || {}) },
      vehicles: arr(d.vehicles),
      items: arr(d.items).map(migrateItem).filter(Boolean),
      categories: arr(d.categories).filter(c => c && c.id && c.name),
    };
  }
  function loadLocal() { try { return normalize(JSON.parse(localStorage.getItem(LS_KEY) || 'null')); } catch { return defaultData(); } }
  function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(S.data)); } catch (e) { console.warn(e); } }
  function save() {
    S.data.updatedAt = Date.now(); saveLocal();
    if (window.TCSync) window.TCSync.changed();
  }

  const vehicleById = id => id ? S.data.vehicles.find(v => v.id === id) : null;
  const itemById = id => S.data.items.find(i => i.id === id);
  const vLabel = v => v ? (v.plate || v.name) : '—';
  const defaultVehicle = () => (S.view.vehicle !== 'all' && vehicleById(S.view.vehicle)) ? S.view.vehicle : (S.data.vehicles[0]?.id || '');

  function newItem(type) {
    const ty = TYPES[type] || TYPES.g_diger;
    const t = toISO(today());
    const it = {
      v: 2, id: uid(), cat: type, category: '', title: '', date: '', time: '', place: '', notes: '', leadDays: '',
      auto: !!ty.auto, rep: { ...(ty.rep || Y(1)) }, rule: '',
      vehicleId: ty.car ? defaultVehicle() : '', start: ty.car ? t : '', cost: '', detail: '', dot: '',
      periodKm: ty.usesKm ? ty.km : '', startKm: '', history: [], createdAt: new Date().toISOString(),
    };
    if (ty.car) it.date = computeNext(type, t, it.rep);
    else if (!ty.blankDate) it.date = t;
    if (ty.usesKm) it.startKm = vehicleById(it.vehicleId)?.km || '';
    if (ty.cycle) it.cycle = { dur: 5, fert: true, avg: true };
    return it;
  }

  function dailyKm(v) {
    let log = (v.kmLog || []).filter(e => parseISO(e.date) && num(e.km) != null).sort((a, b) => a.date.localeCompare(b.date));
    if (log.length >= 2) {
      const last = log[log.length - 1];
      const recent = log.filter(e => diffDays(parseISO(last.date), parseISO(e.date)) <= 365);
      const use = recent.length >= 2 && diffDays(parseISO(last.date), parseISO(recent[0].date)) >= 14 ? recent : log;
      const a = use[0], b = use[use.length - 1];
      const days = diffDays(parseISO(b.date), parseISO(a.date));
      if (days >= 14 && b.km > a.km) return (b.km - a.km) / days;
    }
    if (+v.yearlyKm > 0) return v.yearlyKm / 365;
    return null;
  }

  /* ================= Değerlendirme ================= */
  function evalItem(it) {
    const ty = typeOf(it), t = today();
    const lead = num(it.leadDays) ?? ty.lead;
    const loop = isLoop(it);
    let due = occurrence(it, t), byKm = false, km = null;
    // Adet döngüsü: bugün kaydedilen başlangıçtan sonra sayaç bir sonraki adete geçer; tahmin edilen gün bugünse "bugün" kalır
    const cy = ty.cycle ? cycleInfo(it) : null;
    if (cy && !cy.future) due = (diffDays(cy.cur, t) === 0 && toISO(cy.cur) !== it.date) ? t : cy.next;
    const v = vehicleById(it.vehicleId);
    if (+it.periodKm > 0 && num(it.startKm) != null && v) {
      const cur = +v.km || 0;
      const target = +it.startKm + +it.periodKm;
      const rem = target - cur;
      const rate = dailyKm(v);
      const est = rem <= 0 ? t : (rate ? addDays(t, Math.ceil(rem / rate)) : null);
      km = { target, rem, used: cur - it.startKm, pct: clamp((cur - it.startKm) / it.periodKm, 0, 1), est, rate };
      if (rem <= 0) { if (!due || due > t) due = t; byKm = true; }
      else if (est && (!due || est < due)) { due = est; byKm = true; }
    }
    if (!due) return { due: null, days: null, status: 'none', pct: 0, lead, loop, km, byKm, nth: 0 };
    const days = diffDays(due, t);
    const kmOver = !!(km && km.rem <= 0);
    const past = days < 0 && !kmOver;
    const dangerDays = Math.min(ty.car ? 7 : 2, lead);
    const status = past ? 'past' : kmOver || days <= dangerDays ? 'danger' : days <= lead ? 'warn' : 'ok';
    const prev = cy && !cy.future && due > t ? cy.cur : loop ? occurrence(it, t, -1) : null;
    const start = prev || parseISO(it.start) || parseISO((it.createdAt || '').slice(0, 10));
    let total = start ? diffDays(due, start) : 365;
    if (total <= 0) total = Math.max(days, 1);
    const anchor = parseISO(it.anchor || it.date);
    const nth = ty.nth && loop && !it.rule && it.rep?.u === 'y' && +it.rep.n === 1 && anchor ? due.getFullYear() - anchor.getFullYear() : 0;
    return { due, days, status, pct: past || kmOver ? 0 : clamp(days / total, 0, 1), start, lead, past, loop, nth, km, byKm, kmOver };
  }
  /* ---- Adet döngüsü: date = son adetin başladığı gün, rep.n = ortalama döngü (gün), cycle.dur = adet süresi ---- */
  const CYC_MIN = 18, CYC_MAX = 60;
  function cycleInfo(it) {
    const t = today(), c = it.cycle || {};
    const len = clamp(+it.rep?.n || 28, CYC_MIN, CYC_MAX), dur = clamp(+c.dur || 5, 1, 15);
    const base = parseISO(it.date); if (!base) return null;
    let cur = base;
    if (base <= t) { const k = Math.floor(diffDays(t, base) / len); cur = addDays(base, k * len); }
    const day = diffDays(t, cur) + 1;
    const next = addDays(cur, len);
    let ov = addDays(next, -14);
    if (diffDays(t, ov) > 1) ov = addDays(ov, len);
    const fs = addDays(ov, -5), fe = addDays(ov, 1);
    const fert = c.fert !== false;
    return { len, dur, cur, day, next, ov, fs, fe, fert, future: base > t, logged: toISO(cur) === it.date,
      inPeriod: base <= t && day <= dur, inFertile: fert && t >= fs && t <= fe };
  }
  /** Kayıtlı adet başlangıçlarından ortalama döngü (son 6 aralık; makul olmayanlar atlanır). */
  function cycleAvg(it) {
    const starts = [...(it.history || []).map(h => h.start), it.date].filter(parseISO).sort();
    const gaps = [];
    for (let i = 1; i < starts.length; i++) { const g = diffDays(parseISO(starts[i]), parseISO(starts[i - 1])); if (g >= CYC_MIN && g <= CYC_MAX) gaps.push(g); }
    const use = gaps.slice(-6);
    return use.length >= 2 ? Math.round(use.reduce((a, b) => a + b, 0) / use.length) : null;
  }
  const nthText = (it, ev) => ev.nth > 0 ? (typeOf(it).nth === 'yaş' ? t('{n} yaşına giriyor', { n: ev.nth }) : t('{n}. yıl', { n: ev.nth })) : '';
  const sortKey = ev => ev.kmOver ? -1e6 : (ev.days ?? 1e9);
  function loopText(it) {
    const ty = typeOf(it);
    if (ty.cycle) return t('{n} günlük döngü', { n: clamp(+it.rep?.n || 28, CYC_MIN, CYC_MAX) });
    let x = !isLoop(it) ? t('Tek seferlik') : it.rule ? t('Her yıl') : ty.mtv ? t('Ocak / Temmuz') : repText(it.rep);
    if (+it.periodKm > 0) x += ` · ${fmtNum(it.periodKm)} km`;
    return x;
  }
  function dayText(ev) {
    if (ev.kmOver) return t('kilometre doldu');
    if (ev.days == null) return t('tarih yok');
    if (ev.past) return ev.days === -1 ? t('dündü') : t('{n} gün önceydi', { n: fmtNum(-ev.days) });
    return ev.days === 0 ? t('bugün') : ev.days === 1 ? t('yarın') : t('{n} gün kaldı', { n: fmtNum(ev.days) });
  }
  function statusText(ev) {
    if (ev.kmOver) return t('Km aşıldı');
    if (ev.status === 'none') return t('Tarih yok');
    if (ev.past) return t('Süresi doldu');
    if (ev.days === 0) return t('Bugün');
    if (ev.days === 1) return t('Yarın');
    return t({ danger: 'Çok yakın', warn: 'Yaklaşıyor', ok: 'Zamanı var' }[ev.status]);
  }
  const withEv = list => list.map(it => ({ it, ev: evalItem(it) }));
  const activeAll = () => withEv(S.data.items).filter(x => !x.ev.past);
  const pastAll = () => withEv(S.data.items).filter(x => x.ev.past);

  /* ================= Tema ================= */
  const mq = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    let t = S.data.settings.theme || 'system';
    if (t === 'system') t = mq.matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
  }
  mq.addEventListener?.('change', () => { if (S.data.settings.theme === 'system') applyTheme(); });

  /* ================= Görünüm: ana ekran ================= */
  function render() {
    applyTheme();
    paintTabs();
    const app = $('#app'), mod = S.view.mod;
    let html = bannerHTML();
    if (!S.data.items.length && mod === 'active') { app.innerHTML = html + welcomeHTML(); return; }
    if (mod === 'active') {
      const list = activeAll();
      html += heroHTML(list) + toolbarHTML(list) + `<div id="grid-wrap"></div>`;
    } else if (mod === 'cats' && !catById(S.view.cat)) {
      S.view.cat = '';
      html += catsBarHTML();
    } else if (mod === 'cats') {
      const c = catById(S.view.cat);
      html += `<button class="back-btn" data-act="cats-home">${icon('i-chev')}<span>${t('Kategoriler')}</span></button>`;
      if (c.id === 'arac') {
        if (S.view.vehicle !== 'all' && !vehicleById(S.view.vehicle)) S.view.vehicle = 'all';
        html += vehicleBarHTML();
        const v = vehicleById(S.view.vehicle);
        if (v) html += vinfoHTML(v);
      }
      const list = scopedList();
      // Az kayıtta arama / filtre çubuğu gereksiz kalabalık yaratır
      html += catHeadHTML(c, list) + (list.length > 4 ? toolbarHTML(list) : '') + `<div id="grid-wrap"></div>`;
    } else {
      const list = pastAll();
      html += pastHeadHTML(list) + (list.length ? toolbarHTML(list) : '') + `<div id="grid-wrap"></div>`;
    }
    app.innerHTML = html;
    renderGrid();
    tick();
  }
  function scopedList() {
    const mod = S.view.mod;
    if (mod === 'past') return pastAll();
    if (mod === 'cats') return activeAll().filter(({ it }) => catOf(it) === S.view.cat && (S.view.cat !== 'arac' || S.view.vehicle === 'all' || it.vehicleId === S.view.vehicle));
    return activeAll();
  }
  function paintTabs() {
    const all = withEv(S.data.items);
    // Yalnızca Aktif'te rozet: acil hatırlatıcı sayısı. Geçmiş sayısı bildirim gibi görünüp göze takıldığı için gösterilmez.
    const counts = { active: all.filter(x => !x.ev.past && x.ev.status === 'danger').length, cats: 0, past: 0 };
    $$('#tabs [data-v]').forEach(b => {
      const m = b.dataset.v;
      b.classList.toggle('active', m === S.view.mod);
      b.querySelector('.badge')?.remove();
      if (counts[m]) b.insertAdjacentHTML('beforeend', `<span class="badge${m === 'past' ? ' muted' : ''}">${counts[m]}</span>`);
    });
  }
  function setTab(m, extra = {}) {
    if (!['active', 'cats', 'past'].includes(m)) m = 'active';
    S.view = { ...S.view, mod: m, filter: 'all', q: '', ...(m === 'cats' ? { cat: '' } : {}), ...extra };
    render(); scrollTo({ top: 0 });
  }

  function bannerHTML() {
    const st = S.sync.state, has = S.data.items.length > 0 || S.data.vehicles.length > 0;
    if (!IS_WEB && ONLINE_URL) {
      return `<div class="banner">${icon('i-cloud-off')}<div class="grow">${t('Bu sürüm bilgisayardaki dosyadan açıldı ve yalnızca bu tarayıcıda saklıyor. Google Drive senkronu <b>online sürümde</b>.')}</div>${has ? `<button class="btn sm primary" data-act="move-online">${icon('i-upload')}${t('Verilerimi online sürüme taşı')}</button>` : `<a class="btn sm primary" href="${esc(ONLINE_URL)}">${t('Online sürümü aç')}</a>`}</div>`;
    }
    if (st === 'signedout' && has && !S.data.settings.syncBannerDismissed) {
      return `<div class="banner">${icon('i-cloud-off')}<div class="grow">${t('Verilerin şu an yalnızca bu cihazda. Google Drive’ına bağlarsan kendi Drive’ında saklanır ve tüm cihazlarında kendiliğinden senkron olur.')}</div><button class="btn sm primary" data-act="sign-in">${icon('i-google')}${t('Google Drive’a bağlan')}</button><button class="btn sm ghost icon" data-act="dismiss-banner" title="${t('Kapat')}">${icon('i-x')}</button></div>`;
    }
    if (st === 'error' && S.sync.error) {
      return `<div class="banner">${icon('i-alert')}<div class="grow">${esc(S.sync.error)}</div><button class="btn sm" data-act="settings">${t('Ayrıntılar')}</button></div>`;
    }
    return '';
  }

  const QUICK = ['g_dogum', 'g_yildonumu', 'g_davet', 'g_saglik', 'g_ilac', 'adet', 'g_odeme', 'g_abonelik', 'b_belge', 'muayene', 'trafik', 'g_diger'];
  const quickHTML = () => QUICK.map(k => { const t = TYPES[k]; return `<button class="cat-opt" data-act="new" data-type="${k}" style="--cc:${t.color}">${icon(t.icon)}<span>${esc(t.name)}</span></button>`; }).join('');
  function welcomeHTML() {
    return `<div class="empty">
      <div class="welcome-lang">${langSwitchHTML()}</div>
      <img class="big-logo" src="assets/icon.svg?v=4" alt="">
      <h2>${t('Memora’ya hoş geldin')}</h2>
      <p>${t('WELCOME_P')}</p>
      <div class="cat-grid quick-gen">${quickHTML()}</div>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:18px">
        ${S.sync.state === 'signedout' ? `<button class="btn" data-act="sign-in">${icon('i-google')}${t('Google Drive’a bağlan')}</button>` : ''}
        <button class="btn primary" data-act="new">${icon('i-plus')}${t('Yeni hatırlatıcı')}</button>
        <button class="btn" data-act="import-json">${icon('i-upload')}${t('Yedekten yükle')}</button>
        <button class="btn" data-act="guide">${icon('i-book')}${t('Kullanım kılavuzu')}</button>
      </div>
      ${showMoveLink() ? `<p class="move-hint">${t('Memora’yı daha önce <b>berquai.github.io/memora</b> adresinde kullandıysan:')} <a href="${MOVE_PAGE}">${t('Verilerimi eski adresten taşı')}</a></p>` : ''}</div>`;
  }

  function catsBarHTML() {
    const act = activeAll();
    const cards = allCats().map(c => {
      const list = act.filter(x => catOf(x.it) === c.id);
      const d = list.filter(x => x.ev.status === 'danger').length;
      return `<button class="cat-card${list.length ? '' : ' is-empty'}" data-act="sel-cat" data-id="${esc(c.id)}" style="--cc:${esc(c.color)}">
        <span class="cat-icon">${icon(c.icon)}</span><span class="cc-txt"><b>${esc(c.name)}</b><small>${list.length ? t('{n} aktif', { n: list.length }) : t('Boş')}</small></span>${d ? `<span class="badge">${d}</span>` : ''}</button>`;
    });
    // Izgara her ekranda 4 sütun: “Yeni kategori” son satırdaki boşluğu doldurur, asimetrik boş alan kalmaz
    const span = 4 - (cards.length % 4);
    cards.push(`<button class="cat-card add${span > 1 ? ' wide' : ''}" data-act="new-cat" style="grid-column:span ${span}"><span class="cat-icon">${icon('i-plus')}</span><span class="cc-txt"><b>${t('Yeni kategori')}</b><small>${t('Kendi etiketin')}</small></span></button>`);
    return `<div class="cat-cards home">${cards.join('')}</div>`;
  }
  function catHeadHTML(c, list) {
    const pastN = pastAll().filter(x => catOf(x.it) === c.id).length;
    const soon = list.filter(x => x.ev.status === 'warn' || x.ev.status === 'danger').length;
    const parts = [t('{n} aktif', { n: list.length }), soon ? t('{n} yaklaşan', { n: soon }) : '', pastN ? t('{n} geçmişte', { n: pastN }) : ''];
    if (c.id === 'arac') {
      const y = String(today().getFullYear());
      const vids = new Set(S.view.vehicle === 'all' ? S.data.vehicles.map(v => v.id) : [S.view.vehicle]);
      const spent = expenseEntries().filter(e => vids.has(e.it.vehicleId) && e.date.startsWith(y)).reduce((s, e) => s + e.cost, 0);
      if (spent) parts.push(t('{y} gideri {m}', { y, m: fmtMoney(spent) }));
    }
    return `<div class="cat-head" style="--cc:${esc(c.color)}">
      <span class="cat-icon">${icon(c.icon)}</span>
      <div class="grow"><div class="ch-name">${esc(c.name)}${c.builtin ? '' : ` <span class="mini-tag" style="--cc:var(--muted)">${t('Senin kategorin')}</span>`}</div><div class="muted">${parts.filter(Boolean).join(' · ')}</div></div>
      ${c.id === 'arac' ? `<button class="btn sm" data-act="expenses">${icon('i-chart')}<span class="lbl">${t('Giderler')}</span></button>` : ''}
      ${c.builtin ? '' : `<button class="btn sm ghost icon" data-act="edit-cat" data-id="${esc(c.id)}" title="${t('Kategoriyi düzenle')}">${icon('i-edit')}</button>`}
      <button class="btn sm primary cat-add" data-act="new" data-cat="${esc(c.id)}">${icon('i-plus')}<span>${t('Yeni hatırlatıcı')}</span></button>
    </div>`;
  }
  function pastHeadHTML(list) {
    return `<div class="cat-head past-head">
      <span class="cat-icon" style="--cc:var(--muted)">${icon('i-history')}</span>
      <div class="grow"><div class="ch-name">${t('Geçmiş')}</div><div class="muted">${t('Süresi dolmuş, tekrar etmeyen hatırlatıcılar. Tekrarı açar ya da yeni bir tarih verirsen yeniden aktif olur.')}</div></div>
      ${list.length ? `<button class="btn sm danger" data-act="clear-past">${icon('i-trash')}<span class="lbl">${t('Geçmişi temizle')}</span></button>` : ''}
    </div>`;
  }

  function vehicleBarHTML() {
    const all = activeAll().filter(x => x.it.vehicleId && catOf(x.it) === 'arac');
    const badge = vid => all.filter(x => (vid === 'all' || x.it.vehicleId === vid) && x.ev.status === 'danger').length;
    const chip = (id, label, plate, color) => {
      const b = badge(id);
      return `<button class="chip ${S.view.vehicle === id ? 'active' : ''}" data-act="sel-vehicle" data-id="${id}" ${color ? `style="--c:${color}"` : ''}>
        ${color ? '<span class="dot"></span>' : icon('i-car')}${esc(label)}${plate ? `<span class="plate">${esc(plate)}</span>` : ''}${b ? `<span class="badge">${b}</span>` : ''}</button>`;
    };
    return `<div class="vehicle-bar">
      ${S.data.vehicles.length > 1 ? chip('all', t('Tüm araçlar'), '', '') : ''}
      ${S.data.vehicles.map(v => chip(v.id, v.name, v.plate, v.color)).join('')}
      <button class="chip add" data-act="vehicles" title="${t('Araç ekle, düzenle, sil')}">${icon('i-gear')}${t('Araçlar')}</button>
    </div>`;
  }

  function heroHTML(list) {
    const dated = list.filter(x => x.ev.due).sort((a, b) => sortKey(a.ev) - sortKey(b.ev));
    const n = dated[0];
    const todayN = list.filter(x => x.ev.days === 0).length;
    const week = list.filter(x => x.ev.days != null && x.ev.days <= 7).length;
    const soon = list.filter(x => x.ev.days != null && x.ev.days <= 30).length;
    // Özet: dört ayrı kutu yerine tek satır
    const stat = (val, lbl, cls = '') => `<span class="sl ${cls}"><b>${val}</b> ${lbl}</span>`;
    const stats = `<div class="stats-line">${stat(todayN, t('bugün'), todayN ? 'danger' : '') + stat(week, t('7 günde'), week ? 'warn' : '') + stat(soon, t('30 günde')) + stat(list.length, t('aktif'))}</div>`;
    if (!n) {
      return `<section class="hero"><div style="position:relative;z-index:1"><div class="hero-label"><span class="pulse"></span>${t('Aktif hatırlatıcı yok')}</div>
        <div class="hero-title">${t('Yeni bir gün ekle')}</div><div class="hero-sub">${t('Tarih verdiğin en yakın hatırlatıcı burada canlı sayaçla görünür.')}</div>
        <div style="margin-top:16px"><button class="btn primary" data-act="new">${icon('i-plus')}${t('Yeni hatırlatıcı')}</button></div></div>${stats}</section>`;
    }
    const { it, ev } = n; const ty = typeOf(it); const v = vehicleById(it.vehicleId);
    const at = new Date(ev.due);
    if (it.time) { const [hh, mm] = it.time.split(':').map(Number); at.setHours(hh || 0, mm || 0); }
    else if (ty.car) at.setDate(at.getDate() + 1); // araç tarihleri son gündür: gün bitene kadar say
    let right;
    if (ev.kmOver) right = `<div class="countdown"><div class="cd-box wide"><div class="cd-num">!</div><div class="cd-lbl">${t('km doldu')}</div></div></div>`;
    else if (ev.days === 0 && at <= new Date()) right = `<div class="countdown"><div class="cd-box wide"><div class="cd-num">${ty.emoji || '🚗'} ${t('Bugün')}</div><div class="cd-lbl">${esc(ty.short || ty.name)}</div></div></div>`;
    else right = `<div class="countdown" data-target="${at.getTime()}">
          <div class="cd-box"><div class="cd-num" data-cd="d">0</div><div class="cd-lbl">${t('cd|Gün')}</div></div>
          <div class="cd-box"><div class="cd-num" data-cd="h">00</div><div class="cd-lbl">${t('cd|Saat')}</div></div>
          <div class="cd-box"><div class="cd-num" data-cd="m">00</div><div class="cd-lbl">${t('cd|Dakika')}</div></div>
          <div class="cd-box"><div class="cd-num" data-cd="s">00</div><div class="cd-lbl">${t('cd|Saniye')}</div></div></div>`;
    const sub = [ty.short || ty.name, nthText(it, ev), v ? v.name + (v.plate ? ' · ' + v.plate : '') : '', fmtDate(ev.due) + (it.time ? ' · ' + it.time : '') + (ev.byKm ? ' ' + t('(km tahmini)') : ''), it.place].filter(Boolean).map(esc).join(' · ');
    return `<section class="hero st-${ev.status}">
      <div style="position:relative;z-index:1">
        <div class="hero-label"><span class="pulse"></span>${t('Sıradaki')}${ev.loop && !ty.cycle ? ` <span class="loop-led on static" title="${t('Otomatik tekrar açık')}">${t('Tekrar')}</span>` : ''}</div>
        <div class="hero-title">${esc(it.title || ty.name)}</div>
        <div class="hero-sub">${sub}</div>
        ${right}
      </div>${stats}</section>`;
  }

  function vinfoHTML(v) {
    const rate = dailyKm(v);
    return `<div class="vinfo">
      <span class="dot" style="width:12px;height:12px;border-radius:50%;background:${v.color}"></span>
      <span class="vinfo-name">${esc(v.name)}</span>
      ${v.plate ? `<span class="plate-tag"><span>${esc(v.plate)}</span></span>` : ''}
      ${[v.brand, v.model, v.year].filter(Boolean).length ? `<span class="muted">${esc([v.brand, v.model, v.year].filter(Boolean).join(' '))}</span>` : ''}
      <span class="spacer"></span>
      <span class="vinfo-km">${icon('i-gauge')}<b>${fmtNum(v.km)}</b> km${rate ? ' · ' + t('günde ~{n} km', { n: fmtNum(rate) }) : ''}</span>
      <button class="btn sm" data-act="km" data-id="${v.id}">${icon('i-gauge')}${t('Km güncelle')}</button>
      <button class="btn sm ghost icon" data-act="edit-vehicle" data-id="${v.id}" title="${t('Aracı düzenle')}">${icon('i-edit')}</button>
    </div>`;
  }

  function toolbarHTML(list) {
    const mod = S.view.mod, f = S.view.filter;
    const soon = list.filter(x => x.ev.status === 'warn' || x.ev.status === 'danger').length;
    const loops = list.filter(x => x.ev.loop).length;
    return `<div class="toolbar">
      <div class="search">${icon('i-search')}<input type="search" id="q" placeholder="${t('Ara: isim, plaka, yer, not…')}" value="${esc(S.view.q)}"></div>
      ${mod !== 'cats' ? '' : `<div class="seg">
        <button class="${f === 'all' ? 'active' : ''}" data-act="filter" data-v="all">${t('Tümü')} (${list.length})</button>
        <button class="${f === 'soon' ? 'active' : ''}" data-act="filter" data-v="soon">${t('Yaklaşan')} (${soon})</button>
        <button class="${f === 'loop' ? 'active' : ''}" data-act="filter" data-v="loop">${t('Tekrarlanan')} (${loops})</button>
      </div>`}
    </div>`;
  }

  function renderGrid() {
    const wrap = $('#grid-wrap'); if (!wrap) return;
    const q = S.view.q.trim().toLocaleLowerCase('tr');
    const base = scopedList();
    if (S.view.mod === 'active' && !q && base.length) { wrap.innerHTML = overviewHTML(base); return; }
    let list = base;
    if (S.view.mod !== 'past') {
      if (S.view.filter === 'soon') list = list.filter(x => x.ev.status === 'warn' || x.ev.status === 'danger');
      if (S.view.filter === 'loop') list = list.filter(x => x.ev.loop);
    }
    if (q) list = list.filter(({ it }) => {
      const v = vehicleById(it.vehicleId);
      return [it.title, typeOf(it).name, catById(catOf(it))?.name, it.detail, it.notes, it.dot, it.place, v?.name, v?.plate].join(' ').toLocaleLowerCase('tr').includes(q);
    });
    if (S.view.mod === 'past') list.sort((a, b) => b.ev.days - a.ev.days);
    else list.sort((a, b) => sortKey(a.ev) - sortKey(b.ev));
    if (!list.length) {
      const none = !base.length;
      const msg = S.view.mod === 'past'
        ? (none ? [t('Geçmiş boş'), t('Tarihi geçen tek seferlik hatırlatıcılar burada birikir.')] : [t('Aramaya uyan kayıt yok'), t('Aramayı değiştirmeyi dene.')])
        : none ? (S.view.mod === 'cats' ? [t('Bu kategoride aktif hatırlatıcı yok'), t('Yeni bir hatırlatıcı ekleyip bu kategoriyi seçebilirsin.')] : [t('Aktif hatırlatıcı yok'), t('Yeni bir hatırlatıcı ekleyerek başla.')])
          : [t('Bu filtrede kayıt yok'), t('Filtreyi veya aramayı değiştirmeyi dene.')];
      wrap.innerHTML = `<div class="empty" style="padding:44px 20px"><h2 style="font-size:18px">${msg[0]}</h2><p>${msg[1]}</p>
        ${none && S.view.mod !== 'past' ? `<button class="btn primary" data-act="new" ${S.view.mod === 'cats' ? `data-cat="${esc(S.view.cat)}"` : ''}>${icon('i-plus')}${t('Yeni hatırlatıcı')}</button>` : ''}</div>`;
      return;
    }
    // Kartların giriş animasyonu yalnızca görünüm değiştiğinde (sekme, kategori, filtre) oynar; arka plan güncellemelerinde ekran kıpırdamaz
    const anim = gridAnim();
    wrap.innerHTML = `<div class="grid${anim ? '' : ' no-anim'}">${list.map((x, i) => cardHTML(x, i)).join('')}</div>`;
  }
  function gridAnim(extra = '') {
    const viewKey = [S.view.mod, S.view.cat, S.view.vehicle, S.view.filter, !!S.view.q.trim(), extra].join('|');
    const anim = viewKey !== S.lastGridKey; S.lastGridKey = viewKey;
    return anim;
  }

  /* ---- Aktif sekmesi: genel bakış ----
   * Her hatırlatıcıyı alt alta dizmek yerine: önce yaklaşanlar (tam kart), ardından kategori başına katlanmış tek satır.
   * Satıra dokununca o kategorinin hatırlatıcıları kısa satırlar halinde açılır; kısa satıra dokununca tam kart açılır. */
  const shortDays = ev => ev.kmOver ? t('km doldu') : ev.days == null ? '—' : ev.days === 0 ? t('bugün') : ev.days === 1 ? t('yarın') : t('{n} gün', { n: fmtNum(ev.days) });
  function overviewHTML(list) {
    const sorted = [...list].sort((a, b) => sortKey(a.ev) - sortKey(b.ev));
    const heroId = sorted.find(x => x.ev.due)?.it.id;
    const soon = sorted.filter(x => (x.ev.status === 'warn' || x.ev.status === 'danger') && x.it.id !== heroId);
    const groups = allCats().map(c => ({ c, items: sorted.filter(x => catOf(x.it) === c.id) })).filter(g => g.items.length);
    const anim = gridAnim();
    let html = '';
    if (soon.length) html += `<div class="ov-title">${t('Yaklaşanlar')} <span class="muted">${soon.length}</span></div>
      <div class="grid${anim ? '' : ' no-anim'}">${soon.map((x, i) => cardHTML(x, i)).join('')}</div>`;
    html += `<div class="ov-title">${t('Tüm hatırlatıcılar')} <span class="muted">${list.length}</span></div><div class="groups">`;
    html += groups.map(({ c, items }) => {
      const open = !!S.open.cats[c.id], first = items[0];
      const d = items.filter(x => x.ev.status === 'danger').length;
      const head = `<button class="grp-head" data-act="grp" data-id="${esc(c.id)}" aria-expanded="${open}">
          <span class="cat-icon">${icon(c.icon)}</span>
          <span class="grp-txt"><b>${esc(c.name)}</b><small>${t('{n} hatırlatıcı · en yakın: {x}', { n: items.length, x: esc(first.it.title || typeOf(first.it).name) })}</small></span>
          ${d ? `<span class="badge">${d}</span>` : ''}
          <span class="days-pill st-${first.ev.status}">${shortDays(first.ev)}</span>
          <svg class="i chev"><use href="#i-chev"/></svg></button>`;
      const body = !open ? '' : `<div class="grp-body">${items.map(x => {
        const { it, ev } = x, ty = typeOf(it), v = vehicleById(it.vehicleId), o = !!S.open.items[it.id];
        const sub = [v ? vLabel(v) : '', ev.due ? fmtShort(ev.due) : t('tarih yok'), isLoop(it) ? loopText(it) : ''].filter(Boolean).map(esc).join(' · ');
        return `<div class="row-item${o ? ' open' : ''}"><button class="row-main" data-act="row" data-id="${it.id}" aria-expanded="${o}">
            <span class="row-ic" style="--cc:${ty.color}">${icon(ty.icon)}</span>
            <span class="grp-txt"><b>${esc(it.title || ty.name)}</b><small>${sub}</small></span>
            <span class="days-pill st-${ev.status}">${shortDays(ev)}</span>
            <svg class="i chev"><use href="#i-chev"/></svg></button>
          ${o ? `<div class="row-card no-anim">${cardHTML(x, 0)}</div>` : ''}</div>`;
      }).join('')}</div>`;
      return `<div class="grp${open ? ' open' : ''}" style="--cc:${esc(c.color)}">${head}${body}</div>`;
    }).join('');
    return html + '</div>';
  }

  const RING_C = 238.76;
  const ringHTML = (ev, n, unit) => `<div class="ring"><svg viewBox="0 0 92 92"><circle class="track" cx="46" cy="46" r="38"/><circle class="bar" cx="46" cy="46" r="38" stroke-dasharray="${RING_C}" stroke-dashoffset="${(RING_C * (1 - ev.pct)).toFixed(2)}"/></svg>
          <div class="ring-center"><div><div class="ring-num">${n}</div><div class="ring-unit">${unit}</div></div></div></div>`;
  const ledHTML = (it, ev) => `<button class="loop-led ${ev.loop ? 'on' : ''}" data-act="loop" data-id="${it.id}" title="${ev.loop ? t('Otomatik tekrar açık: tarih geçince sayaç kendiliğinden baştan başlar. Kapatmak için tıkla.') : t('Otomatik tekrar kapalı: tek seferlik. Açmak için tıkla.')}" aria-pressed="${ev.loop}">${t('Tekrar')}</button>`;
  function cardHTML({ it, ev }, idx) {
    const ty = typeOf(it), cat = catById(catOf(it)), v = vehicleById(it.vehicleId);
    let n, unit;
    if (ev.kmOver) { n = '!'; unit = t('km doldu'); }
    else if (ev.days == null) { n = '—'; unit = t('tarih yok'); }
    else if (ev.past) { n = fmtNum(-ev.days); unit = t('gün önce'); }
    else if (ev.days === 0) { n = ty.emoji || '0'; unit = t('bugün'); }
    else if (ev.days === 1) { n = '1'; unit = t('yarın'); }
    else { n = fmtNum(ev.days); unit = t('gün kaldı'); }
    const cy = ty.cycle ? cycleInfo(it) : null;
    const rows = cy ? [[t('Sonraki adet'), ev.due ? fmtShort(ev.due) : '—'], [t('Döngü'), cy.future ? t('{n} gün', { n: cy.len }) : t('{n} gün', { n: cy.len }) + ' · ' + t('{n}. gün', { n: cy.day })]]
      : [[t('Tarih'), ev.due ? fmtShort(ev.due) + (it.time ? ' · ' + esc(it.time) : '') + (ev.byKm ? ` <span class="muted" title="${t('Kilometreye göre tahmin')}">(km)</span>` : '') : '—'], [t('Tekrar'), esc(loopText(it))]];
    if (cy && cy.inPeriod) rows.push([t('Durum'), `${cy.logged ? t('Adet döneminde') : t('Tahmini adet dönemi')} · ${t('{n}. gün', { n: cy.day })}`]);
    if (cy && cy.fert) rows.push([t('Yumurtlama'), '~' + fmtShort(cy.ov)], [t('Doğurgan'), `${fmtShort(cy.fs).slice(0, 5)} – ${fmtShort(cy.fe).slice(0, 5)}`]);
    const nt = nthText(it, ev); if (nt) rows.push([ty.nth === 'yaş' ? t('Yaş') : t('Yıl'), esc(nt)]);
    if (it.place) rows.push([t('Yer'), esc(it.place)]);
    if (+it.cost > 0) rows.push([t('Tutar'), fmtMoney(it.cost)]);
    if (it.dot) rows.push(['DOT', esc(it.dot)]);
    let kmHTML = '';
    if (ev.km) kmHTML = `<div><div class="info-row" style="margin-bottom:5px"><span class="k">${fmtNum(Math.max(0, ev.km.used))} / ${fmtNum(it.periodKm)} km</span><span class="v">${ev.km.rem > 0 ? t('{n} km kaldı', { n: fmtNum(ev.km.rem) }) : t('{n} km aşıldı', { n: fmtNum(-ev.km.rem) })}</span></div><div class="km-bar"><i style="width:${(ev.km.pct * 100).toFixed(1)}%"></i></div></div>`;
    const sub = it.title && it.title !== ty.name && (ty.short || ty.name) !== cat.name ? (ty.short || ty.name) : '';
    const note = it.detail || it.notes;
    const main = cy ? `<button class="btn sm" data-act="cycle-start" data-id="${it.id}" title="${t('Adetin başladığı günü kaydet')}">${icon('i-check')}${t('Başladı')}</button>
         <button class="btn sm ghost icon" data-act="edit" data-id="${it.id}" title="${t('Düzenle')}">${icon('i-edit')}</button>`
      : ev.past
      ? (ty.car ? `<button class="btn sm" data-act="renew" data-id="${it.id}" title="${t('Yeni döneme geçir')}">${icon('i-refresh')}${t('Yenile')}</button>` : `<button class="btn sm" data-act="edit" data-id="${it.id}" title="${t('Yeni bir tarih ver')}">${icon('i-cal')}${t('Yeniden planla')}</button>`)
      : `${ty.car ? `<button class="btn sm ghost" data-act="renew" data-id="${it.id}" title="${t('Yeni döneme geçir (tutarı ve dönemi kaydet)')}">${icon('i-refresh')}${t('Yenile')}</button>` : ''}<button class="btn sm ghost icon" data-act="cal" data-id="${it.id}" title="${t("Google Takvim'e ekle")}" ${ev.due ? '' : 'disabled'}>${icon('i-cal')}</button>
         <button class="btn sm ghost icon" data-act="edit" data-id="${it.id}" title="${t('Düzenle')}">${icon('i-edit')}</button>`;
    return `<article class="card st-${ev.status}" style="animation-delay:${Math.min(idx, 12) * 30}ms">
      <div class="card-head">
        <div class="cat-icon" style="--cc:${ty.color}">${icon(ty.icon)}</div>
        <div style="min-width:0;flex:1">
          <div class="card-title">${esc(it.title || ty.name)}</div>
          <div class="card-meta">${v ? `<span class="mini-plate">${esc(vLabel(v))}</span>` : ''}<span class="mini-tag" style="--cc:${esc(cat.color)}">${esc(cat.name)}</span>${sub ? `<span>${esc(sub)}</span>` : ''}${note ? `<span class="note">${esc(note)}</span>` : ''}</div>
        </div>
        <span class="status-pill">${cy && cy.inPeriod ? (cy.logged ? t('Adet döneminde') : t('Tahmini adet')) : cy && cy.inFertile ? t('Doğurgan dönem') : statusText(ev)}</span>
      </div>
      <div class="card-body">${ringHTML(ev, n, unit)}
        <div class="card-info">${rows.map(([k, val]) => `<div class="info-row"><span class="k">${k}</span><span class="v">${val}</span></div>`).join('')}${kmHTML}</div>
      </div>
      <div class="card-actions">
        ${cy ? '' : ledHTML(it, ev)}
        <span class="grow"></span>
        ${main}
        <button class="btn sm ghost icon" data-act="menu" data-id="${it.id}" title="${t('Diğer')}">${icon('i-dots')}</button>
      </div>
    </article>`;
  }

  /* Canlı sayaç */
  function tick() {
    const el = $('.countdown[data-target]');
    if (el) {
      let ms = Math.max(0, +el.dataset.target - Date.now());
      const d = Math.floor(ms / 86400000); ms -= d * 86400000;
      const h = Math.floor(ms / 3600000); ms -= h * 3600000;
      const m = Math.floor(ms / 60000); ms -= m * 60000;
      const s = Math.floor(ms / 1000);
      const set = (k, v) => { const n = el.querySelector(`[data-cd="${k}"]`); if (n && n.textContent !== v) n.textContent = v; };
      set('d', fmtNum(d)); set('h', pad(h)); set('m', pad(m)); set('s', pad(s));
    }
    const nowDay = toISO(today());
    if (nowDay !== S.lastDay) { S.lastDay = nowDay; render(); checkReminders(true); }
  }

  /* ================= Modal altyapısı ================= */
  function openModal({ title, body, foot = '', wide = false, onMount }) {
    closeModal();
    const root = $('#modal-root');
    root.innerHTML = `<div class="overlay"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${title}</h3><button class="btn ghost icon" data-close title="${t('Kapat')}">${icon('i-x')}</button></div>
      <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div></div>`;
    const ov = root.firstElementChild;
    ov.addEventListener('mousedown', e => { if (e.target === ov) closeModal(); });
    $$('[data-close]', ov).forEach(b => b.addEventListener('click', closeModal));
    onMount && onMount(ov);
    return ov;
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }

  /** Üstte açılan küçük pencere (ana pencerenin üzerinde de açılabilir). Escape / dışarı tıklama [data-r="0"] sayılır. */
  function subModal(title, body, foot, width = 430) {
    const ov = document.createElement('div');
    ov.className = 'overlay confirm'; ov.style.zIndex = 70;
    ov.innerHTML = `<div class="modal" style="width:min(${width}px,100%)"><div class="modal-head"><h3>${esc(title)}</h3></div>
      <div class="modal-body">${body}</div><div class="modal-foot">${foot}</div></div>`;
    document.body.appendChild(ov);
    return ov;
  }
  function confirmBox(msg, { ok = t('Tamam'), danger = false, title = t('Emin misin?') } = {}) {
    return new Promise(res => {
      const ov = subModal(title, `<p style="margin:0;color:var(--muted);line-height:1.55">${msg}</p>`,
        `<button class="btn" data-r="0">${t('Vazgeç')}</button><button class="btn ${danger ? 'danger solid' : 'primary'}" data-r="1">${esc(ok)}</button>`);
      ov.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === ov) { ov.remove(); res(b ? b.dataset.r === '1' : false); } });
      $('[data-r="1"]', ov).focus();
    });
  }
  /** Çok seçenekli onay kutusu. buttons: [{ v, label, primary }] → seçilen v (dışarı tıklanırsa 'cancel'). */
  function chooseBox(msg, buttons, { title = t('Seçim yap') } = {}) {
    return new Promise(res => {
      const ov = subModal(title, `<p style="margin:0;color:var(--muted);line-height:1.55">${msg}</p>`,
        buttons.map((b, i) => `<button class="btn ${b.primary ? 'primary' : ''}" data-r="${i}">${esc(b.label)}</button>`).join(''), 480);
      $('.modal-foot', ov).style.flexWrap = 'wrap';
      ov.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === ov) { ov.remove(); res(b ? buttons[+b.dataset.r].v : 'cancel'); } });
      ($('.btn.primary', ov) || $('[data-r]', ov)).focus();
    });
  }

  function toast(msg, { action, onAction, warn } = {}) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `${icon(warn ? 'i-bell' : 'i-check')}<span style="flex:1">${esc(msg)}</span>${action ? `<button class="btn sm">${esc(action)}</button>` : ''}`;
    $('#toasts').appendChild(el);
    const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
    if (action) el.querySelector('button').onclick = () => { kill(); onAction && onAction(); };
    setTimeout(kill, action ? 8000 : 4000);
  }

  let menuEl = null;
  function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; document.removeEventListener('mousedown', menuOutside); } }
  function menuOutside(e) { if (menuEl && !menuEl.contains(e.target)) closeMenu(); }
  function openMenu(anchor, items) {
    closeMenu();
    const m = document.createElement('div'); m.className = 'menu';
    m.innerHTML = items.map((x, i) => x === '-' ? '<hr>' : `<button data-i="${i}" class="${x.danger ? 'danger' : ''}">${icon(x.icon)}${esc(x.label)}</button>`).join('');
    document.body.appendChild(m); menuEl = m;
    const r = anchor.getBoundingClientRect();
    let top = r.bottom + 6; if (top + m.offsetHeight > innerHeight - 8) top = r.top - m.offsetHeight - 6;
    m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px';
    m.style.top = top + 'px';
    m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; closeMenu(); items[+b.dataset.i].run(); });
    setTimeout(() => document.addEventListener('mousedown', menuOutside), 0);
  }

  /* ================= Otomatik tekrar ================= */
  /** Otomatik tekrarı açar / kapatır. Kapatırken tarih sıradaki tekrara sabitlenir (doğum yılı gibi ilk tarih saklanır); açınca geri gelir. */
  function setLoop(it, on) {
    const ty = typeOf(it);
    if (on) {
      if (!it.rep || !(+it.rep.n > 0)) it.rep = { ...(ty.rep || Y(1)) };
      if (it.anchor) { it.date = it.anchor; delete it.anchor; }
      it.auto = true;
    } else {
      const ev = evalItem(it);
      if (isLoop(it) && ev.due && !ev.byKm && toISO(ev.due) !== it.date) {
        if (!it.rule && !it.anchor) it.anchor = it.date;
        it.date = toISO(ev.due);
      }
      it.auto = false;
    }
  }
  function toggleLoop(id) {
    const it = itemById(id); if (!it) return;
    const before = clone(it);
    const on = !isLoop(it);
    setLoop(it, on);
    save(); render();
    const restore = () => { const i = S.data.items.findIndex(x => x.id === id); if (i >= 0) { S.data.items[i] = before; save(); render(); } };
    const ev = evalItem(it);
    toast(on ? t('Tekrar açık: {x} — tarih geçince sayaç baştan başlar', { x: loopText(it).toLocaleLowerCase(LOC()) }) : ev.past ? t('Tekrar kapandı; tarihi geçtiği için Geçmiş’e taşındı') : t('Tekrar kapandı: tek seferlik, tarih geçince Geçmiş’e taşınır'), { action: t('Geri al'), onAction: restore });
  }

  /* ================= Hatırlatıcı formu (tüm türler için tek pencere) ================= */
  function openForm(item, opts = {}) {
    const isNew = !item, fresh = isNew || !!opts.asNew;   // asNew: paylaşımdan gelen, henüz eklenmemiş kayıt
    const ctx = opts.category || (S.view.mod === 'cats' ? S.view.cat : '');
    const type0 = opts.type || (GROUPS[ctx] ? firstTypeOf(ctx) : 'g_diger');
    const it = item ? clone(item) : newItem(type0);
    if (!TYPES[it.cat]) it.cat = 'g_diger';
    if (!it.rep || !UNIT[it.rep.u]) it.rep = { ...(TYPES[it.cat].rep || Y(1)) };
    let category = catOf(it);
    if (isNew && ctx && catById(ctx) && !GROUPS[ctx]) category = ctx;
    let catTouched = category !== TYPES[it.cat].group;
    let group = TYPES[it.cat].group;
    const v0 = vehicleById(it.vehicleId);
    // Bir kategoriden açıldıysa ya da düzenleniyorsa yalnızca o kategorinin türleri görünür; diğerleri “Türü değiştir” ile açılır
    let locked = !isNew || !!GROUPS[ctx];
    const body = `
      <div class="type-pick">
        <div class="type-head"><div class="lbl-sm" id="f-pick-lbl">${t('Ne hatırlatılsın?')}</div><button type="button" class="link-btn hidden" id="f-change">${icon('i-edit')}${t('Türü değiştir')}</button></div>
        <div class="type-groups" id="f-groups">${Object.entries(GROUPS).map(([g, c]) => `<button type="button" class="chip sm" data-g="${g}" style="--c:${c.color}">${icon(c.icon)}${esc(c.name)}</button>`).join('')}</div>
        <div class="cat-grid" id="f-types"></div>
      </div>
      <div class="presets hidden" id="f-presets">${PRESETS.map((p, i) => `<button type="button" class="chip sm" data-p="${i}">${esc(p.t)}</button>`).join('')}</div>
      <div class="hint muted form-hint" id="f-hint"></div>
      <form class="form" id="f-form" autocomplete="off">
        <div class="field"><label id="l-title">${t('Başlık')}</label><input type="text" id="f-title" value="${esc(it.title)}" enterkeyhint="next"></div>
        <div class="field car-only"><label>${t('Araç')}</label><select id="f-vehicle"></select></div>
        <div class="field car-only"><label id="l-start">${t('Başlangıç tarihi')}</label><input type="date" id="f-start" value="${esc(it.start)}"></div>
        <div class="field"><label id="l-date">${t('Tarih')}</label><input type="date" id="f-date" value="${esc(it.date)}"><span class="hint" id="h-date"></span></div>
        <div class="field time-only"><label>${t('Saat')} <span class="muted">${t('(isteğe bağlı)')}</span></label><input type="time" id="f-time" value="${esc(it.time)}"></div>
        <div class="field full repeat-box">
          <div class="rep-head">
            <label class="switch" title="${t('Otomatik tekrar')}"><input type="checkbox" id="f-auto" ${isLoop(it) ? 'checked' : ''}><i></i></label>
            <div class="grow"><b>${t('Otomatik tekrar')}</b><div class="hint" id="h-auto"></div></div>
          </div>
          <div class="rep-body" id="rep-body">
            <div class="rep-chips" id="rep-chips">${REP_PRESETS.map(([n, u]) => `<button type="button" class="chip sm" data-rp="${n}${u}">${repText({ n, u })}</button>`).join('')}</div>
            <div class="rep-custom"><span class="muted">${t('Özel aralık:')}</span><input type="number" min="1" max="999" inputmode="numeric" id="f-rn" value="${esc(it.rep.n)}">
              <select id="f-ru">${Object.entries(UNIT).map(([u, x]) => `<option value="${u}" ${u === it.rep.u ? 'selected' : ''}>${unitOpt(u)}</option>`).join('')}</select></div>
          </div>
        </div>
        <div class="field cycle-only"><label>${t('Ortalama döngü süresi')}</label><div class="input-suffix"><input type="number" min="${CYC_MIN}" max="${CYC_MAX}" inputmode="numeric" id="f-clen" value="${esc(it.rep.u === 'd' ? it.rep.n : 28)}"><span>${t('gün')}</span></div><span class="hint">${t('Bir adetin başlangıcından sonrakinin başlangıcına kadar (çoğunlukla 21–35 gün).')}</span></div>
        <div class="field cycle-only"><label>${t('Adet süresi')}</label><div class="input-suffix"><input type="number" min="1" max="15" inputmode="numeric" id="f-cdur" value="${esc(it.cycle?.dur ?? 5)}"><span>${t('gün')}</span></div><span class="hint">${t('Kanamanın genelde kaç gün sürdüğü.')}</span></div>
        <div class="field full cycle-only repeat-box"><div class="rep-head">
            <label class="switch"><input type="checkbox" id="f-cfert" ${it.cycle?.fert === false ? '' : 'checked'}><i></i></label>
            <div class="grow"><b>${t('Yumurtlama ve doğurgan dönemi göster')}</b><div class="hint">${t('Yumurtlama sonraki adetten ~14 gün önce tahmin edilir; doğurgan dönem onun 5 gün öncesinden 1 gün sonrasına kadardır.')}</div></div></div></div>
        <div class="field full cycle-only repeat-box"><div class="rep-head">
            <label class="switch"><input type="checkbox" id="f-cavg" ${it.cycle?.avg === false ? '' : 'checked'}><i></i></label>
            <div class="grow"><b>${t('Döngü süresini kayıtlarımdan öğren')}</b><div class="hint" id="h-cavg"></div></div></div></div>
        <div class="field"><label id="l-lead">${t('Kaç gün önce uyarılsın?')}</label><div class="input-suffix"><input type="number" min="0" inputmode="numeric" id="f-lead" value="${esc(it.leadDays)}"><span>${t('gün')}</span></div></div>
        <div class="field cost-only"><label>${t('Tutar')}</label><div class="input-suffix"><input type="number" min="0" step="any" id="f-cost" value="${esc(it.cost)}" placeholder="0"><span>₺</span></div></div>
        <div class="field km-only"><label>${t('Bakım aralığı')}</label><div class="input-suffix"><input type="number" min="0" step="500" id="f-pkm" value="${esc(it.periodKm)}" placeholder="15000"><span>km</span></div></div>
        <div class="field km-only"><label>${t('Yapıldığı kilometre')}</label><div class="input-suffix"><input type="number" min="0" id="f-skm" value="${esc(it.startKm)}" placeholder="${esc(v0?.km ?? '')}"><span>km</span></div></div>
        <div class="field tire-only"><label>${t('DOT (hafta + yıl)')}</label><input type="text" id="f-dot" maxlength="4" value="${esc(it.dot)}" placeholder="${t('ör. 2423')}"><span class="hint" id="h-dot"></span></div>
        <div class="field tire-only"><label>&nbsp;</label><button type="button" class="btn" id="f-dotcalc">${t('DOT + 6 yıl → son tarih')}</button></div>
        <div class="field det-only"><label><span id="l-detail">${t('Açıklama / firma')}</span> <span class="muted">${t('(isteğe bağlı)')}</span></label><input type="text" id="f-detail" value="${esc(it.detail)}"></div>
        <div class="field full place-only"><label><span id="l-place">${t('Yer / adres')}</span> <span class="muted">${t('(isteğe bağlı)')}</span></label><input type="text" id="f-place" value="${esc(it.place)}"></div>
        <div class="field"><label>${t('Kategori')}</label><select id="f-cat"></select></div>
        <div class="field full"><label>${t('Not')} <span class="muted">${t('(isteğe bağlı)')}</span></label><textarea id="f-notes" rows="2">${esc(it.notes)}</textarea></div>
      </form>`;
    const foot = `${fresh ? '' : `<button class="btn danger left" id="f-del">${icon('i-trash')}${t('Sil')}</button>`}
      <button class="btn hide-m" data-close>${t('Vazgeç')}</button>
      <button class="btn" id="f-save-cal">${icon('i-cal')}${t('Kaydet + Takvim')}</button>
      <button class="btn primary" id="f-save">${icon('i-check')}${t('Kaydet')}</button>`;
    openModal({
      title: fresh ? t('Yeni hatırlatıcı') : t('Hatırlatıcıyı düzenle'), body, foot, wide: true,
      onMount(ov) {
        const g = id => $('#' + id, ov);
        const fillCats = () => {
          g('f-cat').innerHTML = allCats().map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('') + `<option value="__new">＋ ${t('Yeni kategori…')}</option>`;
          g('f-cat').value = category;
        };
        const fillVehicles = sel => {
          const vs = S.data.vehicles;
          g('f-vehicle').innerHTML = (vs.length ? '' : `<option value="">— ${t('Önce bir araç ekle')} —</option>`) + vs.map(v => `<option value="${v.id}">${esc(v.name)}${v.plate ? ' — ' + esc(v.plate) : ''}</option>`).join('') + `<option value="__new">＋ ${t('Yeni araç…')}</option>`;
          g('f-vehicle').value = vehicleById(sel) ? sel : (vs[0]?.id || '');
        };
        const drawTypes = () => {
          const types = typesOf(group);
          g('f-types').innerHTML = types.map(([k, t]) => `<button type="button" class="cat-opt ${k === it.cat ? 'active' : ''}" data-type="${k}" style="--cc:${t.color}">${icon(t.icon)}<span>${esc(t.name)}</span></button>`).join('');
          $$('#f-groups [data-g]', ov).forEach(b => b.classList.toggle('active', b.dataset.g === group));
          // Tek türlü kategoride (Diğer) tür ızgarası gereksiz
          const single = types.length < 2 && TYPES[it.cat].group === group;
          g('f-types').classList.toggle('hidden', single);
          g('f-groups').classList.toggle('hidden', locked);
          g('f-change').classList.toggle('hidden', !locked);
          const ty = TYPES[it.cat];
          g('f-pick-lbl').innerHTML = locked && single ? `<span class="cur-type" style="--cc:${ty.color}">${icon(ty.icon)}${esc(ty.name)}</span>` : locked ? esc(GROUPS[group].name) : t('Ne hatırlatılsın?');
        };
        const readRep = () => ({ n: clamp(Math.round(+g('f-rn').value || 1), 1, 999), u: UNIT[g('f-ru').value] ? g('f-ru').value : 'y' });
        const kmShown = () => !$('.km-only', ov).classList.contains('hidden');
        const readCycle = () => clamp(Math.round(+g('f-clen').value || 28), CYC_MIN, CYC_MAX);
        const probe = () => TYPES[it.cat].cycle ? { ...it, date: g('f-date').value, auto: true, rule: '', rep: { n: readCycle(), u: 'd' }, vehicleId: '', periodKm: '', startKm: '' } : ({
          ...it, date: g('f-date').value, auto: TYPES[it.cat].fixedRep || g('f-auto').checked, rep: TYPES[it.cat].mtv ? M(6) : TYPES[it.cat].fixedRep ? Y(1) : readRep(),
          vehicleId: TYPES[it.cat].car ? g('f-vehicle').value : '', start: g('f-start').value,
          periodKm: kmShown() ? num(g('f-pkm').value) ?? '' : '', startKm: kmShown() ? num(g('f-skm').value) ?? '' : '',
        });
        const hints = () => {
          const ty = TYPES[it.cat], p = probe(), on = g('f-auto').checked;
          $$('#rep-chips [data-rp]', ov).forEach(b => b.classList.toggle('active', !it.rule && b.dataset.rp === p.rep.n + p.rep.u));
          g('rep-body').classList.toggle('hidden', !on || !!ty.mtv);
          g('h-auto').textContent = !on ? t('Kapalı — tek seferlik. Tarih geçince hatırlatıcı Geçmiş’e taşınır.')
            : ty.mtv ? t('Açık — Ocak ve Temmuz taksitleri sırayla kendiliğinden gelir.')
              : t('Açık — {x}. Tarih geçince sayaç kendiliğinden baştan başlar.', { x: it.rule ? t('her yıl, {r}', { r: ruleText(it.rule) }) : repText(p.rep).toLocaleLowerCase(LOC()) });
          const ev = evalItem(p), nt = nthText(p, ev);
          if (ty.cycle) {
            const n = (it.history || []).length, avg = cycleAvg(p);
            g('h-cavg').textContent = n ? t('{n} adet kaydı var', { n: n + 1 }) + (avg ? t('; ortalama {a} gün', { a: avg }) : '') + t('. Açıksa “Başladı” dedikçe döngü süresi güncellenir.') : t('Açıksa en az 3 adet kaydından sonra döngü süresi, kaydettiğin adetlerin ortalamasına göre kendiliğinden güncellenir.');
            const cy = cycleInfo(p);
            g('h-date').textContent = !cy ? '' : t('Sonraki adet: {d}', { d: fmtDate(ev.due) }) + ' · ' + dayText(ev);
            return;
          }
          g('h-date').textContent = !ev.due ? '' : ev.past ? t('Bu tarih geçmiş; kaydedersen Geçmiş’te görünür.')
            : [isLoop(p) && toISO(ev.due) !== p.date ? t('Sıradaki: {d}', { d: fmtDate(ev.due) }) : '', dayText(ev), nt].filter(Boolean).join(' · ');
        };
        const recompute = () => { if (!TYPES[it.cat].car) return; const d = computeNext(it.cat, g('f-start').value, readRep()); if (d) g('f-date').value = d; };
        const dotHint = () => {
          const s = g('f-dot').value.trim();
          if (/^\d{4}$/.test(s)) {
            const w = +s.slice(0, 2), y = 2000 + +s.slice(2);
            const age = (today() - new Date(y, 0, 1 + (w - 1) * 7)) / (365.25 * 86400000);
            g('h-dot').textContent = t('{y} yılı, {w}. hafta üretimi · yaklaşık {a} yaşında', { y, w, a: age.toLocaleString(LOC(), { maximumFractionDigits: 1, minimumFractionDigits: 1 }) });
          } else g('h-dot').textContent = '';
        };
        let prevCat = it.cat;
        const applyType = initial => {
          const ty = TYPES[it.cat], prev = TYPES[prevCat] || ty;
          if (!initial && prevCat !== it.cat) {
            // Tür değişince türe özel alanlar boşaltılır (km, tutar, saat, yer, firma…); başlık, not ve araç kalır
            ['f-pkm', 'f-skm', 'f-cost', 'f-detail', 'f-time', 'f-place', 'f-dot', 'f-start', 'f-lead'].forEach(id => { g(id).value = ''; });
            // Tarih: araç türlerinde hesaplanır; kategori değişince ya da önceki tarih hesaplanmışsa yeni türün varsayılanına döner
            if (isNew && (ty.group !== prev.group || prev.car || prev.cycle || ty.blankDate !== prev.blankDate)) g('f-date').value = '';
          }
          prevCat = it.cat;
          group = ty.group; drawTypes();
          g('f-hint').textContent = ty.hint || ''; g('f-hint').style.display = ty.hint ? '' : 'none';
          g('l-title').textContent = ty.who || t('Başlık'); g('f-title').placeholder = ty.ph || ty.name;
          g('f-lead').placeholder = ty.lead;
          g('l-place').textContent = ty.placeLbl || t('Yer / adres'); g('f-place').placeholder = ty.placePh || '';
          g('f-notes').placeholder = ty.notePh || (ty.car ? t('ör. Fiyat teklifleri, servis notları…') : t('ör. Ayrıntılar, yapılacaklar…'));
          g('f-detail').placeholder = ty.det ? ty.det[1] : '';
          const show = (sel, on) => $$(sel, ov).forEach(e => e.classList.toggle('hidden', !on));
          show('.car-only', ty.car);
          show('.det-only', ty.car || !!ty.det || !!g('f-detail').value.trim());
          show('.time-only', !ty.cycle && (ty.time || !!g('f-time').value));
          show('.place-only', !ty.cycle && (ty.place || !!g('f-place').value));
          show('.cost-only', ty.car || ty.cost || +g('f-cost').value > 0);
          show('.km-only', ty.usesKm || +g('f-pkm').value > 0);
          show('.tire-only', ty.tire);
          show('.cycle-only', ty.cycle);
          show('.repeat-box:not(.cycle-only)', !ty.cycle && !ty.fixedRep);
          g('l-lead').textContent = ty.cycle ? t('Adetten kaç gün önce uyarılsın?') : t('Kaç gün önce uyarılsın?');
          g('f-presets').classList.toggle('hidden', !ty.presets);
          g('l-start').textContent = ty.usesKm ? t('Bakımın yapıldığı tarih') : ty.tire ? t('Takılma / alım tarihi') : ty.mtv ? t('Dönem başlangıcı') : t('Başlangıç tarihi');
          g('l-date').textContent = ty.dateLbl || (ty.usesKm ? t('Sonraki bakım tarihi') : ty.tire ? t('Değişim / son kullanım tarihi') : ty.mtv ? t('Taksit son ödeme günü') : ty.car ? t('Bitiş / son tarih') : t('Tarih'));
          g('l-detail').textContent = ty.det ? ty.det[0] : (it.cat === 'trafik' || it.cat === 'kasko') ? t('Sigorta şirketi / poliçe no') : ty.tire ? t('Marka / ebat') : ty.usesKm ? t('Servis / yapılan işlemler') : ty.car ? t('Açıklama / firma') : t('Açıklama');
          if (!catTouched) { category = ty.group; g('f-cat').value = category; }
          if (!initial) {
            it.rule = ''; delete it.anchor;
            $$('#f-presets [data-p]', ov).forEach(x => x.classList.remove('active'));
            g('f-auto').checked = !!ty.auto;
            const r = ty.rep || Y(1); g('f-rn').value = r.n; g('f-ru').value = r.u;
            if (ty.usesKm) {
              if (!g('f-pkm').value) g('f-pkm').value = ty.km;
              const v = vehicleById(g('f-vehicle').value); if (!g('f-skm').value && v) g('f-skm').value = v.km || 0;
            }
            if (ty.car) { if (!g('f-start').value) g('f-start').value = toISO(today()); recompute(); }
            else if (!g('f-date').value && !ty.blankDate) g('f-date').value = toISO(today());
          }
          dotHint(); hints();
        };
        fillCats(); fillVehicles(it.vehicleId || defaultVehicle());
        applyType(true);

        // Kategori değişince o kategorinin ilk türü seçilir: önceki türün alanları (ör. döngü soruları) ekranda kalmaz
        g('f-groups').addEventListener('click', e => {
          const b = e.target.closest('[data-g]'); if (!b || b.dataset.g === group) return;
          it.cat = firstTypeOf(b.dataset.g); applyType(false);
        });
        g('f-change').addEventListener('click', () => { locked = false; drawTypes(); });
        g('f-types').addEventListener('click', e => { const b = e.target.closest('[data-type]'); if (!b) return; it.cat = b.dataset.type; applyType(false); g('f-title').focus(); });
        g('f-cat').addEventListener('change', async () => {
          if (g('f-cat').value !== '__new') { category = g('f-cat').value; catTouched = true; return; }
          g('f-cat').value = category;
          const c = await editCategory(null);
          if (c) { category = c.id; catTouched = true; }
          fillCats();
        });
        g('f-vehicle').addEventListener('change', async () => {
          if (g('f-vehicle').value !== '__new') { hints(); return; }
          const prev = it.vehicleId || defaultVehicle();
          g('f-vehicle').value = prev;
          const v = await quickVehicle();
          fillVehicles(v ? v.id : prev);
          if (v && TYPES[it.cat].usesKm && !g('f-skm').value) g('f-skm').value = v.km || 0;
          hints();
        });
        g('f-start').addEventListener('change', () => { recompute(); hints(); });
        g('f-date').addEventListener('change', () => { it.rule = ''; delete it.anchor; $$('#f-presets [data-p]', ov).forEach(x => x.classList.remove('active')); hints(); });
        g('f-auto').addEventListener('change', () => {
          const p = probe();
          if (!g('f-auto').checked) {
            const ev = evalItem({ ...p, auto: true });
            if (ev.due && !ev.byKm && toISO(ev.due) !== p.date) { if (!it.rule && !it.anchor) it.anchor = p.date; g('f-date').value = toISO(ev.due); }
          } else if (it.anchor) { g('f-date').value = it.anchor; delete it.anchor; }
          hints();
        });
        g('rep-chips').addEventListener('click', e => {
          const b = e.target.closest('[data-rp]'); if (!b) return;
          g('f-rn').value = parseInt(b.dataset.rp, 10); g('f-ru').value = b.dataset.rp.slice(-1);
          it.rule = ''; recompute(); hints();
        });
        g('f-rn').addEventListener('input', () => { it.rule = ''; recompute(); hints(); });
        g('f-ru').addEventListener('change', () => { it.rule = ''; recompute(); hints(); });
        g('f-pkm').addEventListener('input', hints);
        g('f-clen').addEventListener('input', hints);
        g('f-skm').addEventListener('input', hints);
        g('f-presets').addEventListener('click', e => {
          const b = e.target.closest('[data-p]'); if (!b) return;
          const p = PRESETS[+b.dataset.p], t = today();
          let d;
          if (p.rule) { it.rule = p.rule; d = occurrence({ rule: p.rule, auto: true }, t); }
          else { it.rule = ''; const [m, dd] = p.md.split('-').map(Number); d = new Date(t.getFullYear(), m - 1, dd); if (d < t) d = new Date(t.getFullYear() + 1, m - 1, dd); }
          delete it.anchor;
          g('f-title').value = p.t; g('f-date').value = toISO(d); g('f-rn').value = 1; g('f-ru').value = 'y'; g('f-auto').checked = true;
          $$('#f-presets [data-p]', ov).forEach(x => x.classList.toggle('active', x === b));
          hints();
        });
        g('f-dot').addEventListener('input', dotHint);
        g('f-dotcalc').addEventListener('click', () => {
          const s = g('f-dot').value.trim();
          if (!/^\d{4}$/.test(s)) { toast(t('Önce 4 haneli DOT kodunu gir (ör. 2423)'), { warn: true }); return; }
          const w = +s.slice(0, 2), y = 2000 + +s.slice(2);
          g('f-date').value = toISO(addMonths(new Date(y, 0, 1 + (w - 1) * 7), 72)); hints();
        });
        const collect = () => {
          const ty = TYPES[it.cat];
          const o = {
            ...it,
            title: g('f-title').value.trim(),
            category: category === ty.group ? '' : category,
            date: g('f-date').value,
            time: $('.time-only', ov).classList.contains('hidden') ? '' : g('f-time').value,
            place: $('.place-only', ov).classList.contains('hidden') ? '' : g('f-place').value.trim(),
            notes: g('f-notes').value.trim(),
            leadDays: num(g('f-lead').value) ?? '',
            auto: ty.fixedRep || g('f-auto').checked,
            rep: ty.mtv ? M(6) : ty.fixedRep ? Y(1) : readRep(),
            rule: it.rule || '',
            vehicleId: ty.car ? g('f-vehicle').value : '',
            start: ty.car ? g('f-start').value : '',
            cost: $('.cost-only', ov).classList.contains('hidden') ? '' : num(g('f-cost').value) ?? '',
            detail: $('.det-only', ov).classList.contains('hidden') ? '' : g('f-detail').value.trim(),
            dot: ty.tire ? g('f-dot').value.trim() : '',
            periodKm: kmShown() ? num(g('f-pkm').value) ?? '' : '',
            startKm: kmShown() ? num(g('f-skm').value) ?? '' : '',
          };
          if (ty.cycle) {
            Object.assign(o, { auto: true, rule: '', rep: { n: readCycle(), u: 'd' }, time: '', place: '' });
            o.cycle = { dur: clamp(Math.round(+g('f-cdur').value || 5), 1, 15), fert: g('f-cfert').checked, avg: g('f-cavg').checked };
            delete o.anchor;
          } else delete o.cycle;
          if (!o.anchor) delete o.anchor;
          return o;
        };
        const doSave = cal => {
          const o = collect(), ty = TYPES[o.cat];
          if (ty.car && !vehicleById(o.vehicleId)) { toast(t('Bir araç seç (ya da “Yeni araç…” ile ekle)'), { warn: true }); g('f-vehicle').focus(); return; }
          if (!o.date && !(+o.periodKm > 0)) { toast(t('Tarihi gir'), { warn: true }); g('f-date').focus(); return; }
          if (ty.req && !o.title) { toast(t('{f} alanını doldur', { f: (ty.who || t('Başlık')).replace('?', '') }), { warn: true }); g('f-title').focus(); return; }
          const i = S.data.items.findIndex(x => x.id === o.id);
          if (i < 0) S.data.items.push(o); else S.data.items[i] = o;
          save(); closeModal(); render();
          const ev = evalItem(o);
          toast(ev.past ? t('Kaydedildi — tarihi geçtiği için Geçmiş’te') : fresh ? t('Hatırlatıcı eklendi') : t('Hatırlatıcı güncellendi'));
          if (cal) openGcal(o.id);
        };
        g('f-save').addEventListener('click', () => doSave(false));
        g('f-save-cal').addEventListener('click', () => doSave(true));
        g('f-form').addEventListener('submit', e => { e.preventDefault(); doSave(false); });
        g('f-del')?.addEventListener('click', () => deleteItem(it.id));
        if (isNew && !matchMedia('(pointer: coarse)').matches) setTimeout(() => g('f-title').focus(), 60);
      },
    });
  }

  /* ================= Adet döngüsü: başladı / geçmiş ================= */
  function cycleStart(id) {
    const it = itemById(id); if (!it) return;
    const td = toISO(today());
    const ov = subModal(t('Adet başladı'), `<div class="field"><label>${t('Başladığı gün')}</label><input type="date" id="cs-date" value="${td}" max="${td}"></div>
      <p class="hint" style="margin:10px 0 0;line-height:1.5">${t('Önceki başlangıç ({d}) adet geçmişine eklenir', { d: fmtDate(parseISO(it.date)) })}${it.cycle?.avg === false ? '' : t(' ve ortalama döngü süresi yeniden hesaplanır')}.</p>`,
      `<button class="btn" data-r="0">${t('Vazgeç')}</button><button class="btn primary" data-r="1">${icon('i-check')}${t('Kaydet')}</button>`, 380);
    ov.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if (!b && e.target !== ov) return;
      if (!b || b.dataset.r === '0') { ov.remove(); return; }
      const d = $('#cs-date', ov).value;
      if (!parseISO(d)) { toast(t('Tarihi gir'), { warn: true }); return; }
      const before = clone(it);
      const prev = parseISO(it.date), gap = prev ? diffDays(parseISO(d), prev) : 0;
      if (prev && gap === 0) { ov.remove(); toast(t('Bu başlangıç zaten kayıtlı')); return; }
      if (prev && gap >= 10) { it.history = it.history || []; it.history.push({ start: it.date, closedAt: td }); }
      if (prev && gap < 0) { it.history = it.history || []; if (!it.history.some(h => h.start === d)) it.history.push({ start: d, closedAt: td }); it.history.sort((a, b) => a.start.localeCompare(b.start)); }
      else it.date = d;
      let avgMsg = '';
      if (it.cycle?.avg !== false) { const a = cycleAvg(it); if (a) { it.rep = { n: a, u: 'd' }; avgMsg = ' · ' + t('ortalama döngü {a} gün', { a }); } }
      it.auto = true;
      ov.remove(); save(); render();
      const restore = () => { const i = S.data.items.findIndex(x => x.id === id); if (i >= 0) { S.data.items[i] = before; save(); render(); } };
      toast(t('Kaydedildi — sonraki adet ~{d}', { d: fmtDate(evalItem(it).due) }) + avgMsg, { action: t('Geri al'), onAction: restore });
    });
    setTimeout(() => $('#cs-date', ov)?.focus(), 30);
  }
  function openCycleHistory(id) {
    const it = itemById(id); if (!it) return;
    const draw = ov => {
      const starts = [...(it.history || []).map((h, i) => ({ d: h.start, i })), { d: it.date, i: -1 }].filter(x => parseISO(x.d)).sort((a, b) => b.d.localeCompare(a.d));
      const avg = cycleAvg(it);
      $('.modal-body', ov).innerHTML = `<div class="stats" style="margin:0 0 14px">
          <div class="stat"><div class="stat-val">${starts.length}</div><div class="stat-lbl">${t('Kayıtlı adet')}</div></div>
          <div class="stat"><div class="stat-val">${avg ?? '—'}</div><div class="stat-lbl">${t('Ortalama döngü (gün)')}</div></div>
          <div class="stat"><div class="stat-val">${clamp(+it.rep?.n || 28, CYC_MIN, CYC_MAX)}</div><div class="stat-lbl">${t('Kullanılan (gün)')}</div></div></div>
        <div class="hist-list">${starts.map((x, k) => { const nx = starts[k + 1]; const gap = nx ? diffDays(parseISO(x.d), parseISO(nx.d)) : null;
          return `<div class="info-row" style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="k">${fmtDate(parseISO(x.d))}${x.i < 0 ? ` <span class="muted">${t('(son)')}</span>` : ''}</span>
            <span class="v">${gap != null ? t('{n} günlük döngü', { n: gap }) : '—'}${x.i >= 0 ? ` <button class="btn sm ghost icon" data-cdel="${x.i}" title="${t('Bu kaydı sil')}">${icon('i-trash')}</button>` : ''}</span></div>`; }).join('')}</div>
        ${starts.length < 2 ? `<p class="muted" style="font-size:13px">${t('Adetin her başladığında kartta “Başladı”ya dokun; kayıtlar ve döngü süreleri burada listelenir.')}</p>` : ''}`;
    };
    openModal({ title: `${esc(it.title || t('Adet döngüsü'))} — ${t('geçmiş')}`, body: '', onMount(ov) {
      draw(ov);
      ov.addEventListener('click', e => {
        const b = e.target.closest('[data-cdel]'); if (!b) return;
        it.history.splice(+b.dataset.cdel, 1);
        if (it.cycle?.avg !== false) { const a = cycleAvg(it); if (a) it.rep = { n: a, u: 'd' }; }
        save(); draw(ov); render();
      });
    } });
  }

  /* ================= Kategori düzenleyici ================= */
  /** Yeni kategori açar ya da kullanıcı kategorisini düzenler / siler. Kaydedilen kategoriyle (silinirse null) çözülür. */
  function editCategory(cat) {
    return new Promise(res => {
      const isNew = !cat;
      const c = cat ? { ...cat } : { id: 'k_' + uid(), name: '', color: CAT_COLORS[S.data.categories.length % CAT_COLORS.length], icon: 'i-tag' };
      const ov = subModal(isNew ? t('Yeni kategori') : t('Kategoriyi düzenle'), `
        <div class="form" style="grid-template-columns:1fr">
          <div class="field"><label>${t('Kategori adı')}</label><input type="text" id="k-name" maxlength="40" value="${esc(c.name)}" placeholder="${t('ör. İş, Okul, Ev, Evcil hayvan')}"></div>
          <div class="field"><span class="lbl">${t('Renk')}</span><div class="colors" id="k-colors">${CAT_COLORS.map(x => `<button type="button" style="--c:${x}" data-c="${x}" class="${x === c.color ? 'active' : ''}"></button>`).join('')}</div></div>
          <div class="field"><span class="lbl">${t('Simge')}</span><div class="icon-pick" id="k-icons">${CAT_ICONS.map(x => `<button type="button" data-ic="${x}" class="${x === c.icon ? 'active' : ''}">${icon(x)}</button>`).join('')}</div></div>
        </div>`,
        `${isNew ? '' : `<button class="btn danger left" data-r="del">${icon('i-trash')}${t('Sil')}</button>`}<button class="btn" data-r="0">${t('Vazgeç')}</button><button class="btn primary" data-r="1">${icon('i-check')}${t('Kaydet')}</button>`);
      const paint = () => { $('#k-icons', ov).style.setProperty('--cc', c.color); };
      paint();
      const done = v => { ov.remove(); res(v); };
      ov.addEventListener('click', async e => {
        if (e.target === ov) return done(null);
        const col = e.target.closest('[data-c]'); if (col) { c.color = col.dataset.c; $$('[data-c]', ov).forEach(x => x.classList.toggle('active', x === col)); paint(); return; }
        const ic = e.target.closest('[data-ic]'); if (ic) { c.icon = ic.dataset.ic; $$('[data-ic]', ov).forEach(x => x.classList.toggle('active', x === ic)); return; }
        const b = e.target.closest('[data-r]'); if (!b) return;
        if (b.dataset.r === '0') return done(null);
        if (b.dataset.r === 'del') {
          const n = S.data.items.filter(i => i.category === c.id).length;
          if (!await confirmBox(t('<b>{c}</b> kategorisi silinecek.', { c: esc(c.name) }) + (n ? ' ' + t('İçindeki <b>{n}</b> hatırlatıcı silinmez; türlerinin varsayılan kategorisine döner.', { n }) : ''), { ok: t('Kategoriyi sil'), danger: true })) return;
          S.data.categories = S.data.categories.filter(x => x.id !== c.id);
          S.data.items.forEach(i => { if (i.category === c.id) i.category = ''; });
          if (S.view.cat === c.id) S.view.cat = '';
          save(); render(); toast(t('Kategori silindi'));
          return done(null);
        }
        c.name = $('#k-name', ov).value.trim();
        if (!c.name) { toast(t('Kategoriye bir ad ver'), { warn: true }); $('#k-name', ov).focus(); return; }
        if (allCats().some(x => x.id !== c.id && x.name.toLocaleLowerCase('tr') === c.name.toLocaleLowerCase('tr'))) { toast(t('Bu adda bir kategori zaten var'), { warn: true }); return; }
        if (isNew) S.data.categories.push(c); else Object.assign(S.data.categories.find(x => x.id === c.id), c);
        save(); render(); toast(isNew ? t('{c} kategorisi açıldı', { c: c.name }) : t('Kategori güncellendi'));
        done(c);
      });
      $('#k-name', ov).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('[data-r="1"]', ov).click(); } });
      setTimeout(() => $('#k-name', ov).focus(), 30);
    });
  }

  /** Form içinden hızlı araç ekleme (ad, plaka, km). */
  function quickVehicle() {
    return new Promise(res => {
      const used = S.data.vehicles.map(x => x.color);
      const ov = subModal(t('Yeni araç'), `
        <form class="form" id="qv-form" style="grid-template-columns:1fr 1fr" autocomplete="off">
          <div class="field"><label>${t('Araç adı')}</label><input type="text" id="qv-name" value="${t('Araç {n}', { n: S.data.vehicles.length + 1 })}"></div>
          <div class="field"><label>${t('Plaka')}</label><input type="text" id="qv-plate" placeholder="34 ABC 123" style="text-transform:uppercase;font-family:Consolas,monospace"></div>
          <div class="field full"><label>${t('Güncel kilometre')}</label><div class="input-suffix"><input type="number" id="qv-km" min="0"><span>km</span></div></div>
        </form>
        <p class="muted" style="font-size:12.5px;margin:10px 0 0">${t('Marka, model ve diğer bilgileri sonra Kategoriler → Araç bölümünden ekleyebilirsin.')}</p>`,
        `<button class="btn" data-r="0">${t('Vazgeç')}</button><button class="btn primary" data-r="1">${icon('i-plus')}${t('Ekle')}</button>`);
      const done = ok => {
        let v = null;
        if (ok) {
          const name = $('#qv-name', ov).value.trim();
          if (!name) { toast(t('Araç adı gerekli'), { warn: true }); return; }
          const km = num($('#qv-km', ov).value);
          v = { id: uid(), name, plate: $('#qv-plate', ov).value.trim().toLocaleUpperCase('tr').replace(/\s+/g, ' '), brand: '', model: '', year: '', km: km ?? 0, yearlyKm: '', color: VCOLORS.find(c => !used.includes(c)) || VCOLORS[0], kmLog: km != null ? [{ date: toISO(today()), km }] : [] };
          S.data.vehicles.push(v); save();
          toast(t('{x} eklendi', { x: name }));
        }
        ov.remove(); res(v);
      };
      ov.addEventListener('click', e => { if (e.target === ov) return done(false); const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); });
      $('#qv-form', ov).addEventListener('submit', e => { e.preventDefault(); done(true); });
      setTimeout(() => $('#qv-name', ov).select(), 30);
    });
  }

  async function deleteItem(id) {
    const it = itemById(id); if (!it) return;
    if (!await confirmBox(t('<b>{x}</b> hatırlatıcısı{h} silinecek. Bu işlem geri alınamaz.', { x: esc(it.title || typeOf(it).name), h: (it.history || []).length ? t(' ve dönem geçmişi') : '' }), { ok: t('Sil'), danger: true })) return;
    S.data.items = S.data.items.filter(i => i.id !== id);
    save(); closeModal(); render(); toast(t('Hatırlatıcı silindi'));
  }
  async function clearPast() {
    const list = pastAll();
    if (!list.length) return;
    if (!await confirmBox(t('Geçmişteki <b>{n}</b> hatırlatıcı kalıcı olarak silinecek. Bu işlem geri alınamaz.', { n: list.length }), { ok: t('Hepsini sil'), danger: true })) return;
    const ids = new Set(list.map(x => x.it.id));
    S.data.items = S.data.items.filter(i => !ids.has(i.id));
    save(); render(); toast(t('Geçmiş temizlendi'));
  }

  /* ================= Yenileme (araç kayıtları: dönemi ve tutarı geçmişe yazar) ================= */
  function openRenew(id) {
    const it = itemById(id); if (!it) return;
    const ty = typeOf(it); const v = vehicleById(it.vehicleId);
    const ev = evalItem(it);
    const usesKm = +it.periodKm > 0 || ty.usesKm;
    const curDue = ev.due && !ev.byKm ? toISO(ev.due) : it.date;
    const startDefault = (ty.usesKm || ty.tire || !curDue) ? toISO(today()) : curDue;
    const body = `
      <div class="vrow" style="margin-bottom:16px"><div class="cat-icon" style="--cc:${ty.color}">${icon(ty.icon)}</div>
        <div class="grow"><div class="t">${esc(it.title || ty.name)}</div><div class="s">${esc(vLabel(v))} · ${t('Mevcut dönem:')} ${fmtShort(parseISO(it.start))} → ${fmtShort(parseISO(curDue))} · ${dayText(ev)}</div></div></div>
      <p class="muted" style="margin:0 0 14px;font-size:13px;line-height:1.5">${t('Mevcut dönem ve tutarı geçmişe (gider raporuna) kaydedilir, hatırlatıcı yeni döneme geçer.')} ${ty.mtv ? t('Bir sonraki MTV taksit tarihi otomatik hesaplanır.') : ''}</p>
      <form class="form" id="r-form">
        <div class="field"><label>${ty.usesKm ? t('Bakımın yapıldığı tarih') : t('Yeni dönem başlangıcı')}</label><input type="date" id="r-start" value="${startDefault}"></div>
        <div class="field"><label>${t('Yeni son tarih')}</label><input type="date" id="r-due" value="${computeNext(it.cat, startDefault, it.rep)}"></div>
        ${usesKm ? `<div class="field"><label>${t('Yapıldığı kilometre')}</label><div class="input-suffix"><input type="number" id="r-km" min="0" value="${v?.km || ''}"><span>km</span></div></div>` : ''}
        <div class="field"><label>${t('Ödenen tutar')}</label><div class="input-suffix"><input type="number" id="r-cost" min="0" step="any" value="${esc(it.cost)}"><span>₺</span></div></div>
        <div class="field ${usesKm ? '' : 'full'}"><label>${(it.cat === 'trafik' || it.cat === 'kasko') ? t('Sigorta şirketi / poliçe no') : t('Açıklama / firma')}</label><input type="text" id="r-detail" value="${esc(it.detail)}"></div>
      </form>`;
    openModal({
      title: t('Yeni döneme geçir'), body,
      foot: `<button class="btn" data-close>${t('Vazgeç')}</button><button class="btn primary" id="r-save">${icon('i-refresh')}${t('Yenile')}</button>`,
      onMount(ov) {
        const g = s => $('#' + s, ov);
        g('r-start').addEventListener('change', () => { const d = computeNext(it.cat, g('r-start').value, it.rep); if (d) g('r-due').value = d; });
        g('r-save').addEventListener('click', () => {
          const start = g('r-start').value, due = g('r-due').value;
          if (!start) { toast(t('Başlangıç tarihi gerekli'), { warn: true }); return; }
          if (!due && !(+it.periodKm > 0)) { toast(t('Yeni son tarihi gir'), { warn: true }); return; }
          it.history = it.history || [];
          it.history.push({ start: it.start, due: curDue, cost: it.cost, km: it.startKm, detail: it.detail, closedAt: toISO(today()) });
          it.start = start; it.date = due; delete it.anchor;
          it.cost = num(g('r-cost').value) ?? '';
          it.detail = g('r-detail').value.trim();
          if (usesKm && g('r-km')) {
            const km = num(g('r-km').value);
            if (km != null) { it.startKm = km; if (v) addKm(v, km, start); }
          }
          save(); closeModal(); render();
          toast(t('Yeni döneme geçirildi'), { action: t('Takvime ekle'), onAction: () => openGcal(it.id) });
        });
      },
    });
  }

  function openHistory(id) {
    const it = itemById(id); if (!it) return;
    const ty = typeOf(it);
    const row = (h, i, cur) => `<div class="tl-item ${cur ? 'current' : ''}"><span class="tl-dot"></span>
      <div><div style="font-weight:700">${fmtShort(parseISO(h.start))} → ${fmtShort(parseISO(h.due))}${cur ? ` <span class="status-pill st-ok" style="margin-left:6px">${t('Mevcut')}</span>` : ''}</div>
      <div class="muted" style="font-size:12.5px;margin-top:3px">${[h.detail, num(h.km ?? h.startKm) != null ? fmtNum(h.km ?? h.startKm) + ' km' : ''].filter(Boolean).map(esc).join(' · ') || '&nbsp;'}</div></div>
      <div style="text-align:right"><b>${+h.cost > 0 ? fmtMoney(h.cost) : '—'}</b>${cur ? '' : `<div><button class="btn sm ghost danger" data-hdel="${i}" style="margin-top:4px">${icon('i-trash')}</button></div>`}</div></div>`;
    const draw = (ov) => {
      const hist = (it.history || []).map((h, i) => ({ h, i })).reverse();
      const total = [+it.cost || 0, ...(it.history || []).map(h => +h.cost || 0)].reduce((a, b) => a + b, 0);
      const ev = evalItem(it);
      $('.modal-body', ov).innerHTML = `<div class="report-total" style="grid-template-columns:1fr 1fr">
        <div class="stat"><div class="stat-val">${(it.history || []).length + 1}</div><div class="stat-lbl">${t('Dönem')}</div></div>
        <div class="stat"><div class="stat-val">${fmtMoney(total)}</div><div class="stat-lbl">${t('Toplam harcama')}</div></div></div>
        <div class="timeline">${row({ ...it, due: ev.due && !ev.byKm ? toISO(ev.due) : it.date }, -1, true)}${hist.map(({ h, i }) => row(h, i, false)).join('')}</div>
        ${!(it.history || []).length ? `<p class="muted" style="font-size:13px">${t('Henüz kayıtlı dönem yok. “Yenile” ile yeni döneme geçtiğinde burada listelenir.')}</p>` : ''}`;
    };
    openModal({
      title: `${esc(it.title || ty.name)} — ${t('dönemler')}`, body: '',
      onMount(ov) {
        draw(ov);
        ov.addEventListener('click', async e => {
          const b = e.target.closest('[data-hdel]'); if (!b) return;
          if (!await confirmBox(t('Bu dönem kaydı silinsin mi?'), { ok: t('Sil'), danger: true })) return;
          it.history.splice(+b.dataset.hdel, 1); save(); draw(ov); render();
        });
      },
    });
  }

  /* ================= Araçlar ================= */
  function addKm(v, km, date) {
    v.kmLog = v.kmLog || [];
    v.kmLog.push({ date: date || toISO(today()), km: +km });
    v.kmLog.sort((a, b) => a.date.localeCompare(b.date) || a.km - b.km);
    v.km = Math.max(...v.kmLog.map(e => +e.km), 0);
  }

  function openVehicleForm(vehicle) {
    const isNew = !vehicle;
    const usedColors = S.data.vehicles.map(x => x.color);
    const v = vehicle ? { ...vehicle } : { id: uid(), name: t('Araç {n}', { n: S.data.vehicles.length + 1 }), plate: '', brand: '', model: '', year: '', km: '', yearlyKm: '', color: VCOLORS.find(c => !usedColors.includes(c)) || VCOLORS[0], kmLog: [] };
    const q = (k, label, hint) => { const c = TYPES[k]; return `<div class="quick-row" style="--cc:${c.color}"><div class="q-name">${icon(c.icon)}<span>${label}</span></div>${hint}</div>`; };
    const quick = isNew ? `
      <div class="section-title">${t('Hızlı kurulum')} <span style="text-transform:none;letter-spacing:0;font-weight:500">— ${t('bildiklerini doldur, boş bıraktıkların oluşturulmaz')}</span></div>
      <div class="full quick-list">
        <div class="quick-row" style="background:transparent;padding-top:0;padding-bottom:0"><span></span><span class="muted" style="font-size:11.5px;font-weight:600">${t('TARİH')}</span><span class="muted" style="font-size:11.5px;font-weight:600">${t('TUTAR / KM')}</span></div>
        ${q('muayene', t('Muayene bitişi'), `<input type="date" id="q-muayene"><input type="number" id="qc-muayene" placeholder="₺">`)}
        ${q('trafik', t('Trafik sigortası bitişi'), `<input type="date" id="q-trafik"><input type="number" id="qc-trafik" placeholder="₺">`)}
        ${q('kasko', t('Kasko bitişi'), `<input type="date" id="q-kasko"><input type="number" id="qc-kasko" placeholder="₺">`)}
        ${q('bakim', t('Son bakım (yapıldığı)'), `<input type="date" id="q-bakim"><input type="number" id="qk-bakim" placeholder="km">`)}
        ${q('mtv', t('MTV taksitleri'), `<label class="check"><input type="checkbox" id="q-mtv" checked>${t('Otomatik oluştur')}</label><input type="number" id="qc-mtv" placeholder="${t('₺ / taksit')}">`)}
      </div>` : '';
    const body = `<form class="form" id="v-form" autocomplete="off">
      <div class="field"><label>${t('Araç adı')}</label><input type="text" id="v-name" value="${esc(v.name)}" placeholder="${t('ör. Aile arabası')}"></div>
      <div class="field"><label>${t('Plaka')}</label><input type="text" id="v-plate" value="${esc(v.plate)}" placeholder="34 ABC 123" style="text-transform:uppercase;font-family:Consolas,monospace;letter-spacing:.05em"></div>
      <div class="field"><label>${t('Marka')}</label><input type="text" id="v-brand" value="${esc(v.brand)}"></div>
      <div class="field"><label>${t('Model')}</label><input type="text" id="v-model" value="${esc(v.model)}"></div>
      <div class="field"><label>${t('Model yılı')}</label><input type="number" id="v-year" min="1950" max="2100" value="${esc(v.year)}"></div>
      <div class="field"><label>${t('Güncel kilometre')}</label><div class="input-suffix"><input type="number" id="v-km" min="0" value="${esc(v.km)}"><span>km</span></div></div>
      <div class="field"><label>${t('Yıllık ortalama km (tahmini)')}</label><div class="input-suffix"><input type="number" id="v-ykm" min="0" step="1000" value="${esc(v.yearlyKm)}" placeholder="15000"><span>km</span></div><span class="hint">${t('Km girişleri biriktikçe gerçek ortalama kullanılır.')}</span></div>
      <div class="field"><span class="lbl">${t('Renk')}</span><div class="colors" id="v-colors">${VCOLORS.map(c => `<button type="button" style="--c:${c}" data-c="${c}" class="${c === v.color ? 'active' : ''}"></button>`).join('')}</div></div>
      ${quick}
    </form>`;
    openModal({
      title: isNew ? t('Araç ekle') : t('Aracı düzenle'), body, wide: isNew,
      foot: `${isNew ? '' : `<button class="btn danger left" id="v-del">${icon('i-trash')}${t('Aracı sil')}</button>`}<button class="btn" data-close>${t('Vazgeç')}</button><button class="btn primary" id="v-save">${icon('i-check')}${t('Kaydet')}</button>`,
      onMount(ov) {
        const g = s => $('#' + s, ov);
        g('v-colors').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; v.color = b.dataset.c; $$('[data-c]', ov).forEach(x => x.classList.toggle('active', x === b)); });
        g('v-del')?.addEventListener('click', () => deleteVehicle(v.id));
        const doSave = () => {
          const name = g('v-name').value.trim();
          if (!name) { toast(t('Araç adı gerekli'), { warn: true }); g('v-name').focus(); return; }
          const km = num(g('v-km').value);
          Object.assign(v, {
            name, plate: g('v-plate').value.trim().toLocaleUpperCase('tr').replace(/\s+/g, ' '),
            brand: g('v-brand').value.trim(), model: g('v-model').value.trim(), year: num(g('v-year').value) ?? '',
            yearlyKm: num(g('v-ykm').value) ?? '',
          });
          if (isNew) {
            v.km = km ?? 0; v.kmLog = km != null ? [{ date: toISO(today()), km }] : [];
            S.data.vehicles.push(v);
            quickCreate(ov, v);
          } else {
            const orig = vehicleById(v.id);
            const kmChanged = km != null && km !== +orig.km;
            Object.assign(orig, { ...v, km: orig.km, kmLog: orig.kmLog });
            if (kmChanged) addKm(orig, km, toISO(today()));
          }
          S.view.vehicle = v.id; S.data.settings.lastVehicle = v.id;
          if (isNew) { S.view.mod = 'cats'; S.view.cat = 'arac'; }
          save(); closeModal(); render();
          toast(isNew ? t('{x} eklendi', { x: name }) : t('Araç güncellendi'));
        };
        g('v-save').addEventListener('click', doSave);
        g('v-form').addEventListener('submit', e => { e.preventDefault(); doSave(); });
      },
    });
  }

  function quickCreate(ov, v) {
    const g = s => $('#' + s, ov);
    const mk = (type, extra) => S.data.items.push({ ...newItem(type), vehicleId: v.id, ...extra });
    for (const k of ['muayene', 'trafik', 'kasko']) {
      const due = g('q-' + k).value; if (!due) continue;
      mk(k, { date: due, start: toISO(stepDate(parseISO(due), -1, TYPES[k].rep)), cost: num(g('qc-' + k).value) ?? '' });
    }
    const bd = g('q-bakim').value;
    if (bd) mk('bakim', { start: bd, date: computeNext('bakim', bd, TYPES.bakim.rep), periodKm: TYPES.bakim.km, startKm: num(g('qk-bakim').value) ?? (v.km || 0) });
    if (g('q-mtv').checked) {
      const d = nextMtv(addDays(today(), -1));
      mk('mtv', { date: toISO(d), start: toISO(d.getMonth() === 0 ? new Date(d.getFullYear() - 1, 6, 31) : new Date(d.getFullYear(), 0, 31)), cost: num(g('qc-mtv').value) ?? '' });
    }
  }

  async function deleteVehicle(id) {
    const v = vehicleById(id); if (!v) return;
    const n = S.data.items.filter(i => i.vehicleId === id).length;
    if (!await confirmBox(t('<b>{v}</b> ve ona ait <b>{n}</b> hatırlatıcı kalıcı olarak silinecek.', { v: esc(v.name) + (v.plate ? ' (' + esc(v.plate) + ')' : ''), n }), { ok: t('Aracı sil'), danger: true })) return;
    S.data.vehicles = S.data.vehicles.filter(x => x.id !== id);
    S.data.items = S.data.items.filter(i => i.vehicleId !== id);
    if (S.view.vehicle === id) S.view.vehicle = 'all';
    save(); closeModal(); render(); toast(t('Araç silindi'));
  }

  function openVehicles() {
    const draw = ov => {
      $('.modal-body', ov).innerHTML = S.data.vehicles.length ? `<div class="vlist">${S.data.vehicles.map(v => {
        const n = S.data.items.filter(i => i.vehicleId === v.id).length;
        return `<div class="vrow" style="--c:${v.color}"><span class="dot"></span><div class="grow"><div class="t">${esc(v.name)} ${v.plate ? `<span class="plate-tag" style="margin-left:6px;vertical-align:1px"><span>${esc(v.plate)}</span></span>` : ''}</div>
          <div class="s">${esc([v.brand, v.model, v.year].filter(Boolean).join(' ') || t('Bilgi girilmemiş'))} · ${fmtNum(v.km)} km · ${t('{n} hatırlatıcı', { n })}</div></div>
          <button class="btn sm" data-vkm="${v.id}">${icon('i-gauge')}Km</button>
          <button class="btn sm ghost icon" data-vedit="${v.id}" title="${t('Düzenle')}">${icon('i-edit')}</button>
          <button class="btn sm ghost icon danger" data-vdel="${v.id}" title="${t('Sil')}">${icon('i-trash')}</button></div>`;
      }).join('')}</div>` : `<p class="muted">${t('Henüz araç yok.')}</p>`;
    };
    openModal({
      title: t('Araçlar'), body: '',
      foot: `<button class="btn primary" id="vm-add">${icon('i-plus')}${t('Araç ekle')}</button>`,
      onMount(ov) {
        draw(ov);
        $('#vm-add', ov).addEventListener('click', () => openVehicleForm());
        ov.addEventListener('click', e => {
          const t = e.target.closest('[data-vkm],[data-vedit],[data-vdel]'); if (!t) return;
          if (t.dataset.vkm) openKm(t.dataset.vkm);
          if (t.dataset.vedit) openVehicleForm(vehicleById(t.dataset.vedit));
          if (t.dataset.vdel) deleteVehicle(t.dataset.vdel);
        });
      },
    });
  }

  function openKm(id) {
    const v = vehicleById(id); if (!v) return;
    const draw = ov => {
      const rate = dailyKm(v);
      const log = (v.kmLog || []).map((e, i) => ({ e, i })).sort((a, b) => b.e.date.localeCompare(a.e.date)).slice(0, 12);
      $('#km-info', ov).innerHTML = `<div class="report-total" style="grid-template-columns:1fr 1fr 1fr">
        <div class="stat"><div class="stat-val">${fmtNum(v.km)}</div><div class="stat-lbl">${t('Güncel km')}</div></div>
        <div class="stat"><div class="stat-val">${rate ? fmtNum(rate) : '—'}</div><div class="stat-lbl">${t('Günlük ortalama')}</div></div>
        <div class="stat"><div class="stat-val">${rate ? fmtNum(rate * 30.4) : '—'}</div><div class="stat-lbl">${t('Aylık tahmini')}</div></div></div>
        <div class="sub-h">${t('Son girişler')}</div>
        ${log.length ? `<table class="table"><tbody>${log.map(({ e, i }) => `<tr><td>${fmtDate(parseISO(e.date))}</td><td class="num"><b>${fmtNum(e.km)}</b> km</td><td class="num" style="width:40px"><button class="btn sm ghost icon danger" data-kdel="${i}">${icon('i-trash')}</button></td></tr>`).join('')}</tbody></table>` : `<p class="muted" style="font-size:13px">${t('Henüz km girişi yok.')}</p>`}
        ${!rate ? `<p class="muted" style="font-size:12.5px;line-height:1.5">${t('Günlük ortalama için en az 2 hafta arayla iki giriş gerekir. O zamana kadar araç ayarlarındaki “yıllık ortalama km” kullanılır.')}</p>` : ''}`;
    };
    openModal({
      title: `${t('Km güncelle')} — ${esc(v.name)}`,
      body: `<form class="form" id="km-form"><div class="field"><label>${t('Tarih')}</label><input type="date" id="km-date" value="${toISO(today())}"></div>
        <div class="field"><label>${t('Kilometre')}</label><div class="input-suffix"><input type="number" id="km-val" min="0" placeholder="${fmtNum(v.km)}"><span>km</span></div></div></form>
        <div id="km-info" style="margin-top:16px"></div>`,
      foot: `<button class="btn" data-close>${t('Kapat')}</button><button class="btn primary" id="km-save">${icon('i-check')}${t('Kaydet')}</button>`,
      onMount(ov) {
        draw(ov);
        setTimeout(() => $('#km-val', ov).focus(), 50);
        const doSave = () => {
          const km = num($('#km-val', ov).value), date = $('#km-date', ov).value;
          if (km == null || !date) { toast(t('Kilometre ve tarih gir'), { warn: true }); return; }
          addKm(v, km, date); save(); draw(ov); render();
          $('#km-val', ov).value = ''; toast(t('Kilometre güncellendi'));
        };
        $('#km-save', ov).addEventListener('click', doSave);
        $('#km-form', ov).addEventListener('submit', e => { e.preventDefault(); doSave(); });
        ov.addEventListener('click', e => {
          const b = e.target.closest('[data-kdel]'); if (!b) return;
          v.kmLog.splice(+b.dataset.kdel, 1);
          v.km = v.kmLog.length ? Math.max(...v.kmLog.map(x => +x.km)) : 0;
          save(); draw(ov); render();
        });
      },
    });
  }

  /* ================= Araç giderleri ================= */
  function expenseEntries() {
    const out = [];
    for (const it of S.data.items) {
      if (!vehicleById(it.vehicleId)) continue;
      if (+it.cost > 0) out.push({ date: it.start || (it.createdAt || '').slice(0, 10) || toISO(today()), cost: +it.cost, it, detail: it.detail });
      for (const h of it.history || []) if (+h.cost > 0) out.push({ date: h.start || h.closedAt || '', cost: +h.cost, it, detail: h.detail });
    }
    return out.filter(e => e.date);
  }

  function openExpenses() {
    const all = expenseEntries();
    const years = [...new Set(all.map(e => e.date.slice(0, 4)))].sort().reverse();
    let year = years.includes(String(today().getFullYear())) ? String(today().getFullYear()) : 'all';
    let veh = S.view.vehicle;
    const bars = (rows, total) => rows.length ? `<div class="bars">${rows.map(r => `<div class="bar-row" style="--cc:${r.color}"><div class="lbl">${r.icon ? icon(r.icon) : `<span style="width:10px;height:10px;border-radius:50%;background:${r.color};flex:none"></span>`}${esc(r.label)}</div><div class="bar-track"><i style="width:${total ? (r.value / total * 100).toFixed(1) : 0}%"></i></div><div class="val">${fmtMoney(r.value)}</div></div>`).join('')}</div>` : `<p class="muted">${t('Kayıt yok.')}</p>`;
    const draw = ov => {
      const list = all.filter(e => (year === 'all' || e.date.startsWith(year)) && (veh === 'all' || e.it.vehicleId === veh)).sort((a, b) => b.date.localeCompare(a.date));
      const total = list.reduce((s, e) => s + e.cost, 0);
      const group = (keyFn, metaFn) => { const m = new Map(); list.forEach(e => { const k = keyFn(e); m.set(k, (m.get(k) || 0) + e.cost); }); return [...m.entries()].map(([k, value]) => ({ ...metaFn(k), value })).sort((a, b) => b.value - a.value); };
      const byCat = group(e => e.it.cat, k => ({ label: TYPES[k]?.name || k, color: TYPES[k]?.color, icon: TYPES[k]?.icon }));
      const byVeh = group(e => e.it.vehicleId, k => { const v = vehicleById(k); return { label: v ? `${v.name}${v.plate ? ' · ' + v.plate : ''}` : '—', color: v?.color }; });
      const byYear = group(e => e.date.slice(0, 4), k => ({ label: k, color: 'var(--accent)' })).sort((a, b) => b.label.localeCompare(a.label));
      const months = year === 'all' ? null : 12;
      $('#ex-body', ov).innerHTML = `
        <div class="report-total">
          <div class="stat"><div class="stat-val">${fmtMoney(total)}</div><div class="stat-lbl">${t('Toplam gider')}</div></div>
          <div class="stat"><div class="stat-val">${list.length}</div><div class="stat-lbl">${t('Ödeme kaydı')}</div></div>
          <div class="stat"><div class="stat-val">${months ? fmtMoney(total / months) : (byYear.length ? fmtMoney(total / byYear.length) : '—')}</div><div class="stat-lbl">${months ? t('Aylık ortalama') : t('Yıllık ortalama')}</div></div>
        </div>
        <div class="sub-h">${t('Kaleme göre')}</div>${bars(byCat, total)}
        ${veh === 'all' && S.data.vehicles.length > 1 ? `<div class="sub-h">${t('Araca göre')}</div>${bars(byVeh, total)}` : ''}
        ${year === 'all' && byYear.length > 1 ? `<div class="sub-h">${t('Yıllara göre')}</div>${bars(byYear, Math.max(...byYear.map(x => x.value)))}` : ''}
        <div class="sub-h">${t('Ödemeler')}</div>
        ${list.length ? `<table class="table"><thead><tr><th>${t('Tarih')}</th><th>${t('Araç')}</th><th>${t('Kalem')}</th><th class="num">${t('Tutar')}</th></tr></thead><tbody>${list.map(e => { const v = vehicleById(e.it.vehicleId); return `<tr><td>${fmtShort(parseISO(e.date))}</td><td>${esc(vLabel(v))}</td><td>${esc(e.it.title || TYPES[e.it.cat]?.name)}${e.detail ? `<span class="muted"> · ${esc(e.detail)}</span>` : ''}</td><td class="num"><b>${fmtMoney(e.cost)}</b></td></tr>`; }).join('')}</tbody></table>` : `<p class="muted">${t('Bu filtrede ödeme yok. Araç hatırlatıcılarına tutar girdikçe ya da “Yenile” ile dönem kapattıkça burada görünür.')}</p>`}`;
    };
    openModal({
      title: t('Araç giderleri'), wide: true,
      body: `<div class="report-head">
          <select id="ex-year" style="width:auto"><option value="all">${t('Tüm yıllar')}</option>${years.map(y => `<option value="${y}" ${y === year ? 'selected' : ''}>${y}</option>`).join('')}</select>
          <select id="ex-veh" style="width:auto"><option value="all">${t('Tüm araçlar')}</option>${S.data.vehicles.map(v => `<option value="${v.id}" ${v.id === veh ? 'selected' : ''}>${esc(v.name)}${v.plate ? ' — ' + esc(v.plate) : ''}</option>`).join('')}</select>
          <span class="grow" style="flex:1"></span>
          <button class="btn sm" id="ex-csv">${icon('i-download')}${t('CSV indir')}</button>
        </div><div id="ex-body"></div>`,
      onMount(ov) {
        draw(ov);
        $('#ex-year', ov).addEventListener('change', e => { year = e.target.value; draw(ov); });
        $('#ex-veh', ov).addEventListener('change', e => { veh = e.target.value; draw(ov); });
        $('#ex-csv', ov).addEventListener('click', () => {
          const list = all.filter(e => (year === 'all' || e.date.startsWith(year)) && (veh === 'all' || e.it.vehicleId === veh)).sort((a, b) => a.date.localeCompare(b.date));
          const q = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
          const csv = '\ufeff' + [[t('Tarih'), t('Araç'), t('Plaka'), t('Kalem'), t('Başlık'), t('Açıklama'), t('Tutar')].join(';')].concat(list.map(e => { const v = vehicleById(e.it.vehicleId); return [e.date, v?.name, v?.plate, TYPES[e.it.cat]?.name, e.it.title, e.detail, LANG === 'en' ? String(e.cost) : String(e.cost).replace('.', ',')].map(q).join(';'); })).join('\r\n');
          download(`memora-arac-giderleri-${year}.csv`, csv, 'text/csv;charset=utf-8');
        });
      },
    });
  }

  /* ================= Takvim ================= */
  function calInfo(it) {
    const ty = typeOf(it), ev = evalItem(it), v = vehicleById(it.vehicleId);
    const summary = ty.car ? `🚗 ${it.title || ty.name}${v ? ' — ' + vLabel(v) : ''}` : `${ty.emoji || '🔔'} ${it.title || ty.name}${it.cat === 'g_dogum' ? ' — ' + t('doğum günü') : ''}`;
    const desc = [
      ty.name,
      v ? `${t('Araç')}: ${v.name}${v.plate ? ' (' + v.plate + ')' : ''}` : '',
      it.place ? `${t('Yer')}: ${it.place}` : '',
      it.detail ? `${t('Açıklama')}: ${it.detail}` : '',
      +it.cost > 0 ? `${t('Tutar')}: ${fmtMoney(it.cost)}` : '',
      it.notes ? `${t('Not')}: ${it.notes}` : '',
      t('Hatırlatma: {n} gün önce', { n: ev.lead }),
      '', t('Memora ile oluşturuldu.'),
    ].filter((x, i, a) => x !== '' || (i > 0 && a[i - 1] !== '')).join('\n');
    let rrule = '';
    if (isLoop(it)) {
      if (it.rule) { const [m, n, d] = it.rule.split(':').map(Number); rrule = `RRULE:FREQ=YEARLY;BYMONTH=${m};BYDAY=${n}${['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][d]}`; }
      else rrule = `RRULE:FREQ=${{ d: 'DAILY', w: 'WEEKLY', m: 'MONTHLY', y: 'YEARLY' }[it.rep.u]}${+it.rep.n > 1 ? ';INTERVAL=' + it.rep.n : ''}`;
    }
    let start, end, timed = false;
    if (it.time && ev.due) {
      const [h, m] = it.time.split(':').map(Number);
      const s = new Date(ev.due); s.setHours(h || 0, m || 0);
      const e = new Date(s.getTime() + (it.cat === 'g_davet' ? 3 : 1) * 3600000);
      const f = d => `${ymd(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
      start = f(s); end = f(e); timed = true;
    } else if (ev.due) { start = ymd(ev.due); end = ymd(addDays(ev.due, 1)); }
    return { summary, desc, rrule, start, end, timed, ev };
  }
  function openGcal(id) {
    const it = itemById(id); if (!it) return;
    const g = calInfo(it); if (!g.ev.due) { toast(t('Bu hatırlatıcının tarihi yok'), { warn: true }); return; }
    const url = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
      + '&text=' + encodeURIComponent(g.summary) + '&dates=' + g.start + '/' + g.end + '&details=' + encodeURIComponent(g.desc)
      + (g.timed ? '&ctz=' + encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul') : '')
      + (it.place ? '&location=' + encodeURIComponent(it.place) : '')
      + (g.rrule ? '&recur=' + encodeURIComponent(g.rrule) : '');
    window.open(url, '_blank', 'noopener');
  }
  /* ================= Paylaşım ================= */
  // Bağlantı: <uygulama adresi>#s=<base64url(JSON)>. Veri adresin # sonrasında durur; GitHub Pages'e (sunucuya) gönderilmez.
  // Kaydın tamamı gider: tutar, dönem geçmişi, km, adet geçmişi; araç kaydıysa araç, kişisel kategorideyse kategori de.
  const SHARE_KEYS = ['cat', 'title', 'date', 'time', 'place', 'notes', 'detail', 'leadDays', 'auto', 'rep', 'rule', 'anchor', 'category',
    'start', 'cost', 'dot', 'periodKm', 'startKm', 'history', 'cycle'];
  const VEH_KEYS = ['id', 'name', 'plate', 'brand', 'model', 'year', 'yearlyKm', 'km', 'color', 'kmLog'];
  const b64u = str => { let b = ''; new TextEncoder().encode(str).forEach(c => b += String.fromCharCode(c)); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = str => new TextDecoder().decode(Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const pick = (o, keys) => { const r = {}; for (const k of keys) { const v = o[k]; if (v !== '' && v != null && v !== false && !(Array.isArray(v) && !v.length)) r[k] = v; } return r; };
  function sharePayload(it) {
    const o = { s: 1, id: it.id, ...pick(it, SHARE_KEYS) };
    const v = typeOf(it).car && vehicleById(it.vehicleId);
    if (v) o.veh = pick({ ...v, kmLog: (v.kmLog || []).slice(-50) }, VEH_KEYS);
    const c = o.category && !GROUPS[o.category] && catById(o.category);
    if (c) o.kcat = { id: c.id, name: c.name, color: c.color, icon: c.icon };
    return o;
  }
  function shareUrl(it) {
    const base = IS_WEB ? location.origin + location.pathname : (CFG.onlineUrl || '');
    return base + '#s=' + b64u(JSON.stringify(sharePayload(it)));
  }
  async function shareItem(id) {
    const it = itemById(id); if (!it) return;
    const ty = typeOf(it), ev = evalItem(it), name = it.title || ty.name, url = shareUrl(it);
    const when = ev.due ? fmtDate(ev.due) + (it.time ? ' ' + it.time : '') : '';
    const text = `${ty.emoji || '🔔'} ${name}${when ? ' — ' + when : ''}\n${t('Memora’da hatırlatıcı olarak eklemek için bağlantıya dokun:')}`;
    if (navigator.share) {
      try { await navigator.share({ title: name, text, url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    shareFallback(name, text, url);
  }
  /** Paylaşım menüsü olmayan tarayıcılar (çoğu masaüstü) için: bağlantı + WhatsApp / Telegram / e-posta. */
  function shareFallback(name, text, url) {
    const full = text + '\n' + url, enc = encodeURIComponent;
    const ov = subModal(t('Paylaş'), `<p style="margin:0 0 12px;color:var(--muted);line-height:1.55">${t('Bağlantıyı gönder; açan kişi hatırlatıcıyı tek dokunuşla kendi Memora’sına ekleyebilir.')}</p>
      <input type="text" class="share-url" readonly value="${esc(url)}">
      <div class="share-targets">
        <a class="btn" href="https://wa.me/?text=${enc(full)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="btn" href="https://t.me/share/url?url=${enc(url)}&text=${enc(text)}" target="_blank" rel="noopener">Telegram</a>
        <a class="btn" href="mailto:?subject=${enc(name)}&body=${enc(full)}">${t('E-posta')}</a>
      </div>`,
      `<button class="btn" data-r="0">${t('Kapat')}</button><button class="btn primary" data-r="copy">${icon('i-file')}${t('Bağlantıyı kopyala')}</button>`, 460);
    const inp = $('.share-url', ov); inp.addEventListener('focus', () => inp.select());
    ov.addEventListener('click', async e => {
      if (e.target.closest('.share-targets a')) { setTimeout(() => ov.remove(), 0); return; }
      const b = e.target.closest('[data-r]'); if (!b && e.target !== ov) return;
      if (b && b.dataset.r === 'copy') {
        try { await navigator.clipboard.writeText(url); } catch { inp.select(); document.execCommand('copy'); }
        toast(t('Bağlantı kopyalandı'));
      }
      ov.remove();
    });
  }
  /* Gelen veri doğrulanır: yalnızca bilinen alanlar, tür ve uzunluk sınırıyla alınır. */
  const sStr = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
  const sIso = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(parseISO(v)) ? v : '';
  const sNum = (v, max) => { const n = num(v); return n != null && n >= 0 && n <= max ? n : ''; };
  const sId = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : '';
  const sColor = v => typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : '';
  function sharedVehicle(p) {
    if (!p || typeof p !== 'object') return null;
    const v = {
      id: sId(p.id) || uid(), name: sStr(p.name, 60), plate: sStr(p.plate, 20), brand: sStr(p.brand, 40), model: sStr(p.model, 40),
      year: sNum(p.year, 2100), yearlyKm: sNum(p.yearlyKm, 500000), km: sNum(p.km, 5000000) || 0,
      color: sColor(p.color) || VCOLORS[S.data.vehicles.length % VCOLORS.length],
      kmLog: (Array.isArray(p.kmLog) ? p.kmLog : []).slice(-50).map(x => x && sIso(x.date) && sNum(x.km, 5000000) !== '' ? { date: x.date, km: +x.km } : null).filter(Boolean),
    };
    if (!v.name) v.name = v.plate || t('Araç {n}', { n: S.data.vehicles.length + 1 });
    return v;
  }
  /** Bu kişide aynı araç var mı? Önce kimlik, sonra plaka. */
  const plateKey = s => String(s || '').replace(/\s+/g, '').toLocaleUpperCase('tr');
  const matchVehicle = v => vehicleById(v.id) || (v.plate && S.data.vehicles.find(x => plateKey(x.plate) === plateKey(v.plate))) || null;
  const matchCategory = c => S.data.categories.find(x => x.id === c.id) || S.data.categories.find(x => x.name.toLocaleLowerCase('tr') === c.name.toLocaleLowerCase('tr')) || null;
  /** Gelen bağlantıyı { it, veh, kcat } yapar; it henüz kaydedilmemiş yeni bir hatırlatıcıdır. */
  function sharedToItem(p) {
    if (!p || typeof p !== 'object' || p.s !== 1) return null;
    const veh = sharedVehicle(p.veh);
    let cat = TYPES[p.cat] ? p.cat : 'g_diger';
    if (TYPES[cat].car && !veh) cat = 'g_diger';                 // araçsız araç kaydı: genel hatırlatıcı
    const ty = TYPES[cat], it = newItem(cat), n = Math.round(+(p.rep && p.rep.n));
    const kc = p.kcat && typeof p.kcat === 'object' && sStr(p.kcat.name, 40)
      ? { id: sId(p.kcat.id) || 'k_' + uid(), name: sStr(p.kcat.name, 40), color: sColor(p.kcat.color) || CAT_COLORS[0], icon: CAT_ICONS.includes(p.kcat.icon) ? p.kcat.icon : 'i-tag' } : null;
    Object.assign(it, {
      title: sStr(p.title, 120) || (TYPES[p.cat]?.car && !ty.car ? TYPES[p.cat].name : ''),
      date: sIso(p.date), time: typeof p.time === 'string' && /^\d{2}:\d{2}$/.test(p.time) ? p.time : '',
      place: sStr(p.place, 200), notes: sStr(p.notes, 1000), detail: sStr(p.detail, 200), dot: sStr(p.dot, 20),
      leadDays: sNum(p.leadDays, 365), auto: !!p.auto, rule: typeof p.rule === 'string' && /^\d{1,2}:-?\d:\d$/.test(p.rule) ? p.rule : '',
      category: kc ? kc.id : GROUPS[p.category] && p.category !== ty.group ? p.category : (TYPES[p.cat]?.car && !ty.car ? 'arac' : ''),
      start: ty.car ? sIso(p.start) || it.start : '', cost: sNum(p.cost, 1e9),
      periodKm: ty.usesKm ? sNum(p.periodKm, 1000000) : '', startKm: ty.usesKm ? sNum(p.startKm, 5000000) : '',
      vehicleId: ty.car ? veh.id : '', shareId: sId(p.id),
      history: (Array.isArray(p.history) ? p.history : []).slice(-200).map(h => h && typeof h === 'object' && sIso(h.start) ? {
        start: h.start, ...(sIso(h.due) ? { due: h.due } : {}), ...(sNum(h.cost, 1e9) !== '' ? { cost: +h.cost } : {}), ...(sNum(h.km, 5000000) !== '' ? { km: +h.km } : {}),
        ...(sStr(h.detail, 200) ? { detail: sStr(h.detail, 200) } : {}), closedAt: sIso(h.closedAt) || h.start } : null).filter(Boolean),
    });
    if (p.rep && UNIT[p.rep.u] && n > 0 && n < 1000) it.rep = { n, u: p.rep.u };
    const a = sIso(p.anchor); if (a) it.anchor = a;
    if (ty.cycle) { const c = p.cycle || {}; it.cycle = { dur: clamp(Math.round(+c.dur || 5), 1, 15), fert: c.fert !== false, avg: c.avg !== false }; it.auto = true; it.rep = { n: clamp(it.rep.n, CYC_MIN, CYC_MAX), u: 'd' }; }
    if (!it.date && !(+it.periodKm > 0)) return null;
    return { it, veh: ty.car ? veh : null, kcat: kc };
  }
  function readSharedLink() {
    const m = /^#s=([\w-]+)/.exec(location.hash); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    let sh = null;
    try { sh = sharedToItem(JSON.parse(unb64u(m[1]))); } catch { }
    if (!sh) { toast(t('Paylaşılan bağlantı okunamadı; eksik ya da bozuk olabilir.'), { warn: true }); return; }
    openSharedPreview(sh);
  }
  /** Araç ve kişisel kategoriyi bu kişinin verisine bağlar (varsa eşleştirir, yoksa ekler). */
  function attachShared({ it, veh, kcat }) {
    if (veh) {
      const m = matchVehicle(veh);
      if (m) { it.vehicleId = m.id; if (+veh.km > +(m.km || 0)) { m.km = veh.km; m.kmLog = [...(m.kmLog || []), { date: toISO(today()), km: veh.km }]; } }
      else { if (vehicleById(veh.id)) veh.id = uid(); S.data.vehicles.push(veh); it.vehicleId = veh.id; }
    }
    if (kcat) {
      const m = matchCategory(kcat);
      if (m) it.category = m.id; else { if (catById(kcat.id)) kcat.id = 'k_' + uid(); S.data.categories.push(kcat); it.category = kcat.id; }
    }
  }
  function openSharedPreview(sh) {
    const { it, veh, kcat } = sh;
    closeModal(); $$('.overlay.share-in').forEach(x => x.remove());
    const mine = it.shareId && S.data.items.find(x => x.id === it.shareId || x.shareId === it.shareId);
    const vm = veh && matchVehicle(veh), cm = kcat && matchCategory(kcat);
    // Önizlemede araç ve kategori görünsün diye geçici olarak eklenip hemen çıkarılır (kaydedilmez)
    const tmpV = veh && !vm ? (S.data.vehicles.push(veh), veh) : null, tmpC = kcat && !cm ? (S.data.categories.push(kcat), kcat) : null;
    const prevV = it.vehicleId, prevC = it.category;
    if (vm) it.vehicleId = vm.id; if (cm) it.category = cm.id;
    let card; try { card = cardHTML({ it, ev: evalItem(it) }, 0); }
    finally { if (tmpV) S.data.vehicles.splice(S.data.vehicles.indexOf(tmpV), 1); if (tmpC) S.data.categories.splice(S.data.categories.indexOf(tmpC), 1); it.vehicleId = prevV; it.category = prevC; }
    const notes = [];
    if (veh) notes.push(vm ? t('Sendeki <b>{x}</b> aracına bağlanacak.', { x: esc(vLabel(vm)) }) : t('<b>{x}</b> aracı sende yok; eklenince araçlarına da eklenir.', { x: esc(vLabel(veh)) }));
    if (kcat && !cm) notes.push(t('<b>{x}</b> kategorisi de eklenecek.', { x: esc(kcat.name) }));
    if (it.history.length) notes.push(typeOf(it).cycle ? t('{n} önceki adet kaydı da gelir.', { n: it.history.length }) : t('{n} önceki dönem kaydı da gelir.', { n: it.history.length }));
    const ov = subModal(t('Sana bir hatırlatıcı gönderildi'), `<p style="margin:0 0 12px;color:var(--muted);line-height:1.55">${t('Eklersen geri sayım ve uyarılar senin Memora’nda da çalışır. Gönderenin kaydıyla bağı yoktur; sonradan yapılan değişiklikler birbirine yansımaz.')}</p>
      <div class="share-preview">${card}</div>
      ${notes.length ? `<p class="share-note">${notes.join(' ')}</p>` : ''}
      ${mine ? `<p class="share-dup">${icon('i-alert')}<span>${t('Bu hatırlatıcı sende zaten var: <b>{x}</b>. Yine de eklersen ikinci bir kopya oluşur.', { x: esc(mine.title || typeOf(mine).name) })}</span></p>` : ''}`,
      `<button class="btn" data-r="0">${t('Vazgeç')}</button><button class="btn" data-r="edit">${icon('i-edit')}${t('Düzenleyip ekle')}</button><button class="btn primary" data-r="add">${icon('i-plus')}${t('Ekle')}</button>`, 520);
    ov.classList.add('share-in');
    $('.modal-foot', ov).style.flexWrap = 'wrap';
    $('[data-r="add"]', ov).focus();
    ov.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if (!b && e.target !== ov) return;
      ov.remove();
      const r = b ? b.dataset.r : '0';
      if (r === '0') return;
      attachShared(sh);                 // formda araç / kategori seçili gelsin diye "Düzenleyip ekle"de de önce bağlanır
      if (r === 'add') {
        S.data.items.push(it); save();
        if (S.view.mod !== 'active') S.view.mod = 'active';
        render();
        toast(evalItem(it).past ? t('Kaydedildi — tarihi geçtiği için Geçmiş’te') : t('Hatırlatıcı eklendi'));
      } else { if (veh || kcat) save(); openForm(it, { asNew: true }); }
    });
  }
  addEventListener('hashchange', () => { readSharedLink(); readMoveLink(); });

  function icsEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function buildIcs(items) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Berkay Celik//Memora//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Memora'];
    let n = 0;
    for (const it of items) {
      const g = calInfo(it); if (!g.ev.due || g.ev.past) continue; n++;
      L.push('BEGIN:VEVENT', `UID:${it.id}@takecare`, `DTSTAMP:${stamp}`,
        g.timed ? `DTSTART:${g.start}` : `DTSTART;VALUE=DATE:${g.start}`, g.timed ? `DTEND:${g.end}` : `DTEND;VALUE=DATE:${g.end}`,
        ...(g.rrule ? [g.rrule] : []), `SUMMARY:${icsEsc(g.summary)}`, `DESCRIPTION:${icsEsc(g.desc)}`,
        ...(it.place ? [`LOCATION:${icsEsc(it.place)}`] : []), 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(g.summary)}`, `TRIGGER:-P${Math.max(1, g.ev.lead)}D`, 'END:VALARM',
        ...(typeOf(it).car && g.ev.lead > 1 ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(g.summary)}`, 'TRIGGER:-P1D', 'END:VALARM'] : []),
        'END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return { text: L.join('\r\n'), n };
  }
  function exportIcs(items, name) {
    const { text, n } = buildIcs(items);
    if (!n) { toast(t('Tarihli aktif hatırlatıcı yok'), { warn: true }); return; }
    download(name, text, 'text/calendar;charset=utf-8');
    toast(t('{n} etkinlik .ics olarak indirildi', { n }));
  }
  function download(name, content, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: mime }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ================= Bildirimler ================= */
  function checkReminders(silentToast) {
    const list = activeAll().filter(x => x.ev.status === 'danger' || x.ev.status === 'warn').sort((a, b) => sortKey(a.ev) - sortKey(b.ev));
    if (!list.length) return;
    if (!silentToast) {
      const near = list.filter(x => x.ev.status === 'danger').length, soon = list.length - near;
      toast([near ? t('{n} hatırlatıcı çok yakın', { n: near }) : '', soon ? t('{n} hatırlatıcı yaklaşıyor', { n: soon }) : ''].filter(Boolean).join(', '), { warn: true, action: t('Göster'), onAction: () => setTab('active') });
    }
    if (!S.data.settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
    const key = 'takecare.notified', day = toISO(today());
    if (localStorage.getItem(key) === day) return;
    localStorage.setItem(key, day);
    const body = list.slice(0, 5).map(({ it, ev }) => { const v = vehicleById(it.vehicleId); return `• ${it.title || typeOf(it).name} (${v ? vLabel(v) : typeOf(it).short || typeOf(it).name}) — ${dayText(ev)}`; }).join('\n') + (list.length > 5 ? '\n' + t('+{n} hatırlatıcı daha', { n: list.length - 5 }) : '');
    try { new Notification(t('Memora hatırlatma'), { body, icon: 'assets/icon-192.png', tag: 'memora-daily' }); } catch (e) { console.warn(e); }
  }

  /* ================= Google Drive senkronu köprüsü (assets/sync.js ile) ================= */
  const LOCAL_SETTINGS = ['lastVehicle', 'syncBannerDismissed', 'lang'];
  const SYNC_UI = {
    local:      { icon: 'i-cloud-off',   get text() { return t('Yalnızca bu cihazda'); } },
    noload:     { icon: 'i-cloud-off',   get text() { return t('Senkron yüklenemedi — bu cihazda saklanıyor'); } },
    connecting: { icon: 'i-cloud',       get text() { return t('Google Drive ile eşitleniyor…'); } },
    signedout:  { icon: 'i-cloud-off',   get text() { return t('Drive’a bağlı değil — yalnızca bu cihazda'); } },
    expired:    { icon: 'i-cloud',       get text() { return t('Drive oturumu yenilenecek — herhangi bir yere dokunman yeterli'); } },
    synced:     { icon: 'i-cloud-check', get text() { return t('Google Drive ile eşit'); } },
    pending:    { icon: 'i-cloud',       get text() { return t('Değişiklikler Drive’a gönderilecek…'); } },
    offline:    { icon: 'i-cloud-off',   get text() { return t('Çevrimdışı — değişiklikler bağlantı gelince gönderilecek'); } },
    error:      { icon: 'i-alert',       get text() { return t('Senkron hatası'); } },
  };
  function paintSync() {
    const b = $('#sync-btn'); if (!b) return;
    const u = SYNC_UI[S.sync.state] || SYNC_UI.local;
    b.innerHTML = `${icon(u.icon)}<span class="sync-dot"></span>`;
    b.dataset.state = S.sync.state;
    b.title = (S.sync.note || u.text) + (S.sync.user ? `\n${S.sync.user.email}` : '');
  }
  function setSyncState(s) {
    const prev = S.sync.state;
    S.sync = { ...S.sync, note: '', ...s };
    paintSync(); refreshSettings();
    // Sayfayı yalnızca senkron durumuna bağlı içerik (uyarı şeridi, "Drive'a bağlan" düğmesi) gerçekten değiştiyse yeniden çiz.
    if (prev !== S.sync.state) {
      const key = st => { const keep = S.sync.state; S.sync.state = st; const k = bannerHTML() + (st === 'signedout'); S.sync.state = keep; return k; };
      if (key(prev) !== key(S.sync.state)) render();
    }
  }
  /** Drive’dan gelen veriyi uygular; yalnızca bu cihaza ait ayarlar korunur. */
  function applyRemote(d) {
    const keep = Object.fromEntries(LOCAL_SETTINGS.map(k => [k, S.data.settings[k]]));
    const next = normalize({ ...d, settings: { ...(d.settings || {}), ...keep } });
    const sig = x => JSON.stringify([x.vehicles, x.items, x.categories, x.settings]);
    if (sig(next) === sig(S.data)) return;
    next.updatedAt = Date.now();
    S.data = next; saveLocal(); render(); refreshSettings();
  }
  const fmtAgo = ts => { if (!ts) return ''; const s = Math.round((Date.now() - ts) / 1000); return s < 60 ? t('az önce') : s < 3600 ? t('{n} dk önce', { n: Math.round(s / 60) }) : new Date(ts).toLocaleString(LOC(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };

  /* ---- Yerel (file://) sürümden online sürüme veri aktarımı ----
   * Dosyadan açılan sürüm verisini file:// kaynağının localStorage'ında tutar; online sürüm buna erişemez.
   * "Verilerimi online sürüme taşı" online sürümü yeni pencerede açar, veriyi postMessage ile yalnızca o adrese gönderir. */
  function moveOnline() {
    if (!ONLINE_URL) return;
    const w = window.open(ONLINE_URL + (ONLINE_URL.includes('?') ? '&' : '?') + 'from=local', 'memora-online');
    if (!w) { toast(t('Pencere açılamadı. Bunun yerine Ayarlar → Yedek indir ile dosya olarak taşıyabilirsin.'), { warn: true }); return; }
    const onMsg = e => {
      if (e.origin !== ONLINE_ORIGIN || e.source !== w) return;
      if (e.data?.type === 'takecare:ready') w.postMessage({ type: 'takecare:data', data: S.data }, ONLINE_ORIGIN);
      if (e.data?.type === 'takecare:done') { removeEventListener('message', onMsg); toast(t('Veriler online sürüme aktarıldı. Buradaki kopya silinmedi, yedek olarak duruyor.')); }
    };
    addEventListener('message', onMsg);
  }
  const byId = (a, b) => { const m = new Map(a.map(x => [x.id, x])); b.forEach(x => m.set(x.id, x)); return [...m.values()]; };
  function receiveHandoff() {
    if (!IS_WEB || !window.opener || !/[?&]from=local\b/.test(location.search)) return;
    history.replaceState(null, '', location.pathname);
    const onMsg = async e => {
      if (e.source !== window.opener || e.data?.type !== 'takecare:data') return;
      removeEventListener('message', onMsg);
      const fd = e.data.data;
      if (!fd || !Array.isArray(fd.items)) return;
      if (!await mergeIncoming(fd, 'Bilgisayardaki sürümden <b>{x}</b> geldi.', 'takecare.backup.handoff')) return;
      try { window.opener.postMessage({ type: 'takecare:done' }, '*'); } catch { }
    };
    addEventListener('message', onMsg);
    // file:// kaynağının origin'i "null" olduğundan hedef '*'; mesaj yalnızca hazır sinyalidir, veri içermez
    window.opener.postMessage({ type: 'takecare:ready' }, '*');
  }

  /** Dışarıdan gelen tam veriyi (eski sürüm, eski adres) onay alıp mevcut veriyle kayıt bazında birleştirir. */
  async function mergeIncoming(fd, introKey, backupKey) {
    const fv = Array.isArray(fd.vehicles) ? fd.vehicles : [];
    const has = S.data.vehicles.length || S.data.items.length;
    const ok = await confirmBox(t(introKey, { x: t('{n} hatırlatıcı', { n: fd.items.length }) + (fv.length ? ', ' + t('{n} araç', { n: fv.length }) : '') }) + ' ' +
      (has ? t('Bu cihazda zaten veri var; gelen veriler bunlarla <b>birleştirilecek</b> (aynı kayıtlarda gelen sürüm geçerli olur).') : t('Bu cihaza alınsın mı?')) +
      '<br><br>' + t('Sonrasında Google Drive’a bağladığında oraya kopyalanıp doğrulanacak. Eski sürümdeki veriler silinmez.'), { ok: t('Aktar'), title: t('Veri aktarımı') });
    if (!ok) return false;
    try { localStorage.setItem(backupKey, JSON.stringify({ at: new Date().toISOString(), data: S.data })); } catch { }
    const inc = normalize(fd);
    S.data = normalize({ ...S.data, vehicles: byId(S.data.vehicles, inc.vehicles), items: byId(S.data.items, inc.items), categories: byId(S.data.categories, inc.categories),
      settings: { ...S.data.settings, theme: fd.settings?.theme || S.data.settings.theme, notify: fd.settings?.notify ?? S.data.settings.notify, lang: S.data.settings.lang || fd.settings?.lang } });
    applyLang(S.data.settings.lang);
    save(); render();
    if (window.TCSync?.live) window.TCSync.verify('import');
    else toast(t('Veriler alındı. Cihazlar arası senkron için Google Drive’a bağlan.'), { action: t('Bağlan'), onAction: () => window.TCSync?.signIn() });
    return true;
  }

  /* ================= Adres taşıma ================= */
  // 3.6.0: uygulama berquai.github.io/memora → memora.berkaycelik.net adresine taşındı. Tarayıcılar veriyi adrese göre ayrı tutar;
  // eski adreste kalan taşıma sayfası (berquai.github.io/memora-tasi, aynı köken) cihazdaki veriyi okuyup #move= ile buraya getirir.
  // Veri adresin # sonrasında taşınır; hiçbir sunucuya gönderilmez.
  const OLD_ORIGIN = 'https://berquai.github.io';
  const MOVE_PAGE = OLD_ORIGIN + '/memora-tasi/';
  const showMoveLink = () => IS_WEB && location.origin !== OLD_ORIGIN;
  async function decodeMove(str) {
    const bin = Uint8Array.from(atob(str.slice(1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    if (str[0] === 'j') return JSON.parse(new TextDecoder().decode(bin));
    if (str[0] === 'z') return JSON.parse(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
    throw new Error('format');
  }
  async function readMoveLink() {
    const m = /^#move=([\w-]+)/.exec(location.hash); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    let fd = null; try { fd = await decodeMove(m[1]); } catch { }
    if (!fd || !Array.isArray(fd.items)) { toast(t('Taşıma bağlantısı okunamadı; eski adresteki taşıma sayfasını yeniden aç.'), { warn: true }); return; }
    await mergeIncoming(fd, 'Eski adresteki Memora’dan <b>{x}</b> geldi.', 'takecare.backup.move');
  }

  function importJson() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      try {
        const fd = JSON.parse(await f.text());
        if (!fd || (!Array.isArray(fd.items) && !Array.isArray(fd.vehicles))) throw new Error(t('Geçerli bir Memora / TakeCar-e yedeği değil'));
        const n = Array.isArray(fd.items) ? fd.items.length : 0, nv = Array.isArray(fd.vehicles) ? fd.vehicles.length : 0;
        if ((S.data.items.length || S.data.vehicles.length) && !await confirmBox(t('Yedekteki veriler ({n} hatırlatıcı, {v} araç) mevcut verilerin yerini alacak{d}. Devam edilsin mi?', { n, v: nv, d: window.TCSync?.live ? t(' — Drive’da ve diğer cihazlarında da') : '' }), { ok: t('Yükle') })) return;
        try { localStorage.setItem('takecare.backup.import', JSON.stringify({ at: new Date().toISOString(), data: S.data })); } catch { }
        const keep = Object.fromEntries(LOCAL_SETTINGS.map(k => [k, S.data.settings[k]]));
        S.data = normalize({ ...fd, settings: { ...(fd.settings || {}), ...keep } });
        if (S.data.vehicles.length === 1) S.view.vehicle = S.data.vehicles[0].id;
        save(); closeModal(); render();
        if (window.TCSync?.live) window.TCSync.verify('import');
        else toast(t('Yedek yüklendi'));
      } catch (e) { toast(t('Yüklenemedi: ') + e.message, { warn: true }); }
    };
    inp.click();
  }

  /* ================= Ayarlar & Hakkında ================= */
  let settingsOv = null;
  function refreshSettings() { if (settingsOv && document.body.contains(settingsOv)) drawSettings(settingsOv); }
  function drawSettings(ov) {
    const st = S.data.settings;
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    const sy = S.sync, u = sy.user, ui = SYNC_UI[sy.state] || SYNC_UI.local;
    const p = t => `<p class="muted" style="font-size:13px;margin:0 0 10px;line-height:1.5">${t}</p>`;
    let syncBox;
    if (sy.state === 'local') {
      syncBox = !IS_WEB
        ? p(t('Bu sürüm bilgisayardaki dosyadan açıldı; Google Drive senkronu yalnızca online sürümde çalışır.')) + (ONLINE_URL ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">${S.data.items.length ? `<button class="btn sm primary" data-s="move-online">${icon('i-upload')}${t('Verilerimi online sürüme taşı')}</button>` : ''}<a class="btn sm" href="${esc(ONLINE_URL)}">${t('Online sürümü aç')}</a></div>` : '')
        : p(t('Drive senkronu yapılandırılmamış. Veriler yalnızca bu cihazda saklanıyor.'));
    } else if (!u) {
      syncBox = p(sy.state === 'noload' ? esc(sy.error) : t('Google Drive’ına bağlarsan hatırlatıcıların <b>kendi Drive’ındaki</b> tek bir dosyada saklanır; aynı hesapla bağladığın her cihazda kendiliğinden görünür. Uygulamanın sunucusu yok, verilerini geliştirici dahil kimse görmez. İnternet yokken de çalışır, bağlantı gelince eşitler.'))
        + (sy.state === 'signedout' ? `<button class="btn sm primary" data-s="sign-in" style="margin-bottom:10px">${icon('i-google')}${t('Google Drive’a bağlan')}</button>` : '');
    } else {
      syncBox = `<div class="vrow sync-row" data-state="${sy.state}" style="margin-bottom:10px">
          ${u.photo ? `<img class="avatar" src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : icon('i-cloud')}
          <div class="grow"><div class="t">${esc(u.name || u.email)}</div><div class="s">${esc(u.email)}</div>
          <div class="s sync-status">${icon(ui.icon)}${esc(sy.note || ui.text)}${sy.state === 'synced' && sy.lastSync ? ` · ${fmtAgo(sy.lastSync)}` : ''}</div></div>
          <button class="btn sm" data-s="sync-now" title="${t('Drive’daki dosyayla karşılaştır')}">${icon('i-refresh')}${t('Şimdi doğrula')}</button>
          <button class="btn sm ghost" data-s="sign-out">${t('Bağlantıyı kes')}</button></div>`
        + (sy.error && sy.state === 'error' ? p(`<span style="color:var(--danger)">${esc(sy.error)}</span>`) : '')
        + (sy.state === 'connecting' && sy.error ? p(esc(sy.error)) : '');
    }
    $('.modal-body', ov).innerHTML = `
      <div class="lang-row"><div><b>${t('Dil')}</b><div class="muted">${t('Türkçe ve İngilizce arasında anında geçiş')}</div></div>${langSwitchHTML()}</div>
      <div class="guide-row"><button class="btn sm" data-act="guide">${icon('i-book')}${t('Kullanım kılavuzu')}</button></div>
      <div class="sub-h">${icon('i-cloud')} ${t('Senkronizasyon')}</div>
      ${syncBox}

      <div class="sub-h">${icon('i-palette')} ${t('Tema')}</div>
      <div class="theme-grid">${THEMES.map(t => `<button class="theme-opt ${st.theme === t.id ? 'active' : ''}" data-theme-id="${t.id}">
        <div class="theme-prev" style="background:${t.p[0]}"><i style="background:${t.p[1]};height:60%"></i><i style="background:${t.p[2]};height:100%"></i><i style="background:${t.p[1]};height:40%"></i></div><b>${t.name}</b></button>`).join('')}</div>

      <div class="sub-h">${icon('i-car')} ${t('Araçlar')}</div>
      ${p(S.data.vehicles.length ? t('{n} araç kayıtlı. Araç hatırlatıcıları ve giderleri Kategoriler → Araç bölümünde.', { n: S.data.vehicles.length }) : t('Muayene, sigorta, MTV ve bakım gibi tarihleri takip etmek için araç ekleyebilirsin.'))}
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${S.data.vehicles.length ? `<button class="btn sm" data-s="vehicles">${icon('i-gear')}${t('Araçları yönet')}</button><button class="btn sm" data-s="expenses">${icon('i-chart')}${t('Araç giderleri')}</button>` : `<button class="btn sm" data-s="add-vehicle">${icon('i-plus')}${t('Araç ekle')}</button>`}
      </div>

      <div class="sub-h">${t('Manuel yedek')}</div>
      ${p(t('Senkrondan bağımsız, elle alınan JSON yedeği. Dışa aktardığın dosyayı istediğin yerde (ör. Drive) saklayabilir, gerekirse içe aktarabilirsin. Eski TakeCar-e yedekleri de yüklenebilir.'))}
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn sm" data-s="export">${icon('i-download')}${t('Dışa aktar (yedek indir)')}</button>
        <button class="btn sm" data-s="import">${icon('i-upload')}${t('İçe aktar (yedekten yükle)')}</button>
        ${showMoveLink() ? `<a class="btn sm" href="${MOVE_PAGE}">${icon('i-refresh')}${t('Eski adresten taşı')}</a>` : ''}
      </div>

      <div class="sub-h">${t('Bildirimler')}</div>
      <label class="check"><input type="checkbox" id="s-notify" ${st.notify ? 'checked' : ''}>${t('Uygulama açıldığında yaklaşan tarihler için bildirim göster (günde bir kez)')}</label>
      <div style="display:flex;gap:8px;margin-top:10px;align-items:center;flex-wrap:wrap">
        ${perm === 'default' ? `<button class="btn sm primary" data-s="perm">${icon('i-bell')}${t('Bildirim izni ver')}</button>` : ''}
        ${perm === 'granted' ? `<button class="btn sm" data-s="test">${icon('i-bell')}${t('Test bildirimi')}</button><span class="muted" style="font-size:12px">${t('İzin verildi')}</span>` : ''}
        ${perm === 'denied' ? `<span class="muted" style="font-size:12px">${t('Bildirim izni tarayıcıda engellenmiş. Adres çubuğundaki site ayarlarından açabilirsin.')}</span>` : ''}
        ${perm === 'unsupported' ? `<span class="muted" style="font-size:12px">${t('Bu tarayıcı bildirimleri desteklemiyor.')}</span>` : ''}
      </div>

      <div class="sub-h">${t('Google Takvim')}</div>
      <p class="muted" style="font-size:13px;line-height:1.6;margin:0 0 10px">${t('GCAL_HELP')}</p>
      <button class="btn sm" data-s="ics">${icon('i-cal')}${t('Tüm aktif hatırlatıcıları .ics olarak indir')}</button>

      <div class="sub-h">${t('Tehlikeli bölge')}</div>
      <button class="btn sm danger" data-s="reset">${icon('i-trash')}${t('Tüm verileri sıfırla')}</button>`;
  }
  function openSettings() {
    settingsOv = openModal({
      title: t('Ayarlar'), body: '',
      onMount(ov) {
        drawSettings(ov);
        ov.addEventListener('change', e => { if (e.target.id === 's-notify') { S.data.settings.notify = e.target.checked; save(); } });
        ov.addEventListener('click', async e => {
          const th = e.target.closest('[data-theme-id]');
          if (th) { S.data.settings.theme = th.dataset.themeId; save(); applyTheme(); drawSettings(ov); return; }
          const b = e.target.closest('[data-s]'); if (!b) return;
          switch (b.dataset.s) {
            case 'sign-in': return window.TCSync?.signIn();
            case 'sign-out': return window.TCSync?.signOut();
            case 'sync-now': return window.TCSync?.verify('manual');
            case 'move-online': return moveOnline();
            case 'vehicles': return openVehicles();
            case 'expenses': return openExpenses();
            case 'add-vehicle': return openVehicleForm();
            case 'export': return download(`memora-yedek-${toISO(today())}.json`, JSON.stringify(S.data, null, 2), 'application/json');
            case 'import': return importJson();
            case 'perm': await Notification.requestPermission(); drawSettings(ov); return;
            case 'test': try { new Notification('Memora', { body: t('Bildirimler çalışıyor 💜'), icon: 'assets/icon-192.png' }); } catch (err) { toast(t('Bildirim gösterilemedi'), { warn: true }); } return;
            case 'ics': return exportIcs(S.data.items, 'memora-hatirlaticilar.ics');
            case 'reset':
              if (!await confirmBox(t('Tüm hatırlatıcılar, kategoriler, araçlar ve geçmiş silinecek{d}. Bu işlem geri alınamaz; istersen önce Dışa aktar ile yedek al.', { d: window.TCSync?.live ? t(' — <b>Drive’da ve senkronlu tüm cihazlarında da</b>') : '' }), { ok: t('Her şeyi sil'), danger: true })) return;
              try { localStorage.setItem('takecare.backup.reset', JSON.stringify({ at: new Date().toISOString(), data: S.data })); } catch { }
              S.data = { ...defaultData(), settings: { ...defaultData().settings, theme: S.data.settings.theme, lang: S.data.settings.lang, syncBannerDismissed: S.data.settings.syncBannerDismissed } }; save(); closeModal(); render(); toast(t('Tüm veriler silindi')); return;
          }
        });
      },
    });
  }

  function openAbout() {
    openModal({
      title: t('Hakkında'),
      body: `<div class="about">
        <img class="logo-xl" src="assets/icon.svg?v=4" alt="${t('Memora simgesi')}">
        <h2 class="brand-word">memora</h2>
        <div class="ver">${t('Sürüm')} ${APP.version}</div>
        <div class="about-actions"><button class="btn primary" data-act="guide">${icon('i-book')}${t('Kullanım kılavuzu')}</button>${langSwitchHTML()}</div>
        <p>${t('ABOUT_P')}</p>
        <div class="feat">
          <div>${icon('i-bell')}${t('Geri sayımlı hatırlatıcılar')}</div>
          <div>${icon('i-refresh')}${t('Otomatik tekrar')}</div>
          <div>${icon('i-tag')}${t('Kendi kategorilerin')}</div>
          <div>${icon('i-history')}${t('Süresi dolanlar için Geçmiş')}</div>
          <div>${icon('i-car')}${t('Araç takibi, km’ye göre bakım')}</div>
          <div>${icon('i-chart')}${t('Araç gider raporu')}</div>
          <div>${icon('i-cal')}${t('Google Takvim entegrasyonu')}</div>
          <div>${icon('i-cloud-check')}${t('Cihazlar arası senkron')}</div>
          <div>${icon('g-dongu')}${t('Adet döngüsü takibi')}</div>
          <div>${icon('i-palette')}${t('6 farklı tema')}</div>
        </div>
        <div class="dev">${t('ABOUT_DEV')}</div>
        <div class="iletisim">
          <div><b>${t('Her türlü geri bildirim beni mutlu eder')}</b>
            <span>${t('Görüşünü, önerini ya da fark ettiğin bir hatayı paylaşırsan uygulamayı birlikte daha iyi hâle getirebiliriz.')}</span></div>
          <span class="iletisim-btns"><a class="btn primary" href="https://www.instagram.com/berkay.celik52/" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>@berkay.celik52</a>
          <a class="btn" href="mailto:info@berkaycelik.net"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>info@berkaycelik.net</a></span>
        </div>
        <p style="font-size:12px;margin-top:14px">© ${Math.max(APP.year, today().getFullYear())} Berkay Çelik · ${t('Tüm hakları saklıdır.')} · <a href="gizlilik.html" target="_blank" rel="noopener">${t('Gizlilik Politikası')}</a></p>
      </div>`,
    });
  }

  /* ================= Kullanım kılavuzu (içerik: assets/guide.js) ================= */
  let guideOv = null;
  function openGuide(sec) {
    const G = (window.MEMORA_GUIDE || {})[LANG] || (window.MEMORA_GUIDE || {}).tr || [];
    guideOv = openModal({
      title: t('Kullanım kılavuzu'), wide: true,
      body: `<div class="guide">
        <div class="guide-top">${langSwitchHTML()}<span class="muted">${t('Sürüm')} ${APP.version}</span></div>
        <nav class="guide-toc">${G.map((x, i) => `<button data-gsec="${i}">${x.icon ? icon(x.icon) : ''}<span>${x.title}</span></button>`).join('')}</nav>
        ${G.map((x, i) => `<section class="guide-sec" id="gsec-${i}"><h3>${x.icon ? icon(x.icon) : ''}${x.title}</h3>${x.html}</section>`).join('')}
      </div>`,
      foot: `<button class="btn primary" data-close>${t('Kapat')}</button>`,
      onMount(ov) {
        ov.addEventListener('click', e => {
          const b = e.target.closest('[data-gsec]'); if (!b) return;
          ov.dataset.sec = b.dataset.gsec;
          $('#gsec-' + b.dataset.gsec, ov)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      },
    });
    if (sec != null) { guideOv.dataset.sec = sec; setTimeout(() => $('#gsec-' + sec, guideOv)?.scrollIntoView({ block: 'start' }), 0); }
  }

  /* ================= Olaylar ================= */
  function itemMenu(el, it) {
    const id = it.id, ty = typeOf(it), loop = isLoop(it);
    const items = [];
    if (ty.car) items.push({ icon: 'i-refresh', label: t('Yeni döneme geçir'), run: () => openRenew(id) }, { icon: 'i-history', label: t('Dönemler ve harcamalar'), run: () => openHistory(id) });
    if (ty.cycle) items.push({ icon: 'i-check', label: t('Adet başladı'), run: () => cycleStart(id) }, { icon: 'i-history', label: t('Adet geçmişi'), run: () => openCycleHistory(id) });
    items.push(
      ...(ty.cycle ? [] : [{ icon: 'i-refresh', label: loop ? t('Tekrarı kapat') : t('Tekrarı aç'), run: () => toggleLoop(id) }]),
      { icon: 'i-share', label: t('Paylaş'), run: () => shareItem(id) },
      { icon: 'i-cal', label: t("Google Takvim'e ekle"), run: () => openGcal(id) },
      { icon: 'i-download', label: t('.ics dosyası indir'), run: () => exportIcs([it], `memora-${it.cat}.ics`) },
      { icon: 'i-edit', label: t('Düzenle'), run: () => openForm(it) },
      '-',
      { icon: 'i-trash', label: t('Sil'), danger: true, run: () => deleteItem(id) },
    );
    openMenu(el, items);
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    const id = el.dataset.id;
    switch (el.dataset.act) {
      case 'about': return openAbout();
      case 'guide': return openGuide();
      case 'new': return openForm(null, { type: el.dataset.type, category: el.dataset.cat });
      case 'tab': return setTab(el.dataset.v);
      case 'sel-cat': S.view.cat = id; S.view.filter = 'all'; S.view.q = ''; render(); return scrollTo({ top: 0 });
      case 'cats-home': S.view.cat = ''; S.view.q = ''; render(); return scrollTo({ top: 0 });
      case 'new-cat': return editCategory(null).then(c => { if (c) { S.view.cat = c.id; render(); } });
      case 'edit-cat': return editCategory(catById(id));
      case 'expenses': return openExpenses();
      case 'vehicles': return openVehicles();
      case 'settings': return openSettings();
      case 'add-vehicle': return openVehicleForm();
      case 'edit-vehicle': return openVehicleForm(vehicleById(id));
      case 'km': return openKm(id);
      case 'renew': return openRenew(id);
      case 'cal': return openGcal(id);
      case 'loop': return toggleLoop(id);
      case 'cycle-start': return cycleStart(id);
      case 'clear-past': return clearPast();
      case 'edit': { const it = itemById(id); return it && openForm(it); }
      case 'sel-vehicle': S.view.vehicle = id; S.data.settings.lastVehicle = id; saveLocal(); return render();
      case 'filter': S.view.filter = el.dataset.v; return render();
      case 'grp': S.open.cats[id] = !S.open.cats[id]; return renderGrid();
      case 'row': S.open.items[id] = !S.open.items[id]; return renderGrid();
      case 'sync': return ((S.sync.state === 'signedout' || S.sync.state === 'expired') && window.TCSync?.available) ? window.TCSync.signIn() : openSettings();
      case 'sign-in': return window.TCSync?.signIn();
      case 'move-online': return moveOnline();
      case 'import-json': return importJson();
      case 'dismiss-banner': S.data.settings.syncBannerDismissed = true; saveLocal(); return render();
      case 'menu': { const it = itemById(id); return it && itemMenu(el, it); }
    }
  });
  document.addEventListener('input', e => { if (e.target.id === 'q') { S.view.q = e.target.value; renderGrid(); } });
  document.addEventListener('change', e => { if (e.target.matches('[data-lang-toggle]')) setLang(e.target.checked ? 'en' : 'tr'); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (menuEl) return closeMenu();
      const c = $$('.overlay.confirm').pop(); if (c) { c.querySelector('[data-r="0"]').click(); return; }
      if ($('#modal-root').innerHTML) return closeModal();
    }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if (!typing && !$('#modal-root').innerHTML && !$('.overlay.confirm')) {
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openForm(null); }
      if (e.key === '/') { e.preventDefault(); $('#q')?.focus(); }
      if (e.key === '?') { e.preventDefault(); openGuide(); }
    }
  });

  /* ================= Başlangıç ================= */
  async function init() {
    S.data = loadLocal();
    if (!S.data.settings.lang) S.data.settings.lang = defaultLang();
    applyLang(S.data.settings.lang);
    S.view.vehicle = S.data.settings.lastVehicle || 'all';
    if (S.data.vehicles.length === 1 && S.view.vehicle === 'all') S.view.vehicle = S.data.vehicles[0].id;
    render();
    paintSync();
    receiveHandoff();
    readSharedLink();
    readMoveLink();
    if (IS_WEB && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
    setInterval(tick, 1000);
    setInterval(() => checkReminders(true), 3600 * 1000);
    setInterval(() => { if (S.sync.state === 'synced') refreshSettings(); }, 30000);
    setTimeout(() => checkReminders(false), 800);
  }
  init();

  // Senkron modülü (sync.js) ve geliştirme / test için
  window.Memora = {
    S, render, evalItem, APP, migrateItem, occurrence,
    getData: () => clone(S.data),
    applyRemote, setSyncState, toast, confirmBox, chooseBox, t, setLang,
    missing: () => [...MISSING],
  };
})();
