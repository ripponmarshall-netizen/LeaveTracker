/* app.js — Leave Tracker screens.
   #        a member types their employment number
   #me      their record: what's left, what's taken, when it was updated
   #admin   staff sign in: the leave officer keeps the records, Assistant
            Superintendents grant departmental leave for the leave officer
            to approve, and the Superintendent sees everything and grants
            departmental leave the same way
   One dot is one day, everywhere: in the strip of days, the month, the year
   and an allowance. A filled dot is leave taken, a striped one is waiting for
   approval, and a soft band joins the days of one spell. Orange is always
   sick leave and blue always departmental. A sun stands as high as the share
   of an allowance that's left.
   Phones get one column and a floating dock; wider screens spread out into
   columns (styles.css), and a member's sheet opens as a panel from the right
   instead of rising from the bottom. */
import {
  html, render, useState, useEffect, useLayoutEffect, useRef, useMemo,
  Section, SectionHead, SegToggle, Collapse, FoldRow, SkeletonRows, Modal, ModalHead,
  Field, Switch, Spinner, showToast, ToastHost, askConfirm, ConfirmHost, cx,
  SearchIcon, RefreshIcon, CheckIcon, TrashIcon, ChevronIcon, MarkIcon, EyeIcon, EyeOffIcon,
  PlusIcon, ArrowIcon, PeopleIcon, InboxIcon, ClockIcon, BarsIcon, MoreIcon, Split, Digits, Swap, Sky, Dawn, Dock, useParts, useGlide, prefersReducedMotion,
} from "./ui.js";
import { createContext, useContext } from "./vendor/preact-htm.js";
import * as L from "./logic.js";
import { api, DEMO, DEMO_PASSWORD, DEMO_ACCOUNTS } from "./data.js";

const CFG = window.LT_CONFIG || {};
const CONTACT = CFG.contact || "the Divisional leave officer";
const VERSION = "5.1";
const CREDIT = "Workflow Coaching and Optimisation · Portland Division";

const byName = (a, b) => a.full_name.localeCompare(b.full_name);
const daysWord = (n) => (Math.abs(L.roundHalf(n)) === 1 ? "day" : "days");
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const KIND_LIST = L.KIND_KEYS.map((k) => ({ key: k, ...L.KINDS[k] }));
const kindCls = (kind) => L.KINDS[kind]?.cls || "";
const NUMPAD = CFG.numericKeypad === false ? "text" : "numeric";
const media = (q) => typeof window !== "undefined" && !!window.matchMedia && matchMedia(q).matches;
// A mouse or trackpad: a desktop or laptop, perhaps shared at a station.
const finePointer = () => media("(pointer: fine)");
/* A figure of days, with a proper minus sign; – for none. */
const fig = (n) => (n == null ? "–" : L.fmtNum(n).replace("-", "\u2212"));
/* Small things remembered on this device. A browser that blocks storage
   (Safari with all cookies off) just doesn't remember them. */
const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      if (v == null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {}
  },
};

/* The employment-number box. JFB is printed in front, so members type only
   the digits, on the number pad. Civilian staff tap JFB to switch it to ENO
   and type their 4 digits. A whole number pasted in works too. The value
   held is the digits, or ENO and the digits. */
function EmpNoInput({ value, onInput, big, inputRef, id, ...rest }) {
  const own = useRef(null);
  const ref = inputRef || own;
  const civil = /^ENO/i.test(value || "");
  const digits = String(value || "").replace(/^ENO/i, "");
  const prefix = civil ? L.CIVIL_PREFIX : L.EMP_PREFIX;
  const toggle = () => {
    onInput(civil ? digits : L.CIVIL_PREFIX + digits);
    ref.current?.focus();
  };
  return html`<div class=${cx("lt-empwrap", big && "is-big")} onClick=${() => ref.current?.focus()}>
    <span role="button" tabindex="0" class="lt-empprefix" title="Switch between JFB and ENO (civilian staff)"
      aria-label=${civil ? "ENO number (civilian staff). Switch to JFB" : "JFB number. Switch to ENO for civilian staff"}
      onClick=${(e) => {
        // A span, not a button: inside a field's label a button would take
        // the label from the number box.
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }}
      onKeyDown=${(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        toggle();
      }}>${prefix}<${ChevronIcon} size=${big ? 16 : 13} dir="both" /></span>
    <input id=${id} ref=${ref} class=${cx("lt-input", big && "lt-empno")} value=${digits}
      onInput=${(e) => {
        // A pasted "JFB 14027" or "ENO/5682" keeps only the digits, and an
        // ENO switches the box over. Put the cleaned text back in the box
        // too: when it matches what's already held, there's no re-render.
        const el = e.currentTarget;
        const m = /^\s*(jfb|eno)?[\s/-]*/i.exec(el.value);
        const v = el.value.slice(m[0].length);
        if (v !== el.value) el.value = v;
        const eno = m[1] ? /eno/i.test(m[1]) : civil;
        onInput(eno ? L.CIVIL_PREFIX + v : v);
      }}
      inputmode=${NUMPAD} autocomplete="off" autocapitalize="characters" spellcheck=${false} maxlength="10" ...${rest} />
  </div>`;
}

/* A days box: text with the decimal pad, not type=number, so a mouse wheel
   over it never changes the figure and there are no spinner arrows. */
function DaysInput(props) {
  return html`<input class="lt-input" type="text" inputmode="decimal" autocomplete="off" spellcheck=${false} ...${props} />`;
}
/* "10", "2,5", "" → 10, 2.5, null; anything else → NaN. */
function numOrNull(s) {
  const t = String(s ?? "").trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

/* ------------------------------------------------------------ theme */
function applyTheme(pref) {
  const t = pref === "auto" ? (media("(prefers-color-scheme: light)") ? "light" : "dark") : pref;
  document.documentElement.setAttribute("data-theme", t);
  // The browser's own bar matches the header (index.html sets it first).
  document.querySelector("meta[name=theme-color]")?.setAttribute("content", t === "dark" ? "#111114" : "#f3f3f1");
}
function useTheme() {
  const [pref, setPref] = useState(() => store.get("lt:theme") || "auto");
  useEffect(() => {
    applyTheme(pref);
    store.set("lt:theme", pref);
    if (pref !== "auto") return;
    const mq = matchMedia("(prefers-color-scheme: light)");
    const on = () => applyTheme("auto");
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, [pref]);
  return [pref, setPref];
}

/* ------------------------------------------------------------ routes */
function readRoute() {
  const h = location.hash.replace(/^#\/?/, "");
  return h === "admin" || h === "me" ? h : "";
}
function useRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const on = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return route;
}

/* ------------------------------------------------------------ chrome */
function Header({ route }) {
  const [scrolled, setScrolled] = useState(false);
  // Already signed in: say so, rather than "Staff sign in".
  const [staff, setStaff] = useState(false);
  useEffect(() => {
    let off, gone = false;
    api.getUser().then((u) => !gone && setStaff(!!u), () => {});
    api.onAuthChange((u) => setStaff(!!u)).then((f) => (gone ? f() : (off = f)));
    return () => {
      gone = true;
      off?.();
    };
  }, []);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  return html`<header class=${cx("lt-header", scrolled && "is-scrolled")}>
    <div class="lt-wrap lt-header-inner">
      <a class="lt-brand" href="#" aria-label="Portland Division Leave Tracker, check your leave">
        <${MarkIcon} size=${34} />
        <span class="lt-header-title">
          <span class="lt-header-name">Leave Tracker</span>
          <span class="lt-header-sub">Portland Division</span>
        </span>
      </a>
      ${route === "admin"
        ? html`<a class="lt-head-btn" href="#" aria-label="Close and go back to leave lookup">Close</a>`
        : html`<a class="lt-head-btn" href="#admin">${staff ? "Staff area" : "Staff sign in"}</a>`}
    </div>
  </header>`;
}

function Footer({ pref, setPref }) {
  return html`<footer class="lt-footer"><div class="lt-wrap">
    <div class="lt-footer-text">
      <p>Questions about your record? Speak to ${CONTACT}.</p>
      <p>${CREDIT}<br />Leave Tracker v${VERSION}</p>
    </div>
    <${SegToggle} small label="Theme" value=${pref} onChange=${setPref}
      options=${[{ v: "auto", l: "Auto" }, { v: "light", l: "Light" }, { v: "dark", l: "Dark" }]} />
  </div></footer>`;
}

/* What every screen opens with: its title and its one main thing. */
function Band({ class: cls, admin, children }) {
  return html`<section class=${cx("lt-band", cls)}><div class="lt-wrap">
    ${children}
    <${DemoBanner} admin=${admin} />
  </div></section>`;
}

function DemoBanner({ admin }) {
  if (!DEMO) return null;
  return html`<p class="lt-banner" role="note">
    <strong>Demo.</strong> Made-up members, saved on this device only.
    ${admin
      ? html` Sign in with the password <strong>${DEMO_PASSWORD}</strong> as <strong>${DEMO_ACCOUNTS.officer}</strong> (leave officer),${" "}
          <strong>${DEMO_ACCOUNTS.asupt}</strong> (Assistant Superintendent) or <strong>${DEMO_ACCOUNTS.supt}</strong> (Superintendent).`
      : html` Try employment number <strong>JFB12034</strong>.`}
    ${" "}Add the API address to <code>config.js</code> to go live.
  </p>`;
}

/* --------------------------------------------------------- days, drawn */
const dayCls = (e, iso) => e && cx(kindCls(e.kind), "is-on", e.waiting && "is-waiting", e.start_date < iso && "is-from", e.end_date > iso && "is-to");
const inside = (pick, iso) => pick && pick.start_date <= iso && iso <= pick.end_date;

/* The year on one sheet, a dot to a day, as on a station's wall: each spell
   joined by a soft band in its kind's colour, weekends a shade darker, today
   ringed. `pick` ({ start_date, end_date }) outlines dates being chosen;
   `focus` (an entry's id) picks one spell out from the rest. */
function Planner({ entries, year, pick, focus, onMonth }) {
  const months = useMemo(() => L.plannerMonths(entries, year), [entries, year]);
  const picked = pick ? L.plannerMonths([pick], year) : null;
  const today = L.todayISO();
  const n = new Set(months.flatMap((m) => m.spells.map((s) => s.e.id))).size;
  const bar = (s, cls, i) => html`<b key=${s.e.id || cls} class=${cls} style=${{ gridColumn: `${s.from + 1} / ${s.to + 2}`, "--i": i }} />`;
  return html`<div class=${cx("lt-planner", focus && "has-focus")} role="img" aria-label=${n ? `${year} planner: ${plural(n, "spell")} of leave, listed below` : `${year} planner, no leave on it`}>
    <div class="lt-pl-month is-axis">${[1, 5, 10, 15, 20, 25, 30].map((d) => html`<span key=${d} style=${{ gridColumn: d + 1 }}>${d}</span>`)}</div>
    ${months.map((m, i) => html`<div key=${m.name} class=${cx("lt-pl-month", onMonth && "is-open")} onClick=${onMonth && (() => onMonth(i))}>
      <span>${m.name}</span>
      ${m.spells.map((s) => bar(s, cx(kindCls(s.e.kind), s.e.waiting && "is-waiting", focus && s.e.id === focus && "is-focus"), i))}
      ${Array.from({ length: m.days }, (_, d) => {
        const iso = `${year}-${String(i + 1).padStart(2, "0")}-${String(d + 1).padStart(2, "0")}`, e = L.leaveOn(m.spells.map((s) => s.e), iso);
        return html`<i key=${d} data-c=${iso} class=${cx((m.weekday + d) % 7 % 6 === 0 && "is-end", dayCls(e, iso), focus && e?.id === focus && "is-focus", iso === today && "is-today")} style=${{ gridColumn: d + 2 }} />`;
      })}
      ${picked?.[i].spells.map((s) => bar(s, "is-pick", 0))}
    </div>`)}
  </div>`;
}

/* One month on the same terms, large enough to read the dates. With `onDay`
   each day is a button: Tab reaches one of them, the arrow keys the rest. */
function MonthGrid({ entries, year, month, pick, focus, onDay }) {
  const first = `${year}-${String(month + 1).padStart(2, "0")}-01`, today = L.todayISO();
  const { days, spells } = useMemo(() => L.plannerMonths(entries, year)[month], [entries, year, month]);
  const says = spells.map(({ e }) => `${e.waiting ? "waiting for approval, " : ""}${lower1(L.KINDS[e.kind]?.label || "Leave")} ${L.fmtRange(e.start_date, e.end_date)}`).join("; ");
  const all = L.datesIn(first, `${first.slice(0, 8)}${days}`);
  const stop = [pick?.start_date, today].find((d) => all.includes(d)) || first;
  const step = (ev) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key], cells = [...ev.currentTarget.querySelectorAll("button")];
    if (!by) return;
    ev.preventDefault(); // or the sheet scrolls as well
    cells[cells.indexOf(ev.target) + by]?.focus();
  };
  return html`<div class=${cx("lt-grid", focus && "has-focus", onDay && "is-picking")} role=${onDay ? "group" : "img"} onKeyDown=${onDay && step} aria-label=${`${L.MONTH_NAMES[month]} ${year}: ${says || "no leave"}`}>
    ${["M", "T", "W", "T", "F", "S", "S"].map((x, i) => html`<small key=${"w" + i} aria-hidden="true">${x}</small>`)}
    ${all.map((iso, i) => {
      const e = L.leaveOn(entries, iso), on = inside(pick, iso);
      const says = `${L.fmtDay(iso)}${iso === today ? ", today" : ""}${e ? `: ${lower1(L.KINDS[e.kind]?.label || "Leave")}${e.waiting ? ", waiting for approval" : ""}` : ""}`;
      const tap = onDay && { type: "button", tabIndex: iso === stop ? 0 : -1, "aria-pressed": on ? "true" : "false", "aria-label": says, onClick: () => onDay(iso) };
      return html`<${onDay ? "button" : "div"} key=${iso} ...${tap || {}} class=${cx("lt-d", dayCls(e, iso), focus && e?.id === focus && "is-focus", iso === today && "is-today", on && "is-pick")}
        style=${i ? undefined : { gridColumnStart: L.weekColumn(iso) + 1 }}><span class="lt-c" data-c=${iso}>${i + 1}</span><//>`;
    })}
  </div>`;
}

/* A record's leave as a month or the whole year. The same dot is the same
   day, so going from one to the other each day flies to its new place.
   `onDay(date)`: a month's days can be tapped to choose dates (the boxes to
   type them in are always there too). `onYear(by)`: turning past December or
   January goes on to the next year or the last, opening at month `opens`. */
function Calendar({ entries, year, pick, focus, onDay, onYear, opens }) {
  const cy = L.currentYear();
  const at = pick || (focus && entries.find((e) => e.id === focus)) || null;
  const goTo = at && L.yearOf(at.start_date) === +year ? +at.start_date.slice(5, 7) - 1 : null;
  const [mode, setMode] = useState(() => (pick || +year === cy ? "month" : "year"));
  const [month, setMonth] = useState(() => goTo ?? opens ?? (+year === cy ? +L.todayISO().slice(5, 7) - 1 : 0));
  const [from, setFrom] = useState(0); // which side the month came in from
  const box = useRef(null), was = useRef(null);
  const show = (m, slide = true) => {
    if (m === month) return;
    setFrom(slide ? Math.sign(m - month) : 0);
    setMonth(m);
  };
  // Dates being chosen, or a spell tapped in the list, bring their month up.
  useEffect(() => {
    if (goTo != null) show(goTo);
  }, [goTo, at?.id]);
  const turn = (to, m = month) => {
    const ym = `${year}-${String(m + 1).padStart(2, "0")}`;
    was.current = { ym, rects: new Map([...box.current.querySelectorAll(`[data-c^="${ym}"]`)].map((x) => [x.dataset.c, x.getBoundingClientRect()])) };
    setFrom(0);
    setMonth(m);
    setMode(to);
  };
  useLayoutEffect(() => {
    const w = was.current;
    was.current = null;
    if (!w || prefersReducedMotion() || !box.current?.animate) return;
    box.current.querySelectorAll(`[data-c^="${w.ym}"]`).forEach((x, i) => {
      const a = w.rects.get(x.dataset.c), b = x.getBoundingClientRect();
      if (!a || !b.width) return;
      x.animate([{ transformOrigin: "0 0", transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, { transformOrigin: "0 0", transform: "none" }],
        { duration: 460, delay: i * 5, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" });
    });
  }, [mode]);
  const nav = (by, label) => html`<button type="button" class="lt-icon-btn is-quiet" aria-label=${label} disabled=${(month + by < 0 || month + by > 11) && !onYear}
    onClick=${() => (month + by < 0 || month + by > 11 ? onYear(by) : show(month + by))}><${ChevronIcon} size=${16} dir=${by < 0 ? "left" : "right"} /></button>`;
  return html`<div ref=${box} class="lt-calendar">
    <div class="lt-cal-bar">
      <${SegToggle} small label="Calendar" value=${mode} onChange=${(v) => turn(v)} options=${[{ v: "month", l: "Month" }, { v: "year", l: "Year" }]} />
      ${mode === "month" && html`<div class="lt-cal-nav">${nav(-1, "Month before")}<span aria-live="polite">${L.MONTH_NAMES[month].slice(0, 3)}${+year === cy ? "" : ` ${year}`}</span>${nav(1, "Month after")}</div>`}
    </div>
    ${mode === "month"
      ? html`<div key=${month} class=${cx("lt-cal-page", from && "is-turned")} style=${{ "--from": `${from * 28}px` }}><${MonthGrid} entries=${entries} year=${year} month=${month} pick=${pick} focus=${focus} onDay=${onDay} /></div>`
      : html`<${Planner} entries=${entries} year=${year} pick=${pick} focus=${focus} onMonth=${(m) => turn("month", m)} />`}
  </div>`;
}
function PlannerKey({ kinds = KIND_LIST, waiting, today, pick }) {
  return html`<div class="lt-key" aria-hidden="true">
    ${kinds.map((k) => html`<span key=${k.key}><i class=${k.cls} />${k.short}</span>`)}
    ${waiting && html`<span><i class="is-dept is-waiting" />Waiting</span>`}
    ${pick && html`<span><i class="is-pick" />Dates chosen</span>`}
    ${today && html`<span><i class="is-today" />Today</span>`}
  </div>`;
}

/* The days around today, to run a thumb along. `cell(date)` says what's under
   a day ({ cls, says, under }); `value` is the day being looked at. */
function DayStrip({ value, onPick, cell }) {
  const today = L.todayISO();
  const days = useMemo(() => L.datesIn(L.addDays(today, -16), L.addDays(today, 26)), [today]);
  const box = useRef(null);
  const centre = (el, smooth) => el && box.current.scrollTo({ left: el.offsetLeft - (box.current.clientWidth - el.offsetWidth) / 2, behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
  useLayoutEffect(() => centre(box.current?.querySelector(".is-today")), []);
  return html`<div ref=${box} class="lt-strip" role="group" aria-label="Days">
    ${days.map((d) => {
      const c = cell(d);
      return html`<button key=${d} type="button" class=${cx("lt-day lt-d", c.cls, d === today && "is-today")} aria-pressed=${d === value ? "true" : "false"}
        aria-label=${`${L.fmtDay(d)}${d === today ? ", today" : ""}: ${c.says}`} onClick=${(ev) => { onPick(d); centre(ev.currentTarget, true); }}>
        <small>${L.weekdayName(d)}</small><span class="lt-c">${+d.slice(8)}</span>${c.under}
      </button>`;
    })}
  </div>`;
}

/* An allowance as days to count, ten to a row: used ones filled, ones
   granted but waiting striped, the rest open, any over the allowance amber. */
function DayCount({ allowed, taken, waiting = 0 }) {
  const n = Math.ceil(Math.max(allowed || 0, taken + waiting));
  if (!n) return null;
  if (n > 120) return html`<div class="lt-daybar" aria-hidden="true"><i style=${{ width: `${Math.min(100, ((taken + waiting) / (allowed || n)) * 100)}%` }} /></div>`;
  return html`<div class="lt-days" aria-hidden="true">${Array.from({ length: n }, (_, i) => {
    const used = taken - i, over = allowed != null && i >= allowed;
    return html`<i key=${i} style=${{ "--i": Math.min(i, 40) }} class=${cx(used >= 1 ? "is-used" : used > 0 ? "is-half" : i < taken + waiting && "is-waiting", over && "is-over")} />`;
  })}</div>`;
}

/* The years to choose from: side by side while they fit, then a menu, so
   older years are never out of reach. */
function YearPick({ value, years, onChange, label = "Year" }) {
  if (years.length < 2) return null;
  if (years.length <= 4) return html`<${SegToggle} small label=${label} value=${value} onChange=${onChange} options=${years.map((y) => ({ v: y, l: String(y) }))} />`;
  return html`<select class="lt-input is-small" aria-label=${label} value=${value} onChange=${(e) => onChange(+e.currentTarget.value)}>
    ${years.map((y) => html`<option key=${y} value=${y}>${y}</option>`)}
  </select>`;
}

/* A search box over a list, with a button to load it again. */
function SearchBar({ q, setQ, inputRef, onReload, placeholder = "Search by name, number, rank or station", hotkey }) {
  return html`<div class="lt-listbar">
    <label class="lt-search">
      <span class="sr-only">Search members</span>
      <${SearchIcon} />
      <input ref=${inputRef} class="lt-input" type="search" placeholder=${placeholder} value=${q}
        onInput=${(e) => setQ(e.currentTarget.value)} autocomplete="off" />
      ${hotkey && !q && html`<kbd class="lt-kbd" aria-hidden="true">/</kbd>`}
    </label>
    ${onReload && html`<button type="button" class="lt-icon-btn" aria-label="Reload" title="Reload" onClick=${onReload}><${RefreshIcon} /></button>`}
  </div>`;
}

/* ============================================================ lookup */
function LookupView({ onFound }) {
  // Only the digits are typed; JFB is shown in front of the box.
  const [emp, setEmp] = useState(() => L.empDigits(store.get("lt:emp") || ""));
  // Remembered by default on phones and tablets (someone's own), not on a
  // computer, which may be shared at the station. Either way it's a choice.
  const [remember, setRemember] = useState(() => {
    const saved = store.get("lt:remember");
    return saved == null ? media("(pointer: coarse)") : saved === "1";
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const inputRef = useRef(null);
  const boxRef = useRef(null);
  useEffect(() => {
    // Ready to type on a computer; on a phone that would throw up the keyboard.
    if (finePointer()) inputRef.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const el = boxRef.current;
    if (!shake || !el) return;
    el.classList.remove("lt-shake");
    void el.offsetWidth; // restart the animation
    el.classList.add("lt-shake");
  }, [shake]);
  const fail = (msg) => {
    setError(msg);
    setShake((s) => s + 1);
  };
  const toggleRemember = (on) => {
    setRemember(on);
    store.set("lt:remember", on ? "1" : "0");
    // Switching it off forgets the number now, not at the next lookup.
    if (!on) store.set("lt:emp", null);
  };
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const n = L.normaliseEmpNo(emp);
    if (!n) return fail("Enter your employment number.");
    if (!L.isValidEmpNo(n)) return fail(L.isCivilNo(n) ? "Type the 4 digits after ENO, e.g. 5682." : "Type the 5 digits after JFB, e.g. 14027. Civilian staff: tap JFB to switch to ENO.");
    setBusy(true);
    setError("");
    try {
      const rec = await api.lookup(n);
      if (!rec) return fail(`No record found for ${n}. Check the number, or speak to ${CONTACT}.`);
      store.set("lt:emp", remember ? n : null);
      inputRef.current?.blur();
      onFound(rec);
    } catch (err) {
      fail(err.message);
    } finally {
      setBusy(false);
    }
  };
  const year = L.currentYear();
  return html`<main>
    <${Band} class="is-hero">
      <div class="lt-hero">
        <div>
          <h1 class="lt-title is-big"><${Split} text="Check your leave" /></h1>
          <p class="lt-lede">Sick and departmental leave for this year and the years before: days allowed, taken and left.</p>
        </div>
        <div class="lt-dawned"><${Dawn} of=${L.isCivilNo(emp) || /^ENO/i.test(emp) ? 4 : 5} lit=${String(emp).replace(/\D/g, "").length} />
        <form class="lt-card" onSubmit=${submit} novalidate>
          <label class="label" for="emp">Employment number<span class="sr-only">, the digits after JFB or ENO</span></label>
          <div ref=${boxRef}>
            <${EmpNoInput} big id="emp" inputRef=${inputRef} value=${emp} placeholder="00000"
              onInput=${(v) => { setEmp(v); if (error) setError(""); }}
              enterkeyhint="search" aria-invalid=${error ? "true" : "false"}
              aria-describedby=${error ? "emp-error" : undefined} />
          </div>
          ${error && html`<div id="emp-error" class="lt-error" role="alert">${error}</div>`}
          <button type="submit" class="lt-btn is-primary is-lg is-block" disabled=${busy}>
            ${busy ? html`<${Spinner} /> Checking…` : html`Check my leave <${ArrowIcon} />`}
          </button>
          <label class="lt-remember">
            <span>Remember my number on this device</span>
            <input type="checkbox" class="lt-switch" checked=${remember} onChange=${(e) => toggleRemember(e.currentTarget.checked)} />
          </label>
        </form></div>
      </div>
    <//>
    <div class="lt-wrap">
      <${Section}>
        <${SectionHead} title=${year} right=${html`<span class="lt-head-note">Today is ${L.fmtToday()}</span>`} />
        <div class="lt-lookplan">
          <div class="lt-card"><${Planner} entries=${NO_LEAVE} year=${year} /></div>
          <p class="lt-note">Your record puts your leave on this planner, a dot to a day, and shows when the leave officer last updated it.
            Only ${CONTACT} can change a record, so if something looks wrong, speak to them.</p>
        </div>
      <//>
    </div>
  </main>`;
}
const NO_LEAVE = [];

/* ============================================================ record */
function UpdatedLine({ iso, onRefresh, busy }) {
  const stale = !!iso && L.isStale(iso);
  const ago = iso ? cap(L.fmtAgo(iso)) : "";
  return html`<div class=${cx("lt-updated", (stale || !iso) && "is-stale")}>
    <div>
      ${iso
        ? html`<div>Updated <strong>${L.fmtStamp(iso)}</strong></div>
            <div class="lt-updated-ago">${stale ? `${ago}: recent leave may not be on it yet.` : ago}</div>`
        : html`<div>Not updated yet</div>`}
    </div>
    ${onRefresh && html`<button type="button" class="lt-icon-btn" aria-label="Check for updates" title="Check for updates"
      onClick=${onRefresh} disabled=${busy}>${busy ? html`<${Spinner} />` : html`<${RefreshIcon} />`}</button>`}
  </div>`;
}

/* Leave as a rounded bar in its kind's colour, striped while it waits. */
const KindBar = ({ kind, waiting }) => html`<i class=${cx("lt-bar", kindCls(kind), waiting && "is-waiting")} aria-hidden="true" />`;

/* One kind of leave: what's left, large, over a sun standing as high as the
   share left. With `onOpen`, a tap opens it as days to count. */
function Balance({ b, title = L.KINDS[b.kind].short, waiting = 0, wide, onOpen, children }) {
  const has = b.allowed != null;
  const big = has ? Math.abs(b.left) : b.taken;
  const unit = `${daysWord(big)} ${has ? (b.over ? "over" : "left") : "taken"}`;
  const Tag = onOpen ? "button" : "div";
  return html`<${Tag} type=${onOpen ? "button" : undefined} class=${cx("lt-balance", kindCls(b.kind), b.over && "is-over", wide && "is-wide")} onClick=${onOpen}
    aria-label=${onOpen ? `${L.KINDS[b.kind].label}: ${L.fmtNum(big)} ${unit}${has ? ` of ${L.fmtNum(b.allowed)}` : ", no allowance set"}. Show the days` : undefined}>
    <span class="lt-balance-name">${title}${onOpen && html`<${ChevronIcon} size=${14} />`}</span>
    <span class="lt-balance-big"><${Digits} value=${L.fmtNum(big)} /></span>
    <span class="lt-balance-unit">${unit} ${has ? html`<em>${b.over ? "the" : "of"} ${L.fmtNum(b.allowed)}</em>` : null}</span>
    ${(children || !has) && html`<span class="lt-balance-foot">${children || "No allowance set"}</span>`}
    <${Sky} allowed=${b.allowed} taken=${b.taken} left=${b.left} waiting=${waiting} />
  <//>`;
}

