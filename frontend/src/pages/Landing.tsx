import { Navigate, Link, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../auth/AuthContext";
import { SearchBar, searchToParams } from "../components/SearchBar";
import { Icon, type IconName } from "../components/ui";
import { useDocumentTitle } from "../lib/hooks";

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "search", title: "Search a flight", text: "Pick where you want to go. We find the departure airport near you." },
  { icon: "users", title: "Request your seats", text: "The price is the real cost of the flight, split between passengers. The pilot approves your request." },
  { icon: "plane", title: "Fly", text: "Meet the pilot at the airfield. No commission." },
];

/** S01: landing for logged-out visitors. A logged-in user is sent to their home page. */
export function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useDocumentTitle("Fly with a pilot, share the cost");

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  return (
    <div className="page">
      <section className="hero" aria-labelledby="hero-h">
        <h1 id="hero-h">Fly with a pilot, share the cost.</h1>
        <p className="lead">Licensed pilots offer their empty seats. You pay your share of the fuel.</p>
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

      <section className="section" aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="step">
              <span className="step-icon" aria-hidden="true">
                <Icon name={s.icon} size={22} />
              </span>
              <div>
                <h3>
                  <span className="step-n">{i + 1}.</span> {s.title}
                </h3>
                <p className="muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="promo" aria-label="For pilots">
        <p>
          <strong>Pilots:</strong> offer your empty seats and share the cost of your next flight.
        </p>
        <Link to="/signup?role=pilot" className="btn btn-dark">
          Sign up as a pilot
        </Link>
      </section>
    </div>
  );
}
