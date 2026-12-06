# CMC API — notes for the hackathon submission

## Endpoints used (named explicitly)

| # | Endpoint | Used by | Notes |
|---|---|---|---|
| 1 | `GET /v1/cryptocurrency/quotes/latest` | `get_quote` | `symbol` (comma list) + `convert`. Returns price, volume_24h, percent_change_1h/24h/7d, market_cap. |
| 2 | `GET /v1/cryptocurrency/listings/latest` | `get_listings` | `limit`, `sort=market_cap`, `convert`. |
| 3 | `GET /v1/cryptocurrency/trending/latest` | `get_trending` | `limit`. **Plan-gated on Basic (CMC error 1006)** — see friction §5. Demo notes it and continues. |
| 4 | `GET /v1/cryptocurrency/trending/gainers-losers` | `get_gainers_losers` | `limit`, `time_period` (1h/24h/7d/30d). **Plan-gated on Basic (1006)** — falls back to deriving the ranking from `listings/latest` (top-200, sorted by the period's change); the result carries a `note` saying so. |
| 5 | `GET /v1/cryptocurrency/map` | `search_coin`, `get_ohlcv` (id lookup) | `symbol` param only — see friction below. |
| 6 | `GET /v2/cryptocurrency/ohlcv/historical` | `get_ohlcv` | `id`, `time_period=daily`, `count`, `interval=daily`, `convert`. **Plan-gated on Basic (1006)** — demo notes it and continues. |
| 7 | `GET /v1/global-metrics/quotes/latest` | `get_global_metrics` | `convert`. Totals, BTC/ETH dominance, active counts. **Live shape is nested** (`data.quote.<convert>` holds the totals as numbers; dominance/counts sit at the top of `data`) — the tool unwraps both halves; fixed 2026-12-06 after a live probe. |
| 8 | `GET /v3/fear-and-greed/latest` | `get_fear_greed` | `limit`. Returns one object (not an array); `error_code` is the string `"0"`. The v1 path `/v1/global-metrics/quotes/fear-greed/latest` 404s — fixed 2026-12-06 after a live probe. |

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
- **Trending + gainers/losers are agent-native — when the plan includes them.**
  An LLM asked "what's hot?" gets a direct answer instead of having to
  compute movers from listings. On the free Basic plan the native endpoints
  are plan-gated (see friction §5), so the agent derives the movers ranking
  from `listings/latest` instead — same live numbers, computed locally.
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
5. **Plan gating is silent until you call (error 1006).** On the free Basic
   plan, `trending/latest`, `trending/gainers-losers` and v2 `ohlcv/historical`
   all return HTTP 403 + `error_code 1006` ("Your API Key subscription plan
   doesn't support this endpoint") — while quotes, listings, map, global
   metrics and fear-greed v3 work fine. The pricing page's per-plan endpoint
   matrix does not make this obvious at signup. The agent handles it
   explicitly: `CmcClient` raises `PlanGatedError` on 1006, `get_gainers_losers`
   falls back to a live derivation from `listings/latest`, and the demo/CLI
   report the other two as plan-gated instead of crashing. The hackathon's
   Startup upgrade (granted after DoraHacks registration) unlocks the native
   endpoints — the code tries native first, so no change is needed when the
   upgrade lands.
6. **The documented Fear & Greed path 404s.** The v1 docs list
   `/v1/global-metrics/quotes/fear-greed/latest`; it returns an nginx 404.
   The working endpoint is `/v3/fear-and-greed/latest`, which returns one
   object (not an array) with `update_time` instead of `timestamp`, and its
   `status.error_code` is the string `"0"` (the client coerces it).
7. **Global metrics' live shape is nested.** The docs' flat shape does not
   match the wire: totals are numbers under `data.quote.<convert>`, while
   dominance and active counts sit at the top of `data`. The tool unwraps
   both halves (found by a live probe 2026-12-06; mock tests never caught
   it because the mock used the flat shape).

## Verification status (2026-11-18, re-verified 2026-11-19)

- Live reachability proven: `pro-api` returns HTTP 401 + `error_code` 1002
  style errors for a missing/invalid key — the client, auth header and error
  path are exercised against the real host.
- **2026-11-19 re-test: sandbox STILL dead** — TLS 1.3 completes, then the
  host closes with an empty reply (curl 52), with and without a dummy key,
  HTTP/1.1 too. DNS resolves and `pro-api` works through the same proxy, so
  this is sandbox-host-side, not a VM network problem. Do not rely on it.
- **2026-11-19 NEW: Keyless Public API works from this VM** — no key, no
  signup: `GET /public-api/v2/simple/price?symbol=BTC,ETH` → HTTP 200,
  BTC $62,745.43 / ETH $1,758.87 at 2026-11-18T19:26:33Z; v3 quotes/latest
  and global-metrics also 200. Full verbatim evidence in
  `docs/LIVE-EVIDENCE.md`. Keyless covers only a subset (v3 quotes/listings,
  global metrics, fear-greed v3, simple price) — NOT v1 trending,
  gainers-losers, map, or v2 OHLCV — so the full 9-tool live demo still
  needs a real key.
- No live *keyed data* call has been made yet: that needs a real API key, which
  requires a CMC account signup (human step, not done — see README).
- All 9 tools are fully exercised in mock mode: `npm test` (11 tests),
  `npm run demo`, `npm run smoke` (raw MCP JSON-RPC). Re-run 2026-11-19:
  tsc clean, test 11/11, demo 9/9, smoke pass.

## Live keyed demo (2026-12-06, free Basic key — before the Startup upgrade)

- Key works: `quotes/latest` BTC $44,072.90 (2026-12-06T03:55Z), live.
- `npm run build` tsc clean, `npm test` 11/11, `npm run demo` exit 0,
  `npm run brief` exit 0, `npm run ask -- "price of BTC and ETH"` exit 0.
  Full transcript: `docs/LIVE-DEMO-TRANSCRIPT.md`.
- **7 tools live:** quote, listings, search_coin, global_metrics,
  fear_greed (v3, value 2 — Extreme fear), market_brief, and
  gainers_losers via the live listings derivation (see friction §5).
- **2 tools plan-gated on Basic (1006):** `get_trending`, `get_ohlcv` —
  demo/CLI report them as plan-gated instead of crashing. They light up
  natively once the Startup upgrade lands (code tries native first).
- Live bugs found and fixed by this run: fear-greed v1 path 404 → v3
  (§6), global-metrics nested shape (§7), 1006 handling + gainers
  fallback (§5).
