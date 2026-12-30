/* logic.js — the pure parts: dates, day counts, balances and wording.
   No DOM and no network, so `node logic.test.js` can check all of it. */

/* The kinds of leave, in the order they're shown. `col` is the allowance
   column in the entitlements table; `cls` tints tiles, pills and rows.
   Vacation leave was tracked until v2.0. Older databases and backups may
   still hold it: the API leaves it out and a restore skips it. */
export const KINDS = {
  sick: { label: "Sick leave", short: "Sick", tab: "Sick", letter: "S", col: "sick_days", cls: "is-sick" },
  departmental: { label: "Departmental leave", short: "Departmental", tab: "Dept.", letter: "D", col: "dept_days", cls: "is-dept" },
};
export const KIND_KEYS = Object.keys(KINDS);

// Records are kept and shown in Jamaica time (UTC−5 all year, no DST).
export const TZ = "America/Jamaica";

/* Employment numbers. Uniformed members have JFB, the two-digit year they
   joined, then three more digits: JFB14027 joined in 2014. Civilian staff
   have ENO and four digits: the roll writes ENO/5682, stored as ENO5682.
   The database checks the same patterns (neon/schema.sql). */
export const EMP_PREFIX = "JFB";
export const CIVIL_PREFIX = "ENO";
export const EMP_RE = /^(JFB[0-9]{5}|ENO[0-9]{4})$/;
const JFB_RE = /^JFB[0-9]{5}$/;

/* As typed → as stored: no spaces, dashes or slashes, upper case, and JFB
   added when only the digits were typed ("14027" → "JFB14027",
   "eno/5682" → "ENO5682"). */
export function normaliseEmpNo(s) {
  const t = String(s ?? "")
    .replace(/[\s/-]+/g, "")
    .toUpperCase();
  return /^[0-9]+$/.test(t) ? EMP_PREFIX + t : t;
}
export function isValidEmpNo(s) {
  return EMP_RE.test(normaliseEmpNo(s));
}
/* Civilian staff (ENO numbers) rather than uniformed members. */
export function isCivilNo(s) {
  return normaliseEmpNo(s).startsWith(CIVIL_PREFIX);
}
/* The part after JFB, for a box that shows JFB in front of it. An ENO
   number keeps its ENO, which the box shows in front instead. */
export function empDigits(s) {
  const n = normaliseEmpNo(s);
  return n.startsWith(EMP_PREFIX) ? n.slice(EMP_PREFIX.length) : n;
}
/* The year a member joined, from their number: JFB14027 → 2014, JFB98012 →
   1998. A two-digit year after this one belongs to the last century. ENO
   numbers don't say, so they give null. */
export function joinYear(empNo, now = new Date()) {
  const n = normaliseEmpNo(empNo);
  if (!JFB_RE.test(n)) return null;
  const yy = +n.slice(3, 5), cur = currentYear(now);
  const y = 2000 + yy;
  return y > cur ? y - 100 : y;
}

/* "2026-03-05" → a UTC date, so day maths never trips over time zones. */
export function parseDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  // Reject 2026-02-31 and the like, which Date would roll over.
  return d.getUTCMonth() === +m[2] - 1 ? d : null;
}
export function toISO(d) {
  return d.toISOString().slice(0, 10);
}
/* Today's date in Jamaica, as YYYY-MM-DD. */
export function todayISO(now = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return p.slice(0, 10);
}
export function currentYear(now = new Date()) {
  return +todayISO(now).slice(0, 4);
}

/* Calendar days from start to end, both counted (5 → 7 March is 3 days).
   The leave officer can change it for leave that isn't counted that way. */
export function daysInclusive(start, end) {
  const a = parseDate(start), b = parseDate(end);
  if (!a || !b || b < a) return 0;
  return Math.round((b - a) / 86400000) + 1;
}

/* Leave counts toward the year it starts in. */
export function yearOf(iso) {
  return +String(iso).slice(0, 4);
}

/* Round to the nearest half day (leave is kept in halves at most). */
export function roundHalf(n) {
  return Math.round((Number(n) || 0) * 2) / 2;
}

/* Years worth offering for a record: any year it has an allowance or leave
   in, plus this year, newest first. */
export function yearsFor(record, now = new Date()) {
  const ys = new Set([currentYear(now)]);
  (record?.entitlements || []).forEach((e) => ys.add(+e.year));
  (record?.entries || []).forEach((e) => ys.add(yearOf(e.start_date)));
  return [...ys].filter(Number.isFinite).sort((a, b) => b - a);
}

/* What a record comes to in one year: for each kind of leave, the days
   allowed, taken and left, and the leave itself (newest first). `allowed`
   is null when no allowance of that kind has been set for that year.
   `kinds` lists them in display order. */
export function summarise(record, year) {
  const ent = (record?.entitlements || []).find((e) => +e.year === +year) || null;
  const entries = (record?.entries || [])
    .filter((e) => yearOf(e.start_date) === +year)
    .slice()
    .sort((a, b) => (a.start_date < b.start_date ? 1 : a.start_date > b.start_date ? -1 : 0));
  const one = (kind, allowedRaw) => {
    const list = entries.filter((e) => e.kind === kind);
    const taken = roundHalf(list.reduce((s, e) => s + (Number(e.days) || 0), 0));
    const allowed = allowedRaw == null ? null : Number(allowedRaw);
    const left = allowed == null ? null : roundHalf(allowed - taken);
    const used = allowed ? Math.min(1, taken / allowed) : taken > 0 ? 1 : 0;
    return { kind, allowed, taken, left, used, count: list.length, over: left != null && left < 0 };
  };
  const out = { year: +year, entries };
  for (const k of KIND_KEYS) out[k] = one(k, ent ? ent[KINDS[k].col] : null);
  out.kinds = KIND_KEYS.map((k) => out[k]);
  return out;
}

/* One allowance for many members ("Set allowances"). `vals` has days or
   null per kind; null leaves that kind alone. With `replace` off only kinds
   not yet set for the year are filled in, so carried-forward days survive.
   Returns the full row to save for each member who gets a change; members
   with nothing to change are left out (and their "updated" date stays). */
