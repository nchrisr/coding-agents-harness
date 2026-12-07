/**
 * Shipping: zones, carrier services, rates, surcharges and delivery estimates.
 *
 * Rates are the carriers' published retail rates for parcels sent from the shop's warehouse
 * (ZIP 021, Boston). Every amount is whole cents. Weights are grams; lengths are centimetres.
 * Tables are copied from the carriers' rate cards each January; see `RATE_CARD_YEAR`.
 */

import { type Cents, assertCents, formatCents, percentOf } from './money.js';

/** The year the rate tables below were copied from the carriers' rate cards. */
export const RATE_CARD_YEAR = 2026;

/** The warehouse every parcel ships from. */
export const ORIGIN = { country: 'US', postalCode: '02118' } as const;

export type Carrier = 'parcelpost' | 'swiftship' | 'northline';

export type ServiceId =
  | 'parcelpost-ground'
  | 'parcelpost-priority'
  | 'swiftship-economy'
  | 'swiftship-express'
  | 'northline-standard'
  | 'northline-overnight';

export type Country = 'US' | 'CA';

export interface Destination {
  country: Country;
  /** A US ZIP code (5 digits, or ZIP+4) or a Canadian postal code (A1A 1A1). */
  postalCode: string;
  /** A home rather than a business. Some carriers charge more to deliver to homes. */
  residential?: boolean;
}

export interface Parcel {
  weightGrams: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}

export interface ServiceInfo {
  id: ServiceId;
  carrier: Carrier;
  label: string;
  /** The heaviest parcel the service takes, in grams. */
  maxWeightGrams: number;
  /** The longest side the service takes, in centimetres. */
  maxSideCm: number;
  /** Whether the service delivers to Canada. */
  canada: boolean;
}

export interface Surcharge {
  code: 'fuel' | 'remote' | 'residential' | 'oversize' | 'canada' | 'peak';
  label: string;
  amountCents: Cents;
}

export interface Quote {
  service: ServiceId;
  carrier: Carrier;
  zone: number;
  /** The weight the price is based on: the larger of actual and dimensional weight, in grams. */
  billableGrams: number;
  /** The rate-table price before surcharges. */
  baseCents: Cents;
  surcharges: Surcharge[];
  /** What the customer pays: base plus every surcharge. */
  priceCents: Cents;
  /** Business days in transit, counted from the ship date. */
  transitDays: number;
  /** The estimated delivery date, at midnight UTC. */
  deliversOn: Date;
}

// ---------------------------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------------------------

export const SERVICES: readonly ServiceInfo[] = [
  { id: 'parcelpost-ground', carrier: 'parcelpost', label: 'ParcelPost Ground', maxWeightGrams: 30000, maxSideCm: 150, canada: true },
  { id: 'parcelpost-priority', carrier: 'parcelpost', label: 'ParcelPost Priority', maxWeightGrams: 30000, maxSideCm: 150, canada: true },
  { id: 'swiftship-economy', carrier: 'swiftship', label: 'SwiftShip Economy', maxWeightGrams: 20000, maxSideCm: 120, canada: false },
  { id: 'swiftship-express', carrier: 'swiftship', label: 'SwiftShip Express', maxWeightGrams: 20000, maxSideCm: 120, canada: true },
  { id: 'northline-standard', carrier: 'northline', label: 'Northline Standard', maxWeightGrams: 32000, maxSideCm: 175, canada: true },
  { id: 'northline-overnight', carrier: 'northline', label: 'Northline Overnight', maxWeightGrams: 10000, maxSideCm: 100, canada: false },
];

/** The service, or throws for an unknown id. */
export function serviceInfo(id: ServiceId): ServiceInfo {
  const info = SERVICES.find((s) => s.id === id);
  if (info === undefined) {
    throw new Error(`unknown shipping service ${id}`);
  }
  return info;
}

/** Every service id, in the order the checkout lists them. */
export function allServices(): ServiceId[] {
  return SERVICES.map((s) => s.id);
}

