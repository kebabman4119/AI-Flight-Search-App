// Carrier reference data. Bag fees are per person, per direction, per ticket, in USD.
// They are realistic 2025–26 ballparks, not quotes: every card that uses them says "Estimated".
export type CarrierKind = 'legacy' | 'lcc' | 'ulcc';
export interface Carrier {
  code: string; name: string; kind: CarrierKind;
  hubs: string[];
  aliases?: string[];
  stopover?: { hub: string; maxNights: number; program: string; url: string };
}

export const CARRIERS: Carrier[] = [
  { code: 'AA', name: 'American Airlines', kind: 'legacy', hubs: ['DFW', 'CLT', 'MIA', 'PHL', 'ORD', 'PHX', 'DCA', 'JFK', 'LAX'], aliases: ['american'] },
  { code: 'UA', name: 'United Airlines', kind: 'legacy', hubs: ['EWR', 'IAD', 'ORD', 'DEN', 'IAH', 'SFO', 'LAX'], aliases: ['united'] },
  { code: 'DL', name: 'Delta Air Lines', kind: 'legacy', hubs: ['ATL', 'DTW', 'MSP', 'SLC', 'JFK', 'LAX', 'SEA', 'BOS'], aliases: ['delta'] },
  { code: 'AS', name: 'Alaska Airlines', kind: 'legacy', hubs: ['SEA', 'PDX', 'SFO', 'ANC', 'HNL'], aliases: ['alaska', 'hawaiian'] },
  { code: 'B6', name: 'JetBlue', kind: 'lcc', hubs: ['BOS', 'JFK', 'FLL', 'MCO'], aliases: ['jetblue', 'jet blue'] },
  { code: 'WN', name: 'Southwest Airlines', kind: 'lcc', hubs: ['DAL', 'MDW', 'BWI', 'LAS', 'DEN', 'PHX', 'HOU', 'OAK'], aliases: ['southwest'] },
  { code: 'NK', name: 'Spirit Airlines', kind: 'ulcc', hubs: ['FLL', 'LAS', 'MCO', 'DTW', 'ATL'], aliases: ['spirit'] },
  { code: 'F9', name: 'Frontier Airlines', kind: 'ulcc', hubs: ['DEN', 'MCO', 'LAS', 'PHL', 'ATL'], aliases: ['frontier'] },
  { code: 'G4', name: 'Allegiant Air', kind: 'ulcc', hubs: ['LAS', 'PIE', 'AVL'], aliases: ['allegiant'] },
  { code: 'AC', name: 'Air Canada', kind: 'legacy', hubs: ['YYZ', 'YUL', 'YVR', 'YYC'], aliases: ['air canada'] },
  { code: 'AM', name: 'Aeroméxico', kind: 'legacy', hubs: ['MEX'], aliases: ['aeromexico'] },
  { code: 'CM', name: 'Copa Airlines', kind: 'legacy', hubs: ['PTY'], aliases: ['copa'],
    stopover: { hub: 'PTY', maxNights: 3, program: 'Copa Panama Stopover', url: 'https://www.copaair.com/en-us/discover/panama-stopover/' } },
  { code: 'AV', name: 'Avianca', kind: 'legacy', hubs: ['BOG'], aliases: ['avianca'] },
  { code: 'LA', name: 'LATAM', kind: 'legacy', hubs: ['LIM', 'GRU', 'SCL'], aliases: ['latam'] },
  { code: 'BA', name: 'British Airways', kind: 'legacy', hubs: ['LHR', 'LGW'], aliases: ['british airways', 'ba'] },
  { code: 'VS', name: 'Virgin Atlantic', kind: 'legacy', hubs: ['LHR', 'MAN'], aliases: ['virgin'] },
  { code: 'EI', name: 'Aer Lingus', kind: 'legacy', hubs: ['DUB', 'SNN'], aliases: ['aer lingus'] },
  { code: 'FI', name: 'Icelandair', kind: 'legacy', hubs: ['KEF'], aliases: ['icelandair'],
    stopover: { hub: 'KEF', maxNights: 7, program: 'Icelandair Stopover', url: 'https://www.icelandair.com/flights/stopover/' } },
  { code: 'TP', name: 'TAP Air Portugal', kind: 'legacy', hubs: ['LIS', 'OPO'], aliases: ['tap'],
    stopover: { hub: 'LIS', maxNights: 10, program: 'TAP Portugal Stopover', url: 'https://www.flytap.com/en-us/stopover' } },
  { code: 'AF', name: 'Air France', kind: 'legacy', hubs: ['CDG', 'ORY'], aliases: ['air france'] },
  { code: 'KL', name: 'KLM', kind: 'legacy', hubs: ['AMS'], aliases: ['klm'] },
  { code: 'LH', name: 'Lufthansa', kind: 'legacy', hubs: ['FRA', 'MUC'], aliases: ['lufthansa'] },
  { code: 'LX', name: 'SWISS', kind: 'legacy', hubs: ['ZRH', 'GVA'], aliases: ['swiss'] },
  { code: 'OS', name: 'Austrian', kind: 'legacy', hubs: ['VIE'], aliases: ['austrian'] },
  { code: 'IB', name: 'Iberia', kind: 'legacy', hubs: ['MAD'], aliases: ['iberia'] },
  { code: 'AZ', name: 'ITA Airways', kind: 'legacy', hubs: ['FCO', 'LIN'], aliases: ['ita', 'alitalia'] },
  { code: 'SK', name: 'SAS', kind: 'legacy', hubs: ['CPH', 'ARN', 'OSL'], aliases: ['sas'] },
  { code: 'AY', name: 'Finnair', kind: 'legacy', hubs: ['HEL'], aliases: ['finnair'],
    stopover: { hub: 'HEL', maxNights: 5, program: 'Finnair Stopover', url: 'https://www.finnair.com/us-en/flights/stopover' } },
  { code: 'A3', name: 'Aegean', kind: 'legacy', hubs: ['ATH'], aliases: ['aegean'] },
  { code: 'TK', name: 'Turkish Airlines', kind: 'legacy', hubs: ['IST'], aliases: ['turkish'],
    stopover: { hub: 'IST', maxNights: 2, program: 'Turkish Airlines Stopover', url: 'https://www.turkishairlines.com/en-us/flights/stopover/' } },
  { code: 'EK', name: 'Emirates', kind: 'legacy', hubs: ['DXB'], aliases: ['emirates'],
    stopover: { hub: 'DXB', maxNights: 4, program: 'Emirates Dubai Stopover', url: 'https://www.emirates.com/us/english/plan-book/dubai-stopovers/' } },
  { code: 'QR', name: 'Qatar Airways', kind: 'legacy', hubs: ['DOH'], aliases: ['qatar'],
    stopover: { hub: 'DOH', maxNights: 4, program: 'Qatar Airways Stopover', url: 'https://www.qatarairways.com/en-us/offers/qatar-stopover.html' } },
  { code: 'EY', name: 'Etihad', kind: 'legacy', hubs: ['AUH'], aliases: ['etihad'] },
  { code: 'SQ', name: 'Singapore Airlines', kind: 'legacy', hubs: ['SIN'], aliases: ['singapore airlines'],
    stopover: { hub: 'SIN', maxNights: 3, program: 'Singapore Stopover Holiday', url: 'https://www.singaporeair.com/en_UK/us/plan-travel/packages/singapore-stopover-holiday/' } },
  { code: 'NH', name: 'ANA', kind: 'legacy', hubs: ['HND', 'NRT'], aliases: ['ana'] },
  { code: 'JL', name: 'Japan Airlines', kind: 'legacy', hubs: ['HND', 'NRT'], aliases: ['jal', 'japan airlines'] },
  { code: 'KE', name: 'Korean Air', kind: 'legacy', hubs: ['ICN'], aliases: ['korean'] },
  { code: 'CX', name: 'Cathay Pacific', kind: 'legacy', hubs: ['HKG'], aliases: ['cathay'] },
  { code: 'BR', name: 'EVA Air', kind: 'legacy', hubs: ['TPE'], aliases: ['eva'] },
  { code: 'TG', name: 'Thai Airways', kind: 'legacy', hubs: ['BKK'], aliases: ['thai'] },
  { code: 'QF', name: 'Qantas', kind: 'legacy', hubs: ['SYD', 'MEL'], aliases: ['qantas'] },
  { code: 'NZ', name: 'Air New Zealand', kind: 'legacy', hubs: ['AKL'], aliases: ['air new zealand'] },
  { code: 'FR', name: 'Ryanair', kind: 'ulcc', hubs: ['STN', 'DUB', 'BGY', 'CIA', 'BCN', 'MAD', 'LIS', 'PSA', 'BLQ', 'NAP', 'CTA', 'PMO', 'MAN', 'KRK', 'BUD', 'FAO', 'AGP', 'OPO', 'MRS', 'BOD', 'SVQ', 'PMI'], aliases: ['ryanair'] },
  { code: 'U2', name: 'easyJet', kind: 'ulcc', hubs: ['LGW', 'GVA', 'BSL', 'ORY', 'NCE', 'LYS', 'MXP', 'BER', 'EDI', 'MAN', 'NAP', 'AMS', 'LIS', 'PRG', 'VCE'], aliases: ['easyjet', 'easy jet'] },
  { code: 'W6', name: 'Wizz Air', kind: 'ulcc', hubs: ['BUD', 'WAW', 'KRK', 'FCO', 'VIE', 'LGW', 'ATH', 'BGY'], aliases: ['wizz'] },
  { code: 'VY', name: 'Vueling', kind: 'ulcc', hubs: ['BCN', 'MAD', 'FCO', 'ORY', 'BIO', 'SVQ', 'AGP', 'PMI'], aliases: ['vueling'] },
  { code: 'DY', name: 'Norwegian', kind: 'lcc', hubs: ['OSL', 'CPH', 'ARN', 'HEL'], aliases: ['norwegian'] },
  { code: 'N0', name: 'Norse Atlantic', kind: 'lcc', hubs: ['OSL', 'LGW', 'CDG', 'FCO', 'ATH', 'BER', 'JFK', 'LAX', 'MCO', 'MIA', 'BOS'], aliases: ['norse'] },
  { code: 'AK', name: 'AirAsia', kind: 'ulcc', hubs: ['KUL', 'BKK', 'DPS', 'MNL', 'CGK', 'HKT', 'SGN'], aliases: ['airasia', 'air asia'] },
  { code: 'TR', name: 'Scoot', kind: 'ulcc', hubs: ['SIN'], aliases: ['scoot'] },
  { code: 'VB', name: 'Viva Aerobus', kind: 'ulcc', hubs: ['MEX', 'CUN'], aliases: ['viva aerobus', 'viva'] },
  { code: 'Y4', name: 'Volaris', kind: 'ulcc', hubs: ['MEX', 'CUN', 'SJD', 'PVR'], aliases: ['volaris'] },
];
export const CARRIER: Record<string, Carrier> = Object.fromEntries(CARRIERS.map((c) => [c.code, c]));

