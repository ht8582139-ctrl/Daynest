'use strict';
// City data for DayNest. Each city: name, slug, lat, lng, tz, cc, country, group, method, asr.
const COUNTRY = {
  PK:'Pakistan', GB:'United Kingdom', IE:'Ireland', US:'United States', CA:'Canada', FR:'France', DE:'Germany', NL:'Netherlands', BE:'Belgium',
  ES:'Spain', IT:'Italy', AT:'Austria', CH:'Switzerland', SE:'Sweden', NO:'Norway', DK:'Denmark', FI:'Finland', PT:'Portugal', GR:'Greece',
  PL:'Poland', CZ:'Czechia', HU:'Hungary', TR:'Turkey', AE:'United Arab Emirates', SA:'Saudi Arabia', QA:'Qatar', KW:'Kuwait', BH:'Bahrain',
  OM:'Oman', AF:'Afghanistan', IN:'India', BD:'Bangladesh', AU:'Australia', NZ:'New Zealand', EG:'Egypt', JO:'Jordan', IQ:'Iraq', MA:'Morocco',
  DZ:'Algeria', TN:'Tunisia', KE:'Kenya', ZA:'South Africa', NG:'Nigeria', ID:'Indonesia', MY:'Malaysia', SG:'Singapore'
};
const GROUP_OF = c => ({PK:'PK', GB:'UK', IE:'UK', US:'US', CA:'US', AE:'GULF', SA:'GULF', QA:'GULF', KW:'GULF', BH:'GULF', OM:'GULF',
  FR:'EU', DE:'EU', NL:'EU', BE:'EU', ES:'EU', IT:'EU', AT:'EU', CH:'EU', SE:'EU', NO:'EU', DK:'EU', FI:'EU', PT:'EU', GR:'EU', PL:'EU', CZ:'EU', HU:'EU', TR:'EU'}[c] || 'WORLD');
const GROUPS = {
  PK:{ slug:'pakistan', label:'Pakistan', title:'Prayer Times in Pakistan' },
  UK:{ slug:'uk', label:'UK & Ireland', title:'Prayer Times in the UK and Ireland' },
  US:{ slug:'usa', label:'USA & Canada', title:'Prayer Times in the USA and Canada' },
  EU:{ slug:'europe', label:'Europe', title:'Prayer Times in Europe' },
  GULF:{ slug:'gulf', label:'Gulf', title:'Prayer Times in the Gulf' },
  WORLD:{ slug:'world', label:'Other regions', title:'Prayer Times Around the World' }
};
const METHOD_OF = { PK:'karachi', IN:'karachi', BD:'karachi', AF:'karachi', GB:'mwl', IE:'mwl', US:'isna', CA:'isna', TR:'diyanet', SA:'makkah',
  QA:'qatar', KW:'kuwait', AE:'gulf', BH:'gulf', OM:'gulf', EG:'egypt', FR:'uoif' };
const HANAFI = new Set(['PK','IN','BD','AF','GB']);
const rows = [];
function add(cc, tz, list){ for (const r of list) rows.push({ name:r[0], lat:r[1], lng:r[2], tz:r[3] || tz, cc }); }

add('PK','Asia/Karachi',[['Karachi',24.8607,67.0011],['Lahore',31.5204,74.3587],['Islamabad',33.6844,73.0479],['Rawalpindi',33.5651,73.0169],['Faisalabad',31.4504,73.135],['Multan',30.1978,71.4697],['Peshawar',34.0151,71.5785],['Quetta',30.1798,66.975],['Hyderabad',25.396,68.3578],['Gujranwala',32.1877,74.1945],['Sialkot',32.4945,74.5229],['Sargodha',32.0836,72.6711],['Bahawalpur',29.3544,71.6911],['Sukkur',27.7052,68.8574],['Abbottabad',34.1688,73.2215],['Mardan',34.1986,72.0404],['Muzaffarabad',34.37,73.4711],['Gilgit',35.9208,74.3144]]);
add('GB','Europe/London',[['London',51.5074,-0.1278],['Birmingham',52.4862,-1.8904],['Manchester',53.4808,-2.2426],['Bradford',53.796,-1.7594],['Leeds',53.8008,-1.5491],['Leicester',52.6369,-1.1398],['Sheffield',53.3811,-1.4701],['Liverpool',53.4084,-2.9916],['Nottingham',52.9548,-1.1581],['Bristol',51.4545,-2.5879],['Luton',51.8787,-0.42],['Slough',51.5105,-0.595],['Cardiff',51.4816,-3.1791],['Glasgow',55.8642,-4.2518],['Edinburgh',55.9533,-3.1883],['Belfast',54.5973,-5.9301],
  ['Oldham',53.5409,-2.1114],['Blackburn',53.7488,-2.4880],['Bolton',53.5769,-2.4282],['Coventry',52.4068,-1.5197],['Derby',52.9225,-1.4746],['Newcastle',54.9783,-1.6178],['Southampton',50.9097,-1.4044],['Wolverhampton',52.5870,-2.1288],['Walsall',52.5860,-1.9829],['Huddersfield',53.6458,-1.7850],['Dewsbury',53.6910,-1.6298],['Rochdale',53.6097,-2.1561],['Burnley',53.7893,-2.2405],['Peterborough',52.5695,-0.2405],['Oxford',51.7520,-1.2577],['Cambridge',52.2053,0.1218],['Reading',51.4543,-0.9781],['Milton Keynes',52.0406,-0.7594],['Aberdeen',57.1497,-2.0943],['Stoke-on-Trent',53.0027,-2.1794]]);
