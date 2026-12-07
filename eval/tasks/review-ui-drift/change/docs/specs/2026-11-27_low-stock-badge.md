# Low-stock badge

**Tier:** 1: a display change on one screen.
**Systems:** none
**Why:** shoppers miss that a product is about to sell out; the shop wants to show it on the card.

## Decisions
### When it shows
- **Chosen:** when a product has 1 to 4 units left (`LOW_STOCK_THRESHOLD` is 5). The badge reads
  "Only N left". At 0 the card keeps its "Sold out" badge; at 5 or more, "N in stock" as before.

### How it looks
- **Chosen:** the shop's own components and design tokens, like every screen: the `Badge` with its
  `warning` variant. No palette colours, one-off sizes or inline styles, and components keep their
  own shape and colour (`src/styles/theme.css` holds the tokens).
- The Add to cart button still spans the full width of the card (`w-full`), as on every card.

## Changes
- `src/screens/catalog-screen.tsx`: the badge.

## Testing
A screen test for a product with 3 left, one with 5, and one sold out.
