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
CVG|Cincinnati/N. Kentucky|Cincinnati|OH|US|39.049|-84.668|2|
DAY|Dayton Intl|Dayton|OH|US|39.902|-84.219|1|
BUF|Buffalo Niagara|Buffalo|NY|US|42.940|-78.732|1|
ROC|Greater Rochester|Rochester|NY|US|43.119|-77.672|1|
SYR|Syracuse Hancock|Syracuse|NY|US|43.111|-76.106|1|
SWF|Stewart Intl|Newburgh|NY|US|41.504|-74.105|1|u
ACK|Nantucket Memorial|Nantucket|MA|US|41.253|-70.060|1|
MVY|Martha's Vineyard|Vineyard Haven|MA|US|41.393|-70.615|1|
CHO|Charlottesville-Albemarle|Charlottesville|VA|US|38.139|-78.453|1|
ROA|Roanoke-Blacksburg|Roanoke|VA|US|37.325|-79.975|1|
GSO|Piedmont Triad|Greensboro|NC|US|36.098|-79.937|1|
ILM|Wilmington Intl|Wilmington|NC|US|34.271|-77.903|1|
MYR|Myrtle Beach Intl|Myrtle Beach|SC|US|33.680|-78.928|1|
GSP|Greenville-Spartanburg|Greenville|SC|US|34.896|-82.219|1|
CAE|Columbia Metropolitan|Columbia|SC|US|33.939|-81.120|1|
PNS|Pensacola Intl|Pensacola|FL|US|30.473|-87.187|1|
VPS|Destin-Fort Walton Beach|Destin|FL|US|30.483|-86.525|1|
ECP|Northwest Florida Beaches|Panama City Beach|FL|US|30.358|-85.796|1|u
SRQ|Sarasota-Bradenton|Sarasota|FL|US|27.395|-82.554|1|
DAB|Daytona Beach Intl|Daytona Beach|FL|US|29.180|-81.058|1|
SFB|Orlando Sanford|Sanford|FL|US|28.778|-81.238|1|u
BHM|Birmingham-Shuttlesworth|Birmingham|AL|US|33.563|-86.754|1|
HSV|Huntsville Intl|Huntsville|AL|US|34.637|-86.775|1|
MOB|Mobile Regional|Mobile|AL|US|30.691|-88.243|1|
JAN|Jackson-Medgar Evers|Jackson|MS|US|32.311|-90.076|1|
GPT|Gulfport-Biloxi|Gulfport|MS|US|30.407|-89.070|1|
LIT|Clinton National|Little Rock|AR|US|34.729|-92.224|1|
XNA|Northwest Arkansas|Fayetteville|AR|US|36.282|-94.307|1|
LEX|Blue Grass|Lexington|KY|US|38.037|-84.606|1|
CHA|Chattanooga Metropolitan|Chattanooga|TN|US|35.035|-85.204|1|
GRB|Green Bay Austin Straubel|Green Bay|WI|US|44.485|-88.130|1|
FAR|Hector Intl|Fargo|ND|US|46.921|-96.816|1|
BIS|Bismarck|Bismarck|ND|US|46.775|-100.746|1|
RAP|Rapid City Regional|Rapid City|SD|US|44.045|-103.057|1|
FSD|Joe Foss Field|Sioux Falls|SD|US|43.582|-96.742|1|
ICT|Wichita Dwight Eisenhower|Wichita|KS|US|37.650|-97.433|1|
TUL|Tulsa Intl|Tulsa|OK|US|36.198|-95.888|1|
LNK|Lincoln|Lincoln|NE|US|40.851|-96.759|1|
CID|Eastern Iowa|Cedar Rapids|IA|US|41.884|-91.711|1|
GRI|Central Nebraska|Grand Island|NE|US|40.967|-98.310|1|
SGF|Springfield-Branson|Springfield|MO|US|37.246|-93.389|1|
BRO|Brownsville South Padre|Brownsville|TX|US|25.907|-97.426|1|
CRP|Corpus Christi Intl|Corpus Christi|TX|US|27.770|-97.502|1|
MAF|Midland Intl|Midland|TX|US|31.943|-102.202|1|
LBB|Lubbock Preston Smith|Lubbock|TX|US|33.664|-101.823|1|
AMA|Rick Husband Amarillo|Amarillo|TX|US|35.219|-101.706|1|
SAF|Santa Fe Municipal|Santa Fe|NM|US|35.617|-106.088|1|
TWF|Magic Valley|Twin Falls|ID|US|42.482|-114.488|1|
SUN|Friedman Memorial|Hailey|ID|US|43.504|-114.296|1|
HLN|Helena Regional|Helena|MT|US|46.607|-111.983|1|
GTF|Great Falls Intl|Great Falls|MT|US|47.482|-111.371|1|
GJT|Grand Junction Regional|Grand Junction|CO|US|39.122|-108.527|1|
ASE|Aspen-Pitkin County|Aspen|CO|US|39.223|-106.869|1|
HDN|Yampa Valley|Hayden|CO|US|40.481|-107.218|1|
MTJ|Montrose Regional|Montrose|CO|US|38.510|-107.894|1|
GUC|Gunnison-Crested Butte|Gunnison|CO|US|38.534|-106.933|1|
SGU|St. George Regional|St. George|UT|US|37.036|-113.510|1|
CNY|Canyonlands Regional|Moab|UT|US|38.755|-109.755|1|
PGA|Page Municipal|Page|AZ|US|36.926|-111.448|1|
GCN|Grand Canyon National|Grand Canyon|AZ|US|35.953|-112.147|1|
IFP|Laughlin/Bullhead Intl|Bullhead City|AZ|US|35.157|-114.560|1|
AZA|Phoenix-Mesa Gateway|Mesa|AZ|US|33.308|-111.655|1|u
SMX|Santa Maria|Santa Maria|CA|US|34.899|-120.457|1|
SBP|San Luis Obispo|San Luis Obispo|CA|US|35.237|-120.642|1|
MMH|Mammoth Yosemite|Mammoth Lakes|CA|US|37.624|-118.838|1|
RDD|Redding Municipal|Redding|CA|US|40.509|-122.293|1|
ACV|Arcata-Eureka|Arcata|CA|US|40.978|-124.109|1|
STS|Charles M. Schulz Sonoma|Santa Rosa|CA|US|38.509|-122.813|1|
EUG|Eugene Mahlon Sweet|Eugene|OR|US|44.125|-123.212|1|
RDM|Roberts Field|Redmond|OR|US|44.254|-121.150|1|
MFR|Rogue Valley|Medford|OR|US|42.374|-122.873|1|
BLI|Bellingham Intl|Bellingham|WA|US|48.793|-122.538|1|u
PSC|Tri-Cities|Pasco|WA|US|46.265|-119.119|1|
JNU|Juneau Intl|Juneau|AK|US|58.355|-134.576|1|
FAI|Fairbanks Intl|Fairbanks|AK|US|64.815|-147.856|1|
KTN|Ketchikan Intl|Ketchikan|AK|US|55.356|-131.714|1|
SIT|Sitka Rocky Gutierrez|Sitka|AK|US|57.047|-135.362|1|
ITO|Hilo Intl|Hilo|HI|US|19.721|-155.049|1|
BQN|Rafael Hernandez|Aguadilla|PR|US|18.495|-67.129|1|
STX|Henry E. Rohlsen|St. Croix|VI|US|17.702|-64.802|1|
GUM|Antonio B. Won Pat|Guam|GU|US|13.484|144.797|1|
YOW|Ottawa Macdonald-Cartier|Ottawa|ON|CA|45.323|-75.669|2|
YEG|Edmonton Intl|Edmonton|AB|CA|53.310|-113.580|2|
YWG|Winnipeg Richardson|Winnipeg|MB|CA|49.910|-97.239|1|
YHZ|Halifax Stanfield|Halifax|NS|CA|44.881|-63.509|1|
YQB|Quebec City Jean Lesage|Quebec City|QC|CA|46.791|-71.393|1|
YLW|Kelowna Intl|Kelowna|BC|CA|49.956|-119.378|1|
YYJ|Victoria Intl|Victoria|BC|CA|48.647|-123.426|1|
YXY|Erik Nielsen Whitehorse|Whitehorse|YT|CA|60.710|-135.067|1|
YYT|St. John's Intl|St. John's|NL|CA|47.619|-52.752|1|
GDL|Miguel Hidalgo|Guadalajara|JAL|MX|20.522|-103.311|2|
MTY|Mariano Escobedo|Monterrey|NLE|MX|25.778|-100.107|2|
OAX|Xoxocotlan|Oaxaca|OAX|MX|16.999|-96.727|1|
MID|Manuel Crescencio Rejon|Merida|YUC|MX|20.937|-89.658|1|
TQO|Felipe Carrillo Puerto|Tulum|ROO|MX|20.226|-87.396|1|
PXM|Puerto Escondido Intl|Puerto Escondido|OAX|MX|15.877|-97.089|1|
ZIH|Ixtapa-Zihuatanejo|Zihuatanejo|GRO|MX|17.601|-101.461|1|
HUX|Bahias de Huatulco|Huatulco|OAX|MX|15.775|-96.263|1|
GUA|La Aurora|Guatemala City|GT|GT|14.583|-90.527|1|
FRS|Mundo Maya|Flores|GT|GT|16.914|-89.866|1|
SAP|Ramon Villeda Morales|San Pedro Sula|HN|HN|15.453|-87.923|1|
MGA|Augusto C. Sandino|Managua|NI|NI|12.141|-86.168|1|
UIO|Mariscal Sucre|Quito|EC|EC|-0.129|-78.358|2|
GYE|Jose Joaquin de Olmedo|Guayaquil|EC|EC|-2.157|-79.884|1|
GPS|Seymour|Galapagos (Baltra)|EC|EC|-0.454|-90.266|1|
CTG|Rafael Nunez|Cartagena|CO|CO|10.443|-75.513|1|
MDE|Jose Maria Cordova|Medellin|CO|CO|6.165|-75.423|2|
CLO|Alfonso Bonilla Aragon|Cali|CO|CO|3.543|-76.382|1|
ADZ|Gustavo Rojas Pinilla|San Andres|CO|CO|12.584|-81.711|1|
MVD|Carrasco Intl|Montevideo|UY|UY|-34.838|-56.031|1|
PDP|Punta del Este|Punta del Este|UY|UY|-34.855|-55.094|1|
LPB|El Alto Intl|La Paz|BO|BO|-16.513|-68.192|1|
VVI|Viru Viru|Santa Cruz|BO|BO|-17.645|-63.135|1|
ASU|Silvio Pettirossi|Asuncion|PY|PY|-25.240|-57.519|1|
CCS|Simon Bolivar|Caracas|VE|VE|10.601|-66.991|1|
AQP|Rodriguez Ballon|Arequipa|PE|PE|-16.341|-71.583|1|
BSB|Brasilia Intl|Brasilia|DF|BR|-15.871|-47.919|2|
CNF|Tancredo Neves|Belo Horizonte|MG|BR|-19.634|-43.969|1|
SSA|Deputado Luis Eduardo Magalhaes|Salvador|BA|BR|-12.911|-38.331|1|
REC|Guararapes|Recife|PE|BR|-8.126|-34.923|1|
FOR|Pinto Martins|Fortaleza|CE|BR|-3.776|-38.533|1|
NAT|Greater Natal|Natal|RN|BR|-5.911|-35.248|1|
FLN|Hercilio Luz|Florianopolis|SC|BR|-27.670|-48.547|1|
POA|Salgado Filho|Porto Alegre|RS|BR|-29.994|-51.171|1|
MAO|Eduardo Gomes|Manaus|AM|BR|-3.039|-60.050|1|
IGU|Foz do Iguacu|Foz do Iguacu|PR|BR|-25.600|-54.487|1|
COR|Ingeniero Ambrosio Taravella|Cordoba|AR|AR|-31.324|-64.208|1|
MDZ|El Plumerillo|Mendoza|AR|AR|-32.832|-68.793|1|
BRC|Teniente Candelaria|Bariloche|AR|AR|-41.151|-71.158|1|
USH|Malvinas Argentinas|Ushuaia|AR|AR|-54.843|-68.296|1|
AEP|Jorge Newbery|Buenos Aires|AR|AR|-34.559|-58.416|1|
IGR|Cataratas del Iguazu|Puerto Iguazu|AR|AR|-25.737|-54.473|1|
PUQ|Carlos Ibanez|Punta Arenas|CL|CL|-53.003|-70.846|1|
PMC|El Tepual|Puerto Montt|CL|CL|-41.439|-73.094|1|
IPC|Mataveri|Easter Island|CL|CL|-27.165|-109.422|1|
HAV|Jose Marti|Havana|CU|CU|22.989|-82.409|1|
VRA|Juan Gualberto Gomez|Varadero|CU|CU|23.034|-81.435|1|
PAP|Toussaint Louverture|Port-au-Prince|HT|HT|18.580|-72.293|1|
SDQ|Las Americas|Santo Domingo|DO|DO|18.430|-69.669|1|
STI|Cibao Intl|Santiago|DO|DO|19.407|-70.605|1|
POP|Gregorio Luperon|Puerto Plata|DO|DO|19.757|-70.570|1|
KIN|Norman Manley|Kingston|JM|JM|17.936|-76.787|1|
GCM|Owen Roberts|Grand Cayman|KY|KY|19.293|-81.358|1|
PLS|Providenciales Intl|Providenciales|TC|TC|21.774|-72.266|1|
BDA|L.F. Wade Intl|Hamilton|BM|BM|32.364|-64.679|1|
FPO|Grand Bahama Intl|Freeport|BS|BS|26.559|-78.696|1|
POS|Piarco Intl|Port of Spain|TT|TT|10.595|-61.337|1|
UVF|Hewanorra Intl|Saint Lucia|LC|LC|13.733|-60.953|1|
ANU|V.C. Bird Intl|Antigua|AG|AG|17.137|-61.793|1|
SXM|Princess Juliana|Sint Maarten|SX|SX|18.041|-63.109|1|
GND|Maurice Bishop|Grenada|GD|GD|12.004|-61.786|1|
BHX|Birmingham|Birmingham|England|GB|52.454|-1.748|2|
BRS|Bristol|Bristol|England|GB|51.383|-2.719|1|
NCL|Newcastle|Newcastle|England|GB|55.037|-1.692|1|
LPL|Liverpool John Lennon|Liverpool|England|GB|53.334|-2.850|1|
LBA|Leeds Bradford|Leeds|England|GB|53.866|-1.661|1|
LTN|Luton|London|England|GB|51.875|-0.368|2|u
GLA|Glasgow|Glasgow|Scotland|GB|55.872|-4.433|2|
ABZ|Aberdeen|Aberdeen|Scotland|GB|57.202|-2.198|1|
INV|Inverness|Inverness|Scotland|GB|57.542|-4.048|1|
BFS|Belfast Intl|Belfast|Northern Ireland|GB|54.658|-6.216|1|
ORK|Cork|Cork|IE|IE|51.841|-8.491|1|
NOC|Ireland West Knock|Knock|IE|IE|53.910|-8.819|1|
RKV|Reykjavik Domestic|Reykjavik|IS|IS|64.130|-21.941|1|
AEY|Akureyri|Akureyri|IS|IS|65.660|-18.072|1|
FAE|Vagar|Faroe Islands|FO|FO|62.064|-7.277|1|
NTE|Nantes Atlantique|Nantes|FR|FR|47.153|-1.611|1|
TLS|Toulouse-Blagnac|Toulouse|FR|FR|43.629|1.364|1|
BIQ|Biarritz|Biarritz|FR|FR|43.468|-1.523|1|
AJA|Napoleon Bonaparte|Ajaccio|FR|FR|41.924|8.803|1|
BIA|Bastia Poretta|Bastia|FR|FR|42.553|9.484|1|
SXB|Strasbourg|Strasbourg|FR|FR|48.538|7.628|1|
LIL|Lille|Lille|FR|FR|50.562|3.089|1|
RNS|Rennes|Rennes|FR|FR|48.069|-1.735|1|
PTP|Pointe-a-Pitre|Guadeloupe|GP|GP|16.265|-61.532|1|
FDF|Martinique Aime Cesaire|Martinique|MQ|MQ|14.591|-61.003|1|
RUN|Roland Garros|Reunion|RE|RE|-20.887|55.510|1|
CGN|Cologne Bonn|Cologne|DE|DE|50.866|7.143|2|
DUS|Dusseldorf|Dusseldorf|DE|DE|51.289|6.767|2|
STR|Stuttgart|Stuttgart|DE|DE|48.690|9.222|1|
NUE|Nuremberg|Nuremberg|DE|DE|49.499|11.067|1|
LEJ|Leipzig/Halle|Leipzig|DE|DE|51.424|12.236|1|
DRS|Dresden|Dresden|DE|DE|51.133|13.767|1|
HAJ|Hannover|Hannover|DE|DE|52.461|9.685|1|
BRE|Bremen|Bremen|DE|DE|53.047|8.787|1|
FMM|Memmingen|Memmingen|DE|DE|47.989|10.239|1|u
EIN|Eindhoven|Eindhoven|NL|NL|51.450|5.375|1|
RTM|Rotterdam The Hague|Rotterdam|NL|NL|51.957|4.440|1|
CRL|Brussels South Charleroi|Charleroi|BE|BE|50.460|4.454|1|u
ANR|Antwerp|Antwerp|BE|BE|51.189|4.460|1|
LUX|Luxembourg Findel|Luxembourg|LU|LU|49.626|6.211|1|
BLL|Billund|Billund|DK|DK|55.740|9.152|1|
AAL|Aalborg|Aalborg|DK|DK|57.093|9.849|1|
GOT|Gothenburg Landvetter|Gothenburg|SE|SE|57.663|12.280|1|
MMX|Malmo|Malmo|SE|SE|55.530|13.372|1|
BGO|Bergen Flesland|Bergen|NO|NO|60.294|5.218|1|
TRD|Trondheim Vaernes|Trondheim|NO|NO|63.458|10.924|1|
SVG|Stavanger Sola|Stavanger|NO|NO|58.877|5.638|1|
TOS|Tromso|Tromso|NO|NO|69.683|18.919|1|
LYR|Svalbard Longyear|Longyearbyen|NO|NO|78.246|15.466|1|
RVN|Rovaniemi|Rovaniemi|FI|FI|66.565|25.831|1|
TLL|Lennart Meri Tallinn|Tallinn|EE|EE|59.413|24.833|1|
RIX|Riga|Riga|LV|LV|56.924|23.971|1|
VNO|Vilnius|Vilnius|LT|LT|54.634|25.286|1|
OTP|Henri Coanda|Bucharest|RO|RO|44.572|26.102|1|
CLJ|Cluj-Napoca|Cluj-Napoca|RO|RO|46.785|23.686|1|
SOF|Sofia|Sofia|BG|BG|42.695|23.406|1|
BEG|Nikola Tesla|Belgrade|RS|RS|44.818|20.309|1|
TGD|Podgorica|Podgorica|ME|ME|42.360|19.252|1|
TIV|Tivat|Tivat|ME|ME|42.405|18.723|1|
TIA|Tirana Rinas|Tirana|AL|AL|41.415|19.721|1|
SKP|Skopje|Skopje|MK|MK|41.962|21.621|1|
SJJ|Sarajevo|Sarajevo|BA|BA|43.825|18.331|1|
MLA|Malta Intl|Valletta|MT|MT|35.857|14.477|1|
LCA|Larnaca|Larnaca|CY|CY|34.875|33.625|1|
PFO|Paphos|Paphos|CY|CY|34.718|32.486|1|
KBP|Boryspil|Kyiv|UA|UA|50.345|30.895|1|
TBS|Tbilisi|Tbilisi|GE|GE|41.669|44.955|1|
EVN|Zvartnots|Yerevan|AM|AM|40.147|44.396|1|
GYD|Heydar Aliyev|Baku|AZ|AZ|40.468|50.047|1|
LPA|Gran Canaria|Las Palmas|ES|ES|27.932|-15.387|2|
TFS|Tenerife South|Tenerife|ES|ES|28.044|-16.572|2|
ACE|Lanzarote|Lanzarote|ES|ES|28.945|-13.605|1|
FUE|Fuerteventura|Fuerteventura|ES|ES|28.453|-13.864|1|
IBZ|Ibiza|Ibiza|ES|ES|38.873|1.373|1|
MAH|Menorca|Menorca|ES|ES|39.863|4.219|1|
VLC|Valencia|Valencia|ES|ES|39.489|-0.482|2|
ALC|Alicante-Elche|Alicante|ES|ES|38.282|-0.558|1|
SCQ|Santiago de Compostela|Santiago|ES|ES|42.896|-8.415|1|
GRX|Granada-Jaen|Granada|ES|ES|37.189|-3.777|1|
FNC|Madeira Cristiano Ronaldo|Funchal|PT|PT|32.694|-16.775|1|
PDL|Joao Paulo II|Ponta Delgada (Azores)|PT|PT|37.741|-25.698|1|
TER|Lajes|Terceira (Azores)|PT|PT|38.762|-27.091|1|
VRN|Verona Villafranca|Verona|IT|IT|45.396|10.888|1|
TSF|Treviso|Treviso|IT|IT|45.648|12.194|1|
GOA|Genoa Cristoforo Colombo|Genoa|IT|IT|44.413|8.838|1|
BRI|Bari Karol Wojtyla|Bari|IT|IT|41.138|16.761|1|
BDS|Brindisi|Brindisi|IT|IT|40.658|17.947|1|
CAG|Cagliari Elmas|Cagliari|IT|IT|39.251|9.054|1|
OLB|Olbia Costa Smeralda|Olbia|IT|IT|40.899|9.518|1|
SUF|Lamezia Terme|Lamezia Terme|IT|IT|38.905|16.242|1|
PSR|Pescara|Pescara|IT|IT|42.432|14.181|1|
AOI|Ancona Falconara|Ancona|IT|IT|43.616|13.362|1|
CFU|Corfu Ioannis Kapodistrias|Corfu|GR|GR|39.602|19.912|1|
HER|Heraklion|Heraklion|GR|GR|35.340|25.180|1|
CHQ|Chania|Chania|GR|GR|35.532|24.150|1|
RHO|Rhodes Diagoras|Rhodes|GR|GR|36.405|28.086|1|
SKG|Thessaloniki Macedonia|Thessaloniki|GR|GR|40.520|22.971|1|
KGS|Kos|Kos|GR|GR|36.793|27.092|1|
MYK|Mykonos|Mykonos|GR|GR|37.435|25.348|1|
ZTH|Zakynthos|Zakynthos|GR|GR|37.751|20.884|1|
PUY|Pula|Pula|HR|HR|44.893|13.922|1|
ZAD|Zadar|Zadar|HR|HR|44.108|15.347|1|
AYT|Antalya|Antalya|TR|TR|36.899|30.800|2|
ADB|Izmir Adnan Menderes|Izmir|TR|TR|38.292|27.157|1|
DLM|Dalaman|Dalaman|TR|TR|36.713|28.793|1|
BJV|Milas-Bodrum|Bodrum|TR|TR|37.250|27.664|1|
NAV|Cappadocia|Nevsehir|TR|TR|38.772|34.534|1|
ESB|Esenboga|Ankara|TR|TR|40.128|32.995|1|
AMM|Queen Alia|Amman|JO|JO|31.723|35.993|1|
AQJ|King Hussein|Aqaba|JO|JO|29.612|35.018|1|
BEY|Rafic Hariri|Beirut|LB|LB|33.821|35.488|1|
RUH|King Khalid|Riyadh|SA|SA|24.958|46.699|2|
JED|King Abdulaziz|Jeddah|SA|SA|21.680|39.157|2|
MCT|Muscat Intl|Muscat|OM|OM|23.593|58.284|1|
BAH|Bahrain Intl|Manama|BH|BH|26.271|50.634|1|
KWI|Kuwait Intl|Kuwait City|KW|KW|29.227|47.969|1|
SHJ|Sharjah Intl|Sharjah|AE|AE|25.329|55.517|1|u
SSH|Sharm el-Sheikh|Sharm el-Sheikh|EG|EG|27.977|34.395|1|
LXR|Luxor Intl|Luxor|EG|EG|25.671|32.707|1|
ASW|Aswan Intl|Aswan|EG|EG|23.964|32.820|1|
TUN|Tunis-Carthage|Tunis|TN|TN|36.851|10.227|1|
DJE|Djerba-Zarzis|Djerba|TN|TN|33.875|10.775|1|
ALG|Houari Boumediene|Algiers|DZ|DZ|36.691|3.215|1|
RBA|Rabat-Sale|Rabat|MA|MA|34.051|-6.752|1|
AGA|Al Massira|Agadir|MA|MA|30.325|-9.413|1|
FEZ|Fes-Saiss|Fes|MA|MA|33.927|-4.978|1|
TNG|Ibn Battouta|Tangier|MA|MA|35.727|-5.917|1|
ADD|Bole Intl|Addis Ababa|ET|ET|8.978|38.799|2|
DAR|Julius Nyerere|Dar es Salaam|TZ|TZ|-6.878|39.203|1|
JRO|Kilimanjaro|Arusha|TZ|TZ|-3.429|37.074|1|
ZNZ|Abeid Amani Karume|Zanzibar|TZ|TZ|-6.222|39.225|1|
EBB|Entebbe|Entebbe|UG|UG|0.042|32.443|1|
KGL|Kigali Intl|Kigali|RW|RW|-1.969|30.139|1|
LOS|Murtala Muhammed|Lagos|NG|NG|6.577|3.321|1|
ACC|Kotoka|Accra|GH|GH|5.605|-0.167|1|
DSS|Blaise Diagne|Dakar|SN|SN|14.670|-17.073|1|
MRU|Sir Seewoosagur Ramgoolam|Mauritius|MU|MU|-20.430|57.683|1|
SEZ|Seychelles Intl|Mahe|SC|SC|-4.674|55.522|1|
TNR|Ivato|Antananarivo|MG|MG|-18.797|47.479|1|
VFA|Victoria Falls|Victoria Falls|ZW|ZW|-18.096|25.839|1|
LVI|Harry Mwanga Nkumbula|Livingstone|ZM|ZM|-17.822|25.822|1|
WDH|Hosea Kutako|Windhoek|NA|NA|-22.480|17.471|1|
GBE|Sir Seretse Khama|Gaborone|BW|BW|-24.557|25.918|1|
MUB|Maun|Maun|BW|BW|-19.973|23.431|1|
DUR|King Shaka|Durban|ZA|ZA|-29.614|31.120|1|
CMB|Bandaranaike|Colombo|LK|LK|7.180|79.884|1|
KTM|Tribhuvan|Kathmandu|NP|NP|27.697|85.359|1|
DAC|Hazrat Shahjalal|Dhaka|BD|BD|23.843|90.398|1|
KHI|Jinnah Intl|Karachi|PK|PK|24.906|67.161|1|
BLR|Kempegowda|Bengaluru|IN|IN|13.199|77.706|2|
MAA|Chennai Intl|Chennai|IN|IN|12.990|80.169|2|
CCU|Netaji Subhas Chandra Bose|Kolkata|IN|IN|22.655|88.447|2|
HYD|Rajiv Gandhi|Hyderabad|IN|IN|17.240|78.429|2|
GOI|Dabolim|Goa|IN|IN|15.381|73.831|1|
JAI|Jaipur Intl|Jaipur|IN|IN|26.824|75.812|1|
COK|Cochin Intl|Kochi|IN|IN|10.152|76.401|1|
DMK|Don Mueang|Bangkok|TH|TH|13.913|100.607|2|u
CNX|Chiang Mai Intl|Chiang Mai|TH|TH|18.767|98.963|1|
USM|Samui|Koh Samui|TH|TH|9.547|100.062|1|
KBV|Krabi Intl|Krabi|TH|TH|8.099|98.987|1|
REP|Siem Reap-Angkor|Siem Reap|KH|KH|13.411|103.813|1|
PNH|Phnom Penh Intl|Phnom Penh|KH|KH|11.547|104.844|1|
VTE|Wattay|Vientiane|LA|LA|17.988|102.563|1|
LPQ|Luang Prabang|Luang Prabang|LA|LA|19.898|102.161|1|
RGN|Yangon Intl|Yangon|MM|MM|16.907|96.133|1|
DAD|Da Nang Intl|Da Nang|VN|VN|16.044|108.199|1|
CXR|Cam Ranh|Nha Trang|VN|VN|11.998|109.219|1|
PQC|Phu Quoc Intl|Phu Quoc|VN|VN|10.170|103.993|1|
PEN|Penang Intl|Penang|MY|MY|5.297|100.277|1|
BKI|Kota Kinabalu Intl|Kota Kinabalu|MY|MY|5.937|116.051|1|
LGK|Langkawi Intl|Langkawi|MY|MY|6.330|99.729|1|
CEB|Mactan-Cebu|Cebu|PH|PH|10.307|123.979|1|
MPH|Godofredo Ramos (Caticlan)|Boracay|PH|PH|11.924|121.954|1|
PPS|Puerto Princesa|Puerto Princesa|PH|PH|9.742|118.759|1|
SUB|Juanda|Surabaya|ID|ID|-7.380|112.787|1|
JOG|Yogyakarta Intl|Yogyakarta|ID|ID|-7.900|110.057|1|
LOP|Lombok Intl|Lombok|ID|ID|-8.757|116.277|1|
KMJ|Kumamoto|Kumamoto|JP|JP|32.837|130.855|1|
ITM|Osaka Itami|Osaka|JP|JP|34.785|135.438|2|
NGO|Chubu Centrair|Nagoya|JP|JP|34.858|136.805|2|
FUK|Fukuoka|Fukuoka|JP|JP|33.586|130.451|2|
CTS|New Chitose|Sapporo|JP|JP|42.775|141.692|2|
OKA|Naha|Okinawa|JP|JP|26.196|127.646|2|
HIJ|Hiroshima|Hiroshima|JP|JP|34.436|132.919|1|
KMQ|Komatsu|Kanazawa|JP|JP|36.395|136.407|1|
GMP|Gimpo|Seoul|KR|KR|37.559|126.791|2|
PUS|Gimhae|Busan|KR|KR|35.180|128.938|1|
CJU|Jeju Intl|Jeju|KR|KR|33.511|126.493|2|
CAN|Guangzhou Baiyun|Guangzhou|CN|CN|23.392|113.299|3|
SZX|Shenzhen Bao'an|Shenzhen|CN|CN|22.639|113.811|2|
CTU|Chengdu Tianfu/Shuangliu|Chengdu|CN|CN|30.578|103.947|2|
XIY|Xi'an Xianyang|Xi'an|CN|CN|34.447|108.752|2|
PKX|Beijing Daxing|Beijing|CN|CN|39.510|116.411|3|
SHA|Shanghai Hongqiao|Shanghai|CN|CN|31.198|121.336|2|
KMG|Kunming Changshui|Kunming|CN|CN|25.101|102.929|1|
MFM|Macau Intl|Macau|MO|MO|22.150|113.592|1|
KHH|Kaohsiung Intl|Kaohsiung|TW|TW|22.577|120.350|1|
ULN|Chinggis Khaan|Ulaanbaatar|MN|MN|47.843|106.767|1|
ALA|Almaty Intl|Almaty|KZ|KZ|43.352|77.040|1|
TAS|Tashkent Intl|Tashkent|UZ|UZ|41.258|69.281|1|
PER|Perth|Perth|WA|AU|-31.940|115.967|2|
ADL|Adelaide|Adelaide|SA|AU|-34.945|138.531|2|
CBR|Canberra|Canberra|ACT|AU|-35.307|149.195|1|
OOL|Gold Coast|Gold Coast|QLD|AU|-28.164|153.505|1|
HBA|Hobart|Hobart|TAS|AU|-42.836|147.510|1|
DRW|Darwin|Darwin|NT|AU|-12.415|130.877|1|
ASP|Alice Springs|Alice Springs|NT|AU|-23.807|133.902|1|
AYQ|Ayers Rock|Uluru|NT|AU|-25.186|130.976|1|
TSV|Townsville|Townsville|QLD|AU|-19.253|146.766|1|
CHC|Christchurch|Christchurch|NZ|NZ|-43.489|172.532|2|
WLG|Wellington|Wellington|NZ|NZ|-41.327|174.805|2|
DUD|Dunedin|Dunedin|NZ|NZ|-45.929|170.198|1|
RAR|Rarotonga Intl|Rarotonga|CK|CK|-21.202|-159.806|1|
NOU|La Tontouta|Noumea|NC|NC|-22.015|166.213|1|
APW|Faleolo|Apia|WS|WS|-13.830|-172.008|1|
TBU|Fua'amotu|Tongatapu|TO|TO|-21.241|-175.150|1|
BOB|Bora Bora|Bora Bora|PF|PF|-16.444|-151.751|1|
MOZ|Moorea|Moorea|PF|PF|-17.490|-149.762|1|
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
  GT: 'Guatemala', SV: 'El Salvador', NI: 'Nicaragua', EC: 'Ecuador', UY: 'Uruguay', BO: 'Bolivia', PY: 'Paraguay', VE: 'Venezuela', CU: 'Cuba', HT: 'Haiti', KY: 'Cayman Islands', TC: 'Turks and Caicos', BM: 'Bermuda', TT: 'Trinidad and Tobago', LC: 'Saint Lucia', AG: 'Antigua and Barbuda', SX: 'Sint Maarten', GD: 'Grenada', FO: 'Faroe Islands', GP: 'Guadeloupe', MQ: 'Martinique', RE: 'Réunion', LU: 'Luxembourg', EE: 'Estonia', LV: 'Latvia', LT: 'Lithuania', RO: 'Romania', BG: 'Bulgaria', RS: 'Serbia', ME: 'Montenegro', AL: 'Albania', MK: 'North Macedonia', BA: 'Bosnia and Herzegovina', MT: 'Malta', CY: 'Cyprus', UA: 'Ukraine', GE: 'Georgia', AM: 'Armenia', AZ: 'Azerbaijan', JO: 'Jordan', LB: 'Lebanon', SA: 'Saudi Arabia', OM: 'Oman', BH: 'Bahrain', KW: 'Kuwait', TN: 'Tunisia', DZ: 'Algeria', ET: 'Ethiopia', TZ: 'Tanzania', UG: 'Uganda', RW: 'Rwanda', NG: 'Nigeria', GH: 'Ghana', SN: 'Senegal', MU: 'Mauritius', SC: 'Seychelles', MG: 'Madagascar', ZW: 'Zimbabwe', ZM: 'Zambia', NA: 'Namibia', BW: 'Botswana', LK: 'Sri Lanka', NP: 'Nepal', BD: 'Bangladesh', PK: 'Pakistan', KH: 'Cambodia', LA: 'Laos', MM: 'Myanmar', MO: 'Macau', MN: 'Mongolia', KZ: 'Kazakhstan', UZ: 'Uzbekistan', CK: 'Cook Islands', NC: 'New Caledonia', WS: 'Samoa', TO: 'Tonga',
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
  GT: 'NA', SV: 'NA', NI: 'NA', EC: 'SA', UY: 'SA', BO: 'SA', PY: 'SA', VE: 'SA', CU: 'CARIB', HT: 'CARIB', KY: 'CARIB', TC: 'CARIB', BM: 'CARIB', TT: 'CARIB', LC: 'CARIB', AG: 'CARIB', SX: 'CARIB', GD: 'CARIB', FO: 'EU', GP: 'CARIB', MQ: 'CARIB', RE: 'AF', LU: 'EU', EE: 'EU', LV: 'EU', LT: 'EU', RO: 'EU', BG: 'EU', RS: 'EU', ME: 'EU', AL: 'EU', MK: 'EU', BA: 'EU', MT: 'EU', CY: 'EU', UA: 'EU', GE: 'EU', AM: 'EU', AZ: 'EU', JO: 'ME', LB: 'ME', SA: 'ME', OM: 'ME', BH: 'ME', KW: 'ME', TN: 'AF', DZ: 'AF', ET: 'AF', TZ: 'AF', UG: 'AF', RW: 'AF', NG: 'AF', GH: 'AF', SN: 'AF', MU: 'AF', SC: 'AF', MG: 'AF', ZW: 'AF', ZM: 'AF', NA: 'AF', BW: 'AF', LK: 'AS', NP: 'AS', BD: 'AS', PK: 'AS', KH: 'AS', LA: 'AS', MM: 'AS', MO: 'AS', MN: 'AS', KZ: 'AS', UZ: 'AS', CK: 'OC', NC: 'OC', WS: 'OC', TO: 'OC',
};

