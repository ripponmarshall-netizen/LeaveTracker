/* ui.js — shared pieces: cards, segmented control, counting numbers,
   folds, dialogs and bottom sheets (pull down to close), toasts, confirm.
   Ported from the Night Shift Calculator's components.jsx (same springs,
   same feel), on Preact + htm so there's no build step. */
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

export function Card({ class: cls, children, ...rest }) {
  return html`<section class=${cx("lt-card", cls)} ...${rest}>${children}</section>`;
}

export function SectionHead({ title, subtitle, right }) {
  return html`<div class="lt-head">
    <div style="min-width:0">
      <div class="lt-head-title">${title}</div>
      ${subtitle && html`<div class="lt-head-sub">${subtitle}</div>`}
    </div>
    ${right}
  </div>`;
}

/* SegToggle — an iOS segmented control. The active pill slides between
   options on a spring, swinging past and settling back. One Tab stop;
   the arrow keys move between options, as with radio buttons. */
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

/* AnimatedNumber — counts to the target like a critically damped spring:
   fastest at the start, easing onto the value without passing it (an
   overshoot would flash a wrong number of days). `from` counts up on mount. */
export function AnimatedNumber({ value, format = String, durationMs = 700, from }) {
  const [shown, setShown] = useState(from ?? value);
  const shownRef = useRef(shown);
  shownRef.current = shown;
  useEffect(() => {
    if (prefersReducedMotion() || shownRef.current === value) {
      setShown(value);
      return;
    }
    const start = performance.now(), a = shownRef.current, b = value;
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / durationMs);
      // x(t) = 1 − (1 + ωt)·e^(−ωt), scaled so it's settled by t = 1.
      const eased = t >= 1 ? 1 : 1 - (1 + 7 * t) * Math.exp(-7 * t);
      setShown(a + (b - a) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return html`<span class="mono">${format(shown)}</span>`;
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

/* Ring — how much of an allowance is used, drawn round from the top. */
export function Ring({ value, size = 30 }) {
  const r = (size - 4) / 2, c = 2 * Math.PI * r;
  const [v, setV] = useState(prefersReducedMotion() ? value : 0);
  useEffect(() => {
    const t = setTimeout(() => setV(value), 60);
    return () => clearTimeout(t);
  }, [value]);
  return html`<svg class="lt-ring" width=${size} height=${size} viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle class="is-track" cx=${size / 2} cy=${size / 2} r=${r} />
    <circle class="is-value" cx=${size / 2} cy=${size / 2} r=${r}
      stroke-dasharray=${c} stroke-dashoffset=${c * (1 - Math.max(0, Math.min(1, v)))} />
  </svg>`;
}

/* AnimatedRow — one row of a list: rises in a beat after the row above and
   folds away when `leaving`. */
export function AnimatedRow({ index = 0, leaving, children }) {
  return html`<div class=${cx("lt-row", leaving && "is-leaving")}>
    <div><div class="lt-row-in" style=${{ animationDelay: `${Math.min(index, 10) * 35 + 60}ms` }}>${children}</div></div>
  </div>`;
}

/* ----- toasts ----- */
export function showToast(message, opts) {
  window.dispatchEvent(new CustomEvent("lt-toast", { detail: { message, action: opts?.action || null } }));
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
      setToast({ id: Date.now(), message: String(d.message || ""), action: d.action });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => dismissRef.current(), d.action ? 6000 : 2400);
    };
    window.addEventListener("lt-toast", on);
    return () => window.removeEventListener("lt-toast", on);
  }, []);
  // The live region stays in the page; screen readers miss one that appears
  // together with its message.
  return html`<div class="lt-toast-wrap" role="status" aria-live="polite">
    ${toast && html`<div key=${toast.id} class=${cx("lt-toast", toast.action && "has-action", toast.leaving && "is-leaving")}>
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
    <div style="min-width:0;flex:1">
      ${children || html`<div class="lt-modal-title">${title}</div>`}
      ${sub && html`<div class="lt-head-sub">${sub}</div>`}
    </div>
    <button type="button" class="lt-icon-btn" style="color:var(--ink-dim)" aria-label="Close" onClick=${onClose}><${XIcon} /></button>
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
      <div style="font-size:17px;font-weight:600">${title}</div>
      ${body && html`<div style="font-size:13.5px;color:var(--ink-dim);line-height:1.5;margin-top:6px">${body}</div>`}
      <div style="display:flex;gap:8px;margin-top:18px;justify-content:flex-end">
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

