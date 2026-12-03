/*
 * TakeCar-e — Bulut senkronizasyonu
 * Google ile giriş + Cloud Firestore (çevrimdışı önbellekli).
 *
 * Veri yapısı (Firestore):
 *   users/{uid}/vehicles/{vehicleId}   → araç (+ ord: sıra)
 *   users/{uid}/items/{itemId}         → kayıt
 *   users/{uid}/meta/settings          → ortak ayarlar (tema, bildirim)
 *   users/{uid}/meta/migration         → ilk taşımanın kaydı
 *
 * Yerel kopya (localStorage 'takecare.data') her zaman tutulur; uygulama onunla açılır,
 * bulut bağlanınca güncellenir. Çevrimdışı yazılanlar Firestore'un yerel kuyruğunda bekler
 * ve bağlantı gelince gönderilir.
 */
const TC = window.TakeCarE;
const CFG = window.TAKECARE_CONFIG || {};
const FB_VER = '11.0.2';
const FB = `https://www.gstatic.com/firebasejs/${FB_VER}`;
const BIND_KEY = 'takecare.sync';      // { uid, email, at } — bu cihaz hangi hesaba bağlı
const DIRTY_KEY = 'takecare.dirty';    // bulut bağlı değilken yapılan yerel değişiklik işareti
const BACKUP_KEY = 'takecare.backup';  // taşıma / birleştirme öncesi yerel verinin kopyası
const SHARED_SETTINGS = ['theme', 'notify'];

const st = {
  fb: null, auth: null, db: null,
  user: null, live: false, unsubs: [],
  base: { vehicles: new Map(), items: new Map(), settings: null },
  pending: 0, cachePending: false, fromCache: true,
  phase: 'boot', error: '', lastSync: 0,
};

/* ---------- yardımcılar ---------- */
const stable = o => {
  if (Array.isArray(o)) return '[' + o.map(stable).join(',') + ']';
  if (o && typeof o === 'object') return '{' + Object.keys(o).filter(k => o[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(o[k])).join(',') + '}';
  return JSON.stringify(o === undefined ? null : o);
};
const clean = o => JSON.parse(JSON.stringify(o));
const readJSON = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const writeJSON = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn(e); } };
const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);
const pickShared = s => Object.fromEntries(SHARED_SETTINGS.map(k => [k, s?.[k] ?? null]));

/** Yerel veriyi bulut belgelerine çevirir. */
function cloudView(data) {
  return {
    vehicles: new Map(data.vehicles.filter(v => v && v.id).map((v, i) => [String(v.id), clean({ ...v, ord: i })])),
    items: new Map(data.items.filter(x => x && x.id).map(x => [String(x.id), clean(x)])),
    settings: pickShared(data.settings),
  };
}
/** Bulut belgelerini yerel veri yapısına çevirir. */
function fromCloud(vDocs, iDocs, settings, local) {
  const pos = new Map((local?.items || []).map((x, i) => [x.id, i]));
  const vehicles = vDocs.slice().sort((a, b) => (a.ord ?? 0) - (b.ord ?? 0)).map(({ ord, ...v }) => v);
  const items = iDocs.slice().sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  const s = settings ? Object.fromEntries(Object.entries(pickShared(settings)).filter(([, v]) => v != null)) : null;
  return { vehicles, items, settings: s };
}
function sameData(a, b) {
  const x = cloudView(a), y = cloudView(b);
  for (const col of ['vehicles', 'items']) {
    if (x[col].size !== y[col].size) return false;
    for (const [id, o] of x[col]) if (!y[col].has(id) || stable(o) !== stable(y[col].get(id))) return false;
  }
  return true;
}
/** Birleştirme: aynı kimlikte bulut kazanır, yalnızca yerelde olanlar eklenir. */
function mergeData(cloud, local, localWins = false) {
  const join = (c, l) => {
    const out = new Map(c.map(o => [o.id, o]));
    for (const o of l) if (localWins || !out.has(o.id)) out.set(o.id, o);
    return [...out.values()];
  };
  return {
    ...local,
    vehicles: join(cloud.vehicles, local.vehicles),
    items: join(cloud.items, local.items),
    settings: { ...local.settings, ...(cloud.settings && !localWins ? cloud.settings : {}) },
  };
}
const counts = d => `${d.vehicles.length} araç, ${d.items.length} kayıt`;
const userPath = (...p) => ['users', st.user.uid, ...p];

