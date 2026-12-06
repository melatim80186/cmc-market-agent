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
 *   GET /v3/fear-and-greed/latest
 *     (the v1 path /v1/global-metrics/quotes/fear-greed/latest 404s;
 *      v3 returns one object, not an array, and error_code as "0")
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

/** CMC error 1006 — the endpoint is not on this API key's plan. */
export class PlanGatedError extends Error {
  constructor(public readonly endpoint: string) {
    super(
      `CMC plan-gated endpoint (error 1006): ${endpoint} is not included in this API key's plan. ` +
        `Upgrade the plan on coinmarketcap.com/api to unlock it.`,
    );
    this.name = "PlanGatedError";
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
      // v3 endpoints (e.g. /v3/fear-and-greed/latest) return error_code as
      // the string "0"; v1/v2 return the number 0. Coerce both.
      status?: { error_code?: number | string; error_message?: string };
      data?: unknown;
    } | null;
    const code = Number(body?.status?.error_code);
    // Plan-gating (1006) arrives as HTTP 403, so it must be checked before
    // the generic not-ok guard, or the plan fact is lost behind "HTTP 403".
    if (code === 1006) throw new PlanGatedError(path);
    if (!res.ok || !body || Number.isNaN(code)) {
      throw new CmcError(`HTTP ${res.status}`, res.status);
    }
    if (code !== 0) {
      throw new CmcError(
        `CMC API error ${code}: ${body.status?.error_message ?? "unknown"}`,
        res.status,
        code,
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