add('IE','Europe/Dublin',[['Dublin',53.3498,-6.2603]]);
add('US','America/New_York',[['New York',40.7128,-74.006],['Los Angeles',34.0522,-118.2437,'America/Los_Angeles'],['Chicago',41.8781,-87.6298,'America/Chicago'],['Houston',29.7604,-95.3698,'America/Chicago'],['Dallas',32.7767,-96.797,'America/Chicago'],['Washington DC',38.9072,-77.0369],['Atlanta',33.749,-84.388],['Detroit',42.3314,-83.0458,'America/Detroit'],['Philadelphia',39.9526,-75.1652],['San Francisco',37.7749,-122.4194,'America/Los_Angeles'],['Boston',42.3601,-71.0589],['Seattle',47.6062,-122.3321,'America/Los_Angeles'],['Miami',25.7617,-80.1918],['Phoenix',33.4484,-112.074,'America/Phoenix'],['Denver',39.7392,-104.9903,'America/Denver'],['Minneapolis',44.9778,-93.265,'America/Chicago'],
  ['Dearborn',42.3223,-83.1763,'America/Detroit'],['Jersey City',40.7178,-74.0431],['Austin',30.2672,-97.7431,'America/Chicago'],['San Jose',37.3382,-121.8863,'America/Los_Angeles'],['San Diego',32.7157,-117.1611,'America/Los_Angeles'],['Orlando',28.5383,-81.3792],['Charlotte',35.2271,-80.8431]]);
