// Applies the always-visible controls to a cached candidate set. Pure + fast, so every control
// change re-ranks instantly without discarding candidates or touching the network.
import { AIRPORT } from '../data/airports';
import { bagFee, CARRIER } from '../data/airlines';
import { isIntraEurope, isLongHaul } from './pricing';
import { STRATEGY_MIN_TIER, type Itinerary, type Leg, type Luggage, type ScoredItinerary, type StrategyId, type Tier } from './types';

export interface Controls {
  tier: Tier; luggage: Luggage; pax: number; exclude: string[]; strategiesOff: StrategyId[];
}

export const LAYOVER_CAP: Record<Tier, number> = { 1: 180, 2: 300, 3: 480, 4: 720 };
/** Value of an hour of extra door-to-door time, per traveller, by tolerance tier. */
export const VALUE_OF_HOUR: Record<Tier, number> = { 1: 80, 2: 40, 3: 20, 4: 7 };
/** Per-traveller friction cost for risky or fiddly strategies, by tier. */
const FRICTION: Record<Tier, { self: number; disposable: number; ground: number }> = {
  1: { self: 0, disposable: 0, ground: 60 },
  2: { self: 0, disposable: 0, ground: 25 },
  3: { self: 25, disposable: 0, ground: 12 },
  4: { self: 10, disposable: 15, ground: 5 },
};

export interface RankOutput {
  results: ScoredItinerary[];
  benchmark: ScoredItinerary | null;
  hidden: { reason: string; count: number }[];
  baselineWins: boolean;
  noNonstop: boolean;
  candidateCount: number;
}

function regionalLeg(from: string, to: string) {
  const a = AIRPORT[from], b = AIRPORT[to];
  return !!a && !!b && (a.size === 1 || b.size === 1) && !isLongHaul(a, b);
}

function cost(it: Itinerary, c: Controls) {
  let airfare = 0, bags = 0, ground = 0;
  const bagDetail: string[] = [];
  const vehicles = Math.ceil(c.pax / 5);
  for (const t of it.tickets) {
    if (t.kind === 'ground') { ground += t.farePP * c.pax + (t.perVehicle ?? 0) * vehicles; continue; }
    airfare += t.farePP * c.pax;
    const a = AIRPORT[t.fromCode], b = AIRPORT[t.toCode];
    if (!a || !b || !t.carrier) continue;
    const fee = bagFee(t.carrier, c.luggage, isLongHaul(a, b), isIntraEurope(a, b));
    const dirs = t.throwaway ? 1 : t.directions;
    if (fee > 0) {
      bags += fee * dirs * c.pax;
      bagDetail.push(`${CARRIER[t.carrier]?.name ?? t.carrier}: $${fee} × ${dirs} direction${dirs > 1 ? 's' : ''} × ${c.pax} traveller${c.pax > 1 ? 's' : ''}`);
    }
  }
  return { airfare, bags, ground, total: airfare + bags + ground, bagDetail };
}

/** Door-to-door minutes, excluding the stopover stay window (a vacation perk, not travel). */
function span(legs: Leg[]): number {
  if (!legs.length) return 0;
  const first = legs[0], last = legs[legs.length - 1];
  let total = (last.departUtc + last.durationMin * 60e3 - first.departUtc) / 60e3;
  const i = legs.findIndex((l) => l.kind === 'stay');
  if (i > 0 && legs[i + 1]) {
    const prev = legs[i - 1], next = legs[i + 1];
    total -= (next.departUtc - (prev.departUtc + prev.durationMin * 60e3)) / 60e3;
  }
  return total;
}
export const travelMinutes = (it: Itinerary) => span(it.out) + span(it.back);

