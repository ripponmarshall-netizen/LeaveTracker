/* ui.js — shared pieces: sections, segmented control, folds, dialogs and
   bottom sheets (pull down to close), toasts, confirm and icons. The sheet's
   pull-down comes from the Night Shift Calculator. Preact + htm, so there's
   no build step. */
import { html, render, useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from "./vendor/preact-htm.js";

export { html, render, useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback };

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

/* From this width a "sheet" opens as a panel from the right (styles.css
   uses the same width), so it isn't pulled down to close. */
export const DRAWER_MQ = "(min-width: 900px)";
const isDrawer = () => typeof window !== "undefined" && window.matchMedia && matchMedia(DRAWER_MQ).matches;

/* A part of a page: a ruled section, not a box. */
export function Section({ class: cls, children, ...rest }) {
  return html`<section class=${cx("lt-section", cls)} ...${rest}>${children}</section>`;
}

export function SectionHead({ title, subtitle, right }) {
  return html`<div class="lt-head">
    <div>
      <h2 class="lt-head-title">${title}</h2>
      ${subtitle && html`<div class="lt-head-sub">${subtitle}</div>`}
    </div>
    ${right}
  </div>`;
}

/* SegToggle — a few options side by side, the chosen one filled in. The fill
   slides across. One Tab stop; the arrow keys move between options, as with
   radio buttons. */
export function SegToggle({ options, value, onChange, small, full, label }) {
  const rootRef = useRef(null);
  const [pill, setPill] = useState(null);
  const activeIndex = options.findIndex((o) => o.v === value);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const el = root.querySelectorAll("[data-seg]")[activeIndex];
      setPill(el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [activeIndex, options.length, options.map((o) => o.l).join("|")]);
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || !options.length) return;
    e.preventDefault();
    const i = (Math.max(0, activeIndex) + step + options.length) % options.length;
    onChange(options[i].v);
    requestAnimationFrame(() => rootRef.current?.querySelectorAll("[data-seg]")[i]?.focus());
  };
  return html`<div ref=${rootRef} role="radiogroup" aria-label=${label} onKeyDown=${onKeyDown}
    class=${cx("lt-seg", small && "is-small", full && "is-full", pill && "is-measured")}>
    ${pill && html`<span aria-hidden="true" class="lt-seg-pill"
      style=${{ width: pill.w + "px", height: pill.h + "px", transform: `translate(${pill.x}px, ${pill.y}px)` }} />`}
    ${options.map(
      (o, i) => html`<button key=${String(o.v)} type="button" data-seg role="radio" aria-checked=${o.v === value ? "true" : "false"}
        tabIndex=${i === Math.max(0, activeIndex) ? 0 : -1} onClick=${() => o.v !== value && onChange(o.v)}>${o.l}</button>`,
    )}
  </div>`;
}

/* Collapse — opens and closes by animating grid rows (no measuring). Closed
   content is inert, so Tab and screen readers skip it. */
export function Collapse({ open, children }) {
  const [settled, setSettled] = useState(open);
  useEffect(() => {
    if (!open) return setSettled(false);
    if (prefersReducedMotion()) return setSettled(true);
    const t = setTimeout(() => setSettled(true), 420);
    return () => clearTimeout(t);
  }, [open]);
  return html`<div class=${cx("lt-collapse", open && "is-open", open && settled && "is-settled")}>
    <div inert=${open ? undefined : true} aria-hidden=${open ? undefined : "true"}>${children}</div>
  </div>`;
}

/* FoldRow — one row of a list; it folds away when `leaving`. */
export function FoldRow({ leaving, children }) {
  return html`<div class=${cx("lt-row", leaving && "is-leaving")}><div>${children}</div></div>`;
}

/* Rows standing in for a list that's still loading. */
export function SkeletonRows({ label = "Loading" }) {
  return html`<div role="status" aria-label=${label}>${[62, 48, 56, 44].map(
    (w) => html`<div key=${w} class="lt-skel"><i style=${{ width: w + "%" }} /><i style=${{ width: w - 18 + "%" }} /></div>`,
  )}</div>`;
}

