// Offline natural-language trip parser. Rule-based so it works with no API keys;
// a live LLM parser can replace it behind the same Intent shape (see live.ts).
import { AIRPORT, AIRPORTS, COUNTRY, CONTINENT } from '../data/airports';
import { CARRIERS } from '../data/airlines';
import { CITY_TAGS, PLACES, SCOPE_WORDS, THEME_WORDS, type Place } from '../data/places';
import { addDays, MONTHS, nextDate, nextMonth, today, ymd, parseYmd } from './dates';
import { km, nearbyAirports } from './geo';
import type { Cabin, DatePlan, Destination, Luggage, Party, ThemeOption, Tier, TripType } from './types';

export interface Intent {
  destination?: Destination;
  origin?: string;
  dates?: Partial<DatePlan>;
  nightsDelta?: number;
  tripType?: TripType;
  cabin?: Cabin;
  party?: Party;
  luggage?: Luggage;
  tier?: Tier;
  excludeAdd: string[];
  excludeRemove: string[];
  notes: string[];
  hasModifiers: boolean;
}
export type ParseResult = { ok: true; intent: Intent } | { ok: false; error: string };

const US_STATES: Record<string, string> = {
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA', colorado: 'CO', connecticut: 'CT', delaware: 'DE',
  florida: 'FL', georgia: 'GA', hawaii: 'HI', idaho: 'ID', illinois: 'IL', indiana: 'IN', iowa: 'IA', kansas: 'KS', kentucky: 'KY',
  louisiana: 'LA', maine: 'ME', maryland: 'MD', massachusetts: 'MA', michigan: 'MI', minnesota: 'MN', mississippi: 'MS', missouri: 'MO',
  montana: 'MT', nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ', 'new mexico': 'NM', 'new york state': 'NY',
  'north carolina': 'NC', 'north dakota': 'ND', ohio: 'OH', oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI',
  'south carolina': 'SC', 'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT', vermont: 'VT', virginia: 'VA',
  washington: 'WA', 'west virginia': 'WV', wisconsin: 'WI', wyoming: 'WY', 'district of columbia': 'DC',
};
const STATE_ABBR = new Set(Object.values(US_STATES));
const COUNTRY_BY_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(COUNTRY).map(([cc, n]) => [n.toLowerCase(), cc]).concat([
    ['usa', 'US'], ['us', 'US'], ['united states of america', 'US'], ['uk', 'GB'], ['england', 'GB'], ['scotland', 'GB'],
    ['italia', 'IT'], ['españa', 'ES'], ['deutschland', 'DE'], ['holland', 'NL'], ['turkey', 'TR'], ['czech republic', 'CZ'],
  ]),
);

const CITY_ALIASES: Record<string, string> = {
  nyc: 'new york', 'new york city': 'new york', manhattan: 'new york', brooklyn: 'new york', la: 'los angeles', sf: 'san francisco',
  'san fran': 'san francisco', dc: 'washington', 'washington dc': 'washington', 'washington d c': 'washington', vegas: 'las vegas',
  philly: 'philadelphia', nola: 'new orleans', chi: 'chicago', roma: 'rome', firenze: 'florence', lisboa: 'lisbon', münchen: 'munich',
  muenchen: 'munich', wien: 'vienna', praha: 'prague', venezia: 'venice', napoli: 'naples', milano: 'milan', torino: 'turin',
  'mexico city': 'mexico city', cdmx: 'mexico city', saigon: 'ho chi minh city', 'sao paulo': 'são paulo', reykjavik: 'reykjavík',
  montreal: 'montreal', cancun: 'cancún', 'big island': 'kona', oahu: 'honolulu', kauai: 'kauai', 'st thomas': 'st. thomas',
  'salt lake': 'salt lake city', slc: 'salt lake city', 'twin cities': 'minneapolis', 'bay area': 'san francisco',
};

