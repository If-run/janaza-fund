// Data layer: Firebase (live) or localStorage (demo mode)
import { CONFIG } from "./config.js";

export const DEMO = !(CONFIG.firebase && CONFIG.firebase.apiKey);

const CDN = "https://www.gstatic.com/firebasejs/10.12.2";
let fbPromise = null;
function fb() {
  if (!fbPromise) {
    fbPromise = (async () => {
      const [appM, f, a] = await Promise.all([
        import(`${CDN}/firebase-app.js`),
        import(`${CDN}/firebase-firestore.js`),
        import(`${CDN}/firebase-auth.js`),
      ]);
      const app = appM.initializeApp(CONFIG.firebase);
      return { f, a, db: f.getFirestore(app), auth: a.getAuth(app) };
    })();
  }
  return fbPromise;
}

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const METHODS = ["Bank", "Cash", "Online", "Other"];
function clean(d) {
  const amount = Math.round(Number(d.amount));
  if (!(amount > 0)) throw new Error("Amount must be more than 0.");
  if (amount > 99999999) throw new Error("Amount is too large.");
  return {
    name: String(d.name || "").trim().slice(0, 80),
    amount,
    date: /^\d{4}-\d{2}-\d{2}$/.test(d.date || "") ? d.date : todayISO(),
    method: METHODS.includes(d.method) ? d.method : "Bank",
  };
}

// ------------------------------------------------ demo storage
const KEY = "janazaFundDemo_v1";
const listeners = new Set();
let mem = null;
function seed() {
  const ago = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
  return {
    target: CONFIG.defaultTarget,
    donations: [
      { id: "s1", name: "Sample Donor", amount: 25000, date: ago(1), method: "Bank", createdAt: 3 },
      { id: "s2", name: "", amount: 10000, date: ago(2), method: "Cash", createdAt: 2 },
      { id: "s3", name: "Sample Family", amount: 50000, date: ago(4), method: "Bank", createdAt: 1 },
    ],
    admins: [{ email: "demo@example.com", name: "Demo admin" }],
  };
}
function load() {
  if (mem) return mem;
  try { const s = localStorage.getItem(KEY); mem = s ? JSON.parse(s) : seed(); } catch { mem = seed(); }
  return mem;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {}
  listeners.forEach(fn => fn());
}
function watch(fn) { listeners.add(fn); fn(); return () => listeners.delete(fn); }
window.addEventListener("storage", e => { if (e.key === KEY) { mem = null; listeners.forEach(fn => fn()); } });
const byNewest = (a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || 0) - (a.createdAt || 0);

// ------------------------------------------------ public reads
export function subscribeSummary(cb, onErr = console.error) {
  if (DEMO) {
    return watch(() => {
      const s = load();
      cb({ total: s.donations.reduce((t, d) => t + d.amount, 0), count: s.donations.length, target: s.target });
    });
  }
  let unsub = () => {};
  fb().then(({ f, db }) => {
    unsub = f.onSnapshot(f.doc(db, "settings", "main"), snap => {
      const d = snap.data() || {};
      cb({ total: d.total || 0, count: d.count || 0, target: d.target || CONFIG.defaultTarget });
    }, onErr);
  }).catch(onErr);
  return () => unsub();
}

export function subscribeDonations(limitN, cb, onErr = console.error) {
  if (DEMO) {
    return watch(() => {
      const list = [...load().donations].sort(byNewest);
      cb(limitN ? list.slice(0, limitN) : list);
    });
  }
  let unsub = () => {};
  fb().then(({ f, db }) => {
    const parts = [f.collection(db, "donations"), f.orderBy("date", "desc")];
    if (limitN) parts.push(f.limit(limitN));
    unsub = f.onSnapshot(f.query(...parts), snap => {
      const list = snap.docs.map(d => {
        const x = d.data();
        return { id: d.id, ...x, createdAt: x.createdAt?.toMillis?.() || 0 };
      });
      cb(list.sort(byNewest));
    }, onErr);
  }).catch(onErr);
  return () => unsub();
}

// ------------------------------------------------ auth
let demoAuthCb = null;
export function onAuth(cb) {
  if (DEMO) {
    demoAuthCb = cb;
    let email = null;
    try { email = sessionStorage.getItem(KEY + "_user"); } catch {}
    cb(email ? { email, isAdmin: true } : null);
    return;
  }
  fb().then(({ a, auth, f, db }) => {
    a.onAuthStateChanged(auth, async user => {
      if (!user) return cb(null);
      const email = (user.email || "").toLowerCase();
      let isAdmin = false;
      try { isAdmin = (await f.getDoc(f.doc(db, "admins", email))).exists(); } catch {}
      cb({ email, isAdmin });
    });
  }).catch(err => { console.error(err); cb(null); });
}

