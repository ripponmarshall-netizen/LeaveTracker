/* neon/api.mjs — the Leave Tracker API, a Neon Function next to the database.

   The site (GitHub Pages) talks only to this. Members look up their own
   record by number; everything else needs a sign-in token. Staff sign in
   here: the password is checked by Postgres against a bcrypt hash
   (pgcrypto), then this returns a token signed with a key that lives in the
   database. The browser sends it as `Authorization: Bearer`, so there are no
   cookies and it works in Safari on an iPhone.

   Each account has a role (officers.role, v2.7), read from the database on
   every request, so a change takes effect at once:
     /officer/*  the leave officer: everything, as before
     /asupt/*    Assistant Superintendents: grant departmental leave, which
                 waits for the leave officer; they see departmental leave
                 only, never sick leave or notes
     /supt/*     the Superintendent: reads everything, and (v4.1) grants
                 departmental leave the same way. Only the leave officer
                 puts leave on a record or approves a grant
   Staff remarks (v2.8) are the one thing everyone signed in can add: the
   leave officer and the Superintendent anywhere, an Assistant
   Superintendent on their own grants. They're never in the public lookup.
   Assistant Superintendents read those on a member's page and on their
   departmental leave (v2.9), never those on sick leave. The leave
   officer's backup holds remarks, and a restore puts them back (v2.10).
   Nothing else reaches the tables: see LOCKDOWN (v2.11).

   Neon injects DATABASE_URL. The tables are in neon/schema.sql. */
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import pg from "pg";
import { attachDatabasePool } from "@neon/functions";
import { normaliseEmpNo, isValidEmpNo, checkEntry, checkRankTable, KINDS, KIND_KEYS, roundHalf, logText, rollOrNull, isValidRoll, ROLL_MAX, ROLE_KEYS, GRANT_KIND, checkPassword,
  cleanRemark, checkRemark, canRemark, remarkFromBackup } from "../logic.js";

export const VERSION = "5.1";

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

/* ------------------------------------------- what an older database lacks */
/* The change log and the members' fixed ids came in v2.4, each member's
   place on the nominal roll in v2.6, and roles and granted leave in v2.7.
   A database set up before then gets them here, once per start, so there's
   nothing to run by hand (neon/schema.sql has the same). Checked first, so
   the ALTERs only ever run on a database that needs them. The account that
   was there before roles came in is the leave officer. */
const SCHEMA = `
  alter table members add column if not exists uid uuid not null default gen_random_uuid();
  create unique index if not exists members_uid on members (uid);
  create table if not exists change_log (
    id bigint generated always as identity primary key, at timestamptz not null default now(),
    officer text not null, member_uid uuid, emp_no text, member_name text,
    action text not null, summary text not null);
  create index if not exists change_log_member on change_log (member_uid, id);
  alter table members add column if not exists roll_order int check (roll_order between 1 and ${ROLL_MAX});
  alter table officers add column if not exists role text not null default 'officer'
    check (role in (${ROLE_KEYS.map((r) => `'${r}'`).join(", ")}));
  alter table officers alter column role drop default;
  alter table officers add column if not exists name text check (length(name) <= 80);
  create table if not exists leave_requests (
    id bigint generated always as identity primary key,
    emp_no text not null references members (emp_no) on update cascade on delete cascade,
    kind text not null check (kind in ('sick', 'departmental')),
    start_date date not null, end_date date not null check (end_date >= start_date),
    days numeric(4,1) not null check (days > 0 and days <= 366),
    note text check (length(note) <= 500),
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'withdrawn')),
    granted_by bigint references officers (id) on delete set null,
    granted_email text not null, granted_name text, granted_at timestamptz not null default now(),
    decided_by text, decided_at timestamptz, reason text check (length(reason) <= 500), entry_id text);
  create index if not exists leave_requests_status on leave_requests (status, granted_at);
  create index if not exists leave_requests_by on leave_requests (granted_by, granted_at);
  create index if not exists leave_requests_emp on leave_requests (emp_no);
  create table if not exists remarks (
    id bigint generated always as identity primary key,
    emp_no text not null references members (emp_no) on update cascade on delete cascade,
    entry_id text references entries (id) on delete cascade,
    request_id bigint references leave_requests (id) on delete cascade,
    body text not null check (length(body) between 1 and 1000),
    author_id bigint references officers (id) on delete set null,
    author_email text not null, author_name text,
    author_role text not null check (author_role in (${ROLE_KEYS.map((r) => `'${r}'`).join(", ")})),
    created_at timestamptz not null default now());
  create index if not exists remarks_emp on remarks (emp_no, created_at);
  create index if not exists remarks_entry on remarks (entry_id);
  create index if not exists remarks_request on remarks (request_id);
  alter table remarks add column if not exists restored_at timestamptz;`;