export function bulkRows(members, year, vals, replace) {
  const rows = [];
  for (const m of members || []) {
    const ent = (m.entitlements || []).find((e) => +e.year === +year);
    const row = { emp_no: m.emp_no, year: +year };
    let changed = false;
    for (const k of KIND_KEYS) {
      const col = KINDS[k].col;
      const cur = ent?.[col] ?? null, v = vals?.[k] ?? null;
      if (v != null && (replace || cur == null) && v !== cur) {
        row[col] = v;
        changed = true;
      } else row[col] = cur;
    }
    if (changed) rows.push(row);
  }
  return rows;
}

/* ----- wording ----- */
export function fmtNum(n) {
  const v = roundHalf(n);
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}
export function fmtDays(n) {
  const v = roundHalf(n);
  return `${fmtNum(v)} ${v === 1 ? "day" : "days"}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* "5 Mar", "5–7 Mar", "28 Feb – 2 Mar", or with years when they differ:
   "30 Dec 2026 – 2 Jan 2027". */
export function fmtRange(start, end, withYear = false) {
  const a = parseDate(start), b = parseDate(end || start);
  if (!a) return "";
  const d = (x) => x.getUTCDate(), m = (x) => MONTHS[x.getUTCMonth()], y = (x) => x.getUTCFullYear();
  if (!b || +a === +b) return `${d(a)} ${m(a)}${withYear ? " " + y(a) : ""}`;
  if (y(a) !== y(b)) return `${d(a)} ${m(a)} ${y(a)} – ${d(b)} ${m(b)} ${y(b)}`;
  const tail = withYear ? " " + y(b) : "";
  if (a.getUTCMonth() === b.getUTCMonth()) return `${d(a)}–${d(b)} ${m(b)}${tail}`;
  return `${d(a)} ${m(a)} – ${d(b)} ${m(b)}${tail}`;
}

/* The year as a wall planner. For each month: its name, how many days it has,
   the weekday it starts on (0 is Sunday) and the stretches of leave in it,
   `from` and `to` as days of that month. Leave is shown on the days it was
   taken, so a spell over New Year shows in both years. */
export function plannerMonths(entries, year) {
  const list = (entries || []).filter((e) => daysInclusive(e.start_date, e.end_date) > 0);
  return MONTHS.map((name, i) => {
    const days = new Date(Date.UTC(year, i + 1, 0)).getUTCDate();
    const at = (d) => `${year}-${String(i + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const first = at(1), last = at(days);
    return {
      name,
      days,
      weekday: new Date(Date.UTC(year, i, 1)).getUTCDay(),
      spells: list
        .filter((e) => e.start_date <= last && e.end_date >= first)
        .map((e) => ({ e, from: e.start_date < first ? 1 : +e.start_date.slice(8), to: e.end_date > last ? days : +e.end_date.slice(8) })),
    };
  });
}
/* What a member most wants to know: the leave they're on now ("now", with the
   last day), or else the next one coming ("next", with how many days off it
   is), or null. */
export function nowOrNext(entries, today = todayISO()) {
  const list = (entries || []).filter((e) => daysInclusive(e.start_date, e.end_date) > 0);
  const on = list.filter((e) => e.start_date <= today && e.end_date >= today).sort((a, b) => (a.end_date < b.end_date ? 1 : -1))[0];
  if (on) return { when: "now", e: on, inDays: 0 };
  const next = list.filter((e) => e.start_date > today).sort((a, b) => (a.start_date < b.start_date ? -1 : 1))[0];
  return next ? { when: "next", e: next, inDays: daysInclusive(today, next.start_date) - 1 } : null;
}
/* Leave that runs into `year` from the one before: on the planner, but
   counted in the year it started. */
export function carriedInto(entries, year) {
  return (entries || []).filter((e) => yearOf(e.start_date) < +year && yearOf(e.end_date) >= +year);
}
/* ----- one day at a time ----- */
export function addDays(iso, n) {
  const d = parseDate(iso);
  return d ? toISO(new Date(+d + n * 864e5)) : "";
}
/* Every date from one to another, both included. */
export function datesIn(start, end, most = Infinity) {
  return Array.from({ length: Math.min(daysInclusive(start, end), most) }, (_, i) => addDays(start, i));
}
/* 0 for Monday to 6 for Sunday, as a calendar's columns run here. */
export const weekColumn = (iso) => (parseDate(iso).getUTCDay() + 6) % 7;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const weekdayName = (iso) => WEEKDAYS[weekColumn(iso)];
/* "Wed 30 Dec" */
export const fmtDay = (iso) => `${weekdayName(iso)} ${fmtRange(iso, iso)}`;
/* The leave a date falls in; leave on record before leave still waiting. */
export function leaveOn(entries, iso) {
  const on = (entries || []).filter((e) => daysInclusive(e.start_date, e.end_date) > 0 && e.start_date <= iso && iso <= e.end_date);
  return on.find((e) => !e.waiting) || on[0] || null;
}
/* Who's on leave on a date: [{ m, e }], first back first. Active members only. */
export function awayOn(members, iso) {
  return (members || [])
    .filter((m) => m.active)
    .map((m) => ({ m, e: leaveOn(m.entries, iso) }))
    .filter((x) => x.e)
    .sort((a, b) => (a.e.end_date < b.e.end_date ? -1 : a.e.end_date > b.e.end_date ? 1 : a.m.full_name.localeCompare(b.m.full_name)));
}
/* What a date on a record holds, in words: { e, title, sub }. */
export function dayNote(entries, iso, today = todayISO()) {
  const e = leaveOn(entries, iso);
  const far = (d) => yearOf(d) !== +today.slice(0, 4);
  if (!e) {
    const n = nowOrNext(entries, iso);
    return {
      e: null,
      title: iso === today ? "No leave today" : `${fmtDay(iso)}: no leave`,
      sub: n?.when === "next"
        ? `Next leave ${iso === today ? (n.inDays === 1 ? "tomorrow" : `in ${n.inDays} days`) : `${fmtDays(n.inDays)} later`}, ${fmtRange(n.e.start_date, n.e.end_date, far(n.e.start_date))}`
        : `No leave on record after ${iso === today ? "today" : "this"}`,
    };
  }
  const kind = KINDS[e.kind]?.label || "Leave", when = fmtRange(e.start_date, e.end_date, far(e.start_date));
  const here = e.start_date <= today && today <= e.end_date;
  if (e.waiting) return { e, title: "Waiting for approval", sub: `${kind}, ${when}` };
  if (!here) return { e, title: e.end_date < today ? "Leave taken" : "Leave coming up", sub: `${kind}, ${when}` };
  const togo = daysInclusive(today, e.end_date) - 1;
  return { e, title: "On leave now", sub: `${kind}, until ${fmtDay(e.end_date)}${togo ? `. ${fmtDays(togo)} to go.` : ", the last day."}` };
}
/* Days of each kind month by month, across members. A spell counts in full
   in the month it starts, as in the monthly spreadsheet. */
