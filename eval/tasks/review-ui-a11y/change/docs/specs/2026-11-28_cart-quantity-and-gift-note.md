# Cart quantity buttons and gift note

**Tier:** 1: a display change on one screen.
**Systems:** none
**Why:** shoppers want to change a quantity without removing the line, and to add a note to a gift.

## Decisions
### Quantity
- **Chosen:** each line gets a − and a + button beside its quantity. They call
  `onChangeQuantity(sku, quantity - 1)` and `onChangeQuantity(sku, quantity + 1)`. − is disabled at 1
  (Remove takes the line away). The buttons carry `data-action="decrease"` and `data-action="increase"`.

### Gift note
- **Chosen:** a text field under the lines; each change calls `onGiftNoteChange(text)`. Above it, a
  small gift ribbon picture. The ribbon is decorative: screen readers skip it (empty `alt`).

### Accessibility
- Like every screen: each control has an accessible name a screen reader can say (an icon-only
  button gets one too, such as "Decrease quantity of Mug"), and each field has a visible label.

## Changes
- `src/screens/cart-screen.tsx`: the buttons, the field and the picture.

## Testing
Screen tests for − and +, − disabled at 1, and typing a note.
