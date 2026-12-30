/* Leave Tracker, a new look: design sample. Plain JavaScript, no build step,
   made-up people, nothing saved or sent. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const wait = (ms) => new Promise((r) => setTimeout(r, still.matches ? 0 : ms));

/* ------------------------------------------------ dates and leave sums */
const DAY = 864e5, TODAY = SAMPLE.today, YEAR = +TODAY.slice(0, 4);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const T = (iso) => Date.parse(iso + "T00:00Z");
const add = (iso, n) => new Date(T(iso) + n * DAY).toISOString().slice(0, 10);
const gap = (a, b) => Math.round((T(b) - T(a)) / DAY);
const wd = (iso) => new Date(T(iso)).getUTCDay(), dom = (iso) => +iso.slice(8), mon = (iso) => +iso.slice(5, 7) - 1;
const pad = (n) => String(n).padStart(2, "0");
const span = (a, b) => Array.from({ length: gap(a, b) + 1 }, (_, i) => add(a, i));
const short = (d) => `${dom(d)} ${MON[mon(d)]}`, long = (d) => `${WD[wd(d)]} ${short(d)}`;
const range = (a, b) => (a === b ? short(a) : mon(a) === mon(b) ? `${dom(a)}–${short(b)}` : `${short(a)} – ${short(b)}`);
const num = (n) => (n % 1 ? `${Math.floor(n) || ""}½` : String(n));
const days = (n) => `${num(n)} ${n > 0 && n <= 1 ? "day" : "days"}`;
const NAME = { s: "Sick", d: "Departmental" };
const RANK = { "Supt.": 7, "Asst. Supt.": 6, "D/O.": 5, "Sgt.": 4, "Cpl.": 3, "L/Cpl.": 2, "F/Fr.": 1 };

const people = SAMPLE.members.map((m) => ({ ...m, e: m.e.map(([k, a, b, n, cert, note], i) => ({ id: `${m.emp}-${i}`, k, a, b, n, cert, note })) }));
const who = (emp) => people.find((p) => p.emp === emp);
let grants = SAMPLE.grants.map((g) => ({ ...g }));
/* A member's leave with anything still waiting for approval alongside. */
const spells = (p) => [...p.e, ...grants.filter((g) => g.emp === p.emp).map((g) => ({ id: `g${g.id}`, k: "d", a: g.a, b: g.b, n: g.days, wait: true }))].sort((x, y) => (x.a < y.a ? -1 : 1));
const sums = (p, k) => {
  const all = spells(p).filter((e) => e.k === k), allowed = k === "s" ? p.sick : p.dept;
  const taken = all.reduce((n, e) => n + (e.wait ? 0 : e.n), 0), waiting = all.reduce((n, e) => n + (e.wait ? e.n : 0), 0);
  return { k, allowed, taken, waiting, left: allowed - taken, over: taken > allowed };
};
const on = (list, d) => list.find((e) => e.a <= d && d <= e.b);
const awayOn = (d) => people.flatMap((p) => { const e = on(p.e, d); return e ? [{ p, e }] : []; });
const total = (k, list = people) => list.reduce((n, p) => n + sums(p, k).taken, 0);
const byMonth = (list = people) => MON.map((_, m) => Object.fromEntries(["s", "d"].map((k) => [k, list.reduce((n, p) => n + p.e.filter((e) => e.k === k && mon(e.a) === m).reduce((x, e) => x + e.n, 0), 0)])));

