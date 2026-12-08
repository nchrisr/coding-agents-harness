/** The courier company that collects parcels from the warehouse. Tests pass a fake. */
export interface Courier {
  /** Books a pickup for the order's parcel and returns its tracking number. */
  bookPickup(orderId: string): Promise<string>;
}
