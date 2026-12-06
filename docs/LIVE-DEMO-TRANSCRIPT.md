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

✔ config: no key implies mock mode (1.935362ms)
✔ get_quote returns requested symbols, stamped mock (0.825478ms)
✔ get_quote ignores unknown symbols in mock mode (1.366388ms)
✔ get_listings returns N coins ranked by market cap (0.674782ms)
✔ get_trending returns coins with prices (0.418287ms)
✔ get_gainers_losers returns both sides (0.485959ms)
✔ search_coin resolves symbol and name (0.632168ms)
✔ get_ohlcv returns N daily candles in order (0.950866ms)
✔ get_global_metrics has totals and dominance (0.392288ms)
✔ get_fear_greed returns a 0-100 reading with classification (0.598788ms)
✔ get_market_brief composes all sources (0.858387ms)
ℹ tests 11
ℹ suites 0
ℹ pass 11
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 202.59176

```

## demo (exit 0)

```

> cmc-market-agent@0.1.0 demo
> node dist/demo.js

CMC Market Agent — end-to-end demo
data_source: live

── 1. get_quote — /v1/cryptocurrency/quotes/latest (BTC, ETH, SOL) ──
{
  "data_source": "live",
  "data": {
    "BTC": {
      "tags": [
        "mineable",
        "pow",
        "sha-256",
        "store-of-value",
        "state-channel",
        "coinbase-ventures-portfolio",
        "three-arrows-capital-portfolio",
        "polychain-capital-portfolio",
        "binance-labs-portfolio",
        "blockchain-capital-portfolio",
        "boostvc-portfolio",
        "cms-holdings-portfolio",
        "dcg-portfolio",
        "dragonfly-capital-portfolio",
        "electric-capital-portfolio",
        "fabric-ventures-portfolio",
        "framework-ventures-portfolio",
        "galaxy-digital-portfolio",
        "huobi-capital-portfolio",
        "alameda-research-portfolio",
        "a16z-portfolio",
        "1confirmation-portfolio",
        "winklevoss-capital-portfolio",
        "usv-portfolio",
        "placeholder-ventures-portfolio",
        "pantera-capital-portfolio",
        "multicoin-capital-portfolio",
        "paradigm-portfolio",
        "bitcoin-ecosystem",
        "layer-1",
        "ftx-bankruptcy-estate",
        "2017-2018-alt-season",
        "us-strategic-crypto-reserve",
        "binance-ecosystem",
        "binance-listing",


── 2. get_listings — /v1/cryptocurrency/listings/latest (top 5) ──
  #1 BTC $44144.249950079284 (0.235915400173% 24h)
  #2 USDT $0.9987768536702198 (0.05686709382% 24h)
  #3 ETH $1393.332191244576 (0.499434091124% 24h)
  #4 USDC $0.9997151844680614 (-0.00420784319% 24h)
  #5 BNB $438.8101339869455 (2.285638535759% 24h)

── 3. get_trending — /v1/cryptocurrency/trending/latest ──
  ⚠️  plan-gated on this key (CMC error 1006) — skipped, see notes below.

── 4. get_gainers_losers — /v1/cryptocurrency/trending/gainers-losers ──
  note: Derived from listings/latest (top-200 by market cap, sorted by 24h change): the native trending/gainers-losers endpoint is plan-gated (CMC error 1006) on this key's plan.
  gainers: 牛来 291091.46635608096%, 安 2648.679658947332%, QCAT 2344.329150819931%
  losers:  LOOKS -94.250400427406%, VERSE -93.14044811043%, BULLA -89.46171826185%

── 5. search_coin — /v1/cryptocurrency/map ("bitcoin") ──
{
  "data_source": "live",
  "data": [
    {
      "id": 25220,
      "name": "HarryPotterObamaSonic10Inu (ERC-20)",
      "symbol": "BITCOIN",
      "slug": "harrypotterobamasonic10inu-eth",
      "rank": 856
    },
    {
      "id": 15907,
      "name": "HarryPotterObamaSonic10Inu (BSC)",
      "symbol": "BITCOIN",
      "slug": "harrypotterobamasonic10inu",
      "rank": null
    },
    {
      "id": 27962,
      "name": "ElonXAIDogeMessi69PepeInu",
      "symbol": "BITCOIN",
      "slug": "elonxaidogemessi69pepeinu",
      "rank": null
    },
    {
      "id": 29522,
      "name": "Bitcoin801010101018101010101018101010108",
      "symbol": "BITCOIN",
      "slug": "bitcoin801010101018101010101018101010108",
      "rank": null
    },
    {
      "id": 30815,
      "name": "DONT SELL YOUR F#CKING BITCOIN",
      "symbol": "BITCOIN",
      "slug": "dont-sell-your-fcking-bitcoin",
      "rank": null
    },
    {
      "id": 33683,
      "name": "HarryPotterObamaSonic10Inu 2.0",
      "symbol": "BITCOIN",
      "slug": "harrypotterobamasonic10inu-2",
      "rank": null
    },
    {
      "id": 36089,
      "name": "Bitcoin Modern",
      "symbol": "BITCOIN",
      "slug": "bitcoin-modern",
      "rank": null
    }
  ]
}

── 6. get_ohlcv — /v2/cryptocurrency/ohlcv/historical (BTC, 7d) ──
  ⚠️  plan-gated on this key (CMC error 1006) — skipped, see notes below.

── 7. get_global_metrics — /v1/global-metrics/quotes/latest ──
  total mcap $1.64T, BTC dominance 54.155665232978%

── 8. get_fear_greed — /v3/fear-and-greed/latest ──
  2 — Extreme fear

── 9. get_market_brief — composed digest ──
  top gainer: 牛来 291091.46635608096%
  top loser:  LOOKS -94.250400427406%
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
Generated: 2026-12-06T04:01:45.694Z
Total market cap: $1.64T  ·  BTC dominance: 54.2%
Fear & Greed: 2 (Extreme fear)

Top coins:
  BTC        $44,128.99    +0.20%  mcap $887.87B
  USDT          $0.9989    +0.07%  mcap $172.48B
  ETH          $1,392.1    +0.41%  mcap $170.22B
  USDC          $0.9998    +0.00%  mcap $68.79B
  BNB           $438.81    +2.29%  mcap $57.71B

Top gainer (24h): 牛来 +291091.47%
Top loser  (24h): LOOKS -94.25%

```

## ask (exit 0)

```

> cmc-market-agent@0.1.0 ask
> node dist/agent.js ask price of BTC and ETH

● LIVE data via CoinMarketCap API (live).

Q: price of BTC and ETH

Bitcoin (BTC) — rank #1
  Price: $44,134.54  ·  24h: +0.21%  ·  7d: -25.46%
  Market cap: $887.98B  ·  24h volume: $68.06B
Ethereum (ETH) — rank #3
  Price: $1,392.35  ·  24h: +0.43%  ·  7d: -15.16%
  Market cap: $170.26B  ·  24h volume: $30.37B

```