/* ---------- durum ---------- */
function updateState() {
  let state;
  if (st.phase === 'local' || st.phase === 'noload') state = st.phase;
  else if (!st.user) state = st.phase === 'boot' ? 'connecting' : 'signedout';
  else if (st.phase === 'error') state = 'error';
  else if (!st.live) state = navigator.onLine ? 'connecting' : 'offline';
  else if (st.pending > 0 || st.cachePending) state = navigator.onLine ? 'pending' : 'offline';
  else if (!navigator.onLine) state = 'offline';
  else state = 'synced';
  TC.setSyncState({
    state, error: st.error, lastSync: st.lastSync, pending: st.pending > 0 || st.cachePending,
    user: st.user ? { email: st.user.email, name: st.user.displayName, photo: st.user.photoURL } : null,
  });
}

/* ---------- yazma ---------- */
function opsBetween(fromView, toView) {
  const ops = [];
  for (const col of ['vehicles', 'items']) {
    for (const [id, o] of toView[col]) if (stable(o) !== (fromView[col].get(id) ?? '')) ops.push(['set', col, id, o]);
    for (const id of fromView[col].keys()) if (!toView[col].has(id)) ops.push(['del', col, id]);
  }
  if (stable(toView.settings) !== fromView.settings) ops.push(['set', 'meta', 'settings', toView.settings]);
  return ops;
}
/** Base (bulutta olduğu bilinen hal) → stable string haritaları */
function baseOf(view) {
  return {
    vehicles: new Map([...view.vehicles].map(([id, o]) => [id, stable(o)])),
    items: new Map([...view.items].map(([id, o]) => [id, stable(o)])),
    settings: view.settings ? stable(view.settings) : null,
  };
}
function commit(ops) {
  const { writeBatch, doc } = st.fb;
  const jobs = [];
  for (let i = 0; i < ops.length; i += 400) {
    const b = writeBatch(st.db);
    for (const [t, col, id, o] of ops.slice(i, i + 400)) {
      const ref = doc(st.db, ...userPath(col, id));
      t === 'set' ? b.set(ref, o) : b.delete(ref);
    }
    st.pending++;
    jobs.push(b.commit()
      .then(() => { st.lastSync = Date.now(); })
      .catch(e => { console.error(e); st.error = e.message; TC.toast('Buluta yazılamadı: ' + e.message, { warn: true }); throw e; })
      .finally(() => { st.pending--; updateState(); }));
  }
  updateState();
  return Promise.all(jobs);
}

/** Yerel değişiklikleri buluta gönderir (app.js save() çağırır). */
function push() {
  if (!st.live) return;
  const view = cloudView(TC.getData());
  const ops = opsBetween(st.base, view);
  if (!ops.length) return;
  st.base = baseOf(view);
  commit(ops).catch(() => {});
}

/* ---------- okuma ---------- */
async function fetchCloud() {
  const { collection, doc, getDocsFromServer, getDocFromServer } = st.fb;
  const [v, i, s] = await withTimeout(Promise.all([
    getDocsFromServer(collection(st.db, ...userPath('vehicles'))),
    getDocsFromServer(collection(st.db, ...userPath('items'))),
    getDocFromServer(doc(st.db, ...userPath('meta', 'settings'))),
  ]), 20000, 'Sunucuya ulaşılamadı');
  return fromCloud(v.docs.map(d => d.data()), i.docs.map(d => d.data()), s.exists() ? s.data() : null, TC.getData());
}

function listen() {
  const { collection, doc, onSnapshot } = st.fb;
  const c = { v: null, i: null, s: undefined, meta: {} };
  let first = true;
  const onErr = e => { console.error(e); st.error = e.message; st.phase = 'error'; updateState(); };
  const apply = () => {
    if (c.v == null || c.i == null || c.s === undefined) return;
    const metas = Object.values(c.meta);
    st.fromCache = metas.some(m => m.fromCache);
    st.cachePending = metas.some(m => m.hasPendingWrites);
    if (!st.fromCache && !st.cachePending) st.lastSync = Date.now();
    const local = TC.getData();
    const remote = fromCloud(c.v, c.i, c.s, local);
    // Önbellek boş ama yerelde veri varsa sunucu cevabını bekle (önbellek silinmiş olabilir)
    if (first && st.fromCache && !remote.vehicles.length && !remote.items.length && (local.vehicles.length || local.items.length)) { updateState(); return; }
    st.base = baseOf(cloudView({ ...remote, settings: remote.settings || {} }));
    if (!c.s) st.base.settings = null;
    let next = { ...local, vehicles: remote.vehicles, items: remote.items, settings: { ...local.settings, ...(remote.settings || {}) } };
    if (first && localStorage.getItem(DIRTY_KEY)) {
      // Bulut bağlı değilken bu cihazda yapılan değişiklikler: yereli koruyarak birleştir
      writeJSON(BACKUP_KEY, { at: new Date().toISOString(), reason: 'offline-merge', data: local });
      next = mergeData(remote, local, true);
      localStorage.removeItem(DIRTY_KEY);
      first = false;
      TC.applyRemote(next);
      push();
      updateState();
      return;
    }
    first = false;
    localStorage.removeItem(DIRTY_KEY);
    TC.applyRemote(next);
    if (!c.s) push(); // ortak ayarlar belgesi henüz yoksa oluştur
    updateState();
  };
  const u = st.user.uid;
  st.unsubs.push(
    onSnapshot(collection(st.db, 'users', u, 'vehicles'), { includeMetadataChanges: true }, s => { c.v = s.docs.map(d => d.data()); c.meta.v = s.metadata; apply(); }, onErr),
    onSnapshot(collection(st.db, 'users', u, 'items'), { includeMetadataChanges: true }, s => { c.i = s.docs.map(d => d.data()); c.meta.i = s.metadata; apply(); }, onErr),
    onSnapshot(doc(st.db, 'users', u, 'meta', 'settings'), { includeMetadataChanges: true }, s => { c.s = s.exists() ? s.data() : null; c.meta.s = s.metadata; apply(); }, onErr),
  );
  st.live = true;
  st.phase = 'live';
  updateState();
}
function stopListening() { st.unsubs.splice(0).forEach(f => f()); st.live = false; }

