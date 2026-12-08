export interface Airport {
  code: string; name: string; city: string; region?: string; cc: string;
  lat: number; lon: number; size: 1 | 2 | 3; ulcc: boolean; fortress?: string;
}

export type Tier = 1 | 2 | 3 | 4;
export type Luggage = 'personal' | 'carryon' | 'checked';
export type TripType = 'roundtrip' | 'oneway' | 'openjaw';
export type Cabin = 'economy' | 'premium' | 'business' | 'first';
export type DateMode = 'specific' | 'month' | 'anytime';
/** estimated = offline model; recent = real fare seen recently (Travelpayouts cache); live = verified now (SerpApi / Google Flights). */
export type PriceSource = 'estimated' | 'recent' | 'live';

export type StrategyId =
  | 'baseline' | 'ground' | 'interline' | 'stopover' | 'openjaw' | 'disposable';

export const STRATEGY_LABEL: Record<StrategyId, string> = {
  baseline: 'Standard ticket',
  ground: 'Ground repositioning',
  interline: 'Virtual interlining',
  stopover: 'Free stopover',
  openjaw: 'Open-jaw circuit',
  disposable: 'Disposable return',
};

/** The tier at which each strategy first becomes eligible. */
export const STRATEGY_MIN_TIER: Record<StrategyId, Tier> = {
  baseline: 1, ground: 2, stopover: 2, openjaw: 2, interline: 3, disposable: 4,
};

export interface Party { adults: number; label: string }

export interface DatePlan {
  mode: DateMode;
  depart?: string;      // YYYY-MM-DD (specific)
  ret?: string;         // YYYY-MM-DD (specific, round trip)
  month?: string;       // YYYY-MM (flexible month)
  nights: number;       // trip length for month/anytime
}

/** What the user is asking for, after parsing + refinements. */
export interface TripRequest {
  originCode: string;
  originOverridden: boolean;
  destination: Destination;
  dates: DatePlan;
  tripType: TripType;
  cabin: Cabin;
  party: Party;
  excludeAirlines: string[];   // carrier codes, or 'ULCC' / 'REGIONAL'
  nonstopOnly: boolean;
}

export interface Destination {
  label: string;               // e.g. "Yellowstone National Park"
  kind: 'airport' | 'city' | 'landmark' | 'park' | 'region' | 'address' | 'theme';
  lat: number; lon: number;
  cc?: string;
  gateways: string[];          // candidate arrival airports, best guesses
  openJawPair?: [string, string]; // natural in/out gateways for regions
  themeOptions?: ThemeOption[];   // for vague/thematic asks
  note?: string;               // e.g. "Interpreted 'Via Roma' as a street in Florence"
}

export interface ThemeOption { id: string; label: string; lat: number; lon: number; cc: string; gateways: string[]; why: string }

export interface Leg {
  kind: 'flight' | 'ground' | 'stay';
  from: string; to: string;       // airport codes (or place labels for ground ends)
  fromLabel?: string; toLabel?: string;
  departUtc: number;              // epoch ms (UTC)
  durationMin: number;
  carrier?: string;               // airline code
  flightNo?: string;
  mode?: 'train' | 'bus' | 'drive' | 'transfer';
  ticket?: number;                // ticket index
  note?: string;
  date: string;                   // YYYY-MM-DD local departure date
}

export interface Ticket {
  id: number;
  kind: 'flight' | 'ground';
  label: string;
  carrier?: string;
  fromCode: string; toCode: string;   // as ticketed
  oneWay: boolean;
  departDate: string; returnDate?: string;
  farePP: number;                     // per person airfare or per person ground fare
  perVehicle?: number;                // drive cost per vehicle (shared)
  source: PriceSource;
  url: string;
  urlLabel: string;
  directions: 1 | 2;                  // how many flown directions (bag fees multiply)
  throwaway?: boolean;                // disposable return ticket
}

export interface Itinerary {
  id: string;
  strategy: StrategyId;
  strategies: StrategyId[];         // combined strategies (e.g. ground + interline)
  title: string;
  summary: string;
  out: Leg[];
  back: Leg[];
  tickets: Ticket[];
  arrivalGateway: string;
  departGateway: string;            // for return (open-jaw differs)
  originUsed: string;
  stopsOut: number;
  nonstop: boolean;
  maxLayoverMin: number;            // transit layovers only (stopovers excluded)
  selfTransfer: boolean;
  stopoverDays: number;
  minTier: Tier;
  risks: string[];
  departDate: string; returnDate?: string;
}

export interface ScoredItinerary extends Itinerary {
  airfare: number; bags: number; ground: number; total: number; perPerson: number;
  travelMin: number; extraMin: number; penalty: number; score: number;
  savingsVsBaseline: number | null;
  priceSource: PriceSource | 'mixed';
  badges: string[];
  rank?: number;
  bagDetail: string[];
}
