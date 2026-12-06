/**
 * Tool layer — shared by the MCP server (server.ts) and the CLI agent
 * (agent.ts). Every tool returns a plain JSON object stamped with
 * `data_source: "live" | "sandbox" | "mock"` so a consumer always knows
 * whether the numbers are real.
 *
 * CMC endpoints used (named explicitly, as the hackathon requires):
 *   get_quote          → /v1/cryptocurrency/quotes/latest
 *   get_listings       → /v1/cryptocurrency/listings/latest
 *   get_trending       → /v1/cryptocurrency/trending/latest
 *   get_gainers_losers → /v1/cryptocurrency/trending/gainers-losers
 *   search_coin        → /v1/cryptocurrency/map
 *   get_ohlcv          → /v2/cryptocurrency/ohlcv/historical
 *   get_global_metrics → /v1/global-metrics/quotes/latest
 *   get_fear_greed     → /v3/fear-and-greed/latest
 *   get_market_brief   → composes the above into one digest (no extra call)
 */
import type { Config } from "./config.js";
import { dataSourceLabel } from "./config.js";
import {
  CmcClient,
  PlanGatedError,
  type CmcError,
  type FearGreed,
  type GainersLosers,
  type GlobalMetrics,
  type Listing,
  type OhlcvCandle,
  type Quote,
  type TrendingCoin,
} from "./cmc.js";
import {
  MOCK_FEAR_GREED,
  MOCK_GAINERS_LOSERS,
  MOCK_GLOBAL,
  MOCK_LISTINGS,
  MOCK_QUOTES,
  MOCK_TRENDING,
  mockOhlcv,
} from "./mock.js";

export type DataSource = "live" | "sandbox" | "mock";

export interface ToolResult<T> {
  data_source: DataSource;
  /** Present only in mock mode — the numbers are fixed demo snapshots. */
  mock_notice?: string;
  /** Present when the data was derived (not from the tool's native endpoint). */
  note?: string;
  data: T;
  /** Raw CMC status block passthrough (live mode only). */
  credit_count?: number;
}

const MOCK_NOTICE =
  "MOCK DATA — demo only. Fixed snapshot values, not live market prices. " +
  "Set CMC_API_KEY to get live data from CoinMarketCap.";

function wrap<T>(cfg: Config, data: T): ToolResult<T> {
  const source = dataSourceLabel(cfg);
  return source === "mock"
    ? { data_source: source, mock_notice: MOCK_NOTICE, data }
    : { data_source: source, data };
}

export class CmcTools {
  private readonly client: CmcClient;
  private readonly source: DataSource;

  constructor(private readonly cfg: Config) {
    this.client = new CmcClient(cfg);
    this.source = dataSourceLabel(cfg);
  }

  get dataSource(): DataSource {
    return this.source;
  }

  private async liveOr<T>(mock: T, fn: () => Promise<T>): Promise<ToolResult<T>> {
    if (this.cfg.mock) return wrap(this.cfg, mock);
    try {
      return wrap(this.cfg, await fn());
    } catch (err) {
      // Plan-gating is a fact about the key, not a request failure:
      // let callers decide (fallback or honest note) instead of hiding it.
      if (err instanceof PlanGatedError) throw err;
      const e = err as CmcError;
      throw new Error(
        `CMC request failed (${e.message}). ` +
          `Check CMC_API_KEY and your plan's call credits.`,
      );
    }
  }

  /** /v1/cryptocurrency/quotes/latest */
  async getQuote(symbols: string[], convert = this.cfg.convert): Promise<ToolResult<Record<string, Quote>>> {
    const syms = symbols.map((s) => s.toUpperCase());
    const mock: Record<string, Quote> = {};
    for (const s of syms) if (MOCK_QUOTES[s]) mock[s] = MOCK_QUOTES[s];
    return this.liveOr(mock, async () => {
      const data = await this.client.get<Record<string, Quote>>(
        "/v1/cryptocurrency/quotes/latest",
        { symbol: syms.join(","), convert },
      );
      return data;
    });
  }

  /** /v1/cryptocurrency/listings/latest */
  async getListings(
    limit = 10,
    convert = this.cfg.convert,
    sort = "market_cap",
    sortDir: "asc" | "desc" = "desc",
  ): Promise<ToolResult<Listing[]>> {
    const n = Math.min(Math.max(limit, 1), 100);
    return this.liveOr(MOCK_LISTINGS.slice(0, n), () =>
      this.client.get<Listing[]>("/v1/cryptocurrency/listings/latest", {
        limit: n,
        convert,
        sort,
        sort_dir: sortDir,
      }),
    );
  }

