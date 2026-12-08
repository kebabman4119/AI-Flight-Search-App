// Orchestrates a search: resolve dates (incl. "Anytime" best-window scan), pick arrival gateway,
// pick a destination for thematic asks, and generate (cached) candidates.
import { AIRPORT } from '../data/airports';
import { PLACES } from '../data/places';
import { addDays, daysBetween, fmtMonth, monthDays, today } from './dates';
import { evaluateGateways, type GatewayEval } from './gateways';
import { estimateFare, hasNonstop } from './pricing';
import { km } from './geo';
import { generate, type SearchCtx } from './strategies';
import type { Destination, Itinerary, ThemeOption, TripRequest } from './types';

export interface DateInsight {
  depart: string; ret?: string;
  months: { ym: string; label: string; fare: number }[];
  note: string;
}
export interface ThemeEval { opt: ThemeOption; fare: number; gateway: string }
export interface SearchResult {
  ctx: SearchCtx;
  dest: Destination;
  candidates: Itinerary[];
  gateways: GatewayEval[];
  themes?: ThemeEval[];
  dates: DateInsight;
}

const candCache = new Map<string, Itinerary[]>();
export const cacheStats = { hits: 0, misses: 0 };

function quickFare(o: string, g: string, d: string, req: TripRequest, nights: number) {
  const ow = req.tripType === 'oneway';
  return estimateFare({ from: o, to: g, date: d, cabin: req.cabin, nonstop: hasNonstop(o, g), oneWay: ow }) + (ow ? 0 : nights * 0);
}

export function resolveDates(req: TripRequest, gateway: string, step = 2): DateInsight {
  const nights = req.dates.nights;
  const o = req.originCode;
  const scan = (days: string[]) => days.map((d) => ({ d, f: quickFare(o, gateway, d, req, nights) })).sort((a, b) => a.f - b.f);
  const months: DateInsight['months'] = [];
  const t0 = today();
  for (let i = 0; i < 9; i++) {
    const dt = new Date(); dt.setDate(1); dt.setMonth(dt.getMonth() + i);
    const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const days = monthDays(ym).filter((d) => d >= addDays(t0, 14)).filter((_, j) => j % 3 === 0);
    if (!days.length) continue;
    months.push({ ym, label: fmtMonth(ym), fare: scan(days)[0].f });
  }
  const ret = (d: string) => (req.tripType === 'oneway' ? undefined : addDays(d, nights));
  if (req.dates.mode === 'specific' && req.dates.depart) {
    const r = req.tripType === 'oneway' ? undefined : req.dates.ret ?? addDays(req.dates.depart, nights);
    return { depart: req.dates.depart, ret: r, months, note: 'Your exact dates.' };
  }
  if (req.dates.mode === 'month' && req.dates.month) {
    const days = monthDays(req.dates.month);
    const best = scan(days.length ? days : [addDays(t0, 21)])[0];
    return { depart: best.d, ret: ret(best.d), months, note: `Cheapest ${nights}-night window in ${fmtMonth(req.dates.month)}.` };
  }
  const days: string[] = [];
  for (let i = 21; i <= 230; i += step) days.push(addDays(t0, i));
  const best = scan(days)[0];
  const peak = [...months].sort((a, b) => b.fare - a.fare)[0];
  const pct = peak ? Math.round((1 - best.f / peak.fare) * 100) : 0;
  return {
    depart: best.d, ret: ret(best.d), months,
    note: `Anytime: best off-peak window found${pct > 4 ? `, about ${pct}% below the priciest month` : ''}.`,
  };
}

function themeToDest(opt: ThemeOption): Destination {
  const place = PLACES.find((p) => p.id === opt.id);
  return {
    label: opt.label, kind: place ? (place.kind === 'country' ? 'region' : place.kind === 'forest' ? 'park' : place.kind) : 'city', lat: opt.lat, lon: opt.lon, cc: opt.cc,
    gateways: opt.gateways.filter((g) => AIRPORT[g]), openJawPair: place?.openJaw,
  };
}

