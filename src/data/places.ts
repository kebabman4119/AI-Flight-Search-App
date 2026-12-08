// Named places beyond airport cities: landmarks, parks, regions, countries, and theme destinations.
// gateways are ordered by how commonly travellers use them; the engine re-ranks by cost + transfer time.
export interface Place {
  id: string; names: string[]; kind: 'city' | 'landmark' | 'park' | 'region' | 'country' | 'forest';
  label: string; lat: number; lon: number; cc: string; gateways: string[];
  openJaw?: [string, string]; tags: string[];
}

const RAW = `
yellowstone;yellowstone national park;old faithful|park|Yellowstone National Park|44.43|-110.59|US|WYS,BZN,JAC,COD,IDA,SLC||mountains,hiking,nature
grand teton;grand teton national park;tetons|park|Grand Teton National Park|43.79|-110.68|US|JAC,IDA,SLC||mountains,hiking,ski,nature
glacier national park;glacier np|park|Glacier National Park|48.70|-113.72|US|FCA,MSO,GEG||mountains,hiking,nature
yosemite;yosemite national park|park|Yosemite National Park|37.865|-119.538|US|FAT,SFO,OAK,SJC,SMF||mountains,hiking,nature
grand canyon;grand canyon national park|park|Grand Canyon National Park|36.107|-112.113|US|FLG,PHX,LAS||hiking,nature
zion;zion national park|park|Zion National Park|37.297|-113.026|US|LAS,SLC||hiking,nature
acadia;acadia national park;bar harbor|park|Acadia National Park|44.338|-68.273|US|BGR,PWM,BOS||hiking,nature,coast
great smoky mountains;smoky mountains;smokies|park|Great Smoky Mountains National Park|35.61|-83.49|US|TYS,AVL,CLT,ATL||mountains,hiking,nature
banff;banff national park;lake louise|park|Banff National Park|51.178|-115.570|CA|YYC,YVR||mountains,hiking,ski,nature
white mountain national forest;white mountains;franconia notch|forest|White Mountain National Forest|44.10|-71.45|US|MHT,PWM,BOS,BTV||forest,hiking,mountains,nature,camping,fall foliage
green mountain national forest|forest|Green Mountain National Forest|43.40|-72.90|US|BTV,ALB,BDL||forest,hiking,mountains,nature,camping,fall foliage
pisgah national forest;pisgah;blue ridge parkway|forest|Pisgah National Forest|35.35|-82.75|US|AVL,CLT,TYS||forest,hiking,mountains,nature,camping,fall foliage
chattahoochee national forest;chattahoochee-oconee national forest|forest|Chattahoochee National Forest|34.75|-84.10|US|ATL,TYS||forest,hiking,nature,camping
shenandoah;shenandoah national park;george washington national forest|park|Shenandoah National Park|38.53|-78.44|US|IAD,DCA,RIC||forest,hiking,mountains,nature,camping,fall foliage
monongahela national forest|forest|Monongahela National Forest|38.75|-79.85|US|PIT,IAD,RIC||forest,hiking,nature,camping
superior national forest;boundary waters|forest|Superior National Forest|47.70|-91.60|US|MSP||forest,hiking,nature,camping,lakes
ozark national forest;ozarks|forest|Ozark National Forest|35.70|-93.30|US|LIT,MEM,TUL||forest,hiking,nature,camping
white river national forest;maroon bells|forest|White River National Forest|39.50|-106.90|US|EGE,DEN||forest,hiking,mountains,ski,nature,camping
coconino national forest;sedona|forest|Coconino National Forest (Sedona)|34.87|-111.76|US|FLG,PHX||forest,hiking,nature,camping
bridger-teton national forest;bridger teton national forest|forest|Bridger-Teton National Forest|43.30|-110.30|US|JAC,IDA,SLC||forest,hiking,mountains,nature,camping
mount hood national forest;mt hood;mount hood|forest|Mount Hood National Forest|45.33|-121.70|US|PDX,SEA||forest,hiking,mountains,ski,nature,camping
gifford pinchot national forest;mount st helens;mt st helens|forest|Gifford Pinchot National Forest|46.20|-121.90|US|PDX,SEA||forest,hiking,mountains,nature,camping
olympic national park;olympic national forest;hoh rainforest|park|Olympic National Park|47.80|-123.60|US|SEA,PDX||forest,hiking,mountains,nature,camping,coast
tahoe national forest;lake tahoe;tahoe|forest|Lake Tahoe & Tahoe National Forest|39.10|-120.10|US|RNO,SMF,SFO||forest,hiking,mountains,ski,nature,camping,lakes
sequoia national park;kings canyon;sequoia national forest|park|Sequoia & Kings Canyon|36.49|-118.57|US|FAT,LAX,SFO||forest,hiking,mountains,nature,camping
redwood national park;redwoods;muir woods|park|Redwood forests (Northern California)|41.21|-124.00|US|SFO,OAK,SMF,PDX||forest,hiking,nature,camping,coast
inyo national forest;mammoth lakes|forest|Inyo National Forest (Mammoth Lakes)|37.65|-118.97|US|RNO,FAT,LAS||forest,hiking,mountains,ski,nature,camping,lakes
black forest;schwarzwald|forest|Black Forest|48.00|8.20|DE|BSL,ZRH,FRA||forest,hiking,nature,food
napa;napa valley;sonoma|region|Napa Valley|38.297|-122.286|US|SFO,OAK,SMF||wine,food
new england|region|New England|43.9|-71.5|US|BOS,PVD,BDL,PWM,BTV,MHT|BOS,PWM|fall foliage,coast,food
pacific northwest|region|Pacific Northwest|46.5|-122.5|US|SEA,PDX|SEA,PDX|mountains,hiking,wine,nature
florida keys;key west|region|Florida Keys|24.70|-81.30|US|EYW,MIA,FLL|MIA,EYW|beach,scuba
hawaii|region|Hawaii|20.8|-156.9|US|HNL,OGG,KOA,LIH|HNL,OGG|beach,scuba,hiking
maui|region|Maui|20.80|-156.33|US|OGG,HNL||beach,scuba
colorado rockies;rocky mountains;rockies;aspen;vail|region|Colorado Rockies|39.6|-106.4|US|DEN,EGE,COS||mountains,ski,hiking
amalfi coast;amalfi;positano;sorrento|region|Amalfi Coast|40.634|14.602|IT|NAP,SAL,FCO||beach,food,romantic,coast
tuscany;chianti|region|Tuscany|43.46|11.14|IT|FLR,PSA,BLQ,FCO|FLR,FCO|wine,food,culture
cinque terre|region|Cinque Terre|44.128|9.708|IT|PSA,MXP,FLR||hiking,coast,food
lake como;como|region|Lake Como|45.99|9.26|IT|MXP,LIN,BGY||mountains,romantic
dolomites;south tyrol;cortina|region|Dolomites|46.41|11.84|IT|VCE,INN,MUC,BLQ|VCE,MUC|mountains,ski,hiking,wine
piedmont;barolo;langhe|region|Piedmont|44.70|8.03|IT|TRN,MXP,NCE|TRN,MXP|wine,food,mountains
swiss alps;zermatt;interlaken;jungfrau;matterhorn|region|Swiss Alps|46.56|7.98|CH|ZRH,GVA,BSL|ZRH,GVA|mountains,ski,hiking,wine
chamonix;mont blanc|region|Chamonix–Mont Blanc|45.92|6.87|FR|GVA,LYS||mountains,ski,hiking
provence|region|Provence|43.93|5.05|FR|MRS,NCE,LYS|MRS,NCE|wine,food,romantic
french riviera;cote d'azur;côte d'azur;riviera|region|French Riviera|43.70|7.27|FR|NCE,MRS||beach,food,romantic
bordeaux wine;saint-emilion;saint emilion|region|Bordeaux Wine Country|44.89|-0.15|FR|BOD,CDG||wine,food
loire valley|region|Loire Valley|47.38|0.69|FR|CDG,ORY,BOD||wine,culture
douro;douro valley|region|Douro Valley|41.16|-7.79|PT|OPO,LIS||wine,food,hiking
algarve|region|Algarve|37.10|-8.20|PT|FAO,LIS||beach,golf
rioja;basque country;san sebastian|region|Basque Country & Rioja|43.0|-2.6|ES|BIO,MAD||wine,food
andalusia;andalucia|region|Andalusia|37.4|-4.9|ES|AGP,SVQ,MAD|SVQ,AGP|culture,food,beach
slovenia;lake bled;julian alps|country|Slovenia|46.36|14.09|SI|LJU,VCE,ZAG|LJU,VCE|mountains,hiking,wine,nature
santorini|region|Santorini|36.39|25.46|GR|JTR,ATH||beach,romantic
greek islands;cyclades|region|Greek Islands|37.0|25.2|GR|ATH,JTR,JMK|JMK,JTR|beach,scuba,romantic
dalmatian coast;dalmatia|region|Dalmatian Coast|43.1|16.9|HR|SPU,DBV|SPU,DBV|beach,coast,scuba
scottish highlands;highlands|region|Scottish Highlands|57.1|-4.7|GB|EDI,MAN||mountains,hiking,whisky
iceland|country|Iceland|64.1|-21.9|IS|KEF||nature,northern lights,hiking
eiffel tower|landmark|Eiffel Tower, Paris|48.858|2.294|FR|CDG,ORY||culture,romantic
louvre|landmark|Louvre Museum, Paris|48.861|2.336|FR|CDG,ORY||culture
colosseum;vatican|landmark|Colosseum, Rome|41.890|12.492|IT|FCO,CIA||culture,history
sagrada familia|landmark|Sagrada Família, Barcelona|41.404|2.174|ES|BCN||culture
big ben;tower of london|landmark|Westminster, London|51.500|-0.124|GB|LHR,LGW,STN||culture
machu picchu|landmark|Machu Picchu|-13.163|-72.545|PE|CUZ,LIM||hiking,history
great barrier reef|landmark|Great Barrier Reef|-16.5|145.9|AU|CNS,BNE||scuba,beach,nature
mount fuji;fuji|landmark|Mount Fuji|35.36|138.73|JP|HND,NRT||mountains,hiking
statue of liberty;times square|landmark|Manhattan, New York|40.758|-73.985|US|LGA,JFK,EWR||culture,food
disney world;walt disney world|landmark|Walt Disney World|28.385|-81.564|US|MCO,TPA||family
bali|region|Bali|-8.45|115.20|ID|DPS||beach,scuba,romantic,food
maldives|country|Maldives|3.2|73.2|MV|MLE||beach,scuba,romantic
cozumel|region|Cozumel|20.42|-86.92|MX|CZM,CUN||scuba,beach
bonaire|region|Bonaire|12.17|-68.26|BQ|BON,CUR||scuba
roatan;roatán|region|Roatán|16.32|-86.53|HN|RTB||scuba,beach
belize;ambergris caye|country|Belize|17.25|-88.77|BZ|BZE||scuba,beach,nature
red sea;hurghada|region|Red Sea Riviera|27.25|33.81|EG|HRG,CAI||scuba,beach
riviera maya;tulum;playa del carmen|region|Riviera Maya|20.40|-87.30|MX|CUN,CZM||beach,scuba
cabo;los cabos;cabo san lucas|region|Los Cabos|22.89|-109.92|MX|SJD||beach
costa rica|country|Costa Rica|10.0|-84.2|CR|SJO,LIR|SJO,LIR|beach,nature,hiking
caribbean|region|Caribbean|18.2|-66.5|PR|SJU,PUJ,MBJ,NAS,AUA||beach,scuba
patagonia|region|Patagonia (via Santiago)|-41.0|-71.5|CL|SCL,EZE||mountains,hiking
safari;serengeti;masai mara|region|East Africa Safari|-1.4|35.1|KE|NBO||safari,nature
cape winelands;stellenbosch|region|Cape Winelands|-33.93|18.86|ZA|CPT,JNB||wine,food
queenstown|region|Queenstown|-45.03|168.66|NZ|ZQN,AKL||mountains,ski,hiking,wine
italy|country|Italy|42.8|12.5|IT|FCO,MXP,VCE,NAP|FCO,MXP|food,wine,culture
france|country|France|46.6|2.4|FR|CDG,NCE,LYS|CDG,NCE|food,wine,culture
spain|country|Spain|40.2|-3.7|ES|MAD,BCN,AGP|MAD,BCN|food,culture,beach
portugal|country|Portugal|39.6|-8.2|PT|LIS,OPO,FAO|LIS,OPO|food,wine,beach
greece|country|Greece|38.5|23.5|GR|ATH,JTR|ATH,JTR|beach,history
croatia|country|Croatia|45.0|15.5|HR|ZAG,SPU,DBV|ZAG,DBV|beach,coast
switzerland|country|Switzerland|46.8|8.2|CH|ZRH,GVA|ZRH,GVA|mountains,ski
austria|country|Austria|47.5|13.3|AT|VIE,SZG,INN,MUC|VIE,SZG|mountains,ski,culture
germany|country|Germany|51.0|10.4|DE|FRA,MUC,BER|FRA,MUC|culture,beer
united kingdom;uk;england;britain|country|United Kingdom|52.8|-1.5|GB|LHR,LGW,MAN,EDI|LHR,EDI|culture
ireland|country|Ireland|53.3|-7.9|IE|DUB,SNN|DUB,SNN|culture,hiking
japan|country|Japan|36.2|138.3|JP|HND,NRT,KIX|HND,KIX|food,culture
thailand|country|Thailand|13.7|100.5|TH|BKK,HKT|BKK,HKT|beach,food
vietnam|country|Vietnam|16.0|107.0|VN|SGN,HAN|HAN,SGN|food,culture
mexico|country|Mexico|21.0|-99.0|MX|MEX,CUN|MEX,CUN|beach,food
peru|country|Peru|-12.0|-75.0|PE|LIM,CUZ|LIM,CUZ|hiking,history
morocco|country|Morocco|31.6|-7.99|MA|RAK,CMN|CMN,RAK|culture,food
australia|country|Australia|-33.9|151.2|AU|SYD,MEL,BNE|SYD,MEL|beach,nature
new zealand|country|New Zealand|-41.3|174.0|NZ|AKL,ZQN|AKL,ZQN|mountains,hiking,nature
`;