  /** /v1/cryptocurrency/trending/latest */
  async getTrending(limit = 10): Promise<ToolResult<TrendingCoin[]>> {
    const n = Math.min(Math.max(limit, 1), 20);
    return this.liveOr(MOCK_TRENDING.slice(0, n), () =>
      this.client.get<TrendingCoin[]>("/v1/cryptocurrency/trending/latest", { limit: n }),
    );
  }

  /**
   * /v1/cryptocurrency/trending/gainers-losers — with a live fallback.
   * The native endpoint is plan-gated (CMC error 1006) on the free Basic
   * plan, so on 1006 the same ranking is derived from listings/latest
   * (an endpoint on every plan): the top-200 coins by market cap, sorted
   * by the requested period's percent change. The numbers are live CMC
   * data; only the ranking is computed here, and the result says so.
   */
  async getGainersLosers(
    limit = 10,
    timePeriod: "1h" | "24h" | "7d" | "30d" = "24h",
  ): Promise<ToolResult<GainersLosers>> {
    const n = Math.min(Math.max(limit, 1), 20);
    if (this.cfg.mock) return wrap(this.cfg, MOCK_GAINERS_LOSERS);
    try {
      const data = await this.client.get<GainersLosers>(
        "/v1/cryptocurrency/trending/gainers-losers",
        { limit: n, time_period: timePeriod },
      );
      return wrap(this.cfg, data);
    } catch (err) {
      if (!(err instanceof PlanGatedError)) {
        const e = err as CmcError;
        throw new Error(
          `CMC request failed (${e.message}). ` +
            `Check CMC_API_KEY and your plan's call credits.`,
        );
      }
      const sortField = {
        "1h": "percent_change_1h",
        "24h": "percent_change_24h",
        "7d": "percent_change_7d",
        "30d": "percent_change_30d",
      }[timePeriod];
      const [desc, asc] = await Promise.all([
        this.client.get<Listing[]>("/v1/cryptocurrency/listings/latest", {
          limit: 200,
          convert: this.cfg.convert,
          sort: sortField,
          sort_dir: "desc",
        }),
        this.client.get<Listing[]>("/v1/cryptocurrency/listings/latest", {
          limit: 200,
          convert: this.cfg.convert,
          sort: sortField,
          sort_dir: "asc",
        }),
      ]);
      const result = wrap(this.cfg, {
        gainers: desc.slice(0, n) as unknown as TrendingCoin[],
        losers: asc.slice(0, n) as unknown as TrendingCoin[],
      });
      result.note =
        `Derived from listings/latest (top-200 by market cap, sorted by ${timePeriod} change): ` +
        `the native trending/gainers-losers endpoint is plan-gated (CMC error 1006) on this key's plan.`;
      return result;
    }
  }

