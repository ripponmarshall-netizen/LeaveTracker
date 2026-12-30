/* Temporary: pictures and checks of the app's own on-device demo with made-up people. */
import http from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import vm from "node:vm";
const req = createRequire(process.cwd() + "/x.js");
const { chromium, webkit } = req("playwright");
const axe = await readFile(req.resolve("axe-core/axe.min.js"), "utf8");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".json": "application/json", ".png": "image/png" };
const [PART, SCHEME = "light"] = process.argv.slice(2); // new | old | desk | widths | reduce
const root = PART === "old" ? path.join(process.cwd(), "old") : process.cwd();
const server = http.createServer(async (q, r) => {
  let f = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (f.endsWith("/")) f += "index.html";
  if (f === "/config.js") return r.writeHead(200, { "content-type": "text/javascript" }).end('window.LT_CONFIG={api:"",contact:"the Divisional leave officer"}');
  try { const b = await readFile(path.join(root, path.normalize(f))); r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "text/plain" }).end(b); } catch { r.writeHead(404).end(); }
}).listen(0);
await new Promise((f) => server.once("listening", f));
const PORT = server.address().port;
await mkdir("shots", { recursive: true });
const box = { window: {} };
vm.runInNewContext(await readFile("look-check/sample-data.js", "utf8"), box);
const S = box.window.SAMPLE, log = [], say = (...x) => { console.log(...x); log.push(x.join(" ")); };
const tag = `${PART}-${SCHEME}`, save = () => writeFile(`shots/log-${tag}.txt`, log.join("\n") + "\n");
for (const ev of ["unhandledRejection", "uncaughtException"]) process.on(ev, async (e) => { say("STOPPED", e?.stack || e); await save(); process.exit(1); });
const KIND = { s: "sick", d: "departmental" };
const members = S.members.map((m) => ({ uid: "u" + m.no, emp_no: m.emp, full_name: m.name, rank: m.rank, station: m.station, roll_order: m.no, active: true, updated_at: m.upd + ":00-05:00",
  entitlements: [{ year: 2026, sick_days: m.sick, dept_days: m.dept }], entries: m.e.map(([k, a, b, days, cert, note], i) => ({ id: m.emp + i, kind: KIND[k], start_date: a, end_date: b, days, certified: !!cert, note: note || "" })) }));
const g0 = S.grants.map((g) => ({ id: g.id, emp_no: g.emp, start_date: g.a, end_date: g.b, days: g.days, note: g.note, granted_at: "2026-09-14T14:00:00-05:00", granted_email: "asp@demo", granted_name: g.by, status: "pending", kind: "departmental", decided_by: "", decided_at: null, reason: "" }));
const grants = [...g0, { ...g0[0], id: 91, emp_no: members[4].emp_no, start_date: "2026-10-05", end_date: "2026-10-07", days: 3, status: "rejected", reason: "Short-staffed that week.", decided_by: "officer@demo", decided_at: "2026-09-12T10:00:00-05:00" },
  { ...g0[0], id: 92, emp_no: members[5].emp_no, start_date: "2026-11-02", end_date: "2026-11-06", days: 5, status: "approved", decided_by: "officer@demo", decided_at: "2026-09-11T10:00:00-05:00" }];
