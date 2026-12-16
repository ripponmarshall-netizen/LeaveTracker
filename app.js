/* app.js — Leave Tracker screens.
   #        a member types their employment number
   #me      their record: what's left, what's taken, when it was updated
   #admin   staff sign in: the leave officer keeps the records, Assistant
            Superintendents grant departmental leave for the leave officer
            to approve, and the Superintendent sees everything read only
   Phones get one column; from 960px wide the record and the officer's
   area spread out into columns (styles.css), and a member's sheet opens as
   a panel from the right instead of rising from the bottom. */
import {
  html, render, useState, useEffect, useRef, useMemo,
  Card, SectionHead, SegToggle, AnimatedNumber, Collapse, Ring, AnimatedRow, Modal, ModalHead,
  Field, Switch, Spinner, showToast, ToastHost, askConfirm, ConfirmHost, cx,
  LockIcon, XIcon, SearchIcon, PlusIcon, ArrowLeftIcon, LogoutIcon, RefreshIcon, CalendarIcon,
  ClockIcon, ShieldIcon, CheckIcon, TrashIcon, UploadIcon, DownloadIcon, ChevronIcon, MarkIcon, EyeIcon, EyeOffIcon, HistoryIcon,
  RemarkIcon,
} from "./ui.js";
import { createContext, useContext } from "./vendor/preact-htm.js";
import * as L from "./logic.js";
import { api, DEMO, DEMO_PASSWORD, DEMO_ACCOUNTS } from "./data.js";

