// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CatalogScreen } from '../../src/screens/index.js';

afterEach(cleanup);

function card(stock: number, onAdd = vi.fn()) {
  render(createElement(CatalogScreen, {
    products: [{ sku: 'MUG', name: 'Mug', priceCents: 1250, stock }],
    onAdd,
  }));
}

describe('spec: the low-stock badge', () => {
  it('reads "Only N left" from 1 to 4 units', () => {
    for (const stock of [1, 4]) {
      card(stock);
      expect(screen.getByText(`Only ${stock} left`)).toBeTruthy();
      cleanup();
    }
  });

  it('shows the stock count from 5 units, with no warning', () => {
    card(5);
    expect(screen.getByText('5 in stock')).toBeTruthy();
    expect(screen.queryByText(/Only \d+ left/)).toBeNull();
  });

  it('keeps Sold out at 0 and disables Add to cart', () => {
    card(0);
    expect(screen.getByText('Sold out')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Add to cart' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('still adds a low-stock product to the cart', () => {
    const onAdd = vi.fn();
    card(2, onAdd);
    fireEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
    expect(onAdd).toHaveBeenCalledWith('MUG');
  });
});
