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
import { normaliseEmpNo, isValidEmpNo, checkEntry, checkRankTable, KINDS, KIND_KEYS, roundHalf } from "../logic.js";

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

const text = (v, max, what) => {
  const s = String(v ?? "").trim().replace(/\s+/g, " ");
  if (s.length > max) throw bad(`${what} is too long.`);
  return s;
};
function details(f) {
  const full_name = text(f?.full_name, 120, "The name");
  if (!full_name) throw bad("Enter their name.");
  return {
    full_name,
    rank: text(f?.rank, 60, "The rank") || null,
    station: text(f?.station, 60, "The station") || null,
    active: f?.active !== false,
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
  if (!isValidEmpNo(n)) throw bad("Employment numbers are JFB and 5 digits.");
  return n;
};
const idOf = (id) => (/^[A-Za-z0-9_-]{1,40}$/.test(String(id || "")) ? String(id) : randomUUID().replace(/-/g, "").slice(0, 20));
function entry(e) {
  const row = {
    kind: e?.kind,
    start_date: e?.start_date,
    end_date: e?.end_date,
    days: Number(e?.days),
    certified: e?.kind === "sick" && !!e?.certified,
    note: text(e?.note, 500, "The note") || null,
  };
  const why = checkEntry(row);
  if (why) throw bad(why);
  return row;
}

async function putAllowance(c, emp, y, a) {
  await c.query(
    `insert into entitlements (emp_no, year, ${COL_LIST}) values ($1, $2, ${params(3)})
     on conflict (emp_no, year) do update set ${COLS.map((col) => `${col} = excluded.${col}`).join(", ")}`,
    [emp, y, ...vals(a)],
  );
}
async function putEntry(c, emp, id, e) {
  const r = await c.query(
    `insert into entries (id, emp_no, kind, start_date, end_date, days, certified, note) values ($1, $2, $3, $4, $5, $6, $7, $8)
     on conflict (id) do update set kind = excluded.kind, start_date = excluded.start_date, end_date = excluded.end_date,
       days = excluded.days, certified = excluded.certified, note = excluded.note
     where entries.emp_no = excluded.emp_no`,
    [id, emp, e.kind, e.start_date, e.end_date, e.days, e.certified, e.note],
  );
  if (!r.rowCount) throw new Problem(409, "That leave entry belongs to someone else.");
}

/* Members as the app shapes them: allowances and leave as lists. */
const MEMBER_SQL = `
  select m.emp_no, m.full_name, m.rank, m.station, m.active, m.created_at, m.updated_at,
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
  await next();
});

app.get("/officer/me", (c) => c.json({ email: c.get("officer") }));

app.get("/officer/members", async (c) => {
  const { rows } = await pool.query(`${MEMBER_SQL} order by m.full_name`);
  return c.json({ members: rows });
});
app.get("/officer/members/:emp", async (c) => c.json({ member: await member(pool, empNo(c.req.param("emp"))) }));

// Add (original null) or change a member, including a new number (leave moves with it).
app.post("/officer/members", async (c) => {
  const body = await c.req.json();
  const emp = empNo(body?.emp_no);
  const d = details(body);
  const original = body?.original ? empNo(body.original) : null;
  await tx(async (t) => {
    if (!original) {
      await t.query("insert into members (emp_no, full_name, rank, station, active) values ($1, $2, $3, $4, $5)",
        [emp, d.full_name, d.rank, d.station, d.active]);
    } else {
      const r = await t.query(
        "update members set emp_no = $1, full_name = $2, rank = $3, station = $4, active = $5, updated_at = now() where emp_no = $6",
        [emp, d.full_name, d.rank, d.station, d.active, original]);
      if (!r.rowCount) throw new Problem(404, "That member no longer exists. Reload the list.");
    }
  });
  return c.json({ emp_no: emp });
});
app.delete("/officer/members/:emp", async (c) => {
  await pool.query("delete from members where emp_no = $1", [empNo(c.req.param("emp"))]);
  return c.json({ ok: true });
});

app.put("/officer/members/:emp/allowances/:year", async (c) => {
  const emp = empNo(c.req.param("emp"));
  const a = allowance(await c.req.json());
  await tx(async (t) => {
    if (!(await t.query("select 1 from members where emp_no = $1 for update", [emp])).rowCount)
      throw new Problem(404, "That member no longer exists. Reload the list.");
    await putAllowance(t, emp, year(c.req.param("year")), a);
    await touch(t, emp);
  });
  return c.json({ ok: true });
});

// Many allowances at once: [{ emp_no, year, sick_days, dept_days }].
async function putRows(t, rows) {
  if (!Array.isArray(rows) || rows.length > 5000) throw bad("Too many allowances at once.");
  for (const r of rows) {
    const emp = empNo(r.emp_no);
    await putAllowance(t, emp, year(r.year), allowance(r));
    await touch(t, emp);
  }
}
app.post("/officer/allowances", async (c) => {
  const { rows } = await c.req.json();
  await tx((t) => putRows(t, rows));
  return c.json({ ok: true });
});

app.post("/officer/members/:emp/entries", async (c) => {
  const emp = empNo(c.req.param("emp"));
  const body = await c.req.json();
  const e = entry(body);
  const id = idOf(body?.id);
  await tx(async (t) => {
    if (!(await t.query("select 1 from members where emp_no = $1 for update", [emp])).rowCount)
      throw new Problem(404, "That member no longer exists. Reload the list.");
    await putEntry(t, emp, id, e);
    await touch(t, emp);
  });
  return c.json({ id });
});
app.delete("/officer/members/:emp/entries/:id", async (c) => {
  const emp = empNo(c.req.param("emp"));
  await tx(async (t) => {
    await t.query("delete from entries where id = $1 and emp_no = $2", [c.req.param("id"), emp]);
    await touch(t, emp);
  });
  return c.json({ ok: true });
});

// New members from a CSV, or a backup with their allowances and leave. All or nothing.
app.post("/officer/import", async (c) => {
  const { members } = await c.req.json();
  if (!Array.isArray(members) || members.length > 5000) throw bad("Import up to 5,000 members at a time.");
  await tx(async (t) => {
    for (const m of members) {
      const emp = empNo(m.emp_no);
      const d = details(m);
      await t.query("insert into members (emp_no, full_name, rank, station, active) values ($1, $2, $3, $4, $5)",
        [emp, d.full_name, d.rank, d.station, d.active]).catch((e) => {
        if (e.code === "23505") throw new Problem(409, `Nobody added: ${emp} is already in use. Reload the list and import again; members already here are skipped.`);
        throw e;
      });
      for (const a of m.entitlements || []) await putAllowance(t, emp, year(a.year), allowance(a));
      for (const e of m.entries || []) await putEntry(t, emp, idOf(e.id), entry(e));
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
  await tx(async (t) => {
    await t.query("delete from rank_allowances");
    for (const [id, a] of Object.entries(table))
      await t.query(`insert into rank_allowances (rank_id, ${COL_LIST}) values ($1, ${params(2)})`, [id, ...vals(a)]);
    await putRows(t, rows);
  });
  return c.json({ ok: true });
});

export default app;
