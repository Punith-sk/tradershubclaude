# TradersHub — Project Context

Crypto derivatives **paper-trading** platform (futures + options) with real market data and social/gamification features. MERN stack.

> **Confidence legend:** items marked **[UNSURE]** are things I could not confirm from the build history. Verify them before relying on them. Nothing here contains secret values.

- **GitHub repo:** https://github.com/Punith-sk/tradershubclaude
- **Last known state:** working locally and deployed (mid-2026). Hosting reported down as of Dec 2026. **[UNSURE]** whether the latest local changes (referral, profile, weekly competition, mobile nav) were all pushed to `main`; check `git status` and `git log` first.

---

## 1. Hosting (what it was, with URLs)

| Layer | Where | URL / identifier | Status |
|---|---|---|---|
| Backend API | **Render** (free web service) | https://tradershub-backend.onrender.com | Was live (`GET /` returned `{"status":"TradersHub API running"}`). **[UNSURE]** if the service still exists. Free tier sleeps and can be suspended. |
| Database (prod) | **MongoDB Atlas** M0 free cluster | `cluster0.4gvi1zj.mongodb.net`, database `tradershub`, DB user `Punith` | **[UNSURE]** Free clusters pause after inactivity; may need resuming or recreating. |
| Database (local dev) | Local MongoDB | `mongodb://localhost:27017/tradershub` | Used because the laptop's network blocked Atlas (see section 3). |
| Frontend (what actually worked) | **Netlify**, manual drag-and-drop of `frontend/dist` | **[UNSURE]** Netlify URL was never recorded in the chat | Needed a rebuild + re-upload for every change. |
| Frontend (attempted) | **Vercel** project `jaguarpunith/tradershubclaude` | `tradershubclaude-git-main-jaguarpunith.vercel.app` (from build log) | Builds were failing when last seen. **[UNSURE]** final status. |
| Tried and dropped | Railway | — | Trial expired; abandoned for Render. |

**Open questions to resolve:**
- Resume says "Vercel" but the working frontend deploy was **Netlify**. Either redeploy on Vercel (connect Git, base dir `frontend`) or change the resume wording.
- **[UNSURE]** A recurring ~₹100/month hosting charge exists but the provider is unknown. Check bank/UPI statements and the Render, Netlify, Vercel and Atlas billing pages.
- **[UNSURE]** Render region: Singapore was advised, but the dashboard showed existing services in Oregon. Check the dashboard.

---

## 2. Environment variable names (values intentionally omitted)

**Backend (`backend/.env`, and Render env vars):**
- `MONGODB_URI`
- `JWT_SECRET`
- `PORT` (Render supplies its own; `server.js` falls back to 5000)
- `STARTING_CAPITAL` appeared in a local `.env` but **[UNSURE]** is not read by any code; capital is hard-coded to 10000 (15000 with a referral).

**Frontend (`frontend/.env`, Vite, and Netlify/Vercel env vars):**
- `VITE_API_URL` (must end in `/api`; baked in at build time, so changing it requires a rebuild)

**Security action needed:** a DB password and a JWT secret were pasted into a chat in plain text. Rotate both (new Atlas DB user password, new `JWT_SECRET`) before redeploying. Confirm `.env` is git-ignored (it was, via `.gitignore`).

---

## 3. Deployment and environment errors, and the fixes