/* ----- icons (SF Symbols-like, stroked so they stay crisp) ----- */
const svg = (size, body, extra = "") =>
  html`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style=${extra}>${body}</svg>`;
export const XIcon = ({ size = 13 }) =>
  html`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 2l10 10M12 2L2 12" /></svg>`;
export const LockIcon = ({ size = 18 }) =>
  svg(size, html`<rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V7.5a4 4 0 0 1 8 0V11" />`);
export const SearchIcon = ({ size = 17 }) => svg(size, html`<circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />`);
export const PlusIcon = ({ size = 17 }) => svg(size, html`<path d="M12 5v14M5 12h14" />`, "stroke-width:2.2");
const CHEVRONS = { down: "M6 9l6 6 6-6", up: "M6 15l6-6 6 6", left: "M15 6l-6 6 6 6", right: "M9 6l6 6-6 6" };
export const ChevronIcon = ({ size = 14, dir = "right" }) => svg(size, html`<path d=${CHEVRONS[dir] || CHEVRONS.right} />`, "stroke-width:2.2");
export const ArrowLeftIcon = ({ size = 17 }) => svg(size, html`<path d="M19 12H5M11 18l-6-6 6-6" />`);
export const LogoutIcon = ({ size = 17 }) =>
  svg(size, html`<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5M5 12h11" />`);
export const RefreshIcon = ({ size = 17 }) =>
  svg(size, html`<path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" />`);
export const CalendarIcon = ({ size = 18 }) =>
  svg(size, html`<rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" />`);
/* The app's mark (also the home-screen icon): a calendar with a dot for each
   kind of leave, in their colours. */
export const MarkIcon = ({ size = 18 }) =>
  svg(size, html`<rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" />
    <circle cx="9" cy="15.25" r="1.85" fill="var(--sick)" stroke="none" /><circle cx="15" cy="15.25" r="1.85" fill="var(--dept)" stroke="none" />`);
export const EyeIcon = ({ size = 18 }) =>
  svg(size, html`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" />`);
export const EyeOffIcon = ({ size = 18 }) =>
  svg(size, html`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /><path d="M4 4l16 16" />`);
export const RemarkIcon = ({ size = 16 }) =>
  svg(size, html`<path d="M20 12.5a7.5 7.5 0 0 1-11 6.6L4 20l1.2-4.2A7.5 7.5 0 1 1 20 12.5z" /><path d="M9 11h6M9 14h4" />`);
export const HistoryIcon = ({ size = 16 }) =>
  svg(size, html`<path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4.5V9h4.5" /><path d="M12 8v4.2l2.8 1.8" />`);
export const ClockIcon = ({ size = 18 }) => svg(size, html`<circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" />`);
export const ShieldIcon = ({ size = 18 }) =>
  svg(size, html`<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8.3-7.5 9.5-4.3-1.2-7.5-5-7.5-9.5V6z" /><path d="M9 12l2 2 4-4" />`);
export const CheckIcon = ({ size = 12 }) => svg(size, html`<path d="M5 12.5l4.5 4.5L19 7.5" />`, "stroke-width:2.6");
export const UploadIcon = ({ size = 16 }) => svg(size, html`<path d="M12 15V4M7 9l5-5 5 5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" />`);
export const DownloadIcon = ({ size = 16 }) => svg(size, html`<path d="M12 4v11M7 10l5 5 5-5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" />`);
export const TrashIcon = ({ size = 16 }) =>
  svg(size, html`<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />`);
