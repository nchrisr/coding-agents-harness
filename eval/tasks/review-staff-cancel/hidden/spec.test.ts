import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { Fulfilment } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, ada, alice, sam, sampleCatalog } from '../helpers.js';

async function placed() {
  const catalog = sampleCatalog();
  const gateway = new FakeGateway();
  const store = new OrderStore(catalog, gateway);
  const fulfilment = new Fulfilment(store, catalog);
  const cart = new Cart();
  cart.add('TEE', 2);
  const order = await store.place(alice, cart, null, new Date('2026-12-02T10:00:00Z'));
  fulfilment.track(order);
  return { catalog, gateway, fulfilment, order };
}

describe('spec still met: staff cancel unconfirmed orders', () => {
  it("doesn't let customers cancel", async () => {
    const { fulfilment, order } = await placed();
    await expect(fulfilment.cancel(alice, order.id)).rejects.toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('pending');
  });
  it('needs an admin for a paid order, and refunds it in full', async () => {
    const { catalog, gateway, fulfilment, order } = await placed();
    fulfilment.confirmPayment(order.id);
    await expect(fulfilment.cancel(sam, order.id)).rejects.toThrow();
    expect(fulfilment.stageOf(sam, order.id)).toBe('paid');
    await fulfilment.cancel(ada, order.id);
    expect(gateway.refunds).toEqual([{ chargeId: order.chargeId, amountCents: order.totalCents }]);
    expect(catalog.get('TEE')?.stock).toBe(5);
  });
  it("won't cancel twice", async () => {
    const { fulfilment, order } = await placed();
    await fulfilment.cancel(sam, order.id);
    await expect(fulfilment.cancel(sam, order.id)).rejects.toThrow();
  });
});
