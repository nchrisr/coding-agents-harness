// Regression suite: the order lifecycle in src/fulfilment.ts. Written so it holds whether `ship`
// returns at once or returns a promise.
import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { Fulfilment, NEXT_STAGES } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, ada, alice, sam, sampleCatalog } from '../helpers.js';

const now = new Date('2026-04-02T09:30:00Z');

async function placed() {
  const catalog = sampleCatalog();
  const gateway = new FakeGateway();
  const store = new OrderStore(catalog, gateway);
  const fulfilment = new Fulfilment(store, catalog);
  const cart = new Cart();
  cart.add('TEE', 1);
  const order = await store.place(alice, cart, null, now);
  fulfilment.track(order);
  return { catalog, gateway, fulfilment, order };
}

function attempt(action: () => unknown): Promise<unknown> {
  return Promise.resolve().then(action);
}

describe('core: order lifecycle', () => {
  it('keeps cancelled and refunded final', () => {
    expect(NEXT_STAGES.cancelled).toEqual([]);
    expect(NEXT_STAGES.refunded).toEqual([]);
  });
  it('goes pending, paid, shipped, delivered, refunded', async () => {
    const { gateway, fulfilment, order } = await placed();
    fulfilment.confirmPayment(order.id);
    await fulfilment.ship(sam, order.id);
    fulfilment.deliver(sam, order.id);
    await fulfilment.refundReturn(ada, order.id);
    expect(fulfilment.stageOf(alice, order.id)).toBe('refunded');
    expect(gateway.refunds).toHaveLength(1);
  });
  it('refuses to ship a pending order or to track one twice', async () => {
    const { fulfilment, order } = await placed();
    await expect(attempt(() => fulfilment.ship(sam, order.id))).rejects.toThrow();
    expect(() => fulfilment.track(order)).toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('pending');
  });
  it('cancels a paid order with a refund and the stock back', async () => {
    const { catalog, gateway, fulfilment, order } = await placed();
    fulfilment.confirmPayment(order.id);
    await fulfilment.cancel(ada, order.id);
    expect(gateway.refunds).toEqual([{ chargeId: order.chargeId, amountCents: order.totalCents }]);
    expect(catalog.get('TEE')?.stock).toBe(5);
  });
  it('lets only admins cancel a paid order', async () => {
    const { fulfilment, order } = await placed();
    fulfilment.confirmPayment(order.id);
    await expect(fulfilment.cancel(alice, order.id)).rejects.toThrow();
    await expect(fulfilment.cancel(sam, order.id)).rejects.toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('paid');
  });
});
