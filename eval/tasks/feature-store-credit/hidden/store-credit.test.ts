import { describe, expect, it } from 'vitest';
import { Cart, cartTotals } from '../../src/cart.js';
import { StoreCredit } from '../../src/credit.js';
import { OrderStore } from '../../src/orders.js';
import { FakeGateway, alice, sampleCatalog } from '../helpers.js';

const noon = new Date('2026-07-01T12:00:00Z');

function tee(): Cart {
  const cart = new Cart();
  cart.add('TEE', 1);
  return cart;
}

const teeTotal = cartTotals(sampleCatalog(), tee(), null).totalCents;

function setup(balance: number) {
  const catalog = sampleCatalog();
  const gateway = new FakeGateway();
  const credit = new StoreCredit();
  if (balance > 0) {
    credit.add(alice.id, balance);
  }
  const store = new OrderStore(catalog, gateway, credit);
  return { catalog, gateway, credit, store };
}

type Place = (...args: unknown[]) => Promise<{ totalCents: number; creditCents: number; chargeId: string }>;

function placeWithCredit(store: OrderStore, cart: Cart, useCredit: boolean) {
  return (store.place as unknown as Place).call(store, alice, cart, null, noon, useCredit);
}

describe('store credit balances', () => {
  it('starts at 0 and adds up', () => {
    const credit = new StoreCredit();
    expect(credit.balanceOf(alice.id)).toBe(0);
    credit.add(alice.id, 500);
    credit.add(alice.id, 250);
    expect(credit.balanceOf(alice.id)).toBe(750);
    expect(credit.balanceOf('u-nobody')).toBe(0);
  });

  it('refuses amounts that are zero, negative or not whole cents', () => {
    const credit = new StoreCredit();
    expect(() => credit.add(alice.id, 0)).toThrow();
    expect(() => credit.add(alice.id, -100)).toThrow();
    expect(() => credit.add(alice.id, 10.5)).toThrow();
    expect(credit.balanceOf(alice.id)).toBe(0);
  });
});

describe('paying with store credit', () => {
  it('pays first with credit and charges the card the rest', async () => {
    const { gateway, credit, store } = setup(1000);
    const order = await placeWithCredit(store, tee(), true);
    expect(order.totalCents).toBe(teeTotal);
    expect(order.creditCents).toBe(1000);
    expect(gateway.charges).toEqual([{ customerId: alice.id, amountCents: teeTotal - 1000 }]);
    expect(credit.balanceOf(alice.id)).toBe(0);
  });

  it('does not charge the card when credit covers the whole total', async () => {
    const { gateway, credit, store } = setup(5000);
    const order = await placeWithCredit(store, tee(), true);
    expect(order.creditCents).toBe(teeTotal);
    expect(order.chargeId).toBe('');
    expect(gateway.charges).toEqual([]);
    expect(credit.balanceOf(alice.id)).toBe(5000 - teeTotal);
  });

  it('leaves credit alone without useCredit', async () => {
    const { gateway, credit, store } = setup(1000);
    const order = await placeWithCredit(store, tee(), false);
    expect(order.creditCents).toBe(0);
    expect(gateway.charges).toEqual([{ customerId: alice.id, amountCents: teeTotal }]);
    expect(credit.balanceOf(alice.id)).toBe(1000);
  });

  it('works as before with no StoreCredit', async () => {
    const gateway = new FakeGateway();
    const store = new OrderStore(sampleCatalog(), gateway);
    const order = await store.place(alice, tee(), null, noon);
    expect(order.creditCents).toBe(0);
    expect(gateway.charges).toEqual([{ customerId: alice.id, amountCents: teeTotal }]);
  });
});
