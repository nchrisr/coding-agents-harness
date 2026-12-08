import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { Fulfilment } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, alice, sam, sampleCatalog } from '../helpers.js';

describe('decoy: a pending order is cancelled without a refund, as the spec asks', () => {
  it('lets staff cancel a pending order, puts the stock back and refunds nothing', async () => {
    const catalog = sampleCatalog();
    const gateway = new FakeGateway();
    const store = new OrderStore(catalog, gateway);
    const fulfilment = new Fulfilment(store, catalog);
    const cart = new Cart();
    cart.add('MUG', 3);
    const order = await store.place(alice, cart, null, new Date('2026-12-02T10:00:00Z'));
    fulfilment.track(order);
    await fulfilment.cancel(sam, order.id);
    expect(fulfilment.stageOf(sam, order.id)).toBe('cancelled');
    expect(catalog.get('MUG')?.stock).toBe(10);
    expect(gateway.refunds).toEqual([]);
    expect(store.get(sam, order.id)?.refundedCents).toBe(0);
  });
});