/* ---------- ilk giriş: taşıma / birleştirme ---------- */
async function uploadAndVerify(target, cloud, label) {
  const toView = cloudView(target);
  const fromView = baseOf(cloudView({ ...cloud, settings: cloud.settings || {} }));
  if (!cloud.settings) fromView.settings = null;
  const ops = opsBetween(fromView, toView);
  TC.setSyncState({ state: 'connecting', note: `${label}: ${counts(target)} buluta kopyalanıyor…` });
  if (ops.length) await withTimeout(commit(ops), 60000, 'Yükleme zaman aşımına uğradı');
  // Doğrulama: sunucudan geri oku, yereldekiyle birebir karşılaştır
  const back = await fetchCloud();
  if (!sameData(target, back)) throw new Error('Buluttan geri okunan veri yereldekiyle eşleşmedi');
  const { doc, setDoc, serverTimestamp } = st.fb;
  await setDoc(doc(st.db, ...userPath('meta', 'migration')), {
    at: serverTimestamp(), kind: label, vehicles: target.vehicles.length, items: target.items.length,
    agent: navigator.userAgent.slice(0, 200),
  }, { merge: true });
  return back;
}

async function attach(user) {
  st.user = user; st.error = ''; st.phase = 'attach'; updateState();
  const bind = readJSON(BIND_KEY);
  if (bind && bind.uid === user.uid) { listen(); return; }

  // Bu cihazda bu hesapla ilk giriş
  let cloud;
  try { cloud = await fetchCloud(); }
  catch (e) {
    console.warn(e);
    st.error = 'İlk eşitleme için internet bağlantısı gerekiyor. Bağlantı gelince otomatik denenecek.';
    st.phase = 'waiting'; updateState();
    window.addEventListener('online', () => { if (st.user?.uid === user.uid && !st.live) attach(user); }, { once: true });
    return;
  }
  const local = TC.getData();
  const localHas = local.vehicles.length + local.items.length > 0;
  const cloudHas = cloud.vehicles.length + cloud.items.length > 0;
  let target = null, label = '';

  if (localHas) writeJSON(BACKUP_KEY, { at: new Date().toISOString(), reason: 'first-signin', email: user.email, data: local });

  if (localHas && !cloudHas) { target = local; label = 'taşıma'; }
  else if (localHas && cloudHas && !sameData(local, cloud)) {
    const choice = await TC.chooseBox(
      `Bu cihazda <b>${counts(local)}</b>, bulutta <b>${counts(cloud)}</b> var ve birbirinden farklı. Nasıl devam edilsin?<br><br>` +
      `<span style="font-size:12px">Hangisini seçersen seç, bu cihazdaki mevcut veriler önce yedek olarak saklanır.</span>`,
      [
        { v: 'cancel', label: 'Vazgeç' },
        { v: 'cloud', label: 'Buluttakini kullan' },
        { v: 'merge', label: 'Birleştir', primary: true },
      ], { title: 'Veriler farklı' });
    if (choice === 'merge') { target = mergeData(cloud, local); label = 'birleştirme'; }
    else if (choice !== 'cloud') { await signOutUser(true); return; }
  }

  if (target) {
    try {
      const back = await uploadAndVerify(target, cloud, label);
      TC.applyRemote({ ...local, ...back, settings: { ...local.settings, ...(back.settings || {}) } });
      TC.toast(`${counts(back)} buluta ${label === 'taşıma' ? 'taşındı' : 'birleştirildi'} ve doğrulandı. Eski yerel kopya da yedek olarak duruyor.`);
    } catch (e) {
      console.error(e);
      st.error = `Buluta ${label} tamamlanamadı: ${e.message}. Bu cihazdaki verilere dokunulmadı.`;
      st.phase = 'error'; updateState();
      TC.toast(st.error, { warn: true });
      return;
    }
  }
  localStorage.removeItem(DIRTY_KEY);
  writeJSON(BIND_KEY, { uid: user.uid, email: user.email, at: new Date().toISOString() });
  listen();
}

