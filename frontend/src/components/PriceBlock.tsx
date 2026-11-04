import type { Money } from "../api/types";
import { formatMoney, multiplyMoney, seatsLabel } from "../lib/format";

interface PriceBlockProps {
  pricePerPassenger: Money;
  seats?: number;
}

/** Price per passenger, and the total when seats are chosen. The currency code is always shown. */
export function PriceBlock({ pricePerPassenger, seats }: PriceBlockProps) {
  return (
    <dl className="price-block">
      <div>
        <dt>Price per passenger</dt>
        <dd>{formatMoney(pricePerPassenger)}</dd>
      </div>
      {seats !== undefined && (
        <div className="price-total">
          <dt>Total ({seatsLabel(seats)})</dt>
          <dd>{formatMoney(multiplyMoney(pricePerPassenger, seats))}</dd>
        </div>
      )}
    </dl>
  );
}
