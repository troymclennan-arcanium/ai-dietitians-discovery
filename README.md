# AI Dietitians: brand discovery

A first look inside the brand discovery phase for AI Dietitians. Version 1 covers the brand journey (who the brand
is, what it stands for, who it serves, how it speaks) and the start of naming. It is black and white on purpose.

Prepared by Arcanium Business Solutions.

## Run it
Needs Node 22.23.4 or newer.

    npm install
    npm run dev       # local development
    npm run build     # static site into dist/

## How versions work
Every colour is a CSS variable at the top of `src/styles/site.css`. Version 1 has no accent colour. Later versions add
colour, a logo and type by changing those values, not by rewriting the site. All copy lives in `src/data/content.json`.

## Tests
`tests/` holds three checks that run against a served build: `audit.py` (everything visible, nothing collapsed or
clipped, no sideways scroll), `behave.py` (every interaction, including keyboard use) and `contrast.py` (WCAG text contrast).

    python3 -m http.server 4401 --directory dist &
    python3 tests/audit.py && python3 tests/behave.py && python3 tests/contrast.py

## Publishing
The live site is the contents of `dist/` on the `gh-pages` branch (GitHub Pages, served from that branch). Build with the
production base path, then publish the folder:

    SITE_URL=https://troymclennan-arcanium.github.io SITE_BASE=/ai-dietitians-discovery npm run build

## Notes
- The page carries `noindex, nofollow`. It is not password protected.
- `npm audit` reports six findings (4 moderate, 2 high), all one chain inside Astro's build-time SVG optimiser
  (svgo, css-select, css-what, domutils). It runs at build time on files we author and never sees visitor input.
  The suggested fix downgrades Astro to a much older major version, so it was declined.
- Every animation respects `prefers-reduced-motion`. All content is in the HTML before any script runs.
