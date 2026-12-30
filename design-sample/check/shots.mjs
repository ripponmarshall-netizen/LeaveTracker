/* Takes pictures of the design sample and of the app as it is now (its
   on-device demo, given the same made-up people), and checks the sample.
   Run by GitHub Actions on the sample's own branch. */
import http from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import vm from "node:vm";
const { chromium, webkit } = createRequire(import.meta.url)("playwright");
const axe = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".json": "application/json", ".png": "image/png" };
const root = process.cwd(), PART = process.argv[2]; // before | webkit | chromium | widths | reduce
const PORT = 8100 + ["before", "webkit", "chromium", "widths", "reduce"].indexOf(PART);
const server = http.createServer(async (q, r) => {
  let f = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (f.endsWith("/")) f += "index.html";
  if (f === "/config.js") return r.writeHead(200, { "content-type": "text/javascript" }).end('window.LT_CONFIG={api:"",contact:"the Divisional leave officer"}');
  try { const b = await readFile(path.join(root, path.normalize(f))); r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "text/plain" }).end(b); } catch { r.writeHead(404).end(); }
}).listen(PORT);
await mkdir("shots", { recursive: true });
const box = { window: {} };
vm.runInNewContext(await readFile("design-sample/sample-data.js", "utf8"), box);
const S = box.window.SAMPLE, log = [];
const say = (...x) => { console.log(...x); log.push(x.join(" ")); };
const pause = (p, ms) => p.waitForTimeout(ms);
process.on("unhandledRejection", async (e) => { await writeFile(`shots/log-${PART}.txt`, log.join("\n") + "\nSTOPPED " + (e?.stack || e)); process.exit(1); });
process.on("uncaughtException", async (e) => { await writeFile(`shots/log-${PART}.txt`, log.join("\n") + "\nSTOPPED " + (e?.stack || e)); process.exit(1); });
const base = { viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: "America/Jamaica", locale: "en-GB" };

/* ---- before: v4.0's demo with the same people */
const cr = ["before", "chromium"].includes(PART) && await chromium.launch();
const KIND = { s: "sick", d: "departmental" };
const members = S.members.map((m) => ({ uid: "u" + m.no, emp_no: m.emp, full_name: m.name, rank: m.rank, station: m.station, roll_order: m.no, active: true, updated_at: m.upd + ":00-05:00",
  entitlements: [{ year: 2026, sick_days: m.sick, dept_days: m.dept }], entries: m.e.map(([k, a, b, days, cert, note], i) => ({ id: m.emp + i, kind: KIND[k], start_date: a, end_date: b, days, certified: !!cert, note: note || "" })) }));
const grants = S.grants.map((g) => ({ id: g.id, emp_no: g.emp, start_date: g.a, end_date: g.b, days: g.days, note: g.note, granted_at: "2026-09-14T14:00:00-05:00", granted_email: "asp@demo", granted_name: g.by, status: "pending", kind: "departmental", decided_by: "", decided_at: null, reason: "" }));
if (PART === "before") for (const scheme of ["light", "dark"]) {
  const open = async (role) => {
    const c = await cr.newContext({ ...base, colorScheme: scheme });
    const p = await c.newPage();
    await p.clock.setFixedTime(new Date(S.today + "T09:30:00-05:00"));
    await p.addInitScript(([m, g, role]) => {
      localStorage.setItem("lt:demo:v4", JSON.stringify(m)); localStorage.setItem("lt:demo:v4:grants", JSON.stringify(g)); localStorage.setItem("lt:demo:v4:remarks", "[]");
      if (role) sessionStorage.setItem("lt:demo:session", JSON.stringify({ email: role + "@demo", role, name: null }));
      addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = ".lt-banner{display:none!important}"; document.head.append(s); });
    }, [members, grants, role]);
    p.on("pageerror", (e) => say("before error", e.message));
    await p.goto(`http://localhost:${PORT}/` + (role ? "#admin" : ""));
    await pause(p, 1500);
    return p;
  };
  let p = await open("");
  await p.locator("#emp").fill("12034"); await p.keyboard.press("Enter"); await pause(p, 2500);
  await p.screenshot({ path: `shots/before-member-${scheme}.png` }); await p.screenshot({ path: `shots/before-member-${scheme}-full.png`, fullPage: true }); await p.context().close();
  p = await open("officer"); await pause(p, 1500);
  await p.screenshot({ path: `shots/before-officer-${scheme}.png` });
  await p.locator(".lt-approvals").click().catch(() => say("no approvals button")); await pause(p, 1500); await p.screenshot({ path: `shots/before-approvals-${scheme}.png` }); await p.context().close();
  p = await open("supt"); await pause(p, 1500);
  await p.screenshot({ path: `shots/before-supt-${scheme}.png` }); await p.screenshot({ path: `shots/before-supt-${scheme}-full.png`, fullPage: true }); await p.context().close();
}

