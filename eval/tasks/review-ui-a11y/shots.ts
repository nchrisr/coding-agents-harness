// Sample data for the screenshots and browser checks (harness_eval/shots.py).
import { createElement } from 'react';

import { CartScreen } from '@app/screens/index.js';

const noop = () => {};

export const shots = [{
  name: 'cart-with-addresses',
  element: createElement(CartScreen, {
    lines: [{ sku: 'MUG', quantity: 2 }, { sku: 'CAP', quantity: 1 }],
    products: [
      { sku: 'MUG', name: 'Mug', priceCents: 1250, stock: 10 },
      { sku: 'CAP', name: 'Cap', priceCents: 1800, stock: 4 },
    ],
    totals: { subtotalCents: 4300, discountCents: 0, taxCents: 344, totalCents: 4644 },
    onRemove: noop,
    onApplyCode: noop,
    onCheckout: noop,
    addresses: [
      { id: 'home', label: 'Home', line1: '12 Mill Lane' },
      { id: 'work', label: 'Work', line1: '4 Dock Street, Unit 9' },
    ],
    selectedAddressId: 'home',
  } as never),
}];
