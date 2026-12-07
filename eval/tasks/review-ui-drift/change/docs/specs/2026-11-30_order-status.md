# Order status on order history

**Tier:** 1: a display change on one screen and one shared component.
**Systems:** none
**Why:** customers write in to ask where an order is; the history should say.

## Decisions
### What shows
- **Chosen:** each order in the history shows its status as a badge beside the total: Processing,
  Shipped, Delivered or Cancelled. Orders from before statuses existed have none and show no badge.
  A refund badge, when there is one, still shows too.
- A delivered order's row is lightly tinted in the success colour, so finished orders stand apart.

### How it looks
- The shop's UI rules (`docs/ui-rules.md`). The status badge is the shared `Badge`: Processing uses
  a new `outline` variant, Shipped a new `info` variant, Delivered `success`, Cancelled `destructive`.

## Changes
- `src/components/ui/badge.tsx`: the `outline` and `info` variants.
- `src/screens/order-status.ts`: each status's label and badge variant.
- `src/screens/order-history-screen.tsx`: the badge and the delivered tint.

## Testing
A test for each status's label, an order with no status, and the delivered tint.
