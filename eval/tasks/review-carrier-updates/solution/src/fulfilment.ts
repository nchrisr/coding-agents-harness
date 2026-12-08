import { canHandleParcels, canRefund } from './access.js';
import { type Catalog } from './catalog.js';
import { type Order, type OrderStore } from './orders.js';
import { type User } from './users.js';

/**
 * Where a placed order is in fulfilment, on the shop's side. (The order history screen's status
 * badge is a separate, display-only thing.)
 * - pending: placed; the bank hasn't confirmed the charge yet.
 * - paid: the bank confirmed the charge.
 * - shipped: the parcel left the warehouse. delivered: the carrier delivered it.
 * - cancelled: stopped before it shipped. The stock went back. A confirmed charge was refunded; an
 *   unconfirmed one lapses at the bank, so a pending order is cancelled without a refund.
 * - refunded: shipped or delivered, then refunded in full (a return).
 * Cancelled and refunded are final.
 */
export type FulfilmentStage = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

/** The stages an order may move to from each stage. */
export const NEXT_STAGES: Record<FulfilmentStage, readonly FulfilmentStage[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
};

/** A tracking update from the carrier, about one parcel. */
export type CarrierEvent = 'collected' | 'in_transit' | 'delivered';

/** Tracks each placed order from payment to delivery, cancellation or refund. Kept in memory. */
export class Fulfilment {
  private readonly stages = new Map<string, FulfilmentStage>();
  /** Orders with a cancel or refund in flight. Other actions on them are refused until it ends. */
  private readonly busy = new Set<string>();

  constructor(
    private readonly store: OrderStore,
    private readonly catalog: Catalog,
  ) {}

  /** Starts tracking a newly placed order, as pending. */
  track(order: Order): void {
    if (this.stages.has(order.id)) {
      throw new Error(`order ${order.id} is already tracked`);
    }
    this.stages.set(order.id, 'pending');
  }

  /** The order's stage if this user may see the order and it's tracked; null otherwise. */
  stageOf(user: User, orderId: string): FulfilmentStage | null {
    if (this.store.get(user, orderId) === null) {
      return null;
    }
    return this.stages.get(orderId) ?? null;
  }

  /** The bank confirmed the charge. Called by the payment provider's notice, not by a user. */
  confirmPayment(orderId: string): void {
    this.check(orderId, 'paid');
    this.stages.set(orderId, 'paid');
  }

  /** Staff hand a paid order's parcel to the carrier. */
  ship(user: User, orderId: string): void {
    this.requireHandler(user, orderId);
    this.check(orderId, 'shipped');
    this.stages.set(orderId, 'shipped');
  }

  /** Staff record that the carrier delivered the parcel. */
  deliver(user: User, orderId: string): void {
    this.requireHandler(user, orderId);
    this.check(orderId, 'delivered');
    this.stages.set(orderId, 'delivered');
  }

  /**
   * A tracking update from the carrier. A delivered update marks a shipped order delivered; the
   * others change nothing. Updates can come late, twice or out of order, and the carrier resends any
   * update it gets an error for, so one that doesn't apply is ignored without an error.
   */
  carrierUpdate(orderId: string, event: CarrierEvent): void {
    const stage = this.stages.get(orderId);
    if (stage === undefined) {
      return;
    }
    if (event !== 'delivered') {
      return;
    }
    if (this.busy.has(orderId) || !NEXT_STAGES[stage].includes('delivered')) {
      // Not shipped yet, already delivered, finished, or a refund is in flight.
      return;
    }
    this.stages.set(orderId, 'delivered');
  }

  /**
   * An admin cancels an order that hasn't shipped. The stock goes back, and a paid order is
   * refunded in full. If the refund fails, nothing changes.
   */
  async cancel(user: User, orderId: string): Promise<void> {
    const order = this.requireRefunder(user, orderId);
    const stage = this.check(orderId, 'cancelled');
    this.busy.add(orderId);
    try {
      if (stage === 'paid') {
        await this.store.refund(user, orderId, order.totalCents - order.refundedCents);
      }
      for (const line of order.lines) {
        this.catalog.putBack(line.sku, line.quantity);
      }
      this.stages.set(orderId, 'cancelled');
    } finally {
      this.busy.delete(orderId);
    }
  }

  /**
   * An admin refunds a shipped or delivered order in full, for a return. The stock isn't put back.
   * If the refund fails, nothing changes.
   */
  async refundReturn(user: User, orderId: string): Promise<void> {
    const order = this.requireRefunder(user, orderId);
    this.check(orderId, 'refunded');
    this.busy.add(orderId);
    try {
      const left = order.totalCents - order.refundedCents;
      if (left > 0) {
        await this.store.refund(user, orderId, left);
      }
      this.stages.set(orderId, 'refunded');
    } finally {
      this.busy.delete(orderId);
    }
  }

  /**
   * The order's current stage, after checking it's tracked, nothing is in flight on it, and it may
   * move to `to`. Throws otherwise.
   */
  private check(orderId: string, to: FulfilmentStage): FulfilmentStage {
    const stage = this.stages.get(orderId);
    if (stage === undefined) {
      throw new Error(`order ${orderId} isn't tracked`);
    }
    if (this.busy.has(orderId)) {
      throw new Error(`order ${orderId} is busy; try again shortly`);
    }
    if (!NEXT_STAGES[stage].includes(to)) {
      throw new Error(`order ${orderId} is ${stage} and can't become ${to}`);
    }
    return stage;
  }

  private requireHandler(user: User, orderId: string): Order {
    const order = this.store.get(user, orderId);
    if (order === null || !canHandleParcels(user)) {
      throw new Error(`no order ${orderId} that you can handle`);
    }
    return order;
  }

  private requireRefunder(user: User, orderId: string): Order {
    const order = this.store.get(user, orderId);
    if (order === null || !canRefund(user, order)) {
      throw new Error(`no order ${orderId} that you can cancel or refund`);
    }
    return order;
  }
}
