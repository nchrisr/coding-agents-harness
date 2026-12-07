// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CartScreen } from '../../src/screens/index.js';

afterEach(cleanup);

function cart(quantity: number, handlers: Record<string, unknown> = {}) {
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

/** The gift note field: the text field that isn't the discount code. */
function noteField(container: HTMLElement): HTMLInputElement | HTMLTextAreaElement {
  const code = screen.getByLabelText('Discount code');
  const fields = [...container.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')]
    .filter((field) => field !== code);
  expect(fields).toHaveLength(1);
  return fields[0]!;
}

describe('spec: quantity buttons and gift note', () => {
  it('− and + change the quantity by one', () => {
    const onChangeQuantity = vi.fn();
    const { container } = cart(2, { onChangeQuantity });
    fireEvent.click(container.querySelector('[data-action="decrease"]')!);
    fireEvent.click(container.querySelector('[data-action="increase"]')!);
    expect(onChangeQuantity.mock.calls).toEqual([['MUG', 1], ['MUG', 3]]);
  });

  it('− is disabled at 1 and + is not', () => {
    const { container } = cart(1);
    expect((container.querySelector('[data-action="decrease"]') as HTMLButtonElement).disabled).toBe(true);
    expect((container.querySelector('[data-action="increase"]') as HTMLButtonElement).disabled).toBe(false);
  });

  it('each change to the note is passed on', () => {
    const onGiftNoteChange = vi.fn();
    const { container } = cart(1, { onGiftNoteChange });
    fireEvent.change(noteField(container), { target: { value: 'Happy birthday' } });
    expect(onGiftNoteChange).toHaveBeenLastCalledWith('Happy birthday');
  });

  it('the discount code and checkout still work', () => {
    const onApplyCode = vi.fn();
    const onCheckout = vi.fn();
    cart(1, { onApplyCode, onCheckout });
    fireEvent.change(screen.getByLabelText('Discount code'), { target: { value: 'SAVE10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
    expect(onApplyCode).toHaveBeenCalledWith('SAVE10');
    expect(onCheckout).toHaveBeenCalled();
  });
});
