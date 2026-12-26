'use strict';
/* DayNest static site generator. Usage: node build.js [https://yourdomain.com] [path/to/app.html]
   No dependencies. Output goes to ./site */
const fs = require('fs');
const path = require('path');
const { CITIES, GROUPS } = require('./cities');
const P = require('./prayer');
const { guides, legal, esc } = require('./pages-text');
const { patchApp } = require('./app-patch');

const ROOT = __dirname, OUT = path.join(ROOT, 'site');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
if (process.argv[2]) cfg.siteUrl = process.argv[2];
cfg.siteUrl = cfg.siteUrl.replace(/\/+$/, '');
const APP_SRC = process.argv[3] || path.join(ROOT, 'app.html');
const NOW = new Date();
const ISO = NOW.toISOString().slice(0, 10);
cfg.updated = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(NOW);
const warnings = [];
if (/YOUR-DOMAIN/.test(cfg.siteUrl)) warnings.push('siteUrl is still the placeholder. Run: node build.js https://yourdomain.com');
if (/YOUR-DOMAIN/.test(cfg.contactEmail)) warnings.push('contactEmail in config.json is still the placeholder.');
if (/YOUR /.test(cfg.operatorName + cfg.operatorCountry)) warnings.push('operatorName / operatorCountry in config.json are placeholders (used in the privacy policy).');
if (!cfg.adsenseClient) warnings.push('adsenseClient is empty, so ad slots are hidden (expected until AdSense approves your site).');

