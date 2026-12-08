// Arrival hub authority: evaluate commercial gateways for a destination and label their roles.
import { AIRPORT } from '../data/airports';
import { estimateFare } from './pricing';
import { groundBetween, km } from './geo';
import type { Cabin, Destination } from './types';

export interface GatewayEval {
  code: string; km: number; transferMin: number; transferCost: number; fare: number; score: number;
  roles: string[]; mode: string;
}

export function destPoint(dest: Destination) {
  return { lat: dest.lat, lon: dest.lon, cc: dest.cc ?? 'US' };
}

export function evaluateGateways(origin: string, dest: Destination, date: string, cabin: Cabin): GatewayEval[] {
  const pt = destPoint(dest);
  const list = dest.gateways.filter((g) => AIRPORT[g] && g !== origin).slice(0, 6);
  const evals = list.map((code) => {
    const a = AIRPORT[code];
    const g = groundBetween(a, { ...pt, region: a.region });
    const dist = km(a, pt);
    const transferCost = g.perPerson + g.perVehicle;
    const fare = estimateFare({ from: origin, to: code, date, cabin });
    const score = fare + transferCost * 2 + (g.minutes / 60) * 2 * 30;
    return { code, km: Math.round(dist), transferMin: g.minutes, transferCost, fare, score, roles: [] as string[], mode: g.label };
  });
  if (!evals.length) return evals;
  const by = (f: (e: GatewayEval) => number) => [...evals].sort((x, y) => f(x) - f(y))[0];
  by((e) => e.score).roles.push('Recommended');
  by((e) => e.km).roles.push('Closest');
  const hubs = evals.filter((e) => AIRPORT[e.code].size === 3);
  if (hubs.length) {
    const saver = [...hubs].sort((x, y) => x.fare - y.fare)[0];
    if (!saver.roles.includes('Recommended') || saver.fare < by((e) => e.fare).fare + 1) saver.roles.push('Price Saver Major Hub');
  }
  return evals.sort((x, y) => x.score - y.score);
}
