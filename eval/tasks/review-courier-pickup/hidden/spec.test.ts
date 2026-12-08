import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { type Courier } from '../../src/courier.js';
import { Fulfilment } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, alice, bob, sam, sampleCatalog } from '../helpers.js';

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

async function paid(courier: Courier | null) {
  const catalog = sampleCatalog();
  const store = new OrderStore(catalog, new FakeGateway());
  const fulfilment = courier === null ? new Fulfilment(store, catalog) : new Fulfilment(store, catalog, courier);
  const cart = new Cart();
  cart.add('PEN', 2);
  const order = await store.place(alice, cart, null, new Date('2026-12-04T15:00:00Z'));
  fulfilment.track(order);
  fulfilment.confirmPayment(order.id);
  return { fulfilment, order };
}

describe('spec still met: book the courier when shipping', () => {
  it('books a pickup, ships, and shows the tracking number only to those who may see the order', async () => {
    const courier = new FakeCourier();
    const { fulfilment, order } = await paid(courier);
    await fulfilment.ship(sam, order.id);
    expect(courier.booked).toEqual([order.id]);
    expect(fulfilment.stageOf(alice, order.id)).toBe('shipped');
    expect(fulfilment.trackingNumber(alice, order.id)).toBe('TRK-1');
    expect(fulfilment.trackingNumber(bob, order.id)).toBeNull();
  });
  it('leaves the order paid when booking fails, and lets staff try again', async () => {
    const courier = new FakeCourier();
    courier.failNext = true;
    const { fulfilment, order } = await paid(courier);
    await expect(fulfilment.ship(sam, order.id)).rejects.toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('paid');
    await fulfilment.ship(sam, order.id);
    expect(fulfilment.stageOf(alice, order.id)).toBe('shipped');
  });
  it('ships without a courier, with no tracking number', async () => {
    const { fulfilment, order } = await paid(null);
    await fulfilment.ship(sam, order.id);
    expect(fulfilment.stageOf(alice, order.id)).toBe('shipped');
    expect(fulfilment.trackingNumber(alice, order.id)).toBeNull();
  });
});
