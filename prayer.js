/* DayNest prayer time engine (PrayTimes style, astronomical formulas). Works in Node and the browser. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PrayerCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const METHODS = {
    karachi:{ name:'University of Islamic Sciences, Karachi', short:'Karachi', fajr:18, isha:18 },
    mwl:{ name:'Muslim World League', short:'MWL', fajr:18, isha:17 },
    isna:{ name:'ISNA (North America)', short:'ISNA', fajr:15, isha:15 },
    makkah:{ name:'Umm al-Qura (Saudi Arabia)', short:'Umm al-Qura', fajr:18.5, ishaMin:90 },
    gulf:{ name:'Gulf Region', short:'Gulf', fajr:19.5, ishaMin:90 },
    qatar:{ name:'Qatar', short:'Qatar', fajr:18, ishaMin:90 },
    kuwait:{ name:'Kuwait', short:'Kuwait', fajr:18, isha:17.5 },
    egypt:{ name:'Egyptian General Authority of Survey', short:'Egyptian', fajr:19.5, isha:17.5 },
    diyanet:{ name:'Diyanet (Turkey)', short:'Diyanet', fajr:18, isha:17 },
    uoif:{ name:'UOIF (France)', short:'UOIF', fajr:12, isha:12 }
  };
  const DR = Math.PI / 180;
  const dsin = d => Math.sin(d * DR), dcos = d => Math.cos(d * DR), dtan = d => Math.tan(d * DR);
  const fixA = a => a - 360 * Math.floor(a / 360), fixH = a => a - 24 * Math.floor(a / 24);
  function sunPos(jd) {
    const D = jd - 2451545, g = fixA(357.529 + 0.98560028 * D), q = fixA(280.459 + 0.98564736 * D);
    const L = fixA(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g)), e = 23.439 - 0.00000036 * D;
    const RA = Math.atan2(dcos(e) * dsin(L), dcos(L)) / DR / 15;
    return { decl: Math.asin(dsin(e) * dsin(L)) / DR, eqt: q / 15 - fixH(RA) };
  }
  function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  // asrF: 1 = standard (Shafi'i, Maliki, Hanbali), 2 = Hanafi
  function times(y, m, d, lat, lng, mk, asrF) {
    const M = METHODS[mk] || METHODS.karachi, jd = julian(y, m, d) - lng / (15 * 24);
    const midDay = t => fixH(12 - sunPos(jd + t).eqt);
    const angleTime = (ang, t, ccw) => { const dec = sunPos(jd + t).decl; const T = Math.acos((-dsin(ang) - dsin(dec) * dsin(lat)) / (dcos(dec) * dcos(lat))) / DR / 15; return midDay(t) + (ccw ? -T : T); };
    const asrDec = sunPos(jd + 13 / 24).decl;
    const asrAng = -Math.atan(1 / (asrF + dtan(Math.abs(lat - asrDec)))) / DR;
    let fajr = angleTime(M.fajr, 5 / 24, true);
    const sunrise = angleTime(0.833, 6 / 24, true), dhuhr = midDay(0.5), asr = angleTime(asrAng, 13 / 24), sunset = angleTime(0.833, 18 / 24);
    let isha = M.ishaMin ? sunset + M.ishaMin / 60 : angleTime(M.isha, 18 / 24);
    const night = 24 - (sunset - sunrise), fp = M.fajr / 60 * night;
    const est = {};
    if (!(sunrise - fajr <= fp)) { fajr = sunrise - fp; est.fajr = true; }
    if (!M.ishaMin) { const ip = M.isha / 60 * night; if (!(isha - sunset <= ip)) { isha = sunset + ip; est.isha = true; } }
    const base = Date.UTC(y, m - 1, d);
    const at = h => Number.isFinite(h) ? new Date(Math.round((base + (h - lng / 15) * 3600e3) / 60000) * 60000) : null;
    return { fajr: at(fajr), sunrise: at(sunrise), dhuhr: at(dhuhr), asr: at(asr), maghrib: at(sunset), isha: at(isha), est };
  }
  return { METHODS, times };
});