/* ----- toasts ----- */
export function showToast(message, opts) {
  window.dispatchEvent(new CustomEvent("lt-toast", { detail: { message, action: opts?.action || null, bad: !!opts?.bad } }));
}
export function ToastHost() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const dismiss = () => {
    clearTimeout(timer.current);
    if (prefersReducedMotion()) return setToast(null);
    setToast((t) => (t ? { ...t, leaving: true } : t));
    timer.current = setTimeout(() => setToast(null), 200);
  };
  const dismissRef = useRef(dismiss);
  dismissRef.current = dismiss;
  useEffect(() => {
    const on = (e) => {
      const d = e.detail || {};
      const message = String(d.message || "");
      setToast({ id: Date.now(), message, action: d.action, bad: d.bad });
      clearTimeout(timer.current);
      // Long enough to read: a long message stays longer.
      timer.current = setTimeout(() => dismissRef.current(), Math.max(d.action ? 6000 : 2400, Math.min(9000, 900 + message.length * 60)));
    };
    window.addEventListener("lt-toast", on);
    return () => window.removeEventListener("lt-toast", on);
  }, []);
  // The live region stays in the page; screen readers miss one that appears
  // together with its message.
  return html`<div class="lt-toast-wrap" role="status" aria-live="polite">
    ${toast && html`<div key=${toast.id} class=${cx("lt-toast", toast.action && "has-action", toast.leaving && "is-leaving")}>
      <i class=${cx("lt-toast-mark", toast.bad && "is-bad")} aria-hidden="true">${toast.bad ? "!" : html`<${CheckIcon} size=${13} />`}</i>
      <span>${toast.message}</span>
      ${toast.action && html`<button type="button" onClick=${() => { toast.action.onClick?.(); dismiss(); }}>${toast.action.label}</button>`}
    </div>`}
  </div>`;
}

/* ----- dialogs and sheets ----- */

// Open dialogs, top last: Escape closes only the top one, and Tab stays
// inside it. While any is open the page behind doesn't scroll.
const stack = [];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function lockPage() {
  const root = document.documentElement, on = stack.length > 0;
  if (on === root.classList.contains("lt-locked")) return;
  // A desktop scrollbar's room is kept while it's hidden (0 on phones).
  root.style.paddingRight = on ? `${Math.max(0, window.innerWidth - root.clientWidth)}px` : "";
  root.classList.toggle("lt-locked", on);
}
if (typeof window !== "undefined") {
  window.addEventListener("keydown", (e) => {
    const top = stack[stack.length - 1];
    if (!top) return;
    if (e.key === "Escape") {
      e.preventDefault();
      top.close.current();
      return;
    }
    if (e.key !== "Tab" || !top.el.current) return;
    const box = top.el.current;
    const els = [...box.querySelectorAll(FOCUSABLE)].filter((el) => !el.closest("[inert]") && el.getClientRects().length);
    if (!els.length) return e.preventDefault();
    const first = els[0], last = els[els.length - 1], at = document.activeElement;
    if (e.shiftKey && (at === first || at === box || !box.contains(at))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (at === last || !box.contains(at))) {
      e.preventDefault();
      first.focus();
    }
  });
}

/* springTo — move a value to `to` as a mass on a damped spring, starting at
   `from` with `velocity` (units per second). Returns a function that stops it. */
