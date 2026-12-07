/* logic.js — the pure parts: dates, day counts, balances and wording.
   No DOM and no network, so `node logic.test.js` can check all of it. */

/* The kinds of leave, in the order they're shown. `col` is the allowance
   column in leave_entitlements; `cls` tints tiles, pills and rows. */
export const KINDS = {
  sick: { label: "Sick leave", short: "Sick", tab: "Sick", letter: "S", col: "sick_days", cls: "" },
  departmental: { label: "Departmental leave", short: "Departmental", tab: "Dept.", letter: "D", col: "dept_days", cls: "is-dept" },
  vacation: { label: "Vacation leave", short: "Vacation", tab: "Vacation", letter: "V", col: "vac_days", cls: "is-vac" },
};
export const KIND_KEYS = Object.keys(KINDS);

// Records are kept and shown in Jamaica time (UTC−5 all year, no DST).
export const TZ = "America/Jamaica";

/* Employment numbers are JFB, the two-digit year the member joined, then
   their number: JFB14027 joined in 2014. The database checks the same
   pattern (supabase/schema.sql). */
export const EMP_PREFIX = "JFB";
export const EMP_RE = /^JFB[0-9]{3,6}$/;

/* As typed → as stored: no spaces or dashes, upper case, and JFB added
   when only the digits were typed ("14027" → "JFB14027"). */
export function normaliseEmpNo(s) {
  const t = String(s ?? "")
    .replace(/[\s-]+/g, "")
    .toUpperCase();
  return /^[0-9]+$/.test(t) ? EMP_PREFIX + t : t;
}
export function isValidEmpNo(s) {
  return EMP_RE.test(normaliseEmpNo(s));
}
/* The part after JFB, for a box that shows JFB in front of it. */
export function empDigits(s) {
  const n = normaliseEmpNo(s);
  return n.startsWith(EMP_PREFIX) ? n.slice(EMP_PREFIX.length) : n;
}
/* The year a member joined, from their number: JFB14027 → 2014, JFB98012 →
   1998. A two-digit year after this one belongs to the last century. */
export function joinYear(empNo, now = new Date()) {
  const n = normaliseEmpNo(empNo);
  if (!EMP_RE.test(n)) return null;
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
   `kinds` lists the three in display order. */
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

/* When a record was last updated: "7 Dec 2026 at 2:15 pm", Jamaica time. */
export function fmtStamp(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const date = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true })
    .format(d)
    .replace(/\s?([ap])\.?m\.?/i, " $1m")
    .toLowerCase();
  return `${date} at ${time}`;
}
/* "today", "yesterday", "3 days ago", "2 weeks ago", "4 months ago". */
export function fmtAgo(iso, now = new Date()) {
  const then = todayISO(new Date(iso)), today = todayISO(now);
  const days = daysInclusive(then, today) - 1;
  if (days < 0 || isNaN(days)) return "";
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  const months = Math.floor(days / 30.44);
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

/* Members matching a search box: name, employment number, rank or station. */
export function matches(member, q) {
  const s = String(q || "").trim().toLowerCase();
  if (!s) return true;
  return [member.full_name, member.emp_no, member.rank, member.station]
    .filter(Boolean)
    .some((v) => String(v).toLowerCase().includes(s));
}

/* Check a leave entry before it's saved; returns an error message or "". */
export function checkEntry(e) {
  if (!KINDS[e.kind]) return "Choose sick, departmental or vacation leave.";
  if (!parseDate(e.start_date)) return "Enter the first day of leave.";
  if (!parseDate(e.end_date)) return "Enter the last day of leave.";
  if (e.end_date < e.start_date) return "The last day can't be before the first.";
  const d = Number(e.days);
  if (!(d > 0)) return "Days must be more than 0.";
  if (d > 366) return "That's more than a year of leave. Check the days.";
  if (roundHalf(d) !== d) return "Use whole or half days (e.g. 2 or 2.5).";
  return "";
}