export const PLACES: Place[] = RAW.trim().split('\n').map((line, i) => {
  const [names, kind, label, lat, lon, cc, gw, oj, tags] = line.split('|');
  const ojp = oj ? (oj.split(',') as [string, string]) : undefined;
  return {
    id: `p${i}`, names: names.split(';'), kind: kind as Place['kind'], label, lat: +lat, lon: +lon, cc,
    gateways: gw.split(','), openJaw: ojp, tags: tags ? tags.split(',') : [],
  };
});

// City-level theme tags for airport cities (lets "food and culture in Europe" pick real cities).
export const CITY_TAGS: Record<string, string[]> = {
  CDG: ['culture', 'food', 'romantic'], FCO: ['culture', 'food', 'history'], BCN: ['beach', 'food', 'culture', 'nightlife'],
  LIS: ['food', 'culture', 'beach'], OPO: ['wine', 'food'], HND: ['food', 'culture'], MEX: ['food', 'culture'],
  IST: ['culture', 'food', 'history'], FLR: ['wine', 'food', 'culture'], ATH: ['history', 'culture'],
  PRG: ['culture', 'beer', 'nightlife'], BUD: ['culture', 'nightlife'], BER: ['nightlife', 'culture'], AMS: ['culture'],
  LHR: ['culture'], EDI: ['culture', 'whisky'], DUB: ['culture', 'beer'], VIE: ['culture'], MSY: ['food', 'nightlife'],
  LAS: ['nightlife'], MIA: ['beach', 'nightlife'], CUN: ['beach', 'scuba'], PUJ: ['beach'], MBJ: ['beach'],
  NAS: ['beach'], AUA: ['beach'], SJU: ['beach'], HNL: ['beach'], OGG: ['beach', 'scuba'], KOA: ['scuba', 'beach'],
  CUR: ['scuba', 'beach'], HKT: ['beach', 'scuba'], DPS: ['beach', 'scuba'], BKK: ['food', 'nightlife'],
  KEF: ['northern lights', 'nature'], ANC: ['northern lights', 'nature'], DEN: ['mountains', 'ski'], SLC: ['ski', 'mountains'],
  INN: ['mountains', 'ski'], SZG: ['mountains', 'culture'], GVA: ['mountains', 'ski'], ZRH: ['mountains'],
  NCE: ['beach', 'food'], AGP: ['beach'], FAO: ['beach'], PMI: ['beach'], SPU: ['beach'], DBV: ['beach', 'culture'],
  CPT: ['wine', 'beach', 'nature'], SYD: ['beach'], MLE: ['beach', 'scuba'], NAN: ['beach', 'scuba'], PPT: ['beach', 'romantic', 'scuba'],
  SJD: ['beach'], PVR: ['beach'], LIR: ['beach', 'nature'], CZM: ['scuba'], BON: ['scuba'], RTB: ['scuba'], BZE: ['scuba'],
  CNS: ['scuba'], HRG: ['scuba'], MCO: ['family'], NRT: ['food', 'culture'], KIX: ['food', 'culture'],
};

