/* data.js — where records live.
   With the Firebase web config in config.js, everything goes to Cloud
   Firestore (rules: firebase/firestore.rules). Without it the app runs a
   demo on this device only (made-up members, kept in localStorage), so it
   can be tried before Firebase is set up. */
import { normaliseEmpNo, isValidEmpNo, KINDS, KIND_KEYS, RANKS, checkRankTable } from "./logic.js";

const cfg = window.LT_CONFIG || {};
const FB = cfg.firebase || {};
export const DEMO = !(FB.apiKey && FB.projectId);
export const DEMO_PASSWORD = "demo";

/* ---------------------------------------------------------------- errors */
export class AppError extends Error {}
const WRONG_LOGIN = ["auth/invalid-credential", "auth/invalid-login-credentials", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email"];
function friendly(err) {
  if (err instanceof AppError) return err;
  const code = String(err?.code || "");
  const msg = String(err?.message || err || "");
  if (WRONG_LOGIN.includes(code)) return new AppError("Wrong email or password.");
  if (code === "auth/too-many-requests") return new AppError("Too many tries. Wait a few minutes, then try again.");
  if (code === "auth/user-disabled") return new AppError("This account has been switched off.");
  if (code === "unavailable" || code === "auth/network-request-failed" || /failed to fetch|networkerror|load failed|network request failed/i.test(msg))
    return new AppError("Couldn't reach the server. Check your connection and try again.");
  if (code === "unauthenticated" || code === "auth/user-token-expired" || code === "auth/requires-recent-login")
    return new AppError("Your sign-in has expired. Sign in again.");
  if (code === "permission-denied") return new AppError("This account can't make changes.");
  if (code === "not-found") return new AppError("That member no longer exists. Reload the list.");
  if (code === "resource-exhausted") return new AppError("Today's free Firebase limit has been reached. Try again tomorrow.");
  return new AppError(msg || "Something went wrong. Try again.");
}

/* Shape every member the same way, wherever it came from: Firestore keeps
   allowances and leave as maps (keyed by year and by id), the demo as lists. */
const asList = (x, key) => (Array.isArray(x) ? x : Object.entries(x || {}).map(([k, v]) => ({ ...v, [key]: k })));
const asISO = (t) => (t && typeof t.toDate === "function" ? t.toDate().toISOString() : t || null);
function shape(row) {
  if (!row) return null;
  return {
    emp_no: row.emp_no,
    full_name: row.full_name,
    rank: row.rank || "",
    station: row.station || "",
    active: row.active !== false,
    updated_at: asISO(row.updated_at),
    // An allowance left unset stays null ("No allowance set"), not 0.
    entitlements: asList(row.entitlements, "year").map((e) => {
      const ent = { year: +e.year };
      for (const k of KIND_KEYS) ent[KINDS[k].col] = e[KINDS[k].col] == null ? null : Number(e[KINDS[k].col]);
      return ent;
    }),
    entries: asList(row.entries, "id").map((e) => ({
      id: e.id,
      kind: e.kind,
      start_date: e.start_date,
      end_date: e.end_date,
      days: Number(e.days),
      certified: !!e.certified,
      note: e.note || "",
    })),
  };
}

/* What gets stored, from the forms. */
const allowanceCols = (d) => Object.fromEntries(KIND_KEYS.map((k) => [KINDS[k].col, d[KINDS[k].col] ?? null]));
const entryRow = (e) => ({
  kind: e.kind,
  start_date: e.start_date,
  end_date: e.end_date,
  days: Number(e.days),
  certified: e.kind === "sick" && !!e.certified,
  note: String(e.note || "").trim() || null,
});
const detailFields = (f) => ({
  full_name: String(f.full_name).trim(),
  rank: String(f.rank || "").trim() || null,
  station: String(f.station || "").trim() || null,
  active: f.active !== false,
});
const newId = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : String(Math.random()).slice(2) + Date.now()).slice(0, 20);
const safeId = (id) => (/^[A-Za-z0-9_-]{1,40}$/.test(String(id || "")) ? String(id) : newId());
/* A whole member as imported or restored from a backup. */
const fullRecord = (m) => ({
  emp_no: m.emp_no,
  ...detailFields(m),
  entitlements: Object.fromEntries((m.entitlements || []).map((e) => [String(e.year), allowanceCols(e)])),
  entries: Object.fromEntries((m.entries || []).map((e) => [safeId(e.id), entryRow(e)])),
});
const BATCH = 400; // Firestore takes at most 500 writes per batch

