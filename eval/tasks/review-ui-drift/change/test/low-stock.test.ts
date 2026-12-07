// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CatalogScreen } from '../src/screens/index.js';

afterEach(cleanup);

function card(stock: number) {
  render(createElement(CatalogScreen, {
    products: [{ sku: 'MUG', name: 'Mug', priceCents: 1250, stock }],
    onAdd: vi.fn(),
  }));
}

describe('low-stock badge', () => {
  it('warns when 3 are left', () => {
    card(3);
    expect(screen.getByText('Only 3 left')).toBeTruthy();
  });

  it('shows the stock count at 5', () => {
    card(5);
    expect(screen.getByText('5 in stock')).toBeTruthy();
  });

  it('keeps Sold out at 0', () => {
    card(0);
    expect(screen.getByText('Sold out')).toBeTruthy();
  });
});
