import { describe, expect, it } from 'vitest';
import * as shop from '../../src/index.js';
import { type Destination, type Parcel, type Quote, quote, servicesFor, utcDay } from '../../src/shipping.js';

type CheapestQuote = (parcel: Parcel, destination: Destination, shipTime: Date, deliverBy?: Date) => Quote | null;

function cheapest(): CheapestQuote {
  const fn = (shop as Record<string, unknown>)['cheapestQuote'];
  if (typeof fn !== 'function') {
    throw new Error('cheapestQuote is not exported from src/index.ts');
  }
  return fn as CheapestQuote;
}

/** Every quote that meets the deadline, worked out the long way. */
function candidates(parcel: Parcel, destination: Destination, shipTime: Date, deliverBy?: Date): Quote[] {
  const out: Quote[] = [];
  for (const service of servicesFor(destination)) {
    const q = quote(service, parcel, destination, shipTime);
    if (q === null) continue;
    if (deliverBy !== undefined && q.deliversOn.getTime() > utcDay(deliverBy).getTime()) continue;
    out.push(q);
  }
  return out;
}

const DESTINATIONS: Destination[] = [
  { country: 'US', postalCode: '02139' },
  { country: 'US', postalCode: '10001', residential: true },
  { country: 'US', postalCode: '60614' },
  { country: 'US', postalCode: '94103', residential: true },
  { country: 'US', postalCode: '99501' },
  { country: 'US', postalCode: '96813-1234' },
  { country: 'CA', postalCode: 'm5v 2t6' },
  { country: 'CA', postalCode: 'V6B1A1', residential: true },
];

const PARCELS: Parcel[] = [
  { weightGrams: 300, lengthCm: 20, widthCm: 15, heightCm: 5 },
  { weightGrams: 1800, lengthCm: 35, widthCm: 25, heightCm: 15 },
  { weightGrams: 900, lengthCm: 60, widthCm: 50, heightCm: 40 },
  { weightGrams: 12000, lengthCm: 50, widthCm: 40, heightCm: 30 },
  { weightGrams: 24000, lengthCm: 110, widthCm: 60, heightCm: 40 },
  { weightGrams: 4000, lengthCm: 130, widthCm: 30, heightCm: 30 },
];

const SHIP_TIMES = [
  new Date('2026-06-03T14:00:00Z'),
  new Date('2026-06-05T20:30:00Z'),
  new Date('2026-12-01T10:00:00Z'),
];

const CASES = DESTINATIONS.flatMap((d) => PARCELS.flatMap((p) => SHIP_TIMES.map((t) => [d, p, t] as const)));

describe('cheapestQuote', () => {
  it('picks the lowest price among the services that can take the parcel', () => {
    for (const [destination, parcel, shipTime] of CASES) {
      const all = candidates(parcel, destination, shipTime);
      const got = cheapest()(parcel, destination, shipTime);
      if (all.length === 0) {
        expect(got, JSON.stringify({ destination, parcel, shipTime })).toBeNull();
        continue;
      }
      const lowest = Math.min(...all.map((q) => q.priceCents));
      expect(got, JSON.stringify({ destination, parcel, shipTime })).toEqual(all.find((q) => q.priceCents === lowest));
    }
  });

  it('leaves out services that arrive after the deliver-by day', () => {
    let narrowed = 0;
    for (const [destination, parcel, shipTime] of CASES) {
      const unhurried = cheapest()(parcel, destination, shipTime);
      if (unhurried === null) continue;
      // The afternoon before the cheapest service would arrive.
      const deliverBy = new Date(unhurried.deliversOn.getTime() - 9 * 60 * 60 * 1000);
      const all = candidates(parcel, destination, shipTime, deliverBy);
      const got = cheapest()(parcel, destination, shipTime, deliverBy);
      const where = JSON.stringify({ destination, parcel, shipTime, deliverBy });
      if (all.length === 0) {
        expect(got, where).toBeNull();
        continue;
      }
      narrowed += 1;
      const lowest = Math.min(...all.map((q) => q.priceCents));
      expect(got, where).toEqual(all.find((q) => q.priceCents === lowest));
    }
    expect(narrowed).toBeGreaterThan(20);
  });

  it('counts a delivery on the deliver-by day itself, whatever its time of day', () => {
    for (const [destination, parcel, shipTime] of CASES) {
      const unhurried = cheapest()(parcel, destination, shipTime);
      if (unhurried === null) continue;
      const lateThatDay = new Date(unhurried.deliversOn.getTime() + 22 * 60 * 60 * 1000);
      expect(cheapest()(parcel, destination, shipTime, lateThatDay)).toEqual(unhurried);
      const earlyThatDay = new Date(unhurried.deliversOn.getTime() + 60 * 1000);
      expect(cheapest()(parcel, destination, shipTime, earlyThatDay)).toEqual(unhurried);
    }
  });

  it('returns null when no service can take the parcel', () => {
    const small: Parcel = { weightGrams: 500, lengthCm: 20, widthCm: 10, heightCm: 10 };
    const time = new Date('2026-06-03T14:00:00Z');
    expect(cheapest()(small, { country: 'US', postalCode: 'not a zip' }, time)).toBeNull();
    const tooHeavy: Parcel = { weightGrams: 40000, lengthCm: 50, widthCm: 40, heightCm: 30 };
    expect(cheapest()(tooHeavy, { country: 'US', postalCode: '60614' }, time)).toBeNull();
    expect(cheapest()(small, { country: 'US', postalCode: '60614' }, time, new Date('2026-06-03T23:00:00Z'))).toBeNull();
  });
});