export function rank(cands: Itinerary[], c: Controls): RankOutput {
  const hiddenCount = new Map<string, number>();
  const hide = (r: string) => hiddenCount.set(r, (hiddenCount.get(r) ?? 0) + 1);
  const anyNonstopBaseline = cands.some((x) => x.strategy === 'baseline' && x.nonstop);

  const eligible: Itinerary[] = [];
  const benchPool: Itinerary[] = [];
  for (const it of cands) {
    const carriers = it.tickets.filter((t) => t.carrier).map((t) => t.carrier!);
    const excluded = carriers.some((k) => c.exclude.includes(k) || (c.exclude.includes('ULCC') && CARRIER[k]?.kind === 'ulcc'))
      || (c.exclude.includes('REGIONAL') && [...it.out, ...it.back].some((l) => l.kind === 'flight' && regionalLeg(l.from, l.to)));
    if (excluded) { hide('Airline exclusions'); continue; }
    if (it.strategy === 'baseline' && it.maxLayoverMin <= LAYOVER_CAP[2]) benchPool.push(it);
    if (c.strategiesOff.includes(it.strategy)) { hide('Strategy filters'); continue; }
    if (Math.max(it.minTier, STRATEGY_MIN_TIER[it.strategy]) > c.tier) { hide('Needs a higher tolerance tier'); continue; }
    if (it.maxLayoverMin > LAYOVER_CAP[c.tier]) { hide(`Layover over the ${LAYOVER_CAP[c.tier] / 60}h cap for this tier`); continue; }
    if (c.tier === 1) {
      if (it.strategy !== 'baseline') { hide('Tier 1 shows single protected tickets only'); continue; }
      if (anyNonstopBaseline && !it.nonstop) { hide('Tier 1: a nonstop exists on this route'); continue; }
    }
    eligible.push(it);
  }

  const allMins = [...eligible, ...benchPool].map(travelMinutes);
  const bestMin = allMins.length ? Math.min(...allMins) : 0;

  const score = (it: Itinerary): ScoredItinerary => {
    const k = cost(it, c);
    const travelMin = travelMinutes(it);
    const extraMin = Math.max(0, travelMin - bestMin);
    const f = FRICTION[c.tier];
    const friction = c.pax * ((it.selfTransfer ? f.self : 0)
      + (it.strategy === 'disposable' ? f.disposable : 0) + (it.strategy === 'ground' ? f.ground : 0));
    const penalty = Math.round((extraMin / 60) * VALUE_OF_HOUR[c.tier] * c.pax + friction);
    const badges: string[] = [];
    if (it.nonstop) badges.push('Nonstop');
    else if (it.stopsOut > 0 && !it.selfTransfer && !it.stopoverDays) badges.push(`${it.stopsOut} stop${it.stopsOut > 1 ? 's' : ''}, protected`);
    if (it.selfTransfer) badges.push('Self-transfer');
    if (it.stopoverDays) badges.push(`${it.stopoverDays}-night stopover`);
    if (it.strategy === 'disposable') badges.push('Skip return');
    // Ground legs are always estimated; the badge describes the airfare.
    const srcs = new Set(it.tickets.filter((t) => t.kind === 'flight').map((t) => t.source));
    return {
      ...it, ...k, perPerson: Math.round(k.total / c.pax), travelMin, extraMin, penalty, score: k.total + penalty,
      savingsVsBaseline: null, priceSource: srcs.size > 1 ? 'mixed' : ([...srcs][0] ?? 'estimated'), badges,
    };
  };

  const scored = eligible.map(score).sort((a, b) => a.score - b.score);
  // Benchmark: cheapest plain single-ticket fare, the price a normal search engine shows.
  const bench = benchPool.map(score).sort((a, b) => a.total - b.total)[0] ?? null;

  // Curate: best per (strategy, origin, gateway, routing), then top 6.
  const seen = new Set<string>();
  const curated: ScoredItinerary[] = [];
  for (const s of scored) {
    const via = s.out.filter((l) => l.kind === 'flight').map((l) => l.to).join('-');
    const key = `${s.strategy}|${s.originUsed}|${s.arrivalGateway}|${s.strategy === 'baseline' ? s.nonstop : via}`;
    if (seen.has(key)) continue;
    seen.add(key);
    curated.push(s);
    if (curated.length >= 6) break;
  }
  for (const s of curated) {
    // Apples-to-apples only: never compare an estimated price against a live one (or vice versa).
    s.savingsVsBaseline = bench && s.priceSource === bench.priceSource && s.priceSource !== 'mixed' ? bench.total - s.total : null;
  }
  curated.forEach((s, i) => (s.rank = i + 1));
  return {
    results: curated,
    benchmark: bench,
    hidden: [...hiddenCount.entries()].map(([reason, count]) => ({ reason, count })),
    baselineWins: curated[0]?.strategy === 'baseline',
    noNonstop: !anyNonstopBaseline,
    candidateCount: cands.length,
  };
}
