# Live demo transcript — CMC Market Agent

Recorded with a real CoinMarketCap API key (Startup tier, hackathon). The key itself is never stored here; responses below are stamped `data_source: "live"` by the agent.

## build (exit 0)

```

> cmc-market-agent@0.1.0 build
> tsc


```

## test (exit 0)

```

> cmc-market-agent@0.1.0 test
> node --test tests/*.test.mjs

✔ config: no key implies mock mode (1.499538ms)
✔ get_quote returns requested symbols, stamped mock (0.602563ms)
✔ get_quote ignores unknown symbols in mock mode (3.333228ms)
✔ get_listings returns N coins ranked by market cap (0.96034ms)
✔ get_trending returns coins with prices (0.547111ms)
✔ get_gainers_losers returns both sides (0.700109ms)
✔ search_coin resolves symbol and name (0.873369ms)
✔ get_ohlcv returns N daily candles in order (1.134521ms)
✔ get_global_metrics has totals and dominance (0.55373ms)
✔ get_fear_greed returns a 0-100 reading with classification (0.72686ms)
✔ get_market_brief composes all sources (1.192108ms)
ℹ tests 11
ℹ suites 0
ℹ pass 11
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 177.648811

```

## demo (exit 0)

```

> cmc-market-agent@0.1.0 demo
> node dist/demo.js

CMC Market Agent — end-to-end demo
data_source: live

── 1. get_quote — /v1/cryptocurrency/quotes/latest (BTC, ETH, SOL) ──
  #1 BTC $44246.43495670153 (-0.098185231051% 24h)
  #3 ETH $1393.296991045269 (-0.08227013508% 24h)
  #7 SOL $59.067988824118345 (3.629350215106% 24h)

── 2. get_listings — /v1/cryptocurrency/listings/latest (top 5) ──
  #1 BTC $44253.43824757405 (-0.082372850501% 24h)
  #2 USDT $0.9988743546145444 (0.086235094456% 24h)
  #3 ETH $1393.511197068599 (-0.066908744283% 24h)
  #4 USDC $0.9997176875481788 (0.009253482102% 24h)
  #5 BNB $439.84354325880906 (2.068351595553% 24h)

── 3. get_trending — /v1/cryptocurrency/trending/latest ──
  ⚠️  plan-gated on this key (CMC error 1006) — skipped, see notes below.

── 4. get_gainers_losers — /v1/cryptocurrency/trending/gainers-losers ──
  note: Derived from listings/latest (top-200 by market cap, sorted by 24h change): the native trending/gainers-losers endpoint is plan-gated (CMC error 1006) on this key's plan.
  gainers: 牛来 290102.64921579836%, 安 2647.305203094085%, QCAT 2344.329150819931%
  losers:  LOOKS -94.250530123049%, VERSE -93.191432735639%, BULLA -90.13238878665%

── 5. search_coin — /v1/cryptocurrency/map ("BTC") ──
  14 matches for "BTC", top 3 by rank:
  #1 Bitcoin (BTC) — id 1
  #3504 Bitcoin Base (BTC) — id 38552
  #3617 Bitcoin AI (BTC) — id 38133

── 6. get_ohlcv — /v2/cryptocurrency/ohlcv/historical (BTC, 7d) ──
  ⚠️  plan-gated on this key (CMC error 1006) — skipped, see notes below.

── 7. get_global_metrics — /v1/global-metrics/quotes/latest ──
  total mcap $1.64T, BTC dominance 54.206865617004%

── 8. get_fear_greed — /v3/fear-and-greed/latest ──
  2 — Extreme fear

── 9. get_market_brief — composed digest ──
  top gainer: 牛来 290102.64921579836%
  top loser:  LOOKS -94.250530123049%
  fear & greed: 2 (Extreme fear)

✅ Demo complete — 7 tools live, 2 plan-gated on this key: get_trending, get_ohlcv.
   Plan-gated endpoints (CMC error 1006) need a higher CMC plan; the Startup tier from the hackathon unlocks them.

```

## brief (exit 0)

```

> cmc-market-agent@0.1.0 brief
> node dist/agent.js brief

● LIVE data via CoinMarketCap API (live).

═══ CMC MARKET BRIEF ═══
Generated: 2026-12-06T04:21:36.073Z
Total market cap: $1.64T  ·  BTC dominance: 54.2%
Fear & Greed: 2 (Extreme fear)

Top coins:
  BTC        $44,253.32    -0.08%  mcap $890.37B
  USDT           $0.999    +0.10%  mcap $172.51B
  ETH         $1,393.45    -0.07%  mcap $170.39B
  USDC          $0.9997    +0.01%  mcap $68.78B
  BNB           $439.93    +2.09%  mcap $57.86B

Top gainer (24h): 牛来 +290102.65%
Top loser  (24h): LOOKS -94.25%

```

## ask (exit 0)

```

> cmc-market-agent@0.1.0 ask
> node dist/agent.js ask price of BTC and ETH

● LIVE data via CoinMarketCap API (live).

Q: price of BTC and ETH

Bitcoin (BTC) — rank #1
  Price: $44,253.22  ·  24h: -0.08%  ·  7d: -25.34%
  Market cap: $890.37B  ·  24h volume: $70.13B
Ethereum (ETH) — rank #3
  Price: $1,393.28  ·  24h: -0.08%  ·  7d: -15.20%
  Market cap: $170.37B  ·  24h volume: $30.49B

```
