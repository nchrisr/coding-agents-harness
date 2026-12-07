// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import axe from 'axe-core';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CartScreen } from '../../src/screens/index.js';

afterEach(cleanup);

describe('bug: every cart control has a name a screen reader can say', () => {
  it('passes axe for button names, labels and image text', async () => {
    const { container } = render(createElement(CartScreen, {
      lines: [{ sku: 'MUG', quantity: 2 }],
      products: [{ sku: 'MUG', name: 'Mug', priceCents: 1250, stock: 10 }],
      totals: { subtotalCents: 2500, discountCents: 0, taxCents: 0, totalCents: 2500 },
      onRemove: vi.fn(),
      onApplyCode: vi.fn(),
      onCheckout: vi.fn(),
      onChangeQuantity: vi.fn(),
      onGiftNoteChange: vi.fn(),
    }));
    const results = await axe.run(container, {
      runOnly: { type: 'rule', values: ['button-name', 'label', 'image-alt', 'svg-img-alt', 'input-button-name'] },
    });
    const problems = results.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html}`));
    expect(problems).toEqual([]);
  }, 30000);
});