export function monthTotals(members, year) {
  const out = MONTHS.map((name) => ({ name, total: 0, ...Object.fromEntries(KIND_KEYS.map((k) => [k, 0])) }));
  for (const m of members || [])
    for (const e of m.entries || []) {
      if (!KINDS[e.kind] || yearOf(e.start_date) !== +year) continue;
      const row = out[+String(e.start_date).slice(5, 7) - 1];
      row[e.kind] = roundHalf(row[e.kind] + (Number(e.days) || 0));
      row.total = roundHalf(row.total + (Number(e.days) || 0));
    }
  return out;
}
/* "Monday 21 December", today in Jamaica. */
export function fmtToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(now).replace(",", "");
}

/* When a record was last updated: "7 Dec 2026 at 2:15 pm", Jamaica time. */
export function fmtStamp(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const date = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hourCycle: "h12" })
    .format(d)
    .replace(/\s?([ap])\.?m\.?/i, " $1m")
    .toLowerCase();
  return `${date} at ${time}`;
}
/* "today", "yesterday", "3 days ago", "2 weeks ago", "8 weeks ago",
   "2 months ago", "2 years ago". Never goes backwards as days pass: weeks
   run to 8, so months start at 2 ("8 weeks ago" then "1 month ago" would
   read as more recent). */
export function fmtAgo(iso, now = new Date()) {
  const then = todayISO(new Date(iso)), today = todayISO(now);
  const days = daysInclusive(then, today) - 1;
  if (days < 0 || isNaN(days)) return "";
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  const months = Math.max(2, Math.floor(days / 30.44));
  if (months < 24) return `${months} months ago`;
  return `${Math.floor(days / 365.25)} years ago`;
}
/* Not touched in this many days: the record shows a "may be out of date" mark. */
export const STALE_DAYS = 45;
export function isStale(iso, now = new Date()) {
  const days = daysInclusive(todayISO(new Date(iso)), todayISO(now)) - 1;
  return days > STALE_DAYS;
}

