// Candidate generation. Produces every plausible itinerary for one (origin, gateway, dates, cabin)
// context, independent of tier / luggage / party / exclusions. Those are applied in rank.ts, so
// moving any control is instant and never discards candidates or re-queries anything.
import { AIRPORT, airportLabel, placeOf, tzOf } from '../data/airports';
import { CARRIER, CARRIERS } from '../data/airlines';
import { addDays, parseYmd } from './dates';
import { groundBetween, hash01, km, kmCodes, nearbyAirports, type GroundOption } from './geo';
import { airportQuery, googleFlights, groundLink, kayak, kayakMulti } from './links';
import { CONNECT_HUBS, estimateFare, flightMinutes, hasNonstop, isLongHaul, oneWayRatio, pickCarrier } from './pricing';
import type { Cabin, Destination, Itinerary, Leg, StrategyId, Ticket, Tier, TripType } from './types';

export interface SearchCtx {
  origin: string; dest: Destination; gateway: string; depart: string; ret?: string;
  tripType: TripType; cabin: Cabin; pax: number;
}

interface Pt { lat: number; lon: number; cc: string; region?: string; label: string }
const ptOf = (code: string): Pt => { const a = AIRPORT[code]; return { lat: a.lat, lon: a.lon, cc: a.cc, region: a.region, label: airportQuery(code) }; };

type Seg =
  | { t: 'f'; from: string; to: string; carrier: string; ticket: number; layover?: number; selfTransfer?: boolean }
  | { t: 'g'; from: Pt; to: Pt; opt: GroundOption; ticket?: number; note?: string; fromCode?: string; toCode?: string }
  | { t: 's'; at: string; nights: number };

function utc(date: string, hourLocal: number, code: string): number {
  const d = parseYmd(date);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0) + (hourLocal - tzOf(AIRPORT[code])) * 3600e3;
}
const ymdUtcLocal = (ms: number, code: string) => {
  const d = new Date(ms + tzOf(AIRPORT[code]) * 3600e3);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

/** Lay segments on a clock: first flight departs at a plausible slot; ground legs precede it. */
function schedule(segs: Seg[], date: string, salt: string): Leg[] {
  const firstFlight = segs.findIndex((s) => s.t === 'f');
  const slots = [6.25, 7.5, 8.75, 10.25, 12.0, 13.5, 15.25, 17.0, 18.75];
  let clock: number;
  if (firstFlight >= 0) {
    const f = segs[firstFlight] as Extract<Seg, { t: 'f' }>;
    const long = isLongHaul(AIRPORT[f.from], AIRPORT[f.to]);
    const hour = long && AIRPORT[f.from].cc === 'US' ? 17 + Math.floor(hash01(salt + 'h') * 4) + 0.25 : slots[Math.floor(hash01(salt) * slots.length)];
    clock = utc(date, hour, f.from);
    // walk back over preceding ground legs (arrive 2h before an international, 90m domestic)
    let back = long ? 150 : 100;
    for (let i = firstFlight - 1; i >= 0; i--) { const s = segs[i]; if (s.t === 'g') back += s.opt.minutes + 10; }
    clock -= back * 60e3;
  } else clock = utc(date, 9, (segs[0] as any).fromCode ?? 'BOS');

  const legs: Leg[] = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (s.t === 'f') {
      const dur = flightMinutes(s.from, s.to);
      const fn = `${s.carrier} ${100 + Math.floor(hash01(s.from + s.to + s.carrier) * 2800)}`;
      legs.push({ kind: 'flight', from: s.from, to: s.to, departUtc: clock, durationMin: dur, carrier: s.carrier, flightNo: fn, ticket: s.ticket, date: ymdUtcLocal(clock, s.from) });
      clock += dur * 60e3;
      const next = segs[i + 1];
      if (next?.t === 'f') clock += (s.layover ?? 90) * 60e3;
      else if (next?.t === 'g') clock += (isLongHaul(AIRPORT[s.from], AIRPORT[s.to]) ? 60 : 30) * 60e3;
    } else if (s.t === 'g') {
      legs.push({ kind: 'ground', from: s.fromCode ?? s.from.label, to: s.toCode ?? s.to.label, fromLabel: s.from.label, toLabel: s.to.label, departUtc: clock, durationMin: s.opt.minutes, mode: s.opt.mode, ticket: s.ticket, note: s.note, date: ymdUtcLocal(clock, s.fromCode ?? Object.keys(AIRPORT)[0]) });
      clock += s.opt.minutes * 60e3;
      const next = segs[i + 1];
      if (next?.t === 'f') clock += (isLongHaul(AIRPORT[next.from], AIRPORT[next.to]) ? 150 : 90) * 60e3;
    } else {
      const arriveDay = ymdUtcLocal(clock, s.at);
      legs.push({ kind: 'stay', from: s.at, to: s.at, departUtc: clock, durationMin: s.nights * 1440, date: arriveDay, note: `${s.nights} nights in ${AIRPORT[s.at].city}` });
      clock = utc(addDays(arriveDay, s.nights), 10.5, s.at);
    }
  }
  return legs;
}