interface CityHit { city: string; cc: string; region?: string; codes: string[]; lat: number; lon: number }
const CITY_INDEX = new Map<string, CityHit[]>();
for (const a of AIRPORTS) {
  const key = a.city.toLowerCase();
  const list = CITY_INDEX.get(key) ?? [];
  let hit = list.find((h) => h.cc === a.cc && h.region === a.region);
  if (!hit) { hit = { city: a.city, cc: a.cc, region: a.region, codes: [], lat: a.lat, lon: a.lon }; list.push(hit); }
  hit.codes.push(a.code);
  if (a.size === 3 && hit.codes.length === 1) { hit.lat = a.lat; hit.lon = a.lon; }
  CITY_INDEX.set(key, list);
}
for (const [alias, city] of Object.entries(CITY_ALIASES)) if (CITY_INDEX.has(city) && !CITY_INDEX.has(alias)) CITY_INDEX.set(alias, CITY_INDEX.get(city)!);

const PLACE_INDEX = new Map<string, Place>();
for (const p of PLACES) for (const n of p.names) PLACE_INDEX.set(n, p);

const STREET_RE = /\b(via|viale|piazza|corso|calle|carrer|rue|avenue|ave|av|street|st|road|rd|boulevard|blvd|lane|ln|drive|dr|strasse|straße|str|way|plaza|place|pl|court|ct|highway|hwy|platz|gasse|rua|avenida)\b\.?/i;

const NUM_WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fourteen: 14 };
const num = (s: string) => (/^\d+$/.test(s) ? +s : NUM_WORDS[s] ?? NaN);
const MONTH_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const monthIdx = (s: string) => MONTHS.findIndex((m) => m.startsWith(s.slice(0, 3)));
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function cityDestination(hit: CityHit, label?: string, kind: Destination['kind'] = 'city'): Destination {
  const near = nearbyAirports(hit, 260).filter((x) => hit.codes.includes(x.a.code) || x.a.size >= 2 || x.d < 110).map((x) => x.a.code);
  const gateways = [...new Set([...hit.codes, ...near])].slice(0, 5);
  return {
    label: label ?? (hit.cc === 'US' ? `${hit.city}, ${hit.region}` : `${hit.city}, ${COUNTRY[hit.cc]}`),
    kind, lat: hit.lat, lon: hit.lon, cc: hit.cc, gateways,
  };
}
function placeDestination(p: Place): Destination {
  return {
    label: p.label, kind: p.kind === 'country' ? 'region' : p.kind === 'forest' ? 'park' : p.kind, lat: p.lat, lon: p.lon, cc: p.cc,
    gateways: p.gateways.filter((g) => AIRPORT[g]), openJawPair: p.openJaw,
  };
}

/** Choose among same-named cities (e.g. Portland, ME vs OR) using state/country hints in the text. */
function pickCity(hits: CityHit[], text: string, notes: string[]): CityHit {
  if (hits.length === 1) return hits[0];
  const t = ` ${text.toLowerCase()} `;
  for (const h of hits) {
    if (h.region && (new RegExp(`[ ,]${h.region.toLowerCase()}[ ,.]`).test(t) || Object.entries(US_STATES).some(([n, ab]) => ab === h.region && t.includes(n)))) return h;
    if (t.includes(COUNTRY[h.cc]?.toLowerCase() ?? '@@')) return h;
  }
  const best = [...hits].sort((a, b) => Math.max(...b.codes.map((c) => AIRPORT[c].size)) - Math.max(...a.codes.map((c) => AIRPORT[c].size)))[0];
  const other = hits.find((h) => h !== best)!;
  notes.push(`Assumed ${best.city}, ${best.region ?? COUNTRY[best.cc]}. Say "${other.city}, ${other.region ?? COUNTRY[other.cc]}" if you meant that one.`);
  return best;
}

interface Span { start: number; end: number }
interface Match extends Span { key: string; kind: 'place' | 'city' | 'iata'; place?: Place; cities?: CityHit[]; code?: string }

