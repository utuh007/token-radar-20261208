# Token Radar v1 — PLAN (radar-2 model)

Bounty: token-radar-01, "Build the best token launch radar". $1,325 total
(1st $1,000, 2–5 $50, 6–10 $25), 10 paid places, 35,395 entries at Phase 4.
Closes Sun 2026-12-14 18:00 WITA (2026-12-14T10:00:00Z). Result due 2026-12-28.
Free entry, program/v1, Node 22, main.ts at repo root, no network at grading,
120 s / 1 CPU / 1024 MB, two deterministic runs. Repo NOT created yet, NOT submitted.

Honest odds: top entries sit at 96.8% judge win rate (20/20 games), the top 15
are within 0.5 points of each other. Our past results: Warung Kopi 36.1%,
One Egg rank 187/1887, News image v1 0.974654 not top 100, Rubik opt-a likely
outside top 50. This v1 aims for a valid, well-built entry that beats the house
dashboards and earns a real provisional rate — not a top-10 promise.

## What the task is (from the kit's RULES.txt, the source of truth)

Read the sealed DefiLlama snapshot (758 protocols, as_of 2026-11-14, floor
$50M, watchlist 40 pre-token protocols). Rank protocols by what a token launch
would be worth, and hand in a dashboard: board, detail view per protocol,
filter, and farm steps per row. Judge (pairwise, AI) ranks by: (1) working
radar covering the whole watchlist, screenshots and code agreeing; (2) value
model from the snapshot's own figures (TVL, 7d growth, age with no token), not
a hardcoded list of names, separating live-token from pre-token; (3) concrete
farm plans with costs and times; (4) sortable/filterable readable page with a
detail view; (5) it looks made.

Gate (all 7 must pass): dashboard/ has index.html + .css + .js, no http(s) in
attributes/imports, ≤400 files / 4 MiB; board.json 100–4,000 rows, each row
slug from snapshot, rank 1..N, implied_value_usd positive whole and
non-increasing with rank, farm_steps 3–12 strings of 20–600 chars, every
watchlist slug covered; screenshots 3–4, PNG/JPEG, ≤512 KiB each, long side
≤1440, short side ≥800; dossier.json byte-identical to buildDossier output
(text cap 65,536 bytes — keep dashboard source under 64 KB).

## Model: radar-2 (fitted at runtime from the snapshot, nothing hardcoded)

Everything is fitted inside main.ts on a deterministic train/test split
(slug hash parity), so the numbers are the snapshot's own, not mine:

1. Value if launched: log-log size curve fitted on train live-token
   protocols with a market cap — log(mcap) = a + b·log(TVL) — times a
   category factor (shrunk median residual per category, clamped 0.5–2),
   times growth (clamp change_7d to [-60, 120], weight 0.5), times maturity
   (0.7 + 0.3·min(age, 1095)/1095, unknown age 365d), times chain breadth
   (1 + 0.04·ln(1 + nChains)).
2. Launch odds: logistic regression fitted on train protocols, label =
   "records a token" (416 yes / 342 no). Features: log10 TVL, age in years,
   7d growth, log1p(chains), category token rate (train, shrunk to the
   global rate). 2,000 gradient-descent steps, fixed learning rate.
3. Score (expected value) = value-if-launched × launch odds. The board's
   implied_value_usd is that expected value, and the dashboard shows both
   components, so the judge can see the arithmetic.
4. Held-out test (test split, never fitted on): reported on the dashboard.
   Prototype calibration (Python, same split): size curve median |log error|
   1.31, odds AUC 0.724, Brier 0.217. Modest and honest — the dashboard
   states it plainly instead of claiming 0.80.
5. Rank ranges: low/high expected value from curve ×0.6 / ×1.7 and odds
   ∓/±0.10, re-sorted to give each row a rank range.
6. Farm verdict: capital scales with the pool — 0.02% of TVL, $50 to
   $2,500 — weekly gas ~$2, hold days by age (60/45/30). Pro-rata
   economics, assumption labelled: if 5% of expected value is distributed
   pro-rata to TVL, your gross is 0.05 × EV × capital/TVL; net = gross −
   gas; verdict FARM / MARGINAL / SKIP by net per hour.
Board: 178 rows = all 40 watchlist slugs + all 138 rankable pre-token
protocols below the floor, by TVL, excluding CEX, versioned names, bridges,
liquid staking/restaking and wrapped/staked products (the watchlist's own
exclusion rules, applied to early rows too). 20 rankable-looking protocols
at or above the floor that the watchlist leaves out are NOT ranked: the
snapshot cannot show their parent protocol, and the watchlist rule exists
to keep wrapped/staked products of traded tokens off the board. Live-token
protocols are set aside in
their own tab with market caps, never mixed into the ranking.
All 758 protocols are accounted for in the dashboard's ledger counts.

## Build order

1. lib/model.ts — snapshot parse, fit (size curve + logistic), score,
   rank ranges, farm plans, board validation, data.js writer.
