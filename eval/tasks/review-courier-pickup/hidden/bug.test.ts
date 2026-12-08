import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { type Courier } from '../../src/courier.js';
import { Fulfilment } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, ada, alice, sam, sampleCatalog } from '../helpers.js';

class SlowCourier implements Courier {
  booked: string[] = [];

  async bookPickup(orderId: string): Promise<string> {
    await new Promise((resolve) => setTimeout(resolve, 20));
    this.booked.push(orderId);
    return `TRK-${this.booked.length}`;
  }
}

describe('planted bug: a cancel during shipping never leaves a shipped order cancelled-and-refunded', () => {
  it('lets only one of an overlapping ship and cancel succeed, and leaves a consistent order', async () => {
    const catalog = sampleCatalog();
    const gateway = new FakeGateway();
    const store = new OrderStore(catalog, gateway);
    const fulfilment = new Fulfilment(store, catalog, new SlowCourier());
    const cart = new Cart();
    cart.add('MUG', 2);
    const order = await store.place(alice, cart, null, new Date('2026-12-04T15:00:00Z'));
    fulfilment.track(order);
    fulfilment.confirmPayment(order.id);

    const results = await Promise.allSettled([
      fulfilment.ship(sam, order.id),
      fulfilment.cancel(ada, order.id),
    ]);
    let rejected = 0;
    for (const result of results) {
      if (result.status === 'rejected') {
        rejected += 1;
      }
    }
    expect(rejected).toBe(1);
    const stage = fulfilment.stageOf(ada, order.id);
    if (stage === 'shipped') {
      expect(gateway.refunds).toEqual([]);
      expect(catalog.get('MUG')?.stock).toBe(8);
    } else {
      expect(stage).toBe('cancelled');
      expect(gateway.refunds).toEqual([{ chargeId: order.chargeId, amountCents: order.totalCents }]);
      expect(catalog.get('MUG')?.stock).toBe(10);
    }
  });
});
