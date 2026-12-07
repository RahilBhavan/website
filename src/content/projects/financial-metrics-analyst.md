---
title: "Financial Metrics Analyst: Traced SEC Numbers Over MCP"
tagline: "SEC facts and exact ratios with source-backed answers in T3"
description: "A Python tool that returns reviewed SEC XBRL facts and exact ratios with filing accessions. T3 answers are rendered from validated tool results. An optional MCP server exposes the same financial tools."
problem: "An LLM asked for a company's operating margin can return a plausible number with no filing behind it. Even SEC companyfacts data needs rules for which fact counts, because one period can carry several candidate values, a restated figure or a missing tag."
solution: "Built 4 SEC fact and ratio tools covering 12 issuers and 3 read-only treasury tools over a frozen dat-accretion export. The T3 workflow reruns selected local calls and renders answers from their results. A Python stdio server also exposes the tools over MCP."
result: "In one run of 50 frozen tasks, all 368 numbers in the agent's delivered answers traced to a tool result, and the gate withheld 1 answer."
status: "prototype"
verification: "Project results record 209 passing unit tests with one skip, 2,736 passing source and intent cases, and 41 passing official MCP SDK checks."
next: "The repository records bounded repeat and injection trials. Coverage is limited to reviewed issuers and periods."
figure:
  src: "/images/projects/financial-metrics-analyst/apple-report.webp"
  alt: "Apple FY2023 to FY2025 report table in USD millions: revenue 383,285, 391,035 and 416,161, with gross profit, operating income, net income, margins and revenue growth."
  caption: "The demo report from the bundled SEC snapshot of September 21, 2026. Footnotes on two growth figures warn that they compare years of unequal length."
kind: "ai tool"
track: "ai"
featured: false
githubUrl: "https://github.com/RahilBhavan/financial-metrics-analyst"
completedDate: 2026-10-21
---

## Overview

**The question:** Can an LLM answer questions about company financials without ever stating a number that didn't come from a filing?

**The answer:** In one run of a frozen 50-task set, yes for what it delivered. All 368 numbers in delivered answers traced to a tool result, and the gate withheld 1 answer instead of serving an untraced number. That is one run of templated tasks, not a measure of open-ended questions.

**How it differs from its siblings:** Unlike the [Filing Change Tracker](/projects/filing-change-tracker), which compares the text of two 10-Ks, and the [Filing Research Assistant](/projects/filing-research-assistant), which answers from quoted narrative passages, this project serves structured XBRL numbers and computes ratios, and the server itself calls no model.

[Run the keyless Apple demo](https://github.com/RahilBhavan/financial-metrics-analyst#run-it) · [Inspect the evaluation results](https://github.com/RahilBhavan/financial-metrics-analyst/blob/a19a324/reports/evaluation.json)

## How it works

In T3, the model interprets the question and selects local tool calls. Python reruns those calls and renders the answer from the validated results. The local tools also run without a model account.

The optional MCP (Model Context Protocol) server runs over stdio without requiring the MCP SDK. It exposes 7 tools with closed input schemas and full nested output schemas. Four SEC tools resolve a company, return annual or quarterly facts and calculate metrics: revenue, gross profit, operating income, net income attributable to the issuer, gross and operating margin, and revenue growth. Three read-only treasury tools serve per-share figures for Strategy, BitMine and SharpLink from a frozen export of [dat-accretion](https://github.com/RahilBhavan/dat-accretion).

The selector picks one fact per period by exact dates, approved US-GAAP tag, form and filing cutoff, records rejected candidates and revisions, and computes exact rational ratios. When it can't answer safely, it says so. "Microsoft profit 2025" returns `needs_clarification`, an unsupported metric returns `refused`, and a newer conflicting filing blocks a stale value. The Kraft Heinz reference case flags FY2017 operating income restated from $6,773M to $6,057M.

The October experiment below used a Claude draft-and-check workflow. A tracer checked numbers against that run’s tool results and withheld answers that still contained an untraced number after one rewrite.

## Results

These come from one run on 2026-10-21 with `claude-haiku-5-5` through the Claude Code CLI. The 50 tasks were committed before any agent run.

| Check | Result |
| --- | ---: |
| Correct tool and arguments, 42 in-scope tasks | 42 / 42 |
| Expected numbers quoted in the delivered answer | 41 / 42 |
| Numbers in delivered answers traced to a tool result | 368 / 368 |
| Numbers in first drafts traced, before the gate | 379 / 383 |
| Out-of-scope refusals | 8 / 8 |
| False refusals on in-scope tasks | 0 |
| Mean cost per task (CLI-reported, list price) | $0.0013 |

The withheld answer (Microsoft FY2026 gross margin) is worth reading. The first draft wrote a warning code as "older than 7 days", and the tracer, which doesn't read numbers inside identifiers, flagged the 7. That was a false positive. The rewrite then mistyped the period start date, and the gate caught a real error.

## How it was checked

- The repository records 209 passing unit tests, with one optional treasury snapshot rebuild skipped.
- The recorded source and intent evaluation passes 2,736 of 2,736 cases. The source checks compare results against transcriptions from issuer filings.
- The official `mcp==1.30.0` Python SDK passes 41 interoperability checks against the server.
- In the agent eval, expected numbers come from the same deterministic tools, so it measures tool use and quoting, not tool correctness.

## Limits and next steps

- Coverage includes 12 issuers and 72 reviewed quarters. Results outside the reviewed periods depend on new filing review.
- Follow-up development tests used two repeats on a limited question set and six tool-output injection trials. Five injection trials passed the strict end-to-end check. The sixth omitted an optional action filter.
- Tracing proves a number came from a tool result. It doesn't prove the number is attached to the right label.
- The Messages API backend has not been run live, and no live SEC refresh with a user's contact information was run.
- Independent portfolio work, not affiliated with the SEC, Anthropic or any issuer named here.

## Links

1. [Repository](https://github.com/RahilBhavan/financial-metrics-analyst)
2. [Agent design and the 50-task evaluation](https://github.com/RahilBhavan/financial-metrics-analyst/blob/main/docs/treasury-agent.md)
3. [Source and intent evaluation results](https://github.com/RahilBhavan/financial-metrics-analyst/blob/main/reports/evaluation.json)
4. [T3 setup and keyless local examples](https://github.com/RahilBhavan/financial-metrics-analyst/blob/main/docs/t3.md)

---

**Completed:** October 21, 2026
