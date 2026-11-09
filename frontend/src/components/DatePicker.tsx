import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { formatDate, localDay } from "../lib/format";
import { FieldShell } from "./forms";
import { Icon } from "./ui";

// English labels, as the rest of the app. Weeks start on Monday.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** YYYY-MM-DD to a local date at midnight. */
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d: Date, n: number) => {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
};
const dayLabel = (d: Date) => `${DAYS[(d.getDay() + 6) % 7]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const FOCUSABLE = "button:not(:disabled):not([tabindex='-1'])";

interface PopupProps {
  value: string;
  min?: string;
  max?: string;
  label: string;
  anchor: HTMLElement;
  onPick: (iso: string) => void;
  /** `refocus`: give the focus back to the field (Escape, pick), not on a click elsewhere. */
  onClose: (refocus: boolean) => void;
}

function Popup({ value, min, max, label, anchor, onPick, onClose }: PopupProps) {
  const minD = min ? parse(min) : null;
  const maxD = max ? parse(max) : null;
  const clamp = (d: Date) => (minD && d < minD ? minD : maxD && d > maxD ? maxD : d);
  const today = parse(localDay(new Date()));
  const [focusDay, setFocusDay] = useState(() => clamp(value ? parse(value) : today));
  const [pos, setPos] = useState<CSSProperties>({});
  const box = useRef<HTMLDivElement>(null);
  const moved = useRef(true); // true: the next render puts the focus on the day
  const titleId = useId();

  // Desktop popover sits under the field (fixed, so no parent can clip it). The phone uses a bottom sheet from CSS.
  useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.left, window.innerWidth - 340 - 8));
    const top = r.bottom + 6 + 400 > window.innerHeight && r.top > 400 ? r.top - 6 - 400 : r.bottom + 6;
    setPos({ "--dp-left": `${left}px`, "--dp-top": `${top}px` } as CSSProperties);
  }, [anchor]);

  useEffect(() => {
    if (!moved.current) return;
    box.current?.querySelector<HTMLElement>(`[data-day="${localDay(focusDay)}"]`)?.focus();
    moved.current = false;
  }, [focusDay]);

  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!box.current?.contains(t) && !anchor.contains(t)) onClose(false);
    };
    const scroll = (e: Event) => {
      // Only the desktop popover follows the field; the phone sheet stays put.
      if (window.matchMedia("(min-width: 640px)").matches && !box.current?.contains(e.target as Node)) onClose(false);
    };
    document.addEventListener("mousedown", down);
    window.addEventListener("scroll", scroll, true);
    return () => {
      document.removeEventListener("mousedown", down);
      window.removeEventListener("scroll", scroll, true);
    };
  }, [anchor, onClose]);

  const go = (d: Date, focus: boolean) => {
    moved.current = focus;
    setFocusDay(clamp(d));
  };

  function onGridKey(e: KeyboardEvent) {
    const wd = (focusDay.getDay() + 6) % 7;
    const next: Record<string, Date> = {
      ArrowLeft: addDays(focusDay, -1),
      ArrowRight: addDays(focusDay, 1),
      ArrowUp: addDays(focusDay, -7),
      ArrowDown: addDays(focusDay, 7),
      Home: addDays(focusDay, -wd),
      End: addDays(focusDay, 6 - wd),
      PageUp: addMonths(focusDay, e.shiftKey ? -12 : -1),
      PageDown: addMonths(focusDay, e.shiftKey ? 12 : 1),
    };
    const d = next[e.key];
    if (d) {
      e.preventDefault();
      go(d, true);
    }
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose(true);
    } else if (e.key === "Tab") {
      // Focus trap: Tab cycles inside the dialog.
      const items = [...(box.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  const y = focusDay.getFullYear();
  const m = focusDay.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const count = new Date(y, m + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: count }, (_, i) => new Date(y, m, i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  const prevDisabled = minD !== null && new Date(y, m, 0) < minD;
  const nextDisabled = maxD !== null && new Date(y, m + 1, 1) > maxD;
  const outOfRange = (d: Date) => (minD !== null && d < minD) || (maxD !== null && d > maxD);

  return createPortal(
    <div className="dp-layer">
      <div className="dp-backdrop" aria-hidden="true" />
      <div className="dp" role="dialog" aria-modal="true" aria-label={`Choose ${label.toLowerCase()}`} ref={box} style={pos} onKeyDown={onKey}>
        <div className="dp-head">
          <button type="button" className="btn btn-icon btn-ghost" aria-label="Previous month" disabled={prevDisabled} onClick={() => go(addMonths(focusDay, -1), false)}>
            <Icon name="arrowLeft" />
          </button>
          <h2 className="dp-title" id={titleId} aria-live="polite">
            {MONTHS[m]} {y}
          </h2>
          <button type="button" className="btn btn-icon btn-ghost" aria-label="Next month" disabled={nextDisabled} onClick={() => go(addMonths(focusDay, 1), false)}>
            <Icon name="arrowRight" />
          </button>
        </div>
        <table className="dp-grid" role="grid" aria-labelledby={titleId} onKeyDown={onGridKey}>
          <thead>
            <tr>
              {DAYS.map((d) => (
                <th key={d} scope="col" abbr={d}>
                  {d.slice(0, 2)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((w, i) => (
              <tr key={i}>
                {w.map((d, j) => {
                  if (!d) return <td key={j} />;
                  const iso = localDay(d);
                  const selected = iso === value;
                  return (
                    <td key={j} role="gridcell" aria-selected={selected}>
                      <button
                        type="button"
                        className={`dp-day${selected ? " is-selected" : ""}${iso === localDay(today) ? " is-today" : ""}`}
                        data-day={iso}
                        tabIndex={iso === localDay(focusDay) ? 0 : -1}
                        disabled={outOfRange(d)}
                        aria-label={dayLabel(d)}
                        aria-current={iso === localDay(today) ? "date" : undefined}
                        onClick={() => onPick(iso)}
                      >
                        {d.getDate()}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="dp-foot">
          {value ? (
            <button type="button" className="btn btn-link" onClick={() => onPick("")}>
              Clear
            </button>
          ) : (
            <span />
          )}
          {!outOfRange(today) && (
            <button type="button" className="btn btn-link" onClick={() => onPick(localDay(today))}>
              Today
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface DatePickerProps {
  id: string;
  label: string;
  /** YYYY-MM-DD, or empty for no date. */
  value: string;
  onChange: (iso: string) => void;
  /** YYYY-MM-DD, earlier days cannot be chosen. */
  min?: string;
  max?: string;
  error?: string | null;
  hint?: string;
}

/** Date field with a calendar: popover on desktop, bottom sheet on a phone. Replaces the native date input. */
export function DatePicker({ id, label, value, onChange, min, max, error, hint }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      {(aria) => (
        <>
          <button
            type="button"
            id={id}
            ref={trigger}
            className={`date-trigger${value ? "" : " is-empty"}`}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            {...aria}
          >
            <span>{value ? formatDate(`${value}T12:00:00`) : "Choose a date"}</span>
            <Icon name="calendar" />
          </button>
          {open && trigger.current && (
            <Popup
              value={value}
              min={min}
              max={max}
              label={label}
              anchor={trigger.current}
              onPick={(iso) => {
                onChange(iso);
                close();
              }}
              onClose={close}
            />
          )}
        </>
      )}
    </FieldShell>
  );
}