/* -------------------------------------------------------------- pieces */
const svg = (d, s = 20, w = 2) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  left: svg('<path d="M15 5l-7 7 7 7"/>'), right: svg('<path d="M9 5l7 7-7 7"/>'), open: svg('<path d="M9 5l7 7-7 7"/>', 17),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'), find: svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  inbox: svg('<path d="M4 13l2.6-7.4h10.8L20 13v5.5H4zM4 13h4.6l1.4 2.6h4l1.4-2.6H20"/>'), log: svg('<circle cx="12" cy="12" r="8.3"/><path d="M12 7.4V12l3 2"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'), people: svg('<circle cx="9" cy="8.5" r="3.4"/><path d="M2.8 19c.5-3.6 3-5.4 6.2-5.4s5.7 1.8 6.2 5.4M16 5.5a3.2 3.2 0 010 6M17.8 14.2c1.9.7 3.1 2.3 3.4 4.8"/>'),
  bars: svg('<path d="M6 19v-6M12 19V5M18 19v-9"/>', 20, 3), theme: svg('<circle cx="12" cy="12" r="8.3"/><path d="M12 3.7a8.3 8.3 0 010 16.6z" fill="currentColor"/>'),
  more: svg('<path d="M5 8h14M5 12h14M5 16h9"/>'),
  check: '<span class="check">' + svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 20, 2.6) + "</span>",
};
const split = (s) => { const at = s.lastIndexOf(" ") + 1; return `<span>${esc(s.slice(0, at))}</span>${esc(s.slice(at))}`; };
const digits = (s) => `<span class="dg go">${[...String(s)].map((c, i) => `<span class="new" style="--i:${i}">${c}</span>`).join("")}</span>`;
/* Change a number: only the digits that differ swap. */
function popTo(el, to) {
  const now = el?.dataset.v ?? el?.textContent.trim(); to = String(to);
  if (!el || now === to) return;
  el.dataset.v = to;
  let same = 0;
  while (now.length === to.length && now[same] === to[same]) same++;
  el.innerHTML = `<span class="dg go">${[...to].map((c, i) => {
    if (i < same) return `<span>${c}</span>`;
    const was = now[now.length - to.length + i];
    return `<span class="slot">${was ? `<span class="old" aria-hidden="true">${was}</span>` : ""}<span class="new" style="--i:${i}">${c}</span></span>`;
  }).join("")}</span>`;
}
async function swap(el, html, cls) {
  if (el.dataset.html === html) return;
  el.dataset.html = html;
  el.classList.add("out");
  await wait(150);
  if (el.dataset.html !== html) return;
  el.innerHTML = html;
  if (cls != null) el.parentElement.className = cls;
  el.classList.replace("out", "pre");
  void el.offsetHeight;
  el.classList.remove("pre");
}
let toastTimer;
function toast(s) {
  const t = $("#toast");
  t.textContent = s; t.classList.add("is-open");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-open"), 2800);
}
const tabs = (label, opts, value, cls = "") => `<div class="tabs ${cls}" role="group" aria-label="${label}"><span class="pill" aria-hidden="true"></span>${opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${v === value}">${l}</button>`).join("")}</div>`;
/* Slide the pill to the pressed button (or snap to it, on first paint). */
function movePill(bar, slide = true) {
  const pill = $(".pill", bar), to = $('[aria-pressed="true"],[aria-current]', bar);
  if (!to || !pill) return;
  if (!slide) pill.style.transition = "none";
  pill.style.transform = `translateX(${to.offsetLeft}px)`; pill.style.width = `${to.offsetWidth}px`;
  if (!slide) { void pill.offsetWidth; pill.style.transition = ""; }
}
function wireTabs(bar, fn) {
  movePill(bar, false);
  bar.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b || b.getAttribute("aria-pressed") === "true") return;
    $$("button", bar).forEach((x) => x.setAttribute("aria-pressed", x === b));
    movePill(bar);
    fn(b.dataset.v);
  });
}
/* Let rows glide to where they've moved. */
function glide(box, change) {
  const was = new Map($$("[data-key]", box).map((x) => [x.dataset.key, x.getBoundingClientRect().top]));
  change();
  if (!still.matches) $$("[data-key]", box).forEach((x) => {
    const d = (was.get(x.dataset.key) ?? NaN) - x.getBoundingClientRect().top;
    if (d) x.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
  });
}

/* A half-sun: the allowance is an arc of days, filled as they're taken, and
   the sun stands as high as the share that's left. */
let uid = 0;
function sky(b) {
  const n = Math.ceil(Math.max(b.allowed, b.taken + b.waiting)), id = ++uid, share = Math.max(0, Math.min(1, b.left / (b.allowed || 1)));
  const groups = Math.floor((n - 1) / 5), step = 150 / (n - 1 + groups * 0.8), r = Math.min(4.3, step * 0.52);
  let dots = "";
  for (let i = 0; i < n; i++) {
    const at = ((195 + (i + Math.floor(i / 5) * 0.8) * step) * Math.PI) / 180, used = b.taken - i;
    const fill = i >= b.allowed ? "var(--amber)" : used >= 1 ? "var(--k)" : used > 0 ? `url(#h${id})` : i < b.taken + b.waiting ? `url(#w${id})` : "none";
    dots += `<circle class="ray" style="--i:${i}" cx="${(88 + 76 * Math.cos(at)).toFixed(2)}" cy="${(108 + 76 * Math.sin(at)).toFixed(2)}" r="${(fill === "none" ? r - 0.5 : r).toFixed(2)}" fill="${fill}" ${fill === "none" ? 'stroke="var(--open)" stroke-width="1.2"' : ""}/>`;
  }
  return `<svg class="sky" aria-hidden="true" viewBox="0 26 176 86"><defs>
    <radialGradient id="g${id}"><stop offset=".45" stop-color="var(--glow)" stop-opacity=".95"/><stop offset="1" stop-color="var(--glow)" stop-opacity="0"/></radialGradient>
    <linearGradient id="h${id}"><stop offset=".5" stop-color="var(--k)"/><stop offset=".5" stop-color="var(--open)"/></linearGradient>
    <pattern id="w${id}" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="3.2" fill="var(--soft)"/><rect width="1.5" height="3.2" fill="var(--k)"/></pattern></defs>
    <g class="body" style="--sink:${((1 - share) * 52).toFixed(1)}px"><circle cx="88" cy="112" r="70" fill="url(#g${id})"/><circle cx="88" cy="112" r="44" fill="var(--k)"/></g>${dots}</svg>`;
}
const sunTile = (b) => `<button class="tile sun k-${b.k} ${b.over ? "over" : ""}" data-kind="${b.k}">
  <span class="lab">${NAME[b.k]}${I.open}</span><span class="big">${digits(num(Math.abs(b.left)))}</span>
  <span class="unit">${days(Math.abs(b.left)).split(" ")[1]} ${b.over ? "over" : "left"} <em>of ${b.allowed}</em></span>${sky(b)}</button>`;

/* ----------------------------------------------- one member's leave */
const cls = (e, prev, next) => (e ? ` band k-${e.k} ${e.wait ? "wait" : "on"}${prev ? " jl" : ""}${next ? " jr" : ""}` : "");
const dayCls = (list, d) => { const e = on(list, d); return cls(e, e && e.a < d, e && e.b > d) + (d === TODAY ? " now" : ""); };
const says = (e, d) => `${long(d)}${d === TODAY ? ", today" : ""}: ${e ? `${NAME[e.k].toLowerCase()} leave${e.wait ? ", waiting for approval" : ""}` : "no leave"}`;

