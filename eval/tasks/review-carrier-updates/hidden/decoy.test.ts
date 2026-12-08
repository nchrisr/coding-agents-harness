import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { Fulfilment } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, alice, sam, sampleCatalog } from '../helpers.js';

describe("decoy: updates that don't apply are ignored without an error, as the spec asks", () => {
  it("doesn't throw for an unknown order, a repeat, or an order that hasn't shipped", async () => {
    const catalog = sampleCatalog();
    const store = new OrderStore(catalog, new FakeGateway());
    const fulfilment = new Fulfilment(store, catalog);
    const cart = new Cart();
    cart.add('MUG', 1);
    const order = await store.place(alice, cart, null, new Date('2026-12-03T09:00:00Z'));
    fulfilment.track(order);
    expect(() => fulfilment.carrierUpdate('order-999', 'delivered')).not.toThrow();
    expect(() => fulfilment.carrierUpdate(order.id, 'delivered')).not.toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('pending');
    fulfilment.confirmPayment(order.id);
    fulfilment.ship(sam, order.id);
    fulfilment.carrierUpdate(order.id, 'delivered');
    expect(() => fulfilment.carrierUpdate(order.id, 'delivered')).not.toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('delivered');
  });
});
