import { Badge } from '../components/ui/badge.js';
import { cn } from '../lib/utils.js';
import { formatCents } from '../money.js';
import { type Order } from '../orders.js';
import { type OrderStatus, STATUS_LABEL, STATUS_VARIANT } from './order-status.js';

/** What the screen shows of an order. Orders from before statuses existed have none. */
export type OrderSummary = Pick<Order, 'id' | 'totalCents' | 'refundedCents' | 'placedAt'> & {
  status?: OrderStatus;
};

export interface OrderHistoryScreenProps {
  orders: OrderSummary[];
}

/** A customer's past orders, newest first. */
export function OrderHistoryScreen({ orders }: OrderHistoryScreenProps) {
  const newestFirst = [...orders].sort((a, b) => b.placedAt.getTime() - a.placedAt.getTime());
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Your orders</h1>
      {newestFirst.length === 0 ? (
        <p className="text-muted-foreground">No orders yet. Orders you place show up here.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {newestFirst.map((order) => (
            <li
              key={order.id}
              className={cn(
                'flex items-center justify-between gap-4 py-3',
                order.status === 'delivered' && 'bg-success/10',
              )}
            >
              <div className="flex flex-col">
                <span className="font-medium">Order {order.id}</span>
                <span className="text-sm text-muted-foreground">{order.placedAt.toISOString().slice(0, 10)}</span>
              </div>
              <div className="flex items-center gap-2">
                {order.status && <Badge variant={STATUS_VARIANT[order.status]}>{STATUS_LABEL[order.status]}</Badge>}
                {order.refundedCents > 0 && (
                  <Badge variant={order.refundedCents === order.totalCents ? 'destructive' : 'warning'}>
                    {order.refundedCents === order.totalCents ? 'Refunded' : 'Partly refunded'}
                  </Badge>
                )}
                <span>{formatCents(order.totalCents)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
