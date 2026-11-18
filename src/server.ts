#!/usr/bin/env node
/**
 * CMC Market Agent — MCP server (stdio transport).
 *
 * Exposes CoinMarketCap market data as tools any MCP client (Claude
 * Desktop, VS Code, Claude Code, …) can call, so an LLM can answer
 * questions about live crypto prices instead of guessing from training data.
 *
 * Run:  CMC_API_KEY=... npm start        (live data)
 *       npm start                         (mock data, clearly labelled)
 *
 * Add to Claude Desktop (see examples/claude_desktop_config.json).
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadConfig } from "./config.js";
import { CmcTools } from "./tools.js";

const cfg = loadConfig();
const tools = new CmcTools(cfg);

const server = new McpServer({
  name: "cmc-market-agent",
  version: "0.1.0",
});

function text(result: unknown): { content: { type: "text"; text: string }[] } {
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
}

server.registerTool(
  "get_quote",
  {
    description:
      "Latest price, 24h/7d change, volume and market cap for one or more coins by symbol (e.g. BTC, ETH, SOL). Uses CMC endpoint /v1/cryptocurrency/quotes/latest.",
    inputSchema: {
      symbols: z.array(z.string()).min(1).describe("Coin symbols, e.g. [\"BTC\", \"ETH\"]"),
      convert: z.string().optional().describe("Fiat currency, default USD"),
    },
  },
  async ({ symbols, convert }) => text(await tools.getQuote(symbols, convert)),
);

server.registerTool(
  "get_listings",
  {
    description:
      "Top cryptocurrencies ranked by market cap. Uses CMC endpoint /v1/cryptocurrency/listings/latest.",
    inputSchema: {
      limit: z.number().int().min(1).max(100).optional().describe("How many coins, default 10"),
      convert: z.string().optional().describe("Fiat currency, default USD"),
    },
  },
  async ({ limit, convert }) => text(await tools.getListings(limit, convert)),
);

server.registerTool(
  "get_trending",
  {
    description:
      "Coins trending on CoinMarketCap right now. Uses CMC endpoint /v1/cryptocurrency/trending/latest.",
    inputSchema: {
      limit: z.number().int().min(1).max(20).optional().describe("How many coins, default 10"),
    },
  },
  async ({ limit }) => text(await tools.getTrending(limit)),
);

server.registerTool(
  "get_gainers_losers",
  {
    description:
      "Top gainers and top losers over a time period. Uses CMC endpoint /v1/cryptocurrency/trending/gainers-losers.",
    inputSchema: {
      limit: z.number().int().min(1).max(20).optional().describe("How many per side, default 10"),
      time_period: z.enum(["1h", "24h", "7d", "30d"]).optional().describe("Window, default 24h"),
    },
  },
  async ({ limit, time_period }) => text(await tools.getGainersLosers(limit, time_period)),
);

server.registerTool(
  "search_coin",
  {
    description:
      "Resolve a coin symbol or name to its CoinMarketCap id, slug and rank. Use before get_ohlcv when you only know a symbol. Uses CMC endpoint /v1/cryptocurrency/map.",
    inputSchema: {
      query: z.string().min(1).describe("Symbol or name, e.g. \"BTC\" or \"bitcoin\""),
    },
  },
  async ({ query }) => text(await tools.searchCoin(query)),
);

server.registerTool(
  "get_ohlcv",
  {
    description:
      "Daily OHLCV candles (open/high/low/close/volume/market cap) for one coin over the last N days. Uses CMC endpoint /v2/cryptocurrency/ohlcv/historical.",
    inputSchema: {
      symbol: z.string().min(1).describe("Coin symbol, e.g. \"BTC\""),
      days: z.number().int().min(1).max(30).optional().describe("Number of days, default 7"),
    },
  },
  async ({ symbol, days }) => text(await tools.getOhlcv(symbol, days)),
);

server.registerTool(
  "get_global_metrics",
  {
    description:
      "Whole-market totals: total market cap, 24h volume, BTC/ETH dominance, active coins and exchanges. Uses CMC endpoint /v1/global-metrics/quotes/latest.",
    inputSchema: {
      convert: z.string().optional().describe("Fiat currency, default USD"),
    },
  },
  async ({ convert }) => text(await tools.getGlobalMetrics(convert)),
);

server.registerTool(
  "get_fear_greed",
  {
    description:
      "Crypto Fear & Greed index (0–100 + classification like Greed/Fear). Uses CMC endpoint /v1/global-metrics/quotes/fear-greed/latest.",
    inputSchema: {
      limit: z.number().int().min(1).max(30).optional().describe("How many recent readings, default 1"),
    },
  },
  async ({ limit }) => text(await tools.getFearGreed(limit)),
);

server.registerTool(
  "get_market_brief",
  {
    description:
      "One-call morning brief: top coins by market cap, biggest gainer/loser, Fear & Greed index and total market cap. Composed from the listings, gainers-losers, fear-greed and global-metrics endpoints.",
    inputSchema: {
      top_n: z.number().int().min(1).max(20).optional().describe("How many top coins, default 5"),
    },
  },
  async ({ top_n }) => text(await tools.getMarketBrief(top_n)),
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // NOTE: stdio transport — never log to stdout; stderr only.
  console.error(
    `[cmc-market-agent] MCP server up (data_source=${tools.dataSource}). ` +
      (tools.dataSource === "mock"
        ? "MOCK DATA — set CMC_API_KEY for live CoinMarketCap data."
        : "Live CoinMarketCap data."),
  );
}

main().catch((err) => {
  console.error("[cmc-market-agent] fatal:", err);
  process.exit(1);
});
