// Offline fare model. Deterministic, transparent, and always labelled "Estimated".
// It encodes well-known market effects (distance taper, hub competition, ULCC presence,
// fortress-hub premiums, seasonality, advance purchase) so strategies compete fairly
// against a baseline computed by the same model (apples-to-apples).
import { AIRPORT } from '../data/airports';
import { CARRIER, CARRIERS, FLAG_CARRIER } from '../data/airlines';
import { continentOf, hash01, km } from './geo';
import type { Airport, Cabin } from './types';

const CABIN_X: Record<Cabin, number> = { economy: 1, premium: 1.75, business: 3.6, first: 5.8 };

export function isLongHaul(a: Airport, b: Airport) {
  return continentOf(a) !== continentOf(b) || km(a, b) > 4500;
}
export function isIntraEurope(a: Airport, b: Airport) {
  return continentOf(a) === 'EU' && continentOf(b) === 'EU';
}

function seasonFactor(dest: Airport, origin: Airport, month: number): number {
  const c = continentOf(dest);
  const south = dest.lat < -10;
  const m = south ? ((month + 6) % 12) : month; // 0 = Jan
  if (c === 'EU' || c === 'ME') return [0.78, 0.76, 0.84, 0.94, 1.04, 1.25, 1.36, 1.32, 1.06, 0.92, 0.8, 1.12][m];
  if (c === 'CARIB' || (dest.cc === 'MX') || dest.region === 'FL' || dest.region === 'HI')
    return [1.22, 1.24, 1.26, 1.05, 0.92, 0.9, 1.0, 0.92, 0.8, 0.82, 0.9, 1.25][m];
  if (c === 'AS' || c === 'OC' || c === 'AF' || c === 'SA') return [1.02, 0.95, 0.92, 0.98, 0.94, 1.02, 1.14, 1.12, 0.92, 0.95, 0.96, 1.18][m];
  // North America domestic, with mountain parks peaking hard in summer
  const park = dest.size === 1 && ['MT', 'WY', 'ID', 'UT', 'CO', 'ME', 'AK'].includes(dest.region ?? '');
  if (park) return [0.95, 0.95, 0.92, 0.9, 1.0, 1.3, 1.42, 1.38, 1.1, 0.92, 0.88, 1.05][m];
  void origin;
  return [0.86, 0.84, 0.98, 0.96, 1.0, 1.1, 1.16, 1.06, 0.88, 0.9, 0.95, 1.2][m];
}

function airportFactor(a: Airport, carrierCode?: string) {
  let f = a.size === 3 ? 0.92 : a.size === 2 ? 1.0 : 1.3;
  if (a.ulcc) f *= 0.92;
  if (a.fortress && carrierCode && a.fortress === carrierCode) f *= 1.16;
  return f;
}

export interface FareQuery {
  from: string; to: string; date: string; cabin: Cabin;
  carrier?: string; nonstop?: boolean; oneWay?: boolean;
}

/** Per-person fare in USD. Round trip unless oneWay. */
export function estimateFare(q: FareQuery): number {
  const a = AIRPORT[q.from], b = AIRPORT[q.to];
  const d = km(a, b);
  const carrier = q.carrier ? CARRIER[q.carrier] : undefined;
  // Calibrated 2026-12 against a live Google Flights check (BOS-DEN, JetBlue nonstop, $357 round trip)
  // and typical published averages: ~$300 round trip at ~1,500 km, ~$330-360 at ~2,500 km, ~$380+ transcontinental, ~$900 US-Asia.
  let rt = 90 + 58 * Math.sqrt(d / 100);
  if (isLongHaul(a, b)) rt *= d > 8000 ? 1.85 : 1.55;
  else if (isIntraEurope(a, b)) rt *= 0.8;
  rt *= (airportFactor(a, q.carrier) + airportFactor(b, q.carrier)) / 2;
  const dt = new Date(q.date + 'T12:00:00');
  rt *= seasonFactor(b, a, dt.getMonth());
  // Advance purchase curve
  const days = (dt.getTime() - Date.now()) / 86400000;
  rt *= days < 10 ? 1.45 : days < 21 ? 1.2 : days < 45 ? 1.06 : days > 270 ? 1.08 : 1;
  // Weekday effect: Tue/Wed departures cheaper, Fri/Sun pricier
  rt *= [1.06, 0.99, 0.94, 0.95, 1.0, 1.07, 1.02][dt.getDay()];
  if (q.nonstop) rt *= 1.1;
  if (carrier?.kind === 'ulcc') rt *= isIntraEurope(a, b) ? 0.52 : 0.64;
  else if (carrier?.kind === 'lcc') rt *= 0.86;
  // Market noise: stable per route per ISO week
  const wk = Math.floor(dt.getTime() / (7 * 86400000));
  rt *= 0.88 + 0.24 * hash01(`${q.from}${q.to}${wk}${q.carrier ?? ''}`);
  rt *= CABIN_X[q.cabin];
  let fare = rt;
  if (q.oneWay) fare = rt * oneWayRatio(a, b, carrier?.kind);
  return Math.max(29, Math.round(fare));
}

