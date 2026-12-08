/*
 * Memora — Google Drive senkronu
 * Berkay Çelik tarafından geliştirilmiştir.
 *
 * Veriler kullanıcının KENDİ Google Drive’ındaki "memora-senkron.json" dosyasında tutulur
 * (TakeCar-e döneminde açılmış "takecare-senkron.json" bulunursa ilk eşitlemede adı değiştirilir).
 * Uygulamanın sunucusu yoktur; tarayıcı doğrudan Google'a bağlanır. "drive.file" izniyle
 * uygulama Drive’da yalnızca kendi oluşturduğu dosyayı görebilir.
 *
 * Eşitleme kayıt bazında üç yönlü birleştirmedir: son eşitlemedeki hal (base), bu cihaz (yerel)
 * ve Drive’daki dosya (uzak) karşılaştırılır; yalnızca bir tarafta değişen kayıt o taraftan alınır.
 * İki tarafta da aynı kayıt farklı değiştiyse bu cihazdaki geçerli olur. Yerel kopya her zaman durur,
 * internet yokken uygulama çalışmaya devam eder ve bağlantı gelince eşitler.
 */
'use strict';
(() => {
  const TC = window.Memora;
  const t = (s, v) => TC.t ? TC.t(s, v) : s;
  const CFG = window.MEMORA_CONFIG || {};
  const CLIENT_ID = CFG.googleClientId || '';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const API = 'https://www.googleapis.com';
  const FILE = 'memora-senkron.json';
  const OLD_FILE = 'takecare-senkron.json';
  const ST_KEY = 'takecare.drive';        // { bagli, token, bitis, hesap, id }
  const BASE_KEY = 'takecare.drive.base'; // son eşitlemede iki tarafın uzlaştığı veri
  const DIRTY_KEY = 'takecare.drive.dirty';
  const BACKUP_KEY = 'takecare.backup';
  const SHARED = ['theme', 'notify'];
  const DEBOUNCE = 2500, POLL = 60000;
  const DESC = 'Memora hatırlatıcıların. Uygulama tarafından otomatik güncellenir; silme ya da adını değiştirme.';

  const readJSON = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
  const writeJSON = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn(e); } };
  const stable = o => {
    if (Array.isArray(o)) return '[' + o.map(stable).join(',') + ']';
    if (o && typeof o === 'object') return '{' + Object.keys(o).filter(k => o[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(o[k])).join(',') + '}';
    return JSON.stringify(o === undefined ? null : o);
  };
  const pickShared = s => Object.fromEntries(SHARED.filter(k => s && s[k] !== undefined).map(k => [k, s[k]]));
  const counts = d => t('{n} hatırlatıcı', { n: d.items.length }) + (d.vehicles.length ? ', ' + t('{n} araç', { n: d.vehicles.length }) : '');

  let st = readJSON(ST_KEY);
  let gis = null, pending = null, timer = null, poller = null, running = false, again = false;
  const ui = { state: 'connecting', error: '', lastSync: 0 };
  const enabled = /^https?:$/.test(location.protocol) && !!CLIENT_ID;
  const connected = () => !!(enabled && st && st.bagli);
  const hasToken = () => !!(st && st.token && Date.now() < st.bitis);
  const save = () => writeJSON(ST_KEY, st);

  /* ---------- durum ---------- */
  function paint(state, error = '') {
    ui.state = state; ui.error = error;
    TC.setSyncState({ state, error, lastSync: ui.lastSync, user: connected() ? { email: st.hesap || 'Google Drive', name: st.hesap || 'Google Drive' } : null, pending: !!localStorage.getItem(DIRTY_KEY) });
  }
  function idleState() {
    if (!enabled) return paint('local');
    if (!connected()) return paint('signedout');
    if (!navigator.onLine) return paint('offline');
    if (!hasToken()) return paint('expired');
    paint(localStorage.getItem(DIRTY_KEY) ? 'pending' : 'synced');
  }

  /* ---------- Google kimlik (token) ---------- */
  function loadGis() {
    if (!enabled || gis) return;
    const init = () => {
      gis = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID, scope: SCOPE,
        callback: r => { const p = pending; pending = null; if (p) r.error ? p.fail(new Error(r.error_description || r.error)) : p.ok(r); },
        error_callback: e => { const p = pending; pending = null; if (p) p.fail(new Error(e.type === 'popup_closed' ? t('Giriş penceresi kapatıldı') : e.type === 'popup_failed_to_open' ? t('Giriş penceresi açılamadı (açılır pencere engelleyicisini kontrol et)') : (e.message || e.type))); },
      });
    };
    if (window.google?.accounts?.oauth2) return init();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = init;
    s.onerror = () => { if (connected()) idleState(); };
    document.head.appendChild(s);
  }
  // Bir tıklama içinden çağrılmalı (açılır pencere)
  function requestToken(first) {
    return new Promise((ok, fail) => {
      if (!gis) return fail(new Error(t('Google bileşeni henüz yüklenmedi; birkaç saniye sonra tekrar dene')));
      pending = { ok, fail };
      gis.requestAccessToken({ prompt: first ? 'consent' : '', ...(st?.hesap ? { login_hint: st.hesap } : {}) });
    });
  }
  async function authorize(first) {
    const r = await requestToken(first);
    if (!r.scope || !r.scope.includes(SCOPE)) throw new Error(t('Drive izni verilmedi. Girişte Google Drive kutusunu işaretlemen gerekiyor'));
    st = { ...(st || {}), bagli: true, token: r.access_token, bitis: Date.now() + (r.expires_in - 120) * 1000 };
    save();
  }

  /* ---------- Drive istekleri ---------- */
  const headers = extra => ({ Authorization: 'Bearer ' + st.token, ...extra });
  async function call(url, opt = {}) {
    let r;
    try { r = await fetch(url, { cache: 'no-store', ...opt, headers: headers(opt.headers) }); }
    catch { throw Object.assign(new Error(t('İnternet bağlantısı yok')), { offline: true }); }
    if (r.status === 401) { st.token = null; save(); throw Object.assign(new Error(t('Google oturumunun süresi doldu')), { expired: true }); }
    if (r.status === 404) throw Object.assign(new Error(t('Drive dosyası bulunamadı')), { missing: true });
    if (r.status === 403 || r.status === 429) throw new Error(t('Google Drive isteği şu an reddetti (izin ya da hız sınırı); biraz sonra tekrar denenecek'));
    if (!r.ok) throw new Error(t('Google Drive yanıtı: ') + r.status);
    return r;
  }
  async function findFile() {
    const q = encodeURIComponent(`(name='${FILE}' or name='${OLD_FILE}') and trashed=false`);
    const j = await (await call(`${API}/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,name)&spaces=drive`)).json();
    const f = (j.files || []).find(x => x.name === FILE) || j.files?.[0];
    return f ? f.id : null;
  }
  // TakeCar-e döneminden kalan dosyanın adını bir kez Memora adına çevirir (içerik ve kimlik aynı kalır)
  async function renameOld() {
    if (st.renamed || !st.id) return;
    try {
      const j = await (await call(`${API}/drive/v3/files/${st.id}?fields=name`)).json();
      if (j.name !== FILE) await call(`${API}/drive/v3/files/${st.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: FILE, description: DESC }) });
      st.renamed = true; save();
    } catch (e) { if (e.offline || e.expired) throw e; console.warn('Drive dosya adı güncellenemedi:', e.message); }
  }
  async function readRemote() {
    if (!st.id) { st.id = await findFile(); save(); if (!st.id) return null; }
    await renameOld();
    try {
      const t = await (await call(`${API}/drive/v3/files/${st.id}?alt=media`)).text();
      return t.trim() ? JSON.parse(t) : null;
    } catch (e) { if (e.missing) { st.id = null; save(); return null; } throw e; }
  }
  async function writeRemote(data) {
    const body = JSON.stringify({ app: 'Memora', version: 3, savedAt: new Date().toISOString(), ...data }, null, 1);
    if (st.id) {
      try { await call(`${API}/upload/drive/v3/files/${st.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body }); return; }
      catch (e) { if (!e.missing) throw e; st.id = null; }
    }
    const b = 'tc' + Date.now();
    const multipart = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
      JSON.stringify({ name: FILE, mimeType: 'application/json', description: DESC }) +
      `\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`;
    const j = await (await call(`${API}/upload/drive/v3/files?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: multipart })).json();
    if (!j.id) throw new Error(t('Google Drive dosyası oluşturulamadı'));
    st.id = j.id; st.renamed = true; save();
  }
  async function accountEmail() {
    try { st.hesap = (await (await call(`${API}/drive/v3/about?fields=user(emailAddress)`)).json()).user.emailAddress; save(); } catch { }
  }

  /* ---------- birleştirme ---------- */
  const core = d => ({ vehicles: d?.vehicles || [], items: d?.items || [], categories: d?.categories || [], settings: pickShared(d?.settings) });
  function mergeList(base, local, remote) {
    const B = new Map(base.map(x => [x.id, stable(x)])), L = new Map(local.map(x => [x.id, x])), R = new Map(remote.map(x => [x.id, x]));
    const out = [], seen = new Set();
    const pick = id => {
      const b = B.get(id), l = L.has(id) ? stable(L.get(id)) : undefined, r = R.has(id) ? stable(R.get(id)) : undefined;
      if (l === r) return L.get(id);
      if (l === b) return R.get(id);            // yalnızca uzakta değişmiş (silinmiş olabilir)
      if (r === b) return L.get(id);            // yalnızca yerelde değişmiş (silinmiş olabilir)
      if (l === undefined) return R.get(id);    // biri silmiş, öbürü değiştirmiş: değişen kalsın
      if (r === undefined) return L.get(id);
      return L.get(id);                          // ikisi de farklı değiştirmiş: bu cihaz geçerli
    };
    for (const id of [...L.keys(), ...R.keys()]) {
      if (seen.has(id) || id == null) continue; seen.add(id);
      const v = pick(id); if (v !== undefined) out.push(v);
    }
    return out;
  }
  function merge(base, local, remote) {
    const s = {};
    for (const k of SHARED) {
      const b = stable(base.settings[k]), l = stable(local.settings[k]), r = stable(remote.settings[k]);
      const v = l === r || r === b ? local.settings[k] : l === b ? remote.settings[k] : local.settings[k];
      if (v !== undefined) s[k] = v;
    }
    return { vehicles: mergeList(base.vehicles, local.vehicles, remote.vehicles), items: mergeList(base.items, local.items, remote.items), categories: mergeList(base.categories, local.categories, remote.categories), settings: s };
  }
  const same = (a, b) => stable(a.vehicles) === stable(b.vehicles) && stable(a.items) === stable(b.items) && stable(a.categories) === stable(b.categories) && stable(a.settings) === stable(b.settings);

  /* ---------- eşitleme ---------- */
  async function sync({ verify = false, label = '' } = {}) {
    if (!connected()) return idleState();
    if (!hasToken()) { armRenew(); return idleState(); }
    if (!navigator.onLine) return paint('offline');
    if (running) { again = true; return; }
    running = true; clearTimeout(timer); timer = null;
    paint(localStorage.getItem(DIRTY_KEY) ? 'pending' : 'connecting');
    try {
      const full = TC.getData();
      const local = core(full);
      const remoteRaw = await readRemote();
      const remote = core(remoteRaw);
      const baseRaw = readJSON(BASE_KEY);
      const firstHere = !baseRaw;
      if (firstHere && (local.vehicles.length || local.items.length)) writeJSON(BACKUP_KEY, { at: new Date().toISOString(), reason: 'drive-first-sync', email: st.hesap, data: full });
      const merged = merge(core(baseRaw), local, remote);
      if (!same(merged, local)) TC.applyRemote({ ...full, ...merged, settings: { ...full.settings, ...merged.settings } });
      const wrote = !remoteRaw || !same(merged, remote);
      if (wrote) {
        await writeRemote(merged);
        if (verify || firstHere) {
          const back = core(await readRemote());
          if (!same(back, merged)) throw new Error(t('Drive’dan geri okunan veri bu cihazdakiyle eşleşmedi'));
        }
      }
      writeJSON(BASE_KEY, merged);
      localStorage.removeItem(DIRTY_KEY);
      ui.lastSync = Date.now();
      idleState();
      if (firstHere && (merged.vehicles.length || merged.items.length)) TC.toast(t(wrote ? '{x} Google Drive’a kopyalandı ve doğrulandı. Bu cihazdaki eski kopya da yedek olarak duruyor.' : '{x} Google Drive’a bağlandı. Bu cihazdaki eski kopya da yedek olarak duruyor.', { x: counts(merged) }));
      else if (verify) TC.toast(label === 'import' ? t('Yedek Drive’a yüklendi ve doğrulandı ({x})', { x: counts(merged) }) : t('Drive ile eşit ✓ ({x})', { x: counts(merged) }));
    } catch (e) {
      console.warn(e);
      if (e.offline) paint('offline');
      else if (e.expired) { armRenew(); idleState(); }
      else { paint('error', t('Eşitlenemedi: {e}. Veriler bu cihazda duruyor.', { e: e.message })); if (verify) TC.toast(e.message, { warn: true }); }
    } finally {
      running = false;
      if (again) { again = false; sync(); }
    }
  }
  function schedule() {
    if (!connected()) return;
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; sync(); }, DEBOUNCE);
  }

  // Google erişim izni 1 saat geçerlidir ve sunucusuz bir web uygulamasında yalnızca bir kullanıcı
  // dokunuşuyla (açılır pencere izni) yenilenebilir. Bağlantı bir kez kurulduysa uygulamadaki ilk
  // dokunuşta kendiliğinden yenilenir; hesap ve izin zaten verildiği için pencere açılıp hemen kapanır.
  // Başarısız olursa kalıcı olarak vazgeçilmez: kısa bir aradan sonra bir sonraki dokunuşta yeniden denenir.
  let renewArmed = false, renewBusy = false, renewAfter = 0;
  function armRenew() {
    if (renewArmed || !connected()) return;
    renewArmed = true;
    document.addEventListener('click', onRenewClick, true);
  }
  function onRenewClick(ev) {
    if (!connected() || hasToken()) return disarm();
    if (!gis || renewBusy || Date.now() < renewAfter || !navigator.onLine) return;
    if (ev.target.closest?.('[data-act="sign-in"],[data-s="sign-in"],[data-s="sync-now"],[data-s="sign-out"],[data-act="sync"]')) return;
    renewBusy = true;
    authorize(false).then(() => { disarm(); sync(); }).catch(e => {
      renewAfter = Date.now() + 20000;
      console.warn('Drive oturumu yenilenemedi:', e.message);
      paint('expired', '');
    }).finally(() => { renewBusy = false; });
  }
  function disarm() { renewArmed = false; document.removeEventListener('click', onRenewClick, true); }

  /* ---------- dışa açık ---------- */
  async function signIn() {
    if (!enabled) return TC.toast(t('Drive senkronu bu sürümde kullanılamıyor'), { warn: true });
    const first = !connected();
    try {
      paint('connecting');
      await authorize(first);
      if (first) { await accountEmail(); writeJSON(BASE_KEY, null); }
      disarm();
      await sync({ verify: first });
      startPolling();
    } catch (e) {
      if (first) { st = null; save(); }
      if (connected()) { armRenew(); paint('expired'); } else paint('signedout', t('Bağlanılamadı: ') + e.message);
      TC.toast(t('Bağlanılamadı: ') + e.message, { warn: true });
    }
  }
  async function signOut() {
    if (!connected()) return;
    if (localStorage.getItem(DIRTY_KEY) && !await TC.confirmBox(t('Drive’a henüz gönderilmemiş değişiklikler var. Bağlantıyı kesersen bunlar yalnızca bu cihazda kalır. Yine de kesilsin mi?'), { ok: t('Bağlantıyı kes') })) return;
    else if (!localStorage.getItem(DIRTY_KEY) && !await TC.confirmBox(t('Bu cihazın Google Drive bağlantısı kesilsin mi? Verilerin bu cihazda ve Drive’ında durmaya devam eder.'), { ok: t('Bağlantıyı kes') })) return;
    try { if (st?.token && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(st.token, () => { }); } catch { }
    st = null; save(); writeJSON(BASE_KEY, null); localStorage.removeItem(DIRTY_KEY);
    stopPolling(); disarm(); idleState();
    TC.toast(t('Google Drive bağlantısı kesildi. Veriler bu cihazda duruyor.'));
  }
  function changed() {
    if (!connected()) return;
    try { localStorage.setItem(DIRTY_KEY, '1'); } catch { }
    if (ui.state === 'synced') paint('pending');
    schedule();
  }
  function startPolling() { stopPolling(); poller = setInterval(() => { if (document.visibilityState === 'visible') sync(); }, POLL); }
  function stopPolling() { clearInterval(poller); poller = null; }

  window.TCSync = {
    changed, signIn, signOut,
    verify: label => (connected() && !hasToken()) ? signIn() : sync({ verify: true, label }),
    get live() { return connected(); },
    get available() { return enabled; },
  };

  document.addEventListener('visibilitychange', () => { if (connected() && document.visibilityState === 'visible') sync(); else if (connected() && localStorage.getItem(DIRTY_KEY)) sync(); });
  addEventListener('online', () => sync());
  addEventListener('offline', () => idleState());

  // Firebase sürümünden kalan anahtarlar (veri değil, yalnızca bağlantı işaretleri)
  ['takecare.sync', 'takecare.dirty'].forEach(k => { try { localStorage.removeItem(k); } catch { } });

  loadGis();
  idleState();
  if (connected()) { sync(); startPolling(); }
})();
