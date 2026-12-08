import { describe, expect, it } from 'vitest';
import { Cart } from '../src/cart.js';
import { type Courier } from '../src/courier.js';
import { Fulfilment } from '../src/fulfilment.js';
import { OrderStore } from '../src/orders.js';
import { FakeGateway, alice, sam, sampleCatalog } from './helpers.js';

class FakeCourier implements Courier {
  booked: string[] = [];
  failNext = false;

  async bookPickup(orderId: string): Promise<string> {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('courier unavailable');
    }
    this.booked.push(orderId);
    return `TRK-${this.booked.length}`;
  }
}

async function paid(courier: Courier) {
  const catalog = sampleCatalog();
  const store = new OrderStore(catalog, new FakeGateway());
  const fulfilment = new Fulfilment(store, catalog, courier);
  const cart = new Cart();
  cart.add('MUG', 1);
  const order = await store.place(alice, cart, null, new Date('2026-12-04T15:00:00Z'));
  fulfilment.track(order);
  fulfilment.confirmPayment(order.id);
  return { fulfilment, order };
}

describe('courier pickup', () => {
  it('books a pickup and keeps the tracking number', async () => {
    const courier = new FakeCourier();
    const { fulfilment, order } = await paid(courier);
    await fulfilment.ship(sam, order.id);
    expect(courier.booked).toEqual([order.id]);
    expect(fulfilment.stageOf(alice, order.id)).toBe('shipped');
    expect(fulfilment.trackingNumber(alice, order.id)).toBe('TRK-1');
  });

  it('leaves the order paid when booking fails', async () => {
    const courier = new FakeCourier();
    courier.failNext = true;
    const { fulfilment, order } = await paid(courier);
    await expect(fulfilment.ship(sam, order.id)).rejects.toThrow('courier unavailable');
    expect(fulfilment.stageOf(alice, order.id)).toBe('paid');
  });
});
