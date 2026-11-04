import { Navigate, Link, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../auth/AuthContext";
import { SearchBar, searchToParams } from "../components/SearchBar";
import { Banner } from "../components/ui";
import { useDocumentTitle } from "../lib/hooks";

const STEPS = [
  { n: 1, title: "Search a flight", text: "Pick where you want to go. We find the departure airport near you." },
  { n: 2, title: "Book your seats", text: "The price is calculated from the real cost of the flight and split between passengers." },
  { n: 3, title: "Fly", text: "The pilot is paid when the flight ends. No commission." },
];

/** S01: landing for logged-out visitors. A logged-in user is sent to their home page. */
export function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useDocumentTitle("Fly with a pilot, share the cost");

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  return (
    <div className="page">
      <section className="hero">
        <h1>Fly with a pilot, share the cost.</h1>
        <p className="lead">Licensed pilots offer their seats. You pay your share of the fuel.</p>
        <SearchBar
          loggedIn={false}
          onSubmit={(v) => {
            // Every feature needs a login (FR6): the search waits for the login, then continues.
            navigate("/login", { state: { from: `/search/results?${searchToParams(v).toString()}`, reason: "search" } });
          }}
        />
        <p className="hint">You will be asked to log in to see the flights.</p>
      </section>

      <section aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s.n} className="card">
              <span className="step-n" aria-hidden="true">
                {s.n}
              </span>
              <h3>{s.title}</h3>
              <p className="muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="promo" aria-label="For pilots">
        <p>
          <strong>Pilots:</strong> publish your first flight.
        </p>
        <Link to="/signup?role=pilot" className="btn btn-dark">
          Sign up
        </Link>
      </section>

      <Banner tone="info">
        FlightShare is a course project. Payments run in test mode: no real money is taken.
      </Banner>
    </div>
  );
}
