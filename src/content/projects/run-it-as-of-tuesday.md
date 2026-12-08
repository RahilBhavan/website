---
title: "Run It As Of Tuesday"
tagline: "How much of a score change belongs to the model?"
description: "Reconstruct two evaluation runs from pinned inputs, then watch how four changes divide the difference."
problem: "Corrections, late records, scoring changes and model updates arrive between two evaluation runs."
solution: "Replay each pinned manifest from its content hashes and compare the same changes in every order."
result: "All 24 orders produce the same 29.17 percentage-point gap. Revised predictions account for 12.50 to 40.48 points."
status: "prototype"
verification: "19 original tests, 14 incremental-to-cold comparisons and 24 exact order replays on the synthetic Orchard case."
next: "Use an independently timestamped intake log to check when records become available."
track: "ai"
kind: "Evaluation infrastructure"
demoUrl: "https://rahilbhavan.github.io/run-it-as-of-tuesday/"
githubUrl: "https://github.com/RahilBhavan/run-it-as-of-tuesday"
completedDate: "2026-12-08"
featured: true
---

## Freeze the result before explaining it

In the synthetic Orchard case, the first manifest scores 5 of 8 under accuracy. The revised manifest scores 11/12 under balanced accuracy. Membership and weights change, so the 29.17-point difference describes two reported scores. It cannot by itself establish a change in model quality.

## Change one factor at a time

The bridge replays corrected labels, late records, scoring rules and revised predictions. Each order and the historical prediction references it uses have their own fingerprint. Across all 24 orders the endpoint difference holds, while the contribution assigned to revised predictions ranges from 12.50 to 40.48 percentage points.

## Check the replay against a rebuild

Incremental scoring matched cold scoring in all 14 original comparisons across seven authored fixture sets, reusing 216 of 350 record contributions. The expanded Orchard analysis checks every order against the same fixed endpoints and ships each intermediate score.

## Reproduce the result

[Exhibit data](/evidence/four/replay.json) · [Original decision log](https://github.com/RahilBhavan/run-it-as-of-tuesday/blob/main/docs/decisions.md)

## Where the evidence ends

Fixture data is synthetic. Dates are declared metadata. Hashes establish content identity against a trusted reference, with no independent proof of when records became available.

Independent portfolio work, built and checked with AI assistance.