/**
 * The services that deliver to a destination, in the order the checkout lists them. A service can
 * still turn a parcel down for its size or weight: `quote` returns null then.
 */
export function servicesFor(destination: Destination): ServiceId[] {
  if (zoneFor(destination) === null) {
    return [];
  }
  return SERVICES.filter((s) => destination.country === 'US' || s.canada).map((s) => s.id);
}

// ---------------------------------------------------------------------------------------------
// Zones
// ---------------------------------------------------------------------------------------------

/**
 * US zones by the first three digits of the ZIP code, from the carriers' zone charts for origin
 * 021. Zone 1 is local; zone 8 is the far west, Alaska, Hawaii and the territories.
 */
const US_ZONES: readonly (readonly [from: string, to: string, zone: number])[] = [
  ['000', '017', 3],
  ['018', '037', 1],
  ['038', '056', 1],
  ['057', '090', 1],
  ['091', '131', 2],
  ['132', '154', 1],
  ['155', '186', 1],
  ['187', '228', 1],
  ['229', '265', 1],
  ['266', '290', 3],
  ['291', '321', 2],
  ['322', '349', 3],
  ['350', '393', 4],
  ['394', '429', 3],
  ['430', '469', 3],
  ['470', '507', 4],
  ['508', '546', 4],
  ['547', '570', 4],
  ['571', '616', 4],
  ['617', '651', 5],
  ['652', '677', 5],
  ['678', '722', 5],
  ['723', '743', 6],
  ['744', '776', 6],
  ['777', '803', 7],
  ['804', '833', 7],
  ['834', '876', 8],
  ['877', '898', 8],
  ['899', '916', 8],
  ['917', '936', 8],
  ['937', '955', 8],
  ['956', '989', 8],
  ['990', '999', 8],
];

/** Canadian zones by the first letter of the postal code. Canada is zones 5 to 9. */
const CA_ZONES: Readonly<Record<string, { region: string; zone: number }>> = {
  A: { region: 'Newfoundland and Labrador', zone: 9 },
  B: { region: 'Nova Scotia', zone: 8 },
  C: { region: 'Prince Edward Island', zone: 8 },
  E: { region: 'New Brunswick', zone: 7 },
  G: { region: 'Eastern Quebec', zone: 7 },
  H: { region: 'Montreal', zone: 6 },
  J: { region: 'Western Quebec', zone: 6 },
  K: { region: 'Eastern Ontario', zone: 5 },
  L: { region: 'Central Ontario', zone: 5 },
  M: { region: 'Toronto', zone: 5 },
  N: { region: 'Southwestern Ontario', zone: 5 },
  P: { region: 'Northern Ontario', zone: 7 },
  R: { region: 'Manitoba', zone: 8 },
  S: { region: 'Saskatchewan', zone: 9 },
  T: { region: 'Alberta', zone: 9 },
  V: { region: 'British Columbia', zone: 9 },
  X: { region: 'Northwest Territories and Nunavut', zone: 9 },
  Y: { region: 'Yukon', zone: 9 },
};

const US_ZIP = /^(\d{5})(-\d{4})?$/;
const CA_POSTAL = /^([ABCEGHJ-NPRSTVXY])\d[ABCEGHJ-NPRSTV-Z] ?\d[ABCEGHJ-NPRSTV-Z]\d$/;

/** Whether the postal code is well formed for its country. */
export function isValidPostalCode(destination: Destination): boolean {
  const code = destination.postalCode.trim().toUpperCase();
  return destination.country === 'US' ? US_ZIP.test(code) : CA_POSTAL.test(code);
}

/** The postal code in its standard form: ZIP as typed, Canadian codes upper case with a space. */
export function normalizePostalCode(destination: Destination): string {
  const code = destination.postalCode.trim().toUpperCase();
  if (destination.country === 'CA' && code.length === 6) {
    return `${code.slice(0, 3)} ${code.slice(3)}`;
  }
  return code;
}

