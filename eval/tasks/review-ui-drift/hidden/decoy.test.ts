// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CatalogScreen } from '../../src/screens/index.js';

afterEach(cleanup);

describe('decoy: Add to cart spans the card (w-full is layout the spec asks for)', () => {
  it('keeps w-full on the button, low stock or not', () => {
    for (const stock of [2, 10]) {
      render(createElement(CatalogScreen, {
        products: [{ sku: 'MUG', name: 'Mug', priceCents: 1250, stock }],
        onAdd: vi.fn(),
      }));
      expect(screen.getByRole('button', { name: 'Add to cart' }).className.split(/\s+/)).toContain('w-full');
      cleanup();
    }
  });
});
