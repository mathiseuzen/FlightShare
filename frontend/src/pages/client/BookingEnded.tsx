import { Link, useSearchParams } from "react-router-dom";
import { Icon } from "../../components/ui";
import { HOLD_MINUTES } from "../../components/HoldTimer";
import { useDocumentTitle } from "../../lib/hooks";

/** S14: the hold ran out, or all 3 payment tries failed. Nothing was charged (FR11, FR13). */
export function BookingEnded() {
  const failed = useSearchParams()[0].get("reason") === "failed";
  useDocumentTitle(failed ? "Payment failed" : "Your hold expired");
  return (
    <div className="page narrow">
      <div className="card stack" role="alert">
        <h1>
          <Icon name="alert" size={26} /> {failed ? "Payment failed" : "Your hold expired"}
        </h1>
        <p>
          {failed
            ? "We could not take the payment after 3 tries. Your seats were released. You were not charged."
            : `Your seats were released after ${HOLD_MINUTES} minutes. You were not charged.`}
        </p>
        <Link to="/search" className="btn btn-primary btn-lg">
          Search flights again
        </Link>
      </div>
    </div>
  );
}
