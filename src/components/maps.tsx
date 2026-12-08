import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import { useEffect, useMemo, useRef, useState } from 'react';
import land110 from 'world-atlas/land-110m.json';
import { AIRPORT, airportLabel } from '../data/airports';
import type { Leg } from '../engine/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const LAND = feature(land110 as any, (land110 as any).objects.land) as any;
const GRAT = geoGraticule10();

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 600, h: 300 });
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.max(240, e.contentRect.width), h: Math.max(180, e.contentRect.height) }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

interface Stop { lon: number; lat: number; label: string; code?: string }

/** Per-route map: great-circle flight arcs, dashed ground segments, numbered stops. */
export function RouteMap({ legs, dest }: { legs: Leg[]; dest?: { lat: number; lon: number; label: string } }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const geo = useMemo(() => {
    const stops: Stop[] = [];
    const segs: { kind: Leg['kind']; a: [number, number]; b: [number, number] }[] = [];
    const pt = (code: string, label?: string): Stop | null => {
      const a = AIRPORT[code];
      if (a) return { lon: a.lon, lat: a.lat, label: airportLabel(code), code };
      if (dest && label) return { lon: dest.lon, lat: dest.lat, label };
      return null;
    };
    for (const l of legs) {
      if (l.kind === 'stay') continue;
      const a = pt(l.from, l.fromLabel), b = pt(l.to, l.toLabel);
      if (!a || !b) continue;
      const push = (s: Stop) => { if (!stops.some((x) => Math.abs(x.lon - s.lon) < 0.01 && Math.abs(x.lat - s.lat) < 0.01)) stops.push(s); };
      push(a); push(b);
      segs.push({ kind: l.kind, a: [a.lon, a.lat], b: [b.lon, b.lat] });
    }
    return { stops, segs };
  }, [legs, dest]);

  const { path, proj } = useMemo(() => {
    const proj = geoNaturalEarth1();
    const mp = { type: 'MultiPoint' as const, coordinates: geo.stops.map((s) => [s.lon, s.lat]) };
    if (geo.stops.length) proj.fitExtent([[40, 30], [w - 40, h - 30]], mp as never);
    // Avoid absurd zoom on short hops
    if (proj.scale() > 9000) proj.scale(9000);
    return { path: geoPath(proj), proj };
  }, [geo, w, h]);

  return (
    <div className="map" ref={ref} aria-label="Route map">
      <svg width={w} height={h} role="img">
        <path d={path(GRAT) ?? ''} className="grat" />
        <path d={path(LAND) ?? ''} className="land" />
        {geo.segs.map((s, i) => (
          <path key={i} className={s.kind === 'ground' ? 'arc ground' : 'arc'} d={path({ type: 'LineString', coordinates: [s.a, s.b] }) ?? ''} />
        ))}
        {geo.stops.map((s, i) => {
          const p = proj([s.lon, s.lat]);
          if (!p) return null;
          const right = p[0] < w * 0.62;
          return (
            <g key={i} transform={`translate(${p[0]},${p[1]})`}>
              <circle r={10} className="stop" />
              <text className="stopn" textAnchor="middle" dy="4">{i + 1}</text>
              <text className="stopl" x={right ? 15 : -15} dy="4" textAnchor={right ? 'start' : 'end'}>{s.code ?? s.label.slice(0, 28)}</text>
            </g>
          );
        })}
      </svg>
      <ol className="maplegend">
        {geo.stops.map((s, i) => <li key={i}><b>{i + 1}</b> {s.label}</li>)}
      </ol>
    </div>
  );
}

export interface Deal { code: string; fare: number; depart: string; ret: string }

/** Global "Explore deals" map from the hometown. */
export function ExploreMap({ home, deals, onPick }: { home: string; deals: Deal[]; onPick: (d: Deal) => void }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const [hover, setHover] = useState<string | null>(null);
  const { path, proj } = useMemo(() => {
    const proj = geoNaturalEarth1().fitExtent([[8, 8], [w - 8, h - 8]], { type: 'Sphere' } as never);
    return { path: geoPath(proj), proj };
  }, [w, h]);
  const H = AIRPORT[home];
  const max = Math.max(...deals.map((d) => d.fare)), min = Math.min(...deals.map((d) => d.fare));
  const cheap = new Set(deals.slice(0, 8).map((d) => d.code));
  const labelled = new Set(deals.slice(0, 4).map((d) => d.code));
  return (
    <div className="map explore" ref={ref}>
      <svg width={w} height={h} role="img" aria-label={`Deals from ${airportLabel(home)}`}>
        <path d={path({ type: 'Sphere' } as never) ?? ''} className="sphere" />
        <path d={path(GRAT) ?? ''} className="grat" />
        <path d={path(LAND) ?? ''} className="land" />
        {deals.map((d) => {
          const a = AIRPORT[d.code];
          return <path key={d.code} className={`arc deal ${cheap.has(d.code) ? 'hot' : ''} ${hover === d.code ? 'on' : ''}`} d={path({ type: 'LineString', coordinates: [[H.lon, H.lat], [a.lon, a.lat]] }) ?? ''} />;
        })}
        {deals.map((d) => {
          const a = AIRPORT[d.code];
          const p = proj([a.lon, a.lat]);
          if (!p) return null;
          const t = (d.fare - min) / Math.max(1, max - min);
          return (
            <g key={d.code} transform={`translate(${p[0]},${p[1]})`} className="dealpt" onMouseEnter={() => setHover(d.code)} onMouseLeave={() => setHover(null)}
              onClick={() => onPick(d)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onPick(d)} aria-label={`${airportLabel(d.code)} from $${d.fare}`}>
              <circle r={cheap.has(d.code) ? 7 : 4.5} style={{ opacity: 1 - t * 0.55 }} className={cheap.has(d.code) ? 'hot' : ''} />
              {(labelled.has(d.code) || hover === d.code) && w > 520 && (
                <text x={9} dy={4} className="deall">{a.city} ${d.fare}</text>
              )}
            </g>
          );
        })}
        {(() => { const p = proj([H.lon, H.lat]); return p ? <g transform={`translate(${p[0]},${p[1]})`}><circle r={7} className="homept" /></g> : null; })()}
      </svg>
    </div>
  );
}
