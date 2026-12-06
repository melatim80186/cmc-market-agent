#!/usr/bin/env node
/**
 * End-to-end demo: exercises every MCP tool once through the same tool
 * layer the server exposes, then prints the market brief. Run with
 * `npm run demo`. In mock mode (no CMC_API_KEY) every block is labelled
 * MOCK DATA; with a key it hits the live CMC API.
 */
import { loadConfig } from "./config.js";
import { PlanGatedError } from "./cmc.js";
import { CmcTools } from "./tools.js";

const cfg = loadConfig();
const tools = new CmcTools(cfg);

const section = (title: string) => console.log(`\n── ${title} ──`);
const gated: string[] = [];

/** A section whose endpoint the key's plan does not include: note it and move on. */
async function gatedSection(title: string, run: () => Promise<void>): Promise<void> {
  section(title);
  try {
    await run();
  } catch (err) {
    if (err instanceof PlanGatedError) {
      gated.push(title.split(" ")[1]);
      console.log(`  ⚠️  plan-gated on this key (CMC error 1006) — skipped, see notes below.`);
      return;
    }
    throw err;
  }
}

async function main(): Promise<void> {
  console.log("CMC Market Agent — end-to-end demo");
  console.log(`data_source: ${tools.dataSource}`);
  if (tools.dataSource === "mock") {
    console.log("⚠️  MOCK DATA — demo only. Set CMC_API_KEY for live data.\n");
  }

  section("1. get_quote — /v1/cryptocurrency/quotes/latest (BTC, ETH, SOL)");
  const quotes = await tools.getQuote(["BTC", "ETH", "SOL"]);
  for (const s of ["BTC", "ETH", "SOL"]) {
    const q = quotes.data[s];
    if (q) console.log(`  #${q.cmc_rank} ${q.symbol} $${q.quote.USD.price} (${q.quote.USD.percent_change_24h}% 24h)`);
  }

  section("2. get_listings — /v1/cryptocurrency/listings/latest (top 5)");
  const listings = await tools.getListings(5);
  for (const c of listings.data) {
    console.log(`  #${c.cmc_rank} ${c.symbol} $${c.quote.USD.price} (${c.quote.USD.percent_change_24h}% 24h)`);
  }

  await gatedSection("3. get_trending — /v1/cryptocurrency/trending/latest", async () => {
    const trending = await tools.getTrending(5);
    console.log("  " + trending.data.map((c) => c.symbol).join(", "));
  });

  section("4. get_gainers_losers — /v1/cryptocurrency/trending/gainers-losers");
  const movers = await tools.getGainersLosers(3);
  if (movers.note) console.log(`  note: ${movers.note}`);
  console.log("  gainers: " + movers.data.gainers.map((c) => `${c.symbol} ${c.quote.USD.percent_change_24h}%`).join(", "));
  console.log("  losers:  " + movers.data.losers.map((c) => `${c.symbol} ${c.quote.USD.percent_change_24h}%`).join(", "));

  section("5. search_coin — /v1/cryptocurrency/map (\"BTC\")");
  const found = await tools.searchCoin("BTC");
  const ranked = [...found.data].sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
  console.log(`  ${found.data.length} matches for "BTC", top 3 by rank:`);
  for (const c of ranked.slice(0, 3)) {
    console.log(`  #${c.rank ?? "unranked"} ${c.name} (${c.symbol}) — id ${c.id}`);
  }

  await gatedSection("6. get_ohlcv — /v2/cryptocurrency/ohlcv/historical (BTC, 7d)", async () => {
    const ohlcv = await tools.getOhlcv("BTC", 7);
    console.log(`  ${ohlcv.data.candles.length} daily candles, latest close $${ohlcv.data.candles.at(-1)?.close}`);
  });

  section("7. get_global_metrics — /v1/global-metrics/quotes/latest");
  const g = await tools.getGlobalMetrics();
  console.log(`  total mcap $${(g.data.total_market_cap.USD / 1e12).toFixed(2)}T, BTC dominance ${g.data.btc_dominance}%`);

  section("8. get_fear_greed — /v3/fear-and-greed/latest");
  const fg = await tools.getFearGreed(1);
  console.log(`  ${fg.data[0]?.value} — ${fg.data[0]?.value_classification}`);

  section("9. get_market_brief — composed digest");
  const brief = await tools.getMarketBrief(5);
  console.log(`  top gainer: ${brief.data.top_gainer?.symbol} ${brief.data.top_gainer?.change_24h}%`);
  console.log(`  top loser:  ${brief.data.top_loser?.symbol} ${brief.data.top_loser?.change_24h}%`);
  console.log(`  fear & greed: ${brief.data.fear_greed?.value} (${brief.data.fear_greed?.value_classification})`);

  if (gated.length > 0) {
    console.log(`\n✅ Demo complete — ${9 - gated.length} tools live, ${gated.length} plan-gated on this key: ${gated.join(", ")}.`);
    console.log("   Plan-gated endpoints (CMC error 1006) need a higher CMC plan; the Startup tier from the hackathon unlocks them.");
  } else {
    console.log("\n✅ Demo complete — all 9 tools ran successfully.");
  }
}

main().catch((err) => {
  console.error("Demo failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