// Standard UTC offsets (no DST) used only for the sample schedule clock.
export const TZ: Record<string, number> = {
  GB: 0, IE: 0, IS: 0, PT: 0, MA: 1, FR: 1, NL: 1, BE: 1, DE: 1, CH: 1, AT: 1, CZ: 1, HU: 1, PL: 1, DK: 1, SE: 1,
  NO: 1, ES: 1, IT: 1, SI: 1, HR: 1, FI: 2, GR: 2, EG: 2, IL: 2, ZA: 2, TR: 3, QA: 3, KE: 3, AE: 4, MV: 5, IN: 5.5,
  TH: 7, VN: 7, ID: 8, SG: 8, MY: 8, PH: 8, CN: 8, HK: 8, TW: 8, JP: 9, KR: 9, AU: 10, NZ: 12, FJ: 12, PF: -10,
  MX: -6, BS: -5, JM: -5, DO: -4, AW: -4, BQ: -4, CW: -4, BB: -4, HN: -6, BZ: -6, CR: -6, PA: -5, CO: -5, PE: -5,
  BR: -3, AR: -3, CL: -4,
  GT: -6, SV: -6, NI: -6, EC: -5, UY: -3, BO: -4, PY: -3, VE: -4, CU: -5, HT: -5, KY: -5, TC: -5, BM: -4, TT: -4, LC: -4, AG: -4, SX: -4, GD: -4, FO: 0, GP: -4, MQ: -4, RE: 4, LU: 1, EE: 2, LV: 2, LT: 2, RO: 2, BG: 2, RS: 1, ME: 1, AL: 1, MK: 1, BA: 1, MT: 1, CY: 2, UA: 2, GE: 4, AM: 4, AZ: 4, JO: 3, LB: 2, SA: 3, OM: 4, BH: 3, KW: 3, TN: 1, DZ: 1, ET: 3, TZ: 3, UG: 3, RW: 2, NG: 1, GH: 0, SN: 0, MU: 4, SC: 4, MG: 3, ZW: 2, ZM: 2, NA: 2, BW: 2, LK: 5.5, NP: 5.75, BD: 6, PK: 5, KH: 7, LA: 7, MM: 6.5, MO: 8, MN: 8, KZ: 5, UZ: 5, CK: -10, NC: 11, WS: 13, TO: 13,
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
  if (a.region === 'GU') return 10;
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