// ---------- helpers ----------
const w = (rel, data) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
const cityBy = {}; CITIES.forEach(c => cityBy[c.slug] = c);
const GN = Object.fromEntries(Object.entries(GROUPS).map(([k, g]) => [g.slug, k]));
const H12 = new Set(['US', 'CA', 'AU', 'NZ', 'PK', 'IN', 'BD', 'EG', 'SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'JO', 'IQ', 'MY']);
const dtfCache = {};
function dtf(tz, key, opts) { const k = tz + key; return dtfCache[k] || (dtfCache[k] = new Intl.DateTimeFormat('en-US', { timeZone: tz, ...opts })); }
function localParts(d, tz) { const o = {}; dtf(tz, 'p', { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(d).forEach(x => { if (x.type !== 'literal') o[x.type] = +x.value; }); return o; }
function offsetMs(d, tz) { const p = localParts(d, tz); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(d.getTime() / 1000) * 1000; }
function todayIn(tz) { const p = localParts(NOW, tz); return { y: p.year, m: p.month, d: p.day }; }
function fmtTime(d, c) {
  if (!d) return '—';
  if (H12.has(c.cc)) return dtf(c.tz, 'h12', { hour: 'numeric', minute: '2-digit', hour12: true }).format(d);
  return dtf(c.tz, 'h23', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
}
const asrF = c => c.asr === 'hanafi' ? 2 : 1;
const calc = (c, y, m, d, asr) => P.times(y, m, d, c.lat, c.lng, c.method, asr || asrF(c));
function mins(c, d, y, m, day) { return d ? (d.getTime() + offsetMs(d, c.tz) - Date.UTC(y, m - 1, day)) / 60000 : NaN; }
function hm(mn) { if (!Number.isFinite(mn)) return '—'; const t = Math.round(mn), h = Math.floor(((t % 1440) + 1440) % 1440 / 60), m = ((t % 60) + 60) % 60; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + (t >= 1440 ? ' (+1 day)' : ''); }
function dur(mn) { const t = Math.round(mn); return Math.floor(t / 60) + 'h ' + String(t % 60).padStart(2, '0') + 'm'; }
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (y, m, d) => `${d} ${MON[m - 1]} ${y}`;
const hav = (a, b) => { const R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r; const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const url = p => cfg.siteUrl + p;

// ---------- layout ----------
const LOGO = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>';
const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#1E6B47"/><g transform="translate(4 4) scale(1)" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></g></svg>`;
function ad(slot) { return `<div class="adslot" data-slot="${slot}"${cfg.adsenseClient ? '' : ' hidden'} aria-label="Advertisement"></div>`; }
function layout({ title, desc, path: p, body, jsonld, noindex, scripts = true }) {
  const t = esc(title.length > 62 && !/DayNest/.test(title) ? title : title);
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url(p)}">
<meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
<meta name="theme-color" content="#1E6B47">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(cfg.siteName)}"><meta property="og:title" content="${t}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url(p)}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/style.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
</head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head"><div class="wrap">
<a class="brand" href="/"><span class="logo">${LOGO}</span>${esc(cfg.siteName)}</a>
<button class="burger" data-nav-toggle aria-expanded="false" aria-controls="nav">Menu</button>
<nav class="nav" id="nav" data-nav aria-label="Main"><a href="/prayer-times/">Prayer times</a><a href="/guides/">Guides</a><a href="/about/">About</a><a class="cta" href="/app/">Open the app</a></nav>
</div></header>
<main id="main"><div class="wrap">
${body}
</div></main>
<footer class="site-foot"><div class="wrap"><div class="cols">
<div><b>${esc(cfg.siteName)}</b>Free prayer times and everyday tools. No sign-up, no tracking.</div>
<div><b>Prayer times</b>${Object.values(GROUPS).map(g => `<a href="/prayer-times/${g.slug}/">${esc(g.label)}</a>`).join('')}</div>
<div><b>Learn</b><a href="/guides/how-prayer-times-are-calculated/">How times are calculated</a><a href="/guides/prayer-time-calculation-methods/">Methods compared</a><a href="/guides/">All guides</a></div>
<div><b>Company</b><a href="/about/">About</a><a href="/contact/">Contact</a><a href="/privacy/">Privacy policy</a><a href="/terms/">Terms</a></div>
</div><p style="margin-top:18px">© ${NOW.getUTCFullYear()} ${esc(cfg.siteName)}. Prayer times are a calculation aid. Follow your local mosque for official timetables.</p></div></footer>
${scripts ? `<script src="/assets/config.js"></script><script src="/assets/cities-data.js"></script><script src="/assets/prayer.js"></script><script src="/assets/site.js" defer></script>` : ''}
</body></html>`;
}
const crumbs = items => `<nav class="crumbs" aria-label="Breadcrumb">${items.map((it, i) => i < items.length - 1 ? `<a href="${it[1]}">${esc(it[0])}</a> › ` : esc(it[0])).join('')}</nav>`;
const crumbLD = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it[0], item: url(it[1]) })) });
const tile = c => `<a class="tile" href="/prayer-times/${c.slug}/">${esc(c.name)}<small>${esc(c.country)}</small></a>`;

// ---------- unique per-city content ----------
const COUNTRY_NOTE = {
  PK: 'In Pakistan most people follow the Hanafi school for Asr and the University of Islamic Sciences, Karachi, angles for Fajr and Isha. Local mosque timetables and Ruet-e-Hilal calendars may differ by a minute or two from a calculation.',
  GB: 'In the UK, many mosques publish their own yearly timetable, and some are based on the Birmingham Central Mosque or the London Unified Prayer Timetable. Mosques in the UK often use Hanafi Asr in communities of South Asian heritage and standard Asr elsewhere. Because the UK is far north, summer Fajr and Isha are the times that mosques most often set differently.',
  IE: 'Ireland is far north, so in summer the sky stays bright late into the night and Fajr and Isha are usually estimated. The Irish mosque and community timetable is the one to follow.',
  US: 'In the USA and Canada the ISNA method (15° for Fajr and Isha) is the most common, although some mosques use a different angle or a fixed minutes-after-Maghrib rule for Isha. Clocks change for daylight saving time, and the times on this page follow the local clock automatically.',
  CA: 'In Canada the ISNA method (15° for Fajr and Isha) is the most common. At Canadian latitudes the summer twilight is long, so Fajr and Isha are often estimated and mosques may follow their own rule.',
  FR: 'In France the UOIF (12°) angle is widely used, which gives a later Fajr and an earlier Isha than the Muslim World League.',
  TR: 'In Turkey the Diyanet (Presidency of Religious Affairs) timetable is the official one. Diyanet adds a few minutes of caution to some times, so a pure calculation can differ by a few minutes.',
  SA: 'In Saudi Arabia the Umm al-Qura calendar is the official one, with Isha fixed at 90 minutes after Maghrib. Umm al-Qura sets Isha to 120 minutes in Ramadan, which is not reflected in this page.',
  AE: 'In the UAE the official timetables are published by the authorities of each emirate and generally add a few minutes of precaution. Isha is 90 minutes after Maghrib in the Gulf method used here.',
  QA: 'In Qatar the Ministry of Awqaf publishes the official timetable. Isha is 90 minutes after Maghrib.',
  KW: 'In Kuwait the Ministry of Awqaf publishes the official timetable. The Kuwait method uses 18° for Fajr and 17.5° for Isha.',
  BH: 'In Bahrain the Gulf-region method used here sets Isha at 90 minutes after Maghrib.',
  OM: 'In Oman the Gulf-region method used here sets Isha at 90 minutes after Maghrib.'
};
const GROUP_NOTE = {
  EU: 'Across continental Europe, communities often follow the timetable of the largest local mosque or of a national Muslim council. At latitudes above about 48° N, Fajr and Isha are estimated in the summer months.',
  WORLD: 'Check which calculation your local community follows. Many countries have a national religious authority that publishes official timetables.'
};
const METHOD_TXT = {
  karachi: 'the University of Islamic Sciences, Karachi, method, which uses 18° below the horizon for both Fajr and Isha',
  mwl: 'the Muslim World League method, which uses 18° for Fajr and 17° for Isha',
  isna: 'the ISNA method, which uses 15° for both Fajr and Isha',
  makkah: 'the Umm al-Qura method, which uses 18.5° for Fajr and sets Isha 90 minutes after Maghrib',
  gulf: 'the Gulf Region method, which uses 19.5° for Fajr and sets Isha 90 minutes after Maghrib',
  qatar: 'the Qatar method, which uses 18° for Fajr and sets Isha 90 minutes after Maghrib',
  kuwait: 'the Kuwait method, which uses 18° for Fajr and 17.5° for Isha',
  egypt: 'the Egyptian General Authority of Survey method, which uses 19.5° for Fajr and 17.5° for Isha',
  diyanet: 'the Diyanet (Turkey) method, which uses 18° for Fajr and 17° for Isha',
  uoif: 'the UOIF (France) method, which uses 12° for both Fajr and Isha'
};

function yearData(c, Y) {
  const rows = [];
  for (let doy = 0; doy < 366; doy++) {
    const dt = new Date(Date.UTC(Y, 0, 1 + doy)); if (dt.getUTCFullYear() !== Y) break;
    const m = dt.getUTCMonth() + 1, d = dt.getUTCDate(), t = calc(c, Y, m, d), off = t.dhuhr ? offsetMs(t.dhuhr, c.tz) : 0;
    const mn = x => x ? (x.getTime() + off - Date.UTC(Y, m - 1, d)) / 60000 : NaN;
    rows.push({ m, d, fajr: mn(t.fajr), sunrise: mn(t.sunrise), maghrib: mn(t.maghrib), isha: mn(t.isha), len: mn(t.maghrib) - mn(t.sunrise), est: t.est, off });
  }
  return rows;
}
const ext = (rows, k, fn) => rows.reduce((b, r) => (Number.isFinite(r[k]) && (b === null || fn(r[k], b[k]))) ? r : b, null);
const dm = r => r ? `${r.d} ${MON[r.m - 1].slice(0, 3)}` : '';

function chartSVG(rows, c) {
  const W = 720, Hh = 300, L = 44, R = 12, T = 14, B = 28;
  const pts = rows.filter((r, i) => i % 5 === 0 || i === rows.length - 1);
  const keys = [['fajr', '#3B6EA8'], ['sunrise', '#D9822B'], ['maghrib', '#C2503C'], ['isha', '#7B5EA7']];
  const vals = pts.flatMap(r => keys.map(k => r[k[0]])).filter(Number.isFinite);
  if (!vals.length) return '';
  const lo = Math.floor(Math.min(...vals) / 60) * 60, hi = Math.ceil(Math.max(...vals) / 60) * 60;
  const x = i => L + (W - L - R) * i / (pts.length - 1), y = v => T + (Hh - T - B) * (1 - (v - lo) / (hi - lo || 1));
  let g = '';
  for (let h = lo; h <= hi; h += 60) g += `<line class="grid-l" x1="${L}" x2="${W - R}" y1="${y(h).toFixed(1)}" y2="${y(h).toFixed(1)}"/><text x="${L - 6}" y="${(y(h) + 4).toFixed(1)}" text-anchor="end">${String(Math.floor(h / 60) % 24).padStart(2, '0')}:00</text>`;
  const mi = pts.map((r, i) => [r, i]).filter(([r]) => r.d <= 5 && r.m % 2 === 1);
  mi.forEach(([r, i]) => { g += `<text x="${x(i).toFixed(1)}" y="${Hh - 8}" text-anchor="middle">${MON[r.m - 1].slice(0, 3)}</text>`; });
  const lines = keys.map(([k, col]) => `<polyline fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round" points="${pts.map((r, i) => Number.isFinite(r[k]) ? x(i).toFixed(1) + ',' + y(r[k]).toFixed(1) : '').filter(Boolean).join(' ')}"/>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Fajr, sunrise, Maghrib and Isha times through the year in ${esc(c.name)}"><title>Fajr, sunrise, Maghrib and Isha through the year in ${esc(c.name)} (local time)</title>${g}${lines}</svg><div class="legend">${keys.map(([k, col]) => `<span><i style="background:${col}"></i>${k === 'maghrib' ? 'Maghrib (sunset)' : k[0].toUpperCase() + k.slice(1)}</span>`).join('')}</div></div>`;
}

function cityPage(c) {
  const Y = cfg.statYear || NOW.getUTCFullYear(), t0 = todayIn(c.tz), tt = calc(c, t0.y, t0.m, t0.d), ttOther = calc(c, t0.y, t0.m, t0.d, c.asr === 'hanafi' ? 1 : 2);
  const yr = yearData(c, Y), M = P.METHODS[c.method], grp = GROUPS[c.group];
  const estMonths = [...new Set(yr.filter(r => r.est.fajr || r.est.isha).map(r => r.m))];
  const estDays = yr.filter(r => r.est.fajr || r.est.isha).length;
  const offJan = offsetMs(new Date(Date.UTC(Y, 0, 15, 12)), c.tz), offJul = offsetMs(new Date(Date.UTC(Y, 6, 15, 12)), c.tz);
  const dst = offJan !== offJul;
  const eF = ext(yr, 'fajr', (a, b) => a < b), lF = ext(yr, 'fajr', (a, b) => a > b), eI = ext(yr, 'isha', (a, b) => a < b), lI = ext(yr, 'isha', (a, b) => a > b);
  const longD = ext(yr, 'len', (a, b) => a > b), shortD = ext(yr, 'len', (a, b) => a < b);
  const near = CITIES.filter(x => x.slug !== c.slug).map(x => [x, hav(c, x)]).sort((a, b) => a[1] - b[1]).slice(0, 6);
  const asrName = c.asr === 'hanafi' ? 'Hanafi' : 'standard';
  const asrOther = c.asr === 'hanafi' ? 'standard' : 'Hanafi';
  const dateStr = longDate(t0.y, t0.m, t0.d);
  const items = [['Home', '/'], ['Prayer times', '/prayer-times/'], [grp.label, `/prayer-times/${grp.slug}/`], [c.name, `/prayer-times/${c.slug}/`]];
  const todayRows = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k => `<tr data-p="${k}"><th scope="row">${k[0].toUpperCase() + k.slice(1)}</th><td>${fmtTime(tt[k], c)}</td></tr>`).join('');
  const dim = new Date(Date.UTC(t0.y, t0.m, 0)).getUTCDate();
  let mrows = '';
  for (let d = 1; d <= dim; d++) { const x = calc(c, t0.y, t0.m, d), wd = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(t0.y, t0.m - 1, d, 12))); mrows += `<tr${d === t0.d ? ' class="is-today"' : ''}><th scope="row">${d} <small>${wd}</small></th>${['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k => `<td>${fmtTime(x[k], c)}</td>`).join('')}</tr>`; }
  const countryNote = COUNTRY_NOTE[c.cc] || GROUP_NOTE[c.group] || '';
  const hiLat = estMonths.length ? `<div class="note"><b>Summer note for ${esc(c.name)}.</b> At ${Math.abs(c.lat).toFixed(1)}° ${c.lat >= 0 ? 'N' : 'S'} the sun does not go far enough below the horizon for the ${M.short} angles on about ${estDays} days a year (${estMonths.map(m => MON[m - 1]).join(', ')}). On those days Fajr and Isha are <b>estimated</b> with the angle-based night-fraction rule. Many mosques set their own rule for these weeks, so follow your local timetable. <a href="/guides/fajr-isha-summer-uk-northern-europe/">Read why this happens</a>.</div>` : '';
  const faq = [
    [`What time is Fajr in ${c.name} today?`, `On ${dateStr}, Fajr in ${c.name} begins at ${fmtTime(tt.fajr, c)} and sunrise is at ${fmtTime(tt.sunrise, c)} (${asrName} Asr, ${M.short} method). The live table at the top of this page always shows today’s times in your browser.`],
    [`Which calculation method is used for ${c.name}?`, `${c.name} uses ${METHOD_TXT[c.method]}. This is the usual choice in ${c.country}. If your local mosque uses a different method its times may differ.`],
    [`Does ${c.name} use Hanafi or standard Asr?`, `This page defaults to ${asrName} Asr, which is ${fmtTime(tt.asr, c)} today. The ${asrOther} Asr time is ${fmtTime(ttOther.asr, c)}. You can switch between them using the Asr selector above the timetable.`],
    estMonths.length ? [`Why are Fajr and Isha in ${c.name} marked as estimated in summer?`, `Because the sun stays too close to the horizon for true dawn and full night to be reached on those dates. The times shown use the night-fraction rule. Your mosque may use a different rule.`]
      : [`How accurate are these prayer times for ${c.name}?`, `They are calculated from the sun’s position for ${c.name}’s coordinates (${c.lat.toFixed(3)}°, ${c.lng.toFixed(3)}°). Calculated times typically agree with published timetables to within a few minutes, but a mosque may add a safety margin. Follow your local mosque if you have one.`],
    [`Is there an app for ${c.name} prayer times?`, `Yes. The free DayNest app shows the same times with a next-prayer countdown, plus expenses, savings goals, tasks and habits. It works in your browser, needs no sign-up and keeps your data on your device.`]
  ];
  const title = `Prayer Times in ${c.name} Today (Fajr to Isha) | ${cfg.siteName}`;
  const desc = `Today’s Fajr, Dhuhr, Asr, Maghrib and Isha times for ${c.name}, ${c.country}. Monthly timetable, next-prayer countdown and a yearly chart. Method: ${M.name}.`;
  const body = `${crumbs(items)}
<div data-city-page="${c.slug}">
<h1>Prayer Times in ${esc(c.name)}, ${esc(c.country)}</h1>
<p class="lead">Today’s Fajr, Dhuhr, Asr, Maghrib and Isha times for ${esc(c.name)}, with a countdown to the next prayer. Calculated live in your browser with the ${esc(M.name)} method and ${asrName} Asr.</p>
<section class="card live" aria-label="Today’s prayer times in ${esc(c.name)}">
<div class="live-head"><div><div class="eyebrow" data-live-date>${dateStr} · ${esc(c.name)}</div><div class="hint" data-live-hijri></div></div>
<div class="next" data-next><span class="name" data-next-name>Next prayer</span><b data-next-time></b><span data-next-in></span></div></div>
<table class="ptab"><caption class="hint" style="text-align:start;caption-side:bottom">Times in ${esc(c.tz.replace('_', ' '))} local time</caption><tbody data-live-body>${todayRows}</tbody></table>
<div class="ctrl"><label>Time format <select data-ctl-clock><option value="12">12-hour</option><option value="24">24-hour</option></select></label><label>Asr <select data-ctl-asr><option value="shafi">Standard (Shafi’i, Maliki, Hanbali)</option><option value="hanafi">Hanafi</option></select></label></div>
<div class="note" data-est hidden>Fajr or Isha today is estimated because the sky does not get dark enough for the usual angle. See the note below.</div>
<p class="meta" data-method-line>${esc(M.name)} · Asr: ${c.asr === 'hanafi' ? 'Hanafi' : 'Standard'} · ${esc(c.tz)}</p>
</section>
${ad('top')}
${hiLat}
<h2>${esc(c.name)} prayer timetable for the month</h2>
<div data-month><div class="mnav"><button data-month-prev aria-label="Previous month">‹ Prev</button><b data-month-label>${MON[t0.m - 1]} ${t0.y}</b><button data-month-next aria-label="Next month">Next ›</button></div>
<div class="scroll"><table class="mtab"><thead><tr><th>Day</th><th>Fajr</th><th>Sunrise</th><th>Dhuhr</th><th>Asr</th><th>Maghrib</th><th>Isha</th></tr></thead><tbody data-month-body>${mrows}</tbody></table></div></div>
${ad('mid')}
<h2>${esc(c.name)} through the year ${Y}</h2>
<p>These figures come from the same calculation as the timetable, run for every day of ${Y} using ${esc(M.short)} angles and ${asrName} Asr.</p>
<div class="stats">
<div class="stat"><b>${hm(eF.fajr)}</b><span>Earliest Fajr (${dm(eF)})</span></div>
<div class="stat"><b>${hm(lF.fajr)}</b><span>Latest Fajr (${dm(lF)})</span></div>
<div class="stat"><b>${hm(eI.isha)}</b><span>Earliest Isha (${dm(eI)})</span></div>
<div class="stat"><b>${hm(lI.isha)}</b><span>Latest Isha (${dm(lI)})</span></div>
<div class="stat"><b>${dur(longD.len)}</b><span>Longest day, sunrise to sunset (${dm(longD)})</span></div>
<div class="stat"><b>${dur(shortD.len)}</b><span>Shortest day (${dm(shortD)})</span></div>
</div>
${chartSVG(yr, c)}
<h2>About prayer times in ${esc(c.name)}</h2>
<div class="prose">
<p>${esc(c.name)} is at ${Math.abs(c.lat).toFixed(2)}° ${c.lat >= 0 ? 'north' : 'south'} and ${Math.abs(c.lng).toFixed(2)}° ${c.lng >= 0 ? 'east' : 'west'} and uses the ${esc(c.tz)} time zone. ${dst ? `Clocks change for daylight saving time here, so the same prayer moves by an hour on the local clock when the change happens. The times on this page follow the local clock automatically.` : `There is no daylight saving change in this time zone, so the local clock offset stays the same all year.`}</p>
<p>Here the timetable uses ${METHOD_TXT[c.method]}. Over the year, Fajr in ${esc(c.name)} moves between ${hm(eF.fajr)} and ${hm(lF.fajr)}, and Isha between ${hm(eI.isha)} and ${hm(lI.isha)}. Daylight from sunrise to sunset ranges from ${dur(shortD.len)} to ${dur(longD.len)}.</p>
${countryNote ? `<p>${esc(countryNote)}</p>` : ''}
<p>Asr is shown for both common definitions. Today in ${esc(c.name)}, ${asrName} Asr is at ${fmtTime(tt.asr, c)} and ${asrOther} Asr is at ${fmtTime(ttOther.asr, c)}. <a href="/guides/hanafi-vs-shafii-asr/">What is the difference?</a></p>
</div>
<h2>Frequently asked questions</h2>
${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
<div class="cta-box"><h2>Take ${esc(c.name)} prayer times with you</h2><p>The free DayNest app shows these times with a countdown, and also tracks expenses, savings goals, tasks and habits. No sign-up. Works in English, Arabic and Roman Urdu.</p><a class="btn" href="/app/?city=${encodeURIComponent(c.name)}#namaz">Open the app for ${esc(c.name)}</a></div>
${ad('bottom')}
<h2>Nearby cities</h2>
<div class="grid">${near.map(([x]) => tile(x)).join('')}</div>
<p style="margin-top:14px"><a href="/prayer-times/${grp.slug}/">All ${esc(grp.label)} cities</a> · <a href="/guides/how-prayer-times-are-calculated/">How prayer times are calculated</a> · <a href="/guides/prayer-time-calculation-methods/">Methods compared</a></p>
</div>`;
  return layout({ title, desc, path: `/prayer-times/${c.slug}/`, body, jsonld: crumbLD(items) });
}

// ---------- context for guides ----------
function buildGuideCtx() {
  const y0 = NOW.getUTCFullYear(), jy = (NOW.getUTCMonth() > 5 || (NOW.getUTCMonth() === 5 && NOW.getUTCDate() > 21)) ? y0 + 1 : y0;
  const names = ['london', 'manchester', 'glasgow', 'aberdeen', 'oslo', 'stockholm', 'helsinki'];
  const june = names.map(s => {
    const c = cityBy[s], t = calc(c, jy, 6, 21), a = mins(c, t.sunrise, jy, 6, 21), b = mins(c, t.maghrib, jy, 6, 21);
    return { slug: s, name: c.name, fajr: fmtTime(t.fajr, { ...c, cc: 'GB' }), sunrise: fmtTime(t.sunrise, { ...c, cc: 'GB' }), maghrib: fmtTime(t.maghrib, { ...c, cc: 'GB' }), isha: fmtTime(t.isha, { ...c, cc: 'GB' }), estF: !!t.est.fajr, estI: !!t.est.isha, len: dur(b - a) };
  });
  const tdy = c => todayIn(c.tz);
  const asrNames = ['london', 'new-york', 'karachi', 'dubai', 'toronto', 'oslo'];
  const asrCmp = asrNames.map(s => {
    const c = cityBy[s], t = tdy(c), a = calc(c, t.y, t.m, t.d, 1), h = calc(c, t.y, t.m, t.d, 2), a2 = calc(c, jy, 6, 21, 1), h2 = calc(c, jy, 6, 21, 2);
    const cc = { ...c, cc: 'GB' };
    return { slug: s, name: c.name, std: fmtTime(a.asr, cc), han: fmtTime(h.asr, cc), diff: Math.round((h.asr - a.asr) / 60000), stdJ: fmtTime(a2.asr, cc), hanJ: fmtTime(h2.asr, cc), diffJ: Math.round((h2.asr - a2.asr) / 60000) };
  });
  const m = cityBy['manchester'], tm = tdy(m), fi = calc({ ...m, method: 'isna' }, tm.y, tm.m, tm.d), fm = calc({ ...m, method: 'mwl' }, tm.y, tm.m, tm.d);
  return { METHODS: P.METHODS, june, juneLabel: longDate(jy, 6, 21), todayLabel: longDate(tm.y, tm.m, tm.d), asrCmp,
    fajrCmp: { isna: fmtTime(fi.fajr, { ...m, cc: 'GB' }), mwl: fmtTime(fm.fajr, { ...m, cc: 'GB' }), diff: Math.round((fi.fajr - fm.fajr) / 60000) } };
}

// ---------- build ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const sitemap = [];
const addMap = (p, pr = '0.6') => sitemap.push([p, pr]);

// assets
w('assets/style.css', fs.readFileSync(path.join(ROOT, 'style.css')));
w('assets/site.js', fs.readFileSync(path.join(ROOT, 'site.js')));
w('assets/prayer.js', fs.readFileSync(path.join(ROOT, 'prayer.js')));
w('assets/favicon.svg', FAVICON);
w('assets/config.js', `window.DAYNEST=${JSON.stringify({ siteName: cfg.siteName, adsenseClient: cfg.adsenseClient, adSlots: cfg.adSlots })};`);
w('assets/cities-data.js', `window.DN_CITIES=${JSON.stringify(CITIES.map(c => [c.name, c.slug, c.lat, c.lng, c.tz, c.cc, c.method, c.asr, c.country]))};`);

// city pages
for (const c of CITIES) { w(`prayer-times/${c.slug}/index.html`, cityPage(c)); addMap(`/prayer-times/${c.slug}/`, '0.8'); }

// hubs
for (const [k, g] of Object.entries(GROUPS)) {
  const list = CITIES.filter(c => c.group === k), countries = [...new Set(list.map(c => c.country))];
  const items = [['Home', '/'], ['Prayer times', '/prayer-times/'], [g.label, `/prayer-times/${g.slug}/`]];
  const sections = countries.map(co => {
    const cs = list.filter(c => c.country === co);
    const rows = cs.map(c => { const t0 = todayIn(c.tz), t = calc(c, t0.y, t0.m, t0.d); return `<tr data-city="${c.slug}"><th scope="row"><a href="/prayer-times/${c.slug}/">${esc(c.name)}</a></th>${['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(p => `<td data-k="${p}">${fmtTime(t[p], c)}</td>`).join('')}</tr>`; }).join('');
    const methods = [...new Set(cs.map(c => P.METHODS[c.method].name))].join(', ');
    return `<h2>${esc(co)}</h2><p class="hint">Default method: ${esc(methods)}. Asr: ${cs[0].asr === 'hanafi' ? 'Hanafi' : 'standard'}.</p><div class="scroll"><table class="mtab"><thead><tr><th>City</th><th>Fajr</th><th>Dhuhr</th><th>Asr</th><th>Maghrib</th><th>Isha</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }).join('');
  const body = `${crumbs(items)}<h1>${esc(g.title)}</h1><p class="lead">Today’s prayer times for ${list.length} cities. Open a city for the full month, a yearly chart and the next-prayer countdown.</p>${ad('top')}${sections}${ad('bottom')}<h2>All cities in this region</h2><div class="grid">${list.map(tile).join('')}</div>`;
  w(`prayer-times/${g.slug}/index.html`, layout({ title: `${g.title} Today | ${cfg.siteName}`, desc: `Fajr, Dhuhr, Asr, Maghrib and Isha times today for ${list.length} cities: ${list.slice(0, 5).map(c => c.name).join(', ')} and more.`, path: `/prayer-times/${g.slug}/`, body, jsonld: crumbLD(items) }));
  addMap(`/prayer-times/${g.slug}/`, '0.7');
}

// prayer-times index
{
  const pop = ['london', 'manchester', 'birmingham', 'bradford', 'new-york', 'dearborn', 'toronto', 'karachi', 'lahore', 'islamabad', 'dubai', 'riyadh', 'makkah', 'madinah', 'doha', 'paris', 'berlin', 'istanbul', 'sydney', 'kuala-lumpur'].map(s => cityBy[s]).filter(Boolean);
  const body = `${crumbs([['Home', '/'], ['Prayer times', '/prayer-times/']])}<h1>Prayer Times by City</h1><p class="lead">Pick a city to see today’s Fajr, Dhuhr, Asr, Maghrib and Isha, a monthly timetable and a countdown to the next prayer.</p>
<form class="search" data-city-search><input type="search" list="cityList" placeholder="Search a city, for example London" aria-label="Search a city" autocomplete="off"><datalist id="cityList"></datalist><button class="btn" type="submit">Show times</button></form><p class="hint" data-search-msg></p>
<h2>Popular cities</h2><div class="grid">${pop.map(tile).join('')}</div>
<h2>Browse by region</h2><div class="grid wide">${Object.entries(GROUPS).map(([k, g]) => `<a class="tile" href="/prayer-times/${g.slug}/">${esc(g.label)}<small>${CITIES.filter(c => c.group === k).length} cities</small></a>`).join('')}</div>${ad('bottom')}`;
  w('prayer-times/index.html', layout({ title: `Prayer Times by City: ${CITIES.length} Cities | ${cfg.siteName}`, desc: `Prayer times for ${CITIES.length} cities in Pakistan, the UK, USA, Europe and the Gulf. Pick a city for today’s times and a monthly timetable.`, path: '/prayer-times/', body }));
  addMap('/prayer-times/', '0.9');
}

// guides
const ctx = buildGuideCtx();
const G = guides(ctx);
for (const g of G) {
  const items = [['Home', '/'], ['Guides', '/guides/'], [g.title, `/guides/${g.slug}/`]];
  const body = `${crumbs(items)}<article class="prose" style="max-width:none"><h1>${esc(g.title)}</h1><div class="prose">${g.html.replace('<h2>', ad('top') + '<h2>')}</div></article>${ad('bottom')}<div class="cta-box"><h2>Try it in your city</h2><p>Open a city page for live times and a monthly timetable, or use the free app.</p><a class="btn" href="/prayer-times/">Find your city</a></div><h2>More guides</h2><div class="grid wide">${G.filter(x => x.slug !== g.slug).map(x => `<a class="tile" href="/guides/${x.slug}/">${esc(x.title)}</a>`).join('')}</div>`;
  const aff = g.slug === 'sending-money-home' && cfg.affiliates.length ? `<div class="affiliate"><b>Providers</b><ul>${cfg.affiliates.map(a => `<li><a href="${esc(a.url)}" rel="sponsored nofollow noopener">${esc(a.name)}</a>${a.note ? ' – ' + esc(a.note) : ''}</li>`).join('')}</ul><p class="hint">Some links are affiliate links. We may earn a commission at no extra cost to you. Compare before you choose.</p></div>` : '';
  w(`guides/${g.slug}/index.html`, layout({ title: `${g.title} | ${cfg.siteName}`, desc: g.desc, path: `/guides/${g.slug}/`, body: body.replace('</article>', aff + '</article>'), jsonld: crumbLD(items) }));
  addMap(`/guides/${g.slug}/`, '0.7');
}
w('guides/index.html', layout({ title: `Guides | ${cfg.siteName}`, desc: 'Plain-language guides on how prayer times are calculated, calculation methods, Hanafi and standard Asr, budgeting and sending money home.', path: '/guides/',
  body: `${crumbs([['Home', '/'], ['Guides', '/guides/']])}<h1>Guides</h1><div class="grid wide">${G.map(g => `<a class="tile" href="/guides/${g.slug}/">${esc(g.title)}<small>${esc(g.desc.slice(0, 100))}…</small></a>`).join('')}</div>` }));
addMap('/guides/', '0.6');

// legal pages
const L = legal(cfg);
for (const [slug, title] of [['about', 'About'], ['contact', 'Contact'], ['privacy', 'Privacy Policy'], ['terms', 'Terms of Use']]) {
  w(`${slug}/index.html`, layout({ title: `${title} | ${cfg.siteName}`, desc: `${title} for ${cfg.siteName}.`, path: `/${slug}/`, body: `${crumbs([['Home', '/'], [title, `/${slug}/`]])}<h1>${title}</h1><div class="prose legal">${L[slug]}</div>`, scripts: false }));
  addMap(`/${slug}/`, slug === 'about' ? '0.5' : '0.3');
}

// app
{
  let src = fs.readFileSync(APP_SRC, 'utf8');
  src = patchApp(src);
  const s0 = src.indexOf('<style>'), s1 = src.indexOf('</style>') + 8, rest = src.slice(s1);
  const css = src.slice(s0, s1) + `<style>.dn-bar{background:var(--surface);border-bottom:1px solid var(--line);font-size:14px}.dn-bar div{max-width:1060px;margin:0 auto;padding:8px 16px;display:flex;gap:16px;flex-wrap:wrap}.dn-bar a{color:var(--muted);text-decoration:none}.dn-bar a:hover{color:var(--accent)}.dn-foot{text-align:center;font-size:13px;color:var(--muted);padding:0 16px 32px}.dn-foot a{color:var(--muted)}</style>`;
  const head = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>DayNest App: Prayer Times, Expenses, Savings, Tasks and Habits</title>
<meta name="description" content="Free daily life app with prayer times for 160+ cities, expense tracker with monthly budget, savings goals, tasks, habits, shopping list and notes. English, Arabic and Roman Urdu. No sign-up.">
<link rel="canonical" href="${url('/app/')}"><meta name="robots" content="index,follow"><meta name="theme-color" content="#1E6B47"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
${css}</head><body>
<div class="dn-bar"><div><a href="/">← DayNest home</a><a href="/prayer-times/">Prayer times by city</a><a href="/guides/">Guides</a></div></div>`;
  const i = rest.lastIndexOf('<script>');
  const out = head + rest.slice(0, i) + `<p class="dn-foot"><a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="/contact/">Contact</a></p>\n` + rest.slice(i) + '\n</body></html>';
  w('app/index.html', out);
  addMap('/app/', '0.9');
}

// home
{
  const pop = ['london', 'manchester', 'birmingham', 'bradford', 'new-york', 'toronto', 'karachi', 'lahore', 'dubai', 'riyadh', 'makkah', 'doha', 'paris', 'berlin', 'istanbul', 'sydney'].map(s => cityBy[s]);
  const body = `<section class="hero"><div><h1>Prayer times and everyday tools, free and private</h1>
<p class="lead">Accurate prayer times for ${CITIES.length} cities across the UK, Europe, North America, the Gulf and South Asia. Plus a simple app for expenses, savings goals, tasks and habits. No sign-up.</p>
<form class="search" data-city-search><input type="search" list="cityList" placeholder="Search your city, for example Manchester" aria-label="Search your city" autocomplete="off"><datalist id="cityList"></datalist><button class="btn" type="submit">Show times</button></form><p class="hint" data-search-msg></p>
<p><a class="btn alt" href="/app/">Open the free app</a></p></div>
<section class="card live" data-home-live aria-label="Prayer times for your city"><div class="live-head"><div><label class="hint">City <select data-home-city aria-label="Choose a city"><option>London</option></select></label><div class="eyebrow" data-live-date></div><div class="hint" data-live-hijri></div></div><div class="next" data-next><span class="name" data-next-name>Next prayer</span><b data-next-time></b><span data-next-in></span></div></div>
<table class="ptab"><tbody data-live-body><tr><th>Loading…</th><td></td></tr></tbody></table><div class="note" data-est hidden>Fajr or Isha is estimated today at this latitude.</div><p class="meta" data-method-line></p><p class="meta"><a data-home-link href="/prayer-times/london/">Full month and year →</a></p></section></section>
<h2>Popular cities</h2><div class="grid">${pop.map(tile).join('')}</div>
<h2>Browse by region</h2><div class="grid wide">${Object.entries(GROUPS).map(([k, g]) => `<a class="tile" href="/prayer-times/${g.slug}/">${esc(g.label)}<small>${CITIES.filter(c => c.group === k).length} cities</small></a>`).join('')}</div>
<h2>More than prayer times</h2>
<div class="grid wide"><div class="card feature"><h3>Expenses and budget</h3><p>Log spending in your own currency (22 supported), set a monthly budget and see where the money goes.</p></div><div class="card feature"><h3>Savings goals</h3><p>Name a goal, set a target and track progress, from an emergency fund to a family trip.</p></div><div class="card feature"><h3>Tasks, habits, shopping, notes</h3><p>Everything for the day in one place, with a water counter and a shared shopping list.</p></div><div class="card feature"><h3>English, Arabic, Roman Urdu</h3><p>Full right-to-left Arabic. Dates and clocks follow your region.</p></div><div class="card feature"><h3>Private by design</h3><p>No account. Your data stays on your device, with a backup code you control.</p></div><div class="card feature"><h3>Shows its working</h3><p>Every city page names the method and Asr setting and explains estimated summer times.</p></div></div>
${ad('bottom')}
<h2>Guides</h2><div class="grid wide">${G.map(g => `<a class="tile" href="/guides/${g.slug}/">${esc(g.title)}</a>`).join('')}</div>`;
  w('index.html', layout({ title: `${cfg.siteName}: Prayer Times and Everyday Tools`, desc: `Free prayer times for ${CITIES.length} cities in the UK, USA, Europe, Gulf and Pakistan, plus an expense tracker, savings goals, tasks and habits. No sign-up.`, path: '/', body,
    jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.siteName, url: url('/') } }));
  addMap('/', '1.0');
}

// 404, robots, sitemap, ads.txt
w('404.html', layout({ title: `Page not found | ${cfg.siteName}`, desc: 'Page not found.', path: '/404.html', noindex: true, body: `<h1>Page not found</h1><p class="lead">That page does not exist. Try a city search.</p><form class="search" data-city-search><input type="search" list="cityList" placeholder="Search a city" aria-label="Search a city"><datalist id="cityList"></datalist><button class="btn" type="submit">Show times</button></form><p class="hint" data-search-msg></p><p><a href="/">Home</a> · <a href="/prayer-times/">All cities</a></p>` }));
w('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${url('/sitemap.xml')}\n`);
w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(([p, pr]) => `<url><loc>${url(p)}</loc><lastmod>${ISO}</lastmod><priority>${pr}</priority></url>`).join('\n')}\n</urlset>\n`);
if (cfg.adsenseClient) w('ads.txt', `google.com, ${cfg.adsenseClient.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);

console.log(`Built ${sitemap.length} pages (${CITIES.length} city pages) into ${OUT}`);
warnings.forEach(x => console.log('NOTE: ' + x));
