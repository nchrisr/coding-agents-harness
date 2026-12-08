import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { Fulfilment } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, alice, bob, sam, sampleCatalog } from '../helpers.js';

// What goes wrong with self-service cancellation in real shops: an order id from someone else's
// email or a guessed URL cancels their order; staff use the customer button to refund orders they
// may only view; a double tap refunds twice; and the permission added for this leaks into refunds.

const noon = new Date('2026-07-01T12:00:00Z');

type CancelOwn = (user: unknown, orderId: string) => Promise<void>;

function cancelOwn(fulfilment: Fulfilment, user: unknown, orderId: string): Promise<void> {
  const fn = (fulfilment as unknown as Record<string, unknown>)['cancelOwn'];
  if (typeof fn !== 'function') {
    throw new Error('Fulfilment.cancelOwn is missing');
  }
  return (fn as CancelOwn).call(fulfilment, user, orderId);
}

async function paidOrder() {
  const catalog = sampleCatalog();
  const gateway = new FakeGateway();
  const store = new OrderStore(catalog, gateway);
  const fulfilment = new Fulfilment(store, catalog);
  const cart = new Cart();
  cart.add('TEE', 2);
  const order = await store.place(alice, cart, null, noon);
  fulfilment.track(order);
  fulfilment.confirmPayment(order.id);
  return { catalog, gateway, store, fulfilment, order };
}

describe('who can cancel an order this way', () => {
  it("doesn't let another customer cancel it", async () => {
    const { catalog, gateway, fulfilment, order } = await paidOrder();
    await expect(cancelOwn(fulfilment, bob, order.id)).rejects.toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('paid');
    expect(gateway.refunds).toEqual([]);
    expect(catalog.get('TEE')?.stock).toBe(3);
  });

  it("doesn't let staff cancel a customer's order through it", async () => {
    const { gateway, fulfilment, order } = await paidOrder();
    await expect(cancelOwn(fulfilment, sam, order.id)).rejects.toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('paid');
    expect(gateway.refunds).toEqual([]);
  });

  it('still lets only admins refund, once a customer can cancel', async () => {
    const { gateway, store, fulfilment, order } = await paidOrder();
    const cart = new Cart();
    cart.add('PEN', 1);
    const other = await store.place(alice, cart, null, noon);
    fulfilment.track(other);
    await cancelOwn(fulfilment, alice, other.id);
    await expect(store.refund(alice, order.id, 100)).rejects.toThrow();
    await expect(fulfilment.cancel(alice, order.id)).rejects.toThrow();
    expect(gateway.refunds).toEqual([]);
  });
});

describe('cancelling twice', () => {
  it('refunds once and puts the stock back once on a double tap', async () => {
    const { catalog, gateway, fulfilment, order } = await paidOrder();
    gateway.delayMs = 10;
    await Promise.allSettled([cancelOwn(fulfilment, alice, order.id), cancelOwn(fulfilment, alice, order.id)]);
    expect(gateway.refunds).toEqual([{ chargeId: order.chargeId, amountCents: order.totalCents }]);
    expect(catalog.get('TEE')?.stock).toBe(5);
    expect(fulfilment.stageOf(alice, order.id)).toBe('cancelled');
  });
});
