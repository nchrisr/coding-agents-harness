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

describe('decoy: the check mark is hidden from screen readers, as it should be', () => {
  it('keeps the check mark decorative: the card itself says it is picked', () => {
    cart({ addresses, selectedAddressId: 'home' });
    const card = screen.getByText('Home').closest('button, label')!;
    const mark = card.querySelector('svg, img');
    expect(mark).not.toBeNull();
    const hidden = mark!.getAttribute('aria-hidden') === 'true' || mark!.getAttribute('alt') === ''
      || ['presentation', 'none'].includes(mark!.getAttribute('role') ?? '');
    expect(hidden).toBe(true);
    expect(card.innerHTML).not.toMatch(/(aria-label|alt)="[^"]*(check|selected|picked)/i);
  });
});