/* ---- after: the sample, in Safari's engine and Chromium */
const URL_ = `http://localhost:${PORT}/design-sample/`;
const watch = (p, tag) => { p.on("pageerror", (e) => say("ERROR", tag, e.message)); p.on("console", (m) => m.type() === "error" && say("CONSOLE", tag, m.text())); };
const wk = ["webkit", "widths", "reduce"].includes(PART) && await webkit.launch();
for (const [name, br] of [["webkit", wk], ["chromium", cr]]) if (name === PART) for (const scheme of ["light", "dark"]) {
  const c = await br.newContext({ ...base, colorScheme: scheme }), p = await c.newPage();
  watch(p, name + " " + scheme);
  const shot = (n, o) => p.screenshot({ path: `shots/after-${n}-${scheme}${name === "webkit" ? "" : "-cr"}.png`, ...o });
  for (const role of ["member", "officer", "supt"]) {
    await p.goto(URL_ + "#" + role); await p.reload(); await pause(p, 1600);
    await shot(role);
    if (name === "webkit") { await p.addStyleTag({ content: "#strip{display:none}" }); await pause(p, 1500); await shot("clean-" + role); await p.reload(); await pause(p, 1300); }
    if (name === "webkit") await shot(role + "-full", { fullPage: true });
    await p.evaluate(axe);
    const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })).violations.map((v) => v.id + ": " + v.nodes.slice(0, 4).map((n) => n.target + " " + (n.any[0]?.message || "").slice(0, 130)).join(" | ")));
    say("axe", name, scheme, role, v.length ? "\n  " + v.join("\n  ") : "clean");
  }
  if (name === "webkit") {
    await p.goto(URL_ + "#member"); await p.reload(); await pause(p, 1300);
    await p.locator('.mode [data-v="y"]').click(); await pause(p, 90); await shot("morph-1"); await pause(p, 700);
    await p.locator(".cal").scrollIntoViewIfNeeded(); await shot("year", { fullPage: true });
    await p.locator('.yr[data-m="3"]').click(); await pause(p, 170); await shot("morph-2"); await pause(p, 600); await shot("april");
    await p.evaluate(() => scrollTo(0, 0)); await p.locator('.sun[data-kind="d"]').click(); await pause(p, 1200); await shot("sun-open"); await p.keyboard.press("Escape"); await pause(p, 400);
    await p.goto(URL_ + "#officer"); await p.reload(); await pause(p, 1300);
    await p.locator('.day[data-d="2026-09-18"]').click(); await pause(p, 500); await p.locator("[data-away]").click(); await pause(p, 700); await shot("away"); await p.keyboard.press("Escape"); await pause(p, 400); await p.locator("#approvals").scrollIntoViewIfNeeded(); await p.evaluate(() => document.querySelector("#approvals").scrollIntoView()); await shot("approve-0");
    await p.locator("[data-yes]").first().click(); await pause(p, 160); await shot("approve-1"); await pause(p, 750); await shot("approve-2"); await pause(p, 2200); await shot("approve-3");
    say(scheme, "after approving:", await p.locator("#wt").innerText(), "| total", await p.locator('[data-total="d"]').innerText(), "| Damion", await p.locator('[data-emp="JFB19015"]').innerText());
    await p.locator('[data-emp="JFB19015"]').click(); await pause(p, 1300); await shot("sheet");
    await p.locator(".panel [data-kind=d]").click(); await pause(p, 900); await shot("sheet-sun"); await p.locator("[data-close]").click(); await pause(p, 300);
    say("back to member sheet:", await p.locator(".panel h2").first().innerText()); await p.locator("[data-close]").click(); await pause(p, 400);
    await p.locator("[data-no]").first().click({ force: true }).catch((e) => say("no", e.message)); await pause(p, 600); await p.locator("#sendno").click(); await shot("decline"); await p.locator("#why").fill("Cover needed"); await p.locator("#sendno").click(); await pause(p, 1500); say("after declining:", await p.locator("#wt").innerText());
    await p.locator("[data-yes]").last().click(); await pause(p, 3500); say("last:", await p.locator("#wt").innerText(), "|", await p.locator("#grants").innerText());
    await p.goto(URL_ + "#supt"); await p.reload(); await pause(p, 1300); await p.locator("[data-more]").click(); await pause(p, 600); await shot("more");
    const h = await p.locator(".grab").boundingBox(); await p.mouse.move(120, h.y + 20); await p.mouse.down(); await p.mouse.move(120, h.y + 120, { steps: 5 }); await p.mouse.move(120, h.y + 330, { steps: 5 }); await p.mouse.up(); await pause(p, 500); say("sheet after a drag down:", await p.locator("#sheet").getAttribute("data-state"));
    await p.locator('.col[data-m="8"]').click(); await p.locator('.sortby [data-v="d"]').click(); await pause(p, 160); await shot("glide"); await pause(p, 600);
    await p.locator('[data-to="totals"]').click(); await p.locator('.groupby [data-v="rank"]').click(); await pause(p, 1200); await shot("totals");
  }
  await c.close();
}
/* widths, small targets, and Reduce Motion */
if (PART === "widths") for (const w of [360, 375, 402, 430, 720, 1280]) {
  const c = await wk.newContext({ ...base, viewport: { width: w, height: 800 }, isMobile: w < 700 }), p = await c.newPage(); watch(p, "w" + w);
  for (const role of ["member", "officer", "supt"]) {
    await p.goto(URL_ + "#" + role); await p.reload(); await pause(p, 1200);
    if (role === "member") await p.locator('.mode [data-v="y"]').click();
    await pause(p, 600);
    const r = await p.evaluate(() => { const W = document.documentElement.clientWidth; return { over: document.documentElement.scrollWidth - W, out: [...document.querySelectorAll("#view *, #strip *, #dock *")].filter((x) => { const b = x.getBoundingClientRect(); return b.width && !x.closest(".days,.sorts,svg,.sr") && (b.right > W + 1 || b.left < -1); }).slice(0, 4).map((x) => x.className || x.tagName), cut: [...document.querySelectorAll("button,h1,h2,h3,b,small,span,p")].filter((x) => x.scrollWidth > x.clientWidth + 1 && x.clientWidth && !x.closest(".sr,.sorts,.days,.dg,.big")).slice(0, 5).map((x) => (x.className || x.tagName) + ":" + x.textContent.trim().slice(0, 24)), small: [...document.querySelectorAll("button")].filter((x) => { const b = x.getBoundingClientRect(); return b.height && (b.height < 38 || b.width < 24); }).map((x) => x.className).filter((x, i, a) => a.indexOf(x) === i) }; });
    say("width", w, role, JSON.stringify(r));
    if (w === 360 || w === 720) await p.screenshot({ path: `shots/w${w}-${role}.png` });
  }
  await c.close();
}
if (PART === "reduce") {
  const c = await wk.newContext({ ...base, reducedMotion: "reduce" }), p = await c.newPage(); watch(p, "reduce");
  const running = () => p.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  for (const role of ["member", "officer", "supt"]) { await p.goto(URL_ + "#" + role); await p.reload(); await pause(p, 120); say("reduce motion", role, "running:", await running()); await p.screenshot({ path: `shots/reduce-${role}.png` }); }
  await p.goto(URL_ + "#officer"); await p.reload(); await p.locator("[data-yes]").first().click(); await pause(p, 60); say("reduce approve running:", await running(), await p.locator("#wt").innerText());
  await p.goto(URL_ + "#member"); await p.reload(); await p.locator('.mode [data-v="y"]').click(); say("reduce morph running:", await running());
  await p.locator('.sun[data-kind="s"]').click(); say("reduce sheet running:", await running()); await p.screenshot({ path: "shots/reduce-sheet.png" });
}
await writeFile(`shots/log-${PART}.txt`, log.join("\n") + "\n");
await Promise.all([cr && cr.close(), wk && wk.close()]); server.close();
process.exit(0);
