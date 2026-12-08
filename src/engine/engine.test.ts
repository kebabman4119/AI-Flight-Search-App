import { describe, expect, it } from 'vitest';
import { airportLabel } from '../data/airports';
import { parsePrompt } from './parse';
import { rank } from './rank';
import { runSearch } from './search';
import type { TripRequest } from './types';

function req(prompt: string, home = 'BOS'): TripRequest {
  const p = parsePrompt(prompt);
  if (!p.ok || !p.intent.destination) throw new Error('parse failed: ' + prompt + (p.ok ? '' : p.error));
  const i = p.intent;
  return {
    originCode: i.origin ?? home, originOverridden: !!i.origin, destination: i.destination!,
    dates: { mode: 'anytime', nights: 7, ...i.dates } as TripRequest['dates'],
    tripType: i.tripType ?? 'roundtrip', cabin: i.cabin ?? 'economy', party: i.party ?? { adults: 1, label: 'Solo' },
    excludeAirlines: i.excludeAdd, nonstopOnly: false,
  };
}
const ctl = { tier: 2 as const, luggage: 'carryon' as const, pax: 1, exclude: [], strategiesOff: [] };

describe('airport labels', () => {
  it('US city/state and non-US city/country', () => {
    expect(airportLabel('BOS')).toBe('BOS • Boston, MA');
    expect(airportLabel('LHR')).toBe('LHR • London, United Kingdom');
  });
});

describe('parser', () => {
  it('exact trip', () => {
    const p = parsePrompt('Boston to Denver Oct 12–26');
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.intent.origin).toBe('BOS');
    expect(p.intent.destination?.gateways[0]).toBe('DEN');
    expect(p.intent.dates?.mode).toBe('specific');
    expect(p.intent.dates?.depart?.slice(5)).toBe('10-12');
    expect(p.intent.dates?.ret?.slice(5)).toBe('10-26');
  });
  it('street names never become cities', () => {
    const p = parsePrompt('Via Roma, Florence, Italy');
    expect(p.ok && p.intent.destination?.gateways[0]).toBe('FLR');
    const q = parsePrompt('12 Lincoln St, Denver, CO');
    expect(q.ok && q.intent.destination?.gateways[0]).toBe('DEN');
  });
  it('landmarks, parks, regions', () => {
    for (const [t, g] of [['Amalfi Coast', 'NAP'], ['Yellowstone', 'WYS'], ['New England in the US', 'BOS']] as const) {
      const p = parsePrompt(t);
      expect(p.ok && p.intent.destination?.gateways).toContain(g);
    }
  });
  it('themes', () => {
    const p = parsePrompt('2 weeks in Europe for wine and mountains');
    expect(p.ok && p.intent.destination?.kind).toBe('theme');
    expect(p.ok && p.intent.dates?.nights).toBe(14);
    const q = parsePrompt('beach and scuba diving getaway');
    expect(q.ok && q.intent.destination?.themeOptions?.length).toBeGreaterThan(2);
  });
  it('gibberish fails cleanly', () => {
    expect(parsePrompt('asdkfj qwpoe zzxv').ok).toBe(false);
    expect(parsePrompt('what is the capital gains tax rate').ok).toBe(false);
  });
  it('more edge cases', () => {
    const a = parsePrompt('Portland, Maine for a long weekend');
    expect(a.ok && a.intent.destination?.gateways[0]).toBe('PWM');
    const b = parsePrompt('Denver via Chicago');
    expect(b.ok && b.intent.destination?.gateways[0]).toBe('DEN');
    const c = parsePrompt('Rue de Rivoli, Paris, France');
    expect(c.ok && c.intent.destination?.gateways[0]).toBe('CDG');
    const d = parsePrompt('beach in Mexico with my wife in March');
    expect(d.ok && d.intent.destination?.kind).toBe('theme');
    expect(d.ok && d.intent.party?.adults).toBe(2);
    expect(parsePrompt('hello').ok).toBe(false);
  });
  it('refinements', () => {
    const p = parsePrompt('+3 days');
    expect(p.ok && p.intent.nightsDelta).toBe(3);
    const q = parsePrompt('avoid Spirit');
    expect(q.ok && q.intent.excludeAdd).toContain('NK');
    const r = parsePrompt('traveling as a couple');
    expect(r.ok && r.intent.party?.adults).toBe(2);
    const s = parsePrompt('only nonstop');
    expect(s.ok && s.intent.tier).toBe(1);
  });
});

