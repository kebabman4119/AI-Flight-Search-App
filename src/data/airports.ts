// Airport reference data (offline). size: 3 = major hub, 2 = mid, 1 = small/regional.
// flags: u = ultra-low-cost carrier presence, f<XX> = fortress hub dominated by carrier XX.
import type { Airport } from '../engine/types';

const RAW = `
BOS|Boston Logan|Boston|MA|US|42.364|-71.005|3|u fB6
PVD|T.F. Green|Providence|RI|US|41.724|-71.428|1|u
MHT|Manchester-Boston|Manchester|NH|US|42.933|-71.436|1|
BDL|Bradley|Hartford|CT|US|41.939|-72.683|2|u
PWM|Portland Jetport|Portland|ME|US|43.646|-70.309|1|
BTV|Burlington Intl|Burlington|VT|US|44.472|-73.153|1|
ALB|Albany Intl|Albany|NY|US|42.748|-73.802|1|
JFK|John F. Kennedy|New York|NY|US|40.641|-73.778|3|
LGA|LaGuardia|New York|NY|US|40.777|-73.872|3|u
EWR|Newark Liberty|Newark|NJ|US|40.690|-74.175|3|u fUA
HPN|Westchester County|White Plains|NY|US|41.067|-73.708|1|
ISP|Long Island MacArthur|Islip|NY|US|40.795|-73.100|1|
PHL|Philadelphia Intl|Philadelphia|PA|US|39.874|-75.243|3|u fAA
BWI|Baltimore/Washington|Baltimore|MD|US|39.177|-76.668|3|u
DCA|Reagan National|Washington|DC|US|38.852|-77.038|3|
IAD|Dulles Intl|Washington|DC|US|38.953|-77.456|3|fUA
RIC|Richmond Intl|Richmond|VA|US|37.505|-77.320|1|
ORF|Norfolk Intl|Norfolk|VA|US|36.895|-76.201|1|
RDU|Raleigh-Durham|Raleigh|NC|US|35.878|-78.787|2|
CLT|Charlotte Douglas|Charlotte|NC|US|35.214|-80.943|3|fAA
ATL|Hartsfield-Jackson|Atlanta|GA|US|33.641|-84.428|3|u fDL
SAV|Savannah/Hilton Head|Savannah|GA|US|32.128|-81.202|1|
CHS|Charleston Intl|Charleston|SC|US|32.899|-80.040|1|
MCO|Orlando Intl|Orlando|FL|US|28.431|-81.308|3|u
TPA|Tampa Intl|Tampa|FL|US|27.976|-82.533|2|u
FLL|Fort Lauderdale-Hollywood|Fort Lauderdale|FL|US|26.072|-80.153|3|u
MIA|Miami Intl|Miami|FL|US|25.796|-80.287|3|fAA
PBI|Palm Beach Intl|West Palm Beach|FL|US|26.683|-80.096|1|
RSW|Southwest Florida|Fort Myers|FL|US|26.536|-81.755|2|u
EYW|Key West Intl|Key West|FL|US|24.556|-81.760|1|
JAX|Jacksonville Intl|Jacksonville|FL|US|30.494|-81.688|1|
MSY|Louis Armstrong|New Orleans|LA|US|29.993|-90.258|2|u
BNA|Nashville Intl|Nashville|TN|US|36.124|-86.678|2|u
TYS|McGhee Tyson|Knoxville|TN|US|35.811|-83.994|1|
AVL|Asheville Regional|Asheville|NC|US|35.436|-82.542|1|u
BGR|Bangor Intl|Bangor|ME|US|44.807|-68.828|1|
MEM|Memphis Intl|Memphis|TN|US|35.042|-89.977|1|
SDF|Louisville Muhammad Ali|Louisville|KY|US|38.174|-85.736|1|
IND|Indianapolis Intl|Indianapolis|IN|US|39.717|-86.294|2|
CMH|John Glenn Columbus|Columbus|OH|US|39.998|-82.892|2|
CLE|Cleveland Hopkins|Cleveland|OH|US|41.412|-81.850|2|u
PIT|Pittsburgh Intl|Pittsburgh|PA|US|40.492|-80.233|2|
DTW|Detroit Metro|Detroit|MI|US|42.212|-83.353|3|u fDL
GRR|Gerald R. Ford|Grand Rapids|MI|US|42.881|-85.523|1|
ORD|O'Hare Intl|Chicago|IL|US|41.974|-87.907|3|u
MDW|Midway Intl|Chicago|IL|US|41.786|-87.752|2|
MKE|Milwaukee Mitchell|Milwaukee|WI|US|42.947|-87.897|1|
MSN|Dane County|Madison|WI|US|43.140|-89.338|1|
MSP|Minneapolis-St Paul|Minneapolis|MN|US|44.885|-93.222|3|fDL
STL|St. Louis Lambert|St. Louis|MO|US|38.749|-90.370|2|
MCI|Kansas City Intl|Kansas City|MO|US|39.298|-94.714|2|
OMA|Eppley Airfield|Omaha|NE|US|41.303|-95.894|1|
DSM|Des Moines Intl|Des Moines|IA|US|41.534|-93.663|1|
DEN|Denver Intl|Denver|CO|US|39.856|-104.674|3|u
COS|Colorado Springs|Colorado Springs|CO|US|38.806|-104.701|1|
EGE|Eagle County|Vail|CO|US|39.643|-106.918|1|
SLC|Salt Lake City Intl|Salt Lake City|UT|US|40.790|-111.979|3|fDL
BOI|Boise Airport|Boise|ID|US|43.564|-116.223|1|
IDA|Idaho Falls Regional|Idaho Falls|ID|US|43.515|-112.071|1|
BZN|Bozeman Yellowstone|Bozeman|MT|US|45.777|-111.153|1|
WYS|Yellowstone Airport|West Yellowstone|MT|US|44.688|-111.118|1|
BIL|Billings Logan|Billings|MT|US|45.808|-108.543|1|
FCA|Glacier Park Intl|Kalispell|MT|US|48.310|-114.256|1|
MSO|Missoula Montana|Missoula|MT|US|46.916|-114.091|1|
JAC|Jackson Hole|Jackson|WY|US|43.607|-110.738|1|
COD|Yellowstone Regional|Cody|WY|US|44.520|-109.024|1|
PHX|Sky Harbor|Phoenix|AZ|US|33.437|-112.008|3|u
TUS|Tucson Intl|Tucson|AZ|US|32.116|-110.941|1|
FLG|Flagstaff Pulliam|Flagstaff|AZ|US|35.138|-111.671|1|
ABQ|Albuquerque Sunport|Albuquerque|NM|US|35.040|-106.609|1|
LAS|Harry Reid|Las Vegas|NV|US|36.084|-115.154|3|u
RNO|Reno-Tahoe|Reno|NV|US|39.499|-119.768|1|
SFO|San Francisco Intl|San Francisco|CA|US|37.621|-122.379|3|fUA
OAK|Oakland Intl|Oakland|CA|US|37.712|-122.220|2|u
SJC|San Jose Mineta|San Jose|CA|US|37.363|-121.929|2|
SMF|Sacramento Intl|Sacramento|CA|US|38.695|-121.591|2|
FAT|Fresno Yosemite|Fresno|CA|US|36.776|-119.718|1|
MRY|Monterey Regional|Monterey|CA|US|36.587|-121.843|1|
SBA|Santa Barbara|Santa Barbara|CA|US|34.426|-119.840|1|
LAX|Los Angeles Intl|Los Angeles|CA|US|33.942|-118.408|3|u
BUR|Hollywood Burbank|Burbank|CA|US|34.198|-118.358|1|
LGB|Long Beach|Long Beach|CA|US|33.818|-118.152|1|
SNA|John Wayne|Santa Ana|CA|US|33.676|-117.868|2|
ONT|Ontario Intl|Ontario|CA|US|34.056|-117.601|1|u
PSP|Palm Springs Intl|Palm Springs|CA|US|33.830|-116.507|1|
SAN|San Diego Intl|San Diego|CA|US|32.734|-117.190|2|
SEA|Seattle-Tacoma|Seattle|WA|US|47.450|-122.309|3|fAS
GEG|Spokane Intl|Spokane|WA|US|47.620|-117.534|1|
PDX|Portland Intl|Portland|OR|US|45.589|-122.597|2|
ANC|Ted Stevens|Anchorage|AK|US|61.174|-149.996|2|
HNL|Daniel K. Inouye|Honolulu|HI|US|21.319|-157.922|3|
OGG|Kahului|Maui|HI|US|20.898|-156.430|2|
KOA|Kona Intl|Kona|HI|US|19.739|-156.046|1|
LIH|Lihue|Kauai|HI|US|21.976|-159.339|1|
AUS|Austin-Bergstrom|Austin|TX|US|30.197|-97.666|2|u
DFW|Dallas/Fort Worth|Dallas|TX|US|32.900|-97.040|3|fAA
DAL|Dallas Love Field|Dallas|TX|US|32.847|-96.852|2|
IAH|George Bush Intercontinental|Houston|TX|US|29.990|-95.337|3|fUA
HOU|William P. Hobby|Houston|TX|US|29.646|-95.279|2|
SAT|San Antonio Intl|San Antonio|TX|US|29.534|-98.470|2|
ELP|El Paso Intl|El Paso|TX|US|31.807|-106.378|1|
OKC|Will Rogers|Oklahoma City|OK|US|35.393|-97.601|1|
YYZ|Toronto Pearson|Toronto|ON|CA|43.677|-79.630|3|
YUL|Montréal-Trudeau|Montreal|QC|CA|45.470|-73.741|3|
YVR|Vancouver Intl|Vancouver|BC|CA|49.195|-123.184|3|
YYC|Calgary Intl|Calgary|AB|CA|51.131|-114.011|2|
CUN|Cancún Intl|Cancún||MX|21.037|-86.877|3|u
CZM|Cozumel Intl|Cozumel||MX|20.511|-86.926|1|
SJD|Los Cabos Intl|Los Cabos||MX|23.152|-109.721|2|
PVR|Puerto Vallarta|Puerto Vallarta||MX|20.680|-105.254|2|
MEX|Mexico City Intl|Mexico City||MX|19.436|-99.072|3|
SJU|Luis Muñoz Marín|San Juan|PR|US|18.439|-66.002|2|u
STT|Cyril E. King|St. Thomas|VI|US|18.337|-64.973|1|
NAS|Lynden Pindling|Nassau||BS|25.039|-77.466|2|
MBJ|Sangster Intl|Montego Bay||JM|18.504|-77.913|2|
PUJ|Punta Cana Intl|Punta Cana||DO|18.567|-68.363|2|u
AUA|Queen Beatrix|Oranjestad||AW|12.501|-70.015|2|
BON|Flamingo Intl|Kralendijk||BQ|12.131|-68.268|1|
CUR|Curaçao Intl|Willemstad||CW|12.189|-68.960|1|
BGI|Grantley Adams|Bridgetown||BB|13.075|-59.493|1|
RTB|Juan Manuel Gálvez|Roatán||HN|16.317|-86.523|1|
BZE|Philip Goldson|Belize City||BZ|17.539|-88.308|1|
LIR|Guanacaste|Liberia||CR|10.593|-85.544|2|
SJO|Juan Santamaría|San José||CR|9.994|-84.209|2|
PTY|Tocumen Intl|Panama City||PA|9.071|-79.383|3|
BOG|El Dorado|Bogotá||CO|4.702|-74.147|3|
LIM|Jorge Chávez|Lima||PE|-12.022|-77.114|3|
CUZ|Alejandro Velasco Astete|Cusco||PE|-13.536|-71.939|1|
GRU|Guarulhos|São Paulo||BR|-23.432|-46.469|3|
GIG|Galeão|Rio de Janeiro||BR|-22.810|-43.251|3|
EZE|Ministro Pistarini|Buenos Aires||AR|-34.822|-58.536|3|
SCL|Arturo Merino Benítez|Santiago||CL|-33.393|-70.786|3|
LHR|Heathrow|London||GB|51.470|-0.454|3|
LGW|Gatwick|London||GB|51.153|-0.182|3|u
STN|Stansted|London||GB|51.886|0.235|2|u
MAN|Manchester|Manchester||GB|53.354|-2.275|2|u
EDI|Edinburgh|Edinburgh||GB|55.950|-3.373|2|u
DUB|Dublin|Dublin||IE|53.421|-6.270|3|u
SNN|Shannon|Shannon||IE|52.702|-8.925|1|
KEF|Keflavík|Reykjavík||IS|63.985|-22.606|2|
CDG|Charles de Gaulle|Paris||FR|49.010|2.548|3|
ORY|Orly|Paris||FR|48.723|2.379|2|u
NCE|Côte d'Azur|Nice||FR|43.658|7.216|2|u
LYS|Saint-Exupéry|Lyon||FR|45.726|5.091|2|u
MRS|Marseille Provence|Marseille||FR|43.437|5.215|2|u
BOD|Bordeaux-Mérignac|Bordeaux||FR|44.828|-0.716|2|u
AMS|Schiphol|Amsterdam||NL|52.310|4.768|3|
BRU|Brussels|Brussels||BE|50.901|4.484|3|
FRA|Frankfurt|Frankfurt||DE|50.038|8.562|3|
MUC|Munich|Munich||DE|48.354|11.786|3|
BER|Brandenburg|Berlin||DE|52.366|13.503|3|u
HAM|Hamburg|Hamburg||DE|53.630|9.988|2|u
ZRH|Zürich|Zurich||CH|47.458|8.555|3|
GVA|Geneva|Geneva||CH|46.238|6.109|2|u
BSL|EuroAirport Basel|Basel||CH|47.590|7.529|2|u
VIE|Vienna Intl|Vienna||AT|48.110|16.570|3|u
SZG|Salzburg|Salzburg||AT|47.794|13.004|1|
INN|Innsbruck|Innsbruck||AT|47.260|11.344|1|
PRG|Václav Havel|Prague||CZ|50.101|14.260|2|u
BUD|Ferenc Liszt|Budapest||HU|47.437|19.256|2|u
WAW|Chopin|Warsaw||PL|52.166|20.967|2|u
KRK|John Paul II|Kraków||PL|50.078|19.785|2|u
CPH|Copenhagen|Copenhagen||DK|55.618|12.656|3|u
ARN|Arlanda|Stockholm||SE|59.652|17.919|3|
OSL|Gardermoen|Oslo||NO|60.194|11.100|3|u
HEL|Helsinki-Vantaa|Helsinki||FI|60.317|24.963|3|
MAD|Barajas|Madrid||ES|40.472|-3.561|3|u
BCN|El Prat|Barcelona||ES|41.297|2.078|3|u
AGP|Málaga|Málaga||ES|36.675|-4.499|2|u
SVQ|Seville|Seville||ES|37.418|-5.893|2|u
BIO|Bilbao|Bilbao||ES|43.301|-2.911|2|u
PMI|Palma de Mallorca|Palma||ES|39.552|2.739|2|u
LIS|Humberto Delgado|Lisbon||PT|38.774|-9.134|3|u
OPO|Francisco Sá Carneiro|Porto||PT|41.248|-8.681|2|u
FAO|Faro|Faro||PT|37.017|-7.966|2|u
FCO|Fiumicino|Rome||IT|41.800|12.239|3|u
CIA|Ciampino|Rome||IT|41.799|12.595|1|u
MXP|Malpensa|Milan||IT|45.630|8.723|3|u
LIN|Linate|Milan||IT|45.445|9.277|2|
BGY|Bergamo Orio al Serio|Bergamo||IT|45.669|9.700|2|u
VCE|Marco Polo|Venice||IT|45.505|12.352|2|u
FLR|Amerigo Vespucci|Florence||IT|43.810|11.205|1|
PSA|Galileo Galilei|Pisa||IT|43.684|10.393|2|u
BLQ|Guglielmo Marconi|Bologna||IT|44.535|11.289|2|u
NAP|Capodichino|Naples||IT|40.886|14.291|2|u
SAL|Salerno Costa d'Amalfi|Salerno||IT|40.620|14.911|1|
TRN|Turin Caselle|Turin||IT|45.200|7.650|1|u
CTA|Catania Fontanarossa|Catania||IT|37.467|15.066|2|u
PMO|Falcone-Borsellino|Palermo||IT|38.176|13.091|2|u
ATH|Eleftherios Venizelos|Athens||GR|37.936|23.947|3|u
JTR|Santorini|Santorini||GR|36.399|25.479|1|u
JMK|Mykonos|Mykonos||GR|37.435|25.348|1|u
LJU|Jože Pučnik|Ljubljana||SI|46.224|14.458|1|
ZAG|Franjo Tuđman|Zagreb||HR|45.743|16.069|1|
DBV|Dubrovnik|Dubrovnik||HR|42.561|18.268|1|u
SPU|Split|Split||HR|43.539|16.298|1|u
IST|Istanbul Airport|Istanbul||TR|41.262|28.742|3|
SAW|Sabiha Gökçen|Istanbul||TR|40.899|29.309|2|u
DXB|Dubai Intl|Dubai||AE|25.253|55.365|3|
AUH|Zayed Intl|Abu Dhabi||AE|24.433|54.651|3|
DOH|Hamad Intl|Doha||QA|25.273|51.608|3|
TLV|Ben Gurion|Tel Aviv||IL|32.011|34.887|3|
CAI|Cairo Intl|Cairo||EG|30.122|31.406|3|
HRG|Hurghada Intl|Hurghada||EG|27.178|33.799|2|u
RAK|Marrakesh Menara|Marrakesh||MA|31.607|-8.036|2|u
CMN|Mohammed V|Casablanca||MA|33.367|-7.590|2|
JNB|O.R. Tambo|Johannesburg||ZA|-26.139|28.246|3|
CPT|Cape Town Intl|Cape Town||ZA|-33.965|18.602|2|
NBO|Jomo Kenyatta|Nairobi||KE|-1.319|36.928|2|
NRT|Narita|Tokyo||JP|35.772|140.393|3|
HND|Haneda|Tokyo||JP|35.549|139.780|3|
KIX|Kansai|Osaka||JP|34.434|135.244|3|
ICN|Incheon|Seoul||KR|37.460|126.440|3|
PVG|Pudong|Shanghai||CN|31.144|121.808|3|
PEK|Capital|Beijing||CN|40.080|116.585|3|
HKG|Hong Kong Intl|Hong Kong||HK|22.308|113.918|3|
TPE|Taoyuan|Taipei||TW|25.078|121.233|3|
BKK|Suvarnabhumi|Bangkok||TH|13.690|100.750|3|u
HKT|Phuket Intl|Phuket||TH|8.113|98.317|2|u
SIN|Changi|Singapore||SG|1.364|103.991|3|
KUL|Kuala Lumpur Intl|Kuala Lumpur||MY|2.746|101.710|3|u
DPS|Ngurah Rai|Bali||ID|-8.748|115.167|2|u
CGK|Soekarno-Hatta|Jakarta||ID|-6.126|106.656|3|u
MNL|Ninoy Aquino|Manila||PH|14.509|121.020|3|u
SGN|Tan Son Nhat|Ho Chi Minh City||VN|10.819|106.652|3|u
HAN|Noi Bai|Hanoi||VN|21.221|105.807|2|u
DEL|Indira Gandhi|Delhi||IN|28.556|77.100|3|
BOM|Chhatrapati Shivaji|Mumbai||IN|19.090|72.866|3|
MLE|Velana Intl|Malé||MV|4.192|73.529|2|
SYD|Kingsford Smith|Sydney||AU|-33.940|151.175|3|
MEL|Tullamarine|Melbourne||AU|-37.669|144.841|3|
BNE|Brisbane|Brisbane||AU|-27.384|153.117|2|
CNS|Cairns|Cairns||AU|-16.886|145.755|1|
AKL|Auckland|Auckland||NZ|-37.008|174.792|3|
ZQN|Queenstown|Queenstown||NZ|-45.021|168.739|1|
NAN|Nadi Intl|Nadi||FJ|-17.755|177.443|1|
PPT|Faa'a|Papeete||PF|-17.554|-149.607|1|
`;

