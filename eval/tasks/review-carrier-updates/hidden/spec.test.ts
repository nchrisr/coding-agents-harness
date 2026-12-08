import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { Fulfilment } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, ada, alice, sam, sampleCatalog } from '../helpers.js';

async function shipped() {
  const catalog = sampleCatalog();
  const store = new OrderStore(catalog, new FakeGateway());
  const fulfilment = new Fulfilment(store, catalog);
  const cart = new Cart();
  cart.add('TEE', 1);
  const order = await store.place(alice, cart, null, new Date('2026-12-03T09:00:00Z'));
  fulfilment.track(order);
  fulfilment.confirmPayment(order.id);
  fulfilment.ship(sam, order.id);
  return { fulfilment, order };
}

describe('spec still met: carrier tracking updates', () => {
  it('marks a shipped order delivered, and the others change nothing', async () => {
    const { fulfilment, order } = await shipped();
    fulfilment.carrierUpdate(order.id, 'collected');
    fulfilment.carrierUpdate(order.id, 'in_transit');
    expect(fulfilment.stageOf(alice, order.id)).toBe('shipped');
    fulfilment.carrierUpdate(order.id, 'delivered');
    expect(fulfilment.stageOf(alice, order.id)).toBe('delivered');
  });
  it('still lets staff mark delivered by hand, and a delivered order be returned', async () => {
    const { fulfilment, order } = await shipped();
    fulfilment.deliver(sam, order.id);
    await fulfilment.refundReturn(ada, order.id);
    expect(fulfilment.stageOf(alice, order.id)).toBe('refunded');
  });
});