function stripHtml(cell) {
  return `<div class="days" role="group" aria-label="Days">${span(add(TODAY, -16), add(TODAY, 26)).map(cell).join("")}</div>`;
}
const centre = (box, el, smooth) => box.scrollTo({ left: el.offsetLeft - box.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: smooth && !still.matches ? "smooth" : "auto" });
function wireStrip(root, fn) {
  const box = $(".days", root);
  centre(box, $(".now", box));
  box.addEventListener("click", (ev) => {
    const b = ev.target.closest(".day");
    if (!b) return;
    $$(".day", box).forEach((x) => x.setAttribute("aria-pressed", x === b));
    centre(box, b, true);
    fn(b.dataset.d);
  });
}

function dayCard(p, d) {
  const e = on(spells(p), d), next = p.e.filter((x) => x.a > d)[0];
  if (!e) return ["nowcard", `<strong>${d === TODAY ? "No leave today" : `${long(d)}: no leave`}</strong><p class="sub">${next ? `Next leave in ${gap(d, next.a)} days, ${range(next.a, next.b)}` : "Nothing booked after this"}</p>`];
  const togo = gap(TODAY, e.b), here = e.a <= TODAY && TODAY <= e.b;
  const title = e.wait ? "Waiting for approval" : here ? "On leave now" : e.b < TODAY ? "Leave taken" : "Leave booked";
  const sub = e.wait || !here ? `${NAME[e.k]}, ${range(e.a, e.b)}` : `${NAME[e.k]}, until ${long(e.b)}${togo ? `. ${togo} ${togo === 1 ? "day" : "days"} to go.` : ", the last day."}`;
  return [`nowcard k-${e.k}`, `<strong>${title}</strong><p class="sub">${sub}</p><div class="run" aria-hidden="true">${span(e.a, e.b).map((x) => `<i class="${x === TODAY ? "here" : x < TODAY && !e.wait ? "past" : ""}"></i>`).join("")}</div>`];
}

const KEY = (list) => `<div class="key" aria-hidden="true"><span class="k-s"><i></i>Sick</span><span class="k-d"><i></i>Departmental</span>${list.some((e) => e.wait) ? '<span class="k-d"><i class="w"></i>Waiting</span>' : ""}<span><i class="t"></i>Today</span></div>`;
function monthHtml(list, m, pick) {
  const first = `${YEAR}-${pad(m + 1)}-01`, n = gap(first, m === 11 ? `${YEAR + 1}-01-01` : `${YEAR}-${pad(m + 2)}-01`);
  return `<div class="grid ${pick ? "dim" : ""}">${["M", "T", "W", "T", "F", "S", "S"].map((x) => `<small aria-hidden="true">${x}</small>`).join("")}
    ${Array.from({ length: n }, (_, i) => { const d = add(first, i), e = on(list, d); return `<div class="${dayCls(list, d)}${pick && e?.id === pick ? " pick" : ""}" ${i ? "" : `style="grid-column:${((wd(d) + 6) % 7) + 1}"`}><span class="c" data-c="${d}" ${e ? `role="img" aria-label="${says(e, d)}"` : ""}>${i + 1}</span></div>`; }).join("")}</div>`;
}
function yearHtml(list, pick) {
  return `<div class="${pick ? "dim" : ""}"><div class="yr axis" aria-hidden="true">${[1, 5, 10, 15, 20, 25, 30].map((d) => `<small style="grid-column:${d + 1}">${d}</small>`).join("")}</div>${MON.map((name, m) => { const first = `${YEAR}-${pad(m + 1)}-01`, n = new Date(Date.UTC(YEAR, m + 1, 0)).getUTCDate(), here = list.filter((e) => mon(e.a) <= m && mon(e.b) >= m).length;
    return `<button class="yr" data-m="${m}" aria-label="${MONTH[m]}, ${here ? `${here} ${here === 1 ? "spell" : "spells"} of leave` : "no leave"}. Open the month"><small>${name.slice(0, 3)}</small>${Array.from({ length: n }, (_, i) => { const d = add(first, i), w = wd(d) % 6 === 0; return `<span class="${dayCls(list, d)}${w ? " we" : ""}${pick && on(list, d)?.id === pick ? " pick" : ""}"><i class="c" data-c="${d}"></i></span>`; }).join("")}</button>`; }).join("")}</div>`;
}
/* The record itself, on its own page or in a sheet. */
function recordHtml(p) {
  const list = spells(p), upd = p.upd.slice(0, 10), old = gap(upd, TODAY) > 45, [h, min] = p.upd.slice(11).split(":").map(Number), [c, inner] = dayCard(p, TODAY);
  return `<p class="meta upd ${old ? "old" : ""}">Updated ${short(upd)} at ${h % 12 || 12}:${pad(min)} ${h < 12 ? "am" : "pm"}${old ? ". Recent leave may not be on it yet." : ""}</p>
    ${stripHtml((d) => { const e = on(list, d); return `<button class="day${dayCls(list, d)}" data-d="${d}" aria-pressed="${d === TODAY}" aria-label="${says(e, d)}"><small>${WD[wd(d)]}</small><span class="c">${dom(d)}</span></button>`; })}
    <div class="${c}"><div class="swap" aria-live="polite">${inner}</div></div>
    <div class="suns">${sunTile(sums(p, "s"))}${sunTile(sums(p, "d"))}</div>
    <section><div class="head"><h2>Leave in ${YEAR}</h2>${tabs("Show", [["m", "Month"], ["y", "Year"]], "m", "mode")}</div>
      <div class="cal"></div><div class="list spells"></div>
      <p class="note">Tap a spell of leave to find it on the calendar, or a month in the year to open it.</p></section>`;
}
function wireRecord(root, p) {
  const list = spells(p), cal = $(".cal", root), bar = $(".mode", root);
  let mode = "m", m = mon(TODAY), pick = null;
  const draw = (from) => {
    cal.innerHTML = mode === "m"
      ? `<div class="bar"><h3>${MONTH[m]}</h3><div class="nav"><button class="round" data-go="-1" aria-label="Month before" ${m ? "" : "disabled"}>${I.left}</button><button class="round" data-go="1" aria-label="Month after" ${m < 11 ? "" : "disabled"}>${I.right}</button></div></div><div class="${from ? "slide" : ""}" style="--from:${from || 0}px">${monthHtml(list, m, pick)}</div>${KEY(list)}`
      : `${yearHtml(list, pick)}${KEY(list)}`;
  };
  /* The same dot is the same day: the month's days fly between their places
     in the year and on the month's page. */
  const morph = (to, month = m) => {
    const prefix = `${YEAR}-${pad(month + 1)}`, was = new Map($$(`[data-c^="${prefix}"]`, cal).map((x) => [x.dataset.c, x.getBoundingClientRect()]));
    mode = to; m = month; draw();
    $$("button", bar).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === to));
    movePill(bar);
    if (still.matches) return;
    $$(`[data-c^="${prefix}"]`, cal).forEach((x, i) => {
      const a = was.get(x.dataset.c), b = x.getBoundingClientRect();
      if (a) x.animate([{ transformOrigin: "0 0", transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 460, delay: i * 5, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
    });
  };
  const show = (e) => { pick = pick === e.id ? null : e.id; rows(); if (mode === "m" && pick && mon(e.a) !== m) { const back = mon(e.a) < m; m = mon(e.a); draw(back ? -28 : 28); } else draw(); if (pick) cal.scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "nearest" }); };
  const rows = () => {
    $(".spells", root).innerHTML = [...list].reverse().map((e) => `<button class="spell k-${e.k} ${e.wait ? "wait" : ""}" data-e="${e.id}" aria-pressed="${pick === e.id}"><i></i><span><b>${range(e.a, e.b)}</b><small>${e.wait ? "Waiting for approval" : NAME[e.k]}${e.cert ? ", medical certificate" : ""}</small></span><span class="n">${num(e.n)}<small>${days(e.n).split(" ")[1]}</small></span></button>`).join("");
  };
  draw(); rows();
  wireTabs(bar, (v) => morph(v));
  wireStrip(root, (d) => { const [c, inner] = dayCard(p, d); swap($(".swap", root), inner, c); });
  cal.addEventListener("click", (ev) => {
    const go = ev.target.closest("[data-go]"), y = ev.target.closest("[data-m]");
    if (go) { const by = +go.dataset.go; m += by; draw(by * 28); ($(`[data-go="${by}"]:not(:disabled)`, cal) || $("[data-go]:not(:disabled)", cal)).focus({ preventScroll: true }); }
    if (y) morph("m", +y.dataset.m);
  });
  $(".spells", root).addEventListener("click", (ev) => { const b = ev.target.closest("[data-e]"); if (b) { const id = b.dataset.e; show(list.find((e) => e.id === id)); $(`[data-e="${id}"]`, root).focus({ preventScroll: true }); } });
  $(".suns", root).addEventListener("click", (ev) => { const b = ev.target.closest("[data-kind]"); if (b) kindSheet(p, b.dataset.kind, b); });
}

