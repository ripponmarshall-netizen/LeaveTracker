/* neon/api.mjs — the Leave Tracker API, a Neon Function next to the database.

   The site (GitHub Pages) talks only to this. Members look up their own
   record by number; everything else needs the leave officer's sign-in token.
   The officer signs in here: the password is checked by Postgres against a
   bcrypt hash (pgcrypto), then this returns a token signed with a key that
   lives in the database. The browser sends it as `Authorization: Bearer`,
   so there are no cookies and it works in Safari on an iPhone.

   Neon injects DATABASE_URL. The tables are in neon/schema.sql. */
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import pg from "pg";
import { attachDatabasePool } from "@neon/functions";
import { normaliseEmpNo, isValidEmpNo, checkEntry, checkRankTable, KINDS, KIND_KEYS, roundHalf, logText, rollOrNull, isValidRoll, ROLL_MAX } from "../logic.js";

// Dates stay as "2026-03-05", not JS Dates; numeric columns come back as numbers.
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1700, (v) => (v == null ? null : Number(v)));

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
attachDatabasePool(pool);

const TOKEN_HOURS = 12;
const MAX_FAILURES = 5; // per email, per 15 minutes

/* The allowance columns and kinds of leave come from logic.js, so the SQL
   can't drift from the app. They're fixed names, never user input.
   A database made before v2.0 also has vac_days columns and vacation
   entries: they're never read, so they never reach anyone. */
const COLS = KIND_KEYS.map((k) => KINDS[k].col);
const COL_LIST = COLS.join(", ");
const KIND_LIST = KIND_KEYS.map((k) => `'${k}'`).join(", ");
const params = (from) => COLS.map((_, i) => `$${from + i}`).join(", ");
const vals = (a) => COLS.map((c) => a[c]);

/* ------------------------------------------------------------ helpers */
class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const bad = (msg) => new Problem(400, msg);

async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const out = await fn(c);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
const touch = (c, emp) => c.query("update members set updated_at = now() where emp_no = $1", [emp]);

/* ------------------------------------------------------- the change log */
/* The table and the members' fixed ids came in v2.4, and each member's
   place on the nominal roll in v2.6. A database set up before then gets
   them here, once per start, so there's nothing to run by
   hand (neon/schema.sql has the same). Checked first, so the ALTER only
   ever runs on a database that needs it. */
const LOG_SCHEMA = `
  alter table members add column if not exists uid uuid not null default gen_random_uuid();
  create unique index if not exists members_uid on members (uid);
  create table if not exists change_log (
    id bigint generated always as identity primary key, at timestamptz not null default now(),
    officer text not null, member_uid uuid, emp_no text, member_name text,
    action text not null, summary text not null);
  create index if not exists change_log_member on change_log (member_uid, id);
  alter table members add column if not exists roll_order int check (roll_order between 1 and ${ROLL_MAX});`;
let schemaP = null;
const ensureLog = () => (schemaP ??= (async () => {
  const { rows: [r] } = await pool.query(`select to_regclass('change_log') is not null as log,
    exists (select 1 from information_schema.columns
            where table_schema = current_schema() and table_name = 'members' and column_name = 'uid') as uid,
    exists (select 1 from information_schema.columns
            where table_schema = current_schema() and table_name = 'members' and column_name = 'roll_order') as roll`);
  if (!r.log || !r.uid || !r.roll) await pool.query(LOG_SCHEMA);
})().catch((e) => {
  schemaP = null;
  console.error(e);
  throw new Problem(500, "The change log couldn't be set up. Run neon/schema.sql in the Neon SQL Editor, then try again.");
}));

/* One line in the log, in the same transaction as the change it describes.
   `m` is the member as it is after the change ({ uid, emp_no, full_name }). */
async function logChange(t, officer, m, action, summary) {
  if (!summary) return; // nothing actually changed
  await t.query(
    "insert into change_log (officer, member_uid, emp_no, member_name, action, summary) values ($1, $2, $3, $4, $5, $6)",
    [officer, m?.uid ?? null, m?.emp_no ?? null, m?.full_name ?? null, action, summary],
  );
}
/* The member to change, locked for the rest of the transaction. */
async function lockMember(t, emp) {
  const { rows: [m] } = await t.query("select uid, emp_no, full_name, rank, station, active, roll_order from members where emp_no = $1 for update", [emp]);
  if (!m) throw new Problem(404, "That member no longer exists. Reload the list.");
  return m;
}

