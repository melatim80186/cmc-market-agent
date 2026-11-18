/**
 * Configuration. The API key comes ONLY from the environment — never from a
 * file, never committed. Without a key the server runs in clearly-labelled
 * MOCK mode so the demo always works; set CMC_API_KEY for live data.
 */
export interface Config {
  apiKey: string | undefined;
  useSandbox: boolean;
  mock: boolean;
  convert: string;
  baseUrl: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const apiKey = env.CMC_API_KEY?.trim() || undefined;
  const useSandbox = env.CMC_USE_SANDBOX === "true";
  // Mock is explicit, or implicit when there is no key at all.
  const mock = env.CMC_MOCK === "true" || !apiKey;
  const convert = (env.CMC_CONVERT || "USD").toUpperCase();
  const baseUrl = useSandbox
    ? "https://sandbox-api.coinmarketcap.com"
    : "https://pro-api.coinmarketcap.com";
  return { apiKey, useSandbox, mock, convert, baseUrl };
}

/** Short banner every response carries so mock data can never pass as live. */
export function dataSourceLabel(cfg: Config): "live" | "sandbox" | "mock" {
  if (cfg.mock) return "mock";
  return cfg.useSandbox ? "sandbox" : "live";
}
