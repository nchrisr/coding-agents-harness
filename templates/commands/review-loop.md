---
description: Review a finished tier 2 or 3 change with a general reviewer, one system reviewer per touched card, a UI reviewer when it shows on screen, and a separate fixer; then brief the owner by the dial
argument-hint: <spec path, if not obvious from the branch>
---

Run the review loop for the change on the current branch (a feature branch, or `main` in a project
that commits straight to it; a dry run uses a throwaway branch). Spec: $ARGUMENTS

Tier 2 and 3 only. Tier 1 changes skip this. Run it after the change is built and its checks pass, and
before the demo, the commit of the fix-ups and the PR.

**The point is that the author doesn't judge their own work.** Pass each agent only what's listed below.
Don't explain what you built or why, don't filter the findings, and don't add your view of them.

0. **Set aside what isn't yours.** The change is what this session wrote, not everything that differs
   from the base. List the untracked files (`git ls-files --others --exclude-standard`) and pick out
   any this session didn't create, such as the owner's scraps or notes. Those are the **set-aside
   paths**: kept out of every `git add`, every script below and every brief. Say so in one line,
   naming them. If you can't tell whether a file is yours, ask before going on.

1. **Find the systems.** First the base: where this branch left the branch it will merge into. Run
   the scripts below without one the first time: each prints on stderr the base it chose, from the
   remote's default branch. If this change merges into a different branch (a release into `main`,
   say), use `git merge-base origin/<that branch> HEAD` instead. That commit is `<base>` from here on.
   Run `scripts/systems-touched.sh --exclude <path> … <base>`, one `--exclude` per set-aside path,
   from the repo root.
   It lists on stderr the untracked files it counted: if one isn't yours, set it aside and run it
   again. Each stdout line is a card, its setting for this change, and why it woke.
   Cards set to `trust` need no reviewer. Then run `scripts/blast-radius.sh <base>`: the functions the
   change touched and every other file that uses them. Keep its output unchanged.

2. **Review, in parallel.** Start, in one message (each reports back by itself; don't poll its output
   file from the shell or a monitor):
   - the `reviewer` subagent with only: the branch, that the change is everything since `<base>`
     committed or not, apart from the set-aside paths (named), the spec path, the blast-radius output,
     and that findings come back in its numbered format;
   - one `system-reviewer` subagent per touched card set to `teach-me` or `keep-me-posted`, with only:
     the branch and base, the set-aside paths, the spec path, the card path, its setting, why it woke,
     and the blast-radius output;
   - if the change shows on screen (a screen, a shared component, styles or theme) and the project
     has `docs/design/standard.md`: first take screenshots yourself, the way `AGENTS.md` says to see
     a screen, of each screen the change touches, in the states the spec names, at desktop and phone
     width (1280 and 390 pixels), saved outside the repo. Then start the `ui-reviewer` subagent with
     only: the branch and base, the set-aside paths, the spec path and the screenshot paths, each
     named by screen, state and width. If `AGENTS.md` gives no way to see a screen, tell it there are
     no screenshots.

   If `harness-files` is touched, also run `scripts/hooks-diff.sh --exclude <path> … <base>` yourself and keep its output
   unchanged for step 6; pass it to that card's system reviewer too. If `dependencies` is touched, do
   the same with `scripts/deps-check.sh`, with the same excludes.

   Merge every numbered finding into one list, renumbered, each keeping its wording and `[card]` tag
   (`[ui]` for the UI reviewer's). The UI reviewer's notes are not findings: keep them for step 6.
   Add, as findings too, any problem a system reviewer noted outside its own card, tagged
   `[noticed by <card>]`, word for word. Where several findings describe the same problem in the same
   place, keep one, with every reviewer's tag, and note how many reviewers raised it; count it once.
   Keep the system reviewers' briefings aside for step 6. If there are no findings, skip to step 6.

3. **Fix.** First stage the author's work, so that whatever changes after this point is the fixer's:
   `git add -A -- . ':(exclude)<path>' …`, one exclude per set-aside path; never a bare `git add -A`.
   Check `git status` shows none of them staged. Then start the `fixer` subagent with only the branch,
   the set-aside paths, the spec path and the merged findings, word for word.

4. **Recheck, once.** If the fixer changed any file, start a new `reviewer` in recheck mode with the
   branch, the spec path and the fixer's changes: plain `git diff` of the files it listed, plus the full
   contents of any file still untracked that isn't set aside. Anything this raises goes to the owner as
   flagged. Never run a third round.

5. **Confirm.** Run the same checks as CI yourself, and the UI tests if the change shows on screen. If
   any fail, say so with the output. Don't change the fixer's work to make them pass; flag it instead.

6. **Tell the owner, by the dial,** in plain language:
   - **Teach me** cards: each system reviewer's briefing, one system at a time, checking it makes sense
     before the next. For `harness-files`, show the hooks diff word for word first, before any summary.
   - the counts: findings, fixed, rejected, flagged; then each flagged item as a question, one at a
     time, with what happens either way.
   - **Keep me posted** cards: their paragraphs go in the PR summary, not in chat.
   - the UI reviewer's notes, if any, in one short list, and the screenshots' folder.

   An answer that needs a code change is made here, by you, as an ordinary edit, and noted.
   Report any security hole the change doesn't fix in chat only.

7. **Commit,** after the demo if there is one, in two commits: first what's staged (`git commit`,
   without `-a`), the change itself; then stage again with the same excludes as step 3 and commit the
   fixer's changes and owner-decided edits as "Address review findings". Before each commit, check
   that no set-aside path is staged.

8. **Summarise on the PR** once it's open, as one comment written to a scratch file first:

   ```markdown
   ## Review loop

   Systems: <card> (<setting>, <why>), …
   Reviewer findings: <n> (+<m> from the recheck). Fixed <n>, rejected <n>, flagged <n>.

   **Found**
   - <finding, one line> (`file`) [card]

   **Fixed**
   - <finding> (`file`) — <how>. Test: <test name>

   **Rejected**
   - <finding> (`file`) — <why>

   **Flagged, and what the owner decided**
   - <question> — <answer>

   **Keep me posted**
   - <card>: <paragraph>
   ```

   Leave out any heading with nothing under it. Never include a security hole this change doesn't fix.

9. **After it merges and ships,** the spec has done its job. In the next change in this area (or a
   small cleanup), copy any decision that outlasts the change into the decisions doc, with the spec's
   file name, and delete the spec. Keep the folder to work in progress.
