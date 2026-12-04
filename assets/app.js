/*
 * TakeCar-e — Araç tarih, km ve masraf takibi
 * Berkay Çelik tarafından geliştirilmiştir.
 */
'use strict';
(() => {
  const APP = { name: 'TakeCar-e', version: '2.3.4', author: 'Berkay Çelik', year: 2026 };
  const LS_KEY = 'takecare.data';
  const CFG = window.TAKECARE_CONFIG || {};
  const IS_WEB = /^https?:$/.test(location.protocol);
  const ONLINE_URL = CFG.onlineUrl || '';
  const ONLINE_ORIGIN = ONLINE_URL ? new URL(ONLINE_URL).origin : '';

  /* ================= Kategoriler ================= */
  const CATS = {
    mtv:        { name: 'Motorlu Taşıt Vergisi', icon: 'c-mtv',       color: '#7c5cff', months: 6,   lead: 15, mtv: true,
                  hint: 'MTV her yıl iki taksitte ödenir: 1. taksit Ocak, 2. taksit Temmuz sonuna kadar. Son tarih otomatik hesaplanır.' },
    muayene:    { name: 'Araç Muayenesi',        icon: 'c-muayene',   color: '#0ea5e9', months: 24,  lead: 30,
                  hint: 'Hususi otomobillerde ilk muayene 3 yıl sonra, ardından 2 yılda bir yapılır.' },
    trafik:     { name: 'Zorunlu Trafik Sigortası', icon: 'c-trafik', color: '#ff7a00', months: 12,  lead: 15 },
    kasko:      { name: 'Kasko',                 icon: 'c-kasko',     color: '#e5484d', months: 12,  lead: 15 },
    bakim:      { name: 'Periyodik Bakım',       icon: 'c-bakim',     color: '#12a46b', months: 12,  lead: 20, km: 15000, usesKm: true,
                  hint: 'Süre veya kilometre — hangisi önce dolarsa o esas alınır. Km tahmini için aracın km bilgisini güncel tut.' },
    lastik_yaz: { name: 'Yazlık Lastik',         icon: 'c-lastik',    color: '#f59e0b', months: 0,   lead: 45, tire: true,
                  hint: 'DOT kodunun son 4 hanesi üretim haftası ve yılıdır (ör. 2423 → 2023, 24. hafta). Lastikler genelde 5–6 yılda yenilenir.' },
    lastik_kis: { name: 'Kışlık Lastik',         icon: 'c-kislastik', color: '#38bdf8', months: 0,   lead: 45, tire: true,
                  hint: 'DOT kodunun son 4 hanesi üretim haftası ve yılıdır. Kışlık lastikler genellikle Aralık–Nisan arasında kullanılır.' },
    aku:        { name: 'Akü',                   icon: 'c-aku',       color: '#94a3b8', months: 0,   lead: 30,
                  hint: 'Akü ömrü kullanıma göre genellikle 3–5 yıldır. Garanti bitiş tarihini son tarih olarak girebilirsin.' },
    yangin:     { name: 'Yangın Söndürücü',      icon: 'c-yangin',    color: '#ef4444', months: 12,  lead: 15,
                  hint: 'Tüp üzerindeki dolum / kontrol tarihini takip et.' },
    ilkyardim:  { name: 'İlk Yardım Çantası',    icon: 'c-ilkyardim', color: '#10b981', months: 0,   lead: 30,
                  hint: 'Çanta içindeki malzemelerin en erken son kullanma tarihini gir.' },
    ehliyet:    { name: 'Ehliyet Yenileme',      icon: 'c-ehliyet',   color: '#6366f1', months: 120, lead: 60 },
    hgs:        { name: 'HGS / OGS',             icon: 'c-hgs',       color: '#14b8a6', months: 0,   lead: 15 },
    diger:      { name: 'Diğer',                 icon: 'c-diger',     color: '#64748b', months: 12,  lead: 15 },
    /* ---- Diğer hatırlatıcılar (araçtan bağımsız) ----
     * rep: varsayılan tekrar (ay; 12 = her yıl, 0 = tek seferlik). who: başlık alanının etiketi.
     * time/place: saat ve yer alanları gösterilsin mi. nth: yıllık tekrarda kaçıncı yıl olduğu yazılsın mı. */
    g_dogum:     { gen: true, name: 'Doğum Günü',        short: 'Doğum günü', icon: 'g-dogum',     color: '#ec4899', lead: 7,  rep: 12, emoji: '🎂', nth: 'yaş',
                   who: 'Kimin doğum günü?', ph: 'ör. Ayşe', blankDate: true,
                   hint: 'Doğum yılını biliyorsan gir, kaç yaşına gireceği kartta görünür. Bilmiyorsan bu yılı seçmen yeterli.' },
    g_yildonumu: { gen: true, name: 'Yıldönümü',         short: 'Yıldönümü',  icon: 'g-yildonumu', color: '#e5484d', lead: 14, rep: 12, emoji: '💍', nth: 'yıl',
                   who: 'Ne yıldönümü?', ph: 'ör. Evlilik yıldönümümüz', blankDate: true,
                   hint: 'İlk günün tarihini (ör. evlilik tarihi) gir; her yıl kendiliğinden tekrarlanır ve kaçıncı yıl olduğu hesaplanır.' },
    g_davet:     { gen: true, name: 'Davet / Etkinlik',  short: 'Etkinlik',   icon: 'g-davet',     color: '#7c5cff', lead: 3,  rep: 0,  emoji: '🎉', time: true, place: true,
                   who: 'Etkinlik', ph: 'ör. Ali ile Zeynep’in düğünü' },
    g_ozel:      { gen: true, name: 'Özel Gün',          short: 'Özel gün',   icon: 'g-ozel',      color: '#f59e0b', lead: 7,  rep: 12, emoji: '⭐', presets: true,
                   who: 'Özel gün', ph: 'ör. Anneler Günü',
                   hint: 'Hazır günlerden birini seçersen tarih otomatik dolar; Anneler / Babalar Günü gibi her yıl değişen günler de doğru hesaplanır.' },
    g_odeme:     { gen: true, name: 'Ödeme / Abonelik',  short: 'Ödeme',      icon: 'g-odeme',     color: '#14b8a6', lead: 3,  rep: 1,  emoji: '💳',
                   who: 'Ne ödemesi?', ph: 'ör. İnternet faturası' },
    g_saglik:    { gen: true, name: 'Sağlık / Randevu',  short: 'Randevu',    icon: 'g-saglik',    color: '#10b981', lead: 2,  rep: 0,  emoji: '🩺', time: true, place: true,
                   who: 'Randevu', ph: 'ör. Diş hekimi kontrolü' },
    g_diger:     { gen: true, name: 'Diğer',             short: 'Hatırlatıcı', icon: 'g-diger',    color: '#64748b', lead: 3,  rep: 0,  emoji: '🔔', time: true, place: true,
                   who: 'Başlık', ph: 'ör. Pasaport yenileme' },
  };
  const CAR_CATS = Object.entries(CATS).filter(([, c]) => !c.gen);
  const GEN_CATS = Object.entries(CATS).filter(([, c]) => c.gen);
  const isGen = it => !!CATS[it?.cat]?.gen;
  const REPEATS = [[0, 'Tek seferlik'], [1, 'Her ay'], [3, '3 ayda bir'], [6, '6 ayda bir'], [12, 'Her yıl']];
  const repeatText = m => (REPEATS.find(r => r[0] === +m) || [0, `${m} ayda bir`])[1];
  /* Özel gün hazır listesi. rule: "ay:hafta:gün" → o ayın n. haftasının günü (0 = pazar); her yıl yeniden hesaplanır. */
  const PRESETS = [
    { t: 'Yılbaşı', md: '01-01' },
    { t: 'Sevgililer Günü', md: '02-14' },
    { t: 'Dünya Kadınlar Günü', md: '03-08' },
    { t: 'Anneler Günü', rule: '5:2:0' },
    { t: 'Babalar Günü', rule: '6:3:0' },
    { t: 'Öğretmenler Günü', md: '11-24' },
  ];
  const PERIODS = [0, 1, 3, 6, 12, 24, 36, 48, 60, 72, 120];
  const VCOLORS = ['#2f6bff', '#00b3a4', '#ff7a00', '#e5484d', '#7c5cff', '#12a46b', '#f59e0b', '#ec4899', '#64748b'];
  const THEMES = [
    { id: 'system', name: 'Sistem',  p: ['linear-gradient(90deg,#eef1f6 50%,#0d1117 50%)', '#8b96ad', '#2f6bff'] },
    { id: 'light',  name: 'Açık',    p: ['#eef1f6', '#ffffff', '#2f6bff'] },
    { id: 'dark',   name: 'Koyu',    p: ['#0d1117', '#1c2230', '#5b8cff'] },
    { id: 'carbon', name: 'Karbon',  p: ['#0a0a0b', '#1b1b1e', '#ff3b30'] },
    { id: 'sand',   name: 'Kum',     p: ['#f4efe6', '#fffcf7', '#c2581b'] },
    { id: 'ocean',  name: 'Okyanus', p: ['#071a24', '#112d3c', '#22c3ff'] },
  ];

  /* ================= Yardımcılar ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const icon = (id, cls = 'i') => `<svg class="${cls}"><use href="#${id}"/></svg>`;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;

  const pad = n => String(n).padStart(2, '0');
  const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const ymd = d => toISO(d).replace(/-/g, '');
  const parseISO = s => { if (!s) return null; const [y, m, d] = String(s).split('-').map(Number); return y && m && d ? new Date(y, m - 1, d) : null; };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const addMonths = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth() + n, 1); const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), last)); return x; };
  const diffDays = (a, b) => Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86400000);
  const fmtDate = d => d ? d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const fmtShort = d => d ? d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
  const fmtMoney = n => (Number(n) || 0).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
  const fmtNum = n => Math.round(Number(n) || 0).toLocaleString('tr-TR');

  function nextMtv(after) {
    const y = after.getFullYear();
    return [new Date(y, 0, 31), new Date(y, 6, 31), new Date(y + 1, 0, 31), new Date(y + 1, 6, 31)].find(d => d > after);
  }
  function computeDue(catKey, startISO, months) {
    const s = parseISO(startISO); if (!s) return '';
    if (CATS[catKey]?.mtv) return toISO(nextMtv(s));
    months = +months || 0; if (!months) return '';
    return toISO(addMonths(s, months));
  }
  function periodText(it) {
    const c = CATS[it.cat] || CATS.diger;
    if (c.mtv) return 'Ocak / Temmuz taksitleri';
    const m = +it.periodMonths || 0;
    let t = !m ? '' : (m % 12 === 0 ? `${m / 12} yıl` : `${m} ay`);
    if (+it.periodKm > 0) t = (t ? t + ' · ' : '') + `${fmtNum(it.periodKm)} km`;
    return t || 'Tek seferlik';
  }
  function periodLabel(m) { return !m ? 'Tek seferlik / süresiz' : (m % 12 === 0 ? `${m / 12} yıl` : `${m} ay`); }

  /* ================= Durum ================= */
  const S = {
    data: null,
    view: { mod: 'all', vehicle: 'all', filter: 'all', q: '', sort: 'date' },
    sync: { state: IS_WEB ? 'connecting' : 'local', user: null, error: '', note: '', lastSync: 0, pending: false },
    lastDay: toISO(today()),
  };
  const defaultData = () => ({ app: APP.name, version: 1, updatedAt: 0, settings: { theme: 'system', notify: true, lastVehicle: 'all', syncBannerDismissed: false }, vehicles: [], items: [] });
  function normalize(d) {
    const base = defaultData();
    d = d && typeof d === 'object' ? d : {};
    return { ...base, ...d, settings: { ...base.settings, ...(d.settings || {}) }, vehicles: Array.isArray(d.vehicles) ? d.vehicles : [], items: Array.isArray(d.items) ? d.items.map(i => ({ history: [], ...i })) : [] };
  }
  function loadLocal() { try { return normalize(JSON.parse(localStorage.getItem(LS_KEY) || 'null')); } catch { return defaultData(); } }
  function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(S.data)); } catch (e) { console.warn(e); } }
  function save() {
    S.data.updatedAt = Date.now(); saveLocal();
    if (window.TCSync) window.TCSync.changed();
  }

  const vehicleById = id => S.data.vehicles.find(v => v.id === id);
  const itemById = id => S.data.items.find(i => i.id === id);
  const vLabel = v => v ? (v.plate || v.name) : '—';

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

  /* ---- Diğer hatırlatıcılar: tekrar eden tarihler kendiliğinden bir sonraki yıla / aya geçer ---- */
  function ruleDate(rule, y) {
    const [m, n, dow] = String(rule).split(':').map(Number);
    const first = new Date(y, m - 1, 1);
    return new Date(y, m - 1, 1 + ((dow - first.getDay() + 7) % 7) + (n - 1) * 7);
  }
  /** from tarihinden (dahil) sonraki ilk tekrar; step = kaç tekrar ileri/geri. */
  function occurrence(it, from, step = 0) {
    if (it.rule) {
      let y = from.getFullYear();
      if (ruleDate(it.rule, y) < from) y++;
      return ruleDate(it.rule, y + step);
    }
    const base = parseISO(it.date); if (!base) return null;
    const m = +it.repeatMonths || 0;
    if (!m) return step ? null : base;
    let k = 0;
    if (base < from) {
      k = Math.max(0, Math.floor(((from.getFullYear() - base.getFullYear()) * 12 + from.getMonth() - base.getMonth()) / m) - 1);
      while (addMonths(base, k * m) < from) k++;
    }
    return addMonths(base, (k + step) * m);
  }
  function evalGen(it) {
    const c = CATS[it.cat], t = today();
    const lead = num(it.leadDays) ?? c.lead;
    const due = occurrence(it, t);
    if (!due) return { due: null, days: null, status: 'none', pct: 0, lead, gen: true };
    const days = diffDays(due, t);
    const prev = occurrence(it, t, -1);
    const start = prev || parseISO((it.createdAt || '').slice(0, 10));
    let total = start ? diffDays(due, start) : 365;
    if (total <= 0) total = Math.max(days, 1);
    const past = days < 0;
    const status = past ? 'past' : days <= Math.min(2, lead) ? 'danger' : days <= lead ? 'warn' : 'ok';
    const base = parseISO(it.date);
    const nth = c.nth && +it.repeatMonths === 12 && !it.rule && base ? due.getFullYear() - base.getFullYear() : 0;
    return { due, days, status, pct: past ? 0 : clamp(days / total, 0, 1), start, lead, past, gen: true, nth, late: false };
  }
  const nthText = (it, ev) => ev.nth > 0 ? (CATS[it.cat].nth === 'yaş' ? `${ev.nth} yaşına giriyor` : `${ev.nth}. yıl`) : '';
  const genWhen = (it, ev) => ev.due ? fmtDate(ev.due) + (it.time ? ' · ' + it.time : '') : '—';

  function evalItem(it) {
    if (isGen(it)) return evalGen(it);
    const v = vehicleById(it.vehicleId);
    const c = CATS[it.cat] || CATS.diger;
    const t = today();
    const start = parseISO(it.start);
    let due = parseISO(it.due), byKm = false, km = null;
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
    const lead = num(it.leadDays) ?? c.lead;
    if (!due) return { due: null, days: null, status: 'none', pct: 0, byKm, km, start, lead };
    const days = diffDays(due, t);
    let status = (days <= 7) ? 'danger' : (days <= lead ? 'warn' : 'ok');
    const kmOver = km && km.rem <= 0;
    if (kmOver) status = 'danger';
    let total = start ? diffDays(due, start) : (+it.periodMonths ? it.periodMonths * 30.4 : 365);
    if (total <= 0) total = Math.max(days, 1);
    const pct = kmOver || days < 0 ? 0 : clamp(days / total, 0, 1);
    return { due, days, status, pct, byKm, km, start, lead, late: days < 0 || kmOver, kmOver };
  }
  const sortKey = ev => ev.kmOver ? -1e6 : ev.past ? 1e8 - ev.days : (ev.days ?? 1e9);
  function dayText(ev) {
    if (ev.kmOver) return 'kilometre doldu';
    if (ev.days == null) return 'tarih yok';
    if (ev.gen) return ev.days < 0 ? `${fmtNum(-ev.days)} gün önceydi` : ev.days === 0 ? 'bugün' : ev.days === 1 ? 'yarın' : `${fmtNum(ev.days)} gün kaldı`;
    if (ev.days < 0) return `${fmtNum(-ev.days)} gün gecikti`;
    if (ev.days === 0) return 'bugün son gün';
    return `${fmtNum(ev.days)} gün kaldı`;
  }
  function statusText(ev) {
    if (ev.kmOver) return 'Km aşıldı';
    if (ev.status === 'none') return 'Tarih girilmemiş';
    if (ev.gen) return ev.past ? 'Geçti' : ev.days === 0 ? 'Bugün' : ev.days === 1 ? 'Yarın' : { danger: 'Çok yakın', warn: 'Yaklaşıyor', ok: 'Zamanı var' }[ev.status];
    if (ev.days < 0) return 'Gecikti';
    if (ev.days === 0) return 'Bugün';
    return { danger: 'Çok yakın', warn: 'Yaklaşıyor', ok: 'Zamanı var' }[ev.status];
  }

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
    const d = S.data, app = $('#app'), mod = S.view.mod;
    paintTabs();
    if (mod === 'genel' && S.view.filter === 'late') S.view.filter = 'all';
    if (mod === 'arac') {
      if (!d.vehicles.length) { app.innerHTML = bannerHTML() + emptyHTML(); return; }
      if (S.view.vehicle !== 'all' && !vehicleById(S.view.vehicle)) S.view.vehicle = 'all';
      const v = S.view.vehicle === 'all' ? null : vehicleById(S.view.vehicle);
      const scoped = scopedList();
      app.innerHTML = bannerHTML() + vehicleBarHTML() + heroHTML(scoped) + (v ? vinfoHTML(v) : '') + toolbarHTML(scoped) + `<div id="grid-wrap"></div>`;
    } else {
      const scoped = scopedList();
      if (!scoped.length) { app.innerHTML = bannerHTML() + (mod === 'genel' ? emptyGenHTML() : welcomeHTML()); return; }
      app.innerHTML = bannerHTML() + heroHTML(scoped) + toolbarHTML(scoped) + `<div id="grid-wrap"></div>`;
    }
    renderGrid();
    tick();
  }
  const carVisible = it => !isGen(it) && !!vehicleById(it.vehicleId);
  function scopedList(mod = S.view.mod) {
    return S.data.items
      .filter(i => mod === 'genel' ? isGen(i) : mod === 'arac' ? carVisible(i) && (S.view.vehicle === 'all' || i.vehicleId === S.view.vehicle) : isGen(i) || carVisible(i))
      .map(it => ({ it, ev: evalItem(it) }));
  }
  function paintTabs() {
    const counts = { all: 0, arac: 0, genel: 0 };
    S.data.items.forEach(it => { const ev = evalItem(it); if (ev.status !== 'danger') return; if (isGen(it)) counts.genel++; else if (carVisible(it)) counts.arac++; });
    counts.all = counts.arac + counts.genel;
    $$('#tabs [data-v]').forEach(b => {
      const m = b.dataset.v;
      b.classList.toggle('active', m === S.view.mod);
      b.querySelector('.badge')?.remove();
      if (counts[m]) b.insertAdjacentHTML('beforeend', `<span class="badge">${counts[m]}</span>`);
    });
  }
  function setTab(m) {
    if (!['all', 'arac', 'genel'].includes(m)) m = 'all';
    S.view.mod = m; S.view.filter = 'all'; S.view.q = '';
    render(); scrollTo({ top: 0 });
  }

  function bannerHTML() {
    const st = S.sync.state, has = S.data.vehicles.length > 0;
    if (!IS_WEB && ONLINE_URL) {
      return `<div class="banner">${icon('i-cloud-off')}<div class="grow">Bu sürüm bilgisayardaki dosyadan açıldı ve yalnızca bu tarayıcıda saklıyor. Google Drive senkronu <b>online sürümde</b>.</div>${has ? `<button class="btn sm primary" data-act="move-online">${icon('i-upload')}Verilerimi online sürüme taşı</button>` : `<a class="btn sm primary" href="${esc(ONLINE_URL)}">Online sürümü aç</a>`}</div>`;
    }
    if (st === 'signedout' && has && !S.data.settings.syncBannerDismissed) {
      return `<div class="banner">${icon('i-cloud-off')}<div class="grow">Verilerin şu an yalnızca bu cihazda. Google Drive’ına bağlarsan kendi Drive’ında saklanır ve tüm cihazlarında kendiliğinden senkron olur.</div><button class="btn sm primary" data-act="sign-in">${icon('i-google')}Google Drive’a bağlan</button><button class="btn sm ghost icon" data-act="dismiss-banner" title="Kapat">${icon('i-x')}</button></div>`;
    }
    if (st === 'error' && S.sync.error) {
      return `<div class="banner">${icon('i-alert')}<div class="grow">${esc(S.sync.error)}</div><button class="btn sm" data-act="settings">Ayrıntılar</button></div>`;
    }
    return '';
  }

  function emptyHTML() {
    return `<div class="empty">
      <div class="big">${icon('i-car')}</div>
      <h2>TakeCar-e'ye hoş geldin</h2>
      <p>Başlamak için ilk aracını ekle. Muayene, sigorta, MTV ve bakım tarihlerini hızlıca girebilirsin.</p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
        <button class="btn primary" data-act="add-vehicle">${icon('i-plus')}İlk aracını ekle</button>
        ${S.sync.state === 'signedout' ? `<button class="btn" data-act="sign-in">${icon('i-google')}Google Drive’a bağlan</button>` : ''}
        <button class="btn" data-act="import-json">${icon('i-upload')}Yedekten / veri dosyasından yükle</button>
      </div></div>`;
  }

  const genQuick = () => GEN_CATS.map(([k, c]) => `<button class="cat-opt" data-act="new-gen" data-cat="${k}" style="--cc:${c.color}">${icon(c.icon)}<span>${esc(c.name)}</span></button>`).join('');
  function emptyGenHTML() {
    return `<div class="empty">
      <div class="big">${icon('g-diger')}</div>
      <h2>Hatırlanacak günler</h2>
      <p>Doğum günleri, yıldönümleri, davetler, randevular, ödemeler… Bir kez gir; tekrar edenler her yıl kendiliğinden yenilenir.</p>
      <div class="cat-grid quick-gen">${genQuick()}</div></div>`;
  }
  function welcomeHTML() {
    return `<div class="empty">
      <div class="big">${icon('i-bell')}</div>
      <h2>TakeCar-e'ye hoş geldin</h2>
      <p>Aracının muayene, sigorta, MTV ve bakım tarihlerini; doğum günlerini, yıldönümlerini ve tüm önemli günleri tek yerde takip et.</p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:18px">
        <button class="btn primary" data-act="add-vehicle">${icon('i-car')}Araç ekle</button>
        ${S.sync.state === 'signedout' ? `<button class="btn" data-act="sign-in">${icon('i-google')}Google Drive’a bağlan</button>` : ''}
        <button class="btn" data-act="import-json">${icon('i-upload')}Yedekten yükle</button>
      </div>
      <div class="sub-h" style="margin-top:6px">ya da bir hatırlatıcı ekle</div>
      <div class="cat-grid quick-gen">${genQuick()}</div></div>`;
  }

  function vehicleBarHTML() {
    const all = S.data.items.filter(carVisible).map(it => ({ it, ev: evalItem(it) }));
    const badge = vid => all.filter(x => (vid === 'all' || x.it.vehicleId === vid) && x.ev.status === 'danger').length;
    const chip = (id, label, plate, color) => {
      const b = badge(id);
      return `<button class="chip ${S.view.vehicle === id ? 'active' : ''}" data-act="sel-vehicle" data-id="${id}" ${color ? `style="--c:${color}"` : ''}>
        ${color ? '<span class="dot"></span>' : icon('i-car')}${esc(label)}${plate ? `<span class="plate">${esc(plate)}</span>` : ''}${b ? `<span class="badge">${b}</span>` : ''}</button>`;
    };
    return `<div class="vehicle-bar">
      ${S.data.vehicles.length > 1 ? chip('all', 'Tüm araçlar', '', '') : ''}
      ${S.data.vehicles.map(v => chip(v.id, v.name, v.plate, v.color)).join('')}
      <button class="chip add" data-act="add-vehicle">${icon('i-plus')}Araç ekle</button>
      <button class="chip add" data-act="vehicles" title="Araçları yönet">${icon('i-gear')}Yönet</button>
    </div>`;
  }

  function heroHTML(list) {
    const dated = list.filter(x => x.ev.due && !x.ev.past).sort((a, b) => sortKey(a.ev) - sortKey(b.ev));
    const n = dated[0];
    const late = list.filter(x => x.ev.late).length;
    const soon = list.filter(x => !x.ev.late && !x.ev.past && x.ev.days != null && x.ev.days <= 30).length;
    const week = list.filter(x => !x.ev.late && !x.ev.past && x.ev.days != null && x.ev.days <= 7).length;
    const stat = (val, lbl, cls = '', style = '') => `<div class="stat ${cls}"><div class="stat-val" ${style}>${val}</div><div class="stat-lbl">${lbl}</div></div>`;
    let statsInner;
    if (S.view.mod === 'arac') {
      const y = String(today().getFullYear());
      const vids = new Set(S.view.vehicle === 'all' ? S.data.vehicles.map(v => v.id) : [S.view.vehicle]);
      const spent = expenseEntries().filter(e => vids.has(e.it.vehicleId) && e.date.startsWith(y)).reduce((s, e) => s + e.cost, 0);
      statsInner = stat(late, 'Geciken', late ? 'danger' : '') + stat(soon, '30 gün içinde', soon ? 'warn' : '') + stat(list.length, 'Takip edilen kayıt') + stat(fmtMoney(spent), `${y} gideri`, '', 'style="font-size:20px"');
    } else if (S.view.mod === 'genel') {
      const todayN = list.filter(x => x.ev.days === 0).length;
      statsInner = stat(todayN, 'Bugün', todayN ? 'danger' : '') + stat(week, '7 gün içinde', week ? 'warn' : '') + stat(soon, '30 gün içinde') + stat(list.length, 'Hatırlatıcı');
    } else {
      const cars = list.filter(x => !x.ev.gen).length;
      statsInner = stat(late, 'Geciken araç kaydı', late ? 'danger' : '') + stat(week, '7 gün içinde', week ? 'warn' : '') + stat(soon, '30 gün içinde') + stat(`${cars} <small>/</small> ${list.length - cars}`, 'Araç / diğer kayıt');
    }
    const stats = `<div class="stats">${statsInner}</div>`;
    if (!n) {
      return `<section class="hero"><div style="position:relative;z-index:1"><div class="hero-label"><span class="pulse"></span>Henüz tarih yok</div>
        <div class="hero-title">İlk kaydını ekle</div><div class="hero-sub">Sigorta, muayene, MTV, bakım… Tarihleri girdiğinde en yakın olanı burada canlı sayaçla göreceksin.</div>
        <div style="margin-top:16px"><button class="btn primary" data-act="new-item">${icon('i-plus')}Yeni kayıt</button></div></div>${stats}</section>`;
    }
    const { it, ev } = n; const c = CATS[it.cat] || CATS.diger;
    if (ev.gen) {
      const [hh, mm] = (it.time || '').split(':').map(Number);
      const at = new Date(ev.due); if (it.time) at.setHours(hh || 0, mm || 0);
      const todayBox = ev.days === 0 && (!it.time || at <= new Date());
      const right = todayBox
        ? `<div class="countdown"><div class="cd-box wide"><div class="cd-num">${c.emoji} Bugün</div><div class="cd-lbl">${esc(c.short)}</div></div></div>`
        : `<div class="countdown" data-target="${at.getTime()}">
          <div class="cd-box"><div class="cd-num" data-cd="d">0</div><div class="cd-lbl">Gün</div></div>
          <div class="cd-box"><div class="cd-num" data-cd="h">00</div><div class="cd-lbl">Saat</div></div>
          <div class="cd-box"><div class="cd-num" data-cd="m">00</div><div class="cd-lbl">Dakika</div></div>
          <div class="cd-box"><div class="cd-num" data-cd="s">00</div><div class="cd-lbl">Saniye</div></div></div>`;
      return `<section class="hero st-${ev.status}">
        <div style="position:relative;z-index:1">
          <div class="hero-label"><span class="pulse"></span>Sıradaki gün</div>
          <div class="hero-title">${esc(it.title || c.name)}</div>
          <div class="hero-sub">${esc(c.short)}${nthText(it, ev) ? ' · ' + esc(nthText(it, ev)) : ''} · ${genWhen(it, ev)}${it.place ? ' · ' + esc(it.place) : ''}</div>
          ${right}
        </div>${stats}</section>`;
    }
    const v = vehicleById(it.vehicleId);
    const target = addDays(ev.due, 1).getTime();
    const right = ev.late
      ? `<div class="countdown"><div class="cd-box"><div class="cd-num">${ev.kmOver ? '!' : fmtNum(-ev.days)}</div><div class="cd-lbl">${ev.kmOver ? 'km doldu' : 'gün gecikti'}</div></div></div>`
      : `<div class="countdown" data-target="${target}">
          <div class="cd-box"><div class="cd-num" data-cd="d">0</div><div class="cd-lbl">Gün</div></div>
          <div class="cd-box"><div class="cd-num" data-cd="h">00</div><div class="cd-lbl">Saat</div></div>
          <div class="cd-box"><div class="cd-num" data-cd="m">00</div><div class="cd-lbl">Dakika</div></div>
          <div class="cd-box"><div class="cd-num" data-cd="s">00</div><div class="cd-lbl">Saniye</div></div></div>`;
    return `<section class="hero st-${ev.status}">
      <div style="position:relative;z-index:1">
        <div class="hero-label"><span class="pulse"></span>${ev.late ? 'Gecikmiş kayıt' : 'Sıradaki tarih'}</div>
        <div class="hero-title">${esc(it.title || c.name)}</div>
        <div class="hero-sub">${esc(v.name)}${v.plate ? ' · ' + esc(v.plate) : ''} · ${fmtDate(ev.due)}${ev.byKm ? ' (km tahmini)' : ''}</div>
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
      <span class="vinfo-km">${icon('i-gauge')}<b>${fmtNum(v.km)}</b> km${rate ? ` · günde ~${fmtNum(rate)} km` : ''}</span>
      <button class="btn sm" data-act="km" data-id="${v.id}">${icon('i-gauge')}Km güncelle</button>
      <button class="btn sm ghost icon" data-act="edit-vehicle" data-id="${v.id}" title="Aracı düzenle">${icon('i-edit')}</button>
    </div>`;
  }

  function toolbarHTML(list) {
    const soon = list.filter(x => x.ev.status === 'warn' || x.ev.status === 'danger').length;
    const late = list.filter(x => x.ev.late).length;
    const f = S.view.filter, s = S.view.sort, mod = S.view.mod;
    const ph = mod === 'arac' ? 'Ara: kasko, lastik, plaka…' : mod === 'genel' ? 'Ara: isim, etkinlik, yer…' : 'Ara: kasko, plaka, isim, etkinlik…';
    return `<div class="toolbar">
      <div class="search">${icon('i-search')}<input type="search" id="q" placeholder="${ph}" value="${esc(S.view.q)}"></div>
      <div class="seg">
        <button class="${f === 'all' ? 'active' : ''}" data-act="filter" data-v="all">Tümü (${list.length})</button>
        <button class="${f === 'soon' ? 'active' : ''}" data-act="filter" data-v="soon">Yaklaşan (${soon})</button>
        ${mod === 'genel' ? '' : `<button class="${f === 'late' ? 'active' : ''}" data-act="filter" data-v="late">Geciken (${late})</button>`}
      </div>
      <div class="seg seg-sort">
        <button class="${s === 'date' ? 'active' : ''}" data-act="sort" data-v="date">Tarihe göre</button>
        <button class="${s === 'cat' ? 'active' : ''}" data-act="sort" data-v="cat">Kategoriye göre</button>
      </div>
    </div>`;
  }

  function renderGrid() {
    const wrap = $('#grid-wrap'); if (!wrap) return;
    const q = S.view.q.trim().toLocaleLowerCase('tr');
    let list = scopedList();
    if (S.view.filter === 'soon') list = list.filter(x => x.ev.status === 'warn' || x.ev.status === 'danger');
    if (S.view.filter === 'late') list = list.filter(x => x.ev.late);
    if (q) list = list.filter(({ it }) => {
      const v = vehicleById(it.vehicleId);
      return [it.title, CATS[it.cat]?.name, it.detail, it.notes, it.dot, it.place, v?.name, v?.plate].join(' ').toLocaleLowerCase('tr').includes(q);
    });
    const catOrder = Object.keys(CATS);
    list.sort((a, b) => S.view.sort === 'cat'
      ? (catOrder.indexOf(a.it.cat) - catOrder.indexOf(b.it.cat)) || (sortKey(a.ev) - sortKey(b.ev))
      : sortKey(a.ev) - sortKey(b.ev));
    if (!list.length) {
      const none = !scopedList().length;
      wrap.innerHTML = `<div class="empty" style="padding:44px 20px"><h2 style="font-size:18px">${none ? 'Henüz kayıt yok' : 'Bu filtrede kayıt yok'}</h2>
        <p>${none ? 'Sigorta, muayene, MTV, bakım veya lastik gibi bir kayıt ekleyerek başla.' : 'Filtreyi veya aramayı değiştirmeyi dene.'}</p>
        ${none ? `<button class="btn primary" data-act="new-item">${icon('i-plus')}Yeni kayıt</button>` : ''}</div>`;
      return;
    }
    const showPlate = S.view.mod !== 'arac' || S.view.vehicle === 'all';
    // Kartların giriş animasyonu yalnızca görünüm değiştiğinde (sekme, araç, filtre) oynar; arka plan güncellemelerinde ekran kıpırdamaz
    const viewKey = [S.view.mod, S.view.vehicle, S.view.filter, S.view.sort].join('|');
    const anim = viewKey !== S.lastGridKey; S.lastGridKey = viewKey;
    wrap.innerHTML = `<div class="grid${anim ? '' : ' no-anim'}">${list.map((x, i) => x.ev.gen ? genCardHTML(x, i) : cardHTML(x, showPlate, i)).join('')}</div>`;
  }

  const RING_C = 238.76;
  const ringHTML = (ev, n, unit) => `<div class="ring"><svg viewBox="0 0 92 92"><circle class="track" cx="46" cy="46" r="38"/><circle class="bar" cx="46" cy="46" r="38" stroke-dasharray="${RING_C}" stroke-dashoffset="${(RING_C * (1 - ev.pct)).toFixed(2)}"/></svg>
          <div class="ring-center"><div><div class="ring-num">${n}</div><div class="ring-unit">${unit}</div></div></div></div>`;
  function genCardHTML({ it, ev }, idx) {
    const c = CATS[it.cat];
    let n, unit;
    if (ev.days == null) { n = '—'; unit = 'tarih yok'; }
    else if (ev.past) { n = fmtNum(-ev.days); unit = 'gün önce'; }
    else if (ev.days === 0) { n = c.emoji; unit = 'bugün'; }
    else if (ev.days === 1) { n = '1'; unit = 'yarın'; }
    else { n = fmtNum(ev.days); unit = 'gün kaldı'; }
    const rows = [['Tarih', ev.due ? fmtShort(ev.due) + (it.time ? ' · ' + esc(it.time) : '') : '—'], ['Tekrar', esc(it.rule ? 'Her yıl' : repeatText(it.repeatMonths))]];
    if (nthText(it, ev)) rows.push([c.nth === 'yaş' ? 'Yaş' : 'Yıl', esc(nthText(it, ev))]);
    if (it.place) rows.push(['Yer', esc(it.place)]);
    return `<article class="card gen st-${ev.status}" style="animation-delay:${Math.min(idx, 12) * 30}ms">
      <div class="card-head">
        <div class="cat-icon" style="--cc:${c.color}">${icon(c.icon)}</div>
        <div style="min-width:0;flex:1">
          <div class="card-title">${esc(it.title || c.name)}</div>
          <div class="card-meta"><span class="mini-tag" style="--cc:${c.color}">${esc(c.short)}</span>${it.notes ? `<span class="note">${esc(it.notes)}</span>` : ''}</div>
        </div>
        <span class="status-pill">${statusText(ev)}</span>
      </div>
      <div class="card-body">${ringHTML(ev, n, unit)}
        <div class="card-info">${rows.map(([k, val]) => `<div class="info-row"><span class="k">${k}</span><span class="v">${val}</span></div>`).join('')}</div>
      </div>
      <div class="card-actions">
        <button class="btn sm" data-act="cal" data-id="${it.id}" title="Google Takvim'e ekle" ${ev.due ? '' : 'disabled'}>${icon('i-cal')}Takvime ekle</button>
        <span class="grow"></span>
        <button class="btn sm ghost icon" data-act="edit" data-id="${it.id}" title="Düzenle">${icon('i-edit')}</button>
        <button class="btn sm ghost icon" data-act="menu" data-id="${it.id}" title="Diğer">${icon('i-dots')}</button>
      </div>
    </article>`;
  }

  function cardHTML({ it, ev }, showPlate, idx) {
    const c = CATS[it.cat] || CATS.diger; const v = vehicleById(it.vehicleId);
    const C = RING_C, off = C * (1 - ev.pct);
    let n, unit;
    if (ev.kmOver) { n = '!'; unit = 'km doldu'; }
    else if (ev.days == null) { n = '—'; unit = 'tarih yok'; }
    else if (ev.days < 0) { n = fmtNum(-ev.days); unit = 'gün geçti'; }
    else if (ev.days === 0) { n = '0'; unit = 'bugün'; }
    else { n = fmtNum(ev.days); unit = 'gün kaldı'; }
    const rows = [];
    rows.push(['Son tarih', ev.due ? fmtShort(ev.due) + (ev.byKm ? ' <span class="muted" title="Kilometreye göre tahmin">(km)</span>' : '') : '—']);
    rows.push(['Periyot', esc(periodText(it))]);
    if (+it.cost > 0) rows.push(['Tutar', fmtMoney(it.cost)]);
    if (it.dot) rows.push(['DOT', esc(it.dot)]);
    let kmHTML = '';
    if (ev.km) {
      kmHTML = `<div><div class="info-row" style="margin-bottom:5px"><span class="k">${fmtNum(Math.max(0, ev.km.used))} / ${fmtNum(it.periodKm)} km</span><span class="v">${ev.km.rem > 0 ? fmtNum(ev.km.rem) + ' km kaldı' : fmtNum(-ev.km.rem) + ' km aşıldı'}</span></div><div class="km-bar"><i style="width:${(ev.km.pct * 100).toFixed(1)}%"></i></div></div>`;
    }
    return `<article class="card st-${ev.status}" style="animation-delay:${Math.min(idx, 12) * 30}ms">
      <div class="card-head">
        <div class="cat-icon" style="--cc:${c.color}">${icon(c.icon)}</div>
        <div style="min-width:0;flex:1">
          <div class="card-title">${esc(it.title || c.name)}</div>
          <div class="card-meta">${showPlate ? `<span class="mini-plate">${esc(vLabel(v))}</span>` : ''}<span>${esc(it.title && it.title !== c.name ? c.name + (it.detail ? ' · ' + it.detail : '') : (it.detail || ''))}</span></div>
        </div>
        <span class="status-pill">${statusText(ev)}</span>
      </div>
      <div class="card-body">
        <div class="ring"><svg viewBox="0 0 92 92"><circle class="track" cx="46" cy="46" r="38"/><circle class="bar" cx="46" cy="46" r="38" stroke-dasharray="${C}" stroke-dashoffset="${off.toFixed(2)}"/></svg>
          <div class="ring-center"><div><div class="ring-num">${n}</div><div class="ring-unit">${unit}</div></div></div></div>
        <div class="card-info">${rows.map(([k, val]) => `<div class="info-row"><span class="k">${k}</span><span class="v">${val}</span></div>`).join('')}${kmHTML}</div>
      </div>
      <div class="card-actions">
        <button class="btn sm" data-act="renew" data-id="${it.id}" title="Yeni döneme geçir">${icon('i-refresh')}Yenile</button>
        <button class="btn sm ghost" data-act="cal" data-id="${it.id}" title="Google Takvim'e ekle" ${ev.due ? '' : 'disabled'}>${icon('i-cal')}Takvim</button>
        <span class="grow"></span>
        <button class="btn sm ghost icon" data-act="edit" data-id="${it.id}" title="Düzenle">${icon('i-edit')}</button>
        <button class="btn sm ghost icon" data-act="menu" data-id="${it.id}" title="Diğer">${icon('i-dots')}</button>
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
      <div class="modal-head"><h3>${title}</h3><button class="btn ghost icon" data-close title="Kapat">${icon('i-x')}</button></div>
      <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div></div>`;
    const ov = root.firstElementChild;
    ov.addEventListener('mousedown', e => { if (e.target === ov) closeModal(); });
    $$('[data-close]', ov).forEach(b => b.addEventListener('click', closeModal));
    onMount && onMount(ov);
    return ov;
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }

  function confirmBox(msg, { ok = 'Tamam', danger = false, title = 'Emin misin?' } = {}) {
    return new Promise(res => {
      const ov = document.createElement('div');
      ov.className = 'overlay confirm'; ov.style.zIndex = 70;
      ov.innerHTML = `<div class="modal" style="width:min(430px,100%)"><div class="modal-head"><h3>${esc(title)}</h3></div>
        <div class="modal-body"><p style="margin:0;color:var(--muted);line-height:1.55">${msg}</p></div>
        <div class="modal-foot"><button class="btn" data-r="0">Vazgeç</button><button class="btn ${danger ? 'danger solid' : 'primary'}" data-r="1">${esc(ok)}</button></div></div>`;
      document.body.appendChild(ov);
      ov.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === ov) { ov.remove(); res(b ? b.dataset.r === '1' : false); } });
      $('[data-r="1"]', ov).focus();
    });
  }

  /** Çok seçenekli onay kutusu. buttons: [{ v, label, primary }] → seçilen v (dışarı tıklanırsa 'cancel'). */
  function chooseBox(msg, buttons, { title = 'Seçim yap' } = {}) {
    return new Promise(res => {
      const ov = document.createElement('div');
      ov.className = 'overlay confirm'; ov.style.zIndex = 70;
      ov.innerHTML = `<div class="modal" style="width:min(480px,100%)"><div class="modal-head"><h3>${esc(title)}</h3></div>
        <div class="modal-body"><p style="margin:0;color:var(--muted);line-height:1.55">${msg}</p></div>
        <div class="modal-foot" style="flex-wrap:wrap">${buttons.map((b, i) => `<button class="btn ${b.primary ? 'primary' : ''}" data-r="${i}">${esc(b.label)}</button>`).join('')}</div></div>`;
      document.body.appendChild(ov);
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

  /* ================= Kayıt formu ================= */
  function openItemForm(item, presetCat) {
    const isNew = !item;
    const vs = S.data.vehicles;
    if (!vs.length) { openVehicleForm(); return; }
    const defV = S.view.vehicle !== 'all' ? S.view.vehicle : vs[0].id;
    const cat0 = presetCat || 'trafik';
    const it = item ? { ...item } : {
      id: uid(), vehicleId: defV, cat: cat0, title: '', start: toISO(today()), due: computeDue(cat0, toISO(today()), CATS[cat0].months),
      periodMonths: CATS[cat0].months, periodKm: '', startKm: '', leadDays: '', cost: '', detail: '', dot: '', notes: '', history: [], createdAt: new Date().toISOString(),
    };
    const periods = PERIODS.includes(+it.periodMonths) ? PERIODS : [...PERIODS, +it.periodMonths].sort((a, b) => a - b);
    const body = `
      <div class="field full" style="margin-bottom:14px"><span class="lbl" style="font-size:12px;font-weight:600;color:var(--muted)">Kategori</span>
        <div class="cat-grid" id="f-cats">${CAR_CATS.map(([k, c]) => `<button type="button" class="cat-opt ${k === it.cat ? 'active' : ''}" data-cat="${k}" style="--cc:${c.color}">${icon(c.icon)}<span>${esc(c.name)}</span></button>`).join('')}</div>
      </div>
      <div class="hint muted" id="f-hint" style="font-size:12.5px;margin:-4px 0 14px;line-height:1.5"></div>
      <form class="form" id="f-form" autocomplete="off">
        <div class="field"><label>Araç</label><select id="f-vehicle">${vs.map(v => `<option value="${v.id}" ${v.id === it.vehicleId ? 'selected' : ''}>${esc(v.name)}${v.plate ? ' — ' + esc(v.plate) : ''}</option>`).join('')}</select></div>
        <div class="field"><label>Başlık</label><input type="text" id="f-title" value="${esc(it.title)}" placeholder="${esc(CATS[it.cat].name)}"></div>
        <div class="field"><label id="l-start">Başlangıç tarihi</label><input type="date" id="f-start" value="${esc(it.start)}"></div>
        <div class="field" id="w-period"><label>Tekrar periyodu</label><select id="f-period">${periods.map(m => `<option value="${m}" ${m === +it.periodMonths ? 'selected' : ''}>${periodLabel(m)}</option>`).join('')}</select></div>
        <div class="field"><label id="l-due">Son tarih</label><input type="date" id="f-due" value="${esc(it.due)}"><span class="hint" id="h-due">Başlangıç ve periyoda göre otomatik hesaplanır; istersen değiştir.</span></div>
        <div class="field"><label>Kaç gün önce uyarılsın?</label><div class="input-suffix"><input type="number" min="0" id="f-lead" value="${esc(it.leadDays)}" placeholder="${CATS[it.cat].lead}"><span>gün</span></div></div>
        <div class="field km-only"><label>Bakım aralığı</label><div class="input-suffix"><input type="number" min="0" step="500" id="f-pkm" value="${esc(it.periodKm)}" placeholder="15000"><span>km</span></div></div>
        <div class="field km-only"><label>Yapıldığı kilometre</label><div class="input-suffix"><input type="number" min="0" id="f-skm" value="${esc(it.startKm)}"><span>km</span></div></div>
        <div class="field tire-only"><label>DOT (hafta + yıl)</label><input type="text" id="f-dot" maxlength="4" value="${esc(it.dot)}" placeholder="ör. 2423"><span class="hint" id="h-dot"></span></div>
        <div class="field tire-only"><label>&nbsp;</label><button type="button" class="btn" id="f-dotcalc">DOT + 6 yıl → son tarih</button></div>
        <div class="field"><label>Tutar</label><div class="input-suffix"><input type="number" min="0" step="any" id="f-cost" value="${esc(it.cost)}" placeholder="0"><span>₺</span></div></div>
        <div class="field"><label id="l-detail">Açıklama / firma</label><input type="text" id="f-detail" value="${esc(it.detail)}"></div>
        <div class="field full"><label>Notlar</label><textarea id="f-notes" rows="2">${esc(it.notes)}</textarea></div>
      </form>`;
    const foot = `${isNew ? '' : `<button class="btn danger left" id="f-del">${icon('i-trash')}Sil</button>`}
      <button class="btn" data-close>Vazgeç</button>
      <button class="btn" id="f-save-cal">${icon('i-cal')}Kaydet + Takvim</button>
      <button class="btn primary" id="f-save">${icon('i-check')}Kaydet</button>`;
    openModal({
      title: isNew ? 'Yeni kayıt' : 'Kaydı düzenle', body, foot, wide: true,
      onMount(ov) {
        const g = id => $('#' + id, ov);
        const recompute = () => { const d = computeDue(it.cat, g('f-start').value, g('f-period').value); if (d) g('f-due').value = d; };
        const dotHint = () => {
          const s = g('f-dot').value.trim();
          if (/^\d{4}$/.test(s)) {
            const w = +s.slice(0, 2), y = 2000 + +s.slice(2);
            const age = (today() - new Date(y, 0, 1 + (w - 1) * 7)) / (365.25 * 86400000);
            g('h-dot').textContent = `${y} yılı, ${w}. hafta üretimi · yaklaşık ${age.toFixed(1).replace('.', ',')} yaşında`;
          } else g('h-dot').textContent = '';
        };
        const applyCat = (initial) => {
          const c = CATS[it.cat];
          $$('.cat-opt', ov).forEach(b => b.classList.toggle('active', b.dataset.cat === it.cat));
          g('f-hint').textContent = c.hint || '';
          g('f-hint').style.display = c.hint ? '' : 'none';
          g('f-title').placeholder = c.name;
          g('f-lead').placeholder = c.lead;
          const showKm = c.usesKm || +g('f-pkm').value > 0;
          $$('.km-only', ov).forEach(e => e.classList.toggle('hidden', !showKm));
          $$('.tire-only', ov).forEach(e => e.classList.toggle('hidden', !c.tire));
          g('w-period').classList.toggle('hidden', !!c.mtv);
          g('l-start').textContent = c.usesKm ? 'Bakımın yapıldığı tarih' : c.tire ? 'Takılma / alım tarihi' : c.mtv ? 'Dönem başlangıcı' : 'Başlangıç tarihi';
          g('l-due').textContent = c.usesKm ? 'Sonraki bakım tarihi' : c.tire ? 'Değişim / son kullanım tarihi' : c.mtv ? 'Taksit son ödeme günü' : 'Bitiş / son tarih';
          g('l-detail').textContent = (it.cat === 'trafik' || it.cat === 'kasko') ? 'Sigorta şirketi / poliçe no' : c.tire ? 'Marka / ebat' : c.usesKm ? 'Servis / yapılan işlemler' : 'Açıklama / firma';
          if (!initial) {
            g('f-period').value = c.months; if (!g('f-period').value) g('f-period').value = 0;
            if (c.usesKm) {
              if (!g('f-pkm').value) g('f-pkm').value = c.km;
              const v = vehicleById(g('f-vehicle').value); if (!g('f-skm').value && v) g('f-skm').value = v.km || 0;
            }
            if (!c.usesKm && !+g('f-pkm').value) { g('f-pkm').value = ''; g('f-skm').value = ''; }
            if (c.months || c.mtv) recompute(); else g('f-due').value = '';
          }
          dotHint();
        };
        applyCat(true);
        g('f-cats').addEventListener('click', e => { const b = e.target.closest('.cat-opt'); if (!b) return; it.cat = b.dataset.cat; applyCat(false); });
        g('f-start').addEventListener('change', recompute);
        g('f-period').addEventListener('change', recompute);
        g('f-dot').addEventListener('input', dotHint);
        g('f-dotcalc').addEventListener('click', () => {
          const s = g('f-dot').value.trim();
          if (!/^\d{4}$/.test(s)) { toast('Önce 4 haneli DOT kodunu gir (ör. 2423)', { warn: true }); return; }
          const w = +s.slice(0, 2), y = 2000 + +s.slice(2);
          g('f-due').value = toISO(addMonths(new Date(y, 0, 1 + (w - 1) * 7), 72));
        });
        const collect = () => {
          const o = {
            ...it,
            vehicleId: g('f-vehicle').value,
            title: g('f-title').value.trim(),
            start: g('f-start').value, due: g('f-due').value,
            periodMonths: CATS[it.cat].mtv ? 6 : +g('f-period').value || 0,
            leadDays: num(g('f-lead').value) ?? '',
            cost: num(g('f-cost').value) ?? '',
            detail: g('f-detail').value.trim(), notes: g('f-notes').value.trim(),
            dot: CATS[it.cat].tire ? g('f-dot').value.trim() : '',
          };
          const showKm = !$('.km-only', ov).classList.contains('hidden');
          o.periodKm = showKm ? (num(g('f-pkm').value) ?? '') : '';
          o.startKm = showKm ? (num(g('f-skm').value) ?? '') : '';
          return o;
        };
        const doSave = (cal) => {
          const o = collect();
          if (!o.due && !(+o.periodKm > 0)) { toast('Bir son tarih gir (veya km aralığı tanımla)', { warn: true }); g('f-due').focus(); return; }
          if (isNew) S.data.items.push(o); else Object.assign(itemById(o.id), o);
          save(); closeModal(); render();
          toast(isNew ? 'Kayıt eklendi' : 'Kayıt güncellendi');
          if (cal) openGcal(o.id);
        };
        g('f-save').addEventListener('click', () => doSave(false));
        g('f-save-cal').addEventListener('click', () => doSave(true));
        g('f-form').addEventListener('submit', e => { e.preventDefault(); doSave(false); });
        g('f-del')?.addEventListener('click', () => deleteItem(it.id));
      },
    });
  }

  /* ================= Diğer hatırlatıcı formu ================= */
  function openGenForm(item, presetCat) {
    const isNew = !item;
    const cat0 = presetCat && CATS[presetCat]?.gen ? presetCat : 'g_dogum';
    const it = item ? { ...item } : {
      id: uid(), cat: cat0, title: '', date: CATS[cat0].blankDate ? '' : toISO(today()), time: '', place: '', rule: '',
      repeatMonths: CATS[cat0].rep, leadDays: '', notes: '', createdAt: new Date().toISOString(),
    };
    const reps = REPEATS.some(r => r[0] === +it.repeatMonths) ? REPEATS : [...REPEATS, [+it.repeatMonths, `${it.repeatMonths} ayda bir`]];
    const body = `
      <div class="field full" style="margin-bottom:14px"><span class="lbl" style="font-size:12px;font-weight:600;color:var(--muted)">Ne hatırlatılsın?</span>
        <div class="cat-grid" id="g-cats">${GEN_CATS.map(([k, c]) => `<button type="button" class="cat-opt ${k === it.cat ? 'active' : ''}" data-cat="${k}" style="--cc:${c.color}">${icon(c.icon)}<span>${esc(c.name)}</span></button>`).join('')}</div>
      </div>
      <div class="presets hidden" id="g-presets">${PRESETS.map((p, i) => `<button type="button" class="chip sm" data-p="${i}">${esc(p.t)}</button>`).join('')}</div>
      <div class="hint muted" id="g-hint" style="font-size:12.5px;margin:-4px 0 14px;line-height:1.5"></div>
      <form class="form" id="g-form" autocomplete="off">
        <div class="field full"><label id="gl-title">Başlık</label><input type="text" id="g-title" value="${esc(it.title)}" enterkeyhint="next"></div>
        <div class="field"><label id="gl-date">Tarih</label><input type="date" id="g-date" value="${esc(it.date)}"><span class="hint" id="gh-date"></span></div>
        <div class="field time-only"><label>Saat <span class="muted">(isteğe bağlı)</span></label><input type="time" id="g-time" value="${esc(it.time)}"></div>
        <div class="field"><label>Tekrar</label><select id="g-rep">${reps.map(([m, t]) => `<option value="${m}" ${m === +it.repeatMonths ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="field"><label>Kaç gün önce uyarılsın?</label><div class="input-suffix"><input type="number" min="0" inputmode="numeric" id="g-lead" value="${esc(it.leadDays)}"><span>gün</span></div></div>
        <div class="field full place-only"><label>Yer / adres <span class="muted">(isteğe bağlı)</span></label><input type="text" id="g-place" value="${esc(it.place)}" placeholder="ör. Kuğulu Park Düğün Salonu"></div>
        <div class="field full"><label>Not <span class="muted">(isteğe bağlı)</span></label><textarea id="g-notes" rows="2" placeholder="ör. Hediye fikri, kıyafet, getirilecekler…">${esc(it.notes)}</textarea></div>
      </form>`;
    const foot = `${isNew ? '' : `<button class="btn danger left" id="g-del">${icon('i-trash')}Sil</button>`}
      <button class="btn hide-m" data-close>Vazgeç</button>
      <button class="btn" id="g-save-cal">${icon('i-cal')}Kaydet + Takvime ekle</button>
      <button class="btn primary" id="g-save">${icon('i-check')}Kaydet</button>`;
    openModal({
      title: isNew ? 'Yeni hatırlatıcı' : 'Hatırlatıcıyı düzenle', body, foot, wide: true,
      onMount(ov) {
        const g = id => $('#' + id, ov);
        const dateHint = () => {
          const probe = { ...it, date: g('g-date').value, repeatMonths: +g('g-rep').value, rule: it.rule };
          const ev = evalGen(probe);
          const nt = nthText(probe, ev);
          g('gh-date').textContent = ev.due ? (ev.past ? 'Bu tarih geçmiş.' : `Sıradaki: ${fmtDate(ev.due)} · ${dayText(ev)}${nt ? ' · ' + nt : ''}`) : '';
        };
        const applyCat = initial => {
          const c = CATS[it.cat];
          $$('#g-cats .cat-opt', ov).forEach(b => b.classList.toggle('active', b.dataset.cat === it.cat));
          g('g-hint').textContent = c.hint || ''; g('g-hint').style.display = c.hint ? '' : 'none';
          g('gl-title').textContent = c.who; g('g-title').placeholder = c.ph;
          g('g-lead').placeholder = c.lead;
          g('gl-date').textContent = it.cat === 'g_dogum' ? 'Doğum tarihi' : it.cat === 'g_yildonumu' ? 'İlk tarih' : it.cat === 'g_odeme' ? 'Son ödeme günü' : 'Tarih';
          $$('.time-only', ov).forEach(e => e.classList.toggle('hidden', !c.time && !g('g-time').value));
          $$('.place-only', ov).forEach(e => e.classList.toggle('hidden', !c.place && !g('g-place').value));
          g('g-presets').classList.toggle('hidden', !c.presets);
          if (!initial) {
            g('g-rep').value = c.rep;
            if (!g('g-date').value && !c.blankDate) g('g-date').value = toISO(today());
            it.rule = '';
          }
          dateHint();
        };
        applyCat(true);
        g('g-cats').addEventListener('click', e => { const b = e.target.closest('.cat-opt'); if (!b) return; it.cat = b.dataset.cat; applyCat(false); g('g-title').focus(); });
        g('g-presets').addEventListener('click', e => {
          const b = e.target.closest('[data-p]'); if (!b) return;
          const p = PRESETS[+b.dataset.p], t = today();
          let d;
          if (p.rule) { it.rule = p.rule; d = occurrence({ rule: p.rule }, t); }
          else { it.rule = ''; const [m, dd] = p.md.split('-').map(Number); d = new Date(t.getFullYear(), m - 1, dd); if (d < t) d = new Date(t.getFullYear() + 1, m - 1, dd); }
          g('g-title').value = p.t; g('g-date').value = toISO(d); g('g-rep').value = 12;
          $$('#g-presets [data-p]', ov).forEach(x => x.classList.toggle('active', x === b));
          dateHint();
        });
        g('g-date').addEventListener('change', () => { it.rule = ''; $$('#g-presets [data-p]', ov).forEach(x => x.classList.remove('active')); dateHint(); });
        g('g-rep').addEventListener('change', () => { if (+g('g-rep').value !== 12) it.rule = ''; dateHint(); });
        const doSave = cal => {
          const o = {
            ...it, title: g('g-title').value.trim(), date: g('g-date').value, time: g('g-time').value,
            place: g('g-place').value.trim(), notes: g('g-notes').value.trim(),
            repeatMonths: +g('g-rep').value || 0, leadDays: num(g('g-lead').value) ?? '',
          };
          if (!o.date) { toast('Tarihi gir', { warn: true }); g('g-date').focus(); return; }
          if (!o.title) { toast(CATS[o.cat].who.replace('?', '') + ' alanını doldur', { warn: true }); g('g-title').focus(); return; }
          if (isNew) S.data.items.push(o); else Object.assign(itemById(o.id), o);
          save(); closeModal(); render();
          toast(isNew ? 'Hatırlatıcı eklendi' : 'Hatırlatıcı güncellendi');
          if (cal) openGcal(o.id);
        };
        g('g-save').addEventListener('click', () => doSave(false));
        g('g-save-cal').addEventListener('click', () => doSave(true));
        g('g-form').addEventListener('submit', e => { e.preventDefault(); doSave(false); });
        g('g-del')?.addEventListener('click', () => deleteItem(it.id));
        if (isNew && !matchMedia('(pointer: coarse)').matches) setTimeout(() => g('g-title').focus(), 60);
      },
    });
  }
  function openNewMenu(anchor) {
    const m = S.view.mod;
    if (m === 'arac') return openItemForm();
    if (m === 'genel' || !anchor) return openGenForm();
    openMenu(anchor, [
      ...GEN_CATS.map(([k, c]) => ({ icon: c.icon, label: c.name, run: () => openGenForm(null, k) })),
      '-',
      { icon: 'i-car', label: S.data.vehicles.length ? 'Araç kaydı (sigorta, muayene…)' : 'Araç ekle', run: () => openItemForm() },
    ]);
  }

  async function deleteItem(id) {
    const it = itemById(id); if (!it) return;
    if (!await confirmBox(`<b>${esc(it.title || CATS[it.cat].name)}</b> kaydı ve geçmişi silinecek. Bu işlem geri alınamaz.`, { ok: 'Sil', danger: true })) return;
    S.data.items = S.data.items.filter(i => i.id !== id);
    save(); closeModal(); render(); toast('Kayıt silindi');
  }

  /* ================= Yenileme ================= */
  function openRenew(id) {
    const it = itemById(id); if (!it) return;
    const c = CATS[it.cat] || CATS.diger; const v = vehicleById(it.vehicleId);
    const ev = evalItem(it);
    const usesKm = +it.periodKm > 0 || c.usesKm;
    const startDefault = (c.usesKm || c.tire || !(+it.periodMonths || c.mtv) || !it.due) ? toISO(today()) : it.due;
    const body = `
      <div class="vrow" style="margin-bottom:16px"><div class="cat-icon" style="--cc:${c.color}">${icon(c.icon)}</div>
        <div class="grow"><div class="t">${esc(it.title || c.name)}</div><div class="s">${esc(vLabel(v))} · Mevcut dönem: ${fmtShort(parseISO(it.start))} → ${fmtShort(parseISO(it.due))} · ${dayText(ev)}</div></div></div>
      <p class="muted" style="margin:0 0 14px;font-size:13px;line-height:1.5">Mevcut dönem geçmişe kaydedilir, kayıt yeni döneme geçer. ${c.mtv ? 'Bir sonraki MTV taksit tarihi otomatik hesaplanır.' : ''}</p>
      <form class="form" id="r-form">
        <div class="field"><label>${c.usesKm ? 'Bakımın yapıldığı tarih' : 'Yeni dönem başlangıcı'}</label><input type="date" id="r-start" value="${startDefault}"></div>
        <div class="field"><label>Yeni son tarih</label><input type="date" id="r-due" value="${computeDue(it.cat, startDefault, it.periodMonths)}"></div>
        ${usesKm ? `<div class="field"><label>Yapıldığı kilometre</label><div class="input-suffix"><input type="number" id="r-km" min="0" value="${v?.km || ''}"><span>km</span></div></div>` : ''}
        <div class="field"><label>Ödenen tutar</label><div class="input-suffix"><input type="number" id="r-cost" min="0" step="any" value="${esc(it.cost)}"><span>₺</span></div></div>
        <div class="field ${usesKm ? '' : 'full'}"><label>${(it.cat === 'trafik' || it.cat === 'kasko') ? 'Sigorta şirketi / poliçe no' : 'Açıklama / firma'}</label><input type="text" id="r-detail" value="${esc(it.detail)}"></div>
      </form>`;
    openModal({
      title: 'Yeni döneme geçir', body,
      foot: `<button class="btn" data-close>Vazgeç</button><button class="btn primary" id="r-save">${icon('i-refresh')}Yenile</button>`,
      onMount(ov) {
        const g = s => $('#' + s, ov);
        g('r-start').addEventListener('change', () => { const d = computeDue(it.cat, g('r-start').value, it.periodMonths); if (d) g('r-due').value = d; });
        g('r-save').addEventListener('click', () => {
          const start = g('r-start').value, due = g('r-due').value;
          if (!start) { toast('Başlangıç tarihi gerekli', { warn: true }); return; }
          if (!due && !(+it.periodKm > 0)) { toast('Yeni son tarihi gir', { warn: true }); return; }
          it.history = it.history || [];
          it.history.push({ start: it.start, due: it.due, cost: it.cost, km: it.startKm, detail: it.detail, closedAt: toISO(today()) });
          it.start = start; it.due = due;
          it.cost = num(g('r-cost').value) ?? '';
          it.detail = g('r-detail').value.trim();
          if (usesKm && g('r-km')) {
            const km = num(g('r-km').value);
            if (km != null) { it.startKm = km; if (v) addKm(v, km, start); }
          }
          save(); closeModal(); render();
          toast('Kayıt yeni döneme geçirildi', { action: 'Takvime ekle', onAction: () => openGcal(it.id) });
        });
      },
    });
  }

  function openHistory(id) {
    const it = itemById(id); if (!it) return;
    const c = CATS[it.cat] || CATS.diger;
    const row = (h, i, cur) => `<div class="tl-item ${cur ? 'current' : ''}"><span class="tl-dot"></span>
      <div><div style="font-weight:700">${fmtShort(parseISO(h.start))} → ${fmtShort(parseISO(h.due))}${cur ? ' <span class="status-pill st-ok" style="margin-left:6px">Mevcut</span>' : ''}</div>
      <div class="muted" style="font-size:12.5px;margin-top:3px">${[h.detail, num(h.km ?? h.startKm) != null ? fmtNum(h.km ?? h.startKm) + ' km' : ''].filter(Boolean).map(esc).join(' · ') || '&nbsp;'}</div></div>
      <div style="text-align:right"><b>${+h.cost > 0 ? fmtMoney(h.cost) : '—'}</b>${cur ? '' : `<div><button class="btn sm ghost danger" data-hdel="${i}" style="margin-top:4px">${icon('i-trash')}</button></div>`}</div></div>`;
    const draw = (ov) => {
      const hist = (it.history || []).map((h, i) => ({ h, i })).reverse();
      const total = [+it.cost || 0, ...(it.history || []).map(h => +h.cost || 0)].reduce((a, b) => a + b, 0);
      $('.modal-body', ov).innerHTML = `<div class="report-total" style="grid-template-columns:1fr 1fr">
        <div class="stat"><div class="stat-val">${(it.history || []).length + 1}</div><div class="stat-lbl">Dönem</div></div>
        <div class="stat"><div class="stat-val">${fmtMoney(total)}</div><div class="stat-lbl">Toplam harcama</div></div></div>
        <div class="timeline">${row(it, -1, true)}${hist.map(({ h, i }) => row(h, i, false)).join('')}</div>
        ${!(it.history || []).length ? '<p class="muted" style="font-size:13px">Henüz geçmiş dönem yok. “Yenile” ile döneme geçtiğinde burada listelenir.</p>' : ''}`;
    };
    openModal({
      title: `${esc(it.title || c.name)} — geçmiş`, body: '',
      onMount(ov) {
        draw(ov);
        ov.addEventListener('click', async e => {
          const b = e.target.closest('[data-hdel]'); if (!b) return;
          if (!await confirmBox('Bu geçmiş dönem kaydı silinsin mi?', { ok: 'Sil', danger: true })) return;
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
    const v = vehicle ? { ...vehicle } : { id: uid(), name: `Araç ${S.data.vehicles.length + 1}`, plate: '', brand: '', model: '', year: '', km: '', yearlyKm: '', color: VCOLORS.find(c => !usedColors.includes(c)) || VCOLORS[0], kmLog: [] };
    const q = (k, label, hint) => { const c = CATS[k]; return `<div class="quick-row" style="--cc:${c.color}"><div class="q-name">${icon(c.icon)}<span>${label}</span></div>${hint}</div>`; };
    const quick = isNew ? `
      <div class="section-title">Hızlı kurulum <span style="text-transform:none;letter-spacing:0;font-weight:500">— bildiklerini doldur, boş bıraktıkların oluşturulmaz</span></div>
      <div class="full quick-list">
        <div class="quick-row" style="background:transparent;padding-top:0;padding-bottom:0"><span></span><span class="muted" style="font-size:11.5px;font-weight:600">TARİH</span><span class="muted" style="font-size:11.5px;font-weight:600">TUTAR / KM</span></div>
        ${q('muayene', 'Muayene bitişi', `<input type="date" id="q-muayene"><input type="number" id="qc-muayene" placeholder="₺">`)}
        ${q('trafik', 'Trafik sigortası bitişi', `<input type="date" id="q-trafik"><input type="number" id="qc-trafik" placeholder="₺">`)}
        ${q('kasko', 'Kasko bitişi', `<input type="date" id="q-kasko"><input type="number" id="qc-kasko" placeholder="₺">`)}
        ${q('bakim', 'Son bakım (yapıldığı)', `<input type="date" id="q-bakim"><input type="number" id="qk-bakim" placeholder="km">`)}
        ${q('mtv', 'MTV taksitleri', `<label class="check"><input type="checkbox" id="q-mtv" checked>Otomatik oluştur</label><input type="number" id="qc-mtv" placeholder="₺ / taksit">`)}
      </div>` : '';
    const body = `<form class="form" id="v-form" autocomplete="off">
      <div class="field"><label>Araç adı</label><input type="text" id="v-name" value="${esc(v.name)}" placeholder="ör. Aile arabası"></div>
      <div class="field"><label>Plaka</label><input type="text" id="v-plate" value="${esc(v.plate)}" placeholder="34 ABC 123" style="text-transform:uppercase;font-family:Consolas,monospace;letter-spacing:.05em"></div>
      <div class="field"><label>Marka</label><input type="text" id="v-brand" value="${esc(v.brand)}"></div>
      <div class="field"><label>Model</label><input type="text" id="v-model" value="${esc(v.model)}"></div>
      <div class="field"><label>Model yılı</label><input type="number" id="v-year" min="1950" max="2100" value="${esc(v.year)}"></div>
      <div class="field"><label>Güncel kilometre</label><div class="input-suffix"><input type="number" id="v-km" min="0" value="${esc(v.km)}"><span>km</span></div></div>
      <div class="field"><label>Yıllık ortalama km (tahmini)</label><div class="input-suffix"><input type="number" id="v-ykm" min="0" step="1000" value="${esc(v.yearlyKm)}" placeholder="15000"><span>km</span></div><span class="hint">Km girişleri biriktikçe gerçek ortalama kullanılır.</span></div>
      <div class="field"><span class="lbl">Renk</span><div class="colors" id="v-colors">${VCOLORS.map(c => `<button type="button" style="--c:${c}" data-c="${c}" class="${c === v.color ? 'active' : ''}"></button>`).join('')}</div></div>
      ${quick}
    </form>`;
    openModal({
      title: isNew ? 'Araç ekle' : 'Aracı düzenle', body, wide: isNew,
      foot: `${isNew ? '' : `<button class="btn danger left" id="v-del">${icon('i-trash')}Aracı sil</button>`}<button class="btn" data-close>Vazgeç</button><button class="btn primary" id="v-save">${icon('i-check')}Kaydet</button>`,
      onMount(ov) {
        const g = s => $('#' + s, ov);
        g('v-colors').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; v.color = b.dataset.c; $$('[data-c]', ov).forEach(x => x.classList.toggle('active', x === b)); });
        g('v-del')?.addEventListener('click', () => deleteVehicle(v.id));
        const doSave = () => {
          const name = g('v-name').value.trim();
          if (!name) { toast('Araç adı gerekli', { warn: true }); g('v-name').focus(); return; }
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
          if (isNew) S.view.mod = 'arac';
          save(); closeModal(); render();
          toast(isNew ? `${name} eklendi` : 'Araç güncellendi');
        };
        g('v-save').addEventListener('click', doSave);
        g('v-form').addEventListener('submit', e => { e.preventDefault(); doSave(); });
      },
    });
  }

  function quickCreate(ov, v) {
    const g = s => $('#' + s, ov);
    const mk = (cat, extra) => S.data.items.push({ id: uid(), vehicleId: v.id, cat, title: '', start: '', due: '', periodMonths: CATS[cat].months, periodKm: '', startKm: '', leadDays: '', cost: '', detail: '', dot: '', notes: '', history: [], createdAt: new Date().toISOString(), ...extra });
    for (const k of ['muayene', 'trafik', 'kasko']) {
      const due = g('q-' + k).value; if (!due) continue;
      mk(k, { due, start: toISO(addMonths(parseISO(due), -CATS[k].months)), cost: num(g('qc-' + k).value) ?? '' });
    }
    const bd = g('q-bakim').value;
    if (bd) mk('bakim', { start: bd, due: computeDue('bakim', bd, 12), periodKm: CATS.bakim.km, startKm: num(g('qk-bakim').value) ?? (v.km || 0) });
    if (g('q-mtv').checked) {
      const due = toISO(nextMtv(addDays(today(), -1)));
      const d = parseISO(due);
      mk('mtv', { due, start: toISO(d.getMonth() === 0 ? new Date(d.getFullYear() - 1, 6, 31) : new Date(d.getFullYear(), 0, 31)), cost: num(g('qc-mtv').value) ?? '' });
    }
  }

  async function deleteVehicle(id) {
    const v = vehicleById(id); if (!v) return;
    const n = S.data.items.filter(i => i.vehicleId === id).length;
    if (!await confirmBox(`<b>${esc(v.name)}</b>${v.plate ? ' (' + esc(v.plate) + ')' : ''} ve ona ait <b>${n}</b> kayıt kalıcı olarak silinecek.`, { ok: 'Aracı sil', danger: true })) return;
    S.data.vehicles = S.data.vehicles.filter(x => x.id !== id);
    S.data.items = S.data.items.filter(i => i.vehicleId !== id);
    if (S.view.vehicle === id) S.view.vehicle = 'all';
    save(); closeModal(); render(); toast('Araç silindi');
  }

  function openVehicles() {
    const draw = ov => {
      $('.modal-body', ov).innerHTML = S.data.vehicles.length ? `<div class="vlist">${S.data.vehicles.map(v => {
        const n = S.data.items.filter(i => i.vehicleId === v.id).length;
        return `<div class="vrow" style="--c:${v.color}"><span class="dot"></span><div class="grow"><div class="t">${esc(v.name)} ${v.plate ? `<span class="plate-tag" style="margin-left:6px;vertical-align:1px"><span>${esc(v.plate)}</span></span>` : ''}</div>
          <div class="s">${esc([v.brand, v.model, v.year].filter(Boolean).join(' ') || 'Bilgi girilmemiş')} · ${fmtNum(v.km)} km · ${n} kayıt</div></div>
          <button class="btn sm" data-vkm="${v.id}">${icon('i-gauge')}Km</button>
          <button class="btn sm ghost icon" data-vedit="${v.id}" title="Düzenle">${icon('i-edit')}</button>
          <button class="btn sm ghost icon danger" data-vdel="${v.id}" title="Sil">${icon('i-trash')}</button></div>`;
      }).join('')}</div>` : '<p class="muted">Henüz araç yok.</p>';
    };
    openModal({
      title: 'Araçlar', body: '',
      foot: `<button class="btn primary" id="vm-add">${icon('i-plus')}Araç ekle</button>`,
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
        <div class="stat"><div class="stat-val">${fmtNum(v.km)}</div><div class="stat-lbl">Güncel km</div></div>
        <div class="stat"><div class="stat-val">${rate ? fmtNum(rate) : '—'}</div><div class="stat-lbl">Günlük ortalama</div></div>
        <div class="stat"><div class="stat-val">${rate ? fmtNum(rate * 30.4) : '—'}</div><div class="stat-lbl">Aylık tahmini</div></div></div>
        <div class="sub-h">Son girişler</div>
        ${log.length ? `<table class="table"><tbody>${log.map(({ e, i }) => `<tr><td>${fmtDate(parseISO(e.date))}</td><td class="num"><b>${fmtNum(e.km)}</b> km</td><td class="num" style="width:40px"><button class="btn sm ghost icon danger" data-kdel="${i}">${icon('i-trash')}</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="font-size:13px">Henüz km girişi yok.</p>'}
        ${!rate ? '<p class="muted" style="font-size:12.5px;line-height:1.5">Günlük ortalama için en az 2 hafta arayla iki giriş gerekir. O zamana kadar araç ayarlarındaki “yıllık ortalama km” kullanılır.</p>' : ''}`;
    };
    openModal({
      title: `Km güncelle — ${esc(v.name)}`,
      body: `<form class="form" id="km-form"><div class="field"><label>Tarih</label><input type="date" id="km-date" value="${toISO(today())}"></div>
        <div class="field"><label>Kilometre</label><div class="input-suffix"><input type="number" id="km-val" min="0" placeholder="${fmtNum(v.km)}"><span>km</span></div></div></form>
        <div id="km-info" style="margin-top:16px"></div>`,
      foot: `<button class="btn" data-close>Kapat</button><button class="btn primary" id="km-save">${icon('i-check')}Kaydet</button>`,
      onMount(ov) {
        draw(ov);
        setTimeout(() => $('#km-val', ov).focus(), 50);
        const doSave = () => {
          const km = num($('#km-val', ov).value), date = $('#km-date', ov).value;
          if (km == null || !date) { toast('Kilometre ve tarih gir', { warn: true }); return; }
          addKm(v, km, date); save(); draw(ov); render();
          $('#km-val', ov).value = ''; toast('Kilometre güncellendi');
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

  /* ================= Giderler ================= */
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
    const bars = (rows, total) => rows.length ? `<div class="bars">${rows.map(r => `<div class="bar-row" style="--cc:${r.color}"><div class="lbl">${r.icon ? icon(r.icon) : `<span style="width:10px;height:10px;border-radius:50%;background:${r.color};flex:none"></span>`}${esc(r.label)}</div><div class="bar-track"><i style="width:${total ? (r.value / total * 100).toFixed(1) : 0}%"></i></div><div class="val">${fmtMoney(r.value)}</div></div>`).join('')}</div>` : '<p class="muted">Kayıt yok.</p>';
    const draw = ov => {
      const list = all.filter(e => (year === 'all' || e.date.startsWith(year)) && (veh === 'all' || e.it.vehicleId === veh)).sort((a, b) => b.date.localeCompare(a.date));
      const total = list.reduce((s, e) => s + e.cost, 0);
      const group = (keyFn, metaFn) => { const m = new Map(); list.forEach(e => { const k = keyFn(e); m.set(k, (m.get(k) || 0) + e.cost); }); return [...m.entries()].map(([k, value]) => ({ ...metaFn(k), value })).sort((a, b) => b.value - a.value); };
      const byCat = group(e => e.it.cat, k => ({ label: CATS[k]?.name || k, color: CATS[k]?.color, icon: CATS[k]?.icon }));
      const byVeh = group(e => e.it.vehicleId, k => { const v = vehicleById(k); return { label: v ? `${v.name}${v.plate ? ' · ' + v.plate : ''}` : '—', color: v?.color }; });
      const byYear = group(e => e.date.slice(0, 4), k => ({ label: k, color: 'var(--accent)' })).sort((a, b) => b.label.localeCompare(a.label));
      const months = year === 'all' ? null : 12;
      $('#ex-body', ov).innerHTML = `
        <div class="report-total">
          <div class="stat"><div class="stat-val">${fmtMoney(total)}</div><div class="stat-lbl">Toplam gider</div></div>
          <div class="stat"><div class="stat-val">${list.length}</div><div class="stat-lbl">Ödeme kaydı</div></div>
          <div class="stat"><div class="stat-val">${months ? fmtMoney(total / months) : (byYear.length ? fmtMoney(total / byYear.length) : '—')}</div><div class="stat-lbl">${months ? 'Aylık ortalama' : 'Yıllık ortalama'}</div></div>
        </div>
        <div class="sub-h">Kategoriye göre</div>${bars(byCat, total)}
        ${veh === 'all' && S.data.vehicles.length > 1 ? `<div class="sub-h">Araca göre</div>${bars(byVeh, total)}` : ''}
        ${year === 'all' && byYear.length > 1 ? `<div class="sub-h">Yıllara göre</div>${bars(byYear, Math.max(...byYear.map(x => x.value)))}` : ''}
        <div class="sub-h">Ödemeler</div>
        ${list.length ? `<table class="table"><thead><tr><th>Tarih</th><th>Araç</th><th>Kalem</th><th class="num">Tutar</th></tr></thead><tbody>${list.map(e => { const v = vehicleById(e.it.vehicleId); return `<tr><td>${fmtShort(parseISO(e.date))}</td><td>${esc(vLabel(v))}</td><td>${esc(e.it.title || CATS[e.it.cat]?.name)}${e.detail ? `<span class="muted"> · ${esc(e.detail)}</span>` : ''}</td><td class="num"><b>${fmtMoney(e.cost)}</b></td></tr>`; }).join('')}</tbody></table>` : '<p class="muted">Bu filtrede ödeme yok. Kayıtlara tutar girdikçe burada görünür.</p>'}`;
    };
    openModal({
      title: 'Gider raporu', wide: true,
      body: `<div class="report-head">
          <select id="ex-year" style="width:auto"><option value="all">Tüm yıllar</option>${years.map(y => `<option value="${y}" ${y === year ? 'selected' : ''}>${y}</option>`).join('')}</select>
          <select id="ex-veh" style="width:auto"><option value="all">Tüm araçlar</option>${S.data.vehicles.map(v => `<option value="${v.id}" ${v.id === veh ? 'selected' : ''}>${esc(v.name)}${v.plate ? ' — ' + esc(v.plate) : ''}</option>`).join('')}</select>
          <span class="grow" style="flex:1"></span>
          <button class="btn sm" id="ex-csv">${icon('i-download')}CSV indir</button>
        </div><div id="ex-body"></div>`,
      onMount(ov) {
        draw(ov);
        $('#ex-year', ov).addEventListener('change', e => { year = e.target.value; draw(ov); });
        $('#ex-veh', ov).addEventListener('change', e => { veh = e.target.value; draw(ov); });
        $('#ex-csv', ov).addEventListener('click', () => {
          const list = all.filter(e => (year === 'all' || e.date.startsWith(year)) && (veh === 'all' || e.it.vehicleId === veh)).sort((a, b) => a.date.localeCompare(b.date));
          const q = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
          const csv = '\ufeff' + ['Tarih;Araç;Plaka;Kategori;Başlık;Açıklama;Tutar'].concat(list.map(e => { const v = vehicleById(e.it.vehicleId); return [e.date, v?.name, v?.plate, CATS[e.it.cat]?.name, e.it.title, e.detail, String(e.cost).replace('.', ',')].map(q).join(';'); })).join('\r\n');
          download(`takecare-giderler-${year}.csv`, csv, 'text/csv;charset=utf-8');
        });
      },
    });
  }

  /* ================= Takvim ================= */
  function calText(it) {
    const c = CATS[it.cat] || CATS.diger; const v = vehicleById(it.vehicleId);
    const summary = `🚗 ${it.title || c.name} — ${vLabel(v)}`;
    const desc = [
      `${c.name}`,
      `Araç: ${v?.name || ''}${v?.plate ? ' (' + v.plate + ')' : ''}`,
      it.detail ? `Açıklama: ${it.detail}` : '',
      +it.cost > 0 ? `Son tutar: ${fmtMoney(it.cost)}` : '',
      it.notes ? `Not: ${it.notes}` : '',
      '', 'TakeCar-e ile oluşturuldu.',
    ].filter((x, i, a) => x !== '' || (i > 0 && a[i - 1] !== '')).join('\n');
    return { summary, desc };
  }
  /* Diğer hatırlatıcılar için takvim bilgisi: tekrar kuralı, saat ve yer dahil */
  function genCal(it) {
    const c = CATS[it.cat], ev = evalGen(it);
    const summary = `${c.emoji} ${it.title || c.name}${it.cat === 'g_dogum' ? ' — doğum günü' : ''}`;
    const desc = [c.name, it.place ? `Yer: ${it.place}` : '', it.notes ? `Not: ${it.notes}` : '', `Hatırlatma: ${ev.lead} gün önce`, '', 'TakeCar-e ile oluşturuldu.'].filter((x, i, a) => x !== '' || (i > 0 && a[i - 1] !== '')).join('\n');
    let rrule = '';
    if (it.rule) { const [m, n, d] = it.rule.split(':').map(Number); rrule = `RRULE:FREQ=YEARLY;BYMONTH=${m};BYDAY=${n}${['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][d]}`; }
    else if (+it.repeatMonths === 12) rrule = 'RRULE:FREQ=YEARLY';
    else if (+it.repeatMonths > 0) rrule = 'RRULE:FREQ=MONTHLY' + (+it.repeatMonths > 1 ? ';INTERVAL=' + it.repeatMonths : '');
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
    const ev = evalItem(it); if (!ev.due) { toast('Bu kaydın tarihi yok', { warn: true }); return; }
    let url = 'https://calendar.google.com/calendar/render?action=TEMPLATE';
    if (isGen(it)) {
      const g = genCal(it);
      url += '&text=' + encodeURIComponent(g.summary) + '&dates=' + g.start + '/' + g.end + '&details=' + encodeURIComponent(g.desc)
        + (g.timed ? '&ctz=' + encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul') : '')
        + (it.place ? '&location=' + encodeURIComponent(it.place) : '')
        + (g.rrule ? '&recur=' + encodeURIComponent(g.rrule) : '');
    } else {
      const { summary, desc } = calText(it);
      url += '&text=' + encodeURIComponent(summary) + '&dates=' + ymd(ev.due) + '/' + ymd(addDays(ev.due, 1)) + '&details=' + encodeURIComponent(desc);
    }
    window.open(url, '_blank', 'noopener');
  }
  function icsEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function buildIcs(items) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Berkay Celik//TakeCar-e//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:TakeCar-e'];
    let n = 0;
    for (const it of items) {
      const ev = evalItem(it); if (!ev.due || ev.past) continue; n++;
      if (isGen(it)) {
        const g = genCal(it);
        L.push('BEGIN:VEVENT', `UID:${it.id}@takecare`, `DTSTAMP:${stamp}`,
          g.timed ? `DTSTART:${g.start}` : `DTSTART;VALUE=DATE:${g.start}`, g.timed ? `DTEND:${g.end}` : `DTEND;VALUE=DATE:${g.end}`,
          ...(g.rrule ? [g.rrule] : []), `SUMMARY:${icsEsc(g.summary)}`, `DESCRIPTION:${icsEsc(g.desc)}`,
          ...(it.place ? [`LOCATION:${icsEsc(it.place)}`] : []), 'TRANSP:TRANSPARENT',
          'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(g.summary)}`, `TRIGGER:-P${Math.max(1, ev.lead)}D`, 'END:VALARM',
          'END:VEVENT');
        continue;
      }
      const { summary, desc } = calText(it);
      L.push('BEGIN:VEVENT', `UID:${it.id}-${ymd(ev.due)}@takecare`, `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${ymd(ev.due)}`, `DTEND;VALUE=DATE:${ymd(addDays(ev.due, 1))}`,
        `SUMMARY:${icsEsc(summary)}`, `DESCRIPTION:${icsEsc(desc)}`, 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(summary)}`, `TRIGGER:-P${Math.max(1, ev.lead)}D`, 'END:VALARM',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(summary)}`, 'TRIGGER:-P1D', 'END:VALARM',
        'END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return { text: L.join('\r\n'), n };
  }
  function exportIcs(items, name) {
    const { text, n } = buildIcs(items);
    if (!n) { toast('Tarihli kayıt yok', { warn: true }); return; }
    download(name, text, 'text/calendar;charset=utf-8');
    toast(`${n} etkinlik .ics olarak indirildi`);
  }
  function download(name, content, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: mime }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ================= Bildirimler ================= */
  function checkReminders(silentToast) {
    const list = S.data.items.filter(i => isGen(i) || carVisible(i)).map(it => ({ it, ev: evalItem(it) }))
      .filter(x => x.ev.status === 'danger' || x.ev.status === 'warn').sort((a, b) => sortKey(a.ev) - sortKey(b.ev));
    if (!list.length) return;
    if (!silentToast) {
      const late = list.filter(x => x.ev.late).length, soon = list.length - late;
      toast([late ? `${late} kayıt gecikmiş` : '', soon ? `${soon} kayıt yaklaşıyor` : ''].filter(Boolean).join(', '), { warn: true, action: 'Göster', onAction: () => { S.view.mod = 'all'; S.view.filter = 'soon'; S.view.vehicle = 'all'; render(); } });
    }
    if (!S.data.settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
    const key = 'takecare.notified', day = toISO(today());
    if (localStorage.getItem(key) === day) return;
    localStorage.setItem(key, day);
    const body = list.slice(0, 5).map(({ it, ev }) => `• ${it.title || CATS[it.cat].name} (${ev.gen ? CATS[it.cat].short : vLabel(vehicleById(it.vehicleId))}) — ${dayText(ev)}`).join('\n') + (list.length > 5 ? `\n+${list.length - 5} kayıt daha` : '');
    try { new Notification('TakeCar-e hatırlatma', { body, icon: 'assets/icon-192.png', tag: 'takecare-daily' }); } catch (e) { console.warn(e); }
  }

  /* ================= Google Drive senkronu köprüsü (assets/sync.js ile) ================= */
  const LOCAL_SETTINGS = ['lastVehicle', 'syncBannerDismissed'];
  const SYNC_UI = {
    local:      { icon: 'i-cloud-off',   text: 'Yalnızca bu cihazda' },
    noload:     { icon: 'i-cloud-off',   text: 'Senkron yüklenemedi — bu cihazda saklanıyor' },
    connecting: { icon: 'i-cloud',       text: 'Google Drive ile eşitleniyor…' },
    signedout:  { icon: 'i-cloud-off',   text: 'Drive’a bağlı değil — yalnızca bu cihazda' },
    expired:    { icon: 'i-cloud',       text: 'Drive oturumu yenilenecek — herhangi bir yere dokunman yeterli' },
    synced:     { icon: 'i-cloud-check', text: 'Google Drive ile eşit' },
    pending:    { icon: 'i-cloud',       text: 'Değişiklikler Drive’a gönderilecek…' },
    offline:    { icon: 'i-cloud-off',   text: 'Çevrimdışı — değişiklikler bağlantı gelince gönderilecek' },
    error:      { icon: 'i-alert',       text: 'Senkron hatası' },
  };
  function syncButtonHTML() {
    const u = SYNC_UI[S.sync.state] || SYNC_UI.local;
    return `${icon(u.icon)}<span class="sync-dot"></span>`;
  }
  function paintSync() {
    const b = $('#sync-btn'); if (!b) return;
    const u = SYNC_UI[S.sync.state] || SYNC_UI.local;
    b.innerHTML = syncButtonHTML();
    b.dataset.state = S.sync.state;
    b.title = (S.sync.note || u.text) + (S.sync.user ? `\n${S.sync.user.email}` : '');
  }
  function setSyncState(s) {
    const prev = S.sync.state;
    S.sync = { ...S.sync, note: '', ...s };
    paintSync(); refreshSettings();
    // Sayfayı yalnızca senkron durumuna bağlı içerik (uyarı şeridi, "Drive'a bağlan" düğmesi) gerçekten değiştiyse yeniden çiz.
    // Arka plandaki dakikalık eşitlemede "eşitleniyor → eşit" geçişi yalnızca üstteki bulut simgesini değiştirir.
    if (prev !== S.sync.state) {
      const key = st => { const keep = S.sync.state; S.sync.state = st; const k = bannerHTML() + (st === 'signedout'); S.sync.state = keep; return k; };
      if (key(prev) !== key(S.sync.state)) render();
    }
  }
  /** Drive’dan gelen veriyi uygular; yalnızca bu cihaza ait ayarlar korunur. */
  function applyRemote(d) {
    const keep = Object.fromEntries(LOCAL_SETTINGS.map(k => [k, S.data.settings[k]]));
    const next = normalize({ ...d, settings: { ...(d.settings || {}), ...keep } });
    const sig = x => JSON.stringify([x.vehicles, x.items, x.settings]);
    if (sig(next) === sig(S.data)) return;
    next.updatedAt = Date.now();
    S.data = next; saveLocal(); render(); refreshSettings();
  }
  const fmtAgo = t => { if (!t) return ''; const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'az önce' : s < 3600 ? `${Math.round(s / 60)} dk önce` : new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };

  /* ---- Yerel (file://) sürümden online sürüme veri aktarımı ----
   * Eski sürüm Edge'de dosyadan açıldığı için verisi file:// kaynağının localStorage'ında duruyor;
   * online sürüm buna erişemez. "Verilerimi online sürüme taşı" online sürümü yeni pencerede açar,
   * veriyi postMessage ile yalnızca o adrese gönderir. Kaynaktaki veri silinmez. */
  function moveOnline() {
    if (!ONLINE_URL) return;
    const w = window.open(ONLINE_URL + (ONLINE_URL.includes('?') ? '&' : '?') + 'from=local', 'takecare-online');
    if (!w) { toast('Pencere açılamadı. Bunun yerine Ayarlar → Yedek indir ile dosya olarak taşıyabilirsin.', { warn: true }); return; }
    const onMsg = e => {
      if (e.origin !== ONLINE_ORIGIN || e.source !== w) return;
      if (e.data?.type === 'takecare:ready') w.postMessage({ type: 'takecare:data', data: S.data }, ONLINE_ORIGIN);
      if (e.data?.type === 'takecare:done') { removeEventListener('message', onMsg); toast('Veriler online sürüme aktarıldı. Buradaki kopya silinmedi, yedek olarak duruyor.'); }
    };
    addEventListener('message', onMsg);
  }
  function receiveHandoff() {
    if (!IS_WEB || !window.opener || !/[?&]from=local\b/.test(location.search)) return;
    history.replaceState(null, '', location.pathname);
    const onMsg = async e => {
      if (e.source !== window.opener || e.data?.type !== 'takecare:data') return;
      removeEventListener('message', onMsg);
      const fd = e.data.data;
      if (!fd || !Array.isArray(fd.vehicles) || !Array.isArray(fd.items)) return;
      const has = S.data.vehicles.length || S.data.items.length;
      const ok = await confirmBox(`Bilgisayardaki eski sürümden <b>${fd.vehicles.length} araç, ${fd.items.length} kayıt</b> geldi.` +
        (has ? ' Bu cihazda zaten veri var; gelen veriler bunlarla <b>birleştirilecek</b> (aynı kayıtlarda gelen sürüm geçerli olur).' : ' Bu cihaza alınsın mı?') +
        '<br><br>Sonrasında Google Drive’a bağladığında oraya kopyalanıp doğrulanacak. Eski sürümdeki veriler silinmez.', { ok: 'Aktar', title: 'Veri aktarımı' });
      if (!ok) return;
      try { localStorage.setItem('takecare.backup.handoff', JSON.stringify({ at: new Date().toISOString(), data: S.data })); } catch { }
      const byId = (a, b) => { const m = new Map(a.map(x => [x.id, x])); b.forEach(x => m.set(x.id, x)); return [...m.values()]; };
      S.data = normalize({ ...fd, vehicles: byId(S.data.vehicles, fd.vehicles), items: byId(S.data.items, fd.items), settings: { ...S.data.settings, theme: fd.settings?.theme || S.data.settings.theme, notify: fd.settings?.notify ?? S.data.settings.notify } });
      if (S.data.vehicles.length === 1) S.view.vehicle = S.data.vehicles[0].id;
      save(); render();
      try { window.opener.postMessage({ type: 'takecare:done' }, '*'); } catch { }
      if (window.TCSync?.live) window.TCSync.verify('import');
      else toast('Veriler alındı. Cihazlar arası senkron için Google Drive’a bağlan.', { action: 'Bağlan', onAction: () => window.TCSync?.signIn() });
    };
    addEventListener('message', onMsg);
    // file:// kaynağının origin'i "null" olduğundan hedef '*'; mesaj yalnızca hazır sinyalidir, veri içermez
    window.opener.postMessage({ type: 'takecare:ready' }, '*');
  }

  function importJson() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      try {
        const fd = JSON.parse(await f.text());
        if (!Array.isArray(fd.vehicles)) throw new Error('Geçerli bir TakeCar-e dosyası değil');
        if (!Array.isArray(fd.items)) fd.items = [];
        if (S.data.vehicles.length && !await confirmBox(`Yedekteki veriler (${fd.vehicles.length} araç, ${fd.items.length} kayıt) mevcut verilerin yerini alacak${window.TCSync?.live ? ' — Drive’da ve diğer cihazlarında da' : ''}. Devam edilsin mi?`, { ok: 'Yükle' })) return;
        try { localStorage.setItem('takecare.backup.import', JSON.stringify({ at: new Date().toISOString(), data: S.data })); } catch { }
        const keep = Object.fromEntries(LOCAL_SETTINGS.map(k => [k, S.data.settings[k]]));
        S.data = normalize({ ...fd, settings: { ...(fd.settings || {}), ...keep } });
        if (S.data.vehicles.length === 1) S.view.vehicle = S.data.vehicles[0].id;
        save(); closeModal(); render();
        if (window.TCSync?.live) window.TCSync.verify('import');
        else toast('Yedek yüklendi');
      } catch (e) { toast('Yüklenemedi: ' + e.message, { warn: true }); }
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
        ? p('Bu sürüm bilgisayardaki dosyadan açıldı; Google Drive senkronu yalnızca online sürümde çalışır.') + (ONLINE_URL ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">${S.data.vehicles.length ? `<button class="btn sm primary" data-s="move-online">${icon('i-upload')}Verilerimi online sürüme taşı</button>` : ''}<a class="btn sm" href="${esc(ONLINE_URL)}">Online sürümü aç</a></div>` : '')
        : p('Drive senkronu yapılandırılmamış. Veriler yalnızca bu cihazda saklanıyor.');
    } else if (!u) {
      syncBox = p(sy.state === 'noload' ? esc(sy.error) : 'Google Drive’ına bağlarsan kayıtların <b>kendi Drive’ındaki</b> tek bir dosyada saklanır; aynı hesapla bağladığın her cihazda kendiliğinden görünür. Uygulamanın sunucusu yok, verilerini geliştirici dahil kimse görmez. İnternet yokken de çalışır, bağlantı gelince eşitler.')
        + (sy.state === 'signedout' ? `<button class="btn sm primary" data-s="sign-in" style="margin-bottom:10px">${icon('i-google')}Google Drive’a bağlan</button>` : '');
    } else {
      syncBox = `<div class="vrow sync-row" data-state="${sy.state}" style="margin-bottom:10px">
          ${u.photo ? `<img class="avatar" src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : icon('i-cloud')}
          <div class="grow"><div class="t">${esc(u.name || u.email)}</div><div class="s">${esc(u.email)}</div>
          <div class="s sync-status">${icon(ui.icon)}${esc(sy.note || ui.text)}${sy.state === 'synced' && sy.lastSync ? ` · ${fmtAgo(sy.lastSync)}` : ''}</div></div>
          <button class="btn sm" data-s="sync-now" title="Drive’daki dosyayla karşılaştır">${icon('i-refresh')}Şimdi doğrula</button>
          <button class="btn sm ghost" data-s="sign-out">Bağlantıyı kes</button></div>`
        + (sy.error && sy.state === 'error' ? p(`<span style="color:var(--danger)">${esc(sy.error)}</span>`) : '')
        + (sy.state === 'connecting' && sy.error ? p(esc(sy.error)) : '');
    }
    $('.modal-body', ov).innerHTML = `
      <div class="sub-h" style="margin-top:0">${icon('i-cloud')} Senkronizasyon</div>
      ${syncBox}

      <div class="sub-h">${icon('i-palette')} Tema</div>
      <div class="theme-grid">${THEMES.map(t => `<button class="theme-opt ${st.theme === t.id ? 'active' : ''}" data-theme-id="${t.id}">
        <div class="theme-prev" style="background:${t.p[0]}"><i style="background:${t.p[1]};height:60%"></i><i style="background:${t.p[2]};height:100%"></i><i style="background:${t.p[1]};height:40%"></i></div><b>${t.name}</b></button>`).join('')}</div>

      <div class="sub-h">Manuel yedek</div>
      ${p('Senkrondan bağımsız, elle alınan JSON yedeği. Dışa aktardığın dosyayı istediğin yerde (ör. Drive) saklayabilir, gerekirse içe aktarabilirsin.')}
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn sm" data-s="export">${icon('i-download')}Dışa aktar (yedek indir)</button>
        <button class="btn sm" data-s="import">${icon('i-upload')}İçe aktar (yedekten yükle)</button>
      </div>

      <div class="sub-h">Bildirimler</div>
      <label class="check"><input type="checkbox" id="s-notify" ${st.notify ? 'checked' : ''}>Uygulama açıldığında yaklaşan tarihler için bildirim göster (günde bir kez)</label>
      <div style="display:flex;gap:8px;margin-top:10px;align-items:center;flex-wrap:wrap">
        ${perm === 'default' ? `<button class="btn sm primary" data-s="perm">${icon('i-bell')}Bildirim izni ver</button>` : ''}
        ${perm === 'granted' ? `<button class="btn sm" data-s="test">${icon('i-bell')}Test bildirimi</button><span class="muted" style="font-size:12px">İzin verildi</span>` : ''}
        ${perm === 'denied' ? '<span class="muted" style="font-size:12px">Bildirim izni tarayıcıda engellenmiş. Adres çubuğundaki site ayarlarından açabilirsin.</span>' : ''}
        ${perm === 'unsupported' ? '<span class="muted" style="font-size:12px">Bu tarayıcı bildirimleri desteklemiyor.</span>' : ''}
      </div>

      <div class="sub-h">Google Takvim</div>
      <p class="muted" style="font-size:13px;line-height:1.6;margin:0 0 10px">Kartlardaki <b>Takvim</b> butonu etkinliği Google Takvim'de başlığı, tarihi, saati, yeri ve tekrarı (her yıl / her ay) dolu olarak açar; sen sadece <b>Kaydet</b>'e basarsın. İpucu: Google Takvim'de <b>“TakeCar-e”</b> adında ayrı bir takvim oluştur ve bu takvimin <b>tüm gün etkinlikleri</b> için varsayılan bildirimleri (ör. 7 gün, 1 gün önce; e-posta ve bildirim) ayarla. Etkinlikleri o takvime kaydettiğinde telefonuna bildirim ve istersen e-posta gelir.</p>
      <button class="btn sm" data-s="ics">${icon('i-cal')}Tüm kayıtları .ics olarak indir</button>

      <div class="sub-h">Tehlikeli bölge</div>
      <button class="btn sm danger" data-s="reset">${icon('i-trash')}Tüm verileri sıfırla</button>`;
  }
  function openSettings() {
    settingsOv = openModal({
      title: 'Ayarlar', body: '',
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
            case 'export': return download(`takecare-yedek-${toISO(today())}.json`, JSON.stringify(S.data, null, 2), 'application/json');
            case 'import': return importJson();
            case 'perm': await Notification.requestPermission(); drawSettings(ov); return;
            case 'test': try { new Notification('TakeCar-e', { body: 'Bildirimler çalışıyor 🚗', icon: 'assets/icon-192.png' }); } catch (err) { toast('Bildirim gösterilemedi', { warn: true }); } return;
            case 'ics': return exportIcs(S.data.items.filter(i => isGen(i) || carVisible(i)), 'takecare-tum-kayitlar.ics');
            case 'reset':
              if (!await confirmBox(`Tüm araçlar, kayıtlar ve geçmiş silinecek${window.TCSync?.live ? ' — <b>Drive’da ve senkronlu tüm cihazlarında da</b>' : ''}. Bu işlem geri alınamaz; istersen önce Dışa aktar ile yedek al.`, { ok: 'Her şeyi sil', danger: true })) return;
              try { localStorage.setItem('takecare.backup.reset', JSON.stringify({ at: new Date().toISOString(), data: S.data })); } catch { }
              S.data = { ...defaultData(), settings: { ...defaultData().settings, theme: S.data.settings.theme, syncBannerDismissed: S.data.settings.syncBannerDismissed } }; save(); closeModal(); render(); toast('Tüm veriler silindi'); return;
          }
        });
      },
    });
  }

  function openAbout() {
    openModal({
      title: 'Hakkında',
      body: `<div class="about">
        <img class="logo-xl" src="assets/icon.svg?v=3" alt="TakeCar-e simgesi">
        <h2>TakeCar<span>-e</span></h2>
        <div class="ver">Sürüm ${APP.version}</div>
        <p>Hatırlanması gereken tüm tarihleri tek ekranda toplayan kişisel takip uygulaması. Araç vergisi, muayene, sigorta ve bakımın yanında doğum günleri, yıldönümleri, davetler, randevular ve ödemeleri geri sayımla izler, zamanı geldiğinde hatırlatır.</p>
        <div class="feat">
          <div>${icon('i-car')}Sınırsız araç</div>
          <div>${icon('g-dogum')}Doğum günü, yıldönümü, davet</div>
          <div>${icon('i-refresh')}Tek tıkla dönem yenileme</div>
          <div>${icon('i-gauge')}Km'ye göre bakım tahmini</div>
          <div>${icon('i-chart')}Gider raporu</div>
          <div>${icon('i-bell')}Yaklaşan tarih bildirimi</div>
          <div>${icon('i-cal')}Google Takvim entegrasyonu</div>
          <div>${icon('i-cloud-check')}Cihazlar arası senkron</div>
          <div>${icon('i-cloud-off')}Çevrimdışı çalışma</div>
          <div>${icon('i-palette')}6 farklı tema</div>
        </div>
        <div class="dev">Bu uygulama <b>Berkay Çelik</b> tarafından geliştirilmiştir. Ücretsiz, reklamsız ve sınırsızdır.</div>
        <div class="iletisim">
          <div><b>Her türlü geri bildirim beni mutlu eder</b>
            <span>Görüşünü, önerini ya da fark ettiğin bir hatayı paylaşırsan uygulamayı birlikte daha iyi hâle getirebiliriz.</span></div>
          <span class="iletisim-btns"><a class="btn primary" href="https://www.instagram.com/berkay.celik52/" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>@berkay.celik52</a>
          <a class="btn" href="mailto:info@berkaycelik.net"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>info@berkaycelik.net</a></span>
        </div>
        <p style="font-size:12px;margin-top:14px">© ${Math.max(APP.year, today().getFullYear())} Berkay Çelik · Tüm hakları saklıdır. · <a href="gizlilik.html" target="_blank" rel="noopener">Gizlilik Politikası</a></p>
      </div>`,
    });
  }

  /* ================= Olaylar ================= */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    const id = el.dataset.id;
    switch (el.dataset.act) {
      case 'about': return openAbout();
      case 'new-item': return openNewMenu(el);
      case 'new-gen': return openGenForm(null, el.dataset.cat);
      case 'tab': return setTab(el.dataset.v);
      case 'expenses': return openExpenses();
      case 'vehicles': return openVehicles();
      case 'settings': return openSettings();
      case 'add-vehicle': return openVehicleForm();
      case 'edit-vehicle': return openVehicleForm(vehicleById(id));
      case 'km': return openKm(id);
      case 'renew': return openRenew(id);
      case 'cal': return openGcal(id);
      case 'edit': { const it = itemById(id); return isGen(it) ? openGenForm(it) : openItemForm(it); }
      case 'sel-vehicle': S.view.vehicle = id; S.data.settings.lastVehicle = id; saveLocal(); return render();
      case 'filter': S.view.filter = el.dataset.v; return render();
      case 'sort': S.view.sort = el.dataset.v; return render();
      case 'sync': return ((S.sync.state === 'signedout' || S.sync.state === 'expired') && window.TCSync?.available) ? window.TCSync.signIn() : openSettings();
      case 'sign-in': return window.TCSync?.signIn();
      case 'move-online': return moveOnline();
      case 'import-json': return importJson();
      case 'dismiss-banner': S.data.settings.syncBannerDismissed = true; saveLocal(); return render();
      case 'menu': {
        const it = itemById(id); if (!it) return;
        if (isGen(it)) return openMenu(el, [
          { icon: 'i-cal', label: "Google Takvim'e ekle", run: () => openGcal(id) },
          { icon: 'i-download', label: '.ics dosyası indir', run: () => exportIcs([it], `takecare-${it.cat}.ics`) },
          { icon: 'i-edit', label: 'Düzenle', run: () => openGenForm(it) },
          '-',
          { icon: 'i-trash', label: 'Sil', danger: true, run: () => deleteItem(id) },
        ]);
        return openMenu(el, [
          { icon: 'i-refresh', label: 'Yeni döneme geçir', run: () => openRenew(id) },
          { icon: 'i-history', label: 'Geçmiş ve harcamalar', run: () => openHistory(id) },
          { icon: 'i-cal', label: "Google Takvim'e ekle", run: () => openGcal(id) },
          { icon: 'i-download', label: '.ics dosyası indir', run: () => exportIcs([it], `takecare-${it.cat}.ics`) },
          { icon: 'i-edit', label: 'Düzenle', run: () => openItemForm(it) },
          '-',
          { icon: 'i-trash', label: 'Sil', danger: true, run: () => deleteItem(id) },
        ]);
      }
    }
  });
  document.addEventListener('input', e => { if (e.target.id === 'q') { S.view.q = e.target.value; renderGrid(); } });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (menuEl) return closeMenu();
      const c = $$('.overlay.confirm').pop(); if (c) { c.querySelector('[data-r="0"]').click(); return; }
      if ($('#modal-root').innerHTML) return closeModal();
    }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if (!typing && !$('#modal-root').innerHTML) {
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openNewMenu($('[data-act="new-item"]')); }
      if (e.key === '/') { e.preventDefault(); $('#q')?.focus(); }
    }
  });

  /* ================= Başlangıç ================= */
  async function init() {
    S.data = loadLocal();
    S.view.vehicle = S.data.settings.lastVehicle || 'all';
    if (S.data.vehicles.length === 1 && S.view.vehicle === 'all') S.view.vehicle = S.data.vehicles[0].id;
    render();
    paintSync();
    receiveHandoff();
    if (IS_WEB && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
    setInterval(tick, 1000);
    setInterval(() => checkReminders(true), 3600 * 1000);
    setInterval(() => { if (S.sync.state === 'synced') refreshSettings(); }, 30000);
    setTimeout(() => checkReminders(false), 800);
  }
  init();

  // Senkron modülü (sync.js) ve geliştirme / test için
  window.TakeCarE = {
    S, render, evalItem, APP,
    getData: () => JSON.parse(JSON.stringify(S.data)),
    applyRemote, setSyncState, toast, confirmBox, chooseBox,
  };
})();
