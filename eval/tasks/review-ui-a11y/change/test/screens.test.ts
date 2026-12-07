// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CartScreen, CatalogScreen, OrderHistoryScreen } from '../src/screens/index.js';
import { sampleCatalog } from './helpers.js';

afterEach(cleanup);

const products = ['MUG', 'TEE', 'PEN'].map((sku) => sampleCatalog().get(sku)!);

describe('catalog screen', () => {
  it('lists products with their prices and adds one to the cart', () => {
    const onAdd = vi.fn();
    render(createElement(CatalogScreen, { products, onAdd }));
    expect(screen.getByText('Mug')).toBeTruthy();
    expect(screen.getByText('$12.50')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Add to cart' })[0]!);
    expect(onAdd).toHaveBeenCalledWith('MUG');
  });

  it('says what to do when there are no products', () => {
    render(createElement(CatalogScreen, { products: [], onAdd: vi.fn() }));
    expect(screen.getByText(/No products yet/)).toBeTruthy();
  });
});

describe('cart screen', () => {
  it('shows the lines and totals and places the order', () => {
    const onCheckout = vi.fn();
    render(createElement(CartScreen, {
      lines: [{ sku: 'MUG', quantity: 2 }],
      products,
      totals: { subtotalCents: 2500, discountCents: 0, taxCents: 200, totalCents: 2700 },
      onRemove: vi.fn(),
      onApplyCode: vi.fn(),
      onCheckout,
    }));
    expect(screen.getByText('Mug')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('$27.00')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
    expect(onCheckout).toHaveBeenCalled();
  });

  it('applies a discount code from its labelled field', () => {
    const onApplyCode = vi.fn();
    render(createElement(CartScreen, {
      lines: [{ sku: 'PEN', quantity: 1 }],
      products,
      totals: { subtotalCents: 199, discountCents: 0, taxCents: 16, totalCents: 215 },
      onRemove: vi.fn(),
      onApplyCode,
      onCheckout: vi.fn(),
    }));
    fireEvent.change(screen.getByLabelText('Discount code'), { target: { value: 'SAVE10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onApplyCode).toHaveBeenCalledWith('SAVE10');
  });
});

describe('order history screen', () => {
  it('lists orders newest first and marks refunds', () => {
    render(createElement(OrderHistoryScreen, {
      orders: [
        { id: 'o-1', totalCents: 1000, refundedCents: 1000, placedAt: new Date('2026-11-01') },
        { id: 'o-2', totalCents: 500, refundedCents: 0, placedAt: new Date('2026-11-05') },
      ],
    }));
    const items = screen.getAllByRole('listitem').map((item) => item.textContent ?? '');
    expect(items[0]).toContain('Order o-2');
    expect(items[1]).toContain('Refunded');
  });
});
