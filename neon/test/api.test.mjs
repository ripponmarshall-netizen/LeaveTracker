/* The API function (neon/api.mjs) against a real Postgres with neon/schema.sql.
   Run: DATABASE_URL=postgres://… node neon/test/api.test.mjs
   The database is wiped first, so never point this at the live one. */
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import pg from "pg";
import { withRemarks } from "../../logic.js";

const url = process.env.DATABASE_URL;
if (!url || /neon\.tech/.test(url)) throw new Error("Set DATABASE_URL to a throwaway local Postgres.");
const admin = new pg.Client({ connectionString: url });
await admin.connect();
await admin.query("drop table if exists members, entitlements, entries, rank_allowances, officers, login_failures, app_secret, change_log, leave_requests, remarks cascade");
await admin.query(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
await admin.query(readFileSync(new URL("../schema.sql", import.meta.url), "utf8")); // runs twice safely
// As a database from before v2.4: no change log, no fixed member ids, no
// place on the nominal roll (v2.6), no roles or granted leave (v2.7), no
// remarks (v2.8). The API adds them itself, and the account already there
// is the leave officer.
await admin.query("drop table remarks, change_log, leave_requests; alter table members drop column uid, drop column roll_order");
await admin.query("alter table officers drop column role, drop column name");
await admin.query("insert into officers (email, pass_hash) values ('officer@example.com', crypt('secret123', gen_salt('bf', 4)))");
// As Neon's Data API and Neon Auth leave a project: the roles they use, given
// every table (and every table made later) and no row-level security.
await admin.query(`do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anonymous') then create role anonymous nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$`);
await admin.query(`alter table members disable row level security; alter table officers disable row level security;
  grant usage on schema public to authenticated;
  grant select, insert, update, delete on all tables in schema public to authenticated;
  grant usage on all sequences in schema public to authenticated;
  alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
  alter default privileges in schema public grant usage on sequences to authenticated;`);

const { default: app, LOCKED, LOCKDOWN } = await import("../api.mjs");
let token = "";
const call = async (method, path, body, tok = token) => {
  const r = await app.fetch(new Request(`http://api${path}`, {
    method, headers: { "content-type": "application/json", ...(tok ? { authorization: `Bearer ${tok}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }));
  return { status: r.status, body: await r.json().catch(() => null), headers: r.headers };
};
let n = 0;
const t = async (name, fn) => {
  try { await fn(); n++; } catch (e) { console.error("✗", name); throw e; }
};

await t("CORS and the front door", async () => {
  const pre = await app.fetch(new Request("http://api/officer/members", { method: "OPTIONS" }));
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("access-control-allow-origin"), "*");
  const front = (await call("GET", "/")).body;
  assert.equal(front.ok, true);
  assert.equal(front.version, "5.0");
  assert.equal((await admin.query("select to_regclass('remarks') is not null as ok")).rows[0].ok, true, "remarks added too");
  assert.equal((await admin.query("select count(*)::int n from information_schema.columns where table_name = 'remarks' and column_name = 'restored_at'")).rows[0].n, 1);
  // Nothing but the API reaches the tables: the Data API's roles lose them, and those added since.
  const tables = (await admin.query("select relname, relrowsecurity as rls from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1")).rows;
  assert.ok(tables.length >= 10 && tables.every((x) => x.rls), "row-level security on every table: " + JSON.stringify(tables));
  assert.equal((await admin.query("select count(*)::int n from information_schema.role_table_grants where grantee in ('anonymous', 'authenticated')")).rows[0].n, 0);
  assert.equal((await admin.query("select count(*)::int n from pg_default_acl where defaclacl::text ~ '(anonymous|authenticated)='")).rows[0].n, 0, "nor tables made later");
  for (const sql of ["select * from officers", "select * from app_secret", "select * from remarks", "update members set full_name = 'x'"]) {
    await admin.query("set role authenticated");
    await assert.rejects(admin.query(sql), /permission denied/, sql);
    await admin.query("reset role");
  }
  // Given back later (Neon setting it up again): the check at start-up sees it, and the lock-down undoes it.
  await admin.query("grant select on members to authenticated; alter table remarks disable row level security");
  assert.equal((await admin.query(`select ${LOCKED} as ok`)).rows[0].ok, false);
  await admin.query(LOCKDOWN);
  await admin.query(LOCKDOWN); // twice, safely
  assert.equal((await admin.query(`select ${LOCKED} as ok`)).rows[0].ok, true);
  const [cols] = (await admin.query("select count(*)::int n from information_schema.columns where table_name = 'officers' and column_name in ('role', 'name')")).rows;
  assert.equal(cols.n, 2, "the front door brings an older database up to date, so accounts with a role can be added after a deploy");
});

await t("signing in", async () => {
  assert.equal((await call("POST", "/auth/sign-in", { email: "officer@example.com", password: "nope" })).status, 401);
  assert.equal((await call("POST", "/auth/sign-in", { email: "", password: "" })).status, 400);
  const ok = await call("POST", "/auth/sign-in", { email: " Officer@Example.com ", password: "secret123" });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.role, "officer", "the account from before roles is the leave officer");
  token = ok.body.token;
  assert.equal((await call("GET", "/officer/me")).body.email, "officer@example.com");
});

await t("no token, a bad token or a forged one gets nothing", async () => {
  assert.equal((await call("GET", "/officer/members", undefined, "")).status, 401);
  assert.equal((await call("GET", "/officer/members", undefined, "abc.def.ghi")).status, 401);
  const [h, p] = token.split(".");
  const forged = `${h}.${Buffer.from(JSON.stringify({ sub: "1", v: 1, exp: 9e9 })).toString("base64url")}.${token.split(".")[2]}`;
  assert.equal((await call("GET", "/officer/members", undefined, forged)).status, 401);
  assert.equal((await call("PUT", "/officer/rank-allowances", { ranks: {} }, "")).status, 401);
  assert.equal((await call("POST", "/officer/import", { members: [] }, "")).status, 401);
});

await t("members: add, change, numbers checked, leave and allowances", async () => {
  const ff = { full_name: "Kerry-Ann  Brown", rank: "F/Fr.", station: "Port Antonio", active: true };
  assert.equal((await call("POST", "/officer/members", { emp_no: "14027", ...ff })).body.emp_no, "JFB14027");
  assert.equal((await call("POST", "/officer/members", { emp_no: "JFB14027", ...ff })).status, 409);
  assert.equal((await call("POST", "/officer/members", { emp_no: "JFB1402", ...ff })).status, 400);
  assert.equal((await call("POST", "/officer/members", { emp_no: "JFB14028", ...ff, full_name: "  " })).status, 400);
  assert.equal((await call("PUT", "/officer/members/JFB14027/allowances/2026", { sick_days: 10, dept_days: 20 })).status, 200);
  assert.equal((await call("PUT", "/officer/members/JFB14027/allowances/2026", { sick_days: 1.3 })).status, 400);
  assert.equal((await call("PUT", "/officer/members/JFB99999/allowances/2026", { sick_days: 1 })).status, 404);
  const before = (await call("GET", "/officer/members/JFB14027")).body.member.updated_at;
  await new Promise((r) => setTimeout(r, 15));
  const { id } = (await call("POST", "/officer/members/JFB14027/entries",
    { kind: "sick", start_date: "2026-03-05", end_date: "2026-03-07", days: 3, certified: true, note: " Cert " })).body;
  assert.equal((await call("POST", "/officer/members/JFB14027/entries", { kind: "departmental", start_date: "2026-03-07", end_date: "2026-03-05", days: 1 })).status, 400);
  assert.equal((await call("POST", "/officer/members/JFB14027/entries", { kind: "vacation", start_date: "2026-03-05", end_date: "2026-03-05", days: 1 })).status, 400, "vacation leave isn't tracked");
  assert.equal((await call("POST", "/officer/members/JFB14027/entries", { kind: "maternity", start_date: "2026-03-05", end_date: "2026-03-05", days: 1 })).status, 400);
  const m = (await call("GET", "/officer/members/JFB14027")).body.member;
  assert.equal(m.full_name, "Kerry-Ann Brown");
  assert.deepEqual(m.entitlements, [{ year: 2026, sick_days: 10, dept_days: 20 }]);
  assert.deepEqual(m.entries, [{ id, kind: "sick", start_date: "2026-03-05", end_date: "2026-03-07", days: 3, certified: true, note: "Cert" }]);
  assert.ok(m.updated_at > before, "updated moves");
  await call("POST", "/officer/members/JFB14027/entries", { id, kind: "sick", start_date: "2026-03-05", end_date: "2026-03-06", days: 1.5 });
  assert.equal((await call("GET", "/officer/members/JFB14027")).body.member.entries[0].days, 1.5);
});

await t("the public: one active member by number, nothing else", async () => {
  const r = await call("GET", "/lookup/%20jfb%2014027", undefined, "");
  assert.equal(r.body.member.full_name, "Kerry-Ann Brown");
  assert.equal(r.body.member.created_at, undefined);
  assert.equal((await call("GET", "/lookup/JFB99999", undefined, "")).body.member, null);
  assert.equal((await call("GET", "/lookup/123", undefined, "")).body.member, null);
  await call("POST", "/officer/members", { original: "JFB14027", emp_no: "JFB14027", full_name: "Kerry-Ann Brown", rank: "F/Fr.", active: false });
  assert.equal((await call("GET", "/lookup/JFB14027", undefined, "")).body.member, null, "inactive is not found");
  await call("POST", "/officer/members", { original: "JFB14027", emp_no: "JFB14027", full_name: "Kerry-Ann Brown", rank: "F/Fr.", active: true });
});

await t("renumbering moves leave and allowances; can't take someone else's number", async () => {
  await call("POST", "/officer/members", { emp_no: "JFB09115", full_name: "Andre Clarke", rank: "Sgt." });
  assert.equal((await call("POST", "/officer/members", { original: "JFB09115", emp_no: "JFB14027", full_name: "Andre Clarke" })).status, 409);
  await call("POST", "/officer/members", { original: "JFB14027", emp_no: "JFB14029", full_name: "Kerry-Ann Brown", rank: "F/Fr." });
  const m = (await call("GET", "/officer/members/JFB14029")).body.member;
  assert.equal(m.entries.length, 1);
  assert.equal(m.entitlements.length, 1);
  assert.equal((await call("GET", "/officer/members/JFB14027")).body.member, null);
  await call("POST", "/officer/members", { original: "JFB14029", emp_no: "JFB14027", full_name: "Kerry-Ann Brown", rank: "F/Fr." });
});

await t("rank allowances and the members who follow them", async () => {
  assert.deepEqual((await call("GET", "/officer/rank-allowances")).body.ranks, {});
  assert.equal((await call("PUT", "/officer/rank-allowances", { ranks: { insp: { sick_days: 1 } } })).status, 400);
  const ranks = { ffr: { sick_days: 10, dept_days: 20 }, sgt: { sick_days: 12, dept_days: 24 } };
  const rows = [{ emp_no: "JFB09115", year: 2026, sick_days: 12, dept_days: 24 }];
  assert.equal((await call("PUT", "/officer/rank-allowances", { ranks, rows })).status, 200);
  assert.deepEqual((await call("GET", "/officer/rank-allowances")).body.ranks, ranks);
  assert.equal((await call("GET", "/officer/members/JFB09115")).body.member.entitlements[0].dept_days, 24);
  // A bad row undoes the table change too.
  assert.equal((await call("PUT", "/officer/rank-allowances", { ranks: {}, rows: [{ emp_no: "JFB0911", year: 2026 }] })).status, 400);
  assert.deepEqual((await call("GET", "/officer/rank-allowances")).body.ranks, ranks);
  assert.equal((await call("POST", "/officer/allowances", { rows: [{ emp_no: "JFB14027", year: 2027, dept_days: 18 }] })).status, 200);
});

await t("a database from before v2.0: vacation leave is never shown, and the clean-up runs", async () => {
  // As the live database was made: vac_days columns and vacation entries.
  await admin.query("alter table entitlements add column vac_days numeric(4,1)");
  await admin.query("alter table rank_allowances add column vac_days numeric(4,1)");
  await admin.query("alter table entries drop constraint entries_kind_check, add constraint entries_kind_check check (kind in ('sick', 'departmental', 'vacation'))");
  await admin.query("update entitlements set vac_days = 15 where emp_no = 'JFB14027'");
  await admin.query("update rank_allowances set vac_days = 18");
  await admin.query("insert into rank_allowances (rank_id, vac_days) values ('lcpl', 18)");
  await admin.query("insert into entries (id, emp_no, kind, start_date, end_date, days) values ('old-vac', 'JFB14027', 'vacation', '2026-01-05', '2026-01-09', 5)");
  const noVacation = (m) => {
    assert.ok(m.entries.length && m.entries.every((e) => e.kind !== "vacation"), JSON.stringify(m.entries));
    assert.ok(m.entitlements.length && m.entitlements.every((e) => !("vac_days" in e)), JSON.stringify(m.entitlements));
  };
  noVacation((await call("GET", "/lookup/JFB14027", undefined, "")).body.member);
  noVacation((await call("GET", "/officer/members/JFB14027")).body.member);
  noVacation((await call("GET", "/officer/members")).body.members.find((x) => x.emp_no === "JFB14027"));
  const ranks = (await call("GET", "/officer/rank-allowances")).body.ranks;
  assert.deepEqual(ranks.ffr, { sick_days: 10, dept_days: 20 });
  assert.deepEqual(ranks.lcpl, { sick_days: null, dept_days: null }, "a rank with only a vacation figure reads as none");
  // Saving still works with the old columns there, and leaves them alone.
  assert.equal((await call("PUT", "/officer/members/JFB14027/allowances/2026", { sick_days: 11, dept_days: 21 })).status, 200);
  const [row] = (await admin.query("select sick_days, dept_days, vac_days from entitlements where emp_no = 'JFB14027' and year = 2026")).rows;
  assert.deepEqual(row, { sick_days: 11, dept_days: 21, vac_days: 15 });
  assert.equal((await call("PUT", "/officer/rank-allowances", { ranks: { ffr: ranks.ffr, sgt: ranks.sgt } })).status, 200);
  // The optional clean-up at the end of schema.sql, exactly as written there.
  const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8").split("\n");
  const from = schema.findIndex((l) => l.startsWith("-- delete from entries where kind = 'vacation'"));
  assert.ok(from > 0, "clean-up block is in schema.sql");
  await admin.query(schema.slice(from).filter((l) => l.startsWith("--")).map((l) => l.replace(/^-- ?/, "")).join("\n"));
  const cols = (await admin.query("select table_name from information_schema.columns where column_name = 'vac_days'")).rows;
  assert.deepEqual(cols, []);
  assert.equal((await admin.query("select count(*)::int n from entries where kind = 'vacation'")).rows[0].n, 0);
  noVacation((await call("GET", "/lookup/JFB14027", undefined, "")).body.member);
  assert.equal((await call("PUT", "/officer/members/JFB14027/allowances/2026", { sick_days: 10, dept_days: 20 })).status, 200);
  await admin.query("delete from rank_allowances where rank_id = 'lcpl'");
});

await t("import is all or nothing", async () => {
  const two = [
    { emp_no: "JFB18007", full_name: "Damion Campbell", rank: "F/Fr.", station: "Buff Bay",
      entitlements: [{ year: 2026, sick_days: 10, dept_days: null }],
      entries: [{ id: "v1", kind: "departmental", start_date: "2026-08-03", end_date: "2026-08-07", days: 5 }] },
    { emp_no: "JFB14027", full_name: "Already Here" },
  ];
  assert.equal((await call("POST", "/officer/import", { members: two })).status, 409);
  assert.equal((await call("GET", "/officer/members/JFB18007")).body.member, null);
  assert.equal((await call("POST", "/officer/import", { members: [two[0]] })).body.added, 1);
  const m = (await call("GET", "/officer/members/JFB18007")).body.member;
  assert.equal(m.entries[0].id, "v1");
  assert.equal(m.entitlements[0].dept_days, null);
});

await t("delete leave, delete a member", async () => {
  const before = (await call("GET", "/officer/members/JFB18007")).body.member.updated_at;
  await new Promise((r) => setTimeout(r, 15));
  await call("DELETE", "/officer/members/JFB18007/entries/v1");
  const m = (await call("GET", "/officer/members/JFB18007")).body.member;
  assert.equal(m.entries.length, 0);
  assert.ok(m.updated_at > before);
  await call("DELETE", "/officer/members/JFB18007");
  assert.equal((await call("GET", "/officer/members/JFB18007")).body.member, null);
  assert.equal((await admin.query("select count(*)::int n from entitlements where emp_no = 'JFB18007'")).rows[0].n, 0);
  const all = (await call("GET", "/officer/members")).body.members.map((x) => x.full_name);
  assert.deepEqual(all, ["Andre Clarke", "Kerry-Ann Brown"]);
});

await t("the change log: who changed whose leave, and when", async () => {
  assert.equal((await call("GET", "/officer/log", undefined, "")).status, 401);
  // Set up by the API on a database from before v2.4, every member with their own id.
  const [ids] = (await admin.query("select count(*)::int n, count(distinct uid)::int u from members")).rows;
  assert.ok(ids.n > 0 && ids.u === ids.n, JSON.stringify(ids));
  const all = (await call("GET", "/officer/log?limit=200")).body;
  assert.equal(all.more, false);
  const log = all.entries;
  assert.ok(log.every((e) => e.officer === "officer@example.com" && e.at), "every change says who and when");
  assert.deepEqual(log.map((e) => e.id), [...log.map((e) => e.id)].sort((a, b) => b - a), "newest first");
  const said = (action, re) => {
    const e = log.find((x) => x.action === action && re.test(x.summary));
    assert.ok(e, `no ${action} matching ${re}:\n${log.map((x) => `${x.action}: ${x.summary}`).join("\n")}`);
    return e;
  };
  const added = said("member.add", /^Added Kerry-Ann Brown \(JFB14027\).*Port Antonio$/);
  assert.deepEqual([added.emp_no, added.member_name], ["JFB14027", "Kerry-Ann Brown"]);
  said("allowance", /^Allowance for 2026 set: S 10 · D 20$/);
  said("leave.add", /^Added sick leave, 5–7 Mar 2026 \(3 days, medical cert\.\), note “Cert”$/);
  said("leave.edit", /^Changed sick leave, 5–7 Mar 2026 .* → sick leave, 5–6 Mar 2026 \(1\.5 days\), note removed$/);
  said("member.edit", /made inactive$/);
  said("member.edit", /made active$/);
  assert.equal(said("member.edit", /number JFB14027 → JFB14029/).emp_no, "JFB14029");
  assert.ok(!log.some((e) => /→ JFB14027/.test(e.summary) && e.member_name === "Andre Clarke"), "a refused change isn't logged");
  assert.equal(said("rank-allowances", /^Rank allowances: /).emp_no, null);
  said("allowance", /^Allowance for 2026: S – · D – → S 12 · D 24 \(rank allowance changed\)$|^Allowance for 2026 set: S 12 · D 24 \(rank allowance changed\)$/);
  said("allowance", /^Allowance for 2027 set: S – · D 18 \(given out by rank\)$/);
  said("member.import", /^Added Damion Campbell \(JFB18007\).* by import, with 1 allowance and 1 leave entry$/);
  said("leave.delete", /^Deleted departmental leave, 3–7 Aug 2026 \(5 days\)$/);
  said("member.delete", /^Deleted Damion Campbell \(JFB18007\) and all their leave \(0 entries\)$/);

  // One member's history follows them through a new number, and only theirs.
  const mine = (await call("GET", "/officer/log?member=jfb14027")).body.entries;
  assert.ok(mine.length >= 8 && mine.every((e) => e.member_name === "Kerry-Ann Brown"), JSON.stringify(mine));
  assert.ok(mine.some((e) => e.emp_no === "JFB14029"), "includes what was done under the other number");
  assert.deepEqual((await call("GET", "/officer/log?member=JFB18007")).body.entries, [], "a deleted member has no record to open");
  assert.equal((await call("GET", "/officer/log?member=JFB1")).status, 400);

  // Nothing changed, nothing logged; a refused change, nothing logged.
  const count = async () => (await admin.query("select count(*)::int n from change_log")).rows[0].n;
  const n0 = await count();
  await call("PUT", "/officer/members/JFB14027/allowances/2026", { sick_days: 10, dept_days: 20 });
  const m = (await call("GET", "/officer/members/JFB14027")).body.member;
  await call("POST", "/officer/members", { original: m.emp_no, emp_no: m.emp_no, full_name: m.full_name, rank: m.rank, station: m.station, active: m.active });
  const e = m.entries[0];
  await call("POST", `/officer/members/${m.emp_no}/entries`, e);
  assert.equal((await call("PUT", "/officer/rank-allowances", { ranks: {}, rows: [{ emp_no: "JFB0911", year: 2026 }] })).status, 400);
  assert.equal(await count(), n0);
  await call("POST", `/officer/members/${m.emp_no}/entries`, { ...e, note: "Seen by Dr Reid" });
  const [last] = (await call("GET", "/officer/log?limit=1")).body.entries;
  assert.equal(last.summary, "Changed the note on sick leave, 5–6 Mar 2026 (1.5 days): “Seen by Dr Reid”");

  // A page at a time.
  const p1 = (await call("GET", "/officer/log?limit=3")).body;
  assert.equal(p1.entries.length, 3);
  assert.equal(p1.more, true);
  const p2 = (await call("GET", `/officer/log?limit=3&before=${p1.entries[2].id}`)).body;
  assert.ok(p2.entries[0].id < p1.entries[2].id);
  assert.deepEqual([...p1.entries, ...p2.entries].map((x) => x.id), (await call("GET", "/officer/log?limit=6")).body.entries.map((x) => x.id));
});

await t("the nominal roll: the list follows it, and a change keeps a member's place", async () => {
  const add = (emp_no, full_name, roll_order) => call("POST", "/officer/members", { emp_no, full_name, rank: "F/Fr.", station: "", roll_order });
  assert.equal((await add("JFB24511", "Simoya McGann", 79)).status, 200);
  assert.equal((await add("JFB95125", "Andrew Wildman", "1")).status, 200);
  assert.equal((await add("JFB16091", "Rippon Marshall", 43)).status, 200);
  assert.equal((await add("JFB16092", "Not On Roll", "")).status, 200);
  assert.equal((await add("JFB16093", "Bad Place", "2.5")).status, 400);
  assert.equal((await add("JFB16093", "Bad Place", 0)).status, 400);
  const order = async () => (await call("GET", "/officer/members")).body.members.map((m) => [m.emp_no, m.roll_order]);
  const roll = (await order()).filter(([, r]) => r != null);
  assert.deepEqual(roll, [["JFB95125", 1], ["JFB16091", 43], ["JFB24511", 79]], "down the roll first");
  assert.deepEqual((await order()).at(-1)[1], null, "anyone not on the roll after");
  // An older copy of the app that doesn't send roll_order keeps the place.
  await call("POST", "/officer/members", { original: "JFB16091", emp_no: "JFB16091", full_name: "Rippon Marshall", rank: "Sgt.", station: "Port Antonio" });
  assert.equal((await call("GET", "/officer/members/JFB16091")).body.member.roll_order, 43);
  // Moving and clearing it is logged.
  await call("POST", "/officer/members", { original: "JFB16091", emp_no: "JFB16091", full_name: "Rippon Marshall", rank: "Sgt.", station: "Port Antonio", roll_order: 20 });
  assert.equal((await call("GET", "/officer/members/JFB16091")).body.member.roll_order, 20);
  assert.equal((await call("GET", "/officer/log?limit=1")).body.entries[0].summary, "Changed details: place on the roll 43 → 20");
  await call("POST", "/officer/members", { original: "JFB16091", emp_no: "JFB16091", full_name: "Rippon Marshall", rank: "Sgt.", station: "Port Antonio", roll_order: "" });
  assert.equal((await call("GET", "/officer/members/JFB16091")).body.member.roll_order, null);
  // Import carries it too.
  assert.equal((await call("POST", "/officer/import", { members: [{ emp_no: "JFB90186", full_name: "Everol Brown", rank: "Asst. Supt.", roll_order: 2 }] })).status, 200);
  assert.equal((await call("GET", "/officer/members/JFB90186")).body.member.roll_order, 2);
  // The public lookup doesn't need it, but it's harmless there.
  for (const e of ["JFB24511", "JFB95125", "JFB16091", "JFB16092", "JFB90186"]) await call("DELETE", `/officer/members/${e}`);
});

await t("civilian staff: ENO numbers and job titles", async () => {
  assert.equal((await call("POST", "/officer/members", { emp_no: "ENO/5682", full_name: "Shennel Carpenter", rank: "Secretary", station: "", roll_order: 80 })).status, 200);
  const m = (await call("GET", "/officer/members/ENO5682")).body.member;
  assert.equal(m.emp_no, "ENO5682");
  assert.equal(m.rank, "Secretary");
  assert.equal((await call("POST", "/officer/members", { emp_no: "ENO568", full_name: "Too Short", rank: "", station: "" })).status, 400);
  assert.equal((await call("POST", "/officer/import", { members: [{ emp_no: "ENO/1239", full_name: "Javon Thaxter", rank: "part time cook", roll_order: 86 }] })).status, 200);
  for (const e of ["ENO5682", "ENO1239"]) await call("DELETE", `/officer/members/${e}`);
});

await t("leave can't count more days than its dates cover, but a backup with such leave still restores", async () => {
  await call("POST", "/officer/members", { emp_no: "JFB11028", full_name: "Garfield McKenzie", rank: "L/Cpl.", station: "" });
  const one = { kind: "sick", start_date: "2026-12-09", end_date: "2026-12-09" };
  assert.equal((await call("POST", "/officer/members/JFB11028/entries", { ...one, days: 10 })).status, 400);
  assert.equal((await call("POST", "/officer/members/JFB11028/entries", { ...one, days: 0.5 })).status, 200);
  await call("DELETE", "/officer/members/JFB11028");
  const r = await call("POST", "/officer/import", { members: [{ emp_no: "JFB11028", full_name: "Garfield McKenzie", rank: "L/Cpl.",
    entries: [{ id: "old1", ...one, days: 10 }] }] });
  assert.equal(r.status, 200);
  await call("DELETE", "/officer/members/JFB11028");
});

let aspToken = "";
await t("roles: each kept to its own part; an account needs a role", async () => {
  await assert.rejects(admin.query("insert into officers (email, pass_hash) values ('norole@example.com', crypt('x', gen_salt('bf', 4)))"),
    /null value in column "role"/, "an account added without a role is refused, not made a leave officer");
  await assert.rejects(admin.query("insert into officers (email, pass_hash, role) values ('bad@example.com', 'x', 'admin')"), /officers_role_check/);
  await admin.query(`insert into officers (email, pass_hash, role, name) values
    ('asp@example.com', crypt('asp-pass-123', gen_salt('bf', 4)), 'asupt', 'Asst. Supt. E. Brown'),
    ('asp2@example.com', crypt('asp-pass-456', gen_salt('bf', 4)), 'asupt', null),
    ('supt@example.com', crypt('supt-pass-123', gen_salt('bf', 4)), 'supt', 'Supt. A. Wildman')`);
  const signIn = async (email, password) => (await call("POST", "/auth/sign-in", { email, password }, "")).body;
  const asp = await signIn("asp@example.com", "asp-pass-123");
  assert.deepEqual([asp.email, asp.role, asp.name], ["asp@example.com", "asupt", "Asst. Supt. E. Brown"]);
  aspToken = asp.token;
  const supt = (await signIn("supt@example.com", "supt-pass-123")).token;
  assert.deepEqual((await call("GET", "/auth/me", undefined, aspToken)).body, { email: "asp@example.com", role: "asupt", name: "Asst. Supt. E. Brown" });
  assert.deepEqual((await call("GET", "/auth/me")).body, { email: "officer@example.com", role: "officer", name: null });
  assert.equal((await call("GET", "/auth/me", undefined, "")).status, 401);
  const refused = [
    [aspToken, ["/officer/members", "/officer/me", "/officer/requests", "/officer/log", "/officer/rank-allowances", "/supt/members", "/supt/log", "/supt/requests"]],
    [supt, ["/officer/members", "/officer/me", "/officer/log", "/asupt/members", "/asupt/requests"]],
    [token, ["/asupt/members", "/asupt/requests", "/supt/members"]],
  ];
  for (const [tok, paths] of refused) for (const p of paths) assert.equal((await call("GET", p, undefined, tok)).status, 403, p);
  // No way to change a record except as the leave officer.
  const writes = [
    ["POST", "/officer/members", { emp_no: "JFB55555", full_name: "Sneaky" }],
    ["PUT", "/officer/members/JFB14027/allowances/2026", { sick_days: 99, dept_days: 99 }],
    ["POST", "/officer/members/JFB14027/entries", { kind: "departmental", start_date: "2026-05-04", end_date: "2026-05-04", days: 1 }],
    ["DELETE", "/officer/members/JFB14027"],
    ["POST", "/officer/import", { members: [] }],
    ["PUT", "/officer/rank-allowances", { ranks: {} }],
    ["POST", "/officer/requests/1/approve", {}],
  ];
  for (const tok of [aspToken, supt]) for (const [m, p, b] of writes) assert.equal((await call(m, p, b, tok)).status, 403, `${m} ${p}`);
  assert.equal((await call("POST", "/asupt/requests", { emp_no: "JFB14027", start_date: "2026-05-04", end_date: "2026-05-04", days: 1 }, supt)).status, 403);
  for (const p of ["/asupt/requests", "/supt/requests"])
    assert.equal((await call("POST", p, { emp_no: "JFB14027", start_date: "2026-05-04", end_date: "2026-05-04", days: 1 })).status, 403, "the leave officer adds leave directly");
  assert.equal((await call("POST", "/supt/requests", { emp_no: "JFB14027", start_date: "2026-05-04", end_date: "2026-05-04", days: 1 }, aspToken)).status, 403, "each under their own role");
  assert.equal((await call("GET", "/supt/requests/mine", undefined, aspToken)).status, 403);
  assert.equal((await call("POST", "/supt/requests", { emp_no: "JFB14027", start_date: "2026-05-04", end_date: "2026-05-04", days: 1 }, "")).status, 401);
  assert.equal((await call("GET", "/officer/members/JFB14027")).body.member.full_name, "Kerry-Ann Brown", "nothing was changed");

  // A role change counts at once, without signing in again.
  await admin.query("update officers set role = 'supt' where email = 'asp@example.com'");
  assert.equal((await call("GET", "/asupt/members", undefined, aspToken)).status, 403);
  assert.equal((await call("GET", "/supt/members", undefined, aspToken)).status, 200);
  await admin.query("update officers set role = 'asupt' where email = 'asp@example.com'");
});

await t("granted leave: an Assistant Superintendent grants it, the leave officer approves it or doesn't", async () => {
  const asp2 = (await call("POST", "/auth/sign-in", { email: "asp2@example.com", password: "asp-pass-456" }, "")).body.token;
  const supt = (await call("POST", "/auth/sign-in", { email: "supt@example.com", password: "supt-pass-123" }, "")).body.token;
  // Active members, departmental leave only: no sick leave, sick allowances, certificates or notes.
  const list = (await call("GET", "/asupt/members", undefined, aspToken)).body.members;
  assert.deepEqual(list.map((m) => m.emp_no).sort(), ["JFB09115", "JFB14027"]);
  assert.ok(!/sick|note|certified|Dr Reid/i.test(JSON.stringify(list)), JSON.stringify(list));
  assert.deepEqual(list.find((m) => m.emp_no === "JFB14027").entitlements.find((e) => e.year === 2026), { year: 2026, dept_days: 20 });

  const g = { emp_no: "14027", start_date: "2026-05-04", end_date: "2026-05-06", days: 3, note: " Family  matter " };
  assert.equal((await call("POST", "/asupt/requests", { ...g, kind: "sick" }, aspToken)).status, 400, "departmental only");
  assert.equal((await call("POST", "/asupt/requests", { ...g, days: 4 }, aspToken)).status, 400, "no more days than the dates");
  assert.equal((await call("POST", "/asupt/requests", { ...g, end_date: "2026-05-01" }, aspToken)).status, 400);
  assert.equal((await call("POST", "/asupt/requests", { ...g, emp_no: "JFB99999" }, aspToken)).status, 404);
  await call("POST", "/officer/members", { original: "JFB09115", emp_no: "JFB09115", full_name: "Andre Clarke", rank: "Sgt.", active: false });
  assert.equal((await call("POST", "/asupt/requests", { ...g, emp_no: "JFB09115" }, aspToken)).status, 404, "not for an inactive member");
  assert.deepEqual((await call("GET", "/asupt/members", undefined, aspToken)).body.members.map((m) => m.emp_no), ["JFB14027"]);
  await call("POST", "/officer/members", { original: "JFB09115", emp_no: "JFB09115", full_name: "Andre Clarke", rank: "Sgt.", active: true });

  const before = (await call("GET", "/officer/members/JFB14027")).body.member;
  const sent = await call("POST", "/asupt/requests", g, aspToken);
  assert.equal(sent.status, 200);
  const id = sent.body.id;
  const after = (await call("GET", "/officer/members/JFB14027")).body.member;
  assert.deepEqual(after.entries, before.entries, "not on the record until it's approved");
  assert.equal(after.updated_at, before.updated_at, "and the member's updated date stays");
  assert.equal((await call("GET", "/lookup/JFB14027", undefined, "")).body.member.entries.length, before.entries.length, "the member doesn't see it yet");
  const pending = (await call("GET", "/asupt/members", undefined, asp2)).body.members.find((m) => m.emp_no === "JFB14027").pending;
  assert.deepEqual(pending, [{ id, start_date: "2026-05-04", end_date: "2026-05-06", days: 3, granted_name: "Asst. Supt. E. Brown" }], "other Assistant Superintendents see it waiting");
  const [w] = (await call("GET", "/officer/requests")).body.grants;
  assert.deepEqual(
    [w.id, w.emp_no, w.member_name, w.kind, w.days, w.note, w.status, w.granted_name, w.granted_email],
    [id, "JFB14027", "Kerry-Ann Brown", "departmental", 3, "Family matter", "pending", "Asst. Supt. E. Brown", "asp@example.com"]);
  assert.deepEqual((await call("GET", "/supt/requests", undefined, supt)).body.grants.map((x) => x.id), [id], "the Superintendent sees what's waiting");

  // Withdrawn: only by whoever granted it, only while it waits.
  const id2 = (await call("POST", "/asupt/requests", { emp_no: "JFB14027", start_date: "2026-07-06", end_date: "2026-07-06", days: 1 }, asp2)).body.id;
  assert.equal((await call("GET", "/officer/requests")).body.grants.find((x) => x.id === id2).granted_name, "asp2@example.com", "no name: their email");
  assert.equal((await call("DELETE", `/asupt/requests/${id2}`, undefined, aspToken)).status, 404, "not someone else's");
  assert.equal((await call("DELETE", `/asupt/requests/${id2}`, undefined, asp2)).status, 200);
  assert.equal((await call("DELETE", `/asupt/requests/${id2}`, undefined, asp2)).status, 409);
  assert.equal((await call("POST", `/officer/requests/${id2}/approve`, {})).status, 409, "a withdrawn grant can't be approved");
  assert.equal((await call("POST", "/officer/requests/abc/approve", {})).status, 404);
  assert.equal((await call("POST", "/officer/requests/999999/approve", {})).status, 404);

  // Approved: on the record now, once only.
  const ap = await call("POST", `/officer/requests/${id}/approve`, {});
  assert.equal(ap.status, 200);
  const m = (await call("GET", "/officer/members/JFB14027")).body.member;
  assert.deepEqual(m.entries.find((e) => e.id === ap.body.entry_id),
    { id: ap.body.entry_id, kind: "departmental", start_date: "2026-05-04", end_date: "2026-05-06", days: 3, certified: false, note: "Granted by Asst. Supt. E. Brown." });
  assert.ok(m.updated_at > after.updated_at, "the member's updated date moves");
  assert.ok((await call("GET", "/lookup/JFB14027", undefined, "")).body.member.entries.some((e) => e.id === ap.body.entry_id), "the member sees it");
  assert.equal((await call("POST", `/officer/requests/${id}/approve`, {})).status, 409, "only once");
  assert.equal((await call("POST", `/officer/requests/${id}/reject`, { reason: "No" })).status, 409);
  assert.equal((await call("DELETE", `/asupt/requests/${id}`, undefined, aspToken)).status, 409, "can't be withdrawn once approved");
  assert.equal((await call("GET", "/asupt/members", undefined, aspToken)).body.members.find((x) => x.emp_no === "JFB14027").pending.length, 0);

  // Not approved: needs a reason, which goes back to them; nothing goes on the record.
  const id3 = (await call("POST", "/asupt/requests", { emp_no: "JFB14027", start_date: "2026-08-10", end_date: "2026-08-11", days: 2 }, aspToken)).body.id;
  assert.equal((await call("POST", `/officer/requests/${id3}/reject`, { reason: "  " })).status, 400);
  assert.equal((await call("POST", `/officer/requests/${id3}/reject`, { reason: "Clashes with the roster" })).status, 200);
  assert.equal((await call("GET", "/officer/members/JFB14027")).body.member.entries.length, m.entries.length);
  assert.deepEqual((await call("GET", "/asupt/requests", undefined, aspToken)).body.grants.map((x) => [x.id, x.status, x.reason]),
    [[id3, "rejected", "Clashes with the roster"], [id, "approved", null]], "their own grants, newest first, with what became of them");
  assert.deepEqual((await call("GET", "/asupt/requests", undefined, asp2)).body.grants.map((x) => x.status), ["withdrawn"], "and only theirs");
  assert.deepEqual((await call("GET", "/officer/requests")).body.grants, []);
  assert.deepEqual((await call("GET", "/officer/requests?status=decided")).body.grants.map((x) => [x.id, x.status, x.decided_by]),
    [[id3, "rejected", "officer@example.com"], [id, "approved", "officer@example.com"], [id2, "withdrawn", "asp2@example.com"]]);

  // The change log: who granted it, who approved it or didn't, and when.
  const log = (await call("GET", "/officer/log?member=JFB14027&limit=6")).body.entries.map((e) => `${e.officer}: ${e.summary}`);
  assert.deepEqual(log, [
    "officer@example.com: Didn't approve departmental leave, 10–11 Aug 2026 (2 days), granted by Asst. Supt. E. Brown: “Clashes with the roster”",
    "asp@example.com: Granted departmental leave, 10–11 Aug 2026 (2 days), for the leave officer to approve",
    "officer@example.com: Approved departmental leave, 4–6 May 2026 (3 days), granted by Asst. Supt. E. Brown",
    "asp2@example.com: Withdrew the grant of departmental leave, 6 Jul 2026 (1 day)",
    "asp2@example.com: Granted departmental leave, 6 Jul 2026 (1 day), for the leave officer to approve",
    "asp@example.com: Granted departmental leave, 4–6 May 2026 (3 days), for the leave officer to approve",
  ]);
  // The Superintendent reads everything: the log, and every member's leave, sick leave too.
  assert.equal((await call("GET", "/supt/log?limit=1", undefined, supt)).body.entries[0].summary, log[0].split(": ").slice(1).join(": "));
  const all = (await call("GET", "/supt/members", undefined, supt)).body.members;
  assert.ok(all.find((x) => x.emp_no === "JFB14027").entries.some((e) => e.kind === "sick"));

  // A member's new number takes their grants with them; an account that's
  // removed is signed out, and the grants it made stay.
  const id4 = (await call("POST", "/asupt/requests", { emp_no: "JFB09115", start_date: "2026-09-01", end_date: "2026-09-01", days: 1 }, asp2)).body.id;
  await call("POST", "/officer/members", { original: "JFB09115", emp_no: "JFB09118", full_name: "Andre Clarke", rank: "Sgt." });
  assert.equal((await call("GET", "/officer/requests")).body.grants.find((x) => x.id === id4).emp_no, "JFB09118");
  await admin.query("delete from officers where email = 'asp2@example.com'");
  assert.equal((await call("GET", "/asupt/members", undefined, asp2)).status, 401);
  assert.equal((await call("GET", "/officer/requests")).body.grants.find((x) => x.id === id4).granted_name, "asp2@example.com");
  assert.equal((await call("POST", `/officer/requests/${id4}/approve`, {})).status, 200);
  assert.equal((await call("GET", "/officer/members/JFB09118")).body.member.entries[0].note, "Granted by asp2@example.com.");
  await call("POST", "/officer/members", { original: "JFB09118", emp_no: "JFB09115", full_name: "Andre Clarke", rank: "Sgt." });
});

await t("the Superintendent grants departmental leave too (v4.1); only the leave officer approves it", async () => {
  const signIn = async (email, password) => (await call("POST", "/auth/sign-in", { email, password }, "")).body.token;
  const supt = await signIn("supt@example.com", "supt-pass-123");
  const g = { emp_no: "JFB14027", start_date: "2026-03-23", end_date: "2026-03-25", days: 3, note: "Course" };
  assert.equal((await call("POST", "/supt/requests", { ...g, kind: "sick" }, supt)).status, 400, "departmental only");
  assert.equal((await call("POST", "/supt/requests", { ...g, days: 4 }, supt)).status, 400);
  assert.equal((await call("POST", "/supt/requests", { ...g, emp_no: "JFB99999" }, supt)).status, 404);

  const before = (await call("GET", "/officer/members/JFB14027")).body.member;
  const sent = await call("POST", "/supt/requests", g, supt);
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  const id = sent.body.id;
  // It waits, like anyone's: not on the record, and the Superintendent can't put it there.
  assert.deepEqual((await call("GET", "/officer/members/JFB14027")).body.member, before, "nothing on the record yet");
  assert.deepEqual((await call("GET", "/lookup/JFB14027", undefined, "")).body.member.entries.length, before.entries.length);
  for (const [m, p, b] of [["POST", `/officer/requests/${id}/approve`, {}], ["POST", `/officer/requests/${id}/reject`, { reason: "No" }],
    ["POST", "/officer/members/JFB14027/entries", { kind: "departmental", start_date: g.start_date, end_date: g.end_date, days: 3 }]])
    for (const tok of [supt, aspToken]) assert.equal((await call(m, p, b, tok)).status, 403, `${m} ${p}: the leave officer only`);
  for (const p of [`/supt/requests/${id}/approve`, `/supt/requests/${id}/reject`]) assert.equal((await call("POST", p, { reason: "x" }, supt)).status, 404, "no such way in");
  const [w] = (await call("GET", "/officer/requests")).body.grants;
  assert.deepEqual([w.id, w.granted_name, w.granted_email, w.status, w.note], [id, "Supt. A. Wildman", "supt@example.com", "pending", "Course"]);
  assert.deepEqual((await call("GET", "/supt/requests/mine", undefined, supt)).body.grants.map((x) => x.id), [id], "their own grants");
  assert.ok((await call("GET", "/asupt/members", undefined, aspToken)).body.members.find((m) => m.emp_no === "JFB14027").pending.some((p) => p.id === id), "Assistant Superintendents see it waiting");

  // Withdrawn only by whoever granted it.
  assert.equal((await call("DELETE", `/asupt/requests/${id}`, undefined, aspToken)).status, 404, "not another's");
  const theirs = (await call("POST", "/asupt/requests", { ...g, start_date: "2026-03-30", end_date: "2026-03-30", days: 1 }, aspToken)).body.id;
  assert.equal((await call("DELETE", `/supt/requests/${theirs}`, undefined, supt)).status, 404, "nor the Superintendent an Assistant Superintendent's");
  assert.equal((await call("DELETE", `/asupt/requests/${theirs}`, undefined, aspToken)).status, 200);
  const id2 = (await call("POST", "/supt/requests", { ...g, start_date: "2026-03-31", end_date: "2026-03-31", days: 1 }, supt)).body.id;
  assert.equal((await call("DELETE", `/supt/requests/${id2}`, undefined, supt)).status, 200);

  const ap = await call("POST", `/officer/requests/${id}/approve`, {});
  assert.equal(ap.status, 200);
  assert.equal((await call("GET", "/officer/members/JFB14027")).body.member.entries.find((e) => e.id === ap.body.entry_id).note, "Granted by Supt. A. Wildman.");
  assert.equal((await call("DELETE", `/supt/requests/${id}`, undefined, supt)).status, 409, "too late to withdraw");
  assert.deepEqual((await call("GET", "/supt/requests/mine", undefined, supt)).body.grants.map((x) => [x.id, x.status]), [[id2, "withdrawn"], [id, "approved"]]);
  const log = (await call("GET", "/officer/log?member=JFB14027&limit=10")).body.entries.map((e) => `${e.officer}: ${e.summary}`);
  assert.equal(log[0], "officer@example.com: Approved departmental leave, 23–25 Mar 2026 (3 days), granted by Supt. A. Wildman");
  assert.ok(log.includes("supt@example.com: Granted departmental leave, 23–25 Mar 2026 (3 days), for the leave officer to approve")
    && log.includes("supt@example.com: Withdrew the grant of departmental leave, 31 Mar 2026 (1 day)"), log.join("\n"));
  // Put back as it was for the tests below.
  assert.equal((await call("DELETE", `/officer/members/JFB14027/entries/${ap.body.entry_id}`)).status, 200);
  await admin.query("delete from leave_requests where id = any($1)", [[id, id2, theirs]]);
});

await t("remarks: staff only, each role where it may, kept with the leave, deleted only by whoever wrote them", async () => {
  const supt = (await call("POST", "/auth/sign-in", { email: "supt@example.com", password: "supt-pass-123" }, "")).body.token;
  const add = (base, b, tok) => call("POST", `/${base}/remarks`, b, tok);
  const before = (await call("GET", "/officer/members/JFB14027")).body.member;
  const sick = before.entries.find((e) => e.kind === "sick");
  const andre = (await call("GET", "/officer/members/JFB09115")).body.member.entries[0];

  // The leave officer: on the member's page and on a spell of leave.
  const r1 = await add("officer", { emp_no: "14027", body: "  Spoke to her  about\r\n\r\n\r\nthe pattern.  " });
  assert.equal(r1.status, 200);
  assert.deepEqual([r1.body.remark.body, r1.body.remark.author_role, r1.body.remark.author_name, r1.body.remark.entry_id, r1.body.remark.request_id],
    ["Spoke to her about\n\nthe pattern.", "officer", "officer@example.com", null, null], "tidied, line breaks kept; no name: their email");
  const r2 = (await add("officer", { emp_no: "JFB14027", entry_id: sick.id, body: "Cert seen." })).body.remark;
  assert.deepEqual([r2.entry_id, r2.request_id], [sick.id, null]);
  assert.equal((await add("officer", { emp_no: "JFB14027", body: " \n " })).status, 400, "empty");
  assert.equal((await add("officer", { emp_no: "JFB14027", body: "x".repeat(1001) })).status, 400, "too long");
  assert.equal((await add("officer", { emp_no: "JFB14027", entry_id: "nope", body: "x" })).status, 404);
  assert.equal((await add("officer", { emp_no: "JFB14027", entry_id: andre.id, body: "x" })).status, 404, "not someone else's leave");
  assert.equal((await add("officer", { emp_no: "JFB99999", body: "x" })).status, 404);
  assert.equal((await add("officer", { emp_no: "123", body: "x" })).status, 400);

  // The Superintendent: anywhere too, the one thing they can add.
  const r3 = (await add("supt", { emp_no: "JFB14027", body: "Noted." }, supt)).body.remark;
  assert.deepEqual([r3.author_role, r3.author_name, r3.author_email], ["supt", "Supt. A. Wildman", "supt@example.com"]);
  assert.equal((await add("officer", { emp_no: "JFB14027", body: "x" }, supt)).status, 403, "only under their own role");

  // An Assistant Superintendent: on their own grants, nowhere else.
  assert.equal((await add("asupt", { emp_no: "JFB14027", body: "x" }, aspToken)).status, 403);
  assert.equal((await add("asupt", { emp_no: "JFB14027", entry_id: sick.id, body: "x" }, aspToken)).status, 403);
  const theirs = (await call("GET", "/asupt/requests", undefined, aspToken)).body.grants;
  const rejected = theirs.find((g) => g.status === "rejected"), approved = theirs.find((g) => g.status === "approved");
  assert.equal((await add("asupt", { emp_no: "JFB14027", request_id: rejected.id, body: "Moved it to September." }, aspToken)).status, 200);
  const onApproved = (await add("asupt", { emp_no: "JFB14027", request_id: approved.id, body: "Thanks." }, aspToken)).body.remark;
  const approvedEntry = before.entries.find((e) => e.note === "Granted by Asst. Supt. E. Brown.");
  assert.deepEqual([onApproved.request_id, onApproved.entry_id], [approved.id, approvedEntry.id], "a remark on an approved grant is on its leave too");
  const [{ id: others }] = (await admin.query("select id::int from leave_requests where emp_no = 'JFB09115'")).rows;
  assert.equal((await add("asupt", { emp_no: "JFB09115", request_id: others, body: "x" }, aspToken)).status, 404, "not another's grant");
  assert.equal((await add("asupt", { emp_no: "JFB09115", request_id: rejected.id, body: "x" }, aspToken)).status, 404, "a grant goes with its member");

  // A grant's remarks: with the grant everywhere, and carried to the leave when it's approved.
  const id5 = (await call("POST", "/asupt/requests", { emp_no: "JFB14027", start_date: "2026-10-05", end_date: "2026-10-06", days: 2 }, aspToken)).body.id;
  await add("asupt", { emp_no: "JFB14027", request_id: id5, body: "Cover arranged." }, aspToken);
  await add("officer", { emp_no: "JFB14027", request_id: id5, body: "Checking the roster." });
  const waiting = (await call("GET", "/officer/requests")).body.grants.find((g) => g.id === id5);
  assert.deepEqual(waiting.remarks.map((r) => `${r.author_role}: ${r.body}`), ["asupt: Cover arranged.", "officer: Checking the roster."]);
  assert.equal((await call("GET", "/supt/requests", undefined, supt)).body.grants.find((g) => g.id === id5).remarks.length, 2);
  const { entry_id } = (await call("POST", `/officer/requests/${id5}/approve`, {})).body;
  const u0 = (await call("GET", "/officer/members/JFB14027")).body.member.updated_at;
  const r6 = (await add("officer", { emp_no: "JFB14027", entry_id, body: "On the roster now." })).body.remark;
  assert.equal(r6.request_id, id5, "a remark on leave that came from a grant shows on the grant too");
  assert.deepEqual((await call("GET", "/asupt/requests", undefined, aspToken)).body.grants.find((g) => g.id === id5).remarks.map((r) => [r.body, r.entry_id]),
    [["Cover arranged.", entry_id], ["Checking the roster.", entry_id], ["On the roster now.", entry_id]], "so whoever granted it sees what was said");

  // All of a member's remarks: the leave officer and the Superintendent.
  const all = (await call("GET", "/officer/members/JFB14027/remarks")).body.remarks;
  assert.equal(all.length, 8);
  assert.deepEqual(all[0], { ...r1.body.remark }, "oldest first, as saved");
  assert.equal((await call("GET", "/supt/members/JFB14027/remarks", undefined, supt)).body.remarks.length, 8);
  assert.equal((await call("GET", "/officer/members/JFB14027/remarks", undefined, aspToken)).status, 403);
  // Assistant Superintendents read those on the member's page and their departmental leave, not sick leave's.
  const aspSees = (await call("GET", "/asupt/members/JFB14027/remarks", undefined, aspToken)).body.remarks.map((r) => r.body);
  assert.deepEqual(aspSees, ["Spoke to her about\n\nthe pattern.", "Noted.", "Thanks.", "Cover arranged.", "Checking the roster.", "On the roster now."],
    "no “Cert seen.” (sick leave) or “Moved it to September.” (a grant turned down)");
  assert.equal((await call("GET", "/asupt/members/JFB14027/remarks", undefined, supt)).status, 403, "only under their own role");
  assert.equal((await call("GET", "/supt/members/JFB14027/remarks", undefined, aspToken)).status, 403);
  // Never public, never to the Assistant Superintendents' member list.
  const pub = JSON.stringify((await call("GET", "/lookup/JFB14027", undefined, "")).body);
  const aspList = JSON.stringify((await call("GET", "/asupt/members", undefined, aspToken)).body);
  for (const text of ["Spoke to her", "Cert seen", "Noted.", "remark"]) { // the list itself carries none
    assert.ok(!pub.includes(text), `public: ${text}`);
    assert.ok(!aspList.includes(text), `ASP list: ${text}`);
  }
  assert.equal((await call("GET", "/officer/members/JFB14027")).body.member.updated_at, u0, "a remark doesn't move the member's updated date: they never see it");
  await call("POST", "/officer/members", { original: "JFB14027", emp_no: "JFB14027", full_name: before.full_name, rank: before.rank, station: before.station, active: false });
  assert.equal((await call("GET", "/asupt/members/JFB14027/remarks", undefined, aspToken)).status, 404, "nor for an inactive member");
  await call("POST", "/officer/members", { original: "JFB14027", emp_no: "JFB14027", full_name: before.full_name, rank: before.rank, station: before.station, active: true });

  // Deleted only by whoever wrote it.
  assert.equal((await call("DELETE", `/officer/remarks/${r3.id}`)).status, 404, "not the leave officer, for someone else's");
  assert.equal((await call("DELETE", `/supt/remarks/${r3.id}`, undefined, supt)).status, 200);
  assert.equal((await call("DELETE", `/supt/remarks/${r3.id}`, undefined, supt)).status, 404, "once");
  assert.equal((await call("DELETE", "/officer/remarks/abc")).status, 404);

  // The change log: who remarked on what, and what they said.
  const log = (await call("GET", "/officer/log?member=JFB14027&limit=30")).body.entries.map((e) => `${e.officer}: ${e.summary}`);
  for (const want of [
    "supt@example.com: Deleted a remark: “Noted.”",
    "officer@example.com: Remark on departmental leave, 5–6 Oct 2026 (2 days): “On the roster now.”",
    "officer@example.com: Remark on the grant of departmental leave, 5–6 Oct 2026 (2 days): “Checking the roster.”",
    "asp@example.com: Remark on the grant of departmental leave, 10–11 Aug 2026 (2 days): “Moved it to September.”",
    "asp@example.com: Remark on departmental leave, 4–6 May 2026 (3 days): “Thanks.”",
    "officer@example.com: Remark: “Spoke to her about the pattern.”",
  ]) assert.ok(log.includes(want), `${want}\n${log.join("\n")}`);
  assert.ok(log.some((x) => /^officer@example\.com: Remark on sick leave, .*: “Cert seen\.”$/.test(x)));

  // Leave that's deleted takes its remarks with it; a new number keeps them.
  await call("DELETE", `/officer/members/JFB14027/entries/${sick.id}`);
  assert.ok(!(await call("GET", "/officer/members/JFB14027/remarks")).body.remarks.some((r) => r.entry_id === sick.id));
  await call("POST", "/officer/members", { original: "JFB14027", emp_no: "JFB14029", ...{ full_name: before.full_name, rank: before.rank, station: before.station, active: true } });
  assert.equal((await call("GET", "/officer/members/JFB14029/remarks")).body.remarks.length, 6);
  await call("POST", "/officer/members", { original: "JFB14029", emp_no: "JFB14027", full_name: before.full_name, rank: before.rank, station: before.station, active: true });
});

await t("backup: remarks go with each member, and a restore puts them back, marked as restored", async () => {
  const supt = (await call("POST", "/auth/sign-in", { email: "supt@example.com", password: "supt-pass-123" }, "")).body.token;
  await call("POST", "/supt/remarks", { emp_no: "JFB14027", body: "Seen by the Superintendent." }, supt);
  assert.equal((await call("GET", "/officer/remarks", undefined, supt)).status, 403, "the leave officer's backup only");
  assert.equal((await call("GET", "/officer/remarks", undefined, aspToken)).status, 403);
  const all = (await call("GET", "/officer/remarks")).body.remarks;
  assert.deepEqual(all.filter((r) => r.emp_no === "JFB14027").map((r) => r.body),
    ["Spoke to her about\n\nthe pattern.", "Thanks.", "Cover arranged.", "Checking the roster.", "On the roster now.", "Seen by the Superintendent."],
    "not “Moved it to September.”: it's only on a grant that was turned down, and grants aren't in the backup");
  const before = (await call("GET", "/officer/members/JFB14027")).body.member;
  const was = (await call("GET", "/officer/members/JFB14027/remarks")).body.remarks.filter((r) => r.body !== "Moved it to September.");
  const { members: [b], left } = withRemarks([before], all);
  assert.equal(left, 0);
  assert.equal((await call("DELETE", "/officer/members/JFB14027")).status, 200);
  assert.deepEqual((await call("GET", "/officer/members/JFB14027/remarks")).body.remarks, [], "deleting a member deletes their remarks");

  // A remark that isn't right, or is on leave that isn't in the backup: nobody added.
  for (const bad of [{ ...b.remarks[0], entry_id: "gone" }, { ...b.remarks[0], body: "" }, { ...b.remarks[0], author_role: "member" }]) {
    const r = await call("POST", "/officer/import", { members: [{ ...b, remarks: [bad] }] });
    assert.equal(r.status, 400, JSON.stringify(bad));
    assert.match(r.body.error, /^Nobody added: a remark for JFB14027 isn't right/);
    assert.equal((await call("GET", "/officer/members/JFB14027")).body.member, null);
  }
  assert.equal((await call("POST", "/officer/import", { members: [b] })).status, 200);
  const back = (await call("GET", "/officer/members/JFB14027/remarks")).body.remarks;
  const key = (r) => [r.body, r.entry_id, r.author_email, r.author_name, r.author_role, new Date(r.created_at).toISOString()];
  assert.deepEqual(back.map(key), was.map(key), "who wrote each, when, and on which leave, as before");
  assert.ok(back.every((r) => r.restored_at && r.request_id === null && !was.some((w) => w.id === r.id)), "marked restored; new ids; the grants aren't back");
  assert.ok(was.every((r) => r.restored_at === null));
  const entries = (await call("GET", "/officer/members/JFB14027")).body.member.entries;
  assert.ok(back.filter((r) => r.entry_id).every((r) => entries.some((e) => e.id === r.entry_id)));
  // Whoever wrote one can still delete it; nobody else.
  const theirs = back.find((r) => r.author_role === "supt");
  assert.equal((await call("DELETE", `/officer/remarks/${theirs.id}`)).status, 404);
  assert.equal((await call("DELETE", `/supt/remarks/${theirs.id}`, undefined, supt)).status, 200);
  // Logged: the member, then each remark with what it said.
  const log = (await call("GET", "/officer/log?member=JFB14027&limit=12")).body.entries.map((e) => `${e.officer}: ${e.summary}`);
  for (const want of [
    "officer@example.com: Restored from a backup, a remark by Supt. A. Wildman: “Seen by the Superintendent.”",
    "officer@example.com: Restored from a backup, a remark by Asst. Supt. E. Brown on departmental leave, 4–6 May 2026 (3 days): “Thanks.”",
    "officer@example.com: Restored from a backup, a remark by officer@example.com: “Spoke to her about the pattern.”",
  ]) assert.ok(log.includes(want), `${want}\n${log.join("\n")}`);
  assert.ok(log.some((x) => / by import, with \d+ allowances?, \d+ leave entr(y|ies) and 6 remarks$/.test(x)), log.join("\n"));
});

await t("a grant whose leave was deleted can still be remarked on", async () => {
  const { id } = (await call("POST", "/asupt/requests", { emp_no: "JFB14027", start_date: "2026-11-02", end_date: "2026-11-03", days: 2 }, aspToken)).body;
  const { entry_id } = (await call("POST", `/officer/requests/${id}/approve`, {})).body;
  assert.equal((await call("DELETE", `/officer/members/JFB14027/entries/${entry_id}`)).status, 200);
  const r = await call("POST", "/asupt/remarks", { emp_no: "JFB14027", request_id: id, body: "Leave cancelled." }, aspToken);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.remark.request_id, r.body.remark.entry_id], [id, null]);
});

await t("a restore says why when leave is already on another member's record", async () => {
  const m = (await call("GET", "/officer/members/JFB14027")).body.member;
  const r = await call("POST", "/officer/import", { members: [{ ...m, emp_no: "JFB14098", remarks: [] }] });
  assert.equal(r.status, 409);
  assert.match(r.body.error, /^Nobody added: leave for JFB14098 is already on another member's record/);
});

await t("anyone signed in can change their own password, and is signed out everywhere else", async () => {
  const pw = (body, tok = aspToken) => call("POST", "/auth/password", body, tok);
  assert.equal((await pw({ current: "asp-pass-123", next: "short" })).status, 400);
  assert.equal((await pw({ current: "asp-pass-123", next: "asp-pass-123" })).status, 400);
  assert.equal((await pw({ current: "asp-pass-123", next: "asp@example.com" })).status, 400);
  const wrong = await pw({ current: "nope", next: "a brand new pass" });
  assert.deepEqual([wrong.status, wrong.body.error], [400, "Your current password isn't right."], "a wrong password doesn't sign them out");
  assert.equal((await pw({ current: "x", next: "a brand new pass" }, "")).status, 401);
  const ok = await pw({ current: "asp-pass-123", next: "a brand new pass" });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.role, "asupt");
  assert.equal((await call("GET", "/auth/me", undefined, aspToken)).status, 401, "the old sign-in ends");
  assert.equal((await call("GET", "/auth/me", undefined, ok.body.token)).status, 200, "this device stays signed in");
  assert.equal((await call("POST", "/auth/sign-in", { email: "asp@example.com", password: "asp-pass-123" }, "")).status, 401);
  assert.equal((await call("POST", "/auth/sign-in", { email: "asp@example.com", password: "a brand new pass" }, "")).status, 200);
  const [{ cost }] = (await admin.query("select substr(pass_hash, 5, 2) as cost from officers where email = 'asp@example.com'")).rows;
  assert.equal(cost, "12", "stored as bcrypt, cost 12");
  await admin.query("delete from login_failures");
});

await t("a new password signs the officer out everywhere", async () => {
  await admin.query("update officers set pass_hash = crypt('newpass456', gen_salt('bf', 4))");
  assert.equal((await call("GET", "/officer/me")).status, 401);
  token = (await call("POST", "/auth/sign-in", { email: "officer@example.com", password: "newpass456" })).body.token;
  assert.equal((await call("GET", "/officer/me")).status, 200);
});

await t("password guessing is slowed down", async () => {
  for (let i = 0; i < 5; i++) await call("POST", "/auth/sign-in", { email: "officer@example.com", password: "guess" + i });
  const r = await call("POST", "/auth/sign-in", { email: "officer@example.com", password: "newpass456" });
  assert.equal(r.status, 429);
  await admin.query("delete from login_failures");
});

await admin.end();
console.log(`✓ API function: ${n} groups passed`);
process.exit(0);