export const COUNTRY: Record<string, string> = {
  US: 'United States', CA: 'Canada', MX: 'Mexico', BS: 'Bahamas', JM: 'Jamaica', DO: 'Dominican Republic',
  AW: 'Aruba', BQ: 'Caribbean Netherlands', CW: 'Curaçao', BB: 'Barbados', HN: 'Honduras', BZ: 'Belize',
  CR: 'Costa Rica', PA: 'Panama', CO: 'Colombia', PE: 'Peru', BR: 'Brazil', AR: 'Argentina', CL: 'Chile',
  GB: 'United Kingdom', IE: 'Ireland', IS: 'Iceland', FR: 'France', NL: 'Netherlands', BE: 'Belgium',
  DE: 'Germany', CH: 'Switzerland', AT: 'Austria', CZ: 'Czechia', HU: 'Hungary', PL: 'Poland', DK: 'Denmark',
  SE: 'Sweden', NO: 'Norway', FI: 'Finland', ES: 'Spain', PT: 'Portugal', IT: 'Italy', GR: 'Greece',
  SI: 'Slovenia', HR: 'Croatia', TR: 'Türkiye', AE: 'United Arab Emirates', QA: 'Qatar', IL: 'Israel',
  EG: 'Egypt', MA: 'Morocco', ZA: 'South Africa', KE: 'Kenya', JP: 'Japan', KR: 'South Korea', CN: 'China',
  HK: 'Hong Kong', TW: 'Taiwan', TH: 'Thailand', SG: 'Singapore', MY: 'Malaysia', ID: 'Indonesia',
  PH: 'Philippines', VN: 'Vietnam', IN: 'India', MV: 'Maldives', AU: 'Australia', NZ: 'New Zealand',
  FJ: 'Fiji', PF: 'French Polynesia',
};