const text = (v, max, what) => {
  const s = String(v ?? "").trim().replace(/\s+/g, " ");
  if (s.length > max) throw bad(`${what} is too long.`);
  return s;
};
/* `roll_order` is undefined when the request doesn't mention it (an older
   copy of the app): a change then keeps their place on the roll. */
function details(f) {
  const full_name = text(f?.full_name, 120, "The name");
  if (!full_name) throw bad("Enter their name.");
  const hasRoll = f != null && Object.prototype.hasOwnProperty.call(f, "roll_order");
  if (hasRoll && !isValidRoll(f.roll_order)) throw bad(`The place on the roll is a whole number from 1 to ${ROLL_MAX}, or blank.`);
  return {
    full_name,
    rank: text(f?.rank, 60, "The rank") || null,
    station: text(f?.station, 60, "The station") || null,
    active: f?.active !== false,
    roll_order: hasRoll ? rollOrNull(f.roll_order) : undefined,
  };
}
const dayOrNull = (v) => {
  if (v == null || v === "") return null;
  const n = Number(v);
  if (!(n >= 0 && n <= 366) || roundHalf(n) !== n) throw bad("Allowances are whole or half days from 0 to 366.");
  return n;
};
const allowance = (a) => Object.fromEntries(COLS.map((c) => [c, dayOrNull(a?.[c])]));
const year = (y) => {
  const n = Number(y);
  if (!Number.isInteger(n) || n < 2000 || n > 2100) throw bad("That year isn't right.");
  return n;
};
const empNo = (s) => {
  const n = normaliseEmpNo(s);
  if (!isValidEmpNo(n)) throw bad("Employment numbers are JFB and 5 digits, or ENO and 4 for civilian staff.");
  return n;
};
const idOf = (id) => (/^[A-Za-z0-9_-]{1,40}$/.test(String(id || "")) ? String(id) : randomUUID().replace(/-/g, "").slice(0, 20));
/* `span: false` (import and restore) accepts leave already saved whose days
   don't fit its dates; anything typed now must fit. */
function entry(e, { span = true } = {}) {
  const row = {
    kind: e?.kind,
    start_date: e?.start_date,
    end_date: e?.end_date,
    days: Number(e?.days),
    certified: e?.kind === "sick" && !!e?.certified,
    note: text(e?.note, 500, "The note") || null,
  };
  const why = checkEntry(row, { span });
  if (why) throw bad(why);
  return row;
}

async function putAllowance(c, emp, y, a) {
  const { rows: [before] } = await c.query(`select ${COL_LIST} from entitlements where emp_no = $1 and year = $2`, [emp, y]);
  await c.query(
    `insert into entitlements (emp_no, year, ${COL_LIST}) values ($1, $2, ${params(3)})
     on conflict (emp_no, year) do update set ${COLS.map((col) => `${col} = excluded.${col}`).join(", ")}`,
    [emp, y, ...vals(a)],
  );
  return before || null;
}
async function putEntry(c, emp, id, e) {
  const { rows: [before] } = await c.query(
    "select kind, start_date, end_date, days, certified, note from entries where id = $1 and emp_no = $2", [id, emp]);
  const r = await c.query(
    `insert into entries (id, emp_no, kind, start_date, end_date, days, certified, note) values ($1, $2, $3, $4, $5, $6, $7, $8)
     on conflict (id) do update set kind = excluded.kind, start_date = excluded.start_date, end_date = excluded.end_date,
       days = excluded.days, certified = excluded.certified, note = excluded.note
     where entries.emp_no = excluded.emp_no`,
    [id, emp, e.kind, e.start_date, e.end_date, e.days, e.certified, e.note],
  );
  if (!r.rowCount) throw new Problem(409, "That leave entry belongs to someone else.");
  return before || null;
}

/* Members as the app shapes them: allowances and leave as lists. */
const MEMBER_SQL = `
  select m.emp_no, m.full_name, m.rank, m.station, m.active, m.roll_order, m.created_at, m.updated_at,
    coalesce((select json_agg(json_build_object('year', e.year, ${COLS.map((col) => `'${col}', e.${col}`).join(", ")}) order by e.year desc)
              from entitlements e where e.emp_no = m.emp_no), '[]') as entitlements,
    coalesce((select json_agg(json_build_object('id', x.id, 'kind', x.kind, 'start_date', x.start_date, 'end_date', x.end_date,
                'days', x.days, 'certified', x.certified, 'note', x.note) order by x.start_date desc)
              from entries x where x.emp_no = m.emp_no and x.kind in (${KIND_LIST})), '[]') as entries
  from members m`;