/** One-way as a fraction of round trip. Legacy long-haul one-ways are often priced near (or above) round trip. */
export function oneWayRatio(a: Airport, b: Airport, kind?: string): number {
  if (kind === 'ulcc' || kind === 'lcc') return 0.5;
  if (!isLongHaul(a, b)) return 0.56;
  const h = hash01(`ow${a.code}${b.code}`);
  return h < 0.4 ? 1.08 + h * 0.4 : 0.72 + h * 0.2; // ~40% of long-haul markets: one-way > round trip
}

/** Does a nonstop plausibly exist? Heuristic network model (marked estimated in the UI). */
export function hasNonstop(from: string, to: string): boolean {
  const a = AIRPORT[from], b = AIRPORT[to];
  const d = km(a, b);
  if (d < 160) return false;
  const s = a.size + b.size;
  const sameCont = continentOf(a) === continentOf(b);
  if (s >= 6) return d < 14500;
  if (s === 5) return sameCont ? d < 5200 : (d < 7600 && (Math.max(a.size, b.size) === 3 && Math.min(a.size, b.size) === 2) && hash01(`ns5${[from, to].sort().join('')}`) < 0.45);
  if (s === 4) {
    if (a.size === 2 && b.size === 2) return sameCont && d < 2400;
    return sameCont ? d < 3200 : (d < 6000 && hash01(`ns${from}${to}`) < 0.35);
  }
  if (s === 3) return sameCont && d < 1200 && hash01(`ns${[from, to].sort().join('')}`) < 0.3;
  return false;
}

const US_LEGACY = ['AA', 'UA', 'DL', 'AS', 'B6', 'WN'];
/** Pick a plausible marketing carrier for a leg. style 'ulcc' prefers budget carriers. */
export function pickCarrier(from: string, to: string, style: 'legacy' | 'ulcc' = 'legacy', salt = ''): string {
  const a = AIRPORT[from], b = AIRPORT[to];
  const h = hash01(`${from}${to}${style}${salt}`);
  if (style === 'ulcc') {
    const opts = CARRIERS.filter((c) => c.kind === 'ulcc' && (c.hubs.includes(from) || c.hubs.includes(to)));
    const region = continentOf(a) === 'EU' && continentOf(b) === 'EU' ? ['FR', 'U2', 'W6', 'VY']
      : a.cc === 'US' && b.cc === 'US' ? ['NK', 'F9'] : continentOf(a) === 'AS' ? ['AK', 'TR'] : a.cc === 'MX' || b.cc === 'MX' ? ['VB', 'Y4'] : [];
    const pool = opts.length ? opts.map((c) => c.code) : region;
    if (pool.length) return pool[Math.floor(h * pool.length)];
    if (isLongHaul(a, b) && (continentOf(a) === 'EU' || continentOf(b) === 'EU')) return 'N0';
  }
  const domestic = a.cc === b.cc;
  if (domestic && a.fortress) return a.fortress;
  if (domestic && b.fortress) return b.fortress;
  const hubCarrier = CARRIERS.filter((c) => c.kind !== 'ulcc' && (c.hubs.includes(from) || c.hubs.includes(to)));
  if (a.cc === 'US' && b.cc === 'US') {
    const pool = hubCarrier.filter((c) => US_LEGACY.includes(c.code)).map((c) => c.code);
    const p = pool.length ? pool : ['AA', 'UA', 'DL', 'WN'];
    return p[Math.floor(h * p.length)];
  }
  if (!domestic && (a.cc === 'US' || b.cc === 'US')) {
    // International to/from the US: the foreign flag carrier or a US legacy carrier with a hub at either end.
    const foreign = a.cc === 'US' ? b : a;
    const pool = [FLAG_CARRIER[foreign.cc], ...hubCarrier.filter((c) => c.kind === 'legacy').map((c) => c.code)].filter(Boolean) as string[];
    return pool[Math.floor(h * pool.length)];
  }
  if (hubCarrier.length) return hubCarrier[Math.floor(h * hubCarrier.length)].code;
  const foreign = a.cc === 'US' ? b : a;
  return FLAG_CARRIER[foreign.cc] ?? 'UA';
}

export function flightMinutes(from: string, to: string): number {
  const d = km(AIRPORT[from], AIRPORT[to]);
  return Math.round(28 + (d / 790) * 60 + (d > 4000 ? 20 : 0));
}

export const CONNECT_HUBS = [
  'ATL', 'ORD', 'DFW', 'DEN', 'IAH', 'CLT', 'EWR', 'JFK', 'SFO', 'LAX', 'SEA', 'MSP', 'DTW', 'PHL', 'IAD', 'SLC', 'PHX', 'MIA', 'BOS',
  'YYZ', 'YVR', 'MEX', 'PTY', 'BOG', 'LIM', 'GRU', 'LHR', 'CDG', 'AMS', 'FRA', 'MUC', 'MAD', 'LIS', 'ZRH', 'IST', 'DUB', 'KEF',
  'HEL', 'CPH', 'VIE', 'FCO', 'DXB', 'DOH', 'AUH', 'SIN', 'HKG', 'NRT', 'HND', 'ICN', 'BKK', 'TPE', 'KUL', 'SYD', 'AKL', 'JNB',
];