export type Continent = 'NA' | 'CARIB' | 'SA' | 'EU' | 'ME' | 'AF' | 'AS' | 'OC';
export const CONTINENT: Record<string, Continent> = {
  US: 'NA', CA: 'NA', MX: 'NA', BS: 'CARIB', JM: 'CARIB', DO: 'CARIB', AW: 'CARIB', BQ: 'CARIB', CW: 'CARIB',
  BB: 'CARIB', HN: 'NA', BZ: 'NA', CR: 'NA', PA: 'NA', CO: 'SA', PE: 'SA', BR: 'SA', AR: 'SA', CL: 'SA',
  GB: 'EU', IE: 'EU', IS: 'EU', FR: 'EU', NL: 'EU', BE: 'EU', DE: 'EU', CH: 'EU', AT: 'EU', CZ: 'EU', HU: 'EU',
  PL: 'EU', DK: 'EU', SE: 'EU', NO: 'EU', FI: 'EU', ES: 'EU', PT: 'EU', IT: 'EU', GR: 'EU', SI: 'EU', HR: 'EU',
  TR: 'EU', AE: 'ME', QA: 'ME', IL: 'ME', EG: 'AF', MA: 'AF', ZA: 'AF', KE: 'AF', JP: 'AS', KR: 'AS', CN: 'AS',
  HK: 'AS', TW: 'AS', TH: 'AS', SG: 'AS', MY: 'AS', ID: 'AS', PH: 'AS', VN: 'AS', IN: 'AS', MV: 'AS',
  AU: 'OC', NZ: 'OC', FJ: 'OC', PF: 'OC',
};

