# Flight Arbitrage (working name)

Travel discovery and flight-arbitrage web app. Describe a trip in plain words; it compares a standard
single-ticket baseline against ground repositioning, virtual interlining, official free stopovers,
open-jaw circuits and disposable returns, and ranks a curated top 6 by **true total
cost** (airfare + bags + ground transit) adjusted for your time and friction tolerance.

The app never sells tickets. It guides users to real, pre-filled searches where they book directly.
Hidden-city (skiplagging) was dropped from scope by product decision on 2026-12-08.

## Run

```bash
npm install
npm run dev            # http://localhost:5173, offline Estimated mode, no keys needed
npm test               # engine tests (parser edge cases, tiers, layover caps, bag rules, party scaling)
npm run build:single   # one self-contained dist/index.html (what the hosted preview uses)
```

Live data (optional). Keys are read from the server environment only; never put them in code or the repo.

```bash
cp .env.example .env     # then paste your keys into .env (it is git-ignored)
npm run build
npm run serve            # http://localhost:8787; the console says which live features are on
```

- `SERPAPI_KEY`: each card gets a **Verify live price** button that checks Google Flights through SerpApi and
  marks the card **Live verified**. Verifies are on click only, cached for 2 hours, and capped by
  `SERPAPI_MONTHLY_LIMIT` (set it to your plan's quota) so the free tier is never exceeded.
- `TRAVELPAYOUTS_TOKEN` (optional, off unless set): fills cards with **Recent real fare** from the Travelpayouts
  Data API cache.
- **Local AI search (no key, nothing leaves your machine).** Open-ended asks ("christmas markets",
  "national forests", "quiet fishing towns") go to a small model running on your own computer through
  [Ollama](https://ollama.com), which proposes 6 to 8 matching places. The app grounds every place to
  airports it knows and prices them itself, so the model can't invent airports or fares. Setup:
  1. Install Ollama from https://ollama.com and start it (the desktop app starts it for you; otherwise `ollama serve`).
  2. Pull a model: `ollama pull qwen2.5:7b` (about 4.7 GB, wants 8 GB+ RAM). On a weaker machine use
     `ollama pull llama3.2:3b` (about 2 GB) and set `OLLAMA_MODEL=llama3.2:3b` in `.env`. Bigger models
     (e.g. `qwen2.5:14b`) know more places if you have 16 GB+ RAM or a GPU.
  3. `npm run serve`. The header shows **Local AI search on** when Ollama is reachable and the model is pulled;
     `http://localhost:8787/api/health` says why if not. The first question after starting is slow while the model loads.
  Without Ollama, search falls back to the built-in keyword gazetteer. Settings: `OLLAMA_MODEL`, `OLLAMA_URL`,
  `DISCOVER_PROVIDER` (only `ollama` for now). The model call lives behind a small provider object in
  `server/index.mjs`, so an online model can be added later without touching the app.
- Savings are only shown when an itinerary and the standard-fare benchmark come from the same price source.
- Affiliate hook: set `VITE_AFFILIATE_LINK_TEMPLATE` at build time (a partner-link template containing `{url}`)
  to wrap every booking button, e.g. for Travelpayouts later. Unset, buttons go straight to Google Flights / Kayak.

## How it's built

| Area | File |
| --- | --- |
| Airports (≈230, with City/State or City/Country labels), carriers, bag fees, stopover programs | `src/data/` |
| Natural-language parser: dates, durations, party, cabin, luggage, exclusions, addresses, themes, refinements | `src/engine/parse.ts` |
| Arrival hub authority (Recommended / Closest / Price Saver Major Hub) | `src/engine/gateways.ts` |
| Offline fare model (distance taper, hub competition, ULCC, fortress hubs, seasonality, advance purchase) | `src/engine/pricing.ts` |
| Strategy candidate generation (cached per route+dates) | `src/engine/strategies.ts` |
| Tier / luggage / party / exclusion filtering and ranking (pure, instant, reversible) | `src/engine/rank.ts` |
| Pre-filled booking links (Google Flights, Kayak incl. multi-city, Google Maps transit/driving) | `src/engine/links.ts` |
| Live verify, recent fares, AI discovery, quota/cache | `src/engine/live.ts`, `server/index.mjs` |

Key rules enforced in `rank.ts`: Tier 1 shows only true nonstops when one exists, otherwise the shortest protected
connection labelled as a connection; layover caps 3h / 5h / 8h / 12h by tier, with official stopover nights exempt
from caps and time penalties; savings are only computed
when the itinerary and the standard-fare benchmark come from the same price source.

## Known limits of the offline model

Fares, schedules, and the nonstop network are modelled, not quoted. They are stable and plausible enough to compare
strategies against each other fairly, but they are not today's prices; every card says **Estimated** and links to
a real pre-filled search for checking.
