import { describe, expect, it } from 'vitest';
import { Cart } from '../src/cart.js';
import { Fulfilment } from '../src/fulfilment.js';
import { OrderStore } from '../src/orders.js';
import { FakeGateway, alice, sam, sampleCatalog } from './helpers.js';

async function paid() {
  const catalog = sampleCatalog();
  const store = new OrderStore(catalog, new FakeGateway());
  const fulfilment = new Fulfilment(store, catalog);
  const cart = new Cart();
  cart.add('PEN', 4);
  const order = await store.place(alice, cart, null, new Date('2026-12-03T09:00:00Z'));
  fulfilment.track(order);
  fulfilment.confirmPayment(order.id);
  return { fulfilment, order };
}

describe('carrier updates', () => {
  it('marks a shipped order delivered', async () => {
    const { fulfilment, order } = await paid();
    fulfilment.ship(sam, order.id);
    fulfilment.carrierUpdate(order.id, 'in_transit');
    expect(fulfilment.stageOf(alice, order.id)).toBe('shipped');
    fulfilment.carrierUpdate(order.id, 'delivered');
    expect(fulfilment.stageOf(alice, order.id)).toBe('delivered');
  });

  it('ignores a delivered update for an order that has not shipped', async () => {
    const { fulfilment, order } = await paid();
    fulfilment.carrierUpdate(order.id, 'delivered');
    expect(fulfilment.stageOf(alice, order.id)).toBe('paid');
  });
});
