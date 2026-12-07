/* Run with: node logic.test.js */
import assert from "node:assert/strict";
import * as L from "./logic.js";

let n = 0;
const t = (name, fn) => {
  try {
    fn();
    n++;
  } catch (e) {
    console.error("✗", name);
    throw e;
  }
};

t("normalise employment numbers", () => {
  assert.equal(L.normaliseEmpNo(" 12 345 "), "12345");
  assert.equal(L.normaliseEmpNo("jfb-0042"), "JFB-0042");
  assert.ok(L.isValidEmpNo("1234"));
  assert.ok(!L.isValidEmpNo(""));
  assert.ok(!L.isValidEmpNo("12;drop"));
});

t("dates", () => {
  assert.equal(L.parseDate("2026-02-31"), null);
  assert.equal(L.toISO(L.parseDate("2028-02-29")), "2028-02-29");
  assert.equal(L.daysInclusive("2026-03-05", "2026-03-07"), 3);
  assert.equal(L.daysInclusive("2026-03-05", "2026-03-05"), 1);
  assert.equal(L.daysInclusive("2026-03-07", "2026-03-05"), 0);
  assert.equal(L.daysInclusive("2026-12-30", "2027-01-02"), 4);
  assert.equal(L.daysInclusive("2026-02-27", "2026-03-02"), 4);
});

t("today in Jamaica, not UTC", () => {
  // 03:00 UTC on 1 Jan is still 31 Dec in Jamaica (UTC−5).
  const now = new Date("2027-01-01T03:00:00Z");
  assert.equal(L.todayISO(now), "2026-12-31");
  assert.equal(L.currentYear(now), 2026);
});

const rec = {
  entitlements: [
    { year: 2026, sick_days: 10, dept_days: 20 },
    { year: 2025, sick_days: 10, dept_days: 18 },
  ],
  entries: [
    { id: "a", kind: "sick", start_date: "2026-03-05", end_date: "2026-03-07", days: 3 },
    { id: "b", kind: "departmental", start_date: "2026-07-01", end_date: "2026-07-10", days: 8 },
    { id: "c", kind: "sick", start_date: "2026-11-02", end_date: "2026-11-02", days: 0.5 },
    { id: "d", kind: "sick", start_date: "2025-12-30", end_date: "2026-01-02", days: 4 },
    { id: "e", kind: "departmental", start_date: "2024-05-01", end_date: "2024-05-20", days: 15 },
  ],
};

t("summarise a year", () => {
  const s = L.summarise(rec, 2026);
  assert.equal(s.sick.taken, 3.5);
  assert.equal(s.sick.left, 6.5);
  assert.equal(s.sick.allowed, 10);
  assert.equal(s.departmental.taken, 8);
  assert.equal(s.departmental.left, 12);
  assert.equal(s.entries.length, 3);
  assert.deepEqual(s.entries.map((e) => e.id), ["c", "b", "a"]); // newest first
  assert.equal(s.sick.count, 2);
});

t("leave counts toward the year it starts in", () => {
  const s = L.summarise(rec, 2025);
  assert.equal(s.sick.taken, 4);
  assert.equal(s.departmental.taken, 0);
  assert.equal(s.departmental.left, 18);
});

t("no allowance set: taken only, nothing left to show", () => {
  const s = L.summarise(rec, 2024);
  assert.equal(s.departmental.allowed, null);
  assert.equal(s.departmental.left, null);
  assert.equal(s.departmental.taken, 15);
  assert.equal(s.departmental.used, 1);
  assert.equal(s.sick.used, 0);
});

t("over the allowance", () => {
  const s = L.summarise({ entitlements: [{ year: 2026, sick_days: 2, dept_days: 0 }], entries: rec.entries }, 2026);
  assert.equal(s.sick.left, -1.5);
  assert.ok(s.sick.over);
  assert.equal(s.sick.used, 1);
  // An allowance of 0 with leave taken is fully used, and over.
  assert.equal(s.departmental.used, 1);
  assert.ok(s.departmental.over);
});

t("years offered", () => {
  const ys = L.yearsFor(rec, new Date("2026-06-01T12:00:00Z"));
  assert.deepEqual(ys, [2026, 2025, 2024]);
  assert.deepEqual(L.yearsFor(null, new Date("2026-06-01T12:00:00Z")), [2026]);
});

t("wording", () => {
  assert.equal(L.fmtDays(1), "1 day");
  assert.equal(L.fmtDays(2.5), "2.5 days");
  assert.equal(L.fmtDays(0), "0 days");
  assert.equal(L.fmtRange("2026-03-05", "2026-03-05"), "5 Mar");
  assert.equal(L.fmtRange("2026-03-05", "2026-03-07"), "5–7 Mar");
  assert.equal(L.fmtRange("2026-02-27", "2026-03-02"), "27 Feb – 2 Mar");
  assert.equal(L.fmtRange("2026-12-30", "2027-01-02"), "30 Dec 2026 – 2 Jan 2027");
  assert.equal(L.fmtRange("2026-03-05", "2026-03-07", true), "5–7 Mar 2026");
  assert.equal(L.initials("Andre  O'Brien-Smith"), "AO");
  assert.equal(L.initials("Kemar"), "K");
  assert.equal(L.initials(""), "?");
});

t("updated stamp in Jamaica time", () => {
  // 19:15 UTC is 2:15 pm in Jamaica.
  assert.equal(L.fmtStamp("2026-12-07T19:15:00Z"), "7 Dec 2026 at 2:15 pm");
  const now = new Date("2026-12-07T20:00:00Z");
  assert.equal(L.fmtAgo("2026-12-07T13:00:00Z", now), "today");
  assert.equal(L.fmtAgo("2026-12-06T13:00:00Z", now), "yesterday");
  assert.equal(L.fmtAgo("2026-12-01T13:00:00Z", now), "6 days ago");
  assert.equal(L.fmtAgo("2026-11-01T13:00:00Z", now), "5 weeks ago");
  assert.equal(L.fmtAgo("2026-06-01T13:00:00Z", now), "6 months ago");
  assert.ok(!L.isStale("2026-11-01T13:00:00Z", now));
  assert.ok(L.isStale("2026-10-01T13:00:00Z", now));
});

t("search", () => {
  const m = { full_name: "Kerry-Ann Brown", emp_no: "4521", rank: "Firefighter", station: "Port Antonio" };
  assert.ok(L.matches(m, "brown"));
  assert.ok(L.matches(m, "452"));
  assert.ok(L.matches(m, "antonio"));
  assert.ok(L.matches(m, ""));
  assert.ok(!L.matches(m, "buff bay"));
});

t("checking a leave entry", () => {
  const ok = { kind: "sick", start_date: "2026-03-05", end_date: "2026-03-07", days: 3 };
  assert.equal(L.checkEntry(ok), "");
  assert.match(L.checkEntry({ ...ok, kind: "vacation" }), /sick or departmental/);
  assert.match(L.checkEntry({ ...ok, end_date: "2026-03-01" }), /before the first/);
  assert.match(L.checkEntry({ ...ok, days: 0 }), /more than 0/);
  assert.match(L.checkEntry({ ...ok, days: 1.3 }), /half days/);
  assert.equal(L.checkEntry({ ...ok, days: 2.5 }), "");
});

console.log(`✓ ${n} groups passed`);
