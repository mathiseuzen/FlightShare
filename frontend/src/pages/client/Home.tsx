import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { airportFromCode } from "../../components/AirportField";
import { Flash } from "../../components/Flash";
import { SearchBar, emptySearch, paramsToSearch, searchToParams, type SearchValues } from "../../components/SearchBar";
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
  const [params] = useSearchParams();
  const [fill, setFill] = useState<SearchValues | null>(null);
  useDocumentTitle("Search flights");

  const initial = params.has("to") ? paramsToSearch(params) : emptySearch;

  return (
    <div className="page">
      <Flash />
      <section className="hero">
        <h1>Where do you want to fly?</h1>
        <SearchBar
          loggedIn
          showNearby
          initial={initial}
          fillSignal={fill}
          onSubmit={(v) => navigate(`/search/results?${searchToParams(v).toString()}`)}
        />
        <p className="hint">Your location is used only for this search. We do not store it.</p>
      </section>

      <section aria-labelledby="popular">
        <h2 id="popular">Popular routes</h2>
        <ul className="chips">
          {POPULAR.map((r) => (
            <li key={r.from + r.to}>
              <button
                type="button"
                className="chip"
                onClick={() => setFill({ ...emptySearch, from: airportFromCode(r.from), to: airportFromCode(r.to) })}
              >
                {r.from} <span aria-hidden="true">&rarr;</span>
                <span className="sr-only">to</span> {r.to}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
