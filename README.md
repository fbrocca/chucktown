# Chucktown Startups website

Redesigned site for [Chucktown Startups](https://www.chucktownstartups.com), the 501(c)(3) supporting Charleston, SC founders.

Static site, no build step. Pages load JSON with `fetch`, so serve the folder rather than opening files directly:

```
python3 -m http.server 8000
```

## Pages

- `index.html`: homepage
- `directory.html`: searchable startup directory (city, stage, open to investment, sort, shareable filter URLs, profile dialog)
- `events.html`: calendar with add-to-calendar files
- `archive.html`: recorded sessions and newsletter issues
- `about.html`, `terms.html`: mission and the investment disclaimer, carried over verbatim

## Data

All content that changes lives in `data/`:

- `companies.json`: 419 profiles migrated from the public Wild Apricot directory
- `assets/logos/<id>.webp`: 382 logos (347 from Wild Apricot, 35 from company website icons). The sheet's Logo column points at them; logos uploaded through the form are stored in that column as image text and served by `?t=logos`
- `events.json`: dated events hide themselves after `end`; set `featured` to put one in the homepage hero
- `sessions.json`, `newsletters.json`: archive content

## Code

- `assets/js/site.js`: shared header and footer, nav, data helpers, event rendering
- `assets/js/home.js`, `directory.js`, `pages.js`: per-page behavior
- `assets/css/styles.css`: design tokens from the logo palette, then layout

## Backend: one Google Sheet

The "Chucktown Startups Directory" Google Sheet is the database and the admin screen. Tabs: Companies, Subscribers, Events, Sessions.

- `apps-script/Code.gs` is the whole backend. It lives inside the sheet (Extensions > Apps Script) and is deployed as a web app.
- It serves approved companies, events and sessions as JSON, and appends join, update and subscribe submissions as rows.
- A new profile arrives with Status `Pending`. Setting Status to `Approved` publishes it. Email, Notes and Submitted are never served.
- Each submission emails the account that deployed the script, plus any addresses in the Settings tab (row `Notification emails`, comma separated).
- Update requests arrive as `Pending edit` rows that reference the original; copy the changes over and delete the request row.

The site is connected through `CT.api` at the top of `assets/js/site.js`, which holds the script's web app URL.
Pages read the sheet first and fall back to the static files in `data/` if the script is unreachable, so `data/` doubles as a snapshot.
If `CT.api` is emptied, the site runs on `data/` alone and the join, subscribe and update links point back at the old Wild Apricot site.

The script is deployed from the Chucktown Google account, which also receives the notification email for each submission. To change the code, paste `Code.gs` into the sheet's script editor, then Deploy > Manage deployments > edit > New version. That keeps the same URL.

- `join.html` + `assets/js/join.js`: the listing form, and the update form at `join.html?edit=<id>`
- `data/*.csv`: the exports used to load the sheet. The sheet is the source of truth once loaded.

Every page carries `noindex` while this is a preview. Remove the robots meta tag at launch.
