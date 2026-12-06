# Live-demo runbook — key exists (2026-12-06, stored in Muse's secure connector)

## 0. Before you start

- Key: created by the user 2026-12-06, stored in Muse's secure connector
  (`custom.coinmarketcap`) — the agent runs live demos through it and never
  sees or prints the key. For the user's own screen recording, export the key
  from the CMC dashboard into his terminal (`export CMC_API_KEY='...'`).
  The key is read ONLY from the environment — never write it to a file, never
  paste it in chat, never commit it. `.env` is gitignored.
- Repo state: https://github.com/melatim80186/cmc-market-agent.
- Work dir: `~/workspace/bug-bounty/makefun/hackathon-push/cmc-agents`

## 1. Build + verify (mock first, sanity check)

```bash
cd ~/workspace/bug-bounty/makefun/hackathon-push/cmc-agents
npm install
npm run build        # must exit 0 — tsc clean
npm test             # expect 11/11 pass
npm run demo         # expect "✅ Demo complete — all 9 tools ran successfully"
npm run smoke        # expect "✅ MCP smoke test passed"
```

## 2. Live run (with the key)

```bash
export CMC_API_KEY='<PASTE_KEY_HERE>'   # single quotes, no spaces; unset after
npm run brief                            # expect banner "● LIVE data via CoinMarketCap API"
npm run ask -- "price of BTC and ETH"
npm run demo                             # 7 tools live + 2 plan-gated notes (see below), exit 0, NO mock banner
unset CMC_API_KEY
```

Expected live output differences vs mock: banner reads `● LIVE data via
CoinMarketCap API` (not `⚠️ MOCK DATA`), prices are current (live BTC was
$44,073 on 2026-12-06 — the mock snapshot's $97,432 is stale fiction), and
every tool response is stamped `data_source: "live"`.

**Live result 2026-12-06 (free Basic key): 7 tools live, 2 plan-gated.**
`get_trending` and `get_ohlcv` return CMC error 1006 (not on the Basic plan)
— the demo prints a plan-gated note and continues, exit 0. `get_gainers_losers`
derives its ranking live from `listings/latest` (labelled in a `note`). When
the Startup upgrade lands, the native endpoints light up automatically (code
tries native first) — re-run the demo then and expect all 9 live.

If the live run errors with HTTP 401: the key is wrong / not yet activated —
re-copy it from the CMC dashboard, check for stray spaces. If HTTP 429:
rate limit — wait a minute, the demo makes ~10 calls. If `fetch failed`:
network — re-check pro-api reachability (`curl` the quotes endpoint; it
should answer 401 without a key, never an empty reply). If HTTP 403 / 1006:
plan-gated — expected for trending/OHLCV on Basic, see above; do NOT treat
it as a broken key.

## 3. Capture evidence (agent does this right after the live run)

- Save the full terminal output of `npm run demo` (live) to
  `docs/LIVE-DEMO-TRANSCRIPT.md`.
- Save one raw live response, e.g.:
  ```bash
  export CMC_API_KEY='<PASTE_KEY_HERE>'
  curl -s -H "X-CMC_PRO_API_KEY: $CMC_API_KEY" \
    "https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=BTC,ETH&convert=USD"
  unset CMC_API_KEY
  ```
  (Do NOT save the key itself anywhere — only the response.)
- Confirm `docs/LIVE-EVIDENCE.md` keyless evidence + this keyed evidence
  together show: code, endpoint, live response, timestamp.

## 4. Screen recording — what it MUST show

Record the terminal (or terminal + editor) while running, in one
unbroken take, ~1–2 minutes:

1. `npm run brief` with the key set — the LIVE banner + current prices visible.
2. `npm run demo` — 7 tools live + 2 plan-gated notes visible
   (`data_source: "live"` visible — scroll or pause on at least one full JSON
   response showing `"live"`).
3. `npm run ask -- "price of BTC and ETH"` — a natural-language answer with
   live numbers.
4. Briefly show the repo (GitHub page or `README.md`) so judges can tie the
   recording to the public repo.

Must NOT show: the mock banner, the API key itself (never type it on
screen — export it before recording, or blank that part), any secret.

Upload the video (YouTube unlisted / Loom / Drive link that judges can open
without login) and put its URL in X-POST-DRAFT.md + the DoraHacks form.

## 5. Pre-submit checklist (all must be true)

- [x] Live demo runs 7/9 live + 2 plan-gated notes, exit 0, `data_source: "live"` (transcript saved `docs/LIVE-DEMO-TRANSCRIPT.md`, 2026-12-06); 9/9 live once the Startup upgrade lands — re-run then
- [ ] Screen recording uploaded, link works logged-out
- [ ] DoraHacks registration done with the SAME email as the CMC account
      (Startup tier upgrade — CHECK the CMC dashboard: still Basic as of
      2026-12-06 10:58 WIB; re-verify before submitting, then re-run demo)
- [ ] X post live from @singakuuu with submission link + video + #BuildwithCMC
- [ ] Submission form: repo link, track (AI Agents and Automation),
      endpoints named explicitly, live-call evidence, API notes
      (docs/API-NOTES.md)
- [ ] No key committed to the repo (`git status` clean of .env; `git log`
      shows no key)
- [ ] Deadline: 9 Dec 2026, 23:59 UTC — submit with margin, not at the wire