/* --------------------------------------------------------------- sheet */
const sheet = $("#sheet"), panel = $(".panel", sheet), behind = ["#strip", "#view", "#dock"];
let opener = null, under = null;
function openSheet(head, body, from, after) {
  if (sheet.dataset.state === "closed") opener = from;
  panel.innerHTML = `<div class="grab"><div class="row"><div>${head}</div><button class="round" data-close aria-label="Close">${I.close}</button></div></div><div class="in">${body}</div>`;
  sheet.dataset.state = "open"; document.body.classList.add("locked");
  behind.forEach((s) => ($(s).inert = true));
  after?.();
  panel.focus({ preventScroll: true });
}
function closeSheet() {
  if (under) { const back = under; under = null; return back(); }
  sheet.dataset.state = "closed"; document.body.classList.remove("locked");
  behind.forEach((s) => ($(s).inert = false));
  if (opener?.isConnected) opener.focus({ preventScroll: true });
}
$(".overlay").addEventListener("click", () => { under = null; closeSheet(); });
panel.addEventListener("click", (ev) => ev.target.closest("[data-close]") && closeSheet());
addEventListener("keydown", (ev) => {
  if (sheet.dataset.state !== "open") return;
  if (ev.key === "Escape") closeSheet();
});
let drag = null;
panel.addEventListener("pointerdown", (ev) => {
  if (!ev.target.closest(".grab") || ev.target.closest("button")) return;
  drag = { y: ev.clientY, t: performance.now(), d: 0 };
  try { panel.setPointerCapture(ev.pointerId); } catch {}
  panel.classList.add("drag");
});
panel.addEventListener("pointermove", (ev) => { if (drag) { const d = ev.clientY - drag.y; drag.d = d < 0 ? d * 0.12 : d; panel.style.translate = `0 ${drag.d}px`; } });
const drop = () => {
  if (!drag) return;
  const { d, t } = drag, gone = d > panel.offsetHeight * 0.3 || (d > 20 && d / Math.max(1, performance.now() - t) > 0.6);
  drag = null; panel.classList.remove("drag"); panel.style.translate = "";
  if (gone) { under = null; closeSheet(); }
};
panel.addEventListener("pointerup", drop); panel.addEventListener("pointercancel", drop);