const CFG = window.LT_CONFIG || {};
const CONTACT = CFG.contact || "the Divisional leave officer";
const VERSION = "2.10";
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
    <span role="button" tabindex="0" class="lt-empprefix" title="Tap to switch between JFB and ENO (civilian staff)"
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
      }}>${prefix}</span>
    <input id=${id} ref=${ref} class=${cx("lt-input", big ? "lt-empno" : "mono")} value=${digits}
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
  return html`<input class="lt-input mono" type="text" inputmode="decimal" autocomplete="off" spellcheck=${false} ...${props} />`;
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
  document.getElementById("theme-color-meta")?.setAttribute("content", t === "light" ? "#f5f5f4" : "#09090b");
}
function useTheme() {
  const [pref, setPref] = useState(() => localStorage.getItem("lt:theme") || "auto");
  useEffect(() => {
    applyTheme(pref);
    localStorage.setItem("lt:theme", pref);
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
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  return html`<header class=${cx("lt-header", scrolled && "is-scrolled")} data-route=${route || "lookup"}>
    <div class="lt-header-inner">
      <a class="lt-brand" href="#" aria-label="Portland Division Leave Tracker, check your leave">
        <span class="lt-mark" aria-hidden="true"><${MarkIcon} size=${19} /></span>
        <span class="lt-header-title">
          <span class="lt-header-name">Leave Tracker</span>
          <span class="lt-header-sub">Portland Division</span>
        </span>
      </a>
      ${route === "admin"
        ? html`<a class="lt-head-btn" href="#" aria-label="Close and go back to leave lookup"><${XIcon} /><span>Close</span></a>`
        : html`<a class="lt-head-btn" href="#admin" aria-label="Staff sign in"><${LockIcon} size=${17} /><span>Staff sign in</span></a>`}
    </div>
  </header>`;
}

function Footer({ pref, setPref }) {
  return html`<footer class="lt-footer">
    <div>Questions about your record? Speak to ${CONTACT}.</div>
    <div style="margin:12px 0 8px">
      <${SegToggle} small label="Theme" value=${pref} onChange=${setPref}
        options=${[{ v: "auto", l: "Auto" }, { v: "light", l: "Light" }, { v: "dark", l: "Dark" }]} />
    </div>
    <div>${CREDIT}</div>
    <div>Portland Division Leave Tracker v${VERSION} · <a class="lt-link" href="#admin">Staff sign in</a></div>
  </footer>`;
}

function DemoBanner({ admin }) {
  if (!DEMO) return null;
  return html`<div class="lt-banner" role="note">
    <span class="lt-banner-mark" aria-hidden="true" />
    <div>
      <strong>Demo.</strong> Made-up members, saved on this device only.
      ${admin
        ? html` Sign in with the password <strong>${DEMO_PASSWORD}</strong> as <strong>${DEMO_ACCOUNTS.officer}</strong> (leave officer),${" "}
            <strong>${DEMO_ACCOUNTS.asupt}</strong> (Assistant Superintendent) or <strong>${DEMO_ACCOUNTS.supt}</strong> (Superintendent).`
        : html` Try employment number <strong>JFB12034</strong>.`}
      ${" "}Add the API address to <code>config.js</code> to go live.
    </div>
  </div>`;
}

/* ============================================================ lookup */
function LookupView({ onFound }) {
  // Only the digits are typed; JFB is shown in front of the box.
  const [emp, setEmp] = useState(() => L.empDigits(localStorage.getItem("lt:emp") || ""));
  // Remembered by default on phones and tablets (someone's own), not on a
  // computer, which may be shared at the station. Either way it's a choice.
  const [remember, setRemember] = useState(() => {
    const saved = localStorage.getItem("lt:remember");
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
    localStorage.setItem("lt:remember", on ? "1" : "0");
    // Switching it off forgets the number now, not at the next lookup.
    if (!on) localStorage.removeItem("lt:emp");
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
      if (remember) localStorage.setItem("lt:emp", n);
      else localStorage.removeItem("lt:emp");
      inputRef.current?.blur();
      onFound(rec);
    } catch (err) {
      fail(err.message);
    } finally {
      setBusy(false);
    }
  };
  return html`<main class="lt-page lt-view is-lookup">
    <${DemoBanner} />
    <${Card} class="lt-hero">
      <div class="lt-hero-mark" aria-hidden="true"><${MarkIcon} size=${38} /></div>
      <div class="lt-unit">Portland Division</div>
      <h1 class="lt-hero-title">Check your leave</h1>
      <p>Enter your employment number to see your sick and departmental leave, and when your record was last updated.</p>
      <form onSubmit=${submit} novalidate>
        <label class="sr-only" for="emp">Employment number, the digits after JFB or ENO</label>
        <div ref=${boxRef}>
          <${EmpNoInput} big id="emp" inputRef=${inputRef} value=${emp} placeholder="00000"
            onInput=${(v) => { setEmp(v); if (error) setError(""); }}
            enterkeyhint="search" aria-invalid=${error ? "true" : "false"}
            aria-describedby=${error ? "emp-error" : undefined} />
        </div>
        ${error && html`<div id="emp-error" class="lt-error" role="alert" style="margin-top:10px">${error}</div>`}
        <button type="submit" class="lt-btn is-accent is-lg is-block" style="margin-top:12px" disabled=${busy}>
          ${busy ? html`<${Spinner} /> Checking…` : "Check my leave"}
        </button>
        <label class="lt-remember">
          <span>Remember my number on this device</span>
          <input type="checkbox" class="lt-switch" checked=${remember} onChange=${(e) => toggleRemember(e.currentTarget.checked)} />
        </label>
      </form>
    <//>
    <${Card} class="lt-facts">
      <${Fact} icon=${CalendarIcon} title="Sick and departmental leave"
        text="Days allowed, taken and left, for this year and the years before." />
      <${Fact} icon=${ClockIcon} title="When it was last updated"
        text="Your record shows the date and time the leave officer last changed it." />
      <${Fact} icon=${ShieldIcon} title="Kept by the leave officer"
        text=${`Only ${CONTACT} can change records. If something looks wrong, speak to them.`} />
    <//>
  </main>`;
}

function Fact({ icon: Icon, title, text }) {
  return html`<div class="lt-fact">
    <span class="lt-fact-icon" aria-hidden="true"><${Icon} size=${17} /></span>
    <div><div class="lt-fact-title">${title}</div><div class="lt-fact-text">${text}</div></div>
  </div>`;
}

/* ============================================================ record */
function UpdatedLine({ iso, onRefresh, busy }) {
  const stale = !!iso && L.isStale(iso);
  const ago = iso ? cap(L.fmtAgo(iso)) : "";
  return html`<div class="lt-updated">
    <span class=${cx("lt-dot", (stale || !iso) && "is-stale")} aria-hidden="true" />
    <div style="flex:1;min-width:0">
      ${iso
        ? html`<div>Updated <strong>${L.fmtStamp(iso)}</strong></div>
            <div class="lt-faint" style="font-size:12px;margin-top:1px">${stale ? `${ago}: recent leave may not be on it yet.` : ago}</div>`
        : html`<div>Not updated yet</div>`}
    </div>
    ${onRefresh && html`<button type="button" class="lt-icon-btn is-sm" aria-label="Check for updates" title="Check for updates"
      onClick=${onRefresh} disabled=${busy}>${busy ? html`<${Spinner} />` : html`<${RefreshIcon} size=${16} />`}</button>`}
  </div>`;
}

function BalanceTile({ b, year, compact }) {
  const kind = L.KINDS[b.kind];
  const has = b.allowed != null;
  const big = has ? Math.abs(b.left) : b.taken;
  const unit = !has ? `${daysWord(b.taken)} taken` : b.over ? `${daysWord(b.left)} over` : `${daysWord(b.left)} left`;
  return html`<div class=${cx("lt-balance", kindCls(b.kind), compact && "is-compact")}>
    <span key=${year} class="lt-sheen" aria-hidden="true" />
    <div class="lt-balance-top">
      <span class="lt-balance-name">${kind.short}</span>
      <${Ring} value=${b.used} size=${compact ? 24 : 30} />
    </div>
    <div class=${cx("lt-balance-big", b.over && "is-over")}>
      <${AnimatedNumber} value=${big} from=${0} format=${L.fmtNum} />
    </div>
    <div class="lt-balance-unit">${unit}</div>
    <div class="lt-balance-foot">
      ${has ? html`<b class="mono">${L.fmtNum(b.taken)}</b> of ${L.fmtNum(b.allowed)} used` : `No allowance set`}
    </div>
  </div>`;
}

function Balances({ sum, year, compact }) {
  return html`<div class="lt-balances" style=${{ "--n": sum.kinds.length }}>
    ${sum.kinds.map((b) => html`<${BalanceTile} key=${b.kind} b=${b} year=${year} compact=${compact} />`)}
  </div>`;
}

function EntryRow({ e, withYear, onClick }) {
  const Tag = onClick ? "button" : "div";
  return html`<${Tag} type=${onClick ? "button" : undefined} class="lt-entry" onClick=${onClick}>
    <span class=${cx("lt-entry-mark", kindCls(e.kind))} aria-hidden="true" />
    <span class="lt-entry-main">
      <span class="lt-entry-title">
        ${L.KINDS[e.kind]?.label || "Leave"}
        ${e.kind === "sick" && e.certified && html`<span class="lt-tag"><${CheckIcon} size=${10} /> Medical cert.</span>`}
      </span>
      <span class="lt-entry-sub">${L.fmtRange(e.start_date, e.end_date, withYear)}</span>
      ${e.note && html`<span class="lt-entry-note">${e.note}</span>`}
    </span>
    <span class="lt-entry-days mono">${L.fmtNum(e.days)}<small>${daysWord(e.days)}</small></span>
  <//>`;
}

/* The years a record's year switch offers: the newest few, always
   including the one being shown. */
function yearChoices(list, shown, max = 4) {
  const ys = [...new Set(list)].sort((a, b) => b - a);
  const top = ys.slice(0, ys.includes(shown) ? max : max - 1);
  if (!top.includes(shown)) top.push(shown);
  return top.sort((a, b) => b - a);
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
  useEffect(() => setFilter("all"), [year]);
  const refresh = async () => {
    setBusy(true);
    try {
      const rec = await api.lookup(record.emp_no);
      if (!rec) {
        showToast("This record is no longer available.");
        return onBack();
      }
      const changed = rec.updated_at !== record.updated_at;
      onUpdate(rec);
      showToast(changed ? "Record updated" : "Already up to date");
    } catch (e) {
      showToast(e.message);
    } finally {
      setBusy(false);
    }
  };
  const joined = L.joinYear(record.emp_no);
  const meta = [`Emp. No. ${record.emp_no}`, L.rankLabel(record.rank), record.station, joined && `Joined ${joined}`].filter(Boolean).join(" · ");
  return html`<main class="lt-page lt-view is-record">
    <${DemoBanner} />
    <${Card} class="lt-area-person">
      <div class="lt-person">
        <span class="lt-avatar" aria-hidden="true">${L.initials(record.full_name)}</span>
        <div style="min-width:0">
          <h1 class="lt-name">${record.full_name}</h1>
          <div class="lt-meta">${meta}</div>
        </div>
      </div>
      <${UpdatedLine} iso=${record.updated_at} onRefresh=${refresh} busy=${busy} />
    <//>
    <${Card} class="lt-area-balance">
      <${SectionHead} title="Your balance" subtitle=${`Leave in ${year}`}
        right=${years.length > 1 && html`<${SegToggle} small label="Year" value=${year} onChange=${setYear}
          options=${years.map((y) => ({ v: y, l: String(y) }))} />`} />
      <${Balances} sum=${sum} year=${year} />
    <//>
    <${Card} class="lt-area-leave">
      <${SectionHead} title=${`Leave taken in ${year}`}
        subtitle=${sum.entries.length ? plural(sum.entries.length, "entry", "entries") : null} />
      ${kindsThisYear.length > 1 && html`<div style="margin:-4px 0 6px">
        <${SegToggle} small full label="Show" value=${showing} onChange=${setFilter}
          options=${[{ v: "all", l: "All" }, ...kindsThisYear.map((k) => ({ v: k.key, l: k.short }))]} />
      </div>`}
      ${shown.length
        ? html`<div class="lt-list" key=${year + showing}>
            ${shown.map((e, i) => html`<${AnimatedRow} key=${e.id} index=${i}><${EntryRow} e=${e} /><//>`)}
          </div>`
        : html`<div class="lt-empty">No leave recorded in ${year}.</div>`}
    <//>
    <div class="lt-area-back">
      <button type="button" class="lt-btn is-block" onClick=${onBack}><${ArrowLeftIcon} /> Check another number</button>
      <p class="lt-hint">Leave counts toward the year it starts in. Something not right? Speak to ${CONTACT}.</p>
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
  ...KIND_LIST.map((k) => ({ key: k.key, label: `${k.tab} left`, dir: 1, num: true })),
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
  const searchRef = useRef(null);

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
    if (!user) return;
    api.whoAmI().then(setMe, (e) => {
      setMe(false);
      setLoadErr(e.message);
    });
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
      showToast(e.message);
    }
  };
  const openSheet = (emp, tab = "leave") => {
    setJump(null);
    setSheet({ emp, tab });
  };

  if (user === undefined || (user && me === null && !loadErr))
    return html`<main class="lt-page lt-view"><${Card}><div class="lt-empty"><${Spinner} /></div><//></main>`;
  if (!user) return html`<${SignIn} />`;
  if (!me) return html`<${NotAdmin} user=${user} error=${loadErr} />`;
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
  const yearOpts = [cy + 1, cy, cy - 1].map((y) => ({ v: y, l: String(y) }));
  const sortBy = (s) => setSort((cur) => (cur.key === s.key ? { key: s.key, dir: -cur.dir } : { key: s.key, dir: s.dir }));

  return html`<${MeContext.Provider} value=${me}>
    <main class="lt-page lt-view is-admin">
      <${DemoBanner} admin />
      <${Card} class="lt-admin-side">
        <${StaffHead} me=${me} title="Leave records" />
        <div class="lt-inline">
          <span class="label">Totals for</span>
          <${SegToggle} small label="Year" value=${year} onChange=${setYear} options=${yearOpts} />
        </div>
        <div class="lt-stats" style=${{ "--n": KIND_LIST.length + 1 }}>
          <div class="lt-stat"><div class="lt-stat-num"><${AnimatedNumber} value=${active.length} from=${0} format=${(n) => String(Math.round(n))} /></div>
            <div class="lt-stat-label">Active members</div></div>
          ${KIND_LIST.map((k) => html`<div key=${k.key} class=${cx("lt-stat", k.cls)}>
            <div class="lt-stat-num"><${AnimatedNumber} value=${totals[k.key]} from=${0} format=${L.fmtNum} /></div>
            <div class="lt-stat-label">${k.tab} days taken</div></div>`)}
        </div>
        ${grants?.length > 0 && html`<${ApprovalsButton} grants=${grants} onClick=${() => setApproving(true)} />`}
        <div class="lt-actions">
          <button type="button" class="lt-btn is-accent is-add" onClick=${() => setAdding(true)}><${PlusIcon} /> Add member</button>
          <button type="button" class="lt-btn is-rank" onClick=${() => setRankDlg(true)} disabled=${!table}><${CalendarIcon} size=${17} /> Rank allowances</button>
          <button type="button" class="lt-btn is-sm is-imp" onClick=${() => setImporting(true)} disabled=${members == null}><${UploadIcon} /> Import members</button>
          <button type="button" class="lt-btn is-sm is-dl" onClick=${() => setDownloading(true)} disabled=${!members?.length}><${DownloadIcon} /> Download</button>
          <button type="button" class="lt-btn is-sm is-log" onClick=${() => setLogOpen(true)}><${HistoryIcon} /> Change log</button>
          <button type="button" class="lt-btn is-sm is-apr" onClick=${() => setApproving(true)}>
            <${CheckIcon} size=${14} /> Approvals${grants?.length ? html` <span class="lt-count mono">${grants.length}</span>` : ""}</button>
        </div>
        ${tableErr && html`<div class="lt-error" style="margin-top:10px">Rank allowances couldn't load (${tableErr}). Reload to try again.</div>`}
      <//>
      <${Card} class="is-flush lt-admin-main">
        <div class="lt-listbar">
          <label class="lt-search">
            <span class="sr-only">Search members</span>
            <${SearchIcon} />
            <input ref=${searchRef} class="lt-input" type="search" placeholder="Search by name, number, rank or station" value=${q}
              onInput=${(e) => setQ(e.currentTarget.value)} autocomplete="off" />
            ${!q && html`<kbd class="lt-kbd" aria-hidden="true">/</kbd>`}
          </label>
          <button type="button" class="lt-icon-btn" aria-label="Reload" title="Reload" onClick=${() => { setMembers(null); reload(); }}><${RefreshIcon} /></button>
        </div>
        ${loadErr && html`<div class="lt-error" style="padding:0 18px 12px">${loadErr}</div>`}
        ${list.length > 0 && html`<div class="lt-thead">
          ${SORTS.map((s) => html`<button key=${s.key} type="button" class=${cx("lt-th", `is-${s.key}`, s.num && "is-num", sort.key === s.key && "is-on")}
            onClick=${() => sortBy(s)} aria-label=${`Sort by ${s.aria || s.label.toLowerCase()}`}
            aria-pressed=${sort.key === s.key ? "true" : "false"}>
            <span>${s.label}</span><${ChevronIcon} size=${11} dir=${sort.key === s.key && sort.dir < 0 ? "down" : "up"} />
          </button>`)}
        </div>`}
        ${members == null && !loadErr
          ? html`<div aria-label="Loading members">${[0, 1, 2, 3].map((i) => html`<div key=${i} class="lt-skel"><i class="is-round" /><div style="flex:1;display:grid;gap:8px"><i style="width:55%" /><i style="width:35%" /></div></div>`)}</div>`
          : list.length
            ? html`<div class="lt-list">
                ${list.map((m, i) => html`<${AnimatedRow} key=${m.emp_no} index=${i}>
                  <${MemberRow} m=${m} year=${year} onOpen=${() => openSheet(m.emp_no)} /><//>`)}
              </div>`
            : members && html`<div class="lt-empty" style="padding-bottom:22px">
                ${q ? `No members match “${q}”.` : "No members yet. Add the first one with Add member."}
              </div>`}
        ${members?.length > 0 && html`<div class="lt-list-foot">
          ${q ? `${list.length} of ${plural(members.length, "member")}` : plural(members.length, "member")}
          <span class="lt-legend"> · Days left in ${year}: S sick, D departmental</span>
          <span> · Members see their record with their employment number; every change moves the date they see.</span>
        </div>`}
      <//>
    </main>
    ${sheetMember && html`<${MemberSheet} key=${"sheet"} member=${sheetMember} initialYear=${year} initialTab=${sheet.tab}
        jump=${jump} leaving=${leaving} table=${table || {}}
        onClose=${() => { setSheet(null); setJump(null); }}
        onAddLeave=${(y) => setEntry({ emp: sheetMember.emp_no, entry: null, year: y })}
        onEditLeave=${(e) => setEntry({ emp: sheetMember.emp_no, entry: e, year: L.yearOf(e.start_date) })}
        onChanged=${(newEmp) => refreshOne(sheet.emp, newEmp || sheet.emp)}
        onDeleted=${(emp) => setMembers((l) => (l || []).filter((m) => m.emp_no !== emp))} />`}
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
          setTimeout(() => { refreshOne(entry.emp).then(() => setLeaving((l) => l.filter((x) => x !== id))); }, 240);
        }} />`}
    ${adding && html`<${Modal} label="Add member" maxWidth=${440} onClose=${() => setAdding(false)}>
        ${(close) => html`
          <${ModalHead} title="Add member" sub="They'll be able to check their leave right away." onClose=${close} />
          <${MemberForm} onCancel=${close} onSaved=${async (emp) => {
            close();
            await refreshOne(emp);
            openSheet(emp, "allowance");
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

function MemberRow({ m, year, onOpen }) {
  const s = L.summarise(m, year);
  const rank = L.rankLabel(m.rank);
  const stale = !!m.updated_at && L.isStale(m.updated_at);
  const pill = (b) => {
    const k = L.KINDS[b.kind];
    const says = b.left == null ? `${k.short}: no allowance set` : b.over ? `${k.short}: ${L.fmtDays(-b.left)} over` : `${k.short}: ${L.fmtDays(b.left)} left`;
    return html`<span key=${b.kind} class=${cx("lt-pill", k.cls, b.over && "is-over", b.left == null && "is-none")} title=${says}>
      <small aria-hidden="true">${k.letter}</small><span aria-hidden="true">${b.left == null ? "–" : L.fmtNum(b.left)}</span>
      <span class="sr-only">${says}</span></span>`;
  };
  return html`<button type="button" class=${cx("lt-member", !m.active && "is-inactive")} onClick=${onOpen}>
    <span class="lt-avatar" aria-hidden="true">${L.initials(m.full_name)}</span>
    <span class="lt-member-main">
      <span class="lt-member-name">${m.full_name}</span>
      <span class="lt-member-sub is-phone">${[m.emp_no, rank, m.station, !m.active && "Inactive"].filter(Boolean).join(" · ")}</span>
      <span class="lt-member-sub is-desk">${m.emp_no}${m.roll_order ? ` · No. ${m.roll_order}` : ""}${m.active ? "" : " · Inactive"}</span>
    </span>
    <span class="lt-cell is-rank">${rank || "–"}</span>
    <span class="lt-cell is-station">${m.station || "–"}</span>
    <span class="lt-pills">${s.kinds.map(pill)}</span>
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
  return html`<main class="lt-page lt-view is-lookup">
    <${DemoBanner} admin />
    <${Card} class="lt-hero">
      <div class="lt-hero-mark is-sm" aria-hidden="true"><${LockIcon} size=${26} /></div>
      <div class="lt-unit">Staff</div>
      <h1 class="lt-hero-title">Sign in</h1>
      <p>For the leave officer, the Assistant Superintendents and the Superintendent.</p>
      <form onSubmit=${submit} novalidate style="text-align:left">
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
        ${error && html`<div class="lt-error" role="alert" style="margin-bottom:10px">${error}</div>`}
        <button type="submit" class="lt-btn is-accent is-lg is-block" disabled=${busy}>${busy ? html`<${Spinner} /> Signing in…` : "Sign in"}</button>
      </form>
    <//>
    <div class="lt-center"><a class="lt-btn" href="#"><${ArrowLeftIcon} /> Back to leave lookup</a></div>
  </main>`;
}

function NotAdmin({ user, error }) {
  return html`<main class="lt-page lt-view is-lookup">
    <${Card}>
      <${SectionHead} title="This account can't be used here" subtitle=${`Signed in as ${user.email}`} />
      <p class="lt-muted" style="font-size:14px;line-height:1.5;margin:0 0 14px">
        ${error || "This account has no part in the Leave Tracker. If you should have access, ask whoever set up the app to give it one."}
      </p>
      <button type="button" class="lt-btn is-block" onClick=${() => api.signOut()}><${LogoutIcon} /> Sign out</button>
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
        <div class="lt-person">
          <span class="lt-avatar is-md" aria-hidden="true">${L.initials(member.full_name)}</span>
          <div style="min-width:0">
            <div class="lt-modal-title">${member.full_name}</div>
            <div class="lt-meta">${meta}</div>
          </div>
        </div>
      <//>
      <${UpdatedLine} iso=${member.updated_at} />
      <div style="margin:14px 0 12px">
        <${SegToggle} full label="Section" value=${tab} onChange=${setTab}
          options=${[{ v: "leave", l: "Leave" }, { v: "allowance", l: "Allowance" }, { v: "details", l: "Details" }, { v: "history", l: "History" }]} />
      </div>
      ${(tab === "leave" || tab === "allowance") && html`<div class="lt-inline">
        <span class="label">Year</span>
        <${SegToggle} small label="Year" value=${year} onChange=${setYear} options=${years.map((y) => ({ v: y, l: String(y) }))} />
      </div>`}
      ${tab === "leave" && html`<div key=${"l" + year} class="lt-swap">
        <${Balances} sum=${sum} year=${year} compact />
        <button type="button" class="lt-btn is-accent is-block" style="margin:14px 0 4px" onClick=${() => onAddLeave(year)}>
          <${PlusIcon} /> Add leave
        </button>
        ${sum.entries.length
          ? html`<div class="lt-list">${sum.entries.map((e, i) => html`<${AnimatedRow} key=${e.id} index=${i} leaving=${leaving.includes(e.id)}>
              <${EntryRow} e=${e} withYear onClick=${() => onEditLeave(e)} />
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
    Use the ${rank} allowance: <b class="mono">${allowanceText(usual)}</b>
  </button>`;
  return html`<form onSubmit=${save} novalidate>
    ${promoted && html`<p class="lt-promo" role="status">
      <b>New rank: ${rank.endsWith(".") ? rank : `${rank}.`}</b>${" "}
      ${!usual
        ? `No ${rank} allowance is set yet. Add it under Rank allowances, or type theirs below.`
        : same
          ? `Their ${year} allowance already matches the ${rank} allowance.`
          : html`They have <b class="mono">${ent ? allowanceText(ent) : "none set"}</b> for ${year}. Use the ${rank} allowance below, add any days they carried forward, then save.`}
    </p>`}
    ${promoted && chip}
    <${AllowanceBoxes} typed=${typed} setTyped=${setTyped} />
    <div class="lt-hint" style="margin:-4px 0 12px">
      Days allowed in ${year}, including any carried forward. An empty box shows as “No allowance set”.
      ${!ent && prev && html` <button type="button" class="lt-link" onClick=${() => setTyped(typedFrom(prev))}>Copy ${year - 1}</button>`}
    </div>
    ${!promoted && chip}
    ${error && html`<div class="lt-error" role="alert" style="margin-bottom:10px">${error}</div>`}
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
    ${error && html`<div class="lt-error" role="alert" style="margin-bottom:10px">${error}</div>`}
    <div class="lt-btnrow">
      ${onCancel && html`<button type="button" class="lt-btn" style="flex:1" onClick=${onCancel}>Cancel</button>`}
      <button type="submit" class="lt-btn is-primary" style="flex:2" disabled=${busy}>
        ${busy ? html`<${Spinner} /> Saving…` : member ? "Save details" : "Add member"}
      </button>
    </div>
    ${member && html`<button type="button" class="lt-btn is-danger is-block" style="margin-top:18px" onClick=${remove}>
      <${TrashIcon} /> Delete member</button>`}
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
      ${rows.map((x, i) => html`<${AnimatedRow} key=${x.id} index=${i}>
        <div class="lt-log">
          <div class="lt-log-what">${x.summary}</div>
          <div class="lt-log-meta">
            ${!member && x.member_name && html`<b>${x.member_name}</b> ${x.emp_no} · `}${x.officer} · ${L.fmtStamp(x.at)}
          </div>
        </div>
      <//>`)}
    </div>
    ${error && html`<div class="lt-error" role="alert" style="margin-top:8px">${error}</div>`}
    ${more && html`<button type="button" class="lt-btn is-sm is-block" style="margin-top:10px" disabled=${busy}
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
          <div style="margin-bottom:14px">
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
            <button type="button" class="lt-btn" style="flex:1" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" style="flex:1.4" disabled=${busy}>${busy ? html`<${Spinner} /> Saving…` : "Save"}</button>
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
        <div class="lt-hint" style="margin:8px 0 12px" role="status">
          ${!dirty
            ? "A box left empty means no allowance of that kind for the rank."
            : moved || follow.kept.length
              ? `Saving moves ${members_(moved)} on the old figures to the new ones, from ${cy} on.${follow.kept.length ? ` ${members_(follow.kept.length)} with their own figures ${follow.kept.length === 1 ? "keeps" : "keep"} them.` : ""} Past years don't change.`
              : "Nobody is on the old figures, so no member's allowance changes. Use the button below to give them out."}
        </div>
        ${error && html`<div class="lt-error" role="alert" style="margin-bottom:10px">${error}</div>`}
        <button type="submit" class="lt-btn is-primary is-block" disabled=${!!busy || (!dirty && !bad)}>
          ${busy === "save" ? html`<${Spinner} /> Saving…` : "Save rank allowances"}
        </button>
      </form>
      <hr class="lt-divider" />
      <div class="lt-inline">
        <span class="label">Give them out for</span>
        <${SegToggle} small label="Year to give out" value=${year} onChange=${setYear} options=${[cy, cy + 1].map((y) => ({ v: y, l: String(y) }))} />
      </div>
      <p class="lt-hint" style="margin:0 0 12px">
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
    () => (!text.trim() ? null : isBackup ? L.membersFromBackup(text, existing) : L.membersFromCsv(text, existing)),
    [text, existing],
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
          <p class="lt-hint" style="margin:0 0 10px">
            Copy the rows from a spreadsheet and paste them below, or choose a CSV file. Columns: employment number,
            full name, rank, station (a heading row is fine). With headings, a “No.” or “Roll” column sets each one's place on the nominal roll. Ranks can be short (F/Fr.) or in full (Firefighter). Members already here are skipped.
          </p>
          <label class="lt-btn is-block" style="margin-bottom:10px">
            <${UploadIcon} /> Choose a file
            <input type="file" accept=".csv,.txt,.json,text/csv,text/plain,application/json" class="sr-only" onChange=${pick} />
          </label>
          <${Field} label="Or paste here">
            <textarea class="lt-input mono" style="min-height:120px;font-size:13px" value=${text} spellcheck=${false}
              placeholder=${"JFB14027, Kerry-Ann Brown, F/Fr., Port Antonio"}
              onInput=${(e) => { setText(e.currentTarget.value); setError(""); }} />
          <//>
          ${res && html`<div class="lt-import-sum" role="status">
            <div><b class="mono">${res.add.length}</b> to add${isBackup ? ` (with their allowances${nRemarks ? `, leave and ${plural(nRemarks, "remark")}` : " and leave"})` : ""}${restoreTable ? ", and the rank allowances" : ""}
              ${res.skipped > 0 && html` · <b class="mono">${res.skipped}</b> already here`}
              ${res.problems.length > 0 && html` · <b class="mono" style="color:var(--warn)">${res.problems.length}</b> ${res.problems.length === 1 ? "problem" : "problems"}`}</div>
            ${res.dropped > 0 && html`<div style="margin-top:4px">${plural(res.dropped, "vacation leave entry", "vacation leave entries")} left out: vacation leave isn't tracked any more.</div>`}
            ${res.problems.length > 0 && html`<ul>${res.problems.slice(0, 6).map((p, i) => html`<li key=${i}>${p}</li>`)}
              ${res.problems.length > 6 && html`<li>…and ${res.problems.length - 6} more.</li>`}</ul>`}
          </div>`}
          ${error && html`<div class="lt-error" role="alert" style="margin-bottom:10px">${error}</div>`}
          <div class="lt-btnrow">
            <button type="button" class="lt-btn" style="flex:1" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" style="flex:1.4" disabled=${busy || !canAdd}>
              ${busy ? html`<${Spinner} /> Adding…` : res?.add.length ? `Add ${members_(res.add.length)}` : restoreTable ? "Restore rank allowances" : "Add"}
            </button>
          </div>
        </form>`;
    }}
  <//>`;
}

/* ------------------------------------------------- download / back up */
function saveFile(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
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
        ${saving ? html`<${Spinner} /> Getting the remarks…` : html`<${DownloadIcon} /> Backup of everything`}</button>
      ${error && html`<div class="lt-error" role="alert" style="margin-top:8px">${error}</div>`}
      <p class="lt-hint" style="margin:6px 2px 16px">
        Members, allowances, leave, remarks and the rank allowances in one file. Keep it somewhere safe (Files, iCloud Drive);
        it has sick leave and remarks in it. To restore, choose it under <b>Import members</b>; anyone missing is put back.
      </p>
      <button type="button" class="lt-btn is-block" onClick=${leave}><${DownloadIcon} /> All leave as a spreadsheet</button>
      <p class="lt-hint" style="margin:6px 2px 4px">One row per spell of leave (CSV), for Numbers, Excel or Google Sheets.</p>
      <hr class="lt-divider" />
      <div class="label" style="margin:0 2px 8px">One month's leave</div>
      <div class="lt-row2">
        <select class="lt-input" aria-label="Month" value=${mon} onChange=${(e) => setMon(+e.currentTarget.value)}>
          ${L.MONTH_NAMES.map((n, i) => html`<option key=${n} value=${i + 1}>${n}</option>`)}
        </select>
        <select class="lt-input" aria-label="Year" value=${yr} onChange=${(e) => setYr(+e.currentTarget.value)}>
          ${years.map((y) => html`<option key=${y} value=${y}>${y}</option>`)}
        </select>
      </div>
      <button type="button" class="lt-btn is-block" style="margin-top:10px" onClick=${leaveMonth} disabled=${!inMonth}>
        <${DownloadIcon} /> ${inMonth ? `Leave for ${monthName}` : `No leave in ${monthName}`}
      </button>
      <p class="lt-hint" style="margin:6px 2px 4px">
        ${inMonth ? `${plural(inMonth, "spell")} of leave. ` : ""}Leave that starts in that month, one row per spell, for a monthly report.
        A spell that runs on into the next month counts in full in the month it starts, as with years.
      </p>
      <p class="lt-hint" style="margin:10px 2px 0;color:var(--warn)">These files include sick leave. Treat them like the paper records.</p>
    `}
  <//>`;
}

/* ============================================================= staff */
/* Everyone signed in: who they are, their part, a new password, sign out. */
const meName = (me) => me?.name || me?.email || "";
function StaffHead({ me, title }) {
  return html`
    <${SectionHead} title=${title}
      subtitle=${html`<span class="lt-signed"><span>Signed in as ${meName(me)}</span></span>`}
      right=${html`<button type="button" class="lt-btn is-sm" onClick=${async () => { await api.signOut(); showToast("Signed out"); }}>
        <${LogoutIcon} size=${15} /> Sign out</button>`} />
    <div class="lt-role">
      <span>${L.ROLES[me.role]?.label || ""}</span>
      <button type="button" class="lt-link" onClick=${() => openPassword(me)}>Change password</button>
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
          ${error && html`<div class="lt-error" role="alert" style="margin-bottom:10px">${error}</div>`}
          <div class="lt-btnrow">
            <button type="button" class="lt-btn" style="flex:1" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" style="flex:1.6" disabled=${busy}>${busy ? html`<${Spinner} /> Saving…` : "Change password"}</button>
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
  const reload = async () => {
    setError("");
    try {
      setList(await api.memberRemarks(emp));
    } catch (e) {
      setError(e.message);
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
    <div class="lt-member-remarks-head">
      <${RemarkIcon} size=${15} />
      <div>
        <div class="lt-member-remarks-title">Remarks on ${first}</div>
        <div class="lt-hint" style="margin:0">About ${first} as a whole, not one spell of leave. Staff only: ${first} never sees remarks.</div>
      </div>
    </div>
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
    ${!n && !can && empty && html`<div class="lt-hint" style="margin:4px 0 0">${empty}</div>`}
    ${can && html`<form class="lt-remark-form" onSubmit=${add} novalidate>
      <textarea class="lt-input" rows="2" maxlength=${L.REMARK_MAX} placeholder="Add a remark…" aria-label="New remark" value=${text}
        onInput=${(ev) => { setText(ev.currentTarget.value); setError(""); }} />
      <div class="lt-remark-foot">
        <span class="lt-hint">${flat ? "" : "Staff only. The member never sees remarks."}</span>
        <button type="submit" class="lt-btn is-sm" disabled=${busy === "add" || !text.trim()}>
          ${busy === "add" ? html`<${Spinner} /> Adding…` : "Add remark"}</button>
      </div>
    </form>`}
    ${error && html`<div class="lt-error" role="alert" style="margin-top:6px">${error}</div>`}`;
  if (flat) return html`<div class="lt-remarks is-flat">${body}</div>`;
  return html`<div class=${cx("lt-remarks", open && "is-open")}>
    <button type="button" class=${cx("lt-remarks-toggle", n && "has-some")} aria-expanded=${open ? "true" : "false"} onClick=${() => setOpen((o) => !o)}>
      <${RemarkIcon} size=${13} /><span>${n ? plural(n, "remark") : "Add a remark"}</span><${ChevronIcon} size=${10} dir=${open ? "up" : "down"} />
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

/* The leave officer's prompt: grants are waiting. */
function ApprovalsButton({ grants, onClick }) {
  const n = grants.length;
  return html`<button type="button" class="lt-approvals" onClick=${onClick}>
    <span class="lt-approvals-num mono" aria-hidden="true">${n}</span>
    <span class="lt-approvals-text">
      <b>${n === 1 ? "1 grant of leave to approve" : `${n} grants of leave to approve`}</b>
      <small>From ${andList(unique(grants.map((g) => g.granted_name)))}</small>
    </span>
    <${ChevronIcon} size=${13} />
  </button>`;
}

/* One grant of leave. `mode`: "approve" (the leave officer decides),
   "mine" (the Assistant Superintendent who granted it: withdraw while it
   waits) or "view" (read only). `member` (the officer's copy) adds their
   balance and any leave it overlaps. */
function GrantCard({ g, mode = "view", member, onDone }) {
  const [remarks, setRemarks] = useState(g.remarks || []);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const y = L.yearOf(g.start_date);
  const who = [g.emp_no, L.rankLabel(g.rank), g.station].filter(Boolean).join(" · ");
  let balance = null, clash = null;
  if (mode === "approve" && member) {
    const b = L.summarise(member, y)[L.GRANT_KIND];
    const after = b.allowed == null ? null : L.roundHalf(b.left - g.days);
    balance = b.allowed == null
      ? html`<span>No ${y} departmental allowance set. They've taken ${L.fmtDays(b.taken)}.</span>`
      : html`<span class=${cx(after < 0 && "is-over")}>${y}: <b class="mono">${L.fmtNum(b.left)}</b> of ${L.fmtNum(b.allowed)} days left;
          ${after < 0 ? html` this puts them <b class="mono">${L.fmtDays(-after)}</b> over.` : html` <b class="mono">${L.fmtNum(after)}</b> after this.`}</span>`;
    clash = L.overlapping(member.entries, g);
  }
  const approve = async () => {
    setBusy("approve");
    setError("");
    try {
      await api.approveGrant(g.id);
      showToast(`Approved. It's on ${g.member_name || "their"}'s record.`);
      onDone?.("approved");
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };
  const reject = async () => {
    if (!reason.trim()) return setError("Say why, so the Assistant Superintendent knows.");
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
  return html`<div class="lt-grant">
    <div class="lt-grant-top">
      <div class="lt-grant-who">
        <span class="lt-grant-name">${g.member_name}</span>
        <span class="lt-grant-sub">${who}</span>
      </div>
      ${mode !== "approve" && html`<${StatusPill} status=${g.status} />`}
    </div>
    <div class="lt-grant-leave">
      <span class="lt-entry-mark is-dept" aria-hidden="true" />
      <span>Departmental leave, ${L.fmtRange(g.start_date, g.end_date, true)}</span>
      <b class="mono">${L.fmtDays(g.days)}</b>
    </div>
    <div class="lt-grant-meta">${mode === "mine" ? "Sent" : `Granted by ${g.granted_name}`} ${L.fmtStamp(g.granted_at)}</div>
    ${g.note && html`<div class="lt-grant-note">${mode === "mine" ? "Your note: " : "Note: "}“${g.note}”</div>`}
    ${decided && html`<div class="lt-grant-meta">${decided}</div>`}
    ${g.status === "rejected" && g.reason && html`<div class="lt-grant-reason"><b>Why not:</b> ${g.reason}</div>`}
    ${balance && html`<div class="lt-grant-bal">${balance}</div>`}
    ${clash && html`<div class="lt-grant-warn">Overlaps ${lower1(L.leaveText(clash))}, already on their record.</div>`}
    ${mode === "approve" && member === undefined && html`<div class="lt-grant-warn">This member isn't in the list. Reload to check they're still here.</div>`}
    <${RemarkThread} items=${remarks} to=${{ emp_no: g.emp_no, request_id: g.id }} place="grant"
      onAdd=${(r) => setRemarks((x) => [...x, r])} onDelete=${(id) => setRemarks((x) => x.filter((r) => r.id !== id))} />
    ${mode === "approve" && html`
      <${Collapse} open=${rejecting}>
        <${Field} label="Why not? The Assistant Superintendent sees this.">
          <textarea class="lt-input" maxlength="500" value=${reason} style="min-height:72px"
            onInput=${(e) => { setReason(e.currentTarget.value); setError(""); }} />
        <//>
      <//>
      ${error && html`<div class="lt-error" role="alert" style="margin:2px 0 10px">${error}</div>`}
      <div class="lt-btnrow">
        ${rejecting
          ? html`<button type="button" class="lt-btn" style="flex:1" onClick=${() => { setRejecting(false); setError(""); }}>Cancel</button>
              <button type="button" class="lt-btn is-danger" style="flex:1.4" disabled=${!!busy} onClick=${reject}>
                ${busy === "reject" ? html`<${Spinner} /> Saving…` : "Don't approve"}</button>`
          : html`<button type="button" class="lt-btn" style="flex:1" disabled=${!!busy} onClick=${() => setRejecting(true)}>Don't approve</button>
              <button type="button" class="lt-btn is-primary" style="flex:1.4" disabled=${!!busy} onClick=${approve}>
                ${busy === "approve" ? html`<${Spinner} /> Approving…` : html`<${CheckIcon} size=${14} /> Approve`}</button>`}
      </div>`}
    ${mode === "mine" && g.status === "pending" && html`
      ${error && html`<div class="lt-error" role="alert" style="margin:2px 0 8px">${error}</div>`}
      <button type="button" class="lt-btn is-sm" disabled=${!!busy} onClick=${withdraw}>${busy ? html`<${Spinner} /> Withdrawing…` : "Withdraw"}</button>`}
  </div>`;
}

/* The leave officer's approvals: what's waiting, oldest first, and what's
   been decided. Approving puts the leave on the member's record at once. */
function ApprovalsDialog({ members, onClose, onDecided }) {
  const [tab, setTab] = useState("pending");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState([]);
  const load = async (status) => {
    setError("");
    try {
      setRows(await api.listGrants({ status }));
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    setRows(null);
    load(tab);
  }, [tab]);
  const done = (g) => {
    setLeaving((l) => [...l, g.id]);
    onDecided(g.emp_no);
    setTimeout(() => {
      setRows((r) => (r || []).filter((x) => x.id !== g.id));
      setLeaving((l) => l.filter((x) => x !== g.id));
    }, 260);
  };
  return html`<${Modal} label="Approvals" maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Leave to approve" sub="Departmental leave granted by the Assistant Superintendents. It goes on the member's record when you approve it." onClose=${close} />
      <div style="margin-bottom:6px">
        <${SegToggle} full label="Show" value=${tab} onChange=${setTab} options=${[{ v: "pending", l: "Waiting" }, { v: "decided", l: "Decided" }]} />
      </div>
      ${rows == null
        ? error
          ? html`<div class="lt-error" role="alert">${error} <button type="button" class="lt-link" onClick=${() => load(tab)}>Try again</button></div>`
          : html`<div class="lt-empty" aria-label="Loading"><${Spinner} /></div>`
        : !rows.length
          ? html`<div class="lt-empty">${tab === "pending" ? "Nothing waiting. Leave an Assistant Superintendent grants shows here for you to approve." : "Nothing decided yet."}</div>`
          : html`<div key=${tab} class="lt-list lt-swap">
              ${rows.map((g, i) => html`<${AnimatedRow} key=${g.id} index=${i} leaving=${leaving.includes(g.id)}>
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
  return html`
    <main class="lt-page lt-view is-admin is-staff">
      <${DemoBanner} admin />
      <div class="lt-staff-side">
        <${Card}>
          <${StaffHead} me=${me} title="Departmental leave" />
          <p class="lt-hint" style="margin:0 0 14px">
            Grant departmental leave here. It goes to the leave officer, and onto the member's record once they approve it.
          </p>
          <div class="lt-stats" style=${{ "--n": 3 }}>
            ${[["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Not approved"]].map(([st, label]) => html`
              <div key=${st} class=${cx("lt-stat", "is-plain", st === "pending" && count(st) > 0 && "is-pending")}>
                <div class="lt-stat-num mono">${mine ? count(st) : "–"}</div><div class="lt-stat-label">${label}</div></div>`)}
          </div>
        <//>
        <${Card}>
          <${SectionHead} title="Your grants" subtitle=${mine?.length ? "Newest first, waiting ones at the top" : null} />
          ${mine == null
            ? !error && html`<div class="lt-empty"><${Spinner} /></div>`
            : !mine.length
              ? html`<div class="lt-empty">None yet. Choose a member to grant them departmental leave.</div>`
              : html`<div class="lt-list">
                  ${shown.map((g, i) => html`<${AnimatedRow} key=${g.id} index=${i}><${GrantCard} g=${g} mode="mine" onDone=${load} /><//>`)}
                </div>
                ${ordered.length > shown.length && html`<button type="button" class="lt-btn is-sm is-block" style="margin-top:10px"
                  onClick=${() => setAll(true)}>Show all ${ordered.length}</button>`}`}
        <//>
      </div>
      <${Card} class="is-flush lt-staff-main">
        <div class="lt-listbar">
          <label class="lt-search">
            <span class="sr-only">Search members</span>
            <${SearchIcon} />
            <input class="lt-input" type="search" placeholder="Search by name, number, rank or station" value=${q}
              onInput=${(e) => setQ(e.currentTarget.value)} autocomplete="off" />
          </label>
          <button type="button" class="lt-icon-btn" aria-label="Reload" title="Reload" onClick=${() => { setMembers(null); load(); }}><${RefreshIcon} /></button>
        </div>
        <div class="lt-list-head">Choose a member to grant leave</div>
        ${error && html`<div class="lt-error" role="alert" style="padding:0 18px 12px">${error}</div>`}
        ${members == null
          ? !error && html`<div aria-label="Loading members">${[0, 1, 2, 3].map((i) => html`<div key=${i} class="lt-skel"><i class="is-round" /><div style="flex:1;display:grid;gap:8px"><i style="width:55%" /><i style="width:35%" /></div></div>`)}</div>`
          : list.length
            ? html`<div class="lt-list">${list.map((m, i) => html`<${AnimatedRow} key=${m.emp_no} index=${i}>
                <${GrantMemberRow} m=${m} year=${year} onOpen=${() => setOpen(m.emp_no)} /><//>`)}</div>`
            : html`<div class="lt-empty" style="padding-bottom:22px">${q ? `No members match “${q}”.` : "No members yet."}</div>`}
        ${members?.length > 0 && html`<div class="lt-list-foot">
          ${q ? `${list.length} of ${plural(members.length, "member")}` : plural(members.length, "member")} ·
          Departmental days left in ${year}, after any grants waiting for approval.
        </div>`}
      <//>
    </main>
    ${member && html`<${GrantSheet} member=${member} onClose=${() => setOpen(null)} onSent=${load} />`}`;
}

function GrantMemberRow({ m, year, onOpen }) {
  const b = L.grantBalance(m, m.pending, year);
  const says = b.left == null ? "No departmental allowance set" : b.over ? `${L.fmtDays(-b.left)} over` : `${L.fmtDays(b.left)} left`;
  return html`<button type="button" class="lt-member is-flat" onClick=${onOpen}>
    <span class="lt-avatar" aria-hidden="true">${L.initials(m.full_name)}</span>
    <span class="lt-member-main">
      <span class="lt-member-name">${m.full_name}</span>
      <span class="lt-member-sub">${[m.emp_no, L.rankLabel(m.rank), m.station].filter(Boolean).join(" · ")}</span>
    </span>
    ${m.pending.length > 0 && html`<span class="lt-status is-pending">${m.pending.length} waiting</span>`}
    <span class=${cx("lt-gpill is-dept", b.over && "is-over", b.left == null && "is-none")} title=${`Departmental: ${says}`}>
      <span aria-hidden="true">${b.left == null ? "–" : L.fmtNum(b.left)}</span><span class="sr-only">Departmental: ${says}</span>
    </span>
  </button>`;
}

/* Grant one member departmental leave: their balance and leave for the
   year it starts in (grants waiting included), then the dates. */
function GrantSheet({ member, onClose, onSent }) {
  const today = L.todayISO();
  const rm = useRemarks(member.emp_no);
  const [f, setF] = useState({ start_date: today, end_date: today, days: "1", note: "" });
  const [manualDays, setManualDays] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const year = L.parseDate(f.start_date) ? L.yearOf(f.start_date) : L.currentYear();
  const b = L.grantBalance(member, member.pending, year);
  const calDays = L.daysInclusive(f.start_date, f.end_date);
  const waiting = member.pending.map((p) => ({ ...p, id: `p${p.id}`, kind: L.GRANT_KIND, waiting: true }));
  const inYear = [...member.entries, ...waiting].filter((e) => L.yearOf(e.start_date) === year).sort((x, y) => (x.start_date < y.start_date ? 1 : -1));
  const setDate = (k) => (e) => {
    const v = e.currentTarget.value;
    setError("");
    setF((p) => {
      const n = { ...p, [k]: v };
      if (k === "start_date" && v && (!n.end_date || n.end_date < v)) n.end_date = v;
      if (!manualDays) n.days = String(L.daysInclusive(n.start_date, n.end_date) || "");
      return n;
    });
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
          body: `${first} has ${L.fmtDays(b.left)} of departmental leave left in ${year}${b.waiting ? `, counting ${L.fmtDays(b.waiting)} waiting for approval` : ""}. This puts them ${L.fmtDays(-after)} over. Send it anyway?`,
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
          <div class="lt-person">
            <span class="lt-avatar is-md" aria-hidden="true">${L.initials(member.full_name)}</span>
            <div style="min-width:0">
              <div class="lt-modal-title">${member.full_name}</div>
              <div class="lt-meta">${meta}</div>
            </div>
          </div>
        <//>
        <div class=${cx("lt-balance is-dept is-compact lt-gbal")} role="status">
          <div class="lt-balance-top"><span class="lt-balance-name">Departmental leave in ${year}</span></div>
          <div class=${cx("lt-balance-big", b.over && "is-over")}><span class="mono">${b.left == null ? "–" : L.fmtNum(Math.abs(b.left))}</span></div>
          <div class="lt-balance-unit">${b.left == null ? "No allowance set" : b.over ? `${daysWord(b.left)} over` : `${daysWord(b.left)} left`}</div>
          <div class="lt-balance-foot">
            <b class="mono">${L.fmtNum(b.taken)}</b> taken${b.waiting ? html` · <b class="mono">${L.fmtNum(b.waiting)}</b> waiting for approval` : ""}${b.allowed != null ? ` · of ${L.fmtNum(b.allowed)}` : ""}
          </div>
        </div>
        ${inYear.length > 0 && html`<div class="lt-list" style="margin-top:4px">
          ${inYear.map((e) => html`<div key=${e.id}>
            <div class="lt-entry">
              <span class="lt-entry-mark is-dept" aria-hidden="true" />
              <span class="lt-entry-main">
                <span class="lt-entry-title">${e.waiting ? html`Waiting for approval` : "Departmental leave"}</span>
                <span class="lt-entry-sub">${L.fmtRange(e.start_date, e.end_date, true)}${e.waiting && e.granted_name ? ` · granted by ${e.granted_name}` : ""}</span>
              </span>
              <span class="lt-entry-days mono">${L.fmtNum(e.days)}<small>${daysWord(e.days)}</small></span>
            </div>
            ${!e.waiting && (rm.groups.entry[e.id] || []).length > 0 && html`<${EntryRemarks} rm=${rm} emp=${member.emp_no} e=${e} />`}
          </div>`)}
        </div>`}
        <${MemberRemarks} rm=${rm} member=${member} hideEmpty />
        <form onSubmit=${send} novalidate style="margin-top:14px">
          <div class="lt-row2">
            <${Field} label="First day"><input class="lt-input" type="date" value=${f.start_date} onInput=${setDate("start_date")} /><//>
            <${Field} label="Last day"><input class="lt-input" type="date" value=${f.end_date} min=${f.start_date} onInput=${setDate("end_date")} /><//>
          </div>
          <${Field} label="Days counted" hint=${manualDays
              ? html`Typed by hand. <button type="button" class="lt-link" onClick=${() => { setManualDays(false); setF((p) => ({ ...p, days: String(calDays || "") })); }}>Use ${calDays} calendar ${daysWord(calDays)}</button>`
              : "Worked out from the dates. Change it for half days or days that don't count."}>
            <${DaysInput} value=${f.days} onInput=${(e) => { const v = e.currentTarget.value; setManualDays(true); setError(""); setF((p) => ({ ...p, days: v })); }} />
          <//>
          <${Field} label="Note for the leave officer (optional)" hint="For the leave officer (the Superintendent can see it too). It isn't put on the member's record.">
            <textarea class="lt-input" maxlength="500" value=${f.note} onInput=${(e) => { const v = e.currentTarget.value; setF((p) => ({ ...p, note: v })); }} />
          <//>
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          <div class="lt-sheet-actions">
            <button type="button" class="lt-btn" style="flex:1" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" style="flex:1.6" disabled=${busy}>${busy ? html`<${Spinner} /> Sending…` : "Send to the leave officer"}</button>
          </div>
        </form>`;
    }}
  <//>`;
}

/* --------------------------------------- the Superintendent's overview */
/* Who's taking the most: every active member's sick and departmental leave
   in a year, in any order, by station or by rank. Nothing can be changed. */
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
  const load = async () => {
    setError("");
    try {
      const [m, g] = await Promise.all([api.overviewMembers(), api.listGrants()]);
      setMembers(m);
      setGrants(g);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const active = useMemo(() => (members || []).filter((m) => m.active), [members]);
  const stations = useMemo(() => unique(active.map((m) => String(m.station || "").trim())).sort(), [active]);
  const stats = useMemo(() => L.leaveStats(active, year), [active, year]);
  const scope = station ? stats.filter((r) => String(r.m.station || "").trim() === station) : stats;
  const rows = L.sortStats(scope.filter((r) => L.matches(r.m, q)), sort.key, sort.dir);
  const sum = (f) => L.roundHalf(scope.reduce((n, r) => n + f(r), 0));
  const groups = L.groupStats(scope, by);
  const sortBy = (key) => setSort((cur) => (cur.key === key ? { key, dir: -cur.dir } : { key, dir: sortDir(key) }));
  const member = open && (members || []).find((m) => m.emp_no === open);
  const download = () => {
    saveFile(`leave-overview-${year}${station ? "-" + station.toLowerCase().replace(/[^a-z0-9]+/g, "-") : ""}.csv`, "text/csv", L.statsCsv(rows, year));
    showToast("Downloaded");
  };
  return html`
    <main class="lt-page lt-view is-wide">
      <${DemoBanner} admin />
      <${Card}>
        <${StaffHead} me=${me} title="Division overview" />
        <div class="lt-inline" style="margin-top:4px">
          <span class="label">Leave in</span>
          <${SegToggle} small label="Year" value=${year} onChange=${setYear} options=${[cy, cy - 1, cy - 2].map((y) => ({ v: y, l: String(y) }))} />
        </div>
        <div class="lt-stats lt-ostats" style=${{ "--n": KIND_LIST.length + 2 }}>
          <div class="lt-stat"><div class="lt-stat-num mono">${members ? scope.length : "–"}</div><div class="lt-stat-label">Active members${station ? ` at ${station}` : ""}</div></div>
          ${KIND_LIST.map((k) => html`<div key=${k.key} class=${cx("lt-stat", k.cls)}>
            <div class="lt-stat-num mono">${members ? L.fmtNum(sum((r) => r[k.key].taken)) : "–"}</div>
            <div class="lt-stat-label">${k.tab} days taken${members ? `, ${plural(scope.reduce((n, r) => n + r[k.key].spells, 0), "spell")}` : ""}</div></div>`)}
          <div class=${cx("lt-stat", "is-plain", grants?.length && "is-pending")}><div class="lt-stat-num mono">${grants ? grants.length : "–"}</div>
            <div class="lt-stat-label">Granted, waiting for the leave officer</div></div>
        </div>
        <div class="lt-ov-actions">
          <button type="button" class="lt-btn is-sm" onClick=${() => setLogOpen(true)}><${HistoryIcon} /> Change log</button>
          <button type="button" class="lt-btn is-sm" onClick=${download} disabled=${!rows.length}><${DownloadIcon} /> Download as a spreadsheet</button>
        </div>
      <//>
      <${Card} class="is-flush">
        <div class="lt-ovbar">
          <label class="lt-search">
            <span class="sr-only">Search members</span>
            <${SearchIcon} />
            <input class="lt-input" type="search" placeholder="Search by name, number or rank" value=${q} onInput=${(e) => setQ(e.currentTarget.value)} autocomplete="off" />
          </label>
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
        ${error && html`<div class="lt-error" role="alert" style="padding:0 18px 12px">${error} <button type="button" class="lt-link" onClick=${load}>Try again</button></div>`}
        ${rows.length > 0 && html`<div class="lt-ohead">
          <span class="lt-opos" aria-hidden="true">#</span>
          ${OV_COLS.map((c) => html`<button key=${c.key} type="button" class=${cx("lt-th", `is-c-${c.key}`, c.num && "is-num", c.wide && "is-wide", c.short && "has-short", sort.key === c.key && "is-on")}
            onClick=${() => sortBy(c.key)} title=${c.label} aria-label=${`Sort by ${c.label.toLowerCase()}`} aria-pressed=${sort.key === c.key ? "true" : "false"}>
            <span class="is-long">${c.desk || c.label}</span>${c.short && html`<span class="is-short" aria-hidden="true">${c.short}</span>`}
            <${ChevronIcon} size=${11} dir=${sort.key === c.key && sort.dir < 0 ? "down" : "up"} />
          </button>`)}
        </div>`}
        ${members == null
          ? !error && html`<div aria-label="Loading members">${[0, 1, 2, 3].map((i) => html`<div key=${i} class="lt-skel"><i class="is-round" /><div style="flex:1;display:grid;gap:8px"><i style="width:55%" /><i style="width:35%" /></div></div>`)}</div>`
          : rows.length
            ? html`<div class="lt-list" key=${year}>${rows.map((r, i) => html`<${AnimatedRow} key=${r.m.emp_no} index=${i}>
                <${OverviewRow} r=${r} pos=${i + 1} sortKey=${sort.key} onOpen=${() => setOpen(r.m.emp_no)} /><//>`)}</div>`
            : html`<div class="lt-empty" style="padding-bottom:22px">${q ? `No members match “${q}”.` : "No active members."}</div>`}
        ${members?.length > 0 && html`<div class="lt-list-foot">
          ${plural(rows.length, "member")} · Days taken in ${year}; a spell is one stretch of leave. Active members only.
          Leave counts toward the year it starts in. Tap a member for their leave.
        </div>`}
      <//>
      <div class="lt-ov-pair">
        <${Card}>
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
                  <span role="cell" class="mono is-wide">${g.members}</span>
                  ${KIND_LIST.map((k) => html`<span key=${k.key} role="cell" class="mono">${L.fmtNum(g[k.key])}</span>`)}
                  <span role="cell" class="mono"><b>${L.fmtNum(g.total)}</b></span><span role="cell" class="mono">${L.fmtNum(g.perMember)}</span>
                </div>`)}
              </div>
              <p class="lt-hint" style="margin:10px 0 0">Each: average days per member.</p>`
            : html`<div class="lt-empty">${members ? "Nothing to show." : html`<${Spinner} />`}</div>`}
        <//>
        <${Card}>
          <${SectionHead} title="Waiting for the leave officer" subtitle="Departmental leave the Assistant Superintendents have granted, not yet approved" />
          ${grants == null
            ? !error && html`<div class="lt-empty"><${Spinner} /></div>`
            : grants.length
              ? html`<div class="lt-list">${grants.map((g, i) => html`<${AnimatedRow} key=${g.id} index=${i}><${GrantCard} g=${g} /><//>`)}</div>`
              : html`<div class="lt-empty">Nothing waiting.</div>`}
        <//>
      </div>
    </main>
    ${member && html`<${ViewSheet} member=${member} initialYear=${year} onClose=${() => setOpen(null)} />`}
    ${logOpen && html`<${LogDialog} onClose=${() => setLogOpen(false)} />`}`;
}

function OverviewRow({ r, pos, sortKey, onOpen }) {
  const m = r.m;
  const rank = L.rankLabel(m.rank);
  const spells = KIND_LIST.map((k) => r[k.key].spells && plural(r[k.key].spells, `${k.short.toLowerCase()} spell`)).filter(Boolean).join(", ");
  const cell = (key, v, cls) => html`<span class=${cx("lt-ocell", `is-c-${key}`, sortKey === key && "is-on", cls)}>${v}</span>`;
  const left = r[L.GRANT_KIND].left;
  return html`<button type="button" class="lt-orow" onClick=${onOpen}>
    <span class="lt-opos mono">${pos}</span>
    <span class="lt-ocell is-c-name">
      <span class="lt-member-name">${m.full_name}</span>
      <span class="lt-member-sub is-phone">${[rank, m.station, spells].filter(Boolean).join(" · ") || m.emp_no}</span>
      <span class="lt-member-sub is-desk">${m.emp_no}${m.roll_order ? ` · No. ${m.roll_order}` : ""}</span>
    </span>
    ${cell("rank", rank || "–", "is-wide is-text")}
    ${cell("station", m.station || "–", "is-wide is-text")}
    ${KIND_LIST.map((k) => html`
      ${cell(k.key, html`<span class=${cx("lt-odot", k.cls)} aria-hidden="true" />${L.fmtNum(r[k.key].taken)}`, "is-num mono")}
      ${cell(`${k.key}-spells`, r[k.key].spells, "is-num mono is-wide")}`)}
    ${cell(`${L.GRANT_KIND}-left`, left == null ? "–" : L.fmtNum(left), cx("is-num mono is-wide", r[L.GRANT_KIND].over && "is-over"))}
    ${cell("total", html`<b>${L.fmtNum(r.total)}</b>`, "is-num mono")}
    <span class="sr-only">${KIND_LIST.map((k) => `${k.short}: ${L.fmtDays(r[k.key].taken)}`).join(", ")}; total ${L.fmtDays(r.total)}</span>
  </button>`;
}

/* One member's record, read only (the Superintendent). */
function ViewSheet({ member, initialYear, onClose }) {
  const [year, setYear] = useState(initialYear);
  const rm = useRemarks(member.emp_no);
  const years = useMemo(() => yearChoices(L.yearsFor(member), year), [member, year]);
  const sum = L.summarise(member, year);
  const joined = L.joinYear(member.emp_no);
  const meta = [member.emp_no, L.rankLabel(member.rank), member.station, joined && `Joined ${joined}`].filter(Boolean).join(" · ");
  return html`<${Modal} sheet label=${member.full_name} maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} onClose=${close}>
        <div class="lt-person">
          <span class="lt-avatar is-md" aria-hidden="true">${L.initials(member.full_name)}</span>
          <div style="min-width:0">
            <div class="lt-modal-title">${member.full_name}</div>
            <div class="lt-meta">${meta}</div>
          </div>
        </div>
      <//>
      <${UpdatedLine} iso=${member.updated_at} />
      <div class="lt-inline" style="margin-top:14px">
        <span class="label">Year</span>
        <${SegToggle} small label="Year" value=${year} onChange=${setYear} options=${years.map((y) => ({ v: y, l: String(y) }))} />
      </div>
      <div key=${year} class="lt-swap">
        <${Balances} sum=${sum} year=${year} compact />
        ${sum.entries.length
          ? html`<div class="lt-list" style="margin-top:6px">${sum.entries.map((e, i) => html`<${AnimatedRow} key=${e.id} index=${i}>
              <${EntryRow} e=${e} withYear /><${EntryRemarks} rm=${rm} emp=${member.emp_no} e=${e} /><//>`)}</div>`
          : html`<div class="lt-empty">No leave recorded in ${year}.</div>`}
      </div>
      <${MemberRemarks} rm=${rm} member=${member} />
      <p class="lt-hint" style="margin:12px 0 0">Read only, apart from remarks. Changes are made by the leave officer.</p>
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
    <${PasswordHost} />
    <${ConfirmHost} />`;
}

render(html`<${App} />`, document.getElementById("app"));
