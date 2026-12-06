# SUBMIT — Build with CMC Round 2 (DoraHacks)

Entry: CMC Market Agent — MCP server + CLI, 9 live CMC tools.
Repo: https://github.com/melatim80186/cmc-market-agent (public, HEAD 587b50d,
verified 2026-11-19: tsc clean, npm test 11/11, demo 9/9, MCP smoke pass).
Track: AI Agents and Automation.
Deadline: **Wed 9 Dec 2026, 23:59 UTC** (re-verified from the official page
2026-11-19; judging 10–25 Dec, results 30 Dec 2026).
Prize: $10k pool (Top 3 = 1 year CMC API Pro/Growth/Startup; Top 10 plushie;
Top 30 keyboard; every participant = free Startup tier for the event).

Official pages:
- Hackathon rules/requirements: https://coinmarketcap.com/api/resources/api-hackathon-2026-11/
- DoraHacks register/submit: https://dorahacks.io/hackathon/coinmarketcap-api-202611/detail
  (link from the official Eventbrite listing; the page itself needs login/JS
  — its form fields could NOT be read by text fetch, HTTP 405 — confirm the
  fields live when registering)
- Free API key signup: https://coinmarketcap.com/api/

## Free-tier terms (official CMC FAQ/pricing, verified 2026-11-19)

- **Basic — free forever, no card:** 15,000 call credits/month, 50 req/min,
  60+ endpoints (FAQ says 64), 1 year daily history + 1 month intraday,
  commercial-use licence, usage dashboard. Enough for the whole demo.
- **Startup — free for hackathon participants:** after registering on
  DoraHacks with the SAME email as the CMC account, that account is upgraded
  to Startup for the event window (450,000 credits/mo, 600 req/min, 80+
  endpoints, all-time history, WebSocket). Reverts to Basic when submissions
  close. Use your own key — never share/publish it, never commit it.
- **Keyless Public API (no signup at all):** `https://pro-api.coinmarketcap.com/public-api`
  — live data, no key, but only a subset (v3 quotes/listings, global metrics,
  fear-greed v3, simple price). Already proven working from the VM — see
  docs/LIVE-EVIDENCE.md. It is evidence, NOT a substitute for the keyed demo:
  the agent's v1 trending / gainers-losers / map / v2 OHLCV tools need a key.

## USER STEPS — in order (agent cannot do these)

### 1. Sign up for a free CMC API key (~5 min)
1. Open https://coinmarketcap.com/api/ → "Get your free API Key" / sign up.
2. Create the account with YOUR email (this email matters — it must match
   the one you give DoraHacks in step 2, or the Startup upgrade won't land).
3. Copy the API key from the dashboard.
4. **Send the key to the agent privately (NOT in chat — use the secure handoff
   the coordinator gives you). Never post it anywhere, never commit it.**
5. Agent then runs the live demo, captures a real live call, and confirms
   all 9 tools on live data.

### 2. Register on DoraHacks (~5 min)
1. Open https://dorahacks.io/hackathon/coinmarketcap-api-202611/detail
   (log in / create a DoraHacks account if needed).
2. Register for the hackathon. The form asks for the email on your CMC
   account — enter the SAME email as step 1.
3. Your CMC account is upgraded to free Startup tier for the event window.

### 3. Record the demo video (user records; agent prepares the commands)
- Runbook: DEMO-RUNBOOK.md (exact commands + what the recording must show).
- Must show a REAL live API call + response (mock banner must NOT appear).
- A working demo, deployed link, OR screen recording is required — recording
  is the simplest path for this CLI/MCP entry.

### 4. Post on X from @singakuuu
- Draft: X-POST-DRAFT.md (fill in the video link + DoraHacks submission link).
- Must include: DoraHacks submission link + demo video + #BuildwithCMC.
- After posting, copy the post URL — it goes into the submission form.

### 5. Submit on DoraHacks (only AFTER steps 1–4)
- DoraHacks → your BUIDL/submission for this hackathon. Fill in:
  - Public repo: https://github.com/melatim80186/cmc-market-agent
  - Track: AI Agents and Automation
  - Endpoints used (named explicitly) — see README table / docs/API-NOTES.md
    (8 endpoints: quotes/latest, listings/latest, trending/latest,
    trending/gainers-losers, map, ohlcv/historical v2, global-metrics
    quotes/latest, fear-greed/latest)
  - Demo video link + X post URL (#BuildwithCMC)
  - Visible evidence of a real API call (code + response — see
    docs/LIVE-EVIDENCE.md)
  - Short note on what the API made possible / where it got in the way —
    see docs/API-NOTES.md
- **Do NOT submit before the live API call + video exist.** Rule from the
  coordinator, and the hackathon itself: "A description of what the API can
  do is not a submission. Show it working."

## Agent-side status (2026-11-19 02:26 WIB, re-verified this run)

- [x] tsc --noEmit clean; npm run build clean
- [x] npm test 11/11 pass
- [x] npm run demo 9/9 (mock mode, clearly labelled)
- [x] npm run smoke (MCP JSON-RPC) pass — 9 tools listed + callable
- [x] No secrets in repo (only .env.example placeholder + `CMC_API_KEY=<redacted>`
      in README examples; .env is gitignored; no .env file present)
- [x] Sandbox re-tested: still empty reply (curl 52) — host-side, not VM network
- [x] Pro API re-tested: HTTP 401 + error_code 1002 (key missing) — live path
      proven to the auth wall
- [x] **NEW: Keyless Public API works from the VM — real live BTC $62,745 /
      ETH $1,759 captured, evidence in docs/LIVE-EVIDENCE.md**
- [x] X post draft written (X-POST-DRAFT.md) — none existed before this run
- [ ] Live keyed demo through the agent — needs user's API key
- [ ] Screen recording — needs the live demo first
- [ ] DoraHacks registration + submission — user steps
- [ ] X post — user step
