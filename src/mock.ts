/**
 * MOCK DATA — DEMO ONLY. Used when no CMC_API_KEY is set (or CMC_MOCK=true).
 * Every mock response is stamped `data_source: "mock"` and the demo/CLI
 * print a "MOCK DATA" banner, so mock numbers can never be mistaken for
 * live market data. Values are fixed, plausible snapshots — not live prices.
 */
import type {
  FearGreed,
  GainersLosers,
  GlobalMetrics,
  Listing,
  OhlcvCandle,
  Quote,
  TrendingCoin,
} from "./cmc.js";

const NOW = new Date().toISOString();

function quote(
  id: number,
  name: string,
  symbol: string,
  rank: number,
  price: number,
  ch24h: number,
  ch7d: number,
  mcap: number,
  vol24h: number,
  convert = "USD",
): Quote {
  return {
    id,
    name,
    symbol,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    cmc_rank: rank,
    quote: {
      [convert]: {
        price,
        volume_24h: vol24h,
        percent_change_1h: +(ch24h / 24).toFixed(2),
        percent_change_24h: ch24h,
        percent_change_7d: ch7d,
        market_cap: mcap,
        last_updated: NOW,
      },
    },
  };
}

export const MOCK_QUOTES: Record<string, Quote> = {
  BTC: quote(1, "Bitcoin", "BTC", 1, 97432.1, 2.41, 5.83, 1_930_000_000_000, 42_300_000_000),
  ETH: quote(1027, "Ethereum", "ETH", 2, 3412.55, 1.18, 3.42, 410_000_000_000, 21_800_000_000),
  XRP: quote(52, "XRP", "XRP", 3, 2.31, -1.92, -3.05, 139_000_000_000, 3_400_000_000),
  BNB: quote(1839, "BNB", "BNB", 4, 892.15, 0.64, 2.27, 128_000_000_000, 2_100_000_000),
  SOL: quote(5426, "Solana", "SOL", 5, 187.42, -0.86, 4.1, 101_000_000_000, 4_900_000_000),
  DOGE: quote(74, "Dogecoin", "DOGE", 6, 0.1987, 3.75, 8.9, 29_000_000_000, 2_600_000_000),
  TRX: quote(1958, "TRON", "TRX", 7, 0.2871, 0.92, 1.88, 24_000_000_000, 1_100_000_000),
  ADA: quote(2010, "Cardano", "ADA", 8, 0.6124, -0.45, 1.2, 21_000_000_000, 890_000_000),
  LINK: quote(1975, "Chainlink", "LINK", 9, 18.42, 5.21, 9.4, 12_000_000_000, 980_000_000),
  AVAX: quote(5805, "Avalanche", "AVAX", 10, 24.86, -2.31, -1.4, 10_000_000_000, 620_000_000),
};

export const MOCK_LISTINGS: Listing[] = Object.values(MOCK_QUOTES).map((q) => ({
  ...q,
  circulating_supply: Math.round(q.quote.USD.market_cap / q.quote.USD.price),
  total_supply: Math.round(q.quote.USD.market_cap / q.quote.USD.price),
  max_supply: q.symbol === "BTC" ? 21_000_000 : null,
}));

const trending = (q: Quote): TrendingCoin => ({
  id: q.id,
  name: q.name,
  symbol: q.symbol,
  slug: q.slug,
  cmc_rank: q.cmc_rank,
  quote: {
    USD: {
      price: q.quote.USD.price,
      percent_change_24h: q.quote.USD.percent_change_24h,
      market_cap: q.quote.USD.market_cap,
    },
  },
});

export const MOCK_TRENDING: TrendingCoin[] = [
  "LINK", "DOGE", "BTC", "SOL", "ETH",
].map((s) => trending(MOCK_QUOTES[s]));

export const MOCK_GAINERS_LOSERS: GainersLosers = {
  gainers: ["LINK", "DOGE", "BTC"].map((s) => trending(MOCK_QUOTES[s])),
  losers: ["AVAX", "XRP", "SOL"].map((s) => trending(MOCK_QUOTES[s])),
};

export const MOCK_GLOBAL: GlobalMetrics = {
  total_market_cap: { USD: 3_410_000_000_000 },
  total_volume_24h: { USD: 118_000_000_000 },
  btc_dominance: 56.6,
  eth_dominance: 12.0,
  active_cryptocurrencies: 10_482,
  active_exchanges: 812,
  last_updated: NOW,
};

export const MOCK_FEAR_GREED: FearGreed[] = [
  { value: 68, value_classification: "Greed", timestamp: NOW },
];

export function mockOhlcv(symbol: string, days: number): OhlcvCandle[] {
  const base = MOCK_QUOTES[symbol.toUpperCase()];
  const price = base ? base.quote.USD.price : 100;
  const candles: OhlcvCandle[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000);
    const drift = 1 + 0.012 * Math.sin(i * 1.7) - 0.004 * i;
    const close = +(price * drift).toFixed(2);
    const open = +(close * 0.998).toFixed(2);
    candles.push({
      time_open: new Date(d.setUTCHours(0, 0, 0, 0)).toISOString(),
      time_close: new Date(d.setUTCHours(23, 59, 59, 999)).toISOString(),
      open,
      high: +(close * 1.012).toFixed(2),
      low: +(close * 0.991).toFixed(2),
      close,
      volume: 1_000_000_000 + i * 10_000_000,
      market_cap: Math.round(close * 19_800_000),
    });
  }
  return candles;
}
