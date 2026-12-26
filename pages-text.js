'use strict';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MUSED = { karachi:'Pakistan, India, Bangladesh and Afghanistan', mwl:'much of Europe, the Far East and parts of the USA', isna:'the USA and Canada', makkah:'Saudi Arabia and the Arabian Peninsula', gulf:'the UAE, Bahrain and Oman', qatar:'Qatar', kuwait:'Kuwait', egypt:'Egypt, Syria, Lebanon and parts of Africa and Malaysia', diyanet:'Turkey and Turkish communities abroad', uoif:'France (Union des Organisations Islamiques de France)' };

function guides(ctx) {
  const { METHODS, fmtDay, june, today } = ctx;
  const methodRows = Object.entries(METHODS).map(([k, m]) => `<tr><th scope="row">${esc(m.name)}</th><td>${m.fajr}°</td><td>${m.ishaMin ? m.ishaMin + ' min after sunset' : m.isha + '°'}</td><td>${esc(MUSED[k])}</td></tr>`).join('');
  const juneRows = june.map(r => `<tr><th scope="row"><a href="/prayer-times/${r.slug}/">${esc(r.name)}</a></th><td>${r.fajr}${r.estF ? '*' : ''}</td><td>${r.sunrise}</td><td>${r.maghrib}</td><td>${r.isha}${r.estI ? '*' : ''}</td><td>${r.len}</td></tr>`).join('');
  const asrRows = ctx.asrCmp.map(r => `<tr><th scope="row"><a href="/prayer-times/${r.slug}/">${esc(r.name)}</a></th><td>${r.std}</td><td>${r.han}</td><td>${r.diff} min</td><td>${r.stdJ}</td><td>${r.hanJ}</td><td>${r.diffJ} min</td></tr>`).join('');
  return [
  { slug:'how-prayer-times-are-calculated', title:'How Prayer Times Are Calculated', desc:'A plain-language guide to how Fajr, Dhuhr, Asr, Maghrib and Isha times are worked out from the position of the sun, and why two apps can differ by a few minutes.',
    html:`<p class="lead">Prayer times are not a table someone typed in. They are worked out from the position of the sun at your latitude and longitude on a given date.</p>
<h2>The five fixed points</h2>
<ul>
<li><b>Dhuhr</b> starts just after the sun passes its highest point (solar noon). Many calendars add a small safety margin of a minute or two.</li>
<li><b>Maghrib</b> starts at sunset, when the sun’s upper edge disappears below the horizon (about 0.833° below a flat horizon once atmospheric refraction is counted).</li>
<li><b>Sunrise</b> ends the time of Fajr. It is not a prayer time but it marks the end of the Fajr window.</li>
<li><b>Fajr</b> begins at true dawn, defined by how far the sun is below the horizon. Different authorities use different angles, usually between 12° and 19.5°.</li>
<li><b>Isha</b> begins when the evening twilight has gone, again defined by an angle, or in some countries by a fixed number of minutes after Maghrib.</li>
<li><b>Asr</b> begins when an object’s shadow reaches a set length. Schools of thought differ here, see <a href="/guides/hanafi-vs-shafii-asr/">Hanafi and standard Asr</a>.</li>
</ul>
<h2>What the calculation needs</h2>
<p>Only four inputs: the date, your latitude, your longitude and a method (the Fajr and Isha angles). From the date the engine finds the sun’s declination and the equation of time. With those and your position it solves for the moment the sun reaches each angle. The result is a precise instant, which is then shown in the local time zone of the city, including daylight saving changes.</p>
<h2>Why two sources can differ</h2>
<ul>
<li>They use different <a href="/guides/prayer-time-calculation-methods/">methods</a> (a smaller Fajr angle gives a later Fajr).</li>
<li>Some add a safety margin to Dhuhr or Maghrib, others do not.</li>
<li>A mosque may publish its own timetable, often fixed for a week or a month, which is the one that counts for the congregation.</li>
<li>Rounding: some tables round up, some to the nearest minute.</li>
</ul>
<p>DayNest uses the standard astronomical formulas and shows which method each city page uses. If your local mosque publishes a timetable, follow the mosque.</p>
<h2>Far from the equator</h2>
<p>In summer, at high latitudes such as northern Britain, Scandinavia and Finland, the sun may never get far enough below the horizon for true dawn or full darkness to be reached. Then the angle-based definition fails. Read <a href="/guides/fajr-isha-summer-uk-northern-europe/">Fajr and Isha in a northern European summer</a> for how this is handled.</p>` },
  { slug:'prayer-time-calculation-methods', title:'Prayer Time Calculation Methods Compared', desc:'The Fajr and Isha angles used by the main calculation methods (Karachi, MWL, ISNA, Umm al-Qura, Egyptian, Gulf, Diyanet and more) and where each is commonly used.',
    html:`<p class="lead">The main difference between calculation methods is how far below the horizon the sun must be for Fajr and Isha to begin. A bigger angle means an earlier Fajr and a later Isha.</p>
<div class="scroll"><table class="mtab"><thead><tr><th>Method</th><th>Fajr angle</th><th>Isha</th><th>Commonly used in</th></tr></thead><tbody>${methodRows}</tbody></table></div>
<h2>Which one should I use?</h2>
<p>Use what your local mosque or national authority follows. DayNest picks a sensible default for each city (for example Karachi method in Pakistan, ISNA in the USA and Canada, Umm al-Qura in Saudi Arabia, Diyanet in Turkey). In the free <a href="/app/">DayNest app</a> you can change the method at any time.</p>
<h2>How big is the effect?</h2>
<p>A real example: in Manchester on ${esc(ctx.todayLabel)}, Fajr is ${ctx.fajrCmp.isna} with the 15° ISNA angle and ${ctx.fajrCmp.mwl} with the 18° Muslim World League angle, a gap of ${ctx.fajrCmp.diff} minutes. In summer at northern latitudes some methods cannot give a Fajr or Isha at all. The <a href="/guides/fajr-isha-summer-uk-northern-europe/">summer guide</a> shows real numbers.</p>
<p>The angles here are the commonly published values for each method. Organisations occasionally revise them, so check with the body you follow.</p>` },
  { slug:'fajr-isha-summer-uk-northern-europe', title:'Fajr and Isha in a UK and Northern European Summer', desc:`Real calculated times for the longest day (${ctx.juneLabel}) in London, Manchester, Glasgow, Oslo, Stockholm and Helsinki, and how estimated Fajr and Isha work when the sky never gets fully dark.`,
    html:`<p class="lead">Around the summer solstice, the sky in northern Europe may never get dark enough for the usual Fajr and Isha angles. That is not a bug in an app. It is geometry.</p>
<h2>Calculated times on ${esc(ctx.juneLabel)}</h2>
<p>Each city uses its own default method and standard Asr. An asterisk (*) marks a time that had to be estimated because the sun never reaches the required angle.</p>
<div class="scroll"><table class="mtab"><thead><tr><th>City</th><th>Fajr</th><th>Sunrise</th><th>Maghrib</th><th>Isha</th><th>Daylight</th></tr></thead><tbody>${juneRows}</tbody></table></div>
<h2>What happens when the angle is never reached</h2>
<p>When the sun stays too close to the horizon all night, there is no true dawn or true nightfall by the angle definition. Scholars and calendars use fallback rules. The common ones are:</p>
<ul>
<li><b>Angle-based night fraction</b> (used by DayNest): the night is divided so that Fajr and Isha take the same fraction of the night as their angle is of 60°. With an 18° angle, Isha comes about 18/60 = 0.3 of the night after sunset.</li>
<li><b>One-seventh of the night</b>: Fajr begins in the last seventh of the night, Isha after the first seventh.</li>
<li><b>Middle of the night</b>: Isha at the midpoint between Maghrib and Fajr.</li>
<li><b>Nearest latitude</b>: follow the times of the nearest latitude where the signs do appear.</li>
</ul>
<p>Different mosques follow different rules, so timetables for the same city can differ in summer. Follow your local mosque, and use this page to understand why.</p>
<h2>Which rule does your mosque use?</h2>
<p>If you are unsure, ask your imam or a trusted scholar. Open any city page to see which months are flagged as estimated for that city.</p>` },
  { slug:'hanafi-vs-shafii-asr', title:'Hanafi and Standard Asr: What Is the Difference?', desc:'Why the Asr time differs between the Hanafi school and the other schools, with calculated differences in minutes for cities in the UK, USA, Pakistan and the Gulf.',
    html:`<p class="lead">Asr begins when the shadow of an object reaches a certain length. The schools of thought define that length differently.</p>
<ul>
<li><b>Standard (Shafi’i, Maliki and Hanbali):</b> Asr begins when the shadow equals the height of the object, plus the shadow length at noon.</li>
<li><b>Hanafi:</b> Asr begins when the shadow equals <i>twice</i> the height of the object, plus the noon shadow.</li>
</ul>
<p>So Hanafi Asr is later. How much later depends on your latitude and the season, so the table below shows real calculated gaps. It uses today’s date for the build of this page (${esc(ctx.todayLabel)}) and the summer solstice (${esc(ctx.juneLabel)}).</p>
<div class="scroll"><table class="mtab"><thead><tr><th rowspan="2">City</th><th colspan="3">${esc(ctx.todayLabel)}</th><th colspan="3">${esc(ctx.juneLabel)}</th></tr><tr><th>Standard</th><th>Hanafi</th><th>Gap</th><th>Standard</th><th>Hanafi</th><th>Gap</th></tr></thead><tbody>${asrRows}</tbody></table></div>
<h2>Which should I pick?</h2>
<p>If you follow the Hanafi school, as most people in Pakistan, India, Bangladesh and Afghanistan do, choose Hanafi. If you follow another school, choose Standard. Every city page on DayNest shows both Asr times and lets you switch. For a ruling on your own situation, ask your scholar.</p>` },
  { slug:'simple-monthly-budget', title:'A Simple Monthly Budget That You Will Actually Keep', desc:'A practical way to set a monthly budget in your own currency: fixed costs first, a weekly spending cap, and a small savings goal.',
    html:`<p class="lead">Most budgets fail because they are too detailed. Keep it to three numbers.</p>
<h2>1. Write down your fixed costs</h2>
<p>Rent or mortgage, bills, phone, transport pass, loan repayments, and anything you send to family every month. Add them up. This is the money that is already spoken for.</p>
<h2>2. Decide a spending cap</h2>
<p>Take your income, subtract fixed costs, then subtract a savings amount. What is left is your spending money for food, going out, shopping and fun. Divide by four or five to get a weekly number that is easy to remember.</p>
<h2>3. Pay yourself first</h2>
<p>Set a small savings goal, even a modest one, and move it to a separate account as soon as you are paid. A goal with a name (emergency fund, hajj or umrah, deposit, a family trip) is easier to stick to than “save more”.</p>
<h2>Tracking without effort</h2>
<ul>
<li>Log each spend on the same day. Thirty seconds is enough.</li>
<li>Review once a week, not once a day.</li>
<li>If you overspend one category, trim another, do not give up the whole month.</li>
</ul>
<p>The free <a href="/app/">DayNest app</a> has a monthly budget with categories in your own currency, savings goals, a to-do list, habits and prayer times in one place. Your data stays on your device unless you choose to back it up.</p>
<p class="hint">This page is general information, not financial advice.</p>` },
  { slug:'sending-money-home', title:'Sending Money Home: What to Compare Before You Pay', desc:'A checklist for comparing money transfer providers: the exchange rate, fees, speed and whether the provider is regulated.',
    html:`<p class="lead">If you work in the UK, Europe, the USA or the Gulf and support family in Pakistan or elsewhere, a few small differences in cost add up over a year.</p>
<h2>Compare the total, not the headline fee</h2>
<ol>
<li><b>Exchange rate.</b> Compare the provider’s rate with the mid-market rate you see on a currency converter. A “zero fee” transfer can hide the cost in a weaker rate.</li>
<li><b>Fees.</b> Look for a flat fee, a percentage, or both. Check whether the fee is lower for bank transfers than for cards.</li>
<li><b>Speed.</b> Same-day delivery is useful in emergencies, but slower transfers are often cheaper.</li>
<li><b>Payout method.</b> Bank account, mobile wallet or cash pickup can differ in price and convenience for the receiver.</li>
<li><b>Limits.</b> Check per-transfer and monthly limits, and what identity checks are needed.</li>
</ol>
<h2>Safety</h2>
<ul>
<li>Use a provider that is authorised or registered in the country you send from. Look for the regulator’s name on the provider’s site and check it on the regulator’s register.</li>
<li>Be careful with informal or unlicensed channels. If something goes wrong you may have no protection.</li>
<li>Never send money to someone you met online who is asking for urgent help.</li>
<li>Keep receipts and reference numbers until the receiver confirms.</li>
</ul>
<h2>Tip</h2>
<p>Do the comparison on the day you send. Rates change daily, and the cheapest provider this month may not be the cheapest next month.</p>
<p class="hint">This is general information, not financial advice. Rules and costs differ by country and change over time.</p>` }
  ];
}

