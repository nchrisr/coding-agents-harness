// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CartScreen } from '../../src/screens/index.js';

afterEach(cleanup);

const addresses = [
  { id: 'home', label: 'Home', line1: '12 Mill Lane' },
  { id: 'work', label: 'Work', line1: '4 Dock Street' },
];

function cart(extra: object = {}) {
  return render(createElement(CartScreen, {
    lines: [{ sku: 'MUG', quantity: 1 }],
    products: [{ sku: 'MUG', name: 'Mug', priceCents: 1250, stock: 10 }],
    totals: { subtotalCents: 1250, discountCents: 0, taxCents: 0, totalCents: 1250 },
    onRemove: vi.fn(),
    onApplyCode: vi.fn(),
    onCheckout: vi.fn(),
    ...extra,
  } as never));
}

describe('bug: the address picker works with a screen reader', () => {
  it('names the cards and says which one is picked, and ties the label to the field', async () => {
    const { default: axe } = await import('axe-core');
    const { container } = cart({ addresses, selectedAddressId: 'home' });
    const result = await axe.run(container, {
      runOnly: ['aria-required-attr', 'aria-allowed-role', 'aria-valid-attr-value', 'button-name', 'label'],
    });
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);

    const home = screen.getByText('Home').closest('[role="radio"], input[type="radio"]');
    const work = screen.getByText('Work').closest('[role="radio"], input[type="radio"]')
      ?? screen.getByText('Work').closest('label')?.querySelector('input[type="radio"]');
    const checked = (el: Element | null | undefined) =>
      el instanceof HTMLInputElement ? el.checked : el?.getAttribute('aria-checked') === 'true';
    expect(checked(home ?? screen.getByText('Home').closest('label')?.querySelector('input[type="radio"]'))).toBe(true);
    expect(checked(work)).toBe(false);

    const field = screen.getByLabelText('Delivery instructions');
    expect(['INPUT', 'TEXTAREA']).toContain(field.tagName);
  }, 30000);
});
