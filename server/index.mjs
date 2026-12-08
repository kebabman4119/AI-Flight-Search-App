// Optional companion server: serves the built app and proxies live data so keys never reach the browser.
// All keys are optional; with none set the app runs in offline Estimated mode.
//   SERPAPI_KEY           -> "Live verified" prices on demand (SerpApi Google Flights, free tier). Primary live source.
//   TRAVELPAYOUTS_TOKEN   -> optional, off unless set: "Recent real fare" from the Travelpayouts Data API (cached fares)
//   SERPAPI_MONTHLY_LIMIT -> hard cap on verify calls per month (default 250, the free plan; set to your plan's quota)
//   OLLAMA_MODEL          -> local-AI destination discovery for open-ended searches (default qwen2.5:7b)
//   OLLAMA_URL            -> where Ollama listens (default http://127.0.0.1:11434)
//   DISCOVER_PROVIDER     -> 'ollama' (default, MVP: runs on this machine, no key). Add providers in `providers` below.
// The app never sells tickets: every result links out to real searches (Google Flights, Kayak).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT ?? 8787);
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const TP = process.env.TRAVELPAYOUTS_TOKEN;
const SERP = process.env.SERPAPI_KEY;
const SERP_LIMIT = Number(process.env.SERPAPI_MONTHLY_LIMIT ?? 250);
const PROVIDER = process.env.DISCOVER_PROVIDER ?? 'ollama';
const OLLAMA_URL = (process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434').replace(/\/$/, '');
const MODEL = process.env.OLLAMA_MODEL ?? 'qwen2.5:7b';

// Cache + dedupe: one upstream call per identical query per TTL.
const cache = new Map();
const inflight = new Map();
async function cached(key, ttl, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.v;
  if (inflight.has(key)) return inflight.get(key);
  const p = fn().then((v) => { cache.set(key, { at: Date.now(), v }); return v; }).finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}
let serpMonth = new Date().getMonth(), serpUsed = 0;
const serpBudget = () => { if (new Date().getMonth() !== serpMonth) { serpMonth = new Date().getMonth(); serpUsed = 0; } return SERP_LIMIT - serpUsed; };

/** Travelpayouts: cheapest fare travellers found recently for these exact dates (economy only). */
async function travelpayoutsFare({ from, to, depart, ret, cabin, pax, carrier, stops }) {
  if (cabin && cabin !== 'economy') return null; // the cached data set is economy fares
  const u = new URL('https://api.travelpayouts.com/aviasales/v3/prices_for_dates');
  Object.entries({ origin: from, destination: to, departure_at: depart, currency: 'usd', sorting: 'price', limit: '5', one_way: ret ? 'false' : 'true', market: 'us' })
    .forEach(([k, v]) => u.searchParams.set(k, v));
  if (ret) u.searchParams.set('return_at', ret);
  const r = await fetch(u, { headers: { 'X-Access-Token': TP, Accept: 'application/json' } });
  if (!r.ok) throw new Error(`Travelpayouts ${r.status}`);
  const j = await r.json();
  const best = (j.data ?? [])
    .filter((d) => typeof d.price === 'number' && (!carrier || d.airline === carrier) && (typeof stops !== 'number' || d.transfers === stops))
    .sort((a, b) => a.price - b.price)[0];
  if (!best) return null;
  return { farePP: best.price, carrier: best.airline, source: 'recent' };
  void pax; // per-person fare; the app multiplies by party size
}

const SERP_CLASS = { economy: 1, premium: 2, business: 3, first: 4 };
/** SerpApi Google Flights: the price Google Flights shows right now. */
async function serpFare({ from, to, depart, ret, cabin = 'economy', pax = 1, carrier, stops }) {
  if (serpBudget() <= 0) return null;
  const u = new URL(process.env.SERPAPI_URL ?? 'https://serpapi.com/search.json');
  Object.entries({ engine: 'google_flights', departure_id: from, arrival_id: to, outbound_date: depart, type: ret ? '1' : '2', travel_class: String(SERP_CLASS[cabin] ?? 1), adults: String(pax), currency: 'USD', hl: 'en', api_key: SERP })
    .forEach(([k, v]) => u.searchParams.set(k, v));
  if (ret) u.searchParams.set('return_date', ret);
  const r = await fetch(u);
  if (!r.ok) throw new Error(`SerpApi ${r.status}`);
  serpUsed++; // count only searches SerpApi actually served, so failed calls don't eat the local budget
  const j = await r.json();
  const all = [...(j.best_flights ?? []), ...(j.other_flights ?? [])].filter((f) => typeof f.price === 'number');
  // Only accept an itinerary that matches the card: same marketing carrier on the first flight and the same
  // number of stops. Otherwise report "no matching live fare" so the card stays Estimated.
  const match = (f) => {
    const first = f.flights?.[0];
    if (!first) return false;
    if (typeof stops === 'number' && f.flights.length - 1 !== stops) return false;
    if (carrier && !String(first.flight_number ?? '').toUpperCase().startsWith(carrier.toUpperCase())) return false;
    return true;
  };
  const best = all.filter(match).sort((a, b) => a.price - b.price)[0];
  if (!best) return null;
  return { farePP: best.price / pax, carrier: best.flights[0].flight_number?.split(' ')[0], flightNo: best.flights[0].flight_number, source: 'live' };
}

// Discovery: open-ended asks -> candidate places. The app grounds every place to its own airport list and
// prices it itself, so the model can never invent airports or fares. The model sits behind a tiny interface
// ({ name, ready(), discover(text, home) }) so an online provider can be added later without touching the app.
const DISCOVER_SCHEMA = {
  type: 'object',
  required: ['is_travel_request', 'label', 'places'],
  properties: {
    is_travel_request: { type: 'boolean' },
    label: { type: 'string' },
    places: {
      type: 'array',
      items: {
        type: 'object', required: ['name', 'country_code', 'lat', 'lon', 'airports', 'why'],
        properties: { name: { type: 'string' }, country_code: { type: 'string' }, lat: { type: 'number' }, lon: { type: 'number' }, airports: { type: 'array', items: { type: 'string' } }, why: { type: 'string' } },
      },
    },
  },
};
const DISCOVER_SYSTEM = 'You help a flight-search app turn a traveller\'s request into 6 to 8 matching destinations, each with latitude, longitude, ISO country code and the 1-3 nearest commercial airports (IATA codes, nearest first). Respect any region, country or season named. Vary price and distance and avoid places near the home airport unless asked. If the text is not a travel request or names no place, interest or theme, set is_travel_request false and return no places. Keep each "why" under 8 words. Answer with JSON only.';

const providers = {
  // Local model through Ollama (https://ollama.com). Nothing leaves this machine.
  ollama: {
    name: `ollama:${MODEL}`,
    async ready() {
      try {
        const r = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(1500) });
        if (!r.ok) return { ok: false, why: 'ollama not responding' };
        const have = ((await r.json()).models ?? []).map((m) => m.name);
        const ok = have.some((n) => n === MODEL || n === `${MODEL}:latest` || n.split(':')[0] === MODEL);
        return ok ? { ok: true } : { ok: false, why: `model ${MODEL} not pulled (run: ollama pull ${MODEL})` };
      } catch { return { ok: false, why: 'ollama not running' }; }
    },
    async discover(text, home) {
      const r = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(120000),
        body: JSON.stringify({
          model: MODEL, stream: false, format: DISCOVER_SCHEMA, options: { temperature: 0.3 },
          messages: [{ role: 'system', content: DISCOVER_SYSTEM }, { role: 'user', content: `Request: ${text}\nHome airport: ${home}` }],
        }),
      });
      if (!r.ok) throw new Error(`ollama ${r.status}`);
      const content = (await r.json()).message?.content;
      return content ? JSON.parse(content) : null;
    },
  },
};
const provider = providers[PROVIDER];
if (!provider) console.warn(`Unknown DISCOVER_PROVIDER "${PROVIDER}"; discovery off`);
// Re-check at most every 10 s so /api/health stays cheap while Ollama is started or stopped.
let readyAt = 0, readyVal = { ok: false, why: 'no provider' };
async function discoverReady() {
  if (!provider) return readyVal;
  if (Date.now() - readyAt > 10000) { readyVal = await provider.ready(); readyAt = Date.now(); }
  return readyVal;
}

