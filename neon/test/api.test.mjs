/* The API function (neon/api.mjs) against a real Postgres with neon/schema.sql.
   Run: DATABASE_URL=postgres://… node neon/test/api.test.mjs
   The database is wiped first, so never point this at the live one. */
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url || /neon\.tech/.test(url)) throw new Error("Set DATABASE_URL to a throwaway local Postgres.");
const admin = new pg.Client({ connectionString: url });
await admin.connect();
await admin.query("drop table if exists members, entitlements, entries, rank_allowances, officers, login_failures, app_secret, change_log cascade");
await admin.query(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
await admin.query(readFileSync(new URL("../schema.sql", import.meta.url), "utf8")); // runs twice safely
// As a database from before v2.4: no change log, no fixed member ids, no
// place on the nominal roll (v2.6). The API adds them itself.
await admin.query("drop table change_log; alter table members drop column uid, drop column roll_order");
await admin.query("insert into officers (email, pass_hash) values ('officer@example.com', crypt('secret123', gen_salt('bf', 4)))");

const { default: app } = await import("../api.mjs");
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
  assert.equal((await call("GET", "/")).body.ok, true);
});

await t("signing in", async () => {
  assert.equal((await call("POST", "/auth/sign-in", { email: "officer@example.com", password: "nope" })).status, 401);
  assert.equal((await call("POST", "/auth/sign-in", { email: "", password: "" })).status, 400);
  const ok = await call("POST", "/auth/sign-in", { email: " Officer@Example.com ", password: "secret123" });
  assert.equal(ok.status, 200);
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
