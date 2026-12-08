import { it, expect } from 'vitest';
import { parsePrompt } from './parse';
it('forests', () => {
  for (const t of ['national forests', 'national forest camping trip', 'Pisgah National Forest', 'White Mountains in the fall', 'redwoods', 'lake and canoe trip', 'Black Forest, Germany', 'forest hiking in Europe']) {
    const p = parsePrompt(t);
    console.log(t, '=>', p.ok ? `${p.intent.destination?.kind} ${p.intent.destination?.label} [${p.intent.destination?.themeOptions?.slice(0,5).map(o=>o.label).join('; ') ?? p.intent.destination?.gateways.join(',')}]` : p.error);
    expect(p.ok).toBe(true);
  }
});

import { groundDiscovery } from './live';
it('grounds Claude places to known airports and drops unknown ones', () => {
  const d = groundDiscovery({ is_travel_request: true, label: 'Christmas markets', places: [
    { name: 'Strasbourg', country_code: 'FR', lat: 48.58, lon: 7.75, airports: ['SXB', 'BSL'], why: 'oldest market' },
    { name: 'Vienna', country_code: 'AT', lat: 48.21, lon: 16.37, airports: ['VIE'], why: 'grand markets' },
    { name: 'Nowhere Atoll', country_code: 'XX', lat: -40, lon: -130, airports: ['ZZZ'], why: 'x' },
  ] });
  expect(d.destination?.themeOptions?.map((o) => o.gateways[0])).toEqual(['BSL', 'VIE']);
  expect(groundDiscovery({ is_travel_request: false, places: [] }).isTravel).toBe(false);
});
