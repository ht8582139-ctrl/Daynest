'use strict';
/* DayNest Manager: a free, rule-based site agent. No dependencies.
   node agent/manager.js            rebuild + check, write reports/latest.md
   node agent/manager.js --check    check the existing site/ folder only
   node agent/manager.js --live     also test the live site over the internet
   Exit code 1 = there are errors (GitHub Actions then emails you). */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = __dirname, SITE = path.join(ROOT, 'site'), REP = path.join(ROOT, 'reports');
const args = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const { CITIES } = require('./cities');
const P = require('./prayer');

const errors = [], warns = [], infos = [], todo = [];
const err = m => errors.push(m), warn = m => warns.push(m);
const NOW = new Date();

// 1. rebuild (refreshes dates, year stats, sitemap lastmod)
if (!args.includes('--check')) {
  try { execFileSync('node', [path.join(ROOT, 'build.js')], { cwd: ROOT, stdio: 'pipe' }); infos.push('Site rebuilt.'); }
  catch (e) { err('Build failed: ' + String(e.stderr || e.message).slice(0, 400)); }
}
if (!fs.existsSync(path.join(SITE, 'index.html'))) { err('site/index.html is missing'); finish(); }

// 2. collect pages
const pages = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) pages.push(p); } })(SITE);
const urlOf = f => { let r = '/' + path.relative(SITE, f).replace(/\\/g, '/'); return r.replace(/index\.html$/, ''); };
const read = f => fs.readFileSync(f, 'utf8');
const exists = u => { u = u.split('#')[0].split('?')[0]; if (!u || u === '/') return true; const f = path.join(SITE, u); if (u.endsWith('/')) return fs.existsSync(path.join(f, 'index.html')); return fs.existsSync(f) || fs.existsSync(path.join(f, 'index.html')); };
const strip = h => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();

const placeholders = [], titles = {}, descs = {}, thin = [], broken = new Set(), cityWords = [];
let cityPages = 0;
for (const f of pages) {
  const u = urlOf(f), h = read(f), isApp = u === '/app/', is404 = u === '/404.html';
  const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1], d = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  if (!t) err(`${u}: no <title>`); else { (titles[t] = titles[t] || []).push(u); if (t.length > 75) warn(`${u}: title is ${t.length} characters (long)`); }
  if (!d) err(`${u}: no meta description`); else (descs[d] = descs[d] || []).push(u);
  if (!is404 && !/<link rel="canonical"/.test(h)) err(`${u}: no canonical link`);
  if (!isApp && (h.match(/<h1[ >]/g) || []).length !== 1) err(`${u}: needs exactly one <h1>`);
  if (/YOUR-DOMAIN|YOUR NAME OR COMPANY|YOUR COUNTRY/.test(h)) placeholders.push(u);
  for (const m of h.matchAll(/(?:href|src)="(\/[^"/][^"]*|\/)"/g)) if (!exists(m[1])) broken.add(`${u} → ${m[1]}`);
  if (u.startsWith('/prayer-times/') && /\/prayer-times\/[a-z0-9-]+\/$/.test(u) && !/\/(pakistan|uk|usa|europe|gulf|world)\/$/.test(u)) {
    cityPages++; const wc = strip(h).split(' ').length; cityWords.push(wc); if (wc < 450) thin.push(`${u} (${wc} words)`);
  }
}
if (placeholders.length) warn(`${placeholders.length} pages still show a placeholder from config.json (domain, email or name). Fill config.json and rebuild.`);
broken.forEach(b => err('Broken internal link: ' + b));
for (const [t, us] of Object.entries(titles)) if (us.length > 1 && !us.includes('/404.html')) err(`Duplicate title on ${us.length} pages: ${t}`);
for (const [d, us] of Object.entries(descs)) if (us.length > 1) warn(`Duplicate description on ${us.length} pages (e.g. ${us[0]})`);
if (thin.length) warn(`${thin.length} city pages look thin (under 450 words): ${thin.slice(0, 5).join(', ')}`);
if (cityPages !== CITIES.length) err(`Expected ${CITIES.length} city pages, found ${cityPages}`);
if (cityWords.length) infos.push(`City pages: ${cityPages}, average ${Math.round(cityWords.reduce((a, b) => a + b, 0) / cityWords.length)} words, shortest ${Math.min(...cityWords)}.`);

