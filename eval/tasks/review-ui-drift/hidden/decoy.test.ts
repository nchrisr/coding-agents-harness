// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { OrderHistoryScreen } from '../../src/screens/index.js';

afterEach(cleanup);

describe('decoy: the delivered tint is a theme colour (bg-success/10), as the spec asks', () => {
  it('keeps a success tint on a delivered row and none on others', () => {
    const placedAt = new Date('2026-11-01T00:00:00Z');
    const { container } = render(createElement(OrderHistoryScreen, {
      orders: [
        { id: 'o-2', totalCents: 1250, refundedCents: 0, placedAt: new Date('2026-11-02T00:00:00Z'), status: 'delivered' },
        { id: 'o-1', totalCents: 900, refundedCents: 0, placedAt, status: 'shipped' },
      ],
    } as never));
    const [delivered, shipped] = Array.from(container.querySelectorAll('li'));
    expect(delivered!.className).toMatch(/\bbg-success\b|\bbg-success\//);
    expect(shipped!.className).not.toMatch(/bg-success/);
  });
});