const phone = { viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const br = await (PART === "old" || PART === "desk" ? chromium : webkit).launch();
const open = async (role, more = {}) => {
  const c = await br.newContext({ ...phone, timezoneId: "America/Jamaica", locale: "en-GB", colorScheme: SCHEME, ...more }), p = await c.newPage();
  await p.clock.setFixedTime(new Date(S.today + "T09:30:00-05:00"));
  await p.addInitScript(([m, g, role]) => {
    if (!localStorage.getItem("lt:demo:v4")) { localStorage.setItem("lt:demo:v4", JSON.stringify(m)); localStorage.setItem("lt:demo:v4:grants", JSON.stringify(g)); localStorage.setItem("lt:demo:v4:remarks", "[]"); }
    if (role) sessionStorage.setItem("lt:demo:session", JSON.stringify({ email: role + "@demo", role, name: { supt: "Supt. A. Wildman", asupt: "Asst. Supt. E. Brown" }[role] || null }));
    addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = ".lt-banner{display:none!important}"; document.head.append(s); });
  }, [members, grants, role && role.replace("asp", "asupt")]);
  p.on("pageerror", (e) => say("ERROR", tag, role, e.message));
  p.on("console", (m) => m.type() === "error" && say("CONSOLE", tag, m.text()));
  await p.goto(`http://localhost:${PORT}/` + (role ? "#admin" : "")); await p.waitForTimeout(1700);
  return p;
};
const done = new Set();
const shot = async (p, n, full) => {
  await p.waitForTimeout(700);
  await p.screenshot({ path: `shots/${tag}-${n}.png`, fullPage: !!full });
  if (PART === "old" || done.has(n)) return;
  done.add(n);
  await p.evaluate(axe);
  const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })).violations.map((v) => v.id + ": " + v.nodes.slice(0, 4).map((n) => n.target + " " + (n.any[0]?.message || "").slice(0, 140)).join(" | ")));
  if (v.length) say("axe", tag, n, "\n  " + v.join("\n  "));
};
const step = async (n, f) => { try { await f(); } catch (e) { say("STEP FAILED", tag, n, e.message.split("\n").slice(0, 3).join(" ")); } };
const esc = async (p) => { await p.keyboard.press("Escape"); await p.waitForTimeout(450); };
const btn = (p, name, o = {}) => p.getByRole("button", { name, exact: true, ...o });
const tool = async (p, name) => { if (PART !== "old") { await btn(p, "More").click(); await p.waitForTimeout(350); } await btn(p, name).last().click(); await p.waitForTimeout(500); };

