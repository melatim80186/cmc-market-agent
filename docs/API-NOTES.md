# CMC API — notes for the hackathon submission

## Endpoints used (named explicitly)

| # | Endpoint | Used by | Notes |
|---|---|---|---|
| 1 | `GET /v1/cryptocurrency/quotes/latest` | `get_quote` | `symbol` (comma list) + `convert`. Returns price, volume_24h, percent_change_1h/24h/7d, market_cap. |
| 2 | `GET /v1/cryptocurrency/listings/latest` | `get_listings` | `limit`, `sort=market_cap`, `convert`. |
| 3 | `GET /v1/cryptocurrency/trending/latest` | `get_trending` | `limit`. |
| 4 | `GET /v1/cryptocurrency/trending/gainers-losers` | `get_gainers_losers` | `limit`, `time_period` (1h/24h/7d/30d). |
| 5 | `GET /v1/cryptocurrency/map` | `search_coin`, `get_ohlcv` (id lookup) | `symbol` param only — see friction below. |
| 6 | `GET /v2/cryptocurrency/ohlcv/historical` | `get_ohlcv` | `id`, `time_period=daily`, `count`, `interval=daily`, `convert`. |
| 7 | `GET /v1/global-metrics/quotes/latest` | `get_global_metrics` | `convert`. Totals, BTC/ETH dominance, active counts. |
| 8 | `GET /v1/global-metrics/quotes/fear-greed/latest` | `get_fear_greed` | `limit`. |

Base URL: `https://pro-api.coinmarketcap.com` (live) /
`sandbox-api.coinmarketcap.com` (sandbox, `CMC_USE_SANDBOX=true`).
Auth: `X-CMC_PRO_API_KEY` header, key from env var only.

## What the API made possible

- **One API for the whole agent.** Quotes, listings, trending, movers, OHLCV,
  global totals and sentiment all come from the same host with the same auth
  and the same response envelope (`status` + `data`). The agent layer is
  ~300 lines because the API does the heavy lifting — no scraping, no
  stitching five providers.
- **Consistent ids.** `/v1/cryptocurrency/map` gives a stable integer id per
  coin, so `get_ohlcv` can resolve a human symbol ("BTC") to the id the
  v2 OHLCV endpoint wants. That two-step lookup is the only join the agent
  needs.
- **Trending + gainers/losers are agent-native.** An LLM asked "what's hot?"
  gets a direct answer instead of having to compute movers from listings.
- **Error envelope is machine-readable.** `status.error_code` /
  `error_message` (e.g. 1002 = key missing, 401 = bad key) let the client
  turn failures into one-line actionable messages.

## Where it got in the way

1. **Sandbox host unreachable from this environment.** `sandbox-api.coinmarketcap.com`
   returns an empty reply (TLS handshake completes, then the connection
   closes with no body) for both a dummy key and no key, while
   `pro-api.coinmarketcap.com` answers normally (401/1002 without a valid
   key). Consequence: the demo cannot show "real" sandbox data without a
   signup, so it falls back to clearly-labelled mock data until a real key
   is present. A sandbox that worked without a key would have made the
   no-signup demo genuinely live.
2. **`/v1/cryptocurrency/map` takes symbols, not names.** Passing
   `symbol=bitcoin` fails; only `BTC` works. The agent's `search_coin`
   accepts names in mock mode but only symbols live — a `slug`/`name`
   search parameter would remove the mismatch.
3. **OHLCV needs an id, not a symbol.** Every "chart for X" request costs
   two calls (map → OHLCV). A `symbol` parameter on the v2 OHLCV endpoint
   would halve the credits for the most common agent query.
4. **No single "market brief" endpoint.** The digest every user actually
   wants (top coins + top mover + Fear & Greed + totals) is four calls.
   Fine on Startup tier, but a composed snapshot endpoint would be cheaper
   for agents that run on a schedule.

## Verification status (2026-11-18)

- Live reachability proven: `pro-api` returns HTTP 401 + `error_code` 1002
  style errors for a missing/invalid key — the client, auth header and error
  path are exercised against the real host.
- No live *data* call has been made yet: that needs a real API key, which
  requires a CMC account signup (human step, not done — see README).
- All 9 tools are fully exercised in mock mode: `npm test` (11 tests),
  `npm run demo`, `npm run smoke` (raw MCP JSON-RPC).
