#!/usr/bin/env node
/**
 * CMC Market Agent — standalone CLI agent (no LLM key needed).
 *
 * Two modes:
 *   npm run brief              → one-page market brief (top coins, movers,
 *                                Fear & Greed, total market cap)
 *   npm run ask -- "<question>" → keyword intent router: picks the right
 *                                CMC tool(s) for a plain-English question
 *                                and renders a formatted answer.
 *
 * The same tool layer also powers the MCP server (server.ts), so any
 * MCP client can drive the agent with a real LLM instead of this router.
 */
import { loadConfig } from "./config.js";
import { PlanGatedError } from "./cmc.js";
import { CmcTools } from "./tools.js";

const cfg = loadConfig();
const tools = new CmcTools(cfg);

const fmtUsd = (n: number): string =>
  "$" +
  n.toLocaleString("en-US", { maximumFractionDigits: n < 1 ? 4 : 2 });
const fmtPct = (n: number): string => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;
const fmtBig = (n: number): string =>
  n >= 1e12 ? `$${(n / 1e12).toFixed(2)}T`
  : n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B`
  : `$${(n / 1e6).toFixed(1)}M`;

function banner(): void {
  if (tools.dataSource === "mock") {
    console.log("⚠️  MOCK DATA — demo only. Fixed snapshot values, not live prices.");
    console.log("    Set CMC_API_KEY for live CoinMarketCap data.\n");
  } else {
    console.log(`● LIVE data via CoinMarketCap API (${tools.dataSource}).\n`);
  }
}

async function brief(): Promise<void> {
  banner();
  const r = await tools.getMarketBrief(5);
  const d = r.data;
  console.log("═══ CMC MARKET BRIEF ═══");
  console.log(`Generated: ${d.generated_at}`);
  console.log(`Total market cap: ${fmtBig(d.total_market_cap_usd)}  ·  BTC dominance: ${d.btc_dominance_pct.toFixed(1)}%`);
  if (d.fear_greed) {
    console.log(`Fear & Greed: ${d.fear_greed.value} (${d.fear_greed.value_classification})`);
  }
  console.log("\nTop coins:");
  for (const c of d.top_coins) {
    console.log(`  ${c.symbol.padEnd(6)} ${fmtUsd(c.price).padStart(14)}  ${fmtPct(c.change_24h).padStart(8)}  mcap ${fmtBig(c.market_cap)}`);
  }
  if (d.top_gainer) console.log(`\nTop gainer (24h): ${d.top_gainer.symbol} ${fmtPct(d.top_gainer.change_24h)}`);
  if (d.top_loser) console.log(`Top loser  (24h): ${d.top_loser.symbol} ${fmtPct(d.top_loser.change_24h)}`);
}

/** Minimal intent router — keyword matching, no LLM needed for the demo. */
type Intent =
  | { kind: "quote"; symbols: string[] }
  | { kind: "listings"; limit: number }
  | { kind: "trending" }
  | { kind: "movers"; period: "1h" | "24h" | "7d" | "30d" }
  | { kind: "fear_greed" }
  | { kind: "global" }
  | { kind: "ohlcv"; symbol: string; days: number }
  | { kind: "brief" }
  | { kind: "unknown" };

const KNOWN = ["BTC", "ETH", "SOL", "BNB", "XRP", "DOGE", "ADA", "TRX", "LINK", "AVAX"];

function route(question: string): Intent {
  const q = question.toLowerCase();
  const symbols = KNOWN.filter((s) => new RegExp(`\\b${s.toLowerCase()}\\b`).test(q));
  const num = (re: RegExp, def: number): number => {
    const m = q.match(re);
    return m ? Math.min(parseInt(m[1], 10), 100) : def;
  };
  if (/fear|greed|sentiment/.test(q)) return { kind: "fear_greed" };
  if (/trending/.test(q)) return { kind: "trending" };
  if (/gainer|loser|mover|biggest/.test(q)) {
    const period = /7d|7 day|week/.test(q) ? "7d" : /30d|month/.test(q) ? "30d" : /1h|hour/.test(q) ? "1h" : "24h";
    return { kind: "movers", period };
  }
  if (/total market|market cap of (the )?market|dominance|global|whole market/.test(q)) return { kind: "global" };
  if (/brief|summary|overview|morning/.test(q)) return { kind: "brief" };
  if (/top|list|biggest coins|rank/.test(q)) return { kind: "listings", limit: num(/top\s+(\d+)/, 10) };
  if (/chart|candle|ohlcv|history|last (\d+) days|past (\d+) days/.test(q)) {
    const days = num(/(\d+)\s+days?/, 7);
    return { kind: "ohlcv", symbol: symbols[0] ?? "BTC", days };
  }
  if (symbols.length > 0 || /price|quote|how much|worth/.test(q)) {
    return { kind: "quote", symbols: symbols.length > 0 ? symbols : ["BTC"] };
  }
  return { kind: "unknown" };
}

async function ask(question: string): Promise<void> {
  banner();
  console.log(`Q: ${question}\n`);
  const intent = route(question);
  switch (intent.kind) {
    case "brief":
      await brief();
      return;
    case "quote": {
      const r = await tools.getQuote(intent.symbols);
      for (const s of intent.symbols) {
        const c = r.data[s];
        if (!c) { console.log(`${s}: not found.`); continue; }
        const q = c.quote.USD;
        console.log(`${c.name} (${c.symbol}) — rank #${c.cmc_rank}`);
        console.log(`  Price: ${fmtUsd(q.price)}  ·  24h: ${fmtPct(q.percent_change_24h)}  ·  7d: ${fmtPct(q.percent_change_7d)}`);
        console.log(`  Market cap: ${fmtBig(q.market_cap)}  ·  24h volume: ${fmtBig(q.volume_24h)}`);
      }
      return;
    }
    case "listings": {
      const r = await tools.getListings(intent.limit);
      console.log(`Top ${intent.limit} coins by market cap:`);
      r.data.forEach((c, i) => {
        const q = c.quote.USD;
        console.log(`  ${String(i + 1).padStart(2)}. ${c.symbol.padEnd(6)} ${fmtUsd(q.price).padStart(14)}  ${fmtPct(q.percent_change_24h).padStart(8)}  mcap ${fmtBig(q.market_cap)}`);
      });
      return;
    }
    case "trending": {
      try {
        const r = await tools.getTrending();
        console.log("Trending on CoinMarketCap:");
        r.data.forEach((c, i) => {
          console.log(`  ${i + 1}. ${c.name} (${c.symbol}) — ${fmtUsd(c.quote.USD.price)} (${fmtPct(c.quote.USD.percent_change_24h)} 24h)`);
        });
      } catch (err) {
        if (err instanceof PlanGatedError) {
          console.log(`⚠️  ${err.message}`);
          console.log("   Ask for top gainers/losers instead — those are derived live from listings on any plan.");
          return;
        }
        throw err;
      }
      return;
    }
    case "movers": {
      const r = await tools.getGainersLosers(5, intent.period);
      console.log(`Top gainers (${intent.period}):`);
      r.data.gainers.forEach((c) => console.log(`  ▲ ${c.symbol.padEnd(6)} ${fmtPct(c.quote.USD.percent_change_24h)}`));
      console.log(`Top losers (${intent.period}):`);
      r.data.losers.forEach((c) => console.log(`  ▼ ${c.symbol.padEnd(6)} ${fmtPct(c.quote.USD.percent_change_24h)}`));
      return;
    }
    case "fear_greed": {
      const r = await tools.getFearGreed(1);
      const f = r.data[0];
      console.log(f ? `Fear & Greed index: ${f.value}/100 — ${f.value_classification}` : "No reading available.");
      return;
    }
    case "global": {
      const r = await tools.getGlobalMetrics();
      const g = r.data;
      console.log(`Total market cap: ${fmtBig(g.total_market_cap.USD)}`);
      console.log(`24h volume: ${fmtBig(g.total_volume_24h.USD)}`);
      console.log(`BTC dominance: ${g.btc_dominance.toFixed(1)}%  ·  ETH dominance: ${g.eth_dominance.toFixed(1)}%`);
      console.log(`Active cryptocurrencies: ${g.active_cryptocurrencies.toLocaleString()}  ·  exchanges: ${g.active_exchanges}`);
      return;
    }
    case "ohlcv": {
      try {
        const r = await tools.getOhlcv(intent.symbol, intent.days);
        console.log(`${intent.symbol} — daily candles, last ${intent.days} days:`);
        for (const c of r.data.candles) {
          console.log(`  ${c.time_open.slice(0, 10)}  O ${fmtUsd(c.open)}  H ${fmtUsd(c.high)}  L ${fmtUsd(c.low)}  C ${fmtUsd(c.close)}`);
        }
        const first = r.data.candles[0]?.close;
        const last = r.data.candles[r.data.candles.length - 1]?.close;
        if (first && last) console.log(`  Period change: ${fmtPct(((last - first) / first) * 100)}`);
      } catch (err) {
        if (err instanceof PlanGatedError) {
          console.log(`⚠️  ${err.message}`);
          console.log("   Price history needs a higher plan; current price and 24h/7d change still work — ask \"price of BTC\".");
          return;
        }
        throw err;
      }
      return;
    }
    case "unknown":
      console.log("I can answer: coin prices (\"price of BTC\"), top coins, trending, gainers/losers, Fear & Greed, total market cap, price history (\"BTC chart last 7 days\"), or a market brief.");
      return;
  }
}

async function main(): Promise<void> {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === "brief") await brief();
  else if (cmd === "ask") {
    const question = rest.join(" ").trim();
    if (!question) {
      console.error('Usage: npm run ask -- "price of BTC"');
      process.exit(1);
    }
    await ask(question);
  } else {
    console.error("Usage: cmc-agent <brief|ask> [question]");
    console.error('  cmc-agent brief');
    console.error('  cmc-agent ask "price of BTC and ETH"');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