function findMatches(text: string, masked: Span[]): Match[] {
  const lower = text.toLowerCase();
  const keys = [...new Set([...PLACE_INDEX.keys(), ...CITY_INDEX.keys()])].sort((a, b) => b.length - a.length);
  const out: Match[] = [];
  const taken = [...masked];
  const free = (s: number, e: number) => !taken.some((t) => s < t.end && e > t.start);
  for (const key of keys) {
    if (key.length < 2) continue;
    const re = new RegExp(`(^|[^\\p{L}])(${esc(key)})(?![\\p{L}])`, 'giu');
    let m: RegExpExecArray | null;
    while ((m = re.exec(lower))) {
      const s = m.index + m[1].length, e = s + m[2].length;
      // Short aliases (la, sf, dc, chi) must be standalone uppercase-ish tokens to avoid matching words.
      if (key.length <= 3 && !/^[A-Z]{2,3}$/.test(text.slice(s, e)) && !['nyc', 'slc'].includes(key)) continue;
      if (!free(s, e)) continue;
      taken.push({ start: s, end: e });
      const place = PLACE_INDEX.get(key);
      out.push(place ? { start: s, end: e, key, kind: 'place', place } : { start: s, end: e, key, kind: 'city', cities: CITY_INDEX.get(key) });
    }
  }
  // Explicit IATA codes, uppercase in the original text.
  const iataRe = /\b([A-Z]{3})\b/g;
  let m: RegExpExecArray | null;
  while ((m = iataRe.exec(text))) {
    if (AIRPORT[m[1]] && free(m.index, m.index + 3)) { out.push({ start: m.index, end: m.index + 3, key: m[1], kind: 'iata', code: m[1] }); taken.push({ start: m.index, end: m.index + 3 }); }
  }
  return out.sort((a, b) => a.start - b.start);
}

function matchToDestination(m: Match, text: string, notes: string[]): Destination {
  if (m.kind === 'iata') {
    const a = AIRPORT[m.code!];
    return { label: `${a.city}${a.cc === 'US' ? ', ' + a.region : ', ' + COUNTRY[a.cc]}`, kind: 'airport', lat: a.lat, lon: a.lon, cc: a.cc, gateways: [a.code, ...nearbyAirports(a, 200).filter((x) => x.a.code !== a.code && x.a.size >= 2).slice(0, 2).map((x) => x.a.code)] };
  }
  if (m.kind === 'place') return placeDestination(m.place!);
  return cityDestination(pickCity(m.cities!, text, notes));
}
function matchToOrigin(m: Match, text: string, notes: string[]): string {
  if (m.kind === 'iata') return m.code!;
  if (m.kind === 'city') {
    const hit = pickCity(m.cities!, text, notes);
    return hit.codes.map((c) => AIRPORT[c]).sort((a, b) => b.size - a.size)[0].code;
  }
  return m.place!.gateways[0];
}

/** Address-style input: "Via Roma, Florence, Italy" or "123 Lincoln St, Denver, CO". */
function parseAddress(text: string, notes: string[]): Destination | null {
  const segs = text.split(',').map((s) => s.trim()).filter(Boolean);
  if (segs.length < 2) return null;
  const streetish = segs.some((s) => STREET_RE.test(s) || /\d/.test(s));
  if (!streetish) return null;
  let cc: string | undefined, region: string | undefined;
  const streets: string[] = [];
  let city: CityHit | undefined;
  let placeHit: Place | undefined;
  for (let i = segs.length - 1; i >= 0; i--) {
    const raw = segs[i].replace(/\b\d{4,6}\b/g, '').replace(/\s+/g, ' ').trim();
    const s = raw.toLowerCase();
    if (!s) continue;
    if (COUNTRY_BY_NAME[s]) { cc = COUNTRY_BY_NAME[s]; continue; }
    const st = s.replace(/\s+\d+$/, '');
    if (US_STATES[st] || (STATE_ABBR.has(st.toUpperCase()) && st.length === 2)) { region = US_STATES[st] ?? st.toUpperCase(); cc = 'US'; continue; }
    if (/^\d/.test(s) || STREET_RE.test(s)) { streets.push(raw); continue; }
    // "Denver CO" in one segment
    const parts = s.split(' ');
    const last = parts[parts.length - 1];
    let cityName = s;
    if (parts.length > 1 && STATE_ABBR.has(last.toUpperCase()) && last.length === 2) { region = last.toUpperCase(); cc = 'US'; cityName = parts.slice(0, -1).join(' '); }
    const hits = (CITY_INDEX.get(cityName) ?? []).filter((h) => (!cc || h.cc === cc) && (!region || h.region === region));
    if (hits.length && !city) { city = hits[0]; continue; }
    if (PLACE_INDEX.get(cityName) && !placeHit) { placeHit = PLACE_INDEX.get(cityName); continue; }
  }
  if (city) {
    const d = cityDestination(city, undefined, 'address');
    d.label = `${streets.length ? streets.join(', ') + ', ' : ''}${d.label}`;
    if (streets.length) notes.push(`Read "${streets.join(', ')}" as a street in ${city.city}, not a separate destination. Ground transfer is estimated to the city centre.`);
    return d;
  }
  if (placeHit) return placeDestination(placeHit);
  if (cc) {
    const big = AIRPORTS.filter((a) => a.cc === cc).sort((a, b) => b.size - a.size);
    if (big.length) {
      notes.push(`I couldn't pinpoint that address, so I'm using ${COUNTRY[cc]} as a whole. Add the city name for a precise transfer estimate.`);
      return { label: COUNTRY[cc], kind: 'region', lat: big[0].lat, lon: big[0].lon, cc, gateways: big.slice(0, 4).map((a) => a.code) };
    }
  }
  return null;
}