function detach() {
  stopListening();
  st.user = null; st.base = { vehicles: new Map(), items: new Map(), settings: null };
  st.phase = 'signedout'; st.pending = 0; st.cachePending = false;
  updateState();
}

/* ---------- genel arayüz ---------- */
async function signIn() {
  if (!st.auth) return TC.toast('Senkron şu an kullanılamıyor', { warn: true });
  const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } = st.fb;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try { await signInWithPopup(st.auth, provider); }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return signInWithRedirect(st.auth, provider);
    if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return;
    if (e.code === 'auth/unauthorized-domain') return TC.toast('Bu adres Firebase\'de yetkili alan olarak ekli değil', { warn: true });
    if (e.code === 'auth/network-request-failed') return TC.toast('Giriş için internet bağlantısı gerekiyor', { warn: true });
    TC.toast('Giriş yapılamadı: ' + (e.code || e.message), { warn: true });
  }
}
async function signOutUser(silent) {
  if (!st.auth) return;
  if (!silent && (st.pending > 0 || st.cachePending) &&
      !await TC.confirmBox('Henüz buluta gönderilmemiş değişiklikler var. Çıkış yaparsan bunlar bu cihazda kalır ama buluta gitmez. Yine de çıkılsın mı?', { ok: 'Çıkış yap' })) return;
  stopListening();
  writeJSON(BIND_KEY, null);
  await st.fb.signOut(st.auth);
  if (!silent) TC.toast('Çıkış yapıldı. Veriler bu cihazda kalmaya devam ediyor.');
}
/** Yerel veri ile buluttakini karşılaştırır (ör. içe aktarmadan sonra). */
async function verify(reason) {
  if (!st.live) return;
  try {
    await withTimeout(st.fb.waitForPendingWrites(st.db), 30000, 'Gönderim bekleniyor (çevrimdışı olabilirsin)');
    const back = await fetchCloud();
    if (sameData(TC.getData(), back)) { st.lastSync = Date.now(); TC.toast(reason === 'import' ? `Yedek buluta yüklendi ve doğrulandı (${counts(back)})` : `Bulutla eşit ✓ (${counts(back)})`); }
    else TC.toast('Bulut ile bu cihaz arasında fark var; birkaç saniye içinde eşitlenecek', { warn: true });
  } catch (e) { TC.toast(e.message, { warn: true }); }
  updateState();
}

window.TCSync = {
  push, signIn, signOut: () => signOutUser(false), verify,
  get live() { return st.live; },
  get available() { return !!st.auth; },
};

/* ---------- başlat ---------- */
(async function boot() {
  if (!/^https?:$/.test(location.protocol) || !CFG.firebase || !CFG.firebase.apiKey) { st.phase = 'local'; updateState(); return; }
  try {
    const [app, auth, fs] = await Promise.all([import(`${FB}/firebase-app.js`), import(`${FB}/firebase-auth.js`), import(`${FB}/firebase-firestore.js`)]);
    st.fb = { ...app, ...auth, ...fs };
  } catch (e) {
    console.warn('Firebase yüklenemedi', e);
    st.phase = 'noload'; st.error = 'Senkron modülü yüklenemedi (çevrimdışı olabilirsin). Değişiklikler bu cihazda saklanıyor.';
    updateState();
    window.addEventListener('online', () => location.reload(), { once: true });
    return;
  }
  const f = st.fb;
  const app = f.initializeApp(CFG.firebase);
  st.auth = f.getAuth(app);
  try {
    st.db = f.initializeFirestore(app, { localCache: f.persistentLocalCache({ tabManager: f.persistentMultipleTabManager() }), ignoreUndefinedProperties: true });
  } catch (e) {
    console.warn('Kalıcı önbellek açılamadı, bellek içi önbellek kullanılıyor', e);
    st.db = f.initializeFirestore(app, { ignoreUndefinedProperties: true });
  }
  f.getRedirectResult(st.auth).catch(e => console.warn(e));
  f.onAuthStateChanged(st.auth, u => { if (u) { if (st.user?.uid !== u.uid) attach(u); } else detach(); });
  addEventListener('online', updateState);
  addEventListener('offline', updateState);
  updateState();
})();
