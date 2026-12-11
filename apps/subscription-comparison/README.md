# Subscription Scout

Subscription Scout is a static catalog for comparing subscription prices across
AI, photo editing, music, streaming, and gaming services.

## Pricing data

The catalog combines build-time scraping with manually verified snapshots.
Spotify pricing is scraped from its official U.S. page. Apple Music, Netflix,
HBO Max, and Disney+/Hulu bundles are manually captured from linked official
pricing pages. Each provider records its source, market, currency, method, and
observation date.

Manual records live in `src/manualPricingSnapshot.json`. Bundles are separate
offers, with included services listed on each plan. Paramount+ is not listed
because a reliable official U.S. price could not be verified.

Refresh the combined snapshot from the repository root:

```sh
node apps/subscription-comparison/scripts/refreshPricing.mjs
```

Refreshing updates scraped Spotify prices and preserves manual records. The app
does not scrape when someone searches; the snapshot is bundled as a static
asset.