/* Only this API reads or writes the tables. Neon can switch on its Data
   API and Neon Auth for a project; they give the roles `anonymous` and
   `authenticated` (anyone who signs up there) the tables. This takes that
   away again, and from tables made later, and turns row-level security on
   as a backstop. The API's own role owns the tables, so it isn't affected.
   Checked every time the API starts; run only when something needs it. */
const DATA_API_ROLE = "(^|[{,])\"?(anonymous|authenticated)\"?=";
export const LOCKED = `not exists (select 1 from pg_class c where c.relnamespace = current_schema()::regnamespace
    and c.relkind in ('r', 'p', 'S') and (c.relacl::text ~ '${DATA_API_ROLE}' or (c.relkind <> 'S' and not c.relrowsecurity)))
  and not exists (select 1 from pg_default_acl d where d.defaclacl::text ~ '${DATA_API_ROLE}')`;
export const LOCKDOWN = `do $$
declare r record; who text;
begin
  for r in select c.relname from pg_class c where c.relnamespace = current_schema()::regnamespace
      and c.relkind in ('r', 'p') and not c.relrowsecurity loop
    execute format('alter table %I enable row level security', r.relname);
  end loop;
  foreach who in array array['anonymous', 'authenticated'] loop
    continue when not exists (select 1 from pg_roles where rolname = who);
    execute format('revoke all on all tables in schema %I from %I', current_schema(), who);
    execute format('revoke all on all sequences in schema %I from %I', current_schema(), who);
    execute format('alter default privileges in schema %I revoke all on tables from %I', current_schema(), who);
    execute format('alter default privileges in schema %I revoke all on sequences from %I', current_schema(), who);
    execute format('alter default privileges in schema %I revoke all on functions from %I', current_schema(), who);
    for r in select p.oid::regprocedure as f from pg_proc p
        where p.pronamespace = current_schema()::regnamespace and p.proowner = current_user::regrole loop
      execute format('revoke all on function %s from %I', r.f, who);
    end loop;
  end loop;
end $$`;
let schemaP = null;
const hasColumn = (table, col) => `exists (select 1 from information_schema.columns
  where table_schema = current_schema() and table_name = '${table}' and column_name = '${col}')`;
