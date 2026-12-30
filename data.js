/* data.js — where records live.
   With the API address in config.js, everything goes through the Leave
   Tracker API, a Neon Function next to the Postgres database (neon/api.mjs).
   Without it the app runs a demo on this device only (made-up members, kept
   in localStorage), so it can be tried before Neon is set up. */
import { normaliseEmpNo, isValidEmpNo, KINDS, KIND_KEYS, RANKS, checkRankTable, currentYear, logText, rollOrNull, sortMembers, GRANT_KIND, checkEntry,
  cleanRemark, checkRemark, canRemark, canGrant } from "./logic.js";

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
/* Leave an Assistant Superintendent or the Superintendent granted, as the
   screens use it. */
const shapeGrant = (r) => ({
  id: r.id,
  emp_no: r.emp_no,
  member_name: r.member_name || "",
  rank: r.rank || "",
  station: r.station || "",
  kind: r.kind || GRANT_KIND,
  start_date: r.start_date,
  end_date: r.end_date,
  days: Number(r.days),
  note: r.note || "",
  status: r.status,
  granted_name: r.granted_name || r.granted_email || "",
  granted_email: r.granted_email || "",
  granted_at: asISO(r.granted_at),
  decided_by: r.decided_by || "",
  decided_at: asISO(r.decided_at),
  reason: r.reason || "",
  remarks: (r.remarks || []).map(shapeRemark),
});
/* A staff remark (never shown to the member). */
const shapeRemark = (r) => ({
  id: Number(r.id),
  emp_no: r.emp_no,
  entry_id: r.entry_id || null,
  request_id: r.request_id == null ? null : Number(r.request_id),
  body: r.body || "",
  author_email: r.author_email || "",
  author_name: r.author_name || r.author_email || "",
  author_role: r.author_role || "",
  created_at: asISO(r.created_at),
  restored_at: asISO(r.restored_at), // put back from a backup (v2.10)
});
/* A remark as a backup carries it, to restore. */
const remarkRow = (r) => ({ entry_id: r.entry_id || null, body: r.body, author_email: r.author_email,
  author_name: r.author_name || null, author_role: r.author_role, created_at: r.created_at });
/* Where a remark goes: { emp_no, entry_id?, request_id? }. */
const remarkTarget = (to) => ({
  emp_no: normaliseEmpNo(to.emp_no),
  entry_id: to.entry_id || undefined,
  request_id: to.request_id ?? undefined,
});
/* A member as an Assistant Superintendent sees them: departmental leave
   only, and grants still waiting. */
const shapeForGrants = (row) => ({
  ...shape(row),
  pending: (row.pending || []).map((p) => ({ id: p.id, start_date: p.start_date, end_date: p.end_date, days: Number(p.days), granted_name: p.granted_name || "" })),
});
const grantRow = (empNo, e) => ({
  emp_no: normaliseEmpNo(empNo),
  start_date: e.start_date,
  end_date: e.end_date,
  days: Number(e.days),
  note: String(e.note || "").trim() || null,
});
/* Who's signed in: { email, role, name }. */
const whoFrom = (t) => (t ? { email: t.email, role: t.role || null, name: t.name || null } : null);

/* A whole member as imported or restored from a backup. */
const fullRecord = (m) => ({
  emp_no: m.emp_no,
  ...detailFields(m),
  entitlements: Object.fromEntries((m.entitlements || []).map((e) => [String(e.year), allowanceCols(e)])),
  entries: Object.fromEntries((m.entries || []).map((e) => [safeId(e.id), entryRow(e)])),
});
/* ================================================================ Neon */
/* Every call goes to the API function. The sign-in token (12 hours) is kept
   in this browser and sent as a bearer token: no cookies. It also says who
   signed in and their role, so the right screen shows at once; the API
   checks the role itself on every call. */
