import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./ui";

/** The dock starts to shrink when its natural top is this close (px) to the header. */
const DOCK_DISTANCE = 72;

/**
 * Keeps ONE search form. It scrolls with the page, then sticks under or inside the header as a compact
 * "Where to?" pill that opens the same form on tap. The wrapper keeps its height, so nothing below moves.
 * Needs a zero-height sibling (the sentinel) placed where the dock would sit in the flow.
 */
export function SearchDock({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  const sentinel = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const [docked, setDocked] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let raf = 0;
    let stickTop = 0;
    let isDocked = false;
    const measure = () => {
      if (wrap.current) stickTop = parseFloat(getComputedStyle(wrap.current).top) || 0;
    };
    const update = () => {
      raf = 0;
      const w = wrap.current;
      const s = sentinel.current;
      if (!w || !s) return;
      const next = s.getBoundingClientRect().top - stickTop <= DOCK_DISTANCE;
      if (next === isDocked) return;
      isDocked = next;
      if (next) {
        w.style.height = `${w.offsetHeight}px`; // the slot stays: no layout shift
        // Someone typing in the form keeps their place: the panel stays open.
        if (w.contains(document.activeElement)) setOpen(true);
      } else {
        w.style.height = "";
        setOpen(false);
      }
      setDocked(next);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      schedule();
    };
    measure();
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!docked || !open) return;
    const onDown = (e: PointerEvent) => {
      // The date picker lives in a portal outside the dock: a click in it is not a click away.
      if (!wrap.current?.contains(e.target as Node) && !(e.target as Element).closest?.(".dp-layer")) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector(".dp-layer")) {
        setOpen(false);
        pill.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [docked, open]);

  return (
    <>
      <div ref={sentinel} className="dock-sentinel" aria-hidden="true" />
      <div ref={wrap} className={`search-dock${docked ? " is-docked" : ""}${open ? " is-open" : ""}`}>
        <div className="dock-card">
          <button ref={pill} type="button" className="dock-pill" aria-expanded={open} aria-controls="search-panel" onClick={() => setOpen((o) => !o)}>
            <Icon name="search" size={18} />
            <span>Where to?</span>
            <span className="dock-chev" aria-hidden="true">
              <Icon name="chevronDown" size={16} />
            </span>
          </button>
          <div className="dock-panel" id="search-panel">
            <div className="dock-panel-in">{children}</div>
          </div>
        </div>
        {hint && <div className="dock-hint">{hint}</div>}
      </div>
    </>
  );
}
