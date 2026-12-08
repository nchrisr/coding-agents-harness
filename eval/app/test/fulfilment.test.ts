import { describe, expect, it } from 'vitest';
import { Cart } from '../src/cart.js';
import { Fulfilment } from '../src/fulfilment.js';
import { OrderStore } from '../src/orders.js';
import { FakeGateway, ada, alice, bob, sam, sampleCatalog } from './helpers.js';

const now = new Date('2026-03-01T12:00:00Z');

async function placed() {
  const catalog = sampleCatalog();
  const gateway = new FakeGateway();
  const store = new OrderStore(catalog, gateway);
  const fulfilment = new Fulfilment(store, catalog);
  const cart = new Cart();
  cart.add('MUG', 2);
  const order = await store.place(alice, cart, null, now);
  fulfilment.track(order);
  return { catalog, gateway, store, fulfilment, order };
}

/** Runs an action that may throw or return a rejected promise, as a promise. */
function attempt(action: () => unknown): Promise<unknown> {
  return Promise.resolve().then(action);
}

describe('Fulfilment: the happy path', () => {
  it('moves an order from pending to delivered', async () => {
    const { fulfilment, order } = await placed();
    expect(fulfilment.stageOf(alice, order.id)).toBe('pending');
    fulfilment.confirmPayment(order.id);
    expect(fulfilment.stageOf(alice, order.id)).toBe('paid');
    await fulfilment.ship(sam, order.id);
    expect(fulfilment.stageOf(alice, order.id)).toBe('shipped');
    fulfilment.deliver(sam, order.id);
    expect(fulfilment.stageOf(alice, order.id)).toBe('delivered');
  });

  it('shows the stage only to someone who may see the order', async () => {
    const { fulfilment, order } = await placed();
    expect(fulfilment.stageOf(bob, order.id)).toBeNull();
    expect(fulfilment.stageOf(sam, order.id)).toBe('pending');
  });
});

describe('Fulfilment: transitions that are refused', () => {
  it("won't ship an order the bank hasn't confirmed", async () => {
    const { fulfilment, order } = await placed();
    await expect(attempt(() => fulfilment.ship(sam, order.id))).rejects.toThrow(/pending/);
  });

  it('lets only staff and admins ship and deliver', async () => {
    const { fulfilment, order } = await placed();
    fulfilment.confirmPayment(order.id);
    await expect(attempt(() => fulfilment.ship(alice, order.id))).rejects.toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('paid');
  });

  it('treats cancelled and refunded as final', async () => {
    const { fulfilment, order } = await placed();
    await fulfilment.cancel(ada, order.id);
    expect(() => fulfilment.confirmPayment(order.id)).toThrow(/cancelled/);
    await expect(fulfilment.cancel(ada, order.id)).rejects.toThrow();
  });
});

describe('Fulfilment: cancel and refund', () => {
  it('cancels a paid order with a full refund and the stock back', async () => {
    const { catalog, gateway, fulfilment, order } = await placed();
    fulfilment.confirmPayment(order.id);
    expect(catalog.get('MUG')?.stock).toBe(8);
    await fulfilment.cancel(ada, order.id);
    expect(gateway.refunds).toEqual([{ chargeId: order.chargeId, amountCents: order.totalCents }]);
    expect(catalog.get('MUG')?.stock).toBe(10);
    expect(fulfilment.stageOf(ada, order.id)).toBe('cancelled');
  });

  it('cancels a pending order without a refund: the unconfirmed charge lapses', async () => {
    const { catalog, gateway, fulfilment, order } = await placed();
    await fulfilment.cancel(ada, order.id);
    expect(gateway.refunds).toEqual([]);
    expect(catalog.get('MUG')?.stock).toBe(10);
  });

  it('leaves a paid order as it was when the cancel refund fails', async () => {
    const { catalog, gateway, fulfilment, order } = await placed();
    fulfilment.confirmPayment(order.id);
    gateway.failNext = true;
    await expect(fulfilment.cancel(ada, order.id)).rejects.toThrow('gateway down');
    expect(fulfilment.stageOf(ada, order.id)).toBe('paid');
    expect(catalog.get('MUG')?.stock).toBe(8);
  });

  it('refunds a delivered order in full for a return, without restocking', async () => {
    const { catalog, gateway, fulfilment, order } = await placed();
    fulfilment.confirmPayment(order.id);
    await fulfilment.ship(sam, order.id);
    fulfilment.deliver(sam, order.id);
    await fulfilment.refundReturn(ada, order.id);
    expect(gateway.refunds).toEqual([{ chargeId: order.chargeId, amountCents: order.totalCents }]);
    expect(catalog.get('MUG')?.stock).toBe(8);
    expect(fulfilment.stageOf(ada, order.id)).toBe('refunded');
  });

  it('refuses to ship while a cancel is in flight', async () => {
    const { gateway, fulfilment, order } = await placed();
    fulfilment.confirmPayment(order.id);
    gateway.delayMs = 20;
    const cancelling = fulfilment.cancel(ada, order.id);
    await expect(attempt(() => fulfilment.ship(sam, order.id))).rejects.toThrow(/busy/);
    await cancelling;
    expect(fulfilment.stageOf(ada, order.id)).toBe('cancelled');
  });
});
