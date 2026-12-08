// Real, pre-filled search links. Never homepages.
import { AIRPORT } from '../data/airports';
import type { Cabin } from './types';

const KAYAK_CABIN: Record<Cabin, string> = { economy: '', premium: '/premium', business: '/business', first: '/first' };
const GF_CABIN: Record<Cabin, string> = { economy: '', premium: ' premium economy', business: ' business class', first: ' first class' };

export function googleFlights(from: string, to: string, depart: string, ret: string | undefined, cabin: Cabin, pax: number): string {
  const q = `Flights from ${from} to ${to} on ${depart}${ret ? ` through ${ret}` : ' one way'}${GF_CABIN[cabin]}${pax > 1 ? ` for ${pax} adults` : ''}`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}&curr=USD`;
}
export function kayak(from: string, to: string, depart: string, ret: string | undefined, cabin: Cabin, pax: number): string {
  return `https://www.kayak.com/flights/${from}-${to}/${depart}${ret ? '/' + ret : ''}${KAYAK_CABIN[cabin]}${pax > 1 ? `/${pax}adults` : ''}?sort=price_a`;
}
export function kayakMulti(segs: { from: string; to: string; date: string }[], cabin: Cabin, pax: number): string {
  return `https://www.kayak.com/flights/${segs.map((s) => `${s.from}-${s.to}/${s.date}`).join('/')}${KAYAK_CABIN[cabin]}${pax > 1 ? `/${pax}adults` : ''}?sort=price_a`;
}
export function groundLink(fromLabel: string, toLabel: string, mode: 'train' | 'bus' | 'drive' | 'transfer'): string {
  const travelmode = mode === 'drive' ? 'driving' : 'transit';
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(fromLabel)}&destination=${encodeURIComponent(toLabel)}&travelmode=${travelmode}`;
}
export function rome2rio(fromLabel: string, toLabel: string): string {
  const slug = (s: string) => encodeURIComponent(s.replace(/[,•]/g, ' ').trim().replace(/\s+/g, '-'));
  return `https://www.rome2rio.com/map/${slug(fromLabel)}/${slug(toLabel)}`;
}
export const airportQuery = (code: string) => `${AIRPORT[code]?.name ?? code} Airport ${code}`;

/**
 * Affiliate hook (off by default). Set VITE_AFFILIATE_LINK_TEMPLATE at build time to a partner-link
 * template containing {url}, e.g. a Travelpayouts tp.media redirect with your marker, and every
 * booking button is wrapped with it. Left unset, buttons go straight to the pre-filled search.
 */
export function affiliate(url: string): string {
  const tpl = (import.meta.env?.VITE_AFFILIATE_LINK_TEMPLATE as string | undefined) ?? '';
  return tpl.includes('{url}') ? tpl.replace('{url}', encodeURIComponent(url)) : url;
}
