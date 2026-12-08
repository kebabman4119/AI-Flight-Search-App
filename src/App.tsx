import { useEffect, useMemo, useRef, useState } from 'react';
import { AIRPORT, airportLabel } from './data/airports';
import { CARRIER } from './data/airlines';
import { addDays, daysBetween, fmtDate, fmtMonth, today } from './engine/dates';
import { applyRecent, detectLive, discover, verifyItinerary, type LiveStatus } from './engine/live';
import { parseModifiersOnly, parsePrompt, resolveHome, type Intent } from './engine/parse';
import { rank, LAYOVER_CAP } from './engine/rank';
import { exploreDeals, runSearch } from './engine/search';
import { STRATEGY_LABEL, STRATEGY_MIN_TIER, type Cabin, type Itinerary, type Luggage, type StrategyId, type Tier, type TripRequest, type TripType } from './engine/types';
import { ExploreMap } from './components/maps';
import { ResultCard } from './components/ResultCard';

const TIERS: { t: Tier; name: string; hint: string }[] = [
  { t: 1, name: 'Max convenience', hint: 'Nonstop / single protected ticket' },
  { t: 2, name: 'Balanced value', hint: 'Protected connections, repositioning, free stopovers' },
  { t: 3, name: 'Frugal optimizer', hint: 'Adds self-transfers on separate tickets' },
  { t: 4, name: 'Extreme hacker', hint: 'Adds disposable returns, long layovers' },
];
const LUGGAGE: { v: Luggage; label: string }[] = [
  { v: 'personal', label: 'Backpack' }, { v: 'carryon', label: 'Carry-on' }, { v: 'checked', label: 'Checked bag' },
];
const PARTIES = [{ n: 1, label: 'Solo' }, { n: 2, label: 'Couple' }, { n: 4, label: 'Family of 4' }, { n: 6, label: 'Group of 6' }];
const EXAMPLES = ['Boston to Denver Oct 12–26', '2 weeks in Europe for wine and mountains', 'Yellowstone', 'Via Roma, Florence, Italy', 'beach and scuba diving getaway', 'Amalfi Coast'];
const ALL_STRATS = Object.keys(STRATEGY_LABEL) as StrategyId[];

const ls = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* unavailable */ } },
};

interface Controls { tier: Tier; luggage: Luggage; strategiesOff: StrategyId[] }
const DEFAULT_CONTROLS: Controls = { tier: 2, luggage: 'carryon', strategiesOff: [] };

