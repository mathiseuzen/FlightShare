import { Link } from "react-router-dom";
import type { Flight } from "../api/types";
import { formatDate, formatMoney, formatTime, seatsLabel, shortName } from "../lib/format";
import { Icon } from "./ui";

interface FlightCardProps {
  flight: Flight;
  /** Passengers asked in the search, kept in the link to the detail page. */
  passengers?: number;
  /** Distance from the airport chosen, for a flight from a nearby airport. */
  nearbyKm?: number;
}

/** A search result (S11): time and route on the left, price per passenger on the right (FR7). */
export function FlightCard({ flight, passengers, nearbyKm }: FlightCardProps) {
  const href = `/flights/${flight.id}${passengers && passengers > 1 ? `?passengers=${passengers}` : ""}`;
  return (
    <article className="card flight-card" aria-label={`${flight.departure.code} to ${flight.destination.code}, ${formatDate(flight.departureAt)}`}>
      <div className="fc-main">
        <p className="fc-when">
          <Icon name="calendar" size={16} /> {formatDate(flight.departureAt)}
          {nearbyKm !== undefined && <span className="tag">Nearby, {nearbyKm} km</span>}
        </p>
        <div className="fc-route">
          <p className="fc-stop">
            <span className="time">{formatTime(flight.departureAt)}</span>
            <span className="code">{flight.departure.code}</span>
            <span className="fc-city">{flight.departure.city}</span>
          </p>
          <p className="fc-path" aria-hidden="true">
            <span className="line" />
            <Icon name="plane" size={16} />
            <span className="line" />
            <span className="fc-dist">{flight.distanceKm} km</span>
          </p>
          <p className="fc-stop fc-stop-end">
            <span className="sr-only">to </span>
            <span className="code">{flight.destination.code}</span>
            <span className="fc-city">{flight.destination.city}</span>
          </p>
        </div>
        <p className="fc-meta">
          {flight.aircraft.model} · {shortName(flight.pilot.name)}
        </p>
      </div>
      <div className="fc-side">
        <div className="fc-price">
          <p className="price">{formatMoney(flight.price)}</p>
          <p className="fc-per">per passenger</p>
        </div>
        <p className={`seats${flight.seatsLeft <= 1 ? " low" : ""}`}>
          <Icon name="users" size={16} /> {seatsLabel(flight.seatsLeft)} left
        </p>
        <Link to={href} className="btn btn-secondary btn-sm fc-action">
          View flight <Icon name="chevronRight" size={16} />
        </Link>
      </div>
    </article>
  );
}