add('CA','America/Toronto',[['Toronto',43.6532,-79.3832],['Montreal',45.5017,-73.5673],['Vancouver',49.2827,-123.1207,'America/Vancouver'],['Mississauga',43.589,-79.6441],['Calgary',51.0447,-114.0719,'America/Edmonton'],['Edmonton',53.5461,-113.4938,'America/Edmonton'],['Ottawa',45.4215,-75.6972]]);
add('FR','Europe/Paris',[['Paris',48.8566,2.3522],['Marseille',43.2965,5.3698],['Lyon',45.764,4.8357],['Lille',50.6292,3.0573]]);
add('DE','Europe/Berlin',[['Berlin',52.52,13.405],['Munich',48.1351,11.582],['Frankfurt',50.1109,8.6821],['Hamburg',53.5511,9.9937],['Cologne',50.9375,6.9603],['Stuttgart',48.7758,9.1829],['Dusseldorf',51.2277,6.7735]]);
add('NL','Europe/Amsterdam',[['Amsterdam',52.3676,4.9041],['Rotterdam',51.9244,4.4777],['The Hague',52.0705,4.3007],['Utrecht',52.0907,5.1214]]);
add('BE','Europe/Brussels',[['Brussels',50.8503,4.3517],['Antwerp',51.2194,4.4025]]);
add('ES','Europe/Madrid',[['Madrid',40.4168,-3.7038],['Barcelona',41.3874,2.1686],['Valencia',39.4699,-0.3763]]);
add('IT','Europe/Rome',[['Rome',41.9028,12.4964],['Milan',45.4642,9.19],['Turin',45.0703,7.6869]]);
add('AT','Europe/Vienna',[['Vienna',48.2082,16.3738]]);
add('CH','Europe/Zurich',[['Zurich',47.3769,8.5417],['Geneva',46.2044,6.1432]]);
add('SE','Europe/Stockholm',[['Stockholm',59.3293,18.0686],['Gothenburg',57.7089,11.9746],['Malmo',55.605,13.0038]]);
add('NO','Europe/Oslo',[['Oslo',59.9139,10.7522]]);
add('DK','Europe/Copenhagen',[['Copenhagen',55.6761,12.5683]]);
add('FI','Europe/Helsinki',[['Helsinki',60.1699,24.9384]]);
add('PT','Europe/Lisbon',[['Lisbon',38.7223,-9.1393]]);
add('GR','Europe/Athens',[['Athens',37.9838,23.7275]]);
add('PL','Europe/Warsaw',[['Warsaw',52.2297,21.0122]]);
add('CZ','Europe/Prague',[['Prague',50.0755,14.4378]]);
add('HU','Europe/Budapest',[['Budapest',47.4979,19.0402]]);
add('TR','Europe/Istanbul',[['Istanbul',41.0082,28.9784],['Ankara',39.9334,32.8597],['Izmir',38.4237,27.1428]]);
add('AE','Asia/Dubai',[['Dubai',25.2048,55.2708],['Abu Dhabi',24.4539,54.3773],['Sharjah',25.3463,55.4209],['Ajman',25.4052,55.5136],['Ras Al Khaimah',25.7895,55.9432],['Al Ain',24.2075,55.7447]]);
add('SA','Asia/Riyadh',[['Riyadh',24.7136,46.6753],['Jeddah',21.4858,39.1925],['Makkah',21.3891,39.8579],['Madinah',24.5247,39.5692],['Dammam',26.4207,50.0888],['Khobar',26.2172,50.1971],['Taif',21.2703,40.4158],['Tabuk',28.3838,36.555],['Abha',18.2164,42.5053]]);
add('QA','Asia/Qatar',[['Doha',25.2854,51.531]]);
add('KW','Asia/Kuwait',[['Kuwait City',29.3759,47.9774]]);
add('BH','Asia/Bahrain',[['Manama',26.2285,50.586]]);
add('OM','Asia/Muscat',[['Muscat',23.588,58.3829],['Salalah',17.0151,54.0924],['Sohar',24.3476,56.7094]]);
add('AF','Asia/Kabul',[['Kabul',34.5553,69.2075]]);
add('IN','Asia/Kolkata',[['Delhi',28.6139,77.209],['Mumbai',19.076,72.8777],['Kolkata',22.5726,88.3639]]);
add('BD','Asia/Dhaka',[['Dhaka',23.8103,90.4125]]);
add('AU','Australia/Sydney',[['Sydney',-33.8688,151.2093],['Melbourne',-37.8136,144.9631,'Australia/Melbourne']]);
add('NZ','Pacific/Auckland',[['Auckland',-36.8485,174.7633]]);
add('EG','Africa/Cairo',[['Cairo',30.0444,31.2357]]);
add('JO','Asia/Amman',[['Amman',31.9454,35.9284]]);
add('IQ','Asia/Baghdad',[['Baghdad',33.3152,44.3661]]);
add('MA','Africa/Casablanca',[['Casablanca',33.5731,-7.5898]]);
add('DZ','Africa/Algiers',[['Algiers',36.7538,3.0588]]);
add('TN','Africa/Tunis',[['Tunis',36.8065,10.1815]]);
add('KE','Africa/Nairobi',[['Nairobi',-1.2921,36.8219]]);
add('ZA','Africa/Johannesburg',[['Johannesburg',-26.2041,28.0473],['Cape Town',-33.9249,18.4241]]);
add('NG','Africa/Lagos',[['Lagos',6.5244,3.3792]]);
add('ID','Asia/Jakarta',[['Jakarta',-6.2088,106.8456]]);
add('MY','Asia/Kuala_Lumpur',[['Kuala Lumpur',3.139,101.6869]]);
add('SG','Asia/Singapore',[['Singapore',1.3521,103.8198]]);

const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const CITIES = rows.map(r => ({ ...r, slug: slugify(r.name), country: COUNTRY[r.cc], group: GROUP_OF(r.cc), method: METHOD_OF[r.cc] || 'mwl', asr: HANAFI.has(r.cc) ? 'hanafi' : 'shafi' }));
const seen = new Set();
for (const c of CITIES) { if (seen.has(c.slug)) throw new Error('duplicate slug ' + c.slug); seen.add(c.slug); }
module.exports = { CITIES, GROUPS, COUNTRY, slugify };