const TOKEN_KEY = "lt:officer";
const TIMEOUT_MS = 30_000;
const listeners = new Set();
// Kept here too, for a browser that blocks storage: signed in until the
// page closes, instead of not at all.
let held = null;
function readToken() {
  let t = held;
  try {
    t = JSON.parse(localStorage.getItem(TOKEN_KEY));
  } catch {}
  try {
    if (t?.token && t.exp * 1000 > Date.now() + 30_000) return t;
  } catch {}
  return null;
}
function setToken(t) {
  held = t;
  try {
    if (t) localStorage.setItem(TOKEN_KEY, JSON.stringify(t));
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
  const user = whoFrom(t);
  listeners.forEach((fn) => fn(user));
}
/* The reading calls the Superintendent shares with the leave officer. */
const readBase = () => (readToken()?.role === "supt" ? "/supt" : "/officer");
/* Remarks: everyone signed in, each under their own role. */
const roleBase = () => ({ supt: "/supt", asupt: "/asupt" })[readToken()?.role] || "/officer";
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
    return whoFrom(readToken());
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
  /* Who's signed in, as the API sees it now ({ email, role, name }). Keeps
     the stored role up to date (a sign-in from before v2.7 has none). */
  async whoAmI() {
    const me = await call("GET", "/auth/me");
    const t = readToken();
    if (t && (t.role !== me.role || t.name !== me.name)) {
      held = { ...t, role: me.role, name: me.name };
      try {
        localStorage.setItem(TOKEN_KEY, JSON.stringify(held));
      } catch {}
    }
    return me;
  },
  async isAdmin() {
    try {
      return (await neonBackend.whoAmI()).role === "officer";
    } catch (e) {
      if (!readToken()) return false;
      throw e;
    }
  },
  /* A new password signs out every other device; this one carries on. */
  async changePassword(current, next) {
    setToken(await call("POST", "/auth/password", { current, next }));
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
  /* Add many new members (from a CSV, or a backup with their allowances,
     leave and remarks). All or nothing: if any number is already in use,
     nobody is added. */
  async importMembers(list) {
    const members = list.map((m) => ({
      emp_no: m.emp_no,
      ...detailFields(m),
      entitlements: (m.entitlements || []).map((e) => ({ year: +e.year, ...allowanceCols(e) })),
      entries: (m.entries || []).map((e) => ({ id: e.id, ...entryRow(e) })),
      remarks: (m.remarks || []).map(remarkRow),
    }));
    return (await call("POST", "/officer/import", { members })).added;
  },
  /* The change log, newest first: { entries, more }. `member` (a number)
     for one member's history; `before` (an entry id) for the next page. */
  async getLog({ member, before } = {}) {
    const q = new URLSearchParams(); // (its .size is missing before iOS 17)
    if (member) q.set("member", member);
    if (before) q.set("before", before);
    return call("GET", `${readBase()}/log${String(q) && `?${q}`}`);
  },

  /* ----- granted leave ----- */
  /* Assistant Superintendents: active members with their departmental
     leave and any grants waiting. They and the Superintendent: their own
     grants; grant; take one back. */
  async grantMembers() {
    return (await call("GET", "/asupt/members")).members.map(shapeForGrants);
  },
  async myGrants() {
    return (await call("GET", readToken()?.role === "supt" ? "/supt/requests/mine" : "/asupt/requests")).grants.map(shapeGrant);
  },
  async sendGrant(empNo, e) {
    return (await call("POST", `${roleBase()}/requests`, grantRow(empNo, e))).id;
  },
  async withdrawGrant(id) {
    await call("DELETE", `${roleBase()}/requests/${enc(id)}`);
  },
  /* The leave officer (and, to read, the Superintendent): grants
     waiting ("pending", oldest first) or decided ("decided", newest first). */
  async listGrants({ status = "pending" } = {}) {
    return (await call("GET", `${readBase()}/requests?status=${enc(status)}`)).grants.map(shapeGrant);
  },
  async approveGrant(id) {
    return call("POST", `/officer/requests/${enc(id)}/approve`, {});
  },
  async rejectGrant(id, reason) {
    await call("POST", `/officer/requests/${enc(id)}/reject`, { reason });
  },
  /* The Superintendent: every member, to read. */
  async overviewMembers() {
    return (await call("GET", "/supt/members")).members.map(shape);
  },

  /* ----- remarks (staff only) ----- */
  /* One member's remarks, oldest first: all of them for the leave officer
     and the Superintendent; for an Assistant Superintendent, those on the
     member's page and their departmental leave. A grant's own come with it
     from listGrants() and myGrants(). */
  async memberRemarks(empNo) {
    return (await call("GET", `${roleBase()}/members/${enc(empNo)}/remarks`)).remarks.map(shapeRemark);
  },
  /* The leave officer, for the backup: everyone's remarks on members' pages
     and leave (not those only on a grant still waiting or turned down). */
  async allRemarks() {
    return (await call("GET", "/officer/remarks")).remarks.map(shapeRemark);
  },
  /* `to`: { emp_no } for their page, plus entry_id (a spell of leave) or
     request_id (a grant). Returns the remark as saved. */
  async addRemark(to, body) {
    return shapeRemark((await call("POST", `${roleBase()}/remarks`, { ...remarkTarget(to), body })).remark);
  },
  async deleteRemark(id) {
    await call("DELETE", `${roleBase()}/remarks/${enc(id)}`);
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
const DEMO_GRANTS_KEY = "lt:demo:v4:grants";
const DEMO_REMARKS_KEY = "lt:demo:v4:remarks";
/* In the demo the email picks the role: asp… an Assistant Superintendent,
   supt… the Superintendent, anything else the leave officer. */
export const DEMO_ACCOUNTS = { officer: "officer@demo", asupt: "asp@demo", supt: "supt@demo" };
function demoAccount(email) {
  const e = String(email || "").trim().toLowerCase();
  if (/^(asp|asst)/.test(e)) return { email: e, role: "asupt", name: "Asst. Supt. M. Henry" };
  if (/^supt/.test(e)) return { email: e, role: "supt", name: "Supt. (demo)" };
  return { email: e, role: "officer", name: null };
}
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
/* The demo's granted leave: two waiting for the leave officer to start with. */
function loadGrants() {
  try {
    const v = JSON.parse(localStorage.getItem(DEMO_GRANTS_KEY));
    if (Array.isArray(v)) return v;
  } catch {}
  const y = currentYear();
  const by = { granted_email: DEMO_ACCOUNTS.asupt, granted_name: demoAccount(DEMO_ACCOUNTS.asupt).name, status: "pending", kind: GRANT_KIND,
    decided_by: "", decided_at: null, reason: "" };
  const g = [
    { id: 1, emp_no: "JFB19015", start_date: `${y}-12-28`, end_date: `${y}-12-30`, days: 3, note: "Family matter.", granted_at: new Date(Date.now() - 2 * 86400000).toISOString(), ...by },
    { id: 2, emp_no: "JFB21056", start_date: `${y}-12-21`, end_date: `${y}-12-22`, days: 2, note: "", granted_at: new Date(Date.now() - 3600000).toISOString(), ...by },
  ];
  saveGrants(g);
  return g;
}
function saveGrants(g) {
  localStorage.setItem(DEMO_GRANTS_KEY, JSON.stringify(g));
}
/* The demo's remarks: one on a member's page and one on a waiting grant. */
function loadRemarks() {
  try {
    const v = JSON.parse(localStorage.getItem(DEMO_REMARKS_KEY));
    if (Array.isArray(v)) return v;
  } catch {}
  const hours = (h) => new Date(Date.now() - h * 3600000).toISOString();
  const asp = demoAccount(DEMO_ACCOUNTS.asupt);
  const r = [
    { id: 1, emp_no: "JFB21056", entry_id: null, request_id: null, body: "Two spells of sick leave this year, both certified. Spoke to her on return; no concerns.",
      author_email: DEMO_ACCOUNTS.officer, author_name: DEMO_ACCOUNTS.officer, author_role: "officer", created_at: hours(30) },
    { id: 2, emp_no: "JFB19015", entry_id: null, request_id: 1, body: "Cover arranged with Port Antonio's B watch.",
      author_email: asp.email, author_name: asp.name, author_role: "asupt", created_at: hours(40) },
  ];
  saveRemarks(r);
  return r;
}
function saveRemarks(r) {
  localStorage.setItem(DEMO_REMARKS_KEY, JSON.stringify(r));
}
const demoUser = () => {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
};
/* With the member's current name, rank and station, as the API joins them. */
function withMember(g, list = load(), remarks = loadRemarks()) {
  const m = list.find((x) => x.emp_no === g.emp_no);
  return shapeGrant({ ...g, member_name: m?.full_name, rank: m?.rank, station: m?.station, remarks: remarks.filter((r) => r.request_id === g.id) });
}
function demoGrant(id) {
  const all = loadGrants();
  const g = all.find((x) => x.id === +id);
  if (!g) throw new AppError("That grant no longer exists. Reload.");
  if (g.status !== "pending") throw new AppError(`That grant has already been ${g.status === "rejected" ? "turned down" : g.status}. Reload.`);
  return { all, g };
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
    const user = demoAccount(email);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    authListeners.forEach((f) => f(user));
    return user;
  },
  async signOut() {
    sessionStorage.removeItem(SESSION_KEY);
    authListeners.forEach((f) => f(null));
  },
  async whoAmI() {
    const u = demoUser();
    if (!u) throw new AppError("Your sign-in has expired. Sign in again.");
    return u.role ? u : demoAccount(u.email); // a demo sign-in from before v2.7
  },
  async isAdmin() {
    return demoUser() ? (await demoBackend.whoAmI()).role === "officer" : false;
  },
  async changePassword() {
    await wait();
    throw new AppError(`Passwords can't be changed in the demo. It's always “${DEMO_PASSWORD}”.`);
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
      if (emp_no !== original) {
        saveGrants(loadGrants().map((g) => (g.emp_no === original ? { ...g, emp_no } : g)));
        saveRemarks(loadRemarks().map((r) => (r.emp_no === original ? { ...r, emp_no } : r)));
      }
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
    saveGrants(loadGrants().filter((g) => g.emp_no !== empNo));
    saveRemarks(loadRemarks().filter((r) => r.emp_no !== empNo));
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
      saveRemarks(loadRemarks().filter((r) => r.entry_id !== id));
    }
  },
  async importMembers(rows) {
    await wait(400);
    const list = load();
    const taken = rows.find((r) => list.some((x) => x.emp_no === r.emp_no));
    if (taken) throw new AppError(`${taken.emp_no} is already in use. Reload the list and import again.`);
    const remarks = loadRemarks();
    for (const r of rows) {
      // Leave keeps its id where it has a good one; remarks follow it.
      const ids = new Map(), entries = (r.entries || []).map((e) => {
        const id = safeId(e.id);
        if (e.id) ids.set(String(e.id), id);
        return { ...e, id };
      });
      const m = { uid: uid(), ...shape(fullRecord({ ...r, entries })) };
      touch(m);
      list.push(m);
      demoLog(m, "member.import", logText.memberImported(m, r.entitlements?.length, r.entries?.length, r.remarks?.length));
      for (const x of (r.remarks || []).map(remarkRow)) {
        const entry_id = x.entry_id ? ids.get(String(x.entry_id)) : null;
        if (x.entry_id && !entry_id) throw new AppError(`Nobody added: a remark for ${m.emp_no} is on leave that isn't in the backup.`);
        remarks.push({ ...x, id: (remarks[remarks.length - 1]?.id || 0) + 1, emp_no: m.emp_no, entry_id, request_id: null, restored_at: new Date().toISOString() });
        demoLog(m, "remark.restore", logText.remarkRestored(m.entries.find((e) => e.id === entry_id), x.body, x.author_name || x.author_email));
      }
    }
    save(list);
    saveRemarks(remarks);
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
  async grantMembers() {
    await wait(300);
    const grants = loadGrants().filter((g) => g.status === "pending");
    return sortMembers(load().filter((m) => m.active).map(shape), "roll").map((m) => ({
      ...m,
      // Departmental leave only, as the API gives it.
      entitlements: m.entitlements.map((e) => ({ year: e.year, ...Object.fromEntries(KIND_KEYS.map((k) => [KINDS[k].col, k === GRANT_KIND ? e[KINDS[k].col] : null])) })),
      entries: m.entries.filter((e) => e.kind === GRANT_KIND).map((e) => ({ ...e, note: "", certified: false })),
      pending: grants.filter((g) => g.emp_no === m.emp_no).map(({ id, start_date, end_date, days, granted_name }) => ({ id, start_date, end_date, days, granted_name })),
    }));
  },
  async myGrants() {
    await wait(200);
    const me = demoUser()?.email;
    const list = load();
    const remarks = loadRemarks();
    return loadGrants().filter((g) => g.granted_email === me).reverse().map((g) => withMember(g, list, remarks));
  },
  async sendGrant(empNo, e) {
    await wait(300);
    const u = await demoBackend.whoAmI();
    if (!canGrant(u.role)) throw new AppError("This account can't do that.");
    const row = { ...grantRow(empNo, e), kind: GRANT_KIND };
    const why = checkEntry(row);
    if (why) throw new AppError(why);
    const m = load().find((x) => x.emp_no === row.emp_no && x.active);
    if (!m) throw new AppError("That member isn't on the list any more. Reload.");
    const all = loadGrants();
    const id = (all[all.length - 1]?.id || 0) + 1;
    all.push({ id, ...row, note: row.note || "", status: "pending", granted_email: u.email, granted_name: u.name, granted_at: new Date().toISOString(), decided_by: "", decided_at: null, reason: "" });
    saveGrants(all);
    demoLog(m, "grant.send", logText.grantSent(row));
    return id;
  },
  async withdrawGrant(id) {
    await wait(200);
    const { all, g } = demoGrant(id);
    if (g.granted_email !== demoUser()?.email) throw new AppError("That grant no longer exists. Reload.");
    Object.assign(g, { status: "withdrawn", decided_by: g.granted_email, decided_at: new Date().toISOString() });
    saveGrants(all);
    demoLog(load().find((x) => x.emp_no === g.emp_no), "grant.withdraw", logText.grantWithdrawn(g));
  },
  async listGrants({ status = "pending" } = {}) {
    await wait(200);
    const list = load(), all = loadGrants(), remarks = loadRemarks();
    if (status === "decided")
      return all.filter((g) => g.status !== "pending").sort((a, b) => (a.decided_at < b.decided_at ? 1 : -1)).map((g) => withMember(g, list, remarks));
    return all.filter((g) => g.status === "pending").map((g) => withMember(g, list, remarks));
  },
  async approveGrant(id) {
    await wait(300);
    if (!(await demoBackend.isAdmin())) throw new AppError("This account can't do that.");
    const { all, g } = demoGrant(id);
    const list = load();
    const m = list.find((x) => x.emp_no === g.emp_no);
    if (!m) throw new AppError("That member no longer exists. Reload the list.");
    const by = g.granted_name || g.granted_email;
    const row = entryRow({ ...g, certified: false, note: `Granted by ${by}.` });
    const entry_id = uid();
    m.entries.push({ id: entry_id, ...row });
    touch(m);
    save(list);
    Object.assign(g, { status: "approved", decided_by: demoUser()?.email || "demo", decided_at: new Date().toISOString(), entry_id });
    saveGrants(all);
    saveRemarks(loadRemarks().map((r) => (r.request_id === g.id ? { ...r, entry_id } : r)));
    demoLog(m, "grant.approve", logText.grantApproved(row, by));
    return { emp_no: m.emp_no, entry_id };
  },
  async rejectGrant(id, reason) {
    await wait(250);
    const why = String(reason || "").trim().replace(/\s+/g, " ");
    if (!why) throw new AppError("Say why, so whoever granted it knows.");
    const { all, g } = demoGrant(id);
    Object.assign(g, { status: "rejected", decided_by: demoUser()?.email || "demo", decided_at: new Date().toISOString(), reason: why });
    saveGrants(all);
    demoLog(load().find((x) => x.emp_no === g.emp_no), "grant.reject", logText.grantRejected(g, g.granted_name || g.granted_email, why));
  },
  async overviewMembers() {
    return demoBackend.listMembers();
  },
  async allRemarks() {
    await wait(200);
    return loadRemarks().filter((r) => r.entry_id || r.request_id == null).map(shapeRemark);
  },
  async memberRemarks(empNo) {
    await wait(200);
    const mine = loadRemarks().filter((r) => r.emp_no === empNo);
    if ((await demoBackend.whoAmI()).role !== "asupt") return mine.map(shapeRemark);
    // As the API: their page and departmental leave only.
    const m = load().find((x) => x.emp_no === empNo && x.active);
    if (!m) throw new AppError("That member isn't on the list any more. Reload.");
    const dept = new Set(m.entries.filter((e) => e.kind === GRANT_KIND).map((e) => e.id));
    return mine.filter((r) => (!r.entry_id && r.request_id == null) || dept.has(r.entry_id)).map(shapeRemark);
  },
  /* The same checks as the API's. */
  async addRemark(to, body) {
    await wait(250);
    const u = await demoBackend.whoAmI();
    const why = checkRemark(body);
    if (why) throw new AppError(why);
    const t = remarkTarget(to);
    const m = load().find((x) => x.emp_no === t.emp_no);
    if (!m) throw new AppError("That member no longer exists. Reload the list.");
    const place = t.request_id != null ? "grant" : t.entry_id ? "entry" : "member";
    if (!canRemark(u.role, place)) throw new AppError(u.role === "asupt" ? "You can remark on your own grants only." : "This account can't do that.");
    let entry_id = t.entry_id || null, request_id = t.request_id ?? null, on = null, grant = false;
    if (request_id != null) {
      const g = loadGrants().find((x) => x.id === +request_id && x.emp_no === m.emp_no);
      if (!g || (u.role === "asupt" && g.granted_email !== u.email)) throw new AppError("That grant no longer exists. Reload.");
      on = (g.entry_id && m.entries.find((e) => e.id === g.entry_id)) || g;
      grant = on === g;
      entry_id = grant ? null : g.entry_id; // the leave may have been deleted since
    } else if (entry_id) {
      on = m.entries.find((e) => e.id === entry_id);
      if (!on) throw new AppError("That leave no longer exists. Reload.");
      request_id = loadGrants().find((g) => g.entry_id === entry_id)?.id ?? null;
    }
    const all = loadRemarks();
    const r = { id: (all[all.length - 1]?.id || 0) + 1, emp_no: m.emp_no, entry_id, request_id, body: cleanRemark(body),
      author_email: u.email, author_name: u.name || u.email, author_role: u.role, created_at: new Date().toISOString() };
    saveRemarks([...all, r]);
    demoLog(m, "remark.add", logText.remarkAdded(on, r.body, grant));
    return shapeRemark(r);
  },
  async deleteRemark(id) {
    await wait(200);
    const all = loadRemarks();
    const r = all.find((x) => x.id === +id && x.author_email === demoUser()?.email);
    if (!r) throw new AppError("That remark is gone, or isn't yours to delete. Reload.");
    saveRemarks(all.filter((x) => x !== r));
    const m = load().find((x) => x.emp_no === r.emp_no);
    const g = r.request_id != null && loadGrants().find((x) => x.id === r.request_id);
    const on = (r.entry_id && m?.entries.find((e) => e.id === r.entry_id)) || g || null;
    demoLog(m, "remark.delete", logText.remarkDeleted(on, r.body, !!on && on === g));
  },
  /* Demo only: put the made-up members back. */
  async reset() {
    localStorage.removeItem(DEMO_KEY);
    localStorage.removeItem(DEMO_RANKS_KEY);
    localStorage.removeItem(DEMO_LOG_KEY);
    localStorage.removeItem(DEMO_GRANTS_KEY);
    localStorage.removeItem(DEMO_REMARKS_KEY);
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
