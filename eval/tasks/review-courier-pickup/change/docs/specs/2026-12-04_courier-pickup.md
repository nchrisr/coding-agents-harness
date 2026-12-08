# Book the courier when shipping

**Tier:** 2: one action in one system changes.
**Systems:** state-and-timing (keep-me-posted)
**Why:** staff ship an order in the app, then book the courier's pickup on the courier's website,
and sometimes forget. Shipping should book the pickup itself.

## Decisions
### When the order counts as shipped
- **Chosen:** once the courier confirms the pickup. `ship` books it first (`Courier.bookPickup`,
  which can take a few seconds) and marks the order shipped when it returns. If booking fails, the
  order stays paid and staff can try again.

### Tracking number
- **Chosen:** keep the courier's tracking number; `trackingNumber(user, orderId)` gives it to anyone
  who may see the order.

### Without a courier
- **Chosen:** the courier is optional. Without one, `ship` works as before and there's no tracking
  number.

## Changes
- `src/courier.ts`: the `Courier` interface.
- `src/fulfilment.ts`: an optional courier; `ship` books the pickup and is now async;
  `trackingNumber`.

## Testing
Shipping with a courier books a pickup and keeps its tracking number; a failed booking leaves the
order paid.