/* `name`: whose, for the sheet a tile opens. `pending`: grants waiting. */
function Balances({ sum, name, pending = NO_LEAVE }) {
  return html`<div class="lt-balances">${sum.kinds.map((b) => {
    const waits = pending.filter((e) => e.kind === b.kind), waiting = L.roundHalf(waits.reduce((n, e) => n + Number(e.days), 0));
    return html`<${Balance} key=${b.kind} b=${b} waiting=${waiting}
      onOpen=${() => openSheet({ kind: "leave", b, name, year: sum.year, waiting, entries: [...waits, ...sum.entries.filter((e) => e.kind === b.kind)] })} />`;
  })}</div>`;
}

/* ----- small sheets, opened from anywhere and kept outside the screens (as
   modals must be) by SheetHost: one kind of leave as days to count, who's
   away on a day, and what else a screen can do. */
const openSheet = (what) => window.dispatchEvent(new CustomEvent("lt-sheet", { detail: what }));
function SheetHost() {
  const [open, setOpen] = useState(null);
  const then = useRef(null); // chosen from a menu, run once the menu has gone
  useEffect(() => {
    const on = (e) => {
      then.current = null;
      setOpen({ id: Date.now(), ...e.detail });
    };
    window.addEventListener("lt-sheet", on);
    return () => window.removeEventListener("lt-sheet", on);
  }, []);
  if (!open) return null;
  const { b } = open;
  const heading = { leave: b && L.KINDS[b.kind].label, away: open.day && L.fmtDay(open.day), menu: "Also here" }[open.kind];
  return html`<${Modal} key=${open.id} sheet label=${heading} maxWidth=${480} zIndex=${80} onClose=${() => { setOpen(null); then.current?.(); }}>
    ${(close) => html`
      <${ModalHead} onClose=${close}>
        <div class="lt-modal-title is-big"><${Split} text=${heading} /></div>
        ${open.kind !== "menu" && html`<div class="lt-meta">${open.kind === "leave" ? [open.name, open.year].filter(Boolean).join(", ") : `${plural(open.rows.length, "member")} away`}</div>`}
      <//>
      ${open.kind === "leave" && html`<div class=${kindCls(b.kind)}>
        <p class=${cx("lt-say", b.over && "is-over")}><b class="lt-big">${L.fmtNum(b.allowed == null ? b.taken : Math.abs(b.left))}</b>
          <span><b>${daysWord(b.allowed == null ? b.taken : b.left)} ${b.allowed == null ? "taken" : b.over ? "over" : "left"}</b>
            <small>${b.allowed == null ? "No allowance set" : `${L.fmtNum(b.taken)} of ${L.fmtNum(b.allowed)} taken`}${open.waiting ? `, ${L.fmtNum(open.waiting)} waiting for approval` : ""}</small></span></p>
        <${DayCount} allowed=${b.allowed} taken=${b.taken} waiting=${open.waiting} />
        ${open.entries.length
          ? html`<div class="lt-list">${open.entries.map((e) => html`<div key=${e.id}><${EntryRow} e=${e} /></div>`)}</div>`
          : html`<div class="lt-empty">None taken in ${open.year}.</div>`}
      </div>`}
      ${open.kind === "away" && html`<div class="lt-list">${open.rows.map(({ m, e }) => html`<div key=${m.emp_no} class="lt-entry">
        <${KindBar} kind=${e.kind} />
        <span class="lt-entry-main"><span class="lt-entry-title">${m.full_name}</span>
          <span class="lt-entry-sub">${[L.KINDS[e.kind]?.label, L.rankLabel(m.rank), m.station].filter(Boolean).join(" · ")}</span></span>
        <span class="lt-entry-back">back <b>${L.fmtDay(L.addDays(e.end_date, 1))}</b></span>
      </div>`)}</div>`}
      ${open.kind === "menu" && html`<div class="lt-list">${open.items.map((x) => html`<button key=${x.label} type="button" class="lt-option" disabled=${x.off}
        onClick=${() => { then.current = x.onClick; close(); }}>${x.label}<${ChevronIcon} size=${15} /></button>`)}</div>`}
    `}
  <//>`;
}

/* One spell of leave: when, what kind, how many days. */
function EntryRow({ e, withYear, onClick, pressed }) {
  const Tag = onClick ? "button" : "div";
  return html`<${Tag} type=${onClick ? "button" : undefined} class="lt-entry" onClick=${onClick}
    aria-pressed=${pressed == null ? undefined : pressed ? "true" : "false"}>
    <${KindBar} kind=${e.kind} waiting=${e.waiting} />
    <span class="lt-entry-main">
      <span class="lt-entry-title">${L.fmtRange(e.start_date, e.end_date, withYear)}</span>
      <span class="lt-entry-sub">
        ${e.waiting ? `Waiting for approval${e.granted_name ? `, granted by ${e.granted_name}` : ""}` : L.KINDS[e.kind]?.label || "Leave"}
        ${e.kind === "sick" && e.certified && html`<span class="lt-tag"><${CheckIcon} size=${11} /> Medical cert.</span>`}
      </span>
      ${e.note && html`<span class="lt-entry-note">${e.note}</span>`}
    </span>
    <span class="lt-entry-days">${L.fmtNum(e.days)}<small>${daysWord(e.days)}</small></span>
  <//>`;
}

/* The years a record's year switch offers, newest first, always including
   the one being shown. */
const yearChoices = (list, shown) => [...new Set([...list, shown])].sort((a, b) => b - a);

/* What a day holds: leave under way with its days in a row, or the next
   leave coming. */
function DayCard({ entries, day }) {
  const today = L.todayISO(), n = L.dayNote(entries, day, today), here = n.e && !n.e.waiting && n.e.start_date <= today && today <= n.e.end_date;
  return html`<${Swap} k=${n.title + n.sub} class="lt-daycard">
    <div class=${cx("lt-nowcard", n.e && kindCls(n.e.kind))}>
      <strong>${n.title}</strong>
      <p>${n.sub}</p>
      ${n.e && html`<div class="lt-run" aria-hidden="true">${L.datesIn(n.e.start_date, n.e.end_date, 62).map((d) => html`<i key=${d}
        class=${cx(n.e.waiting ? "is-waiting" : d < today && "is-past", here && d === today && "is-here")} />`)}</div>`}
    </div>
  <//>`;
}

function RecordView({ record, onBack, onUpdate }) {
  const [year, setYear] = useState(() => L.currentYear());
  const years = useMemo(() => yearChoices(L.yearsFor(record), year), [record, year]);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const sum = useMemo(() => L.summarise(record, year), [record, year]);
  const kindsThisYear = KIND_LIST.filter((k) => sum.entries.some((e) => e.kind === k.key));
  // A filter on a kind that's no longer there (after a refresh) shows all.
  const showing = kindsThisYear.some((k) => k.key === filter) ? filter : "all";
  const shown = showing === "all" ? sum.entries : sum.entries.filter((e) => e.kind === showing);
  // A spell tapped in the list is picked out on the planner.
  const [focus, setFocus] = useState(null);
  const planner = useRef(null);
  const find = (id) => {
    setFocus((cur) => (cur === id ? null : id));
    if (focus !== id) planner.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
  };
  useEffect(() => {
    setFilter("all");
    setFocus(null);
  }, [year]);
  const carried = useMemo(() => L.carriedInto(record.entries, year), [record, year]);
  const [day, setDay] = useState(L.todayISO);
  const cell = (d) => {
    const e = L.leaveOn(record.entries, d);
    return { cls: dayCls(e, d), says: e ? lower1(L.KINDS[e.kind]?.label || "Leave") : "no leave" };
  };
  const refresh = async () => {
    setBusy(true);
    try {
      const rec = await api.lookup(record.emp_no);
      if (!rec) {
        showToast("This record is no longer available.", { bad: true });
        return onBack();
      }
      const changed = rec.updated_at !== record.updated_at;
      onUpdate(rec);
      showToast(changed ? "Record updated" : "Already up to date");
    } catch (e) {
      showToast(e.message, { bad: true });
    } finally {
      setBusy(false);
    }
  };
  const joined = L.joinYear(record.emp_no);
  const meta = [record.emp_no, L.rankLabel(record.rank), record.station, joined && `Joined ${joined}`].filter(Boolean).join(" · ");
  return html`<main>
    <${Band}>
      <div class="lt-bandhead">
        <div>
          <h1 class="lt-title lt-name"><${Split} text=${record.full_name} /></h1>
          <p class="lt-meta">${meta}</p>
        </div>
        <${UpdatedLine} iso=${record.updated_at} onRefresh=${refresh} busy=${busy} />
      </div>
      <${DayStrip} value=${day} onPick=${setDay} cell=${cell} />
      <${DayCard} entries=${record.entries} day=${day} />
    <//>
    <div class="lt-wrap lt-record">
      <${Section} class="lt-area-balance">
        <${SectionHead} title=${`Balance for ${year}`}
          right=${years.length > 1 && html`<${YearPick} value=${year} years=${years} onChange=${setYear} />`} />
        <${Balances} sum=${sum} name=${record.full_name} />
      <//>
      <${Section} class="lt-area-leave">
        <${SectionHead} title=${`Leave taken in ${year}`} right=${html`<${PlannerKey} today=${year === L.currentYear()} />`} />
        <div class="lt-card" ref=${planner}><${Calendar} key=${year} entries=${record.entries} year=${year} focus=${focus} />
          ${carried.map((e) => html`<p key=${e.id} class="lt-hint">${L.fmtRange(e.start_date, e.end_date, true)} counts in ${L.yearOf(e.start_date)}, the year it started.</p>`)}</div>
        ${kindsThisYear.length > 1 && html`<div class="lt-filter">
          <${SegToggle} small label="Show" value=${showing} onChange=${setFilter}
            options=${[{ v: "all", l: `All ${sum.entries.length}` }, ...kindsThisYear.map((k) => ({ v: k.key, l: k.short }))]} />
        </div>`}
        ${shown.length
          ? html`<div class="lt-list">${shown.map((e) => html`<${EntryRow} key=${e.id} e=${e} pressed=${focus === e.id} onClick=${() => find(e.id)} />`)}</div>`
          : html`<div class="lt-empty">No leave recorded in ${year}.</div>`}
        <p class="lt-note">${shown.length ? "Tap a spell of leave to find it on the calendar, or a month in the year to open it. " : ""}Leave counts toward the year it starts in. Something not right? Speak to ${CONTACT}.</p>
      <//>
      <div class="lt-area-back">
        <button type="button" class="lt-btn is-block" onClick=${onBack}>Check another number</button>
      </div>
    </div>
  </main>`;
}