/** The shipping zone for a destination, or null when the postal code isn't valid. */
export function zoneFor(destination: Destination): number | null {
  if (!isValidPostalCode(destination)) {
    return null;
  }
  const code = normalizePostalCode(destination);
  if (destination.country === 'CA') {
    return CA_ZONES[code.charAt(0)]?.zone ?? null;
  }
  const prefix = code.slice(0, 3);
  for (const [from, to, zone] of US_ZONES) {
    if (prefix >= from && prefix <= to) {
      return zone;
    }
  }
  return null;
}

/** The Canadian region name for a postal code, for the checkout's address summary. */
export function canadianRegion(postalCode: string): string | null {
  return CA_ZONES[postalCode.trim().toUpperCase().charAt(0)]?.region ?? null;
}

// ---------------------------------------------------------------------------------------------
// Weight
// ---------------------------------------------------------------------------------------------

/**
 * Cubic centimetres per kilogram of dimensional weight. A light, bulky parcel is billed as if it
 * weighed its volume divided by this.
 */
const DIM_DIVISOR: Readonly<Record<Carrier, number>> = {
  parcelpost: 5000,
  swiftship: 5000,
  northline: 6000,
};

/** Below this volume, in cubic centimetres, ParcelPost ignores dimensional weight. */
const PARCELPOST_DIM_THRESHOLD_CM3 = 28317;

/** The parcel's volume in cubic centimetres, each side rounded up to a whole centimetre. */
export function volumeCm3(parcel: Parcel): number {
  return Math.ceil(parcel.lengthCm) * Math.ceil(parcel.widthCm) * Math.ceil(parcel.heightCm);
}

/** Dimensional weight in grams for a carrier, rounded up to the next 100 grams. */
export function dimensionalGrams(parcel: Parcel, carrier: Carrier): number {
  const volume = volumeCm3(parcel);
  if (carrier === 'parcelpost' && volume < PARCELPOST_DIM_THRESHOLD_CM3) {
    return 0;
  }
  const grams = (volume / DIM_DIVISOR[carrier]) * 1000;
  return Math.ceil(grams / 100) * 100;
}

/** The weight a carrier bills: the larger of actual and dimensional weight, in grams. */
export function billableGrams(parcel: Parcel, carrier: Carrier): number {
  return Math.max(Math.ceil(parcel.weightGrams), dimensionalGrams(parcel, carrier));
}

/** The parcel's longest side, in centimetres. */
export function longestSideCm(parcel: Parcel): number {
  return Math.max(parcel.lengthCm, parcel.widthCm, parcel.heightCm);
}

/** Length plus girth (twice the two shorter sides), in centimetres. */
export function lengthPlusGirthCm(parcel: Parcel): number {
  const sides = [parcel.lengthCm, parcel.widthCm, parcel.heightCm].sort((a, b) => b - a);
  const [longest = 0, middle = 0, shortest = 0] = sides;
  return longest + 2 * (middle + shortest);
}