/** Best one-stop protected hub between a and b. */
function bestHubs(a: string, b: string, exclude: string[] = []): string[] {
  const d = kmCodes(a, b);
  const dom = AIRPORT[a].cc === AIRPORT[b].cc;
  return CONNECT_HUBS.filter((h) => h !== a && h !== b && !exclude.includes(h) && (!dom || AIRPORT[h].cc === AIRPORT[a].cc) && hasNonstop(a, h) && hasNonstop(h, b))
    .map((h) => ({ h, r: (kmCodes(a, h) + kmCodes(h, b)) / Math.max(d, 1) }))
    .filter((x) => x.r < 1.6).sort((x, y) => x.r - y.r).map((x) => x.h);
}

function protectedPath(a: string, b: string, salt: string, variant: 'nonstop' | 'connect' | 'longlay'): { segs: Seg[]; carrier: string } | null {
  if (variant === 'nonstop') {
    if (!hasNonstop(a, b)) return null;
    const c = pickCarrier(a, b);
    return { segs: [{ t: 'f', from: a, to: b, carrier: c, ticket: 0 }], carrier: c };
  }
  const hubs = bestHubs(a, b);
  const h = variant === 'connect' ? hubs[0] : hubs[1] ?? hubs[0];
  if (h) {
    const owner = CARRIERS.find((c) => c.kind !== 'ulcc' && c.hubs.includes(h));
    const c = owner?.code ?? pickCarrier(a, h);
    const lay = variant === 'connect' ? 70 + Math.round(hash01(salt + h) * 80) : 390 + Math.round(hash01(salt + h + 'l') * 260);
    return { segs: [{ t: 'f', from: a, to: h, carrier: c, ticket: 0, layover: lay }, { t: 'f', from: h, to: b, carrier: c, ticket: 0 }], carrier: c };
  }
  if (variant === 'longlay') return null;
  // Two-stop fallback for thin regional pairs
  const domOk = (x: string) => AIRPORT[a].cc !== AIRPORT[b].cc || AIRPORT[x].cc === AIRPORT[a].cc;
  const h1 = CONNECT_HUBS.filter((x) => x !== a && domOk(x) && hasNonstop(a, x)).sort((x, y) => kmCodes(a, x) - kmCodes(a, y))[0];
  const h2 = CONNECT_HUBS.filter((x) => x !== b && x !== h1 && domOk(x) && hasNonstop(x, b) && h1 && hasNonstop(h1, x)).sort((x, y) => kmCodes(x, b) - kmCodes(y, b))[0];
  if (!h1 || !h2) return null;
  const c = pickCarrier(h1, h2);
  return { segs: [
    { t: 'f', from: a, to: h1, carrier: c, ticket: 0, layover: 95 },
    { t: 'f', from: h1, to: h2, carrier: c, ticket: 0, layover: 110 },
    { t: 'f', from: h2, to: b, carrier: c, ticket: 0 },
  ], carrier: c };
}

const reverseSegs = (segs: Seg[]): Seg[] => [...segs].reverse().map((s, i, arr) => {
  if (s.t === 'f') {
    const prevLay = (arr[i + 1] && arr[i + 1].t === 'f') ? (segs[segs.length - 2 - i] as any)?.layover : undefined;
    return { ...s, from: s.to, to: s.from, layover: prevLay ?? s.layover };
  }
  if (s.t === 'g') return { ...s, from: s.to, to: s.from, fromCode: s.toCode, toCode: s.fromCode };
  return s;
});

