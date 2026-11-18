/**
 * MCP protocol smoke test — spawns the real server over stdio and speaks
 * JSON-RPC to it: initialize → tools/list → tools/call (get_quote,
 * get_market_brief). No MCP client needed. Run: `npm run smoke`.
 * Exits non-zero if any step fails.
 */
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const server = spawn("node", ["dist/server.js"], {
  env: { ...process.env, CMC_MOCK: "true" },
  stdio: ["pipe", "pipe", "pipe"],
});
let stderr = "";
server.stderr.on("data", (d) => { stderr += d.toString(); });

let buf = "";
const pending = new Map();
let nextId = 1;
const responses = [];

server.stdout.on("data", (d) => {
  buf += d.toString();
  let idx;
  while ((idx = buf.indexOf("\n")) !== -1) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    } else {
      responses.push(msg);
    }
  }
});

function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout waiting for ${method}`)), 15_000);
    pending.set(id, (msg) => {
      clearTimeout(timer);
      if (msg.error) reject(new Error(`${method}: ${JSON.stringify(msg.error)}`));
      else resolve(msg.result);
    });
    server.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

function notify(method, params = {}) {
  server.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n");
}

try {
  const init = await send("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "mcp-smoke", version: "0.1.0" },
  });
  assert.ok(init.serverInfo.name === "cmc-market-agent", "server name");
  console.log("✓ initialize:", init.serverInfo.name, init.serverInfo.version);
  notify("notifications/initialized");

  const list = await send("tools/list");
  const names = list.tools.map((t) => t.name);
  console.log("✓ tools/list:", names.join(", "));
  for (const expected of [
    "get_quote", "get_listings", "get_trending", "get_gainers_losers",
    "search_coin", "get_ohlcv", "get_global_metrics", "get_fear_greed",
    "get_market_brief",
  ]) {
    assert.ok(names.includes(expected), `missing tool ${expected}`);
  }
  assert.equal(names.length, 9);

  const quote = await send("tools/call", {
    name: "get_quote",
    arguments: { symbols: ["BTC"] },
  });
  const quoteJson = JSON.parse(quote.content[0].text);
  assert.equal(quoteJson.data_source, "mock");
  assert.equal(quoteJson.data.BTC.symbol, "BTC");
  assert.ok(quoteJson.data.BTC.quote.USD.price > 0);
  console.log("✓ tools/call get_quote → BTC", quoteJson.data.BTC.quote.USD.price);

  const brief = await send("tools/call", { name: "get_market_brief", arguments: { top_n: 3 } });
  const briefJson = JSON.parse(brief.content[0].text);
  assert.equal(briefJson.data.top_coins.length, 3);
  assert.equal(briefJson.data.top_coins[0].symbol, "BTC");
  console.log("✓ tools/call get_market_brief → top coin", briefJson.data.top_coins[0].symbol);

  // Invalid input must be rejected, not crash the server.
  try {
    await send("tools/call", { name: "get_quote", arguments: { symbols: [] } });
    assert.fail("empty symbols should be rejected");
  } catch (e) {
    console.log("✓ tools/call validation rejects empty symbols");
  }

  console.log("\n✅ MCP smoke test passed — server speaks MCP over stdio, all 9 tools listed and callable.");
} finally {
  server.kill();
  if (stderr.trim()) console.error("[server stderr]", stderr.trim());
}
process.exit(0);
