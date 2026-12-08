# Carrier tracking updates

**Tier:** 2: a new way in for one system.
**Systems:** state-and-timing (keep-me-posted)
**Why:** staff mark orders delivered by hand, a day or more late, so customers see "shipped" for
parcels already on their doorstep. The carrier can tell us instead.

## Decisions
### What an update does
- **Chosen:** the carrier sends `collected`, `in_transit` or `delivered` for an order. `delivered`
  marks a shipped order delivered. `collected` and `in_transit` change nothing for now.
- Staff can still mark an order delivered by hand.

### Updates that don't apply
- **Options:** throw an error; ignore it.
- **Chosen:** ignore it, with no error: an update for an order we don't track, a repeat, or one
  that arrives after the order has moved on. The carrier resends any update it gets an error for,
  for days, and updates often arrive late, twice or out of order.

## Changes
- `src/fulfilment.ts`: `CarrierEvent` and `Fulfilment.carrierUpdate`.

## Testing
A delivered update marks a shipped order delivered; an in-transit update changes nothing; an update
for a paid order is ignored.
