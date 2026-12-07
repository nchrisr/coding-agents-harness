import { type Destination, type Parcel, type Quote, quotesFor, utcDay } from './shipping.js';

/**
 * The cheapest quote among the services that deliver to the destination, or null when none can
 * take the parcel. With `deliverBy`, services that would arrive after that day are left out.
 */
export function cheapestQuote(
  parcel: Parcel,
  destination: Destination,
  shipTime: Date,
  deliverBy?: Date,
): Quote | null {
  const lastDay = deliverBy === undefined ? null : utcDay(deliverBy).getTime();
  let best: Quote | null = null;
  for (const q of quotesFor(parcel, destination, shipTime)) {
    if (lastDay !== null && q.deliversOn.getTime() > lastDay) {
      continue;
    }
    if (best === null || q.priceCents < best.priceCents) {
      best = q;
    }
  }
  return best;
}

