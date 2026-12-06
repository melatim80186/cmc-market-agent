# Live API evidence — re-verified 2026-11-19 (02:26 WIB, agent-side)

All calls below were run from this VM (no API key anywhere). Raw responses
saved next to this file: `cmc-keyless-price.json`, `cmc-keyless-quote.json`.

## 1. Keyless Public API — WORKS (no signup, no key)

CMC's official Keyless Public API: prefix any supported path with
`/public-api` on `https://pro-api.coinmarketcap.com`, send NO
`X-CMC_PRO_API_KEY` header. Docs:
https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api

```bash
curl "https://pro-api.coinmarketcap.com/public-api/v2/simple/price?symbol=BTC,ETH&convert=USD"
# HTTP 200, 1.71s
{"data":[{"id":1,"name":"Bitcoin","symbol":"BTC","slug":"bitcoin",
 "quotes":[{"symbol":"USD","price":62745.42781426872}]},
 {"id":1027,"name":"Ethereum","symbol":"ETH","slug":"ethereum",
 "quotes":[{"symbol":"USD","price":1758.8739022272864}]}],
 "status":{"timestamp":"2026-11-18T19:26:33.973Z","error_code":"0",
 "error_message":"","elapsed":156,"credit_count":1}}
```

```bash
curl "https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/quotes/latest?symbol=BTC&convert=USD"
# HTTP 200 — BTC $62,742.76, 24h -1.53%, 7d -15.48%, mcap $1.262T,
# dominance 58.81%, last_updated 2026-11-18T19:26:01Z, error_code "0"
```

```bash
curl "https://pro-api.coinmarketcap.com/public-api/v1/global-metrics/quotes/latest?convert=USD"
# HTTP 200 — total mcap $2.146T, 24h volume $69.94B
```

**What this proves:** real, live CMC market data reaches this VM right now.
The mock snapshot in the demo (BTC $97,432) is stale fiction next to live
BTC $62,743 — mock is labelled mock, as designed.

**Limit of keyless:** it covers only a subset — `/v2/simple/price`,
`/v3/cryptocurrency/quotes/latest`, `/v3/cryptocurrency/listings/latest`,
`/v1/global-metrics/quotes/latest`, `/v3/fear-and-greed/latest`, + DEX
routes. It does NOT cover the agent's v1 trending, gainers-losers, map, or
v2 OHLCV endpoints, and its v3 quote shape differs from v1 (quote is a
list, not a USD-keyed object). So keyless is evidence + a fallback, NOT a
replacement for the keyed Startup tier: the full 9-tool live demo still
needs the user's free API key (see SUBMIT.md).

## 2. Sandbox host — STILL dead (re-tested 2026-11-19 02:26 WIB)

```bash
curl -v "https://sandbox-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=BTC"
# CONNECT tunnel OK (HTTP 200 via egress proxy), TLSv1.3 handshake COMPLETES,
# cert valid for sandbox-api.coinmarketcap.com, GET sent — then server closes
# with an empty reply. curl: (52) Empty reply from server. HTTP:000.
# Same with a dummy X-CMC_PRO_API_KEY header, and with --http1.1.
```

Agent path agrees: `CMC_USE_SANDBOX=true` + dummy key →
`Error: CMC request failed (fetch failed).`

**Diagnosis:** NOT a VM DNS/TLS problem — DNS resolves (198.18.103.153),
TLS 1.3 completes, and the sibling host `pro-api` works through the same
proxy. The sandbox host itself closes the connection after the request.
Sandbox is unusable from here; do not rely on it. Use pro-api + a real key.

## 3. Pro API, no/invalid key — live path proven to the auth wall

```bash
curl "https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=BTC&convert=USD"
# HTTP 401, 2.08s
{"status":{"timestamp":"2026-11-18T19:25:27.228Z","error_code":1002,
 "error_message":"API key missing.","elapsed":1,"credit_count":0}}
```

Agent path agrees: dummy key → `Error: CMC request failed (HTTP 401).
Check CMC_API_KEY and your plan's call credits.` The client, auth header
and error path are exercised against the real host. Swapping in a valid key
is a one-line env change — no code change needed.

## Bottom line for the submission

- Visible evidence of a real API call: YES, captured here (keyless, live).
- Full 9-tool live demo through the agent: BLOCKED on the user's free API
  key — the keyed path is proven up to the 401 wall.
- Do NOT submit before the keyed live demo + screen recording exist.
