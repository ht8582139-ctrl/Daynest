# DayNest website

A static website (no server, no database, no dependencies) with:

- 167 city prayer-time pages `/prayer-times/<city>/` (live times, month table, yearly chart, FAQ)
- 6 region pages, a city search, the DayNest app at `/app/`
- 6 guides, About, Contact, Privacy Policy, Terms
- `sitemap.xml`, `robots.txt`, `404.html`, ad slots (hidden until you add AdSense), `ads.txt` (created when AdSense is set)
- No cookies, no analytics, system fonts only.

## 1. Set your details
Edit `config.json`:
- `contactEmail`, `operatorName`, `operatorCountry` (used in Privacy Policy, Contact)
- later: `adsenseClient` (like `ca-pub-1234567890123456`) and `adSlots` ids
- later: `affiliates` for the "Sending money home" guide, for example
  `[{"name":"Provider", "url":"https://...", "note":"fees from ..."}]`

## 2. Build
Needs Node 18 or newer (nothing to install):

    node build.js https://yourdomain.com

The result is the `site/` folder. Upload the contents of `site/` to the root of any static host
(Cloudflare Pages, GitHub Pages, Netlify). Use your own domain. Rebuild any time you change something.

To use a newer version of the app: replace `app.html`, then rebuild.

## 3. Order of work for income
1. Put the site on your domain. Check that `https://yourdomain.com/sitemap.xml` opens.
2. Add the domain to Google Search Console and submit the sitemap.
3. Let it be indexed (weeks). Share city pages in community groups (Pakistani communities in the UK, USA, Gulf).
4. Apply to Google AdSense when the site has real traffic. Approval is decided by Google and is not guaranteed.
5. After approval: put your ids in `config.json`, rebuild, upload. Turn on Google's consent message
   (AdSense > Privacy & messaging) for the EEA, UK and Switzerland. Upload `ads.txt` (built automatically).
6. Later: affiliate links (money transfer), then maybe a paid extra.

## 4. Before you launch
- Privacy Policy and Terms are general templates. Have them reviewed for your country and business.
- Prayer times are calculated. They can differ from local mosques. The pages say this.
- Missing a city? Add a row in `cities.js` and rebuild.

## 5. Quality notes for AdSense
The city pages share a template but each has its own numbers (yearly stats, chart, method, nearby cities).
Add more original text over time (local mosque lists, Ramadan timetables). Thin or copied pages are a common reason for rejection.

## The manager agent (free)
`manager.js` is a rule-based agent (no AI model, no cost, no keys). Each run it:
rebuilds the site, checks every page (title, description, one h1, canonical, broken links, duplicate titles, thin pages),
checks the sitemap, tests the prayer engine for all 167 cities and 12 months, scores your AdSense readiness,
and writes `reports/latest.md` with "your next actions". Run it yourself: `node manager.js`.

Automatic daily run (free), using GitHub:
1. Create a GitHub repository and upload this whole folder (including the hidden `.github` folder).
2. Repository Settings > Pages > Source: **GitHub Actions**.
3. Put your real details in `config.json` first. Set `siteUrl` there (build.js takes it from the config when no argument is given).
4. Settings > Pages > Custom domain: your domain. The agent writes the `CNAME` file for you.
The workflow `.github/workflows/daynest.yml` then rebuilds, checks and deploys every day, and emails you if something breaks.

What the agent does NOT do, on purpose: apply for AdSense, accept Google's terms, click ads, or change your Google account.
Those are yours alone. Ads show up by themselves once AdSense approves the site and the ids are in `config.json`.


(Flat layout: all files are in one folder, easy to upload from a phone. The workflow file lives in `.github/workflows/daynest.yml`.)
