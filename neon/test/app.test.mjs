/* The app's own data layer (data.js) and screens in a real browser, against
   the API function (neon/api.mjs) on a local Postgres with neon/schema.sql:
   every call the app makes, as the officer and as the public, then the
   lookup, officer list, promotion and rank-allowance screens; then the
   other staff: an Assistant Superintendent grants departmental leave, the
   leave officer approves it, and the Superintendent looks and grants; and
   staff remarks on members, on leave and on grants.
   Run: DATABASE_URL=postgres://… node neon/test/app.test.mjs
   The database is wiped first, so never point this at the live one.
   Needs Playwright with Chromium. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import pg from "pg";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const url = process.env.DATABASE_URL;
if (!url || /neon\.tech/.test(url)) throw new Error("Set DATABASE_URL to a throwaway local Postgres.");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = process.env.SHOTS || ""; // a folder, to also save screenshots
const SITE = 8769, API = 8770;

// Start from nothing but the staff accounts: the leave officer, two
// Assistant Superintendents and the Superintendent.
const db = new pg.Client({ connectionString: url });
await db.connect();
await db.query("drop table if exists members, entitlements, entries, rank_allowances, officers, login_failures, app_secret, change_log, leave_requests, remarks cascade");
await db.query(fs.readFileSync(path.join(root, "neon/schema.sql"), "utf8"));
await db.query(`insert into officers (email, pass_hash, role, name) values
  ('officer@example.com', crypt('secret123', gen_salt('bf', 4)), 'officer', null),
  ('asp@example.com', crypt('asp-pass-1', gen_salt('bf', 4)), 'asupt', 'Asst. Supt. E. Brown'),
  ('asp2@example.com', crypt('asp-pass-2', gen_salt('bf', 4)), 'asupt', 'Asst. Supt. W. Knight'),
  ('supt@example.com', crypt('supt-pass-1', gen_salt('bf', 4)), 'supt', 'Supt. A. Wildman')`);
const { default: app } = await import("../api.mjs");

// The API on its own port (a different origin from the site, as live).
const api = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const r = await app.fetch(new Request(`http://127.0.0.1:${API}${req.url}`,
    { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : body }));
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(API);

// The site, with config.js pointing at that API.
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".woff2": "font/woff2" };
const CONFIG = `window.LT_CONFIG = { api: "http://127.0.0.1:${API}/", contact: "the Divisional leave officer", numericKeypad: true };`;
const site = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  if (p === "/config.js") { res.setHeader("content-type", "text/javascript"); return res.end(CONFIG); }
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(res);
}).listen(SITE);

const b = await chromium.launch();
try {
  const ctx = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1, colorScheme: "dark" });
  const pgx = await ctx.newPage();
  const errs = [];
  pgx.on("pageerror", (e) => errs.push(String(e)));
  await pgx.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await pgx.goto(`http://localhost:${SITE}/`);
  await pgx.waitForSelector("#emp");

  const results = await pgx.evaluate(async () => {
    const { api, DEMO } = await import("/data.js");
    const L = await import("/logic.js");
    const out = [];
    const ok = (cond, msg) => { if (!cond) throw new Error("FAILED: " + msg); out.push("✓ " + msg); };
    const fails = async (p, re, msg) => { try { await p; } catch (e) { ok(re.test(e.message), `${msg} (“${e.message}”)`); return; } throw new Error("FAILED (no error): " + msg); };
    const ff = { full_name: "Kerry-Ann Brown", rank: "F/Fr.", station: "Port Antonio", active: true };

    ok(DEMO === false, "live mode, not the demo");
    ok((await api.lookup("14027")) === null, 'public: unknown number is "no record"');
    await fails(api.signIn("officer@example.com", "wrong"), /Wrong email or password/, "wrong password is refused kindly");
    ok((await api.isAdmin()) === false, "signed out is not the officer");
    await api.signIn("officer@example.com", "secret123");
    ok((await api.getUser())?.email === "officer@example.com", "officer signed in");
    ok((await api.isAdmin()) === true, "officer is admin");
    ok((await api.listMembers()).length === 0, "starts empty");

    ok((await api.saveMember(null, { emp_no: "14027", ...ff })) === "JFB14027", "add member (JFB added to digits)");
    await fails(api.saveMember(null, { emp_no: "JFB14027", ...ff }), /already in use/, "same number twice is refused");
    await api.saveAllowance("JFB14027", 2026, { sick_days: 10, dept_days: 20 });
    await api.saveAllowance("JFB14027", 2025, { sick_days: 10, dept_days: null });
    await fails(api.saveEntry("JFB14027", { kind: "vacation", start_date: "2026-08-03", end_date: "2026-08-07", days: 5 }), /sick or departmental/, "vacation leave is refused");
    await api.saveEntry("JFB14027", { kind: "departmental", start_date: "2026-08-03", end_date: "2026-08-07", days: 5, certified: true, note: " Approved " });
    await api.saveEntry("JFB14027", { kind: "sick", start_date: "2026-03-05", end_date: "2026-03-06", days: 2, certified: true, note: "" });
    let m = await api.getMember("JFB14027");
    const t0 = m.updated_at;
    ok(m.entries.length === 2 && m.entitlements.length === 2, "allowances and leave saved");
    const dept = m.entries.find((e) => e.kind === "departmental");
    ok(dept.certified === false && dept.note === "Approved", "medical cert only kept for sick leave; note trimmed");
    ok(m.entitlements.find((e) => e.year === 2025).dept_days === null, "unset allowance stays unset");
    const sick = m.entries.find((e) => e.kind === "sick");
    await new Promise((r) => setTimeout(r, 20));
    await api.saveEntry("JFB14027", { ...sick, days: 1.5 });
    m = await api.getMember("JFB14027");
    ok(m.entries.find((e) => e.id === sick.id).days === 1.5 && m.entries.length === 2, "edit leave in place");
    await api.deleteEntry("JFB14027", sick.id);
    m = await api.getMember("JFB14027");
    ok(m.entries.length === 1 && m.updated_at > t0, 'delete leave moves "updated"');
    const s = L.summarise(m, 2026);
    ok(s.departmental.left === 15 && s.sick.taken === 0 && s.kinds.length === 2, "balances: 15 departmental days left");

    ok((await api.importMembers([
      { emp_no: "JFB18007", full_name: "Damion Campbell", rank: "firefighter", station: "Buff Bay", active: true },
      { emp_no: "JFB09115", full_name: "Andre Clarke", rank: "Sgt.", station: "", active: true },
    ])) === 2, "import two members");
    await fails(api.importMembers([{ emp_no: "JFB18007", full_name: "Again", rank: "", station: "", active: true }]), /already in use/, "importing an existing number is refused");
    let all = await api.listMembers();
    ok(all.length === 3 && all[0].full_name === "Andre Clarke", "list members, A–Z");

    ok(Object.keys(await api.getRankAllowances()).length === 0, "no rank allowances yet");
    const table = { ffr: { sick_days: null, dept_days: 18 } };
    await api.saveRankAllowances(table);
    ok(L.sameAllowance((await api.getRankAllowances()).ffr, table.ffr), "rank allowances saved");
    const fill = L.fillRows(all.filter((x) => x.active), await api.getRankAllowances(), 2026);
    ok(fill.rows.length === 1 && fill.rows[0].emp_no === "JFB18007" && fill.noAllowance.length === 1,
      'give out by rank: only the F/Fr. without departmental ("firefighter" counts); no Sgt. allowance yet');
    await api.bulkAllowance(fill.rows);
    ok((await api.getMember("JFB18007")).entitlements[0].dept_days === 18, "bulk allowance saved");
    ok((await api.getMember("JFB14027")).entitlements.find((e) => e.year === 2026).dept_days === 20, "others' allowance kept");
    const raised = { ffr: { sick_days: null, dept_days: 22 } };
    const fo = L.followRows((await api.listMembers()).filter((x) => x.active), "ffr", table.ffr, raised.ffr, 2026);
    ok(fo.rows.length === 1 && fo.rows[0].emp_no === "JFB18007" && fo.kept.length === 1, "raising F/Fr.: the one on the old figures follows, the other keeps theirs");
    await api.saveRankAllowances(raised, fo.rows);
    ok((await api.getMember("JFB18007")).entitlements[0].dept_days === 22 && (await api.getRankAllowances()).ffr.dept_days === 22, "table and followers saved together");
    ok((await api.getMember("JFB14027")).entitlements.find((e) => e.year === 2026).dept_days === 20, "own figures untouched");

    ok((await api.saveMember("JFB09115", { emp_no: "09116", full_name: "Andre Clarke", rank: "Sgt.", station: "Buff Bay", active: true })) === "JFB09116", "renumber");
    ok((await api.getMember("JFB09115")) === null && (await api.getMember("JFB09116")).station === "Buff Bay", "record moved to the new number");
    await fails(api.saveMember("JFB09116", { emp_no: "14027", full_name: "Andre Clarke", rank: "Sgt.", station: "", active: true }), /already in use/, "can't renumber onto someone else");
    await api.saveMember("JFB18007", { emp_no: "18007", full_name: "Damion Campbell", rank: "F/Fr.", station: "Buff Bay", active: false });

    const backup = JSON.stringify({ rank_allowances: await api.getRankAllowances(), members: await api.listMembers() });
    await api.deleteMember("JFB14027");
    ok((await api.getMember("JFB14027")) === null, "delete member");
    const res = L.membersFromBackup(backup, (await api.listMembers()).map((x) => x.emp_no));
    ok(res.add.length === 1 && res.skipped === 2 && !res.problems.length && res.rankAllowances.ffr.dept_days === 22, "backup: one member to restore, and the rank allowances");
    await api.importMembers(res.add);
    m = await api.getMember("JFB14027");
    ok(m.entries.length === 1 && m.entries[0].kind === "departmental" && m.entitlements.length === 2, "restored with leave and allowances");
    // For the promotion check below: a Sgt. allowance.
    await api.saveRankAllowances({ ...raised, sgt: { sick_days: 12, dept_days: 24 } });

    // The change log: everything above, by whom, newest first.
    const log = (await api.getLog()).entries;
    ok(log.length > 15 && log.every((e) => e.officer === "officer@example.com" && e.at), "change log: every change, with who and when");
    ok(log[0].action === "rank-allowances" && /^Rank allowances: Sgt\. S – · D – → S 12 · D 24$/.test(log[0].summary), "change log: newest first, in plain words");
    ok(log.some((e) => /^Deleted Kerry-Ann Brown \(JFB14027\) and all their leave \(1 entry\)$/.test(e.summary)), "change log: a deleted member's changes stay in the log");
    ok(log.some((e) => /^Added Kerry-Ann Brown \(JFB14027\), F\/Fr\., Port Antonio by import, with 2 allowances and 1 leave entry$/.test(e.summary)), "change log: a restore from backup says what came back");
    const andre = (await api.getLog({ member: "JFB09116" })).entries.map((e) => e.summary);
    ok(andre.length === 2 && /number JFB09115 → JFB09116/.test(andre[0]) && /^Added Andre Clarke \(JFB09115\), Sgt\. by import$/.test(andre[1]), "change log: one member's history follows them to a new number");

    await api.signOut();
    await fails(api.getLog(), /Sign in again/, "public: change log refused");
    ok((await api.getUser()) === null, "signed out");
    const rec = await api.lookup(" jfb 14027 ");
    ok(rec?.full_name === "Kerry-Ann Brown" && rec.entries.length === 1 && rec.updated_at, "public: look up an active member");
    ok((await api.lookup("18007")) === null, 'public: inactive member is "no record"');
    ok((await api.lookup("99999")) === null && (await api.lookup("123")) === null, "public: unknown and malformed numbers");
    await fails(api.saveAllowance("JFB14027", 2026, { sick_days: 99, dept_days: 99 }), /Sign in again/, "public: writes refused");
    await fails(api.listMembers(), /Sign in again/, "public: listing refused");
    await fails(api.getRankAllowances(), /Sign in again/, "public: rank allowances refused");

    // A made-up token in storage gets nothing, and is thrown away.
    localStorage.setItem("lt:officer", JSON.stringify({ token: "x.y.z", email: "officer@example.com", exp: Date.now() / 1000 + 3600 }));
    await fails(api.deleteMember("JFB14027"), /Sign in again/, "a made-up token is refused");
    ok((await api.getUser()) === null && (await api.isAdmin()) === false, "and the app forgets it");
    return out;
  });
  console.log(results.join("\n"));

  // Stored shape, straight from Postgres.
  const q = async (sql, args) => (await db.query(sql, args)).rows;
  const ents = await q("select year from entitlements where emp_no = 'JFB14027' order by year");
  const [kab0] = await q("select * from members where emp_no = 'JFB14027'");
  if (ents.map((r) => r.year).join() !== "2025,2026" || !kab0.updated_at || kab0.rank !== "F/Fr.") throw new Error("stored shape: " + JSON.stringify({ ents, kab0 }));
  console.log("✓ stored as rows: one member, one allowance per year");

  // UI: public lookup, then the officer's list.
  const pg2 = pgx;
  await pg2.goto(`http://localhost:${SITE}/`); await pg2.waitForSelector("#emp");
  await pg2.fill("#emp", "14027"); await pg2.click("button[type=submit]");
  await pg2.waitForSelector(".lt-balances"); await pg2.waitForTimeout(1200);
  if (out) await pg2.screenshot({ path: `${out}/E1-public-record.png` });
  const name = await pg2.textContent(".lt-name");
  if (name !== "Kerry-Ann Brown") throw new Error("UI record shows " + name);
  console.log("✓ UI: lookup shows the record");
  if (await pg2.getByText("to go live").count()) throw new Error("UI: demo banner showing in live mode");
  await pg2.goto(`http://localhost:${SITE}/`); await pg2.waitForSelector("#emp");
  await pg2.fill("#emp", "18007"); await pg2.click("button[type=submit]"); await pg2.waitForSelector("#emp-error");
  if (!/No record found for JFB18007/.test(await pg2.textContent("#emp-error"))) throw new Error("UI: inactive member was shown");
  console.log("✓ UI: inactive member is not found");
  // Back from a record never leaves the site, even when it was opened at #me.
  await pg2.goto("about:blank");
  await pg2.goto(`http://localhost:${SITE}/#me`); await pg2.waitForSelector("#emp");
  if (new URL(pg2.url()).hash === "#me") throw new Error("UI: #me with no record stayed at #me");
  await pg2.fill("#emp", "14027"); await pg2.click("button[type=submit]"); await pg2.waitForSelector(".lt-balances");
  await pg2.getByRole("button", { name: "Check another number" }).click(); await pg2.waitForSelector("#emp");
  if (!pg2.url().startsWith(`http://localhost:${SITE}/`)) throw new Error("UI: back left the site: " + pg2.url());
  if (await pg2.locator(".lt-balance").count() !== 0) throw new Error("UI: back did not return to the lookup");
  console.log("✓ UI: back from a record returns to the lookup, never out of the site");
  await pg2.goto(`http://localhost:${SITE}/#admin`);
  await pg2.fill("input[type=email]", "officer@example.com");
  // Show password: hidden by default; a tap shows it without leaving the box, another hides it.
  const pass = pg2.getByLabel("Password", { exact: true }), eye = pg2.getByRole("button", { name: "Show password" });
  await pass.fill("secret123");
  if ((await pass.getAttribute("type")) !== "password" || (await eye.getAttribute("aria-pressed")) !== "false") throw new Error("UI: password isn't hidden at first");
  await eye.tap();
  if ((await pass.getAttribute("type")) !== "text" || (await pass.inputValue()) !== "secret123") throw new Error("UI: Show password didn't show it");
  if (!(await pass.evaluate((el) => document.activeElement === el))) throw new Error("UI: Show password took the focus out of the box");
  await eye.tap();
  if ((await pass.getAttribute("type")) !== "password" || (await eye.getAttribute("aria-pressed")) !== "false") throw new Error("UI: a second tap didn't hide it");
  console.log("✓ UI: the password stays hidden until Show password, and hides again");
  await pg2.click("button[type=submit]"); await pg2.waitForSelector(".lt-member"); await pg2.waitForTimeout(800);
  const names = await pg2.$$eval(".lt-member-name", (els) => els.map((e) => e.textContent));
  if (names.join() !== "Andre Clarke,Damion Campbell,Kerry-Ann Brown") throw new Error("UI admin list: " + names);
  console.log("✓ UI: officer sees every member");
  await pg2.reload(); await pg2.waitForSelector(".lt-member", { timeout: 15000 });
  console.log("✓ UI: officer stays signed in after a reload");
  if (out) await pg2.screenshot({ path: `${out}/E2-admin.png` });

  // On a phone, what isn't in the dock is in the menu beside the title.
  const more = async (p, name) => {
    await p.getByRole("button", { name: "More", exact: true }).click();
    const menu = p.getByRole("dialog", { name: "Also here" });
    await menu.getByRole("button", { name, exact: true }).click();
    await menu.waitFor({ state: "detached" });
  };

  // UI: promoting someone takes the officer to the new rank's allowance.
  const cy = await pg2.evaluate(async () => (await import("/logic.js")).currentYear());
  const days = async (emp) => {
    const [r] = await q("select sick_days, dept_days from entitlements where emp_no = $1 and year = $2", [emp, cy]);
    return r ? `${r.sick_days}/${r.dept_days}` : "none";
  };
  await pg2.getByText("Kerry-Ann Brown", { exact: true }).click();
  const sheet = pg2.locator("[aria-modal=true]");
  await sheet.getByRole("radio", { name: "Details" }).click();
  await sheet.getByLabel("Rank").selectOption("Sgt.");
  await sheet.getByText(`New rank: saving takes you to their ${cy} allowance.`).waitFor();
  await sheet.getByRole("button", { name: "Save details" }).click();
  await sheet.locator(".lt-promo").waitFor();
  if (await sheet.getByRole("radio", { name: "Allowance" }).getAttribute("aria-checked") !== "true") throw new Error("UI: promotion did not open Allowance");
  if (await sheet.getByRole("radio", { name: String(cy) }).getAttribute("aria-checked") !== "true") throw new Error("UI: promotion did not pick this year");
  const chip = sheet.locator(".lt-chip-btn");
  const chipText = (await chip.textContent()).replace(/\s+/g, " ");
  if (!chipText.includes("Use the Sgt. allowance: S 12 · D 24")) throw new Error("UI promotion chip: " + chipText);
  await pg2.waitForTimeout(500);
  if (out) await pg2.screenshot({ path: `${out}/E3-promotion.png` });
  await chip.click();
  await sheet.getByRole("button", { name: `Save ${cy} allowance` }).click();
  await sheet.locator(".lt-promo").waitFor({ state: "detached" });
  const [kab] = await q("select rank from members where emp_no = 'JFB14027'");
  if (kab.rank !== "Sgt." || (await days("JFB14027")) !== "12/24") throw new Error("UI promotion saved: " + kab.rank + " " + (await days("JFB14027")));
  console.log("✓ UI: a promotion offers the new rank's allowance, and saves it");
  // Their History tab: what was just done, by whom.
  await sheet.getByRole("radio", { name: "History" }).click();
  const hist = sheet.locator(".lt-log");
  await hist.first().waitFor();
  const h0 = (await hist.first().textContent()).replace(/\s+/g, " ");
  const h1 = (await hist.nth(1).textContent()).replace(/\s+/g, " ");
  if (!h0.includes(`Allowance for ${cy}`) || !h0.includes("→ S 12 · D 24") || !h0.includes("officer@example.com")) throw new Error("UI history, newest: " + h0);
  if (!h1.includes("Changed details: rank F/Fr. → Sgt.")) throw new Error("UI history, the promotion: " + h1);
  if (await sheet.getByRole("radio", { name: String(cy) }).count()) throw new Error("UI history: the year toggle is showing");
  await pg2.waitForTimeout(600);
  if (out) await pg2.screenshot({ path: `${out}/E3b-history.png` });
  console.log("✓ UI: a member's History tab shows what changed, who did it and when");
  await sheet.getByRole("button", { name: "Close" }).first().click();
  await sheet.waitFor({ state: "detached" });

  // UI: Rank allowances. Raising Sgt. moves the Sgt. on the old figures; then give out this year.
  await more(pg2, "Rank allowances");
  const dlg = pg2.locator("[aria-modal=true]");
  const deptBox = (rank) => dlg.getByLabel(`${rank}, Departmental leave (days)`);
  if (await deptBox("Firefighter").inputValue() !== "22" || await deptBox("Sergeant").inputValue() !== "24") throw new Error("UI rank table did not load");
  if (await dlg.getByLabel(/Vacation/).count()) throw new Error("UI: a vacation box is still in the rank table");
  await deptBox("Sergeant").fill("26");
  await dlg.getByText("Saving moves 1 member on the old figures to the new ones").waitFor();
  if (out) { await pg2.waitForTimeout(700); await pg2.screenshot({ path: `${out}/E4-rank-allowances.png` }); }
  await dlg.getByRole("button", { name: "Save rank allowances" }).click();
  await dlg.getByRole("button", { name: `Give 1 member their ${cy} allowance` }).click();
  await dlg.getByText(`Every active member with a rank allowance has their ${cy} allowance.`).waitFor();
  const [sgt] = await q("select sick_days, dept_days from rank_allowances where rank_id = 'sgt'");
  const got = [`${sgt.sick_days}/${sgt.dept_days}`, await days("JFB14027"), await days("JFB09116")];
  if (got.join() !== "12/26,12/26,12/26") throw new Error("UI rank allowances saved: " + got);
  console.log("✓ UI: changing a rank allowance moves those on it, and gives it out for the year");
  await dlg.getByRole("button", { name: "Close" }).click(); await dlg.waitFor({ state: "detached" });

  // UI: the whole change log, with whose record each change was to.
  await pg2.getByRole("button", { name: "Change log", exact: true }).click();
  const cl = pg2.locator("[aria-modal=true]");
  await cl.locator(".lt-log").first().waitFor();
  const logText = (await cl.locator(".lt-loglist").textContent()).replace(/\s+/g, " ");
  for (const want of ["Rank allowances: Sgt. S 12 · D 24 → S 12 · D 26", "Kerry-Ann Brown JFB14027 · officer@example.com", "Andre Clarke JFB09116 · officer@example.com"])
    if (!logText.includes(want)) throw new Error(`UI change log: no “${want}” in ${logText.slice(0, 600)}`);
  await pg2.waitForTimeout(600);
  if (out) await pg2.screenshot({ path: `${out}/E4b-change-log.png` });
  console.log("✓ UI: the change log lists every change, whose and by whom");
  await cl.getByRole("button", { name: "Close" }).first().click(); await cl.waitFor({ state: "detached" });

  // UI: one month's leave as a spreadsheet.
  await more(pg2, "Download");
  const dl = pg2.locator("[aria-modal=true]");
  await dl.getByLabel("Year").selectOption("2026");
  await dl.getByLabel("Month").selectOption("March");
  const none = dl.getByRole("button", { name: "No leave in March 2026" });
  if (!(await none.isDisabled())) throw new Error("UI download: a month with no leave can be downloaded");
  await dl.getByLabel("Month").selectOption("August");
  await dl.getByText("1 spell of leave.").waitFor();
  if (out) { await pg2.waitForTimeout(400); await pg2.screenshot({ path: `${out}/E4c-download-month.png` }); }
  const [file] = await Promise.all([pg2.waitForEvent("download"), dl.getByRole("button", { name: "Leave for August 2026" }).click()]);
  const csv = fs.readFileSync(await file.path(), "utf8").trim().split("\r\n");
  if (file.suggestedFilename() !== "leave-2026-08.csv" || csv.length !== 2 || !csv[1].startsWith("JFB14027,Kerry-Ann Brown,Sgt.,") || !csv[1].includes(",departmental,2026-08-03,2026-08-07,5,"))
    throw new Error("UI download month: " + file.suggestedFilename() + "\n" + csv.join("\n"));
  await pg2.getByText("Leave for August 2026 downloaded").waitFor();
  console.log("✓ UI: one month's leave downloads as a spreadsheet");
  await dl.getByRole("button", { name: "Close" }).first().click(); await dl.waitFor({ state: "detached" });

  // On a computer: the officer's list is a table that sorts, and a member opens in a side panel.
  const desk = await (await b.newContext({ viewport: { width: 1366, height: 800 }, colorScheme: "light" })).newPage();
  desk.on("pageerror", (e) => errs.push(String(e)));
  await desk.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await desk.goto(`http://localhost:${SITE}/#admin`);
  await desk.fill("input[type=email]", "officer@example.com"); await desk.fill("input[type=password]", "secret123");
  await desk.click("button[type=submit]"); await desk.waitForSelector(".lt-member"); await desk.waitForTimeout(900);
  if (!(await desk.locator(".lt-thead").isVisible())) throw new Error("UI desktop: no table head");
  const order = () => desk.$$eval(".lt-member-name", (els) => els.map((e) => e.textContent).join());
  await desk.getByRole("button", { name: "Sort by updated" }).click();
  await desk.getByRole("button", { name: "Sort by rank" }).click();
  if ((await order()) !== "Damion Campbell,Andre Clarke,Kerry-Ann Brown") throw new Error("UI desktop sort by rank: " + (await order()));
  await desk.getByRole("button", { name: "Sort by rank" }).click();
  if ((await order()) !== "Andre Clarke,Kerry-Ann Brown,Damion Campbell") throw new Error("UI desktop sort by rank, reversed: " + (await order()));
  const side = await desk.locator(".lt-admin-side").boundingBox(), main = await desk.locator(".lt-admin-main").boundingBox();
  if (!(side.x + side.width <= main.x && Math.abs(side.y - main.y) < 2)) throw new Error("UI desktop: summary is not beside the list");
  await desk.keyboard.press("/");
  if (!(await desk.evaluate(() => document.activeElement?.type === "search"))) throw new Error("UI desktop: / did not focus search");
  await desk.keyboard.press("Escape");
  await desk.locator(".lt-member").first().click();
  const panel = desk.locator(".lt-modal.is-sheet"); await panel.waitFor(); await desk.waitForTimeout(700);
  const pb = await panel.boundingBox();
  if (!(pb.x + pb.width > 1366 - 20 && pb.height > 800 - 40 && pb.width <= 560)) throw new Error("UI desktop: sheet is not a side panel " + JSON.stringify(pb));
  if (out) await desk.screenshot({ path: `${out}/E5-desktop-admin.png` });
  await desk.keyboard.press("Escape"); await panel.waitFor({ state: "detached" });
  await desk.getByRole("button", { name: "Sign out" }).click();
  await desk.goto(`http://localhost:${SITE}/`); await desk.waitForSelector("#emp");
  if (!(await desk.evaluate(() => document.activeElement?.id === "emp"))) throw new Error("UI desktop: number box not ready to type in");
  if (await desk.locator(".lt-remember input").isChecked()) throw new Error("UI desktop: remembers the number by default on a computer");
  await desk.keyboard.type("14027"); await desk.keyboard.press("Enter"); await desk.waitForSelector(".lt-balances"); await desk.waitForTimeout(900);
  const bal = await desk.locator(".lt-area-balance").boundingBox(), lv = await desk.locator(".lt-area-leave").boundingBox();
  if (!(bal.x + bal.width <= lv.x && Math.abs(bal.y - lv.y) < 2)) throw new Error("UI desktop: record is not in two columns");
  if (out) await desk.screenshot({ path: `${out}/E6-desktop-record.png` });
  console.log("✓ UI on a computer: table sorts, side panel, two-column record, ready to type, not remembered");
  if ((await desk.evaluate(() => document.images.length)) !== 0) throw new Error("UI: an image (logo or crest) is on the page");
  if (!(await desk.locator(".lt-header-sub").textContent()).includes("Portland Division")) throw new Error("UI: header doesn't say Portland Division");
  console.log("✓ UI: no logo or crest, just the Portland Division Leave Tracker mark");

  // UI: a new number and a new rank saved together. The sheet stays open
  // throughout (it used to close and reopen on the Leave tab, losing the
  // promotion), and then a delete slides it away before the list changes.
  await pg2.goto(`http://localhost:${SITE}/#admin`); await pg2.waitForSelector(".lt-member"); await pg2.waitForTimeout(600);
  await pg2.getByText("Andre Clarke", { exact: true }).click();
  const sh = pg2.locator(".lt-modal.is-sheet"); await sh.waitFor();
  // The lock is set just after the sheet first paints, so wait for it.
  const locked = (on) => pg2.waitForFunction((v) => document.documentElement.classList.contains("lt-locked") === v, on, { timeout: 3000 }).then(() => true, () => false);
  if (!(await locked(true))) throw new Error("UI: page behind the sheet isn't locked");
  const shEl = await sh.elementHandle();
  await sh.getByRole("radio", { name: "Details" }).click();
  await sh.getByLabel("Employment number").fill("09117");
  await sh.getByLabel("Rank").selectOption("D/O.");
  await sh.getByRole("button", { name: "Save details" }).click();
  await sh.locator(".lt-promo").waitFor();
  if (!(await shEl.evaluate((el) => el.isConnected))) throw new Error("UI renumber: the sheet closed and reopened");
  if (await sh.getByRole("radio", { name: "Allowance" }).getAttribute("aria-checked") !== "true") throw new Error("UI renumber + promotion: not on Allowance");
  if (!(await sh.locator(".lt-meta").textContent()).includes("JFB09117")) throw new Error("UI renumber: sheet shows the old number");
  console.log("✓ UI: a new number and rank together keep the sheet open and go on to the allowance");
  await sh.getByRole("radio", { name: "Details" }).click();
  await sh.getByRole("button", { name: "Delete member" }).click();
  await pg2.locator("[role=alertdialog]").getByRole("button", { name: "Delete" }).click();
  // Looked for on every frame, and both at once: the slide lasts 180 ms, less
  // than the half second a locator can leave between looks.
  const stillListed = await pg2.waitForFunction(() => document.querySelector(".lt-modal.is-sheet.is-closing")
    && { yes: [...document.querySelectorAll(".lt-member-name")].some((e) => e.textContent === "Andre Clarke") }, null, { polling: "raf" });
  if (!(await stillListed.jsonValue()).yes) throw new Error("UI delete: the list changed before the sheet slid away");
  await sh.waitFor({ state: "detached" });
  await pg2.waitForFunction(() => ![...document.querySelectorAll(".lt-member-name")].some((e) => e.textContent === "Andre Clarke"));
  if (!(await locked(false))) throw new Error("UI: page still locked after the sheet closed");
  if ((await q("select count(*)::int n from members where emp_no = 'JFB09117'"))[0].n !== 0) throw new Error("UI delete: member still stored");
  console.log("✓ UI: deleting a member slides the sheet away, then takes them off the list");

  /* ------------------------------------------------ the other staff */
  await pgx.goto(`http://localhost:${SITE}/`); await pgx.waitForSelector("#emp");
  const staff = await pgx.evaluate(async (cy) => {
    const { api } = await import("/data.js");
    const L = await import("/logic.js");
    const out = [];
    const ok = (cond, msg) => { if (!cond) throw new Error("FAILED: " + msg); out.push("✓ " + msg); };
    const fails = async (p, re, msg) => { try { await p; } catch (e) { ok(re.test(e.message), `${msg} (“${e.message}”)`); return; } throw new Error("FAILED (no error): " + msg); };
    const leave = (start, end, days, note = "") => ({ kind: L.GRANT_KIND, start_date: `${cy}-${start}`, end_date: `${cy}-${end}`, days, note });

    // Two more members for this part, with some sick leave.
    await api.signIn("officer@example.com", "secret123");
    ok((await api.whoAmI()).role === "officer", "the leave officer's account says so");
    await api.importMembers([
      { emp_no: "JFB21056", full_name: "Tashana Williams", rank: "F/Fr.", station: "Buff Bay", active: true,
        entitlements: [{ year: cy, sick_days: 10, dept_days: 18 }],
        entries: [{ kind: "sick", start_date: `${cy}-02-02`, end_date: `${cy}-02-05`, days: 4, certified: true, note: "Flu" },
          { kind: "sick", start_date: `${cy}-06-10`, end_date: `${cy}-06-10`, days: 1, certified: false, note: "" }] },
      { emp_no: "JFB05102", full_name: "Shanique Reid", rank: "Sgt.", station: "Port Antonio", active: true,
        entitlements: [{ year: cy, sick_days: 12, dept_days: 26 }],
        entries: [{ kind: "departmental", start_date: `${cy}-04-06`, end_date: `${cy}-04-11`, days: 6, certified: false, note: "Approved by the Supt." }] },
    ]);
    await api.signOut();

    // An Assistant Superintendent: departmental leave only, and only as a grant.
    await api.signIn("asp@example.com", "asp-pass-1");
    const me = await api.whoAmI();
    ok(me.role === "asupt" && me.name === "Asst. Supt. E. Brown", "an Assistant Superintendent signs in as one, with their name");
    ok((await api.getUser()).role === "asupt" && (await api.isAdmin()) === false, "the app knows, and doesn't treat them as the leave officer");
    await fails(api.listMembers(), /can't do that/, "can't open the leave officer's list");
    await fails(api.saveEntry("JFB14027", leave("11-02", "11-02", 1)), /can't do that/, "can't put leave straight on a record");
    await fails(api.overviewMembers(), /can't do that/, "can't open the Superintendent's overview");
    await fails(api.listGrants(), /can't do that/, "can't approve grants");
    const gm = await api.grantMembers();
    ok(gm.map((m) => m.emp_no).sort().join() === "JFB05102,JFB14027,JFB21056", "sees active members only");
    ok(gm.find((m) => m.emp_no === "JFB21056").entries.length === 0 && gm.every((m) => m.entries.every((e) => e.kind === "departmental" && !e.note)),
      "departmental leave only: no sick leave, no notes");
    ok(L.grantBalance(gm.find((m) => m.emp_no === "JFB05102"), [], cy).left === 20, "with what's left (Sgt.: 26 less 6)");
    const g1 = await api.sendGrant("JFB21056", leave("12-21", "12-22", 2, " Family matter. "));
    const g2 = await api.sendGrant("JFB14027", leave("12-28", "12-30", 3));
    await fails(api.sendGrant("JFB18007", leave("12-28", "12-30", 3)), /isn't on the list/, "not for an inactive member");
    await fails(api.sendGrant("JFB14027", leave("12-30", "12-28", 3)), /before|after/, "dates the wrong way round are refused");
    let mine = await api.myGrants();
    ok(mine.length === 2 && mine.every((g) => g.status === "pending" && g.granted_name === "Asst. Supt. E. Brown"), "grants wait for the leave officer");
    ok((await api.grantMembers()).find((m) => m.emp_no === "JFB21056").pending[0]?.days === 2, "a waiting grant shows against the member");
    await api.withdrawGrant(g2);
    ok((await api.myGrants()).find((g) => g.id === g2).status === "withdrawn", "withdraw one while it waits");
    await fails(api.withdrawGrant(g2), /already been withdrawn/, "and not twice");
    const g3 = await api.sendGrant("JFB14027", leave("12-28", "12-30", 3));
    await api.signOut();

    await api.signIn("asp2@example.com", "asp-pass-2");
    ok((await api.myGrants()).length === 0, "each Assistant Superintendent sees only their own grants");
    await fails(api.withdrawGrant(g1), /no longer exists/, "and can't withdraw another's");
    await api.signOut();

    // The leave officer decides.
    await api.signIn("officer@example.com", "secret123");
    const waiting = await api.listGrants();
    ok(waiting.map((g) => g.id).join() === `${g1},${g3}` && waiting[0].granted_name === "Asst. Supt. E. Brown" && waiting[0].note === "Family matter.",
      "the leave officer sees what's waiting, oldest first, who granted it and their note");
    await api.approveGrant(g1);
    const put = (await api.getMember("JFB21056")).entries.find((e) => e.kind === "departmental");
    ok(put?.days === 2 && put.start_date === `${cy}-12-21` && put.note === "Granted by Asst. Supt. E. Brown.", "approving puts it on the record, saying who granted it");
    await fails(api.approveGrant(g1), /already been approved/, "not twice");
    await fails(api.rejectGrant(g3, "  "), /Say why/, "turning one down needs a reason");
    await api.rejectGrant(g3, "Short-staffed that week.");
    ok((await api.getMember("JFB14027")).entries.every((e) => e.start_date !== `${cy}-12-28`), "and nothing goes on the record");
    ok((await api.listGrants()).length === 0, "nothing left waiting");
    const decided = await api.listGrants({ status: "decided" });
    ok(decided.map((g) => g.status).join() === "rejected,approved,withdrawn" && decided[0].reason === "Short-staffed that week.", "decided ones, newest first, with the reason");
    const log = (await api.getLog()).entries.slice(0, 5).map((e) => `${e.officer}: ${e.summary}`);
    ok(/^officer@example\.com: Didn't approve departmental leave, .*granted by Asst\. Supt\. E\. Brown: .Short-staffed that week\../.test(log[0]) && log.some((x) => x.startsWith("asp@example.com: ")), "the change log has each step, and who took it");
    await api.signOut();

    await api.signIn("asp@example.com", "asp-pass-1");
    mine = await api.myGrants();
    ok(mine.find((g) => g.id === g1).status === "approved" && mine.find((g) => g.id === g3).reason === "Short-staffed that week.",
      "the Assistant Superintendent sees what was approved, and why one wasn't");
    await api.signOut();

    // The Superintendent: sees everything, and grants departmental leave.
    await api.signIn("supt@example.com", "supt-pass-1");
    ok((await api.whoAmI()).role === "supt" && (await api.isAdmin()) === false, "the Superintendent signs in as one");
    const all = await api.overviewMembers();
    ok(all.length === 4 && all.find((m) => m.emp_no === "JFB21056").entries.some((e) => e.note === "Flu"), "sees every member, sick leave and notes too");
    const top = L.sortStats(L.leaveStats(all.filter((m) => m.active), cy), "sick", -1)[0];
    ok(top.m.full_name === "Tashana Williams" && top.sick.taken === 5 && top.sick.spells === 2 && top.total === 7, "and who's taken the most");
    ok((await api.getLog()).entries.length > 20 && (await api.listGrants({ status: "decided" })).length === 3, "reads the change log and the grants");
    await fails(api.saveEntry("JFB14027", leave("11-02", "11-02", 1)), /can't do that/, "can't change a record");
    await fails(api.listMembers(), /can't do that/, "or open the leave officer's side");
    await fails(api.grantMembers(), /can't do that/, "or an Assistant Superintendent's");
    const g4 = await api.sendGrant("JFB14027", leave("11-23", "11-24", 2));
    ok((await api.listGrants()).some((g) => g.id === g4 && g.granted_name === "Supt. A. Wildman") && (await api.myGrants()).map((g) => g.id).join() === String(g4),
      "grants departmental leave, which waits for the leave officer");
    await fails(api.approveGrant(g4), /can't do that/, "can't approve it, their own included");
    await fails(api.rejectGrant(g4, "No"), /can't do that/, "or turn it down");
    await api.withdrawGrant(g4);
    ok((await api.listGrants()).length === 0 && (await api.myGrants())[0].status === "withdrawn", "but can withdraw it while it waits");

    // Anyone can change their own password; it signs out every other device.
    await fails(api.changePassword("wrong", "lime-harbour-kettle"), /current password isn't right/, "change password: the current one must be right");
    await fails(api.changePassword("supt-pass-1", "short"), /10 characters/, "the new one at least 10 characters");
    const before = localStorage.getItem("lt:officer");
    await api.changePassword("supt-pass-1", "lime-harbour-kettle");
    const after = localStorage.getItem("lt:officer");
    ok((await api.whoAmI()).role === "supt", "this device stays signed in");
    localStorage.setItem("lt:officer", before);
    await fails(api.whoAmI(), /Sign in again/, "a sign-in from before the change is refused");
    localStorage.setItem("lt:officer", after);
    await api.signOut();
    await fails(api.signIn("supt@example.com", "supt-pass-1"), /Wrong email or password/, "the old password no longer works");
    return out;
  }, cy);
  console.log(staff.join("\n"));

  // UI: an Assistant Superintendent grants leave, on a phone.
  const phone = await (await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1, colorScheme: "dark" })).newPage();
  phone.on("pageerror", (e) => errs.push(String(e)));
  await phone.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const signIn = async (p, email, pw) => {
    await p.goto(`http://localhost:${SITE}/#admin`);
    await p.fill("input[type=email]", email); await p.fill("input[type=password]", pw);
    await p.click("button[type=submit]");
  };
  await signIn(phone, "asp@example.com", "asp-pass-1");
  await phone.locator(".lt-member", { hasText: "Shanique Reid" }).waitFor();
  if (!(await phone.getByText("Signed in as Asst. Supt. E. Brown").count())) throw new Error("UI grants: doesn't say who's signed in");
  if (await phone.getByRole("button", { name: /Add member|Rank allowances|Import/ }).count()) throw new Error("UI grants: the leave officer's buttons are showing");
  await phone.locator(".lt-grant-reason", { hasText: "Short-staffed that week." }).waitFor();
  await phone.locator(".lt-member", { hasText: "Shanique Reid" }).click();
  const gs = phone.locator(".lt-modal.is-sheet"); await gs.waitFor();
  if ((await gs.locator(".lt-balance-big").textContent()).trim() !== "20") throw new Error("UI grant sheet balance: " + (await gs.locator(".lt-balance-big").textContent()));
  // Dates can be tapped on the calendar: the first day, then the last.
  await gs.locator(".lt-grid .lt-d").nth(9).click(); await gs.locator(".lt-grid .lt-d").nth(12).click();
  if ((await gs.getByLabel("Days counted").inputValue()) !== "4" || !(await gs.getByLabel("First day").inputValue()).endsWith("-10") || !(await gs.getByLabel("Last day").inputValue()).endsWith("-13")) throw new Error("UI grant sheet: tapping days didn't choose them");
  // By keyboard too: the first day chosen holds the one tab stop, arrows move
  // on, and each day says its date.
  if ((await gs.locator(".lt-grid button[tabindex='0']").count()) !== 1) throw new Error("UI grant sheet: the calendar isn't one tab stop");
  await gs.locator(".lt-grid button[tabindex='0']").focus();
  for (const key of ["ArrowDown", "ArrowRight", "Enter", "ArrowRight", "Enter"]) await phone.keyboard.press(key);
  if (!(await gs.getByLabel("First day").inputValue()).endsWith("-18") || !(await gs.getByLabel("Last day").inputValue()).endsWith("-19") || !(await gs.locator(".lt-grid button[aria-pressed='true']").first().getAttribute("aria-label")).includes(" 18 ")) throw new Error("UI grant sheet: the arrow keys and Enter didn't choose the days");
  // And on into next year, past December, with that year's balance.
  while (!(await gs.locator(".lt-grid").getAttribute("aria-label")).startsWith(`January ${cy + 1}`)) await gs.getByRole("button", { name: "Month after" }).click();
  await gs.locator(".lt-grid .lt-d").nth(4).click();
  if ((await gs.getByLabel("First day").inputValue()) !== `${cy + 1}-01-05` || !(await gs.getByText(`Departmental leave in ${cy + 1}`).count())) throw new Error("UI grant sheet: next January can't be tapped");
  await gs.getByLabel("First day").fill(`${cy}-11-16`);
  await gs.getByLabel("Last day").fill(`${cy}-11-18`);
  if ((await gs.getByLabel("Days counted").inputValue()) !== "3") throw new Error("UI grant sheet: days not worked out from the dates");
  await gs.getByLabel(/Note for the leave officer/).fill("Course in Kingston.");
  await phone.waitForTimeout(500);
  if (out) await phone.screenshot({ path: `${out}/E7-grant.png` });
  await gs.getByRole("button", { name: "Send to the leave officer" }).click();
  await gs.waitFor({ state: "detached" });
  await phone.locator(".lt-grant", { hasText: "Shanique Reid" }).getByText("Waiting").waitFor();
  const [gr] = await q("select status, days::float, granted_email, note from leave_requests where emp_no = 'JFB05102'");
  if (gr?.status !== "pending" || gr.days !== 3 || gr.granted_email !== "asp@example.com" || gr.note !== "Course in Kingston.") throw new Error("UI grant stored: " + JSON.stringify(gr));
  if (out) { await phone.waitForTimeout(600); await phone.screenshot({ path: `${out}/E7b-grants.png` }); }
  console.log("✓ UI: an Assistant Superintendent grants departmental leave; it waits for the leave officer");

  // UI: the leave officer approves it.
  await signIn(pg2, "officer@example.com", "secret123");
  const ab = pg2.locator(".lt-approvals"); await ab.waitFor();
  const abText = (await ab.textContent()).replace(/\s+/g, " ");
  if (!abText.includes("1 grant of leave to approve") || !abText.includes("From Asst. Supt. E. Brown")) throw new Error("UI approvals button: " + abText);
  await ab.click();
  const ad = pg2.locator("[aria-modal=true]");
  const card = ad.locator(".lt-grant", { hasText: "Shanique Reid" }); await card.waitFor();
  const cardText = (await card.textContent()).replace(/\s+/g, " ");
  if (!cardText.includes("Course in Kingston.") || !cardText.includes(`20days left in ${cy}, of 26This is 3 days, which leaves 17.`)) throw new Error("UI approval card: " + cardText);
  if (out) { await pg2.waitForTimeout(500); await pg2.screenshot({ path: `${out}/E8-approve.png` }); }
  await card.getByRole("button", { name: "Approve", exact: true }).click();
  await ad.getByText("Nothing waiting.").waitFor();
  const [ent] = await q("select days::float, note from entries where emp_no = 'JFB05102' and start_date = $1", [`${cy}-11-16`]);
  if (ent?.days !== 3 || ent.note !== "Granted by Asst. Supt. E. Brown.") throw new Error("UI approve stored: " + JSON.stringify(ent));
  await ad.getByRole("radio", { name: "Decided" }).click();
  await ad.locator(".lt-grant", { hasText: "Shanique Reid" }).getByText("Approved", { exact: true }).waitFor();
  await ad.getByRole("button", { name: "Close" }).first().click(); await ad.waitFor({ state: "detached" });
  await ab.waitFor({ state: "detached" });
  console.log("✓ UI: the leave officer approves it from Approvals, and it's on the member's record");

  // UI: or straight from the leave officer's own page, where it's laid out in days.
  await q(`insert into leave_requests (emp_no, kind, start_date, end_date, days, granted_email, granted_name)
    values ('JFB05102', 'departmental', $1, $2, 2, 'asp@example.com', 'Asst. Supt. E. Brown')`, [`${cy}-11-19`, `${cy}-11-20`]);
  await pg2.reload();
  const inline = pg2.locator(".lt-panel .lt-grant", { hasText: "Shanique Reid" }); await inline.waitFor();
  if ((await inline.locator(".lt-reqs .lt-d").count()) !== 2) throw new Error("UI approvals panel: the days asked for aren't drawn");
  await inline.getByRole("button", { name: "Approve", exact: true }).click();
  await pg2.getByText("Approved. It's on Shanique Reid's record.").waitFor();
  await pg2.locator(".lt-panel").waitFor({ state: "detached" });
  if ((await q("select 1 from entries where emp_no = 'JFB05102' and start_date = $1", [`${cy}-11-19`])).length !== 1) throw new Error("UI approvals panel: not on the record");
  await q("delete from entries where emp_no = 'JFB05102' and start_date = $1", [`${cy}-11-19`]);
  await q("delete from leave_requests where emp_no = 'JFB05102' and start_date = $1", [`${cy}-11-19`]);
  console.log("✓ UI: the leave officer can approve from their own page too");

  // UI: the Superintendent's overview, on a computer: sorts any way, changes nothing.
  await signIn(desk, "supt@example.com", "lime-harbour-kettle");
  await desk.locator(".lt-orow").first().waitFor(); await desk.waitForTimeout(700);
  const ov = () => desk.$$eval(".lt-orow .lt-member-name", (els) => els.map((e) => e.textContent).join());
  if ((await ov()) !== "Shanique Reid,Tashana Williams,Kerry-Ann Brown") throw new Error("UI overview, most days first: " + (await ov()));
  await desk.getByRole("button", { name: "Sort by sick days" }).click();
  if (!(await ov()).startsWith("Tashana Williams,")) throw new Error("UI overview by sick days: " + (await ov()));
  await desk.getByRole("button", { name: "Sort by sick days" }).click();
  if (!(await ov()).endsWith(",Tashana Williams")) throw new Error("UI overview by sick days, reversed: " + (await ov()));
  await desk.getByRole("button", { name: "Sort by member" }).click();
  if ((await ov()) !== "Kerry-Ann Brown,Shanique Reid,Tashana Williams") throw new Error("UI overview A–Z: " + (await ov()));
  const st = desk.getByRole("table", { name: "Leave by station" });
  const stText = (await st.textContent()).replace(/\s+/g, " ");
  if (!/Buff Bay\s?1 member/.test(stText) || !/Port Antonio\s?2 members/.test(stText)) throw new Error("UI overview by station: " + stText);
  if (await desk.getByRole("button", { name: /Add member|Delete|Save|Approve|Rank allowances/ }).count()) throw new Error("UI overview: something that changes data is showing");
  if (out) await desk.screenshot({ path: `${out}/E9-overview.png` });
  const [sheetFile] = await Promise.all([desk.waitForEvent("download"), desk.getByRole("button", { name: "Download as a spreadsheet" }).click()]);
  const ovCsv = fs.readFileSync(await sheetFile.path(), "utf8").trim().split("\r\n");
  if (sheetFile.suggestedFilename() !== `leave-overview-${cy}.csv` || ovCsv.length !== 4 || !ovCsv[0].startsWith("roll_no,emp_no,full_name") || !ovCsv[3].includes("JFB21056,Tashana Williams,F/Fr.,Buff Bay,5,2,10,5,2,1,18,16,7"))
    throw new Error("UI overview download: " + sheetFile.suggestedFilename() + "\n" + ovCsv.join("\n"));
  await desk.locator(".lt-orow", { hasText: "Tashana Williams" }).click();
  const vs = desk.locator(".lt-modal.is-sheet"); await vs.waitFor(); await desk.waitForTimeout(600);
  const vsText = (await vs.textContent()).replace(/\s+/g, " ");
  if (!vsText.includes("Sick leave") || !vsText.includes("Granted by Asst. Supt. E. Brown.")) throw new Error("UI overview member: " + vsText.slice(0, 400));
  if (await vs.getByRole("button", { name: /Add leave|Edit|Delete member|Save/ }).count()) throw new Error("UI overview member: can change leave");
  if (!(await vs.locator(".lt-member-remarks").getByRole("button", { name: "Add remark" }).count())) throw new Error("UI overview member: no way to add a remark");
  if (out) await desk.screenshot({ path: `${out}/E9b-overview-member.png` });
  await desk.keyboard.press("Escape"); await vs.waitFor({ state: "detached" });
  console.log("✓ UI: the Superintendent sorts everyone's leave any way, by station, downloads it, and can't change leave (only add remarks)");

  // UI: the Superintendent grants leave, from the button and from a member; the leave officer approves.
  await desk.getByRole("button", { name: "Grant leave" }).click();
  const pick = desk.getByRole("dialog", { name: "Grant leave", exact: true }); await pick.waitFor();
  await pick.getByRole("searchbox").fill("kerry");
  if ((await pick.locator(".lt-member").count()) !== 1) throw new Error("UI grant picker: search");
  await pick.locator(".lt-member", { hasText: "Kerry-Ann Brown" }).click();
  const sg = desk.getByRole("dialog", { name: "Grant leave to Kerry-Ann Brown" }); await sg.waitFor();
  await sg.getByLabel("First day").fill(`${cy}-11-23`); await sg.getByLabel("Last day").fill(`${cy}-11-24`);
  if (out) { await desk.waitForTimeout(500); await desk.screenshot({ path: `${out}/E9c-supt-grant.png` }); }
  await sg.getByRole("button", { name: "Send to the leave officer" }).click();
  await sg.waitFor({ state: "detached" }); await pick.waitFor({ state: "detached" });
  const own = desk.locator("#lt-waiting .lt-grant", { hasText: "Kerry-Ann Brown" }); await own.getByRole("button", { name: "Withdraw" }).waitFor();
  await desk.locator(".lt-orow", { hasText: "Kerry-Ann Brown" }).click(); await vs.waitFor();
  await vs.getByText("Waiting for approval").first().waitFor();
  if (await vs.getByRole("button", { name: /Approve/ }).count()) throw new Error("UI: the Superintendent is offered Approve");
  await vs.getByRole("button", { name: "Grant departmental leave" }).click();
  const sg2 = desk.getByRole("dialog", { name: "Grant leave to Kerry-Ann Brown" }); await sg2.waitFor();
  await desk.keyboard.press("Escape"); await sg2.waitFor({ state: "detached" });
  await desk.keyboard.press("Escape"); await vs.waitFor({ state: "detached" });
  await pg2.reload(); await ab.waitFor();
  if (!(await ab.textContent()).includes("From Supt. A. Wildman")) throw new Error("UI approvals: doesn't say the Superintendent granted it");
  await ab.click();
  await ad.locator(".lt-grant", { hasText: "Kerry-Ann Brown" }).getByRole("button", { name: "Don't approve" }).click();
  await ad.getByLabel(/Why not\? Supt\. A\. Wildman sees this/).fill("Too few on that watch.");
  await ad.getByRole("button", { name: "Don't approve" }).click();
  await ad.getByText("Nothing waiting.").waitFor();
  await ad.getByRole("button", { name: "Close" }).first().click(); await ad.waitFor({ state: "detached" });
  await desk.reload(); await desk.locator(".lt-own .lt-grant-reason", { hasText: "Too few on that watch." }).waitFor();
  await q("delete from leave_requests where granted_email = 'supt@example.com'");
  await desk.reload(); await desk.locator(".lt-orow").first().waitFor();
  console.log("✓ UI: the Superintendent grants departmental leave; the leave officer decides, and the reason comes back");

  // UI: change password, from the head of any staff screen.
  await desk.getByRole("button", { name: "Change password" }).click();
  const pw = desk.locator("[aria-modal=true]");
  await pw.getByLabel("Current password").fill("lime-harbour-kettle");
  await pw.getByLabel("New password").first().fill("short");
  await pw.getByLabel("New password again").fill("short");
  await pw.getByRole("button", { name: "Change password" }).click();
  await pw.getByRole("alert").getByText("Use at least 10 characters.").waitFor();
  await pw.getByLabel("New password").first().fill("blue-mountain-coffee");
  await pw.getByLabel("New password again").fill("blue-mountain-coffee");
  await pw.getByRole("button", { name: "Change password" }).click();
  await pw.waitFor({ state: "detached" });
  const [{ ok: pwOk }] = await q("select pass_hash = crypt('blue-mountain-coffee', pass_hash) as ok from officers where email = 'supt@example.com'");
  if (!pwOk) throw new Error("UI change password: not saved");
  await desk.reload(); await desk.locator(".lt-orow").first().waitFor();
  console.log("✓ UI: change password checks the new one, saves it, and stays signed in");

  /* ------------------------------------------------------- remarks */
  await pgx.evaluate(() => localStorage.removeItem("lt:officer"));
  await pgx.goto(`http://localhost:${SITE}/`); await pgx.waitForSelector("#emp");
  const rem = await pgx.evaluate(async () => {
    const { api } = await import("/data.js");
    const out = [];
    const ok = (cond, msg) => { if (!cond) throw new Error("FAILED: " + msg); out.push("✓ " + msg); };
    const fails = async (p, re, msg) => { try { await p; } catch (e) { ok(re.test(e.message), `${msg} (“${e.message}”)`); return; } throw new Error("FAILED (no error): " + msg); };
    await api.signIn("officer@example.com", "secret123");
    const tw = await api.getMember("JFB21056");
    const sick = tw.entries.find((e) => e.kind === "sick");
    const r1 = await api.addRemark({ emp_no: "21056" }, "  Spoke to her  on return. ");
    ok(r1.body === "Spoke to her on return." && r1.author_role === "officer" && r1.entry_id === null, "remarks: the leave officer remarks on a member's page");
    const r2 = await api.addRemark({ emp_no: "JFB21056", entry_id: sick.id }, "Cert seen.\nBack on full duty.");
    ok(r2.entry_id === sick.id && r2.body === "Cert seen.\nBack on full duty.", "and on one spell of leave, line breaks kept");
    await fails(api.addRemark({ emp_no: "JFB21056" }, "   "), /Write the remark first/, "an empty remark is refused");
    ok((await api.memberRemarks("JFB21056")).map((r) => r.id).join() === `${r1.id},${r2.id}`, "a member's remarks, oldest first");
    await api.signOut();

    await api.signIn("asp@example.com", "asp-pass-1");
    await fails(api.addRemark({ emp_no: "JFB21056" }, "Hello"), /own grants only/, "an Assistant Superintendent can't remark on a member's page");
    const [g] = (await api.myGrants()).filter((x) => x.emp_no === "JFB21056");
    const r3 = await api.addRemark({ emp_no: "JFB21056", request_id: g.id }, "Family matter, as discussed.");
    ok(r3.request_id === g.id && r3.entry_id && r3.author_name === "Asst. Supt. E. Brown", "but can on their own grant, and it goes with the approved leave");
    const seen = (await api.memberRemarks("JFB21056")).map((r) => r.body).join(" | ");
    ok(seen === "Spoke to her on return. | Family matter, as discussed.", "and reads the remarks on a member's page and departmental leave, not sick leave's");
    await api.signOut();

    await api.signIn("supt@example.com", "blue-mountain-coffee");
    const all = await api.memberRemarks("JFB21056");
    ok(all.length === 3 && all[2].body === "Family matter, as discussed.", "the Superintendent reads them all");
    await fails(api.deleteRemark(r1.id), /isn't yours/, "and can't delete someone else's");
    const r4 = await api.addRemark({ emp_no: "JFB21056" }, "Noted.");
    await api.deleteRemark(r4.id);
    ok((await api.memberRemarks("JFB21056")).length === 3, "but can add and delete their own");
    await api.signOut();
    const pub = JSON.stringify(await api.lookup("21056"));
    ok(!/Spoke to her|Cert seen|Family matter, as|remark/i.test(pub), "never in the member's own lookup");
    return out;
  });
  console.log(rem.join("\n"));

  // UI: the leave officer, a member's sheet: remarks on their page and on a spell of leave.
  await signIn(pg2, "officer@example.com", "secret123");
  await pg2.locator(".lt-member", { hasText: "Tashana Williams" }).first().click();
  const ts = pg2.locator(".lt-modal.is-sheet"); await ts.waitFor();
  const mr = ts.locator(".lt-member-remarks");
  await mr.getByText("Spoke to her on return.").waitFor();
  await mr.getByLabel("New remark").fill("Asked to see the welfare officer.");
  await mr.getByRole("button", { name: "Add remark" }).click();
  await mr.getByText("Asked to see the welfare officer.").waitFor();
  const er = ts.locator(".lt-entry:has-text('10 Jun') + .lt-entry-remarks");
  await er.locator(".lt-remarks-toggle").click();
  await er.getByText("Back on full duty.").waitFor();
  if (out) { await pg2.waitForTimeout(500); await pg2.screenshot({ path: `${out}/E10-remarks-officer.png` }); }
  const [{ n: mrn }] = await q("select count(*)::int n from remarks where emp_no = 'JFB21056' and entry_id is null and request_id is null");
  if (mrn !== 2) throw new Error("UI remark on the member's page: " + mrn);
  await mr.locator(".lt-remark", { hasText: "Asked to see the welfare officer." }).getByRole("button", { name: "Delete this remark" }).click();
  await pg2.locator("[role=alertdialog]").getByRole("button", { name: "Delete" }).click();
  await mr.getByText("Asked to see the welfare officer.").waitFor({ state: "detached" });
  await ts.getByRole("button", { name: "Close" }).first().click(); await ts.waitFor({ state: "detached" });
  console.log("✓ UI: the leave officer adds and deletes remarks on a member's page, and reads them on their leave");

  // UI: an Assistant Superintendent remarks on their grant.
  await phone.reload();
  const gcard = phone.locator(".lt-grant", { hasText: "Shanique Reid" });
  await gcard.locator(".lt-remarks-toggle").click();
  await gcard.getByLabel("New remark").fill("He asked for the Monday too.");
  await gcard.getByRole("button", { name: "Add remark" }).click();
  await gcard.getByText("He asked for the Monday too.").waitFor();
  const [ar] = await q("select request_id, entry_id, author_role from remarks where body = 'He asked for the Monday too.'");
  if (!ar?.request_id || !ar.entry_id || ar.author_role !== "asupt") throw new Error("UI grant remark: " + JSON.stringify(ar));
  console.log("✓ UI: an Assistant Superintendent remarks on their own grant");
  // And reads a member's remarks before granting: their page and departmental leave, not sick leave's.
  await phone.locator(".lt-member", { hasText: "Tashana Williams" }).click();
  const tg = phone.locator(".lt-modal.is-sheet"); await tg.waitFor();
  const tmr = tg.locator(".lt-member-remarks");
  await tmr.getByText("Spoke to her on return.").waitFor();
  if (await tmr.getByRole("button", { name: "Add remark" }).count()) throw new Error("UI: an Assistant Superintendent can add a remark on a member's page");
  const ter = tg.locator(".lt-entry-remarks", { hasText: "1 remark" });
  await ter.locator(".lt-remarks-toggle").click();
  await ter.getByText("Family matter, as discussed.").waitFor();
  if (/Cert seen|Back on full duty/.test(await tg.textContent())) throw new Error("UI: an Assistant Superintendent sees a remark on sick leave");
  const formTop = (await tg.getByRole("button", { name: "Send to the leave officer" }).boundingBox()).y;
  if (!((await tmr.boundingBox()).y < formTop)) throw new Error("UI: remarks aren't above the grant form");
  if (out) { await phone.waitForTimeout(500); await phone.screenshot({ path: `${out}/E12-remarks-asp.png` }); }
  await tg.getByRole("button", { name: "Cancel" }).click(); await tg.waitFor({ state: "detached" });
  console.log("✓ UI: an Assistant Superintendent reads a member's remarks before granting, not those on sick leave");

  // UI: the Superintendent sees it on the leave, and remarks on the member's page.
  await desk.reload(); await desk.locator(".lt-orow").first().waitFor();
  await desk.locator(".lt-orow", { hasText: "Shanique Reid" }).click();
  const ss = desk.locator(".lt-modal.is-sheet"); await ss.waitFor();
  const lr = ss.locator(".lt-entry-remarks", { hasText: "1 remark" });
  await lr.locator(".lt-remarks-toggle").click();
  await lr.getByText("He asked for the Monday too.").waitFor();
  await ss.locator(".lt-member-remarks").getByLabel("New remark").fill("Good record.");
  await ss.locator(".lt-member-remarks").getByRole("button", { name: "Add remark" }).click();
  await ss.locator(".lt-member-remarks").getByText("Good record.").waitFor();
  if (out) { await desk.waitForTimeout(500); await desk.screenshot({ path: `${out}/E11-remarks-supt.png` }); }
  if (await ss.getByRole("button", { name: /Add leave|Edit|Save/ }).count()) throw new Error("UI: the Superintendent's sheet can change leave");
  console.log("✓ UI: the Superintendent reads remarks on leave and adds their own on a member's page");

  // UI: the leave officer's backup has the remarks; restoring a member puts theirs back, marked as restored.
  await pg2.reload(); await pg2.locator(".lt-member").first().waitFor();
  await more(pg2, "Download");
  const bk = pg2.locator("[aria-modal=true]");
  const [bfile] = await Promise.all([pg2.waitForEvent("download"), bk.getByRole("button", { name: "Backup of everything" }).click()]);
  const bpath = await bfile.path(), saved = JSON.parse(fs.readFileSync(bpath, "utf8"));
  const said = saved.members.find((m) => m.emp_no === "JFB05102").remarks.map((r) => `${r.author_role}: ${r.body}${r.entry_id ? " (on leave)" : ""}`).join(" | ");
  if (said !== "asupt: He asked for the Monday too. (on leave) | supt: Good record.") throw new Error("UI backup remarks: " + said);
  if (!saved.members.find((m) => m.emp_no === "JFB21056").remarks.some((r) => r.body === "Spoke to her on return.")) throw new Error("UI backup: Tashana's remarks missing");
  await pg2.getByText("Backup downloaded", { exact: true }).waitFor();
  await bk.getByRole("button", { name: "Close" }).first().click(); await bk.waitFor({ state: "detached" });
  await pg2.evaluate(async () => (await import("/data.js")).api.deleteMember("JFB05102"));
  await pg2.reload(); await pg2.locator(".lt-member").first().waitFor();
  await more(pg2, "Import members");
  const im = pg2.locator("[aria-modal=true]");
  await im.locator("input[type=file]").setInputFiles(bpath);
  await im.getByText("(with their allowances, leave and 2 remarks)").waitFor();
  await im.getByRole("button", { name: "Add 1 member" }).click(); await im.waitFor({ state: "detached" });
  await pg2.locator(".lt-member", { hasText: "Shanique Reid" }).first().click();
  const rs = pg2.locator(".lt-modal.is-sheet"); await rs.waitFor();
  const rmr = rs.locator(".lt-member-remarks .lt-remark", { hasText: "Good record." });
  await rmr.getByText("restored from a backup").waitFor();
  const rer = rs.locator(".lt-entry-remarks", { hasText: "1 remark" });
  await rer.locator(".lt-remarks-toggle").click();
  await rer.locator(".lt-remark", { hasText: "He asked for the Monday too." }).getByText("restored from a backup").waitFor();
  if (out) { await pg2.waitForTimeout(500); await pg2.screenshot({ path: `${out}/E13-remarks-restored.png` }); }
  const [{ n: rn }] = await q("select count(*)::int n from remarks where emp_no = 'JFB05102' and restored_at is not null");
  if (rn !== 2) throw new Error("UI restore: restored remarks " + rn);
  console.log("✓ UI: the backup has the remarks, and restoring a member puts theirs back, marked as restored");
  // UI: a record's calendar turns by the month and opens out to the year; a kind of leave opens as days to count.
  const cal = await (await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1 })).newPage();
  cal.on("pageerror", (e) => errs.push(String(e)));
  await cal.goto(`http://localhost:${SITE}/`);
  await cal.fill("#emp", "05102"); await cal.click("button[type=submit]"); await cal.waitForSelector(".lt-balances");
  if ((await cal.locator(".lt-strip .lt-day.is-today[aria-pressed=true]").count()) !== 1) throw new Error("UI record: the strip of days doesn't open on today");
  await cal.locator(".lt-entry", { hasText: "16–18 Nov" }).click();
  await cal.getByRole("img", { name: new RegExp(`^November ${cy}: departmental leave 16–18 Nov`) }).waitFor();
  if ((await cal.locator(".lt-grid .is-focus").count()) !== 3) throw new Error("UI calendar: the tapped spell isn't picked out");
  await cal.getByRole("button", { name: "Month before" }).click();
  await cal.getByRole("img", { name: new RegExp(`^October ${cy}: `) }).waitFor();
  await cal.getByRole("radio", { name: "Year" }).click();
  await cal.locator(".lt-planner .lt-pl-month").nth(11).click();
  await cal.getByRole("img", { name: new RegExp(`^November ${cy}: `) }).waitFor();
  await cal.getByRole("button", { name: /^Departmental leave: .* Show the days$/ }).click();
  const count = cal.getByRole("dialog", { name: "Departmental leave" }); await count.waitFor();
  if ((await count.locator(".lt-days > i").count()) !== 26) throw new Error("UI: the allowance isn't drawn as days to count");
  await count.getByRole("button", { name: "Close" }).click(); await count.waitFor({ state: "detached" });
  await cal.context().close();
  console.log("✓ UI: the calendar turns by month and year, and an allowance opens as days to count");

  // UI: every year on a record can be reached, however many there are, and
  // its leave is on the planner.
  await q("insert into entries (id, emp_no, kind, start_date, end_date, days) select gen_random_uuid(), 'JFB05102', 'sick', make_date(y, 3, 2), make_date(y, 3, 4), 3 from generate_series($1::int - 7, $1::int - 3) y", [cy]);
  const small = await (await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 })).newPage();
  small.on("pageerror", (e) => errs.push(String(e)));
  const fits = async (what) => {
    const over = await small.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 0) throw new Error(`UI small phone: ${what} runs ${over}px off the side`);
  };
  await small.goto(`http://localhost:${SITE}/`);
  await small.fill("#emp", "05102"); await fits("the lookup"); await small.click("button[type=submit]");
  await small.waitForSelector(".lt-balances"); await fits("a record");
  await small.getByRole("combobox", { name: "Year" }).selectOption(String(cy - 7));
  await small.getByRole("heading", { name: `Leave taken in ${cy - 7}` }).waitFor();
  await small.getByRole("img", { name: `${cy - 7} planner: 1 spell of leave, listed below` }).waitFor();
  if ((await small.locator(".lt-planner b.is-sick").count()) !== 1 || (await small.locator(".lt-entry").count()) !== 1) throw new Error("UI: an old year's leave isn't shown");
  console.log("✓ UI: a record's older years can all be reached, on a small phone too");

  // UI: no signal while checking who's signed in: say so, and offer another go.
  await small.route(/\/auth\/me/, (r) => r.abort());
  await signIn(small, "officer@example.com", "secret123");
  await small.getByRole("heading", { name: "Couldn't open the records" }).waitFor();
  if (await small.getByText("can't be used here").count()) throw new Error("UI: blames the account for a lost connection");
  await small.unroute(/\/auth\/me/);
  await small.getByRole("button", { name: "Try again" }).click();
  await small.locator(".lt-member").first().waitFor(); await fits("the officer's list");
  console.log("✓ UI: a lost connection at sign-in can be tried again");

  // UI: a spreadsheet starts with the mark Excel needs to read accents.
  await more(small, "Download");
  const [csvFile] = await Promise.all([small.waitForEvent("download"), small.getByRole("button", { name: "All leave as a spreadsheet" }).click()]);
  if (fs.readFileSync(await csvFile.path()).subarray(0, 3).toString("hex") !== "efbbbf") throw new Error("UI: the spreadsheet has no byte-order mark");
  await small.keyboard.press("Escape");
  console.log("✓ UI: spreadsheets open in Excel with accents and dashes intact");

  // UI: a slow answer for one Approvals tab never fills the other.
  await small.getByRole("button", { name: "Approvals", exact: true }).click();
  const appr = small.getByRole("dialog", { name: "Approvals" });
  await appr.getByRole("radio", { name: "Decided" }).click();
  await appr.locator(".lt-status").first().waitFor();
  await small.route(/requests\?status=pending/, async (r) => { await new Promise((f) => setTimeout(f, 700)); await r.continue(); });
  await appr.getByRole("radio", { name: "Waiting" }).click();
  await appr.getByRole("radio", { name: "Decided" }).click();
  await appr.locator(".lt-status").first().waitFor();
  await small.waitForTimeout(1000);
  if (!(await appr.locator(".lt-status").count())) throw new Error("UI approvals: the slow tab's answer replaced the one showing");
  console.log("✓ UI: switching Approvals tabs quickly shows the right one");

  // UI: the dock at the foot of a phone: approvals counted, and the count
  // drops when a member with a grant waiting is deleted.
  await small.unroute(/requests\?status=pending/);
  await small.keyboard.press("Escape"); await appr.waitFor({ state: "detached" });
  await q("insert into members (emp_no, full_name) values ('JFB26901', 'Test Dockside')");
  await q(`insert into leave_requests (emp_no, kind, start_date, end_date, days, granted_email, granted_name)
    values ('JFB26901', 'departmental', make_date($1::int, 6, 1), make_date($1::int, 6, 2), 2, 'asp@example.com', 'Asst. Supt. E. Brown')`, [cy]);
  await small.reload(); await small.locator(".lt-member", { hasText: "Test Dockside" }).waitFor();
  const waiting = async () => (await q("select count(*)::int n from leave_requests where status = 'pending'"))[0].n;
  const dock = small.getByRole("navigation", { name: "Main actions" });
  const badge = (n) => small.waitForFunction((v) => (document.querySelector(".lt-dock .lt-badge")?.textContent || "0") === v, String(n), { timeout: 4000 });
  const before = await waiting();
  await badge(before);
  await dock.getByRole("button", { name: "Find a member" }).click();
  if (!(await small.evaluate(() => document.activeElement?.type === "search"))) throw new Error("UI dock: Find doesn't go to the search box");
  await small.keyboard.type("jfb 26901");
  await small.waitForFunction(() => document.querySelectorAll(".lt-member").length === 1);
  await small.locator(".lt-member").click();
  const gone = small.locator(".lt-modal.is-sheet"); await gone.waitFor();
  await gone.getByRole("radio", { name: "Details" }).click();
  await gone.getByRole("button", { name: "Delete member" }).click();
  await small.locator("[role=alertdialog]").getByRole("button", { name: "Delete" }).click();
  await gone.waitFor({ state: "detached" });
  await badge(before - 1);
  if ((await waiting()) !== before - 1) throw new Error("UI dock: the deleted member's grant is still waiting");
  console.log("✓ UI: the phone's dock finds a member by number as the roll writes it, and its count drops when they're deleted");

  // UI: tapping a spell picks it out on the planner; tapping again lets go.
  // With reduced motion on, nothing keeps moving.
  const calm = await (await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
  calm.on("pageerror", (e) => errs.push(String(e)));
  await calm.goto(`http://localhost:${SITE}/`);
  await calm.fill("#emp", "05102"); await calm.click("button[type=submit]");
  await calm.waitForSelector(".lt-balances");
  await calm.getByRole("combobox", { name: "Year" }).selectOption(String(cy - 7));
  const spell = calm.locator(".lt-entry").first();
  await calm.getByRole("heading", { name: `Leave taken in ${cy - 7}` }).waitFor();
  await spell.click();
  await calm.locator(".lt-planner.has-focus b.is-focus").waitFor();
  if ((await spell.getAttribute("aria-pressed")) !== "true") throw new Error("UI planner: the tapped spell isn't marked");
  await spell.click();
  await calm.locator(".lt-planner.has-focus").waitFor({ state: "detached" });
  await calm.waitForTimeout(200);
  const moving = await calm.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  if (moving) throw new Error(`UI reduced motion: ${moving} animations still running`);
  console.log("✓ UI: a tapped spell is picked out on the planner, and reduced motion is respected");

  // UI: the overview's months add up to the year's totals, and can be picked.
  await signIn(calm, "supt@example.com", "blue-mountain-coffee");
  await calm.locator(".lt-months button").first().waitFor();
  const bars = await calm.$$eval(".lt-months button", (els) => els.map((e) => +e.getAttribute("aria-label").match(/, ([\d.]+) days? in all$/)[1]));
  const yearDays = (await q("select coalesce(sum(e.days), 0)::float n from entries e join members m using (emp_no) where m.active and e.kind in ('sick', 'departmental') and extract(year from e.start_date) = $1", [cy]))[0].n;
  if (bars.length !== 12 || bars.reduce((a, x) => a + x, 0) !== yearDays) throw new Error(`UI months: ${bars.join()} should add up to ${yearDays}`);
  await calm.locator(".lt-months button").nth(0).click();
  if (!(await calm.locator(".lt-monthsay").textContent()).includes("January")) throw new Error("UI months: picking January doesn't show it");
  await calm.getByRole("navigation", { name: "On this page" }).getByRole("button", { name: "Waiting" }).click();
  await calm.waitForFunction(() => document.querySelector("#lt-waiting").getBoundingClientRect().top < innerHeight);
  if (await calm.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error("UI months: the overview runs off the side");
  console.log("✓ UI: the overview's months add up to the year, and its dock goes down the page");

  // UI: a browser that blocks storage can still look up leave and sign in.
  const blocked = await (await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1 })).newPage();
  blocked.on("pageerror", (e) => errs.push(String(e)));
  await blocked.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } }));
  await blocked.goto(`http://localhost:${SITE}/`);
  await blocked.fill("#emp", "05102"); await blocked.click("button[type=submit]");
  await blocked.waitForSelector(".lt-balances");
  await signIn(blocked, "officer@example.com", "secret123");
  await blocked.locator(".lt-member").first().waitFor();
  console.log("✓ UI: works with storage blocked");
  if (errs.length) throw new Error("page errors: " + JSON.stringify(errs));
  console.log("✓ App against the API: all checks passed");
} finally {
  await b.close();
  site.close();
  api.close();
  await db.end();
}
process.exit(0);
