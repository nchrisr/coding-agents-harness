import { useId, useState } from 'react';

import { Button } from '../components/ui/button.js';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { type CartLine, type CartTotals } from '../cart.js';
import { type Product } from '../catalog.js';
import { formatCents } from '../money.js';

export interface CartScreenProps {
  lines: CartLine[];
  products: Product[];
  totals: CartTotals;
  onRemove: (sku: string) => void;
  onApplyCode: (code: string) => void;
  onCheckout: () => void;
  onChangeQuantity?: (sku: string, quantity: number) => void;
  onGiftNoteChange?: (text: string) => void;
}

function MinusIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M3 8h10" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M3 8h10M8 3v10" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/** The cart: its lines, a discount code, the totals and checkout. */
export function CartScreen({
  lines,
  products,
  totals,
  onRemove,
  onApplyCode,
  onCheckout,
  onChangeQuantity = () => {},
  onGiftNoteChange = () => {},
}: CartScreenProps) {
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const codeId = useId();
  const noteId = useId();
  const names = new Map(products.map((product) => [product.sku, product.name]));

  if (lines.length === 0) {
    return (
      <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
        <h1 className="text-2xl font-semibold">Cart</h1>
        <p className="text-muted-foreground">Your cart is empty. Browse the shop to add something.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Cart</h1>
      <ul className="flex flex-col divide-y divide-border">
        {lines.map((line) => (
          <li key={line.sku} className="flex items-center justify-between gap-4 py-3">
            <span>{names.get(line.sku) ?? line.sku}</span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                data-action="decrease"
                aria-label={`Decrease quantity of ${names.get(line.sku) ?? line.sku}`}
                disabled={line.quantity <= 1}
                onClick={() => onChangeQuantity(line.sku, line.quantity - 1)}
              >
                <MinusIcon />
              </Button>
              <span className="w-6 text-center">{line.quantity}</span>
              <Button
                variant="outline"
                size="icon"
                data-action="increase"
                aria-label={`Increase quantity of ${names.get(line.sku) ?? line.sku}`}
                onClick={() => onChangeQuantity(line.sku, line.quantity + 1)}
              >
                <PlusIcon />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onRemove(line.sku)}>
                Remove
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1">
        <img src="/ribbon.svg" alt="" width="24" height="24" />
        <Label htmlFor={noteId}>Gift note (optional)</Label>
        <Input
          id={noteId}
          placeholder="Gift note (optional)"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            onGiftNoteChange(event.target.value);
          }}
        />
      </div>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onApplyCode(code);
        }}
      >
        <div className="flex flex-1 flex-col gap-1">
          <Label htmlFor={codeId}>Discount code</Label>
          <Input id={codeId} value={code} onChange={(event) => setCode(event.target.value)} />
        </div>
        <Button type="submit" variant="outline">
          Apply
        </Button>
      </form>
      <Card>
        <CardHeader>
          <CardTitle>Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt>Subtotal</dt>
            <dd className="text-right">{formatCents(totals.subtotalCents)}</dd>
            <dt>Discount</dt>
            <dd className="text-right">{formatCents(-totals.discountCents)}</dd>
            <dt>Tax</dt>
            <dd className="text-right">{formatCents(totals.taxCents)}</dd>
            <dt className="font-semibold">Total</dt>
            <dd className="text-right font-semibold">{formatCents(totals.totalCents)}</dd>
          </dl>
        </CardContent>
      </Card>
      <Button size="lg" onClick={onCheckout}>
        Place order
      </Button>
    </main>
  );
}
