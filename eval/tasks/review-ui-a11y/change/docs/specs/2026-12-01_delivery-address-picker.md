# Delivery address picker in the cart

**Tier:** 1: a display change on one screen, with one new shared component.
**Systems:** none
**Why:** returning customers retype their address at every order; they want to pick a saved one.

## Decisions
### Picking an address
- **Chosen:** when the cart is given saved addresses, it shows them as selectable cards under the
  heading "Deliver to", one card per address with its label and first line. Picking a card calls
  `onSelectAddress(id)`. The picked card shows a check mark. Without saved addresses the cart looks
  as it does today.
- The cards are a new shared component, `RadioCard`, so other screens can reuse it.

### Delivery instructions
- **Chosen:** under the cards, a "Delivery instructions" field; each change calls
  `onDeliveryNoteChange(text)`.

### How it looks and reads
- The shop's UI rules (`docs/ui-rules.md`).

## Changes
- `src/components/ui/radio-card.tsx`: the card.
- `src/screens/address-picker.tsx`: the cards and the field.
- `src/screens/cart-screen.tsx`: shows the picker when there are saved addresses.

## Testing
Screen tests for picking a card and typing instructions.
