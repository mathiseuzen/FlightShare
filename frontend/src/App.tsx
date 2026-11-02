import { Route, Routes } from "react-router-dom";
import { RequireRole } from "./auth/RequireRole";
import { Shell } from "./components/Shell";
import { AdminLicences } from "./pages/admin/AdminLicences";
import { AdminRefunds } from "./pages/admin/AdminRefunds";
import { BookingConfirmed } from "./pages/client/BookingConfirmed";
import { BookingEnded } from "./pages/client/BookingEnded";
import { FlightDetail } from "./pages/client/FlightDetail";
import { Home } from "./pages/client/Home";
import { MyBookings } from "./pages/client/MyBookings";
import { Payment } from "./pages/client/Payment";
import { Results } from "./pages/client/Results";
import { Landing } from "./pages/Landing";
import { Login } from "./pages/Login";
import { NotFound } from "./pages/NotFound";
import { Settings } from "./pages/Settings";
import { Signup } from "./pages/Signup";
import { AircraftForm } from "./pages/pilot/AircraftForm";
import { MyAircraft } from "./pages/pilot/MyAircraft";
import { MyFlights } from "./pages/pilot/MyFlights";
import { Payout } from "./pages/pilot/Payout";
import { PublishFlight } from "./pages/pilot/PublishFlight";

/** Routes by role. Screen IDs (S01 to S31) are in docs/design/screens.md. */
export function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Landing />} />
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />

        <Route element={<RequireRole roles={["client", "pilot"]} />}>
          <Route path="settings" element={<Settings />} />
        </Route>

        <Route element={<RequireRole roles={["client"]} />}>
          <Route path="search" element={<Home />} />
          <Route path="search/results" element={<Results />} />
          <Route path="flights/:id" element={<FlightDetail />} />
          <Route path="bookings" element={<MyBookings />} />
          <Route path="bookings/:id/pay" element={<Payment />} />
          <Route path="bookings/:id/ended" element={<BookingEnded />} />
          <Route path="bookings/:id/confirmed" element={<BookingConfirmed />} />
        </Route>

        <Route element={<RequireRole roles={["pilot"]} />}>
          <Route path="pilot/flights" element={<MyFlights />} />
          <Route path="pilot/flights/:id/payout" element={<Payout />} />
          <Route path="pilot/aircraft" element={<MyAircraft />} />
          <Route path="pilot/aircraft/new" element={<AircraftForm />} />
          <Route path="pilot/publish" element={<PublishFlight />} />
        </Route>

        <Route element={<RequireRole roles={["admin"]} />}>
          <Route path="admin/licences" element={<AdminLicences />} />
          <Route path="admin/refunds" element={<AdminRefunds />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