export function springTo({ from, to, velocity = 0, stiffness = 520, damping = 34, onUpdate, onDone }) {
  let x = from, v = velocity, last = null, raf = 0;
  const step = (now) => {
    let dt = last == null ? 1 / 60 : Math.min(0.064, (now - last) / 1000);
    last = now;
    while (dt > 0) {
      const h = Math.min(dt, 1 / 240);
      v += (-stiffness * (x - to) - damping * v) * h;
      x += v * h;
      dt -= h;
    }
    if (Math.abs(x - to) < 0.3 && Math.abs(v) < 8) {
      onUpdate(to);
      onDone?.();
      return;
    }
    onUpdate(x);
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/* useSheetDrag — pull a bottom sheet down to close it, as on iOS. Only when
   the sheet is scrolled to its top and the finger moves mostly down. A quick
   flick or a pull past a third of its height flings it away at the finger's
   speed; anything less springs back, carrying the release velocity. */
function useSheetDrag(sheetRef, backdropRef, close, enabled) {
  const [flung, setFlung] = useState(false);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const el = enabled && sheetRef.current;
    if (!el) return;
    let start = null, dragging = false, offset = 0, samples = [], stopSpring = null, done = false;
    const setY = (y) => {
      offset = y;
      el.style.transform = y ? `translateY(${y}px)` : "";
      const bd = backdropRef.current;
      if (bd) bd.style.opacity = y > 0 ? String(Math.max(0.25, 1 - y / (el.offsetHeight * 1.4))) : "";
    };
    const onStart = (e) => {
      if (done || e.touches.length !== 1 || isDrawer()) return (start = null);
      stopSpring?.();
      stopSpring = null;
      const t = e.touches[0];
      start = { x: t.clientX, y: t.clientY, base: offset };
      dragging = false;
      samples = [{ y: t.clientY, t: e.timeStamp }];
    };
    const onMove = (e) => {
      if (!start || done) return;
      const t = e.touches[0];
      const dx = t.clientX - start.x, dy = t.clientY - start.y;
      if (!dragging) {
        // Don't take over a gesture that started in a text box.
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return (start = null);
        if (el.scrollTop <= 0 && dy > 0 && e.cancelable) e.preventDefault();
        if (el.scrollTop > 0 || dy < 8 || Math.abs(dy) < Math.abs(dx) * 1.2) {
          if (Math.abs(dx) > 10 || dy < -8 || el.scrollTop > 0) start = null;
          return;
        }
        dragging = true;
        start.y = t.clientY;
        el.getAnimations?.().forEach((an) => {
          try {
            an.finish();
          } catch {}
        });
      }
      e.preventDefault();
      const raw = start.base + (t.clientY - start.y);
      setY(raw >= 0 ? raw : -(1 - 1 / (1 + (-raw * 0.55) / 120)) * 120);
      samples.push({ y: t.clientY, t: e.timeStamp });
      while (samples.length > 2 && e.timeStamp - samples[0].t > 90) samples.shift();
    };
    const onEnd = (e) => {
      if (!start) return;
      start = null;
      if (!dragging) return;
      dragging = false;
      const a = samples[0], b = samples[samples.length - 1];
      const ms = Math.max(1, (b?.t ?? 0) - (a?.t ?? 0));
      const stale = e.timeStamp - (b?.t ?? 0) > 80;
      const v = stale ? 0 : ((b?.y ?? 0) - (a?.y ?? 0)) / ms;
      const h = el.offsetHeight;
      if (offset > 0 && (v > 0.5 || offset > h / 3)) {
        done = true;
        setFlung(true);
        const dist = h + 140 - offset;
        const dur = Math.round(Math.max(110, Math.min(180, dist / Math.max(v, 1.6))));
        el.style.transition = `transform ${dur}ms cubic-bezier(0.3, 0.7, 0.6, 1)`;
        const bd = backdropRef.current;
        if (bd) {
          bd.style.transition = `opacity ${dur + 40}ms ease-out`;
          bd.style.opacity = "0";
        }
        requestAnimationFrame(() => (el.style.transform = `translateY(${h + 140}px)`));
        closeRef.current();
        return;
      }
      if (prefersReducedMotion()) return setY(0);
      stopSpring = springTo({ from: offset, to: 0, velocity: v * 1000, onUpdate: setY, onDone: () => (stopSpring = null) });
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      stopSpring?.();
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [enabled]);
  return flung;
}

/* Modal — the dimmed backdrop and the card every dialog shares. `sheet`
   makes it a bottom sheet you can pull down to close. onClose runs after
   the exit animation; call the `close` passed to children to animate out.
   Render modals outside the rising screen (.lt-view), never inside a card. */
export function Modal({ onClose, sheet, label, maxWidth = 520, zIndex = 70, role = "dialog", children }) {
  const ref = useRef(null);
  const backdropRef = useRef(null);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    setTimeout(() => onCloseRef.current?.(), prefersReducedMotion() ? 0 : 180);
  }, []);
  const closeRef = useRef(close);
  useEffect(() => {
    const entry = { close: closeRef, el: ref };
    stack.push(entry);
    lockPage();
    const prev = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      lockPage();
      if (prev && prev.focus && document.contains(prev)) prev.focus({ preventScroll: true });
    };
  }, []);
  const flung = useSheetDrag(ref, backdropRef, close, sheet);
  const downOnBackdrop = useRef(false);
  const st = cx(closing && "is-closing", flung && "is-flung");
  return html`<div ref=${backdropRef} class=${cx("lt-backdrop", sheet && "is-bottom", st)} style=${{ zIndex }}
      onPointerDown=${(e) => (downOnBackdrop.current = e.target === e.currentTarget)}
      onClick=${(e) => e.target === e.currentTarget && downOnBackdrop.current && close()}>
    <div ref=${ref} tabIndex="-1" role=${role} aria-modal="true" aria-label=${label}
      class=${cx("lt-modal", sheet ? "is-sheet" : "is-center", st)} style=${{ maxWidth: maxWidth + "px" }}>
      ${sheet && html`<span class="lt-grabber" aria-hidden="true" />`}
      ${typeof children === "function" ? children(close) : children}
    </div>
  </div>`;
}