export const FLAG_CARRIER: Record<string, string> = {
  US: 'UA', CA: 'AC', MX: 'AM', PA: 'CM', CO: 'AV', PE: 'LA', BR: 'LA', AR: 'LA', CL: 'LA', GB: 'BA', IE: 'EI',
  IS: 'FI', FR: 'AF', NL: 'KL', BE: 'LH', DE: 'LH', CH: 'LX', AT: 'OS', CZ: 'LH', HU: 'LH', PL: 'LH', DK: 'SK',
  SE: 'SK', NO: 'SK', FI: 'AY', ES: 'IB', PT: 'TP', IT: 'AZ', GR: 'A3', SI: 'LH', HR: 'LH', TR: 'TK', AE: 'EK',
  QA: 'QR', IL: 'TK', EG: 'TK', MA: 'AF', ZA: 'QR', KE: 'QR', JP: 'NH', KR: 'KE', CN: 'CX', HK: 'CX', TW: 'BR',
  TH: 'TG', SG: 'SQ', MY: 'SQ', ID: 'SQ', PH: 'CX', VN: 'CX', IN: 'EK', MV: 'QR', AU: 'QF', NZ: 'NZ', FJ: 'NZ',
  PF: 'AF', BS: 'AA', JM: 'AA', DO: 'B6', AW: 'AA', BQ: 'UA', CW: 'AA', BB: 'AA', HN: 'UA', BZ: 'UA', CR: 'AA',
};

/** Per person, per direction fee for the chosen luggage on one ticket. */
export function bagFee(carrierCode: string, luggage: 'personal' | 'carryon' | 'checked', longHaul: boolean, intraEurope: boolean): number {
  const c = CARRIER[carrierCode];
  const kind = c?.kind ?? 'legacy';
  if (luggage === 'personal') return 0;
  if (kind === 'ulcc') {
    if (intraEurope || ['AK', 'TR', 'VB', 'Y4'].includes(carrierCode)) return luggage === 'carryon' ? 28 : 42;
    return luggage === 'carryon' ? 62 : 55; // Spirit / Frontier / Allegiant ballparks
  }
  if (kind === 'lcc') {
    if (carrierCode === 'N0') return luggage === 'carryon' ? 45 : 70;
    if (carrierCode === 'DY') return luggage === 'carryon' ? 0 : 40;
    return luggage === 'carryon' ? 0 : 35; // JetBlue / Southwest first checked bag
  }
  // Legacy carriers
  if (luggage === 'carryon') return 0;
  if (longHaul) return 0;            // first checked bag usually included on long-haul economy (not basic)
  if (intraEurope) return 35;
  return 40;                          // US domestic first checked bag
}
