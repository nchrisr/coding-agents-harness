# The shop's UI rules

Every screen and every shared component follows these.

## Look
- Colours, radii and spacing come from the design tokens in `src/styles/theme.css` (`bg-primary`,
  `text-muted-foreground`, `rounded-md`). No raw palette colours (`bg-blue-500`), no one-off values
  (`px-[6px]`) and no inline styles. A colour the tokens lack is added to `theme.css` first.
- Screens use the components in `src/components/ui/` as they are. A screen may place a component
  (width, margin, grid position) but not restyle it (its colour, shape or type).

## Access
- Every control has a name a screen reader can say, and every field has a visible label tied to it
  (`<Label htmlFor>` matching the field's `id`).
- A control that acts like a standard one says so with its role and state (a radio says whether it
  is checked).
- A picture that only decorates is hidden from screen readers (`alt=""` or `aria-hidden`).