const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, { 'Content-Type': type });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const readBody = (req) => new Promise((ok, bad) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => { try { ok(JSON.parse(d || '{}')); } catch (e) { bad(e); } }); });
const validFare = (q) => (!q.carrier || /^[A-Z0-9]{2}$/.test(q.carrier)) && (q.stops === undefined || (Number.isInteger(q.stops) && q.stops >= 0 && q.stops <= 3)) && [q.from, q.to].every((c) => /^[A-Z]{3}$/.test(c)) && /^\d{4}-\d{2}-\d{2}$/.test(q.depart) && (!q.ret || /^\d{4}-\d{2}-\d{2}$/.test(q.ret)) && (!q.pax || (q.pax >= 1 && q.pax <= 9));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

createServer(async (req, res) => {
  try {
    if (req.url === '/api/health') { const d = await discoverReady(); return send(res, 200, { recent: !!TP, verify: !!SERP, verifyUsed: serpUsed, verifyLimit: SERP ? SERP_LIMIT : 0, discover: d.ok, discoverModel: d.ok ? provider.name : null, discoverWhy: d.ok ? null : d.why }); }
    if (req.url === '/api/fares' && req.method === 'POST') {
      if (!TP) return send(res, 404, { error: 'recent fares not configured' });
      const q = await readBody(req);
      if (!validFare(q)) return send(res, 400, { error: 'bad query' });
      const v = await cached('tp' + JSON.stringify(q), 6 * 3600e3, () => travelpayoutsFare(q));
      return v ? send(res, 200, v) : send(res, 404, { error: 'no recent fare' });
    }
    if (req.url === '/api/verify' && req.method === 'POST') {
      if (!SERP) return send(res, 404, { error: 'live verify not configured' });
      const q = await readBody(req);
      if (!validFare(q)) return send(res, 400, { error: 'bad query' });
      if (serpBudget() <= 0 && !cache.has('sp' + JSON.stringify(q))) return send(res, 429, { error: 'monthly verify quota used' });
      const v = await cached('sp' + JSON.stringify(q), 2 * 3600e3, () => serpFare(q));
      return v ? send(res, 200, v) : send(res, 404, { error: 'no matching live fare' });
    }
    if (req.url === '/api/discover' && req.method === 'POST') {
      if (!(await discoverReady()).ok) return send(res, 404, { error: 'discovery not available' });
      const { text, home } = await readBody(req);
      if (typeof text !== 'string' || text.length > 300 || !/^[A-Z]{3}$/.test(home ?? '')) return send(res, 400, { error: 'bad request' });
      const v = await cached('d:' + provider.name + home + text.trim().toLowerCase(), 7 * 24 * 3600e3, () => provider.discover(text, home));
      return v ? send(res, 200, v) : send(res, 422, { error: 'could not interpret' });
    }
    const rel = decodeURIComponent((req.url ?? '/').split('?')[0]);
    const path = normalize(join(DIST, rel === '/' ? 'index.html' : rel));
    if (!path.startsWith(DIST)) return send(res, 403, 'forbidden', 'text/plain');
    const file = await readFile(path).catch(() => readFile(join(DIST, 'index.html')));
    return send(res, 200, file, TYPES[extname(path)] ?? 'text/html');
  } catch (e) {
    console.error(e);
    return send(res, 502, { error: 'upstream error' });
  }
}).listen(PORT, () => console.log(`Flight Arbitrage on http://localhost:${PORT}  recent fares: ${TP ? 'on' : 'off'}  live verify: ${SERP ? `on (${SERP_LIMIT}/month)` : 'off'}  local AI discovery: ${provider ? provider.name : 'off'} (checked on first use)`));
