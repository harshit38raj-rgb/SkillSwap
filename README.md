# SkillSwap – Peer Skill Exchange & Time-Credit Platform

> Teach one hour. Learn one hour. Keep every credit honest.

A pure client-side React + TypeScript + Vite + Tailwind CSS web application where students teach skills, learn skills, and exchange time credits instead of money. No backend, no login, no external API keys, and no external network calls.

---

## Features Completed

- **Hero & Demo Identity**
  - Prominent `Roll No: 2601010017` badge in the hero and in the footer on every page.
  - Persistent **Acting as** member switcher in the header (`Arjun`, `Meera`, `Kabir`, `Sana`, `Dev`).
  - **Reset Demo** button with confirmation dialog to restore original seed data.
  - Optional light/dark mode toggle respecting `prefers-color-scheme`.
- **Navigation & Routing**
  - Desktop top nav bar and mobile bottom tab bar with icons and labels (`Marketplace`, `Wallet`, `My Sessions`, `Mentor Desk`).
  - Hash routing (`#marketplace`, `#wallet`, `#sessions`, `#mentor`) so refreshing preserves the current view.
  - Dynamic `<title>` per page and a keyboard-accessible **Skip to main content** link.
- **Pure Business Rules Module (`/src/domain/rules.ts`)**
  - `bookSlot`, `cancelBooking`, `completeBooking`, `rateBooking`, and `createOffer`.
  - All functions take `(state, input, now)` and return immutable `{ ok: true, state, message, data }` or `{ ok: false, error, fieldErrors }`.
  - Enforces all 6 booking checks in the exact specified order and leaves state unchanged on any failure.
- **Marketplace**
  - 16 seeded offers across 6 categories (`Programming`, `Languages`, `Music`, `Design`, `Academics`, `Fitness`), 3–5 relative time slots per offer, 1 fully booked offer, 2 in-progress Booked sessions started ~30 minutes ago, and seeded ratings on every offer.
  - Combined debounced search (title or mentor, case-insensitive, trimmed), category filter, level filter, sort (`rating-desc`, `cost-asc`, `cost-desc`), result count, and **Clear filters**.
  - Accessible slot picker modal with Taken/Past disabled states, double-booking prevention, and booking confirmation dialog showing booking ID, skill, time, and new balance.
  - Extras: "Because you booked…" category recommendations and Mentor Leaderboard.
- **Wallet**
  - Derived balance everywhere (`startingCredits + sum(ledger amounts)` — never stored).
  - Coin-purse balance card, reconciliation line (`Starting 10 + ledger (±N) = balance`), desktop ledger table with `<th scope="col">`, and mobile stacked cards.
  - Formula-injection-safe **Download ledger CSV** button (neutralizes cells starting with `=`, `+`, `-`, `@`, `\t`, `\r`).
- **My Sessions**
  - Learner sessions with tabs (`All`, `Booked`, `Completed`, `Cancelled`) and List / Agenda view toggle.
  - Cancel confirmation dialog displaying the exact refund (and mentor compensation when applicable) beforehand.
  - Accessible 1–5 star radio-group rating modal for completed sessions (allowed once).
- **Mentor Desk**
  - Create Offer form with strict inline validation (`aria-describedby`), focusable top error summary, dynamic `datetime-local` slot management, and future/duplicate/overlap checks.
  - Bookings on my offers sorted by start time ascending with **Mark Completed** rule enforcement.
  - My offers overview.
