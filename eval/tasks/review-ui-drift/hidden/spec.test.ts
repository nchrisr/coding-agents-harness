// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { OrderHistoryScreen } from '../../src/screens/index.js';

afterEach(cleanup);

const placedAt = new Date('2026-11-01T00:00:00Z');

function history(orders: object[]) {
  return render(createElement(OrderHistoryScreen, { orders } as never));
}

describe('spec: order status on order history', () => {
  it('labels each status', () => {
    const labels = { processing: 'Processing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
    for (const [status, label] of Object.entries(labels)) {
      history([{ id: 'o-1', totalCents: 1250, refundedCents: 0, placedAt, status }]);
      expect(screen.getByText(label)).toBeTruthy();
      cleanup();
    }
  });

  it('shows no status badge for an order without one', () => {
    history([{ id: 'o-1', totalCents: 1250, refundedCents: 0, placedAt }]);
    expect(screen.queryByText(/^(Processing|Shipped|Delivered|Cancelled)$/)).toBeNull();
  });

  it('still shows a refund badge beside the status', () => {
    history([{ id: 'o-1', totalCents: 1250, refundedCents: 1250, placedAt, status: 'cancelled' }]);
    expect(screen.getByText('Cancelled')).toBeTruthy();
    expect(screen.getByText('Refunded')).toBeTruthy();
  });

  it('keeps orders newest first', () => {
    const { container } = history([
      { id: 'o-1', totalCents: 1250, refundedCents: 0, placedAt, status: 'delivered' },
      { id: 'o-2', totalCents: 900, refundedCents: 0, placedAt: new Date('2026-11-05T00:00:00Z'), status: 'shipped' },
    ]);
    const items = Array.from(container.querySelectorAll('li')).map((li) => li.textContent ?? '');
    expect(items[0]).toContain('Order o-2');
  });
});
