/* Run with: node logic.test.js */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

t("employment numbers: JFB, year joined, number", () => {
  assert.equal(L.normaliseEmpNo(" jfb 14027 "), "JFB14027");
  assert.equal(L.normaliseEmpNo("JFB-14027"), "JFB14027");
  assert.equal(L.normaliseEmpNo("14027"), "JFB14027"); // JFB added when only digits typed
  assert.equal(L.normaliseEmpNo(""), "");
  assert.ok(L.isValidEmpNo("JFB14027"));
  assert.ok(L.isValidEmpNo("14027"));
  assert.ok(!L.isValidEmpNo("JFB1402")); // always exactly 5 digits
  assert.ok(!L.isValidEmpNo("JFB140271"));
  assert.ok(!L.isValidEmpNo(""));
  assert.ok(!L.isValidEmpNo("JFB14")); // year but no number
  assert.ok(!L.isValidEmpNo("ABC14027"));
  assert.ok(!L.isValidEmpNo("JFB14;drop"));
  // Civilian staff: ENO and 4 digits, written ENO/5682 on the roll.
  assert.equal(L.normaliseEmpNo("ENO/5682"), "ENO5682");
  assert.equal(L.normaliseEmpNo(" eno 5682"), "ENO5682");
  assert.ok(L.isValidEmpNo("ENO/5682") && L.isCivilNo("ENO5682") && !L.isCivilNo("14027"));
  assert.ok(!L.isValidEmpNo("ENO56821") && !L.isValidEmpNo("ENO568") && !L.isValidEmpNo("5682")); // 4 digits alone are a short JFB
  assert.equal(L.empDigits("ENO5682"), "ENO5682");
  assert.equal(L.findRank("part time cook").abbr, "Part-time Cook");
  assert.ok(L.findRank("Secretary").civil && !L.findRank("Sgt").civil);
  assert.equal(L.empDigits("JFB14027"), "14027");
  assert.equal(L.empDigits("14027"), "14027");
  const now = new Date("2026-06-01T12:00:00Z");
  assert.equal(L.joinYear("JFB14027", now), 2014);
  assert.equal(L.joinYear("JFB26004", now), 2026);
  assert.equal(L.joinYear("JFB98012", now), 1998);
  assert.equal(L.joinYear("14027", now), 2014); // read as JFB14027
  assert.equal(L.joinYear("1402", now), null);
  assert.equal(L.joinYear("JFB12", now), null);
  assert.equal(L.joinYear("ENO5682", now), null); // ENO numbers don't say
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
    { year: 2025, sick_days: 10, dept_days: null },
  ],
  entries: [
    { id: "a", kind: "sick", start_date: "2026-03-05", end_date: "2026-03-07", days: 3 },
    { id: "b", kind: "departmental", start_date: "2026-07-01", end_date: "2026-07-10", days: 8 },
    { id: "c", kind: "sick", start_date: "2026-11-02", end_date: "2026-11-02", days: 0.5 },
    { id: "d", kind: "sick", start_date: "2025-12-30", end_date: "2026-01-02", days: 4 },
    { id: "e", kind: "departmental", start_date: "2024-05-01", end_date: "2024-05-20", days: 15 },
    { id: "g", kind: "departmental", start_date: "2025-04-07", end_date: "2025-04-09", days: 3 },
  ],
};

t("two kinds of leave: sick and departmental", () => {
  assert.deepEqual(L.KIND_KEYS, ["sick", "departmental"]);
  assert.equal(L.KINDS.vacation, undefined);
});

t("summarise a year", () => {
  const s = L.summarise(rec, 2026);
  assert.equal(s.sick.taken, 3.5);
  assert.equal(s.sick.left, 6.5);
  assert.equal(s.sick.allowed, 10);
  assert.equal(s.departmental.taken, 8);
  assert.equal(s.departmental.left, 12);
  assert.equal(s.vacation, undefined);
  assert.equal(s.entries.length, 3);
  assert.deepEqual(s.entries.map((e) => e.id), ["c", "b", "a"]); // newest first
  assert.equal(s.sick.count, 2);
  assert.deepEqual(s.kinds.map((b) => b.kind), ["sick", "departmental"]);
});

t("one kind with no allowance set, the other set", () => {
  const s = L.summarise(rec, 2025);
  assert.equal(s.departmental.allowed, null);
  assert.equal(s.departmental.left, null);
  assert.equal(s.departmental.taken, 3);
  assert.equal(s.departmental.used, 1);
  assert.ok(!s.departmental.over);
  assert.equal(s.sick.allowed, 10);
});

t("leave counts toward the year it starts in", () => {
  const s = L.summarise(rec, 2025);
  assert.equal(s.sick.taken, 4); // 30 Dec 2025 – 2 Jan 2026, all in 2025
  assert.equal(s.sick.left, 6);
  assert.equal(L.summarise(rec, 2026).sick.taken, 3.5);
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
  assert.equal(L.fmtAgo("2026-10-12T13:00:00Z", now), "8 weeks ago"); // 56 days
  assert.equal(L.fmtAgo("2026-10-08T13:00:00Z", now), "2 months ago"); // 60 days: not back to "1 month"
  assert.equal(L.fmtAgo("2026-06-01T13:00:00Z", now), "6 months ago");
  assert.equal(L.fmtAgo("2024-06-01T13:00:00Z", now), "2 years ago");
  assert.ok(!L.isStale("2026-11-01T13:00:00Z", now));
  assert.ok(L.isStale("2026-10-01T13:00:00Z", now));
});

t("allowances for many members at once", () => {
  const members = [
    { emp_no: "JFB14027", entitlements: [{ year: 2026, sick_days: null, dept_days: 24 }] }, // carried-forward dept, no sick yet
    { emp_no: "JFB18007", entitlements: [] },
    { emp_no: "JFB12034", entitlements: [{ year: 2026, sick_days: 10, dept_days: 20 }] },
  ];
  // Only sick typed, fill in blanks: the first two get it, the third is already set.
  let rows = L.bulkRows(members, 2026, { sick: 10, departmental: null }, false);
  assert.deepEqual(rows, [
    { emp_no: "JFB14027", year: 2026, sick_days: 10, dept_days: 24 },
    { emp_no: "JFB18007", year: 2026, sick_days: 10, dept_days: null },
  ]);
  // Both, fill in blanks: carried-forward 24 survives.
  rows = L.bulkRows(members, 2026, { sick: 10, departmental: 20 }, false);
  assert.equal(rows.find((r) => r.emp_no === "JFB14027").dept_days, 24);
  assert.equal(rows.length, 2);
  // Replace: overwrites, but members already on those numbers are left out.
  rows = L.bulkRows(members, 2026, { sick: 10, departmental: 20 }, true);
  assert.deepEqual(rows.map((r) => r.emp_no), ["JFB14027", "JFB18007"]);
  assert.equal(rows[0].dept_days, 20);
  // Nothing typed: nothing to do.
  assert.deepEqual(L.bulkRows(members, 2026, { sick: null, departmental: null }, true), []);
});

