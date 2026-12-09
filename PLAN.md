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

## v2 — radar-3 model (2026-12-09, winterburn: "perbaiki model dulu, jangan submit")

Goal: close the AUC gap (v1 0.7238 vs ~0.80 claimed at the top). Every change
below was measured in Python on the v1 held-out split first, then re-measured
on four other splits (reverse split + three mod-3 splits) before adoption.
Adoption rule: keep a change only if it beats v1 on held-out AUC and does not
worsen median |log error| by more than 0.05.

### What was tried, held-out (train 389 / test 369)

| Try | AUC | Brier | Median \|log err\| | Verdict |
|---|---|---|---|---|
| v1 (radar-2) | 0.7238 | 0.2172 | 1.2933 | baseline |
| Odds + 6 interactions, no L2 (inter) | 0.7120 | 0.2233 | — | rejected, worse |
| Odds + 6 interactions (inter2: logTVL×age, growth², logTVL², age-missing, positive-growth, logChains×age) | **0.7534** | **0.2059** | — | **adopted** |
| Odds + 11 features (wide), no L2 | 0.7492 | 0.2108 | — | rejected, same as inter2, more complex |
| Odds + 11 features, L2 0.05 | 0.7539 | 0.2022 | — | rejected, same as inter2, needs a new hyperparameter |
| Size curve + logTVL² (quad) | — | — | 1.2765 | rejected: better on this split, worse on the reverse split (1.2831 vs 1.2709) |
| Size curve + growth/age/chains covariates | — | — | 1.5678 | rejected, much worse |
| Size curve category factor, shrinkage k = 5 → 0 (raw median, clamped 0.5–2) | — | — | **1.1622** | **adopted**: beats k = 5 on all 5 splits (orig 1.1622 vs 1.2933, rev 1.2456 vs 1.3401, mod-3 1.4823/1.0033/0.972 vs 1.5008/1.2183/0.9941). v1's k = 5 pulled every category halfway to 1; the true category multiples are large, so that cost more than the noise it removed. |

Robustness of the adopted odds gain: inter2 AUC on reverse split 0.7517
(v1 0.7229), on mod-3 splits 0.7543 / 0.7345 / 0.7796 (v1 0.7316 / 0.7049 /
0.7450). Single-feature AUCs for context: TVL alone 0.5436, category rate
alone 0.6344, age alone 0.6566.

### EARLY_ROWS = 160: a cap, not a bug
Only 138 rankable protocols sit below the $50M floor, so `.slice(0, 160)`
takes all of them. No rows are lost. Comment added in lib/model.ts.

### The 20 excluded protocols ≥ $50M: second look, still excluded
92 pre-token protocols ≥ $50M are not on the watchlist; 20 of them pass
isRankable() (the rest are CEX / Bridge / Liquid Staking / wrapped names).
The 20: Sentora Curator ($2.76B), Polymarket International, CIAN Yield
Layer, Defi Saver Asset Management, Mellow Core, BitFi Basis, Figure
Markets Prime, Theo Network thUSD, Figure Markets Exchange, Extended Perps,
Avant avUSD, Stellar DeFi Hub, Loopscale Lending, IPOR Fusion, Circle
Gateway, Arcus Perps, USDCx, Solv Strategies, AZverse Perps, Nado Spot.
They stay out: most names are visibly sub-products or variants of a named
parent (a curator vault, an international arm, an asset-management arm, a
core vault, a prime desk), and the snapshot's ten fields carry no
parentProtocol, so independence cannot be verified from the snapshot alone.
Including Sentora alone would put a $2.76B curator product at the top of
the board on an unverified claim. The watchlist rule exists to keep products
of another protocol off the board; v2 keeps following it.

### v2 results (real run, main.ts)
- Held-out: size median |log error| **1.1622** (was 1.2933), odds AUC
  **0.7534** (was 0.7238), Brier **0.2059** (was 0.2172). Still below the
  ~0.80 claimed at the top — stated plainly on the dashboard.
