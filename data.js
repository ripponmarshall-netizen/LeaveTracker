/* data.js — where records live.
   With a Supabase URL and key in config.js, everything goes to Supabase
   (see supabase/schema.sql). Without them the app runs a demo on this
   device only (made-up members, kept in localStorage), so it can be tried
   before the database is set up. */
import { normaliseEmpNo, KINDS, KIND_KEYS } from "./logic.js";

const cfg = window.LT_CONFIG || {};
export const DEMO = !(cfg.supabaseUrl && cfg.supabaseKey);
export const DEMO_PASSWORD = "demo";

/* ---------------------------------------------------------------- errors */
export class AppError extends Error {}
function friendly(err) {
  if (err instanceof AppError) return err;
  const code = err?.code || "";
  const msg = String(err?.message || err || "");
  if (code === "23505") return new AppError("That employment number is already in use.");
  if (/employees_emp_no_check/.test(msg))
    return new AppError("Employment numbers must be JFB, the year they joined, then their number (e.g. JFB14027). If this member has an old number, change it under Details first.");
  if (code === "23514") return new AppError("Something in the form isn't allowed. Check the numbers and dates.");
  if (code === "42501" || /row-level security/i.test(msg)) return new AppError("This account can't make changes.");
  if (/invalid login credentials/i.test(msg)) return new AppError("Wrong email or password.");
  if (/email not confirmed/i.test(msg)) return new AppError("This email address hasn't been confirmed yet.");
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg))
    return new AppError("Couldn't reach the server. Check your connection and try again.");
  if (/jwt|session|token/i.test(msg)) return new AppError("Your sign-in has expired. Sign in again.");
  return new AppError(msg || "Something went wrong. Try again.");
}

