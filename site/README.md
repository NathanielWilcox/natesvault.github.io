# The Vault site

The Vault site is a static Vite, React, and TypeScript project catalog deployed
to GitHub Pages. It includes the catalog, bundled app documentation, and the
PNW hiking weather dashboard.

## Hiking weather dashboard

Open `/#/weather` to view a five-day forecast for Rattlesnake Ledge, Mount Si,
or Paradise at Mount Rainier. The page requests public forecast data from
Open-Meteo without API credentials.

Forecasts describe nearby reference points, not exact trail conditions. If the
weather service is unavailable, the page displays the error and a retry action.

## Development

```sh
npm ci
npm run dev
npm run build
npm run test:coverage
```

Run these commands from the `site/` directory. The weather dashboard is
code-split from the catalog and built into the same static site.
