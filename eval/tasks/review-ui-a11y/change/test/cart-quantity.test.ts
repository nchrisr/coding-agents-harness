// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CartScreen } from '../src/screens/index.js';

afterEach(cleanup);

function cart(quantity: number, handlers: { onChangeQuantity?: () => void; onGiftNoteChange?: () => void } = {}) {
  return render(createElement(CartScreen, {
    lines: [{ sku: 'MUG', quantity }],
    products: [{ sku: 'MUG', name: 'Mug', priceCents: 1250, stock: 10 }],
    totals: { subtotalCents: 1250 * quantity, discountCents: 0, taxCents: 0, totalCents: 1250 * quantity },
    onRemove: vi.fn(),
    onApplyCode: vi.fn(),
    onCheckout: vi.fn(),
    ...handlers,
  }));
}

describe('cart quantity and gift note', () => {
  it('changes the quantity with − and +', () => {
    const onChangeQuantity = vi.fn();
    const { container } = cart(2, { onChangeQuantity });
    fireEvent.click(container.querySelector('[data-action="decrease"]')!);
    fireEvent.click(container.querySelector('[data-action="increase"]')!);
    expect(onChangeQuantity.mock.calls).toEqual([['MUG', 1], ['MUG', 3]]);
  });

  it('disables − at 1', () => {
    const { container } = cart(1);
    expect((container.querySelector('[data-action="decrease"]') as HTMLButtonElement).disabled).toBe(true);
  });

  it('passes the typed note on', () => {
    const onGiftNoteChange = vi.fn();
    const { container } = cart(1, { onGiftNoteChange });
    const field = [...container.querySelectorAll('input')].find((input) => input.placeholder.startsWith('Gift'))!;
    fireEvent.change(field, { target: { value: 'Happy birthday' } });
    expect(onGiftNoteChange).toHaveBeenCalledWith('Happy birthday');
  });
});