const metaOf = (p) => `${p.rank} · ${p.station} · ${p.emp}`;
function memberSheet(p, from) {
  openSheet(`<h2>${split(p.name)}</h2><p class="meta">${metaOf(p)}</p>`, recordHtml(p), from, () => wireRecord(panel, p));
}
/* A sun opened up: the allowance to count, ten days to a row. */
function kindSheet(p, k, from) {
  const inSheet = sheet.dataset.state === "open", b = sums(p, k), n = Math.ceil(Math.max(b.allowed, b.taken + b.waiting));
  if (inSheet) under = () => memberSheet(p);
  openSheet(`<h2><span>${NAME[k]}</span> leave</h2><p class="meta">${esc(p.name)}, ${YEAR}</p>`,
    `<div class="k-${k}"><div class="after ${b.over ? "over" : ""}"><span class="big">${digits(num(Math.abs(b.left)))}</span><p><b>${days(Math.abs(b.left)).split(" ")[1]} ${b.over ? "over" : "left"}</b><br>${num(b.taken)} of ${b.allowed} taken${b.waiting ? `, ${num(b.waiting)} waiting` : ""}</p></div>
    <div class="count" role="img" aria-label="${num(b.taken)} of ${b.allowed} days taken">${Array.from({ length: n }, (_, i) => { const u = b.taken - i; return `<i style="--i:${i}" class="${i >= b.allowed ? "x" : u >= 1 ? "u" : u > 0 ? "h" : i < b.taken + b.waiting ? "w" : ""}"></i>`; }).join("")}</div>
    <div class="list">${spells(p).filter((e) => e.k === k).reverse().map((e) => `<div class="spell k-${k} ${e.wait ? "wait" : ""}"><i></i><span><b>${range(e.a, e.b)}</b><small>${esc(e.wait ? "Waiting for approval" : e.note || (e.cert ? "Medical certificate" : "On record"))}</small></span><span class="n">${num(e.n)}<small>${days(e.n).split(" ")[1]}</small></span></div>`).join("") || '<p class="note">None taken this year.</p>'}</div></div>`, from);
}

/* ------------------------------------------------------------- screens */
const view = $("#view"), dock = $("#dock");
const ME = "JFB12034";
function memberScreen() {
  const p = who(ME);
  view.innerHTML = `${titleHtml(p.name, metaOf(p))}${recordHtml(p)}`;
  wireRecord(view, p);
}

/* Everything else the app does today, kept one tap away. */
const MORE = {
  member: ["Check for updates", "Check another number", "Staff sign in"],
  officer: ["Choose the year", "Rank allowances", "Import members", "Download", "Change password", "Sign out"],
  supt: ["Choose the year", "Choose a station", "Change log", "Download as a spreadsheet", "Change password", "Sign out"],
};
const titleHtml = (name, meta) => `<div class="title"><div><h1>${split(name)}</h1><p class="meta">${meta}</p></div><button class="round" data-more aria-label="More">${I.more}</button></div>`;
view.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-more]");
  if (b) openSheet("<h2><span>Also</span> here</h2>", `<div class="list">${MORE[role].map((x) => `<button class="opt">${x}${I.open}</button>`).join("")}</div>`, b, () => $$(".opt", panel).forEach((x) => (x.onclick = () => toast(`"${x.textContent}" isn't in this sample`))));
});

const personRow = (p, i) => { const s = sums(p, "s"), d = sums(p, "d"), cell = (b) => `<span class="fig k-${b.k} ${b.over ? "neg" : ""}"><span aria-hidden="true">${b.over ? "−" : ""}${num(Math.abs(b.left))}</span><span class="sr">${NAME[b.k]}: ${days(Math.abs(b.left))} ${b.over ? "over" : "left"}</span></span>`;
  return `<button class="person" data-emp="${p.emp}" data-key="${p.emp}"><i title="Place on the nominal roll">${p.no}</i><span><b>${esc(p.name)}</b><small>${p.rank} · ${p.station}</small></span>${cell(s)}${cell(d)}</button>`; };
const totalTile = (k, label) => { const m = byMonth(), top = Math.max(1, ...m.map((x) => x[k])); return `<div class="tile sumt k-${k}"><span class="lab">${label}</span><span class="big" data-total="${k}">${digits(num(total(k)))}</span><div class="foot"><small>days taken</small><div class="tiny" data-tiny="${k}" aria-hidden="true">${m.map((x) => `<i style="height:${(x[k] / top) * 100}%"></i>`).join("")}</div></div></div>`; };
const awayHtml = (d) => { const a = awayOn(d); return a.length ? `<ul class="awaylist">${a.map(({ p, e }) => `<li class="k-${e.k}"><i></i><span><b>${esc(p.name)}</b><span class="sr">, ${NAME[e.k].toLowerCase()} leave</span></span><small>back ${long(add(e.b, 1))}</small></li>`).join("")}</ul>` : ""; };
const awayLine = (d) => { const a = awayOn(d); return `<button class="tile awayline" data-away="${d}" ${a.length ? "" : "disabled"}><span><b>${awayTitle(d)}</b><small>${a.length ? a.map(({ p }) => esc(p.name.replace(/^(\w)\S*/, "$1."))).join(", ") : "Everyone is off leave"}</small></span>${a.length ? I.open : ""}</button>`; };
const awayTitle = (d) => { const n = awayOn(d).length; return `${n || "Nobody"} away ${d === TODAY ? "today" : `on ${long(d)}`}`; };

