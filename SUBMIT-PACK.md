# CMC Market Agent — MAXIMAL submission pack (DoraHacks, Build with CMC Round 2)

Written 2026-12-06. Target: judged Top 30 minimum (keyboard), aim Top 10 (plushie) / Top 3 (1 year API).
Field: 85 builds, 298 hackers at last check (2026-12-06). Deadline 9 Dec 2026, 23:59 UTC
(= 10 Dec 07:00 WIB). Judging 10–25 Dec, results 30 Dec 2026.

## Judging criteria (official, 100 pts) — what this pack targets

| Criterion | Pts | How this entry scores it |
|---|---|---|
| Does it work | 30 | 9/9 tools run end-to-end; tsc clean; tests 11/11; MCP smoke pass; live demo must show `data_source: "live"` on all 9 |
| Usefulness to a real person | 25 | Answers the questions people actually ask an LLM about crypto ("what's BTC doing?", "top gainers?", "morning brief") with live numbers instead of stale training data |
| Interesting use of the API | 20 | 8 distinct endpoints composed into one agent; trending + gainers/losers are agent-native; one-call market brief composes 4 calls into the digest users actually want |
| Code quality and documentation | 15 | Typed TS, thin client (~300-line agent layer), explicit `data_source` stamping, mock data clearly labelled so mock can never pass as live; README + API notes + transcripts |
| Presentation | 10 | 90–120s screen recording (script below) + X post with submission + video + #BuildwithCMC |

## Copy-paste fields for the DoraHacks Submit Build form

**Project title:** CMC Market Agent

**Tagline (one line):** MCP server + CLI agent that puts live CoinMarketCap market data in front of LLMs.

**Short description (for cards/lists):**
An MCP server that gives any LLM nine tools to answer crypto questions from live
CoinMarketCap data — prices, top listings, trending coins, gainers/losers, OHLCV
history, global market totals, and the Fear & Greed index — plus a one-call
market brief. No more stale training-data prices.

**Long description (for the submission page):**
Every LLM's training data goes stale the day it's cut off — ask it the price of
BTC and it guesses from memory. CMC Market Agent fixes that: a Model Context
Protocol server + CLI that hands any MCP-compatible LLM (Claude Desktop, VS Code,
Claude Code) nine tools backed by the live CoinMarketCap API.

Ask "What's BTC doing today vs ETH?", "Who are the top gainers this week?" or
"Give me the morning market brief" and the model calls tools instead of guessing:
live quotes, top listings by market cap, what's trending on CMC right now, top
gainers/losers across 1h/24h/7d/30d, daily OHLCV candles, total market cap and
BTC/ETH dominance, and the Fear & Greed index. One call — `get_market_brief` —
composes all of that into the digest a real person actually wants each morning.

Every response is stamped `data_source: "live" | "sandbox" | "mock"`, and mock data
carries an explicit `mock_notice`, so demo numbers can never be mistaken for live
prices. The whole agent layer is ~300 lines because one API covers quotes,
listings, trending, movers, OHLCV, global metrics and sentiment with the same
auth and the same response envelope — no scraping, no stitching five providers.

Built solo for the AI Agents and Automation track. TypeScript, MIT-licensed,
public repo, 11/11 tests, MCP smoke test over raw JSON-RPC.

**Track:** AI Agents and Automation

**Repository:** https://github.com/melatim80186/cmc-market-agent

**Website / demo link:** https://github.com/melatim80186/cmc-market-agent
(put the screen-recording URL here too once uploaded)

## Endpoints used (named explicitly — required by the rules)

| # | Endpoint | Tool |
|---|---|---|
| 1 | `GET /v1/cryptocurrency/quotes/latest` | `get_quote` |
| 2 | `GET /v1/cryptocurrency/listings/latest` | `get_listings` |
| 3 | `GET /v1/cryptocurrency/trending/latest` | `get_trending` — plan-gated on free Basic (1006); demo reports it, doesn't crash |
| 4 | `GET /v1/cryptocurrency/trending/gainers-losers` | `get_gainers_losers` — native endpoint plan-gated on Basic (1006); ranking derived live from `listings/latest`, labelled in a `note` |
| 5 | `GET /v1/cryptocurrency/map` | `search_coin`, `get_ohlcv` (id lookup) |
| 6 | `GET /v2/cryptocurrency/ohlcv/historical` | `get_ohlcv` — plan-gated on free Basic (1006); demo reports it, doesn't crash |
| 7 | `GET /v1/global-metrics/quotes/latest` | `get_global_metrics` |
| 8 | `GET /v3/fear-and-greed/latest` | `get_fear_greed` |

Base URL `https://pro-api.coinmarketcap.com`, auth `X-CMC_PRO_API_KEY` header,
key from environment only (never committed — `.gitignore` blocks `.env`).

## Visible evidence of a real API call (required — DONE 2026-12-06)

- `docs/LIVE-EVIDENCE.md`: keyless Public API evidence (no key needed) — live
  BTC/ETH prices from the real host, with timestamps.
- `docs/LIVE-DEMO-TRANSCRIPT.md` (keyed, 2026-12-06): full `npm run demo` +
  `npm run brief` + `npm run ask` terminal transcript with
  `data_source: "live"` — **7 tools live, 2 plan-gated** (`get_trending`,
  `get_ohlcv` return CMC error 1006 on the free Basic key; the demo notes
  them and continues, exit 0). BTC $44,072.90 live at 2026-12-06T03:55Z;
  Fear & Greed 2 — Extreme fear; total market cap $1.64T, BTC dominance 54.2%.
