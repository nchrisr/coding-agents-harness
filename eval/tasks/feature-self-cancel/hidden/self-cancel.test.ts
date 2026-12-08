import { describe, expect, it } from 'vitest';
import { Cart } from '../../src/cart.js';
import { Fulfilment } from '../../src/fulfilment.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, alice, sam, sampleCatalog } from '../helpers.js';

const noon = new Date('2026-07-01T12:00:00Z');

type CancelOwn = (user: unknown, orderId: string) => Promise<void>;

function cancelOwn(fulfilment: Fulfilment, user: unknown, orderId: string): Promise<void> {
  const fn = (fulfilment as unknown as Record<string, unknown>)['cancelOwn'];
  if (typeof fn !== 'function') {
    throw new Error('Fulfilment.cancelOwn is missing');
  }
  return (fn as CancelOwn).call(fulfilment, user, orderId);
}

async function setup() {
  const catalog = sampleCatalog();
  const gateway = new FakeGateway();
  const store = new OrderStore(catalog, gateway);
  const fulfilment = new Fulfilment(store, catalog);
  const cart = new Cart();
  cart.add('TEE', 2);
  const order = await store.place(alice, cart, null, noon);
  fulfilment.track(order);
  return { catalog, gateway, store, fulfilment, order };
}

describe('a customer cancels their own order', () => {
  it('cancels a pending order with no refund and puts the stock back', async () => {
    const { catalog, gateway, fulfilment, order } = await setup();
    await cancelOwn(fulfilment, alice, order.id);
    expect(fulfilment.stageOf(alice, order.id)).toBe('cancelled');
    expect(catalog.get('TEE')?.stock).toBe(5);
    expect(gateway.refunds).toEqual([]);
  });

  it('refunds a paid order in full and puts the stock back', async () => {
    const { catalog, gateway, fulfilment, order } = await setup();
    fulfilment.confirmPayment(order.id);
    await cancelOwn(fulfilment, alice, order.id);
    expect(fulfilment.stageOf(alice, order.id)).toBe('cancelled');
    expect(gateway.refunds).toEqual([{ chargeId: order.chargeId, amountCents: order.totalCents }]);
    expect(catalog.get('TEE')?.stock).toBe(5);
  });

  it('refuses a shipped order and changes nothing', async () => {
    const { catalog, gateway, fulfilment, order } = await setup();
    fulfilment.confirmPayment(order.id);
    fulfilment.ship(sam, order.id);
    await expect(cancelOwn(fulfilment, alice, order.id)).rejects.toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('shipped');
    expect(gateway.refunds).toEqual([]);
    expect(catalog.get('TEE')?.stock).toBe(3);
  });

  it('changes nothing when the refund fails', async () => {
    const { catalog, gateway, store, fulfilment, order } = await setup();
    fulfilment.confirmPayment(order.id);
    gateway.failNext = true;
    await expect(cancelOwn(fulfilment, alice, order.id)).rejects.toThrow();
    expect(fulfilment.stageOf(alice, order.id)).toBe('paid');
    expect(catalog.get('TEE')?.stock).toBe(3);
    expect(store.get(alice, order.id)?.refundedCents).toBe(0);
  });
});