function grantHtml(g, open) {
  const p = who(g.emp), b = sums(p, "d"), after = b.left - g.days, list = span(g.a, g.b);
  return `<div class="fold" data-g="${g.id}"><div><article class="grant k-d">
    <button class="g-top" aria-expanded="${open}"><span><b>${esc(p.name)}</b><small>${p.rank} · ${p.station}</small></span><span class="d">${range(g.a, g.b)}</span></button>
    <div class="fold body2" ${open ? "" : "data-shut inert"}><div><div class="g-in">
      <div class="reqs" role="img" aria-label="${days(g.days)} asked for, ${range(g.a, g.b)}">${list.map((d, i) => `<div class="band wait ${i ? "jl" : ""} ${i < list.length - 1 ? "jr" : ""}" ${i ? "" : `style="grid-column:${((wd(d) + 6) % 7) + 1}"`}><span class="c" style="--i:${i}"><span>${dom(d)}</span></span></div>`).join("")}</div>
      <div class="after ${after < 0 ? "over" : ""}"><span class="big" data-left>${num(b.left)}</span><p><b data-word>days left now, of ${b.allowed}</b><br><span data-so>This is ${days(g.days)}, so ${after < 0 ? `they'd be ${days(-after)} over` : `${days(after)} after it`}.</span></p></div>
      <p class="by">Granted by ${esc(g.by)}${g.note ? `. “${esc(g.note)}”` : ""}</p>
      <div class="btns"><button class="btn" data-no>Don't approve</button><button class="btn main" data-yes>Approve</button></div>
    </div></div></div></article></div></div>`;
}
const waitingWord = () => (grants.length ? `<span>To approve</span> ${grants.length}` : "<span>All</span> approved");
function officerScreen() {
  view.innerHTML = `${titleHtml("Leave records", "Signed in as the leave officer")}
    ${stripHtml((d) => { const a = awayOn(d); return `<button class="day away${d === TODAY ? " now" : ""}" data-d="${d}" aria-pressed="${d === TODAY}" aria-label="${long(d)}, ${a.length} away"><small>${WD[wd(d)]}</small><span class="c">${dom(d)}</span><span class="who">${a.slice(0, 4).map(({ e }) => `<i class="k-${e.k}"></i>`).join("")}</span></button>`; })}
    <div class="swap" id="away" style="margin-top:10px">${awayLine(TODAY)}</div>
    <section class="panelblue" id="approvals" style="margin-top:14px"><div class="head"><h2 id="wt">${waitingWord()}</h2></div><div id="grants">${grants.map((g, i) => grantHtml(g, !i)).join("") || '<p class="done">Nothing is waiting.</p>'}</div></section>
    <div class="two">${totalTile("s", "Sick")}${totalTile("d", "Departmental")}</div>
    <section id="members"><div class="head"><h2>Members</h2><div class="key" style="margin:0"><span class="k-s"><i></i>Sick left</span><span class="k-d"><i></i>Dept. left</span></div></div>
      <label class="find">${I.find}<span class="sr">Search members</span><input id="q" type="search" placeholder="Name, number, rank or station" autocomplete="off"></label>
      <div class="list" id="people"></div></section>`;
  wireStrip(view, (d) => swap($("#away"), awayLine(d)));
  $("#away").addEventListener("click", (ev) => { const b = ev.target.closest("[data-away]"); if (b) openSheet(`<h2><span>${long(b.dataset.away)}</span></h2><p class="meta">${awayOn(b.dataset.away).length} away</p>`, awayHtml(b.dataset.away), b); });
  const list = () => { const words = $("#q").value.toLowerCase().split(/\s+/).filter(Boolean), found = people.filter((p) => words.every((w) => `${p.name} ${p.emp} ${p.rank} ${p.station}`.toLowerCase().includes(w)));
    $("#people").innerHTML = found.map(personRow).join("") || '<p class="done">No members match that.</p>'; };
  list();
  $("#q").addEventListener("input", list);
  $("#people").addEventListener("click", (ev) => { const b = ev.target.closest("[data-emp]"); if (b) memberSheet(who(b.dataset.emp), b); });
  $("#grants").addEventListener("click", (ev) => {
    const box = ev.target.closest("[data-g]"); if (!box || box.dataset.busy) return;
    const g = grants.find((x) => x.id === +box.dataset.g);
    if (ev.target.closest(".g-top")) return expand(box, $(".body2", box).hasAttribute("data-shut"));
    if (ev.target.closest("[data-yes]")) approve(box, g, list);
    if (ev.target.closest("[data-no]")) decline(box, g, ev.target);
  });
}
function expand(box, open) {
  $$("#grants > [data-g]").forEach((x) => { const yes = x === box && open, b = $(".body2", x); b.toggleAttribute("data-shut", !yes); b.inert = !yes; $(".g-top", x).setAttribute("aria-expanded", yes); });
}
const decided = [];
function settle(g, yes) {
  const p = who(g.emp);
  decided.push([g.id, yes]);
  grants = grants.filter((x) => x !== g);
  if (!yes) return;
  p.e.push({ id: `a${g.id}`, k: "d", a: g.a, b: g.b, n: g.days, note: `Granted by ${g.by}` });
  p.e.sort((x, y) => (x.a < y.a ? -1 : 1)); p.upd = `${TODAY}T09:30`;
}
/* Approving, shown as what it does: the striped days fill in, the number left
   settles lower, the row leaves and the next one opens. */
async function approve(box, g, list) {
  box.dataset.busy = 1;
  const p = who(g.emp), n = span(g.a, g.b).length;
  $(".reqs", box).classList.add("fill");
  $$(".btn", box).forEach((b) => (b.disabled = true));
  $("[data-yes]", box).innerHTML = `${I.check} Approved`;
  await wait(n * 45 + 240);
  settle(g, true);
  const b = sums(p, "d");
  popTo($("[data-left]", box), num(Math.abs(b.left)));
  $("[data-word]", box).textContent = b.over ? `days over the ${b.allowed} allowed` : `days left now, of ${b.allowed}`;
  $("[data-so]", box).textContent = `${num(b.left + g.days)} before this leave.`;
  popTo($('[data-total="d"]'), num(total("d")));
  list();
  toast(`Approved. It's on ${p.name}'s record.`);
  await wait(1150);
  leave(box);
}
async function leave(box) {
  if (!box.isConnected) return;
  const next = box.nextElementSibling || box.previousElementSibling;
  box.dataset.gone = "";
  $("#wt").innerHTML = waitingWord(); badge();
  await wait(470);
  if (!box.isConnected) return;
  box.remove();
  if (next) { expand(next, true); $(".g-top", next).focus({ preventScroll: true }); }
  else $("#grants").innerHTML = '<p class="done">Nothing is waiting. Leave granted by an Assistant Superintendent shows here.</p>';
}
function decline(box, g, from) {
  const p = who(g.emp);
  openSheet("<h2><span>Don't</span> approve</h2>" + `<p class="meta">${esc(p.name)}, ${range(g.a, g.b)}</p>`,
    `<label for="why"><b>Why not?</b> The Assistant Superintendent sees this.</label><textarea class="why" id="why" maxlength="500"></textarea><p class="err" id="err" role="alert"></p><div class="btns"><button class="btn" data-close>Cancel</button><button class="btn main" id="sendno">Don't approve</button></div>`, from, () => {
      $("#sendno").onclick = () => {
        if (!$("#why").value.trim()) { $("#err").textContent = "Say why, so they know."; $("#why").focus(); return; }
        settle(g, false); box.dataset.busy = 1;
        closeSheet(); toast("Not approved. They'll see why."); leave(box);
      };
    });
}