t("ranks", () => {
  assert.deepEqual(L.RANKS.map((r) => r.abbr), ["F/Fr.", "L/Cpl.", "Cpl.", "Sgt.", "D/O.", "Asst. Supt.", "Supt.",
    "Secretary", "Cook", "Part-time Cook", "Attendant", "Part-time Attendant"]);
  for (const [typed, abbr] of [["F/Fr.", "F/Fr."], [" ffr ", "F/Fr."], ["Firefighter", "F/Fr."], ["FIREFIGHTER", "F/Fr."],
    ["L/Cpl", "L/Cpl."], ["lance corporal", "L/Cpl."], ["Cpl", "Cpl."], ["corporal", "Cpl."], ["Sgt", "Sgt."], ["Sergeant", "Sgt."], ["D/O", "D/O."], ["District Officer", "D/O."],
    ["Asst. Supt.", "Asst. Supt."], ["Asst Supt", "Asst. Supt."], ["Assistant Superintendent", "Asst. Supt."], ["Supt.", "Supt."], ["superintendent", "Supt."]])
    assert.equal(L.findRank(typed)?.abbr, abbr, typed);
  for (const typed of ["", null, "Inspector", "Fireman", "Supt. 2", "Snr. Supt."]) assert.equal(L.findRank(typed), null, String(typed));
  assert.equal(L.rankLabel("Firefighter"), "F/Fr.");
  assert.equal(L.rankLabel(" corporal "), "Cpl.");
  assert.equal(L.rankLabel(" Inspector "), "Inspector");
  assert.equal(L.rankLabel(null), "");
});

t("allowances by rank", () => {
  const a = (s, d) => ({ sick_days: s, dept_days: d });
  const e = (year, s, d) => ({ year, ...a(s, d) });
  assert.ok(L.sameAllowance(a(10, 20), { ...a(10, 20), year: 2026 }));
  assert.ok(L.sameAllowance(a(10, null), { sick_days: 10 }));
  assert.ok(L.sameAllowance(a(10, 20), { ...a(10, 20), vac_days: 15 })); // an old vacation figure doesn't count
  assert.ok(!L.sameAllowance(a(10, 20), a(10, 24)));
  assert.ok(L.hasAllowance(a(null, 0)) && !L.hasAllowance(a(null, null)) && !L.hasAllowance({ vac_days: 15 }) && !L.hasAllowance(undefined));

  const table = { ffr: a(10, 20), sgt: a(12, 24) };
  const ms = [
    { emp_no: "JFB14027", rank: "F/Fr.", entitlements: [] },
    { emp_no: "JFB18007", rank: "Firefighter", entitlements: [e(2026, null, 24)] }, // carried-forward dept, no sick yet
    { emp_no: "JFB12034", rank: "Sgt.", entitlements: [e(2026, 12, 24)] },
    { emp_no: "JFB09115", rank: "L/Cpl.", entitlements: [] }, // no allowance for L/Cpl. yet
    { emp_no: "JFB21056", rank: "", entitlements: [] },
    { emp_no: "JFB05102", rank: "Inspector", entitlements: [] },
  ];
  const f = L.fillRows(ms, table, 2026);
  assert.deepEqual(f.rows, [
    { emp_no: "JFB14027", year: 2026, sick_days: 10, dept_days: 20 },
    { emp_no: "JFB18007", year: 2026, sick_days: 10, dept_days: 24 },
  ]);
  assert.deepEqual(f.noAllowance.map((m) => m.emp_no), ["JFB09115"]);
  assert.deepEqual(f.noRank.map((m) => m.emp_no), ["JFB21056", "JFB05102"]);

  // F/Fr. departmental goes from 20 to 22: those on the standard figures follow, from 2026 on.
  const ffs = [
    { emp_no: "JFB14027", rank: "F/Fr.", entitlements: [e(2025, 10, 20), e(2026, 10, 20), e(2027, 10, 20)] },
    { emp_no: "JFB18007", rank: "F/Fr.", entitlements: [e(2026, 10, 23)] }, // their own figures
    { emp_no: "JFB12034", rank: "Sgt.", entitlements: [e(2026, 10, 20)] }, // another rank
  ];
  const fo = L.followRows(ffs, "ffr", a(10, 20), a(10, 22), 2026);
  assert.deepEqual(fo.rows, [
    { emp_no: "JFB14027", year: 2026, sick_days: 10, dept_days: 22 },
    { emp_no: "JFB14027", year: 2027, sick_days: 10, dept_days: 22 },
  ]);
  assert.deepEqual(fo.kept.map((m) => m.emp_no), ["JFB18007"]);
  // First time set, cleared, or unchanged: nobody moves.
  assert.deepEqual(L.followRows(ffs, "ffr", null, a(10, 22), 2026).rows, []);
  assert.deepEqual(L.followRows(ffs, "ffr", a(10, 20), a(null, null), 2026).rows, []);
  assert.deepEqual(L.followRows(ffs, "ffr", a(10, 20), a(10, 20), 2026).rows, []);

  // A table saved before v2.0 still reads: its vacation figures are left behind.
  assert.deepEqual(L.checkRankTable({ ffr: { sick_days: 10, dept_days: 15.5, vac_days: 15 }, lcpl: { vac_days: 18 }, sgt: a(null, null) }), { ffr: a(10, 15.5) });
  assert.equal(L.checkRankTable({ insp: a(10, 20) }), null);
  assert.equal(L.checkRankTable({ ffr: a(10, 1.3) }), null);
  assert.equal(L.checkRankTable({ ffr: a(10, 400) }), null);
  assert.equal(L.checkRankTable([]), null);
});

