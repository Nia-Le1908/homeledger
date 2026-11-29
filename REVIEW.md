# HomeLedger — review notes for the round-3 (final) entry

A working household budget site for the Nguyen family (two adults + one child,
Hanoi). Every figure on the site is a sum of the 99 seeded transactions in
`app/data.js`, or of a local edit of them; edits are stored only in this
browser (localStorage) and a "Reset demo data" link in the footer restores the
seed. No network, no framework, no placeholder content.

## 30-second route tour

- **#/** Dashboard — "November plan": plan vs actual (net remaining across
  category limits), a "What to do next" card for the worst category, a
  two-item "Needs attention" list, a Sep/Oct/Nov comparison, the three goals
  with remaining amounts, then the latest transactions.
- **#/transactions** — the full ledger: month / category / type / search
  filters with active chips, an add form that really adds, and visible Edit
  and Delete on every row (delete asks first).
- **#/budgets** — all nine monthly category limits with spent, left/over,
  percentage used, progress bars and an "Edit limit" action on every row.
  Over-limit rows sort first, then near-limit, then within limit.
- **#/goals** — Emergency fund, Da Lat holiday, New washing machine, each
  with target, saved, progress and a working "Add money" control.
- **#/reports** — monthly trend, a like-for-like Oct/Nov strip, two decision
  notes, a category breakdown that adds up to the stated total, and the
  largest payments.

## Data period and partial-month qualification

99 seeded transactions, 1 Sep – 26 Nov 2026 (33 per month). November is
recorded 1–26 only and is labelled "1–26 Nov recorded" wherever it appears;
September and October are full months. The like-for-like strip compares
matching days 1–26 of October and November, never a full month against a
partial one.

## Definitions

- **Spent** — the sum of the seeded transactions in a category and month.
- **Remaining / left** — monthly limit minus spent; **over** — spent minus
  limit, shown only when spent is above the limit.
- **Variance** — spent minus limit for a category in a month.
- **Near limit** — 90% or more of the limit used; never "on track", which
  would imply a forecast.
- **Goal progress** — saved divided by target; "to go" is target minus saved.
- **Tracked outgoings** — the month's total including the Savings transfers;
  the site says so wherever the total is shown.
- **Savings** is money set aside, not spending. Meeting or passing its
  monthly allocation is shown in green as "Allocation met" / "Above plan",
  never as a red overspend, and the site never suggests cutting it.

## Cross-route actions (all verified working)

- Dashboard "Review 5 transactions" opens `#/transactions` with November
  and Health already selected (5 transactions · ₫2,180,000).
- Dashboard "Edit category limit" opens `#/budgets` with the Health row's
  editor open and focused.
- Each "Needs attention" row has a "View transactions" link with the same
  filtered behaviour.
- The reports decision notes link to the filtered transaction lists they
  describe.

## The like-for-like comparison

"Like-for-like · 1–26 Oct versus 1–26 Nov": October 1–26 ₫35,079,000,
November 1–26 ₫35,190,000, +₫111,000 (+0.3%); the largest movement between
the same two periods is Health, +₫800,000. Same transaction-inclusion rule
as the reports total. This is not a forecast and does not pretend November
is complete.

## Screenshot manifest (all desktop 1280×800, JPEG)

| File | Route | Shows |
| --- | --- | --- |
| 1-dashboard.jpg | `#/` | November plan: plan vs actual, What to do next (Health), Needs attention, Sep/Oct/Nov, goals strip |
| 2-transactions.jpg | `#/transactions?month=2026-11&category=health` | Health · 1–26 Nov, 5 transactions · ₫2,180,000, add form, Edit/Delete |
| 3-reports.jpg | `#/reports` | Trend chart, like-for-like strip, two decision notes, breakdown heading |
| 4-budgets.jpg | `#/budgets` | Summary (5 · 3 · 1) and all nine category rows with Edit limit |

## Verification actually rerun for round 3

- Data reconciliation (`node tools/check.mjs`): 31 checks pass — 99
  transactions, 33 per month, Sep ₫34,580,000 / Oct ₫36,460,000 /
  Nov ₫35,190,000, limits ₫37,200,000, net remaining ₫2,010,000, counts
  5 within / 3 near / 1 over, featured category Health over by ₫680,000
  (₫2,180,000 vs ₫1,500,000, 5 transactions), like-for-like
  +₫111,000 (+0.3%), largest Sep→Oct move Dining out +₫460,000 (+25.8%).
- Interaction suite (`node tools/test.mjs`, headless Chromium): 65 checks
  pass — every route, add/edit/delete transaction, budget-limit edit,
  goal contributions, all filters (month, category, type, search), empty
  state, the dashboard's two cross-route links, the reports month
  switcher, persistence across reload, clean-state reset (goals return to
  ₫62,000,000/₫100,000,000, ₫14,500,000/₫25,000,000,
  ₫8,400,000/₫12,000,000), zero console errors, zero page errors,
  zero failed requests. Budgets spent sums to the November total and the
  reports breakdown sums to the same total (both ₫35,190,000).
- Packaging: `MAKEFUN_OUTPUT_DIR=out node main.ts` run twice produces
  byte-identical output (`diff -r` clean). No external references in
  `app/` (no http/https URLs, fetch, XHR, WebSocket, eval, new Function,
  service worker or cookies). Screenshots are genuine fresh renders from a
  clean browser profile, 1280×800, each under 256 KiB.