| # | Symptom | Cause | Fix |
|---|---|---|---|
| 1 | `querySrv ECONNREFUSED _mongodb._tcp.cluster0...` locally | Laptop on a company network/SIM: DNS blocked SRV lookups and port 27017 | Google DNS did **not** fix it. Direct (non-SRV) URI and personal hotspot also failed. **Worked:** use local MongoDB for dev; Render connects to Atlas fine. Also whitelist `0.0.0.0/0` in Atlas Network Access. |
| 2 | Railway "Trial expired" | Railway is paid | Moved backend to Render. |
| 3 | Render did not list the repo | GitHub app permissions | Grant Render access to the repo via GitHub "Configure". |
| 4 | Vercel `ERESOLVE` (vite 8 vs `@vitejs/plugin-react` 4.7) | `npm audit fix --force` upgraded Vite to v8 | Pin `vite@^4.4.0`, delete `package-lock.json` and `node_modules`, reinstall. |
| 5 | Vercel `node_modules/.bin/vite: Permission denied` (exit 126) | **[UNSURE]** Never definitively diagnosed. Suspect `node_modules` or the lockfile committed from Windows; check `frontend/.gitignore`. Custom build commands, `.npmrc` and `vercel.json` did not help. | Worked around with Netlify manual `dist` upload. |
| 6 | Netlify site: login/register buttons did nothing | Build baked in `localhost:5000` | Set `VITE_API_URL` to the Render URL + `/api`, rebuild, re-upload. |
| 7 | Still no response after #6 | CORS | `cors({ origin: "*", methods: [...], allowedHeaders: ["Content-Type","Authorization"] })`. **Worked**, but is too permissive (see section 6). |
| 8 | "Loading portfolio..." forever / 401 Unauthorized | Stale or foreign JWT in localStorage (e.g. after switching local ↔ hosted) | Logout/login or `localStorage.clear()`. The app does not handle 401 gracefully (see bugs). |
| 9 | Phone could not register or log in | `localhost` API URL unreachable from phone | Run Vite with `--host`, set `VITE_API_URL` to the laptop LAN IP. Password under 6 chars is also rejected by the model. |
| 10 | Server crash: `Cannot access 'app' before initialization` | `app.use(...)` placed before `const app = express()` | Reorder. Final `server.js` has all requires first, then `app`, then `use`. |
| 11 | `Identifier already declared` (routes) / `Cannot find module './routes/...'` | Duplicate destructured imports; route file placed in the wrong folder | Clean imports; file locations matter. |
| 12 | `Class constructor ObjectId cannot be invoked without 'new'` | Bad `new require("mongoose").Types.ObjectId(...)` | Pass the string id to the query; Mongoose casts it. |
| 13 | Futures "Internal server error" | `openPosition` was missing the new-position branch after the averaging block | Rewrote function with explicit existing / new branches. |
| 14 | `loading is not defined` in `HistoryPanel` | Missing `useState` | Added state. |
| 15 | `lightweight-charts`: `addLineSeries is not a function`; `require is not defined` | v5 API changed | `chart.addSeries(CandlestickSeries, {...})` with ES imports. |
| 16 | Options Chain blank | Broken JSX around the "Close All" button | Restructured into a single wrapper div. |
| 17 | "Save Image" on share card only shows an alert | `html2canvas` imported from a CDN URL, which fails | **Not fixed.** `npm install html2canvas` and import it normally. |

---

## 3b. Repo layout (as built)

```
backend/
  server.js
  routes/        auth, trade, futures, options, leaderboard, competition, profile
  controllers/   auth, trade, futures, options, leaderboard, competition, profile
  services/      tradeEngine.js (spot), futuresEngine.js, optionsService.js
  models/        User, Portfolio, Trade, Position, Option, Competition
  middleware/    auth.middleware.js (JWT)
  utils/         calculations.js
frontend/src/
  App.jsx  main.jsx  index.css
  pages/         LandingPage, LoginPage, RegisterPage
  components/    Dashboard, PriceChart, FuturesPanel, OptionsChain, HistoryPanel,
                 Leaderboard, WeeklyCompetition, ProfilePage, ShareCard (+ older TradingPanel, TradeHistory)
  context/       AuthContext, PortfolioContext
  services/      api.js, priceService.js
```

**API surface (all under `/api`, JWT required except auth):**
- Auth: `POST /auth/register`, `POST /auth/login`
- Spot/portfolio: `POST /trades/buy`, `POST /trades/sell`, `GET /portfolio`, `GET /trades`, `POST /portfolio/reset`
- Futures: `POST /futures/open`, `POST /futures/close`, `GET /futures/positions`, `GET /futures/history`, `GET /futures/symbols`
- Options: `GET /options/expiries`, `GET /options/chain?expiry=`, `POST /options/buy`, `POST /options/close`, `POST /options/closeall`, `GET /options/positions`, `GET /options/history`
- Social: `GET /leaderboard`, `GET /competition/weekly`, `GET /competition/halloffame`, `GET /profile`, `POST /profile/username`

**Mongo collections:** users, portfolios, trades (spot), positions (futures), options, competitions.

---

## 4. Key design decisions and why

- **Derivatives, not spot.** The product vision shifted from spot paper trading to futures and options (the Sensibull-for-crypto idea). Spot engine and history still exist but are de-emphasised.
- **Real data only.** Prices from Binance (REST + WebSocket). Options chain and Greeks from Deribit's free public API, no key needed. Selling point versus fake-data simulators.
- **Realistic fills.** BUY/LONG fills at ask, SELL/SHORT at bid, 0.04% taker fee. Execution price is fetched server-side at execution time, never trusted from the client; order rejected if price is unavailable.
- **Fixed 10x leverage for MVP.** Margin = notional / 10. Liquidation: LONG `entry × (1 − 1/lev + 0.005)`, SHORT `entry × (1 + 1/lev − 0.005)`. Variable leverage deferred.
- **Cash model.** Margin + fee are deducted from `cashBalance` on open; margin ± PnL − fee returned on close. Dashboard total value = cash + margin used + unrealised PnL.
- **Options are buy-only (long calls/puts).** Selling needs margin and unlimited-loss handling; deferred.
- **Weekly competition ranks by % return** of closed trades in the week (Monday 00:00 IST rollover), so small and large balances compete fairly. Hall of Fame model exists but nothing writes winners into it yet.
- **Referral:** both parties get $5,000 extra virtual capital (new user starts at $15,000).
- **Viral loop first:** P&L share popup (WhatsApp/Twitter), share card, leaderboard, referral. Target audience: Indian retail users, WhatsApp-first.
- **Stack choices:** MERN (known stack, one language); JWT (stateless, suits SPA); React Context instead of Redux (small state); plain CSS/inline styles; `lightweight-charts` for TradingView-style candles.
- **Dev DB local, prod DB Atlas**, because of the DNS/network issue above.