export default function App() {
  const [home, setHome] = useState<string>(() => ls.get('fa_home') ?? 'BOS');
  const [homeSet, setHomeSet] = useState<boolean>(() => !!ls.get('fa_home'));
  const [editingHome, setEditingHome] = useState(false);
  const [homeInput, setHomeInput] = useState('');
  const [prompt, setPrompt] = useState('');
  const [req, setReq] = useState<TripRequest | null>(null);
  const [controls, setControls] = useState<Controls>(DEFAULT_CONTROLS);
  const [gateway, setGateway] = useState<string | undefined>();
  const [themeId, setThemeId] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [isolate, setIsolate] = useState<StrategyId | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [view, setView] = useState<'results' | 'explore'>('results');
  const [moreOpen, setMoreOpen] = useState(false);
  const [live, setLive] = useState<LiveStatus | null>(null);
  const [liveCands, setLiveCands] = useState<{ key: string; c: Itinerary[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [verified, setVerified] = useState<Record<string, Itinerary>>({});
  const [verifyNote, setVerifyNote] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { detectLive().then(setLive); }, []);

  const search = useMemo(() => (req ? runSearch(req, { gateway, themeId }) : null), [req, gateway, themeId]);
  const searchKey = search && !('error' in search) ? JSON.stringify([search.ctx.origin, search.ctx.gateway, search.ctx.depart, search.ctx.ret, search.ctx.cabin, search.ctx.pax, search.ctx.tripType]) : '';

  // Recent real fares (only when the companion server has a Travelpayouts token). Cached + deduped.
  useEffect(() => {
    if (!live?.recent || !search || 'error' in search) return;
    let cancelled = false;
    setBusy('Checking recent fares…');
    applyRecent(search.candidates, search.ctx.cabin, search.ctx.pax).then((c) => { if (!cancelled) setLiveCands({ key: searchKey, c }); }).finally(() => !cancelled && setBusy(null));
    return () => { cancelled = true; };
  }, [searchKey, live?.recent]); // eslint-disable-line react-hooks/exhaustive-deps

  const candidatesNow = (s: NonNullable<typeof search>) => {
    if ('error' in s) return [];
    const base = liveCands?.key === searchKey ? liveCands.c : s.candidates;
    return base.map((c) => verified[searchKey + c.id] ?? c);
  };
  async function verify(it: Itinerary) {
    if (!req) return;
    setBusy('Verifying live price…');
    const { it: v, failed } = await verifyItinerary(it, req.cabin, req.party.adults);
    setVerified((m) => ({ ...m, [searchKey + it.id]: v }));
    setBusy(null);
    setVerifyNote((m) => ({ ...m, [searchKey + it.id]: failed ? `Google Flights has no matching ${failed > 1 ? 'fares' : 'fare'} for this exact airline and routing on these dates, so this card stays Estimated. Use the booking links to see what's available.` : '' }));
    detectLive().then(setLive);
  }

  const ranked = useMemo(() => {
    if (!search || 'error' in search || !req) return null;
    const cands = candidatesNow(search);
    return rank(cands, { tier: controls.tier, luggage: controls.luggage, pax: req.party.adults, exclude: req.excludeAirlines, strategiesOff: controls.strategiesOff });
  }, [search, liveCands, searchKey, controls, req, verified]); // eslint-disable-line react-hooks/exhaustive-deps

  const deals = useMemo(() => (view === 'explore' ? exploreDeals(home) : []), [home, view]);

  function applyIntent(intent: Intent, base: TripRequest | null): TripRequest | null {
    const newTrip = !!intent.destination;
    if (!newTrip && !base) return null;
    const prev = base;
    const r: TripRequest = newTrip
      ? {
          originCode: intent.origin ?? home, originOverridden: !!intent.origin, destination: intent.destination!,
          dates: { mode: 'anytime', nights: prev?.dates.nights ?? 7, ...intent.dates } as TripRequest['dates'],
          tripType: intent.tripType ?? 'roundtrip', cabin: intent.cabin ?? prev?.cabin ?? 'economy',
          party: intent.party ?? prev?.party ?? { adults: 1, label: 'Solo' },
          excludeAirlines: [...new Set([...(prev?.excludeAirlines ?? []), ...intent.excludeAdd])].filter((x) => !intent.excludeRemove.includes(x)),
          nonstopOnly: false,
        }
      : structuredClone(prev!);
    if (!newTrip) {
      if (intent.origin) { r.originCode = intent.origin; r.originOverridden = true; }
      if (intent.dates) r.dates = { ...r.dates, ...intent.dates } as TripRequest['dates'];
      if (intent.tripType) r.tripType = intent.tripType;
      if (intent.cabin) r.cabin = intent.cabin;
      if (intent.party) r.party = intent.party;
      r.excludeAirlines = [...new Set([...r.excludeAirlines, ...intent.excludeAdd])].filter((x) => !intent.excludeRemove.includes(x));
    }
    if (intent.dates?.depart && !intent.dates.ret && r.tripType !== 'oneway') r.dates.ret = addDays(intent.dates.depart, r.dates.nights);
    if (intent.dates?.depart && intent.dates.ret) r.dates.nights = daysBetween(intent.dates.depart, intent.dates.ret);
    if (intent.dates?.nights && r.dates.mode === 'specific' && r.dates.depart) r.dates.ret = addDays(r.dates.depart, intent.dates.nights);
    if (intent.nightsDelta) {
      r.dates.nights = Math.max(1, r.dates.nights + intent.nightsDelta);
      if (r.dates.mode === 'specific' && r.dates.depart) r.dates.ret = addDays(r.dates.depart, r.dates.nights);
    }
    return r;
  }

  async function submit(text: string) {
    const raw = text.trim();
    if (!raw) return;
    setError(null);
    const canonical = raw;
    let p = parsePrompt(canonical);
    // Open-ended asks (themes, or nothing the keyword gazetteer knows): let the local AI propose matching places.
    // A modifiers-only message with an active trip is a refinement ("+3 days"), never a new discovery.
    const isRefinement = p.ok && !p.intent.destination && !!req;
    const openEnded = !isRefinement && (p.ok ? (!p.intent.destination || p.intent.destination.kind === 'theme') : /\p{L}{3,}/u.test(raw));
    if (openEnded && live?.discover) {
      setBusy('Finding places that match…');
      const d = await discover(raw, req && !p.ok ? req.originCode : home, live.discover);
      setBusy(null);
      if (d && !d.isTravel && !p.ok) { setError(p.error); return; }
      if (d?.destination) {
        const intent = p.ok ? p.intent : parseModifiersOnly(raw);
        intent.destination = d.destination;
        intent.notes = [...intent.notes, `The local AI suggested these places for "${raw}". Prices and routes still come from the fare engine.`];
        p = { ok: true, intent };
      }
    }
    if (!p.ok) { setError(p.error); return; }
    const r = applyIntent(p.intent, req);
    if (!r) { setError('Tell me where you want to go first, for example "Denver" or "beach getaway".'); return; }
    if (p.intent.destination) { setGateway(undefined); setThemeId(undefined); setIsolate(null); setHistory([raw]); }
    else setHistory((h) => [...h, raw]);
    setNotes(p.intent.destination ? p.intent.notes : [...notes, ...p.intent.notes]);
    setControls((c) => ({ ...c, tier: p.intent.tier ?? c.tier, luggage: p.intent.luggage ?? c.luggage }));
    setReq(r);
    setOpenId(null);
    setView('results');
    setPrompt('');
  }

  function reset() {
    setReq(null); setControls(DEFAULT_CONTROLS); setGateway(undefined); setThemeId(undefined); setError(null);
    setNotes([]); setHistory([]); setVerified({}); setVerifyNote({}); setIsolate(null); setOpenId(null); setPrompt(''); setLiveCands(null); setView('results');
    inputRef.current?.focus();
  }

  function saveHome() {
    const h = resolveHome(homeInput);
    if (!h) { setError(`Couldn't find an airport for "${homeInput}". Try a city or a 3-letter code like PHL.`); return; }
    setHome(h.code); setHomeSet(true); ls.set('fa_home', h.code); setEditingHome(false); setError(null);
    if (req && !req.originOverridden) setReq({ ...req, originCode: h.code });
  }

  const upd = (f: (r: TripRequest) => void) => { if (!req) return; const r = structuredClone(req); f(r); setReq(r); };
  const resolved = search && !('error' in search) ? search : null;

  function setDateMode(mode: TripRequest['dates']['mode']) {
    upd((r) => {
      r.dates.mode = mode;
      if (mode === 'specific' && resolved) { r.dates.depart = resolved.ctx.depart; r.dates.ret = resolved.ctx.ret ?? addDays(resolved.ctx.depart, r.dates.nights); }
      if (mode === 'month') r.dates.month = (resolved?.ctx.depart ?? addDays(today(), 30)).slice(0, 7);
    });
  }
  function setNights(n: number) {
    upd((r) => { r.dates.nights = Math.max(1, Math.min(60, n)); if (r.dates.mode === 'specific' && r.dates.depart) r.dates.ret = addDays(r.dates.depart, r.dates.nights); });
  }

  // Honest upsell: what a higher tolerance would save, with its trade-offs named.
  const upside = useMemo(() => {
    if (!search || 'error' in search || !req || !ranked?.results.length || controls.tier === 4) return null;
    const cands = candidatesNow(search);
    for (const t of [controls.tier + 1, 4] as Tier[]) {
      const r = rank(cands, { tier: t, luggage: controls.luggage, pax: req.party.adults, exclude: req.excludeAirlines, strategiesOff: controls.strategiesOff });
      const best = r.results.find((x) => x.total < ranked.results[0].total - 15);
      if (best) return { tier: t, save: ranked.results[0].total - best.total, what: STRATEGY_LABEL[best.strategy] };
    }
    return null;
  }, [search, liveCands, searchKey, controls, req, ranked]);

  const cheaperAlt = (() => {
    if (!ranked?.baselineWins) return 0;
    const c = ranked.results.find((x) => x.strategy !== 'baseline' && x.total < ranked.results[0].total);
    return c ? ranked.results[0].total - c.total : 0;
  })();
  const visible = ranked ? ranked.results.filter((x) => !isolate || x.strategy === isolate) : [];
  const stratCounts = useMemo(() => {
    const m = new Map<StrategyId, number>();
    ranked?.results.forEach((x) => m.set(x.strategy, (m.get(x.strategy) ?? 0) + 1));
    return m;
  }, [ranked]);
  const tierInfo = TIERS[controls.tier - 1];
  const destPt = resolved ? { lat: resolved.dest.lat, lon: resolved.dest.lon, label: resolved.dest.label } : { lat: 0, lon: 0, label: '' };

  return (
    <div className="app">
      <header className="top">
        <div className="brand"><span className="logo" aria-hidden>✈</span><span>Flight Arbitrage</span></div>
        <form className="ask" onSubmit={(e) => { e.preventDefault(); submit(prompt); }}>
          <input ref={inputRef} value={prompt} onChange={(e) => setPrompt(e.target.value)} aria-label="Describe your trip"
            placeholder={req ? 'Refine: "+3 days", "only nonstop", "avoid Spirit", "traveling as a couple"…' : 'Where to? "Boston to Denver Oct 12–26", "beach and scuba diving", "Yellowstone"…'} />
          <button type="submit" className="go" disabled={!!busy}>{req ? 'Refine' : 'Search'}</button>
        </form>
        <div className="topr">
          {editingHome ? (
            <form className="homeedit" onSubmit={(e) => { e.preventDefault(); saveHome(); }}>
              <input autoFocus value={homeInput} onChange={(e) => setHomeInput(e.target.value)} placeholder="City or airport code" aria-label="Hometown" />
              <button type="submit">Save</button>
            </form>
          ) : (
            <button className="home" onClick={() => { setHomeInput(''); setEditingHome(true); }} title="Your default origin">
              Home: <b>{airportLabel(home)}</b>{!homeSet && <em> (tap to set)</em>}
            </button>
          )}
          <button className="reset" onClick={reset} title="Clear the trip, refinements and filters">New search</button>
        </div>
      </header>

      {req && (
        <section className="controls" aria-label="Trip controls">
          <div className="summary">
            <span className="route">{airportLabel(req.originCode)} <span aria-hidden>→</span> {resolved?.dest.label ?? req.destination.label}</span>
            {resolved && (
              <span className="when">
                {fmtDate(resolved.ctx.depart)}{resolved.ctx.ret ? `–${fmtDate(resolved.ctx.ret)}` : ' one way'} · {req.party.label} · {req.cabin}
              </span>
            )}
            {history.length > 1 && <span className="hist" title={history.join(' → ')}>{history.length - 1} refinement{history.length > 2 ? 's' : ''}</span>}
          </div>

          <div className="ctlrow">
            <div className="ctl tier">
              <label htmlFor="tier">Tolerance <b>Tier {controls.tier}: {tierInfo.name}</b></label>
              <input id="tier" type="range" min={1} max={4} step={1} value={controls.tier} onChange={(e) => setControls({ ...controls, tier: +e.target.value as Tier })} list="tiers" />
              <div className="ticks">{TIERS.map((t) => <button key={t.t} className={t.t === controls.tier ? 'on' : ''} onClick={() => setControls({ ...controls, tier: t.t })} title={t.hint}>{t.t}</button>)}</div>
              <small>{tierInfo.hint} · layovers ≤ {LAYOVER_CAP[controls.tier] / 60}h</small>
            </div>
            <div className="ctl">
              <span className="lab">Luggage</span>
              <div className="seg">{LUGGAGE.map((l) => <button key={l.v} className={controls.luggage === l.v ? 'on' : ''} onClick={() => setControls({ ...controls, luggage: l.v })}>{l.label}</button>)}</div>
            </div>
            <div className="ctl dates">
              <span className="lab">Dates</span>
              <div className="seg">
                {(['specific', 'month', 'anytime'] as const).map((m) => <button key={m} className={req.dates.mode === m ? 'on' : ''} onClick={() => setDateMode(m)}>{m === 'specific' ? 'Specific' : m === 'month' ? 'Month' : 'Anytime'}</button>)}
              </div>
              <div className="dsub">
                {req.dates.mode === 'specific' && (
                  <>
                    <input type="date" aria-label="Depart" value={req.dates.depart ?? ''} min={today()} onChange={(e) => upd((r) => { r.dates.depart = e.target.value; if (r.tripType !== 'oneway') r.dates.ret = addDays(e.target.value, r.dates.nights); })} />
                    {req.tripType !== 'oneway' && <input type="date" aria-label="Return" value={req.dates.ret ?? ''} min={req.dates.depart} onChange={(e) => upd((r) => { r.dates.ret = e.target.value; if (r.dates.depart) r.dates.nights = daysBetween(r.dates.depart, e.target.value); })} />}
                  </>
                )}
                {req.dates.mode === 'month' && resolved && (
                  <select aria-label="Month" value={req.dates.month} onChange={(e) => upd((r) => { r.dates.month = e.target.value; })}>
                    {resolved.dates.months.map((m) => <option key={m.ym} value={m.ym}>{m.label}</option>)}
                  </select>
                )}
                {req.tripType !== 'oneway' && (
                  <div className="seg sm">
                    {[[2, 'Weekend'], [7, '1 wk'], [14, '2 wk']].map(([n, l]) => <button key={n} className={req.dates.nights === n ? 'on' : ''} onClick={() => setNights(+n)}>{l}</button>)}
                    <input type="number" min={1} max={60} value={req.dates.nights} aria-label="Nights" onChange={(e) => setNights(+e.target.value)} />
                    <span className="unit">nights</span>
                  </div>
                )}
              </div>
            </div>
            <button className={`morebtn ${moreOpen ? 'on' : ''}`} onClick={() => setMoreOpen(!moreOpen)} aria-expanded={moreOpen}>More options</button>
          </div>

          {moreOpen && (
            <div className="ctlrow secondary">
              <label>Trip
                <select value={req.tripType} onChange={(e) => upd((r) => { r.tripType = e.target.value as TripType; })}>
                  <option value="roundtrip">Round trip</option><option value="oneway">One way</option><option value="openjaw">Open-jaw</option>
                </select>
              </label>
              <label>Cabin
                <select value={req.cabin} onChange={(e) => upd((r) => { r.cabin = e.target.value as Cabin; })}>
                  <option value="economy">Economy</option><option value="premium">Premium economy</option><option value="business">Business</option><option value="first">First</option>
                </select>
              </label>
              <label>Party
                <select value={req.party.adults} onChange={(e) => { const n = +e.target.value; const p = PARTIES.find((x) => x.n === n); upd((r) => { r.party = { adults: n, label: p?.label ?? `Group of ${n}` }; }); }}>
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => <option key={n} value={n}>{PARTIES.find((p) => p.n === n)?.label ?? `${n} travellers`}</option>)}
                </select>
              </label>
              <div className="excl">
                <span className="lab">Avoid</span>
                {[['ULCC', 'Ultra-low-cost'], ['REGIONAL', 'Small regional']].map(([k, l]) => (
                  <button key={k} className={`chip ${req.excludeAirlines.includes(k) ? 'on' : ''}`} onClick={() => upd((r) => { r.excludeAirlines = r.excludeAirlines.includes(k) ? r.excludeAirlines.filter((x) => x !== k) : [...r.excludeAirlines, k]; })}>{l}</button>
                ))}
                {req.excludeAirlines.filter((x) => CARRIER[x]).map((x) => (
                  <button key={x} className="chip on" onClick={() => upd((r) => { r.excludeAirlines = r.excludeAirlines.filter((y) => y !== x); })}>{CARRIER[x].name} ✕</button>
                ))}
              </div>
              <div className="excl">
                <span className="lab">Strategies</span>
                {ALL_STRATS.filter((s) => s !== 'baseline').map((s) => (
                  <label key={s} className="tog" title={`Unlocks at Tier ${STRATEGY_MIN_TIER[s]}`}>
                    <input type="checkbox" checked={!controls.strategiesOff.includes(s)} onChange={() => setControls({ ...controls, strategiesOff: controls.strategiesOff.includes(s) ? controls.strategiesOff.filter((x) => x !== s) : [...controls.strategiesOff, s] })} />
                    {STRATEGY_LABEL[s]}
                  </label>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {error && <div className="err" role="alert">{error}</div>}

      <nav className="viewtabs">
        <button className={view === 'results' ? 'on' : ''} onClick={() => setView('results')}>Trip results</button>
        <button className={view === 'explore' ? 'on' : ''} onClick={() => setView('explore')}>Explore deals from {AIRPORT[home].city}</button>
        {live?.discover && <span className="mode live" title={`Open-ended searches are matched to places by ${live.discoverModel ?? 'a local AI model'} on this machine, then priced by the fare engine`}>Local AI search on</span>}
        <span className={`mode ${live?.recent || live?.verify ? 'live' : ''}`} title={live?.recent ? 'Recent real fares via Travelpayouts; Verify uses SerpApi (Google Flights)' : 'No live API keys configured: offline fare model'}>
          {live?.recent || live?.verify ? `Live data on${live.verify ? ` · ${live.verifyUsed}/${live.verifyLimit} verifies this month` : ''}` : 'Offline estimated mode'}
        </span>
      </nav>

      {view === 'explore' && (
        <section className="explorev">
          <p className="lede">Cheapest estimated round trips from {airportLabel(home)} in the next six months (7 nights, economy). Click a dot to plan it.</p>
          <ExploreMap home={home} deals={deals} onPick={(d) => submit(`to ${d.code} anytime`)} />
          <ol className="deallist">
            {deals.slice(0, 12).map((d) => (
              <li key={d.code}><button onClick={() => submit(`to ${d.code} anytime`)}><span>{airportLabel(d.code)}</span><b>${d.fare}</b><em>{fmtDate(d.depart)}–{fmtDate(d.ret)}</em></button></li>
            ))}
          </ol>
        </section>
      )}

      {view === 'results' && !req && (
        <section className="empty">
          <h1>Find the cheaper way to fly, honestly.</h1>
          <p>Describe a trip in plain words. I'll check standard tickets against repositioning, self-transfers, free stopovers, open-jaws and disposable returns, then rank them by true door-to-door cost including bags and ground transit.</p>
          <div className="examples">{EXAMPLES.map((e) => <button key={e} onClick={() => submit(e)}>{e}</button>)}</div>
        </section>
      )}

      {view === 'results' && req && search && 'error' in search && <div className="err">{search.error}</div>}

      {view === 'results' && resolved && ranked && (
        <main className="results">
          {notes.length > 0 && <ul className="notes">{notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}

          {resolved.themes && (
            <div className="picker">
              <span className="lab">Destinations for "{req!.destination.label}"</span>
              <div className="chips">
                {resolved.themes.map((t) => (
                  <button key={t.opt.id} className={`opt ${resolved.dest.label === t.opt.label ? 'on' : ''}`} onClick={() => { setThemeId(t.opt.id); setGateway(undefined); }}>
                    <b>{t.opt.label}</b><span>{t.opt.why} · from ~${t.fare}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {resolved.gateways.length > 1 && (
            <div className="picker">
              <span className="lab">Arrival airport</span>
              <div className="chips">
                {resolved.gateways.map((g) => (
                  <button key={g.code} className={`opt ${resolved.ctx.gateway === g.code ? 'on' : ''}`} onClick={() => setGateway(g.code)}>
                    <b>{airportLabel(g.code)}</b>
                    <span>{g.roles.length ? g.roles.join(' · ') : 'Alternative'}</span>
                    <span>{g.km < 8 ? 'In town' : `${g.km} km · ~${Math.round(g.transferMin / 6) / 10}h ${g.mode.toLowerCase()}`} · fare ~${g.fare}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {req!.dates.mode !== 'specific' && (
            <div className="months">
              <span className="lab">{resolved.dates.note}</span>
              <div className="mbars">
                {(() => {
                  const mx = Math.max(...resolved.dates.months.map((m) => m.fare));
                  return resolved.dates.months.map((m) => (
                    <button key={m.ym} className={resolved.ctx.depart.startsWith(m.ym) ? 'on' : ''} onClick={() => upd((r) => { r.dates.mode = 'month'; r.dates.month = m.ym; })} title={`${fmtMonth(m.ym)} from ~$${m.fare}`}>
                      <span className="bar" style={{ height: `${Math.round((m.fare / mx) * 100)}%` }} />
                      <span className="ml">{m.label.slice(0, 3)}</span>
                      <span className="mf">${m.fare}</span>
                    </button>
                  ));
                })()}
              </div>
            </div>
          )}

          {ranked.baselineWins && ranked.results.length > 0 && (
            <div className="honest"><b>Book the standard ticket.</b> {cheaperAlt ? `The cheapest alternative below saves only $${cheaperAlt}, which doesn't outweigh its extra risk, hassle or time at this tolerance.` : upside ?`At this tolerance nothing beats a normal ${ranked.results[0].nonstop ? 'nonstop' : 'protected'} fare once bags, ground transit and your time are counted.` : `On this route and these dates no hack beats a normal ${ranked.results[0].nonstop ? 'nonstop' : 'protected'} fare once bags, ground transit and your time are counted.`}</div>
          )}
          {upside && (
            <div className="info">Tier {upside.tier} would find a <b>{upside.what.toLowerCase()}</b> option about <b>${upside.save}</b> cheaper, with more risk or travel time. <button className="linkbtn" onClick={() => setControls({ ...controls, tier: upside.tier })}>Show Tier {upside.tier}</button></div>
          )}
          {controls.tier === 1 && ranked.noNonstop && ranked.results.length > 0 && (
            <div className="info">No nonstop flies this route, so Tier 1 shows the shortest protected connection instead.</div>
          )}

          <div className="pills" role="toolbar" aria-label="Filter by strategy">
            <button className={!isolate ? 'on' : ''} onClick={() => setIsolate(null)}>All ({ranked.results.length})</button>
            {[...stratCounts.entries()].map(([s, n]) => <button key={s} className={`s-${s} ${isolate === s ? 'on' : ''}`} onClick={() => setIsolate(isolate === s ? null : s)}>{STRATEGY_LABEL[s]} ({n})</button>)}
            {busy && <span className="busy">{busy}</span>}
          </div>

          {visible.length === 0 && <div className="err">Nothing fits these settings. Try a higher tolerance tier, a different luggage choice, or remove an airline exclusion.</div>}
          {visible.map((it) => (
            <ResultCard key={it.id} it={it} cabin={req!.cabin} pax={req!.party.adults} onVerify={live?.verify ? () => verify(it) : undefined} verifyNote={verifyNote[searchKey + it.id]} open={openId === it.id} onToggle={() => setOpenId(openId === it.id ? null : it.id)} dest={destPt} best={it.rank === 1} />
          ))}

          {ranked.hidden.length > 0 && (
            <p className="hiddenline">
              Not shown ({ranked.candidateCount} candidates checked): {ranked.hidden.map((h) => `${h.reason} (${h.count})`).join(' · ')}. Change the controls to bring them back; nothing is re-fetched.
            </p>
          )}
          {ranked.benchmark && (
            <p className="hiddenline">Standard-fare benchmark: {ranked.benchmark.title}, {`$${ranked.benchmark.total.toLocaleString('en-US')}`} true total. Savings are only shown when both prices come from the same source (both estimated or both live).</p>
          )}
        </main>
      )}
      <footer className="foot">Fares are {live?.recent || live?.verify ? 'marked Live verified, Recent real fare, or Estimated on each card' : 'estimated by an offline model'}. Always confirm on the linked search before booking. We never sell tickets: every option links to a real search (Google Flights, Kayak) where you book directly. Throwaway returns break airline terms of service; use them knowingly.</footer>
    </div>
  );
}
