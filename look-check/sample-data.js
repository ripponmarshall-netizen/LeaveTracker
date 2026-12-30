/* Made-up people for the design sample. None of them is on the real roll.
   Kinds: s = sick, d = departmental. Spells: [kind, first day, last day, days, medical certificate, note]. */
window.SAMPLE = {
  today: "2026-09-16",
  members: [
    { no: 1, emp: "JFB09115", name: "Andre Clarke", rank: "D/O.", station: "Buff Bay", sick: 10, dept: 24, upd: "2026-09-10T15:20", e: [["d", "2026-05-04", "2026-05-15", 10]] },
    { no: 2, emp: "JFB05102", name: "Shanique Reid", rank: "Sgt.", station: "Port Antonio", sick: 10, dept: 24, upd: "2026-09-02T10:05", e: [["d", "2026-03-02", "2026-03-13", 10], ["s", "2026-06-10", "2026-06-11", 2], ["d", "2026-11-30", "2026-12-11", 10]] },
    { no: 3, emp: "JFB07036", name: "Everton Lyle", rank: "Sgt.", station: "Buff Bay", sick: 10, dept: 24, upd: "2026-08-28T09:40", e: [["d", "2026-08-03", "2026-08-21", 15], ["s", "2026-02-18", "2026-02-19", 2, true]] },
    { no: 4, emp: "JFB13061", name: "Jermaine Dacosta", rank: "Cpl.", station: "Port Antonio", sick: 10, dept: 20, upd: "2026-09-08T16:30", e: [["d", "2026-01-05", "2026-01-09", 5], ["d", "2026-07-20", "2026-07-29", 8], ["s", "2026-04-22", "2026-04-22", 1]] },
    { no: 5, emp: "JFB15027", name: "Nadine Coombs", rank: "Cpl.", station: "Buff Bay", sick: 10, dept: 20, upd: "2026-09-04T11:12", e: [["d", "2026-09-07", "2026-09-18", 10], ["s", "2026-05-27", "2026-05-29", 3, true]] },
    { no: 6, emp: "JFB16088", name: "Rohan Tulloch", rank: "L/Cpl.", station: "Port Antonio", sick: 10, dept: 20, upd: "2026-09-15T08:55", e: [["s", "2026-09-15", "2026-09-17", 3, true], ["d", "2026-06-15", "2026-06-26", 10]] },
    { no: 7, emp: "JFB19015", name: "Damion Campbell", rank: "L/Cpl.", station: "Port Antonio", sick: 10, dept: 20, upd: "2026-09-07T13:25", e: [["s", "2026-03-17", "2026-03-17", 0.5, false, "Half day."], ["d", "2026-07-06", "2026-07-17", 10]] },
    { no: 8, emp: "JFB17042", name: "Latoya Fearon", rank: "F/Fr.", station: "Port Antonio", sick: 10, dept: 20, upd: "2026-08-31T14:45", e: [["d", "2026-04-06", "2026-04-10", 5], ["s", "2026-07-13", "2026-07-14", 2]] },
    { no: 9, emp: "JFB12034", name: "Kerry-Ann Brown", rank: "F/Fr.", station: "Port Antonio", sick: 10, dept: 20, upd: "2026-09-14T14:15", e: [["s", "2026-02-09", "2026-02-11", 3, true, "Medical certificate received."], ["d", "2026-04-13", "2026-04-17", 5], ["s", "2026-09-02", "2026-09-02", 1], ["d", "2026-09-14", "2026-09-25", 10]] },
    { no: 10, emp: "JFB21056", name: "Tashana Williams", rank: "F/Fr.", station: "Buff Bay", sick: 10, dept: 20, upd: "2026-07-20T09:00", e: [["s", "2026-01-12", "2026-01-20", 9, true], ["s", "2026-05-04", "2026-05-06", 3, true]] },
    { no: 11, emp: "JFB22019", name: "Sherika Morrison", rank: "F/Fr.", station: "Buff Bay", sick: 10, dept: 20, upd: "2026-08-24T12:10", e: [["d", "2026-08-10", "2026-08-14", 5], ["s", "2026-03-24", "2026-03-25", 2]] },
    { no: 12, emp: "JFB23044", name: "Oshane Whitely", rank: "F/Fr.", station: "Port Antonio", sick: 10, dept: 20, upd: "2026-08-19T10:30", e: [["d", "2026-02-16", "2026-02-20", 5], ["s", "2026-08-05", "2026-08-07", 3]] },
  ],
  grants: [
    { id: 1, emp: "JFB19015", a: "2026-10-05", b: "2026-10-09", days: 5, by: "Asst. Supt. M. Henry", note: "Cover arranged for all five days." },
    { id: 2, emp: "JFB13061", a: "2026-11-09", b: "2026-11-20", days: 10, by: "Asst. Supt. M. Henry", note: "" },
    { id: 3, emp: "JFB17042", a: "2026-09-28", b: "2026-10-02", days: 5, by: "Asst. Supt. M. Henry", note: "" },
  ],
};