/* ============================================================ Firebase */
/* One document per member in "members", ID = employment number, with their
   allowances and leave inside it. Every write also sets updated_at to the
   server's time (the rules insist), which is the "Updated" members see. */
let fbP = null;
function fb() {
  if (fbP) return fbP;
  fbP = import("./vendor/firebase.js").then(
    (F) => {
      const app = F.initializeApp(FB);
      const auth = F.initializeAuth(app, { persistence: F.browserLocalPersistence });
      const db = F.getFirestore(app);
      // Tests only: talk to the Firebase emulators on this host.
      if (cfg.emulatorHost) {
        F.connectAuthEmulator(auth, `http://${cfg.emulatorHost}:9099`, { disableWarnings: true });
        F.connectFirestoreEmulator(db, cfg.emulatorHost, 8080);
      }
      return { F, auth, db, member: (empNo) => F.doc(db, "members", empNo), rankDoc: () => F.doc(db, "settings", "allowances") };
    },
    () => {
      fbP = null;
      throw new AppError("Couldn't load the app. Check your connection and try again.");
    },
  );
  return fbP;
}

const firebaseBackend = {
  async lookup(empNo) {
    const n = normaliseEmpNo(empNo);
    if (!isValidEmpNo(n)) return null;
    const { F, member } = await fb();
    try {
      const snap = await F.getDoc(member(n));
      return snap.exists() && snap.data().active ? shape(snap.data()) : null;
    } catch (e) {
      // The rules refuse unknown and inactive numbers alike.
      if (e?.code === "permission-denied") return null;
      throw e;
    }
  },
  async getUser() {
    const { auth } = await fb();
    await auth.authStateReady();
    return auth.currentUser;
  },
  async onAuthChange(fn) {
    const { F, auth } = await fb();
    return F.onAuthStateChanged(auth, (u) => fn(u || null));
  },
  async signIn(email, password) {
    const { F, auth } = await fb();
    const cred = await F.signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  },
  async signOut() {
    const { F, auth } = await fb();
    await F.signOut(auth);
  },
  /* The leave officer is a signed-in user with a document in /admins. */
  async isAdmin() {
    const { F, auth, db } = await fb();
    if (!auth.currentUser) return false;
    const snap = await F.getDoc(F.doc(db, "admins", auth.currentUser.uid));
    return snap.exists();
  },
  async listMembers() {
    const { F, db } = await fb();
    const snap = await F.getDocs(F.collection(db, "members"));
    return snap.docs.map((d) => shape(d.data())).sort((a, b) => a.full_name.localeCompare(b.full_name));
  },
  async getMember(empNo) {
    const { F, member } = await fb();
    const snap = await F.getDoc(member(empNo));
    return snap.exists() ? shape(snap.data()) : null;
  },
  /* Add (original = null) or change a member's details. A new number moves
     the whole record, leave included, to a document under that number. */
  async saveMember(original, f) {
    const { F, db, member } = await fb();
    const emp_no = normaliseEmpNo(f.emp_no);
    const fields = detailFields(f);
    if (original === emp_no) {
      await F.updateDoc(member(emp_no), { ...fields, updated_at: F.serverTimestamp() });
      return emp_no;
    }
    await F.runTransaction(db, async (tx) => {
      const clash = await tx.get(member(emp_no));
      if (clash.exists()) throw new AppError("That employment number is already in use.");
      if (!original) {
        tx.set(member(emp_no), { emp_no, ...fields, entitlements: {}, entries: {}, created_at: F.serverTimestamp(), updated_at: F.serverTimestamp() });
        return;
      }
      const old = await tx.get(member(original));
      if (!old.exists()) throw new AppError("That member no longer exists. Reload the list.");
      tx.set(member(emp_no), { ...old.data(), emp_no, ...fields, updated_at: F.serverTimestamp() });
      tx.delete(member(original));
    });
    return emp_no;
  },
  async deleteMember(empNo) {
    const { F, member } = await fb();
    await F.deleteDoc(member(empNo));
  },
  /* `days` has sick_days, dept_days and vac_days (null = not set). */
  async saveAllowance(empNo, year, days) {
    const { F, member } = await fb();
    await F.updateDoc(member(empNo), new F.FieldPath("entitlements", String(year)), allowanceCols(days), "updated_at", F.serverTimestamp());
  },
  /* Save many members' allowances at once: full rows from logic.bulkRows(). */
  async bulkAllowance(rows) {
    const { F, db, member } = await fb();
    for (let i = 0; i < rows.length; i += BATCH) {
      const b = F.writeBatch(db);
      for (const r of rows.slice(i, i + BATCH))
        b.update(member(r.emp_no), new F.FieldPath("entitlements", String(r.year)), allowanceCols(r), "updated_at", F.serverTimestamp());
      await b.commit();
    }
  },
  async saveEntry(empNo, e) {
    const { F, member } = await fb();
    await F.updateDoc(member(empNo), new F.FieldPath("entries", e.id || newId()), entryRow(e), "updated_at", F.serverTimestamp());
  },
  async deleteEntry(empNo, id) {
    const { F, member } = await fb();
    await F.updateDoc(member(empNo), new F.FieldPath("entries", id), F.deleteField(), "updated_at", F.serverTimestamp());
  },
  /* Each rank's allowance: { rankId: { sick_days, dept_days, vac_days } }. */
  async getRankAllowances() {
    const { F, rankDoc } = await fb();
    const snap = await F.getDoc(rankDoc());
    return snap.exists() ? readRankTable(snap.data().ranks) : {};
  },
  /* Save the table, and in the same go any members' allowances that follow
     it (rows from logic.followRows / fillRows). */
  async saveRankAllowances(table, rows = []) {
    const { F, db, rankDoc, member } = await fb();
    let first = true;
    for (let i = 0; first || i < rows.length; i += BATCH - 1) {
      const b = F.writeBatch(db);
      if (first) b.set(rankDoc(), { ranks: table, updated_at: F.serverTimestamp() });
      first = false;
      for (const r of rows.slice(i, i + BATCH - 1))
        b.update(member(r.emp_no), new F.FieldPath("entitlements", String(r.year)), allowanceCols(r), "updated_at", F.serverTimestamp());
      await b.commit();
    }
  },
  /* Add many new members (from a CSV, or a backup with their allowances and
     leave). If any number already exists, the rules refuse the batch it's
     in and nothing in that batch is saved. */
  async importMembers(list) {
    const { F, db, member } = await fb();
    let added = 0;
    for (let i = 0; i < list.length; i += BATCH) {
      const b = F.writeBatch(db);
      const part = list.slice(i, i + BATCH);
      for (const m of part)
        b.set(member(m.emp_no), { ...fullRecord(m), created_at: F.serverTimestamp(), updated_at: F.serverTimestamp() });
      try {
        await b.commit();
      } catch (e) {
        if (e?.code !== "permission-denied") throw e;
        throw new AppError(
          `${added ? `${added} added, then stopped` : "Nobody added"}: some of these numbers are already in use. Reload the list and import again; members already here are skipped.`,
        );
      }
      added += part.length;
    }
    return added;
  },
};

