# Bitcoin public-key exposure data

The bundled snapshot is dated December 9, 2026 UTC. It comes from the public aggregate feed used by the [Glassnode dashboard](https://quantum.glassnode.com/) and follows its definition of at-rest exposure. See the [published data](https://quantum.glassnode.com/data/quantum.json) and [Glassnode's methodology](https://research.glassnode.com/measuring-bitcoins-quantum-exposed-supply/).

- The headline shows 6,839,522 exposed BTC out of 20,123,346 BTC in the daily categories, or 34.0% when rounded to one decimal.
- Each year measures the balance still exposed on the snapshot date and grouped by the year its public key first appeared on-chain. The cumulative line divides the balance revealed in that year or later by the sum of all annual cohorts. That sum is 6,839,521 BTC after independent rounding. The pre-2015 and two most recent calendar-year figures also use these cohorts.
- Wallet size refers to total balance. Each wallet band reports how much of that balance is exposed and divides the exposed BTC by the band's total BTC to get the percentage. The structural and operational components come from Glassnode's category breakdown. Independent rounding lets those components differ from the published band total by 1 BTC, so the dashboard uses the published total for band percentages.

Run `python3 scripts/refresh-bitcoin-key-exposure.py` from the website repository root to replace `data.js` with the latest dated snapshot. Refresh requires Python 3, curl and an internet connection. The published page loads the bundled data from the same origin.

Use **Copy view link** to share the selected year, calendar range, and chart or table view. The `asOf` parameter identifies the source snapshot for the shared view. If the bundled snapshot has changed, the dashboard shows its current data with a notice naming the older requested date. The selected-year percentages use the full annual-cohort balance as their denominator.

The refresh command also saves a date-addressed archive under `public/bitcoin-key-exposure/snapshots/`. The hosted page loads the requested archived snapshot when it differs from the default. Archives retain the first recorded version of a date. The script stops if the upstream feed republishes different numbers for the same date so earlier links continue to reproduce their figures.
