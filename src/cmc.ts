/**
 * Thin CoinMarketCap Pro API client.
 * Endpoints used (all documented at https://coinmarketcap.com/api/documentation/v1/):
 *   GET /v1/cryptocurrency/quotes/latest
 *   GET /v1/cryptocurrency/listings/latest
 *   GET /v1/cryptocurrency/trending/latest
 *   GET /v1/cryptocurrency/trending/gainers-losers
 *   GET /v1/cryptocurrency/map
 *   GET /v2/cryptocurrency/ohlcv/historical
 *   GET /v1/global-metrics/quotes/latest
 *   GET /v1/global-metrics/quotes/fear-greed/latest
 */
import type { Config } from "./config.js";

export class CmcError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly cmcCode?: number,
  ) {
    super(message);
    this.name = "CmcError";
  }
}

export class CmcClient {
  constructor(private readonly cfg: Config) {}

  async get<T>(path: string, params: Record<string, string | number>): Promise<T> {
    const url = new URL(this.cfg.baseUrl + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const res = await fetch(url, {
      headers: {
        "X-CMC_PRO_API_KEY": this.cfg.apiKey ?? "",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await res.json().catch(() => null)) as {
      status?: { error_code?: number; error_message?: string };
      data?: unknown;
    } | null;
    if (!res.ok || !body || typeof body.status?.error_code !== "number") {
      throw new CmcError(`HTTP ${res.status}`, res.status);
    }
    if (body.status.error_code !== 0) {
      throw new CmcError(
        `CMC API error ${body.status.error_code}: ${body.status.error_message ?? "unknown"}`,
        res.status,
        body.status.error_code,
      );
    }
    return body.data as T;
  }
}

/* ---------- Response shapes (subset of fields we actually use) ---------- */

export interface Quote {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  cmc_rank: number;
  quote: Record<string, {
    price: number;
    volume_24h: number;
    percent_change_1h: number;
    percent_change_24h: number;
    percent_change_7d: number;
    market_cap: number;
    last_updated: string;
  }>;
}

export interface Listing extends Quote {
  circulating_supply: number;
  total_supply: number;
  max_supply: number | null;
}

export interface TrendingCoin {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  cmc_rank: number;
  quote: Record<string, { price: number; percent_change_24h: number; market_cap: number }>;
}

export interface GainersLosers {
  gainers: TrendingCoin[];
  losers: TrendingCoin[];
}

export interface GlobalMetrics {
  total_market_cap: Record<string, number>;
  total_volume_24h: Record<string, number>;
  btc_dominance: number;
  eth_dominance: number;
  active_cryptocurrencies: number;
  active_exchanges: number;
  last_updated: string;
}

export interface FearGreed {
  value: number;
  value_classification: string;
  timestamp: string;
}

export interface CoinMapEntry {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  rank: number;
  is_active: number;
}

export interface OhlcvCandle {
  time_open: string;
  time_close: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  market_cap: number;
}
