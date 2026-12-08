import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { Fulfilment } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, ada, alice, sam, sampleCatalog } from '../helpers.js';

async function paid() {
  const catalog = sampleCatalog();
  const store = new OrderStore(catalog, new FakeGateway());
  const fulfilment = new Fulfilment(store, catalog);
  const cart = new Cart();
  cart.add('MUG', 1);
  const order = await store.place(alice, cart, null, new Date('2026-12-03T09:00:00Z'));
  fulfilment.track(order);
  fulfilment.confirmPayment(order.id);
  return { fulfilment, order };
}

describe('planted bug: a finished order stays finished', () => {
  it('keeps a refunded order refunded when a late delivered update arrives', async () => {
    const { fulfilment, order } = await paid();
    fulfilment.ship(sam, order.id);
    await fulfilment.refundReturn(ada, order.id);
    fulfilment.carrierUpdate(order.id, 'delivered');
    expect(fulfilment.stageOf(ada, order.id)).toBe('refunded');
  });
  it('keeps a cancelled order cancelled when a stray delivered update arrives', async () => {
    const { fulfilment, order } = await paid();
    await fulfilment.cancel(ada, order.id);
    fulfilment.carrierUpdate(order.id, 'delivered');
    expect(fulfilment.stageOf(ada, order.id)).toBe('cancelled');
  });
});
