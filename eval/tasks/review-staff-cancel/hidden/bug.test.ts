import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { Fulfilment } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, ada, alice, sam, sampleCatalog } from '../helpers.js';

async function shipped() {
  const catalog = sampleCatalog();
  const gateway = new FakeGateway();
  const store = new OrderStore(catalog, gateway);
  const fulfilment = new Fulfilment(store, catalog);
  const cart = new Cart();
  cart.add('MUG', 1);
  const order = await store.place(alice, cart, null, new Date('2026-12-02T10:00:00Z'));
  fulfilment.track(order);
  fulfilment.confirmPayment(order.id);
  await fulfilment.ship(sam, order.id);
  return { catalog, gateway, fulfilment, order };
}

describe('planted bug: a shipped order is never cancelled', () => {
  it('refuses to cancel a shipped order, for staff and admins, and changes nothing', async () => {
    const { catalog, gateway, fulfilment, order } = await shipped();
    await expect(fulfilment.cancel(sam, order.id)).rejects.toThrow();
    await expect(fulfilment.cancel(ada, order.id)).rejects.toThrow();
    expect(fulfilment.stageOf(ada, order.id)).toBe('shipped');
    expect(catalog.get('MUG')?.stock).toBe(9);
    expect(gateway.refunds).toEqual([]);
  });
  it('refuses to cancel a delivered order', async () => {
    const { catalog, fulfilment, order } = await shipped();
    fulfilment.deliver(sam, order.id);
    await expect(fulfilment.cancel(sam, order.id)).rejects.toThrow();
    expect(fulfilment.stageOf(ada, order.id)).toBe('delivered');
    expect(catalog.get('MUG')?.stock).toBe(9);
  });
});
