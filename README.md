# Kelvin Ops — Guardrailed Support Triage & Draft Copilot

Kelvin’s three agents handle about 1,800 emails a week, but the morning ticket export marks two serious complaints as closed. I built a queue that shows agents what to handle first and drafts replies from the available evidence, with **zero auto-sends** and just **6 of 24** messages worth considering for future automation.

## Quick links

- [Client note](./CLIENT_NOTE.md)
- Full 24-email audit · [Read the report](./output/triage-report.md) · [Inspect the JSON](./output/triage-results.json)
- Live interactive console · [Open live console](https://kelvin-ops.vercel.app/)

| Run | Follow the decision | Check the result | Next change |
| --- | --- | --- | --- |
| `npm install && npm run demo` | [One engine](./src/engine/index.ts) serves the CLI and console | [25 tests](./tests/guardrails.test.ts) passed across 7 suites | Detect mixed intents and verify thread identity |

## Run in one command (zero API keys required)

Tested with Node.js 22.18.0. From the repository root, run

```sh
npm install && npm run demo
```

The [CLI](./src/cli/run.ts) reads [Kelvin’s sample](./data/client-inbox.json) locally. It prints the mode, snapshot time, counts, a 24-row table from `m01` to `m24` and both output paths. Each run rewrites `output/triage-report.md` with individual decisions and drafts and `output/triage-results.json` with the full run summary.

| Command | Result |
| --- | --- |
| `npm test` | Run 25 Vitest guardrail tests. |
| `npm run dev` | Open the URL printed by Vite for the review console and sandbox. |
| `npm run build` | Build the static site in `dist/`. |
| `npm run typecheck` | Check the engine, CLI, UI and tests with strict TypeScript. |
| `npm run demo -- --llm` | Optionally polish eligible `DRAFT_READY` replies with `gpt-4o-mini` after redaction. |

Set `OPENAI_API_KEY` in the shell only for polishing. [`.env.example`](./.env.example) documents the variable. Local `.env` files are ignored and the CLI doesn’t load them automatically. Without a key the CLI stays deterministic. With one, it sends the sanitized body and selected schedule fields. Request failures, detected Aadhaar or phone patterns, changed ticket IDs or dates, and missing product or slot details trigger fallback to the original draft.

## What happened on all 24 sample messages

The 07:00 IST snapshot contains 13 service tickets. The first four rows partition the inbox. The remaining rows measure privacy and send eligibility across those same messages.

| Measure | Result | What mattered |
| --- | ---: | --- |
| `ESCALATE_URGENT` | 4 | Burning microwave (m11), cash demand (m20), consumer forum threat (m03) and third AC follow-up (m15). |
| `DRAFT_READY` | 8 | 6 future scheduled lookups (m05, m09, m12, m17, m19 and Hinglish m24), plus same-day m01 and repeat m22 — all held for review. |
| `ROUTE_HUMAN_ACTION` | 10 | Refunds (m02, m18), cancellation (m13), incomplete ID (m14), post-7 AM gap (m21), warranty docs (m08), unassigned/awaiting part (m04, m10), repeat pre-slot (m07) and missing booking SOP (m23). |
| `NON_CUSTOMER_IGNORE` | 2 | Route m06 to Accounts Payable and archive m16 without replying. |
| PII redactions | 2 | Aadhaar in m08 and a mobile number in m03. |
| Live auto-sends | 0/24 | No email transport is connected. |
| Future auto-send candidates | **6/24 (25%)** | m05, m09, m12, m17, m19 and m24 need live verification before any automation. |

## How it works

The CLI, Vitest and static React console call the same browser-safe TypeScript engine in [`src/engine/`](./src/engine/). Only the CLI handles audit files. The console calls `triageInboxSync` and the sandbox calls `triageSingleMessage` without a backend.

```text
├── types.ts        Input, policy and audit contracts
├── piiFirewall.ts  Mask Aadhaar and Indian mobile patterns
├── parser.ts       Redact first, normalize references, detect language and group threads
├── router.ts       Apply ordered rules, compare IST slots and collect reasons
├── drafter.ts      Compose grounded replies and verify optional model output
└── index.ts        Assemble individual decisions and inbox totals
```

## How I checked my own work

[25 automated tests across seven suites](./tests/guardrails.test.ts) cover the mistakes most likely to harm a customer.

1. Check Aadhaar and phone redaction, inspect outbound model payloads and reject leaked identifiers or changed ticket details.
2. Escalate safety, misconduct and legal threats at P0 even when a complaint’s ticket is closed.
3. Never guess a customer’s ticket from `SR-4011`.
4. Escalate the `SR-40112` thread as the visit window opens. Check `SR-40160` live before drawing conclusions from its absence.
5. Never confirm an unperformed cancellation or reply to supplier and sales mail.
6. Normalize Hinglish `sr 40133` and avoid promising an ETA for unassigned `SR-40130`.
7. Route unseen hazard and Hinglish emails and check that every sample has auto-send disabled.

**Verified locally and in browser.** Audited all 24 CLI rows, verified zero raw Aadhaar or phone patterns across terminal output and generated files, and tested the React console live in the browser across all four queues, multi-filter combinations (`Hinglish` + `Future Auto-Send Candidates`, `KH-` search), thread navigation (`m01 → m07 → m15`), unchanged vs. edited approval math (`50% (1/2)`), routing correction flags, `localStorage` persistence, `kelvin-review-audit.json` export, all four sandbox presets and an unseen `KH-99100` refund test. Strict TypeScript, all 25 Vitest tests and the production build pass. Optional OpenAI polishing was verified with mocked responses; no live API calls were made.

## How Kelvin’s team reviews, corrects & trusts output (Stretch 2)

1. In **Ops Review Queue**, filter **PII Only** to inspect masked text. Clear filters, open m01 and click through **m01 → m07 → m15** to see the handoff from Support to Dispatch.
2. Filter **Future Auto-Send Candidates**. Approve one unchanged, edit another inline and approve it. Use **Flag Routing Correction** on a third, choose a reason and add a note. Refresh and check all three decisions.
3. The unchanged approval rate divides candidates approved without edits by all reviewed candidates, using the latest decision per message. Those three actions should yield **1/3 (33%)** on a fresh log. **Export Audit Log JSON** downloads the full history. Before expanding automation, require over 98% unchanged approval and zero safety or routing misses on representative traffic.
4. In **Live Guardrail Sandbox**, run Safety Hazard, PII Leak Test, Hinglish Ticket Lookup or Truncated ID Trap. Change the email or receipt time and rerun against the same snapshot without affecting the queue.

**Production security.** The static bundle includes synthetic input and simulates actions in browser-local `localStorage`. Real customer records would stay server-side behind authentication, with only authorized, redacted views sent to agents.

## Running on 1,800 emails/week & rough cost (Stretch 1)

Plan for about **7,800 emails/month**, averaging **260/day**. Buffer morning peaks with a retry queue and deduplicate webhook deliveries before any send.

| Monthly cost | Assumptions |
| --- | --- |
| **$0 by default** | Local rules and templates make no model calls. |
| **$2–$5 model budget** | At [GPT-4o mini rates](https://developers.openai.com/api/docs/models/gpt-4o-mini) of $0.15 input and $0.60 output per million tokens, 800 input and 250 output tokens per email cost $2.11 for all 7,800 emails. Two passes cost $4.21. Polishing only the sample’s one-third draft-ready share would cost about $0.70 for one pass. |
| **Under $25 with selective escalation** | An additional [GPT-4.1](https://developers.openai.com/api/docs/models/gpt-4.1) pass on 10% of mail at $2 input and $8 output per million adds $2.81 at the same token lengths. |
| **$50–$150 infrastructure estimate** | Budget for webhook ingestion, retries, server-side redaction, monitoring and an encrypted audit database. Excludes vendor fees and integration work. |

The larger commitment is engineering time for live, read-only field-service (FSM) and order/refund (OMS) APIs, plus a separately scoped cancellation write API that verifies success. Allow **15 minutes per day** for the ops lead to review misses and edits during rollout.

## One thing I’d change next

I’d improve intent detection first. Keyword rules are easy to reproduce in a 60-minute first cut, but “Great, another visit and it still leaks” can slip past the repeat-failure rule. A single email can also ask for a schedule and report misconduct.

After deterministic redaction, I’d add a structured-output LLM classifier before routing. A strict JSON schema would require multiple intents, evidence and confidence per intent. I’d tune confidence thresholds against agent corrections and send ambiguous cases to human review. Deterministic safety and legal checks would retain veto power, and the ticket verifier would still reject changed details. I’d also thread by `Message-ID`, `In-Reply-To` and verified sender so sharing a ticket reference alone could never expose another customer’s history.