/* ============================================================= admin */
// The member list's columns on a wide screen; the first sort is the usual.
const SORTS = [
  { key: "roll", label: "No.", aria: "the nominal roll", dir: 1 },
  { key: "name", label: "Member", dir: 1 },
  { key: "rank", label: "Rank", dir: 1 },
  { key: "station", label: "Station", dir: 1 },
  ...KIND_LIST.map((k) => ({ key: k.key, label: k.tab, aria: `${k.tab} left`, dir: 1, num: true })),
  { key: "updated", label: "Updated", dir: -1 },
];

function AdminView() {
  const [user, setUser] = useState(undefined); // undefined while checking
  const [me, setMe] = useState(null); // { email, role, name } from the API; false if it couldn't say
  const [members, setMembers] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [year, setYear] = useState(() => L.currentYear());
  const [q, setQ] = useState("");
  const [sort, setSort] = useState({ key: "roll", dir: 1 });
  const [sheet, setSheet] = useState(null); // { emp, tab }
  const [jump, setJump] = useState(null); // { year }: show this year in the sheet
  const [entry, setEntry] = useState(null); // { emp, entry, year }
  const [adding, setAdding] = useState(false);
  const [table, setTable] = useState(null); // each rank's allowance
  const [tableErr, setTableErr] = useState("");
  const [rankDlg, setRankDlg] = useState(false);
  const [importing, setImporting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [leaving, setLeaving] = useState([]);
  const [grants, setGrants] = useState(null); // departmental leave waiting for approval
  const [approving, setApproving] = useState(false);
  const [day, setDay] = useState(L.todayISO); // the day in the strip
  const searchRef = useRef(null);
  const asked = useRef(0);

  const askWho = async () => {
    const n = ++asked.current;
    setMe(null);
    setLoadErr("");
    try {
      const who = await api.whoAmI();
      if (n === asked.current) setMe(who);
    } catch (e) {
      if (n !== asked.current) return;
      setMe(false);
      setLoadErr(e.message);
    }
  };
  useEffect(() => {
    let off, gone = false;
    api.getUser().then((u) => !gone && setUser(u), () => !gone && setUser(null));
    api.onAuthChange((u) => setUser(u)).then((f) => (gone ? f() : (off = f)));
    return () => {
      gone = true;
      off?.();
    };
  }, []);
  useEffect(() => {
    setMe(null);
    setMembers(null);
    setGrants(null);
    setLoadErr("");
    // Signed out (or the sign-in ran out): nothing open is left waiting to
    // reappear after the next sign-in.
    setSheet(null);
    setJump(null);
    setEntry(null);
    setAdding(false);
    setRankDlg(false);
    setImporting(false);
    setDownloading(false);
    setLogOpen(false);
    setApproving(false);
    asked.current++;
    if (user) askWho();
  }, [user?.email]);
  const loadGrants = () => api.listGrants().then(setGrants, () => setGrants(null));
  const reload = async () => {
    setLoadErr("");
    setTableErr("");
    loadGrants();
    api.getRankAllowances().then(setTable, (e) => {
      setTable(null);
      setTableErr(e.message);
    });
    try {
      setMembers(await api.listMembers());
    } catch (e) {
      setLoadErr(e.message);
    }
  };
  useEffect(() => {
    if (me?.role === "officer") reload();
  }, [me]);
  // "/" jumps to the search box, as on most sites (not while typing or in a dialog).
  useEffect(() => {
    const on = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.querySelector("[aria-modal=true]")) return;
      if (!searchRef.current) return;
      e.preventDefault();
      searchRef.current.focus();
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);
  // After a change, fetch just that member again (their "updated" date moves too).
  const refreshOne = async (emp, newEmp = emp) => {
    try {
      const m = await api.getMember(newEmp);
      setMembers((list) => {
        const rest = (list || []).filter((x) => x.emp_no !== emp && x.emp_no !== newEmp);
        return (m ? [...rest, m] : rest).sort(byName);
      });
      // A new number: the open sheet follows it in the same render as the
      // list, so it never finds nobody and closes (losing its tab and a
      // promotion's next step).
      if (m && newEmp !== emp) setSheet((s) => (s?.emp === emp ? { ...s, emp: newEmp } : s));
    } catch (e) {
      showToast(e.message, { bad: true });
    }
  };
  const openMember = (emp, tab = "leave") => {
    setJump(null);
    setSheet({ emp, tab });
  };

  if (user === undefined || (user && me === null && !loadErr))
    return html`<main><${Band} class="is-waiting"><div class="lt-title"><${Split} text="Leave records" /></div><//>
      <div class="lt-wrap"><${SkeletonRows} label="Checking your sign-in" /></div></main>`;
  if (!user) return html`<${SignIn} />`;
  if (!me) return html`<${NotAdmin} user=${user} error=${loadErr} onRetry=${askWho} />`;
  if (me.role === "asupt") return html`<${MeContext.Provider} value=${me}><${GrantArea} key=${me.email} me=${me} /><//>`;
  if (me.role === "supt") return html`<${MeContext.Provider} value=${me}><${OverviewArea} key=${me.email} me=${me} /><//>`;
  if (me.role !== "officer") return html`<${NotAdmin} user=${user} />`;

  const active = (members || []).filter((m) => m.active);
  const totals = Object.fromEntries(L.KIND_KEYS.map((k) => [k, 0]));
  for (const m of active) {
    const s = L.summarise(m, year);
    for (const k of L.KIND_KEYS) totals[k] += s[k].taken;
  }
  const list = L.sortMembers((members || []).filter((m) => L.matches(m, q)), sort.key, sort.dir, year);
  const sheetMember = sheet && (members || []).find((m) => m.emp_no === sheet.emp);
  const cy = L.currentYear();
  const years = yearChoices([cy + 1, cy, cy - 1, ...(members || []).flatMap((m) => L.yearsFor(m))], year);
  const sortBy = (s) => setSort((cur) => (cur.key === s.key ? { key: s.key, dir: -cur.dir } : { key: s.key, dir: s.dir }));

  const tools = [
    { label: "Rank allowances", onClick: () => setRankDlg(true), off: !table },
    { label: "Import members", onClick: () => setImporting(true), off: members == null },
    { label: "Download", onClick: () => setDownloading(true), off: !members?.length },
  ];
  const months = members && L.monthTotals(active, year);

  return html`<${MeContext.Provider} value=${me}>
    <main>
      <${Band} admin>
        <${StaffHead} me=${me} title="Leave records" more=${tools} />
        ${members ? html`<${AwayStrip} members=${active} day=${day} onDay=${setDay} />` : html`<div class="lt-strip-wait" />`}
      <//>
      <div class="lt-wrap">
        ${grants?.length > 0 && html`<${ApprovalsPanel} grants=${grants} members=${members} onOpen=${() => setApproving(true)}
          onDecided=${(emp) => { refreshOne(emp); loadGrants(); }} />`}
        <${Figures} right=${html`<${YearPick} value=${year} years=${years} onChange=${setYear} />`} items=${[
          { n: members ? active.length : null, label: active.length === 1 ? "active member" : "active members" },
          ...KIND_LIST.map((k) => ({ n: members ? totals[k.key] : null, label: k.short, sub: "days taken", cls: k.cls, bars: months?.map((m) => m[k.key]) })),
        ]} />
      </div>
      <div class="lt-wrap lt-admin">
        <div class="lt-admin-side">
          <button type="button" class="lt-btn is-primary is-block in-dock" onClick=${() => setAdding(true)}><${PlusIcon} size=${18} /> Add member</button>
          <div class="lt-tools in-dock">
            ${tools.slice(0, 2).map((x) => html`<button key=${x.label} type="button" onClick=${x.onClick} disabled=${x.off}>${x.label}</button>`)}
            <button type="button" onClick=${() => setApproving(true)}>Approvals</button>
            <button type="button" onClick=${() => setLogOpen(true)}>Change log</button>
            ${tools.slice(2).map((x) => html`<button key=${x.label} type="button" onClick=${x.onClick} disabled=${x.off}>${x.label}</button>`)}
          </div>
          ${tableErr && html`<div class="lt-error">Rank allowances couldn't load (${tableErr}). Reload to try again.</div>`}
        </div>
        <section class="lt-admin-main" aria-label="Members">
          <${SearchBar} q=${q} setQ=${setQ} inputRef=${searchRef} hotkey onReload=${() => { setMembers(null); reload(); }} />
          ${loadErr && html`<div class="lt-error" role="alert">${loadErr}</div>`}
          ${list.length > 0 && html`<div class="lt-thead">
            ${SORTS.map((c) => html`<button key=${c.key} type="button" class=${cx("lt-th", `is-${c.key}`, c.num && "is-num", sort.key === c.key && "is-on")}
              onClick=${() => sortBy(c)} aria-label=${`Sort by ${c.aria || c.label.toLowerCase()}`}
              aria-pressed=${sort.key === c.key ? "true" : "false"}>
              <span>${c.label}</span><${ChevronIcon} size=${11} dir=${sort.key === c.key && sort.dir < 0 ? "down" : "up"} />
            </button>`)}
          </div>`}
          ${members == null && !loadErr
            ? html`<${SkeletonRows} label="Loading members" />`
            : list.length
              ? html`<${GlideList} order=${list.map((m) => m.emp_no)}>
                  ${list.map((m, i) => html`<${MemberRow} key=${m.emp_no} i=${i} m=${m} year=${year} onOpen=${() => openMember(m.emp_no)} />`)}
                <//>`
              : members && html`<div class="lt-empty">
                  ${q ? `No members match “${q}”.` : "No members yet. Add the first one with Add member."}
                </div>`}
          ${members?.length > 0 && html`<p class="lt-note">
            ${q ? `${list.length} of ${plural(members.length, "member")}` : plural(members.length, "member")}. Figures are days left in ${year}.
            Members see their record with their employment number, and every change moves the date they see.
          </p>`}
        </section>
      </div>
    </main>
    <${Dock} label="Main actions" items=${[
      { id: "find", label: "Find a member", short: "Find", icon: html`<${SearchIcon} size=${21} />`, onClick: () => {
        // Focus first: an iPhone only opens its keyboard straight from the tap.
        searchRef.current?.focus({ preventScroll: true });
        searchRef.current?.scrollIntoView({ block: "start" });
      } },
      { id: "approve", label: "Approvals", icon: html`<${InboxIcon} size=${21} />`, badge: grants?.length, onClick: () => setApproving(true) },
      { id: "log", label: "Change log", short: "Log", icon: html`<${ClockIcon} size=${21} />`, onClick: () => setLogOpen(true) },
      { id: "add", label: "Add member", short: "Add", main: true, icon: html`<${PlusIcon} size=${22} />`, onClick: () => setAdding(true) },
    ]} />
    ${sheetMember && html`<${MemberSheet} key=${"sheet"} member=${sheetMember} initialYear=${year} initialTab=${sheet.tab}
        jump=${jump} leaving=${leaving} table=${table || {}}
        onClose=${() => { setSheet(null); setJump(null); }}
        onAddLeave=${(y) => setEntry({ emp: sheetMember.emp_no, entry: null, year: y })}
        onEditLeave=${(e) => setEntry({ emp: sheetMember.emp_no, entry: e, year: L.yearOf(e.start_date) })}
        onChanged=${(newEmp) => refreshOne(sheet.emp, newEmp || sheet.emp)}
        onDeleted=${(emp) => {
          setMembers((l) => (l || []).filter((m) => m.emp_no !== emp));
          loadGrants(); // any waiting for them went too
        }} />`}
    ${entry && html`<${EntryDialog} ...${entry}
        name=${(members || []).find((m) => m.emp_no === entry.emp)?.full_name}
        others=${(members || []).find((m) => m.emp_no === entry.emp)?.entries || []}
        onClose=${() => setEntry(null)}
        onSaved=${(row) => {
          refreshOne(entry.emp);
          // Leave saved into another year: show that year, so it doesn't seem to vanish.
          const y = L.yearOf(row.start_date);
          if (y !== entry.year) setJump({ year: y });
        }}
        onDeleted=${(id) => {
          setLeaving((l) => [...l, id]);
          setTimeout(() => {
            // Gone from the list now, so it can't come back if the refresh fails.
            setMembers((list) => (list || []).map((m) => (m.emp_no === entry.emp ? { ...m, entries: m.entries.filter((x) => x.id !== id) } : m)));
            setLeaving((l) => l.filter((x) => x !== id));
            refreshOne(entry.emp);
          }, 260);
        }} />`}
    ${adding && html`<${Modal} label="Add member" maxWidth=${440} onClose=${() => setAdding(false)}>
        ${(close) => html`
          <${ModalHead} title="Add member" sub="They'll be able to check their leave right away." onClose=${close} />
          <${MemberForm} onCancel=${close} onSaved=${async (emp) => {
            close();
            await refreshOne(emp);
            openMember(emp, "allowance");
          }} />`}
      <//>`}
    ${rankDlg && html`<${RankAllowances} members=${members || []} table=${table || {}} onClose=${() => setRankDlg(false)}
        onSaved=${(t, changedMembers) => { setTable(t); if (changedMembers) reload(); }} />`}
    ${importing && html`<${ImportDialog} members=${members || []} table=${table} onClose=${() => setImporting(false)} onDone=${reload} />`}
    ${downloading && html`<${DownloadDialog} members=${members || []} table=${table} onClose=${() => setDownloading(false)} />`}
    ${logOpen && html`<${LogDialog} onClose=${() => setLogOpen(false)} />`}
    ${approving && html`<${ApprovalsDialog} members=${members || []} onClose=${() => { setApproving(false); loadGrants(); }}
        onDecided=${(emp) => { refreshOne(emp); loadGrants(); }} />`}
  <//>`;
}

function LogDialog({ onClose }) {
  return html`<${Modal} label="Change log" maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Change log" sub="Every change to the records: what changed, whose, who made it and when." onClose=${close} />
      <${ChangeList} />`}
  <//>`;
}

/* Days left as a table's figure: amber with a minus when over. */
function LeftCell({ b }) {
  const k = L.KINDS[b.kind];
  const says = b.left == null ? `${k.short}: no allowance set` : b.over ? `${k.short}: ${L.fmtDays(-b.left)} over` : `${k.short}: ${L.fmtDays(b.left)} left`;
  return html`<span class=${cx("lt-cell is-num", k.cls, b.over && "is-over", b.left == null && "is-none")} title=${says}>
    <span aria-hidden="true">${fig(b.left)}</span><span class="sr-only">${says}</span></span>`;
}

/* A list whose rows glide when it's sorted another way. */
function GlideList({ order, children }) {
  const ref = useGlide(order.join());
  return html`<div ref=${ref} class="lt-list is-rows">${children}</div>`;
}

/* The leave officer's days: a dot under each for who's away (four at most),
   and the day being looked at in a line that opens the list. */
function AwayStrip({ members, day, onDay }) {
  const today = L.todayISO(), rows = L.awayOn(members, day);
  const names = rows.map(({ m }) => m.full_name.replace(/^(\S)\S*(?=\s)/, "$1.")).join(", ");
  return html`<${DayStrip} value=${day} onPick=${onDay} cell=${(d) => {
      const a = L.awayOn(members, d);
      return { cls: "is-away", says: `${a.length || "nobody"} away`, under: html`<span class="lt-who">${a.slice(0, 4).map(({ m, e }) => html`<i key=${m.emp_no} class=${kindCls(e.kind)} />`)}</span>` };
    }} />
    <${Swap} k=${day + names} class="lt-daycard"><button type="button" class="lt-awayline" disabled=${!rows.length} onClick=${() => openSheet({ kind: "away", day, rows })}>
      <span><b>${rows.length || "Nobody"} away ${day === today ? "today" : `on ${L.fmtDay(day)}`}</b><small>${names || "Everyone is off leave"}</small></span>
      ${rows.length > 0 && html`<${ChevronIcon} size=${16} />`}
    </button><//>`;
}

function MemberRow({ m, i = 0, year, onOpen }) {
  const s = L.summarise(m, year);
  const rank = L.rankLabel(m.rank);
  const stale = !!m.updated_at && L.isStale(m.updated_at);
  return html`<button type="button" data-k=${m.emp_no} style=${{ "--i": Math.min(i, 12) }}
    class=${cx("lt-member", !m.active && "is-inactive")} onClick=${onOpen}>
    <span class=${"lt-roll"} title=${m.roll_order ? "Place on the nominal roll" : ""}>${m.roll_order || "–"}</span>
    <span class="lt-member-main">
      <span class="lt-member-name">${m.full_name}</span>
      <span class="lt-member-sub">${m.emp_no}<span class="is-phone">${[rank, m.station].filter(Boolean).map((x) => ` · ${x}`).join("")}</span>${m.active ? "" : " · Inactive"}</span>
    </span>
    <span class="lt-cell is-rank">${rank || "–"}</span>
    <span class="lt-cell is-station">${m.station || "–"}</span>
    ${s.kinds.map((b) => html`<${LeftCell} key=${b.kind} b=${b} />`)}
    <span class=${cx("lt-cell is-updated", stale && "is-stale")} title=${m.updated_at ? `Updated ${L.fmtStamp(m.updated_at)}` : ""}>
      ${m.updated_at ? cap(L.fmtAgo(m.updated_at)) : "–"}
    </span>
  </button>`;
}

