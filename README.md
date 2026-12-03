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
- `events.json`: dated events hide themselves after `end`; set `featured` to put one in the homepage hero
- `sessions.json`, `newsletters.json`: archive content

## Code

- `assets/js/site.js`: shared header and footer, nav, data helpers, event rendering
- `assets/js/home.js`, `directory.js`, `pages.js`: per-page behavior
- `assets/css/styles.css`: design tokens from the logo palette, then layout

## Still on Wild Apricot

Three links remain, all defined once in `CT.links` at the top of `assets/js/site.js`: join, newsletter subscribe, and profile login.
They move when the new backend (profile submission, owner edits, admin approval) is live.

Every page carries `noindex` while this is a preview. Remove the robots meta tag at launch.