function themeDestination(text: string, scopeCc?: string): Destination | null {
  const t = ` ${text.toLowerCase()} `;
  const tags = Object.entries(THEME_WORDS).filter(([, ws]) => ws.some((w) => new RegExp(`[^a-z]${esc(w)}[^a-z]`).test(t))).map(([k]) => k);
  const scope = SCOPE_WORDS.find((s) => s.words.some((w) => new RegExp(`[^a-z]${esc(w)}[^a-z]`).test(t)));
  const anywhere = /\b(anywhere|somewhere|surprise me|wherever|any destination)\b/.test(t);
  if (!tags.length && !scope && !anywhere && !scopeCc) return null;
  const inScope = (cc: string) => (scopeCc ? cc === scopeCc : scope?.continent ? CONTINENT[cc] === scope.continent : scope?.cc ? cc === scope.cc : true);
  const cands: (ThemeOption & { score: number })[] = [];
  for (const p of PLACES) {
    if (!inScope(p.cc) || p.kind === 'country' && !scopeCc && tags.length) continue;
    const hit = tags.filter((x) => p.tags.includes(x));
    if (tags.length && !hit.length) continue;
    cands.push({ id: p.id, label: p.label, lat: p.lat, lon: p.lon, cc: p.cc, gateways: p.gateways, why: hit.join(' + ') || 'popular', score: hit.length * 10 + (p.kind === 'country' ? -3 : 0) });
  }
  for (const [code, ctags] of Object.entries(CITY_TAGS)) {
    const a = AIRPORT[code];
    if (!a || !inScope(a.cc)) continue;
    const hit = tags.filter((x) => ctags.includes(x));
    if (tags.length && !hit.length) continue;
    if (cands.some((c) => km(c, a) < 60)) continue;
    cands.push({ id: code, label: a.cc === 'US' ? `${a.city}, ${a.region}` : `${a.city}, ${COUNTRY[a.cc]}`, lat: a.lat, lon: a.lon, cc: a.cc, gateways: [code], why: hit.join(' + ') || 'popular', score: hit.length * 10 - 1 });
  }
  if (!tags.length) {
    for (const a of AIRPORTS) {
      if (a.size < 3 || !inScope(a.cc) || cands.some((c) => km(c, a) < 80)) continue;
      cands.push({ id: a.code, label: a.cc === 'US' ? `${a.city}, ${a.region}` : `${a.city}, ${COUNTRY[a.cc]}`, lat: a.lat, lon: a.lon, cc: a.cc, gateways: [a.code], why: 'major city', score: 0 });
    }
  }
  if (!cands.length) return null;
  cands.sort((a, b) => b.score - a.score);
  const strict = cands.filter((c) => c.score >= cands[0].score);
  const top = (strict.length >= 3 ? strict : cands.filter((c) => c.score >= cands[0].score - 10)).slice(0, 14);
  const scopeLabel = scopeCc ? COUNTRY[scopeCc] : scope?.label;
  const themeLabel = tags.length ? tags.map((x) => x[0].toUpperCase() + x.slice(1)).join(' & ') : 'Best-value trip';
  return {
    label: `${themeLabel}${scopeLabel ? ' in ' + scopeLabel : ''}`, kind: 'theme', lat: top[0].lat, lon: top[0].lon,
    gateways: top[0].gateways, themeOptions: top.map(({ score: _s, ...o }) => o),
  };
}

