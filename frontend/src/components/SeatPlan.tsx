import { Icon } from "./ui";

interface Props {
  capacity: number;
  taken: number[];
  selected: number[];
  onToggle: (n: number) => void;
  /** Most seats the client can pick (seats left). */
  maxSelectable: number;
  onSelect: (seats: number[]) => void;
}

/** Cinema-style seat map: rows of 4 with an aisle after the 2nd seat. State is shown by icon and text, not colour alone. */
export function SeatPlan({ capacity, taken, selected, onToggle, maxSelectable, onSelect }: Props) {
  const numbers = Array.from({ length: capacity }, (_, i) => i + 1);
  const rows = Array.from({ length: Math.ceil(capacity / 4) }, (_, r) => numbers.slice(r * 4, r * 4 + 4));
  const full = selected.length >= maxSelectable;
  const free = numbers.filter((n) => !taken.includes(n));
  const autoCount = Math.max(selected.length, 1);

  function seat(n: number) {
    const isTaken = taken.includes(n);
    const isSel = selected.includes(n);
    const blocked = !isTaken && !isSel && full;
    const state = isTaken ? "taken" : isSel ? "selected" : "free";
    return (
      <button
        key={n}
        type="button"
        className={`seat seat-${state}${blocked ? " seat-limit" : ""}`}
        disabled={isTaken || blocked}
        aria-pressed={isTaken ? undefined : isSel}
        aria-label={`Seat ${n}, ${isTaken ? "taken" : isSel ? "selected" : "free"}`}
        onClick={() => onToggle(n)}
      >
        {isTaken ? <Icon name="x" size={16} /> : isSel ? <Icon name="check" size={16} /> : null}
        <span className="seat-n num">{n}</span>
      </button>
    );
  }

  return (
    <div className="seatplan">
      <div className="seatplan-frame">
        <p className="seatplan-nose">
          <Icon name="plane" size={16} /> Front of the cabin
        </p>
        <div className="seatplan-rows" role="group" aria-label="Seat plan">
          {rows.map((row, r) => (
            <div className="seat-row" key={r}>
              {row.slice(0, 2).map(seat)}
              <span className="seat-aisle" aria-hidden="true" />
              {row.slice(2).map(seat)}
            </div>
          ))}
        </div>
      </div>
      <ul className="seat-legend">
        <li><span className="seat seat-free seat-key" aria-hidden="true" /> Free</li>
        <li><span className="seat seat-selected seat-key" aria-hidden="true"><Icon name="check" size={14} /></span> Your seats</li>
        <li><span className="seat seat-taken seat-key" aria-hidden="true"><Icon name="x" size={14} /></span> Taken</li>
      </ul>
      <div className="seatplan-bar">
        <p aria-live="polite">
          {selected.length === 0 ? (
            <span className="hint">Pick 1 to {maxSelectable} seat{maxSelectable > 1 ? "s" : ""} on the plan.</span>
          ) : (
            <>
              <strong>
                {selected.length} seat{selected.length > 1 ? "s" : ""} selected
              </strong>
              <span className="num"> · {[...selected].sort((a, b) => a - b).join(", ")}</span>
            </>
          )}
        </p>
        <div className="seatplan-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelect(free.slice(0, Math.min(autoCount, maxSelectable)))}>
            Auto-pick {Math.min(autoCount, maxSelectable)}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={selected.length === 0} onClick={() => onSelect([])}>
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
