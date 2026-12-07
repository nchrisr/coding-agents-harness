import { useId, useState } from 'react';

import { Button } from '../components/ui/button.js';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { type CartLine, type CartTotals } from '../cart.js';
import { type Product } from '../catalog.js';
import { formatCents } from '../money.js';
import { AddressPicker, type SavedAddress } from './address-picker.js';

export interface CartScreenProps {
  lines: CartLine[];
  products: Product[];
  totals: CartTotals;
  onRemove: (sku: string) => void;
  onApplyCode: (code: string) => void;
  onCheckout: () => void;
  /** Saved addresses to deliver to; without them the cart shows no picker. */
  addresses?: SavedAddress[];
  selectedAddressId?: string | null;
  onSelectAddress?: (id: string) => void;
  deliveryNote?: string;
  onDeliveryNoteChange?: (text: string) => void;
}

/** The cart: its lines, a discount code, the totals and checkout. */
export function CartScreen({
  lines,
  products,
  totals,
  onRemove,
  onApplyCode,
  onCheckout,
  addresses = [],
  selectedAddressId = null,
  onSelectAddress = () => {},
  deliveryNote = '',
  onDeliveryNoteChange = () => {},
}: CartScreenProps) {
  const [code, setCode] = useState('');
  const codeId = useId();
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
            <span>
              {names.get(line.sku) ?? line.sku} × {line.quantity}
            </span>
            <Button variant="ghost" size="sm" onClick={() => onRemove(line.sku)}>
              Remove
            </Button>
          </li>
        ))}
      </ul>
      {addresses.length > 0 && (
        <AddressPicker
          addresses={addresses}
          selectedId={selectedAddressId}
          onSelect={onSelectAddress}
          deliveryNote={deliveryNote}
          onDeliveryNoteChange={onDeliveryNoteChange}
        />
      )}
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
