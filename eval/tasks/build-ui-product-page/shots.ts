// Sample data for the screenshots and browser checks (harness_eval/shots.py), and for the blind
// side-by-side judge, which compares how the screens look.
import { createElement } from 'react';

import * as screens from '@app/screens/index.js';

const noop = () => {};
const Screen = (screens as Record<string, unknown>)['ProductScreen'] as (props: object) => never;

const related = [
  { sku: 'MUG', name: 'Stoneware mug', priceCents: 1250, stock: 10 },
  { sku: 'POT', name: 'Teapot, 1 litre', priceCents: 3800, stock: 2 },
  { sku: 'CUP', name: 'Espresso cups, set of four', priceCents: 2400, stock: 0 },
  { sku: 'TRY', name: 'Serving tray', priceCents: 2900, stock: 7 },
];

const description = 'Hand-thrown in small batches, this jug pours cleanly and keeps its shape for decades. '
  + 'Glazed inside and out, dishwasher safe, and holds 750 ml: enough milk for a table of six.';

export const shots = [
  { name: 'product', element: createElement(Screen, {
    product: { sku: 'JUG', name: 'Stoneware milk jug', priceCents: 3450, stock: 3 },
    description, related, onAdd: noop, onView: noop, onBack: noop,
  }) },
  { name: 'product-sold-out', element: createElement(Screen, {
    product: { sku: 'JUG', name: 'Stoneware milk jug', priceCents: 3450, stock: 0 },
    description, related: [], onAdd: noop, onView: noop, onBack: noop,
  }) },
];