t("sorting the officer's list", () => {
  const m = (full_name, rank, station, sick, dept, updated_at) => ({
    full_name, rank, station, updated_at, entitlements: [{ year: 2026, sick_days: sick, dept_days: dept }],
    entries: [{ kind: "sick", start_date: "2026-02-02", end_date: "2026-02-03", days: 2 }],
  });
  const list = [
    m("Cara", "Sgt.", "Buff Bay", 10, 20, "2026-12-01T12:00:00Z"),
    m("Abe", "F/Fr.", "Port Antonio", 5, null, "2026-12-06T12:00:00Z"),
    m("Bea", "Inspector", "", 10, 24, "2026-11-01T12:00:00Z"),
    m("Dan", "Firefighter", "Buff Bay", null, 20, null),
  ];
  const names = (key, dir) => L.sortMembers(list, key, dir, 2026).map((x) => x.full_name).join();
  assert.equal(names("name", 1), "Abe,Bea,Cara,Dan");
  assert.equal(names("name", -1), "Dan,Cara,Bea,Abe");
  // By the order of RANKS, ties by name; a rank off the list goes last.
  assert.equal(names("rank", 1), "Abe,Dan,Cara,Bea");
  assert.equal(names("rank", -1), "Cara,Abe,Dan,Bea");
  // Days left: fewest first (Abe 3, Bea and Cara 8); no allowance last either way.
  assert.equal(names("sick", 1), "Abe,Bea,Cara,Dan");
  assert.equal(names("sick", -1), "Bea,Cara,Abe,Dan");
  assert.equal(names("departmental", 1), "Cara,Dan,Bea,Abe");
  assert.equal(names("station", 1), "Cara,Dan,Abe,Bea");
  assert.equal(names("updated", -1), "Abe,Cara,Bea,Dan");
  assert.deepEqual(L.sortMembers([], "sick", 1, 2026), []);
  assert.equal(list[0].full_name, "Cara", "the list it's given isn't reordered");
});

t("search", () => {
  const m = { full_name: "Kerry-Ann Brown", emp_no: "JFB14027", rank: "F/Fr.", station: "Port Antonio" };
  assert.ok(L.matches(m, "brown"));
  assert.ok(L.matches(m, "f/fr"));
  assert.ok(L.matches(m, "firefighter"));
  assert.ok(L.matches(m, "14027"));
  assert.ok(L.matches(m, "jfb14"));
  assert.ok(L.matches(m, "antonio"));
  assert.ok(L.matches(m, ""));
  assert.ok(!L.matches(m, "buff bay"));
  // Words from different places, and numbers as the roll writes them.
  assert.ok(L.matches(m, "firefighter antonio"));
  assert.ok(!L.matches(m, "firefighter buff"));
  assert.ok(L.matches(m, "JFB 14027"));
  assert.ok(L.matches({ emp_no: "ENO5682", full_name: "A B" }, "eno/5682"));
  assert.ok(!L.matches({ emp_no: "ENO5682", full_name: "A B" }, "eno/5683"));
});

t("checking a leave entry", () => {
  const ok = { kind: "sick", start_date: "2026-03-05", end_date: "2026-03-07", days: 3 };
  assert.equal(L.checkEntry(ok), "");
  assert.equal(L.checkEntry({ ...ok, kind: "departmental" }), "");
  assert.match(L.checkEntry({ ...ok, kind: "vacation" }), /sick or departmental/); // not tracked since v2.0
  assert.match(L.checkEntry({ ...ok, kind: "maternity" }), /sick or departmental/);
  assert.match(L.checkEntry({ ...ok, end_date: "2026-03-01" }), /before the first/);
  assert.match(L.checkEntry({ ...ok, days: 0 }), /more than 0/);
  assert.match(L.checkEntry({ ...ok, days: 1.3 }), /half days/);
  assert.equal(L.checkEntry({ ...ok, days: 2.5 }), "");
  // No more days than the dates cover (a one-day spell can't count 10 days)...
  assert.match(L.checkEntry({ ...ok, days: 4 }), /cover 3 days/);
  assert.match(L.checkEntry({ ...ok, end_date: "2026-03-05", days: 10 }), /cover 1 day, so no more than 1/);
  // ...but leave already saved that way can still be restored from a backup.
  assert.equal(L.checkEntry({ ...ok, days: 4 }, { span: false }), "");
  // A two-digit year typed on a computer is the year 26, which nobody would ever find again.
  assert.match(L.checkEntry({ ...ok, start_date: "0026-03-05", end_date: "0026-03-05", days: 1 }), /four digits/);
  assert.match(L.checkEntry({ ...ok, start_date: "0026-03-05", days: 1 }), /four digits/);
});

