# Demo

## How to run it

```bash
npm install
npm run build
npm run demo     # all 9 tools end-to-end
npm run brief    # one-page market brief
npm run ask -- "price of BTC and ETH"
npm run smoke    # raw MCP JSON-RPC against the server (stdio)
```

## Transcript — `npm run brief` (mock mode, 2026-11-18)

> ⚠️ MOCK DATA — demo only. Fixed snapshot values, not live prices.
> Set CMC_API_KEY for live CoinMarketCap data.
>
> ═══ CMC MARKET BRIEF ═══
> Generated: 2026-11-18T15:14:57.627Z
> Total market cap: $3.41T · BTC dominance: 56.6%
> Fear & Greed: 68 (Greed)
>
> Top coins:
> BTC $97,432.1 +2.41% mcap $1.93T
> ETH $3,412.55 +1.18% mcap $410.00B
> XRP $2.31 -1.92% mcap $139.00B
> BNB $892.15 +0.64% mcap $128.00B
> SOL $187.42 -0.86% mcap $101.00B
>
> Top gainer (24h): LINK +5.21%
> Top loser (24h): AVAX -2.31%

All numbers above are the fixed mock snapshot — the banner says so on every
run. With `CMC_API_KEY` set, the same commands print live data and the
banner reads `● LIVE data via CoinMarketCap API`.

## Transcript — `npm run ask -- "price of BTC and ETH"` (mock mode)

> Bitcoin (BTC) — rank #1
> Price: $97,432.1 · 24h: +2.41% · 7d: +5.83%
> Market cap: $1.93T · 24h volume: $42.30B
> Ethereum (ETH) — rank #2
> Price: $3,412.55 · 24h: +1.18% · 7d: +3.42%
> Market cap: $410.00B · 24h volume: $21.80B

## MCP smoke test

`npm run smoke` spawns `dist/server.js` and speaks JSON-RPC over stdio:
`initialize` → `tools/list` (9 tools) → `tools/call get_quote` →
`tools/call get_market_brief` → invalid input rejected. All green as of
2026-11-18 (see README for the exact output).

## Live demo (pending — keyed run; keyless evidence already captured)

A screen recording of the **live** run (real API call + response, as the
hackathon requires as visible evidence) is made once a real CMC API key is
available — that needs a free CMC account signup, a human step. The code
path is already proven against the real host: with a bad key it reaches
`pro-api.coinmarketcap.com` and returns a clean `HTTP 401` error, so
swapping in a valid key is a one-line env change.

Meanwhile, a REAL live (keyless, no-key) call is already captured in
`docs/LIVE-EVIDENCE.md` — BTC $62,745 / ETH $1,759 at 2026-11-18T19:26:33Z
via the official Keyless Public API. It proves live data reaches this VM,
but it is not the full 9-tool keyed demo: runbook for that is
`DEMO-RUNBOOK.md`.