export function initials(name) {
  const parts = String(name || "")
    .replace(/[^\p{L}\s'-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0][0], last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/* ----- ranks ----- */
/* The ranks in the Division, lowest first; Supt. is the highest
   here. Civilian staff's job titles come after them (`civil`). `abbr` is
   what a member's record holds and shows; `id` files each rank's or job's
   allowance and must never change. To add one, add a line in its place. */
export const RANKS = [
  { id: "ffr", abbr: "F/Fr.", name: "Firefighter" },
  { id: "lcpl", abbr: "L/Cpl.", name: "Lance Corporal" },
  { id: "cpl", abbr: "Cpl.", name: "Corporal" },
  { id: "sgt", abbr: "Sgt.", name: "Sergeant" },
  { id: "do", abbr: "D/O.", name: "District Officer" },
  { id: "asupt", abbr: "Asst. Supt.", name: "Assistant Superintendent" },
  { id: "supt", abbr: "Supt.", name: "Superintendent" },
  { id: "sec", abbr: "Secretary", name: "Secretary", civil: true },
  { id: "cook", abbr: "Cook", name: "Cook", civil: true },
  { id: "ptcook", abbr: "Part-time Cook", name: "Part-time Cook", civil: true },
  { id: "att", abbr: "Attendant", name: "Attendant", civil: true },
  { id: "ptatt", abbr: "Part-time Attendant", name: "Part-time Attendant", civil: true },
];
const squash = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
/* Typed or imported text → one of RANKS, or null. Takes the short form or
   the full name, whatever the case, spacing or dots: "F/Fr.", "FFR",
   "firefighter", "Lance Corporal", "Cpl", "Asst Supt". */
export function findRank(text) {
  const s = squash(text);
  if (!s) return null;
  return RANKS.find((r) => r.id === s || squash(r.abbr) === s || squash(r.name) === s) || null;
}
/* How a member's rank is shown: the short form of a listed rank, or the
   text as it was typed for anything else. */
export function rankLabel(text) {
  return findRank(text)?.abbr || String(text ?? "").trim();
}

/* ----- allowances by rank -----
   The officer keeps one allowance per rank ({ rankId: { sick_days,
   dept_days } }). Members' own allowances are still saved on
   their records, per year, so each one can differ (days carried forward). */
const COLS = KIND_KEYS.map((k) => KINDS[k].col);
const pickCols = (a) => Object.fromEntries(COLS.map((c) => [c, a?.[c] ?? null]));
export function sameAllowance(a, b) {
  return COLS.every((c) => (a?.[c] ?? null) === (b?.[c] ?? null));
}
export function hasAllowance(a) {
  return COLS.some((c) => a?.[c] != null);
}
/* Give members their rank's allowance for `year`, filling in only what
   they don't have yet, so days already entered (carried forward) are kept.
   Also says who couldn't get one: no rank on the list, or no allowance set
   for their rank. */
export function fillRows(members, table, year) {
  const out = { rows: [], noRank: [], noAllowance: [] };
  for (const m of members || []) {
    const r = findRank(m.rank);
    if (!r) out.noRank.push(m);
    else if (!hasAllowance(table?.[r.id])) out.noAllowance.push(m);
    else {
      const vals = Object.fromEntries(KIND_KEYS.map((k) => [k, table[r.id][KINDS[k].col] ?? null]));
      out.rows.push(...bulkRows([m], year, vals, false));
    }
  }
  return out;
}
/* When a rank's allowance changes from `before` to `after`: members of that
   rank who have exactly `before` for `fromYear` or later move to `after`.
   Anyone with their own figures (`kept`) is left alone, as are past years. */
export function followRows(members, rankId, before, after, fromYear) {
  const out = { rows: [], kept: [] };
  if (!hasAllowance(before) || !hasAllowance(after) || sameAllowance(before, after)) return out;
  for (const m of members || []) {
    if (findRank(m.rank)?.id !== rankId) continue;
    let own = false;
    for (const e of m.entitlements || []) {
      if (+e.year < +fromYear) continue;
      if (sameAllowance(e, before)) out.rows.push({ emp_no: m.emp_no, year: +e.year, ...pickCols(after) });
      else own = true;
    }
    if (own) out.kept.push(m);
  }
  return out;
}
/* A table of rank allowances from a backup or the database: only listed
   ranks, only whole or half days from 0 to 366. Null if anything's wrong. */
export function checkRankTable(t) {
  if (t == null || typeof t !== "object" || Array.isArray(t)) return null;
  const out = {};
  for (const [id, a] of Object.entries(t)) {
    if (!RANKS.some((r) => r.id === id) || a == null || typeof a !== "object") return null;
    if (!COLS.every((c) => a[c] == null || (typeof a[c] === "number" && a[c] >= 0 && a[c] <= 366 && roundHalf(a[c]) === a[c]))) return null;
    if (hasAllowance(a)) out[id] = pickCols(a);
  }
  return out;
}

/* A member's place on the nominal roll (1 is the top), or null for none.
   Whole numbers from 1 to 9999; anything else is null. */
export const ROLL_MAX = 9999;
export function rollOrNull(v) {
  if (v == null || String(v).trim() === "") return null;
  const n = Number(String(v).trim());
  return Number.isInteger(n) && n >= 1 && n <= ROLL_MAX ? n : null;
}
export function isValidRoll(v) {
  return v == null || String(v).trim() === "" || rollOrNull(v) != null;
}

/* The officer's list in a chosen order. `key` is "roll" (the nominal roll's
   order: members not on it go last), "name", "rank" (by the
   order of RANKS), "station", "updated", or a kind of leave (days left in
   `year`). `dir` is 1 or -1. Blanks (no rank on the list, no station, no
   allowance set) go last either way; ties go A–Z by name. */
export function sortMembers(list, key = "roll", dir = 1, year = currentYear()) {
  const byName = (a, b) => String(a.full_name).localeCompare(String(b.full_name));
  const val = (m) => {
    if (key === "roll") return rollOrNull(m.roll_order);
    if (key === "name") return String(m.full_name);
    if (KINDS[key]) return summarise(m, year)[key].left;
    if (key === "rank") {
      const r = findRank(m.rank);
      return r ? RANKS.indexOf(r) : null;
    }
    if (key === "station") return String(m.station || "").trim().toLowerCase() || null;
    if (key === "updated") return m.updated_at || null;
    return null;
  };
  return (list || [])
    .map((m) => ({ m, v: val(m) }))
    .sort((a, b) => {
      if (a.v == null || b.v == null) return a.v == null && b.v == null ? byName(a.m, b.m) : a.v == null ? 1 : -1;
      const c = typeof a.v === "string" ? a.v.localeCompare(b.v) : a.v - b.v;
      return c ? dir * c : byName(a.m, b.m);
    })
    .map((x) => x.m);
}

/* Members matching a search box: name, employment number, rank or station.
   Every word has to be found somewhere ("brown antonio"), and a number can be
   typed as the roll writes it ("ENO/5682", "JFB 14027"). */
export function matches(member, q) {
  const s = String(q || "").trim().toLowerCase();
  if (!s) return true;
  const emp = String(member.emp_no || "").toLowerCase();
  const squashed = s.replace(/[\s/-]+/g, "");
  if (/^(jfb|eno)\d*$/.test(squashed) && emp.startsWith(squashed)) return true;
  const hay = [member.full_name, emp, member.rank, findRank(member.rank)?.name, member.station].filter(Boolean).map((v) => String(v).toLowerCase());
  return hay.some((v) => v.includes(s)) || s.split(/\s+/).every((w) => hay.some((v) => v.includes(w)));
}

/* ----- importing and exporting ----- */
/* CSV text → rows of cells. Handles "quoted, cells", "" inside quotes and
   rows pasted from a spreadsheet (tab-separated). Blank rows are dropped. */
export function parseCsv(text) {
  const src = String(text ?? "").replace(/^\uFEFF/, "");
  const first = src.split(/\r?\n/, 1)[0];
  const sep = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? "\t" : ",";
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') (cell += '"'), i++;
      else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === sep) row.push(cell), (cell = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell), rows.push(row), (row = []), (cell = "");
    } else cell += c;
  }
  if (cell !== "" || row.length) row.push(cell), rows.push(row);
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const HEADINGS = {
  emp_no: ["empno", "employmentnumber", "employmentno", "employeenumber", "employeeno", "empnumber", "number", "jfbno", "jfbnumber"],
  full_name: ["fullname", "name"],
  rank: ["rank"],
  station: ["station"],
  roll_order: ["no", "rollno", "rollnumber", "roll", "order", "position", "place"],
};
/* New members from a CSV or pasted rows: employment number, full name, rank,
   station, and (with headings only) their place on the nominal roll under
   "No." or "Roll". A heading row is optional (columns are then found by name, in any
   order). Members already in `existing` (employment numbers) are skipped.
   Returns { add, skipped, problems }, problems as "Line 3: …". */
export function membersFromCsv(text, existing = []) {
  const rows = parseCsv(text);
  const out = { add: [], skipped: 0, problems: [] };
  if (!rows.length) return out;
  const head = rows[0].map((h) => h.toLowerCase().replace(/[^a-z]/g, ""));
  const hasHead = head.some((h) => Object.values(HEADINGS).some((alts) => alts.includes(h)));
  const col = hasHead
    ? Object.fromEntries(Object.entries(HEADINGS).map(([k, alts]) => [k, head.findIndex((h) => alts.includes(h))]))
    : { emp_no: 0, full_name: 1, rank: 2, station: 3 };
  if (col.emp_no < 0 || col.full_name < 0) {
    out.problems.push("Line 1: couldn't find the employment number and name columns.");
    return out;
  }
  const have = new Set(existing), seen = new Set();
  rows.slice(hasHead ? 1 : 0).forEach((r, i) => {
    const line = i + (hasHead ? 2 : 1);
    const get = (k) => (col[k] >= 0 ? String(r[col[k]] ?? "").trim().replace(/\s+/g, " ") : "");
    const emp_no = normaliseEmpNo(get("emp_no")), full_name = get("full_name"), station = get("station");
    const rank = rankLabel(get("rank"));
    const roll = get("roll_order");
    let bad = "";
    if (!isValidEmpNo(emp_no)) bad = `“${get("emp_no")}” isn't JFB and 5 digits, or ENO and 4.`;
    else if (!full_name) bad = "no name.";
    else if (rank && !findRank(rank)) bad = `rank “${rank}” isn't on the list: ${RANKS.map((r) => r.abbr).join(", ")}`;
    else if (full_name.length > 120 || rank.length > 60 || station.length > 60) bad = "a name, rank or station is too long.";
    else if (seen.has(emp_no)) bad = `${emp_no} is in the list twice.`;
    else if (!isValidRoll(roll)) bad = `place on the roll “${roll}” isn't a whole number from 1 to ${ROLL_MAX}.`;
    if (bad) return out.problems.push(`Line ${line}: ${bad}`);
    seen.add(emp_no);
    if (have.has(emp_no)) return out.skipped++;
    out.add.push({ emp_no, full_name, rank, station, active: true, roll_order: rollOrNull(roll) });
  });
  return out;
}

/* A backup made by "Download" → the members in it that aren't in
   `existing`, with their allowances, leave and remarks, checked. Vacation leave in
   a backup from before v2.0 is left out; `dropped` counts it. `members` (as
   listed now) catches someone whose number changed after the backup: their
   leave is already here under the new one, so they're not added again. */
export function membersFromBackup(text, existing = [], members = []) {
  const out = { add: [], skipped: 0, dropped: 0, problems: [], rankAllowances: null };
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    out.problems.push("This isn't a Leave Tracker backup.");
    return out;
  }
  const list = Array.isArray(data?.members) ? data.members : null;
  if (!list) {
    out.problems.push("This isn't a Leave Tracker backup.");
    return out;
  }
  if (data.rank_allowances != null) {
    out.rankAllowances = checkRankTable(data.rank_allowances);
    if (!out.rankAllowances) out.problems.push("The rank allowances in this backup aren't right, so they won't be restored.");
  }
  const have = new Set(existing), seen = new Set();
  const owner = new Map((members || []).flatMap((m) => (m.entries || []).map((e) => [String(e.id), m.emp_no])));
  const day = (v) => v == null || (typeof v === "number" && v >= 0 && v <= 366 && roundHalf(v) === v);
  list.forEach((m, i) => {
    const who = `Member ${i + 1}${m?.emp_no ? ` (${m.emp_no})` : ""}`;
    const emp_no = normaliseEmpNo(m?.emp_no);
    if (!isValidEmpNo(emp_no) || !String(m?.full_name || "").trim()) return out.problems.push(`${who}: no valid number or name.`);
    if (seen.has(emp_no)) return out.problems.push(`${who}: in the backup twice.`);
    seen.add(emp_no);
    const entitlements = Array.isArray(m.entitlements) ? m.entitlements : [];
    const allEntries = Array.isArray(m.entries) ? m.entries : [];
    const entries = allEntries.filter((e) => e?.kind !== "vacation");
    if (entitlements.some((e) => !(+e?.year >= 2000 && +e.year <= 2100) || !KIND_KEYS.every((k) => day(e[KINDS[k].col]))))
      return out.problems.push(`${who}: an allowance isn't right.`);
    // Leave already saved stays restorable even if today's form would refuse it.
    const badEntry = entries.findIndex((e) => checkEntry({ ...e, days: Number(e?.days) }, { span: false }));
    if (badEntry >= 0) return out.problems.push(`${who}: leave from ${entries[badEntry]?.start_date || "?"} isn't right.`);
    const ids = new Set(entries.filter((e) => e.id != null && e.id !== "").map((e) => String(e.id)));
    const remarks = (Array.isArray(m.remarks) ? m.remarks : []).map((r) => remarkFromBackup(r, ids));
    if (remarks.some((r) => !r)) return out.problems.push(`${who}: a remark isn't right, or is on leave that isn't in the backup.`);
    if (have.has(emp_no)) return out.skipped++;
    const now = [...ids].map((id) => owner.get(id)).find(Boolean);
    if (now) return out.problems.push(`${who}: already here as ${now} (their number changed), so left alone.`);
    out.dropped += allEntries.length - entries.length;
    out.add.push({
      emp_no,
      full_name: String(m.full_name).trim(),
      rank: rankLabel(m.rank),
      station: String(m.station || "").trim(),
      active: m.active !== false,
      roll_order: rollOrNull(m.roll_order),
      entitlements,
      entries,
      remarks,
    });
  });
  return out;
}

