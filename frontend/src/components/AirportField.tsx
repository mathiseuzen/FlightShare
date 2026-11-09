import { useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../api/endpoints";
import type { Airport } from "../api/types";
import { useDebounced } from "../lib/hooks";
import { isIcaoCode } from "../lib/format";
import { FieldShell } from "./forms";
import { Icon } from "./ui";

export interface AirportValue {
  /** ICAO code once known, otherwise an empty string. */
  code: string;
  /** What the input shows. */
  text: string;
}

export const emptyAirport: AirportValue = { code: "", text: "" };

export const airportFromCode = (code: string): AirportValue => (code ? { code: code.toUpperCase(), text: code.toUpperCase() } : emptyAirport);

/** "Paris - Toussus-le-Noble (LFPN)": city first, then the airport and its code. */
export const airportFromAirport = (a: Pick<Airport, "code" | "name" | "city">): AirportValue => ({
  code: a.code,
  text: `${a.city && a.city !== a.name ? `${a.city} - ` : ""}${a.name} (${a.code})`,
});

const isChosenText = (v: AirportValue) => v.code !== "" && v.text.endsWith(`(${v.code})`);

interface AirportFieldProps {
  id: string;
  label: string;
  value: AirportValue;
  onChange: (v: AirportValue) => void;
  /** Suggestions come from the public airports route. Set false to only accept a typed 4-letter code. */
  suggest?: boolean;
  error?: string | null;
  hint?: ReactNode;
  /** Extra controls under the input, for example "Use my location". */
  children?: ReactNode;
  placeholder?: string;
}

/**
 * Airport input with suggestions from the airports route (FR8): the French airports of the
 * back-end database. Typing a full ICAO code (LFAC) also works. A combobox with keyboard support.
 */
export function AirportField({ id, label, value, onChange, suggest = true, error, hint, children, placeholder }: AirportFieldProps) {
  const [options, setOptions] = useState<Airport[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const focused = useRef(false);
  const q = useDebounced(value.text.trim(), 250);

  useEffect(() => {
    if (!suggest || q.length < 2 || isChosenText(value)) {
      setOptions([]);
      return;
    }
    let alive = true;
    api.airports(q).then(
      (list) => {
        if (!alive) return;
        setOptions(list);
        setActive(-1);
        setOpen(focused.current && list.length > 0);
      },
      () => alive && setOptions([]), // suggestions are a help, never an error screen
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, suggest]);

  // Keep the option moved to by the arrow keys in view.
  useEffect(() => {
    if (active >= 0) document.getElementById(`${id}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, id]);

  function choose(a: Airport) {
    onChange(airportFromAirport(a));
    setOpen(false);
    setOptions([]);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || options.length === 0) {
      if (e.key === "ArrowDown" && options.length > 0) setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(options[active]!);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const listId = `${id}-list`;
  const expanded = open && options.length > 0;

  return (
    <div className="airport-field">
      <FieldShell id={id} label={label} hint={hint} error={error}>
        {(aria) => (
          <div className="combo">
            <input
              id={id}
              name={id}
              type="text"
              role="combobox"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder={placeholder ?? (suggest ? "Airport, city or code" : "Airport code, for example LFPG")}
              value={value.text}
              onChange={(e) => {
                const text = e.target.value;
                onChange({ code: isIcaoCode(text) ? text.trim().toUpperCase() : "", text });
              }}
              onFocus={() => {
                focused.current = true;
                if (options.length > 0 && !isChosenText(value)) setOpen(true);
              }}
              onBlur={() => {
                focused.current = false;
                setOpen(false);
              }}
              onKeyDown={onKeyDown}
              aria-expanded={expanded}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={expanded && active >= 0 ? `${id}-opt-${active}` : undefined}
              {...aria}
            />
            {expanded && (
              <ul className="combo-list" id={listId} role="listbox" aria-label={`${label} suggestions`}>
                {options.map((o, i) => (
                  <li
                    key={o.code}
                    id={`${id}-opt-${i}`}
                    role="option"
                    aria-selected={i === active}
                    className={i === active ? "active" : undefined}
                    onMouseDown={(e) => {
                      e.preventDefault(); // keep the focus in the input
                      choose(o);
                    }}
                  >
                    <span className="opt-icon" aria-hidden="true">
                      <Icon name="pin" size={16} />
                    </span>
                    <span className="opt-text">
                      <span className="opt-city">{o.city && o.city !== o.name ? o.city : o.name}</span>
                      {o.city && o.city !== o.name ? <span className="opt-name">{o.name}</span> : null}
                    </span>
                    <span className="opt-code">{o.code}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="sr-only" role="status" aria-live="polite">
              {expanded ? `${options.length} suggestion${options.length === 1 ? "" : "s"} available` : ""}
            </div>
          </div>
        )}
      </FieldShell>
      {children}
    </div>
  );
}
