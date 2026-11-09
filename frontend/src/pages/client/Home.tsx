import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { airportFromCode } from "../../components/AirportField";
import { Flash } from "../../components/Flash";
import { SearchBar, emptySearch, paramsToSearch, searchToParams, type SearchValues } from "../../components/SearchBar";
import { Icon } from "../../components/ui";
import { useDocumentTitle } from "../../lib/hooks";

// Sample routes between the airports of the seed data (docs/api.md).
const POPULAR = [
  { from: "LFPN", to: "LFMN" },
  { from: "LFPG", to: "LFMN" },
  { from: "LFBO", to: "LFMN" },
  { from: "LFPG", to: "LFCL" },
];

/** S10: home of a client. The search bar is the main element. */
export function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [fill, setFill] = useState<SearchValues | null>(null);
  useDocumentTitle("Search flights");

  const initial = params.has("to") ? paramsToSearch(params) : emptySearch;

  return (
    <div className="page">
      <Flash />
      <section className="hero" aria-labelledby="hero-h">
        <h1 id="hero-h">Where do you want to fly?</h1>
        <SearchBar
          loggedIn={Boolean(user)}
          showNearby
          initial={initial}
          fillSignal={fill}
          onSubmit={(v) => navigate(`/search/results?${searchToParams(v).toString()}`)}
        />
        <p className="hint">Your location is used only for this search. We do not store it.</p>
      </section>

      <section className="section" aria-labelledby="popular">
        <h2 id="popular">Popular routes</h2>
        <p className="hint">Fills the search bar. Add a date if you like, then search.</p>
        <ul className="chips">
          {POPULAR.map((r) => (
            <li key={r.from + r.to}>
              <button
                type="button"
                className="chip"
                onClick={() => setFill({ ...emptySearch, from: airportFromCode(r.from), to: airportFromCode(r.to) })}
              >
                <span className="code">{r.from}</span> <Icon name="arrowRight" size={16} />
                <span className="sr-only">to</span> <span className="code">{r.to}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