---

## 5. Known bugs and weaknesses

**Correctness**
1. **HistoryPanel live P&L is wrong by about 10×.** It computes `(price − entry) × qty × 10`. The backend's unrealised PnL (`FuturesPanel`, dashboard) does *not* multiply by leverage. Screenshot evidence: history showed +$56,339 while the open-position card showed +$5,608 for the same trade. Leverage is already in the notional, so remove the `* 10`. (An earlier explanation that the difference was "realised vs unrealised" was incorrect for this case.)
2. **Referral link mismatch.** Profile generates `/ref/CODE`, but `RegisterPage` reads `?ref=CODE` and there is no `/ref/:code` route. **[UNSURE]** whether this was ever tested end to end with a second account.
3. **Referral abuse.** No limit; self-referral with multiple accounts farms $5,000. Referral also raises `totalCapital`, which distorts return %.
4. **Return % uses a hard-coded 10,000** in `ShareCard` (inconsistent with `totalCapital` elsewhere).
5. **Closing fee** is computed on entry notional, not close notional.
6. **Liquidation is only flagged** (`isLiquidated`) when positions are fetched. No background job closes the position or zeroes margin.
7. **Money stored as JS floats.** Should be integer cents or Decimal128.
8. **No DB transactions.** Position and portfolio saves are separate; a crash between them leaves inconsistent balances. Concurrent requests can double-spend.
9. **Averaging into a position:** backend supports it, but the UI disables LONG/SHORT when a position exists for that symbol, so users could not use it. Hedge mode (simultaneous long + short) is not supported.
10. **Chart glitch for non-BTC symbols** (candles vanish past the latest candle). Fix attempted (rebuild data on a duplicate-timestamp error). **[UNSURE]** if it was verified.
11. **Chart header price** once showed `$1.24` for BTC; cause not confirmed. **[UNSURE]**
12. **Options chain is slow:** one Deribit `get_order_book` call per strike per side, plus index price lookups per request, no caching.
13. Options history P&L for open rows shows "Live" text, not a number.
14. Hall of Fame never populated (no weekly job to write winners).

**Security / robustness**
15. CORS `origin: "*"`; no rate limiting, no helmet, no input validation (Zod/Joi), no central error handler.
16. 401 handling: expired token leaves the UI on "Loading portfolio..." instead of redirecting to login.
17. JWT in localStorage; 7-day expiry, no refresh.
18. Leaderboard and weekly competition loop over users with N+1 queries (fine at toy scale only).
19. `console.log("Server running on port 5000")` is hard-coded and misleading on Render.

---

## 6. Unfinished work

**Resume "Extending now" items (all in progress, none confirmed done):**
1. Email sign-up/login with password hashing and token sessions. *Base exists (bcrypt + JWT); needs validation, error handling, possibly refresh tokens.*
2. Security hardening: input validation, rate limiting, secure headers (helmet), secrets management, tighten CORS.
3. Automated API tests (Jest + Supertest) for login, paper trades (futures open/close) and the leaderboard.
4. Razorpay integration (test mode only) for a paid tier. *Not started in the code I saw; paid-tier features undefined.*
5. Migrate the API layer to TypeScript and rebuild the leaderboard page in Next.js.
6. API documentation (e.g. OpenAPI/Swagger) and a proper README.

**Product backlog**
- Strategy builder (Straddle first, then Iron Condor), options selling, variable leverage
- Portfolio value over time chart, auto share popup for options wins
- College leaderboard, push alerts near liquidation, Google login
- ETH options, social feed, mobile app
- Planned "pattern recognition / AI-based" tool layered on TradersHub
- Mobile UI polish (trading panels cramped on phones)

**Recommended order to restart:** (1) recover hosting and rotate secrets, (2) fix correctness bugs #1, #2, #4, (3) add Jest/Supertest tests around `futuresEngine` and `calculations`, (4) validation + rate limiting + helmet, (5) transactions and decimal money, (6) TypeScript migration, (7) Next.js leaderboard, (8) Razorpay test mode, (9) API docs and README.