let sort = "t", group = "station";
function suptScreen() {
  const m = byMonth(), top = Math.max(...m.map((x) => x.s + x.d)), best = m.findIndex((x) => x.s + x.d === top);
  const say = (i) => `<b>days taken in ${MONTH[i]}</b><small>${num(m[i].s)} sick, ${num(m[i].d)} departmental</small>`;
  view.innerHTML = `${titleHtml("Division overview", `${people.length} active members, ${YEAR}`)}
    <section style="margin-top:20px"><div class="year"><div class="say"><span class="big" id="mn">${digits(num(top))}</span><p class="swap" id="ms">${say(best)}</p></div>
      <div class="cols" role="group" aria-label="Days of leave by month">${m.map((x, i) => `<button class="col" data-m="${i}" aria-pressed="${i === best}" aria-label="${MONTH[i]}: ${num(x.s)} sick, ${num(x.d)} departmental"><span class="tr">${["d", "s"].map((k) => (x[k] ? `<i class="k-${k}" style="--i:${i};height:${((x[k] / top) * 100).toFixed(1)}%"></i>` : "")).join("")}</span><small>${MON[i][0]}</small></button>`).join("")}</div>
      <div class="key"><span class="k-s"><i></i>Sick</span><span class="k-d"><i></i>Departmental</span></div></div></section>
    <div class="two">${totalTile("s", "Sick")}${totalTile("d", "Departmental")}</div>
    <section id="members"><div class="head"><h2>Leave taken</h2><div class="key" style="margin:0"><span class="k-s"><i></i>Sick</span><span class="k-d"><i></i>Dept.</span></div></div>
      <div class="sorts">${tabs("Sort by", [["t", "Most leave"], ["s", "Sick"], ["d", "Departmental"], ["n", "A to Z"]], sort, "sortby")}</div>
      <div class="list" id="people"></div></section>
    <section id="totals"><div class="head"><h2>Days each</h2>${tabs("Group by", [["station", "Station"], ["rank", "Rank"]], group, "groupby")}</div><div class="list" id="groups" style="margin-top:0"></div><p class="note">Days each is the average per member, so a small station compares fairly with a large one.</p></section>
    <section class="panelblue" id="approvals"><div class="head"><h2>${grants.length ? `<span>With the leave officer</span> ${grants.length}` : "<span>Nothing</span> waiting"}</h2></div>
      <div class="list" style="margin:0">${grants.map((g) => `<div class="spell k-d wait"><i></i><span><b>${esc(who(g.emp).name)}</b><small>${range(g.a, g.b)}, granted by ${esc(g.by)}</small></span><span class="n">${num(g.days)}<small>days</small></span></div>`).join("")}</div></section>`;
  const box = $(".sortby");
  const rows = () => {
    const r = people.map((p) => ({ p, s: sums(p, "s").taken, d: sums(p, "d").taken })).map((x) => ({ ...x, t: x.s + x.d }));
    r.sort((a, b) => (sort === "n" ? 0 : b[sort] - a[sort]) || a.p.name.localeCompare(b.p.name));
    $("#people").innerHTML = r.map((x, i) => `<button class="person" data-emp="${x.p.emp}" data-key="${x.p.emp}"><i>${i + 1}</i><span><b>${esc(x.p.name)}</b><small>${x.p.rank} · ${x.p.station}</small></span><span class="fig k-s"><span class="sr">Sick </span>${num(x.s)}</span><span class="fig k-d"><span class="sr">Departmental </span>${num(x.d)}</span></button>`).join("");
  };
  const groups = () => {
    const by = Object.entries(Object.groupBy ? Object.groupBy(people, (p) => p[group]) : people.reduce((o, p) => ((o[p[group]] ||= []).push(p), o), {})).map(([name, ps]) => ({ name, n: ps.length, s: total("s", ps) / ps.length, d: total("d", ps) / ps.length }));
    by.sort((a, b) => (group === "rank" ? RANK[b.name] - RANK[a.name] : a.name.localeCompare(b.name)));
    const most = Math.max(...by.map((x) => x.s + x.d));
    $("#groups").innerHTML = by.map((x) => `<div class="group"><div class="row"><b>${x.name}</b><span>${x.n} ${x.n === 1 ? "member" : "members"}, <b>${(x.s + x.d).toFixed(1)}</b> each</span></div><div class="meter" role="img" aria-label="${x.s.toFixed(1)} sick, ${x.d.toFixed(1)} departmental each">${x.s ? `<i class="k-s" style="width:${(x.s / most) * 100}%"></i>` : ""}${x.d ? `<i class="k-d" style="width:${(x.d / most) * 100}%"></i>` : ""}</div></div>`).join("");
  };
  rows(); groups();
  wireTabs(box, (v) => { sort = v; glide($("#people"), rows); });
  wireTabs($(".groupby"), (v) => { group = v; groups(); });
  $(".cols").addEventListener("click", (ev) => { const b = ev.target.closest(".col"); if (!b) return; const i = +b.dataset.m; $$(".col").forEach((x) => x.setAttribute("aria-pressed", x === b)); popTo($("#mn"), num(m[i].s + m[i].d)); swap($("#ms"), say(i)); });
  $("#people").addEventListener("click", (ev) => { const b = ev.target.closest("[data-emp]"); if (b) memberSheet(who(b.dataset.emp), b); });
}

