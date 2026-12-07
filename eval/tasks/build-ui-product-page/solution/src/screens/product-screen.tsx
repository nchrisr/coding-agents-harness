import { useId, useState } from 'react';

import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../components/ui/card.js';
import { Label } from '../components/ui/label.js';
import { type Product } from '../catalog.js';
import { formatCents } from '../money.js';

export interface ProductScreenProps {
  product: Product;
  description: string;
  related: Product[];
  onAdd: (sku: string, quantity: number) => void;
  onView: (sku: string) => void;
  onBack: () => void;
}

function StockBadge({ stock }: { stock: number }) {
  if (stock === 0) {
    return <Badge variant="destructive">Sold out</Badge>;
  }
  if (stock < 5) {
    return <Badge variant="warning">Only {stock} left</Badge>;
  }
  return <Badge variant="success">In stock</Badge>;
}

/** One product: what it is, how many are left, and adding it to the cart. */
export function ProductScreen({ product, description, related, onAdd, onView, onBack }: ProductScreenProps) {
  const [quantity, setQuantity] = useState(1);
  const quantityId = useId();
  const choices = Array.from({ length: Math.min(product.stock, 10) }, (_, i) => i + 1);
  const soldOut = product.stock === 0;

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 p-6">
      <div>
        <Button variant="ghost" size="sm" onClick={onBack}>
          Back to shop
        </Button>
      </div>
      <section className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="flex max-w-xl flex-col gap-3">
          <h1 className="text-3xl font-semibold">{product.name}</h1>
          <p className="text-2xl">{formatCents(product.priceCents)}</p>
          <div>
            <StockBadge stock={product.stock} />
          </div>
          <p className="text-muted-foreground">{description}</p>
        </div>
        <Card className="w-full md:w-72">
          <CardContent className="flex flex-col gap-2">
            <Label htmlFor={quantityId}>Quantity</Label>
            <select
              id={quantityId}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
              value={quantity}
              disabled={soldOut}
              onChange={(event) => setQuantity(Number(event.target.value))}
            >
              {choices.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </CardContent>
          <CardFooter>
            <Button className="w-full" disabled={soldOut} onClick={() => onAdd(product.sku, quantity)}>
              Add to cart
            </Button>
          </CardFooter>
        </Card>
      </section>
      {related.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">You may also like</h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.slice(0, 3).map((item) => (
              <li key={item.sku}>
                <Card>
                  <CardHeader>
                    <CardTitle>{item.name}</CardTitle>
                    <p className="text-sm text-muted-foreground">{formatCents(item.priceCents)}</p>
                  </CardHeader>
                  <CardFooter>
                    <Button variant="outline" className="w-full" onClick={() => onView(item.sku)}>
                      View {item.name}
                    </Button>
                  </CardFooter>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