async function member(c, emp) {
  const { rows } = await c.query(`${MEMBER_SQL} where m.emp_no = $1`, [emp]);
  return rows[0] || null;
}

/* ------------------------------------------------------------ tokens */
let keyP = null;
const signingKey = () => (keyP ??= pool.query("select key from app_secret where id = 1").then((r) => {
  if (!r.rows[0]) throw new Error("app_secret is empty: run neon/schema.sql");
  return Buffer.from(r.rows[0].key, "base64");
}).catch((e) => { keyP = null; throw e; }));
const b64 = (s) => Buffer.from(s).toString("base64url");
async function sign(payload) {
  const body = `${b64(JSON.stringify({ alg: "HS256", typ: "JWT" }))}.${b64(JSON.stringify(payload))}`;
  return `${body}.${createHmac("sha256", await signingKey()).update(body).digest("base64url")}`;
}
async function verify(token) {
  const [h, p, s] = String(token).split(".");
  if (!h || !p || !s) return null;
  const want = createHmac("sha256", await signingKey()).update(`${h}.${p}`).digest();
  const got = Buffer.from(s, "base64url");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const claims = JSON.parse(Buffer.from(p, "base64url").toString());
    return claims.exp * 1000 > Date.now() ? claims : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------ routes */
const app = new Hono();

app.use("*", async (c, next) => {
  // Bearer tokens, never cookies, so any origin may call (the site is static).
  c.header("Access-Control-Allow-Origin", "*");
  c.header("Access-Control-Allow-Headers", "authorization, content-type");
  c.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  c.header("Access-Control-Max-Age", "86400");
  c.header("Cache-Control", "no-store");
  if (c.req.method === "OPTIONS") return c.body(null, 204);
  await next();
});

app.onError((err, c) => {
  if (err instanceof Problem) return c.json({ error: err.message }, err.status);
  if (err?.code === "23505") return c.json({ error: "That employment number is already in use." }, 409);
  if (err?.code === "23514" || err?.code === "22P02" || err?.code === "22007" || err?.code === "22008")
    return c.json({ error: "Some of those details aren't right." }, 400);
  if (err instanceof SyntaxError) return c.json({ error: "That request wasn't readable." }, 400);
  console.error(err);
  return c.json({ error: "Something went wrong on the server. Try again." }, 500);
});

app.get("/", (c) => c.json({ app: "Leave Tracker API", ok: true }));

// Anyone: one active member's record, by number. Unknown and inactive look the same.
app.get("/lookup/:emp", async (c) => {
  const n = normaliseEmpNo(c.req.param("emp"));
  if (!isValidEmpNo(n)) return c.json({ member: null });
  const m = await member(pool, n);
  if (!m || !m.active) return c.json({ member: null });
  const { created_at, ...shown } = m;
  return c.json({ member: shown });
});

app.post("/auth/sign-in", async (c) => {
  const body = await c.req.json();
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");
  if (!email || !password) throw bad("Enter your email and password.");
  const { rows: [{ n }] } = await pool.query(
    "select count(*)::int as n from login_failures where email = $1 and at > now() - interval '15 minutes'", [email]);
  if (n >= MAX_FAILURES) throw new Problem(429, "Too many tries. Wait 15 minutes, then try again.");
  const { rows } = await pool.query(
    "select id, email, token_version from officers where email = $1 and pass_hash = crypt($2, pass_hash)", [email, password]);
  if (!rows[0]) {
    await pool.query("insert into login_failures (email) values ($1)", [email]);
    await pool.query("delete from login_failures where at < now() - interval '1 day'");
    throw new Problem(401, "Wrong email or password.");
  }
  const o = rows[0];
  const exp = Math.floor(Date.now() / 1000) + TOKEN_HOURS * 3600;
  return c.json({ token: await sign({ sub: String(o.id), email: o.email, v: o.token_version, exp }), email: o.email, exp });
});

// Everything below: the officer only.
app.use("/officer/*", async (c, next) => {
  const h = c.req.header("authorization") || "";
  const claims = h.toLowerCase().startsWith("bearer ") ? await verify(h.slice(7).trim()) : null;
  if (!claims) throw new Problem(401, "Your sign-in has expired. Sign in again.");
  const { rows } = await pool.query("select email from officers where id = $1 and token_version = $2", [claims.sub, claims.v]);
  if (!rows[0]) throw new Problem(401, "Your sign-in has expired. Sign in again.");
  c.set("officer", rows[0].email);
  await ensureLog();
  await next();
});

app.get("/officer/me", (c) => c.json({ email: c.get("officer") }));

app.get("/officer/members", async (c) => {
  // The nominal roll's order; anyone not on it after, A–Z.
  const { rows } = await pool.query(`${MEMBER_SQL} order by m.roll_order nulls last, m.full_name`);
  return c.json({ members: rows });
});
app.get("/officer/members/:emp", async (c) => c.json({ member: await member(pool, empNo(c.req.param("emp"))) }));

// Add (original null) or change a member, including a new number (leave moves with it).
app.post("/officer/members", async (c) => {
  const body = await c.req.json();
  const emp = empNo(body?.emp_no);
  const d = details(body);
  const original = body?.original ? empNo(body.original) : null;
  const who = c.get("officer");
  await tx(async (t) => {
    if (!original) {
      const { rows: [m] } = await t.query(
        "insert into members (emp_no, full_name, rank, station, active, roll_order) values ($1, $2, $3, $4, $5, $6) returning uid, emp_no, full_name, rank, station",
        [emp, d.full_name, d.rank, d.station, d.active, d.roll_order ?? null]);
      await logChange(t, who, m, "member.add", logText.memberAdded(m));
    } else {
      const before = await lockMember(t, original);
      const { rows: [m] } = await t.query(
        `update members set emp_no = $1, full_name = $2, rank = $3, station = $4, active = $5,
           roll_order = case when $7 then $8::int else roll_order end, updated_at = now()
         where emp_no = $6 returning uid, emp_no, full_name, rank, station, active, roll_order`,
        [emp, d.full_name, d.rank, d.station, d.active, original, d.roll_order !== undefined, d.roll_order ?? null]);
      await logChange(t, who, m, "member.edit", logText.memberChanged(before, m));
    }
  });
  return c.json({ emp_no: emp });
});
app.delete("/officer/members/:emp", async (c) => {
  const emp = empNo(c.req.param("emp"));
  await tx(async (t) => {
    const { rows: [m] } = await t.query("select uid, emp_no, full_name from members where emp_no = $1 for update", [emp]);
    if (!m) return;
    const { rows: [{ n }] } = await t.query(`select count(*)::int as n from entries where emp_no = $1 and kind in (${KIND_LIST})`, [emp]);
    await logChange(t, c.get("officer"), m, "member.delete", logText.memberDeleted(m, n));
    await t.query("delete from members where emp_no = $1", [emp]);
  });
  return c.json({ ok: true });
});

app.put("/officer/members/:emp/allowances/:year", async (c) => {
  const emp = empNo(c.req.param("emp"));
  const a = allowance(await c.req.json());
  const y = year(c.req.param("year"));
  await tx(async (t) => {
    const m = await lockMember(t, emp);
    const before = await putAllowance(t, emp, y, a);
    await logChange(t, c.get("officer"), m, "allowance", logText.allowance(y, before, a));
    await touch(t, emp);
  });
  return c.json({ ok: true });
});

// Many allowances at once: [{ emp_no, year, sick_days, dept_days }].
async function putRows(t, rows, who, why) {
  if (!Array.isArray(rows) || rows.length > 5000) throw bad("Too many allowances at once.");
  for (const r of rows) {
    const emp = empNo(r.emp_no), y = year(r.year), a = allowance(r);
    const m = await lockMember(t, emp);
    const before = await putAllowance(t, emp, y, a);
    await logChange(t, who, m, "allowance", logText.allowance(y, before, a, why));
    await touch(t, emp);
  }
}
app.post("/officer/allowances", async (c) => {
  const { rows } = await c.req.json();
  await tx((t) => putRows(t, rows, c.get("officer"), " (given out by rank)"));
  return c.json({ ok: true });
});

app.post("/officer/members/:emp/entries", async (c) => {
  const emp = empNo(c.req.param("emp"));
  const body = await c.req.json();
  const e = entry(body);
  const id = idOf(body?.id);
  await tx(async (t) => {
    const m = await lockMember(t, emp);
    const before = await putEntry(t, emp, id, e);
    if (before) await logChange(t, c.get("officer"), m, "leave.edit", logText.leaveChanged(before, e));
    else await logChange(t, c.get("officer"), m, "leave.add", logText.leaveAdded(e));
    await touch(t, emp);
  });
  return c.json({ id });
});
app.delete("/officer/members/:emp/entries/:id", async (c) => {
  const emp = empNo(c.req.param("emp"));
  await tx(async (t) => {
    const { rows: [m] } = await t.query("select uid, emp_no, full_name from members where emp_no = $1 for update", [emp]);
    const { rows: [gone] } = await t.query(
      "delete from entries where id = $1 and emp_no = $2 returning kind, start_date, end_date, days, certified, note", [c.req.param("id"), emp]);
    if (m && gone) await logChange(t, c.get("officer"), m, "leave.delete", logText.leaveDeleted(gone));
    await touch(t, emp);
  });
  return c.json({ ok: true });
});

// New members from a CSV, or a backup with their allowances and leave. All or nothing.
app.post("/officer/import", async (c) => {
  const { members } = await c.req.json();
  if (!Array.isArray(members) || members.length > 5000) throw bad("Import up to 5,000 members at a time.");
  const who = c.get("officer");
  await tx(async (t) => {
    for (const m of members) {
      const emp = empNo(m.emp_no);
      const d = details(m);
      const { rows: [added] } = await t.query(
        "insert into members (emp_no, full_name, rank, station, active, roll_order) values ($1, $2, $3, $4, $5, $6) returning uid, emp_no, full_name, rank, station",
        [emp, d.full_name, d.rank, d.station, d.active, d.roll_order ?? null]).catch((e) => {
        if (e.code === "23505") throw new Problem(409, `Nobody added: ${emp} is already in use. Reload the list and import again; members already here are skipped.`);
        throw e;
      });
      const ents = m.entitlements || [], leave = m.entries || [];
      for (const a of ents) await putAllowance(t, emp, year(a.year), allowance(a));
      for (const e of leave) await putEntry(t, emp, idOf(e.id), entry(e, { span: false }));
      await logChange(t, who, added, "member.import", logText.memberImported(added, ents.length, leave.length));
    }
  });
  return c.json({ added: members.length });
});

app.get("/officer/rank-allowances", async (c) => {
  const { rows } = await pool.query(`select rank_id, ${COL_LIST} from rank_allowances`);
  return c.json({ ranks: Object.fromEntries(rows.map(({ rank_id, ...a }) => [rank_id, a])) });
});
// The whole table, and any members' allowances that follow it, in one go.
app.put("/officer/rank-allowances", async (c) => {
  const { ranks, rows = [] } = await c.req.json();
  const table = checkRankTable(ranks);
  if (!table) throw bad("Those rank allowances aren't right.");
  const who = c.get("officer");
  await tx(async (t) => {
    const { rows: old } = await t.query(`select rank_id, ${COL_LIST} from rank_allowances for update`);
    const before = Object.fromEntries(old.map(({ rank_id, ...a }) => [rank_id, a]));
    await t.query("delete from rank_allowances");
    for (const [id, a] of Object.entries(table))
      await t.query(`insert into rank_allowances (rank_id, ${COL_LIST}) values ($1, ${params(2)})`, [id, ...vals(a)]);
    await logChange(t, who, null, "rank-allowances", logText.rankTable(before, table));
    await putRows(t, rows, who, " (rank allowance changed)");
  });
  return c.json({ ok: true });
});

// The change log, newest first, a page at a time: everyone's, or one
// member's (by their current number; it follows them through a new one).
app.get("/officer/log", async (c) => {
  const limit = Math.min(200, Math.max(1, Number(c.req.query("limit")) || 50));
  const before = Number(c.req.query("before")) || null;
  const where = [], args = [];
  const member = c.req.query("member");
  if (member) {
    const { rows: [m] } = await pool.query("select uid from members where emp_no = $1", [empNo(member)]);
    if (!m) return c.json({ entries: [], more: false });
    args.push(m.uid);
    where.push(`member_uid = $${args.length}`);
  }
  if (before) {
    args.push(before);
    where.push(`id < $${args.length}`);
  }
  args.push(limit + 1);
  const { rows } = await pool.query(
    `select id::int as id, at, officer, emp_no, member_name, action, summary from change_log
     ${where.length ? `where ${where.join(" and ")}` : ""} order by id desc limit $${args.length}`, args);
  return c.json({ entries: rows.slice(0, limit), more: rows.length > limit });
});

export default app;
