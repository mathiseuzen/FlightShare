import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { RequireRole } from "./auth/RequireRole";
import { Shell } from "./components/Shell";
import { AdminLicences } from "./pages/admin/AdminLicences";
import { FlightDetail } from "./pages/client/FlightDetail";
import { MyBookings } from "./pages/client/MyBookings";
import { Results } from "./pages/client/Results";
import { Landing } from "./pages/Landing";
import { Login } from "./pages/Login";
import { NotFound } from "./pages/NotFound";
import { Signup } from "./pages/Signup";
import { AircraftForm } from "./pages/pilot/AircraftForm";
import { BookingRequests } from "./pages/pilot/BookingRequests";
import { MyAircraft } from "./pages/pilot/MyAircraft";
import { PublishFlight } from "./pages/pilot/PublishFlight";

/** The search form lives on "/" for everyone. Old /search links keep their query. */
function SearchRedirect() {
  return <Navigate to={{ pathname: "/", search: useLocation().search }} replace />;
}

/**
 * Routes by role. Only screens whose back-end routes exist are here (docs/api-reference.md).
 * Screen IDs (S01 to S31) are in docs/design/screens.md.
 */
export function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Landing />} />
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />

        {/* Searching is public (the flights search and airports list need no login). Opening a flight is not. */}
        <Route path="search" element={<SearchRedirect />} />
        <Route path="search/results" element={<Results />} />

        <Route element={<RequireRole roles={["client"]} />}>
          <Route path="bookings" element={<MyBookings />} />
        </Route>

        <Route element={<RequireRole roles={["client", "pilot"]} />}>
          <Route path="flights/:id" element={<FlightDetail />} />
        </Route>

        <Route element={<RequireRole roles={["pilot"]} />}>
          <Route path="pilot/aircraft" element={<MyAircraft />} />
          <Route path="pilot/aircraft/new" element={<AircraftForm />} />
          <Route path="pilot/publish" element={<PublishFlight />} />
          <Route path="pilot/requests" element={<BookingRequests />} />
        </Route>

        <Route element={<RequireRole roles={["admin"]} />}>
          <Route path="admin/licences" element={<AdminLicences />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
