---
title: "The Recall Line"
tagline: "How narrow can a factory recall be?"
description: "A factory recall replay tests three holding policies as warehouse and rework evidence arrives."
problem: "A simulated warehouse needs to hold affected units while incoming lineage records remain incomplete."
solution: "Replay split lots, rework and signed evidence under three holding policies, then test an irreversible dock dispatch."
result: "Trace-only ships one affected unit. The uncertainty-aware hold blocks it with 19 unaffected unit-minutes versus 135 under a blanket hold."
status: "prototype"
verification: "Five original tests, 27 authored policy checks and 12 sequential ledgers across four schedules."
next: "Measure recovery and downtime with a calibrated model of warehouse and factory capacity."
track: "product"
kind: "Manufacturing operations"
demoUrl: "https://rahilbhavan.github.io/the-recall-line/"
githubUrl: "https://github.com/RahilBhavan/the-recall-line"
completedDate: "2026-12-08"
featured: true
---

## The first alert is a decision

A fictional pump seal recall leaves seven finished units on site. One affected unit has already shipped. The lineage record is incomplete after a relabeling and a kitting merge. Trace-only misses two affected units. Admitting recorded candidate paths catches both and holds one unaffected unit, versus three under a blanket hold.

## Give the dock a clock

The original replay makes a fresh decision at each cutoff on the same stock. The extension adds attempted dispatches between evidence arrivals. Any shipment that leaves stays shipped. This tests the consequence of acting before an uncertain link becomes a confirmed one.

## Test the gap in the record

The original benchmark has 27 authored policy checks across six fictional scenarios. A bad scan and a missing line of evidence still lead to misses under the uncertainty-aware policy. A targeted hold depends on what makes it into the ledger.

## Reproduce the result

[Exhibit data](/evidence/four/recall.json) · [Original decision log](https://github.com/RahilBhavan/the-recall-line/blob/main/docs/decisions.md)

## Where the evidence ends

All units, decisions and dispatches are fictional. The checks establish behavior on authored scenarios. Real recall error rates, downtime and throughput remain unmeasured.

Independent portfolio work, built and checked with AI assistance.
