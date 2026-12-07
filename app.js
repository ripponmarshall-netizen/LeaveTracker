/* app.js — Leave Tracker screens.
   #        a member types their employment number
   #me      their record: what's left, what's taken, when it was updated
   #admin   the leave officer signs in and keeps the records */
import {
  html, render, useState, useEffect, useRef, useMemo,
  Card, SectionHead, SegToggle, AnimatedNumber, Collapse, Ring, AnimatedRow, Modal, ModalHead,
  Field, Switch, Spinner, showToast, ToastHost, askConfirm, ConfirmHost, cx,
  LockIcon, XIcon, SearchIcon, PlusIcon, ArrowLeftIcon, LogoutIcon, RefreshIcon, CalendarIcon,
  ClockIcon, ShieldIcon, CheckIcon, TrashIcon, UploadIcon, DownloadIcon,
} from "./ui.js";
import * as L from "./logic.js";
import { api, DEMO, DEMO_PASSWORD } from "./data.js";

const CFG = window.LT_CONFIG || {};
const CONTACT = CFG.contact || "the Divisional leave officer";
const VERSION = "1.2";
const CREDIT = "Workflow Coaching and Optimisation · Portland Division";
const CREST = "assets/jfb-crest.png";
const CREST_SM = "assets/jfb-crest-96.png";
const LOGO = "assets/jfb-logo.png";

const byName = (a, b) => a.full_name.localeCompare(b.full_name);
const daysWord = (n) => (L.roundHalf(n) === 1 ? "day" : "days");
const KIND_LIST = L.KIND_KEYS.map((k) => ({ key: k, ...L.KINDS[k] }));
const kindCls = (kind) => L.KINDS[kind]?.cls || "";
const NUMPAD = CFG.numericKeypad === false ? "text" : "numeric";

/* The employment-number box. JFB is printed in front, so members type only
   the digits, on the number pad. A whole number pasted in works too. */
function EmpNoInput({ value, onInput, big, inputRef, id, ...rest }) {
  const own = useRef(null);
  const ref = inputRef || own;
  return html`<div class=${cx("lt-empwrap", big && "is-big")} onClick=${() => ref.current?.focus()}>
    <span class="lt-empprefix" aria-hidden="true">${L.EMP_PREFIX}</span>
    <input id=${id} ref=${ref} class=${cx("lt-input", big ? "lt-empno" : "mono")} value=${value}
      onInput=${(e) => onInput(e.currentTarget.value.replace(/^\s*(?:jfb)?[\s-]*/i, ""))}
      inputmode=${NUMPAD} autocomplete="off" autocapitalize="characters" spellcheck=${false} maxlength="10" ...${rest} />
  </div>`;
}

/* ------------------------------------------------------------ theme */
function applyTheme(pref) {
  const t = pref === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : pref;
  document.documentElement.setAttribute("data-theme", t);
  document.getElementById("theme-color-meta")?.setAttribute("content", t === "light" ? "#f2f2f7" : "#000000");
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
  return html`<header class=${cx("lt-header", scrolled && "is-scrolled")}>
    <div class="lt-header-inner">
      <img class="lt-header-crest" src=${CREST_SM} alt="" width="34" height="34" />
      <div class="lt-header-title">
        <h1>Leave Tracker</h1>
        <div>Portland Division · Jamaica Fire Brigade</div>
      </div>
      ${route === "admin"
        ? html`<a class="lt-icon-btn" href="#" aria-label="Close and go back to leave lookup"><${XIcon} /></a>`
        : html`<a class="lt-icon-btn" href="#admin" aria-label="Leave officer sign in" title="Leave officer"><${LockIcon} /></a>`}
    </div>
  </header>`;
}

function Footer({ pref, setPref }) {
  return html`<footer class="lt-footer">
    <img class="lt-footer-logo" src=${LOGO} alt="Jamaica Fire Brigade" />
    <div>Leave Tracker · Portland Division</div>
    <div>Questions about your record? Speak to ${CONTACT}.</div>
    <div style="margin:12px 0 8px">
      <${SegToggle} small label="Theme" value=${pref} onChange=${setPref}
        options=${[{ v: "auto", l: "Auto" }, { v: "light", l: "Light" }, { v: "dark", l: "Dark" }]} />
    </div>
    <div>${CREDIT}</div>
    <div>v${VERSION} · <a class="lt-link" href="#admin">Leave officer</a></div>
  </footer>`;
}

function DemoBanner({ admin }) {
  if (!DEMO) return null;
  return html`<div class="lt-banner" role="note">
    <span aria-hidden="true">🧪</span>
    <div>
      <strong>Demo.</strong> Made-up members, saved on this device only.
      ${admin
        ? html` Sign in with any email and the password <strong>${DEMO_PASSWORD}</strong>.`
        : html` Try employment number <strong>JFB12034</strong>.`}
      ${" "}Add the Firebase details to <code>config.js</code> to go live.
    </div>
  </div>`;
}