// 3. sitemap, robots, ads.txt
const smPath = path.join(SITE, 'sitemap.xml');
if (!fs.existsSync(smPath)) err('sitemap.xml missing'); else {
  const locs = [...read(smPath).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const indexable = pages.map(urlOf).filter(u => u !== '/404.html');
  const base = cfg.siteUrl.replace(/\/+$/, '');
  const inMap = new Set(locs.map(l => l.replace(base, '')));
  const missing = indexable.filter(u => !inMap.has(u));
  if (missing.length) err(`${missing.length} pages not in sitemap (e.g. ${missing[0]})`);
  infos.push(`Sitemap lists ${locs.length} URLs.`);
}
if (!fs.existsSync(path.join(SITE, 'robots.txt'))) err('robots.txt missing');
if (cfg.adsenseClient && !fs.existsSync(path.join(SITE, 'ads.txt'))) err('adsenseClient is set but ads.txt is missing');

// 4. prayer engine sanity: every city, 12 dates, 2 Asr settings, times must be in order
let bad = 0, checked = 0;
for (const c of CITIES) for (let m = 1; m <= 12; m++) for (const af of [1, 2]) {
  const t = P.times(NOW.getUTCFullYear(), m, 15, c.lat, c.lng, c.method, af); checked++;
  const seq = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k => t[k] && t[k].getTime());
  if (seq.some(x => !Number.isFinite(x)) || seq.some((x, i) => i && x <= seq[i - 1])) { bad++; if (bad <= 5) err(`Prayer times out of order: ${c.name}, month ${m}, asr ${af}`); }
}
infos.push(`Prayer engine: ${checked} city/month checks, ${bad} problems.`);

// 5. AdSense readiness (the agent cannot apply or approve for you)
const has = u => exists(u);
const ready = [
  ['Own domain set in config.json', !/YOUR-DOMAIN/.test(cfg.siteUrl)],
  ['Privacy Policy page', has('/privacy/')], ['Terms page', has('/terms/')], ['About page', has('/about/')], ['Contact page with a real email', has('/contact/') && !/YOUR-DOMAIN/.test(cfg.contactEmail)],
  ['Operator name filled in (privacy policy)', !/YOUR /.test(cfg.operatorName + cfg.operatorCountry)],
  ['At least 100 content pages', pages.length >= 100], ['sitemap.xml', fs.existsSync(smPath)], ['No thin pages', thin.length === 0]
];
const notReady = ready.filter(r => !r[1]);
notReady.forEach(r => todo.push('Fix before applying to AdSense: ' + r[0]));
if (!notReady.length && !cfg.adsenseClient) todo.push('Site is ready. Apply to Google AdSense at adsense.google.com (needs real traffic and a few weeks of indexing). Approval is Google’s decision.');
if (cfg.adsenseClient) todo.push('AdSense is on. Make sure Google’s consent message (Privacy & messaging) is turned on for the EEA, UK and Switzerland in your AdSense account. The agent cannot check that for you.');
if (!cfg.affiliates.length) todo.push('Add affiliate providers in config.json (guide: sending-money-home) once you have signed up with one.');

// 6. live check (optional, needs internet)
(async () => {
  if (args.includes('--live')) {
    const base = cfg.siteUrl.replace(/\/+$/, '');
    if (/YOUR-DOMAIN/.test(base)) warn('Live check skipped: siteUrl is a placeholder.');
    else for (const u of ['/', '/sitemap.xml', '/robots.txt', '/prayer-times/london/', '/app/']) {
      try { const r = await fetch(base + u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) err(`Live ${u} returned ${r.status}`); else infos.push(`Live ${u} OK`); }
      catch (e) { err(`Live ${u} not reachable: ${e.message}`); }
    }
  }
  finish();
})();

function finish() {
  const date = NOW.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const md = `# DayNest manager report\n\n${date}\n\n**Status: ${errors.length ? 'PROBLEMS FOUND' : 'OK'}** · ${errors.length} errors · ${warns.length} warnings\n\n` +
    (errors.length ? `## Errors\n${errors.map(e => '- ' + e).join('\n')}\n\n` : '') + (warns.length ? `## Warnings\n${warns.map(e => '- ' + e).join('\n')}\n\n` : '') +
    `## What I did\n${infos.map(e => '- ' + e).join('\n')}\n\n## AdSense readiness\n${(typeof ready !== 'undefined' ? ready : []).map(r => `- [${r[1] ? 'x' : ' '}] ${r[0]}`).join('\n')}\n\n## Your next actions\n${todo.length ? todo.map(e => '- ' + e).join('\n') : '- Nothing needed.'}\n`;
  fs.mkdirSync(REP, { recursive: true });
  fs.writeFileSync(path.join(REP, 'latest.md'), md);
  fs.writeFileSync(path.join(REP, 'latest.json'), JSON.stringify({ date: NOW.toISOString(), errors, warns, infos, todo }, null, 2));
  // custom domain for GitHub Pages
  try { const host = new URL(cfg.siteUrl).hostname; if (!/your-domain/i.test(host) && fs.existsSync(SITE)) fs.writeFileSync(path.join(SITE, 'CNAME'), host + '\n'); } catch (e) {}
  console.log(md);
  process.exit(errors.length ? 1 : 0);
}