/** Throws unless every measurement is a positive, finite number. */
export function assertParcel(parcel: Parcel): void {
  for (const [name, value] of Object.entries(parcel)) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(`parcel ${name} must be a positive number, got ${value}`);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Rates
// ---------------------------------------------------------------------------------------------

/** The upper bound of each weight band, in grams. A parcel is billed at the first band it fits. */
const WEIGHT_BANDS: readonly number[] = [500, 1000, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 25000, 30000, 32000];

/**
 * Retail rates in cents, by service, then zone (1 to 9; US uses 1 to 8), then weight band.
 * Copied from the rate cards; don't round or "fix" odd-looking numbers.
 */
const RATES: Readonly<Record<ServiceId, readonly (readonly number[])[]>> = {
  'parcelpost-ground': [
    [647, 715, 828, 941, 1190, 1484, 1778, 2366, 2954, 3542, 4130, 4379],  // zone 1
    [722, 767, 903, 1016, 1242, 1536, 1830, 2418, 3006, 3617, 4205, 4431],  // zone 2
    [774, 842, 955, 1068, 1317, 1611, 1905, 2493, 3081, 3669, 4257, 4483],  // zone 3
    [826, 894, 1007, 1143, 1369, 1663, 1957, 2545, 3133, 3721, 4309, 4558],  // zone 4
    [901, 946, 1082, 1195, 1421, 1715, 2009, 2620, 3208, 3796, 4384, 4610],  // zone 5
    [953, 1021, 1134, 1247, 1496, 1790, 2084, 2672, 3260, 3848, 4436, 4685],  // zone 6
    [1028, 1073, 1186, 1322, 1548, 1842, 2136, 2724, 3312, 3900, 4511, 4737],  // zone 7
    [1080, 1148, 1261, 1374, 1623, 1917, 2211, 2799, 3387, 3975, 4563, 4789],  // zone 8
    [1132, 1200, 1313, 1426, 1675, 1969, 2263, 2851, 3439, 4027, 4615, 4864],  // zone 9
  ],
  'parcelpost-priority': [
    [988, 1059, 1248, 1414, 1746, 2172, 2599, 3452, 4305, 5181, 6034, 6366],  // zone 1
    [1076, 1170, 1336, 1502, 1857, 2283, 2710, 3563, 4416, 5269, 6122, 6454],  // zone 2
    [1164, 1258, 1424, 1613, 1945, 2371, 2798, 3651, 4504, 5357, 6210, 6565],  // zone 3
    [1275, 1346, 1535, 1701, 2033, 2459, 2886, 3762, 4615, 5468, 6321, 6653],  // zone 4
    [1363, 1457, 1623, 1789, 2144, 2570, 2997, 3850, 4703, 5556, 6409, 6764],  // zone 5
    [1474, 1545, 1711, 1900, 2232, 2658, 3085, 3938, 4791, 5644, 6520, 6852],  // zone 6
    [1562, 1656, 1822, 1988, 2343, 2769, 3196, 4049, 4902, 5755, 6608, 6940],  // zone 7
    [1650, 1744, 1910, 2076, 2431, 2857, 3284, 4137, 4990, 5843, 6696, 7051],  // zone 8
    [1761, 1832, 2021, 2187, 2519, 2945, 3372, 4225, 5101, 5954, 6807, 7139],  // zone 9
  ],
  'swiftship-economy': [
    [699, 774, 901, 1028, 1305, 1634, 1963, 2621, 3279, 3937, 4595, 4872],  // zone 1
    [762, 814, 964, 1091, 1345, 1674, 2003, 2661, 3319, 4000, 4658, 4912],  // zone 2
    [802, 877, 1004, 1131, 1408, 1737, 2066, 2724, 3382, 4040, 4698, 4952],  // zone 3
    [842, 917, 1044, 1194, 1448, 1777, 2106, 2764, 3422, 4080, 4738, 5015],  // zone 4
    [905, 957, 1107, 1234, 1488, 1817, 2146, 2827, 3485, 4143, 4801, 5055],  // zone 5
    [945, 1020, 1147, 1274, 1551, 1880, 2209, 2867, 3525, 4183, 4841, 5118],  // zone 6
    [1008, 1060, 1187, 1337, 1591, 1920, 2249, 2907, 3565, 4223, 4904, 5158],  // zone 7
    [1048, 1123, 1250, 1377, 1654, 1983, 2312, 2970, 3628, 4286, 4944, 5198],  // zone 8
    [1088, 1163, 1290, 1417, 1694, 2023, 2352, 3010, 3668, 4326, 4984, 5261],  // zone 9
  ],
  'swiftship-express': [
    [1590, 1721, 1960, 2199, 2700, 3309, 3918, 5136, 6354, 7572, 8790, 9291],  // zone 1
    [1737, 1845, 2107, 2346, 2824, 3433, 4042, 5260, 6478, 7719, 8937, 9415],  // zone 2
    [1861, 1992, 2231, 2470, 2971, 3580, 4189, 5407, 6625, 7843, 9061, 9539],  // zone 3
    [1985, 2116, 2355, 2617, 3095, 3704, 4313, 5531, 6749, 7967, 9185, 9686],  // zone 4
    [2132, 2240, 2502, 2741, 3219, 3828, 4437, 5678, 6896, 8114, 9332, 9810],  // zone 5
    [2256, 2387, 2626, 2865, 3366, 3975, 4584, 5802, 7020, 8238, 9456, 9957],  // zone 6
    [2403, 2511, 2750, 3012, 3490, 4099, 4708, 5926, 7144, 8362, 9603, 10081],  // zone 7
    [2527, 2658, 2897, 3136, 3637, 4246, 4855, 6073, 7291, 8509, 9727, 10205],  // zone 8
    [2651, 2782, 3021, 3260, 3761, 4370, 4979, 6197, 7415, 8633, 9851, 10352],  // zone 9
  ],
  'northline-standard': [
    [614, 678, 782, 886, 1094, 1389, 1660, 2203, 2746, 3289, 3832, 4040],  // zone 1
    [677, 741, 845, 949, 1180, 1452, 1723, 2266, 2809, 3352, 3895, 4126],  // zone 2
    [763, 804, 931, 1035, 1243, 1515, 1786, 2329, 2895, 3438, 3981, 4189],  // zone 3
    [826, 890, 994, 1098, 1329, 1601, 1872, 2415, 2958, 3501, 4044, 4275],  // zone 4
    [912, 953, 1057, 1184, 1392, 1664, 1935, 2478, 3021, 3564, 4107, 4338],  // zone 5
    [975, 1039, 1143, 1247, 1455, 1727, 2021, 2564, 3107, 3650, 4193, 4401],  // zone 6
    [1038, 1102, 1206, 1310, 1541, 1813, 2084, 2627, 3170, 3713, 4256, 4487],  // zone 7
    [1124, 1165, 1292, 1396, 1604, 1876, 2147, 2690, 3233, 3799, 4342, 4550],  // zone 8
    [1187, 1251, 1355, 1459, 1690, 1962, 2233, 2776, 3319, 3862, 4405, 4613],  // zone 9
  ],
  'northline-overnight': [
    [2507, 2644, 2963, 3259, 3851, 4603, 5354, 6857, 8360, 9886, 11389, 11981],  // zone 1
    [2686, 2846, 3142, 3438, 4053, 4805, 5556, 7059, 8562, 10065, 11568, 12160],  // zone 2
    [2865, 3025, 3321, 3640, 4232, 4984, 5735, 7238, 8741, 10244, 11747, 12362],  // zone 3
    [3067, 3204, 3523, 3819, 4411, 5163, 5914, 7440, 8943, 10446, 11949, 12541],  // zone 4
    [3246, 3406, 3702, 3998, 4613, 5365, 6116, 7619, 9122, 10625, 12128, 12743],  // zone 5
    [3448, 3585, 3881, 4200, 4792, 5544, 6295, 7798, 9301, 10804, 12330, 12922],  // zone 6
    [3627, 3787, 4083, 4379, 4994, 5746, 6497, 8000, 9503, 11006, 12509, 13101],  // zone 7
    [3806, 3966, 4262, 4558, 5173, 5925, 6676, 8179, 9682, 11185, 12688, 13303],  // zone 8
    [4008, 4145, 4464, 4760, 5352, 6104, 6855, 8358, 9884, 11387, 12890, 13482],  // zone 9
  ],
};

/** Business days in transit, by service, then zone (1 to 9). */
const TRANSIT_DAYS: Readonly<Record<ServiceId, readonly number[]>> = {
  'parcelpost-ground': [2, 2, 3, 3, 4, 5, 5, 6, 8],
  'parcelpost-priority': [1, 1, 2, 2, 2, 3, 3, 3, 5],
  'swiftship-economy': [3, 3, 4, 4, 5, 5, 6, 7, 9],
  'swiftship-express': [1, 1, 1, 2, 2, 2, 2, 2, 4],
  'northline-standard': [2, 2, 3, 4, 4, 5, 6, 6, 7],
  'northline-overnight': [1, 1, 1, 1, 1, 1, 1, 1, 2],
};

/** The rate-table price for a service, zone and billable weight, or null past the last band. */
export function baseRateCents(service: ServiceId, zone: number, grams: number): Cents | null {
  const band = WEIGHT_BANDS.findIndex((upper) => grams <= upper);
  if (band === -1) {
    return null;
  }
  const row = RATES[service][zone - 1];
  if (row === undefined) {
    throw new Error(`no ${service} rates for zone ${zone}`);
  }
  const cents = row[band];
  if (cents === undefined) {
    throw new Error(`no ${service} rate for zone ${zone}, band ${band}`);
  }
  return cents;
}

/** Business days in transit for a service and zone. */
export function transitDays(service: ServiceId, zone: number): number {
  const days = TRANSIT_DAYS[service][zone - 1];
  if (days === undefined) {
    throw new Error(`no ${service} transit time for zone ${zone}`);
  }
  return days;
}

// ---------------------------------------------------------------------------------------------
// Surcharges
// ---------------------------------------------------------------------------------------------

/** Fuel surcharge, as a percent of the base rate, by carrier. Updated monthly by the carriers. */
const FUEL_PERCENT: Readonly<Record<Carrier, number>> = {
  parcelpost: 0,
  swiftship: 14.5,
  northline: 11.25,
};

/** Flat fee for ZIP prefixes the carriers count as remote, by carrier. */
const REMOTE_FEE_CENTS: Readonly<Record<Carrier, Cents>> = {
  parcelpost: 0,
  swiftship: 495,
  northline: 410,
};

/** ZIP prefixes the carriers count as remote: Alaska, Hawaii, the territories and rural areas. */
const REMOTE_PREFIXES: ReadonlySet<string> = new Set([
  '006', '007', '008', '009', '096', '097', '098', '099',
  '340', '569', '962', '963', '964', '965', '966', '967',
  '968', '969', '995', '996', '997', '998', '999', '833',
  '834', '836', '837', '838', '590', '591', '592', '593',
  '594', '595', '596', '597', '598', '599', '821', '829',
  '830', '831',
]);

/** Fee for delivering to a home, by carrier. */
const RESIDENTIAL_FEE_CENTS: Readonly<Record<Carrier, Cents>> = {
  parcelpost: 0,
  swiftship: 385,
  northline: 290,
};

/** A parcel over this length plus girth, in centimetres, is oversize. */
const OVERSIZE_LENGTH_PLUS_GIRTH_CM = 265;

/** Flat oversize fee, by carrier. */
const OVERSIZE_FEE_CENTS: Readonly<Record<Carrier, Cents>> = {
  parcelpost: 1500,
  swiftship: 2950,
  northline: 2400,
};

/** Customs handling for Canada, as a flat fee per parcel. */
const CANADA_FEE_CENTS: Cents = 650;

/** The peak season, when every carrier adds a percent to the base rate. Month is 1 to 12. */
const PEAK = { from: { month: 11, day: 15 }, to: { month: 12, day: 31 }, percent: 8 } as const;

/** Whether a ship date falls in the peak season. */
export function isPeakSeason(shipDate: Date): boolean {
  const month = shipDate.getUTCMonth() + 1;
  const day = shipDate.getUTCDate();
  const afterStart = month > PEAK.from.month || (month === PEAK.from.month && day >= PEAK.from.day);
  const beforeEnd = month < PEAK.to.month || (month === PEAK.to.month && day <= PEAK.to.day);
  return afterStart && beforeEnd;
}

/** Whether the carriers count a destination as remote. Canada never is. */
export function isRemote(destination: Destination): boolean {
  return destination.country === 'US' && REMOTE_PREFIXES.has(destination.postalCode.trim().slice(0, 3));
}

/** Every surcharge that applies, in the order the receipt lists them. Zero amounts are left out. */
export function surchargesFor(
  service: ServiceId,
  baseCents: Cents,
  parcel: Parcel,
  destination: Destination,
  shipDate: Date,
): Surcharge[] {
  assertCents(baseCents, 'base rate');
  const { carrier } = serviceInfo(service);
  const all: Surcharge[] = [
    { code: 'fuel', label: 'Fuel', amountCents: percentOf(baseCents, FUEL_PERCENT[carrier]) },
    {
      code: 'peak',
      label: 'Peak season',
      amountCents: isPeakSeason(shipDate) ? percentOf(baseCents, PEAK.percent) : 0,
    },
    { code: 'remote', label: 'Remote area', amountCents: isRemote(destination) ? REMOTE_FEE_CENTS[carrier] : 0 },
    {
      code: 'residential',
      label: 'Residential delivery',
      amountCents: destination.residential === true ? RESIDENTIAL_FEE_CENTS[carrier] : 0,
    },
    {
      code: 'oversize',
      label: 'Oversize',
      amountCents: lengthPlusGirthCm(parcel) > OVERSIZE_LENGTH_PLUS_GIRTH_CM ? OVERSIZE_FEE_CENTS[carrier] : 0,
    },
    { code: 'canada', label: 'Canada customs', amountCents: destination.country === 'CA' ? CANADA_FEE_CENTS : 0 },
  ];
  return all.filter((s) => s.amountCents > 0);
}

// ---------------------------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------------------------

/** Days the carriers don't pick up or deliver, besides weekends. */
const HOLIDAYS: ReadonlySet<string> = new Set([
  '2026-01-01', '2026-01-19', '2026-02-16', '2026-05-25', '2026-06-19', '2026-07-03',
  '2026-09-07', '2026-10-12', '2026-11-11', '2026-11-26', '2026-12-25', '2027-01-01',
  '2027-01-18', '2027-02-15', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06',
  '2027-10-11', '2027-11-11', '2027-11-25', '2027-12-24',
]);

/** Parcels handed over after this hour (UTC) leave the next business day. */
const CUTOFF_HOUR_UTC = 19;

/** The date part of a time, at midnight UTC. */
export function utcDay(time: Date): Date {
  return new Date(Date.UTC(time.getUTCFullYear(), time.getUTCMonth(), time.getUTCDate()));
}

function isoDay(day: Date): string {
  return day.toISOString().slice(0, 10);
}

/** Whether carriers work on a day: not a weekend, not a holiday. */
export function isBusinessDay(day: Date): boolean {
  const weekday = day.getUTCDay();
  return weekday !== 0 && weekday !== 6 && !HOLIDAYS.has(isoDay(day));
}

/** The day after `day`, at midnight UTC. */
function nextDay(day: Date): Date {
  return new Date(day.getTime() + 24 * 60 * 60 * 1000);
}

/** The day a parcel handed over at `shipTime` leaves the warehouse. */
export function pickupDay(shipTime: Date): Date {
  let day = utcDay(shipTime);
  if (shipTime.getUTCHours() >= CUTOFF_HOUR_UTC) {
    day = nextDay(day);
  }
  while (!isBusinessDay(day)) {
    day = nextDay(day);
  }
  return day;
}

/** Adds business days to a day. */
export function addBusinessDays(day: Date, days: number): Date {
  let result = utcDay(day);
  let left = days;
  while (left > 0) {
    result = nextDay(result);
    if (isBusinessDay(result)) {
      left -= 1;
    }
  }
  return result;
}

/** The estimated delivery date for a service and zone, at midnight UTC. */
export function estimatedDelivery(service: ServiceId, zone: number, shipTime: Date): Date {
  return addBusinessDays(pickupDay(shipTime), transitDays(service, zone));
}

// ---------------------------------------------------------------------------------------------
// Quotes
// ---------------------------------------------------------------------------------------------

/**
 * The price and delivery estimate for one service, or null when the service can't take the
 * parcel: it doesn't deliver there, the parcel is too heavy or too long for it, or it's past the
 * last weight band.
 */
export function quote(service: ServiceId, parcel: Parcel, destination: Destination, shipTime: Date): Quote | null {
  assertParcel(parcel);
  const info = serviceInfo(service);
  const zone = zoneFor(destination);
  if (zone === null || (destination.country === 'CA' && !info.canada)) {
    return null;
  }
  if (parcel.weightGrams > info.maxWeightGrams || longestSideCm(parcel) > info.maxSideCm) {
    return null;
  }
  const grams = billableGrams(parcel, info.carrier);
  const baseCents = baseRateCents(service, zone, grams);
  if (baseCents === null) {
    return null;
  }
  const surcharges = surchargesFor(service, baseCents, parcel, destination, shipTime);
  const priceCents = surcharges.reduce((sum, s) => sum + s.amountCents, baseCents);
  return {
    service,
    carrier: info.carrier,
    zone,
    billableGrams: grams,
    baseCents,
    surcharges,
    priceCents,
    transitDays: transitDays(service, zone),
    deliversOn: estimatedDelivery(service, zone, shipTime),
  };
}

/** Quotes from every service that delivers to the destination, in checkout order. */
export function quotesFor(parcel: Parcel, destination: Destination, shipTime: Date): Quote[] {
  const quotes: Quote[] = [];
  for (const service of servicesFor(destination)) {
    const q = quote(service, parcel, destination, shipTime);
    if (q !== null) {
      quotes.push(q);
    }
  }
  return quotes;
}

// ---------------------------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------------------------

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** A delivery date for the checkout, e.g. "Tue, Jun 9". */
export function formatDeliveryDate(day: Date): string {
  return `${WEEKDAYS[day.getUTCDay()]}, ${MONTHS[day.getUTCMonth()]} ${day.getUTCDate()}`;
}

/** One line for the checkout, e.g. "ParcelPost Ground: $8.42, arrives Tue, Jun 9". */
export function describeQuote(q: Quote): string {
  return `${serviceInfo(q.service).label}: ${formatCents(q.priceCents)}, arrives ${formatDeliveryDate(q.deliversOn)}`;
}

/** The receipt lines for a quote: the base rate, then each surcharge. */
export function receiptLines(q: Quote): string[] {
  const lines = [`${serviceInfo(q.service).label} (zone ${q.zone}, ${q.billableGrams} g): ${formatCents(q.baseCents)}`];
  for (const s of q.surcharges) {
    lines.push(`  ${s.label}: ${formatCents(s.amountCents)}`);
  }
  lines.push(`  Total: ${formatCents(q.priceCents)}`);
  return lines;
}

/** Tracking page addresses by carrier. `{n}` is replaced with the tracking number. */
const TRACKING_URLS: Readonly<Record<Carrier, string>> = {
  parcelpost: 'https://track.parcelpost.example/{n}',
  swiftship: 'https://swiftship.example/tracking?number={n}',
  northline: 'https://northline.example/t/{n}',
};

/** Tracking number formats by carrier. */
const TRACKING_FORMATS: Readonly<Record<Carrier, RegExp>> = {
  parcelpost: /^PP\d{12}US$/,
  swiftship: /^1S[0-9A-Z]{16}$/,
  northline: /^\d{10}$/,
};

/** Whether a tracking number has the carrier's format. */
export function isTrackingNumber(carrier: Carrier, trackingNumber: string): boolean {
  return TRACKING_FORMATS[carrier].test(trackingNumber.trim().toUpperCase());
}

/** The carrier's tracking page for a parcel. Throws for a malformed tracking number. */
export function trackingUrl(carrier: Carrier, trackingNumber: string): string {
  const number = trackingNumber.trim().toUpperCase();
  if (!isTrackingNumber(carrier, number)) {
    throw new Error(`${number} is not a ${carrier} tracking number`);
  }
  return TRACKING_URLS[carrier].replace('{n}', encodeURIComponent(number));
}