- **Leaderboard ("Mentor League – Season 1") — Read-only**
  - Restyled with a strictly scoped retro-arcade / RPG "game screen" theme (deep indigo gradient panel `#1E1B4B → #312E81` with gold, cyan, pink, and mint accents) while the rest of SkillSwap retains its clean look. Zero external fonts, scripts, images, or audio; all animations respect `prefers-reduced-motion`.
  - Derived live from bookings, offers, and `'earning'` ledger entries via a pure selector (`/src/domain/leaderboard.ts`); never modifies state or credits.
  - Ranking order: `completedSessions DESC`, then `avgRating DESC`, then `creditsEarned DESC`, then `name ASC`. Members tied on all score keys share the same rank number.
  - Toggle between **Top Mentors** and **Top Learners**, with a 3-column rising podium (`2nd | 1st | 3rd` with bouncing crown on #1 and score count-up), **High Scores** rows (`#4+`) with hover/focus stats tooltips and streak flames (`2+` days), `"YOU"` highlight, acting-member header mini stat card, one-time `sessionStorage`-backed `LEVEL UP!` / rank-change live banner, and an **Insert Coin to Start** empty state.
  - Cosmetic level system (1 completed session = 1 XP): **Rookie** (`0–1`), **Helper** (`2–4`), **Pro** (`5–9`), **Legend** (`10+`), with segmented pixel `role="progressbar"` XP bars.
  - Cosmetic **Daily Quests** (**Teach 1 session**, **Earn a 4+ star rating**, **Book a new category**) derived purely from real bookings and ratings, and **Badge Shelf** (**First Session**, **Five-Star**, **On a Roll**, **Big Earner**) with keyboard- and tap-reachable requirement tooltips. **Quests, XP, levels, and badges are strictly cosmetic and do not move or grant credits.**
- **How It Works (Diagram-Only Explainer)**
  - Seven responsive inline SVG diagrams (`viewBox`, zero external assets) covering Session Lifecycle (with interactive keyboard `"Next step"` cycler), Credit Flow, 2-Hour Cancellation Rule timeline, 6 Booking Checks flow, Ledger Identity equation, Learner/Mentor Swimlane journey, and Leaderboard Scoring.
  - Each diagram includes `role="img"`, `<title>`/`<desc>`, a visually hidden `<ol>` text alternative, hover/focus node highlighting, and a **Try it live** link.
- **Credit Integrity & Self-Test Panel**
  - Live per-member reconciliation table and global conservation readout (`sum(balances) + activeEscrow === totalStartingCredits`).
  - **Run self-test** button executing all 29 pure test scenarios in `/src/domain/tests.ts`.
- **Persistence & Security**
  - Persists to `localStorage` under `skillswap_v1` with `schemaVersion: 1`.
  - Deep runtime schema validation and `try/catch` around `JSON.parse` with safe fallback to seed data.
  - Handles `QuotaExceededError` with a visible alert banner.
  - Content-Security-Policy meta tag (`default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:`), `referrer="no-referrer"`, no `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`new Function`, and strict integer/range/enum validation in both UI and rules.

---

## Design Decisions

1. **Credit Conservation & Escrow Accounting**
   - Credits are never created or destroyed. When a learner books a session costing `C`, the learner's ledger records `-C` and the mentor receives `0` until the session finishes. The `C` credits are held in escrow inside the active `Booked` session.
   - Therefore, the exact global conservation invariant is:
     `sum(all member balances) + sum(cost of all 'Booked' sessions) === sum(all startingCredits) (50)`.
   - On completion, the mentor receives `+C` (`earning`), moving the credits from escrow into the mentor's wallet.
2. **2-Hour Cancellation Rule**
   - Cancelling when `start - now >= 2 hours` issues a full refund (`+C`) to the learner and reopens the slot.
   - Cancelling when `start - now < 2 hours` issues `Math.floor(C * 0.5)` to the learner (`refund`) and the remainder `C - refund` to the mentor (`compensation`), keeping total credits conserved.
3. **Handling of Started Sessions**
   - If a `Booked` session has already started (`start <= now`), cancelling it falls under the `< 2 hours` late-cancellation branch (`Math.floor(C * 0.5)` refund, remainder to mentor).
   - Once `now >= start`, the mentor is allowed to click **Mark Completed** to finalize the session and earn `+C`.
4. **Zero-Credit Refund (Cost = 1, Late Cancellation)**
   - For a 1-credit session cancelled less than 2 hours before start, `Math.floor(1 * 0.5) = 0`. A `refund` ledger entry of `0` is still written for an explicit audit trail, and a `compensation` entry of `+1` goes to the mentor.
5. **Local Storage & Corrupt Data Recovery**
   - Every read validates schema version, member/offer/booking/ledger shapes, types, integer bounds, enum membership, and referential integrity before trusting parsed JSON. Any corruption safely restores fresh seed data and displays a clear warning banner.

---

## Known Issues & Limitations

- Because this is a pure client-side app without a backend, state is stored per browser under `localStorage["skillswap_v1"]` and does not sync across different devices or browsers.
- Time slots are evaluated against the client device clock (`Date.now()`).

---

## AI Tools Used

- Built with assistance from **Google AI Studio / Gemini** for architecture, pure domain rules, UI components, accessibility, and documentation.

---

## Deployment Steps

This is a static single-page application requiring no backend or environment variables.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run locally in development:
   ```bash
   npm run dev
   ```
3. Type-check and build for production:
   ```bash
   npm run lint && npm run build
   ```
4. Deploy the generated `dist/` folder to any static host (Vercel, Netlify, GitHub Pages, Cloudflare Pages, or S3). Hash routing ensures deep links and page refreshes work without server rewrite rules.
