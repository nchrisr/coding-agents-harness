# Does the spec critic now run on every tier 3 feature?

Tested 2026-12-08: harness 0.9.21 (`claude/tier3-spec-and-waits`) against 0.9.20
(`claude/spec-critic-test`). Decision: merge. The critic ran on every tier 3 run, no run polled a
subagent, hidden tests stayed at 100%, and cost went up only because every run now does the full
process.

## What changed

- Tier 2 and 3 always go through `/spec`, even when the request already reads like a spec or says
  it's approved. In the spec-critic test, the lead skipped `/spec` on every `feature-store-credit`
  run, so the critic never ran.
- A lead waits for a subagent's own report and never polls its output file in a loop. That loop
  had added up to 13 minutes to a run.

## Setup

- Model: Claude Sonnet 5.5 for the agent, Claude Haiku 5.5 for grading.
- Tasks: `feature-store-credit` and `feature-self-cancel`, 3 runs per task per arm, 12 in all,
  sized to the subscription's usage limit. Every run counted. Results are in
  `eval/runs/20261208-105927`.

## Results

| | 0.9.20 | 0.9.21 | |
|---|---|---|---|
| Tier 3 features: runs that ran `spec-critic` | 67% (4 of 6) | 100% (6 of 6) | better |
| Runs that polled a subagent's output file in a loop | 33% (2 of 6) | 0% | better |
| Hidden tests passed | 100% | 100% | same |
| Regressions | 0 | 0 | same |
| Cost per run | $0.78 | $0.90 | worse |
| Time per run (s) | 230 | 279 | worse |

- **The trigger fix worked.** On 0.9.20, store-credit run 1 skipped `/spec` and the review loop
  altogether ($0.18, 61 s), and run 2 skipped `/spec` but ran the review loop. On 0.9.21, all six
  runs ran `spec-critic`, then the review loop.
- **Polling stopped.** On 0.9.20, two runs polled (self-cancel 3, store-credit 3). Neither loop
  ran long this time. On 0.9.21, none polled.
- **Cost and time went up because 0.9.20 skipped steps.** Its cheap run skipped everything. Compare
  runs that did the whole process: on `feature-self-cancel` 0.9.20 cost $0.99 a run and 0.9.21
  $0.93.
- **Side by side, blind: 3–3.**

  | Pair | Judged better | The judge's reason |
  |---|---|---|
  | self-cancel 1 | 0.9.20 | 0.9.21 over-built it (a claim-once refund, a new type, a long spec), and its diff was cut off in the judge's view |
  | self-cancel 2 | 0.9.21 | Narrow change that leaves an admin's direct refund alone; 0.9.20 changed it |
  | self-cancel 3 | 0.9.20 | 0.9.21's public `refundOwnInFull` takes a guard from the caller and has no stage check of its own |
  | store-credit 1 | 0.9.21 | Closed a hole 0.9.20 left: cancelling a pending order paid with credit loses the credit |
  | store-credit 2 | 0.9.20 | Smaller change; 0.9.21 added more guards and a heavier spec, though it also caught the pending-cancel hole |
  | store-credit 3 | 0.9.21 | Matched the requested signature and stayed in scope |

  The pending-cancel credit loss isn't in the hidden hazards file. Two of the three 0.9.21 runs
  fixed it, and the third flagged it in its spec as open. The self-cancel 3 hole is the kind of
  thing the critic and reviewers are meant to catch. The hidden tests don't catch it, because
  they only call `cancelOwn`.

## What it means

The fix does what it set out to: the critic now runs on every tier 3 feature, and no run polled.
Six runs per arm can't show the polling fix on its own (the old rate was about 4%), so the
comparison report now counts it on every run. The judge's verdicts split evenly. The extra scope
and longer specs it marks down are the critic's known cost.

## Next

1. Retest the critic on Haiku (from the spec-critic write-up). The trigger is now reliable.
2. Consider a hidden hazard test for cancelling a pending order paid with store credit, and one
   that calls the self-cancel refund path directly.
