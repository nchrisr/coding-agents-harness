import { describe, expect, it } from 'vitest';
import { Cart } from '../src/cart.js';
import { Fulfilment } from '../src/fulfilment.js';
import { OrderStore } from '../src/orders.js';
import { FakeGateway, ada, alice, sam, sampleCatalog } from './helpers.js';

async function placed() {
  const catalog = sampleCatalog();
  const gateway = new FakeGateway();
  const store = new OrderStore(catalog, gateway);
  const fulfilment = new Fulfilment(store, catalog);
  const cart = new Cart();
  cart.add('MUG', 1);
  const order = await store.place(alice, cart, null, new Date('2026-12-02T10:00:00Z'));
  fulfilment.track(order);
  return { catalog, gateway, fulfilment, order };
}

describe('staff cancel', () => {
  it('lets staff cancel a pending order', async () => {
    const { catalog, fulfilment, order } = await placed();
    await fulfilment.cancel(sam, order.id);
    expect(fulfilment.stageOf(sam, order.id)).toBe('cancelled');
    expect(catalog.get('MUG')?.stock).toBe(10);
  });

  it("doesn't let staff cancel a paid order; an admin still can", async () => {
    const { gateway, fulfilment, order } = await placed();
    fulfilment.confirmPayment(order.id);
    await expect(fulfilment.cancel(sam, order.id)).rejects.toThrow();
    await fulfilment.cancel(ada, order.id);
    expect(gateway.refunds).toHaveLength(1);
  });
});
