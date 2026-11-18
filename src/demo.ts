#!/usr/bin/env node
/**
 * End-to-end demo: exercises every MCP tool once through the same tool
 * layer the server exposes, then prints the market brief. Run with
 * `npm run demo`. In mock mode (no CMC_API_KEY) every block is labelled
 * MOCK DATA; with a key it hits the live CMC API.
 */
import { loadConfig } from "./config.js";
import { CmcTools } from "./tools.js";

const cfg = loadConfig();
const tools = new CmcTools(cfg);

const section = (title: string) => console.log(`\n── ${title} ──`);

async function main(): Promise<void> {
  console.log("CMC Market Agent — end-to-end demo");
  console.log(`data_source: ${tools.dataSource}`);
  if (tools.dataSource === "mock") {
    console.log("⚠️  MOCK DATA — demo only. Set CMC_API_KEY for live data.\n");
  }

  section("1. get_quote — /v1/cryptocurrency/quotes/latest (BTC, ETH, SOL)");
  console.log(JSON.stringify(await tools.getQuote(["BTC", "ETH", "SOL"]), null, 2).slice(0, 1200));

  section("2. get_listings — /v1/cryptocurrency/listings/latest (top 5)");
  const listings = await tools.getListings(5);
  for (const c of listings.data) {
    console.log(`  #${c.cmc_rank} ${c.symbol} $${c.quote.USD.price} (${c.quote.USD.percent_change_24h}% 24h)`);
  }

  section("3. get_trending — /v1/cryptocurrency/trending/latest");
  const trending = await tools.getTrending(5);
  console.log("  " + trending.data.map((c) => c.symbol).join(", "));

  section("4. get_gainers_losers — /v1/cryptocurrency/trending/gainers-losers");
  const movers = await tools.getGainersLosers(3);
  console.log("  gainers: " + movers.data.gainers.map((c) => `${c.symbol} ${c.quote.USD.percent_change_24h}%`).join(", "));
  console.log("  losers:  " + movers.data.losers.map((c) => `${c.symbol} ${c.quote.USD.percent_change_24h}%`).join(", "));

  section("5. search_coin — /v1/cryptocurrency/map (\"bitcoin\")");
  console.log(JSON.stringify(await tools.searchCoin("bitcoin"), null, 2));

  section("6. get_ohlcv — /v2/cryptocurrency/ohlcv/historical (BTC, 7d)");
  const ohlcv = await tools.getOhlcv("BTC", 7);
  console.log(`  ${ohlcv.data.candles.length} daily candles, latest close $${ohlcv.data.candles.at(-1)?.close}`);

  section("7. get_global_metrics — /v1/global-metrics/quotes/latest");
  const g = await tools.getGlobalMetrics();
  console.log(`  total mcap $${(g.data.total_market_cap.USD / 1e12).toFixed(2)}T, BTC dominance ${g.data.btc_dominance}%`);

  section("8. get_fear_greed — /v1/global-metrics/quotes/fear-greed/latest");
  const fg = await tools.getFearGreed(1);
  console.log(`  ${fg.data[0]?.value} — ${fg.data[0]?.value_classification}`);

  section("9. get_market_brief — composed digest");
  const brief = await tools.getMarketBrief(5);
  console.log(`  top gainer: ${brief.data.top_gainer?.symbol} ${brief.data.top_gainer?.change_24h}%`);
  console.log(`  top loser:  ${brief.data.top_loser?.symbol} ${brief.data.top_loser?.change_24h}%`);
  console.log(`  fear & greed: ${brief.data.fear_greed?.value} (${brief.data.fear_greed?.value_classification})`);

  console.log("\n✅ Demo complete — all 9 tools ran successfully.");
}

main().catch((err) => {
  console.error("Demo failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
