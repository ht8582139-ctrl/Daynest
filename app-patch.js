'use strict';
// Patches the DayNest app HTML so its city list matches the website (idempotent).
const { CITIES, GROUPS } = require('./cities');
const A = { shafi: 'shafi', hanafi: 'hanafi' };

function citiesBlock() {
  const rows = CITIES.map(c => `[${JSON.stringify(c.name)},${c.lat},${c.lng},${JSON.stringify(c.tz)},${JSON.stringify(c.group)},${JSON.stringify(c.method)},${JSON.stringify(A[c.asr])}]`);
  return 'const CITIES = [\n  ' + rows.join(',\n  ') + '\n];\n';
}

function patchApp(html) {
  // 1. city list (old format with mkC, or an already-patched flat list)
  const re = /(?:const mkC = [^\n]*\n)?const CITIES = \[[\s\S]*?\n\];\n/;
  if (!re.test(html)) throw new Error('CITIES block not found');
  html = html.replace(re, () => citiesBlock());
  // 2. city change also applies that city's usual method and Asr setting
  const oldH = "$('pCity').addEventListener('change', e => { state.settings.city = e.target.value; save('settings'); render(); });";
  const newH = "$('pCity').addEventListener('change', e => { const c = cityOf(e.target.value); state.settings.city = c[0]; if (c[5]) { state.settings.method = c[5]; state.settings.asr = c[6]; } save('settings'); render(); });";
  if (html.includes(oldH)) html = html.replace(oldH, newH);
  else if (!html.includes(newH)) throw new Error('pCity handler not found');
  // 3. deep link: /app/?city=London#namaz
  if (!html.includes('dn-deeplink')) {
    const block = `localLoad();
/* dn-deeplink: ?city=Name from the website picks that city, its method and Asr */
try { const q = new URLSearchParams(location.search).get('city'); if (q) { const c = CITIES.find(x => x[0].toLowerCase() === q.toLowerCase()); if (c) { state.settings.city = c[0]; state.settings.method = c[5]; state.settings.asr = c[6]; save('settings'); if (!location.hash) location.hash = '#namaz'; } } } catch (e) {}`;
    if (!html.includes('localLoad();\n$(\'expDate\')')) throw new Error('start block not found');
    html = html.replace("localLoad();\n$('expDate')", block + "\n$('expDate')");
  }
  return html;
}
module.exports = { patchApp };
