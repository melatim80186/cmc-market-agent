/**
 * Tool tests — run in MOCK mode (no CMC_API_KEY), so they need no network
 * and no key. `npm test` (node:test).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../dist/config.js";
import { CmcTools } from "../dist/tools.js";

const cfg = loadConfig({ CMC_MOCK: "true" });
const tools = new CmcTools(cfg);

test("config: no key implies mock mode", () => {
  assert.equal(cfg.mock, true);
  assert.equal(tools.dataSource, "mock");
});

test("get_quote returns requested symbols, stamped mock", async () => {
  const r = await tools.getQuote(["BTC", "ETH"]);
  assert.equal(r.data_source, "mock");
  assert.match(r.mock_notice ?? "", /MOCK DATA/);
  assert.equal(r.data.BTC.symbol, "BTC");
  assert.equal(r.data.BTC.id, 1);
  assert.ok(r.data.ETH.quote.USD.price > 0);
  assert.ok(typeof r.data.BTC.quote.USD.percent_change_24h === "number");
});

test("get_quote ignores unknown symbols in mock mode", async () => {
  const r = await tools.getQuote(["NOPECOIN"]);
  assert.deepEqual(Object.keys(r.data), []);
});

test("get_listings returns N coins ranked by market cap", async () => {
  const r = await tools.getListings(5);
  assert.equal(r.data.length, 5);
  assert.equal(r.data[0].symbol, "BTC");
  assert.equal(r.data[0].cmc_rank, 1);
  const caps = r.data.map((c) => c.quote.USD.market_cap);
  assert.deepEqual(caps, [...caps].sort((a, b) => b - a));
});

test("get_trending returns coins with prices", async () => {
  const r = await tools.getTrending(3);
  assert.equal(r.data.length, 3);
  for (const c of r.data) assert.ok(c.quote.USD.price > 0);
});

test("get_gainers_losers returns both sides", async () => {
  const r = await tools.getGainersLosers(3);
  assert.ok(r.data.gainers.length >= 1);
  assert.ok(r.data.losers.length >= 1);
  assert.ok(r.data.gainers[0].quote.USD.percent_change_24h > 0);
  assert.ok(r.data.losers[0].quote.USD.percent_change_24h < 0);
});

test("search_coin resolves symbol and name", async () => {
  const bySymbol = await tools.searchCoin("BTC");
  assert.equal(bySymbol.data[0].id, 1);
  const byName = await tools.searchCoin("ethereum");
  assert.equal(byName.data[0].symbol, "ETH");
  const none = await tools.searchCoin("zzzznotacoin");
  assert.equal(none.data.length, 0);
});

test("get_ohlcv returns N daily candles in order", async () => {
  const r = await tools.getOhlcv("BTC", 7);
  assert.equal(r.data.symbol, "BTC");
  assert.equal(r.data.candles.length, 7);
  for (const c of r.data.candles) {
    assert.ok(c.high >= c.low);
    assert.ok(c.high >= c.open && c.high >= c.close);
    assert.ok(c.low <= c.open && c.low <= c.close);
  }
  const times = r.data.candles.map((c) => c.time_open);
  assert.deepEqual(times, [...times].sort());
});

test("get_global_metrics has totals and dominance", async () => {
  const r = await tools.getGlobalMetrics();
  assert.ok(r.data.total_market_cap.USD > 1e12);
  assert.ok(r.data.btc_dominance > 0 && r.data.btc_dominance < 100);
  assert.ok(r.data.active_cryptocurrencies > 1000);
});

test("get_fear_greed returns a 0-100 reading with classification", async () => {
  const r = await tools.getFearGreed(1);
  assert.equal(r.data.length, 1);
  assert.ok(r.data[0].value >= 0 && r.data[0].value <= 100);
  assert.match(r.data[0].value_classification, /Greed|Fear|Neutral/);
});

test("get_market_brief composes all sources", async () => {
  const r = await tools.getMarketBrief(5);
  assert.equal(r.data.top_coins.length, 5);
  assert.equal(r.data.top_coins[0].symbol, "BTC");
  assert.ok(r.data.top_gainer);
  assert.ok(r.data.top_loser);
  assert.ok(r.data.fear_greed);
  assert.ok(r.data.total_market_cap_usd > 1e12);
  assert.ok(r.data.btc_dominance_pct > 0);
});
