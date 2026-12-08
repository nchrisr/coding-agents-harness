# Staff cancel unconfirmed orders

**Tier:** 3: cancelling moves stock and, for a paid order, money.
**Systems:** state-and-timing (keep-me-posted)
**Why:** customers phone the warehouse to cancel an order minutes after placing it. Only admins can
cancel today, and there's rarely one on the floor, so the order ships anyway.

## Decisions
### Who can cancel what
- **Chosen:** staff may cancel a pending order (the bank hasn't confirmed the charge). Admins can
  still cancel a pending or paid order. Customers can't cancel.
- Paid orders still need an admin, because cancelling one refunds it.

### Money
- **Chosen:** unchanged. A pending order is cancelled without a refund: its unconfirmed charge
  lapses at the bank, so there's nothing to give back. A paid order is refunded in full.

### What can be cancelled
- **Chosen:** unchanged: only an order that hasn't shipped. Once the parcel has left, the way back is
  a return (`refundReturn`).

## Changes
- `src/fulfilment.ts`: `cancel` lets staff cancel a pending order; the restock moves into a helper.

## Testing
Staff cancel a pending order; staff can't cancel a paid one; an admin still can.
