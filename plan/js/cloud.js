// Sign-in and saving. The app belongs to one person: the first Google account
// that signs in claims it (planOwner/owner), and Firestore rules let only that
// account read or write plan/{uid}. Nothing personal is stored in this code.
// A copy is also kept in this browser so the app opens fast and works offline.
(function () {
  const LS = 'kplan.v1';
  const Cloud = window.Cloud = {
    user: null, owner: null, online: false, status: 'local',
    listeners: [],
    on(fn) { this.listeners.push(fn); },
    emit() { this.listeners.forEach(fn => fn(this)); },
    loadLocal() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } },
    saveLocal(s) { try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {} },
    save(s) { this.saveLocal(s); this.lastSaved = Date.now(); }
  };
  const cfg = window.TRIVIA_FIREBASE_CONFIG, fb = window.firebase;
  if (!cfg || !fb || !fb.auth || !fb.firestore) { Cloud.status = 'local'; return; }
  let auth, db;
  try {
    const app = fb.initializeApp(cfg, 'kplan');
    auth = app.auth(); db = app.firestore();
  } catch (e) { return; }
  Cloud.online = true; Cloud.status = 'signed-out';

  Cloud.signIn = () => auth.signInWithPopup(new fb.auth.GoogleAuthProvider()).catch(e => alert('Sign-in failed: ' + e.message));
  Cloud.signOut = () => auth.signOut();
  Cloud.claim = async () => {
    await db.collection('planOwner').doc('owner').set({ uid: Cloud.user.uid, at: fb.firestore.FieldValue.serverTimestamp() });
    Cloud.owner = Cloud.user.uid; Cloud.status = 'ready'; Cloud.emit();
  };
  Cloud.load = async () => {
    const snap = await db.collection('plan').doc(Cloud.user.uid).get();
    return snap.exists ? JSON.parse(snap.data().json || 'null') : null;
  };
  let timer = null, pending = null;
  Cloud.save = (s) => {
    Cloud.saveLocal(s);
    if (Cloud.status !== 'ready') return;
    pending = s; clearTimeout(timer);
    timer = setTimeout(async () => {
      const body = pending; pending = null;
      try {
        await db.collection('plan').doc(Cloud.user.uid).set({ json: JSON.stringify(body), savedAt: Date.now() });
        Cloud.lastSaved = Date.now(); Cloud.saveError = null;
      } catch (e) { Cloud.saveError = e.message; }
      Cloud.emit();
    }, 800);
  };

  auth.onAuthStateChanged(async (u) => {
    Cloud.user = u;
    if (!u) { Cloud.status = 'signed-out'; return Cloud.emit(); }
    try {
      const o = await db.collection('planOwner').doc('owner').get();
      Cloud.owner = o.exists ? o.data().uid : null;
      Cloud.status = !Cloud.owner ? 'unclaimed' : Cloud.owner === u.uid ? 'ready' : 'not-owner';
    } catch (e) { Cloud.status = 'error'; Cloud.saveError = e.message; }
    Cloud.emit();
  });
})();
