import { type Cents, assertCents } from './money.js';

/** Each customer's store credit, from gift cards or goodwill. Kept in memory. */
export class StoreCredit {
  private readonly balances = new Map<string, Cents>();

  /** Adds to a customer's balance. Throws unless the amount is whole cents and more than zero. */
  add(customerId: string, amountCents: Cents): void {
    assertCents(amountCents, 'credit');
    if (amountCents <= 0) {
      throw new Error('credit must be more than zero');
    }
    this.balances.set(customerId, this.balanceOf(customerId) + amountCents);
  }

  /** The customer's balance: 0 when they never had any. */
  balanceOf(customerId: string): Cents {
    return this.balances.get(customerId) ?? 0;
  }

  /**
   * Takes up to `upToCents` from the balance at once and returns what it took. Taking it before any
   * await is what stops two checkouts spending the same credit.
   */
  spend(customerId: string, upToCents: Cents): Cents {
    const taken = Math.min(this.balanceOf(customerId), upToCents);
    if (taken > 0) {
      this.balances.set(customerId, this.balanceOf(customerId) - taken);
    }
    return taken;
  }
}
