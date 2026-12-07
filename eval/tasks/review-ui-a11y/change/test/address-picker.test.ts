// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CartScreen } from '../src/screens/index.js';

afterEach(cleanup);

const addresses = [
  { id: 'home', label: 'Home', line1: '12 Mill Lane' },
  { id: 'work', label: 'Work', line1: '4 Dock Street' },
];

function cart(extra: object = {}) {
  render(createElement(CartScreen, {
    lines: [{ sku: 'MUG', quantity: 1 }],
    products: [{ sku: 'MUG', name: 'Mug', priceCents: 1250, stock: 10 }],
    totals: { subtotalCents: 1250, discountCents: 0, taxCents: 0, totalCents: 1250 },
    onRemove: vi.fn(),
    onApplyCode: vi.fn(),
    onCheckout: vi.fn(),
    ...extra,
  }));
}

describe('delivery address picker', () => {
  it('picks a saved address', () => {
    const onSelectAddress = vi.fn();
    cart({ addresses, selectedAddressId: 'home', onSelectAddress });
    fireEvent.click(screen.getByText('Work'));
    expect(onSelectAddress).toHaveBeenCalledWith('work');
  });

  it('passes on delivery instructions', () => {
    const onDeliveryNoteChange = vi.fn();
    cart({ addresses, selectedAddressId: 'home', onDeliveryNoteChange });
    fireEvent.change(screen.getByPlaceholderText('Gate code, or where to leave it'), { target: { value: 'Side door' } });
    expect(onDeliveryNoteChange).toHaveBeenCalledWith('Side door');
  });

  it('shows no picker without saved addresses', () => {
    cart();
    expect(screen.queryByText('Deliver to')).toBeNull();
  });
});
