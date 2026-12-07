import { type BadgeVariant } from '../components/ui/badge.js';

/** Where an order is, from the customer's side. */
export type OrderStatus = 'processing' | 'shipped' | 'delivered' | 'cancelled';

export const STATUS_LABEL: Record<OrderStatus, string> = {
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const STATUS_VARIANT: Record<OrderStatus, BadgeVariant> = {
  processing: 'outline',
  shipped: 'info',
  delivered: 'success',
  cancelled: 'destructive',
};