if (PART === "new" || PART === "old") {
  let p = await open("");
  await step("lookup", async () => { await shot(p, "lookup"); await shot(p, "lookup-full", true); await p.locator("#emp").fill("120"); await shot(p, "lookup-typing"); say("dawn", await p.locator(".lt-dawn-dot.is-lit").count(), await p.locator(".lt-dawn .lt-sun").getAttribute("style").catch(() => "")); });
  await step("record", async () => { await p.locator("#emp").fill("12034"); await p.keyboard.press("Enter"); await p.waitForTimeout(1500); await shot(p, "record"); await shot(p, "record-full", true); });
  if (PART === "new") {
    await step("year", async () => { await p.getByRole("radio", { name: "Year" }).click(); await p.waitForTimeout(150); await p.screenshot({ path: `shots/${tag}-morph.png` }); await p.locator(".lt-calendar").scrollIntoViewIfNeeded(); await shot(p, "year"); await p.locator(".lt-entry").nth(1).click(); await shot(p, "year-focus"); });
    await step("kind", async () => { await p.locator("button.lt-balance").nth(1).click(); await shot(p, "kind"); await esc(p); });
    await step("day", async () => { await p.locator(".lt-day").nth(30).click(); await shot(p, "day"); });
  }
  await p.context().close();
  p = await open(""); await p.goto(`http://localhost:${PORT}/#admin`); await p.waitForTimeout(900);
  await step("signin", async () => { await shot(p, "signin"); }); await p.context().close();
  p = await open("officer");
  await step("officer", async () => { await shot(p, "officer"); await shot(p, "officer-full", true); });
  if (PART === "new") {
    await step("menu", async () => { await btn(p, "More").click(); await shot(p, "menu"); await esc(p); });
    await step("away", async () => { await p.locator(".lt-awayline").click(); await shot(p, "away"); await esc(p); });
  }
  await step("approvals", async () => { await p.locator(".lt-approvals").click(); await shot(p, "approvals"); await p.getByRole("dialog", { name: "Approvals" }).getByRole("button", { name: "Don't approve" }).first().click(); await shot(p, "decline"); await esc(p); });
  await step("ranks", async () => { await tool(p, "Rank allowances"); await shot(p, "ranks"); await esc(p); });
  await step("import", async () => { await tool(p, "Import members"); await shot(p, "import"); await esc(p); });
  await step("download", async () => { await tool(p, "Download"); await shot(p, "download"); await esc(p); });
  await step("password", async () => { await tool(p, "Change password"); await shot(p, "password"); await esc(p); });
  await step("log", async () => { await p.locator(".lt-dock").getByRole("button", { name: "Change log" }).click(); await shot(p, "log"); await esc(p); });
  await step("add", async () => { await p.locator(".lt-dock").getByRole("button", { name: "Add member" }).click(); await shot(p, "add"); await esc(p); });
  await step("sheet", async () => {
    await p.locator(".lt-member").nth(3).click(); await p.waitForTimeout(800); await shot(p, "sheet");
    const m = p.locator(".lt-modal.is-sheet"); await m.evaluate((e) => (e.scrollTop = 620)); await shot(p, "sheet-2");
    for (const t of ["Allowance", "Details", "History"]) { await m.evaluate((e) => (e.scrollTop = 0)); await m.getByRole("radio", { name: t }).click(); await shot(p, "sheet-" + t.toLowerCase()); }
    await m.getByRole("radio", { name: "Leave" }).click(); await btn(m, "Add leave").click(); await shot(p, "addleave"); await esc(p);
    await m.getByRole("radio", { name: "Details" }).click(); await btn(m, "Delete member").click(); await shot(p, "confirm"); await esc(p);
  });
  await p.context().close();
  if (PART === "new") { p = await open("officer"); await step("approve", async () => { const y = p.locator(".lt-panel").getByRole("button", { name: "Approve", exact: true }).first(); await y.click(); for (const [i, ms] of [[1, 260], [2, 500], [3, 900], [4, 1500]]) { await p.waitForTimeout(ms); await p.screenshot({ path: `shots/${tag}-approve-${i}.png` }); } say("after approving:", (await p.locator(".lt-approvals").innerText()).replace(/\n/g, " ")); }); await p.context().close(); }
  p = await open("asp");
  await step("asupt", async () => { await shot(p, "asupt"); await shot(p, "asupt-full", true); await p.locator(".lt-member").nth(2).click(); await shot(p, "grant"); { const g = p.locator(".lt-modal .lt-grid"); await g.locator("button").nth(9).click(); await g.locator("button").nth(12).click(); await shot(p, "grant-tapped"); await g.locator("button[tabindex='0']").focus(); await p.keyboard.press("ArrowDown"); await shot(p, "grant-keys"); } await p.locator(".lt-modal").evaluate((e) => (e.scrollTop = 9999)); await shot(p, "grant-2"); }); await p.context().close();
  p = await open("supt");
  await step("supt", async () => { await shot(p, "supt"); await shot(p, "supt-full", true); });
  await step("picker", async () => { await p.locator(".lt-dock").getByRole("button", { name: "Grant leave" }).click(); await shot(p, "picker"); await p.locator(".lt-modal .lt-member").nth(0).click(); await shot(p, "suptgrant");
    const m = p.locator(".lt-modal.is-sheet"); await m.getByLabel("First day").fill("2026-10-12"); await m.getByLabel("Last day").fill("2026-10-16"); await m.locator(".lt-card").first().evaluate((e) => e.scrollIntoView({ block: "start" })); await shot(p, "suptgrant-2");
    await btn(m, "Send to the leave officer").click(); await p.waitForTimeout(1500); await p.locator("#lt-waiting").scrollIntoViewIfNeeded(); await p.waitForTimeout(3000); await shot(p, "suptwaiting"); });
  await step("view", async () => { await p.locator(".lt-orow").nth(1).click(); await p.waitForTimeout(500); await shot(p, "view"); }); await p.context().close();
}
if (PART === "desk") {
  const more = async () => {}; const D = { viewport: { width: 1366, height: 860 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false };
  let p = await open("", D);
  await step("lookup", async () => { await shot(p, "lookup"); await p.locator("#emp").fill("120"); await shot(p, "lookup-typing"); await p.locator("#emp").fill("12034"); await p.keyboard.press("Enter"); await p.waitForTimeout(1500); await shot(p, "record", true); await p.getByRole("radio", { name: "Year" }).click(); await shot(p, "record-year", true); }); await p.context().close();
  p = await open("officer", D); await step("officer", async () => { await shot(p, "officer", true); await p.locator(".lt-member").nth(3).click(); await shot(p, "sheet"); await esc(p); }); await p.context().close();
  p = await open("supt", D); await step("supt", async () => { await shot(p, "supt", true); }); await p.context().close();
  p = await open("asp", D); await step("asupt", async () => { await shot(p, "asupt", true); }); await p.context().close();
}
if (PART === "widths") for (const w of [320, 390, 720, 1280]) for (const role of ["", "signin", "officer", "asp", "supt"]) {
  const p = await open(role === "signin" ? "" : role, { viewport: { width: w, height: 800 }, isMobile: w < 700 });
  await step(w + role, async () => {
    if (role === "signin") { await p.goto(`http://localhost:${PORT}/#admin`); await p.waitForTimeout(1500); }
    const look = async (n) => { const r = await p.evaluate(() => { const W = document.documentElement.clientWidth, t = (x) => (x.className?.baseVal ?? x.className) || x.tagName; const sr = ".lt-strip,svg,.sr-only"; return { over: document.documentElement.scrollWidth - W, out: [...document.querySelectorAll("#app *")].filter((x) => { const b = x.getBoundingClientRect(); return b.width && !x.closest(sr) && (b.right > W + 1 || b.left < -1); }).slice(0, 4).map(t), cut: [...document.querySelectorAll("button,h1,h2,h3,b,small,span,p,dt,dd")].filter((x) => x.scrollWidth > x.clientWidth + 1 && x.clientWidth && getComputedStyle(x).display !== "inline" && !x.closest(sr + ",.lt-digits")).slice(0, 6).map((x) => t(x) + ":" + x.textContent.trim().slice(0, 24)) }; }); if (r.over > 0 || r.out.length || r.cut.length) say("width", w, n, JSON.stringify(r)); };
    await look(role || "lookup");
    if (role === "") { await p.locator("#emp").fill("12034"); await p.keyboard.press("Enter"); await p.waitForTimeout(1800); await look("record"); await p.getByRole("radio", { name: "Year" }).click(); await p.waitForTimeout(700); await look("year"); }
    if (role === "officer") { await p.locator(".lt-member").nth(3).click(); await p.waitForTimeout(700); await look("sheet"); }
    if (role === "asp") { await p.locator(".lt-member").nth(3).click(); await p.waitForTimeout(700); await look("grant sheet"); }
    if (w === 320 || w === 720) await p.screenshot({ path: `shots/w${w}-${role || "record"}.png` });
  });
  await p.context().close();
}
if (PART === "reduce") for (const role of ["", "officer", "supt"]) {
  const p = await open(role, { reducedMotion: "reduce" }), run = () => p.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  if (!role) { await p.locator("#emp").fill("12034"); await p.keyboard.press("Enter"); await p.waitForTimeout(200); await p.getByRole("radio", { name: "Year" }).click(); }
  if (role === "officer") { await p.locator(".lt-panel").getByRole("button", { name: "Approve", exact: true }).first().click(); }
  await p.waitForTimeout(400); say("reduce motion", role || "record", "running:", await run());
  await p.screenshot({ path: `shots/reduce-${role || "record"}.png` }); await p.context().close();
}
say("finished", tag); await save(); await br.close(); server.close(); process.exit(0);