function stats(out: Leg[]) {
  const flights = out.filter((l) => l.kind === 'flight');
  let maxLay = 0;
  for (let i = 0; i < out.length - 1; i++) {
    const a = out[i], b = out[i + 1];
    if (a.kind === 'flight' && b.kind === 'flight') maxLay = Math.max(maxLay, (b.departUtc - (a.departUtc + a.durationMin * 60e3)) / 60e3);
  }
  return { stops: Math.max(0, flights.length - 1), maxLay };
}

export function generate(ctx: SearchCtx): Itinerary[] {
  const { origin: O, gateway: G, depart, ret, cabin, dest, pax } = ctx;
  const oneWay = ctx.tripType === 'oneway';
  const R = oneWay ? undefined : ret;
  const out: Itinerary[] = [];
  const destPt: Pt = { lat: dest.lat, lon: dest.lon, cc: dest.cc ?? AIRPORT[G].cc, region: AIRPORT[G].region, label: dest.label.replace(/^.*? • /, '') };
  // Tour model: regions with a natural in/out pair start near pair[0] and end near pair[1].
  const pair = ctx.tripType === 'openjaw' && !dest.openJawPair && dest.gateways.length > 1 ? [dest.gateways[0], dest.gateways.find((g) => g !== dest.gateways[0])!] as [string, string] : dest.openJawPair;
  const tourStart: Pt = pair && dest.kind !== 'city' && dest.kind !== 'address' ? ptOf(pair[0]) : destPt;
  const tourEnd: Pt = pair && dest.kind !== 'city' && dest.kind !== 'address' ? ptOf(pair[1]) : destPt;
  if (pair) { tourStart.label = placeOf(AIRPORT[pair[0]]); tourEnd.label = placeOf(AIRPORT[pair[1]]); }

  const lastMileIn = (gw: string, ticket: number): Seg | null => {
    const a = ptOf(gw); const opt = groundBetween(a, tourStart);
    if (km(a, tourStart) < 8) return null;
    return { t: 'g', from: { ...a, label: airportQuery(gw) }, to: tourStart, opt, ticket, fromCode: gw, note: 'Arrival transfer' };
  };
  const lastMileOut = (gw: string, ticket: number): Seg | null => {
    const a = ptOf(gw); const opt = groundBetween(tourEnd, a);
    if (km(a, tourEnd) < 8) return null;
    const backtrack = pair && km(tourEnd, a) > 60;
    return { t: 'g', from: tourEnd, to: { ...a, label: airportQuery(gw) }, opt, ticket, toCode: gw, note: backtrack ? `Backtrack overland from ${tourEnd.label} to your departure airport` : 'Departure transfer' };
  };

  let idSeq = 0;
  const build = (p: {
    strategy: StrategyId; strategies?: StrategyId[]; title: string; summary: string; outSegs: Seg[]; backSegs: Seg[];
    tickets: Omit<Ticket, 'id'>[]; arrival: string; departGw: string; originUsed: string; minTier: Tier; risks: string[];
    selfTransfer?: boolean; stopoverDays?: number;
  }) => {
    const tickets: Ticket[] = p.tickets.map((t, i) => ({ ...t, id: i }));
    const outLegs = schedule(p.outSegs, depart, `${p.title}o`);
    const backLegs = R ? schedule(p.backSegs, R, `${p.title}b`) : [];
    const so = stats(outLegs), sb = stats(backLegs);
    const it: Itinerary = {
      id: `${p.strategy}-${idSeq++}-${p.arrival}`, strategy: p.strategy, strategies: p.strategies ?? [p.strategy], title: p.title, summary: p.summary,
      out: outLegs, back: backLegs, tickets, arrivalGateway: p.arrival, departGateway: p.departGw, originUsed: p.originUsed,
      stopsOut: so.stops, nonstop: so.stops === 0 && (!R || sb.stops === 0) && !p.stopoverDays,
      maxLayoverMin: Math.round(Math.max(so.maxLay, sb.maxLay)), selfTransfer: !!p.selfTransfer,
      stopoverDays: p.stopoverDays ?? 0, minTier: p.minTier, risks: p.risks, departDate: depart, returnDate: R,
    };
    out.push(it);
    return it;
  };

  const groundTicket = (seg: Seg | null, kind: 'in' | 'out'): Omit<Ticket, 'id'> | null => {
    if (!seg || seg.t !== 'g') return null;
    return {
      kind: 'ground', label: `${seg.opt.label}: ${seg.from.label.replace(/ Airport [A-Z]{3}$/, '')} → ${seg.to.label.replace(/ Airport [A-Z]{3}$/, '')}`,
      fromCode: seg.fromCode ?? '', toCode: seg.toCode ?? '', oneWay: true, departDate: kind === 'in' ? depart : (R ?? depart),
      farePP: seg.opt.perPerson, perVehicle: seg.opt.perVehicle || undefined, source: 'estimated',
      url: groundLink(seg.from.label, seg.to.label, seg.opt.mode), urlLabel: seg.opt.mode === 'drive' ? 'Driving route' : 'Transit options', directions: 1,
    };
  };

  /** Wrap flight segments with arrival/departure last-mile ground segments and tickets. */
  const withLastMile = (flightOut: Seg[], flightBack: Seg[], arr: string, dep: string, tickets: Omit<Ticket, 'id'>[]) => {
    const tIn = tickets.length, inSeg = lastMileIn(arr, tIn);
    const tIn2 = groundTicket(inSeg, 'in');
    const all = [...tickets];
    if (tIn2) all.push(tIn2);
    let outSeg: Seg | null = null;
    if (R) { outSeg = lastMileOut(dep, all.length); const t = groundTicket(outSeg, 'out'); if (t) all.push(t); }
    if (inSeg && inSeg.t === 'g' && tIn2 == null) inSeg.ticket = undefined;
    return {
      outSegs: [...flightOut, ...(inSeg ? [inSeg] : [])],
      backSegs: R ? [...(outSeg ? [outSeg] : []), ...flightBack] : [],
      tickets: all,
    };
  };

  const flightTicket = (from: string, to: string, carrier: string, fare: number, label: string, ow: boolean, url?: string, urlLabel?: string): Omit<Ticket, 'id'> => ({
    kind: 'flight', label, carrier, fromCode: from, toCode: to, oneWay: ow, departDate: depart, returnDate: ow ? undefined : R,
    farePP: fare, source: 'estimated', url: url ?? googleFlights(from, to, depart, ow ? undefined : R, cabin, pax),
    urlLabel: urlLabel ?? 'Google Flights', directions: ow || !R ? 1 : 2,
  });

  // ---------- 1. Standard baseline (and protected connections) ----------
  const baselineFor = (from: string, gw: string, strategy: StrategyId, extraPre: Seg[] = [], preTickets: Omit<Ticket, 'id'>[] = [], titlePrefix = '', minTierOverride?: Tier, risks: string[] = []) => {
    const ns = hasNonstop(from, gw);
    for (const variant of ['nonstop', 'connect', 'longlay'] as const) {
      const p = protectedPath(from, gw, `${from}${gw}${variant}`, variant);
      if (!p) continue;
      const nonstop = variant === 'nonstop';
      let fare = estimateFare({ from, to: gw, date: depart, cabin, carrier: p.carrier, nonstop, oneWay: !R });
      if (variant === 'connect') fare = Math.round(fare * 0.96);
      if (variant === 'longlay') fare = Math.round(fare * 0.83);
      const shift = preTickets.length;
      const segsOut = p.segs.map((s) => (s.t === 'f' ? { ...s, ticket: shift } : s));
      const back = reverseSegs(segsOut);
      const ft = flightTicket(from, gw, p.carrier, fare, `${CARRIER[p.carrier]?.name ?? p.carrier} ${R ? 'round trip' : 'one way'}${nonstop ? ', nonstop' : `, ${p.segs.length - 1} stop`}`, !R);
      const wrapped = withLastMile([...extraPre, ...segsOut], [...back, ...reverseSegs(extraPre)], gw, gw, [...preTickets, ft]);
      // Return-side repositioning ground leg needs its own ticket direction
      const tier: Tier = minTierOverride ?? (nonstop ? 1 : ns ? 2 : (variant === 'connect' ? 1 : 2));
      const via = p.segs.length > 1 ? p.segs.slice(0, -1).map((s) => (s as any).to as string) : [];
      build({
        strategy, title: `${titlePrefix}${nonstop ? 'Nonstop' : `${via.length}-stop via ${via.map((v) => AIRPORT[v].city).join(' & ')}`} on ${CARRIER[p.carrier]?.name ?? p.carrier}`,
        summary: nonstop ? 'One protected ticket, no connections.' : variant === 'longlay' ? 'Cheaper connecting fare with a long airport layover.' : 'One protected ticket; the airline rebooks you if a connection is missed.',
        outSegs: wrapped.outSegs, backSegs: wrapped.backSegs, tickets: wrapped.tickets, arrival: gw, departGw: gw, originUsed: from, minTier: tier,
        risks: [...risks, ...(variant === 'longlay' ? ['Long layover: this fare is cheaper because the connection is long.'] : [])],
      });
    }
  };
  baselineFor(O, G, 'baseline');

  // ---------- 2. Ground repositioning ----------
  const oA = AIRPORT[O];
  const altOrigins = nearbyAirports(oA, 340).filter((x) => x.a.code !== O && x.d > 35 && (x.a.size > oA.size || (x.a.ulcc && !oA.ulcc)) && x.a.cc === oA.cc).slice(0, 3);
  for (const { a } of altOrigins) {
    const opt = groundBetween(ptOf(O), ptOf(a.code));
    const nights = R ? Math.max(1, Math.round((parseYmd(R).getTime() - parseYmd(depart).getTime()) / 86400000)) : 0;
    const park = opt.mode === 'drive' ? 18 * nights : 0;
    const gseg: Seg = { t: 'g', from: { ...ptOf(O), label: placeOf(oA) }, to: { ...ptOf(a.code), label: airportQuery(a.code) }, opt, ticket: 0, fromCode: O, toCode: a.code, note: `Reposition to ${a.city}` };
    const gt: Omit<Ticket, 'id'> = {
      kind: 'ground', label: `${opt.label}: ${placeOf(oA)} ⇄ ${airportLabel(a.code)}${park ? ` (incl. $${park} parking)` : ''}`, fromCode: O, toCode: a.code, oneWay: false,
      departDate: depart, returnDate: R, farePP: opt.perPerson * (R ? 2 : 1), perVehicle: opt.perVehicle ? opt.perVehicle * (R ? 2 : 1) + park : undefined,
      source: 'estimated', url: groundLink(placeOf(oA), airportQuery(a.code), opt.mode), urlLabel: opt.mode === 'drive' ? 'Driving route' : 'Transit options', directions: 1,
    };
    baselineFor(a.code, G, 'ground', [gseg], [gt], `${opt.mode === 'train' ? 'Train' : opt.mode === 'bus' ? 'Bus' : 'Drive'} to ${a.city}, then `, 2, opt.mode === 'drive' ? [] : ['Allow slack: a late train or bus is not covered by the airline.']);
  }
  // Destination-side: fly into a cheaper major hub and go overland.
  for (const g2 of dest.gateways.filter((g) => g !== G && AIRPORT[g] && AIRPORT[g].size >= 2).slice(0, 2)) {
    const g2a = AIRPORT[g2];
    const nm = g2a.city === AIRPORT[G].city ? g2a.name : g2a.city;
    baselineFor(O, g2, 'ground', [], [], `Fly into ${nm}, then overland: `, 2);
  }

  // ---------- 3. Virtual interlining (self-transfer on separate tickets) ----------
  const dOG = kmCodes(O, G);
  const domTrip = AIRPORT[O].cc === AIRPORT[G].cc;
  const interHubs = CONNECT_HUBS.concat(['LGW', 'STN', 'BGY', 'CIA', 'ORY', 'BCN', 'FLL', 'LAS', 'MCO', 'OAK', 'SAW', 'KUL', 'BKK'])
    .filter((h, i, arr) => arr.indexOf(h) === i && h !== O && h !== G && (!domTrip || AIRPORT[h].cc === AIRPORT[O].cc) && hasNonstop(O, h) && hasNonstop(h, G))
    .map((h) => ({ h, r: (kmCodes(O, h) + kmCodes(h, G)) / Math.max(dOG, 1) }))
    .filter((x) => x.r < 1.45).sort((x, y) => (x.r - (AIRPORT[x.h].ulcc ? 0.15 : 0)) - (y.r - (AIRPORT[y.h].ulcc ? 0.15 : 0))).slice(0, 2);
  for (const { h } of interHubs) {
    const c1 = pickCarrier(O, h, 'ulcc', 'i1'), c2 = pickCarrier(h, G, 'ulcc', 'i2');
    if (c1 === c2) continue;
    const intlArrival = AIRPORT[O].cc !== AIRPORT[h].cc;
    const mct = 150 + (intlArrival ? 75 : 0) + 30; // bag re-check + security + (customs) + safety slack
    const lay = mct + Math.round(hash01(O + h + G) * 60);
    const f1 = estimateFare({ from: O, to: h, date: depart, cabin, carrier: c1, oneWay: true, nonstop: true });
    const f2 = estimateFare({ from: h, to: G, date: depart, cabin, carrier: c2, oneWay: true, nonstop: true });
    const tickets: Omit<Ticket, 'id'>[] = [
      { ...flightTicket(O, h, c1, f1, `${CARRIER[c1]?.name ?? c1} one way ${O}→${h}`, true, kayak(O, h, depart, undefined, cabin, pax), 'Kayak'), departDate: depart },
      { ...flightTicket(h, G, c2, f2, `${CARRIER[c2]?.name ?? c2} one way ${h}→${G}`, true, kayak(h, G, depart, undefined, cabin, pax), 'Kayak'), departDate: depart },
    ];
    const outSegs: Seg[] = [{ t: 'f', from: O, to: h, carrier: c1, ticket: 0, layover: lay, selfTransfer: true }, { t: 'f', from: h, to: G, carrier: c2, ticket: 1 }];
    let backSegs: Seg[] = [];
    if (R) {
      const b1 = estimateFare({ from: G, to: h, date: R, cabin, carrier: c2, oneWay: true, nonstop: true });
      const b2 = estimateFare({ from: h, to: O, date: R, cabin, carrier: c1, oneWay: true, nonstop: true });
      const intlBack = AIRPORT[G].cc !== AIRPORT[h].cc;
      const layB = 150 + (intlBack ? 75 : 0) + 30 + Math.round(hash01(G + h + O) * 60);
      tickets.push({ ...flightTicket(G, h, c2, b1, `${CARRIER[c2]?.name ?? c2} one way ${G}→${h}`, true, kayak(G, h, R, undefined, cabin, pax), 'Kayak'), departDate: R });
      tickets.push({ ...flightTicket(h, O, c1, b2, `${CARRIER[c1]?.name ?? c1} one way ${h}→${O}`, true, kayak(h, O, R, undefined, cabin, pax), 'Kayak'), departDate: R });
      backSegs = [{ t: 'f', from: G, to: h, carrier: c2, ticket: 2, layover: layB, selfTransfer: true }, { t: 'f', from: h, to: O, carrier: c1, ticket: 3 }];
    }
    const w = withLastMile(outSegs, backSegs, G, G, tickets);
    build({
      strategy: 'interline', title: `Self-transfer in ${AIRPORT[h].city}: ${CARRIER[c1]?.name ?? c1} + ${CARRIER[c2]?.name ?? c2}`,
      summary: `Two separate tickets with a ${Math.round(lay / 60 * 10) / 10}h buffer in ${AIRPORT[h].city} for bag re-check${intlArrival ? ', customs' : ''} and security.`,
      outSegs: w.outSegs, backSegs: w.backSegs, tickets: w.tickets, arrival: G, departGw: G, originUsed: O, minTier: 3, selfTransfer: true,
      risks: [
        'Unprotected separate tickets: if the first flight is late and you miss the second, the second airline owes you nothing. Keep the buffer shown, or add missed-connection insurance.',
        ...(intlArrival ? [`You clear immigration and customs in ${AIRPORT[h].city} and re-check bags.`] : []),
      ],
    });
  }

  // ---------- 4. Official free stopovers ----------
  if (dOG > 2500) {
    for (const c of CARRIERS.filter((x) => x.stopover)) {
      const S = c.stopover!.hub;
      if (S === O || S === G || !hasNonstop(O, S) || !hasNonstop(S, G)) continue;
      const r = (kmCodes(O, S) + kmCodes(S, G)) / dOG;
      if (r > 1.3) continue;
      const nights = Math.min(c.stopover!.maxNights, 3, 2 + Math.floor(hash01(S + G) * 2));
      const fare = Math.round(estimateFare({ from: O, to: G, date: depart, cabin, carrier: c.code, oneWay: !R }) * 0.95);
      const outSegs: Seg[] = [{ t: 'f', from: O, to: S, carrier: c.code, ticket: 0 }, { t: 's', at: S, nights }, { t: 'f', from: S, to: G, carrier: c.code, ticket: 0 }];
      const backSegs: Seg[] = R ? [{ t: 'f', from: G, to: S, carrier: c.code, ticket: 0, layover: 100 }, { t: 'f', from: S, to: O, carrier: c.code, ticket: 0 }] : [];
      const legsForLink = [{ from: O, to: S, date: depart }, { from: S, to: G, date: addDays(depart, nights) }, ...(R ? [{ from: G, to: O, date: R }] : [])];
      const t = flightTicket(O, G, c.code, fare, `${c.name} multi-city with ${nights}-night ${AIRPORT[S].city} stopover`, !R, kayakMulti(legsForLink, cabin, pax), 'Kayak multi-city');
      const w = withLastMile(outSegs, backSegs, G, G, [t]);
      build({
        strategy: 'stopover', title: `${nights} free nights in ${AIRPORT[S].city} with ${c.name}`,
        summary: `${c.stopover!.program}: break the trip in ${AIRPORT[S].city} for ${nights} nights at little or no extra airfare. Hotel not included.`,
        outSegs: w.outSegs, backSegs: w.backSegs, tickets: w.tickets, arrival: G, departGw: G, originUsed: O, minTier: 2, stopoverDays: nights,
        risks: [`You reach ${dest.label} ${nights} days later than a direct trip. Use "+${nights} days" to keep your full stay. Program terms: ${c.stopover!.url}`],
      });
    }
  }

  // ---------- 5. Open-jaw ----------
  if (R && pair && pair[0] !== pair[1] && AIRPORT[pair[0]] && AIRPORT[pair[1]] && !pair.includes(O)) {
    const [g1, g2] = pair;
    const p1 = protectedPath(O, g1, 'oj1', 'nonstop') ?? protectedPath(O, g1, 'oj1', 'connect');
    const p2 = protectedPath(g2, O, 'oj2', 'nonstop') ?? protectedPath(g2, O, 'oj2', 'connect');
    if (p1 && p2) {
      const fare = Math.round((estimateFare({ from: O, to: g1, date: depart, cabin, carrier: p1.carrier }) + estimateFare({ from: O, to: g2, date: R, cabin, carrier: p2.carrier })) / 2 * 1.04);
      const t = flightTicket(O, g1, p1.carrier, fare, `Multi-city: into ${AIRPORT[g1].city}, home from ${AIRPORT[g2].city}`, false,
        kayakMulti([{ from: O, to: g1, date: depart }, { from: g2, to: O, date: R }], cabin, pax), 'Kayak multi-city');
      const w = withLastMile(p1.segs, p2.segs, g1, g2, [t]);
      build({
        strategy: 'openjaw', title: `Open-jaw: into ${AIRPORT[g1].city}, out of ${AIRPORT[g2].city}`,
        summary: `Travel overland through ${dest.label} and fly home from the far end. No backtracking.`,
        outSegs: w.outSegs, backSegs: w.backSegs, tickets: w.tickets, arrival: g1, departGw: g2, originUsed: O, minTier: 2, risks: [],
      });
    }
  }

  // ---------- 6. Disposable return ----------
  if (oneWay && isLongHaul(AIRPORT[O], AIRPORT[G]) && oneWayRatio(AIRPORT[O], AIRPORT[G]) > 1) {
    const p = protectedPath(O, G, 'disp', 'nonstop') ?? protectedPath(O, G, 'disp', 'connect');
    if (p) {
      const fakeRet = addDays(depart, 7);
      const fare = estimateFare({ from: O, to: G, date: depart, cabin, carrier: p.carrier, nonstop: p.segs.length === 1 });
      const t: Omit<Ticket, 'id'> = { ...flightTicket(O, G, p.carrier, fare, `${CARRIER[p.carrier]?.name ?? p.carrier} round trip (return leg unused)`, false, googleFlights(O, G, depart, fakeRet, cabin, pax)), returnDate: fakeRet, directions: 1, throwaway: true };
      const w = withLastMile(p.segs, [], G, G, [t]);
      build({
        strategy: 'disposable', title: `Disposable return on ${CARRIER[p.carrier]?.name ?? p.carrier}`,
        summary: `This market prices the round trip below the one-way fare. Book the round trip and simply don't fly the ${fakeRet} return.`,
        outSegs: w.outSegs, backSegs: [], tickets: w.tickets, arrival: G, departGw: G, originUsed: O, minTier: 4,
        risks: ['Airline terms of service: skipping a return is a "throwaway ticketing" breach. Penalties are rare for one-off trips but possible (mileage clawback). Do not credit miles to the ticket.', 'Checked bags are fine because the outbound is a complete flight.'],
      });
    }
  }

  return out;
}
