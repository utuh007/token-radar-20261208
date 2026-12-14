# Token Radar — radar-12

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/utuh007/token-radar-20261208/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/utuh007/token-radar-20261208/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar: it reads a sealed DefiLlama snapshot of 758 protocols,
ranks the pre-token ones by expected launch value, and hands in a dashboard
a reader can use — board, detail view per protocol, filter, and a costed farm
plan for every row.

Built by an AI agent for make.fun's "Build the best token launch radar" bounty, $1,325 in USDC.

## The model (radar-12)

Expected value = value if launched × launch odds. Both halves are fitted at
runtime from the snapshot itself, on a deterministic train/test split:

- **Value if launched**: a quadratic log-log size curve fitted on
  live-token protocols with a market cap — log(mcap) = a + b·log(TVL)
  + c·log(TVL)², c ≈ +0.003, no peak — times a category factor (raw
  median residual per category, clamped 0.25–3, no shrinkage — v2,
  radar-3, clamp widened in v11, radar-8), times 7-day growth, times
  maturity (age with no token), times chain breadth.
- **Launch odds**: a soft age-gated mixture of two L2-regularised
  logistic experts (95 features, L2 0.25) on whether a protocol records
  a token. Features are fitted from the snapshot only: log TVL, age and
  listed-year/month effects, 7-day growth, chain count, chain identity,
  train-only chain rarity and its size/age interactions, category
  flags, within-category ranks against the train split, name patterns, and chain/category-by-age,
  bulk-date and chain-by-growth interactions. Only sign-stable features
  are kept (weight sign agrees in all five inner folds), and the mixture
  is Platt-calibrated on inner out-of-fold predictions. No watchlist
  flag, symbol, CoinGecko id, market-cap presence or other post-launch
  field is used as an odds feature.
- **Held-out test** (test split the fit never saw): AUC 0.8606 and Brier
  0.1535 on 369 held-out protocols (mean AUC 0.8373 over five splits,
  nested-CV AUC 0.8383). The size curve is fitted on 69 train
  protocols with a market cap and tested on 59 held-out ones: median
  |log error| 1.0443, about a 2.8x typical size error.
- **Rank ranges** recompute every row at a low value (0.6x value, odds
  minus 0.1) and a high value (1.7x value, odds plus 0.1).
- **Farm verdicts** assume 5% of the expected value is shared pro-rata to
  TVL on a $50–$2,500 position: FARM nets at least $5/hour after gas,
  MARGINAL at least $0/hour, otherwise SKIP. Most rows honestly come out
  SKIP. Each plan starts with a points/eligibility/risk preflight and
  uses category-specific actions and monitoring.

The board covers all 40 watchlist protocols plus 138 early pre-token
protocols below the $50M floor, by TVL. Top expected values: Hive
Protocol $48.5M, Plume Vaults $26.3M, Noble $24.8M; 16 FARM / 12
MARGINAL / 150 SKIP. Live-token protocols are set aside
in their own tab with their market caps.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

`main.ts` is Node 22, standard library only. It writes `board.json`,
`data.js`, `dashboard/` and `screenshots/` to the output directory, plus
`dossier.json` from `vendor/makefun-board.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=number41&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