function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // The password is hidden until the officer asks to see it.
  const [show, setShow] = useState(false);
  const emailRef = useRef(null);
  const passRef = useRef(null);
  const wasTyping = useRef(false);
  useEffect(() => {
    if (finePointer()) emailRef.current?.focus({ preventScroll: true });
  }, []);
  const toggleShow = () => {
    setShow((s) => !s);
    // Tapped while typing: stay in the box, so the keyboard stays up, with
    // the caret at the end (changing the box's type can move it).
    const el = passRef.current;
    if (!wasTyping.current || !el) return;
    wasTyping.current = false;
    el.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      const n = el.value.length;
      try {
        el.setSelectionRange(n, n);
      } catch {}
    });
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return setError("Enter your email and password.");
    setBusy(true);
    setError("");
    try {
      await api.signIn(email, password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return html`<main>
    <${Band} class="is-hero is-tall" admin>
      <div class="lt-hero">
        <div>
          <h1 class="lt-title is-big"><${Split} text="Staff sign in" strong="sign in" /></h1>
          <p class="lt-lede">For the leave officer, the Assistant Superintendents and the Superintendent. Checking your own leave? You don't need to sign in: <a href="#">use your employment number</a>.</p>
        </div>
        <div class="lt-dawned"><${Dawn} of=${9} lit=${email.trim() && password ? 9 : email.trim() || password ? 5 : 0} />
        <form class="lt-card" onSubmit=${submit} novalidate>
        <${Field} label="Email">
          <input ref=${emailRef} class="lt-input" type="email" autocomplete="username" value=${email} onInput=${(e) => setEmail(e.currentTarget.value)} />
        <//>
        <div class="lt-field">
          <label class="label" for="lt-password">Password</label>
          <div class="lt-pass">
            <input ref=${passRef} id="lt-password" class="lt-input" type=${show ? "text" : "password"} autocomplete="current-password"
              autocapitalize="off" autocorrect="off" spellcheck=${false} value=${password} onInput=${(e) => setPassword(e.currentTarget.value)} />
            <button type="button" class="lt-pass-btn" aria-label="Show password" aria-pressed=${show ? "true" : "false"} aria-controls="lt-password"
              title=${show ? "Hide password" : "Show password"}
              onPointerDown=${(e) => {
                // Keep the focus (and the phone's keyboard) in the password box.
                wasTyping.current = document.activeElement === passRef.current;
                e.preventDefault();
              }}
              onClick=${toggleShow}>${show ? html`<${EyeOffIcon} />` : html`<${EyeIcon} />`}</button>
          </div>
        </div>
        ${error && html`<div class="lt-error" role="alert">${error}</div>`}
        <button type="submit" class="lt-btn is-primary is-lg is-block" disabled=${busy}>${busy ? html`<${Spinner} /> Signing in…` : html`Sign in <${ArrowIcon} />`}</button>
        </form></div>
      </div>
    <//>
  </main>`;
}

/* Signed in, but no way further: either the account has no part here, or
   (`error`) the app couldn't ask, say with no signal, and can try again. */
function NotAdmin({ user, error, onRetry }) {
  return html`<main>
    <${Band} class="is-tall" admin>
      <h1 class="lt-title">${error ? "Couldn't open the records" : "This account can't be used here"}</h1>
      <p class="lt-meta">Signed in as ${user.email}</p>
      <p class="lt-lede">
        ${error || "This account has no part in the Leave Tracker. If you should have access, ask whoever set up the app to give it one."}
      </p>
      <div class="lt-btnrow is-start">
        ${error && html`<button type="button" class="lt-btn is-primary" onClick=${onRetry}>Try again</button>`}
        <button type="button" class="lt-btn" onClick=${() => api.signOut()}>Sign out</button>
      </div>
    <//>
  </main>`;
}

/* ------------------------------------------------- one member's sheet */
function MemberSheet({ member, table, initialYear, initialTab, jump, leaving, onClose, onAddLeave, onEditLeave, onChanged, onDeleted }) {
  const [tab, setTab] = useState(initialTab || "leave");
  // Deleted: the sheet slides away first, then the member leaves the list.
  // (Taking them off the list at once would pull the sheet out mid-animation.)
  const deleted = useRef(null);
  const [year, setYear] = useState(initialYear);
  // Set when the officer saves a new rank (a promotion): the Allowance tab
  // then offers the new rank's allowance.
  const [promoted, setPromoted] = useState(false);
  const rm = useRemarks(member.emp_no);
  useEffect(() => {
    if (!jump) return;
    setYear(jump.year);
    setTab("leave");
  }, [jump]);
  const years = useMemo(() => yearChoices([...L.yearsFor(member), L.currentYear() + 1], year), [member, year]);
  const sum = L.summarise(member, year);
  const rankAllowance = table[L.findRank(member.rank)?.id] || null;
  const joined = L.joinYear(member.emp_no);
  const meta = [member.emp_no, L.rankLabel(member.rank), member.station, joined && `Joined ${joined}`, !member.active && "Inactive"].filter(Boolean).join(" · ");
  const closed = () => {
    onClose();
    if (deleted.current) onDeleted(deleted.current);
  };
  return html`<${Modal} sheet label=${member.full_name} maxWidth=${560} onClose=${closed}>
    ${(close) => html`
      <${ModalHead} onClose=${close}>
        <div class="lt-modal-title is-big"><${Split} text=${member.full_name} /></div>
        <div class="lt-meta">${meta}</div>
      <//>
      <${UpdatedLine} iso=${member.updated_at} />
      <div class="lt-tabs">
        <${SegToggle} full label="Section" value=${tab} onChange=${setTab}
          options=${[{ v: "leave", l: "Leave" }, { v: "allowance", l: "Allowance" }, { v: "details", l: "Details" }, { v: "history", l: "History" }]} />
      </div>
      ${(tab === "leave" || tab === "allowance") && html`<div class="lt-inline">
        <h2 class="lt-head-title">${tab === "leave" ? "Leave in" : "Allowance for"} ${year}</h2>
        <${YearPick} value=${year} years=${years} onChange=${setYear} />
      </div>`}
      ${tab === "leave" && html`<div key=${"l" + year} class="lt-swap">
        <${Balances} sum=${sum} name=${member.full_name} />
        <div class="lt-card"><${Calendar} entries=${member.entries} year=${year} /></div>
        <button type="button" class="lt-btn is-primary is-block" onClick=${() => onAddLeave(year)}>Add leave</button>
        ${sum.entries.length
          ? html`<div class="lt-list">${sum.entries.map((e) => html`<${FoldRow} key=${e.id} leaving=${leaving.includes(e.id)}>
              <${EntryRow} e=${e} onClick=${() => onEditLeave(e)} />
              <${EntryRemarks} rm=${rm} emp=${member.emp_no} e=${e} /><//>`)}</div>`
          : html`<div class="lt-empty">No leave recorded in ${year}.</div>`}
        <${MemberRemarks} rm=${rm} member=${member} />
      </div>`}
      ${tab === "allowance" && html`<div key=${"a" + year} class="lt-swap">
        <${AllowanceForm} member=${member} rankAllowance=${rankAllowance} year=${year} promoted=${promoted}
          onSaved=${() => { setPromoted(false); onChanged(); }} />
      </div>`}
      ${tab === "history" && html`<div class="lt-swap">
        <${ChangeList} key=${member.updated_at} member=${member.emp_no} />
      </div>`}
      ${tab === "details" && html`<div class="lt-swap">
        <${MemberForm} member=${member} onDeleted=${() => { deleted.current = member.emp_no; close(); }}
          onSaved=${async (emp, newRank) => {
            await onChanged(emp);
            if (!newRank) return;
            setYear(L.currentYear());
            setPromoted(true);
            setTab("allowance");
          }} />
      </div>`}
    `}
  <//>`;
}

/* Typed allowance boxes ({ sick: "10", … }) → days per kind, null where a
   box is empty, or an error message. */
function readAllowances(typed) {
  const vals = {};
  for (const k of KIND_LIST) {
    const v = numOrNull(typed[k.key]);
    if (v != null && (!(v >= 0) || v > 366)) return { error: `${k.short}: enter days from 0 to 366.` };
    if (v != null && L.roundHalf(v) !== v) return { error: `${k.short}: use whole or half days.` };
    vals[k.key] = v;
  }
  return { vals };
}
const typedFrom = (ent) => Object.fromEntries(KIND_LIST.map((k) => [k.key, ent?.[k.col] == null ? "" : String(ent[k.col])]));
/* "S 10 · D 20", with – for a kind not set. */
const allowanceText = L.allowanceText;

function AllowanceBoxes({ typed, setTyped }) {
  return html`<div class="lt-row2">
    ${KIND_LIST.map((k) => html`<${Field} key=${k.key} label=${k.short}>
      <${DaysInput} value=${typed[k.key]} placeholder="–" aria-label=${`${k.label} (days)`}
        onInput=${(e) => { const v = e.currentTarget.value; setTyped((t) => ({ ...t, [k.key]: v })); }} />
    <//>`)}
  </div>`;
}

function AllowanceForm({ member, rankAllowance, year, promoted, onSaved }) {
  const ent = member.entitlements.find((e) => e.year === year);
  const prev = member.entitlements.find((e) => e.year === year - 1);
  // Their rank's allowance (Rank allowances), offered whenever theirs differs.
  const rank = L.rankLabel(member.rank);
  const usual = L.hasAllowance(rankAllowance) ? rankAllowance : null;
  const same = usual && ent && L.sameAllowance(usual, ent);
  const [typed, setTyped] = useState(() => typedFrom(ent));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (e) => {
    e.preventDefault();
    const { vals, error: bad } = readAllowances(typed);
    if (bad) return setError(bad);
    if (KIND_LIST.every((k) => vals[k.key] == null)) return setError("Enter at least one allowance.");
    setBusy(true);
    setError("");
    try {
      await api.saveAllowance(member.emp_no, year, Object.fromEntries(KIND_LIST.map((k) => [k.col, vals[k.key]])));
      showToast(`Allowance for ${year} saved`);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const chip = usual && !same && html`<button type="button" class="lt-chip-btn" onClick=${() => setTyped(typedFrom(usual))}>
    Use the ${rank} allowance: <b>${allowanceText(usual)}</b>
  </button>`;
  return html`<form onSubmit=${save} novalidate>
    ${promoted && html`<p class="lt-promo" role="status">
      <b>New rank: ${rank.endsWith(".") ? rank : `${rank}.`}</b>${" "}
      ${!usual
        ? `No ${rank} allowance is set yet. Add it under Rank allowances, or type theirs below.`
        : same
          ? `Their ${year} allowance already matches the ${rank} allowance.`
          : html`They have <b>${ent ? allowanceText(ent) : "none set"}</b> for ${year}. Use the ${rank} allowance below, add any days they carried forward, then save.`}
    </p>`}
    ${promoted && chip}
    <${AllowanceBoxes} typed=${typed} setTyped=${setTyped} />
    <div class="lt-hint">
      Days allowed in ${year}, including any carried forward. An empty box shows as “No allowance set”.
      ${!ent && prev && html` <button type="button" class="lt-link" onClick=${() => setTyped(typedFrom(prev))}>Copy ${year - 1}</button>`}
    </div>
    ${!promoted && chip}
    ${error && html`<div class="lt-error" role="alert">${error}</div>`}
    <button type="submit" class="lt-btn is-primary is-block" disabled=${busy}>${busy ? html`<${Spinner} /> Saving…` : `Save ${year} allowance`}</button>
  </form>`;
}

function MemberForm({ member, onSaved, onDeleted, onCancel }) {
  const [f, setF] = useState(() => ({
    // Only the digits; JFB is shown in front of the box.
    emp_no: L.empDigits(member?.emp_no || ""), full_name: member?.full_name || "", rank: L.rankLabel(member?.rank), station: member?.station || "",
    roll_order: member?.roll_order ? String(member.roll_order) : "",
    active: member ? member.active : true,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => {
    const v = e.currentTarget.value;
    setF((p) => ({ ...p, [k]: v }));
  };
  const changingNo = member && L.normaliseEmpNo(f.emp_no) !== member.emp_no;
  // Ranks only change by promotion, and only the officer can change them.
  const promoting = !!(member && f.rank && f.rank !== L.rankLabel(member.rank));
  // A rank from before the list (or not on it) stays choosable.
  const offList = member?.rank && !L.findRank(member.rank) ? L.rankLabel(member.rank) : "";
  const save = async (e) => {
    e.preventDefault();
    if (!L.isValidEmpNo(f.emp_no)) return setError(L.isCivilNo(f.emp_no) ? "Enter the 4 digits after ENO (e.g. 5682)." : "Enter the 5 digits after JFB: the year they joined (2 digits), then their number (e.g. 14027). For civilian staff, tap JFB to switch to ENO.");
    if (!f.full_name.trim()) return setError("Enter their name.");
    if (!L.isValidRoll(f.roll_order)) return setError(`Their place on the roll is a whole number from 1 to ${L.ROLL_MAX}, or leave it blank.`);
    setBusy(true);
    setError("");
    try {
      const emp = await api.saveMember(member?.emp_no || null, f);
      showToast(member ? "Details saved" : `${f.full_name.trim()} added`);
      setBusy(false);
      onSaved(emp, promoting);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  const remove = async () => {
    const ok = await askConfirm({
      title: `Delete ${member.full_name}?`,
      body: "Their details, allowances and all their leave are deleted for good. To keep their history, switch off Active instead.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deleteMember(member.emp_no);
      showToast(`${member.full_name} deleted`);
      onDeleted();
    } catch (err) {
      setError(err.message);
    }
  };
  const joined = L.joinYear(f.emp_no);
  const noHint = changingNo
    ? `Their leave moves to ${L.normaliseEmpNo(f.emp_no) || "the new number"}. They'll need it to check their record.`
    : joined
      ? `Joined ${joined}.`
      : L.isCivilNo(f.emp_no)
        ? "Civilian staff: ENO and 4 digits."
        : "The two digits after JFB are the year they joined. For civilian staff, tap JFB to switch to ENO.";
  return html`<form onSubmit=${save} novalidate>
    <${Field} label="Employment number" hint=${noHint}>
      <${EmpNoInput} value=${f.emp_no} placeholder="14027" onInput=${(v) => setF((p) => ({ ...p, emp_no: v }))} />
    <//>
    <${Field} label="Full name">
      <input class="lt-input" value=${f.full_name} onInput=${set("full_name")} autocomplete="off" autocapitalize="words" maxlength="120" />
    <//>
    <div class="lt-row2">
      <${Field} label="Rank" hint=${promoting ? `New rank: saving takes you to their ${L.currentYear()} allowance.` : null}>
        <select class="lt-input" value=${f.rank} onChange=${set("rank")} aria-label="Rank">
          <option value="">No rank</option>
          <optgroup label="Uniformed">
            ${L.RANKS.filter((r) => !r.civil).map((r) => html`<option key=${r.id} value=${r.abbr}>${r.abbr} (${r.name})</option>`)}
          </optgroup>
          <optgroup label="Civilian staff">
            ${L.RANKS.filter((r) => r.civil).map((r) => html`<option key=${r.id} value=${r.abbr}>${r.abbr}</option>`)}
          </optgroup>
          ${offList && html`<option value=${offList}>${offList} (not on the list)</option>`}
        </select>
      <//>
      <${Field} label="Station"><input class="lt-input" value=${f.station} onInput=${set("station")} placeholder="e.g. Port Antonio" maxlength="60" /><//>
    </div>
    <${Field} label="Place on the nominal roll (optional)" hint="Their number down the roll, 1 at the top. The list follows the roll; anyone without a place comes after.">
      <input class="lt-input" value=${f.roll_order} onInput=${set("roll_order")} inputmode="numeric" pattern="[0-9]*" placeholder="e.g. 43" maxlength="4" autocomplete="off" />
    <//>
    ${member && html`<${Switch} label="Active (can look up their record)" checked=${f.active} onChange=${(v) => setF((p) => ({ ...p, active: v }))} />`}
    ${error && html`<div class="lt-error" role="alert">${error}</div>`}
    <div class="lt-btnrow">
      ${onCancel && html`<button type="button" class="lt-btn" onClick=${onCancel}>Cancel</button>`}
      <button type="submit" class="lt-btn is-primary" disabled=${busy}>
        ${busy ? html`<${Spinner} /> Saving…` : member ? "Save details" : "Add member"}
      </button>
    </div>
    ${member && html`<button type="button" class="lt-btn is-danger is-block lt-delete" onClick=${remove}>Delete member</button>`}
  </form>`;
}

/* ------------------------------------------------------- change log */
/* Changes, newest first: what changed, whose record (in the Division-wide
   list), which officer and when. With `member`, only that member's. */
function ChangeList({ member }) {
  const [rows, setRows] = useState(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = async (before) => {
    setBusy(true);
    setError("");
    try {
      const r = await api.getLog({ member, before });
      setRows((cur) => (before ? [...(cur || []), ...r.entries] : r.entries));
      setMore(!!r.more);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  if (rows == null)
    return error
      ? html`<div class="lt-error" role="alert">${error} <button type="button" class="lt-link" onClick=${() => load()}>Try again</button></div>`
      : html`<div class="lt-empty" aria-label="Loading changes"><${Spinner} /></div>`;
  if (!rows.length)
    return html`<div class="lt-empty">${member ? "No changes to this record yet." : "No changes yet."} Changes are kept from v2.4 on.</div>`;
  return html`<div>
    <div class="lt-list lt-loglist">
      ${rows.map((x) => html`<div key=${x.id} class="lt-log">
          <div class="lt-log-what">${x.summary}</div>
          <div class="lt-log-meta">
            ${!member && x.member_name && html`<b>${x.member_name}</b> ${x.emp_no} · `}${x.officer} · ${L.fmtStamp(x.at)}
          </div>
        </div>`)}
    </div>
    ${error && html`<div class="lt-error" role="alert">${error}</div>`}
    ${more && html`<button type="button" class="lt-btn is-sm is-block" disabled=${busy}
      onClick=${() => load(rows[rows.length - 1].id)}>${busy ? html`<${Spinner} /> Loading…` : "Show older changes"}</button>`}
  </div>`;
}

/* -------------------------------------------------- add / edit leave */
function EntryDialog({ emp, name, others = [], entry, year, onClose, onSaved, onDeleted }) {
  const start0 = entry?.start_date || (year === L.currentYear() ? L.todayISO() : `${year}-01-01`);
  const [f, setF] = useState(() =>
    entry
      ? { ...entry, days: String(entry.days) }
      : { kind: "sick", start_date: start0, end_date: start0, days: "1", certified: false, note: "" },
  );
  const [manualDays, setManualDays] = useState(() => !!entry && Number(entry.days) !== L.daysInclusive(entry.start_date, entry.end_date));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const calDays = L.daysInclusive(f.start_date, f.end_date);
  const setDate = (k) => (e) => {
    const v = e.currentTarget.value;
    setF((p) => {
      const n = { ...p, [k]: v };
      if (k === "start_date" && v && (!n.end_date || n.end_date < v)) n.end_date = v;
      if (!manualDays) n.days = String(L.daysInclusive(n.start_date, n.end_date) || "");
      return n;
    });
  };
  return html`<${Modal} label=${entry ? "Edit leave" : "Add leave"} maxWidth=${440} zIndex=${80} onClose=${onClose}>
    ${(close) => {
      const save = async (e) => {
        e.preventDefault();
        const row = { ...f, days: numOrNull(f.days) ?? 0 };
        const msg = L.checkEntry(row);
        if (msg) return setError(msg);
        // Two spells on the same days are usually a slip (the same leave entered twice).
        const clash = L.overlapping(others, row, entry?.id);
        if (clash) {
          const ok = await askConfirm({
            title: "This overlaps other leave",
            body: `${name || "This member"} already has ${L.leaveText(clash).replace(/^./, (c) => c.toLowerCase())} on some of these days. Save this as well?`,
            confirmLabel: "Save anyway",
          });
          if (!ok) return;
        }
        setBusy(true);
        setError("");
        try {
          await api.saveEntry(emp, row);
          showToast(entry ? "Leave updated" : "Leave added");
          onSaved(row);
          close();
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      };
      const remove = async () => {
        const ok = await askConfirm({ title: "Delete this leave?", body: `${L.KINDS[entry.kind]?.label || "Leave"}, ${L.fmtRange(entry.start_date, entry.end_date, true)}.`, confirmLabel: "Delete", danger: true });
        if (!ok) return;
        try {
          await api.deleteEntry(emp, entry.id);
          showToast("Leave deleted");
          onDeleted(entry.id);
          close();
        } catch (err) {
          setError(err.message);
        }
      };
      return html`
        <${ModalHead} title=${entry ? "Edit leave" : "Add leave"} sub=${name} onClose=${close} />
        <form onSubmit=${save} novalidate>
          <div class="lt-tabs">
            <${SegToggle} full label="Kind of leave" value=${f.kind} onChange=${(v) => setF((p) => ({ ...p, kind: v }))}
              options=${KIND_LIST.map((k) => ({ v: k.key, l: k.short }))} />
          </div>
          <div class="lt-row2">
            <${Field} label="First day"><input class="lt-input" type="date" value=${f.start_date} onInput=${setDate("start_date")} /><//>
            <${Field} label="Last day"><input class="lt-input" type="date" value=${f.end_date} min=${f.start_date} onInput=${setDate("end_date")} /><//>
          </div>
          <${Field} label="Days counted" hint=${manualDays
              ? html`Typed by hand. <button type="button" class="lt-link" onClick=${() => { setManualDays(false); setF((p) => ({ ...p, days: String(calDays || "") })); }}>Use ${calDays} calendar ${daysWord(calDays)}</button>`
              : "Worked out from the dates. Change it for half days or days that don't count."}>
            <${DaysInput} value=${f.days} onInput=${(e) => { const v = e.currentTarget.value; setManualDays(true); setF((p) => ({ ...p, days: v })); }} />
          <//>
          <${Collapse} open=${f.kind === "sick"}>
            <${Switch} label="Medical certificate received" checked=${f.certified} onChange=${(v) => setF((p) => ({ ...p, certified: v }))} />
          <//>
          <${Field} label="Note (optional)" hint="Shown to the member on their record.">
            <textarea class="lt-input" maxlength="500" value=${f.note} onInput=${(e) => { const v = e.currentTarget.value; setF((p) => ({ ...p, note: v })); }} />
          <//>
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          <div class="lt-sheet-actions">
            ${entry && html`<button type="button" class="lt-icon-btn is-danger" aria-label="Delete this leave" title="Delete this leave" onClick=${remove}><${TrashIcon} /></button>`}
            <button type="button" class="lt-btn" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" disabled=${busy}>${busy ? html`<${Spinner} /> Saving…` : "Save"}</button>
          </div>
        </form>`;
    }}
  <//>`;
}

/* ---------------------------------------- one allowance for everyone */
/* Each rank's allowance, kept by the officer. Saving a change moves members
   who were on the rank's old figures to the new ones (this year on); anyone
   with their own figures is left alone. Below it, give everyone their rank's
   allowance for a year, filling in only what they don't have yet. */
function RankAllowances({ members, table, onClose, onSaved }) {
  const cy = L.currentYear();
  const active = useMemo(() => members.filter((m) => m.active), [members]);
  const [typed, setTyped] = useState(() => Object.fromEntries(L.RANKS.map((r) => [r.id, typedFrom(table[r.id])])));
  const [year, setYear] = useState(cy);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const members_ = (n) => plural(n, "member");
  const people = (rows) => new Set(rows.map((r) => r.emp_no)).size;

  const next = {};
  let bad = "";
  for (const r of L.RANKS) {
    const { vals, error: e } = readAllowances(typed[r.id]);
    if (e) {
      bad ||= `${r.abbr} ${e[0].toLowerCase()}${e.slice(1)}`;
      continue;
    }
    const a = Object.fromEntries(KIND_LIST.map((k) => [k.col, vals[k.key]]));
    if (L.hasAllowance(a)) next[r.id] = a;
  }
  const dirty = !bad && L.RANKS.some((r) => !L.sameAllowance(table[r.id], next[r.id]));
  const follow = { rows: [], kept: [] };
  if (dirty)
    for (const r of L.RANKS) {
      const f = L.followRows(active, r.id, table[r.id], next[r.id], cy);
      follow.rows.push(...f.rows);
      follow.kept.push(...f.kept);
    }
  const fill = L.fillRows(active, table, year);
  const count = (r) => active.filter((m) => L.findRank(m.rank)?.id === r.id).length;
  const setBox = (id, key) => (e) => {
    const v = e.currentTarget.value;
    setError("");
    setTyped((t) => ({ ...t, [id]: { ...t[id], [key]: v } }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (bad) return setError(bad);
    if (!dirty) return;
    setBusy("save");
    setError("");
    try {
      await api.saveRankAllowances(next, follow.rows);
      const n = people(follow.rows);
      showToast(n ? `Saved. ${members_(n)} moved to the new figures` : "Rank allowances saved");
      onSaved(next, n > 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };
  const fillIn = async () => {
    setBusy("fill");
    setError("");
    try {
      await api.bulkAllowance(fill.rows);
      showToast(`${year} allowance given to ${members_(fill.rows.length)}`);
      onSaved(table, true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const moved = people(follow.rows);
  return html`<${Modal} label="Rank allowances" maxWidth=${480} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Rank allowances" sub="Days a year for each rank and civilian job. New members and promotions are offered these." onClose=${close} />
      <form onSubmit=${save} novalidate>
        <div class="lt-ranktable" style=${{ "--n": KIND_LIST.length }}>
          <span />
          ${KIND_LIST.map((k) => html`<span key=${k.key} class="lt-ranktable-head">${k.short}</span>`)}
          ${L.RANKS.map((r) => html`
            <span key=${r.id} class="lt-ranktable-rank" title=${r.name}>${r.abbr}<small>${members_(count(r))}</small></span>
            ${KIND_LIST.map((k) => html`<${DaysInput} key=${r.id + k.key} placeholder="–" value=${typed[r.id][k.key]}
              onInput=${setBox(r.id, k.key)} aria-label=${`${r.name}, ${k.label} (days)`} />`)}`)}
        </div>
        <div class="lt-hint" role="status">
          ${!dirty
            ? "A box left empty means no allowance of that kind for the rank."
            : moved || follow.kept.length
              ? `Saving moves ${members_(moved)} on the old figures to the new ones, from ${cy} on.${follow.kept.length ? ` ${members_(follow.kept.length)} with their own figures ${follow.kept.length === 1 ? "keeps" : "keep"} them.` : ""} Past years don't change.`
              : "Nobody is on the old figures, so no member's allowance changes. Use the button below to give them out."}
        </div>
        ${error && html`<div class="lt-error" role="alert">${error}</div>`}
        <button type="submit" class="lt-btn is-primary is-block" disabled=${!!busy || (!dirty && !bad)}>
          ${busy === "save" ? html`<${Spinner} /> Saving…` : "Save rank allowances"}
        </button>
      </form>
      <hr class="lt-divider" />
      <div class="lt-inline">
        <span class="label">Give them out for</span>
        <${SegToggle} small label="Year to give out" value=${year} onChange=${setYear} options=${[cy, cy + 1].map((y) => ({ v: y, l: String(y) }))} />
      </div>
      <p class="lt-hint">
        ${fill.rows.length
          ? `${members_(fill.rows.length)} ${fill.rows.length === 1 ? "doesn't" : "don't"} have all of their ${year} allowance yet. Only what's missing is filled in, so days already entered are kept.`
          : `Every active member with a rank allowance has their ${year} allowance.`}
        ${fill.noRank.length > 0 && ` ${members_(fill.noRank.length)} with no rank on the list: set theirs one by one.`}
        ${fill.noAllowance.length > 0 && ` ${members_(fill.noAllowance.length)} in ranks with no allowance set.`}
      </p>
      <button type="button" class="lt-btn is-block" onClick=${fillIn} disabled=${!!busy || dirty || !fill.rows.length}>
        ${busy === "fill" ? html`<${Spinner} /> Saving…` : dirty ? "Save the table first" : `Give ${members_(fill.rows.length)} their ${year} allowance`}
      </button>
    `}
  <//>`;
}

/* ------------------------------------------- import members / restore */
function ImportDialog({ members, table, onClose, onDone }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const existing = useMemo(() => members.map((m) => m.emp_no), [members]);
  const isBackup = text.trim().startsWith("{");
  const res = useMemo(
    () => (!text.trim() ? null : isBackup ? L.membersFromBackup(text, existing, members) : L.membersFromCsv(text, existing)),
    [text, existing, members],
  );
  const pick = async (e) => {
    const input = e.currentTarget, file = input.files?.[0];
    // Cleared, so choosing the same file again (after fixing it) still counts.
    input.value = "";
    if (!file) return;
    if (file.size > 5_000_000) return setError("That file is too big to be a member list.");
    setError("");
    setText(await file.text());
  };
  const members_ = (n) => plural(n, "member");
  // Only into an empty table, so a backup never overwrites newer figures.
  const restoreTable = !!(res?.rankAllowances && Object.keys(res.rankAllowances).length && table && !Object.keys(table).length);
  const nRemarks = isBackup && res ? res.add.reduce((n, m) => n + (m.remarks?.length || 0), 0) : 0;
  const canAdd = !!(res?.add.length || restoreTable);
  return html`<${Modal} label="Import members" maxWidth=${480} onClose=${onClose}>
    ${(close) => {
      const save = async (e) => {
        e.preventDefault();
        if (!canAdd) return setError("There's nobody new to add.");
        setBusy(true);
        setError("");
        try {
          const n = res.add.length ? await api.importMembers(res.add) : 0;
          if (restoreTable) await api.saveRankAllowances(res.rankAllowances);
          showToast(!restoreTable ? `${members_(n)} added` : n ? `${members_(n)} added, and the rank allowances` : "Rank allowances restored");
          onDone();
          close();
        } catch (err) {
          setError(err.message);
          setBusy(false);
          onDone();
        }
      };
      return html`
        <${ModalHead} title="Import members" sub="Add a whole station or division at once, or restore a backup." onClose=${close} />
        <form onSubmit=${save} novalidate>
          <p class="lt-hint">
            Copy the rows from a spreadsheet and paste them below, or choose a CSV file. Columns: employment number,
            full name, rank, station (a heading row is fine). With headings, a “No.” or “Roll” column sets each one's place on the nominal roll. Ranks can be short (F/Fr.) or in full (Firefighter). Members already here are skipped.
          </p>
          <label class="lt-btn is-block lt-file">
            Choose a file
            <input type="file" accept=".csv,.txt,.json,text/csv,text/plain,application/json" class="sr-only" onChange=${pick} />
          </label>
          <${Field} label="Or paste here">
            <textarea class="lt-input is-tall" value=${text} spellcheck=${false}
              placeholder=${"JFB14027, Kerry-Ann Brown, F/Fr., Port Antonio"}
              onInput=${(e) => { setText(e.currentTarget.value); setError(""); }} />
          <//>
          ${res && html`<div class="lt-import-sum" role="status">
            <div><b>${res.add.length}</b> to add${isBackup ? ` (with their allowances${nRemarks ? `, leave and ${plural(nRemarks, "remark")}` : " and leave"})` : ""}${restoreTable ? ", and the rank allowances" : ""}
              ${res.skipped > 0 && html` · <b>${res.skipped}</b> already here`}
              ${res.problems.length > 0 && html` · <b class="is-warn">${res.problems.length}</b> ${res.problems.length === 1 ? "problem" : "problems"}`}</div>
            ${res.dropped > 0 && html`<div>${plural(res.dropped, "vacation leave entry", "vacation leave entries")} left out: vacation leave isn't tracked any more.</div>`}
            ${res.problems.length > 0 && html`<ul>${res.problems.slice(0, 6).map((p, i) => html`<li key=${i}>${p}</li>`)}
              ${res.problems.length > 6 && html`<li>…and ${res.problems.length - 6} more.</li>`}</ul>`}
          </div>`}
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          <div class="lt-btnrow">
            <button type="button" class="lt-btn" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" disabled=${busy || !canAdd}>
              ${busy ? html`<${Spinner} /> Adding…` : res?.add.length ? `Add ${members_(res.add.length)}` : restoreTable ? "Restore rank allowances" : "Add"}
            </button>
          </div>
        </form>`;
    }}
  <//>`;
}

/* ------------------------------------------------- download / back up */
function saveFile(name, type, text) {
  // A spreadsheet needs the mark in front, or Excel garbles accents and dashes.
  const url = URL.createObjectURL(new Blob([type === "text/csv" ? "\uFEFF" + text : text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function DownloadDialog({ members, table, onClose }) {
  const stamp = L.todayISO();
  // One month's leave, for the monthly report: this month to start with.
  const [mon, setMon] = useState(+stamp.slice(5, 7));
  const [yr, setYr] = useState(+stamp.slice(0, 4));
  const years = useMemo(
    () => [...new Set([+stamp.slice(0, 4), ...members.flatMap((m) => (m.entries || []).map((e) => L.yearOf(e.start_date)))])].sort((a, b) => b - a),
    [members],
  );
  const ym = `${yr}-${String(mon).padStart(2, "0")}`;
  const monthName = `${L.MONTH_NAMES[mon - 1]} ${yr}`;
  const inMonth = L.countInMonth(members, ym);
  const leaveMonth = () => {
    saveFile(`leave-${ym}.csv`, "text/csv", L.leaveCsv(members, ym));
    showToast(`Leave for ${monthName} downloaded`);
  };
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Remarks are fetched now (they aren't in the list), so the backup has them all.
  const backup = async () => {
    setSaving(true);
    setError("");
    try {
      const all = L.withRemarks(members, await api.allRemarks());
      saveFile(`leave-tracker-backup-${stamp}.json`, "application/json",
        JSON.stringify({ app: "Leave Tracker", version: VERSION, exported_at: new Date().toISOString(), rank_allowances: table || undefined, members: all.members }, null, 1));
      showToast(!all.left ? "Backup downloaded"
        : `Backup downloaded without ${plural(all.left, "remark")} on leave added since the list loaded. Reload, then back up again.`);
    } catch (err) {
      setError(`No backup saved: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };
  const leave = () => {
    saveFile(`leave-${stamp}.csv`, "text/csv", L.leaveCsv(members));
    showToast("Leave downloaded");
  };
  return html`<${Modal} label="Download" maxWidth=${440} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Download" sub=${`All ${plural(members.length, "member")}, as they are now.`} onClose=${close} />
      <button type="button" class="lt-btn is-primary is-block" onClick=${backup} disabled=${saving}>
        ${saving ? html`<${Spinner} /> Getting the remarks…` : "Backup of everything"}</button>
      ${error && html`<div class="lt-error" role="alert">${error}</div>`}
      <p class="lt-hint">
        Members, allowances, leave, remarks and the rank allowances in one file. Keep it somewhere safe (Files, iCloud Drive);
        it has sick leave and remarks in it. To restore, choose it under <b>Import members</b>; anyone missing is put back.
      </p>
      <button type="button" class="lt-btn is-block" onClick=${leave}>All leave as a spreadsheet</button>
      <p class="lt-hint">One row per spell of leave (CSV), for Numbers, Excel or Google Sheets.</p>
      <hr class="lt-divider" />
      <h2 class="lt-head-title">One month's leave</h2>
      <div class="lt-row2">
        <select class="lt-input" aria-label="Month" value=${mon} onChange=${(e) => setMon(+e.currentTarget.value)}>
          ${L.MONTH_NAMES.map((n, i) => html`<option key=${n} value=${i + 1}>${n}</option>`)}
        </select>
        <select class="lt-input" aria-label="Year" value=${yr} onChange=${(e) => setYr(+e.currentTarget.value)}>
          ${years.map((y) => html`<option key=${y} value=${y}>${y}</option>`)}
        </select>
      </div>
      <button type="button" class="lt-btn is-block" onClick=${leaveMonth} disabled=${!inMonth}>
        ${inMonth ? `Leave for ${monthName}` : `No leave in ${monthName}`}
      </button>
      <p class="lt-hint">
        ${inMonth ? `${plural(inMonth, "spell")} of leave. ` : ""}Leave that starts in that month, one row per spell, for a monthly report.
        A spell that runs on into the next month counts in full in the month it starts, as with years.
      </p>
      <p class="lt-hint is-warn">These files include sick leave. Treat them like the paper records.</p>
    `}
  <//>`;
}

/* ============================================================= staff */
/* Everyone signed in: who they are, their part, a new password, sign out. */
const meName = (me) => me?.name || me?.email || "";
function StaffHead({ me, title, more = [] }) {
  const acts = [
    { label: "Change password", onClick: () => openPassword(me) },
    { label: "Sign out", onClick: async () => { await api.signOut(); showToast("Signed out"); } },
  ];
  return html`<div class="lt-bandhead">
    <div>
      <h1 class="lt-title"><${Split} text=${title} /></h1>
      <p class="lt-meta"><span>Signed in as ${meName(me)}</span>${L.ROLES[me.role] ? html`<span> · ${L.ROLES[me.role].label}</span>` : ""}</p>
    </div>
    <div class="lt-bandacts">
      ${acts.map((x) => html`<button key=${x.label} type="button" class="lt-link" onClick=${x.onClick}>${x.label}</button>`)}
    </div>
    <button type="button" class="lt-icon-btn lt-more" aria-label="More" title="More" onClick=${() => openSheet({ kind: "menu", items: [...more, ...acts] })}><${MoreIcon} /></button>
  </div>`;
}

/* A screen's few numbers. One with `bars` shows its year in twelve columns. */
function Figures({ items, right }) {
  return html`<div class="lt-figs">
    <dl>${items.map((x) => html`<div key=${x.label} class=${x.cls}>
      <dt>${x.label}</dt><dd>${x.n == null ? "–" : html`<${Digits} value=${fig(x.n)} />`}</dd>
      ${x.sub && html`<dd class="lt-figs-sub">${x.sub}</dd>`}
      ${x.bars && html`<dd class="lt-tiny" aria-hidden="true">${x.bars.map((v, i) => html`<i key=${i} style=${{ height: `${(v / Math.max(1, ...x.bars)) * 100}%` }} />`)}</dd>`}
    </div>`)}</dl>
    ${right}
  </div>`;
}

/* Change password: a dialog opened from any staff screen, kept outside the
   screens (as modals must be) by PasswordHost. */
const openPassword = (me) => window.dispatchEvent(new CustomEvent("lt-password", { detail: me }));
function PasswordHost() {
  const [me, setMe] = useState(null);
  useEffect(() => {
    const on = (e) => setMe(e.detail);
    window.addEventListener("lt-password", on);
    return () => window.removeEventListener("lt-password", on);
  }, []);
  return me && html`<${PasswordDialog} me=${me} onClose=${() => setMe(null)} />`;
}
function PasswordDialog({ me, onClose }) {
  const [f, setF] = useState({ current: "", next: "", again: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => {
    const v = e.currentTarget.value;
    setF((p) => ({ ...p, [k]: v }));
    setError("");
  };
  const box = (k, label, auto, hint) => html`<${Field} label=${label} hint=${hint}>
    <input class="lt-input" type=${show ? "text" : "password"} autocomplete=${auto} autocapitalize="off" autocorrect="off"
      spellcheck=${false} value=${f[k]} onInput=${set(k)} />
  <//>`;
  return html`<${Modal} label="Change password" maxWidth=${420} onClose=${onClose}>
    ${(close) => {
      const save = async (e) => {
        e.preventDefault();
        if (!f.current) return setError("Enter your current password.");
        const why = L.checkPassword(f.next, me.email);
        if (why) return setError(why);
        if (f.next !== f.again) return setError("The two new passwords don't match.");
        setBusy(true);
        try {
          await api.changePassword(f.current, f.next);
          showToast("Password changed. Any other device is signed out.");
          close();
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      };
      return html`
        <${ModalHead} title="Change password" sub=${meName(me)} onClose=${close} />
        <form onSubmit=${save} novalidate>
          <input type="email" autocomplete="username" value=${me.email} readonly hidden />
          ${box("current", "Current password", "current-password")}
          ${box("next", "New password", "new-password", `At least ${L.PASSWORD_MIN} characters. A few words you'll remember works well.`)}
          ${box("again", "New password again", "new-password")}
          <${Switch} label="Show passwords" checked=${show} onChange=${setShow} />
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          <div class="lt-btnrow">
            <button type="button" class="lt-btn" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" disabled=${busy}>${busy ? html`<${Spinner} /> Saving…` : "Change password"}</button>
          </div>
        </form>`;
    }}
  <//>`;
}

/* ------------------------------------------------------------ remarks */
/* Who's signed in ({ email, role, name }), for remarks: who may add one
   where, and which are theirs to delete. */
const MeContext = createContext(null);

/* One member's remarks, loaded when their sheet opens, kept up to date as
   remarks are added and deleted: { list, groups, error, add, drop, reload }. */
function useRemarks(emp) {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const shown = useRef(emp);
  shown.current = emp;
  const reload = async () => {
    setError("");
    try {
      const got = await api.memberRemarks(emp);
      if (shown.current === emp) setList(got);
    } catch (e) {
      if (shown.current === emp) setError(e.message);
    }
  };
  useEffect(() => {
    setList(null);
    reload();
  }, [emp]);
  const groups = useMemo(() => L.groupRemarks(list || []), [list]);
  return {
    list, groups, error, reload,
    add: (r) => setList((x) => [...(x || []), r]),
    drop: (id) => setList((x) => (x || []).filter((r) => r.id !== id)),
  };
}
/* Under one spell of leave. */
function EntryRemarks({ rm, emp, e }) {
  if (rm.list == null) return null;
  return html`<div class="lt-entry-remarks">
    <${RemarkThread} items=${rm.groups.entry[e.id] || []} to=${{ emp_no: emp, entry_id: e.id }} place="entry" onAdd=${rm.add} onDelete=${rm.drop} />
  </div>`;
}
/* On the member's page: about them, not one spell of leave. */
function MemberRemarks({ rm, member, hideEmpty }) {
  const me = useContext(MeContext);
  const first = member.full_name.split(" ")[0];
  // Read only, and nothing to read (an Assistant Superintendent): leave it out.
  if (hideEmpty && !L.canRemark(me?.role, "member") && (rm.list == null ? !rm.error : !rm.groups.member.length)) return null;
  return html`<section class="lt-member-remarks" aria-label=${`Remarks on ${member.full_name}`}>
    <h2 class="lt-head-title">Remarks on ${first}</h2>
    <p class="lt-hint">About ${first} as a whole, not one spell of leave. Staff only: ${first} never sees remarks.</p>
    ${rm.list == null
      ? rm.error
        ? html`<div class="lt-error" role="alert">${rm.error} <button type="button" class="lt-link" onClick=${rm.reload}>Try again</button></div>`
        : html`<div class="lt-empty" aria-label="Loading remarks"><${Spinner} /></div>`
      : html`<${RemarkThread} flat items=${rm.groups.member} to=${{ emp_no: member.emp_no }} place="member" onAdd=${rm.add} onDelete=${rm.drop}
          empty=${L.canRemark(me?.role, "member") ? "" : "No remarks."} />`}
  </section>`;
}

/* Staff remarks on one thing (a member's page, a spell of leave or a
   grant), oldest first, with who wrote each and when. Whoever may remark
   there can add one; only the writer can delete theirs. Members never see
   them. `to`: { emp_no, entry_id?, request_id? }. `flat`: always open, no
   toggle (the member's page). */
function RemarkThread({ items, to, place, onAdd, onDelete, flat, empty = "" }) {
  const me = useContext(MeContext);
  const can = L.canRemark(me?.role, place);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const n = items.length;
  if (!flat && !n && !can) return null;
  const add = async (ev) => {
    ev.preventDefault();
    const why = L.checkRemark(text);
    if (why) return setError(why);
    setBusy("add");
    setError("");
    try {
      onAdd(await api.addRemark(to, text));
      setText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };
  const del = async (r) => {
    const quote = r.body.length > 140 ? r.body.slice(0, 137).trim() + "…" : r.body;
    if (!(await askConfirm({ title: "Delete this remark?", body: `“${quote}” The change log keeps a note that it was deleted.`, confirmLabel: "Delete", danger: true }))) return;
    setBusy(`d${r.id}`);
    setError("");
    try {
      await api.deleteRemark(r.id);
      onDelete(r.id);
      showToast("Remark deleted");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };
  const body = html`
    ${n > 0 && html`<ul class="lt-remark-list">${items.map((r) => html`<li key=${r.id} class="lt-remark">
      <div class="lt-remark-meta">
        <span class="lt-remark-who"><b>${r.author_name}</b>${r.author_name.includes("@") && L.ROLES[r.author_role] ? ` (${L.ROLES[r.author_role].label.toLowerCase()})` : ""} · ${L.fmtStamp(r.created_at)}${r.restored_at
          ? html` · <span class="lt-remark-restored" title=${`Put back from a backup ${L.fmtStamp(r.restored_at)}. Who wrote it and when are as the backup says.`}>restored from a backup</span>` : ""}</span>
        ${me && r.author_email === me.email && html`<button type="button" class="lt-link lt-remark-del" disabled=${!!busy}
          aria-label="Delete this remark" onClick=${() => del(r)}>${busy === `d${r.id}` ? "Deleting…" : "Delete"}</button>`}
      </div>
      <div class="lt-remark-body">${r.body}</div>
    </li>`)}</ul>`}
    ${!n && !can && empty && html`<div class="lt-hint">${empty}</div>`}
    ${can && html`<form class="lt-remark-form" onSubmit=${add} novalidate>
      <textarea class="lt-input" rows="2" maxlength=${L.REMARK_MAX} placeholder="Add a remark…" aria-label="New remark" value=${text}
        onInput=${(ev) => { setText(ev.currentTarget.value); setError(""); }} />
      <div class="lt-remark-foot">
        <span class="lt-hint">${flat ? "" : "Staff only. The member never sees remarks."}</span>
        <button type="submit" class="lt-btn is-sm" disabled=${busy === "add" || !text.trim()}>
          ${busy === "add" ? html`<${Spinner} /> Adding…` : "Add remark"}</button>
      </div>
    </form>`}
    ${error && html`<div class="lt-error" role="alert">${error}</div>`}`;
  if (flat) return html`<div class="lt-remarks is-flat">${body}</div>`;
  return html`<div class=${cx("lt-remarks", open && "is-open")}>
    <button type="button" class=${cx("lt-remarks-toggle", n && "has-some")} aria-expanded=${open ? "true" : "false"} onClick=${() => setOpen((o) => !o)}>
      <span>${n ? plural(n, "remark") : "Add a remark"}</span><${ChevronIcon} size=${10} dir=${open ? "up" : "down"} />
    </button>
    <${Collapse} open=${open}><div class="lt-remarks-body">${body}</div><//>
  </div>`;
}

/* ------------------------------------------------------ granted leave */
const lower1 = (s) => (s ? s[0].toLowerCase() + s.slice(1) : "");
const unique = (xs) => [...new Set(xs.filter(Boolean))];
const andList = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

function StatusPill({ status }) {
  const st = L.GRANT_STATUS[status] || { label: status, cls: "" };
  return html`<span class=${cx("lt-status", st.cls)}>${st.label}</span>`;
}

/* Grants waiting, on the leave officer's own page: the first one open to
   decide, the rest a tap away. On blue, because all of it is departmental. */
function ApprovalsPanel({ grants, members, onOpen, onDecided }) {
  const n = grants.length;
  const [open, setOpen] = useState(null); // an id, "none", or null for the first
  const [gone, setGone] = useState([]);
  const left = grants.filter((g) => !gone.includes(g.id)), at = open === "none" || left.some((g) => g.id === open) ? open : left[0]?.id;
  return html`<section class="lt-panel" aria-label="Leave to approve">
    <button type="button" class="lt-approvals" onClick=${onOpen}>
      <span class="lt-approvals-text">
        <b><span class="lt-approvals-num">${n}</span> ${n === 1 ? "grant" : "grants"} of leave to approve</b>
        <small>From ${andList(unique(grants.map((g) => g.granted_name)))}</small>
      </span>
      <${ChevronIcon} size=${16} />
    </button>
    <div class="lt-list">${grants.slice(0, 5).map((g) => html`<${FoldRow} key=${g.id} leaving=${gone.includes(g.id)}>
      <${GrantCard} g=${g} mode="approve" member=${(members || []).find((m) => m.emp_no === g.emp_no)} loading=${!members}
        fold=${{ open: g.id === at, toggle: () => setOpen(g.id === at ? "none" : g.id) }}
        onDone=${() => { setGone((l) => [...l, g.id]); setTimeout(() => onDecided(g.emp_no), 300); }} /><//>`)}</div>
    ${n > 5 && html`<button type="button" class="lt-btn is-block" onClick=${onOpen}>See all ${n}</button>`}
  </section>`;
}

/* The days asked for, in their weeks. They fill in when it's approved. */
function GrantDays({ g, filled }) {
  const days = L.datesIn(g.start_date, g.end_date);
  return html`<div class=${cx("lt-reqs is-dept", filled && "is-filled")} role="img" aria-label=${`Departmental leave, ${L.fmtRange(g.start_date, g.end_date, true)}`}>
    ${days.map((d, i) => html`<div key=${d} class=${cx("lt-d is-on is-waiting", i && "is-from", i < days.length - 1 && "is-to")}
      style=${{ "--i": i, ...(i ? {} : { gridColumnStart: L.weekColumn(d) + 1 }) }}><span class="lt-c"><span>${+d.slice(8)}</span></span></div>`)}
  </div>`;
}

/* One grant of leave. `mode`: "approve" (the leave officer decides),
   "mine" (whoever granted it: withdraw while it waits) or "view" (read only).
   `member` (the officer's copy) adds their balance and any leave it
   overlaps. `fold` ({ open, toggle }) makes its top line open and close it. */
function GrantCard({ g, mode = "view", member, loading, fold, onDone }) {
  const [remarks, setRemarks] = useState(g.remarks || []);
  // Loaded again: show what came back, not what was there before.
  useEffect(() => setRemarks(g.remarks || []), [g]);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const approved = busy === "approved";
  const y = L.yearOf(g.start_date);
  const who = [g.emp_no, L.rankLabel(g.rank), g.station].filter(Boolean).join(" · ");
  const span = L.daysInclusive(g.start_date, g.end_date);
  let balance = null, clash = null;
  if (mode === "approve" && member) {
    const b = L.summarise(member, y)[L.GRANT_KIND];
    const after = b.allowed == null ? null : L.roundHalf(b.left - g.days);
    const now = approved ? after : b.left;
    balance = b.allowed == null
      ? html`<p class="lt-grant-bal">No ${y} departmental allowance set. They've taken ${L.fmtDays(b.taken)}, and this is ${L.fmtDays(g.days)}.</p>`
      : html`<p class=${cx("lt-say lt-grant-bal", after < 0 && "is-over")}><b class="lt-big"><${Digits} value=${L.fmtNum(Math.abs(now))} /></b>
          <span><b>${daysWord(now)} ${now < 0 ? "over" : approved ? "left now" : "left"} in ${y}, of ${L.fmtNum(b.allowed)}</b>
            <small>${approved ? `${L.fmtNum(b.left)} before this leave.` : `This is ${L.fmtDays(g.days)}, ${after < 0 ? `which puts them ${L.fmtDays(-after)} over.` : `which leaves ${L.fmtNum(after)}.`}`}</small></span></p>`;
    if (!approved) clash = L.overlapping(member.entries, g);
  }
  const approve = async () => {
    setBusy("approve");
    setError("");
    try {
      await api.approveGrant(g.id);
      // Shown as what it does: the days fill in and the number left settles.
      setBusy("approved");
      if (!prefersReducedMotion()) await new Promise((r) => setTimeout(r, Math.min(span, 14) * 45 + 700));
      showToast(`Approved. It's on ${g.member_name || "their"}'s record.`);
      onDone?.("approved");
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };
  const reject = async () => {
    if (!reason.trim()) return setError("Say why, so whoever granted it knows.");
    setBusy("reject");
    setError("");
    try {
      await api.rejectGrant(g.id, reason);
      showToast("Not approved. They'll see why.");
      onDone?.("rejected");
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };
  const withdraw = async () => {
    const ok = await askConfirm({
      title: "Withdraw this grant?",
      body: `Departmental leave for ${g.member_name}, ${L.fmtRange(g.start_date, g.end_date, true)}. The leave officer won't be asked to approve it.`,
      confirmLabel: "Withdraw",
      danger: true,
    });
    if (!ok) return;
    setBusy("withdraw");
    try {
      await api.withdrawGrant(g.id);
      showToast("Grant withdrawn");
      onDone?.("withdrawn");
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };
  const decided = g.status !== "pending" && g.decided_at
    ? g.status === "withdrawn"
      ? `Withdrawn ${L.fmtStamp(g.decided_at)}`
      : `${g.status === "approved" ? "Approved" : "Not approved"}${mode === "mine" ? "" : ` by ${g.decided_by}`} ${L.fmtStamp(g.decided_at)}`
    : "";
  const top = html`<span class="lt-grant-who">
      <span class="lt-grant-name">${g.member_name}</span>
      <span class="lt-grant-sub">${who}</span>
    </span>
    ${mode === "approve"
      ? html`<span class="lt-grant-when">${L.fmtRange(g.start_date, g.end_date, y !== L.currentYear())}<small>${L.fmtDays(g.days)}</small></span>`
      : html`<${StatusPill} status=${g.status} />`}`;
  const card = (body) => html`<div class=${cx("lt-grant", fold && "is-folding")}>
    ${fold
      ? html`<button type="button" class="lt-grant-top" aria-expanded=${fold.open ? "true" : "false"} onClick=${fold.toggle}>${top}</button>
          <${Collapse} open=${fold.open}><div class="lt-grant-in">${body}</div><//>`
      : html`<div class="lt-grant-top">${top}</div>${body}`}
  </div>`;
  return card(html`
    ${mode === "approve" && span <= 42
      ? html`<${GrantDays} g=${g} filled=${approved} />`
      : html`<div class="lt-grant-leave">
          <${KindBar} kind=${L.GRANT_KIND} waiting=${g.status === "pending" && !approved} />
          <span>Departmental leave, ${L.fmtRange(g.start_date, g.end_date, true)}</span>
          <b>${L.fmtDays(g.days)}</b>
        </div>`}
    ${balance}
    <div class="lt-grant-meta">${mode === "mine" ? "Sent" : `Granted by ${g.granted_name}`} ${L.fmtStamp(g.granted_at)}</div>
    ${g.note && html`<div class="lt-grant-note">${mode === "mine" ? "Your note: " : "Note: "}“${g.note}”</div>`}
    ${decided && html`<div class="lt-grant-meta">${decided}</div>`}
    ${g.status === "rejected" && g.reason && html`<div class="lt-grant-reason"><b>Why not:</b> ${g.reason}</div>`}
    ${clash && html`<div class="lt-grant-warn">Overlaps ${lower1(L.leaveText(clash))}, already on their record.</div>`}
    ${mode === "approve" && !loading && member === undefined && html`<div class="lt-grant-warn">This member isn't in the list. Reload to check they're still here.</div>`}
    <${RemarkThread} items=${remarks} to=${{ emp_no: g.emp_no, request_id: g.id }} place="grant"
      onAdd=${(r) => setRemarks((x) => [...x, r])} onDelete=${(id) => setRemarks((x) => x.filter((r) => r.id !== id))} />
    ${mode === "approve" && html`
      <${Collapse} open=${rejecting}>
        <${Field} label=${`Why not? ${g.granted_name || "Whoever granted it"} sees this.`}>
          <textarea class="lt-input" maxlength="500" value=${reason}
            onInput=${(e) => { setReason(e.currentTarget.value); setError(""); }} />
        <//>
      <//>
      ${error && html`<div class="lt-error" role="alert">${error}</div>`}
      <div class="lt-btnrow">
        ${rejecting
          ? html`<button type="button" class="lt-btn" onClick=${() => { setRejecting(false); setError(""); }}>Cancel</button>
              <button type="button" class="lt-btn is-danger" disabled=${!!busy} onClick=${reject}>
                ${busy === "reject" ? html`<${Spinner} /> Saving…` : "Don't approve"}</button>`
          : html`<button type="button" class="lt-btn" disabled=${!!busy} onClick=${() => setRejecting(true)}>Don't approve</button>
              <button type="button" class="lt-btn is-primary" disabled=${!!busy} onClick=${approve}>
                ${busy === "approve" ? html`<${Spinner} /> Approving…` : approved ? html`<span class="lt-check"><${CheckIcon} size=${17} /></span> Approved` : "Approve"}</button>`}
      </div>`}
    ${mode === "mine" && g.status === "pending" && html`
      ${error && html`<div class="lt-error" role="alert">${error}</div>`}
      <button type="button" class="lt-btn is-sm" disabled=${!!busy} onClick=${withdraw}>${busy ? html`<${Spinner} /> Withdrawing…` : "Withdraw"}</button>`}
  `);
}

/* The leave officer's approvals: what's waiting, oldest first, and what's
   been decided. Approving puts the leave on the member's record at once. */
function ApprovalsDialog({ members, onClose, onDecided }) {
  const [tab, setTab] = useState("pending");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState([]);
  // Only the latest request counts, so a slow answer never fills the other tab.
  const asked = useRef(0);
  const load = async (status) => {
    const n = ++asked.current;
    setError("");
    try {
      const got = await api.listGrants({ status });
      if (n === asked.current) setRows(got);
    } catch (e) {
      if (n === asked.current) setError(e.message);
    }
  };
  useEffect(() => {
    setRows(null);
    load(tab);
  }, [tab]);
  const done = (g) => {
    setLeaving((l) => [...l, g.id]);
    setTimeout(() => {
      // Once it has folded away, so its own leave isn't shown as a clash.
      onDecided(g.emp_no);
      setRows((r) => r && r.filter((x) => x.id !== g.id));
      setLeaving((l) => l.filter((x) => x !== g.id));
    }, 260);
  };
  return html`<${Modal} label="Approvals" maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Leave to approve" sub="Departmental leave granted by the Superintendent and the Assistant Superintendents. It goes on the member's record when you approve it." onClose=${close} />
      <div class="lt-tabs">
        <${SegToggle} full label="Show" value=${tab} onChange=${setTab} options=${[{ v: "pending", l: "Waiting" }, { v: "decided", l: "Decided" }]} />
      </div>
      ${rows == null
        ? error
          ? html`<div class="lt-error" role="alert">${error} <button type="button" class="lt-link" onClick=${() => load(tab)}>Try again</button></div>`
          : html`<div class="lt-empty" aria-label="Loading"><${Spinner} /></div>`
        : !rows.length
          ? html`<div class="lt-empty">${tab === "pending" ? "Nothing waiting. Leave the Superintendent or an Assistant Superintendent grants shows here for you to approve." : "Nothing decided yet."}</div>`
          : html`<div key=${tab} class="lt-list lt-swap">
              ${rows.map((g) => html`<${FoldRow} key=${g.id} leaving=${leaving.includes(g.id)}>
                <${GrantCard} g=${g} mode=${tab === "pending" ? "approve" : "view"} onDone=${() => done(g)}
                  member=${members.find((m) => m.emp_no === g.emp_no)} /><//>`)}
            </div>`}
    `}
  <//>`;
}

/* -------------------------------- an Assistant Superintendent's screen */
function GrantArea({ me }) {
  const [members, setMembers] = useState(null);
  const [mine, setMine] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null); // an emp_no
  const [all, setAll] = useState(false);
  const year = L.currentYear();
  const load = async () => {
    setError("");
    try {
      const [m, g] = await Promise.all([api.grantMembers(), api.myGrants()]);
      setMembers(m);
      setMine(g);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const list = (members || []).filter((m) => L.matches(m, q));
  const count = (st) => (mine || []).filter((g) => g.status === st).length;
  // Waiting first, then the latest few; the rest behind "Show all".
  const ordered = [...(mine || []).filter((g) => g.status === "pending"), ...(mine || []).filter((g) => g.status !== "pending")];
  const shown = all ? ordered : ordered.slice(0, Math.max(4, count("pending")));
  const member = open && (members || []).find((m) => m.emp_no === open);
  const [at, go] = useParts(["lt-members", "lt-grants"]);
  return html`
    <main>
      <${Band} admin>
        <${StaffHead} me=${me} title="Departmental leave" />
        <${Figures} items=${[["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Not approved"]].map(([st, label]) => ({ n: mine ? count(st) : null, label }))} />
      <//>
      <div class="lt-wrap lt-staff">
        <section id="lt-members" class="lt-staff-main" aria-label="Members">
          <${SectionHead} title="Grant leave" subtitle="Choose a member. It goes to the leave officer, and onto the member's record once they approve it." />
          <${SearchBar} q=${q} setQ=${setQ} onReload=${() => { setMembers(null); load(); }} />
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          ${members == null
            ? !error && html`<${SkeletonRows} label="Loading members" />`
            : list.length
              ? html`<div class="lt-list is-rows">${list.map((m, i) => html`<${GrantMemberRow} key=${m.emp_no} i=${i} m=${m} year=${year} onOpen=${() => setOpen(m.emp_no)} />`)}</div>`
              : html`<div class="lt-empty">${q ? `No members match “${q}”.` : "No members yet."}</div>`}
          ${members?.length > 0 && html`<p class="lt-note">
            ${q ? `${list.length} of ${plural(members.length, "member")}` : plural(members.length, "member")}.
            Figures are departmental days left in ${year}, after any grants waiting for approval.
          </p>`}
        </section>
        <section id="lt-grants" class="lt-staff-side">
          <${SectionHead} title="Your grants" subtitle=${mine?.length ? "Waiting ones first, then the newest." : null} />
          ${mine == null
            ? !error && html`<${SkeletonRows} label="Loading your grants" />`
            : !mine.length
              ? html`<div class="lt-empty">None yet. Choose a member to grant them departmental leave.</div>`
              : html`<div class="lt-list">
                  ${shown.map((g) => html`<${GrantCard} key=${g.id} g=${g} mode="mine" onDone=${load} />`)}
                </div>
                ${ordered.length > shown.length && html`<button type="button" class="lt-btn is-block"
                  onClick=${() => setAll(true)}>Show all ${ordered.length}</button>`}`}
        </section>
      </div>
    </main>
    <${Dock} label="On this page" items=${[
      { id: "m", label: "Members", icon: html`<${PeopleIcon} size=${21} />`, on: at === "lt-members", onClick: () => go("lt-members") },
      { id: "g", label: "Go to your grants", short: "Your grants", icon: html`<${InboxIcon} size=${21} />`, on: at === "lt-grants", badge: count("pending"), onClick: () => go("lt-grants") },
    ]} />
    ${member && html`<${GrantSheet} member=${member} onClose=${() => setOpen(null)} onSent=${load} />`}`;
}

function GrantMemberRow({ m, i = 0, year, onOpen }) {
  const b = L.grantBalance(m, m.pending, year);
  return html`<button type="button" class="lt-member is-grant" data-k=${m.emp_no} style=${{ "--i": Math.min(i, 12) }} onClick=${onOpen}>
    <span class=${"lt-roll"}>${m.roll_order || "–"}</span>
    <span class="lt-member-main">
      <span class="lt-member-name">${m.full_name}</span>
      <span class="lt-member-sub">${[m.emp_no, L.rankLabel(m.rank), m.station].filter(Boolean).join(" · ")}</span>
    </span>
    ${m.pending.length > 0 && html`<span class="lt-status is-pending">${m.pending.length} waiting</span>`}
    <${LeftCell} b=${{ ...b, kind: L.GRANT_KIND }} />
  </button>`;
}

/* A member as the grant screens need them, from the Superintendent's full
   list: departmental leave only, with the grants still waiting for them. */
const forGrant = (m, grants) => m && ({
  ...m,
  entries: m.entries.filter((e) => e.kind === L.GRANT_KIND),
  pending: (grants || []).filter((g) => g.emp_no === m.emp_no && g.status === "pending"),
});
/* Leave waiting for the leave officer, as the planner and the lists draw it. */
const asWaiting = (pending) => (pending || []).map((p) => ({ ...p, id: `p${p.id}`, kind: L.GRANT_KIND, waiting: true }));

/* The Superintendent: who to grant leave to. */
function GrantPicker({ members, onPick, onClose }) {
  const [q, setQ] = useState("");
  const list = L.sortMembers(members.filter((m) => L.matches(m, q)), "roll");
  const year = L.currentYear();
  return html`<${Modal} label="Grant leave" maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Grant leave" sub="Choose a member. It goes to the leave officer, and onto the member's record once they approve it." onClose=${close} />
      <div class="lt-picker">
        <${SearchBar} q=${q} setQ=${setQ} />
        ${list.length
          ? html`<div class="lt-list is-rows">${list.map((m, i) => html`<${GrantMemberRow} key=${m.emp_no} i=${i} m=${m} year=${year} onOpen=${() => onPick(m.emp_no)} />`)}</div>`
          : html`<div class="lt-empty">No members match “${q}”.</div>`}
        <p class="lt-note">Figures are departmental days left in ${year}, after any grants waiting for approval.</p>
      </div>`}
  <//>`;
}

/* Grant one member departmental leave: their balance and leave for the
   year it starts in (grants waiting included), then the dates. */
function GrantSheet({ member, onClose, onSent }) {
  const me = useContext(MeContext);
  const today = L.todayISO();
  const rm = useRemarks(member.emp_no);
  const [f, setF] = useState({ start_date: today, end_date: today, days: "1", note: "" });
  const [manualDays, setManualDays] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const year = L.parseDate(f.start_date) ? L.yearOf(f.start_date) : L.currentYear();
  const b = L.grantBalance(member, member.pending, year);
  const calDays = L.daysInclusive(f.start_date, f.end_date);
  const waiting = asWaiting(member.pending);
  const onPlanner = useMemo(() => [...member.entries, ...waiting], [member]);
  // The dates being chosen, outlined on the planner as they're picked.
  const picked = L.daysInclusive(f.start_date, f.end_date) ? f : null;
  const inYear = onPlanner.filter((e) => L.yearOf(e.start_date) === year).sort((x, y) => (x.start_date < y.start_date ? 1 : -1));
  const setDate = (k) => (e) => {
    const v = e.currentTarget.value;
    setError("");
    setLook(null);
    setF((p) => {
      const n = { ...p, [k]: v };
      if (k === "start_date" && v && (!n.end_date || n.end_date < v)) n.end_date = v;
      if (!manualDays) n.days = String(L.daysInclusive(n.start_date, n.end_date) || "");
      return n;
    });
  };
  // The calendar can be turned on to another year without choosing a date in it.
  const [look, setLook] = useState(null); // { year, opens }
  const shownYear = look?.year ?? year;
  // On the calendar: one tap is the first day, a later one the last.
  const half = useRef(false);
  const tapDay = (d) => {
    setError("");
    const on = half.current && d > f.start_date;
    half.current = !on;
    const start = on ? f.start_date : d;
    setF((p) => ({ ...p, start_date: start, end_date: d, days: manualDays ? p.days : String(L.daysInclusive(start, d)) }));
  };
  const meta = [member.emp_no, L.rankLabel(member.rank), member.station].filter(Boolean).join(" · ");
  const first = member.full_name.split(" ")[0];
  return html`<${Modal} sheet label=${`Grant leave to ${member.full_name}`} maxWidth=${500} onClose=${onClose}>
    ${(close) => {
      const send = async (e) => {
        e.preventDefault();
        const row = { kind: L.GRANT_KIND, start_date: f.start_date, end_date: f.end_date, days: numOrNull(f.days) ?? 0, note: f.note };
        const msg = L.checkEntry(row);
        if (msg) return setError(msg);
        const clash = L.overlapping([...member.entries, ...waiting], row);
        if (clash && !(await askConfirm({
          title: "This overlaps other leave",
          body: `${first} already has departmental leave ${clash.waiting ? "waiting for approval " : ""}on some of these days (${L.fmtRange(clash.start_date, clash.end_date, true)}). Send this as well?`,
          confirmLabel: "Send anyway",
        }))) return;
        const after = b.left == null ? null : L.roundHalf(b.left - row.days);
        if (after != null && after < 0 && !(await askConfirm({
          title: "More than they have left",
          body: `${first} ${b.left < 0 ? `is already ${L.fmtDays(-b.left)} over on departmental leave for ${year}` : `has ${L.fmtDays(b.left)} of departmental leave left in ${year}`}${b.waiting ? `, counting ${L.fmtDays(b.waiting)} waiting for approval` : ""}. This puts them ${L.fmtDays(-after)} over. Send it anyway?`,
          confirmLabel: "Send anyway",
        }))) return;
        setBusy(true);
        setError("");
        try {
          await api.sendGrant(member.emp_no, row);
          showToast("Sent to the leave officer to approve");
          onSent();
          close();
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      };
      return html`
        <${ModalHead} onClose=${close}>
          <div class="lt-modal-title is-big"><${Split} text=${member.full_name} /></div>
        <div class="lt-meta">${meta}</div>
        <//>
        <div role="status">
          <${Balance} b=${{ ...b, kind: L.GRANT_KIND }} wide title=${`Departmental leave in ${year}`} waiting=${b.waiting}>
            ${b.allowed == null ? "No allowance set" : html`<b>${L.fmtNum(b.taken)}</b> taken`}${b.waiting ? html`, <b>${L.fmtNum(b.waiting)}</b> waiting for approval` : ""}
          <//>
        </div>
        <div class="lt-card"><${Calendar} key=${shownYear} entries=${onPlanner} year=${shownYear} pick=${picked} onDay=${tapDay}
          opens=${look?.opens} onYear=${(by) => setLook({ year: shownYear + by, opens: by > 0 ? 0 : 11 })} />
        <${PlannerKey} kinds=${KIND_LIST.filter((k) => k.key === L.GRANT_KIND)} waiting=${waiting.length > 0} pick />
        <p class="lt-hint">Tap the first day, then the last, or type the dates below.</p></div>
        ${inYear.length > 0 && html`<div class="lt-list">
          ${inYear.map((e) => html`<div key=${e.id}>
            <${EntryRow} e=${e} />
            ${!e.waiting && (rm.groups.entry[e.id] || []).length > 0 && html`<${EntryRemarks} rm=${rm} emp=${member.emp_no} e=${e} />`}
          </div>`)}
        </div>`}
        ${me?.role === "asupt" && html`<${MemberRemarks} rm=${rm} member=${member} hideEmpty />`}
        <form onSubmit=${send} novalidate class="lt-grantform">
          <div class="lt-row2">
            <${Field} label="First day"><input class="lt-input" type="date" value=${f.start_date} onInput=${setDate("start_date")} /><//>
            <${Field} label="Last day"><input class="lt-input" type="date" value=${f.end_date} min=${f.start_date} onInput=${setDate("end_date")} /><//>
          </div>
          <${Field} label="Days counted" hint=${manualDays
              ? html`Typed by hand. <button type="button" class="lt-link" onClick=${() => { setManualDays(false); setF((p) => ({ ...p, days: String(calDays || "") })); }}>Use ${calDays} calendar ${daysWord(calDays)}</button>`
              : "Worked out from the dates. Change it for half days or days that don't count."}>
            <${DaysInput} value=${f.days} onInput=${(e) => { const v = e.currentTarget.value; setManualDays(true); setError(""); setF((p) => ({ ...p, days: v })); }} />
          <//>
          <${Field} label="Note for the leave officer (optional)" hint=${`${me?.role === "supt" ? "For the leave officer." : "For the leave officer (the Superintendent can see it too)."} It isn't put on the member's record.`}>
            <textarea class="lt-input" maxlength="500" value=${f.note} onInput=${(e) => { const v = e.currentTarget.value; setF((p) => ({ ...p, note: v })); }} />
          <//>
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          <div class="lt-sheet-actions">
            <button type="button" class="lt-btn" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" disabled=${busy}>${busy ? html`<${Spinner} /> Sending…` : "Send to the leave officer"}</button>
          </div>
        </form>`;
    }}
  <//>`;
}

/* --------------------------------------- the Superintendent's overview */
/* Who's taking the most: every active member's sick and departmental leave
   in a year, in any order, by station or by rank. They grant departmental
   leave from here too, for the leave officer to approve; nothing else on a
   record can be changed. */
const OV_COLS = [
  { key: "name", label: "Member" },
  { key: "rank", label: "Rank", wide: true },
  { key: "station", label: "Station", wide: true },
  ...KIND_LIST.flatMap((k) => [
    { key: k.key, label: `${k.tab} days`, desk: k.tab, short: k.letter, num: true, cls: k.cls },
    { key: `${k.key}-spells`, label: `${k.tab} spells`, desk: "Spells", num: true, wide: true },
  ]),
  { key: `${L.GRANT_KIND}-left`, label: `${L.KINDS[L.GRANT_KIND].tab} days left`, desk: "Left", num: true, wide: true },
  { key: "total", label: "Total", num: true },
];
const sortDir = (key) => L.STAT_SORTS.find((s) => s.key === key)?.dir || 1;

function OverviewArea({ me }) {
  const cy = L.currentYear();
  const [members, setMembers] = useState(null);
  const [grants, setGrants] = useState(null);
  const [error, setError] = useState("");
  const [year, setYear] = useState(cy);
  const [sort, setSort] = useState({ key: "total", dir: -1 });
  const [q, setQ] = useState("");
  const [station, setStation] = useState("");
  const [by, setBy] = useState("station");
  const [open, setOpen] = useState(null);
  const [logOpen, setLogOpen] = useState(false);
  const [picking, setPicking] = useState(false); // choosing who to grant leave
  const [granting, setGranting] = useState(null); // an emp_no
  const [mine, setMine] = useState([]); // the grants they made themselves
  const [at, go] = useParts(["lt-members", "lt-groups", "lt-waiting"]);
  const load = async () => {
    setError("");
    try {
      const [m, g, own] = await Promise.all([api.overviewMembers(), api.listGrants(), api.myGrants().catch(() => [])]);
      setMembers(m);
      setGrants(g);
      setMine(own);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const active = useMemo(() => (members || []).filter((m) => m.active), [members]);
  const stations = useMemo(() => unique(active.map((m) => String(m.station || "").trim())).sort(), [active]);
  const years = useMemo(() => yearChoices([cy, cy - 1, cy - 2, ...active.flatMap((m) => L.yearsFor(m).filter((y) => y <= cy))], year), [active, year]);
  const stats = useMemo(() => L.leaveStats(active, year), [active, year]);
  const scope = station ? stats.filter((r) => String(r.m.station || "").trim() === station) : stats;
  const rows = L.sortStats(scope.filter((r) => L.matches(r.m, q)), sort.key, sort.dir);
  const sum = (f) => L.roundHalf(scope.reduce((n, r) => n + f(r), 0));
  const groups = L.groupStats(scope, by);
  const most = Math.max(1, ...groups.map((g) => g.perMember)); // the longest bar
  const sortBy = (key) => setSort((cur) => (cur.key === key ? { key, dir: -cur.dir } : { key, dir: sortDir(key) }));
  const member = open && (members || []).find((m) => m.emp_no === open);
  const [allMine, setAllMine] = useState(false);
  const decided = mine.filter((g) => g.status !== "pending");
  const grantTo = granting && forGrant(active.find((m) => m.emp_no === granting), grants);
  const download = () => {
    saveFile(`leave-overview-${year}${station ? "-" + station.toLowerCase().replace(/[^a-z0-9]+/g, "-") : ""}.csv`, "text/csv", L.statsCsv(rows, year));
    showToast("Downloaded");
  };
  return html`
    <main>
      <${Band} admin>
        <${StaffHead} me=${me} title="Division overview" more=${[
          { label: "Change log", onClick: () => setLogOpen(true) },
          { label: "Download as a spreadsheet", onClick: download, off: !rows.length },
        ]} />
      <//>
      <div class="lt-wrap lt-over">
      <${Section} aria-label="Month by month">
        <${SectionHead} title="Month by month" subtitle=${`Days taken in ${year}${station ? ` at ${station}` : ""}, in the month each spell starts`}
          right=${html`<${YearPick} value=${year} years=${years} onChange=${setYear} />`} />
        <${MonthChart} key=${year} members=${members && scope.map((r) => r.m)} year=${year} />
        <${Figures} items=${[
          { n: members ? scope.length : null, label: `active members${station ? ` at ${station}` : ""}` },
          ...KIND_LIST.map((k) => ({
            n: members ? sum((r) => r[k.key].taken) : null, cls: k.cls, label: k.short,
            sub: members ? `days in ${plural(scope.reduce((n, r) => n + r[k.key].spells, 0), "spell")}` : "days",
          })),
          { n: grants ? grants.length : null, label: "waiting for the leave officer" },
        ]} />
      <//>
      <${Section} id="lt-members" aria-label="Members">
        <${SectionHead} title=${`Leave taken in ${year}`} right=${html`<div class="lt-ov-actions">
          <button type="button" class="lt-btn is-primary is-sm in-dock" onClick=${() => setPicking(true)} disabled=${!grants}><${PlusIcon} size=${16} /> Grant leave</button>
          <button type="button" class="lt-link" onClick=${() => setLogOpen(true)}>Change log</button>
          <button type="button" class="lt-link" onClick=${download} disabled=${!rows.length}>Download as a spreadsheet</button>
        </div>`} />
        <div class="lt-ovbar">
          <${SearchBar} q=${q} setQ=${setQ} placeholder="Search by name, number or rank" />
          <select class="lt-input" aria-label="Station" value=${station} onChange=${(e) => setStation(e.currentTarget.value)}>
            <option value="">All stations</option>
            ${stations.map((s) => html`<option key=${s} value=${s}>${s}</option>`)}
          </select>
          <div class="lt-ovsort">
            <select class="lt-input" aria-label="Sort by" value=${sort.key} onChange=${(e) => { const key = e.currentTarget.value; setSort({ key, dir: sortDir(key) }); }}>
              ${L.STAT_SORTS.map((s) => html`<option key=${s.key} value=${s.key}>${s.label}</option>`)}
            </select>
            <button type="button" class="lt-icon-btn" aria-label=${`Reverse the order (now ${sort.dir < 0 ? "highest" : "lowest"} first)`}
              title="Reverse the order" onClick=${() => setSort((s) => ({ ...s, dir: -s.dir }))}>
              <${ChevronIcon} size=${15} dir=${sort.dir < 0 ? "down" : "up"} />
            </button>
          </div>
        </div>
        ${error && html`<div class="lt-error" role="alert">${error} <button type="button" class="lt-link" onClick=${load}>Try again</button></div>`}
        ${rows.length > 0 && html`<div class="lt-ohead">
          <span class="lt-opos" aria-hidden="true">#</span>
          ${OV_COLS.map((c) => html`<button key=${c.key} type="button" class=${cx("lt-th", `is-c-${c.key}`, c.num && "is-num", c.wide && "is-wide", c.short && "has-short", sort.key === c.key && "is-on")}
            onClick=${() => sortBy(c.key)} title=${c.label} aria-label=${`Sort by ${c.label.toLowerCase()}`} aria-pressed=${sort.key === c.key ? "true" : "false"}>
            <span class="is-long">${c.desk || c.label}</span>${c.short && html`<span class="is-short" aria-hidden="true">${c.short}</span>`}
            <${ChevronIcon} size=${11} dir=${sort.key === c.key && sort.dir < 0 ? "down" : "up"} />
          </button>`)}
        </div>`}
        ${members == null
          ? !error && html`<${SkeletonRows} label="Loading members" />`
          : rows.length
            ? html`<${GlideList} key=${year} order=${rows.map((r) => r.m.emp_no)}>${rows.map((r, i) => html`<${OverviewRow} key=${r.m.emp_no} r=${r} pos=${i + 1} sortKey=${sort.key} onOpen=${() => setOpen(r.m.emp_no)} />`)}<//>`
            : html`<div class="lt-empty">${q ? `No members match “${q}”.` : "No active members."}</div>`}
        ${members?.length > 0 && html`<p class="lt-note">
          ${plural(rows.length, "member")}, active only. Days taken in ${year}; a spell is one stretch of leave.
          Leave counts toward the year it starts in. Choose a member to see their leave.
        </p>`}
      <//>
      <div class="lt-ov-pair">
        <${Section} id="lt-groups">
          <${SectionHead} title=${by === "rank" ? "By rank" : "By station"} subtitle=${`Days taken in ${year}`}
            right=${html`<${SegToggle} small label="Group by" value=${by} onChange=${setBy} options=${[{ v: "station", l: "Station" }, { v: "rank", l: "Rank" }]} />`} />
          ${groups.length
            ? html`<div class="lt-groups" role="table" aria-label=${by === "rank" ? "Leave by rank" : "Leave by station"}>
                <div class="lt-group is-head" role="row">
                  <span role="columnheader">${by === "rank" ? "Rank" : "Station"}</span><span role="columnheader" class="is-wide">Members</span>
                  ${KIND_LIST.map((k) => html`<span key=${k.key} role="columnheader" class=${k.cls}>${k.tab}</span>`)}
                  <span role="columnheader">Total</span><span role="columnheader">Each</span>
                </div>
                ${groups.map((g) => html`<div key=${g.label} class="lt-group" role="row">
                  <span role="cell"><span class="lt-group-name">${g.label}</span><span class="lt-group-sub">${plural(g.members, "member")}</span></span>
                  <span role="cell" class="is-wide">${g.members}</span>
                  ${KIND_LIST.map((k) => html`<span key=${k.key} role="cell">${L.fmtNum(g[k.key])}</span>`)}
                  <span role="cell"><b>${L.fmtNum(g.total)}</b></span><span role="cell">${g.perMember.toFixed(1)}</span>
                  <span class="lt-meter" aria-hidden="true">${KIND_LIST.map((k) => g[k.key] > 0 && html`<i key=${k.key} class=${k.cls} style=${{ width: `${(g[k.key] / g.members / most) * 100}%` }} />`)}</span>
                </div>`)}
              </div>
              <p class="lt-hint">Each: average days per member, drawn as the bar, so a small station compares fairly with a large one.</p>`
            : html`<div class="lt-empty">${members ? "Nothing to show." : html`<${Spinner} />`}</div>`}
        <//>
        <${Section} id="lt-waiting" class="lt-panel">
          <${SectionHead} title="Waiting for the leave officer" subtitle="Departmental leave you or the Assistant Superintendents have granted, not yet approved" />
          ${grants == null
            ? !error && html`<div class="lt-empty"><${Spinner} /></div>`
            : grants.length
              ? html`<div class="lt-list">${grants.map((g) => html`<${GrantCard} key=${g.id} g=${g} mode=${g.granted_email === me.email ? "mine" : "view"} onDone=${load} />`)}</div>`
              : html`<div class="lt-empty">Nothing waiting.</div>`}
          ${decided.length > 0 && html`<div class="lt-own">
            <${SectionHead} title="Your grants, decided" subtitle="The newest first" />
            <div class="lt-list">${(allMine ? decided : decided.slice(0, 3)).map((g) => html`<${GrantCard} key=${g.id} g=${g} mode="mine" onDone=${load} />`)}</div>
            ${decided.length > 3 && !allMine && html`<button type="button" class="lt-btn is-block" onClick=${() => setAllMine(true)}>Show all ${decided.length}</button>`}
          </div>`}
        <//>
      </div>
      </div>
    </main>
    <${Dock} label="On this page" items=${[
      { id: "m", label: "Members", icon: html`<${PeopleIcon} size=${21} />`, on: at === "lt-members", onClick: () => go("lt-members") },
      { id: "g", label: "Totals", icon: html`<${BarsIcon} size=${19} />`, on: at === "lt-groups", onClick: () => go("lt-groups") },
      { id: "w", label: "Waiting", icon: html`<${InboxIcon} size=${21} />`, on: at === "lt-waiting", badge: grants?.length, onClick: () => go("lt-waiting") },
      { id: "n", label: "Grant leave", short: "Grant", main: true, icon: html`<${PlusIcon} size=${22} />`, onClick: () => grants && setPicking(true) },
    ]} />
    ${member && html`<${ViewSheet} member=${member} initialYear=${year} pending=${(grants || []).filter((g) => g.emp_no === member.emp_no)}
        onGrant=${member.active && grants ? () => setGranting(member.emp_no) : null} onClose=${() => setOpen(null)} />`}
    ${picking && html`<${GrantPicker} members=${active.map((m) => forGrant(m, grants))} onClose=${() => setPicking(false)}
        onPick=${setGranting} />`}
    ${grantTo && html`<${GrantSheet} member=${grantTo} onClose=${() => setGranting(null)} onSent=${() => { setPicking(false); load(); }} />`}
    ${logOpen && html`<${LogDialog} onClose=${() => setLogOpen(false)} />`}`;
}

/* The Division's year as twelve columns, sick on departmental, to the same
   scale. Point at or tap a month for its figures; it opens on the busiest. */
function MonthChart({ members, year }) {
  const months = useMemo(() => L.monthTotals(members, year), [members, year]);
  const top = Math.max(...months.map((m) => m.total));
  const [picked, setPicked] = useState(null);
  const i = picked ?? Math.max(0, months.findIndex((m) => m.total === top));
  const says = (m) => KIND_LIST.map((k) => `${L.fmtNum(m[k.key])} ${k.short.toLowerCase()}`).join(", ");
  if (!members) return html`<div class="lt-months is-loading" aria-hidden="true" />`;
  if (!top) return html`<div class="lt-empty">No leave recorded in ${year}.</div>`;
  return html`<div class="lt-card lt-monthcard">
    <div class="lt-monthsay"><b><${Digits} value=${L.fmtNum(months[i].total)} /></b><${Swap} k=${i}><b>${daysWord(months[i].total)} in ${L.MONTH_NAMES[i]}</b>
      <small>${says(months[i])}${picked == null ? " · the busiest month" : ""}</small><//></div>
    <div class="lt-months" role="group" aria-label=${`Days of leave by month, ${year}`}>
      ${months.map((m, x) => html`<button key=${m.name} type="button" class=${x === i ? "is-on" : ""} aria-pressed=${x === i ? "true" : "false"}
        aria-label=${`${L.MONTH_NAMES[x]}: ${says(m)}, ${L.fmtDays(m.total)} in all`} style=${{ "--i": x }}
        onClick=${() => setPicked(x)} onPointerEnter=${(e) => e.pointerType === "mouse" && setPicked(x)}>
        <span class="lt-month-bar">${KIND_LIST.map((k) => m[k.key] > 0 && html`<i key=${k.key} class=${k.cls} style=${{ height: `${(m[k.key] / top) * 100}%` }} />`)}</span>
        <span class="lt-month-name">${m.name[0]}<span>${m.name.slice(1)}</span></span>
      </button>`)}
    </div>
    <${PlannerKey} />
  </div>`;
}

function OverviewRow({ r, pos, sortKey, onOpen }) {
  const m = r.m;
  const rank = L.rankLabel(m.rank);
  const spells = KIND_LIST.map((k) => r[k.key].spells && plural(r[k.key].spells, `${k.short.toLowerCase()} spell`)).filter(Boolean).join(", ");
  const cell = (key, v, cls) => html`<span class=${cx("lt-ocell", `is-c-${key}`, sortKey === key && "is-on", cls)}>${v}</span>`;
  const left = r[L.GRANT_KIND].left;
  return html`<button type="button" class="lt-orow" data-k=${m.emp_no} style=${{ "--i": Math.min(pos, 12) }} onClick=${onOpen}>
    <span class="lt-opos">${pos}</span>
    <span class="lt-ocell is-c-name">
      <span class="lt-member-name">${m.full_name}</span>
      <span class="lt-member-sub is-phone">${[rank, m.station, spells].filter(Boolean).join(" · ") || m.emp_no}</span>
      <span class="lt-member-sub is-desk">${m.emp_no}${m.roll_order ? ` · No. ${m.roll_order}` : ""}</span>
    </span>
    ${cell("rank", rank || "–", "is-wide is-text")}
    ${cell("station", m.station || "–", "is-wide is-text")}
    ${KIND_LIST.map((k) => html`
      ${cell(k.key, L.fmtNum(r[k.key].taken), `is-num ${k.cls}`)}
      ${cell(`${k.key}-spells`, r[k.key].spells, "is-num is-wide")}`)}
    ${cell(`${L.GRANT_KIND}-left`, fig(left), cx("is-num is-wide", r[L.GRANT_KIND].over && "is-over"))}
    ${cell("total", html`<b>${L.fmtNum(r.total)}</b>`, "is-num")}
    <span class="sr-only">${KIND_LIST.map((k) => `${k.short}: ${L.fmtDays(r[k.key].taken)}`).join(", ")}; total ${L.fmtDays(r.total)}</span>
  </button>`;
}

/* One member's record (the Superintendent): to read, and to grant them
   departmental leave from. */
function ViewSheet({ member, initialYear, pending = [], onGrant, onClose }) {
  const [year, setYear] = useState(initialYear);
  const rm = useRemarks(member.emp_no);
  const years = useMemo(() => yearChoices(L.yearsFor(member), year), [member, year]);
  const sum = L.summarise(member, year);
  const waiting = asWaiting(pending.filter((g) => L.yearOf(g.start_date) === year));
  const joined = L.joinYear(member.emp_no);
  const meta = [member.emp_no, L.rankLabel(member.rank), member.station, joined && `Joined ${joined}`].filter(Boolean).join(" · ");
  return html`<${Modal} sheet label=${member.full_name} maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} onClose=${close}>
        <div class="lt-modal-title is-big"><${Split} text=${member.full_name} /></div>
        <div class="lt-meta">${meta}</div>
      <//>
      <${UpdatedLine} iso=${member.updated_at} />
      ${onGrant && html`<button type="button" class="lt-btn is-primary is-block" onClick=${onGrant}><${PlusIcon} size=${18} /> Grant departmental leave</button>`}
      <div class="lt-inline">
        <h2 class="lt-head-title">Leave in ${year}</h2>
        <${YearPick} value=${year} years=${years} onChange=${setYear} />
      </div>
      <div key=${year} class="lt-swap">
        <${Balances} sum=${sum} name=${member.full_name} pending=${waiting} />
        <div class="lt-card"><${Calendar} entries=${[...member.entries, ...waiting]} year=${year} />
          ${waiting.length > 0 && html`<${PlannerKey} waiting />`}</div>
        ${waiting.length > 0 && html`<div class="lt-list">${waiting.map((e) => html`<div key=${e.id}><${EntryRow} e=${e} /></div>`)}</div>`}
        ${sum.entries.length
          ? html`<div class="lt-list">${sum.entries.map((e) => html`<${FoldRow} key=${e.id}>
              <${EntryRow} e=${e} /><${EntryRemarks} rm=${rm} emp=${member.emp_no} e=${e} /><//>`)}</div>`
          : html`<div class="lt-empty">No leave recorded in ${year}.</div>`}
      </div>
      <${MemberRemarks} rm=${rm} member=${member} />
      <p class="lt-note">Leave you grant waits for the leave officer to approve. Only the leave officer changes a record.</p>
    `}
  <//>`;
}

/* =============================================================== app */
function App() {
  const route = useRoute();
  const [pref, setPref] = useTheme();
  const [record, setRecord] = useState(null);
  // #me with no record in memory (a reload, a bookmark): back to the lookup,
  // without leaving an extra step in the browser's history.
  useEffect(() => {
    if (route === "me" && !record) location.replace("#");
  }, [route, record]);
  const showRecord = (rec) => {
    setRecord(rec);
    if (location.hash === "#me") return window.scrollTo(0, 0);
    location.hash = "me";
    // Mark the step this app added, so "Check another number" can step back
    // through it rather than out of the site.
    history.replaceState({ lt: "me" }, "");
  };
  const back = () => {
    if (history.state?.lt === "me") history.back();
    else location.replace("#");
  };
  let view;
  if (route === "admin") view = html`<${AdminView} key="admin" />`;
  else if (route === "me" && record) view = html`<${RecordView} key=${"rec" + record.emp_no} record=${record} onBack=${back} onUpdate=${setRecord} />`;
  else view = html`<${LookupView} key="lookup" onFound=${showRecord} />`;
  return html`
    <${Header} route=${route === "me" && !record ? "" : route} />
    ${view}
    <${Footer} pref=${pref} setPref=${setPref} />
    <${ToastHost} />
    <${SheetHost} />
    <${PasswordHost} />
    <${ConfirmHost} />`;
}

render(html`<${App} />`, document.getElementById("app"));