// Standard UTC offsets (no DST) used only for the sample schedule clock.
export const TZ: Record<string, number> = {
  GB: 0, IE: 0, IS: 0, PT: 0, MA: 1, FR: 1, NL: 1, BE: 1, DE: 1, CH: 1, AT: 1, CZ: 1, HU: 1, PL: 1, DK: 1, SE: 1,
  NO: 1, ES: 1, IT: 1, SI: 1, HR: 1, FI: 2, GR: 2, EG: 2, IL: 2, ZA: 2, TR: 3, QA: 3, KE: 3, AE: 4, MV: 5, IN: 5.5,
  TH: 7, VN: 7, ID: 8, SG: 8, MY: 8, PH: 8, CN: 8, HK: 8, TW: 8, JP: 9, KR: 9, AU: 10, NZ: 12, FJ: 12, PF: -10,
  MX: -6, BS: -5, JM: -5, DO: -4, AW: -4, BQ: -4, CW: -4, BB: -4, HN: -6, BZ: -6, CR: -6, PA: -5, CO: -5, PE: -5,
  BR: -3, AR: -3, CL: -4,
};

export const AIRPORTS: Airport[] = RAW.trim().split('\n').map((line) => {
  const [code, name, city, region, cc, lat, lon, size, flags = ''] = line.split('|');
  const fortress = /f([A-Z0-9]{2})/.exec(flags)?.[1];
  return {
    code, name, city, region: region || undefined, cc, lat: +lat, lon: +lon,
    size: +size as 1 | 2 | 3, ulcc: /\bu\b/.test(flags), fortress,
  };
});

export const AIRPORT: Record<string, Airport> = Object.fromEntries(AIRPORTS.map((a) => [a.code, a]));

/** Always "BOS • Boston, MA" (US) or "LHR • London, United Kingdom" (non-US). */
export function airportLabel(code: string): string {
  const a = AIRPORT[code];
  if (!a) return code;
  return `${a.code} • ${placeOf(a)}`;
}
export function placeOf(a: Airport): string {
  return a.cc === 'US' ? `${a.city}, ${a.region}` : `${a.city}, ${COUNTRY[a.cc] ?? a.cc}`;
}
export function tzOf(a: Airport): number {
  if (a.cc === 'US' || a.cc === 'CA') {
    if (a.region === 'HI') return -10;
    if (a.region === 'AK') return -9;
    if (a.region === 'PR' || a.region === 'VI') return -4;
    if (a.region === 'AZ') return -7;
    if (a.cc === 'CA') return a.lon > -90 ? -5 : a.lon > -120 ? -7 : -8;
    return a.lon > -87.5 ? -5 : a.lon > -101 ? -6 : a.lon > -114.5 ? -7 : -8;
  }
  return TZ[a.cc] ?? Math.round(a.lon / 15);
}