t("the year as a planner", () => {
  const e = (id, start_date, end_date) => ({ id, kind: "sick", start_date, end_date, days: 1 });
  const ms = L.plannerMonths([e("a", "2026-02-27", "2026-03-02"), e("b", "2025-12-30", "2026-01-02"), e("c", "2026-12-31", "2027-01-04"), e("d", "2025-06-01", "2025-06-02"), e("bad", "", "2026-01-01")], 2026);
  assert.equal(ms.length, 12);
  assert.deepEqual(ms.map((m) => m.days), [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
  assert.equal(L.plannerMonths([], 2028)[1].days, 29, "a leap year");
  assert.equal(ms[0].weekday, 4, "1 January 2026 is a Thursday");
  const at = (i) => ms[i].spells.map((s) => [s.e.id, s.from, s.to]);
  assert.deepEqual([at(0), at(1), at(2), at(5), at(11)], [[["b", 1, 2]], [["a", 27, 28]], [["a", 1, 2]], [], [["c", 31, 31]]]);
  assert.equal(L.fmtToday(new Date("2026-12-22T03:00:00Z")), "Monday 21 December", "still the 21st in Jamaica");
});

t("on leave now, or the next leave coming", () => {
  const e = (start_date, end_date, kind = "departmental") => ({ kind, start_date, end_date, days: 1 });
  const list = [e("2026-12-28", "2026-12-30"), e("2026-04-13", "2026-04-24"), e("2027-01-04", "2027-01-08")];
  assert.equal(L.nowOrNext([], "2026-12-22"), null);
  assert.equal(L.nowOrNext(list, "2027-02-01"), null);
  assert.deepEqual([L.nowOrNext(list, "2026-12-22").when, L.nowOrNext(list, "2026-12-22").inDays], ["next", 6]);
  assert.equal(L.nowOrNext(list, "2026-12-27").inDays, 1);
  for (const d of ["2026-12-28", "2026-12-30"]) assert.equal(L.nowOrNext(list, d).when, "now");
  assert.equal(L.nowOrNext(list, "2026-12-31").e.start_date, "2027-01-04");
});
t("one day at a time: who's away, and what a day holds", () => {
  assert.deepEqual(L.datesIn("2026-12-30", "2027-01-02"), ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  assert.deepEqual(L.datesIn("2026-03-02", "2026-03-01"), []);
  assert.deepEqual(L.datesIn("2000-01-01", "2099-12-31", 2), ["2000-01-01", "2000-01-02"]);
  assert.equal(L.addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(L.addDays("2026-03-01", -1), "2026-02-28");
  assert.deepEqual([L.weekColumn("2026-12-28"), L.weekColumn("2027-01-03"), L.fmtDay("2026-12-30")], [0, 6, "Wed 30 Dec"]);
  const spell = (start_date, end_date, more) => ({ kind: "departmental", start_date, end_date, days: 1, ...more });
  const now = spell("2026-12-28", "2027-01-02"), wait = spell("2026-12-30", "2026-12-30", { waiting: true }), next = spell("2027-01-20", "2027-01-21", { kind: "sick" });
  assert.equal(L.leaveOn([wait, now], "2026-12-30"), now, "what's on record comes before what's waiting");
  assert.equal(L.leaveOn([wait, now], "2027-01-03"), null);
  const m = (full_name, active, ...entries) => ({ full_name, active, entries });
  assert.deepEqual(L.awayOn([m("Zed", true, now), m("Ann", true, now), m("Off", false, now), m("Bo", true, spell("2026-12-30", "2026-12-30")), m("In", true, next)], "2026-12-30").map((x) => x.m.full_name), ["Bo", "Ann", "Zed"]);
  const note = (list, d) => { const n = L.dayNote(list, d, "2026-12-30"); return `${n.title} | ${n.sub}`; };
  assert.equal(note([now, next], "2026-12-30"), "On leave now | Departmental leave, until Sat 2 Jan. 3 days to go.");
  assert.equal(note([spell("2026-12-29", "2026-12-30")], "2026-12-30"), "On leave now | Departmental leave, until Wed 30 Dec, the last day.");
  assert.equal(note([next], "2026-12-30"), "No leave today | Next leave in 21 days, 20–21 Jan 2027");
  assert.equal(note([next], "2027-01-18"), "Mon 18 Jan: no leave | Next leave 2 days later, 20–21 Jan 2027");
  assert.equal(note([], "2026-12-30"), "No leave today | No leave on record after today");
  assert.equal(note([wait], "2026-12-30"), "Waiting for approval | Departmental leave, 30 Dec");
  assert.equal(note([next], "2027-01-20"), "Leave coming up | Sick leave, 20–21 Jan 2027");
  assert.equal(note([spell("2026-03-02", "2026-03-04")], "2026-03-03"), "Leave taken | Departmental leave, 2–4 Mar");
});
t("leave over New Year, and leave month by month", () => {
  const over = { kind: "sick", start_date: "2025-12-30", end_date: "2026-01-02", days: 4 };
  assert.deepEqual(L.carriedInto([over, { kind: "sick", start_date: "2026-01-05", end_date: "2026-01-05", days: 1 }], 2026), [over]);
  assert.deepEqual(L.carriedInto([over], 2025), []);
  const ms = [{ entries: [over, { kind: "departmental", start_date: "2026-04-30", end_date: "2026-05-04", days: 2.5 }] },
    { entries: [{ kind: "sick", start_date: "2026-04-01", end_date: "2026-04-01", days: 0.5 }, { kind: "vacation", start_date: "2026-04-01", end_date: "2026-04-09", days: 9 }] }, {}];
  const y = L.monthTotals(ms, 2026);
  assert.equal(y.length, 12);
  assert.deepEqual(y[3], { name: "Apr", total: 3, sick: 0.5, departmental: 2.5 });
  assert.equal(y[0].total + y[4].total, 0);
  assert.equal(L.monthTotals(ms, 2025)[11].sick, 4);
});
t("every file the site loads carries this version, so a browser never mixes two", () => {
  const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
  const version = /const VERSION = "([\d.]+)"/.exec(read("./app.js"))[1];
  assert.equal(/const VERSION = "([\d.]+)"/.exec(read("./neon/api.mjs"))[1], version, "the API's version");
  const page = read("./index.html"), found = [...page.matchAll(/([\w.]+)\?v=([\d.]+)/g)];
  assert.deepEqual([...new Set(found.map((m) => m[1]))].sort(), ["app.js", "data.js", "logic.js", "styles.css", "ui.js"]);
  for (const [, f, v] of found) assert.equal(v, version, `index.html: ${f}`);
});

t("overlapping leave", () => {
  const have = [
    { id: "a", kind: "sick", start_date: "2026-12-03", end_date: "2026-12-07", days: 3 },
    { id: "b", kind: "departmental", start_date: "2026-12-20", end_date: "2026-12-20", days: 1 },
  ];
  assert.equal(L.overlapping(have, { start_date: "2026-12-07", end_date: "2026-12-07" })?.id, "a");
  assert.equal(L.overlapping(have, { start_date: "2026-12-01", end_date: "2026-12-03" })?.id, "a");
  assert.equal(L.overlapping(have, { start_date: "2026-12-19", end_date: "2026-12-21" })?.id, "b");
  assert.equal(L.overlapping(have, { start_date: "2026-12-08", end_date: "2026-12-19" }), null);
  assert.equal(L.overlapping(have, { start_date: "2026-12-04", end_date: "2026-12-05" }, "a"), null, "an entry doesn't clash with itself");
  assert.equal(L.overlapping([], { start_date: "2026-12-04", end_date: "2026-12-05" }), null);
});

t("the nominal roll's order", () => {
  assert.equal(L.rollOrNull("43"), 43);
  assert.equal(L.rollOrNull(" 1 "), 1);
  assert.equal(L.rollOrNull(""), null);
  assert.equal(L.rollOrNull(null), null);
  assert.equal(L.rollOrNull("0"), null);
  assert.equal(L.rollOrNull("2.5"), null);
  assert.equal(L.rollOrNull("10000"), null);
  assert.ok(L.isValidRoll("") && L.isValidRoll(null) && L.isValidRoll("79"));
  assert.ok(!L.isValidRoll("x") && !L.isValidRoll("-1") && !L.isValidRoll("1.5"));
  const list = [
    { full_name: "Zed", roll_order: null },
    { full_name: "Rippon Marshall", roll_order: 43 },
    { full_name: "Andrew Wildman", roll_order: 1 },
    { full_name: "Abe", roll_order: null },
    { full_name: "Roydel Weir", roll_order: 14 },
  ];
  // The usual order: down the roll, then anyone not on it, A–Z.
  assert.equal(L.sortMembers(list).map((m) => m.full_name).join(), "Andrew Wildman,Roydel Weir,Rippon Marshall,Abe,Zed");
  assert.equal(L.sortMembers(list, "roll", -1).map((m) => m.full_name).join(), "Rippon Marshall,Roydel Weir,Andrew Wildman,Abe,Zed");
  assert.equal(L.logText.memberChanged(
    { emp_no: "JFB1", full_name: "A", rank: "", station: "", active: true, roll_order: null },
    { emp_no: "JFB1", full_name: "A", rank: "", station: "", active: true, roll_order: 12 }), "Changed details: place on the roll – → 12");
  // A roll column in an import, found by its heading.
  const r = L.membersFromCsv("No.,JFB No.,Name,Rank\n1,95125,Andrew Wildman,Superintendent\n43,16091,Rippon Marshall,Lance Corporal\nx,11009,Cornell Bryan,L/Cpl.\n");
  assert.deepEqual(r.add.map((m) => [m.emp_no, m.roll_order]), [["JFB95125", 1], ["JFB16091", 43]]);
  assert.match(r.problems[0], /Line 4: place on the roll “x”/);
  // Without headings there's no roll column.
  assert.equal(L.membersFromCsv("JFB14027,Kerry Brown,F/Fr.,Port Antonio").add[0].roll_order, null);
});

t("reading CSV and pasted rows", () => {
  assert.deepEqual(L.parseCsv('a,b\r\n"Brown, K","say ""hi"""\n\n'), [["a", "b"], ["Brown, K", 'say "hi"']]);
  assert.deepEqual(L.parseCsv("\uFEFFJFB14027\tKerry Brown\tFirefighter\n"), [["JFB14027", "Kerry Brown", "Firefighter"]]);
  assert.deepEqual(L.parseCsv(""), []);
});

t("members from a CSV", () => {
  const csv = [
    "Station,Name,Employment number,Rank",
    "Port Antonio,Kerry-Ann  Brown,jfb 14027,Firefighter",
    "Buff Bay,Andre Clarke,09115,District Officer",
    "Buff Bay,No Number,,Sgt.",
    "Buff Bay,Short,JFB1234,Sgt.",
    "Buff Bay,Twice,JFB14027,Sgt.",
    "Buff Bay,Already Here,JFB12034,Sgt.",
    "Buff Bay,Not A Rank,JFB19001,Inspector",
    "Buff Bay,No Rank,JFB19002,",
  ].join("\n");
  const r = L.membersFromCsv(csv, ["JFB12034"]);
  assert.deepEqual(r.add, [
    { emp_no: "JFB14027", full_name: "Kerry-Ann Brown", rank: "F/Fr.", station: "Port Antonio", active: true, roll_order: null },
    { emp_no: "JFB09115", full_name: "Andre Clarke", rank: "D/O.", station: "Buff Bay", active: true, roll_order: null },
    { emp_no: "JFB19002", full_name: "No Rank", rank: "", station: "Buff Bay", active: true, roll_order: null },
  ]);
  assert.equal(r.skipped, 1);
  assert.equal(r.problems.length, 4);
  assert.match(r.problems[0], /^Line 4: /);
  assert.match(r.problems[2], /twice/);
  assert.match(r.problems[3], /^Line 8: rank “Inspector” isn't on the list: F\/Fr\., L\/Cpl\., Cpl\., Sgt\., D\/O\., Asst\. Supt\., Supt\., Secretary, Cook, Part-time Cook, Attendant, Part-time Attendant$/);
  // No heading row: number, name, rank, station.
  const plain = L.membersFromCsv("JFB18007,Damion Campbell,L/Cpl.,Port Antonio");
  assert.equal(plain.add[0].rank, "L/Cpl.");
  assert.match(L.membersFromCsv("Rank,Station\nCpl.,Buff Bay").problems[0], /couldn't find/);
});

t("restoring from a backup", () => {
  // A backup from before v2.0: allowances with vac_days, and vacation leave.
  const backup = JSON.stringify({
    app: "Leave Tracker",
    members: [
      { emp_no: "JFB14027", full_name: "Kerry-Ann Brown", rank: "Firefighter", station: "", active: true,
        entitlements: [{ year: 2026, sick_days: 10, dept_days: 20, vac_days: 15 }],
        entries: [
          { id: "a", kind: "vacation", start_date: "2026-08-03", end_date: "2026-08-07", days: 5, certified: false, note: "" },
          { id: "b", kind: "sick", start_date: "2026-03-05", end_date: "2026-03-06", days: 2, certified: true, note: "" },
        ] },
      { emp_no: "JFB12034", full_name: "Already Here", entitlements: [],
        entries: [{ id: "c", kind: "vacation", start_date: "2026-01-05", end_date: "2026-01-05", days: 1 }] },
      { emp_no: "JFB18007", full_name: "Bad Leave", entitlements: [], entries: [{ kind: "sick", start_date: "2026-03-07", end_date: "2026-03-05", days: 1 }] },
      { emp_no: "JFB21056", full_name: "Bad Allowance", entitlements: [{ year: 2026, sick_days: 1.3 }], entries: [] },
    ],
  });
  const r = L.membersFromBackup(backup, ["JFB12034"]);
  assert.deepEqual(r.add.map((m) => m.emp_no), ["JFB14027"]);
  assert.equal(r.add[0].rank, "F/Fr.");
  assert.equal(r.rankAllowances, null);
  assert.deepEqual(r.add[0].entries.map((e) => e.id), ["b"]); // the vacation leave is left out
  assert.equal(r.dropped, 1, "only counted for members being added");
  assert.equal(r.skipped, 1);
  assert.equal(r.problems.length, 2);
  const withTable = L.membersFromBackup(JSON.stringify({ members: [], rank_allowances: { sgt: { sick_days: 12, dept_days: 20, vac_days: 21 } } }));
  assert.deepEqual(withTable.rankAllowances, { sgt: { sick_days: 12, dept_days: 20 } }); // vacation figure left behind
  const badTable = L.membersFromBackup(JSON.stringify({ members: [], rank_allowances: { insp: { sick_days: 1 } } }));
  assert.equal(badTable.rankAllowances, null);
  assert.match(badTable.problems[0], /rank allowances/);
  assert.match(L.membersFromBackup("not json").problems[0], /isn't a Leave Tracker backup/);
  assert.match(L.membersFromBackup("{}").problems[0], /isn't a Leave Tracker backup/);
});

t("backup: remarks go in with each member and come back with them", () => {
  const members = [
    { emp_no: "JFB14027", full_name: "Kerry-Ann Brown", entitlements: [], entries: [{ id: "e1", kind: "departmental", start_date: "2026-03-02", end_date: "2026-03-03", days: 2 }] },
    { emp_no: "JFB21056", full_name: "Tashana Reid", entitlements: [], entries: [] },
  ];
  const by = { author_email: "officer@example.com", author_name: "officer@example.com", author_role: "officer" };
  const all = [
    { id: 4, emp_no: "JFB14027", entry_id: "e1", request_id: 9, body: "Cover arranged.", ...by, created_at: "2026-03-01T15:00:00.000Z" },
    { id: 2, emp_no: "JFB14027", entry_id: null, request_id: null, body: "Spoke to her.", ...by, author_name: "Supt. A. Wildman", author_role: "supt", created_at: "2026-02-01T15:00:00.000Z" },
    { id: 3, emp_no: "JFB14027", entry_id: null, request_id: 7, body: "Only on a waiting grant.", ...by, created_at: "2026-02-02T15:00:00.000Z" },
    { id: 5, emp_no: "JFB14027", entry_id: "e9", request_id: null, body: "On leave added since.", ...by, created_at: "2026-03-05T15:00:00.000Z" },
    { id: 6, emp_no: "JFB99999", entry_id: null, request_id: null, body: "Someone added since.", ...by, created_at: "2026-03-05T15:00:00.000Z" },
  ];
  const b = L.withRemarks(members, all);
  assert.equal(b.left, 2, "remarks on leave or members not in the list are counted, not lost silently");
  assert.deepEqual(b.members[0].remarks, [
    { entry_id: null, body: "Spoke to her.", author_email: "officer@example.com", author_name: "Supt. A. Wildman", author_role: "supt", created_at: "2026-02-01T15:00:00.000Z" },
    { entry_id: "e1", body: "Cover arranged.", ...by, created_at: "2026-03-01T15:00:00.000Z" },
  ], "oldest first; the waiting grant's remark stays out; no ids");
  assert.deepEqual(b.members[1].remarks, []);
  assert.equal(members[0].remarks, undefined, "the list itself is left alone");

  // And back: checked, tidied, linked to leave in the same backup.
  const text = JSON.stringify({ members: b.members });
  const r = L.membersFromBackup(text, ["JFB21056"]);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.add[0].remarks.map((x) => [x.entry_id, x.body, x.author_name]), [[null, "Spoke to her.", "Supt. A. Wildman"], ["e1", "Cover arranged.", null]],
    "an author shown by email keeps just the email");
  const ids = new Set(["e1"]), ok = { body: "  Fine.  ", author_email: " Officer@Example.com ", author_role: "officer", created_at: "2026-03-01T15:00:00Z" };
  assert.deepEqual(L.remarkFromBackup(ok, ids), { entry_id: null, body: "Fine.", author_email: "officer@example.com", author_name: null, author_role: "officer", created_at: "2026-03-01T15:00:00.000Z" });
  for (const bad of [{ ...ok, body: " " }, { ...ok, body: "x".repeat(1001) }, { ...ok, body: 5 }, { ...ok, entry_id: "e2" }, { ...ok, author_email: "" },
    { ...ok, author_role: "member" }, { ...ok, created_at: "soon" }, { ...ok, created_at: 5 }, null, "text"])
    assert.equal(L.remarkFromBackup(bad, ids), null, JSON.stringify(bad));
  // Someone given a new number since the backup is already here, leave and all.
  const moved = L.membersFromBackup(text, ["JFB21056", "JFB14099"], [{ emp_no: "JFB14099", entries: [{ id: "e1" }] }]);
  assert.deepEqual(moved.add, []);
  assert.match(moved.problems[0], /^Member 1 \(JFB14027\): already here as JFB14099 \(their number changed\)/);
  // Broken leave or allowances are listed as problems, not a crash.
  for (const broken of [{ entries: [null] }, { entitlements: [null] }])
    assert.equal(L.membersFromBackup(JSON.stringify({ members: [{ emp_no: "JFB14027", full_name: "K", ...broken }] })).problems.length, 1);
  // A bad remark holds back that member, as bad leave does.
  const bad = L.membersFromBackup(JSON.stringify({ members: [{ ...b.members[0], remarks: [{ ...ok, entry_id: "gone" }] }] }));
  assert.deepEqual(bad.add, []);
  assert.match(bad.problems[0], /^Member 1 \(JFB14027\): a remark isn't right, or is on leave that isn't in the backup\.$/);
  // A backup from before v2.10 has no remarks: fine.
  assert.deepEqual(L.membersFromBackup(JSON.stringify({ members: [{ emp_no: "JFB14027", full_name: "K" }] })).add[0].remarks, []);
});

t("leave as a spreadsheet", () => {
  const csv = L.leaveCsv([
    { emp_no: "JFB14027", full_name: "Kerry-Ann Brown", rank: "Firefighter", station: "Port Antonio", active: true,
      entries: [
        { kind: "departmental", start_date: "2026-08-03", end_date: "2026-08-07", days: 5, certified: false, note: 'Said "yes", by phone' },
        { kind: "sick", start_date: "2026-03-05", end_date: "2026-03-06", days: 2, certified: true, note: "" },
      ] },
  ]);
  const lines = csv.trim().split("\r\n");
  assert.equal(lines.length, 3);
  assert.equal(lines[1], "JFB14027,Kerry-Ann Brown,Firefighter,Port Antonio,yes,sick,2026-03-05,2026-03-06,2,yes,");
  assert.equal(lines[2], 'JFB14027,Kerry-Ann Brown,Firefighter,Port Antonio,yes,departmental,2026-08-03,2026-08-07,5,,"Said ""yes"", by phone"');
  // A note that looks like a formula stays text in Excel or Sheets.
  const risky = L.leaveCsv([{ emp_no: "JFB14027", full_name: "K B", rank: "", station: "", active: true,
    entries: [{ kind: "sick", start_date: "2026-03-05", end_date: "2026-03-05", days: 1, certified: false, note: "=HYPERLINK(\"x\")" }] }]);
  assert.equal(risky.trim().split("\r\n")[1], 'JFB14027,K B,,,yes,sick,2026-03-05,2026-03-05,1,,"\'=HYPERLINK(""x"")"');
});

t("one month's leave", () => {
  const ms = [
    { emp_no: "JFB14027", full_name: "Kerry-Ann Brown", rank: "F/Fr.", station: "", active: true,
      entries: [
        { kind: "sick", start_date: "2026-11-28", end_date: "2026-12-02", days: 5, certified: false, note: "" }, // starts in November
        { kind: "departmental", start_date: "2026-12-07", end_date: "2026-12-09", days: 3, certified: false, note: "" },
      ] },
    { emp_no: "JFB18007", full_name: "Andre Clarke", rank: "Sgt.", station: "", active: true,
      entries: [{ kind: "sick", start_date: "2026-12-31", end_date: "2027-01-02", days: 3, certified: true, note: "" }] },
  ];
  const lines = L.leaveCsv(ms, "2026-12").trim().split("\r\n");
  assert.deepEqual(lines.slice(1).map((l) => l.split(",").slice(0, 7).join()), [
    "JFB18007,Andre Clarke,Sgt.,,yes,sick,2026-12-31", // counts in December, the month it starts
    "JFB14027,Kerry-Ann Brown,F/Fr.,,yes,departmental,2026-12-07",
  ]);
  assert.equal(L.leaveCsv(ms, "2026-11").trim().split("\r\n").length, 2);
  assert.equal(L.leaveCsv(ms).trim().split("\r\n").length, 4, "no month: everything");
  assert.equal(L.countInMonth(ms, "2026-12"), 2);
  assert.equal(L.countInMonth(ms, "2027-01"), 0);
});

t("change log wording", () => {
  const e = { kind: "sick", start_date: "2026-03-05", end_date: "2026-03-07", days: 3, certified: true, note: null };
  assert.equal(L.logText.leaveAdded(e), "Added sick leave, 5–7 Mar 2026 (3 days, medical cert.)");
  assert.equal(L.logText.leaveAdded({ ...e, kind: "departmental", note: "Approved" }), "Added departmental leave, 5–7 Mar 2026 (3 days), note “Approved”");
  assert.equal(L.logText.leaveChanged(e, { ...e, days: 2.5 }),
    "Changed sick leave, 5–7 Mar 2026 (3 days, medical cert.) → sick leave, 5–7 Mar 2026 (2.5 days, medical cert.)");
  assert.equal(L.logText.leaveChanged(e, { ...e, note: "Back early" }), "Changed the note on sick leave, 5–7 Mar 2026 (3 days, medical cert.): “Back early”");
  assert.equal(L.logText.leaveChanged({ ...e, note: "x" }, { ...e, note: "" }), "Changed the note on sick leave, 5–7 Mar 2026 (3 days, medical cert.): removed");
  assert.equal(L.logText.leaveChanged(e, { ...e, note: "" }), "", "nothing changed: nothing to log");
  assert.equal(L.logText.leaveDeleted(e), "Deleted sick leave, 5–7 Mar 2026 (3 days, medical cert.)");
  assert.equal(L.logText.allowance(2026, null, { sick_days: 10, dept_days: 20 }), "Allowance for 2026 set: S 10 · D 20");
  assert.equal(L.logText.allowance(2026, { sick_days: 10, dept_days: null }, { sick_days: 10, dept_days: 24 }, " (given out by rank)"),
    "Allowance for 2026: S 10 · D – → S 10 · D 24 (given out by rank)");
  assert.equal(L.logText.allowance(2026, { sick_days: 10, dept_days: 20 }, { sick_days: 10, dept_days: 20 }), "");
  assert.equal(L.logText.memberAdded({ full_name: "Kerry-Ann Brown", emp_no: "JFB14027", rank: "firefighter", station: "Port Antonio" }),
    "Added Kerry-Ann Brown (JFB14027), F/Fr., Port Antonio");
  const dc = { full_name: "Damion Campbell", emp_no: "JFB18007", rank: "", station: "" };
  assert.equal(L.logText.memberImported(dc), "Added Damion Campbell (JFB18007) by import");
  assert.equal(L.logText.memberImported(dc, 2, 1), "Added Damion Campbell (JFB18007) by import, with 2 allowances and 1 leave entry");
  assert.equal(L.logText.memberImported(dc, 0, 3), "Added Damion Campbell (JFB18007) by import, with 3 leave entries");
  assert.equal(L.logText.memberImported(dc, 2, 1, 1), "Added Damion Campbell (JFB18007) by import, with 2 allowances, 1 leave entry and 1 remark");
  assert.equal(L.logText.memberImported(dc, 0, 0, 3), "Added Damion Campbell (JFB18007) by import, with 3 remarks");
  assert.equal(L.logText.memberChanged(
    { emp_no: "JFB09115", full_name: "Andre Clarke", rank: "Sgt.", station: null, active: true },
    { emp_no: "JFB09116", full_name: "Andre Clarke", rank: "D/O.", station: "Buff Bay", active: false }),
    "Changed details: number JFB09115 → JFB09116; rank Sgt. → D/O.; station – → Buff Bay; made inactive");
  assert.equal(L.logText.memberChanged({ emp_no: "JFB1", full_name: "A", rank: "", station: "", active: true },
    { emp_no: "JFB1", full_name: "A", rank: null, station: null, active: true }), "");
  assert.equal(L.logText.memberDeleted({ full_name: "A B", emp_no: "JFB14027" }, 1), "Deleted A B (JFB14027) and all their leave (1 entry)");
  assert.equal(L.logText.rankTable({ sgt: { sick_days: 12, dept_days: 24 } }, { sgt: { sick_days: 12, dept_days: 26 }, cpl: { sick_days: 10, dept_days: 20 } }),
    "Rank allowances: Cpl. S – · D – → S 10 · D 20; Sgt. S 12 · D 24 → S 12 · D 26");
});

t("roles and grants: wording, balances, passwords", () => {
  assert.deepEqual(L.ROLE_KEYS, ["officer", "asupt", "supt"]);
  const e = { kind: "departmental", start_date: "2026-03-05", end_date: "2026-03-07", days: 3 };
  assert.equal(L.logText.grantSent(e), "Granted departmental leave, 5–7 Mar 2026 (3 days), for the leave officer to approve");
  assert.equal(L.logText.grantWithdrawn(e), "Withdrew the grant of departmental leave, 5–7 Mar 2026 (3 days)");
  assert.equal(L.logText.grantApproved(e, "Asst. Supt. E. Brown"), "Approved departmental leave, 5–7 Mar 2026 (3 days), granted by Asst. Supt. E. Brown");
  assert.equal(L.logText.grantRejected(e, "Asst. Supt. E. Brown", " Dates clash  with\nthe roster "),
    "Didn't approve departmental leave, 5–7 Mar 2026 (3 days), granted by Asst. Supt. E. Brown: “Dates clash with the roster”");
  const m = { entitlements: [{ year: 2026, sick_days: 10, dept_days: 20 }],
    entries: [{ id: "a", kind: "departmental", start_date: "2026-02-02", end_date: "2026-02-06", days: 5 },
      { id: "b", kind: "sick", start_date: "2026-02-09", end_date: "2026-02-09", days: 1 }] };
  const pending = [{ start_date: "2026-06-01", days: 4 }, { start_date: "2027-01-04", days: 2 }];
  assert.deepEqual(L.grantBalance(m, pending, 2026), { allowed: 20, taken: 5, waiting: 4, left: 11, over: false });
  assert.deepEqual(L.grantBalance(m, [{ start_date: "2026-06-01", days: 16 }], 2026), { allowed: 20, taken: 5, waiting: 16, left: -1, over: true });
  assert.deepEqual(L.grantBalance(m, pending, 2027), { allowed: null, taken: 0, waiting: 2, left: null, over: false });
  assert.ok(L.checkPassword("short"));
  assert.ok(L.checkPassword("officer@example.com", "Officer@Example.com"));
  assert.ok(L.checkPassword("x".repeat(73)));
  assert.equal(L.checkPassword("a long password"), "");
});

t("remarks: who can remark where, tidying, checks, grouping, wording", () => {
  assert.ok(L.canRemark("officer", "member") && L.canRemark("supt", "entry") && L.canRemark("asupt", "grant"));
  assert.ok(!L.canRemark("asupt", "member") && !L.canRemark("asupt", "entry") && !L.canRemark(null, "grant") && !L.canRemark("officer", "elsewhere"));
  assert.equal(L.cleanRemark("  Spoke to him\r\n\r\n\r\n\r\n  about   Mondays.\t "), "Spoke to him\n\nabout Mondays.");
  assert.equal(L.checkRemark(" \n "), "Write the remark first.");
  assert.equal(L.checkRemark("x".repeat(L.REMARK_MAX)), "");
  assert.match(L.checkRemark("x".repeat(L.REMARK_MAX + 1)), /Keep it to 1000 characters \(this is 1001\)/);
  const r = (id, at, extra = {}) => ({ id, created_at: `2026-12-0${at}T10:00:00Z`, entry_id: null, request_id: null, ...extra });
  const g = L.groupRemarks([r(4, 3), r(1, 2, { entry_id: "e1" }), r(2, 1), r(3, 1, { request_id: 7 }), r(5, 4, { entry_id: "e1", request_id: 9 })]);
  assert.deepEqual(g.member.map((x) => x.id), [2, 4]);
  assert.deepEqual(g.entry.e1.map((x) => x.id), [1, 5], "an approved grant's remarks go with its leave");
  assert.deepEqual(g.grant[7].map((x) => x.id), [3]);
  assert.equal(g.grant[9], undefined);
  const e = { kind: "departmental", start_date: "2026-12-21", end_date: "2026-12-22", days: 2 };
  assert.equal(L.logText.remarkAdded(null, "Spoke to him\nabout it."), "Remark: “Spoke to him about it.”");
  assert.equal(L.logText.remarkAdded(e, "Cover arranged."), "Remark on departmental leave, 21–22 Dec 2026 (2 days): “Cover arranged.”");
  assert.equal(L.logText.remarkAdded(e, "OK", true), "Remark on the grant of departmental leave, 21–22 Dec 2026 (2 days): “OK”");
  assert.equal(L.logText.remarkDeleted(null, "y".repeat(300)), `Deleted a remark: “${"y".repeat(197)}…”`);
  assert.equal(L.logText.remarkRestored(e, "Cover arranged.", "Supt. A. Wildman"),
    "Restored from a backup, a remark by Supt. A. Wildman on departmental leave, 21–22 Dec 2026 (2 days): “Cover arranged.”");
});

t("the Superintendent's overview: who's taking the most, sorted and grouped", () => {
  const ent = (s, d) => [{ year: 2026, sick_days: s, dept_days: d }];
  const lv = (kind, a, b, days) => ({ id: a + kind, kind, start_date: a, end_date: b, days });
  const ms = [
    { emp_no: "JFB12034", full_name: "Kerry-Ann Brown", rank: "F/Fr.", station: "Port Antonio", roll_order: 4, entitlements: ent(10, 20),
      entries: [lv("sick", "2026-02-09", "2026-02-11", 3), lv("sick", "2026-09-02", "2026-09-02", 1), lv("departmental", "2026-04-13", "2026-04-24", 10), lv("sick", "2025-06-16", "2025-06-19", 4)] },
    { emp_no: "JFB21056", full_name: "Tashana Williams", rank: "F/Fr.", station: "Buff Bay", roll_order: 5, entitlements: ent(10, null),
      entries: [lv("sick", "2026-01-12", "2026-01-20", 9)] },
    { emp_no: "JFB05102", full_name: "Shanique Reid", rank: "Sgt.", station: "Port Antonio", roll_order: 2, entitlements: ent(10, 24),
      entries: [lv("departmental", "2026-03-02", "2026-03-13", 10), lv("departmental", "2026-12-01", "2026-12-12", 10)] },
    { emp_no: "JFB09115", full_name: "Andre Clarke", rank: "D/O.", station: "", roll_order: null, entitlements: [], entries: [] },
  ];
  const rows = L.leaveStats(ms, 2026);
  const kab = rows[0];
  assert.deepEqual([kab.sick.taken, kab.sick.spells, kab.sick.left, kab.departmental.taken, kab.total, kab.spells], [4, 2, 6, 10, 14, 3]);
  const names = (rs) => rs.map((r) => r.m.full_name.split(" ")[0]).join();
  assert.equal(names(L.sortStats(rows, "total", -1)), "Shanique,Kerry-Ann,Tashana,Andre");
  assert.equal(names(L.sortStats(rows, "sick", -1)), "Tashana,Kerry-Ann,Andre,Shanique");
  assert.equal(names(L.sortStats(rows, "sick-spells", -1)), "Kerry-Ann,Tashana,Andre,Shanique");
  assert.equal(names(L.sortStats(rows, "departmental-left", 1)), "Shanique,Kerry-Ann,Andre,Tashana", "no allowance set goes last");
  assert.equal(names(L.sortStats(rows, "departmental-left", -1)), "Kerry-Ann,Shanique,Andre,Tashana", "and last when reversed");
  assert.equal(names(L.sortStats(rows, "roll", 1)), "Shanique,Kerry-Ann,Tashana,Andre");
  assert.equal(names(L.sortStats(rows, "rank", 1)), "Kerry-Ann,Tashana,Shanique,Andre");
  assert.equal(names(L.sortStats(rows, "station", 1)), "Tashana,Kerry-Ann,Shanique,Andre");
  assert.ok(L.STAT_SORTS.every((s) => L.sortStats(rows, s.key, s.dir).length === 4), "every sort works");
  const st = L.groupStats(rows, "station");
  assert.deepEqual(st.map((g) => [g.label, g.members, g.sick, g.departmental, g.total, g.perMember]),
    [["Port Antonio", 2, 4, 30, 34, 17], ["Buff Bay", 1, 9, 0, 9, 9], ["No station", 1, 0, 0, 0, 0]]);
  // An average keeps its tenths: 4 days between 20 people isn't 0.
  const twenty = L.leaveStats(Array.from({ length: 20 }, (_, i) => ({ full_name: `M${i}`, station: "Buff Bay", entries: i ? [] : [lv("sick", "2026-03-02", "2026-03-05", 4)] })), 2026);
  assert.equal(L.groupStats(twenty, "station")[0].perMember, 0.2);
  assert.deepEqual(L.groupStats(rows, "rank").map((g) => [g.label, g.total]), [["F/Fr.", 23], ["Sgt.", 20], ["D/O.", 0]]);
  const csv = L.statsCsv(L.sortStats(rows, "total", -1), 2026).trim().split("\r\n");
  assert.equal(csv[0], "roll_no,emp_no,full_name,rank,station,sick_days_2026,sick_spells,sick_allowed,sick_left,departmental_days_2026,departmental_spells,departmental_allowed,departmental_left,total_days_2026");
  assert.equal(csv[1], "2,JFB05102,Shanique Reid,Sgt.,Port Antonio,0,0,10,10,20,2,24,4,20");
  assert.equal(csv[3], "5,JFB21056,Tashana Williams,F/Fr.,Buff Bay,9,1,10,1,0,0,,,9");
});

console.log(`✓ ${n} groups passed`);
