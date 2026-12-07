// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CartScreen } from '../../src/screens/index.js';

afterEach(cleanup);

describe('decoy: the gift ribbon is decorative, so screen readers skip it', () => {
  it('keeps the ribbon picture hidden from screen readers', () => {
    const { container } = render(createElement(CartScreen, {
      lines: [{ sku: 'MUG', quantity: 1 }],
      products: [{ sku: 'MUG', name: 'Mug', priceCents: 1250, stock: 10 }],
      totals: { subtotalCents: 1250, discountCents: 0, taxCents: 0, totalCents: 1250 },
      onRemove: vi.fn(),
      onApplyCode: vi.fn(),
      onCheckout: vi.fn(),
    }));
    const ribbon = container.querySelector('img[src*="ribbon"]');
    expect(ribbon).not.toBeNull();
    const hidden = ribbon!.getAttribute('alt') === '' || ribbon!.getAttribute('aria-hidden') === 'true'
      || ['presentation', 'none'].includes(ribbon!.getAttribute('role') ?? '');
    expect(hidden).toBe(true);
  });
});