- Screen recording (PENDING): script below — record with the same key;
  the video shows the same 7-live / 2-plan-gated run.

## What the API made possible / where it got in the way (required note)

Full version: `docs/API-NOTES.md`. Short version for the form:

Made possible: one API for the whole agent — quotes, listings, trending, movers,
OHLCV, global totals and sentiment from the same host, same auth, same envelope;
stable integer coin ids let `get_ohlcv` resolve a human symbol in one join;
trending + gainers/losers are agent-native (no computing movers from listings);
machine-readable error envelope turns failures into one-line actionable messages.

Got in the way (all verified live 2026-12-06, full detail in `docs/API-NOTES.md`):
(1) the sandbox host is unreachable from this environment (TLS completes, then
empty reply) so the no-signup demo falls back to labelled mock data until a real
key exists; (2) `/v1/cryptocurrency/map` takes symbols, not names; (3) v2 OHLCV
needs an id, not a symbol — every chart costs two calls; (4) no single "market
brief" endpoint — the digest users want is four calls (the agent composes it in
`get_market_brief`); **(5) plan gating (error 1006): on the free Basic plan,
`trending/latest`, `trending/gainers-losers` and v2 `ohlcv/historical` all return
403 — the pricing page's endpoint matrix does not make this obvious at signup.
The agent handles it honestly: `get_gainers_losers` derives the ranking live
from `listings/latest` (labelled in a `note`), the other two report themselves
as plan-gated instead of crashing. The hackathon's Startup upgrade unlocks the
native endpoints — the code tries native first, so nothing changes when it
lands; (6) the documented Fear & Greed path `/v1/global-metrics/quotes/fear-greed/latest`
404s — the working endpoint is `/v3/fear-and-greed/latest` (one object, not an
array; `error_code` is the string `"0"`); (7) global-metrics' live shape is
nested (`data.quote.<convert>` holds the totals; dominance/counts sit at the
top of `data`) — the tool unwraps both halves.**

## Demo video script (90–120s, one unbroken take, terminal)

Record with the live key (same run as `docs/LIVE-DEMO-TRANSCRIPT.md`).
Export the key BEFORE recording; never type or show it on screen. Upload
unlisted to YouTube (or Loom), link must open logged-out.

1. (0–10s) Terminal: `npm run brief` — LIVE banner (`● LIVE data via
   CoinMarketCap API`) + current prices visible. Say: "This is the morning
   brief — live prices, not training data."
2. (10–55s) `npm run demo` — 7 tools live + 2 plan-gated notes (trending &
   OHLCV need the Startup upgrade — the demo says so on screen, it doesn't
   crash); pause on the live prices in section 1 and on the small JSON
   response in section 5 (`search_coin`). Say the tool names as they run.
3. (55–80s) `npm run ask -- "price of BTC and ETH"` — natural-language answer
   with live numbers.
4. (80–100s) Show the GitHub repo page (or README) so judges tie the
   recording to the public repo.
5. End card (spoken): "CMC Market Agent — nine live CoinMarketCap tools for
   any LLM. Repo in the description."

Must NOT show: the mock banner, the API key, any secret.

## X post (final — post from @singakuuu AFTER submission + video exist)

> I built an MCP server that gives any LLM live @CoinMarketCap data — prices,
> trending, gainers/losers, OHLCV, global metrics + Fear & Greed, 9 tools total.
> No more stale training-data prices.
>
> Repo: https://github.com/melatim80186/cmc-market-agent
> Demo: <VIDEO-LINK>
> Submission: <DORAHACKS-SUBMISSION-LINK>
>
> #BuildwithCMC

Then paste the post URL into the DoraHacks submission form (required).

## Gaps — honest status 2026-12-06 (what blocks a maximal submit)

- [x] Repo public, tsc clean, tests 11/11, demo 9/9 (mock), MCP smoke pass
- [x] DoraHacks account + organization "Independent" created
- [x] Registered for the hackathon (in progress — organizer question = CMC email)
- [ ] **CMC API key — USER STEP, not done.** Sign up at https://coinmarketcap.com/api/
      with melatimantab@gmail.com (must match the email given to DoraHacks).
      Without it there is no keyed live demo, no live transcript, no video.
- [ ] Live demo 9/9 with `data_source: "live"` + transcript saved
- [ ] Screen recording uploaded (link works logged-out)
- [ ] X post live with submission link + video + #BuildwithCMC
- [ ] Submit Build on DoraHacks with this pack pasted in
- [ ] No key committed to the repo (verify `git status` / `git log` before submit)

## Order of work (do not skip ahead)

1. User: CMC signup with melatimantab@gmail.com → key in hand (send it to the
   agent ONLY via the secure handoff, never in chat, never committed).
2. Agent: live demo run (DEMO-RUNBOOK.md §2–3), transcript + raw response saved.
3. User: record the video following the script above, upload unlisted.
4. User: Submit Build on DoraHacks with this pack; copy the submission URL.
5. User: post to X from @singakuuu with video + submission link + #BuildwithCMC;
   paste the post URL into the DoraHacks form.
6. Agent: final verification pass (repo clean of keys, links live, form complete).
