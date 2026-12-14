/* data.js — where records live.
   With the API address in config.js, everything goes through the Leave
   Tracker API, a Neon Function next to the Postgres database (neon/api.mjs).
   Without it the app runs a demo on this device only (made-up members, kept
   in localStorage), so it can be tried before Neon is set up. */
import { normaliseEmpNo, isValidEmpNo, KINDS, KIND_KEYS, RANKS, checkRankTable, currentYear, logText, rollOrNull, sortMembers } from "./logic.js";

const cfg = window.LT_CONFIG || {};
const API = String(cfg.api || "").replace(/\/+$/, "");
export const DEMO = !API;
export const DEMO_PASSWORD = "demo";

/* ---------------------------------------------------------------- errors */
export class AppError extends Error {}
const OFFLINE = "Couldn't reach the server. Check your connection and try again.";
function friendly(err) {
  if (err instanceof AppError) return err;
  const msg = String(err?.message || err || "");
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) return new AppError(OFFLINE);
  // Anything else is a fault in the app, not something to show as it is.
  console.error(err);
  return new AppError("Something went wrong. Try again.");
}

/* Shape every member the same way, wherever it came from. */
const asList = (x, key) => (Array.isArray(x) ? x : Object.entries(x || {}).map(([k, v]) => ({ ...v, [key]: k })));
const asISO = (t) => (t ? new Date(t).toISOString() : null);
function shape(row) {
  if (!row) return null;
  return {
    emp_no: row.emp_no,
    full_name: row.full_name,
    rank: row.rank || "",
    station: row.station || "",
    active: row.active !== false,
    roll_order: rollOrNull(row.roll_order),
    updated_at: asISO(row.updated_at),
    // An allowance left unset stays null ("No allowance set"), not 0.
    entitlements: asList(row.entitlements, "year").map((e) => {
      const ent = { year: +e.year };
      for (const k of KIND_KEYS) ent[KINDS[k].col] = e[KINDS[k].col] == null ? null : Number(e[KINDS[k].col]);
      return ent;
    }),
    // Only the kinds the app tracks (a demo saved before v2.0 may hold vacation leave).
    entries: asList(row.entries, "id").filter((e) => KINDS[e.kind]).map((e) => ({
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
  roll_order: rollOrNull(f.roll_order),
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
/* ================================================================ Neon */
/* Every call goes to the API function. The officer's sign-in token (12 hours)
   is kept in this browser and sent as a bearer token: no cookies. */
const TOKEN_KEY = "lt:officer";
const TIMEOUT_MS = 30_000;
const listeners = new Set();
function readToken() {
  try {
    const t = JSON.parse(localStorage.getItem(TOKEN_KEY));
    if (t?.token && t.exp * 1000 > Date.now() + 30_000) return t;
  } catch {}
  return null;
}
function setToken(t) {
  if (t) localStorage.setItem(TOKEN_KEY, JSON.stringify(t));
  else localStorage.removeItem(TOKEN_KEY);
  const user = t ? { email: t.email } : null;
  listeners.forEach((fn) => fn(user));
}
async function call(method, path, body, { officer = true } = {}) {
  const headers = { "content-type": "application/json" };
  if (officer) {
    const t = readToken();
    if (!t) {
      setToken(null);
      throw new AppError("Your sign-in has expired. Sign in again.");
    }
    headers.authorization = `Bearer ${t.token}`;
  }
  // A stalled connection gives up rather than spinning for ever. The
  // database sleeps when idle, so the first call can take a few seconds.
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  let res, data;
  try {
    res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal });
    data = await res.json().catch(() => ({}));
  } catch {
    throw new AppError(ctl.signal.aborted ? "The server took too long to answer. Try again." : OFFLINE);
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 401 && officer) setToken(null);
  if (!res.ok) throw new AppError(data.error || `Something went wrong (${res.status}). Try again.`);
  return data;
}
const enc = encodeURIComponent;

const neonBackend = {
  async lookup(empNo) {
    const n = normaliseEmpNo(empNo);
    if (!isValidEmpNo(n)) return null;
    return shape((await call("GET", `/lookup/${enc(n)}`, undefined, { officer: false })).member);
  },
  async getUser() {
    const t = readToken();
    return t ? { email: t.email } : null;
  },
  async onAuthChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  async signIn(email, password) {
    const t = await call("POST", "/auth/sign-in", { email, password }, { officer: false });
    setToken(t);
  },
  async signOut() {
    setToken(null);
  },
  async isAdmin() {
    try {
      await call("GET", "/officer/me");
      return true;
    } catch (e) {
      if (!readToken()) return false;
      throw e;
    }
  },
  async listMembers() {
    return (await call("GET", "/officer/members")).members.map(shape);
  },
  async getMember(empNo) {
    return shape((await call("GET", `/officer/members/${enc(empNo)}`)).member);
  },
  async saveMember(original, f) {
    const emp_no = normaliseEmpNo(f.emp_no);
    return (await call("POST", "/officer/members", { original, emp_no, ...detailFields(f) })).emp_no;
  },
  async deleteMember(empNo) {
    await call("DELETE", `/officer/members/${enc(empNo)}`);
  },
  async saveAllowance(empNo, year, days) {
    await call("PUT", `/officer/members/${enc(empNo)}/allowances/${+year}`, allowanceCols(days));
  },
  /* Many members' allowances at once: rows from logic.bulkRows() / fillRows(). */
  async bulkAllowance(rows) {
    await call("POST", "/officer/allowances", { rows });
  },
  async saveEntry(empNo, e) {
    await call("POST", `/officer/members/${enc(empNo)}/entries`, { id: e.id || undefined, ...entryRow(e) });
  },
  async deleteEntry(empNo, id) {
    await call("DELETE", `/officer/members/${enc(empNo)}/entries/${enc(id)}`);
  },
  /* Each rank's allowance: { rankId: { sick_days, dept_days } }. */
  async getRankAllowances() {
    return readRankTable((await call("GET", "/officer/rank-allowances")).ranks);
  },
  /* Save the table, and in the same go any members' allowances that follow it. */
  async saveRankAllowances(table, rows = []) {
    await call("PUT", "/officer/rank-allowances", { ranks: table, rows });
  },
  /* Add many new members (from a CSV, or a backup with their allowances and
     leave). All or nothing: if any number is already in use, nobody is added. */
  async importMembers(list) {
    const members = list.map((m) => ({
      emp_no: m.emp_no,
      ...detailFields(m),
      entitlements: (m.entitlements || []).map((e) => ({ year: +e.year, ...allowanceCols(e) })),
      entries: (m.entries || []).map((e) => ({ id: e.id, ...entryRow(e) })),
    }));
    return (await call("POST", "/officer/import", { members })).added;
  },
  /* The change log, newest first: { entries, more }. `member` (a number)
     for one member's history; `before` (an entry id) for the next page. */
  async getLog({ member, before } = {}) {
    const q = new URLSearchParams();
    if (member) q.set("member", member);
    if (before) q.set("before", before);
    return call("GET", `/officer/log${q.size ? `?${q}` : ""}`);
  },
};

/* The stored rank table, keeping only ranks still on the list. */
function readRankTable(t) {
  const known = Object.fromEntries(Object.entries(t || {}).filter(([id]) => RANKS.some((r) => r.id === id)));
  return checkRankTable(known) || {};
}

/* ================================================================ demo */
const DEMO_KEY = "lt:demo:v4"; // v4: sick and departmental leave only
const DEMO_RANKS_KEY = "lt:demo:v4:ranks";
// Demo data from earlier versions, cleared once.
["lt:demo:v3", "lt:demo:v3:ranks"].forEach((k) => {
  try {
    localStorage.removeItem(k);
  } catch {}
});
const SESSION_KEY = "lt:demo:session";
const DEMO_LOG_KEY = "lt:demo:v4:log";
const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const uid = newId;

function seed() {
  const y = currentYear();
  const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const d = (yr, m, day) => `${yr}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const e = (kind, a, b, days, certified = false, note = "") => ({ id: uid(), kind, start_date: a, end_date: b, days, certified, note });
  const ent = (year, sick_days, dept_days) => ({ year, sick_days, dept_days });
  return [
    { emp_no: "JFB12034", full_name: "Kerry-Ann Brown", rank: "F/Fr.", roll_order: 4, station: "Port Antonio", updated_at: ago(2),
      entitlements: [ent(y, 10, 20), ent(y - 1, 10, 20)],
      entries: [
        e("sick", d(y, 2, 9), d(y, 2, 11), 3, true, "Medical certificate received."),
        e("departmental", d(y, 4, 13), d(y, 4, 24), 10),
        e("sick", d(y, 9, 2), d(y, 9, 2), 1),
        e("departmental", d(y, 11, 3), d(y, 11, 7), 5),
        e("sick", d(y - 1, 6, 16), d(y - 1, 6, 19), 4, true),
        e("departmental", d(y - 1, 8, 4), d(y - 1, 8, 22), 15),
      ] },
    { emp_no: "JFB19015", full_name: "Damion Campbell", rank: "L/Cpl.", roll_order: 3, station: "Port Antonio", updated_at: ago(9),
      entitlements: [ent(y, 10, 20)],
      entries: [e("departmental", d(y, 7, 6), d(y, 7, 24), 15), e("sick", d(y, 3, 17), d(y, 3, 17), 0.5, false, "Half day.")] },
    { emp_no: "JFB21056", full_name: "Tashana Williams", rank: "F/Fr.", roll_order: 5, station: "Buff Bay", updated_at: ago(60),
      entitlements: [ent(y, 10, null)],
      entries: [e("sick", d(y, 1, 12), d(y, 1, 20), 9, true), e("sick", d(y, 5, 4), d(y, 5, 6), 3, true)] },
    { emp_no: "JFB09115", full_name: "Andre Clarke", rank: "D/O.", roll_order: 1, station: "Buff Bay", updated_at: ago(0),
      entitlements: [ent(y, 10, 24)], entries: [] },
    { emp_no: "JFB05102", full_name: "Shanique Reid", rank: "Sgt.", roll_order: 2, station: "Port Antonio", updated_at: ago(21),
      entitlements: [ent(y, 10, 24)],
      entries: [
        e("departmental", d(y, 12, 1), d(y, 12, 12), 10, false, "Approved by the Divisional Officer."),
        e("departmental", d(y, 3, 2), d(y, 3, 13), 10, false, "Includes 2 days carried forward."),
      ] },
  ].map((m) => ({ active: true, ...m }));
}
// Made-up numbers for the demo only.
const DEMO_RANKS = {
  ffr: { sick_days: 10, dept_days: 20 },
  lcpl: { sick_days: 10, dept_days: 20 },
  sgt: { sick_days: 10, dept_days: 24 },
  do: { sick_days: 10, dept_days: 24 },
};
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(DEMO_KEY));
    if (Array.isArray(v)) {
      // Each member's fixed id, for their history (demo data from before v2.4 has none).
      if (v.some((m) => !m.uid)) {
        v.forEach((m) => (m.uid ||= uid()));
        save(v);
      }
      return v;
    }
  } catch {}
  const s = seed().map((m) => ({ uid: uid(), ...m }));
  localStorage.setItem(DEMO_KEY, JSON.stringify(s));
  return s;
}
/* The demo's change log, in the same words as the API's. */
function demoLog(m, action, summary) {
  if (!summary) return;
  let log = [];
  try {
    log = JSON.parse(localStorage.getItem(DEMO_LOG_KEY)) || [];
  } catch {}
  let officer = "demo";
  try {
    officer = JSON.parse(sessionStorage.getItem(SESSION_KEY))?.email || officer;
  } catch {}
  const id = (log[log.length - 1]?.id || 0) + 1;
  log.push({ id, at: new Date().toISOString(), officer, member_uid: m?.uid ?? null, emp_no: m?.emp_no ?? null, member_name: m?.full_name ?? null, action, summary });
  localStorage.setItem(DEMO_LOG_KEY, JSON.stringify(log.slice(-500)));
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
    return sortMembers(load().map(shape), "roll");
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
      const before = { ...m };
      Object.assign(m, fields);
      touch(m);
      demoLog(m, "member.edit", logText.memberChanged(before, m));
    } else {
      const m = { uid: uid(), ...fields, entitlements: [], entries: [] };
      touch(m);
      list.push(m);
      demoLog(m, "member.add", logText.memberAdded(m));
    }
    save(list);
    return emp_no;
  },
  async deleteMember(empNo) {
    await wait(250);
    const list = load(), m = list.find((x) => x.emp_no === empNo);
    if (m) demoLog(m, "member.delete", logText.memberDeleted(m, m.entries.filter((e) => KINDS[e.kind]).length));
    save(list.filter((x) => x.emp_no !== empNo));
  },
  async saveAllowance(empNo, year, days) {
    await wait(250);
    const list = load();
    const m = list.find((x) => x.emp_no === empNo);
    if (!m) throw new AppError("That member no longer exists. Reload the list.");
    const vals = allowanceCols(days);
    const ent = m.entitlements.find((e) => +e.year === +year);
    demoLog(m, "allowance", logText.allowance(+year, ent, vals));
    if (ent) Object.assign(ent, vals);
    else m.entitlements.push({ year, ...vals });
    touch(m);
    save(list);
  },
  async bulkAllowance(rows, why = " (given out by rank)") {
    await wait(400);
    const list = load();
    for (const { emp_no, year, ...vals } of rows) {
      const m = list.find((x) => x.emp_no === emp_no);
      if (!m) continue;
      const ent = m.entitlements.find((e) => +e.year === +year);
      demoLog(m, "allowance", logText.allowance(+year, ent, allowanceCols(vals), why));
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
    if (!m) throw new AppError("That member no longer exists. Reload the list.");
    const row = entryRow(e);
    const old = e.id && m.entries.find((x) => x.id === e.id);
    if (old) demoLog(m, "leave.edit", logText.leaveChanged(old, row));
    else demoLog(m, "leave.add", logText.leaveAdded(row));
    if (old) Object.assign(old, row);
    else m.entries.push({ id: uid(), ...row });
    touch(m);
    save(list);
  },
  async deleteEntry(empNo, id) {
    await wait(200);
    const list = load();
    const m = list.find((x) => x.emp_no === empNo);
    if (m) {
      const gone = m.entries.find((e) => e.id === id);
      if (gone) demoLog(m, "leave.delete", logText.leaveDeleted(gone));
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
      const m = { uid: uid(), ...shape(fullRecord(r)) };
      touch(m);
      list.push(m);
      demoLog(m, "member.import", logText.memberImported(m, r.entitlements?.length, r.entries?.length));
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
    demoLog(null, "rank-allowances", logText.rankTable(await demoBackend.getRankAllowances(), table));
    localStorage.setItem(DEMO_RANKS_KEY, JSON.stringify(table));
    if (rows.length) await demoBackend.bulkAllowance(rows, " (rank allowance changed)");
  },
  async getLog({ member, before } = {}) {
    await wait(200);
    let log = [];
    try {
      log = JSON.parse(localStorage.getItem(DEMO_LOG_KEY)) || [];
    } catch {}
    if (member) {
      const m = load().find((x) => x.emp_no === member);
      log = m ? log.filter((x) => x.member_uid === m.uid) : [];
    }
    if (before) log = log.filter((x) => x.id < +before);
    const page = log.slice(-50).reverse();
    return { entries: page, more: log.length > 50 };
  },
  /* Demo only: put the made-up members back. */
  async reset() {
    localStorage.removeItem(DEMO_KEY);
    localStorage.removeItem(DEMO_RANKS_KEY);
    localStorage.removeItem(DEMO_LOG_KEY);
  },
};

const backend = DEMO ? demoBackend : neonBackend;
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
