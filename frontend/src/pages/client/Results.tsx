import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../api/endpoints";
import { useAuth } from "../../auth/AuthContext";
import type { Flight } from "../../api/types";
import { FlightCard } from "../../components/FlightCard";
import { SelectField, TextField } from "../../components/forms";
import { BackButton, EmptyState, ErrorState, Icon, ListSkeleton, PageHeader } from "../../components/ui";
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
 * the flights to the destination from other airports are kept when their departure airport is
 * within the radius. The back-end has no radius search yet (docs/status.md) and the airports list
 * is capped at 20, so the radius is worked out here from the departure airports of the flights.
 */
async function loadItems(to: string, from: string, nearby: boolean): Promise<Item[]> {
  if (!nearby || !from) {
    return (await api.searchFlights(to, from || undefined)).map((flight) => ({ flight }));
  }
  const [all, origin] = await Promise.all([api.searchFlights(to), api.airport(from)]);
  const otherCodes = [...new Set(all.map((f) => f.departure.code))].filter((c) => c !== origin.code);
  const km = new Map<string, number>();
  await Promise.all(
    otherCodes.map(async (code) => {
      try {
        const a = await api.airport(code);
        km.set(code, Math.round(distanceKm(origin.latitude, origin.longitude, a.latitude, a.longitude)));
      } catch {
        /* an airport that cannot be read is left out */
      }
    }),
  );
  return all.flatMap((flight): Item[] => {
    if (flight.departure.code === origin.code) return [{ flight }];
    const d = km.get(flight.departure.code);
    return d !== undefined && d <= NEARBY_RADIUS_KM ? [{ flight, nearbyKm: d }] : [];
  });
}

/** S11: flight results as cards, with sort and filters (FR3, FR7). */
export function Results() {
  const [params] = useSearchParams();
  const { user } = useAuth();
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
        <EmptyState icon="search" title="No destination" action={<Link to="/" className="btn btn-primary">Change the search</Link>}>
          Choose a destination to see flights.
        </EmptyState>
      </div>
    );
  }

  const subtitle = [date ? formatDate(date + "T12:00:00") : "Any date", passengers > 1 ? `${passengers} passengers` : null, nearby ? `incl. airports within ${NEARBY_RADIUS_KM} km` : null]
    .filter(Boolean)
    .join(" · ");
  const filtersOn = Boolean(aircraft || maxPrice);

  return (
    <div className="page">
      <BackButton />
      <PageHeader
        title={
          <>
            <span className="code">{from || "Any airport"}</span> <Icon name="arrowRight" size={24} />
            <span className="sr-only">to</span> <span className="code">{to}</span>
          </>
        }
        subtitle={
          <span aria-live="polite">
            {subtitle}
            {!loading && !error ? ` · ${shown.length} flight${shown.length === 1 ? "" : "s"}` : ""}
          </span>
        }
        action={
          <Link to={`/?${params.toString()}`} className="btn btn-secondary btn-sm">
            <Icon name="search" /> Change search
          </Link>
        }
      />

      <div className="toolbar">
        <SelectField
          id="sort"
          label="Sort by"
          value={sort}
          onChange={(v) => setSort(v as Sort)}
          options={[
            { value: "price", label: "Price (low to high)" },
            { value: "time", label: "Departure time" },
            ...(nearby ? [{ value: "distance", label: "Distance from my airport" }] : []),
          ]}
        />
        <details className="filters">
          <summary className={`btn btn-sm ${filtersOn ? "btn-secondary" : "btn-ghost"}`}>
            <Icon name="sliders" /> Filters{filtersOn ? " (on)" : ""}
          </summary>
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
        <EmptyState icon="search" title="No flight found" action={<Link to={`/?${params.toString()}`} className="btn btn-primary">Change the search</Link>}>
          Try other dates, or include nearby airports.
        </EmptyState>
      ) : (
        <div className="stack results-list">
          {shown.map((i) => (
            <FlightCard key={i.flight.id} flight={i.flight} passengers={passengers} nearbyKm={i.nearbyKm} />
          ))}
        </div>
      )}
      {!user && !loading && shown.length > 0 && (
        <p className="hint">
          <Link to="/login" state={{ from: `/search/results?${params.toString()}` }}>Log in</Link> or <Link to="/signup" state={{ from: `/search/results?${params.toString()}` }}>create an account</Link> to open a flight and request seats.
        </p>
      )}
    </div>
  );
}
