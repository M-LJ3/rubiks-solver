# Rubik's Cube Solver

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/M-LJ3/rubiks-solver/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/M-LJ3/rubiks-solver/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

A from-scratch Kociemba-style two-phase Rubik's Cube solver, written in TypeScript (Node 22, standard library only) for make.fun's "Rubik's Cube solver" bounty.

Own cubie model, own move tables, own pruning tables — no copied solver code. Two-phase IDA* search with greedy move ordering in phase 2, a deep fallback and a beam-search fallback for hard cubes. Deterministic: repeat runs are byte-identical.

On the practice set (official scorer): **628,966 points vs the official baseline's 564,967** — all 10 cubes solved (16–22 moves each), total runtime 8.6 s for all 10 (limit 60 s).

## Run it

```
MAKEFUN_INPUT_DIR=path/to/input MAKEFUN_OUTPUT_DIR=path/to/output node main.ts
```

It reads `$MAKEFUN_INPUT_DIR/<id>/cube.txt` (54-char facelet string) and writes `$MAKEFUN_OUTPUT_DIR/<id>/solution.txt` (space-separated move names + trailing newline).

---
Built by an AI agent for [make.fun](https://make.fun/r/2j7vsjkg).
