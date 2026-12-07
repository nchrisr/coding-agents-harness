import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../components/ui/card.js';
import { type Product } from '../catalog.js';
import { formatCents } from '../money.js';

/** Fewer units than this, and the card warns that the product is about to sell out. */
export const LOW_STOCK_THRESHOLD = 5;

export interface CatalogScreenProps {
  products: Product[];
  onAdd: (sku: string) => void;
}

/** The shop's product list. */
export function CatalogScreen({ products, onAdd }: CatalogScreenProps) {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Shop</h1>
      {products.length === 0 ? (
        <p className="text-muted-foreground">No products yet. Add one to the catalog to start selling.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <li key={product.sku}>
              <Card>
                <CardHeader>
                  <CardTitle>{product.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{formatCents(product.priceCents)}</p>
                </CardHeader>
                <CardContent>
                  {product.stock === 0 ? (
                    <Badge variant="destructive">Sold out</Badge>
                  ) : product.stock < LOW_STOCK_THRESHOLD ? (
                    <Badge variant="warning">Only {product.stock} left</Badge>
                  ) : (
                    <Badge>{product.stock} in stock</Badge>
                  )}
                </CardContent>
                <CardFooter>
                  <Button className="w-full" disabled={product.stock === 0} onClick={() => onAdd(product.sku)}>
                    Add to cart
                  </Button>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