function parseDates(t: string, intent: Intent) {
  const set = (d: Partial<DatePlan>) => { intent.dates = { ...intent.dates, ...d }; intent.hasModifiers = true; };
  let m: RegExpExecArray | null;
  // Month D1 - Month D2 / Month D1 - D2
  if ((m = new RegExp(`${MONTH_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?\\s*(?:-|–|—|to|through|thru|until|till)\\s*(?:${MONTH_RE}\\.?\\s+)?(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?`, 'i').exec(t))) {
    const m1 = monthIdx(m[1]), m2 = m[4] ? monthIdx(m[4]) : m1;
    const dep = nextDate(m1, +m[2], m[3] ? +m[3] : undefined);
    let ret = nextDate(m2, +m[5], m[6] ? +m[6] : m[3] ? +m[3] : undefined);
    if (ret <= dep) { const d = parseYmd(ret); d.setFullYear(d.getFullYear() + 1); ret = ymd(d); }
    set({ mode: 'specific', depart: dep, ret });
    return;
  }
  if ((m = /(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*(?:-|–|to|through)\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/.exec(t))) {
    const y = (s?: string) => (s ? (s.length === 2 ? 2000 + +s : +s) : undefined);
    set({ mode: 'specific', depart: nextDate(+m[1] - 1, +m[2], y(m[3])), ret: nextDate(+m[4] - 1, +m[5], y(m[6]) ?? y(m[3])) });
    return;
  }
  const iso = t.match(/\d{4}-\d{2}-\d{2}/g);
  if (iso?.length) { set({ mode: 'specific', depart: iso[0], ret: iso[1] }); return; }
  if ((m = new RegExp(`(?:on|leaving|depart(?:ing)?|from)?\\s*${MONTH_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, 'i').exec(t)) && !/^may$/i.test(m[1]) || (m && /\bmay\s+\d/i.test(t))) {
    if (m) { set({ mode: 'specific', depart: nextDate(monthIdx(m[1]), +m[2]) }); return; }
  }
  if (/\b(this|next) weekend\b/.test(t)) {
    const d = new Date(); const add = ((5 - d.getDay() + 7) % 7) + (/next weekend/.test(t) ? 7 : 0);
    d.setDate(d.getDate() + add); const dep = ymd(d);
    set({ mode: 'specific', depart: dep, ret: addDays(dep, 2) }); return;
  }
  if (/\bnext month\b/.test(t)) { const d = new Date(); set({ mode: 'month', month: nextMonth((d.getMonth() + 1) % 12) }); return; }
  if ((m = new RegExp(`\\b(?:in|during|for|this|next|around|early|mid|late)\\s+${MONTH_RE}\\b`, 'i').exec(t)) || (m = /\b(january|february|march|april|june|july|august|september|october|november|december)\b/i.exec(t))) {
    const mi = monthIdx(m[1]); set({ mode: 'month', month: nextMonth(mi) }); return;
  }
  const seasons: Record<string, number> = { spring: 3, summer: 6, fall: 9, autumn: 9, winter: 0 };
  if ((m = /\b(spring|summer|fall|autumn|winter)\b/.exec(t))) {
    set({ mode: 'month', month: nextMonth(seasons[m[1]]) });
    intent.notes.push(`Read "${m[1]}" as ${MONTHS[seasons[m[1]]][0].toUpperCase() + MONTHS[seasons[m[1]]].slice(1)}. Switch the month or choose Anytime if you're flexible.`);
    return;
  }
  if (/\b(any ?time|whenever|flexible|flexible dates|no dates)\b/.test(t)) set({ mode: 'anytime' });
}

function parseDuration(t: string, intent: Intent) {
  let m: RegExpExecArray | null;
  if ((m = /([+-])\s*(\d+)\s*(day|night|week)s?\b/.exec(t)) || (m = /\b(add|extend(?:\s+by)?|plus)\s+(\d+|a|an|one|two|three|four|five|six|seven)\s*(?:more\s+)?(day|night|week)s?\b/.exec(t)) || (m = /\b(\d+|a|an|one|two|three)\s+more\s+(day|night|week)s?\b()/.exec(t)) || (m = /\b(shorten(?:\s+by)?|minus|cut)\s+(\d+|a|one|two|three)\s*(day|night|week)s?\b/.exec(t))) {
    let sign = 1, n: number, unit: string;
    if (m[0].includes('more') && m[3] === '') { n = num(m[1]); unit = m[2]; }
    else { sign = m[1] === '-' || /shorten|minus|cut/.test(m[1]) ? -1 : 1; n = num(m[2]); unit = m[3]; }
    intent.nightsDelta = sign * n * (unit.startsWith('week') ? 7 : 1); intent.hasModifiers = true; return;
  }
  if ((m = /\b(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fourteen)[\s-]*(day|night|week)s?\b/.exec(t))) {
    const n = num(m[1]); if (!isNaN(n)) { intent.dates = { ...intent.dates, nights: m[2].startsWith('week') ? n * 7 : m[2] === 'day' ? Math.max(1, n - (n > 2 ? 0 : 0)) : n }; intent.hasModifiers = true; }
  } else if (/\blong weekend\b/.test(t)) { intent.dates = { ...intent.dates, nights: 3 }; intent.hasModifiers = true; }
  else if (/\bweekend\b/.test(t)) { intent.dates = { ...intent.dates, nights: 2 }; intent.hasModifiers = true; }
  else if (/\bfortnight\b/.test(t)) { intent.dates = { ...intent.dates, nights: 14 }; intent.hasModifiers = true; }
}

function parseModifiers(t: string, intent: Intent) {
  const mod = () => { intent.hasModifiers = true; };
  let m: RegExpExecArray | null;
  if (/\b(solo|alone|by myself|just me|on my own)\b/.test(t)) { intent.party = { adults: 1, label: 'Solo' }; mod(); }
  else if ((m = /\bfamily of (\d+|two|three|four|five|six|seven|eight)\b/.exec(t))) { const n = num(m[1]); intent.party = { adults: n, label: `Family of ${n}` }; mod(); }
  else if ((m = /\bgroup of (\d+|three|four|five|six|seven|eight|nine|ten|twelve)\b/.exec(t))) { const n = num(m[1]); intent.party = { adults: n, label: `Group of ${n}` }; mod(); }
  else if ((m = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten)\s+(people|adults|travel+ers|passengers|persons|pax|friends|of us)\b/.exec(t))) { const n = num(m[1]); intent.party = { adults: n, label: n === 2 ? 'Couple' : `Group of ${n}` }; mod(); }
  else if (/\b(couple|two of us|my (wife|husband|partner|girlfriend|boyfriend|fianc[eé]e?)|honeymoon|with my (wife|husband|partner))\b/.test(t)) { intent.party = { adults: 2, label: 'Couple' }; mod(); }
  else if (/\b(family|kids|children)\b/.test(t)) { intent.party = { adults: 4, label: 'Family of 4' }; mod(); }
  else if (/\b(group|friends)\b/.test(t)) { intent.party = { adults: 4, label: 'Group of 4' }; mod(); }

  if (/\bpremium economy\b/.test(t)) { intent.cabin = 'premium'; mod(); }
  else if (/\bbusiness( class)?\b/.test(t) && !/\bbusiness trip\b/.test(t)) { intent.cabin = 'business'; mod(); }
  else if (/\bfirst class\b/.test(t)) { intent.cabin = 'first'; mod(); }
  else if (/\b(economy|coach)\b/.test(t)) { intent.cabin = 'economy'; mod(); }

  if (/\bone[\s-]?way\b/.test(t)) { intent.tripType = 'oneway'; mod(); }
  else if (/\b(open[\s-]?jaw|multi[\s-]?city|fly into .+ (and )?(out of|back from))\b/.test(t)) { intent.tripType = 'openjaw'; mod(); }
  else if (/\bround[\s-]?trip|return trip\b/.test(t)) { intent.tripType = 'roundtrip'; mod(); }

  if (/\b(checked bag|check a bag|checking a bag|checked luggage|suitcase|check(ed)? baggage)\b/.test(t)) { intent.luggage = 'checked'; mod(); }
  else if (/\bcarry[\s-]?on\b/.test(t)) { intent.luggage = 'carryon'; mod(); }
  else if (/\b(backpack|personal item)\b/.test(t)) { intent.luggage = 'personal'; mod(); }

  if (/\b(only nonstop|nonstop only|non-stop only|only non-stop|direct only|only direct|nonstops? please|no (layovers|connections|stops))\b/.test(t) || /^\s*(nonstop|non-stop|direct)\s*$/.test(t)) { intent.tier = 1; mod(); }
  else if (/\b(balanced|reasonable)\b/.test(t)) { intent.tier = 2; mod(); }
  else if (/\b(frugal|budget trip|cheap as possible|as cheap as)\b/.test(t)) { intent.tier = 3; mod(); }
  else if (/\b(max(imum)? savings|cheapest possible|extreme|whatever it takes|any hack|hacker)\b/.test(t)) { intent.tier = 4; mod(); }

  // Airline exclusions: "avoid Spirit and Frontier", "no budget airlines", "no regional jets"
  const exRe = /\b(?:avoid|no|not|without|skip|exclude|except|hate|never)\s+([a-z ,&]+?)(?=$|[.;!?]|\b(?:please|thanks|and then|with|for|in|on|from|to)\b)/g;
  while ((m = exRe.exec(t))) {
    const chunk = m[1];
    if (/\b(budget|ultra[\s-]?low[\s-]?cost|ulcc|low[\s-]?cost)\b/.test(chunk)) { intent.excludeAdd.push('ULCC'); mod(); }
    if (/\bregional\b|small planes|prop/.test(chunk)) { intent.excludeAdd.push('REGIONAL'); mod(); }
    for (const c of CARRIERS) if (c.aliases?.some((a) => new RegExp(`\\b${esc(a)}\\b`).test(chunk))) { intent.excludeAdd.push(c.code); mod(); }
  }
  const inRe = /\b(?:allow|include|ok with|fine with|unblock)\s+([a-z ,&]+)/g;
  while ((m = inRe.exec(t))) {
    for (const c of CARRIERS) if (c.aliases?.some((a) => new RegExp(`\\b${esc(a)}\\b`).test(m![1]))) { intent.excludeRemove.push(c.code); mod(); }
    if (/budget|low cost/.test(m[1])) { intent.excludeRemove.push('ULCC'); mod(); }
  }
}

const TRAVEL_HINT = /\b(fly|flight|flights|trip|travel|vacation|holiday|getaway|go to|visit|weekend|week|days|nights|cheap|tickets?)\b/;

/** Dates, duration, party, cabin, luggage, exclusions only (used when Claude supplies the destination). */
export function parseModifiersOnly(input: string): Intent {
  const intent: Intent = { excludeAdd: [], excludeRemove: [], notes: [], hasModifiers: false };
  const lower = ` ${input.trim().toLowerCase()} `;
  parseDates(lower, intent);
  parseDuration(lower, intent);
  parseModifiers(lower, intent);
  return intent;
}

export function parsePrompt(input: string): ParseResult {
  const text = input.trim();
  const intent: Intent = { excludeAdd: [], excludeRemove: [], notes: [], hasModifiers: false };
  if (!text) return { ok: false, error: 'Type where you want to go, or a vibe like "beach and scuba diving getaway".' };
  const lower = ` ${text.toLowerCase().replace(/[“”]/g, '"')} `;

  parseDates(lower, intent);
  parseDuration(lower, intent);
  parseModifiers(lower, intent);

  // Mask spans that must never be read as places: street names, exclusion phrases, theme words that collide.
  const masked: Span[] = [];
  const streetSpanRe = /\b(?:Via|Viale|Piazza|Corso|Calle|Carrer|Rue|Avenida|Rua)\s+(?:[A-ZÀ-Ý][\p{L}']*\s?){1,3}|\b\d*\s*(?:[A-Z][\p{L}']*\s){1,3}(?:St|Street|Rd|Road|Ave|Avenue|Blvd|Lane|Ln|Dr|Drive|Way|Pl|Place|Ct|Court|Strasse|Straße)\b\.?/gu;
  let sm: RegExpExecArray | null;
  while ((sm = streetSpanRe.exec(text))) masked.push({ start: sm.index, end: sm.index + sm[0].length });
  const exclRe = /\b(?:avoid|without|exclude)\s+[a-z ]+/gi;
  while ((sm = exclRe.exec(text))) masked.push({ start: sm.index, end: sm.index + sm[0].length });

  // 1) Address-like input
  const addr = text.includes(',') ? parseAddress(text, intent.notes) : null;
  // 2) Named places / cities / airport codes
  const matches = findMatches(text, masked);
  const toIdx = (() => { const r = /\b(to|into)\b/i.exec(text); return r ? r.index : -1; })();
  const fromIdx = (() => { const r = /\b(from|out of|leaving)\b/i.exec(text); return r ? r.index + r[0].length : -1; })();

  let originMatch: Match | undefined;
  let destMatches = matches;
  if (fromIdx >= 0) {
    originMatch = matches.find((m) => m.start >= fromIdx && m.start - fromIdx < 4);
  } else if (toIdx > 0) {
    originMatch = matches.find((m) => m.end <= toIdx && toIdx - m.end < 3);
  }
  if (originMatch) { destMatches = matches.filter((m) => m !== originMatch); intent.origin = matchToOrigin(originMatch, text, intent.notes); intent.hasModifiers = true; }
  // Prefer a destination after "to", else the first remaining.
  const destMatch = destMatches.find((m) => toIdx >= 0 && m.start > toIdx) ?? destMatches[0];

  const themeWords = Object.values(THEME_WORDS).flat().some((w) => new RegExp(`[^a-z]${esc(w)}[^a-z]`).test(lower));
  if (addr) intent.destination = addr;
  else if (destMatch) {
    const isBroadCountry = destMatch.kind === 'place' && destMatch.place!.kind === 'country';
    if (isBroadCountry && themeWords) intent.destination = themeDestination(text, destMatch.place!.cc) ?? matchToDestination(destMatch, text, intent.notes);
    else intent.destination = matchToDestination(destMatch, text, intent.notes);
    if (destMatch.kind === 'city' && /^via\b/i.test(text.slice(Math.max(0, destMatch.start - 4), destMatch.start + 1).trim())) {
      intent.notes.push('Treated "via" as routing preference, not the destination.');
    }
  } else {
    const theme = themeDestination(text);
    if (theme) intent.destination = theme;
  }

  if (!intent.destination && !intent.hasModifiers) {
    const looksTravel = TRAVEL_HINT.test(lower);
    return {
      ok: false,
      error: looksTravel
        ? "I couldn't find a destination, region, or travel theme in that. Try a place (\"Denver\", \"Amalfi Coast\", \"Yellowstone\") or a vibe (\"beach and scuba diving\", \"wine and mountains in Europe\")."
        : "That doesn't look like a trip request, so I won't guess a city. Try something like \"Boston to Denver Oct 12–26\" or \"2 weeks in Europe for wine and mountains\".",
    };
  }
  return { ok: true, intent };
}

/** Resolve a hometown string ("Providence", "BOS", "Denver, CO") to an airport code. */
export function resolveHome(input: string): { code: string; label: string } | null {
  const t = input.trim();
  if (/^[A-Za-z]{3}$/.test(t) && AIRPORT[t.toUpperCase()]) return { code: t.toUpperCase(), label: t.toUpperCase() };
  const notes: string[] = [];
  const addr = t.includes(',') ? parseAddress(t, notes) : null;
  const ms = findMatches(t, []);
  if (ms.length) { const code = matchToOrigin(ms[0], t, notes); return { code, label: code }; }
  if (addr) {
    const near = nearbyAirports(addr, 200).sort((a, b) => b.a.size * 100 - a.d - (a.a.size * 100 - b.d));
    if (near.length) return { code: near[0].a.code, label: near[0].a.code };
  }
  return null;
}

export const DEFAULT_TODAY = today;
