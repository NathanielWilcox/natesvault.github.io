# Subscription Scout

Subscription Scout is planned as a static catalog for comparing subscription
prices across AI, photo editing, music, streaming, and gaming tools.

## Pricing data

The initial build-time scraper supports Spotify Premium plans in the United
States. It reads the official pricing page and writes a timestamped JSON
snapshot. The app does not scrape when someone searches.

Other selected vendor pages did not expose reliable monthly prices in their
public page source during initial research. They are excluded until an official
price can be extracted and validated.

Refresh the Spotify snapshot from the repository root:

```sh
node apps/subscription-comparison/scripts/refreshPricing.mjs
```
