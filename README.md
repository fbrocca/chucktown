# Chucktown Startups website

Redesigned homepage for [Chucktown Startups](https://www.chucktownstartups.com), the 501(c)(3) supporting Charleston, SC founders.

Static site, no build step. Open `index.html` or serve the folder:

```
python3 -m http.server 8000
```

## Structure

- `index.html`: all content and copy
- `assets/css/styles.css`: design tokens (logo palette) and layout
- `assets/js/main.js`: nav, scroll reveals, event expiry
- `assets/img/`: logo (transparent PNG cut from the current site) and favicon

## Design system

Colors are sampled from the logo: coral `#F26B54`, sky `#75CFF5`, yellow `#F7D737`, charcoal `#322F31`, cream `#F9F1CB`.
Display type is Barlow Condensed, body is Inter (Google Fonts).
The recurring motif is the logo itself: three vertical bars with a tilted charcoal banner.

## Updating events

Events are hardcoded in `index.html` under `#events`. Each dated card carries `data-end` (ISO timestamp with offset).
Cards hide themselves once that time passes. The hero "Next up" banner uses the same attribute and falls back to a generic calendar card.

## Dependencies on the current platform

Login, join, directory, archives, subscribe and event detail links point at the existing Wild Apricot site on `www.chucktownstartups.com`.
If this site takes over that hostname, move Wild Apricot to a subdomain and update those links.