export function runSearch(req: TripRequest, opts: { gateway?: string; themeId?: string } = {}): SearchResult | { error: string } {
  let dest = req.destination;
  let themes: ThemeEval[] | undefined;
  if (dest.kind === 'theme' && dest.themeOptions?.length) {
    themes = dest.themeOptions
      .filter((o) => o.gateways.some((g) => AIRPORT[g] && g !== req.originCode && km(AIRPORT[req.originCode], AIRPORT[g]) > 200))
      .map((opt) => {
        const g = opt.gateways.find((x) => AIRPORT[x] && x !== req.originCode && km(AIRPORT[req.originCode], AIRPORT[x]) > 200)!;
        return { opt, gateway: g, fare: resolveDatesFare(req, g) };
      })
      .sort((a, b) => a.fare - b.fare).slice(0, 6);
    if (!themes.length) return { error: 'No reachable destinations matched that theme from your home airport.' };
    const chosen = themes.find((t) => t.opt.id === opts.themeId) ?? themes[0];
    dest = themeToDest(chosen.opt);
  }
  const home = AIRPORT[req.originCode];
  const usable = dest.gateways.filter((g) => AIRPORT[g] && g !== req.originCode && km(home, AIRPORT[g]) > 200);
  if (!usable.length) {
    return { error: `${dest.label} is within driving distance of ${home.city}, so flying won't save anything. Set a different hometown or add "from …" to fly from somewhere else.` };
  }
  // Gateway evaluation on a representative date, then the real date resolution at the chosen gateway.
  const probe = resolveDates(req, usable[0], 6);
  const gateways = evaluateGateways(req.originCode, { ...dest, gateways: usable }, probe.depart, req.cabin);
  const gateway = opts.gateway && usable.includes(opts.gateway) ? opts.gateway : gateways[0].code;
  const dates = resolveDates(req, gateway);
  const ctx: SearchCtx = {
    origin: req.originCode, dest: { ...dest, gateways: usable }, gateway, depart: dates.depart, ret: dates.ret,
    tripType: req.tripType, cabin: req.cabin, pax: req.party.adults,
  };
  const key = JSON.stringify([ctx.origin, ctx.gateway, ctx.depart, ctx.ret, ctx.tripType, ctx.cabin, ctx.pax, dest.label]);
  let candidates = candCache.get(key);
  if (candidates) cacheStats.hits++;
  else { cacheStats.misses++; candidates = generate(ctx); candCache.set(key, candidates); }
  return { ctx, dest, candidates, gateways, themes, dates };
}

function resolveDatesFare(req: TripRequest, g: string): number {
  const d = resolveDates(req, g, 7);
  return quickFare(req.originCode, g, d.depart, req, d.ret ? daysBetween(d.depart, d.ret) : 0);
}

/** Explore map: cheapest anytime round trip from home to a set of popular destinations. */
export const EXPLORE_DESTS = ['LAX', 'SFO', 'SEA', 'DEN', 'MIA', 'MCO', 'MSY', 'LAS', 'AUS', 'HNL', 'ANC', 'CUN', 'SJU', 'PUJ', 'MEX', 'SJO', 'LIM', 'BOG', 'GRU',
  'LHR', 'DUB', 'KEF', 'CDG', 'AMS', 'BCN', 'MAD', 'LIS', 'FCO', 'ATH', 'IST', 'PRG', 'BUD', 'CPH', 'ZRH', 'RAK', 'DXB', 'NRT', 'ICN', 'BKK', 'SIN', 'DPS', 'SYD', 'AKL', 'CPT', 'YVR', 'YUL'];

export function exploreDeals(home: string, nights = 7) {
  const t0 = today();
  return EXPLORE_DESTS.filter((c) => c !== home && AIRPORT[c]).map((code) => {
    let best = { d: '', f: Infinity };
    for (let i = 21; i <= 200; i += 7) {
      const d = addDays(t0, i);
      const f = estimateFare({ from: home, to: code, date: d, cabin: 'economy', nonstop: hasNonstop(home, code) });
      if (f < best.f) best = { d, f };
    }
    return { code, fare: best.f, depart: best.d, ret: addDays(best.d, nights) };
  }).sort((a, b) => a.fare - b.fare);
}