/* Shape every member the same way, wherever it came from. */
function shape(row) {
  if (!row) return null;
  return {
    emp_no: row.emp_no,
    full_name: row.full_name,
    rank: row.rank || "",
    station: row.station || "",
    active: row.active !== false,
    updated_at: row.updated_at,
    // An allowance left unset stays null ("No allowance set"), not 0.
    entitlements: (row.entitlements || row.leave_entitlements || []).map((e) => {
      const ent = { year: +e.year };
      for (const k of KIND_KEYS) ent[KINDS[k].col] = e[KINDS[k].col] == null ? null : Number(e[KINDS[k].col]);
      return ent;
    }),
    entries: (row.entries || row.leave_entries || []).map((e) => ({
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

/* ============================================================ Supabase */
let clientP = null;
function client() {
  if (clientP) return clientP;
  clientP = new Promise((resolve, reject) => {
    const make = () =>
      resolve(
        window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
          auth: { persistSession: true, autoRefreshToken: true, storageKey: "lt-auth" },
        }),
      );
    if (window.supabase?.createClient) return make();
    const s = document.createElement("script");
    s.src = "vendor/supabase.js";
    s.onload = make;
    s.onerror = () => {
      clientP = null;
      reject(new AppError("Couldn't load the app. Check your connection and try again."));
    };
    document.head.appendChild(s);
  });
  return clientP;
}
const MEMBER_SELECT = "emp_no, full_name, rank, station, active, updated_at, leave_entitlements(year, sick_days, dept_days, vac_days), leave_entries(id, kind, start_date, end_date, days, certified, note)";

const supabaseBackend = {
  async lookup(empNo) {
    const c = await client();
    const { data, error } = await c.rpc("lookup_leave", { p_emp_no: normaliseEmpNo(empNo) });
    if (error) throw friendly(error);
    return shape(data);
  },
  async getUser() {
    const c = await client();
    const { data } = await c.auth.getSession();
    return data.session?.user || null;
  },
  async onAuthChange(fn) {
    const c = await client();
    const { data } = c.auth.onAuthStateChange((_e, session) => fn(session?.user || null));
    return () => data.subscription.unsubscribe();
  },
  async signIn(email, password) {
    const c = await client();
    const { data, error } = await c.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw friendly(error);
    return data.user;
  },
  async signOut() {
    const c = await client();
    await c.auth.signOut();
  },
  async isAdmin() {
    const c = await client();
    const { data, error } = await c.rpc("is_admin");
    if (error) throw friendly(error);
    return !!data;
  },
  async listMembers() {
    const c = await client();
    const { data, error } = await c.from("employees").select(MEMBER_SELECT).order("full_name").limit(5000);
    if (error) throw friendly(error);
    return data.map(shape);
  },
  async getMember(empNo) {
    const c = await client();
    const { data, error } = await c.from("employees").select(MEMBER_SELECT).eq("emp_no", empNo).maybeSingle();
    if (error) throw friendly(error);
    return shape(data);
  },
  /* Add (original = null) or change a member's details. */
  async saveMember(original, f) {
    const c = await client();
    const row = { emp_no: normaliseEmpNo(f.emp_no), full_name: f.full_name.trim(), rank: f.rank.trim() || null, station: f.station.trim() || null, active: f.active !== false };
    const q = original ? c.from("employees").update(row).eq("emp_no", original) : c.from("employees").insert(row);
    const { error } = await q;
    if (error) throw friendly(error);
    return row.emp_no;
  },
  async deleteMember(empNo) {
    const c = await client();
    const { error } = await c.from("employees").delete().eq("emp_no", empNo);
    if (error) throw friendly(error);
  },
  /* `days` has sick_days, dept_days and vac_days (null = not set). */
  async saveAllowance(empNo, year, days) {
    const c = await client();
    const { error } = await c
      .from("leave_entitlements")
      .upsert({ emp_no: empNo, year, sick_days: days.sick_days, dept_days: days.dept_days, vac_days: days.vac_days }, { onConflict: "emp_no,year" });
    if (error) throw friendly(error);
  },
  /* Save many members' allowances at once: full rows from logic.bulkRows(). */
  async bulkAllowance(rows) {
    if (!rows.length) return;
    const c = await client();
    const { error } = await c.from("leave_entitlements").upsert(rows, { onConflict: "emp_no,year" });
    if (error) throw friendly(error);
  },
  async saveEntry(empNo, e) {
    const c = await client();
    const row = { emp_no: empNo, kind: e.kind, start_date: e.start_date, end_date: e.end_date, days: Number(e.days), certified: e.kind === "sick" && !!e.certified, note: e.note.trim() || null };
    const q = e.id ? c.from("leave_entries").update(row).eq("id", e.id) : c.from("leave_entries").insert(row);
    const { error } = await q;
    if (error) throw friendly(error);
  },
  async deleteEntry(id) {
    const c = await client();
    const { error } = await c.from("leave_entries").delete().eq("id", id);
    if (error) throw friendly(error);
  },
};

/* ================================================================ demo */
const DEMO_KEY = "lt:demo:v2"; // v2: JFB numbers and vacation leave
const SESSION_KEY = "lt:demo:session";
const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));

function seed() {
  const y = new Date().getFullYear();
  const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const d = (yr, m, day) => `${yr}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const e = (kind, a, b, days, certified = false, note = "") => ({ id: uid(), kind, start_date: a, end_date: b, days, certified, note });
  const ent = (year, sick_days, dept_days, vac_days) => ({ year, sick_days, dept_days, vac_days });
  return [
    { emp_no: "JFB12034", full_name: "Kerry-Ann Brown", rank: "Firefighter", station: "Port Antonio", updated_at: ago(2),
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
      entitlements: [ent(y, 10, 20, 15)],
      entries: [e("departmental", d(y, 7, 6), d(y, 7, 24), 15), e("sick", d(y, 3, 17), d(y, 3, 17), 0.5, false, "Half day.")] },
    { emp_no: "JFB21056", full_name: "Tashana Williams", rank: "Firefighter", station: "Buff Bay", updated_at: ago(60),
      entitlements: [ent(y, 10, 20, null)],
      entries: [e("sick", d(y, 1, 12), d(y, 1, 20), 9, true), e("sick", d(y, 5, 4), d(y, 5, 6), 3, true)] },
    { emp_no: "JFB09115", full_name: "Andre Clarke", rank: "Cpl.", station: "Buff Bay", updated_at: ago(0),
      entitlements: [ent(y, 10, 24, 20)], entries: [] },
    { emp_no: "JFB05102", full_name: "Shanique Reid", rank: "Sgt.", station: "Port Antonio", updated_at: ago(21),
      entitlements: [ent(y, 10, 24, 25)],
      entries: [
        e("departmental", d(y, 12, 1), d(y, 12, 12), 10, false, "Approved by the Divisional Officer."),
        e("vacation", d(y, 3, 2), d(y, 3, 27), 20, false, "Includes 5 days carried forward."),
      ] },
  ].map((m) => ({ active: true, ...m }));
}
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
    const fields = { emp_no, full_name: f.full_name.trim(), rank: f.rank.trim(), station: f.station.trim(), active: f.active !== false };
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
    const row = { kind: e.kind, start_date: e.start_date, end_date: e.end_date, days: Number(e.days), certified: e.kind === "sick" && !!e.certified, note: e.note.trim() };
    if (e.id) Object.assign(m.entries.find((x) => x.id === e.id), row);
    else m.entries.push({ id: uid(), ...row });
    touch(m);
    save(list);
  },
  async deleteEntry(id) {
    await wait(200);
    const list = load();
    const m = list.find((x) => x.entries.some((e) => e.id === id));
    if (m) {
      m.entries = m.entries.filter((e) => e.id !== id);
      touch(m);
      save(list);
    }
  },
  /* Demo only: put the made-up members back. */
  async reset() {
    localStorage.removeItem(DEMO_KEY);
  },
};

const backend = DEMO ? demoBackend : supabaseBackend;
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