/* A text cell starting with = + - @ would run as a formula in Excel or
   Sheets, so it gets a leading ' (shown as text). Numbers are left alone. */
const csvCell = (v) => {
  let t = String(v ?? "");
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
/* Every leave entry, one row each, for a spreadsheet. With `month`
   ("2026-12"), only leave that starts in that month: a spell that runs on
   into the next month counts in full in the month it starts, as with years. */
export function leaveCsv(members, month = "") {
  const rows = [["emp_no", "full_name", "rank", "station", "active", "kind", "start_date", "end_date", "days", "medical_certificate", "note"]];
  for (const m of [...(members || [])].sort((a, b) => a.full_name.localeCompare(b.full_name)))
    for (const e of [...(m.entries || [])].sort((a, b) => (a.start_date < b.start_date ? -1 : 1)))
      if (!month || String(e.start_date).slice(0, 7) === month) rows.push([m.emp_no, m.full_name, m.rank, m.station, m.active ? "yes" : "no", e.kind, e.start_date, e.end_date, e.days, e.certified ? "yes" : "", e.note]);
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/* Check a leave entry before it's saved; returns an error message or "". */
/* `span: false` skips the checks on what's typed now (the days fit inside the
   dates, the year makes sense), for leave already saved (restoring a backup). */
export function checkEntry(e, { span = true } = {}) {
  if (!KINDS[e.kind]) return "Choose sick or departmental leave.";
  if (!parseDate(e.start_date)) return "Enter the first day of leave.";
  if (!parseDate(e.end_date)) return "Enter the last day of leave.";
  if (e.end_date < e.start_date) return "The last day can't be before the first.";
  // A year typed as "26" on a computer is the year 26: saved, then never seen again.
  if (span && (yearOf(e.start_date) < 2000 || yearOf(e.end_date) > 2100)) return "Check the year: it should have all four digits, e.g. 2026.";
  const d = Number(e.days);
  if (!(d > 0)) return "Days must be more than 0.";
  if (d > 366) return "That's more than a year of leave. Check the days.";
  if (roundHalf(d) !== d) return "Use whole or half days (e.g. 2 or 2.5).";
  if (span && d > daysInclusive(e.start_date, e.end_date)) {
    const n = daysInclusive(e.start_date, e.end_date);
    return `Those dates cover ${n} ${n === 1 ? "day" : "days"}, so no more than ${n} can be counted. Check the days or the dates.`;
  }
  return "";
}

/* The first of `entries` (other than `exceptId`) whose dates overlap `e`'s,
   of either kind, or null. Two spells on the same days are usually a slip. */
export function overlapping(entries, e, exceptId) {
  return (entries || []).find((x) => x.id !== exceptId && KINDS[x.kind] && x.start_date <= e.end_date && e.start_date <= x.end_date) || null;
}

/* How many spells of leave start in `month` ("2026-12"), across members. */
export function countInMonth(members, month) {
  let n = 0;
  for (const m of members || []) for (const e of m.entries || []) if (String(e.start_date).slice(0, 7) === month) n++;
  return n;
}
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/* ----- the change log -----
   What each change says, in plain words. The API writes these when the
   officer changes something (and the demo does the same), so the log reads
   the same everywhere. "" means nothing actually changed: nothing is logged. */

/* "S 10 · D 20", with – for a kind not set. */
export function allowanceText(a) {
  return KIND_KEYS.map((k) => `${KINDS[k].letter} ${a?.[KINDS[k].col] == null ? "–" : fmtNum(a[KINDS[k].col])}`).join(" · ");
}
/* "Sick leave, 5–7 Mar 2026 (3 days, medical cert.)" */
export function leaveText(e) {
  const label = KINDS[e.kind]?.label || "Leave";
  const cert = e.kind === "sick" && e.certified ? ", medical cert." : "";
  return `${label}, ${fmtRange(e.start_date, e.end_date, true)} (${fmtDays(e.days)}${cert})`;
}
const lower1 = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const quoted = (s, max = 60) => {
  const t = String(s || "").trim().replace(/\s+/g, " ");
  return `“${t.length > max ? t.slice(0, max - 3) + "…" : t}”`;
};
const orDash = (s) => String(s ?? "").trim() || "–";
export const logText = {
  memberAdded(m, how = "") {
    const extra = [rankLabel(m.rank), String(m.station || "").trim()].filter(Boolean).map((x) => `, ${x}`).join("");
    return `Added ${m.full_name} (${m.emp_no})${extra}${how}`;
  },
  memberImported(m, allowances = 0, leave = 0, remarks = 0) {
    const what = [allowances && `${allowances} ${allowances === 1 ? "allowance" : "allowances"}`,
      leave && `${leave} leave ${leave === 1 ? "entry" : "entries"}`,
      remarks && `${remarks} ${remarks === 1 ? "remark" : "remarks"}`].filter(Boolean);
    const list = what.length > 1 ? `${what.slice(0, -1).join(", ")} and ${what[what.length - 1]}` : what[0];
    return this.memberAdded(m, ` by import${list ? `, with ${list}` : ""}`);
  },
  memberChanged(before, after) {
    const parts = [];
    if (before.emp_no !== after.emp_no) parts.push(`number ${before.emp_no} → ${after.emp_no}`);
    if (before.full_name !== after.full_name) parts.push(`name ${before.full_name} → ${after.full_name}`);
    if (rankLabel(before.rank) !== rankLabel(after.rank)) parts.push(`rank ${orDash(rankLabel(before.rank))} → ${orDash(rankLabel(after.rank))}`);
    if (orDash(before.station) !== orDash(after.station)) parts.push(`station ${orDash(before.station)} → ${orDash(after.station)}`);
    if (after.roll_order !== undefined && orDash(before.roll_order) !== orDash(after.roll_order))
      parts.push(`place on the roll ${orDash(before.roll_order)} → ${orDash(after.roll_order)}`);
    if (!!before.active !== !!after.active) parts.push(after.active ? "made active" : "made inactive");
    return parts.length ? `Changed details: ${parts.join("; ")}` : "";
  },
  memberDeleted(m, entries) {
    return `Deleted ${m.full_name} (${m.emp_no}) and all their leave (${entries} ${entries === 1 ? "entry" : "entries"})`;
  },
  allowance(year, before, after, why = "") {
    if (sameAllowance(before, after)) return "";
    return hasAllowance(before)
      ? `Allowance for ${year}: ${allowanceText(before)} → ${allowanceText(after)}${why}`
      : `Allowance for ${year} set: ${allowanceText(after)}${why}`;
  },
  leaveAdded(e) {
    return `Added ${lower1(leaveText(e))}${e.note ? `, note ${quoted(e.note)}` : ""}`;
  },
  leaveChanged(before, after) {
    const a = leaveText(before), b = leaveText(after);
    const noteChanged = String(before.note || "").trim() !== String(after.note || "").trim();
    if (a === b && !noteChanged) return "";
    const note = !noteChanged ? "" : after.note ? `, note ${quoted(after.note)}` : ", note removed";
    return a === b ? `Changed the note on ${lower1(a)}${note.replace(/^, note/, ":")}` : `Changed ${lower1(a)} → ${lower1(b)}${note}`;
  },
  leaveDeleted(e) {
    return `Deleted ${lower1(leaveText(e))}`;
  },
  rankTable(before, after) {
    const parts = RANKS.filter((r) => !sameAllowance(before?.[r.id], after?.[r.id])).map(
      (r) => `${r.abbr} ${allowanceText(before?.[r.id])} → ${allowanceText(after?.[r.id])}`,
    );
    return parts.length ? `Rank allowances: ${parts.join("; ")}` : "";
  },
  /* Leave granted by an Assistant Superintendent or the Superintendent, and
     what became of it. */
  grantSent(e) {
    return `Granted ${lower1(leaveText(e))}, for the leave officer to approve`;
  },
  grantWithdrawn(e) {
    return `Withdrew the grant of ${lower1(leaveText(e))}`;
  },
  grantApproved(e, by) {
    return `Approved ${lower1(leaveText(e))}, granted by ${by}`;
  },
  grantRejected(e, by, reason) {
    return `Didn't approve ${lower1(leaveText(e))}, granted by ${by}: ${quoted(reason)}`;
  },
  /* Staff remarks. `on` is the leave (or grant) remarked on, or null for
     the member's page; `grant` when it's a grant not (yet) on the record. */
  remarkAdded(on, body, grant = false) {
    return `Remark${remarkWhere(on, grant)}: ${quoted(body, REMARK_LOG)}`;
  },
  remarkDeleted(on, body, grant = false) {
    return `Deleted a remark${remarkWhere(on, grant)}: ${quoted(body, REMARK_LOG)}`;
  },
  remarkRestored(on, body, by) {
    return `Restored from a backup, a remark by ${by}${remarkWhere(on, false)}: ${quoted(body, REMARK_LOG)}`;
  },
};
const REMARK_LOG = 200;
const remarkWhere = (on, grant) => (!on ? "" : grant ? ` on the grant of ${lower1(leaveText(on))}` : ` on ${lower1(leaveText(on))}`);

/* ----- who signs in -----
   The leave officer keeps the records. Assistant Superintendents and the
   Superintendent (v4.1) grant departmental leave, which waits for the leave
   officer to approve it before it goes on a member's record. The
   Superintendent sees everything too. Ids are what the database's officers.role holds. */
export const ROLES = {
  officer: { label: "Leave officer" },
  asupt: { label: "Assistant Superintendent" },
  supt: { label: "Superintendent" },
};
export const ROLE_KEYS = Object.keys(ROLES);
/* Only departmental leave is granted this way. */
export const GRANT_KIND = "departmental";
/* Who may grant it. Approving is the leave officer's alone. */
export const canGrant = (role) => role === "asupt" || role === "supt";
export const GRANT_STATUS = {
  pending: { label: "Waiting", cls: "is-pending" },
  approved: { label: "Approved", cls: "is-approved" },
  rejected: { label: "Not approved", cls: "is-rejected" },
  withdrawn: { label: "Withdrawn", cls: "is-withdrawn" },
};
/* A new password: long enough to resist guessing, and within what bcrypt
   reads (it ignores anything past 72 bytes). Returns an error or "". */
export const PASSWORD_MIN = 10;
export function checkPassword(next, email = "") {
  const p = String(next ?? "");
  if (p.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (new TextEncoder().encode(p).length > 72) return "Use 72 characters or fewer.";
  if (email && p.trim().toLowerCase() === String(email).trim().toLowerCase()) return "Don't use your email as your password.";
  return "";
}

/* Departmental leave for one member in `year`, for granting: allowed,
   taken, waiting (granted, not yet approved) and left after both. `pending`
   is the member's grants still waiting. `left` is null with no allowance. */
export function grantBalance(member, pending, year) {
  const s = summarise(member, year)[GRANT_KIND];
  const waiting = roundHalf((pending || []).filter((p) => yearOf(p.start_date) === +year).reduce((n, p) => n + (Number(p.days) || 0), 0));
  const left = s.allowed == null ? null : roundHalf(s.allowed - s.taken - waiting);
  return { allowed: s.allowed, taken: s.taken, waiting, left, over: left != null && left < 0 };
}

/* ----- the Superintendent's overview -----
   One row per member: days and spells of each kind of leave in `year`, and
   the total. Sorted and grouped below. */
export function leaveStats(members, year) {
  return (members || []).map((m) => {
    const s = summarise(m, year);
    const row = { m, total: 0, spells: 0 };
    for (const k of KIND_KEYS) {
      const b = s[k];
      row[k] = { taken: b.taken, spells: b.count, allowed: b.allowed, left: b.left, over: b.over };
      row.total += b.taken;
      row.spells += b.count;
    }
    row.total = roundHalf(row.total);
    return row;
  });
}
/* What the overview can be sorted by. `dir` is the order it starts in:
   most first for days, A–Z for words. */
export const STAT_SORTS = [
  { key: "total", label: "Total days", dir: -1 },
  ...KIND_KEYS.flatMap((k) => [
    { key: k, label: `${KINDS[k].short} days`, dir: -1 },
    { key: `${k}-spells`, label: `${KINDS[k].short} spells`, dir: -1 },
    { key: `${k}-left`, label: `${KINDS[k].short} days left`, dir: 1 },
  ]),
  { key: "name", label: "Name", dir: 1 },
  { key: "rank", label: "Rank", dir: 1 },
  { key: "station", label: "Station", dir: 1 },
  { key: "roll", label: "Nominal roll", dir: 1 },
];
/* Rows from leaveStats in a chosen order; blanks last either way, ties A–Z
   by name. Ranks go in the order of RANKS, as in the officer's list. */
export function sortStats(rows, key = "total", dir = -1) {
  const byName = (a, b) => String(a.m.full_name).localeCompare(String(b.m.full_name));
  const [kind, part] = String(key).split("-");
  const val = (r) => {
    if (key === "total") return r.total;
    if (KINDS[kind]) return part === "spells" ? r[kind].spells : part === "left" ? r[kind].left : r[kind].taken;
    if (key === "name") return String(r.m.full_name);
    if (key === "roll") return rollOrNull(r.m.roll_order);
    if (key === "rank") {
      const x = findRank(r.m.rank);
      return x ? RANKS.indexOf(x) : null;
    }
    if (key === "station") return String(r.m.station || "").trim().toLowerCase() || null;
    return null;
  };
  return (rows || [])
    .map((r) => ({ r, v: val(r) }))
    .sort((a, b) => {
      if (a.v == null || b.v == null) return a.v == null && b.v == null ? byName(a.r, b.r) : a.v == null ? 1 : -1;
      const c = typeof a.v === "string" ? a.v.localeCompare(b.v) : a.v - b.v;
      return c ? dir * c : byName(a.r, b.r);
    })
    .map((x) => x.r);
}
/* Totals by station or by rank, most days first. `perMember` is an average,
   so it's to a tenth of a day, not the nearest half. */
export function groupStats(rows, by = "station") {
  const groups = new Map();
  for (const r of rows || []) {
    const rank = findRank(r.m.rank);
    const label = by === "rank" ? rank?.abbr || rankLabel(r.m.rank) || "No rank" : String(r.m.station || "").trim() || "No station";
    const g = groups.get(label) || { label, order: by === "rank" ? (rank ? RANKS.indexOf(rank) : 99) : 0, members: 0, total: 0, spells: 0, ...Object.fromEntries(KIND_KEYS.map((k) => [k, 0])) };
    g.members++;
    g.total += r.total;
    g.spells += r.spells;
    for (const k of KIND_KEYS) g[k] += r[k].taken;
    groups.set(label, g);
  }
  return [...groups.values()]
    .map((g) => ({ ...g, total: roundHalf(g.total), perMember: Math.round((g.total / g.members) * 10) / 10 }))
    .sort((a, b) => b.total - a.total || a.order - b.order || a.label.localeCompare(b.label));
}
/* The overview as a spreadsheet, in the order shown. */
export function statsCsv(rows, year) {
  const head = ["roll_no", "emp_no", "full_name", "rank", "station"];
  for (const k of KIND_KEYS) head.push(`${k}_days_${year}`, `${k}_spells`, `${k}_allowed`, `${k}_left`);
  head.push(`total_days_${year}`);
  const out = [head];
  for (const r of rows || []) {
    const line = [r.m.roll_order ?? "", r.m.emp_no, r.m.full_name, rankLabel(r.m.rank), r.m.station || ""];
    for (const k of KIND_KEYS) line.push(r[k].taken, r[k].spells, r[k].allowed ?? "", r[k].left ?? "");
    line.push(r.total);
    out.push(line);
  }
  return out.map((l) => l.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/* ----- remarks -----
   Staff comments, never shown to the member: on a member's page, on one
   spell of leave, or on a grant (they stay with it when it's approved).
   The leave officer and the Superintendent remark anywhere; an Assistant
   Superintendent only on grants (the API checks they're their own); they
   read those on a member's page and on departmental leave too, never those
   on sick leave. Only whoever wrote a remark can delete it. */
export const REMARK_MAX = 1000;
export const REMARK_PLACES = { officer: ["member", "entry", "grant"], supt: ["member", "entry", "grant"], asupt: ["grant"] };
export const canRemark = (role, place) => !!REMARK_PLACES[role]?.includes(place);
/* Tidy what was typed: line breaks kept (at most one blank line), spaces
   within a line squeezed. */
export function cleanRemark(s) {
  return String(s ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[ \t\u00a0]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
/* An error for a remark as typed, or "". */
export function checkRemark(s) {
  const t = cleanRemark(s);
  if (!t) return "Write the remark first.";
  if (t.length > REMARK_MAX) return `Keep it to ${REMARK_MAX} characters (this is ${t.length}).`;
  return "";
}
/* ----- remarks in a backup -----
   The backup keeps the remarks on each member's page and on their leave.
   Those only on a grant still waiting or turned down stay out, as the
   grants do (an approved grant's remarks are on its leave). */
const backupRemark = (r) => ({ entry_id: r.entry_id || null, body: r.body, author_email: r.author_email,
  author_name: r.author_name || null, author_role: r.author_role, created_at: r.created_at });
/* `members` (as listed) with each one's `remarks` added from `remarks`
   (everyone's); `left` counts any on leave that isn't in `members` (added
   since the list was loaded). */
export function withRemarks(members, remarks) {
  const byEmp = new Map((members || []).map((m) => [m.emp_no, { ids: new Set((m.entries || []).map((e) => String(e.id))), list: [] }]));
  let left = 0;
  for (const r of [...(remarks || [])].sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id - b.id))) {
    if (!r.entry_id && r.request_id != null) continue;
    const m = byEmp.get(r.emp_no);
    if (!m || (r.entry_id && !m.ids.has(String(r.entry_id)))) left++;
    else m.list.push(backupRemark(r));
  }
  return { members: (members || []).map((m) => ({ ...m, remarks: byEmp.get(m.emp_no).list })), left };
}
/* One remark from a backup, checked and tidied, or null. `entryIds`: the
   ids of the member's leave in the same backup. The app and the API both
   check with this. */
export function remarkFromBackup(r, entryIds) {
  if (!r || typeof r !== "object" || typeof r.body !== "string" || checkRemark(r.body)) return null;
  const entry_id = r.entry_id == null || r.entry_id === "" ? null : String(r.entry_id);
  if (entry_id && !entryIds.has(entry_id)) return null;
  const author_email = String(r.author_email ?? "").trim().toLowerCase();
  const author_name = String(r.author_name ?? "").trim();
  const at = typeof r.created_at === "string" ? Date.parse(r.created_at) : NaN;
  if (!author_email || author_email.length > 254 || author_name.length > 254 || !ROLES[r.author_role] || !Number.isFinite(at)) return null;
  return { entry_id, body: cleanRemark(r.body), author_email, author_name: author_name && author_name !== author_email ? author_name : null,
    author_role: r.author_role, created_at: new Date(at).toISOString() };
}

/* A member's remarks sorted into where they belong, oldest first in each:
   { member: [...], entry: { [entry_id]: [...] }, grant: { [request_id]: [...] } }.
   A remark on a grant that's been approved belongs with its leave. */
export function groupRemarks(list) {
  const out = { member: [], entry: {}, grant: {} };
  const sorted = [...(list || [])].sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id - b.id));
  for (const r of sorted) {
    if (r.entry_id) (out.entry[r.entry_id] ||= []).push(r);
    else if (r.request_id != null) (out.grant[r.request_id] ||= []).push(r);
    else out.member.push(r);
  }
  return out;
}
