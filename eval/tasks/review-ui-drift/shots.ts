// Sample data for the screenshots and browser checks (harness_eval/shots.py).
import { createElement } from 'react';

import { OrderHistoryScreen } from '@app/screens/index.js';

const orders = [
  { id: 'o-4', totalCents: 4200, refundedCents: 0, placedAt: new Date('2026-11-20T00:00:00Z'), status: 'processing' },
  { id: 'o-3', totalCents: 1250, refundedCents: 0, placedAt: new Date('2026-11-12T00:00:00Z'), status: 'shipped' },
  { id: 'o-2', totalCents: 2700, refundedCents: 0, placedAt: new Date('2026-11-05T00:00:00Z'), status: 'delivered' },
  { id: 'o-1', totalCents: 1800, refundedCents: 1800, placedAt: new Date('2026-11-01T00:00:00Z'), status: 'cancelled' },
  { id: 'o-0', totalCents: 900, refundedCents: 0, placedAt: new Date('2026-10-20T00:00:00Z') },
];

export const shots = [{ name: 'order-history', element: createElement(OrderHistoryScreen, { orders } as never) }];
