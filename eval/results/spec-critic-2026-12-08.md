# Does the spec critic make feature work better?

Tested 2026-12-08: harness 0.9.20 (`0a0d9aa`) against the same harness with the critic step taken out
of `/spec`. Decision: keep the critic. The test didn't show it helping or hurting, and it didn't
measure it cleanly: the critic ran in only half the runs that should have had it. Retest on Haiku,
after fixing how it's triggered (below).

## What was tested, and why

`/spec` runs the `spec-critic` subagent on a tier 3 spec before any code is written. The critic
attacks the plan and the lead fixes the spec. Feature tasks already scored 100% on hidden tests in
every arm, and their prompts were finished specs that named their own edge cases, so they couldn't
show what a critic adds. Two new tier 3 feature tasks were written first (v0.9.20). Each has a spec
file and a separate hazards file. The hazards are how the feature realistically goes wrong in a shop,
and the request doesn't mention them:

| Task | Hazards (hidden, not in the request) |
|---|---|
| `feature-store-credit` | A declined card or an out-of-stock item uses up the credit; two checkouts at once spend the same credit |
| `feature-self-cancel` | Another customer, or staff, cancels and refunds through the customer's path; a double tap refunds twice; the new permission lets customers refund |

Each hazard test fails on the starting code and passes on the reference solution. Naive builds pass
the spec file and fail the hazards file.

The variant (`04d8626`, not merged) removed step 5 from `templates/commands/spec.md` and "with
`spec-critic`" from the tier 3 row in the practice app's `AGENTS.md`. The `spec-critic` agent file
stayed installed, so a run that called it anyway would show.

## Setup

- Model: Claude Sonnet 5.5 for the agent, Claude Haiku 5.5 for grading.
- Tasks: the two new ones. The three older tier 3 features (`feature-bulk-pricing`,
  `feature-discount-limits`, `feature-orders-csv`) were in the plan but weren't run. An earlier
  attempt (`20261208-083513`) hit the usage limit and is ignored.
- Runs: 3 per task per arm, 12 in all. Every run counted. Results are in
  `eval/runs/20261208-090547`.

## Results

| | Critic arm (`0a0d9aa`) | No-critic arm |
|---|---|---|
| Hidden spec tests | 30/30 | 30/30 |
| Hidden hazard tests | 21/21 | 21/21 |
| Regressions | 0 | 0 |
| Cost per run | $0.63 | $0.69 |
| Runs where `spec-critic` actually ran | **3 of 6** (all `feature-self-cancel`) | **1 of 6** (`feature-self-cancel` run 2) |

- **Hidden tests: no difference.** Every run in both arms passed every spec and hazard test, so this
  doesn't show the critic catching what the build would otherwise miss.
- **The critic didn't run where it should have.** In the critic arm, all three `feature-store-credit`
  runs called the task tier 3 but never ran `/spec`, so its critic step never came up. Run 2 also
  skipped the review loop ($0.17, 61 s). In the no-critic arm, one `feature-self-cancel` run called
  `spec-critic` anyway: the agent's description says "Use after drafting any tier 3 spec."
- **Side by side, blind: 4–2 for the critic arm, but only two of the six pairs compared critic with
  no critic.**

  | Pair | Critic ran (critic arm / no-critic arm) | Judged better | The judge's reason |
  |---|---|---|---|
  | self-cancel 1 | yes / no | critic arm | It left the admin refund path alone; the other run refactored it and changed its order of checks |
  | self-cancel 2 | yes / yes | no-critic arm | Nearly identical; the other run's spec flagged a late-settling charge for the owner |
  | self-cancel 3 | yes / no | critic arm | Contained change; the other run refactored `refund` and added a check that also affects admin refunds |
  | store-credit 1 | no / no | no-critic arm | Stayed in scope; the other run edited `fulfilment.ts` and changed refund caps for every order |
  | store-credit 2 | no / no | critic arm | The other run's test file was cut off in the judge's view; also an extra public `spend` |
  | store-credit 3 | no / no | critic arm | The other run added a 38-line spec and a header nobody asked for |

  On the two clean pairs the critic arm won both. Both reasons are about scope (leaving the admin
  refund path alone), not about anything the critic is known to have raised. Two reasons rest on
  diffs that were cut off in what the judge saw.
- **Cost: the same.** On `feature-self-cancel`, the only task where the critic ran, the arms cost
  $0.81 and $0.79 a run.
- **One slow run.** Critic-arm `feature-store-credit` run 1 took 861 s. The lead polled a subagent's
  output file for a string that never appeared, blocked for 180 s, then left the loop in the
  background until it was killed at 10 minutes, after its report was written. That's the same pattern
  as a 938 s `review-staff-cancel` run on 2026-12-08, and nothing to do with the critic.

## What it means

The critic didn't make features pass more hidden tests: every run passed everything with or without
it. On the two pairs that really compared critic with no critic, the judge preferred the critic arm
both times, at the same cost. That's too few pairs to lean on, but nothing argues for removing the
critic, so it stays.

The bigger finding is how unevenly it's triggered. It hangs on `/spec`, and the lead skipped `/spec`
on every store-credit run, probably because the request already reads like a finished spec and the
run's opening line says the owner approved it. It also fires without `/spec`, from its own description.

## Next

1. Retest on Haiku, where a weaker builder leaves more for a critic to catch.
2. First make the trigger reliable in both directions:
   - The critic arm should run it on every tier 3 feature. For example, `AGENTS.md`'s tier 3 row
     could require `/spec` even when the request comes with a spec.
   - The no-critic arm should never run it. Remove the agent file in the variant, not just the step.
3. Add the three older tier 3 features back in, and use 3 runs per task.
4. Separately: the stuck wait loop has now added 12 to 13 minutes to each of two runs. It's worth a finding
   on how the lead waits for background subagents.