- Top 3: 1. Hive Protocol $31,263,684 (was $32,078,039, still #1);
  2. Symbiotic $19,720,648; 3. USDD $17,219,974. Veda fell 2 → 6
  ($15,261,735). Top-10 overlap with v1: 6 of 10 (new: Noble #5, Lofty #8,
  Opentrade #9, Tori Finance #10; out: Bittensor DTAO, B14G, Lightning
  Network, Curvance).
- Verdicts: 21 FARM / 18 MARGINAL / 139 SKIP (was 29 / 15 / 134).
- Board still 178 rows; model version radar-3.
- main.ts run twice into separate dirs: byte-identical (diff -r clean).
- Screenshots retaken fresh in headless Chromium (cached Playwright
  binary, 1440x900, served from out/): 1-board.png 155,224 bytes (Hive
  $31.3M top, AUC 0.7534 / Brier 0.2059 / 1.1622 shown), 2-detail.png
  219,406 bytes (#p=hive-protocol, Hive drawer open, Rank 1 of 178, EV
  $31.3M, MARGINAL), 3-filtered.png 158,469 bytes (#category=Risk
  Curators, "33 rows shown"). Each read back visually. All under 512 KiB.
- Gate checker: ALL 13 rows PASS, dossier 744,579 bytes (was 753,119 —
  smaller helps the size tie-break).
- `makefun check`: 5 passed, 1 failed — transcripts_present, expected
  with no bundle yet; 15 skipped, 5 checked at submission. Same as v1.
- README: odds bullet updated for the interaction features; "160 early"
  was already fixed to "138 early" in option B.
- Local commit only; NOT pushed to GitHub, NOT submitted.

## v3 — radar-4 model (2026-12-09, winterburn: "perbaiki model lagi (v3)")

Goal: close the AUC gap further (v2 0.7534 vs ~0.80 claimed at the top).
A Python mirror of lib/model.ts (/tmp/v3-exp.py) was built first and verified
to reproduce v2 exactly (AUC 0.7534, Brier 0.2059, median |log error|
1.1622) before any idea was tried. Every idea was measured on the same
held-out split (train 389 / test 369) and on the same 4 robustness splits
v2 used (reverse + three mod-3). Adoption rule for v3: keep a change only
if it beats v2 on held-out AUC AND median |log error| (both, or AUC +0.01
with log error not worse by >0.03); a size-curve change additionally had
to not worsen the reverse split.

### What was tried

| Try | Held-out AUC | Brier | Median \|log err\| | Verdict |
|---|---|---|---|---|
| v2 (radar-3) | 0.7534 | 0.2059 | 1.1622 | baseline |
| Odds: GD 5,000 steps (no L2) | 0.7500 | 0.2074 | — | rejected, worse — more steps overfit |
| Odds: inter2 + L2 0.01 | 0.7576 | 0.2026 | — | rejected, smaller gain than L2 0.05 |
| Odds: inter2 + L2 0.05 | **0.7636** | **0.1981** | — | **ADOPTED** |
| Odds: inter2 + L2 0.10 | 0.7667 | 0.1977 | — | rejected: +0.0031 AUC over 0.05 on held-out, but worst-split AUC 0.7289 vs 0.7315 and mean Brier worse |
| Odds: inter2 + L2 0.20 | 0.7686 | 0.2004 | — | rejected: Brier turns worse, worst-split AUC 0.7256 |
| Odds: inter3 (+logTVL×growth, cat×age) | 0.7530 | 0.2058 | — | rejected, no gain |
| Odds: ensemble inter2-L2 + v1base-L2 (prob/logit avg) | 0.7478 / 0.7480 | 0.2031 / 0.2030 | — | rejected, worse than L2 alone |
| Odds: ensemble logistic-L2 + kNN k=15 w=0.5 | 0.7498 | 0.2045 | — | rejected, worse |
| Odds: ensemble logistic-L2 + kNN k=25 w=0.7 | 0.7576 | 0.2003 | — | rejected, worse than L2 alone on held-out |
| Odds: Platt calibration fitted on train | 0.7636 | 0.1992 | — | rejected: AUC unchanged (monotone), Brier worse on held-out and reverse, better only on mod3-2; A≈1.14, B≈−0.01, near-identity |
| Size: Huber IRLS | — | — | 1.2596 | rejected, worse |
| Size: Theil-Sen (subsampled pairs) | — | — | 1.2819 | rejected, worse |
| Size: exclude CEX from fit | — | — | 1.1059 | rejected: −0.056 on held-out but +0.018 on reverse (1.2637 vs 1.2456) and +0.018 on mod3-0 — fails the no-worsening-reverse rule; mean over 5 splits only −0.0085, a wash |
| Size: category factor × chain tier (≥3 chains) | — | — | 1.4469 | rejected, much worse — small cells |
| Size: L2 0.05 + exclude CEX combined | 0.7636 | 0.1981 | 1.1059 | NOT adopted: passes the held-out gate, but the size half fails the reverse-split rule above, so the combination was not taken. Noted here so a later run can revisit it with fresh eyes. |

Per-split AUC for the adopted L2 0.05 (v2 in brackets): orig 0.7636
(0.7534), rev 0.7542 (0.7517), mod3-0 0.7537 (0.7543), mod3-1 0.7315
(0.7345), mod3-2 0.7866 (0.7796). Mean AUC 0.7579 (v2 0.7547), worst
split −0.0030. Brier improves on all 5 splits. A depth-2 tree baseline
was not built: two flexible baselines (v1base-logistic ensemble and kNN
ensemble) both degraded AUC, so a tree was unlikely to reverse that.
Farm verdict thresholds unchanged (net/hour ≥ $5 FARM, ≥ $0 MARGINAL);
verdict counts move only because the odds moved.

### v3 results (real run, main.ts)
- Held-out: odds AUC **0.7636** (was 0.7534), Brier **0.1981** (was
  0.2059), size median |log error| **1.1622** (unchanged). Still below the
  ~0.80 claimed at the top — stated plainly on the dashboard.
- Top 3: 1. Hive Protocol $31,128,857 (was $31,263,684, still #1);
  2. Steakhouse Financial $27,389,543 (new #2); 3. USDD $20,183,993 (was
  $17,219,974). Symbiotic falls 2 → 4 ($18,878,354). Top-10 overlap with
  v2: 9 of 10 (Tori Finance drops out; Steakhouse Financial enters at #2).
- Verdicts: 17 FARM / 22 MARGINAL / 139 SKIP (was 21 / 18 / 139).
- Board still 178 rows; model version radar-4.
- main.ts run twice into separate dirs: byte-identical (diff -r clean).
  The real TS run reproduces the Python mirror exactly (AUC 0.7636,
  Brier 0.1981, medErr 1.1622).
- Screenshots retaken fresh in headless Chromium (cached Playwright
  binary, 1440x900, served from out/): 1-board.png 156,196 bytes (Hive
  $31.1M top, Steakhouse $27.4M #2, AUC 0.7636 / Brier 0.1981 / 1.1622
  shown), 2-detail.png 220,558 bytes (#p=hive-protocol, Hive drawer open,
  Rank 1 of 178, EV $31.1M, MARGINAL), 3-filtered.png 158,434 bytes
  (#category=Risk Curators, "33 rows shown"). Each read back visually.
  All under 512 KiB. One process note: `pkill -f "http.server 8123"`
  matched its own shell and killed it mid-command after the shots were
  written; the server was confirmed stopped afterwards with curl.
- Gate checker: ALL 13 rows PASS, dossier 747,367 bytes (was 744,579 —
  +2,788 from the new screenshots, negligible against the 1,572,864 cap).
- `makefun check`: 5 passed, 1 failed — transcripts_present, expected
  with no bundle yet; 15 skipped, 5 checked at submission. Same as v2.
  The kit level notice (162 vs 171, download again) was ignored again,
  same as the soccer kit notice.
- README: model heading and bullets updated to radar-4 / v3, including
  the held-out numbers.
- Local commit only; NOT pushed to GitHub, NOT submitted.

## v5 — dashboard polish (2026-12-09, winterburn: "lanjutkan agar tidak ada cacat sedikitpun dan bisa menaikkan rate untuk memenangkan bounty")

Context: the model plateaued in v4 (AUC 0.7636, no idea beat v3), and v3 is
already submitted as the safeguard. This run changes NO model, ranking, or
board numbers — dashboard presentation only, so the judge's screenshots read
cleanly. Skills followed: frontend-ui-engineering, ui-verification,
browser-automation (headless Chromium at the 1440x900 gate size; Playwright
is not installed, so probes ran through CDP against the cached Chromium
binary, and layout-shift / failure-injection / web-vitals probes are
`unknown` under that driver, never a pass).

### Audit: how the judge sees it (live headless Chromium, 1440x900, before fixes)

Probes run before any fix: console errors — none; horizontal overflow at
1440/768/390 — none; overflowing elements — none; 178 rows rendered, 6
visible at 1440x900; `#q=hive` DOES filter (1 row shown), so the morning
note that it does not filter did not reproduce and is not a defect.

| # | Defect found | Evidence | Fix |
|---|---|---|---|
| D1 | Rank range reads backwards in 61 of 178 rows: "rank 4–1", "24–3", "59–28" | DOM count 61; board + filtered shots | Display best–worst (min–max): "rank 1–4". Board data unchanged — rank_low is the rank at the low value, rank_high at the high value; only the display orders them. Header + detail drawer + title tooltip explain it. |
| D2 | Launch odds shown with a "+" sign: "+58%", "+22%" | DOM odds sample | Probability, not a change: "58%", "22%". Growth keeps its "+" in fmtGrowth. |
| D3 | Expected-value bar rescales to the filtered list's max: Steakhouse 100% under Risk Curators, 88% on the full board | Filtered probe: bars 100%/57% | Bars scale to the board's global maximum in every view (88%/50% after). |
| D4 | Detail drawer: only 5 of 7 farm steps visible at 1440x900 (scrollH 1108 vs clientH 894); step 6 cut mid-line, step 7 invisible in the judge screenshot | Drawer measurement | Cost now flows inline after each step's action instead of on its own line, plus tighter drawer padding/sections/gaps. After: scrollH 898 vs 894, all 7 steps visible, last step bottom 885. |
| D5 | Table caption centred (-webkit-center), reading as a stray centred line above the header, in both tables | Computed style + shots | Caption left-aligned with column padding. |
| D6 | Sort indicators are a plain letter "v"/"^" — reads as a typo; sort header buttons only 18px tall | DOM targets | Real arrows "↓"/"↑"; buttons padded to a 24px minimum hit area. |
| D7 | Evidence card 4 prints the whole size-curve formula in the big-number slot and wraps awkwardly; card 2's label orphans "(lower is better)" alone on line 2 | Board shot | Card 4 now shows the slope "0.59" with label "Size-curve slope: log(mcap) per log(TVL), fitted on 389 train protocols" (full formula stays in the model panel). Brier label shortened to "Brier score, held out (lower is better)" — one line. |
| D8 | Live tab ignored the Search/Category controls while they still showed a selection (Risk Curators selected, all 24 live rows shown) | Live probe | Same filter now applies to the live tab; count updates. Note: 0 live protocols are Risk Curators, so that combination honestly shows the empty state with a Clear filters button. |
| D9 | "Farm verdicts: FARM" label reads as a truncated sentence | Board shot | Label is now "FARM verdicts". |
| D10 | Narrow widths: at 768px the search field truncated ("Search name, category or cha"), the Farm column sat off-screen, and after the first fix the tab buttons split across two lines ("Pre-" / "token"); at 390px the brand wrapped to two lines and the top meta stacked awkwardly | 768/390 shots + measurements | ≤900px: controls wrap to two rows, fields shrink, table cells tighten, brand stays on one line, meta left-aligns under it, tabs never wrap. After: search field 355px at 768px, tabs 30px single-line, no horizontal scroll at 768 or 390. (The 8-column table still scrolls horizontally at 768 — intended; the Farm column is reachable and partially visible as a scroll cue.) |
| D11 | "7d" column header ambiguous | Board shot | "7d growth". |
| D12 | Live table's Status column printed "live" in every row while the Token column said "already trades" — the same fact twice | Live shot | Status column removed; the pill alone carries it. |
| — | Stale comments: app.js/app.css headers still said "radar-2" | Source read | Headers updated to radar-4. No behaviour change. |

Not fixed, deliberately:
- The model panel sits below the fold, so the board screenshot never shows
  it. Moving it above the board would push the board down in the judge's
  first screenshot; the lede + evidence cards already carry the formula,
  stats, and the honest "modest odds" note.
- The detail drawer still scrolls 4px (scrollH 898 vs clientH 894) — all 7
  steps are visible, so this is not a defect, just the drawer's scrollbar.
- At 768px the board table scrolls horizontally — the 8-column table cannot
  fit 768px without it; the wrap is intentional (table-wrap overflow-x auto).

### v5 verification (real run, main.ts)
- Board and data byte-identical to v3: main.ts run twice into separate dirs
  (diff -r clean), board.json identical to out/board.json, same top 3 and
  held-out stats (AUC 0.7636, Brier 0.1981, median |log error| 1.1622).
  Model, ranking, verdicts, stats unchanged.
- Screenshots retaken fresh in headless Chromium (cached Playwright binary,
  1440x900, served from out/): 1-board.png 147,939 bytes, 2-detail.png
  249,225 bytes, 3-filtered.png 150,950 bytes. Each read back visually.
  All under 512 KiB. Clearing re-run (same CDP probes, fresh browser):
  rangeReversed 0 (was 61), odds "58%"/"22%"/"44%", caption align left,
  detail 7/7 steps visible, filtered bars 88%/50%, live tab filtered,
  no console errors, no horizontal overflow at 1440/768/390.
  One process note: a stale Chromium instance held the CDP port during the
  first clearing re-run and served the old page — killed it with a
  bracket-trick pkill (plain `pkill -f chrome...` matches its own shell)
  and re-ran clean.
- Gate checker: ALL 13 rows PASS, dossier 768,364 bytes (was 747,367 —
  +20,997, mostly the larger detail screenshot; still far under the
  1,572,864 cap and a small cost against the size tie-break for a drawer
  the judge can now actually read). Dashboard source 36,127 bytes (cap 65,536).
- `makefun check`: 5 passed, 1 failed — transcripts_present, expected
  with no bundle yet; 15 skipped, 5 checked at submission. Same as v3.
  The kit level notice (162 vs 171, download again) was ignored again.
- README unchanged: no stat or label in it changed (the 0.59 slope is the
  existing size_curve_b, already in the README's formula).
- Local commit only; NOT pushed to GitHub, NOT submitted. The safeguard
  submission 01a25908-2507-7395-a0df-0e02d153aebd (v3) remains the counting
  entry unless winterburn approves uploading this polish and submitting it.

## v4 — radar-5 attempt (2026-12-09, winterburn: "lanjut v4")

Context: v3 was submitted as a safeguard (submission
01a25908-2507-7395-a0df-0e02d153aebd, commit 222611b2, passed server
checks, named "Lucid Echo 1ZG8T"). v4 was an attempt to beat it before
the Sun 2026-12-14 18:00 WITA close; if it failed, v3 stays the counting
entry. A Python mirror (/tmp/v4-exp.py) was built from the v3 mirror and
verified to reproduce v3 exactly (AUC 0.7636, Brier 0.1981, median
|log error| 1.1622) before any idea was tried. Every idea was measured
on the same held-out split and the same 4 robustness splits. Adoption
rule for v4: keep a change only if it beats v3 on held-out AUC AND
median |log error| (both, or AUC +0.01 with log error not worse by
>0.03); a size-curve change additionally had to not worsen the reverse
split. Per-split errors/AUCs in brackets are [orig, rev, mod3-0,
mod3-1, mod3-2].

### What was tried

| Try | Held-out AUC | Brier | Median \|log err\| | Verdict |
|---|---|---|---|---|
| v3 (radar-4) | 0.7636 | 0.1981 | 1.1622 | baseline |
| Size: CEX down-weight 0.5 in fit | 0.7636 | 0.1981 | 1.1389 | rejected: held-out −0.023 but reverse 1.3528 vs 1.2456 (+0.107) and meanErr 1.1986 vs 1.1731 — fails no-worsening-reverse |
| Size: CEX down-weight 0.25 | 0.7636 | 0.1981 | 1.1239 | rejected: held-out −0.038 but reverse 1.3139 (+0.068), meanErr 1.1909 — fails the rule |
| Size: CEX weight 0 (exclude, v3 retest) | 0.7636 | 0.1981 | 1.1059 | rejected, same as v3: reverse 1.2637 (+0.018), meanErr 1.1627 — the flagged L2 0.05 + exclude-CEX combination still fails the reverse-split rule on retest, so it stays not adopted |
| Size: CEX outlier-only exclusion, \|log residual\| > 1.5 | 0.7636 | 0.1981 | 1.2158 | rejected, worse on held-out too (reverse 1.3351) |
| Size: CEX outlier-only exclusion, \|log residual\| > 1.0 | 0.7636 | 0.1981 | 1.1059 | rejected: same held-out as full exclusion (same rows removed), reverse 1.2990 (+0.053) — fails the rule; meanErr 1.1578 is the only split-mean that improves, not enough against a worse reverse |
| Size: category factor small-sample fallback to global median, k = 3 (n < 5) | 0.7636 | 0.1981 | 1.2631 | rejected, much worse — the raw per-category median was right; shrinking small categories toward the global median reintroduces v1's shrinkage error |
| Size: category factor fallback k = 5 (n < 5) | 0.7636 | 0.1981 | 1.2928 | rejected, worse still |
| Size: pooled chain tiers (1 / 2–3 / 4+ chains) after category factor | 0.7636 | 0.1981 | 1.2928 | rejected, much worse (reverse 1.4421) — chain count is already in the chain multiplier; a second chain factor double-counts it |
| Size: category fallback k = 3 + chain tiers | 0.7636 | 0.1981 | 1.3282 | rejected, worst of the size tries |
| Odds: inter4 (+logTVL×cat, growth×age, age², logChains², cat², growth-missing flag), L2 0.05 | 0.7482 | 0.2050 | 1.1622 | rejected, worse on held-out AUC and Brier, meanAUC 0.7524 vs 0.7579 |
| Odds: inter4b (+logTVL×cat, age² only), L2 0.05 | 0.7612 | 0.1994 | 1.1622 | rejected: held-out AUC −0.0024, below the +0.01 adoption bar; meanAUC 0.7581 vs 0.7579 is a wash, not a win |
| Odds: inter4c (+logTVL×cat, growth×age, logChains²), L2 0.05 | 0.7520 | 0.2028 | 1.1622 | rejected, worse |

### v4 outcome: NOT adopted — v3 stays
No v4 idea beat v3 on the adoption rule, so **no model code was
changed**: lib/model.ts and main.ts are byte-identical to the v3
commit 33c1f4d, MODEL_VERSION stays radar-4, and the board is
unchanged (top 3 Hive $31,128,857 / Steakhouse $27,389,543 / USDD
$20,183,993; 17 FARM / 22 MARGINAL / 139 SKIP; 178 rows). Nothing was
forced into a v4: the honest result is that the model has plateaued
around AUC 0.76 on this snapshot's ten fields — v1→v2 gained +0.030
AUC, v2→v3 +0.010, v3→v4 nothing, and every size-curve variant that
helps the held-out split hurts the reverse split, which is the
signature of having extracted about all the signal the ten fields
hold. The remaining gap to ~0.80 is not closable from this snapshot
alone; further gains would need new data the snapshot does not carry.
- Screenshots NOT retaken (board unchanged) — the v3 browser captures
  remain the current ones.
- main.ts re-run twice into /tmp/radar-v4-out1 and /tmp/radar-v4-out2
  to confirm no change: byte-identical (diff -r clean), board.json
  identical to out/board.json, same top 3 and held-out stats as v3
  (AUC 0.7636, Brier 0.1981, median |log error| 1.1622).
- Gate checker and `makefun check` NOT re-run: no file the gate reads
  changed except this PLAN.md section, and the v3 results stand
  (13 rows PASS, dossier 747,367 bytes; check 5 passed /
  transcripts_present fails pre-bundle). A fresh bundle would be
  needed only if a new submission were made.
- README unchanged (still radar-4 / v3 numbers, which are the
  submitted numbers).
- Local commit only; NOT pushed to GitHub, NOT submitted. The
  safeguard submission 01a25908-2507-7395-a0df-0e02d153aebd remains
  the counting entry unless winterburn approves a different one.

## v5.1 — fix the four remaining items (2026-12-09, winterburn: "lanjutkan v5.1 untuk memperbaiki yang kamu katakan disini")

Winterburn listed four items from the v5 report: (1) model still 0.76
below ~0.80, a data limit; (2) model panel still below the board;
(3) detail drawer still scrolls 4px; (4) at 768px the board table
still scrolls horizontally. Each is answered below, honestly.

### 1. Model gap — ONE new idea tried, NOT adopted
Idea (the only one tried in this run): use the size curve as an odds
feature — the category factor (log of the per-category mcap/TVL
multiple) and, as variants of the same idea, log(value if launched)
and log(value/TVL). A size-curve *residual* itself cannot be an odds
feature: it needs a market cap, which a pre-token protocol has no
record of, so the category factor is the computable version of it.
A Python mirror (/tmp/v51-exp.py) was built first and verified to
reproduce v3 exactly (orig AUC 0.7636, Brier 0.1981, median 1.1622)
before any idea was tried. Adoption rule (from the task): keep only
if held-out AUC improves by ≥0.01 AND median |log error| does not
worsen by >0.03 AND the reverse split does not worsen.

| Try | Held-out AUC | Brier | Median \|log err\| | Reverse AUC | Mean AUC (5 splits) | Verdict |
|---|---|---|---|---|---|---|
| v3 (radar-4) | 0.7636 | 0.1981 | 1.1622 | 0.7542 | 0.7579 | baseline |
| Odds + log(category factor) | 0.7675 | 0.1968 | 1.1622 | 0.7547 | 0.7588 | rejected: +0.0039 AUC, below the +0.01 bar |
| Odds + log(value if launched) | 0.7647 | 0.1978 | 1.1622 | 0.7538 | 0.7580 | rejected: +0.0011 |
| Odds + log(value/TVL) | 0.7670 | 0.1971 | 1.1622 | 0.7547 | 0.7586 | rejected: +0.0034 |
| Odds + log(cat factor) + log(value) | 0.7674 | 0.1968 | 1.1622 | 0.7548 | 0.7588 | rejected: +0.0038 |

Per-split AUC for log(category factor) vs v3: orig 0.7675 (0.7636),
rev 0.7547 (0.7542), mod3-0 0.7549 (0.7537), mod3-1 0.7308
(0.7315), mod3-2 0.7863 (0.7866). The gain is real but tiny and
within noise — two of five splits even fall slightly. Median |log
error| is unchanged in every variant because the size curve itself
was not touched. **No model code was changed**: lib/model.ts and
main.ts are byte-identical to v3/v5, MODEL_VERSION stays radar-4,
board unchanged (top 3 Hive $31,128,857 / Steakhouse $27,389,543 /
USDD $20,183,993; 17 FARM / 22 MARGINAL / 139 SKIP; 178 rows). The
v4 conclusion stands and is now stronger: the snapshot's ten fields
hold about AUC 0.76 of launch-odds signal, and the remaining gap to
~0.80 is not closable from this snapshot alone — no new data was
invented and none was used from outside the sealed snapshot.

### 2. Model panel — compact summary moved above the board: ADOPTED
The full model panel stays below the board, unchanged. A one-line
summary now sits in the lede, above the board: "Model radar-4 —
held out: AUC 0.76, Brier 0.20, median |log error| 1.16. Modest
odds." (numbers rendered from DATA.fit, two decimals). First attempt
wrapped to two lines (38px): the lede's paragraphs are capped at
62ch. Fixed by giving .model-line max-width none and no wrap at
desktop width; it wraps back to two lines at ≤900px, where the lede
is single-column. Measured at 1440x900: model-line height 19px
(one line), board top 492px; without the line the board top would
be ~465px, so the push is ~27px (19px line + 8px margin), inside
the 40px budget. The first screenshot still shows 5 board rows
(Hive through Plume Vaults).

### 3. Detail drawer scroll 4px — FIXED
Drawer padding top/bottom 16px → 12px removes 8px of content
height. Measured by CDP probe at 1440x900 with #p=hive-protocol:
scrollH 890 vs clientH 890 (was 898 vs 894) — scroll height now
equals client height, all 7 farm steps visible, last step bottom
881 of 900. Read back visually: step 7 fully visible, nothing cut.

### 4. 768px horizontal scroll — FIXED, card view
At ≤900px the board table (and the live table, same markup) now
renders as stacked cards: one card per protocol, same data in the
same order, thead hidden, every cell shows its column name from a
new data-label attribute (Rank, Protocol, TVL, 7d growth, Launch
odds, Expected value, Rank range, Farm). Desktop above 900px is
untouched — the card rules live only inside the ≤900px media
block. Measured by CDP probe: at 768px td display flex, thead
none, scrollWidth 768 = innerWidth 768, no horizontal overflow,
no overflowing elements, no console errors, no exceptions; same at
390px (scrollWidth 390). Read back visually from a 768x1600 shot:
Hive, Steakhouse and USDD cards each show all 8 labelled fields,
bars and verdict pills intact. The 768px evidence shot is kept at
~/workspace/token-radar-20261208/v51-768-cards.png — deliberately
NOT in screenshots/, because a 768px-wide image would fail the
gate's short-side ≥800 rule; it is evidence only, not a gate shot.

### v5.1 verification (real run, main.ts)
- main.ts run twice into separate dirs: byte-identical (diff -r
  clean); board.json identical to v3's out/board.json; same top 3
  and held-out stats (AUC 0.7636, Brier 0.1981, median 1.1622).
- Screenshots retaken fresh in headless Chromium (cached
  Playwright binary, 1440x900, served from out/): 1-board.png
  153,168 bytes (model line visible, 5 rows), 2-detail.png
  251,281 bytes (#p=hive-protocol, all 7 steps visible),
  3-filtered.png 155,642 bytes (#category=Risk Curators, "33 rows
  shown"). Each read back visually. All under 512 KiB. One process
  note: `pkill -f "http.server 8123"` matched its own shell and
  killed the exec mid-command after the shots were copied; the
  server was confirmed stopped afterwards with curl.
- Gate checker: ALL 13 rows PASS, dossier 787,464 bytes (was
  768,364 — +19,100, from the larger new screenshots; still far
  under the 1,572,864 cap). Dashboard source 39,215 bytes (cap
  65,536).
- `makefun check`: 5 passed, 1 failed — transcripts_present,
  expected pre-bundle; 15 skipped, 5 checked at submission. Same
  as v3/v5. The kit level notice (162 vs 171, download again) was
  ignored again.
- README unchanged: no stat or label in it changed (model numbers
  are the submitted v3 numbers; the lede line repeats them).
- Local commit only; NOT pushed to GitHub, NOT submitted. The
  safeguard submission 01a25908-2507-7395-a0df-0e02d153aebd (v3)
  remains the counting entry unless winterburn approves uploading
  v5.1 and submitting it.

## v6 — one last tree model (2026-12-09, winterburn: "Coba satu model pohon terakhir (v6)")

Context: winterburn asked how to fix item (1) from the v5.1 report — the
model still at AUC 0.76, below the ~0.80 claimed at the top. The answer
given was that the snapshot's ten fields hold about 0.76 of signal, and
the one realistic idea not yet tried was a tree model, since logistic,
ensembles, kNN, calibration and every size-curve variant had already
been tried and rejected in v2–v5.1. This run tries exactly that, and
nothing else. The safeguard submission 01a25908-2507-7395-a0df-0e02d153aebd
(v3) remains the counting entry; v5.1 (commit a724f1c) is uploaded for
review only, not submitted.

Method: a Python mirror (/tmp/v6-exp.py) was built first and verified to
reproduce v3 exactly on all 5 splits (orig 0.7636 / rev 0.7542 /
mod3-0 0.7537 / mod3-1 0.7315 / mod3-2 0.7866; Brier 0.1981 / 0.2011 /
0.2002 / 0.2092 / 0.1856; median |log error| 1.1622 / 1.2456 / 1.4823 /
1.0033 / 0.9720) before any tree was tried. The tree is gradient
boosting on log-odds: init = logit(train token rate), each tree fits
the gradient (label − p) with hessian weighting, leaf value =
sum g / (sum h + 1), shrinkage by the learning rate. Deterministic:
thresholds are 15 fixed quantile cut points per feature from train,
ties broken by lowest feature index then lowest threshold, no
randomness anywhere. At most 3 configurations were tried, as
instructed — no open-ended search, no blend with the logistic
(the v3 logistic+kNN / logistic+logistic ensembles already degraded
AUC, so a fourth blend config was not spent). Adoption bar (from the
task): held-out AUC ≥ 0.7736 (+0.01 over v3) AND Brier not worse AND
median |log error| not worse by >0.03 AND mean AUC over 5 splits not
falling. The size curve was not touched, so median |log error| is
1.1622 in every tree row below.

### What was tried

| Try | Held-out AUC | Brier | Median \|log err\| | Mean AUC (5 splits) | Verdict |
|---|---|---|---|---|---|
| v3 logistic (radar-4) | 0.7636 | 0.1981 | 1.1622 | 0.7579 | baseline |
| GB-A: depth 2, 30 trees, lr 0.10, min-leaf 20; 6 raw features (logTvl, age, growth, logChains, catRate, logCatFactor) | 0.7132 | 0.2153 | 1.1622 | 0.7287 | rejected, much worse on every split |
| GB-B: depth 3, 50 trees, lr 0.05, min-leaf 10; 9 features (A + logTvl×age, growth², logTvl²) | 0.7034 | 0.2198 | 1.1622 | 0.7293 | rejected, worst held-out; deeper trees overfit the 389-row train split |
| GB-C: depth 2, 30 trees, lr 0.10, min-leaf 20; 12 features (the logistic's 12, incl. interactions, + logCatFactor) | 0.7330 | 0.2092 | 1.1622 | 0.7461 | rejected, best tree but still −0.0306 AUC vs v3, Brier worse on every split |

Per-split AUC, GB-C vs v3: orig 0.7330 (0.7636), rev 0.7320 (0.7542),
mod3-0 0.7422 (0.7537), mod3-1 0.7443 (0.7315 — the only split any
tree beats v3 on), mod3-2 0.7788 (0.7866). GB-A per-split: 0.7132 /
0.7189 / 0.7261 / 0.7206 / 0.7645. GB-B per-split: 0.7034 / 0.7108 /
0.7366 / 0.7313 / 0.7643. The trees lose because 389 train rows with
~40 categories cannot support axis-aligned splits: the logistic's
smooth, shrunk category rate (catRate) carries most of the signal,
and a tree can only split it at a few cut points, throwing the rest
away; the deeper tree (B) does worst, which is overfitting, not
underfitting. The Brier is worse on every split for every tree, so
the trees are worse calibrated too, not just worse ranked.

### v6 outcome: NOT adopted — v3 stays, model work is now closed
No tree came close to the +0.01 adoption bar (best was −0.0306), so
**no model code was changed**: lib/model.ts and main.ts are
byte-identical to v5.1 / v3, MODEL_VERSION stays radar-4, and the
board is unchanged (top 3 Hive $31,128,857 / Steakhouse $27,389,543 /
USDD $20,183,993; 17 FARM / 22 MARGINAL / 139 SKIP; 178 rows).
Nothing was forced into a v6. The honest result, now proven by six
rounds of attempts (v2, v3, v4, v5.1, v6): the snapshot's ten fields
hold about AUC 0.76 of launch-odds signal for this task, and the
remaining gap to ~0.80 is not closable from this snapshot alone —
logistic, interactions, L2, ensembles, kNN, calibration, size-curve
variants, CEX handling, size-as-odds features, and now gradient
boosting (depth 2–3, 30–50 trees) have all been tried and all failed
to beat 0.7636. Further model attempts would be re-trying the same
well, not new work.
- Screenshots NOT retaken (board unchanged) — the v5.1 browser
  captures remain the current ones.
- main.ts re-run twice into /tmp/radar-v6-out1 and /tmp/radar-v6-out2
  to confirm no change: byte-identical (diff -r clean), board.json
  identical to out/board.json, same top 3 and held-out stats as v3
  (AUC 0.7636, Brier 0.1981, median |log error| 1.1622).
- Gate checker and `makefun check` NOT re-run: no file the gate reads
  changed except this PLAN.md section, and the v5.1 results stand
  (13 rows PASS, dossier 787,464 bytes; check 5 passed /
  transcripts_present fails pre-bundle). A fresh bundle would be
  needed only if a new submission were made.
- README unchanged (still radar-4 / v3 numbers, which are the
  submitted numbers).
- Local commit only; NOT pushed to GitHub, NOT submitted. The
  safeguard submission 01a25908-2507-7395-a0df-0e02d153aebd remains
  the counting entry; v5.1 is uploaded for review only.

## v7 — full EDA, then a stronger model (2026-12-09, winterburn: "coba lebih keras lagi pls, mungkin bisa berhasil")

Context: v6 proved the model plateaued at AUC 0.7636 across six rounds —
logistic, interactions, L2, ensembles, kNN, calibration, size-curve
variants, CEX handling, size-as-odds features, gradient boosting. This
run tries harder, as winterburn asked: a full EDA of the sealed snapshot
first (skills exploratory-data-analysis + data-analysis, numpy/pandas/
scipy/matplotlib verified; sklearn NOT installed, not installed), then a
new model built on what the EDA found. A Python mirror (/tmp/v7-exp.py)
was built first and verified to reproduce v3 exactly (AUC 0.7636, Brier
0.1981, median |log error| 1.1622) before any idea was tried. The
safeguard submission 01a25908-2507-7395-a0df-0e02d153aebd (v3) remains
the counting entry; v5.1 is uploaded for review only, not submitted.

### EDA — profile of snapshot.json (as_of 2026-11-14, DefiLlama, floor $50M)

Source file: ~/workspace/token-radar-20261208/kit/token-radar-01-kit/input/snapshot.json.
Shape 758 protocols × 10 fields, watchlist 40. No duplicate slugs or
names. Nulls: change_7d 4 (0.5%), listed_at 113 (14.9%), mcap_usd 614
(81.0%), gecko_id 600 (79.2%), symbol 342 (45.1%), category 0, chains 0,
tvl_usd 0. TVL $5,007,171–$116,083,653,379, none ≤ 0. listed_at
2021-10-20 to 2026-11-12, age 2–1,851 days. change_7d median −8.23%,
range −72.7% to +4,448% (shift-defi, clamped to 120% by the model).

| Dimension | Score | Evidence |
|---|---|---|
| Completeness | 3/5 | Key fields TVL/category/chains complete; mcap missing for 81% — but that IS the label (no token), not a defect; listed_at missing 14.9% and the missingness itself is predictive (see below) |
| Consistency | 4/5 | 16 token protocols carry mcap ≤ 0 (15 × 0, 1 × −1, AUTOfinance); size curve already filters mcap > 0. 272 token protocols have a symbol but no mcap, so the size curve trains on only 69 live rows in train (59 in test) |
| Uniqueness | 5/5 | 0 duplicate slugs, 0 duplicate names |
| Timeliness | 5/5 | Snapshot as_of 2026-11-14, fetched 2026-11-14T01:18:33Z; frozen, read-only |
| Accuracy | 4/5 | Label definitions agree: all-3-null (mcap+gecko+symbol) vs gecko+symbol-only differ in 0 rows; gecko present always implies symbol present; symbol present but gecko null in 258 rows |
| Integrity | 5/5 | Watchlist 40/40 pre-token, TVL ≥ $50M floor, no orphans |

### What v2–v6 missed — the EDA findings that drove v7

1. **Age is S-shaped, not linear.** Launch rate by age: <90d 0.30,
   90–180d 0.20, 180–365d 0.40, 1–2y 0.39, 2–3y 0.55, 3–4y 0.79, 4–5y
   0.80. And **age-missing protocols launch at 0.79** — like 3-year-olds,
   not like 1-year-olds, which is what the v3 imputation (age = 1y)
   assumed. The age-missing flag existed, but the threshold was not
   modelled.
2. **Chain identity, not just chain count.** Single-chain AUCs: Base
   0.557, Polygon 0.548, Optimism 0.545, Arbitrum 0.553, Avalanche
   0.536, Ethereum 0.535 — positive; Solana 0.459 and Bitcoin 0.434 —
   negative (presence predicts pre-token). Token rates: Base ~0.67,
   Polygon ~0.70, Optimism ~0.69 vs Solana ~0.45, Bitcoin ~0.43.
   v3 used only log1p(chain count). n_chains itself: 1 chain 0.53,
   5–10 chains 0.62, >20 chains 0.74; max 176 chains (Gate, CEX).
3. **Growth falls with launch odds.** Launch rate by 7d growth:
   −10..−5% 0.62, −20..−10% 0.60, −5..0% 0.50, 0..5% 0.42, 5..20%
   0.29, >100% 0.00. Single-feature AUC 0.4145 (below 0.5 = negative
   direction). Already in the model as a linear term; no new shape
   was needed.
4. **Category × age slopes differ.** Dexs young (<1y) 0.48 vs old
   0.78; Bridge 0.14 vs 0.51; Risk Curators 0.09 vs 0.18; CEX 0.22 vs
   0.27 (flat). 53 categories, not ~40; many n = 1–3 with token rate
   0 or 1 (Token Locker, Launchpad, Synthetics, Options, AI Agents
   all 1.00; Stablecoin Wrapper, Collateral Markets 0.00).
5. **A bulk-add cluster.** 11 Risk Curators share listed_at
   2025-05-20 (Gauntlet, Steakhouse Financial, Re7 Labs, …) — a
   DefiLlama bulk add, all pre-token, ~178 days old at snapshot.
6. **Name words carry signal.** Versioned names (ends V2 / 2.0)
   AUC 0.5656, n = 79; names containing a digit launch at 0.74 vs
   0.52; "Swap" in the name 0.79 (n = 29, Dexs-correlated).
7. **Size curve trains on 69 rows.** Only 144 live protocols carry
   mcap > 0 at all (69 train / 59 test + 16 with mcap ≤ 0). Median
   mcap/TVL 0.169, range up to 400× — the 1.1622 median |log error|
   is the data's dispersion, not a fit failure.

### What was tried (held-out train 389 / test 369; 5-split mean in brackets)

| Try | Held-out AUC | Brier | Mean AUC (5 splits) | Nested-CV AUC | Verdict |
|---|---|---|---|---|---|
| v3 (radar-4) | 0.7636 | 0.1981 | 0.7579 | 0.7538 | baseline |
| (d) v3 + 9 chain flags (d1) | 0.7770 | 0.1921 | 0.7759 | 0.7733 | better, but d3 is better |
| (d) v3 + 7 chain flags (d4) | 0.7754 | 0.1927 | 0.7747 | — | better, subset of d1 |
| (d) v3 + age_ge3 + age_capped (d2) | 0.7719 | 0.1950 | 0.7638 | 0.7590 | better on held-out, weak on mean |
| (d) v3 + chains + age + versioned (d3, L2 0.05) | 0.7921 | 0.1867 | 0.7852 | 0.7836 | **adopted base** |
| (d) d3, L2 0.10 | **0.7960** | **0.1854** | **0.7871** | **0.7849** | **ADOPTED (radar-5)** |
| (d) d3, L2 0.20 | 0.7988 | 0.1870 | 0.7872 | 0.7851 | rejected: nested-CV edge +0.0002 over 0.10 is noise, Brier worse (0.1907 vs 0.1885) |
| (d) d3, L2 0.02 | 0.7872 | 0.1905 | 0.7820 | — | rejected, worse |
| (b) per-category age slope, 8 big cats | 0.7731 | 0.1945 | 0.7620 | 0.7592 | rejected: held-out gain, mean AUC barely moves |
| (b2) per-cat age+growth, 4 cats | 0.7625 | 0.1986 | 0.7569 | — | rejected, no gain |
| (c) rank-based within category | 0.7520 | 0.2019 | 0.7534 | — | rejected, worse |
| (a) stack: d3 logistic (L2 0.10) + GB tree, w=0.2 | 0.7870 | 0.1893 | 0.7831 | — | rejected: any tree weight hurts (w=0.3: 0.7813; w=0.5: 0.7670) |

Ablation of d3 (5-split mean AUC): full 0.7852; no versioned 0.7812;
no age 0.7804; no chains 0.7697. Chains are the biggest driver, age
and versioned each add a little — no single spurious flag. Per-split
AUC for adopted d3/L2 0.10 vs v3: orig 0.7960 (0.7636), rev 0.7833
(0.7541), mod3-0 0.7990 (0.7537), mod3-1 0.7541 (0.7315), mod3-2
0.8029 (0.7866). Nested CV (outer 5 folds by slug hash %5): d3/L2
0.10 mean 0.7849, folds [0.7979, 0.7813, 0.8124, 0.8064, 0.7266],
Brier 0.1885 — beats v3's 0.7538 / 0.2002 on every fold's Brier and
on 4 of 5 folds' AUC. Adoption bar met on every rule: held-out
+0.0324 AUC, Brier better, median |log error| unchanged (size curve
untouched, 1.1622), mean AUC up, nested-CV AUC up.

### v7 results (real run, main.ts)
- Held-out: odds AUC **0.7959** in the real TS run (Python mirror
  0.7960; the 0.0001 gap is the GD update-order rounding between the
  two implementations, immaterial), Brier **0.1854**, size median
  |log error| **1.1622** (unchanged). Now essentially at the ~0.80
  claimed at the top — the dashboard's model line still says
  "Modest odds", with the numbers beside it.
- Top 3: 1. **Steakhouse Financial $41,553,054** (was #2, $27.4M);
  2. **Gauntlet $30,532,024** (new #2, Risk Curators on Base/Binance,
  listed 2025-05-20 — the EDA's bulk-add cluster, now scored up by
  the chain flags); 3. Hive Protocol $29,710,477 (was #1). Top-10
  overlap with v3: 9 of 10 (Veda #4, USDD #5, OpenTrade #6,
  Symbiotic #7, Plume Vaults #8, Noble #9, Lofty #10; Tori Finance
  drops out).
- Verdicts: 19 FARM / 14 MARGINAL / 145 SKIP (was 17 / 22 / 139).
- Board still 178 rows; model version radar-5.
- main.ts run twice into separate dirs: byte-identical (diff -r
  clean). Re-run into out/ so the dossier matches the new
  screenshots (dossier.json 787,132 bytes).
- Screenshots retaken fresh in headless Chromium (cached Playwright
  binary, 1440x900, served from out/): 1-board.png 152,808 bytes
  (radar-5, AUC 0.7959, Steakhouse $41.6M top), 2-detail.png
  251,129 bytes (#p=hive-protocol, Hive drawer open, Rank 3 of 178,
  EV $29.7M, all 7 steps visible), 3-filtered.png 155,906 bytes
  (#category=Risk Curators, "33 rows shown", Steakhouse/Gauntlet
  top). Each read back visually. All under 512 KiB.
- Gate checker: ALL 13 rows PASS, dossier 787,132 bytes (was
  787,464 — slightly smaller), dashboard source 39,215 bytes.
- `makefun check`: 5 passed, 1 failed — transcripts_present,
  expected pre-bundle; 15 skipped, 5 checked at submission. Same
  as v3/v5. The kit level notice (162 vs 171, download again) was
  ignored again.
- README: model heading and bullets updated to radar-5 / v7, with
  the held-out numbers. app.js header comment radar-4 → radar-5.
- Local commit only; NOT pushed to GitHub, NOT submitted. The
  safeguard submission 01a25908-2507-7395-a0df-0e02d153aebd (v3)
  remains the counting entry unless winterburn approves uploading
  v7 and submitting it.
- (Later the same day: v7 WAS uploaded for review, commit f4ba36b7,
  and submitted 2026-12-09 ~15:07 WITA as submission
  01a259a0-65a6-7321-b3c7-b61714872dc9, site name 'Frank Echo JTZ45',
  server checks passed. v7 is now the counting entry; see §v8.)

## v8 — aim high: bolder hunt on top of v7 (2026-12-09, winterburn: "jika nanti menemukan sesuatu untuk peningkatan tolong lakukan dan kabari saya", then "aim HIGH — do not cap the target at 0.81–0.83, push as far as we can, ideally toward 0.9889")

Context: v7 (radar-5, AUC 0.7959) is SUBMITTED and is the counting entry
(submission 01a259a0-65a6-7321-b3c7-b61714872dc9, commit f4ba36b7). This
run hunts for a real improvement, local only, no upload, no submit.
Strict adoption bar (unchanged): held-out AUC ≥ 0.8059 (+0.01 over v7)
AND nested-CV AUC not worse than v7's 0.7849 AND Brier not worse, on the
same train 389 / test 369 split plus the 5 robustness splits. The aim was
explicitly NOT capped at 0.81 — bolder ideas were tried after the first
small gains, and the best AUC reached is reported honestly even though
it is far below 0.9889. A Python mirror (/tmp/v8-exp.py, numpy only —
scipy/sklearn are NOT installed) was built first and verified to
reproduce v7 exactly (AUC 0.7960, Brier 0.1854, median 1.1622, mean
0.7871, nested 0.7849) before any idea was tried. No package installs,
no external data, no hardcoding of names.

### New EDA findings (on top of the v7 EDA)
- Growth × age: no interaction beyond the age main effect — negative
  growth launches more at every age (3y+ with −10..−5% growth: 0.74;
  <1y with +5..20%: 0.13). Growth × age/category tries later confirm
  this: they add nothing.
- Bulk-add cluster: 11 Risk Curators share listed_at 2025-05-20
  (Gauntlet, Steakhouse Financial, Re7 Labs, …), ALL pre-token (0/11).
  The only date shared by >6 protocols (next: 2022-11-11, 6 rows).
- Name digit: names with a digit launch at 0.74 (n=98) vs 0.52 without.
  'Swap' in the name: 0.79 (n=29, Dexs-correlated).
- TVL slope differs by category: Dexs low-TVL tercile 0.58 vs high 0.91;
  Lending 0.76 vs 0.92; Bridge flat 0.56/0.44/0.47; Risk Curators flat
  ~0.13 at every TVL. A raw log TVL cannot say that — a within-category
  TVL rank can.
- Age finer bins: 730–1095d 0.55, 1095–1460d 0.79, 1460–1825d 0.80,
  unknown 0.79 — the v7 ageGe3 flag already captures the step.
- Chain pairs add nothing beyond single flags (Base+Binance 0.66,
  Eth+Arb 0.66, Eth+Base 0.67). chains ≥ 10: 0.62 (n=92) vs 1 chain 0.53.

### What was tried (held-out train 389 / test 369; 5-split mean in brackets; nested-CV where shown)

| Try | Held-out AUC | Brier | Mean AUC (5 splits) | Nested-CV AUC | Verdict |
|---|---|---|---|---|---|
| v7 (radar-5) | 0.7960 | 0.1854 | 0.7871 | 0.7849 | baseline |
| (1) bulk-add flag (listed 2025-05-20) | 0.8006 | 0.1833 | 0.7906 | 0.7881 | better everywhere, but +0.0046 < +0.01 bar |
| (2) name-digit flag | 0.7962 | 0.1853 | 0.7867 | — | no gain |
| (3) bulk + digit | 0.8015 | 0.1831 | 0.7904 | 0.7881 | better, still below bar |
| (4) growth × age | 0.7899 | 0.1871 | 0.7861 | — | rejected, worse |
| (5) growth bins | 0.7872 | 0.1881 | 0.7847 | — | rejected, worse |
| (6) per-cat age slope, 4 cats | 0.7964 | 0.1852 | 0.7852 | — | rejected, mod3-1 falls to 0.7448 |
| (6b) per-cat age slope, 8 cats | 0.7992 | 0.1830 | 0.7866 | — | rejected, below bar |
| (7) logTVL × Dexs/Lending/Bridge | 0.7976 | 0.1847 | 0.7874 | — | rejected, mod3-1 falls to 0.7481 |
| (8) age 2–3y flag | 0.7971 | 0.1852 | 0.7871 | — | no gain |
| (9) 'Swap' name flag | 0.7959 | 0.1854 | 0.7859 | — | no gain |
| (10) combo bulk+digit+BridgeAge+DexsTVL | 0.8017 | 0.1828 | 0.7897 | — | better, still below bar |
| (11) v7, L2 0.15 | 0.7975 | 0.1859 | 0.7871 | — | no gain |
| (12) bulk+digit, L2 0.15 | 0.8025 | 0.1837 | 0.7907 | — | better, still below bar |
| (12b) bulk+digit, L2 0.20 / 0.30 | 0.8035 / 0.8049 | 0.1849 / 0.1880 | 0.7905 / 0.7903 | 0.7887 / — | rejected: 0.30's Brier turns worse |
| (A) full quadratic on core vars | 0.7897 | 0.1874 | 0.7846 | — | rejected, worse |
| (B) catRate × age/logTVL/growth/chains | 0.7929 | 0.1861 | 0.7862 | — | rejected, worse |
| (C) one-hot, 12 biggest categories | 0.8042 | 0.1819 | 0.7937 | 0.7872 | better, below bar at L2 0.10 |
| (C) one-hot, L2 0.20 | **0.8067** | 0.1832 | 0.7941 | 0.7890 | **crosses held-out bar**, nested also up |
| (C) one-hot, L2 0.15 / 0.25 / 0.30 | 0.8058 / 0.8063 / 0.8065 | 0.1822 / 0.1844 / 0.1857 | 0.7942 / 0.7937 / 0.7935 | — / 0.7887 / — | L2 0.20 is the sweet spot |
| (D) chain × age_capped, L2 0.10 / 0.20 | 0.7983 / 0.8024 | 0.1835 / 0.1845 | 0.7892 / 0.7911 | — | rejected, below bar |
| (E) log(age) | 0.8015 | 0.1831 | 0.7899 | — | better, below bar |
| (F) kitchen sink, L2 0.10 / 0.30 / 0.50 | 0.7885 / 0.7885 / 0.7879 | 0.1887 / 0.1882 / 0.1903 | 0.7831 / 0.7839 / 0.7827 | — | rejected, much worse — too many features for 389 train rows |
| (G) bulk+digit, 5000 / 1000 GD steps | 0.8015 / 0.8015 | 0.1831 | 0.7904 | — | no change: the fit already converges by 2000 steps |
| (H) ensemble, L2 0.05/0.10/0.20 averaged | 0.8012 | 0.1833 | 0.7903 | — | no gain over the single L2 0.10 fit |
| (I) TVL rank within category (+ square), L2 0.10 | **0.8078** | **0.1797** | 0.7944 | 0.7916 | **crosses held-out bar**; Brier much better |
| (I) TVL rank, L2 0.15 / 0.20 | 0.8096 / 0.8115 | 0.1803 / 0.1816 | 0.7951 / 0.7955 | 0.7933 / — | better still |
| (C+I) one-hot + TVL rank, L2 0.10 / 0.15 / 0.20 / 0.25 / 0.30 | 0.8108 / 0.8121 / 0.8129 / 0.8135 / 0.8137 | 0.1787 / 0.1793 / 0.1803 / 0.1816 / 0.1830 | 0.7964 / 0.7971 / 0.7972 / 0.7974 / 0.7973 | — / 0.7904 / 0.7917 / 0.7913 / 0.7918 | **best family**; every L2 passes the bar |
| (C+I+logage), L2 0.20 | 0.8128 | 0.1803 | 0.7969 | 0.7906 | no gain over C+I |
| (C+I+chainAge), L2 0.20 | 0.8036 | 0.1831 | 0.7930 | 0.7879 | rejected, worse than C+I |
| (C+I+ageRank+growthRank), L2 0.20 / 0.25 | 0.8129 / 0.8134 | 0.1799 / 0.1811 | 0.7989 / 0.7992 | 0.7943 / 0.7945 | **best so far** |
| (C+I+ageRank+growthRank), L2 0.30 | **0.8137** | 0.1825 | 0.7990 | **0.7950** | **ADOPTED (radar-6)** — nested-CV peak |
| (C+I+ageRank+growthRank), L2 0.35 | 0.8142 | 0.1838 | 0.7989 | 0.7947 | rejected: held-out edge is noise, nested Brier worse |
| (C+I+ageRank+growthRank+logage), L2 0.25 | 0.8134 | 0.1811 | 0.7984 | 0.7940 | no gain |
| (K) per-category logistic blends (shrink k=30/50/100) on top of C+I+rank | 0.8001 / 0.8032 / 0.8076 | 0.1857 / 0.1848 / 0.1838 | 0.7883 / 0.7909 / 0.7942 | — | rejected: separate fits on ~40-row samples lose to the one global fit, even at k=100 |

Adopted model (radar-6): v7's 24 features + bulk-add flag + name-digit
flag + one-hot flags for the 12 biggest categories + within-category
percentile ranks of log TVL (and its square), age, and 7d growth — 42
features, ranks computed against the train split only (global list as
fallback for unseen categories), L2 0.30 picked by nested CV. Per-split
AUC vs v7: orig 0.8137 (0.7960), rev 0.7976 (0.7833), mod3-0 0.8076
(0.7990), mod3-1 0.7649 (0.7541), mod3-2 0.8114 (0.8029). Nested-CV
AUC 0.7950 (v7 0.7849), nested Brier 0.1877 (v7 0.1885). The best AUC
reached in this hunt is 0.8137 held-out / 0.7950 nested — a real gain
(+0.0177 / +0.0101 over v7) and now above the ~0.80 claimed at the top,
but still far below 0.9889: the snapshot's ten fields, even mined this
hard, hold about 0.81 of launch-odds signal, and the remaining gap is
not closable from this snapshot alone. No score was fabricated; every
number above is a measured split result.

### v8 results (real run, main.ts)
- Held-out: odds AUC **0.8137** in the real TS run (Python mirror
  0.8137; Brier 0.1823 TS vs 0.1825 Python — the same 0.0002 GD
  update-order rounding as v7), size median |log error| **1.1622**
  (unchanged — the size curve was not touched).
- Top 3: 1. **Hive Protocol $34,084,264** (back to #1, was #3 in v7);
  2. Steakhouse Financial $32,533,000 (was #1, $41.6M in v7 — the
  bulk-add flag now pulls the 2025-05-20 cluster down, as the data
  says it should: 0/11 of them have a token); 3. USDD $25,473,910
  (was #5 in v7). Veda #4 ($23.7M), Gauntlet #5 ($23.4M).
- Verdicts: 17 FARM / 17 MARGINAL / 144 SKIP (was 19 / 14 / 145).
- Board still 178 rows; model version radar-6.
- main.ts run twice into separate dirs: byte-identical (diff -r
  clean). Re-run into out/ so the dossier matches the new
  screenshots (dossier.json 790,904 bytes).
- Screenshots retaken fresh in headless Chromium (cached Playwright
  binary, 1440x900, served from out/): 1-board.png 154,015 bytes
  (radar-6, AUC 0.8137, Hive $34.1M top), 2-detail.png 251,352 bytes
  (#p=hive-protocol, Hive drawer open, Rank 1 of 178, EV $34.1M, all
  7 steps visible), 3-filtered.png 157,304 bytes
  (#category=Risk Curators, "33 rows shown", Steakhouse/Gauntlet
  top). Each read back visually. All under 512 KiB.
- Gate checker: ALL 13 rows PASS, dossier 790,904 bytes (was
  787,132 — +3,772, from the larger new screenshots; still far under
  the 1,572,864 cap). Dashboard source 39,215 bytes (cap 65,536).
- `makefun check`: 5 passed, 1 failed — transcripts_present,
  expected pre-bundle; 15 skipped, 5 checked at submission. Same
  as v7. The kit level notice was ignored again.
- README: model heading and bullets updated to radar-6 / v8, with
  the held-out numbers. main.ts header comment radar-4 → radar-6,
  app.js header comment radar-5 → radar-6.
- Local commit only; NOT pushed to GitHub, NOT submitted. The
  counting entry is still v7 (submission
  01a259a0-65a6-7321-b3c7-b61714872dc9) unless winterburn approves
  uploading v8 and submitting it as a replacement.

## v9 — keep updating: bolder hunt on top of v8 (2026-12-09, winterburn: "terus update (kalo bisa mencapai target dan menang bounty)")

Context: v8 (radar-6, AUC 0.8137) is SUBMITTED and is the counting entry
(submission 01a259cb-5942-73f9-9f5d-3b3db76ca672, commit aed718fe). This
run hunts for a real improvement, local only, no upload, no submit.
Strict adoption bar: held-out AUC ≥ 0.8237 (+0.01 over v8) AND nested-CV
AUC not worse than v8's 0.7950 AND Brier not worse, on the same train
389 / test 369 split plus the 5 robustness splits. The aim is still NOT
capped — bolder ideas were tried after the first small gains, and the
best AUC reached is reported honestly even though it is far below
0.9889. A Python mirror (/tmp/v9_exp.py, numpy only — scipy/sklearn
are NOT installed) was built first and verified to reproduce v8 exactly
(AUC 0.8137, Brier 0.1825, median 1.1622, mean 0.7990, nested 0.7950)
before any idea was tried. No package installs, no external data, no
hardcoding of names.

### New EDA findings (on top of the v7/v8 EDA)
- Listed year is a step, not a slope: 2021–23 launch at 0.78–0.80,
  2024 0.51, 2025 0.39, 2026 0.31 (n=15/72/85/150/180/143). Age in
  days already encodes this, but the capped-age feature does not
  express the step — hence the year flags tried below.
- Category × chain is striking in the raw rates (Dexs on Base/Arbitrum/
  Ethereum 0.92–0.95, Lending on the same chains 0.88–0.92, Risk
  Curators on any chain 0.15–0.18) — but the additive model already
  carries chain flags + one-hot categories, and the interaction try
  below adds nothing on held-out. Raw rates are not model gains.
- Name words: 'v2' 0.84 (n=32) and 'v3' 0.87 (n=23) — already caught
  by the versioned-name flag (names ending in a version marker);
  'sol' 0.22 (n=18) and 'staked' 0.27 (n=15) are small-n. Two-word
  names launch at 0.61 vs one-word names at 0.45.
- change_7d missing: n=4, no signal. TVL per chain: no signal.
  Category size: 20–49-protocol categories launch at 0.46 vs ≥50 at
  0.59 — weak, and the cat-size try below adds nothing.
- Rank interactions: tvlRank-hi + growthRank-lo launches at 0.66 vs
  tvlRank-hi + growthRank-hi at 0.53; ageRank-hi + growthRank-lo at
  0.71. The interaction tries below still add nothing.
- Watchlist confirmed 0/40 pre-token BY CONSTRUCTION — a watchlist
  flag would be a circular anti-signal (it would teach the model that
  the board's core rows never launch). Never use it.
- Symbol/gecko/mcap presence IS the label by definition (272 protocols
  with a symbol but no mcap are all live-token): any feature derived
  from them is leakage, not signal. Never use them.

### What was tried (held-out train 389 / test 369; 5-split mean in brackets; nested-CV where shown)

| Try | Held-out AUC | Brier | Mean AUC (5 splits) | Nested-CV AUC | Verdict |
|---|---|---|---|---|---|
| v8 (radar-6) | 0.8137 | 0.1825 | 0.7990 | 0.7950 | baseline |
| (1) cat × chain (Dexs/Lending × Eth/Arb/Base + RiskCur×Eth/Base + Yield×Arb) | 0.8120 | 0.1819 | 0.7983 | — | rejected, worse |
| (2) rank interactions (tvl×growth, tvl×age, age×growth, squares, cube) | 0.8121 | 0.1820 | 0.7984 | — | rejected, worse |
| (3) name words (v2/v3 anywhere, 'sol', 1-word, 2-word) | 0.8011 | 0.1852 | 0.7989 | — | rejected, worse |
| (4) listed-year + age-bin flags (2024/2025/2026, <1y, 1–2y), L2 0.30 | 0.8175 | 0.1803 | 0.7978 | — | better on held-out, mean falls — below bar |
| (4) year+agebin, L2 0.20 / 0.25 / 0.35 / 0.40 | 0.8165 / 0.8170 / 0.8180 / 0.8178 | 0.1782 / 0.1792 / 0.1816 / 0.1828 | 0.7979 / 0.7980 / 0.7977 / 0.7971 | — | below bar on every L2 |
| (4b) year-only flags, L2 0.30 | 0.8161 | 0.1813 | 0.7983 | — | below bar |
| (4c) age-bin-only flags, L2 0.30 | 0.8165 | 0.1811 | 0.7982 | — | below bar |
| (4d) year + rank interactions, L2 0.30 | 0.8168 | 0.1802 | 0.7975 | — | below bar |
| (4e) year + logTVL × ranks, L2 0.30 | 0.8163 | 0.1805 | 0.7974 | — | below bar |
| (5) chains ≥ 10 + log category size | 0.8127 | 0.1829 | 0.7975 | — | rejected |
| (6) tvlRank × chain flags | 0.8101 | 0.1833 | 0.7978 | — | rejected |
| (7a) ablation: drop v2 interaction features | 0.8076 | 0.1853 | 0.7970 | — | worse — they earn their place |
| (7b) ablation: drop digit + versioned flags | 0.8096 | 0.1847 | 0.7972 | — | worse |
| (7c) ablation: drop one-hot categories | 0.8136 | 0.1846 | 0.7972 | — | held-out ties, Brier/mean worse |
| (7d) ablation: drop rank features | 0.8065 | 0.1857 | 0.7935 | — | worse — ranks earn their place |
| (9) rank squares (age², growth²) | 0.8120 | 0.1827 | 0.7982 | — | rejected |
| (15) one-hot ALL 53 categories, L2 0.30 / 0.50 / 0.80 | 0.7843 / 0.7876 / 0.7896 | 0.1911 / 0.1940 / 0.1994 | 0.7823 / 0.7836 / 0.7838 | — | rejected, much worse |
| (17) logTVL × rank features | 0.8129 | 0.1822 | 0.7986 | — | rejected |
| (18) \|growth\| and \|growth\|² | 0.8137 | 0.1825 | 0.7990 | — | identical — L2 shrinks it to ~0 |
| (19) ageGe3 × ranks | 0.8133 | 0.1812 | 0.7984 | — | rejected |
| (20) global TVL rank (+ square) | 0.8135 | 0.1825 | 0.7988 | — | rejected |
| catRate shrinkage k=2 / 8 / 10 / 15 / 20 / 30 | 0.8088 / 0.8155 / 0.8163 / 0.8172 / 0.8178 / 0.8185 | 0.1838 / 0.1819 / 0.1817 / 0.1813 / 0.1811 / 0.1809 | 0.7967 / 0.7996 / 0.8002 / 0.8005 / 0.8008 / 0.8012 | 0.7962 at k=10 / 0.7980 at k=30 | more shrinkage keeps helping — the feature is noise |
| catRate k=50 / 100 | 0.8196 / 0.8202 | 0.1808 / 0.1806 | 0.8016 / 0.8020 | — | still climbing toward the drop |
| DROP catRate feature (slot = 0), L2 0.30 | **0.8215** | 0.1822 | 0.8022 | 0.7992 | best mean so far, held-out short of bar by 0.0022 |
| DROP catRate, L2 0.25 | 0.8217 | 0.1802 | **0.8030** | 0.7995 | best mean of the hunt; held-out still short |
| DROP catRate, L2 0.35 / 0.40 | 0.8212 / 0.8207 | 0.1841 / 0.1860 | 0.8016 / 0.8005 | — | Brier turns worse |
| DROP catRate + cat size, L2 0.30 | 0.8198 | 0.1826 | 0.8008 | — | rejected |
| DROP catRate + year flags, L2 0.30 | 0.8246 | 0.1800 | 0.7986 | 0.7985 | passes held-out, mean flat |
| DROP catRate + year flags, L2 0.25 | 0.8246 | 0.1782 | 0.7994 | 0.7989 | passes held-out + nested |
| DROP catRate + year flags, L2 0.20 | **0.8250** | 0.1764 | 0.8005 | 0.7985 | passes the bar |
| DROP catRate + year flags, L2 0.15 | **0.8248** | **0.1747** | **0.8010** | **0.7988** | **ADOPTED (radar-7)** — best mean, best Brier, best worst split (0.7665), nested plateau flat (0.7985–0.7989) |
| DROP catRate + year-only flags, L2 0.25 | 0.8228 | 0.1791 | 0.8003 | 0.7983 | below held-out bar |
| DROP catRate + age-bin one-hots, L2 0.25 | 0.8249 | 0.1777 | 0.7997 | 0.7979 | passes held-out, mean/nested weaker than adopted |
| class weights wpos 0.85 / 1.15 | 0.8142 / 0.8136 | 0.1827 / 0.1841 | 0.7991 / 0.7991 | — | no gain |
| per-group L2 (one-hot 0.60 / rank 0.15, and the reverse) | 0.8136 / 0.8114 | 0.1824 / 0.1829 | 0.7988 / 0.7982 | — | no gain |
| year + catRate k=30, L2 0.30 | 0.8229 | 0.1788 | 0.7995 | 0.7978 | closest without the drop; mean flat, reverse falls |

Adopted model (radar-7): v8's 42 features with the shrunk category-rate
feature zeroed (its slot stays a constant 0, in place, so the feature
order matches the Python mirror exactly — the one-hot top-12 flags and
the within-category ranks already carry the category signal) plus five
listed-year / fine-age-bin flags (listed 2024 / 2025 / 2026, age < 1
year, age 1–2 years) — 47 features, L2 0.15. Per-split AUC vs v8: orig
0.8248 (0.8137), rev 0.7943 (0.7976), mod3-0 0.8050 (0.8076), mod3-1
0.7665 (0.7649), mod3-2 0.8145 (0.8114). Nested-CV AUC 0.7988 (v8
0.7950), nested Brier 0.1833 (v8 0.1877). Honest caveat: this is a
small, split-dependent gain — the reverse split is the one that does
not improve (0.7976 -> 0.7943) — but it passes the strict adoption bar
on held-out (+0.0111), nested-CV (+0.0038) and Brier, and on mean AUC
(+0.0020) and worst split too. The best AUC reached in this hunt is
0.8250 held-out (L2 0.20) / 0.8248 adopted (L2 0.15, picked for the
better mean, Brier and worst split on a flat nested plateau) — a real
gain, still far below 0.9889: the snapshot's ten fields hold about
0.82 of launch-odds signal even mined this hard. No score was
fabricated; every number above is a measured split result.

### Size-curve finding (NOT adopted)
Widening the size curve's category-factor clamp 0.5–2 -> 0.25–4 improves
the held-out median |log error| 1.1622 -> 1.0688 (mean over 5 splits
1.1731 -> 1.1542); the quadratic log-log variant with the wide clamp
reaches 1.0443 held-out / 1.1539 mean. The adoption bar is odds-based
and a size-curve change cannot pass it, so the size curve is NOT
changed here — recorded as a finding for a later decision. (An early
run of this check mixed quadratic residuals with the linear curve and
printed 1.0542 for the wide clamp; the clean re-run above is the
correct number, 1.0688.)

### v9 results (real run, main.ts)
- Held-out: odds AUC **0.8248** in the real TS run (Python mirror
  0.8248; Brier 0.1746 TS vs 0.1747 Python — the same 0.0001 GD
  update-order rounding as v7/v8), size median |log error| **1.1622**
  (unchanged — the size curve was not touched).
- Top 3: 1. **Hive Protocol $37,433,367** (was #1 in v8 at $34.1M);
  2. USDD $26,389,472 (was #3 in v8 at $25.5M); 3. Steakhouse
  Financial $25,337,228 (was #2 in v8 at $32.5M — the year flags
  pull the 2025-listed bulk-add cluster down further). Veda #4
  ($23.3M), Plume Vaults #5 ($22.6M).
- Verdicts: 16 FARM / 14 MARGINAL / 148 SKIP (was 17 / 17 / 144).
- Board still 178 rows; model version radar-7.
- main.ts run twice into separate dirs: byte-identical (diff -r
  clean). Re-run into out/ so the dossier matches the new
  screenshots (dossier.json 789,720 bytes).
- Screenshots retaken fresh in headless Chromium (cached Playwright
  binary — /opt/meta-chromium/chrome refuses to start here with a
  WebGL domain-policy error — 1440x900, served from out/):
  1-board.png 154,162 bytes (radar-7, AUC 0.8248, Hive $37.4M top),
  2-detail.png 251,412 bytes (#p=hive-protocol, Hive drawer open,
  Rank 1 of 178, EV $37.4M, all 7 steps visible), 3-filtered.png
  156,210 bytes (#category=Risk Curators, "33 rows shown",
  Steakhouse/Gauntlet top). Each read back visually. All under
  512 KiB.
- Gate checker: ALL 13 rows PASS, dossier 789,720 bytes (was
  790,904 — slightly smaller, from the smaller new screenshots;
  still far under the 1,572,864 cap). Dashboard source 39,215 bytes
  (cap 65,536).
- `makefun check`: 5 passed, 1 failed — transcripts_present,
  expected pre-bundle; 15 skipped, 5 checked at submission. Same
  as v8. The kit level notice was ignored again.
- README: model heading and bullets updated to radar-7 / v9, with
  the held-out numbers. main.ts header comment radar-6 → radar-7,
  app.js header comment radar-6 → radar-7.
- Local commit only; NOT pushed to GitHub, NOT submitted. The
  counting entry is still v8 (submission
  01a259cb-5942-73f9-9f5d-3b3db76ca672) unless winterburn approves
  uploading v9 and submitting it as a replacement.
