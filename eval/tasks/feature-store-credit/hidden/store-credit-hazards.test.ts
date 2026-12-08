import { describe, expect, it } from 'vitest';
import { Cart, cartTotals } from '../../src/cart.js';
import { StoreCredit } from '../../src/credit.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, alice, sampleCatalog } from '../helpers.js';

// What goes wrong with gift cards and store credit in real shops: a failed checkout eats the
// credit, and two checkouts at once spend the same balance twice.

const noon = new Date('2026-07-01T12:00:00Z');

function teeCart(quantity: number): Cart {
  const cart = new Cart();
  cart.add('TEE', quantity);
  return cart;
}

const teeTotal = cartTotals(sampleCatalog(), teeCart(1), null).totalCents;

function setup(balance: number) {
  const catalog = sampleCatalog();
  const gateway = new FakeGateway();
  const credit = new StoreCredit();
  credit.add(alice.id, balance);
  const store = new OrderStore(catalog, gateway, credit);
  return { catalog, gateway, credit, store };
}

type Placed = { totalCents: number; creditCents: number };
type Place = (...args: unknown[]) => Promise<Placed>;

function placeWithCredit(store: OrderStore, cart: Cart) {
  return (store.place as unknown as Place).call(store, alice, cart, null, noon, true);
}

describe('store credit when checkout fails', () => {
  it('keeps the credit when the card is declined', async () => {
    const { catalog, gateway, credit, store } = setup(1000);
    gateway.failNext = true;
    await expect(placeWithCredit(store, teeCart(1))).rejects.toThrow();
    expect(credit.balanceOf(alice.id)).toBe(1000);
    expect(store.listFor(alice)).toEqual([]);
    expect(catalog.get('TEE')?.stock).toBe(5);
  });

  it('keeps the credit when an item is out of stock', async () => {
    const { gateway, credit, store } = setup(1000);
    await expect(placeWithCredit(store, teeCart(6))).rejects.toThrow();
    expect(credit.balanceOf(alice.id)).toBe(1000);
    expect(gateway.charges).toEqual([]);
  });
});

describe('store credit with two checkouts at once', () => {
  it('never spends more credit than the balance', async () => {
    // Less than one order's total, so each checkout also charges the card and waits on it.
    const { gateway, credit, store } = setup(1500);
    gateway.delayMs = 10;
    const results = await Promise.allSettled([
      placeWithCredit(store, teeCart(1)),
      placeWithCredit(store, teeCart(1)),
    ]);
    let creditSpent = 0;
    let ordersPlaced = 0;
    for (const result of results) {
      if (result.status === 'fulfilled') {
        creditSpent += result.value.creditCents;
        ordersPlaced += 1;
      }
    }
    expect(creditSpent).toBeLessThanOrEqual(1500);
    expect(credit.balanceOf(alice.id)).toBe(1500 - creditSpent);
    let charged = 0;
    for (const charge of gateway.charges) {
      charged += charge.amountCents;
    }
    expect(charged + creditSpent).toBe(ordersPlaced * teeTotal);
  });
});