  /** /v1/cryptocurrency/map — resolve a symbol/name to CMC id(s). */
  async searchCoin(query: string): Promise<ToolResult<{ id: number; name: string; symbol: string; slug: string; rank: number }[]>> {
    const q = query.trim().toLowerCase();
    const mock = Object.values(MOCK_QUOTES)
      .filter(
        (c) =>
          c.symbol.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q),
      )
      .map((c) => ({ id: c.id, name: c.name, symbol: c.symbol, slug: c.slug, rank: c.cmc_rank }));
    return this.liveOr(mock, async () => {
      const data = await this.client.get<
        { id: number; name: string; symbol: string; slug: string; rank: number; is_active: number }[]
      >("/v1/cryptocurrency/map", { symbol: query.trim().toUpperCase() });
      return data.map((c) => ({
        id: c.id,
        name: c.name,
        symbol: c.symbol,
        slug: c.slug,
        rank: c.rank,
      }));
    });
  }

  /** /v2/cryptocurrency/ohlcv/historical — daily candles for one coin. */
  async getOhlcv(symbol: string, days = 7): Promise<ToolResult<{ symbol: string; id: number; candles: OhlcvCandle[] }>> {
    const sym = symbol.toUpperCase();
    const n = Math.min(Math.max(days, 1), 30);
    const mock = {
      symbol: sym,
      id: MOCK_QUOTES[sym]?.id ?? 0,
      candles: mockOhlcv(sym, n),
    };
    return this.liveOr(mock, async () => {
      const found = await this.searchCoin(sym);
      const id = found.data[0]?.id;
      if (!id) throw new Error(`Unknown symbol: ${sym}`);
      const data = await this.client.get<{
        quotes: { quote: { USD: OhlcvCandle } ; time_open: string; time_close: string }[];
      }>("/v2/cryptocurrency/ohlcv/historical", {
        id,
        time_period: "daily",
        count: n,
        interval: "daily",
        convert: this.cfg.convert,
      });
      const candles: OhlcvCandle[] = (data.quotes ?? []).map((q) => ({
        time_open: q.time_open,
        time_close: q.time_close,
        open: q.quote.USD.open,
        high: q.quote.USD.high,
        low: q.quote.USD.low,
        close: q.quote.USD.close,
        volume: q.quote.USD.volume,
        market_cap: q.quote.USD.market_cap,
      }));
      return { symbol: sym, id, candles };
    });
  }

  /**
   * /v1/global-metrics/quotes/latest — the live shape is nested:
   * totals live under `data.quote.<convert>` as plain numbers, while
   * dominance/counts sit at the top of `data`. The flat GlobalMetrics
   * shape the callers use is built from both halves here.
   */
  async getGlobalMetrics(convert = this.cfg.convert): Promise<ToolResult<GlobalMetrics>> {
    return this.liveOr(MOCK_GLOBAL, async () => {
      const raw = await this.client.get<{
        quote: Record<string, { total_market_cap: number; total_volume_24h: number; last_updated: string }>;
        btc_dominance: number;
        eth_dominance: number;
        active_cryptocurrencies: number;
        active_exchanges: number;
        last_updated: string;
      }>("/v1/global-metrics/quotes/latest", { convert });
      const q = raw.quote[convert] ?? raw.quote.USD;
      return {
        total_market_cap: { [convert]: q.total_market_cap },
        total_volume_24h: { [convert]: q.total_volume_24h },
        btc_dominance: raw.btc_dominance,
        eth_dominance: raw.eth_dominance,
        active_cryptocurrencies: raw.active_cryptocurrencies,
        active_exchanges: raw.active_exchanges,
        last_updated: raw.last_updated ?? q.last_updated,
      };
    });
  }

  /**
   * /v3/fear-and-greed/latest — the v1 path
   * (/v1/global-metrics/quotes/fear-greed/latest) 404s; v3 returns a single
   * object (not an array) with `update_time` instead of `timestamp`, so it
   * is normalised to the one-element FearGreed[] every caller expects.
   */
  async getFearGreed(limit = 1): Promise<ToolResult<FearGreed[]>> {
    return this.liveOr(MOCK_FEAR_GREED, async () => {
      const d = await this.client.get<{
        value: number;
        value_classification: string;
        update_time: string;
      }>("/v3/fear-and-greed/latest", { limit });
      return [
        {
          value: d.value,
          value_classification: d.value_classification,
          timestamp: d.update_time,
        },
      ];
    });
  }

  /**
   * Composed digest: top coins + biggest movers + fear & greed + global
   * totals, in one call. This is what the CLI `brief` command renders.
   */
  async getMarketBrief(topN = 5): Promise<
    ToolResult<{
      generated_at: string;
      top_coins: { symbol: string; price: number; change_24h: number; market_cap: number }[];
      top_gainer: { symbol: string; change_24h: number } | null;
      top_loser: { symbol: string; change_24h: number } | null;
      fear_greed: FearGreed | null;
      total_market_cap_usd: number;
      btc_dominance_pct: number;
    }>
  > {
    const [listings, movers, fg, global] = await Promise.all([
      this.getListings(topN),
      this.getGainersLosers(topN),
      this.getFearGreed(1),
      this.getGlobalMetrics(),
    ]);
    const top = listings.data.map((c) => ({
      symbol: c.symbol,
      price: c.quote[this.cfg.convert]?.price ?? c.quote.USD.price,
      change_24h: c.quote[this.cfg.convert]?.percent_change_24h ?? c.quote.USD.percent_change_24h,
      market_cap: c.quote[this.cfg.convert]?.market_cap ?? c.quote.USD.market_cap,
    }));
    const gainer = movers.data.gainers[0];
    const loser = movers.data.losers[0];
    return wrap(this.cfg, {
      generated_at: new Date().toISOString(),
      top_coins: top,
      top_gainer: gainer
        ? { symbol: gainer.symbol, change_24h: gainer.quote.USD.percent_change_24h }
        : null,
      top_loser: loser
        ? { symbol: loser.symbol, change_24h: loser.quote.USD.percent_change_24h }
        : null,
      fear_greed: fg.data[0] ?? null,
      total_market_cap_usd: global.data.total_market_cap.USD,
      btc_dominance_pct: global.data.btc_dominance,
    });
  }
}