const ensureSchema = () => (schemaP ??= (async () => {
  const { rows: [r] } = await pool.query(`select to_regclass('change_log') is not null as log,
    to_regclass('leave_requests') is not null as grants, to_regclass('remarks') is not null as remarks,
    ${hasColumn("members", "uid")} as uid, ${hasColumn("members", "roll_order")} as roll,
    ${hasColumn("officers", "role")} as role, ${hasColumn("officers", "name")} as name,
    ${hasColumn("remarks", "restored_at")} as restored, ${LOCKED} as locked`);
  const { locked, ...tables } = r;
  const behind = Object.values(tables).some((v) => !v);
  if (behind) await pool.query(SCHEMA);
  if (behind || !locked) await pool.query(LOCKDOWN);
})().catch((e) => {
  schemaP = null;
  console.error(e);
  throw new Problem(500, "The database couldn't be brought up to date. Run neon/schema.sql in the Neon SQL Editor, then try again.");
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
async function putEntry(c, emp, id, e, clash = "That leave entry belongs to someone else.") {
  const { rows: [before] } = await c.query(
    "select kind, start_date, end_date, days, certified, note from entries where id = $1 and emp_no = $2", [id, emp]);
  const r = await c.query(
    `insert into entries (id, emp_no, kind, start_date, end_date, days, certified, note) values ($1, $2, $3, $4, $5, $6, $7, $8)
     on conflict (id) do update set kind = excluded.kind, start_date = excluded.start_date, end_date = excluded.end_date,
       days = excluded.days, certified = excluded.certified, note = excluded.note
     where entries.emp_no = excluded.emp_no`,
    [id, emp, e.kind, e.start_date, e.end_date, e.days, e.certified, e.note],
  );
  if (!r.rowCount) throw new Problem(409, clash);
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

// The deploy checks this. It also brings an older database up to date, so
// new accounts (with a role) can be added as soon as the deploy is done.
app.get("/", async (c) => {
  await ensureSchema().catch(() => {}); // logged; any real call reports it
  return c.json({ app: "Leave Tracker API", ok: true, version: VERSION });
});

// Anyone: one active member's record, by number. Unknown and inactive look the same.
app.get("/lookup/:emp", async (c) => {
  const n = normaliseEmpNo(c.req.param("emp"));
  if (!isValidEmpNo(n)) return c.json({ member: null });
  const m = await member(pool, n);
  if (!m || !m.active) return c.json({ member: null });
  const { created_at, ...shown } = m;
  return c.json({ member: shown });
});

/* Five wrong passwords for an email in 15 minutes, and it waits. */
async function notLockedOut(email) {
  const { rows: [{ n }] } = await pool.query(
    "select count(*)::int as n from login_failures where email = $1 and at > now() - interval '15 minutes'", [email]);
  if (n >= MAX_FAILURES) throw new Problem(429, "Too many tries. Wait 15 minutes, then try again.");
}
async function wrongPassword(email) {
  await pool.query("insert into login_failures (email) values ($1)", [email]);
  await pool.query("delete from login_failures where at < now() - interval '1 day'");
}
const whoIs = (o) => ({ email: o.email, role: o.role, name: o.name || null });
async function signedIn(o) {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_HOURS * 3600;
  return { token: await sign({ sub: String(o.id), email: o.email, v: o.token_version, exp }), exp, ...whoIs(o) };
}

app.post("/auth/sign-in", async (c) => {
  const body = await c.req.json();
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");
  if (!email || !password) throw bad("Enter your email and password.");
  await ensureSchema();
  await notLockedOut(email);
  const { rows: [o] } = await pool.query(
    "select id, email, token_version, role, name from officers where email = $1 and pass_hash = crypt($2, pass_hash)", [email, password]);
  if (!o) {
    await wrongPassword(email);
    throw new Problem(401, "Wrong email or password.");
  }
  return c.json(await signedIn(o));
});

/* Signed in, as one of `roles`. The role is read from the database every
   time, so changing an account's role (or its password) counts at once. */
const signedInAs = (roles) => async (c, next) => {
  const h = c.req.header("authorization") || "";
  const claims = h.toLowerCase().startsWith("bearer ") ? await verify(h.slice(7).trim()) : null;
  if (!claims) throw new Problem(401, "Your sign-in has expired. Sign in again.");
  await ensureSchema();
  const { rows: [u] } = await pool.query("select id, email, role, name from officers where id = $1 and token_version = $2", [claims.sub, claims.v]);
  if (!u) throw new Problem(401, "Your sign-in has expired. Sign in again.");
  if (!roles.includes(u.role)) throw new Problem(403, "This account can't do that.");
  c.set("user", u);
  c.set("officer", u.email); // who the change log says made a change
  await next();
};
app.use("/officer/*", signedInAs(["officer"]));
app.use("/asupt/*", signedInAs(["asupt"]));
app.use("/supt/*", signedInAs(["supt"]));

// Anyone signed in: who they are, and a new password.
app.get("/auth/me", signedInAs(ROLE_KEYS), (c) => c.json(whoIs(c.get("user"))));
app.post("/auth/password", signedInAs(ROLE_KEYS), async (c) => {
  const u = c.get("user");
  const body = await c.req.json();
  const current = String(body?.current || ""), next = String(body?.next || "");
  if (!current) throw bad("Enter your current password.");
  const why = checkPassword(next, u.email);
  if (why) throw bad(why);
  if (next === current) throw bad("That's your current password. Choose a new one.");
  await notLockedOut(u.email);
  // A new password signs them out everywhere else (the trigger moves
  // token_version), so this device gets a new token.
  const { rows: [o] } = await pool.query(
    `update officers set pass_hash = crypt($3, gen_salt('bf', 12)) where id = $1 and pass_hash = crypt($2, pass_hash)
     returning id, email, token_version, role, name`, [u.id, current, next]);
  if (!o) {
    await wrongPassword(u.email);
    throw bad("Your current password isn't right.");
  }
  return c.json(await signedIn(o));
});

app.get("/officer/me", (c) => c.json(whoIs(c.get("user"))));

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

// New members from a CSV, or a backup with their allowances, leave and
// remarks. All or nothing. A restored remark keeps who wrote it and when, as
// the backup says, and is marked restored (restored_at); its author can
// delete it if their account is still here. Each one's text is logged.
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
      const ents = m.entitlements || [], leave = m.entries || [], rms = Array.isArray(m.remarks) ? m.remarks : [];
      for (const a of ents) await putAllowance(t, emp, year(a.year), allowance(a));
      const saved = new Map(); // the backup's id → { id as saved, the leave }
      for (const e of leave) {
        const id = idOf(e.id), row = entry(e, { span: false });
        await putEntry(t, emp, id, row, `Nobody added: leave for ${emp} is already on another member's record. Has their number changed?`);
        if (e.id != null && e.id !== "") saved.set(String(e.id), { id, row });
      }
      await logChange(t, who, added, "member.import", logText.memberImported(added, ents.length, leave.length, rms.length));
      const ids = new Set(saved.keys());
      for (const raw of rms) {
        const r = remarkFromBackup(raw, ids);
        if (!r) throw bad(`Nobody added: a remark for ${emp} isn't right, or is on leave that isn't in the backup.`);
        const on = r.entry_id ? saved.get(r.entry_id) : null;
        await t.query(
          `insert into remarks (emp_no, entry_id, body, author_id, author_email, author_name, author_role, created_at, restored_at)
           values ($1, $2, $3, (select id from officers where email = $4), $4, $5, $6, $7, now())`,
          [emp, on?.id ?? null, r.body, r.author_email, r.author_name, r.author_role, r.created_at]);
        await logChange(t, who, added, "remark.restore", logText.remarkRestored(on?.row, r.body, r.author_name || r.author_email));
      }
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
// The Superintendent reads it too.
async function readLog(c) {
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
}
app.get("/officer/log", readLog);

/* ---------------------------------------------------- granted leave */
/* Departmental leave an Assistant Superintendent or the Superintendent has
   granted. It's not on the member's record until the leave officer
   approves it. */
const REMARK_COLS = `id::int as id, emp_no, entry_id, request_id::int as request_id, body, author_email,
  coalesce(author_name, author_email) as author_name, author_role, created_at, restored_at`;
const GRANT_SQL = `
  select r.id::int as id, r.emp_no, m.full_name as member_name, m.rank, m.station, r.kind, r.start_date, r.end_date, r.days,
    r.note, r.status, coalesce(r.granted_name, r.granted_email) as granted_name, r.granted_email, r.granted_at,
    r.decided_by, r.decided_at, r.reason,
    (select coalesce(json_agg(x order by x.created_at, x.id), '[]') from (select ${REMARK_COLS} from remarks where request_id = r.id) x) as remarks
  from leave_requests r join members m on m.emp_no = r.emp_no`;
/* Waiting ones, oldest first; or the latest decided (approved, not
   approved or withdrawn), newest first. */
async function grants(status) {
  const { rows } = status === "decided"
    ? await pool.query(`${GRANT_SQL} where r.status <> 'pending' order by coalesce(r.decided_at, r.granted_at) desc, r.id desc limit 100`)
    : await pool.query(`${GRANT_SQL} where r.status = 'pending' order by r.granted_at, r.id`);
  return rows;
}
const grantId = (v) => {
  if (!/^[0-9]{1,15}$/.test(String(v))) throw new Problem(404, "That grant no longer exists. Reload.");
  return Number(v);
};
const grantedBy = (r) => r.granted_name || r.granted_email;
const ALREADY = { approved: "approved", rejected: "turned down", withdrawn: "withdrawn" };
/* The grant to decide on, locked for the rest of the transaction. */
async function lockGrant(t, id, extra = "", args = []) {
  const { rows: [r] } = await t.query(`select * from leave_requests where id = $1 ${extra} for update`, [id, ...args]);
  if (!r) throw new Problem(404, "That grant no longer exists. Reload.");
  if (r.status !== "pending") throw new Problem(409, `That grant has already been ${ALREADY[r.status] || r.status}. Reload.`);
  return r;
}

/* Assistant Superintendents: active members with their departmental leave
   only (no sick leave, no notes), and any grants still waiting for them. */
app.get("/asupt/members", async (c) => {
  const { rows } = await pool.query(`
    select m.emp_no, m.full_name, m.rank, m.station, m.roll_order,
      coalesce((select json_agg(json_build_object('year', e.year, 'dept_days', e.dept_days) order by e.year desc)
                from entitlements e where e.emp_no = m.emp_no), '[]') as entitlements,
      coalesce((select json_agg(json_build_object('id', x.id, 'kind', x.kind, 'start_date', x.start_date, 'end_date', x.end_date,
                  'days', x.days) order by x.start_date desc)
                from entries x where x.emp_no = m.emp_no and x.kind = '${GRANT_KIND}'), '[]') as entries,
      coalesce((select json_agg(json_build_object('id', r.id, 'start_date', r.start_date, 'end_date', r.end_date, 'days', r.days,
                  'granted_name', coalesce(r.granted_name, r.granted_email)) order by r.start_date)
                from leave_requests r where r.emp_no = m.emp_no and r.status = 'pending'), '[]') as pending
    from members m where m.active order by m.roll_order nulls last, m.full_name`);
  return c.json({ members: rows });
});
/* Granting: an Assistant Superintendent and the Superintendent alike, each
   under their own role. Their own grants, newest first. */
async function ownGrants(c) {
  const { rows } = await pool.query(`${GRANT_SQL} where r.granted_by = $1 order by r.granted_at desc, r.id desc limit 200`, [c.get("user").id]);
  return c.json({ grants: rows });
}
async function sendGrant(c) {
  const body = await c.req.json();
  if (body?.kind != null && body.kind !== GRANT_KIND) throw bad("Only departmental leave is granted here.");
  const emp = empNo(body?.emp_no);
  const e = entry({ ...body, kind: GRANT_KIND, certified: false });
  const u = c.get("user");
  const id = await tx(async (t) => {
    const { rows: [m] } = await t.query("select uid, emp_no, full_name, active from members where emp_no = $1 for share", [emp]);
    if (!m || !m.active) throw new Problem(404, "That member isn't on the list any more. Reload.");
    const { rows: [r] } = await t.query(
      `insert into leave_requests (emp_no, kind, start_date, end_date, days, note, granted_by, granted_email, granted_name)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id::int as id`,
      [emp, e.kind, e.start_date, e.end_date, e.days, e.note, u.id, u.email, u.name]);
    await logChange(t, u.email, m, "grant.send", logText.grantSent(e));
    return r.id;
  });
  return c.json({ id });
}
// Take back one of their own, while it's still waiting.
async function withdrawGrant(c) {
  const u = c.get("user");
  await tx(async (t) => {
    const r = await lockGrant(t, grantId(c.req.param("id")), "and granted_by = $2", [u.id]);
    await t.query("update leave_requests set status = 'withdrawn', decided_by = $2, decided_at = now() where id = $1", [r.id, u.email]);
    const { rows: [m] } = await t.query("select uid, emp_no, full_name from members where emp_no = $1", [r.emp_no]);
    await logChange(t, u.email, m, "grant.withdraw", logText.grantWithdrawn(r));
  });
  return c.json({ ok: true });
}
app.get("/asupt/requests", ownGrants);
app.get("/supt/requests/mine", ownGrants);
for (const base of ["/asupt", "/supt"]) {
  app.post(`${base}/requests`, sendGrant);
  app.delete(`${base}/requests/:id`, withdrawGrant);
}

/* The leave officer: what's waiting (or decided), and the decision. */
app.get("/officer/requests", async (c) => c.json({ grants: await grants(c.req.query("status")) }));
// Approve: it goes on the member's record now, as leave the officer added.
app.post("/officer/requests/:id/approve", async (c) => {
  const who = c.get("officer");
  const out = await tx(async (t) => {
    const r = await lockGrant(t, grantId(c.req.param("id")));
    const m = await lockMember(t, r.emp_no);
    const e = entry({ kind: r.kind, start_date: r.start_date, end_date: r.end_date, days: r.days, note: `Granted by ${grantedBy(r)}.` });
    const entryId = idOf();
    await putEntry(t, r.emp_no, entryId, e);
    await t.query("update leave_requests set status = 'approved', decided_by = $2, decided_at = now(), entry_id = $3 where id = $1", [r.id, who, entryId]);
    await t.query("update remarks set entry_id = $2 where request_id = $1", [r.id, entryId]); // they stay with the leave
    await logChange(t, who, m, "grant.approve", logText.grantApproved(e, grantedBy(r)));
    await touch(t, r.emp_no);
    return { emp_no: r.emp_no, entry_id: entryId };
  });
  return c.json(out);
});
// Not approved: nothing goes on the record; the reason goes back to whoever granted it.
app.post("/officer/requests/:id/reject", async (c) => {
  const body = await c.req.json();
  const reason = text(body?.reason, 500, "The reason");
  if (!reason) throw bad("Say why, so whoever granted it knows.");
  const who = c.get("officer");
  await tx(async (t) => {
    const r = await lockGrant(t, grantId(c.req.param("id")));
    await t.query("update leave_requests set status = 'rejected', decided_by = $2, decided_at = now(), reason = $3 where id = $1", [r.id, who, reason]);
    const { rows: [m] } = await t.query("select uid, emp_no, full_name from members where emp_no = $1", [r.emp_no]);
    await logChange(t, who, m, "grant.reject", logText.grantRejected(r, grantedBy(r), reason));
  });
  return c.json({ ok: true });
});

/* The Superintendent: everything the leave officer sees, to read. */
app.get("/supt/members", async (c) => {
  const { rows } = await pool.query(`${MEMBER_SQL} order by m.roll_order nulls last, m.full_name`);
  return c.json({ members: rows });
});
app.get("/supt/requests", async (c) => c.json({ grants: await grants(c.req.query("status")) }));
app.get("/supt/log", readLog);

/* --------------------------------------------------------- remarks */
/* All of one member's remarks, oldest first: on their page, on each spell
   of leave and on each grant. The leave officer and the Superintendent. */
async function memberRemarks(c) {
  const emp = empNo(c.req.param("emp"));
  const { rows } = await pool.query(`select ${REMARK_COLS} from remarks where emp_no = $1 order by created_at, id`, [emp]);
  return c.json({ remarks: rows });
}
app.get("/officer/members/:emp/remarks", memberRemarks);
/* Everyone's, for the leave officer's backup: those on members' pages and
   leave. Those only on a grant still waiting or turned down stay out, as
   the grants do. */
app.get("/officer/remarks", async (c) => {
  const { rows } = await pool.query(
    `select ${REMARK_COLS} from remarks where entry_id is not null or request_id is null order by emp_no, created_at, id`);
  return c.json({ remarks: rows });
});
app.get("/supt/members/:emp/remarks", memberRemarks);
/* An Assistant Superintendent, for an active member: the remarks on their
   page and on their departmental leave. Not those on sick leave (they don't
   see sick leave at all), nor on grants still waiting or turned down
   (their own come with their grants). */
app.get("/asupt/members/:emp/remarks", async (c) => {
  const emp = empNo(c.req.param("emp"));
  const { rows: [m] } = await pool.query("select active from members where emp_no = $1", [emp]);
  if (!m?.active) throw new Problem(404, "That member isn't on the list any more. Reload.");
  const { rows } = await pool.query(
    `select ${REMARK_COLS} from remarks x where x.emp_no = $1 and (
       (x.entry_id is null and x.request_id is null)
       or exists (select 1 from entries e where e.id = x.entry_id and e.kind = $2))
     order by created_at, id`, [emp, GRANT_KIND]);
  return c.json({ remarks: rows });
});

/* Where a remark goes, checked: the member, and the leave or grant (with
   the other half of the pair if there is one), plus what the log calls it. */
async function remarkTarget(t, u, body) {
  const emp = empNo(body?.emp_no);
  const m = await lockMember(t, emp);
  const entryId = body?.entry_id ? String(body.entry_id) : null;
  const requestId = body?.request_id != null && body.request_id !== "" ? grantId(body.request_id) : null;
  const place = requestId != null ? "grant" : entryId ? "entry" : "member";
  if (!canRemark(u.role, place))
    throw new Problem(403, u.role === "asupt" ? "You can remark on your own grants only." : "This account can't do that.");
  if (requestId != null) {
    const { rows: [r] } = await t.query("select * from leave_requests where id = $1 and emp_no = $2", [requestId, emp]);
    if (!r || (u.role === "asupt" && String(r.granted_by) !== String(u.id))) throw new Problem(404, "That grant no longer exists. Reload.");
    // Approved leave may have been deleted since: the grant still names it,
    // so the remark goes on the grant alone.
    let on = r, grant = true;
    if (r.entry_id) {
      const { rows: [e] } = await t.query("select kind, start_date, end_date, days, certified from entries where id = $1", [r.entry_id]);
      if (e) [on, grant] = [e, false];
    }
    return { m, entryId: grant ? null : r.entry_id, requestId, on, grant };
  }
  if (entryId) {
    const { rows: [e] } = await t.query("select kind, start_date, end_date, days, certified from entries where id = $1 and emp_no = $2", [entryId, emp]);
    if (!e) throw new Problem(404, "That leave no longer exists. Reload.");
    // Leave that came from a grant: the remark shows on the grant too.
    const { rows: [r] } = await t.query("select id from leave_requests where entry_id = $1", [entryId]);
    return { m, entryId, requestId: r ? Number(r.id) : null, on: e, grant: false };
  }
  return { m, entryId: null, requestId: null, on: null, grant: false };
}
async function addRemark(c) {
  const u = c.get("user");
  const body = await c.req.json();
  const why = checkRemark(body?.body);
  if (why) throw bad(why);
  const text = cleanRemark(body.body);
  const remark = await tx(async (t) => {
    const w = await remarkTarget(t, u, body);
    const { rows: [r] } = await t.query(
      `insert into remarks (emp_no, entry_id, request_id, body, author_id, author_email, author_name, author_role)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${REMARK_COLS}`,
      [w.m.emp_no, w.entryId, w.requestId, text, u.id, u.email, u.name, u.role]);
    await logChange(t, u.email, w.m, "remark.add", logText.remarkAdded(w.on, text, w.grant));
    return r;
  });
  return c.json({ remark });
}
// Only by whoever wrote it.
async function deleteRemark(c) {
  const u = c.get("user");
  const id = /^[0-9]{1,15}$/.test(c.req.param("id")) ? Number(c.req.param("id")) : 0;
  await tx(async (t) => {
    const { rows: [r] } = await t.query("delete from remarks where id = $1 and author_id = $2 returning *", [id, u.id]);
    if (!r) throw new Problem(404, "That remark is gone, or isn't yours to delete. Reload.");
    const { rows: [m] } = await t.query("select uid, emp_no, full_name from members where emp_no = $1", [r.emp_no]);
    let on = null, grant = false;
    if (r.entry_id) on = (await t.query("select kind, start_date, end_date, days, certified from entries where id = $1", [r.entry_id])).rows[0] || null;
    else if (r.request_id) [on, grant] = [(await t.query("select * from leave_requests where id = $1", [r.request_id])).rows[0] || null, true];
    await logChange(t, u.email, m, "remark.delete", logText.remarkDeleted(on, r.body, grant));
  });
  return c.json({ ok: true });
}
for (const base of ["/officer", "/supt", "/asupt"]) {
  app.post(`${base}/remarks`, addRemark);
  app.delete(`${base}/remarks/:id`, deleteRemark);
}

export default app;