export function ModalHead({ title, sub, onClose, children }) {
  return html`<div class="lt-modal-head">
    <div>
      ${children || html`<div class="lt-modal-title">${title}</div>`}
      ${sub && html`<div class="lt-head-sub">${sub}</div>`}
    </div>
    <button type="button" class="lt-icon-btn is-quiet" aria-label="Close" onClick=${onClose}><${XIcon} /></button>
  </div>`;
}

/* askConfirm — an in-app confirm(). Resolves true when confirmed. */
export function askConfirm(opts) {
  return new Promise((resolve) => window.dispatchEvent(new CustomEvent("lt-confirm", { detail: { opts: opts || {}, resolve } })));
}
export function ConfirmHost() {
  const [req, setReq] = useState(null);
  const answer = useRef(false);
  useEffect(() => {
    const on = (e) =>
      setReq((cur) => {
        cur?.resolve(false);
        answer.current = false;
        return { id: Date.now(), ...e.detail };
      });
    window.addEventListener("lt-confirm", on);
    return () => window.removeEventListener("lt-confirm", on);
  }, []);
  if (!req) return null;
  const { title, body, confirmLabel = "OK", danger } = req.opts;
  return html`<${Modal} key=${req.id} zIndex=${95} maxWidth=${380} role="alertdialog" label=${title}
      onClose=${() => { req.resolve(answer.current); setReq(null); }}>
    ${(close) => html`
      <div class="lt-modal-title">${title}</div>
      ${body && html`<p class="lt-confirm-body">${body}</p>`}
      <div class="lt-btnrow is-end">
        <button type="button" class="lt-btn" onClick=${() => { answer.current = false; close(); }}>Cancel</button>
        <button type="button" class=${cx("lt-btn", danger ? "is-danger-solid" : "is-primary")}
          onClick=${() => { answer.current = true; close(); }}>${confirmLabel}</button>
      </div>`}
  <//>`;
}

/* ----- small controls ----- */
export function Field({ label, hint, children }) {
  return html`<label class="lt-field">
    <span class="label">${label}</span>
    ${children}
    ${hint && html`<div class="lt-hint">${hint}</div>`}
  </label>`;
}