describe('engine', () => {
  it('tier 1 only nonstop when nonstop exists, reversible', () => {
    const r = runSearch(req('Boston to Denver Oct 12-26'));
    if ('error' in r) throw new Error(r.error);
    const t1 = rank(r.candidates, { ...ctl, tier: 1 });
    expect(t1.results.length).toBeGreaterThan(0);
    expect(t1.results.every((x) => x.nonstop)).toBe(true);
    const t4 = rank(r.candidates, { ...ctl, tier: 4 });
    const t1b = rank(r.candidates, { ...ctl, tier: 1 });
    expect(t4.results.length).toBeGreaterThanOrEqual(t1.results.length);
    expect(t1b.results.map((x) => x.id)).toEqual(t1.results.map((x) => x.id));
  });
  it('tier 1 falls back to a labelled connection when no nonstop exists', () => {
    const r = runSearch(req('Boston to Florence, Italy in May'), { gateway: 'FLR' });
    if ('error' in r) throw new Error(r.error);
    const t1 = rank(r.candidates, { ...ctl, tier: 1 });
    expect(t1.results.length).toBeGreaterThan(0);
    expect(t1.results[0].nonstop).toBe(false);
    expect(t1.results[0].badges.join()).toMatch(/stop/);
  });
  it('hidden-city is never generated', () => {
    for (const p of ['Boston to Charlotte Mar 3-8', 'Boston to Denver Oct 12-26']) {
      const r = runSearch(req(p));
      if ('error' in r) throw new Error(r.error);
      expect(r.candidates.some((c) => (c.strategy as string) === 'hiddencity')).toBe(false);
    }
  });
  it('layover caps respected, stopovers exempt', () => {
    const r = runSearch(req('Boston to Rome in October'));
    if ('error' in r) throw new Error(r.error);
    for (const tier of [1, 2, 3, 4] as const) {
      const out = rank(r.candidates, { ...ctl, tier });
      for (const x of out.results) expect(x.maxLayoverMin).toBeLessThanOrEqual([0, 180, 300, 480, 720][tier]);
    }
  });
  it('party scaling', () => {
    const r = runSearch(req('Boston to Denver Oct 12-26'));
    if ('error' in r) throw new Error(r.error);
    const solo = rank(r.candidates, { ...ctl, tier: 1 }).results[0];
    const four = rank(r.candidates, { ...ctl, tier: 1, pax: 4 }).results[0];
    expect(four.airfare).toBe(solo.airfare * 4);
    expect(four.perPerson).toBeLessThanOrEqual(solo.perPerson + 1);
  });
  it('prints sample outputs', () => {
    for (const p of ['from Providence to Denver Oct 12-26', 'Boston to Denver Oct 12-26', 'Yellowstone', '2 weeks in Europe for wine and mountains', 'Via Roma, Florence, Italy', 'one way to London in March', 'New England in the US']) {
      const r = runSearch(req(p, p.startsWith('New') ? 'DEN' : 'BOS'));
      if ('error' in r) { console.log(p, r.error); continue; }
      const o = rank(r.candidates, { ...ctl, tier: 4, luggage: 'personal' });
      console.log(`\n== ${p} -> ${r.dest.label} gw=${r.ctx.gateway} ${r.ctx.depart}..${r.ctx.ret} cands=${r.candidates.length} bench=${o.benchmark?.total}`);
      for (const x of o.results) console.log(`  #${x.rank} ${x.strategy.padEnd(10)} $${x.total} (air ${x.airfare} bag ${x.bags} gnd ${x.ground}) ${Math.round(x.travelMin / 60)}h lay=${x.maxLayoverMin} save=${x.savingsVsBaseline} | ${x.title}`);
    }
  });
});
