// Live-data hooks. Off by default; the app runs fully in Estimated mode without keys.
//  - Recent fares: Travelpayouts Data API (free, cached real fares) via the companion server.
//  - Live verify:  SerpApi Google Flights (free tier, small monthly quota) on demand, per card.
//  - Discovery:    Claude turns open-ended asks into candidate places (in the claude.ai preview via the
//                  page's `sample` capability, or via the companion server). Falls back to keywords.
// Every query is deduplicated and cached (memory + localStorage) so moving controls never burns calls.
import { AIRPORT, AIRPORTS, COUNTRY } from '../data/airports';
import { km } from './geo';
import type { Destination, Itinerary, PriceSource, ThemeOption, Ticket } from './types';

export interface LiveStatus {
  server: boolean; recent: boolean; verify: boolean; discover: 'preview' | 'server' | null;
  verifyUsed: number; verifyLimit: number;
}
const TTL = 6 * 3600e3;
const mem = new Map<string, { at: number; v: unknown }>();
const inflight = new Map<string, Promise<unknown>>();

const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
};

async function cachedCall<T>(key: string, fn: () => Promise<T>, ttl = TTL): Promise<T> {
  const hit = (mem.get(key) ?? (() => { const s = store.get('fa_c_' + key); return s ? JSON.parse(s) : undefined; })()) as { at: number; v: T } | undefined;
  if (hit && Date.now() - hit.at < ttl) return hit.v;
  if (inflight.has(key)) return inflight.get(key) as Promise<T>;
  const p = fn().then((v) => {
    const rec = { at: Date.now(), v };
    mem.set(key, rec);
    if (v !== null) store.set('fa_c_' + key, JSON.stringify(rec));
    return v;
  }).finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

// ---------- Claude `sample` capability (claude.ai preview) ----------
type SampleFn = { json: (input: string, opts?: Record<string, unknown>) => Promise<unknown> };
let samplePromise: Promise<SampleFn | null> | null = null;
export function initSample() {
  const c = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
  if (c?.use) samplePromise = (c.use('sample') as Promise<SampleFn | null>).catch(() => null);
}
async function getSample(waitMs = 3000): Promise<SampleFn | null> {
  if (!samplePromise) return null;
  return Promise.race([samplePromise, new Promise<null>((r) => setTimeout(() => r(null), waitMs))]);
}

export async function detectLive(): Promise<LiveStatus> {
  const base: LiveStatus = { server: false, recent: false, verify: false, discover: null, verifyUsed: 0, verifyLimit: 0 };
  const sample = await getSample(4000);
  if (sample) base.discover = 'preview';
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 1500);
    const r = await fetch('/api/health', { signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return base;
    const j = await r.json();
    return { ...base, server: true, recent: !!j.recent, verify: !!j.verify, discover: base.discover ?? (j.discover ? 'server' : null), verifyUsed: j.verifyUsed ?? 0, verifyLimit: j.verifyLimit ?? 0 };
  } catch {
    return base; // static hosting / sandbox
  }
}

// ---------- Fares ----------
interface Quote { farePP: number; carrier?: string; source: PriceSource }
/** Number of flights the outbound uses on this ticket (1 = nonstop). Verification must match it. */
const stopsOn = (it: Itinerary, t: Ticket) => Math.max(0, it.out.filter((l) => l.kind === 'flight' && l.ticket === t.id).length - 1);
const tKey = (it: Itinerary, t: Ticket, cabin: string, pax: number) => [t.fromCode, t.toCode, t.departDate, t.oneWay ? '' : t.returnDate, cabin, pax, t.carrier ?? '', stopsOn(it, t)].join('|');
const tBody = (it: Itinerary, t: Ticket, cabin: string, pax: number) => ({ from: t.fromCode, to: t.toCode, depart: t.departDate, ret: t.oneWay ? undefined : t.returnDate, cabin, pax, carrier: t.carrier, stops: stopsOn(it, t) });

async function post<T>(url: string, body: object): Promise<T | null> {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}

function reprice(it: Itinerary, quotes: Map<string, Quote | null>, cabin: string, pax: number): Itinerary {
  return {
    ...it,
    tickets: it.tickets.map((t) => {
      if (t.kind !== 'flight' || t.throwaway) return t;
      const q = quotes.get(tKey(it, t, cabin, pax));
      return q ? { ...t, farePP: Math.round(q.farePP), source: q.source } : t;
    }),
  };
}

/** Re-price every flight ticket with recent real fares (Travelpayouts). Missing routes stay Estimated. */
export async function applyRecent(cands: Itinerary[], cabin: string, pax: number): Promise<Itinerary[]> {
  const unique = new Map<string, { it: Itinerary; t: Ticket }>();
  for (const it of cands) for (const t of it.tickets) if (t.kind === 'flight' && !t.throwaway) unique.set(tKey(it, t, cabin, pax), { it, t });
  const quotes = new Map<string, Quote | null>();
  await Promise.all([...unique.entries()].map(async ([k, { it, t }]) => {
    quotes.set(k, await cachedCall('r:' + k, () => post<Quote>('/api/fares', tBody(it, t, cabin, pax))));
  }));
  return cands.map((it) => reprice(it, quotes, cabin, pax));
}

/** Verify one itinerary's flight tickets live (SerpApi / Google Flights). Uses quota, so only on click. */
export async function verifyItinerary(it: Itinerary, cabin: string, pax: number): Promise<{ it: Itinerary; failed: number }> {
  const quotes = new Map<string, Quote | null>();
  let failed = 0;
  for (const t of it.tickets) {
    if (t.kind !== 'flight' || t.throwaway) continue;
    const k = tKey(it, t, cabin, pax);
    const q = await cachedCall('v:' + k, () => post<Quote>('/api/verify', tBody(it, t, cabin, pax)), 2 * 3600e3);
    if (!q) failed++;
    quotes.set(k, q);
  }
  return { it: reprice(it, quotes, cabin, pax), failed };
}

// ---------- Claude discovery ----------
interface RawPlace { name?: string; country_code?: string; lat?: number; lon?: number; airports?: string[]; why?: string }
interface RawDiscovery { is_travel_request?: boolean; label?: string; places?: RawPlace[] }
export interface Discovery { isTravel: boolean; destination?: Destination }

export const DISCOVERY_PROMPT = (text: string, home: string) => `You help a flight-search app turn a traveller's request into destinations.
Request: """${text.replace(/"""/g, '"')}"""
Traveller's home airport: ${home}.

Return ONLY a JSON object, no prose:
{"is_travel_request": boolean, "label": "short title for what they want, e.g. 'National forests' or 'Christmas markets'",
 "places": [{"name": "place name as travellers know it", "country_code": "ISO 3166-1 alpha-2",
   "lat": number, "lon": number, "airports": ["IATA codes of the 1-3 nearest commercial airports with scheduled flights, nearest first"],
   "why": "under 8 words on why it matches"}]}
Rules: 6 to 8 places that genuinely match the request, varied in price and distance, not near the home airport unless asked.
Respect any region, country or season in the request. If the text is not a travel request or names no place, interest or theme, set is_travel_request false and places [].`;

/** Ground Claude's places to airports this app can price. Unknown codes snap to the nearest known airport. */
export function groundDiscovery(raw: RawDiscovery): Discovery {
  if (!raw || raw.is_travel_request === false) return { isTravel: false };
  const opts: ThemeOption[] = [];
  for (const [i, p] of (raw.places ?? []).entries()) {
    if (typeof p.lat !== 'number' || typeof p.lon !== 'number' || !p.name) continue;
    const pt = { lat: p.lat, lon: p.lon };
    let gws = (p.airports ?? []).map((c) => String(c).toUpperCase()).filter((c) => AIRPORT[c] && km(AIRPORT[c], pt) < 400);
    if (!gws.length) gws = AIRPORTS.map((a) => ({ a, d: km(a, pt) })).filter((x) => x.d < 350).sort((x, y) => x.d - y.d).slice(0, 3).map((x) => x.a.code);
    if (!gws.length) continue;
    const cc = String(p.country_code ?? AIRPORT[gws[0]].cc).toUpperCase();
    const name = String(p.name).slice(0, 60);
    opts.push({ id: `ai${i}-${name}`, label: COUNTRY[cc] && !name.includes(COUNTRY[cc]) && cc !== 'US' ? `${name}, ${COUNTRY[cc]}` : name, lat: p.lat, lon: p.lon, cc, gateways: gws, why: String(p.why ?? 'matches your request').slice(0, 60) });
  }
  if (!opts.length) return { isTravel: true };
  return {
    isTravel: true,
    destination: { label: String(raw.label ?? 'Your search').slice(0, 60), kind: 'theme', lat: opts[0].lat, lon: opts[0].lon, gateways: opts[0].gateways, themeOptions: opts },
  };
}

export async function discover(text: string, home: string, mode: LiveStatus['discover']): Promise<Discovery | null> {
  if (!mode) return null;
  const key = 'd:' + home + ':' + text.trim().toLowerCase();
  const raw = await cachedCall<RawDiscovery | null>(key, async () => {
    if (mode === 'preview') {
      const sample = await getSample(1000);
      if (!sample) return null;
      try { return (await sample.json(DISCOVERY_PROMPT(text, home), { modelTier: 'default' })) as RawDiscovery; } catch { return null; }
    }
    return post<RawDiscovery>('/api/discover', { text, home });
  }, 7 * 24 * 3600e3);
  return raw ? groundDiscovery(raw) : null;
}
