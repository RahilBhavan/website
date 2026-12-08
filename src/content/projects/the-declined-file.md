---
title: "The Declined File"
tagline: "What does a lender miss when it only sees funded loans?"
description: "A synthetic credit-policy replay follows which repayment labels arrive, who stays invisible and what that does to policy choice."
problem: "A lender choosing a policy sees labeled outcomes only on funded loans whose repayment window has ended."
solution: "Replay three fixed policies at equal review capacity under paired steady and stressed synthetic cohorts."
result: "In the opening stress case, visible funded defaults are 8.6% versus 16.1% potential defaults across all simulated applicants."
status: "prototype"
verification: "Eight original tests and 48 paired seeds per cohort. Under stress, mean contribution forgone is $4,036 using visible funded default rates and $3,222 using mature funded rates."
next: "Test whether an adaptive policy holds up in a separate dataset with observed outcomes and known eligibility."
track: "product"
kind: "Credit risk strategy"
demoUrl: "https://rahilbhavan.github.io/the-declined-file/"
githubUrl: "https://github.com/RahilBhavan/the-declined-file"
completedDate: "2026-12-08"
featured: true
---

## Read the denominators

At week 11 in the opening stress case, the Middle policy has funded 295 loans. Of these, 185 have outcomes and 16 defaulted. By maturity, 34 of the 295 funded loans default in the simulator. Across all 560 applicants, the simulator assigns 90 potential defaults if funded. The 265 declined applicants never get repayment labels in the lender’s view.

## Give every policy the same queue

At eight review slots a week, Wide leads mean contribution in the steady simulation and Middle leads under stress. Under stress, Wide cuts the modeled false-decline rate from 44.6% to 26.6% compared with Middle, while mean funded losses rise from $46,792 to $71,442. The false-decline denominator is applicants who would repay in the simulator.

## Measure the cost of the ranking rule

The extension compares choosing the lowest default rate with choosing the highest modeled contribution within each of 48 paired seeds. Even using every funded outcome at maturity leaves an average contribution gap of $3,222 under stress. Mature funded labels still omit unfunded applicants, and the two ranking rules optimize different outcomes.

## Reproduce the result

[Exhibit data](/evidence/four/declined-regret.json) · [Original decision log](https://github.com/RahilBhavan/the-declined-file/blob/main/docs/decisions.md)

## Where the evidence ends

The replay compares fixed policies under one synthetic generator. Policy training and real applicant outcomes are outside the experiment.

Independent portfolio work, built and checked with AI assistance.