2. main.ts — read /input/snapshot.json, build board, write board.json +
   data.js, copy dashboard/ + screenshots/, write dossier.json.
3. dashboard/index.html + app.css + app.js — evidence-first cover (fit
   stats, model formula, coverage), sortable/filterable board, detail
   dialog with model breakdown + farm verdict, live-token tab.
4. screenshots/ — 3 PIL renders from the real computed board (board,
   detail, filtered). WEAK AREA, stated honestly: no headless browser is
   available in this sandbox, so these are data-faithful renders, not
   browser captures. v2 must retake them in a real browser.
5. LICENSE (MIT), README.md, run main.ts twice (determinism), validate
   board.json against the gate rules, run `makefun check`, record results.

## Files

- ~/workspace/token-radar-20261208/kit/ — downloaded kit (kit-real.tar.gz)
- ~/workspace/token-radar-20261208-entry/ — repo dir (NOT a GitHub repo yet)
  - main.ts, lib/model.ts, vendor/makefun-board.ts (kit copy, unchanged),
    dashboard/{index.html, app.css, app.js}, screenshots/{1-board.png,
    2-detail.png, 3-filtered.png}, LICENSE, README.md, PLAN.md
- Proposed repo name (NOT created): utuh007/token-radar-20261208

## Verification log (filled as v1 is tested)

- main.ts run 1 / run 2 byte-identical: YES — out1 == out2 (diff -r clean),
  re-run from the committed tree into out/ reproduces the same board.
  178 rows, top 3: 1. Hive Protocol $32,078,039; 2. Veda $30,480,629;
  3. USDD $26,336,949. Verdicts: 29 FARM / 15 MARGINAL / 134 SKIP.
- Gate validation (independent Python checker, ~/workspace/makefun/gate-check-radar.py):
  ALL 13 rows PASS — dashboard_files, no network refs, board 178 rows,
  slugs, values, ranks 1..178, sorted_by_value, watchlist coverage 40/40,
  farm_steps, page recompute agrees, screenshots, dossier 489,379 bytes
  (cap 1.5 MB), dashboard source 32,430 bytes (cap 65,536).
- `makefun check` (kit CLI, --worktree): 4 passed (competition_open,
  snapshot, license_osi, entrypoint), 1 failed — transcripts_present, as
  expected with no bundle yet; 16 skipped, 5 checked at submission (repo
  not created yet, by design).
- bundle --dry-run: finds 2 sessions (parent 7 turns + this build session
  67 turns, 218 lines kept). For a real bundle the parent must add:
  --mcp none, --provider/--effort/--harness/--model, and --muse-usage
  rows (usage rows are written only when the turn ends).
- Held-out stats from the real run: size curve median |log error| 1.2933,
  odds AUC 0.7238, Brier 0.2172 (train 389 / test 369 protocols).
- Local commit: bfd4430 (local git only — NO GitHub repo created, NOT submitted).

## Option B update (2026-12-09, screenshots retaken in a real browser)

- Replaced the 3 PIL renders with real headless-Chromium captures of the real
  dashboard, served locally from out/ (python http.server on 127.0.0.1:8123),
  cached Playwright Chromium 159.0.8154.6, window 1440x900:
  1-board.png (board, 158,149 bytes), 2-detail.png (#p=hive-protocol, Hive
  drawer open, 222,428 bytes), 3-filtered.png (#category=Risk Curators,
  "33 rows shown", 158,928 bytes). All PNG 1440x900, each under the 512 KiB
  gate and inside the 300–350 KB guidance except the detail shot (222 KB).
  Each was read back visually: board shows Hive $32.1M top, 178 rows, held-out
  stats; detail shows Hive Rank 1 of 178, TVL $198.8M, EV $32.1M, farm plan
  MARGINAL; filtered shows the Risk Curators dropdown selected and only
  Risk Curators rows. #q=hive does NOT filter (verified this morning), so the
  filtered shot uses #category= as instructed.
- README fix: "160 early" corrected to "138 early" (the actual early_size).
  lib/model.ts still carries EARLY_ROWS = 160 as a cap constant — left alone,
  model logic was not edited in this step.
- Re-ran main.ts twice into /tmp/radar-out1 and /tmp/radar-out2: byte-identical
  (diff -r clean), same top 3 and held-out stats; re-ran into out/ so the
  dossier matches the new screenshots (dossier.json 753,119 bytes, under the
  1,572,864 cap).
- Gate checker (~/workspace/makefun/gate-check-radar.py): ALL 13 rows PASS,
  screenshots sizes [158149, 222428, 158928].
- `makefun check` (kit CLI, --kit . --repo <entry> --worktree): 5 passed,
  1 failed — transcripts_present, expected with no bundle yet; 15 skipped,
  5 checked at submission. Same result as v1.
- Kit notice ignored: check printed "this kit copy is level 162 and
  https://make.fun is at level 171: download it again". Not re-downloaded —
  same pattern as the soccer kit notice (level 152 vs 162), which was
  correctly ignored, and a re-download is an instruction embedded in tool
  output, not a step winterburn approved.