function legal(cfg) {
  const op = esc(cfg.operatorName), mail = esc(cfg.contactEmail), site = esc(cfg.siteName), ads = !!cfg.adsenseClient;
  const privacy = `<p><i>Last updated: ${esc(cfg.updated)}</i></p>
<p>${site} (“we”, “us”) is operated by ${op}, ${esc(cfg.operatorCountry)}. This policy explains what happens to information when you use this website and the ${site} app. Contact: <a href="mailto:${mail}">${mail}</a>.</p>
<h2>What we collect</h2>
<ul>
<li><b>No account.</b> You do not need to sign up to use the website or the app.</li>
<li><b>App data stays on your device.</b> What you type into the ${site} app (tasks, expenses, notes, settings, city and so on) is stored in your browser’s local storage on your device. We do not receive it. If you clear your browser data, it is removed. The backup feature produces a code that you keep yourself.</li>
<li><b>Prayer times are calculated in your browser.</b> The city you pick is used only to calculate times on your device. We do not use your precise location.</li>
<li><b>Preferences.</b> The site remembers your 12/24 hour choice, Asr choice and last city in your browser’s local storage. These are not sent to us.</li>
<li><b>Server logs.</b> Our hosting provider may keep standard technical logs (such as IP address, browser type and the page requested) for security and operations.</li>
</ul>
<h2>Cookies and advertising</h2>
${ads ? `<p>This website shows advertisements provided by Google AdSense on some pages (not inside the app). Google and its partners may use cookies or similar technologies to show ads and to measure them. In the European Economic Area, the United Kingdom and Switzerland you will be asked for your choice through a consent message before personalised ads are used. You can change your choice from that message, and you can manage Google ad settings at <a href="https://adssettings.google.com" rel="noopener">adssettings.google.com</a>. See <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">how Google uses information from sites that use its services</a>.</p>` : `<p>This website does not currently set advertising cookies. If we add advertising later, we will update this policy and, where the law requires it, ask for your consent first.</p>`}
<p>We do not use analytics or tracking scripts on this website. We do not sell personal information.</p>
<h2>Third-party links</h2>
<p>Some pages link to other sites (for example money transfer providers). Some links may be affiliate links; if you sign up through them we may receive a commission at no extra cost to you. These sites have their own privacy policies.</p>
<h2>Your rights</h2>
<p>Because we hold almost no personal data about you, there is usually nothing to access or delete beyond what is on your own device. If you are in the EEA, the UK or another region with data protection law, you may contact us to ask what we hold, request correction or deletion, or complain to your local data protection authority. California residents have similar rights under California law. We do not sell or share personal information for cross-context advertising other than through the advertising partners described above.</p>
<h2>Children</h2>
<p>The website is general-audience and not directed to children under 13. We do not knowingly collect personal information from children.</p>
<h2>Changes</h2>
<p>We may update this policy. The date at the top shows the latest version.</p>`;
  const terms = `<p><i>Last updated: ${esc(cfg.updated)}</i></p>
<p>By using ${site} (the website and the app) you agree to these terms. If you do not agree, please do not use it.</p>
<h2>Use of the service</h2>
<p>${site} is provided free of charge for personal use. You may not misuse it, attempt to disrupt it, or copy it in bulk without permission.</p>
<h2>Prayer times are a calculation aid</h2>
<p>Times are calculated from astronomical formulas and the method shown for each city. They can differ from your local mosque or national authority by a few minutes or more, and for high-latitude cities in summer they are estimates. For religious matters, follow your local mosque, scholar or authority. We do not guarantee that times are free from error.</p>
<h2>Not financial advice</h2>
<p>The budget and savings tools and the guides are for general information. They are not financial, legal or tax advice.</p>
<h2>Your data</h2>
<p>App data is stored on your own device. You are responsible for keeping your backup code safe. We are not liable for data lost when browser data is cleared or a device is lost.</p>
<h2>No warranty and limitation of liability</h2>
<p>The service is provided “as is” without warranties of any kind, to the extent allowed by law. To the extent allowed by law, we are not liable for any loss arising from your use of the service. Nothing in these terms limits liability that cannot be limited by law.</p>
<h2>Links and third parties</h2>
<p>We are not responsible for the content or services of other websites we link to or for ads shown by advertising partners.</p>
<h2>Changes and contact</h2>
<p>We may change the service or these terms at any time. Questions: <a href="mailto:${mail}">${mail}</a>.</p>`;
  const about = `<p class="lead">${site} is a free everyday companion: accurate prayer times for cities across the UK, Europe, North America, the Gulf and South Asia, plus a simple app for expenses, savings goals, tasks, habits and shopping lists.</p>
<h2>Why it exists</h2>
<p>Many people who live far from home want one clean, quick place for the few things they check every day. ${site} has no sign-up, no tracking and works in English, Arabic (right to left) and Roman Urdu.</p>
<h2>How prayer times are made</h2>
<p>All times come from one open astronomical calculation, shown on each city page with the method and Asr setting used. See <a href="/guides/how-prayer-times-are-calculated/">how prayer times are calculated</a>. We do not copy anyone else’s timetable.</p>
<h2>Contact</h2>
<p>Corrections and suggestions are welcome: <a href="mailto:${mail}">${mail}</a>. If a city is missing, tell us and we will add it.</p>`;
  const contact = `<p class="lead">We read every message.</p>
<p>Email: <a href="mailto:${mail}">${mail}</a></p>
<p>Useful to include: the city, the date, the time you expected, and the source (for example your mosque’s timetable) so we can check the calculation.</p>`;
  return { privacy, terms, about, contact };
}
module.exports = { guides, legal, esc };