/* The stored rank table, keeping only ranks still on the list. */
function readRankTable(t) {
  const known = Object.fromEntries(Object.entries(t || {}).filter(([id]) => RANKS.some((r) => r.id === id)));
  return checkRankTable(known) || {};
}

/* ================================================================ demo */
const DEMO_KEY = "lt:demo:v3"; // v3: the Brigade's ranks
const DEMO_RANKS_KEY = "lt:demo:v3:ranks";
const SESSION_KEY = "lt:demo:session";
const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const uid = newId;

function seed() {
  const y = new Date().getFullYear();
  const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const d = (yr, m, day) => `${yr}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const e = (kind, a, b, days, certified = false, note = "") => ({ id: uid(), kind, start_date: a, end_date: b, days, certified, note });
  const ent = (year, sick_days, dept_days, vac_days) => ({ year, sick_days, dept_days, vac_days });
  return [
    { emp_no: "JFB12034", full_name: "Kerry-Ann Brown", rank: "F/Fr.", station: "Port Antonio", updated_at: ago(2),
      entitlements: [ent(y, 10, 20, 15), ent(y - 1, 10, 20, 15)],
      entries: [
        e("sick", d(y, 2, 9), d(y, 2, 11), 3, true, "Medical certificate received."),
        e("departmental", d(y, 4, 13), d(y, 4, 24), 10),
        e("vacation", d(y, 6, 1), d(y, 6, 12), 10),
        e("sick", d(y, 9, 2), d(y, 9, 2), 1),
        e("departmental", d(y, 11, 3), d(y, 11, 7), 5),
        e("sick", d(y - 1, 6, 16), d(y - 1, 6, 19), 4, true),
        e("departmental", d(y - 1, 8, 4), d(y - 1, 8, 22), 15),
        e("vacation", d(y - 1, 12, 14), d(y - 1, 12, 23), 8),
      ] },
    { emp_no: "JFB19015", full_name: "Damion Campbell", rank: "L/Cpl.", station: "Port Antonio", updated_at: ago(9),
      entitlements: [ent(y, 10, 20, 18)],
      entries: [e("departmental", d(y, 7, 6), d(y, 7, 24), 15), e("sick", d(y, 3, 17), d(y, 3, 17), 0.5, false, "Half day.")] },
    { emp_no: "JFB21056", full_name: "Tashana Williams", rank: "F/Fr.", station: "Buff Bay", updated_at: ago(60),
      entitlements: [ent(y, 10, 20, null)],
      entries: [e("sick", d(y, 1, 12), d(y, 1, 20), 9, true), e("sick", d(y, 5, 4), d(y, 5, 6), 3, true)] },
    { emp_no: "JFB09115", full_name: "Andre Clarke", rank: "D/O.", station: "Buff Bay", updated_at: ago(0),
      entitlements: [ent(y, 10, 24, 28)], entries: [] },
    { emp_no: "JFB05102", full_name: "Shanique Reid", rank: "Sgt.", station: "Port Antonio", updated_at: ago(21),
      entitlements: [ent(y, 10, 24, 25)],
      entries: [
        e("departmental", d(y, 12, 1), d(y, 12, 12), 10, false, "Approved by the Divisional Officer."),
        e("vacation", d(y, 3, 2), d(y, 3, 27), 20, false, "Includes 5 days carried forward."),
      ] },
  ].map((m) => ({ active: true, ...m }));
}
// Made-up numbers for the demo only.
const DEMO_RANKS = {
  ffr: { sick_days: 10, dept_days: 20, vac_days: 15 },
  lcpl: { sick_days: 10, dept_days: 20, vac_days: 18 },
  sgt: { sick_days: 10, dept_days: 24, vac_days: 25 },
  do: { sick_days: 10, dept_days: 24, vac_days: 28 },
};
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(DEMO_KEY));
    if (Array.isArray(v)) return v;
  } catch {}
  const s = seed();
  localStorage.setItem(DEMO_KEY, JSON.stringify(s));
  return s;
}
function save(list) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(list));
}
function touch(m) {
  m.updated_at = new Date().toISOString();
}
const authListeners = new Set();

const demoBackend = {
  async lookup(empNo) {
    await wait(450);
    const m = load().find((x) => x.emp_no === normaliseEmpNo(empNo) && x.active);
    return shape(m || null);
  },
  async getUser() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  },
  async onAuthChange(fn) {
    authListeners.add(fn);
    return () => authListeners.delete(fn);
  },
  async signIn(email, password) {
    await wait();
    if (!email.trim()) throw new AppError("Enter your email address.");
    if (password !== DEMO_PASSWORD) throw new AppError(`Wrong password. In the demo it's “${DEMO_PASSWORD}”.`);
    const user = { email: email.trim() };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    authListeners.forEach((f) => f(user));
    return user;
  },
  async signOut() {
    sessionStorage.removeItem(SESSION_KEY);
    authListeners.forEach((f) => f(null));
  },
  async isAdmin() {
    return true;
  },
  async listMembers() {
    await wait(300);
    return load()
      .map(shape)
      .sort((a, b) => a.full_name.localeCompare(b.full_name));
  },
  async getMember(empNo) {
    return shape(load().find((x) => x.emp_no === empNo) || null);
  },
  async saveMember(original, f) {
    await wait(250);
    const list = load();
    const emp_no = normaliseEmpNo(f.emp_no);
    if (list.some((x) => x.emp_no === emp_no && x.emp_no !== original)) throw new AppError("That employment number is already in use.");
    const fields = { emp_no, ...detailFields(f) };
    if (original) {
      const m = list.find((x) => x.emp_no === original);
      if (!m) throw new AppError("That member no longer exists.");
      Object.assign(m, fields);
      touch(m);
    } else {
      const m = { ...fields, entitlements: [], entries: [] };
      touch(m);
      list.push(m);
    }
    save(list);
    return emp_no;
  },
  async deleteMember(empNo) {
    await wait(250);
    save(load().filter((x) => x.emp_no !== empNo));
  },
  async saveAllowance(empNo, year, days) {
    await wait(250);
    const list = load();
    const m = list.find((x) => x.emp_no === empNo);
    const vals = { sick_days: days.sick_days, dept_days: days.dept_days, vac_days: days.vac_days };
    const ent = m.entitlements.find((e) => +e.year === +year);
    if (ent) Object.assign(ent, vals);
    else m.entitlements.push({ year, ...vals });
    touch(m);
    save(list);
  },
  async bulkAllowance(rows) {
    await wait(400);
    const list = load();
    for (const { emp_no, year, ...vals } of rows) {
      const m = list.find((x) => x.emp_no === emp_no);
      if (!m) continue;
      const ent = m.entitlements.find((e) => +e.year === +year);
      if (ent) Object.assign(ent, vals);
      else m.entitlements.push({ year, ...vals });
      touch(m);
    }
    save(list);
  },
  async saveEntry(empNo, e) {
    await wait(250);
    const list = load();
    const m = list.find((x) => x.emp_no === empNo);
    const row = entryRow(e);
    if (e.id) Object.assign(m.entries.find((x) => x.id === e.id), row);
    else m.entries.push({ id: uid(), ...row });
    touch(m);
    save(list);
  },
  async deleteEntry(empNo, id) {
    await wait(200);
    const list = load();
    const m = list.find((x) => x.emp_no === empNo);
    if (m) {
      m.entries = m.entries.filter((e) => e.id !== id);
      touch(m);
      save(list);
    }
  },
  async importMembers(rows) {
    await wait(400);
    const list = load();
    const taken = rows.find((r) => list.some((x) => x.emp_no === r.emp_no));
    if (taken) throw new AppError(`${taken.emp_no} is already in use. Reload the list and import again.`);
    for (const r of rows) {
      const m = shape(fullRecord(r));
      touch(m);
      list.push(m);
    }
    save(list);
    return rows.length;
  },
  async getRankAllowances() {
    try {
      const t = JSON.parse(localStorage.getItem(DEMO_RANKS_KEY));
      if (t && typeof t === "object") return readRankTable(t);
    } catch {}
    return readRankTable(DEMO_RANKS);
  },
  async saveRankAllowances(table, rows = []) {
    await wait(300);
    localStorage.setItem(DEMO_RANKS_KEY, JSON.stringify(table));
    if (rows.length) await demoBackend.bulkAllowance(rows);
  },
  /* Demo only: put the made-up members back. */
  async reset() {
    localStorage.removeItem(DEMO_KEY);
    localStorage.removeItem(DEMO_RANKS_KEY);
  },
};

const backend = DEMO ? demoBackend : firebaseBackend;
// Every call hands back a plain-English AppError on failure.
export const api = Object.fromEntries(
  Object.entries(backend).map(([k, fn]) => [
    k,
    async (...args) => {
      try {
        return await fn(...args);
      } catch (e) {
        throw friendly(e);
      }
    },
  ]),
);
