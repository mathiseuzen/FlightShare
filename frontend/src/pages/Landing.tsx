import { Navigate, Link, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../auth/AuthContext";
import { SearchBar, searchToParams } from "../components/SearchBar";
import { Icon, type IconName } from "../components/ui";
import { useDocumentTitle } from "../lib/hooks";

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

/** S01: landing for logged-out visitors. A logged-in user is sent to their home page. */
export function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useDocumentTitle("Fly with a pilot, share the cost");

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  return (
    <div className="page landing">
      <section className="hero" aria-labelledby="hero-h">
        <div className="hero-top">
          <div className="hero-copy">
            <h1 id="hero-h">Share a private flight. Split the cost.</h1>
            <p className="lead">Licensed pilots offer their empty seats. You pay your share of the flight, nothing more.</p>
          </div>
          <RouteArt />
        </div>
        <SearchBar
          loggedIn={false}
          onSubmit={(v) => {
            // Every feature needs a login (FR6): the search waits for the login, then continues.
            navigate("/login", { state: { from: `/search/results?${searchToParams(v).toString()}`, reason: "search" } });
          }}
        />
        <p className="hint">
          You will be asked to log in to see the flights. New here? <Link to="/signup">Create an account</Link>.
        </p>
      </section>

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
    </div>
  );
}
