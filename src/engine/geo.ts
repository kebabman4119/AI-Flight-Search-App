import { AIRPORT, AIRPORTS, CONTINENT } from '../data/airports';
import type { Airport } from './types';

export function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLon = (b.lon - a.lon) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const kmCodes = (a: string, b: string) => km(AIRPORT[a], AIRPORT[b]);
export const continentOf = (a: Airport) => CONTINENT[a.cc] ?? 'NA';

/** Deterministic pseudo-random in [0,1) from a string (FNV-1a). Keeps estimates stable across reloads. */
export function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}

export function nearbyAirports(p: { lat: number; lon: number }, maxKm: number): { a: Airport; d: number }[] {
  return AIRPORTS.map((a) => ({ a, d: km(p, a) })).filter((x) => x.d <= maxKm).sort((x, y) => x.d - y.d);
}

const RAIL_US = new Set(['MA', 'RI', 'CT', 'NY', 'NJ', 'PA', 'DE', 'MD', 'DC', 'VA', 'NH', 'ME']);
const RAIL_CC = new Set(['GB', 'FR', 'NL', 'BE', 'DE', 'CH', 'AT', 'CZ', 'HU', 'PL', 'DK', 'SE', 'NO', 'FI', 'ES', 'PT', 'IT', 'SI', 'HR', 'JP', 'KR', 'CN', 'TW']);

export interface GroundOption {
  mode: 'train' | 'bus' | 'drive' | 'transfer';
  minutes: number; perPerson: number; perVehicle: number; km: number; label: string;
}

/** Realistic ground-transfer estimate between two points (per direction). */
export function groundBetween(
  a: { lat: number; lon: number; cc: string; region?: string },
  b: { lat: number; lon: number; cc: string; region?: string },
): GroundOption {
  const d = km(a, b) * 1.25; // road/rail detour factor
  const railOk = a.cc === b.cc && (RAIL_CC.has(a.cc) || (a.cc === 'US' && RAIL_US.has(a.region ?? '') && RAIL_US.has(b.region ?? '')));
  if (d < 45) return { mode: 'transfer', minutes: Math.round(25 + d * 1.3), perPerson: Math.round(8 + d * 0.35), perVehicle: 0, km: d, label: 'Transit / shuttle' };
  if (railOk && d < 700) {
    const us = a.cc === 'US';
    return { mode: 'train', minutes: Math.round(35 + d / (us ? 85 : 120) * 60), perPerson: Math.round((us ? 18 : 12) + d * (us ? 0.2 : 0.13)), perVehicle: 0, km: d, label: us ? 'Amtrak / regional rail' : 'Train' };
  }
  if (d < 320 && a.cc === b.cc) {
    return { mode: 'bus', minutes: Math.round(30 + d / 70 * 60), perPerson: Math.round(10 + d * 0.08), perVehicle: 0, km: d, label: 'Coach bus' };
  }
  // Drive or rental car: fuel + tolls + share of rental day, shared by up to 5 travellers.
  return { mode: 'drive', minutes: Math.round(15 + d / 85 * 60), perPerson: 0, perVehicle: Math.round(25 + d * 0.32), km: d, label: 'Drive / rental car' };
}
