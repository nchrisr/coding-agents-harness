# Postmortem: the first Freehand eval run counted nothing

**Date:** 2026-12-08
**Impact:** 20 of 20 Freehand runs were thrown out as invalid. $1.47 of API credit spent with no usable result. No wrong results were published.
**Status:** fixed and verified with one real run ($0.12) before rerunning the full set.

## What happened

We added Freehand (Microsoft Research's minimal coding agent, v0.1.3) to the eval as a third agent, next to Claude Code and Codex, running inside a Docker sandbox. The adapter (`freehand_agent.py` and `freehand_transcript.py`) passed the dry run. The first real run then marked every run "DOESN'T COUNT: no session event: the agent never started". On the harness arm, it also said "the reviewer definition file was never read".

Freehand had in fact run every time: each run cost a few cents and produced a full transcript.

## Root cause

The adapter was written against an assumed Freehand output format. The dry run tested it against a fake Freehand built from the same assumptions, so it could only prove the assumptions agreed with each other, never that they matched reality.

Real Freehand 0.1.3 differed in five places:

| What the adapter expected | What Freehand actually writes | Effect |
|---|---|---|
| Model name in the `session` stream event | In `session/config.json` | Model read as blank, so the runner rejected every run as "never started" |
| Commands in `tool_end` events | Only in `tool_start`; `tool_end` has no arguments | The checks run and the reviewer-file read were never seen |
| Duration as `duration_s` | `elapsed_s` in `.state/meta.json` | Time missing |
| Token usage in the final `result` event | Only in `.state/meta.json` | Tokens and cost read from the wrong place |
| Cache writes ignored | `cache_write_tokens` in `meta.json` | Token totals slightly low |

Freehand also reports a finished run as `done`, where Claude Code says `success`. The adapter already handled that.

## What went right

- **The eval refused to score bad runs.** Invalid runs are excluded rather than scored as failures, so no wrong numbers came out. The mistake cost $1.47.
- **The canary check worked.** A distinctive line from AGENTS.md appeared in the harness arm's first model request and not in the no-harness arm's. Freehand's own `project_instructions` setting said "on" in both arms, so checking that flag alone would have been misleading.
- **The sandbox held.** Everything ran in the hardened container (non-root, all capabilities dropped, no new privileges, process limit, only the results folder mounted).

## Fix

- The transcript reader now takes the model from `session/config.json`, commands from `tool_start`, duration from `elapsed_s`, and tokens, including cache writes, from `meta.json`.
- The dry run's fake Freehand now uses the real field names.
- Verified with one real run inside the container (one review task, harness arm, $1 cap): it counted, the canary and reviewer-file checks passed, and grading worked, for $0.12 in 57 seconds.

## Lessons

1. **Build test fakes from a recording of one real run, not from documentation.** Save one real Freehand session as a fixture and have the dry run read it.
2. **Run one cheap real run before any paid batch.** A $0.12 smoke run would have caught all five mismatches.
3. **Make failure messages precise.** "Model not found in session config" would have pointed at the cause; "the agent never started" pointed away from it.
4. **Prove what the model saw, not what a setting says.** Keep the canary check as the way to tell harness and no-harness runs apart.

## Follow-ups

- [ ] Record one real Freehand session as a dry-run fixture.
- [ ] Add a one-run smoke step to the eval README before paid runs with a new agent.
- [ ] Reword the invalid-run messages to name the missing field.
