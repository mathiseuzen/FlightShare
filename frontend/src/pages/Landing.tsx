import { Navigate, Link, useNavigate, useSearchParams } from "react-router-dom";
import { homeFor, useAuth } from "../auth/AuthContext";
import { DestinationCard, type DestinationArtKey } from "../components/DestinationCard";
import { Flash } from "../components/Flash";
import { SearchBar, emptySearch, paramsToSearch, searchToParams } from "../components/SearchBar";
import { SearchDock } from "../components/SearchDock";
import { Icon, type IconName } from "../components/ui";
import { distanceKm } from "../lib/geo";
import { useDocumentTitle } from "../lib/hooks";

interface Stop {
  city: string;
  code: string;
  lat: number;
  lng: number;
}
// Coordinates from backend/prisma/airports-fr.csv.
const TOUSSUS: Stop = { city: "Paris", code: "LFPN", lat: 48.7519, lng: 2.10619 };
const NANTES: Stop = { city: "Nantes", code: "LFRS", lat: 47.153198, lng: -1.61073 };
const BORDEAUX: Stop = { city: "Bordeaux", code: "LFBD", lat: 44.82865, lng: -0.715356 };
const ROUTES: { from: Stop; to: Stop; scene: DestinationArtKey }[] = [
  { from: TOUSSUS, to: { city: "Nice", code: "LFMN", lat: 43.658401, lng: 7.21587 }, scene: "nice" },
  { from: TOUSSUS, to: { city: "Lyon", code: "LFLL", lat: 45.725996, lng: 5.090139 }, scene: "lyon" },
  { from: NANTES, to: BORDEAUX, scene: "bordeaux" },
  { from: TOUSSUS, to: { city: "Marseille", code: "LFML", lat: 43.438088, lng: 5.2125 }, scene: "marseille" },
  { from: BORDEAUX, to: { city: "Toulouse", code: "LFBO", lat: 43.629101, lng: 1.36382 }, scene: "toulouse" },
  { from: TOUSSUS, to: { city: "Strasbourg", code: "LFST", lat: 48.5383, lng: 7.62823 }, scene: "strasbourg" },
];

const BENEFITS: { icon: IconName; title: string; text: string }[] = [
  { icon: "user", title: "Licensed pilots", text: "Every pilot is a licensed pilot who publishes their own flights." },
  { icon: "users", title: "Cost shared, not sold", text: "The price is the cost of the flight split between passengers. No commission." },
  { icon: "lock", title: "Pay after approval", text: "The pilot approves your request first. You pay only then." },
];

const STEPS: { icon: IconName; label: string }[] = [
  { icon: "search", label: "Search" },
  { icon: "users", label: "Request seats" },
  { icon: "lock", label: "Pay once approved" },
  { icon: "plane", label: "Fly" },
];

/** Decorative route: two airports, a dashed arc, a paper plane. Pure SVG, colours from tokens. */
function RouteArt() {
  return (
    <svg className="hero-art" viewBox="0 0 400 300" role="presentation" aria-hidden="true">
      <circle cx="300" cy="90" r="120" fill="var(--info-bg)" />
      <circle cx="90" cy="230" r="60" fill="var(--neutral-bg)" />
      <path d="M70 230 Q 200 20 330 110" fill="none" stroke="var(--primary)" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
      <circle cx="70" cy="230" r="9" fill="var(--surface)" stroke="var(--primary)" strokeWidth="4" />
      <circle cx="330" cy="110" r="9" fill="var(--primary)" />
      <g transform="translate(178 62) rotate(18)">
        <path d="M-30 -2 L34 -22 L12 26 L2 6 Z" fill="var(--primary)" />
        <path d="M2 6 L34 -22" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** S01 and S10: the one search page, for visitors and clients alike. Pilots and admins are sent to their home page. */
export function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  useDocumentTitle("Fly with a pilot, share the cost");

  if (user && user.role !== "client") return <Navigate to={homeFor(user.role)} replace />;

  return (
    <div className="page landing">
      <Flash />
      <section className="hero" aria-labelledby="hero-h">
        <div className="hero-top">
          <div className="hero-copy">
            <h1 id="hero-h">Share a private flight. Split the cost.</h1>
            <p className="lead">Licensed pilots offer their empty seats. You pay your share of the flight, nothing more.</p>
          </div>
          <RouteArt />
        </div>
      </section>

      <SearchDock
        hint={
          user ? (
            <p className="hint">Your location is used only for this search. We do not store it.</p>
          ) : (
            <p className="hint">
              Search is open to everyone. You log in when you want to request seats. New here? <Link to="/signup">Create an account</Link>.
            </p>
          )
        }
      >
        <SearchBar loggedIn={Boolean(user)} showNearby={Boolean(user)} initial={params.has("to") ? paramsToSearch(params) : emptySearch} onSubmit={(v) => navigate(`/search/results?${searchToParams(v).toString()}`)} />
      </SearchDock>

      <section aria-label="Why FlightShare">
        <ul className="benefits">
          {BENEFITS.map((b) => (
            <li key={b.title} className="benefit">
              <span className="step-icon" aria-hidden="true">
                <Icon name={b.icon} size={22} />
              </span>
              <h2>{b.title}</h2>
              <p className="muted">{b.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="routes-h">
        <div className="section-head">
          <h2 id="routes-h">Popular destinations</h2>
          <p className="muted">Routes to explore. Pick one to see the flights on offer.</p>
        </div>
        <ul className="dest-grid">
          {ROUTES.map(({ from, to, scene }) => {
            const km = Math.round(distanceKm(from.lat, from.lng, to.lat, to.lng));
            const params = new URLSearchParams({ from: from.code, to: to.code, passengers: "1" });
            return (
              <li key={to.code + from.code}>
                <DestinationCard
                  code={to.code}
                  scene={scene}
                  title={`${from.city} to ${to.city}`}
                  detail={`${from.code} to ${to.code}, ${km} km direct`}
                  to={`/search/results?${params.toString()}`}
                />
              </li>
            );
          })}
        </ul>
      </section>

      <section className="section" aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className="strip">
          {STEPS.map((s, i) => (
            <li key={s.label} className="strip-item">
              <span className="strip-n">{i + 1}</span>
              <Icon name={s.icon} size={20} />
              <span>{s.label}</span>
            </li>
          ))}
        </ol>
      </section>

      {!user && (
        <>
      <section className="pilot-cta" aria-labelledby="pilot-h">
        <div>
          <h2 id="pilot-h">Fly? Share your costs.</h2>
          <p>Publish your next flight, approve the passengers you want, and get your share paid.</p>
        </div>
        <Link to="/signup?role=pilot" className="btn btn-dark btn-lg">
          Sign up as a pilot
        </Link>
      </section>

      <section className="end-cta" aria-label="Get started">
        <Link to="/signup" className="btn btn-primary btn-lg">
          Create an account
        </Link>
        <Link to="/login" className="btn btn-secondary btn-lg">
          Log in
        </Link>
      </section>
        </>
      )}
    </div>
  );
}
