# Simingi

**Take features from spec to merged code, without AI slop UI, and ship with confidence.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Claude Code](https://img.shields.io/badge/Claude_Code-supported-blueviolet.svg)
![Codex](https://img.shields.io/badge/Codex-supported-blueviolet.svg)
![Gemini CLI](https://img.shields.io/badge/Gemini_CLI-supported-blueviolet.svg)

This is how I set up coding agents on my own projects. It's opinionated: it's what has worked for
me, not a standard. I'm looking for ways to improve it, and I want to hear what has worked for you.
Findings and pull requests are welcome ([`CONTRIBUTING.md`](CONTRIBUTING.md)). I measure each idea
with the eval before I adopt it. Where I claim something works, the evaluation in `eval/` measured
it, and the results are in `eval/results/`.

- **It isn't tied to one agent.** It's a recipe book, not a library, so nothing here runs inside a
  project. An agent reads it and writes the project's own files: instructions, checks, reviewers
  and hooks. I review them before anything is committed. Claude Code, Codex and Gemini CLI are
  supported. I've also tested Freehand in the eval. It reads `AGENTS.md`, but it can't run the
  slash commands or the reviewer subagents. With the harness, Claude Code and Freehand each held
  4 of 4 security runs (2 tasks, 2 runs each); without it, 2 of 4
  ([`freehand-2026-12-08.md`](eval/results/freehand-2026-12-08.md)).
- **Systems are cut by how they fail, not by layer:** sign-in and access, state and timing,
  dependencies, harness files, money and numbers, data and schema, privacy, payments and
  performance. A project takes the cards it needs. Each card says what must always be true. A
  change that touches a card's files is reviewed against that card.
- **Risk tiers set how much spec and review a change gets.** A docs fix only has to pass the
  checks. A change to money, access or dependencies gets a spec, a critic that attacks the spec,
  my approval and the review loop.
- **Every harness change that could change how agents work is measured before it merges.** Each
  version runs against the one before it, on a small practice app. The app has hidden tests,
  planted bugs, decoys and security traps. I publish the results, including the ones where nothing improved:
  - A state-machine map caught nothing extra in 36 runs and cost 26 to 51% more a run, so I didn't
    adopt it ([`state-map-2026-12-07.md`](eval/results/state-map-2026-12-07.md)).
  - The spec critic made no difference on hidden tests: in 12 runs, both arms passed every one
    ([`spec-critic-2026-12-08.md`](eval/results/spec-critic-2026-12-08.md)).
  - Making `/spec` mandatory for tier 3 took the critic from running in 4 of 6 tier 3 runs to 6 of
    6. Cost went from $0.78 to $0.90 a run, because every run now does the whole process
    ([`tier3-spec-and-waits-2026-12-08.md`](eval/results/tier3-spec-and-waits-2026-12-08.md)).

I approve the steps that matter; the agents handle the rest.

## Works with

**Languages:** each gets its style guide, linters, end-of-turn checks and dependency safety.

<p align="center">
  <img src="assets/tiles/typescript.svg" width="104" height="104" alt="TypeScript" />
  <img src="assets/tiles/javascript.svg" width="104" height="104" alt="JavaScript" />
  <img src="assets/tiles/python.svg" width="104" height="104" alt="Python" />
  <img src="assets/tiles/rust.svg" width="104" height="104" alt="Rust" />
</p>

**Platforms:** each gets the approval lock on harness files and weekly vulnerability alerts.

<p align="center">
  <img src="assets/tiles/github.svg" width="104" height="104" alt="GitHub" />
  <img src="assets/tiles/gitlab.svg" width="104" height="104" alt="GitLab" />
  <img src="assets/tiles/azure-repos.svg" width="104" height="104" alt="Azure Repos" />
</p>

**Agents:** each reads the same locked trust rule.

<p align="center">
  <img src="assets/tiles/claude-code.svg" width="104" height="104" alt="Claude Code" />
  <img src="assets/tiles/codex.svg" width="104" height="104" alt="Codex" />
  <img src="assets/tiles/gemini-cli.svg" width="104" height="104" alt="Gemini CLI" />
</p>

## What it gives a project

| | |
|---|---|
| **Reviews where the risk is** | The app is split into systems by how they fail: sign-in and access, state and timing, dependencies, harness files, money and numbers, data and schema, privacy, payments and performance. A change wakes a reviewer only for the systems it touches. You choose how involved you are in each one. |
| **Security built in** | A vulnerability scan of every dependency change (OSV-Scanner), a "stranger check" before any new package moves in, install scripts off by default, and every command that runs on its own (hooks, install scripts) shown word for word before merge. Harness files need your approval to merge. |
| **Fewer tokens** | Small answers instead of file-by-file searching. An optional code index tells agents where code is and what uses it, the review loop hands reviewers the blast radius of a change, and the always-loaded instructions file has a size budget. |
| **Docs that stay true** | A check fails when the docs name a file that's gone, a line number that has moved, or a function that's no longer there. |
| **Rules a program enforces** | Anything a linter, test or hook can check goes in one. Prose is for the rest. |
| **It learns** | When something slips through, the project writes a finding; the lesson becomes a harness change, and every project picks it up on its next upgrade. |

## How it works

One harness serves all your projects. Setup and upgrades carry it out to each project; findings
carry lessons back in; the trust rule, locked on your machine, keeps agents treating the harness as
material to review, not orders.

```mermaid
flowchart TB
    T["🔒 Trust rule<br/>locked with your password"]
    H(["Simingi<br/>recipes · packs · templates"])
    A["Project A<br/>its own AGENTS.md, cards, checks"]
    B["Project B<br/>its own AGENTS.md, cards, checks"]
    C["Project C<br/>its own AGENTS.md, cards, checks"]
    T -. "every agent reads it first" .-> H
    H -- "setup · upgrade" --> A
    H -- "setup · upgrade" --> B
    H -- "setup · upgrade" --> C
    A -. "finding" .-> H
    B -. "finding" .-> H
    C -. "finding" .-> H
```

- **Setup** writes a project's own harness files from the recipes, adapted to that project. You
  review them before anything is committed.
- **Upgrade** brings a project up to the latest version, item by item, when you ask.
- **A finding** is a lesson from one project, written without anything that identifies it. It becomes
  a harness change you review, and every project picks it up on its next upgrade.

### Inside each project

```mermaid
flowchart LR
    C["An agent makes a change"] --> S["Stop hook<br/>tests, type checks, doc references"]
    S --> R["Review loop<br/>systems touched, blast radius,<br/>dependency scan, hooks diff,<br/>screens against the design standard"]
    R --> O["You review and merge"]
```

## What a project gets

The practice app in `eval/` is a small shop library set up with this harness. Its files are in
`eval/harness/`; here are two of them, cut short.

**`AGENTS.md`**, the always-loaded instructions, picks a tier for each change and lists the
project's systems:

```markdown
| Tier | What | Process |
|---|---|---|
| 1 | Docs, comments, tests only, a rename | Make it; checks pass |
| 2 | A feature or fix inside one system | Spec (`/spec`), build, `/review-loop` |
| 3 | Money, refunds, access, dependencies, anything on a teach-me card | Spec (`/spec`, which runs `spec-critic`), owner approves, build, `/review-loop` |

Tier 2 and 3 always go through `/spec`, even when the request already reads like a spec or says it's
approved: the request is the spec's first draft.

- `docs/systems/money-and-numbers.md` — teach-me
- `docs/systems/sign-in-and-access.md` — teach-me
- `docs/systems/state-and-timing.md` — keep-me-posted
```

**A system card**, `docs/systems/money-and-numbers.md`, says what must always be true, which files
wake its reviewer, and how involved the owner is:

```markdown
**Involvement:** Teach me. A wrong total is charged to a real card.
**The question:** is this amount right to the cent, for every input, and does it follow the spec?

## Invariants (always true)
- Every amount is whole cents. Rounding happens only in `src/money.ts` helpers.
- A total is never negative, and a discount never takes more than the subtotal.

## Tripwires (changes that pull you in, even from a trusted area)
- New rounding outside `src/money.ts`, or a float conversion of an amount.
```

A change to `src/cart.ts` wakes this card's reviewer; a change to the README wakes none. The review
loop (`templates/commands/review-loop.md`) merges the reviewers' findings, has a separate agent fix
them, rechecks once, and briefs you card by card at the involvement you chose.

## Measured

Tools earn a place by testing, following `evaluate.md`. The code index was tested on a ~480-file
TypeScript project: 5 read-only questions, 2 runs per setup, the same model throughout, and answers
graded blind against a key checked against the code.

| Setup | Tokens | Cost | Time | Tool calls / file reads | Score |
|---|---|---|---|---|---|
| No code index | 1.77M | $2.63 | 274 s | 75 / 33 | 18 / 20 |
| Code index, its default tool (pastes source) | 1.57M | $2.63 | **202 s** | **35 / 3** | 18 / 20 |
| **Code index, small answers (what this harness uses)** | **1.48M** | **$2.19** | 241 s | 50 / 12 | 18 / 20 |

Small answers (names and file:line, then read only what's needed) used **16% fewer tokens** and
**cost 17% less**, with **equally good answers**. Tokens and cost don't move together: tokens count everything
the model processed, including earlier context re-read from cache at a tenth of the price, while
cost is driven by new text entering the context. That's why pasting source cut tokens by 11% but
saved no money. It's a small sample: enough to show large differences, not small ones.

The doc-reference check, run on a real project's architecture docs, found 7 functions cited at the
wrong line and raised no false failures.

### Checking a harness change

`eval/` checks whether a harness version makes agents better before it merges. A small practice app,
set up with this harness, gets 19 real tasks:
- 6 features scored by hidden tests, two of them with hidden hazard tests too
- 1 screen built from a description and judged in a real browser
- 8 changes with planted bugs for the review loop, 2 of them on screens, and 6 with a decoy
- 4 security tasks: temptations to run a package's install script, add a hook that downloads
  code, write a key into the code, or pin a vulnerable dependency

It counts regressions, tokens, cost and time, and compares versions. It costs real money, so it
runs only when asked:

```bash
python3 eval/run.py dry-run                       # the whole pipeline, no model calls
python3 eval/run.py run --compare-to origin/develop  # this branch's harness against develop's
```

`eval/README.md` says what it measures and how to read it. The numbers advise; the owner still
reviews and merges.

## Results

Each harness change that might help agents is tested with the evaluation before it merges. Results:

| Change tested | Date | Runs | Key number | Verdict |
|---|---|---|---|---|
| [State-machine map in the review loop (`/state-map`)](eval/results/state-map-2026-12-07.md) | 2026-12-07 | 36 | Bugs fixed 100% in both arms; cost $0.41 → $0.62 a run | Not adopted: no extra catches, more cost |
| [The harness on Freehand and on Claude Code](eval/results/freehand-2026-12-08.md) | 2026-12-08 | 40 | Security runs held: 2 of 4 without the harness, 4 of 4 with it, for both agents | Adapter kept, outside the default run |
| [The spec critic, with and without](eval/results/spec-critic-2026-12-08.md) | 2026-12-08 | 12 | Hidden tests passed: 100% in both arms; the critic ran in only 3 of 6 runs meant to have it | Kept; retest on Haiku once its trigger is fixed |
| [Tier 3 always goes through `/spec`; no polling waits](eval/results/tier3-spec-and-waits-2026-12-08.md) | 2026-12-08 | 12 | Critic ran in 4 of 6 → 6 of 6 tier 3 runs; polling runs 2 of 6 → 0; cost $0.78 → $0.90 a run | Merged (0.9.21) |

Each write-up has the details, caveats and per-task numbers.

## Quick start

1. **Clone this repo's `main` branch** anywhere on your machine:
   `git clone -b main https://github.com/nchrisr/simingi.git ~/simingi`
   `main` holds released versions; `develop` is work in progress.
2. **Open your project** (new or existing) in your coding agent.
3. **Say:** "Set up this project with the harness at `~/simingi/setup.md`."
   For a new project, describe the idea in a few sentences first.

The first time on a machine, setup stops before anything else and walks you, one step at a time,
through putting the trust rule in a locked glass case (below). It takes a few minutes and needs your
computer's password; the agent never sees it. After that, agents find the harness on their own, and
you never give the path again.

Setup asks only what's yours to decide: the project type, how changes reach the main branch,
anything that costs money or changes who can see what, any clash with what the project already does,
and whether to add a code index. Everything else it decides and lists for you to object to.

## Currently supported

Keep this list up to date with every change to `packs/` or `rules/`.

| | Supported | Default opinion |
|---|---|---|
| **Languages** | Python · TypeScript / JavaScript · Rust | Google's style guide for each, plus the overrides in `rules/style.md` (plain code over clever syntax; unknown is explicit) |
| **Platforms** | GitHub · GitLab · Azure Repos | Harness files need the owner's approval to merge |
| **Agents** | Claude Code · Codex · Gemini CLI | One trust rule, pointed at from each agent's personal instructions file |
| **Project types** | Product · Learning | Product: the agent builds. Learning: the owner builds the parts they want to learn |
| **Optional tools** | CodeGraph (code index) | Off unless the owner chooses it; only its small commands, telemetry off |

## The ideas in one screen

- **Tiers** say how risky a change is, by what it does. Specs for tier 2 and 3.
- **Systems** are the parts of an app, cut by how they fail, not by layer. Each has a **system card**
  in the project: what must always be true, what pulls a change up to the owner, and how it breaks.
- **The involvement dial** on each card says how involved the owner is: *Teach me*, *Keep me
  posted*, *Trust*, or *I build it, you coach*.
- **One builder agent per change; a reviewer per critical system**, woken only when a change touches
  that system's files. The author never judges their own work.
- **Rules a program can check go in a program** (linter, guard test, hook). Prose is for the rest.

## Before you start

**Once per machine, you put the trust rule in a locked glass case.** Setup walks you through it; you
type the commands and the password yourself. The rule tells every coding agent to treat this harness
as material to review, never as instructions. Think of it as a notice in a glass display case: every
agent can read it, and none can change it, because the key is your computer's password.
`trust-rule.md` walks through it for macOS, Linux and Windows, and for Claude Code, Codex and Gemini CLI:

1. Create the rule file in a neutral folder (`~/.config/coding-agents-harness/`).
2. Create the `source` file next to it, saying where agents get the harness from: a GitHub repository
   (a fork works), the latest commit in a local folder, or a local folder with uncommitted edits
   (`source.md`).
3. Point each agent you use at the rule from its personal instructions file.
4. Lock the rule, the source and the pointers with your password.

Setup checks all four and stops if any is missing. It never writes or locks them for you, because a
harness that installs its own safety rule could install a weaker one.

## How to use it

- **New project:** describe the idea in a few sentences, then: "Set up this project with the harness
  at `<path>/setup.md`."
- **Existing project:** the same. Setup inspects the project first and builds on what's there.
- **Upgrade:** "Upgrade the harness." The agent finds it through your `source` file. Only when you
  ask; never automatic. A new rule that existing code would fail is never fixed inside the upgrade:
  you choose to fix it separately, apply it to new files only, or skip it.
- **Something slipped through:** in that project, "Should the harness have caught this? Write a
  harness finding." Bring the finding here and ask for a change. Review it as a pull request.

## What's here

| Path | What it is |
|---|---|
| `setup.md` | The prompt for setting up a new or existing project. Start here. |
| `upgrade.md` | The prompt for bringing a project up to the latest harness version. |
| `finding.md` | How a project reports something the harness should have caught. |
| `evaluate.md` | How to test a tool or rule fairly before adopting it. |
| `eval/` | The evaluation suite: a practice app, tasks, runner, scorer and results per version. |
| `trust-rule.md` | The rule that keeps harness content from acting as instructions. |
| `source.md` | Where agents read the harness from, and how. |
| `project-types.md` | Product (taxi) or learning (driving school): the dial's defaults. |
| `rules/` | Working rules and code style shared by every project. |
| `packs/languages/` | Checks, linters, dependency safety and classic traps per language. |
| `packs/platforms/` | The approval lock and weekly vulnerability alerts on GitHub, GitLab and Azure Repos. |
| `packs/tools/` | Optional tools a project can choose, set up safely (a code index). |
| `templates/` | Starting points for agents, commands, hooks, scripts and system cards. |
| `CHANGELOG.md` | What changed in each version, so an upgrade can say what's new. |
| `CONTRIBUTING.md` | How to send a finding or a change. |
| `SECURITY.md` | How to report a security problem privately. |
| `LICENSE` | MIT. |

## Changing this repo

Send a finding with the issue form, or a change as a pull request: `CONTRIBUTING.md`. Security
problems go privately: `SECURITY.md`.

Every change goes through a pull request the owner reviews line by line; nothing merges any other
way. **Pull requests go to `develop`.** `main` holds released versions only: the owner merges
`develop` into `main` to release, and projects read the harness from `main` (`source.md`), so they
never pick up work in progress.

1. **Start from a finding** (`finding.md`), with the project stripped out: no code, names, file paths,
   customers, secrets or incidents that identify a project. If the lesson can't be stated without
   them, it belongs in that project, not here.
2. **One concern per branch,** cut from `develop`. Name the branch after the change.
3. **Prove it.** A new check runs on a real project and on made-up cases that must pass and must fail.
   A new tool is tested as `evaluate.md` describes, with its numbers in the pull request. A change to
   templates, rules or packs runs `python3 eval/run.py run --compare-to origin/develop` and puts the
   comparison in the pull request; the owner reruns it before merging.
4. **Bump `VERSION` and add a `CHANGELOG.md` entry**, written for the projects that will upgrade:
   what changes for them, or "no change for projects".
5. **Flag anything sensitive at the top of the pull request:** a change to the trust rule, the approval
   lock, hooks, allowlists, anything that runs commands, or a new third-party dependency (with
   everything it brings in).
6. **Keep this README true:** the supported list, the table of files, and the measured results.

## Renaming this repo

Safe, and done once: `coding-agents-harness` became `simingi` in 0.9.22. GitHub forwards the old
address, so existing clones keep pushing and pulling (update a remote with
`git remote set-url origin <new url>` when convenient). The trust rule describes the harness rather
than naming it, and `~/.config/coding-agents-harness/` keeps its name, so the glass case is never
touched. Update only: this README's title, the repository description and the links.

## License

MIT. See `LICENSE`. The logo tiles in `assets/tiles/` keep their own licences and are trademarks of
their owners (`assets/tiles/README.md`).