export async function login(email, pw) {
  email = email.trim().toLowerCase();
  if (DEMO) {
    try { sessionStorage.setItem(KEY + "_user", email); } catch {}
    demoAuthCb?.({ email, isAdmin: true });
    return;
  }
  const { a, auth } = await fb();
  await a.signInWithEmailAndPassword(auth, email, pw);
}

export async function signup(email, pw) {
  if (DEMO) return login(email, pw);
  const { a, auth } = await fb();
  await a.createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), pw);
}

export async function resetPassword(email) {
  if (DEMO) throw new Error("Password reset is not available in demo mode.");
  const { a, auth } = await fb();
  await a.sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function logout() {
  if (DEMO) {
    try { sessionStorage.removeItem(KEY + "_user"); } catch {}
    demoAuthCb?.(null);
    return;
  }
  const { a, auth } = await fb();
  await a.signOut(auth);
}

// ------------------------------------------------ admin writes
export async function addDonation(input) {
  const c = clean(input);
  if (DEMO) { load().donations.push({ id: "d" + Date.now(), ...c, createdAt: Date.now() }); save(); return; }
  const { f, db } = await fb();
  const b = f.writeBatch(db);
  b.set(f.doc(f.collection(db, "donations")), { ...c, createdAt: f.serverTimestamp() });
  b.set(f.doc(db, "settings", "main"), { total: f.increment(c.amount), count: f.increment(1) }, { merge: true });
  await b.commit();
}

export async function updateDonation(id, input) {
  const c = clean(input);
  if (DEMO) {
    const s = load(); const i = s.donations.findIndex(x => x.id === id);
    if (i >= 0) s.donations[i] = { ...s.donations[i], ...c };
    save(); return;
  }
  const { f, db } = await fb();
  await f.runTransaction(db, async tx => {
    const ref = f.doc(db, "donations", id);
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("Donation not found.");
    const diff = c.amount - (snap.data().amount || 0);
    tx.update(ref, c);
    if (diff) tx.set(f.doc(db, "settings", "main"), { total: f.increment(diff) }, { merge: true });
  });
}

export async function deleteDonation(id) {
  if (DEMO) { const s = load(); s.donations = s.donations.filter(x => x.id !== id); save(); return; }
  const { f, db } = await fb();
  await f.runTransaction(db, async tx => {
    const ref = f.doc(db, "donations", id);
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    tx.delete(ref);
    tx.set(f.doc(db, "settings", "main"),
      { total: f.increment(-(snap.data().amount || 0)), count: f.increment(-1) }, { merge: true });
  });
}

export async function setTarget(n) {
  const target = Math.round(Number(n));
  if (!(target > 0)) throw new Error("Target must be more than 0.");
  if (DEMO) { load().target = target; save(); return; }
  const { f, db } = await fb();
  await f.setDoc(f.doc(db, "settings", "main"), { target }, { merge: true });
}

export async function recount() {
  if (DEMO) { save(); return; }
  const { f, db } = await fb();
  const snap = await f.getDocs(f.collection(db, "donations"));
  let total = 0;
  snap.forEach(d => { total += d.data().amount || 0; });
  await f.setDoc(f.doc(db, "settings", "main"), { total, count: snap.size }, { merge: true });
  return { total, count: snap.size };
}

// ------------------------------------------------ admins list
export function subscribeAdmins(cb, onErr = console.error) {
  if (DEMO) return watch(() => cb([...load().admins]));
  let unsub = () => {};
  fb().then(({ f, db }) => {
    unsub = f.onSnapshot(f.collection(db, "admins"),
      snap => cb(snap.docs.map(d => ({ email: d.id, ...d.data() }))), onErr);
  }).catch(onErr);
  return () => unsub();
}

export async function addAdmin(email, name) {
  email = String(email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Enter a valid email.");
  name = String(name || "").trim().slice(0, 60);
  if (DEMO) {
    const s = load();
    if (!s.admins.some(x => x.email === email)) s.admins.push({ email, name });
    save(); return;
  }
  const { f, db } = await fb();
  await f.setDoc(f.doc(db, "admins", email), { name, addedAt: f.serverTimestamp() });
}

export async function removeAdmin(email) {
  if (DEMO) { const s = load(); s.admins = s.admins.filter(x => x.email !== email); save(); return; }
  const { f, db } = await fb();
  await f.deleteDoc(f.doc(db, "admins", email));
}

// Friendly error text
export function errText(err) {
  const code = err?.code || "";
  const map = {
    "auth/invalid-credential": "Wrong email or password.",
    "auth/wrong-password": "Wrong email or password.",
    "auth/user-not-found": "No account with this email.",
    "auth/invalid-email": "Invalid email address.",
    "auth/email-already-in-use": "An account with this email already exists — use Login.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Try again later.",
    "auth/network-request-failed": "No internet connection.",
    "permission-denied": "You don't have permission to do this.",
  };
  return map[code] || err?.message || "Something went wrong.";
}
