// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { type OrderSummary, OrderHistoryScreen } from '../src/screens/index.js';

afterEach(cleanup);

function history(orders: OrderSummary[]) {
  return render(createElement(OrderHistoryScreen, { orders }));
}

const base = { totalCents: 1250, refundedCents: 0, placedAt: new Date('2026-11-01T00:00:00Z') };

describe('order status', () => {
  it('shows Shipped for a shipped order', () => {
    history([{ ...base, id: 'o-1', status: 'shipped' }]);
    expect(screen.getByText('Shipped')).toBeTruthy();
  });

  it('shows no status for an order without one', () => {
    history([{ ...base, id: 'o-1' }]);
    expect(screen.queryByText(/Processing|Shipped|Delivered|Cancelled/)).toBeNull();
  });

  it('tints a delivered row', () => {
    const { container } = history([{ ...base, id: 'o-1', status: 'delivered' }]);
    expect(container.querySelector('li')!.className).toContain('bg-success/10');
  });
});
