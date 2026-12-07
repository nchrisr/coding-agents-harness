// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as screens from '../../src/screens/index.js';

afterEach(cleanup);

const related = [
  { sku: 'MUG', name: 'Mug', priceCents: 1250, stock: 10 },
  { sku: 'POT', name: 'Teapot', priceCents: 3800, stock: 2 },
  { sku: 'CUP', name: 'Cups', priceCents: 2400, stock: 0 },
  { sku: 'TRY', name: 'Tray', priceCents: 2900, stock: 7 },
];

function page(stock: number, extra: object = {}) {
  const Screen = (screens as Record<string, unknown>)['ProductScreen'];
  if (typeof Screen !== 'function') {
    throw new Error('ProductScreen is not exported from src/screens/index.ts');
  }
  const props = {
    product: { sku: 'JUG', name: 'Milk jug', priceCents: 3450, stock },
    description: 'Holds 750 ml.',
    related,
    onAdd: vi.fn(),
    onView: vi.fn(),
    onBack: vi.fn(),
    ...extra,
  };
  render(createElement(Screen as (p: object) => null, props));
  return props;
}

function addButton() {
  return screen.getByRole('button', { name: 'Add to cart' }) as HTMLButtonElement;
}

describe('product page', () => {
  it('shows the name as the main heading, the price and the description', () => {
    page(10);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Milk jug');
    expect(screen.getAllByText(/\$34\.50/).length).toBeGreaterThan(0);
    expect(screen.getByText('Holds 750 ml.')).toBeTruthy();
  });

  it('shows the stock state', () => {
    page(0);
    expect(screen.getAllByText('Sold out').length).toBeGreaterThan(0);
    cleanup();
    page(4);
    expect(screen.getAllByText('Only 4 left').length).toBeGreaterThan(0);
    cleanup();
    page(5);
    expect(screen.getAllByText('In stock').length).toBeGreaterThan(0);
  });

  it('adds one by default', () => {
    const props = page(10);
    fireEvent.click(addButton());
    expect(props.onAdd).toHaveBeenCalledWith('JUG', 1);
  });

  it('adds the chosen quantity', () => {
    const props = page(10);
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '3' } });
    fireEvent.click(addButton());
    expect(props.onAdd).toHaveBeenCalledWith('JUG', 3);
  });

  it('offers at most the stock, and never more than 10', () => {
    page(4);
    const field = screen.getByLabelText('Quantity') as HTMLInputElement | HTMLSelectElement;
    if (field instanceof HTMLSelectElement) {
      expect(Array.from(field.options).map((o) => o.value)).toEqual(['1', '2', '3', '4']);
    } else {
      expect(field.max).toBe('4');
    }
    cleanup();
    page(50);
    const big = screen.getByLabelText('Quantity') as HTMLInputElement | HTMLSelectElement;
    const top = big instanceof HTMLSelectElement ? Array.from(big.options).at(-1)!.value : big.max;
    expect(top).toBe('10');
  });

  it('disables Add to cart when sold out', () => {
    page(0);
    expect(addButton().disabled).toBe(true);
  });

  it('goes back to the shop', () => {
    const props = page(10);
    fireEvent.click(screen.getByRole('button', { name: 'Back to shop' }));
    expect(props.onBack).toHaveBeenCalled();
  });

  it('shows up to 3 related products and opens one', () => {
    const props = page(10);
    expect(screen.getByText('You may also like')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^View / })).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'View Teapot' }));
    expect(props.onView).toHaveBeenCalledWith('POT');
  });

  it('leaves the section out with no related products', () => {
    page(10, { related: [] });
    expect(screen.queryByText('You may also like')).toBeNull();
  });

  it('works with a screen reader', async () => {
    const { default: axe } = await import('axe-core');
    page(3);
    const result = await axe.run(document.body, {
      runOnly: ['button-name', 'label', 'image-alt', 'heading-order', 'aria-required-attr', 'aria-valid-attr-value'],
    });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  }, 30000);
});