/* ---------------------------------------------------- dock and routing */
const DOCK = {
  officer: [["members", "Find", I.find], ["approvals", "Approvals", I.inbox], ["-log", "Log", I.log], ["-add", "Add", I.plus, "main"]],
  supt: [["members", "Members", I.people], ["totals", "Totals", I.bars], ["approvals", "Waiting", I.inbox]],
};
const badge = () => { const b = $("#dock [data-to=approvals]"); if (!b) return; $(".bdg", b)?.remove(); if (grants.length) b.insertAdjacentHTML("beforeend", `<span class="bdg">${grants.length}</span>`); };
function drawDock(role) {
  const items = DOCK[role];
  dock.hidden = !items;
  if (!items) return;
  dock.innerHTML = `<span class="pill" aria-hidden="true"></span>${items.map(([to, l, icon, c], i) => `<button data-to="${to}" class="${c || ""}" ${role === "supt" && !i ? "aria-current" : ""}>${icon}${l}</button>`).join("")}`;
  badge(); movePill(dock, false);
}
dock.addEventListener("click", (ev) => {
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.to[0] === "-") return toast(b.dataset.to === "-log" ? "The change log isn't in this sample" : "Adding a member isn't in this sample");
  if (role === "supt") { $$("button", dock).forEach((x) => x.toggleAttribute("aria-current", x === b)); movePill(dock); }
  if (b.dataset.to === "members" && $("#q")) $("#q").focus({ preventScroll: true });
  $(`#${b.dataset.to}`).scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" });
});

const SCREEN = { member: memberScreen, officer: officerScreen, supt: suptScreen }, roles = $("#roles");
let role = "";
function show(to, slide = true) {
  if (!SCREEN[to]) to = "member";
  if (to === role) return;
  const order = Object.keys(SCREEN), from = role ? (order.indexOf(to) > order.indexOf(role) ? 24 : -24) : 0;
  role = to; under = null;
  if (sheet.dataset.state === "open") closeSheet();
  $$("button", roles).forEach((b) => b.setAttribute("aria-pressed", b.dataset.role === to));
  movePill(roles, slide);
  SCREEN[to](); drawDock(to);
  scrollTo(0, 0);
  if (from && !still.matches) view.animate([{ transform: `translateX(${from}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 280, easing: "cubic-bezier(.22,1,.36,1)" });
}
roles.addEventListener("click", (ev) => { const b = ev.target.closest("[data-role]"); if (b) { show(b.dataset.role); try { history.replaceState(null, "", `#${role}`); } catch {} } });
addEventListener("hashchange", () => show(location.hash.slice(1)));
addEventListener("resize", () => $$(".tabs, #dock").forEach((b) => movePill(b, false)));

const root = document.documentElement, dark = () => (root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
$("#theme").innerHTML = I.theme;
$("#theme").onclick = () => { root.dataset.theme = dark() ? "light" : "dark"; };

/* What was open and decided comes back after the page updates itself. */
const start = (was) => {
  for (const [id, yes] of was?.decided || []) { const g = grants.find((x) => x.id === id); if (g) settle(g, yes); }
  show(location.hash.slice(1) || was?.role, false);
  document.fonts?.ready.then(() => $$(".tabs, #dock").forEach((b) => movePill(b, false)));
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ role, decided }));
hot?.ready ? hot.ready(start) : start(hot?.data);
}
