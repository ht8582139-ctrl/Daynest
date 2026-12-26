/* DayNest website script: live prayer times, month tables, city search and ads loader. No cookies, no analytics. */
(function () {
  'use strict';
  var CFG = window.DAYNEST || {}, CITIES = window.DN_CITIES || [];
  var P = window.PrayerCalc;
  var ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var NAMES = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function city(slug) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i][1] === slug) { var c = CITIES[i]; return { name: c[0], slug: c[1], lat: c[2], lng: c[3], tz: c[4], cc: c[5], method: c[6], asr: c[7], country: c[8] }; } return null; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem('dn:' + k); localStorage.setItem('dn:' + k, v); } catch (e) {} return null; }

  // ---------- helpers ----------
  function parts(d, tz) { var o = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(d).forEach(function (x) { if (x.type !== 'literal') o[x.type] = +x.value; }); return o; }
  function today(tz) { try { return parts(new Date(), tz); } catch (e) { var n = new Date(); return { year: n.getFullYear(), month: n.getMonth() + 1, day: n.getDate() }; } }
  function shift(p, n) { var d = new Date(Date.UTC(p.year, p.month - 1, p.day + n)); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }; }
  function clockPref() { var c = store('clock'); if (c === '12' || c === '24') return c; try { return new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ? '12' : '24'; } catch (e) { return '24'; } }
  function fmt(d, tz) {
    if (!d) return '—';
    var o = { hour: 'numeric', minute: '2-digit', timeZone: tz };
    if (clockPref() === '12') o.hour12 = true; else o.hourCycle = 'h23';
    return d.toLocaleTimeString(undefined, o);
  }
  function calc(c, p, asr) { return P.times(p.year, p.month, p.day, c.lat, c.lng, c.method, asr === 'hanafi' ? 2 : 1); }
  function asrPref(c) { var a = store('asr'); return a === 'hanafi' || a === 'shafi' ? a : c.asr; }
  function hijri(p) { try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(p.year, p.month - 1, p.day, 12))) + ''; } catch (e) { return ''; } }
  function longDate(p) { return new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(p.year, p.month - 1, p.day, 12))); }
  function nextPrayer(c, asr) {
    var now = Date.now(), t = today(c.tz);
    for (var off = 0; off < 3; off++) {
      var tt = calc(c, shift(t, off), asr);
      for (var i = 0; i < ORDER.length; i++) { var k = ORDER[i]; if (k !== 'sunrise' && tt[k] && tt[k].getTime() > now) return { k: k, at: tt[k] }; }
    }
    return null;
  }
  function dur(ms) { var m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60); return h ? h + 'h ' + (m % 60) + 'm' : m + 'm'; }

  // ---------- live card ----------
  function renderLive(root, c) {
    var asr = asrPref(c), t = today(c.tz), tt = calc(c, t, asr);
    var tb = $('[data-live-body]', root);
    if (tb) tb.innerHTML = ORDER.map(function (k) { return '<tr data-p="' + k + '"><th scope="row">' + NAMES[k] + '</th><td>' + fmt(tt[k], c.tz) + '</td></tr>'; }).join('');
    var d = $('[data-live-date]', root); if (d) d.textContent = longDate(t) + ' · ' + c.name;
    var h = $('[data-live-hijri]', root); if (h) h.textContent = hijri(t);
    var n = nextPrayer(c, asr), box = $('[data-next]', root);
    if (n && box) {
      $('[data-next-name]', root).textContent = NAMES[n.k];
      $('[data-next-time]', root).textContent = fmt(n.at, c.tz);
      $('[data-next-in]', root).textContent = 'in ' + dur(n.at.getTime() - Date.now());
      $$('tr', root).forEach(function (r) { r.classList.toggle('is-next', r.getAttribute('data-p') === n.k); });
    }
    var note = $('[data-est]', root); if (note) note.hidden = !(tt.est.fajr || tt.est.isha);
    var s = $('[data-method-line]', root); if (s) s.textContent = (P.METHODS[c.method] || {}).name + ' · Asr: ' + (asr === 'hanafi' ? 'Hanafi' : 'Standard') + ' · ' + c.tz;
  }
  // ---------- month table ----------
  function renderMonth(root, c, y, m) {
    var asr = asrPref(c), t = today(c.tz), days = new Date(Date.UTC(y, m, 0)).getUTCDate(), out = [];
    for (var d = 1; d <= days; d++) {
      var tt = calc(c, { year: y, month: m, day: d }, asr), isT = (t.year === y && t.month === m && t.day === d);
      var wd = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d, 12)));
      out.push('<tr' + (isT ? ' class="is-today"' : '') + '><th scope="row">' + d + ' <small>' + wd + '</small></th>' + ORDER.map(function (k) { return '<td>' + fmt(tt[k], c.tz) + '</td>'; }).join('') + '</tr>');
    }
    $('[data-month-body]', root).innerHTML = out.join('');
    $('[data-month-label]', root).textContent = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1, 12)));
  }
  function initCityPage() {
    var root = $('[data-city-page]'); if (!root || !P) return;
    var c = city(root.getAttribute('data-city-page')); if (!c) return;
    var mroot = $('[data-month]'), t = today(c.tz), my = t.year, mm = t.month;
    function all() { renderLive(root, c); if (mroot) renderMonth(mroot, c, my, mm); }
    var sc = $('[data-ctl-clock]'), sa = $('[data-ctl-asr]');
    if (sc) { sc.value = clockPref(); sc.onchange = function () { store('clock', sc.value); all(); }; }
    if (sa) { sa.value = asrPref(c); sa.onchange = function () { store('asr', sa.value); all(); }; }
    if (mroot) { $('[data-month-prev]', mroot).onclick = function () { mm--; if (mm < 1) { mm = 12; my--; } all(); }; $('[data-month-next]', mroot).onclick = function () { mm++; if (mm > 12) { mm = 1; my++; } all(); }; }
    all(); setInterval(function () { renderLive(root, c); }, 20000);
  }
  // ---------- home widget ----------
  function guessCity() {
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    var saved = store('city'); if (saved && city(saved)) return saved;
    var pref = ['london', 'new-york', 'karachi', 'dubai', 'toronto', 'sydney'];
    for (var i = 0; i < CITIES.length; i++) if (CITIES[i][4] === tz) { for (var j = 0; j < pref.length; j++) if (city(pref[j]) && city(pref[j]).tz === tz) return pref[j]; return CITIES[i][1]; }
    return 'london';
  }
  function initHome() {
    var root = $('[data-home-live]'); if (!root || !P) return;
    var sel = $('[data-home-city]', root), cur = guessCity();
    sel.innerHTML = CITIES.slice().sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).map(function (c) { return '<option value="' + c[1] + '">' + c[0] + ', ' + c[8] + '</option>'; }).join('');
    sel.value = cur;
    function go() { var c = city(sel.value); store('city', c.slug); renderLive(root, c); var l = $('[data-home-link]', root); if (l) { l.href = '/prayer-times/' + c.slug + '/'; l.textContent = 'Full month and year for ' + c.name + ' →'; } }
    sel.onchange = go; go(); setInterval(go, 20000);
  }
  // ---------- hub tables ----------
  function initHub() {
    $$('tr[data-city]').forEach(function (r) {
      var c = city(r.getAttribute('data-city')); if (!c || !P) return;
      var tt = calc(c, today(c.tz), asrPref(c)), cells = $$('td[data-k]', r);
      cells.forEach(function (td) { td.textContent = fmt(tt[td.getAttribute('data-k')], c.tz); });
    });
  }
  // ---------- search ----------
  function initSearch() {
    $$('[data-city-search]').forEach(function (form) {
      var input = $('input', form), list = $('datalist', form);
      if (list && !list.options.length) list.innerHTML = CITIES.map(function (c) { return '<option value="' + c[0] + ', ' + c[8] + '"></option>'; }).join('');
      form.addEventListener('submit', function (e) {
        e.preventDefault(); var q = input.value.trim().toLowerCase(), hit = null;
        for (var i = 0; i < CITIES.length && !hit; i++) if ((CITIES[i][0] + ', ' + CITIES[i][8]).toLowerCase() === q || CITIES[i][0].toLowerCase() === q) hit = CITIES[i];
        if (!hit) for (var j = 0; j < CITIES.length && !hit; j++) if (CITIES[j][0].toLowerCase().indexOf(q) === 0) hit = CITIES[j];
        if (hit) location.href = '/prayer-times/' + hit[1] + '/'; else { var m = $('[data-search-msg]', form); if (m) m.textContent = 'No city found. Try the list of regions below.'; }
      });
    });
  }
  // ---------- ads ----------
  function initAds() {
    var slots = $$('.adslot');
    if (!CFG.adsenseClient || !slots.length) { slots.forEach(function (s) { s.hidden = true; }); return; }
    var s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(CFG.adsenseClient);
    document.head.appendChild(s);
    slots.forEach(function (el) {
      var id = (CFG.adSlots || {})[el.getAttribute('data-slot')];
      if (!id) { el.hidden = true; return; }
      el.innerHTML = '<span class="adlabel">Advertisement</span><ins class="adsbygoogle" style="display:block" data-ad-client="' + CFG.adsenseClient + '" data-ad-slot="' + id + '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    });
  }
  // ---------- nav ----------
  function initNav() { var b = $('[data-nav-toggle]'), n = $('[data-nav]'); if (b && n) b.addEventListener('click', function () { var o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o); }); }

  function boot() { initNav(); initSearch(); initCityPage(); initHome(); initHub(); initAds(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
