import { useState } from 'react';
import { AIRPORT, airportLabel, tzOf } from '../data/airports';
import { CARRIER } from '../data/airlines';
import { fmtDateLong, fmtDuration } from '../engine/dates';
import { affiliate, kayak } from '../engine/links';
import { STRATEGY_LABEL, type Cabin, type Leg, type ScoredItinerary } from '../engine/types';
import { RouteMap } from './maps';

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

function clock(ms: number, code: string) {
  const a = AIRPORT[code];
  const d = new Date(ms + (a ? tzOf(a) : 0) * 3600e3);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function Timeline({ legs, label }: { legs: Leg[]; label: string }) {
  if (!legs.length) return null;
  const first = legs[0], last = legs[legs.length - 1];
  const total = last.departUtc + last.durationMin * 60e3 - first.departUtc;
  return (
    <div className="tl">
      <span className="tll">{label}</span>
      <div className="tlbar" aria-hidden>
        {legs.map((l, i) => {
          const left = ((l.departUtc - first.departUtc) / total) * 100;
          const width = Math.max(1.5, ((l.durationMin * 60e3) / total) * 100);
          return <span key={i} className={`seg ${l.kind}`} style={{ left: `${left}%`, width: `${Math.min(width, 100 - left)}%` }} title={l.kind} />;
        })}
      </div>
      <span className="tlx">
        {legs.filter((l) => l.kind === 'flight').map((l) => l.from).concat(legs.filter((l) => l.kind === 'flight').slice(-1).map((l) => l.to)).join(' → ')}
      </span>
    </div>
  );
}

function LegRow({ l }: { l: Leg }) {
  if (l.kind === 'stay') return <li className="leg stay"><span className="lt">Stopover</span><span>{l.note}. Not a layover: hotel on you, airfare unchanged.</span></li>;
  if (l.kind === 'ground') {
    return (
      <li className="leg ground">
        <span className="lt">{l.mode === 'drive' ? 'Drive' : l.mode === 'train' ? 'Train' : l.mode === 'bus' ? 'Bus' : 'Transfer'}</span>
        <span>{(l.fromLabel ?? l.from).replace(/ Airport ([A-Z]{3})$/, ' ($1)')} → {(l.toLabel ?? l.to).replace(/ Airport ([A-Z]{3})$/, ' ($1)')} · {fmtDuration(l.durationMin)}{l.note ? ` · ${l.note}` : ''}</span>
      </li>
    );
  }
  const arr = l.departUtc + l.durationMin * 60e3;
  return (
    <li className="leg flight">
      <span className="lt">{l.flightNo}</span>
      <span>
        <b>{clock(l.departUtc, l.from)}</b> {airportLabel(l.from)} → <b>{clock(arr, l.to)}</b> {airportLabel(l.to)}
        <em> · {fmtDuration(l.durationMin)} · {fmtDateLong(l.date)}</em>
      </span>
    </li>
  );
}

export function ResultCard({ it, cabin, pax, open, onToggle, dest, best, onVerify, verifyNote }: {
  onVerify?: () => void; verifyNote?: string;
  it: ScoredItinerary; cabin: Cabin; pax: number; open: boolean; onToggle: () => void;
  dest: { lat: number; lon: number; label: string }; best: boolean;
}) {
  const [tab, setTab] = useState<'recipe' | 'map'>('recipe');
  const sv = it.savingsVsBaseline;
  const layovers = (legs: Leg[]) => {
    const out: string[] = [];
    for (let i = 0; i < legs.length - 1; i++) {
      const a = legs[i], b = legs[i + 1];
      if (a.kind === 'flight' && b.kind === 'flight') out.push(`${fmtDuration((b.departUtc - a.departUtc - a.durationMin * 60e3) / 60e3)} in ${AIRPORT[a.to].city}${it.selfTransfer ? ' (self-transfer)' : ''}`);
    }
    return out;
  };
  const lays = [...layovers(it.out), ...layovers(it.back)];
  return (
    <article className={`card ${best ? 'best' : ''} ${open ? 'open' : ''}`}>
      <header className="ch" onClick={onToggle} role="button" tabIndex={0} aria-expanded={open} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onToggle())}>
        <div className="crank">{it.rank}</div>
        <div className="cmain">
          <div className="ctitle">
            <span className={`pill s-${it.strategy}`}>{STRATEGY_LABEL[it.strategy]}</span>
            <h3>{it.title}</h3>
          </div>
          <p className="csum">{it.summary}</p>
          <Timeline legs={it.out} label="Out" />
          {it.back.length > 0 && <Timeline legs={it.back} label="Back" />}
          <div className="badges">
            {it.badges.map((b) => <span key={b} className={`badge ${/Self|Skip/.test(b) ? 'risk' : /Nonstop|protected/.test(b) ? 'safe' : ''}`}>{b}</span>)}
            <span className="badge">{fmtDuration(it.travelMin)} door to door</span>
            {lays.length > 0 && <span className="badge">{lays.length === 1 ? `Layover ${lays[0]}` : `Longest layover ${fmtDuration(it.maxLayoverMin)}`}</span>}
          </div>
        </div>
        <div className="cprice">
          <span className={`src ${it.priceSource}`}>{it.priceSource === 'live' ? 'Live verified' : it.priceSource === 'recent' ? 'Recent real fare' : it.priceSource === 'mixed' ? 'Partly live' : 'Estimated'}</span>
          <strong>{money(it.total)}</strong>
          {pax > 1 ? <span className="pp">{money(it.perPerson)} per person · {pax} travellers</span> : <span className="pp">true total</span>}
          {sv !== null && sv > 0 && <span className="save">Save {money(sv)}</span>}
          {sv !== null && sv < 0 && <span className="more">{money(-sv)} more than cheapest standard fare</span>}
          {sv === 0 && it.strategy === 'baseline' && <span className="bench">Standard fare benchmark</span>}
          {sv === null && <span className="more">Savings hidden: price sources differ from the benchmark</span>}
          {onVerify && it.priceSource !== 'live' && <button className="verify" onClick={(e) => { e.stopPropagation(); onVerify(); }}>Verify live price</button>}
          {verifyNote && <span className="vnote" role="status">{verifyNote}</span>}
          <span className="chev" aria-hidden>{open ? '▴' : '▾'}</span>
        </div>
      </header>
      {open && (
        <div className="cbody">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'recipe'} onClick={() => setTab('recipe')}>Booking recipe</button>
            <button role="tab" aria-selected={tab === 'map'} onClick={() => setTab('map')}>Route map</button>
          </div>
          {tab === 'recipe' ? (
            <div className="recipe">
              <ol className="steps">
                {it.tickets.map((t, i) => (
                  <li key={i}>
                    <div>
                      <b>{t.kind === 'ground' ? 'Ground' : t.throwaway ? 'Book round trip (skip return)' : t.oneWay ? 'Book one-way' : 'Book'}</b>{' '}
                      {t.label}
                      {t.kind === 'flight' && <span className="muted"> · {t.departDate}{t.returnDate ? ` → ${t.returnDate}` : ''} · {cabin}{pax > 1 ? ` · ${pax} adults` : ''}</span>}
                    </div>
                    <div className="stepr">
                      <span className="num">{t.kind === 'ground' ? (t.perVehicle ? `${money(t.perVehicle)}/vehicle` : `${money(t.farePP)}/person`) : `${money(t.farePP)}/person`}</span>
                      <a href={t.kind === "flight" ? affiliate(t.url) : t.url} target="_blank" rel="noreferrer">{t.urlLabel} ↗</a>
                      {t.kind === 'flight' && t.urlLabel !== 'Kayak' && !t.throwaway && !t.urlLabel.includes('multi') && (
                        <a href={affiliate(kayak(t.fromCode, t.toCode, t.departDate, t.oneWay ? undefined : t.returnDate, cabin, pax))} target="_blank" rel="noreferrer">Kayak ↗</a>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
              <ul className="legs">
                {it.out.map((l, i) => <LegRow key={'o' + i} l={l} />)}
                {it.back.length > 0 && <li className="legsep">Return</li>}
                {it.back.map((l, i) => <LegRow key={'b' + i} l={l} />)}
              </ul>
              <table className="costs">
                <tbody>
                  <tr><td>Airfare{pax > 1 ? ` × ${pax}` : ''}</td><td>{money(it.airfare)}</td></tr>
                  <tr><td>Bags{it.bagDetail.length ? '' : ' (included for your luggage choice)'}</td><td>{money(it.bags)}</td></tr>
                  {it.bagDetail.map((b) => <tr key={b} className="sub"><td colSpan={2}>{b}</td></tr>)}
                  <tr><td>Ground transit (to/from airports, repositioning)</td><td>{money(it.ground)}</td></tr>
                  <tr className="tot"><td>True total</td><td>{money(it.total)}</td></tr>
                  <tr className="sub"><td>Time &amp; friction penalty used for ranking</td><td>+{money(it.penalty)}</td></tr>
                </tbody>
              </table>
              {it.risks.length > 0 && (
                <ul className="risks">
                  {it.risks.map((r) => <li key={r}>{r.replace(/https?:\/\/\S+/, '').trim()}{/https?:\/\//.test(r) && <> <a href={r.match(/https?:\/\/\S+/)![0]} target="_blank" rel="noreferrer">Program terms ↗</a></>}</li>)}
                </ul>
              )}
              {it.priceSource === 'recent' && <p className="fine">Recent real fares were seen by other travellers in the last few days; use Verify or the links for today's price.</p>}
              {it.priceSource === 'estimated' && <p className="fine">Prices are estimates from an offline fare model. Links open real, pre-filled searches so you can check today's fare before booking.{it.tickets.some((t) => t.carrier && CARRIER[t.carrier]?.kind === 'ulcc') ? ' Budget-carrier bag fees vary by route and booking channel.' : ''}</p>}
            </div>
          ) : (
            <RouteMap legs={[...it.out, ...it.back]} dest={dest} />
          )}
        </div>
      )}
    </article>
  );
}
