# Walkthrough in the terminal

The path when no IDE Window answers: the same Walkthrough as plain text, with `file:line` references the Reviewer Cmd/Ctrl-clicks to open. It is a whole Walkthrough, not a lesser one. Reading, planning, Narration, Challenges and Checkpoints follow [SKILL.md](SKILL.md) §2–§5, with the differences below. There is no `challengeLevel` setting here: the level is `auto` unless the Reviewer asks for another in the conversation. There is no Track record either: give no Grades (SKILL.md "Grading the answer" does not apply) and start `auto` at `light`. Tone (SKILL.md §4) covers everything you say to the Reviewer here: Step text, the plan and ledger, follow-ups, reveals, recaps, switch announcements and the close-out summary.

## Scope

The default is the current branch against where it forked, plus uncommitted work:

```bash
base=$(git merge-base HEAD origin/HEAD 2>/dev/null || git merge-base HEAD main 2>/dev/null || git merge-base HEAD master)
git diff --stat "$base"
git status --short   # untracked files are part of the Change too
```

An argument overrides it: a PR number (`gh pr diff 42`), a branch, a directory, a file, or a feature ("the retry logic"). For a feature, the scope is whatever a reader needs to understand it, not only files whose names match. If the scope is genuinely ambiguous (a dirty working tree *and* branch commits, say), ask once with your Harness's question tool if it has one (`AskUserQuestion` in Claude Code), else a short numbered list, the candidate scopes as options.

## The plan and the ledger

When the Change gets an Overview (SKILL.md §3), open with it, as [overview.md](overview.md) says for the terminal path. Otherwise say in one line why it has none.

Then give the scope, the ordered Step titles one per line under their Chapters, each Chapter ending on its Checkpoint (none at `off`), and the **ledger**: every file in scope that gets no Step, with a one-line reason. The ledger plays the part Skips and Coverage play in the editor: nothing is silently dropped, and the Reviewer can pull a file back in.

```
Scope: 14 files, base a1b2c3d

Chapter 1: The cache can take two writers
  1. The mutex on every write: src/cache/store.ts
  2. The webhook handler now writes the cache: src/webhook/handler.ts
  3. Checkpoint
Chapter 2: Callers
  4. Three call sites updated for the new signature: src/api/{users,orgs,billing}.ts
  ...

Read, no Step needed:
  package-lock.json        generated
  src/utils/log.ts         rename only
  test/cache.test.ts       mirrors Step 1, no new assertions
```

A Checkpoint takes a number like a Step but is not one of the Chapter's five or so. Three Steps or fewer: a flat list, no Chapters. Then go straight into Step 1 in the same turn; the Reviewer redirects in their own words if the plan is wrong.

## One Step per turn

```
**Step 2 of 6: The webhook handler now writes the cache**

`src/webhook/handler.ts:42-71`

The Narration (SKILL.md §4), ending on its one question.
```

Then **end the turn**: the Reviewer's answer is the next input, and it shapes what comes next.

- References are repo-relative with line numbers in the current file, `src/auth/session.ts:42-71`, not diff offsets. One primary reference per Step, which is why a Step here spans about 4 files at most.
- Quote at most a few lines of code, and only when the exact text is the point.
- The next turn opens with the response to their answer: on a Challenge, the reveal (SKILL.md §5). Then the next Step, in the same turn.
- When a question only the Reviewer can answer has 2–4 known options, ask it with your Harness's question tool if it has one (`AskUserQuestion` in Claude Code), else a short numbered list, one question per call. Challenges stay in prose, so the options don't give the answer away, and moving on needs no picker: the Reviewer's answer is the go-ahead.

**A Checkpoint is a turn of its own:** an optional one-sentence lead-in naming the Chapter, the `file:line` references to the Chapter's most important lines with no commentary, then its one to three questions in free text, never multiple choice. The recap opens the next turn.

There are no Findings here. Where the editor would raise one, state the problem and its consequence in the reveal (or up front at `off`) with its `file:line`, and keep a list of the ones the Reviewer agrees with for close-out.

## A Stack

Find the Stack and leave out merged Layers as SKILL.md (A Stack) says. Then walk the Layers in order, bottom first:

1. For each Layer, starting at Layer 1: a heading (`Layer 2 of 3: <title>`), then its Overview when it gets one (an Overview is printed as overview.md says), then its plan and ledger as above, scoped to that Layer's branch against the one below (`git diff --stat <below>...<branch>`; Layer 1 against the default branch), then its Steps, one per turn. Chapters stay within the Layer.
2. When a Layer's Steps are done, give the Layer handover in a line or two (inside its last Checkpoint's recap, when it has one), then start the next Layer.
3. The Reviewer can ask to jump to a Layer; settle the Step left unanswered, give that Layer's plan and carry on from there, and go back to the Layer left behind before closing out.

The close-out summarises per Layer.

## Diagrams

There is no Diagram panel here. For a quick Diagram, or one the Reviewer asks for, print Mermaid source (a flowchart, sequence or state diagram) in a fenced `mermaid` block: it reads as text, and the Reviewer can paste it into any Mermaid viewer. Use node ids that name the components, as on the editor path.

For a polished or wide picture drawn with diagram-design, write the file outside the workspace as on the editor path (a scratch directory under the OS temp dir, never the repo, so it doesn't become part of the Change), and give the Reviewer the file's absolute path to open in a browser. Either way, say in one line what it shows; the Steps still carry the explanation. When the Reviewer asks for one in their own words, handle it as [SKILL.md](SKILL.md) §7 says for a Diagram request, with the terminal in place of the editor.

## Steering

- An answer → respond to it (the reveal, the recap, or a one-line acknowledgement), then the next Step.
- "next", "skip", "go back", a jump, or "stop" with a Challenge or Checkpoint unanswered → first give its answer in a line or two, as SKILL.md §5 (Moving on) says, then:
  - "next" → the next Step.
  - "skip" → drop the Step, renumber, move on.
  - "go back" → the previous Step, expanding the part you rushed.
  - "stop" → close out.
- "more detail", "why?" → expand in place, same Step.
- A file from the ledger → cover it as an unnumbered aside, then resume.

## Close out

What was covered, and what wasn't: walk the ledger, and restate every problem the Reviewer agreed with, since there are no Findings to keep them. If problems or deferred Steps remain, end with one question, asked with your Harness's question tool if it has one (`AskUserQuestion` in Claude Code), else a short numbered list, offering the concrete next actions: fix them (the Agent's own work), write them up for the author (a teammate's branch), continue, or done for now.