export function Switch({ checked, onChange, label }) {
  return html`<label class="lt-switch-row">
    <span>${label}</span>
    <input type="checkbox" class="lt-switch" checked=${checked} onChange=${(e) => onChange(e.currentTarget.checked)} />
  </label>`;
}

export function Spinner() {
  return html`<span class="lt-spin" aria-hidden="true" />`;
}

/* ----- icons -----
   Only where an icon does a job: a button too small for words, a sort
   direction, a search box. Square ends, to go with the squares. */
const svg = (size, body, width = 1.8) =>
  html`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${width}>${body}</svg>`;
export const XIcon = ({ size = 18 }) => svg(size, html`<path d="M5 5l14 14M19 5L5 19" />`);
export const SearchIcon = ({ size = 18 }) => svg(size, html`<circle cx="10.5" cy="10.5" r="6.5" /><path d="M20.5 20.5l-5.3-5.3" />`);
const CHEVRONS = { down: "M6 9l6 6 6-6", up: "M6 15l6-6 6 6", right: "M9 6l6 6-6 6", both: "M7 9.5l5-5 5 5M7 14.5l5 5 5-5" };
export const ChevronIcon = ({ size = 14, dir = "right" }) => svg(size, html`<path d=${CHEVRONS[dir] || CHEVRONS.right} />`, 2.2);
export const RefreshIcon = ({ size = 18 }) => svg(size, html`<path d="M20 11.5a8 8 0 1 0-2.4 5.7" /><path d="M20.5 4.5v7h-7" />`);
export const EyeIcon = ({ size = 20 }) =>
  svg(size, html`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" />`);
export const EyeOffIcon = ({ size = 20 }) =>
  svg(size, html`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /><path d="M4 4l16 16" />`);
export const CheckIcon = ({ size = 12 }) => svg(size, html`<path d="M4.5 12.5l5 5L20 6.5" />`, 2.8);
export const TrashIcon = ({ size = 18 }) => svg(size, html`<path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V3.5h6V7" />`);
export const PlusIcon = ({ size = 20 }) => svg(size, html`<path d="M12 5v14M5 12h14" />`, 2.2);
export const ArrowIcon = ({ size = 16 }) => svg(size, html`<path d="M7 17L17 7M8.5 7H17v8.5" />`, 2);
export const PeopleIcon = ({ size = 20 }) =>
  svg(size, html`<circle cx="9" cy="8" r="3.5" /><path d="M2.5 19.5c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c1.9.8 3.1 2.5 3.5 4.9" />`);
export const InboxIcon = ({ size = 20 }) => svg(size, html`<path d="M3.5 13.5L6 5h12l2.5 8.5V19h-17zM3.5 13.5H9c0 1.7 1.3 3 3 3s3-1.3 3-3h5.5" />`);
export const ClockIcon = ({ size = 20 }) => svg(size, html`<circle cx="12" cy="12" r="8.5" /><path d="M12 7v5.3l3.5 2" />`);
export const BarsIcon = ({ size = 20 }) => svg(size, html`<path d="M5 20v-6M12 20V4M19 20v-9" />`, 3);
/* The two kinds of leave: a thermometer for sick, a calendar for departmental. */
const KIND_PATHS = {
  sick: () => html`<path d="M14 13.7V5.5a2.5 2.5 0 0 0-5 0v8.2a4.5 4.5 0 1 0 5 0z" /><path d="M11.5 10v7.5M17.5 6H20M17.5 9.5H20" />`,
  departmental: () => html`<rect x="4" y="5.5" width="16" height="14.5" rx="3" /><path d="M4 10.5h16M8.5 3v4M15.5 3v4" />`,
};
export const KindIcon = ({ kind, size = 20 }) => svg(size, (KIND_PATHS[kind] || KIND_PATHS.departmental)());

/* The circles from the app's icon: indigo, a ringed sun and coral. They grow
   in with the page, then drift. Decoration only. */
