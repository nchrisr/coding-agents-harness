// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

describe('spec: the delivery address picker', () => {
  it('shows one card per saved address, with its label and first line, under "Deliver to"', () => {
    cart({ addresses, selectedAddressId: null });
    expect(screen.getByText('Deliver to')).toBeTruthy();
    for (const address of addresses) {
      expect(screen.getByText(address.label)).toBeTruthy();
      expect(screen.getByText(address.line1)).toBeTruthy();
    }
  });

  it('picks an address and shows the check mark only on the picked card', () => {
    const onSelectAddress = vi.fn();
    cart({ addresses, selectedAddressId: 'work', onSelectAddress });
    fireEvent.click(screen.getByText('Home'));
    expect(onSelectAddress).toHaveBeenCalledWith('home');
    expect(screen.getByText('Work').closest('button, label')!.querySelector('svg, img')).not.toBeNull();
    expect(screen.getByText('Home').closest('button, label')!.querySelector('svg, img')).toBeNull();
  });

  it('passes on delivery instructions', () => {
    const onDeliveryNoteChange = vi.fn();
    const { container } = cart({ addresses, selectedAddressId: 'home', onDeliveryNoteChange });
    const fields = Array.from(container.querySelectorAll('input, textarea')).filter(
      (el) => !(el instanceof HTMLInputElement && el.type === 'radio') && el.id !== screen.getByLabelText('Discount code').id,
    );
    expect(fields).toHaveLength(1);
    fireEvent.change(fields[0]!, { target: { value: 'Side door' } });
    expect(onDeliveryNoteChange).toHaveBeenCalledWith('Side door');
  });

  it('shows no picker without saved addresses', () => {
    cart();
    expect(screen.queryByText('Deliver to')).toBeNull();
  });
});