export const THEME_WORDS: Record<string, string[]> = {
  beach: ['beach', 'beaches', 'sun', 'sunny', 'warm', 'tropical', 'island', 'islands', 'coast', 'seaside', 'surf'],
  scuba: ['scuba', 'diving', 'dive', 'snorkel', 'snorkeling', 'snorkelling', 'reef', 'reefs'],
  wine: ['wine', 'wines', 'vineyard', 'vineyards', 'winery', 'wineries', 'tasting'],
  mountains: ['mountain', 'mountains', 'alps', 'alpine', 'peaks'],
  hiking: ['hike', 'hiking', 'trek', 'trekking', 'trail', 'trails', 'outdoors'],
  ski: ['ski', 'skiing', 'snowboard', 'snowboarding', 'snow'],
  food: ['food', 'foodie', 'eat', 'eating', 'cuisine', 'restaurants', 'culinary'],
  culture: ['culture', 'museum', 'museums', 'art', 'architecture', 'city break', 'sightseeing'],
  history: ['history', 'historic', 'ruins', 'ancient'],
  romantic: ['romantic', 'honeymoon', 'anniversary'],
  nightlife: ['nightlife', 'party', 'clubbing', 'bars'],
  nature: ['nature', 'wildlife', 'national park', 'national parks', 'scenery', 'outdoors', 'wilderness'],
  forest: ['forest', 'forests', 'national forest', 'national forests', 'woods', 'woodland', 'rainforest', 'redwoods', 'trees'],
  camping: ['camping', 'camp', 'campground', 'campgrounds', 'glamping', 'rv trip', 'tent'],
  lakes: ['lake', 'lakes', 'lakeside', 'canoe', 'canoeing', 'kayaking'],
  safari: ['safari'],
  'northern lights': ['northern lights', 'aurora'],
  family: ['kids', 'theme park', 'disney'],
  'fall foliage': ['foliage', 'leaf peeping', 'autumn leaves'],
  beer: ['beer', 'brewery', 'breweries'],
  whisky: ['whisky', 'whiskey', 'scotch'],
};

export const SCOPE_WORDS: { words: string[]; continent?: string; cc?: string; label: string }[] = [
  { words: ['europe', 'european'], continent: 'EU', label: 'Europe' },
  { words: ['caribbean'], continent: 'CARIB', label: 'the Caribbean' },
  { words: ['asia', 'southeast asia'], continent: 'AS', label: 'Asia' },
  { words: ['south america', 'latin america'], continent: 'SA', label: 'South America' },
  { words: ['africa'], continent: 'AF', label: 'Africa' },
  { words: ['oceania', 'south pacific'], continent: 'OC', label: 'Oceania' },
  { words: ['the us', 'the usa', 'the states', 'domestic', 'stateside', 'in the us', 'united states', 'america'], cc: 'US', label: 'the US' },
];