export function Orbs() {
  return html`<div class="lt-orbs" aria-hidden="true"><i class="is-ring" /><i class="is-sun" /><i class="is-indigo" /><i class="is-coral" /></div>`;
}

/* A heading in two weights: light, with its last word (or `strong`) bold. */
export function Split({ text, strong }) {
  const t = String(text || ""), at = strong ? t.lastIndexOf(strong) : t.trimEnd().lastIndexOf(" ") + 1;
  if (at <= 0) return html`<b>${t}</b>`;
  return html`<span class="is-light">${t.slice(0, at)}</span><b>${t.slice(at)}</b>`;
}

/* Dock: on a phone, a floating bar with a screen's main actions in reach of
   a thumb. Wide screens have them in view already (styles.css hides it).
   items: { id, label, icon, onClick, badge?, main?, on? }. */
export function Dock({ label, items }) {
  return html`<nav class="lt-dock" aria-label=${label}>
    ${items.map((x) => html`<button key=${x.id} type="button" class=${cx(x.main && "is-main", x.on && "is-on")} aria-label=${x.label}
      aria-current=${x.on ? "true" : undefined} onClick=${x.onClick}>
      ${x.icon}<span aria-hidden="true">${x.short || x.label}</span>
      ${x.badge > 0 && html`<i key=${x.badge} class="lt-badge" aria-hidden="true">${x.badge}</i>`}
    </button>`)}
  </nav>`;
}
/* Which of a page's parts (element ids, in order) is being read, and a way
   to go to one. For a Dock that moves around a long page. */
export function useParts(ids) {
  const [at, setAt] = useState(ids[0]);
  useEffect(() => {
    let raf = 0;
    const look = () => {
      raf = 0;
      const root = document.documentElement;
      const end = root.scrollHeight - window.innerHeight - window.scrollY < 4 && window.scrollY > 0;
      const seen = ids.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.4);
      setAt(end ? ids[ids.length - 1] : seen[seen.length - 1] || ids[0]);
    };
    const on = () => (raf ||= requestAnimationFrame(look));
    addEventListener("scroll", on, { passive: true });
    return () => {
      removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, [ids.join()]);
  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  return [at, go];
}

/* useGlide — when a list is put in another order, its rows glide from where
   they were instead of jumping. `order` says what order they're in (their
   keys, joined); rows carry the same key as data-k. */
export function useGlide(order) {
  const ref = useRef(null);
  const was = useRef(null);
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return void (was.current = null);
    const old = was.current, now = new Map();
    const rows = [...list.children];
    for (const el of rows) now.set(el.dataset.k, el.offsetTop);
    was.current = now;
    if (!old || prefersReducedMotion() || !list.animate) return;
    const top = list.getBoundingClientRect().top, vh = window.innerHeight;
    for (const el of rows) {
      const to = now.get(el.dataset.k), from = old.get(el.dataset.k);
      if (top + to > vh + 80 || top + to < -160) continue; // out of sight
      if (from == null) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
      else if (from !== to) {
        const dy = Math.max(-vh, Math.min(vh, from - to));
        el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.22, 0.9, 0.3, 1)" });
      }
    }
  }, [order]);
  return ref;
}

/* The app's mark (also the home-screen icon): the circles, on a tile. */
export const MarkIcon = ({ size = 32 }) => html`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 32 32">
  <defs><clipPath id="lt-mark"><rect width="32" height="32" rx="10" /></clipPath></defs>
  <g clip-path="url(#lt-mark)"><path fill="#ffe8d1" d="M0 0h32v32H0z" /><circle cx="23" cy="9" r="12.5" fill="#fff" /><circle cx="23" cy="9" r="8.5" fill="#fcd670" />
  <circle cx="9.5" cy="15.5" r="5.5" fill="#4d4fbe" /><circle cx="19" cy="25" r="3.5" fill="#e4604f" /></g>
</svg>`;