/* ============================================================ lookup */
function LookupView({ onFound }) {
  // Only the digits are typed; JFB is shown in front of the box.
  const [emp, setEmp] = useState(() => L.empDigits(localStorage.getItem("lt:emp") || ""));
  const [remember, setRemember] = useState(() => localStorage.getItem("lt:remember") !== "0");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const inputRef = useRef(null);
  const boxRef = useRef(null);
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
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const n = L.normaliseEmpNo(emp);
    if (!n) return fail("Enter your employment number.");
    if (!L.isValidEmpNo(n)) return fail("Type the 5 digits after JFB, e.g. 14027.");
    setBusy(true);
    setError("");
    try {
      const rec = await api.lookup(n);
      if (!rec) return fail(`No record found for ${n}. Check the number, or speak to ${CONTACT}.`);
      localStorage.setItem("lt:remember", remember ? "1" : "0");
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
  return html`<main class="lt-page lt-view">
    <${DemoBanner} />
    <${Card} class="lt-hero">
      <div class="lt-hero-crest">
        <span class="lt-hero-glow" aria-hidden="true" />
        <img src=${CREST} alt="Jamaica Fire Brigade crest" width="104" height="104" />
      </div>
      <div class="lt-unit">Portland Division</div>
      <h2>Check your leave</h2>
      <p>Enter your employment number to see your sick, departmental and vacation leave, and when your record was last updated.</p>
      <form onSubmit=${submit} novalidate>
        <label class="sr-only" for="emp">Employment number, the digits after JFB</label>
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
          <input type="checkbox" class="lt-switch" checked=${remember} onChange=${(e) => setRemember(e.currentTarget.checked)} />
        </label>
      </form>
    <//>
    <${Card}>
      <div class="lt-facts">
        <${Fact} tone="var(--sick)" icon=${CalendarIcon} title="Sick, departmental and vacation leave"
          text="Days allowed, taken and left, for this year and the years before." />
        <${Fact} tone="var(--ok)" icon=${ClockIcon} title="When it was last updated"
          text="Your record shows the date and time the leave officer last changed it." />
        <${Fact} tone="var(--dept)" icon=${ShieldIcon} title="Kept by the leave officer"
          text=${`Only ${CONTACT} can change records. If something looks wrong, speak to them.`} />
      </div>
    <//>
  </main>`;
}

function Fact({ icon: Icon, title, text, tone }) {
  return html`<div class="lt-fact">
    <span class="lt-fact-icon" style=${{ "--tone": tone }}><${Icon} /></span>
    <div><div class="lt-fact-title">${title}</div><div class="lt-fact-text">${text}</div></div>
  </div>`;
}

/* ============================================================ record */
function UpdatedLine({ iso, onRefresh, busy }) {
  const stale = L.isStale(iso);
  const ago = L.fmtAgo(iso);
  const Ago = ago ? ago[0].toUpperCase() + ago.slice(1) : "";
  return html`<div class="lt-updated">
    <span class=${cx("lt-dot", stale && "is-stale")} aria-hidden="true" />
    <div style="flex:1;min-width:0">
      <div>Updated <strong>${L.fmtStamp(iso)}</strong></div>
      <div class="lt-faint" style="font-size:12px;margin-top:1px">
        ${stale ? `${Ago}: recent leave may not be on it yet.` : Ago}
      </div>
    </div>
    ${onRefresh && html`<button type="button" class="lt-icon-btn" style="width:36px;height:36px" aria-label="Check for updates"
      onClick=${onRefresh} disabled=${busy}>${busy ? html`<${Spinner} />` : html`<${RefreshIcon} size=${16} />`}</button>`}
  </div>`;
}

function BalanceTile({ b, year, compact }) {
  const kind = L.KINDS[b.kind];
  const has = b.allowed != null;
  const big = has ? Math.abs(b.left) : b.taken;
  const unit = !has ? `${daysWord(b.taken)} taken` : b.over ? `${daysWord(-b.left)} over` : `${daysWord(b.left)} left`;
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

function EntryRow({ e, withYear, onClick }) {
  const Tag = onClick ? "button" : "div";
  return html`<${Tag} type=${onClick ? "button" : undefined} class="lt-entry" onClick=${onClick}>
    <span class=${cx("lt-entry-mark", kindCls(e.kind))} aria-hidden="true" />
    <span class="lt-entry-main">
      <span class="lt-entry-title" style="display:block">
        ${L.KINDS[e.kind].label}
        ${e.kind === "sick" && e.certified && html`<span class="lt-tag"><${CheckIcon} size=${10} /> Medical cert.</span>`}
      </span>
      <span class="lt-entry-sub" style="display:block">${L.fmtRange(e.start_date, e.end_date, withYear)}</span>
      ${e.note && html`<span class="lt-entry-note" style="display:block">${e.note}</span>`}
    </span>
    <span class="lt-entry-days mono">${L.fmtNum(e.days)}<small>${daysWord(e.days)}</small></span>
  <//>`;
}

function RecordView({ record, onBack, onUpdate }) {
  const years = useMemo(() => L.yearsFor(record), [record]);
  const [year, setYear] = useState(() => L.currentYear());
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const sum = useMemo(() => L.summarise(record, year), [record, year]);
  const kindsThisYear = KIND_LIST.filter((k) => sum.entries.some((e) => e.kind === k.key));
  const shown = filter === "all" ? sum.entries : sum.entries.filter((e) => e.kind === filter);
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
  return html`<main class="lt-page lt-view">
    <${DemoBanner} />
    <${Card}>
      <div class="lt-person">
        <span class="lt-avatar" aria-hidden="true">${L.initials(record.full_name)}</span>
        <div style="min-width:0">
          <div class="lt-name">${record.full_name}</div>
          <div class="lt-meta">${meta}</div>
        </div>
      </div>
      <${UpdatedLine} iso=${record.updated_at} onRefresh=${refresh} busy=${busy} />
    <//>
    <${Card}>
      <${SectionHead} title="Your balance" subtitle=${`Leave in ${year}`}
        right=${years.length > 1 && html`<${SegToggle} small label="Year" value=${year} onChange=${setYear}
          options=${years.slice(0, 4).map((y) => ({ v: y, l: String(y) }))} />`} />
      <div class="lt-balances">
        ${sum.kinds.map((b) => html`<${BalanceTile} key=${b.kind} b=${b} year=${year} />`)}
      </div>
    <//>
    <${Card}>
      <${SectionHead} title=${`Leave taken in ${year}`}
        subtitle=${sum.entries.length ? `${sum.entries.length} ${sum.entries.length === 1 ? "entry" : "entries"}` : null} />
      ${kindsThisYear.length > 1 && html`<div style="margin:-4px 0 6px">
        <${SegToggle} small full label="Show" value=${filter} onChange=${setFilter}
          options=${[{ v: "all", l: "All" }, ...kindsThisYear.map((k) => ({ v: k.key, l: k.tab }))]} />
      </div>`}
      ${shown.length
        ? html`<div class="lt-list" key=${year + filter}>
            ${shown.map((e, i) => html`<${AnimatedRow} key=${e.id} index=${i}><${EntryRow} e=${e} /><//>`)}
          </div>`
        : html`<div class="lt-empty">No leave recorded in ${year}.</div>`}
    <//>
    <div style="padding:0 2px 18px">
      <button type="button" class="lt-btn is-block" onClick=${onBack}><${ArrowLeftIcon} /> Check another number</button>
      <p class="lt-hint" style="text-align:center;margin-top:12px">
        Leave counts toward the year it starts in. Something not right? Speak to ${CONTACT}.
      </p>
    </div>
  </main>`;
}

/* ============================================================= admin */
function AdminView() {
  const [user, setUser] = useState(undefined); // undefined while checking
  const [admin, setAdmin] = useState(null);
  const [members, setMembers] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [year, setYear] = useState(() => L.currentYear());
  const [q, setQ] = useState("");
  const [sheet, setSheet] = useState(null); // { emp, tab }
  const [entry, setEntry] = useState(null); // { emp, entry }
  const [adding, setAdding] = useState(false);
  const [table, setTable] = useState(null); // each rank's allowance
  const [tableErr, setTableErr] = useState("");
  const [rankDlg, setRankDlg] = useState(false);
  const [importing, setImporting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [leaving, setLeaving] = useState([]);

  useEffect(() => {
    let off;
    api.getUser().then(setUser, () => setUser(null));
    api.onAuthChange((u) => setUser(u)).then((f) => (off = f));
    return () => off?.();
  }, []);
  useEffect(() => {
    setAdmin(null);
    setMembers(null);
    if (!user) return;
    api.isAdmin().then(setAdmin, (e) => {
      setAdmin(false);
      setLoadErr(e.message);
    });
  }, [user?.email]);
  const reload = async () => {
    setLoadErr("");
    setTableErr("");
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
    if (admin) reload();
  }, [admin]);
  // After a change, fetch just that member again (their "updated" date moves too).
  const refreshOne = async (emp, newEmp = emp) => {
    try {
      const m = await api.getMember(newEmp);
      setMembers((list) => {
        const rest = (list || []).filter((x) => x.emp_no !== emp && x.emp_no !== newEmp);
        return (m ? [...rest, m] : rest).sort(byName);
      });
    } catch (e) {
      showToast(e.message);
    }
  };

  if (user === undefined || (user && admin === null && !loadErr))
    return html`<main class="lt-page lt-view"><${Card}><div class="lt-empty"><${Spinner} /></div><//></main>`;
  if (!user) return html`<${SignIn} />`;
  if (!admin) return html`<${NotAdmin} user=${user} error=${loadErr} />`;

  const active = (members || []).filter((m) => m.active);
  const totals = Object.fromEntries(L.KIND_KEYS.map((k) => [k, 0]));
  for (const m of active) {
    const s = L.summarise(m, year);
    for (const k of L.KIND_KEYS) totals[k] += s[k].taken;
  }
  const list = (members || []).filter((m) => L.matches(m, q));
  const sheetMember = sheet && (members || []).find((m) => m.emp_no === sheet.emp);
  const yearOpts = [L.currentYear() + 1, L.currentYear(), L.currentYear() - 1].map((y) => ({ v: y, l: String(y) }));

  return html`
    <main class="lt-page is-wide lt-view">
      <${DemoBanner} admin />
      <${Card}>
        <${SectionHead} title="Leave records"
          subtitle=${html`<span class="lt-signed"><span>Signed in as ${user.email}</span></span>`}
          right=${html`<button type="button" class="lt-btn is-sm" onClick=${async () => { await api.signOut(); showToast("Signed out"); }}>
            <${LogoutIcon} size=${15} /> Sign out</button>`} />
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
          <span class="label">Totals for</span>
          <${SegToggle} small label="Year" value=${year} onChange=${setYear} options=${yearOpts} />
        </div>
        <div class="lt-stats">
          <div class="lt-stat"><div class="lt-stat-num"><${AnimatedNumber} value=${active.length} from=${0} format=${(n) => String(Math.round(n))} /></div><div class="lt-stat-label">Active members</div></div>
          ${KIND_LIST.map((k) => html`<div key=${k.key} class=${cx("lt-stat", k.cls || "is-sick")}>
            <div class="lt-stat-num"><${AnimatedNumber} value=${totals[k.key]} from=${0} format=${L.fmtNum} /></div>
            <div class="lt-stat-label">${k.short} days taken</div></div>`)}
        </div>
        <div class="lt-toolbar">
          <button type="button" class="lt-btn is-accent" onClick=${() => setAdding(true)}><${PlusIcon} /> Add member</button>
          <button type="button" class="lt-btn" onClick=${() => setRankDlg(true)} disabled=${!table}><${CalendarIcon} size=${17} /> Rank allowances</button>
        </div>
        ${tableErr && html`<div class="lt-error" style="margin:-2px 0 10px">
          Rank allowances couldn't load (${tableErr}). If the app was just updated, paste the latest firestore.rules into Firebase (README, step 4), then reload.
        </div>`}
        <div class="lt-toolbar is-quiet">
          <button type="button" class="lt-btn" onClick=${() => setImporting(true)} disabled=${members == null}><${UploadIcon} /> Import members</button>
          <button type="button" class="lt-btn" onClick=${() => setDownloading(true)} disabled=${!members?.length}><${DownloadIcon} /> Download</button>
        </div>
      <//>
      <${Card} class="is-flush">
        <div style="padding:14px 14px 10px;display:flex;gap:8px">
          <label class="lt-search" style="flex:1">
            <span class="sr-only">Search members</span>
            <${SearchIcon} />
            <input class="lt-input" type="search" placeholder="Search members" value=${q}
              onInput=${(e) => setQ(e.currentTarget.value)} autocomplete="off" />
          </label>
          <button type="button" class="lt-icon-btn" aria-label="Reload" onClick=${() => { setMembers(null); reload(); }}><${RefreshIcon} /></button>
        </div>
        ${loadErr && html`<div class="lt-error" style="padding:0 18px 12px">${loadErr}</div>`}
        ${members == null && !loadErr
          ? html`<div aria-label="Loading members">${[0, 1, 2, 3].map(() => html`<div class="lt-skel"><i class="is-round" /><div style="flex:1;display:grid;gap:8px"><i style="width:55%" /><i style="width:35%" /></div></div>`)}</div>`
          : list.length
            ? html`<div class="lt-list">
                ${list.map((m, i) => html`<${AnimatedRow} key=${m.emp_no} index=${i}>
                  <${MemberRow} m=${m} year=${year} onOpen=${() => setSheet({ emp: m.emp_no, tab: "leave" })} /><//>`)}
              </div>`
            : members && html`<div class="lt-empty" style="padding-bottom:22px">
                ${q ? `No members match “${q}”.` : "No members yet. Add the first one above."}
              </div>`}
      <//>
      <p class="lt-hint" style="text-align:center;padding:0 12px 18px">
        Members see their own record by typing their employment number. Every change you make updates the date they see.
        Pills show days left for ${year}: S sick, D departmental, V vacation.
      </p>
    </main>
    ${sheetMember && html`<${MemberSheet} key=${"sheet"} member=${sheetMember} initialYear=${year} initialTab=${sheet.tab}
        leaving=${leaving} table=${table || {}}
        onClose=${() => setSheet(null)}
        onAddLeave=${(y) => setEntry({ emp: sheetMember.emp_no, entry: null, year: y })}
        onEditLeave=${(e) => setEntry({ emp: sheetMember.emp_no, entry: e, year: L.yearOf(e.start_date) })}
        onChanged=${(newEmp) => { const done = refreshOne(sheet.emp, newEmp); if (newEmp && newEmp !== sheet.emp) setSheet({ ...sheet, emp: newEmp }); return done; }}
        onDeleted=${() => { const emp = sheet.emp; setSheet(null); setMembers((l) => l.filter((m) => m.emp_no !== emp)); }} />`}
    ${entry && html`<${EntryDialog} ...${entry}
        name=${(members || []).find((m) => m.emp_no === entry.emp)?.full_name}
        onClose=${() => setEntry(null)}
        onSaved=${() => refreshOne(entry.emp)}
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
            setSheet({ emp, tab: "allowance" });
          }} />`}
      <//>`}
    ${rankDlg && html`<${RankAllowances} members=${members || []} table=${table || {}} onClose=${() => setRankDlg(false)}
        onSaved=${(t, changedMembers) => { setTable(t); if (changedMembers) reload(); }} />`}
    ${importing && html`<${ImportDialog} members=${members || []} table=${table} onClose=${() => setImporting(false)} onDone=${reload} />`}
    ${downloading && html`<${DownloadDialog} members=${members || []} table=${table} onClose=${() => setDownloading(false)} />`}
  `;
}

function MemberRow({ m, year, onOpen }) {
  const s = L.summarise(m, year);
  const pill = (b) => {
    const k = L.KINDS[b.kind];
    return html`<span key=${b.kind} class=${cx("lt-pill", k.cls, b.over && "is-over")}
      title=${b.left == null ? `${k.short}: no allowance set` : `${k.short}: ${L.fmtDays(b.left)} left`}>
      <small>${k.letter}</small>${b.left == null ? "–" : L.fmtNum(b.left)}</span>`;
  };
  return html`<button type="button" class="lt-member" onClick=${onOpen} style=${m.active ? undefined : "opacity:0.55"}>
    <span class="lt-avatar" aria-hidden="true">${L.initials(m.full_name)}</span>
    <span class="lt-member-main">
      <span class="lt-member-name">${m.full_name}</span>
      <span class="lt-member-sub">${[m.emp_no, L.rankLabel(m.rank), m.station, !m.active && "Inactive"].filter(Boolean).join(" · ")}</span>
    </span>
    <span class="lt-pills">${s.kinds.map(pill)}</span>
  </button>`;
}

function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
  return html`<main class="lt-page lt-view">
    <${DemoBanner} admin />
    <${Card} class="lt-hero">
      <div class="lt-hero-crest" style="width:72px;height:72px">
        <span class="lt-hero-glow" aria-hidden="true" />
        <img src=${CREST} alt="" width="72" height="72" />
      </div>
      <div class="lt-unit">Leave officer</div>
      <h2>Sign in</h2>
      <p>Sign in to add members and keep their sick, departmental and vacation leave up to date.</p>
      <form onSubmit=${submit} novalidate style="text-align:left">
        <${Field} label="Email">
          <input class="lt-input" type="email" autocomplete="username" value=${email} onInput=${(e) => setEmail(e.currentTarget.value)} />
        <//>
        <${Field} label="Password">
          <input class="lt-input" type="password" autocomplete="current-password" value=${password} onInput=${(e) => setPassword(e.currentTarget.value)} />
        <//>
        ${error && html`<div class="lt-error" role="alert" style="margin-bottom:10px">${error}</div>`}
        <button type="submit" class="lt-btn is-accent is-lg is-block" disabled=${busy}>${busy ? html`<${Spinner} /> Signing in…` : "Sign in"}</button>
      </form>
    <//>
    <div style="text-align:center;padding-bottom:18px"><a class="lt-btn" href="#"><${ArrowLeftIcon} /> Back to leave lookup</a></div>
  </main>`;
}

function NotAdmin({ user, error }) {
  return html`<main class="lt-page lt-view">
    <${Card}>
      <${SectionHead} title="This account can't make changes" subtitle=${`Signed in as ${user.email}`} />
      <p class="lt-muted" style="font-size:14px;line-height:1.5;margin:0 0 14px">
        ${error || "Only the leave officer's account can update records. If you should have access, ask whoever set up the app to add you."}
      </p>
      <button type="button" class="lt-btn is-block" onClick=${() => api.signOut()}><${LogoutIcon} /> Sign out</button>
    <//>
  </main>`;
}

/* ------------------------------------------------- one member's sheet */
function MemberSheet({ member, table, initialYear, initialTab, leaving, onClose, onAddLeave, onEditLeave, onChanged, onDeleted }) {
  const [tab, setTab] = useState(initialTab || "leave");
  const [year, setYear] = useState(initialYear);
  // Set when the officer saves a new rank (a promotion): the Allowance tab
  // then offers the new rank's allowance.
  const [promoted, setPromoted] = useState(false);
  const years = useMemo(() => {
    const ys = new Set([...L.yearsFor(member), L.currentYear() + 1]);
    return [...ys].sort((a, b) => b - a).slice(0, 4);
  }, [member]);
  const sum = L.summarise(member, year);
  const rankAllowance = table[L.findRank(member.rank)?.id] || null;
  const joined = L.joinYear(member.emp_no);
  const meta = [member.emp_no, L.rankLabel(member.rank), member.station, joined && `Joined ${joined}`, !member.active && "Inactive"].filter(Boolean).join(" · ");
  return html`<${Modal} sheet label=${member.full_name} maxWidth=${560} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} onClose=${close}>
        <div class="lt-person">
          <span class="lt-avatar" style="width:44px;height:44px;font-size:15px">${L.initials(member.full_name)}</span>
          <div style="min-width:0">
            <div class="lt-modal-title">${member.full_name}</div>
            <div class="lt-meta">${meta}</div>
          </div>
        </div>
      <//>
      <${UpdatedLine} iso=${member.updated_at} />
      <div style="margin:14px 0 12px">
        <${SegToggle} full label="Section" value=${tab} onChange=${setTab}
          options=${[{ v: "leave", l: "Leave" }, { v: "allowance", l: "Allowance" }, { v: "details", l: "Details" }]} />
      </div>
      ${tab !== "details" && html`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">
        <span class="label">Year</span>
        <${SegToggle} small label="Year" value=${year} onChange=${setYear} options=${years.map((y) => ({ v: y, l: String(y) }))} />
      </div>`}
      ${tab === "leave" && html`<div key=${"l" + year} class="lt-swap">
        <div class="lt-balances">
          ${sum.kinds.map((b) => html`<${BalanceTile} key=${b.kind} compact b=${b} year=${year} />`)}
        </div>
        <button type="button" class="lt-btn is-accent is-block" style="margin:14px 0 4px" onClick=${() => onAddLeave(year)}>
          <${PlusIcon} /> Add leave
        </button>
        ${sum.entries.length
          ? html`<div class="lt-list">${sum.entries.map((e, i) => html`<${AnimatedRow} key=${e.id} index=${i} leaving=${leaving.includes(e.id)}>
              <${EntryRow} e=${e} withYear onClick=${() => onEditLeave(e)} /><//>`)}</div>`
          : html`<div class="lt-empty">No leave recorded in ${year}.</div>`}
      </div>`}
      ${tab === "allowance" && html`<div key=${"a" + year} class="lt-swap">
        <${AllowanceForm} member=${member} rankAllowance=${rankAllowance} year=${year} promoted=${promoted}
          onSaved=${() => { setPromoted(false); onChanged(); }} />
      </div>`}
      ${tab === "details" && html`<div class="lt-swap">
        <${MemberForm} member=${member} onDeleted=${() => { close(); onDeleted(); }}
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

function numOrNull(s) {
  const t = String(s).trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}
/* Typed allowance boxes ({ sick: "10", … }) → days per kind, null where a
   box is empty, or an error message. */
function readAllowances(typed) {
  const vals = {};
  for (const k of KIND_LIST) {
    const v = numOrNull(typed[k.key] ?? "");
    if (v != null && (!(v >= 0) || v > 366)) return { error: `${k.short}: enter days from 0 to 366.` };
    if (v != null && L.roundHalf(v) !== v) return { error: `${k.short}: use whole or half days.` };
    vals[k.key] = v;
  }
  return { vals };
}
const typedFrom = (ent) => Object.fromEntries(KIND_LIST.map((k) => [k.key, ent?.[k.col] == null ? "" : String(ent[k.col])]));
/* "S 10 · D 20 · V 15", with – for a kind not set. */
const allowanceText = (ent) => KIND_LIST.map((k) => `${k.letter} ${ent?.[k.col] == null ? "–" : L.fmtNum(ent[k.col])}`).join(" · ");

function AllowanceBoxes({ typed, setTyped }) {
  return html`<div class="lt-row3">
    ${KIND_LIST.map((k) => html`<${Field} key=${k.key} label=${k.short}>
      <input class="lt-input mono" type="number" inputmode="decimal" min="0" step="0.5" value=${typed[k.key]} placeholder="–"
        aria-label=${`${k.label} (days)`}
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
    active: member ? member.active : true,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.currentTarget.type === "checkbox" ? e.currentTarget.checked : e.currentTarget.value });
  const save = async (e) => {
    e.preventDefault();
    if (!L.isValidEmpNo(f.emp_no)) return setError("Enter the 5 digits after JFB: the year they joined (2 digits), then their number (e.g. 14027).");
    if (!f.full_name.trim()) return setError("Enter their name.");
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
  const changingNo = member && L.normaliseEmpNo(f.emp_no) !== member.emp_no;
  // Ranks only change by promotion, and only the officer can change them.
  const promoting = !!(member && f.rank && f.rank !== L.rankLabel(member.rank));
  // A rank from before the list (or not on it) stays choosable.
  const offList = member?.rank && !L.findRank(member.rank) ? L.rankLabel(member.rank) : "";
  const joined = L.joinYear(f.emp_no);
  const noHint = changingNo
    ? `Their leave moves to ${L.normaliseEmpNo(f.emp_no) || "the new number"}. They'll need it to check their record.`
    : joined
      ? `Joined ${joined}.`
      : "The two digits after JFB are the year they joined.";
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
          ${L.RANKS.map((r) => html`<option key=${r.id} value=${r.abbr}>${r.abbr} (${r.name})</option>`)}
          ${offList && html`<option value=${offList}>${offList} (not on the list)</option>`}
        </select>
      <//>
      <${Field} label="Station"><input class="lt-input" value=${f.station} onInput=${set("station")} placeholder="e.g. Port Antonio" maxlength="60" /><//>
    </div>
    ${member && html`<${Switch} label="Active (can look up their record)" checked=${f.active} onChange=${(v) => setF({ ...f, active: v })} />`}
    ${error && html`<div class="lt-error" role="alert" style="margin-bottom:10px">${error}</div>`}
    <div style="display:flex;gap:8px">
      ${onCancel && html`<button type="button" class="lt-btn" style="flex:1" onClick=${onCancel}>Cancel</button>`}
      <button type="submit" class="lt-btn is-primary" style="flex:2" disabled=${busy}>
        ${busy ? html`<${Spinner} /> Saving…` : member ? "Save details" : "Add member"}
      </button>
    </div>
    ${member && html`<button type="button" class="lt-btn is-danger is-block" style="margin-top:18px" onClick=${remove}>
      <${TrashIcon} /> Delete member</button>`}
  </form>`;
}

/* -------------------------------------------------- add / edit leave */
function EntryDialog({ emp, name, entry, year, onClose, onSaved, onDeleted }) {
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
        const row = { ...f, days: Number(f.days) };
        const msg = L.checkEntry(row);
        if (msg) return setError(msg);
        setBusy(true);
        setError("");
        try {
          await api.saveEntry(emp, row);
          showToast(entry ? "Leave updated" : "Leave added");
          onSaved();
          close();
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      };
      const remove = async () => {
        const ok = await askConfirm({ title: "Delete this leave?", body: `${L.KINDS[entry.kind].label}, ${L.fmtRange(entry.start_date, entry.end_date, true)}.`, confirmLabel: "Delete", danger: true });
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
            <${SegToggle} full label="Kind of leave" value=${f.kind} onChange=${(v) => setF({ ...f, kind: v })}
              options=${KIND_LIST.map((k) => ({ v: k.key, l: k.short }))} />
          </div>
          <div class="lt-row2">
            <${Field} label="First day"><input class="lt-input" type="date" value=${f.start_date} onInput=${setDate("start_date")} /><//>
            <${Field} label="Last day"><input class="lt-input" type="date" value=${f.end_date} min=${f.start_date} onInput=${setDate("end_date")} /><//>
          </div>
          <${Field} label="Days counted" hint=${manualDays
              ? html`Typed by hand. <button type="button" class="lt-link" onClick=${() => { setManualDays(false); setF({ ...f, days: String(calDays || "") }); }}>Use ${calDays} calendar ${daysWord(calDays)}</button>`
              : "Worked out from the dates. Change it for half days or days that don't count."}>
            <input class="lt-input mono" type="number" inputmode="decimal" min="0.5" step="0.5" value=${f.days}
              onInput=${(e) => { setManualDays(true); setF({ ...f, days: e.currentTarget.value }); }} />
          <//>
          <${Collapse} open=${f.kind === "sick"}>
            <${Switch} label="Medical certificate received" checked=${f.certified} onChange=${(v) => setF({ ...f, certified: v })} />
          <//>
          <${Field} label="Note (optional)" hint="Shown to the member on their record.">
            <textarea class="lt-input" maxlength="500" value=${f.note} onInput=${(e) => setF({ ...f, note: e.currentTarget.value })} />
          <//>
          ${error && html`<div class="lt-error" role="alert">${error}</div>`}
          <div class="lt-sheet-actions">
            ${entry && html`<button type="button" class="lt-icon-btn" style="color:var(--holiday)" aria-label="Delete this leave" onClick=${remove}><${TrashIcon} /></button>`}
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
  const plural = (n) => `${n} ${n === 1 ? "member" : "members"}`;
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
      showToast(n ? `Saved. ${plural(n)} moved to the new figures` : "Rank allowances saved");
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
      showToast(`${year} allowance given to ${plural(fill.rows.length)}`);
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
      <${ModalHead} title="Rank allowances" sub="Days a year for each rank. New members and promotions are offered these." onClose=${close} />
      <form onSubmit=${save} novalidate>
        <div class="lt-ranktable">
          <span />
          ${KIND_LIST.map((k) => html`<span key=${k.key} class="lt-ranktable-head">${k.tab}</span>`)}
          ${L.RANKS.map((r) => html`
            <span key=${r.id} class="lt-ranktable-rank" title=${r.name}>${r.abbr}<small>${plural(count(r))}</small></span>
            ${KIND_LIST.map((k) => html`<input key=${r.id + k.key} class="lt-input mono" type="number" inputmode="decimal" min="0" step="0.5"
              placeholder="–" value=${typed[r.id][k.key]} onInput=${setBox(r.id, k.key)} aria-label=${`${r.name}, ${k.label} (days)`} />`)}`)}
        </div>
        <div class="lt-hint" style="margin:8px 0 12px" role="status">
          ${!dirty
            ? "A box left empty means no allowance of that kind for the rank."
            : moved || follow.kept.length
              ? `Saving moves ${plural(moved)} on the old figures to the new ones, from ${cy} on.${follow.kept.length ? ` ${plural(follow.kept.length)} with their own figures ${follow.kept.length === 1 ? "keeps" : "keep"} them.` : ""} Past years don't change.`
              : "Nobody is on the old figures, so no member's allowance changes. Use the button below to give them out."}
        </div>
        ${error && html`<div class="lt-error" role="alert" style="margin-bottom:10px">${error}</div>`}
        <button type="submit" class="lt-btn is-primary is-block" disabled=${!!busy || (!dirty && !bad)}>
          ${busy === "save" ? html`<${Spinner} /> Saving…` : "Save rank allowances"}
        </button>
      </form>
      <hr class="lt-divider" />
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
        <span class="label">Give them out for</span>
        <${SegToggle} small label="Year" value=${year} onChange=${setYear} options=${[cy, cy + 1].map((y) => ({ v: y, l: String(y) }))} />
      </div>
      <p class="lt-hint" style="margin:0 0 12px">
        ${fill.rows.length
          ? `${plural(fill.rows.length)} ${fill.rows.length === 1 ? "doesn't" : "don't"} have all of their ${year} allowance yet. Only what's missing is filled in, so days already entered are kept.`
          : `Every active member with a rank allowance has their ${year} allowance.`}
        ${fill.noRank.length > 0 && ` ${plural(fill.noRank.length)} with no rank on the list: set theirs one by one.`}
        ${fill.noAllowance.length > 0 && ` ${plural(fill.noAllowance.length)} in ranks with no allowance set.`}
      </p>
      <button type="button" class="lt-btn is-block" onClick=${fillIn} disabled=${!!busy || dirty || !fill.rows.length}>
        ${busy === "fill" ? html`<${Spinner} /> Saving…` : dirty ? "Save the table first" : `Give ${plural(fill.rows.length)} their ${year} allowance`}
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
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    if (file.size > 5_000_000) return setError("That file is too big to be a member list.");
    setError("");
    setText(await file.text());
  };
  const plural = (n) => `${n} ${n === 1 ? "member" : "members"}`;
  // Only into an empty table, so a backup never overwrites newer figures.
  const restoreTable = !!(res?.rankAllowances && Object.keys(res.rankAllowances).length && table && !Object.keys(table).length);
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
          showToast(restoreTable ? `${plural(n)} added, and the rank allowances` : `${plural(n)} added`);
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
            full name, rank, station (a heading row is fine). Ranks can be short (F/Fr.) or in full (Firefighter). Members already here are skipped.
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
            <div><b class="mono">${res.add.length}</b> to add${isBackup ? " (with their allowances and leave)" : ""}${restoreTable ? ", and the rank allowances" : ""}
              ${res.skipped > 0 && html` · <b class="mono">${res.skipped}</b> already here`}
              ${res.problems.length > 0 && html` · <b class="mono" style="color:var(--warn)">${res.problems.length}</b> ${res.problems.length === 1 ? "problem" : "problems"}`}</div>
            ${res.problems.length > 0 && html`<ul>${res.problems.slice(0, 6).map((p) => html`<li>${p}</li>`)}
              ${res.problems.length > 6 && html`<li>…and ${res.problems.length - 6} more.</li>`}</ul>`}
          </div>`}
          ${error && html`<div class="lt-error" role="alert" style="margin-bottom:10px">${error}</div>`}
          <div style="display:flex;gap:8px">
            <button type="button" class="lt-btn" style="flex:1" onClick=${close}>Cancel</button>
            <button type="submit" class="lt-btn is-primary" style="flex:1.4" disabled=${busy || !canAdd}>
              ${busy ? html`<${Spinner} /> Adding…` : res?.add.length ? `Add ${plural(res.add.length)}` : restoreTable ? "Restore rank allowances" : "Add"}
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
  const backup = () => {
    saveFile(`leave-tracker-backup-${stamp}.json`, "application/json",
      JSON.stringify({ app: "Leave Tracker", version: VERSION, exported_at: new Date().toISOString(), rank_allowances: table || undefined, members }, null, 1));
    showToast("Backup downloaded");
  };
  const leave = () => {
    saveFile(`leave-${stamp}.csv`, "text/csv", L.leaveCsv(members));
    showToast("Leave downloaded");
  };
  return html`<${Modal} label="Download" maxWidth=${440} onClose=${onClose}>
    ${(close) => html`
      <${ModalHead} title="Download" sub=${`All ${members.length} members, as they are now.`} onClose=${close} />
      <button type="button" class="lt-btn is-primary is-block" onClick=${backup}><${DownloadIcon} /> Backup of everything</button>
      <p class="lt-hint" style="margin:6px 2px 16px">
        Members, allowances, leave and the rank allowances in one file. Keep it somewhere safe (Files, iCloud Drive).
        To restore, choose it under <b>Import members</b>; anyone missing is put back.
      </p>
      <button type="button" class="lt-btn is-block" onClick=${leave}><${DownloadIcon} /> All leave as a spreadsheet</button>
      <p class="lt-hint" style="margin:6px 2px 4px">One row per spell of leave (CSV), for Numbers, Excel or Google Sheets.</p>
      <p class="lt-hint" style="margin:10px 2px 0;color:var(--warn)">Both files include sick leave. Treat them like the paper records.</p>
    `}
  <//>`;
}

/* =============================================================== app */
function App() {
  const route = useRoute();
  const [pref, setPref] = useTheme();
  const [record, setRecord] = useState(null);
  const showRecord = (rec) => {
    setRecord(rec);
    if (location.hash !== "#me") location.hash = "me";
    else window.scrollTo(0, 0);
  };
  const back = () => {
    if (history.length > 1 && location.hash === "#me") history.back();
    else location.hash = "";
  };
  let view;
  if (route === "admin") view = html`<${AdminView} key="admin" />`;
  else if (route === "me" && record) view = html`<${RecordView} key=${"rec" + record.emp_no} record=${record} onBack=${back} onUpdate=${setRecord} />`;
  else view = html`<${LookupView} key="lookup" onFound=${showRecord} />`;
  return html`
    <${Header} route=${route} />
    ${view}
    <${Footer} pref=${pref} setPref=${setPref} />
    <${ToastHost} />
    <${ConfirmHost} />`;
}

render(html`<${App} />`, document.getElementById("app"));
