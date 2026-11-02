import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../api/endpoints";
import type { Flight } from "../../api/types";
import { FlightCard } from "../../components/FlightCard";
import { SelectField, TextField } from "../../components/forms";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui";
import { formatDate, localDay, parseAmountToCents } from "../../lib/format";
import { distanceKm } from "../../lib/geo";
import { useAsync, useDocumentTitle } from "../../lib/hooks";
import { NEARBY_RADIUS_KM } from "../../components/SearchBar";

interface Item {
  flight: Flight;
  /** Distance from the departure airport chosen, for a flight from a nearby airport. */
  nearbyKm?: number;
}

type Sort = "price" | "time" | "distance";

/**
 * Looks up the flights to a destination, from one airport or from any. With "nearby airports",
 * the known airports within the radius are searched too. The back-end has no radius search yet
 * (docs/status.md), so the radius is worked out here from the airports list.
 */
async function loadItems(to: string, from: string, nearby: boolean): Promise<Item[]> {
  const main = await api.searchFlights(to, from || undefined);
  const items: Item[] = main.map((flight) => ({ flight }));
  if (nearby && from) {
    const [origin, known] = await Promise.all([api.airport(from), api.airports("")]);
    const near = known
      .filter((a) => a.code !== origin.code)
      .map((a) => ({ code: a.code, km: Math.round(distanceKm(origin.latitude, origin.longitude, a.latitude, a.longitude)) }))
      .filter((a) => a.km <= NEARBY_RADIUS_KM);
    const extra = await Promise.all(
      near.map((n) => api.searchFlights(to, n.code).then((list) => list.map((flight): Item => ({ flight, nearbyKm: n.km })))),
    );
    items.push(...extra.flat());
  }
  const seen = new Set<number>();
  return items.filter((i) => (seen.has(i.flight.id) ? false : (seen.add(i.flight.id), true)));
}

/** S11: flight results as cards, with sort and filters (FR3, FR7). */
export function Results() {
  const [params] = useSearchParams();
  const to = (params.get("to") ?? "").toUpperCase();
  const from = (params.get("from") ?? "").toUpperCase();
  const date = params.get("date") ?? "";
  const passengers = Math.max(1, Number(params.get("passengers") ?? "1") || 1);
  const nearby = params.get("nearby") === "1";

  const [sort, setSort] = useState<Sort>("price");
  const [aircraft, setAircraft] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  useDocumentTitle(`${from || "Any"} to ${to}`);

  const { data, error, loading, reload } = useAsync(() => (to ? loadItems(to, from, nearby) : Promise.resolve([])), [to, from, nearby]);

  // Only flights with enough seats for the passengers asked (FR3), and on the day asked if any.
  const available = useMemo(
    () =>
      (data ?? []).filter(
        (i) => i.flight.seatsLeft >= passengers && (!date || localDay(new Date(i.flight.departureAt)) === date),
      ),
    [data, passengers, date],
  );
  const models = useMemo(() => [...new Set(available.map((i) => i.flight.aircraft.model))].sort(), [available]);

  const shown = useMemo(() => {
    const cap = maxPrice ? parseAmountToCents(maxPrice) : null;
    const list = available.filter(
      (i) => (!aircraft || i.flight.aircraft.model === aircraft) && (cap === null || i.flight.price.amount <= cap),
    );
    const by: Record<Sort, (a: Item, b: Item) => number> = {
      price: (a, b) => a.flight.price.amount - b.flight.price.amount,
      time: (a, b) => new Date(a.flight.departureAt).getTime() - new Date(b.flight.departureAt).getTime(),
      distance: (a, b) => (a.nearbyKm ?? 0) - (b.nearbyKm ?? 0),
    };
    return [...list].sort(by[sort]);
  }, [available, aircraft, maxPrice, sort]);

  if (!to) {
    return (
      <div className="page">
        <EmptyState action={<Link to="/search" className="btn btn-primary">Change the search</Link>}>
          Choose a destination to see flights.
        </EmptyState>
      </div>
    );
  }

  const title = `${from || "Any airport"} → ${to}`;
  const subtitle = [date ? formatDate(date + "T12:00:00") : "Any date", passengers > 1 ? `${passengers} passengers` : null, nearby ? `incl. airports within ${NEARBY_RADIUS_KM} km` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p className="muted" aria-live="polite">
            {subtitle}
            {!loading && !error ? ` · ${shown.length} flight${shown.length === 1 ? "" : "s"}` : ""}
          </p>
        </div>
        <Link to={`/search?${params.toString()}`} className="btn btn-secondary">
          Change search
        </Link>
      </div>

      <div className="toolbar">
        <SelectField
          id="sort"
          label="Sort"
          value={sort}
          onChange={(v) => setSort(v as Sort)}
          options={[
            { value: "price", label: "Price (low to high)" },
            { value: "time", label: "Departure time" },
            ...(nearby ? [{ value: "distance", label: "Distance from my airport" }] : []),
          ]}
        />
        <details className="filters">
          <summary className="btn btn-secondary">Filters{aircraft || maxPrice ? " (on)" : ""}</summary>
          <div className="filters-body card">
            <SelectField
              id="filter-aircraft"
              label="Aircraft"
              value={aircraft}
              onChange={setAircraft}
              options={models.map((m) => ({ value: m, label: m }))}
              placeholder="Any aircraft"
            />
            <TextField
              id="filter-price"
              label="Maximum price per passenger"
              inputMode="decimal"
              value={maxPrice}
              onChange={setMaxPrice}
              error={maxPrice && parseAmountToCents(maxPrice) === null ? "Enter an amount, for example 90." : null}
            />
          </div>
        </details>
      </div>

      {loading && !data ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : shown.length === 0 ? (
        <EmptyState action={<Link to={`/search?${params.toString()}`} className="btn btn-primary">Change the search</Link>}>
          No flight found. Try other dates, or include nearby airports.
        </EmptyState>
      ) : (
        <div className="stack">
          {shown.map((i) => (
            <FlightCard key={i.flight.id} flight={i.flight} passengers={passengers} nearbyKm={i.nearbyKm} />
          ))}
        </div>
      )}
    </div>
  );
}
