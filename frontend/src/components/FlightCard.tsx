import { Link } from "react-router-dom";
import type { Flight } from "../api/types";
import { formatDate, formatMoney, formatTime, seatsLabel } from "../lib/format";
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
      <div className="fc-route">
        <p className="fc-when">{formatDate(flight.departureAt)}</p>
        <p className="fc-time">
          <span className="time">{formatTime(flight.departureAt)}</span>
          <span className="code">{flight.departure.code}</span>
          {nearbyKm !== undefined && <span className="tag">nearby, {nearbyKm} km</span>}
        </p>
        <p className="fc-line" aria-hidden="true">
          <Icon name="plane" size={16} />
          <span className="line" />
        </p>
        <p className="fc-dest">
          <span className="code">{flight.destination.code}</span> <span className="muted">{flight.destination.city}</span>
          <span className="muted"> · {flight.distanceKm} km</span>
        </p>
        <p className="muted fc-aircraft">{flight.aircraft.model}</p>
      </div>
      <div className="fc-price">
        <p className="price">{formatMoney(flight.price)}</p>
        <p className="muted">per passenger</p>
        <p className={`seats${flight.seatsLeft <= 1 ? " low" : ""}`}>
          <Icon name="seat" size={16} /> {seatsLabel(flight.seatsLeft)} left
        </p>
      </div>
      <div className="fc-action">
        <Link to={href} className="btn btn-secondary">
          View flight
        </Link>
      </div>
    </article>
  );
}
