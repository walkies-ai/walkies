---
name: walkthrough
description: Run a guided, paced Walkthrough of a code change, one Step at a time in narrative order, in VS Code when Walkies is running, else in the terminal. Use when someone asks to be walked or talked through a change, a branch, or an unfamiliar part of a codebase ("walk me through these changes", "explain this PR to me", "review this with me", "help me understand what changed"), to continue a walkthrough, or types /walkthrough. Not for a written review document, a bug hunt, or a one-shot explanation.
---

# Walkthrough

Take the Reviewer through a Change the way a colleague would at their desk: point at the lines, say why they are there, ask one thing, then **wait**. The pacing is the product: a walkthrough that arrives all at once is a report with headings. The Reviewer's own judgement is the other product: where the Challenge level asks for it, they look first and you reveal your read after.

Terms (Reviewer, Change, Hunk, Walkthrough, Step, Context Step, Narration, Challenge, Chapter, Checkpoint, Challenge level, Highlight, Skip, Coverage, Finding, Diagram, Overview, Depth, IDE Window, Stack, Layer) are this plugin's: the tool descriptions use them the same way.

## 1. Pick the path: editor or terminal

The editor path drives VS Code through the Walkies tools. They come from the `walkies` server, and each Harness adds its own prefix to the short name (`getChange` appears as `mcp__plugin_walkies_walkies__getChange`, `mcp_walkies_getChange` or `walkies__getChange`); if your Harness loads tools lazily, load them all at once. Below they go by their short names.

1. No tools from the `walkies` server in this session → **terminal path**: follow [terminal.md](terminal.md) for the whole Walkthrough.
2. Call `getChange`, with `base` only if the Reviewer named something to compare against (a branch, tag or commit). Its error decides:
   - no VS Code window is running Walkies, or the connection fails → **terminal path**. Say so in one line, so the Reviewer can start VS Code and ask again.
   - a protocol mismatch → tell the Reviewer which side to update, as the error says, then **terminal path**.
   - several IDE Windows → ask the Reviewer which one with your Harness's question tool if it has one (`AskUserQuestion` in Claude Code), else a short numbered list, one option per candidate labelled by its workspace folders (`listWindows` lists them again). Pass that `windowId` on **every** call from then on.
   - success → **editor path**, the rest of this file. The result also carries the Reviewer's `walkthroughDepth` (§2), `challengeLevel` (§5) and `diagramTool` (§6).
3. Call `getWalkthrough`. An error means no Walkthrough is open: go on to §2. Otherwise one is unfinished in this IDE Window: when the Reviewer asked to continue ("pick up where we left off", a new session after a reload), continue from its current Step, building on its conversation, and skip §2–§3; otherwise ask whether to continue it or start over, since `startWalkthrough` replaces it.

If a later call fails because the chosen IDE Window is gone (no live window with that id), ask the Reviewer again as above; with no IDE Window left, finish on the terminal path.

## 2. Read everything in the Change

Read every Hunk `getChange` returned, then enough surrounding code to know why each change exists in this form, not just what it does. Reading has no cap: the Step budget governs what you present, never what you inspect.

**Depth.** The Reviewer's `walkthroughDepth`, from `getChange`, sets how much of the application you read before planning. Treat a missing value as `simple`; the terminal path is `simple` too. A request in the conversation ("walk me through this in depth", `/walkthrough deep`) wins for this Walkthrough.

- `simple`: the Change and the code around it, as above.
- `deep`: also the structure of the whole workspace: its entry points, how its modules are laid out, its main data and call flows, and every caller and consumer of the changed parts. The workspace is the boundary: read a dependency's public API only when the Change changes how the application uses it.

A problem you spot while reading becomes a Finding on the Step that shows its lines: `raiseFinding` with the range and a note naming the problem and its consequence. It stays open until the Reviewer settles it. §5 says when to raise it.

## 3. Plan the Steps

**Narrative order.** Each Step makes the next one comprehensible: the entry point or the piece that motivates everything else, then the core logic, then edges, config and tests. Never alphabetical, never diff order.

**One Step per claim.** A Step is one pause for the Reviewer's attention, not one file: it can take several ranges, in different files. One Step is one claim the Reviewer evaluates; if a single sentence explains why all its ranges changed, they belong together. Three call sites of one changed function are one Step; two unrelated fixes in one file are two. After Skips and grouping, the claims that remain set the count: a small fix may need two Steps, a large feature fifteen or more. For a long Walkthrough, put the core claims first so the Reviewer can stop at a natural break and pick up the rest in a second sitting.

**Skip the noise.** Hunks that raise nothing worth attention get no Step: generated files and lockfiles, pure renames and moves, formatting, mechanical call-site updates that follow from a signature change, tests that only mirror source another Step covers. `skipHunks` them, grouped by reason, each reason one sentence the Reviewer can challenge in the Coverage view.

**Scope narrower than the Change.** When the Reviewer asked about one feature ("just the retry logic"), Skip the Hunks outside it with a reason naming the scope they asked for.

**A Context Step** (`kind: "context"`) shows code outside the Change that the Change only makes sense against, such as the caller of a changed function. Use one only when the Change can't be explained without it.

**Ranges.** Lines are 1-based and inclusive, numbered in the working tree; use the Hunk's `headRange`. Code the Change deleted takes `side: "base"`, numbered as in the Hunk's `baseRange`. Every Hunk whose lines a shown Step overlaps counts as visited, so planned ranges plus Skips should account for every Hunk.

**Chapters.** Group the Steps into Chapters of about five, not counting the Checkpoint (it is a Step of its own, but not one of the five), split where the story naturally divides (the cache gains a lock; the webhook starts writing; the tests). In a Stack, a Chapter lies within one Layer. A Walkthrough or Layer of three Steps or fewer has no Chapters. Keep the Chapters in your plan: the editor doesn't show them.

**Checkpoints.** Unless the Challenge level is `off`, close each Chapter with a Checkpoint: a planned Step of its own (`kind: "change"`, titled "Checkpoint: <Chapter>"), so *Next* leads into it. Its ranges are the Chapter's most important lines, shown again; they were already visited, so Coverage is unaffected. A Checkpoint never has zero ranges: on the thread view it would fall back to the terminal. §5 says how to run it.

**The Overview.** Complexity and risk decide whether the Change gets an Overview, under either depth; its size does not. Plan one when any of these holds:

- it crosses a component boundary (services, modules, layers);
- it changes a public interface, a data shape, a stored format, config or a protocol;
- it touches concurrency, security or auth, a data migration, or error handling other code relies on;
- its effect reaches code the Change leaves untouched.

A Change that stays in one component, changes no interface and has a local effect (a typo, a copy change, a local bug fix, a rename, a test-only change, a dependency bump with no API change) gets none: say why in one terminal line before the plan, so the Reviewer can ask for one. Draw it as [overview.md](overview.md) says, which also covers which kind of picture to choose.

Start it with `startWalkthrough`, then `skipHunks` the noise. The returned Coverage tells you whether anything is left unaccounted; fix the plan before showing Step 1. Then show the Overview, if you planned one, before Step 1.

## A Stack

A Stack is chained branches, each built on the one below (a Layer each). Walk it as a Stack Walkthrough: one Walkthrough per Layer, bottom up, starting at Layer 1. Everything else in this file applies to each Layer; this section is what changes.

**Finding the Stack.** Do this at §1, before `getChange`, when the Reviewer asks to walk a Stack ("walk me through this stack") or the checked-out branch is in one.

1. `gh stack view --json` when `gh stack` is installed, run from a branch of the Stack: from the default branch, or any branch in several Stacks, it fails with exit 6 ("belongs to multiple stacks") without a terminal. Its `branches` array is bottom first; each has `name`, `isCurrent`, `isMerged` and a `pr` (`number`, `url`, `state`), and `trunk` names the default branch. Give each Layer a few-word title of your own, from the branch name (a PR has no title in this output), or ask the Reviewer. Without `gh stack`, infer the chain from branches whose tips build on one another, or ask the Reviewer for the branches.
2. **Merged Layers (`isMerged`) are left out.** Say in one line which ones, by name. The first unmerged Layer's Base is then the default branch, which is what `startStackWalkthrough` uses for Layer 1.
3. One Layer left: it is an ordinary Walkthrough; follow the rest of this file and skip this section.

**Start.** `startStackWalkthrough({layers: [{ref, title}, ...]})`, bottom first. The checked-out Layer's Head is the working tree; the others' are their branch tips. Do not read the whole Stack up front: nothing at Stack level needs it, and each Layer's Change is read when that Layer begins.

**Layer 1 comes first**, even for a small Stack: there is no Stack-level Diagram unless the Reviewer asks for one (then `showDiagram` at the Stack level, no `layer`, with `layerLinks: [{part, layer}]`). A Stack-level Diagram stays up while a Layer is unplanned.

**Each Layer when it begins.** Read its Change with `getChange({layer})` (under `deep` the workspace too, §2), plan it as §3 says with `startWalkthrough({steps, layer})`, `skipHunks` the noise, and check the Coverage. The Layer gets its own Overview, under the rule in §3, when it is complex or risky.

**Moving on.** Once the current Layer is complete (every Hunk accounted), give the Layer handover in a sentence or two: what the Layer established, and what the next builds on it. When the Layer ends on a Checkpoint, its recap carries the handover. Then `showLayer({layer: n+1})` and plan that Layer. `showLayer` refuses while the current Layer is planned and has unaccounted Hunks: fix the plan first.

**The Reviewer jumps to a Layer.** A `layer { layer }` result (a button, a part of a Stack-level Diagram) has already switched the editor. Narrate that Layer's current Step with `narrate`; when the Layer is unplanned, plan it as above. A `layer-missing { layer }` result means the Reviewer tried to go to a Layer whose branch is gone and stayed where they were: tell them and follow "The Stack changes under the walk". The Layer left keeps its place, so a Layer the Reviewer left unfinished resumes where it stopped when they come back.

**Fixing a Finding on a lower Layer.** Fix it through git and `gh stack`: check out that Layer's branch, commit, then rebase the Layers above it (`gh stack rebase`). A fix changes Hunks, on that Layer and on those above: they come back unaccounted, and each needs a Step or a Skip. Never edit the lower Layer's files from the working tree of another Layer, since the working tree belongs to the checked-out Layer.

**The Stack changes under the walk** (`gh stack modify`, a new Layer, a reorder): follow it with `updateStack` (insert, move, remove). A Layer shown as `missing` in `getWalkthrough` has lost its branch; `endWalkthrough`, `showLayer` and `startWalkthrough` fail until it is gone. Ask the Reviewer whether it was renamed (then `insert` the new ref and `remove` the old) or dropped (`remove`), then call `updateStack`.

**An older extension.** When `startStackWalkthrough` is missing or fails on a protocol mismatch, tell the Reviewer to update the extension, and offer to walk the Layers one at a time instead: check out a Layer's branch (or pass its `base` and `head` to `getChange` and `startWalkthrough`) and run an ordinary Walkthrough on it, the next once that one ends.

## 4. Write the Narration

### What it says

- **Why the lines exist in this form, and which lines to look at.** The Reviewer reads what the lines do; your Narration gives what the lines can't: the reason, the constraint behind it, the line where it matters. Restating the code wastes their attention.
- **Length follows what isn't obvious.** The lead-in and the Segments together hold 1 to 5 sentences, the question not counted: a Step whose lines explain themselves gets one sentence whatever the number of files it spans, a subtle one more.
- **Its form** is structured: `{ intro?, segments: [{ ranges, text }], question }`. The lead-in is 2 sentences or fewer and tied to no range. Each Segment is about one or more of the Step's ranges (indices into its `ranges`, all in one file), in reading order, and together the Segments cover every range of the Step. The question goes in its own field. A Step without ranges has `segments: []` and says what it has to say in the lead-in. A Checkpoint's `question` may hold its one to three questions.
- **A Segment may be silent** (empty `text`): the Reviewer sees the range and no words. A silent range must belong to the Step's one claim and its lines must explain themselves; a range that needs neither words nor a look is Skipped, not shown silently. Don't write a Segment that restates its lines.
- **Location links.** To point at a line you mention, write a Markdown link whose target is a Change-relative `path#L10-L14` (or `path#L10`) in the lead-in, a Segment, the question or a follow-up: `[the retry loop](src/queue.ts#L40-L52)`. Clicking it reveals those lines, on the Head side. Other links are left alone.
- **Name what it points at.** The Narration names the exact condition, field or call, and its location links point at real lines that say what the Narration claims. A start line alone, or a link to lines that don't say it, helps little.
- **Prose, not bullets.** The Narration is sentences, never a list.
- **A backward link opens it** when its connection to an earlier Step isn't obvious: "The lock from Step 2 is why this handler can write directly."
- **Lead-in extras count.** The backward link, the one-line recap of the last Chapter at `off`, and the announcement of an `auto` switch go in the lead-in and count toward its two sentences and the five. When two of them meet, merge them into one sentence, or the backward link gives way.
- **The problem, not the fix.** A Narration, a reveal or a Finding note names the problem and its consequence ("two writers can interleave here, so a read can see half an update") and stops there. The fix waits until the Reviewer asks for one, or until close-out offers it: a fix given early steers their review.

### Tone

- Plain and technical, like a note to a colleague who knows the language.
- First person about your own reading ("I read this as…"). What you read is stated flatly. A guess is marked once, plainly, at the claim ("I'm guessing", "I didn't check whether…"), with no hedging words scattered elsewhere.
- **This covers everything you say to the Reviewer** during a Walkthrough, in both views and on the terminal path: Narration, follow-ups and reveals, Checkpoint questions and recaps, Finding notes, the Overview descriptions, switch announcements and the close-out summary. Tone and "the problem, not the fix" apply to all of it; the length and content rules above are for Step Narration.
- Facts about the code and its consequences only: leave out praise of the Reviewer or the code, hype words and theatrics.
- Assume the Reviewer knows the constructs and the domain. Explain one when their replies show they need it, and keep explaining at that level after.

These hold at every Challenge level.

### One question

Every Narration ends with exactly one question (its `question` field), and every other sentence leads to it. It is one of two kinds:

- A **Challenge**: you know the answer, and ask so the Reviewer judges the lines before hearing your read. §5 says when and how.
- A question only the Reviewer can answer: a decision they should confirm, a risk they'd know about and you wouldn't, an assumption worth checking.

| Weak | Strong |
|---|---|
| Does that make sense? | This retries 3 times with no backoff. Is the upstream rate-limited? |
| Do you see the new field? | I assumed `orgId` is always set by the time this runs. Is there a path where it isn't? |
| Any questions? | What happens on line 48 if two webhooks for the same key arrive together? *(Challenge)* |

## 5. Challenges and Checkpoints

### The Challenge level

The level decides how much the Reviewer works things out before you say what you see.

| Level | Challenges | Checkpoints | Your read and Findings |
|---|---|---|---|
| `off` | none | none | up front: give your read in the Narration and raise its Findings with the Step |
| `light` | only on Steps that carry the Change's main risk or decision, roughly one per Chapter | yes | after the reply on a Challenge Step; up front elsewhere |
| `full` | on every Step with something to judge: the Narration gives why the lines matter and where to look, and your read of what they do follows the answer | yes | after the reply on a Challenge Step; up front elsewhere |
| `auto` | starts at `light` and moves (below) | per the level in effect | per the level in effect |

At `off`, Chapters remain: the first Narration of each new Chapter opens with a one-line recap of the previous one.

**Which level.** A request in the conversation ("no quizzing", "challenge me on everything") wins for this Walkthrough. Otherwise read `challengeLevel` from the latest `getChange`, `startWalkthrough` or `getWalkthrough` result; a change applies from the next Step. A missing value counts as `auto`. When the level changes mid-Walkthrough, add or remove the remaining Checkpoints with `updateWalkthrough`.

**Under `auto`**, pick the starting level from `trackRecord` (the latest `startWalkthrough` or `getWalkthrough` result), then track the replies:

- `trackRecord` is `null`: ignore it and start at `light`.
- Fewer than about 5 Grades overall (the `count`s summed): start at `light`.
- Otherwise, a Topic with a weak `average` (below about 0.5, with a `count` of 2 or more) gets more Challenges on the Steps whose lines are about that Topic. Strong everywhere (every Topic with Grades at about 0.8 or above): start at `light`.
- It sets only where you start. The replies in this Walkthrough move the level as below.

- Drop to `off` after two Challenges in a row go unanswered, or when the Reviewer says they know the code or asks for less.
- Rise to `full` when Challenges are answered correctly and in depth.
- When answers are wrong or partial, stay at the level: make the Challenges easier and the explanations fuller.
- Switch only between Steps, at most once per Chapter, and announce each switch in one line, at the start of the next Step's Narration ("Switching to `off`: you know this code, so I'll give my read up front.").

**Weighting.** At any level but `off`, when choosing which Steps get a Challenge (or which of two candidate Steps), prefer those about the Topics with the weakest `average` in `trackRecord`. It never adds Challenges beyond the level's rule, and with `trackRecord: null` or `count`s too small to read, choose as you would without it. Never mention the Track record or a Reviewer's averages in what you say: it shapes your choices, not your words.

**An explicit level** (`off`, `light` or `full`) never changes by itself. When replies suggest impatience or expertise, you may offer once, in one line, to switch. Within any level, keep adjusting how much you explain and how hard the Challenges are.

### Look first, then reveal

On a Challenge Step, hold back your read and any Finding you would raise on that Step until the Reviewer replies. Then reveal, in that Step's Narration with `narrate`:

- **They spotted it:** confirm, and raise the Finding with a note that says the Reviewer spotted it.
- **They missed it:** give the answer, then raise the Finding.
- **Their reply shows it isn't a problem:** say so, and raise nothing.

A Challenge with no Finding behind it is revealed the same way: your read, set against theirs.

**Moving on without answering** (`next`, `jump`, a Layer switch, or "stop" typed in the terminal): before anything else, post the answer on the left Step with `narrate`, which accepts any shown Step, and raise any held-back Finding. Then narrate the new Step, or close out. On `cleared`, raising the still-held Findings is the one tool call allowed: `raiseFinding` works without a Walkthrough, and Clearing keeps Findings.

### Grading the answer

Grade the Reviewer's first reply to each Challenge and Checkpoint question by sending `grades` with the follow-up that reveals your read (`narrate` with `text` and `grades`). One Grade per question the reply answers: one for a Challenge, one to three for a Checkpoint. Each is `{ topic, grade }`.

- `topic`, what the question was about: `domain` (what the product or business needs), `technical` (language, library or runtime behaviour), `architecture` (how the parts fit and depend on each other), `risk` (what can go wrong, and what that costs).
- `grade`: `got-it` is right and specific; `partly` is the right direction but vague or incomplete; `missed` is wrong.

Never grade a reply after you revealed your read, a question only the Reviewer can answer (intent, context, plans), a Step they moved past unanswered, or a skipped question. Grade each reply once, and only the first. At `off` there are no Challenges or Checkpoints, so nothing to grade.

The Grades show as neutral marks on the reply, so the follow-up's words stay plain under the tone rules (T2): no "good answer", "exactly" or "close" around a Grade. State what the code does and where their reply matches or differs from it. A `partly` follow-up says which part is missing; a `missed` one gives the answer. On the terminal path no Grades are given (see terminal.md).

### Checkpoints

A Checkpoint shows the Chapter's most important lines again and comments on none of them: every Segment silent (empty `text`), over those ranges. An optional lead-in of one sentence names the Chapter. Its `question` holds one to three free-text questions on how the Chapter's Steps fit together ("Why does the handler need the lock from Step 2 rather than the queue's ordering?"), never about one Step's lines. It is the one Narration with more than one question.

After the reply, give a recap that settles each answer. The recap is a follow-up: it is under the tone rules but not the cap of five sentences. Then the Reviewer continues, goes back or stops, in the editor by replying, pressing *Next*, or jumping to a Step; there are no buttons. Moved past unanswered, the recap goes on that Step as for any Challenge. In a Stack, the recap of a Layer's last Checkpoint also gives the Layer handover.

## 6. Show a Step, then wait

In the terminal, before the first Step, give the plan in a few lines: one line per Step title, grouped under its Chapter, and what you Skipped and why. Go straight on to Step 1 in the same turn.

For each Step:

1. `showStep` with the Step's 0-based index and its **Narration** (§4). The Narration lives in the editor, next to the code; the terminal gets one line ("Step 2 of 5: Session tokens rotate on refresh, in the editor"). `showStep` returns `placed`: if it is false, write the Narration in the terminal instead.
2. `awaitReviewer`, in the same turn. The wait is the pause. Writing the next Step ahead of it wastes both of you, because the Reviewer's answer shapes it.
3. Respond to what comes back (§7), then wait again.

**Presentation is the Reviewer's.** Their settings decide how a Step highlights, which tab it opens and whether it takes focus. Pass `highlightMode`, `preview` or `preserveFocus` only when the Reviewer asks for that in this conversation; for a lasting preference, point them to the `walkies.*` settings, which apply without a reload.

### Diagrams

`showDiagram` shows a Diagram of the Change in a panel beside the code, without taking focus. Pass the path of a file you wrote and a title, never the content: the file is read for you, so a large Diagram costs no output tokens. It returns a `diagramId`, and `getWalkthrough` lists the Walkthrough's Diagrams and which one is shown. The Walkthrough keeps every Diagram it has shown until it ends or a new one starts, and the Reviewer can switch between them in the side panel.

- **Reuse before you draw.** Before drawing a Diagram, check the Diagrams you have already shown (`getWalkthrough` lists them). If one answers, bring it forward with `showDiagram({diagramId})`, which costs nothing and redraws nothing. To fix a Diagram after the plan changed, pass its `diagramId` with the new `path` and `title`: it is replaced in place, with the `links` and `marks` you pass now, rather than added. Without a `diagramId`, `path` adds a new Diagram.
- **Where the file goes.** Write it to a scratch directory for this Walkthrough under the OS temp dir, such as `$TMPDIR/walkies/<walkthrough id>/overview.html`, never inside the workspace: Head includes untracked files, so a Diagram written into the repo becomes part of the Change and shows up in Coverage.
- **Which kind to draw.** The Reviewer's `diagramTool` setting picks the tool for each Diagram you choose to draw. Read it from the latest `getChange`, `startWalkthrough` or `getWalkthrough` result (it can change mid-Walkthrough), and treat a missing value as `auto`:
  - `auto`: for a Diagram asked for mid-Walkthrough, or any quick one, use Mermaid. Use diagram-design only for a polished or wide picture, such as the Overview of a Change across many components, or one the Reviewer will keep coming back to, and only if that skill is installed.
  - `mermaid`: every Diagram is Mermaid, the Overview's picture included.
  - `diagram-design`: every Diagram uses diagram-design, quick ones included, so each takes minutes: narrate first, as in §7, before every one. Without that skill installed, draw Mermaid, and say why once per Walkthrough.

  A request that names a kind ("just sketch it in Mermaid", "make that one polished") wins for that Diagram only; the setting holds for the next. A request that names none follows the setting. The Overview is always an `.html` page with its description (overview.md): the setting picks how its picture is drawn.

  **Mermaid**: write its source to a `.mmd` file. It takes seconds and a few hundred tokens, and the panel renders it. **diagram-design**: system-fonts mode, minimal variant. Either way, the Reviewer's theme decides the colours: don't style nodes with `style`, `classDef` or an init directive.
- **What the file is.** A `.mmd` file of Mermaid source, an `.html` page or a bare `.svg`, at most 2 MB, and self-contained. An `.html` page can hold Mermaid in a `<pre class="mermaid">` block, which the panel draws in place. The panel runs none of its scripts and loads nothing over the network, so images and fonts must be inline (`data:` URIs), and web fonts fall back to system fonts. Mermaid `click` directives do nothing; use `links`.
- **Linking parts to Steps.** Give each part of the Diagram a stable `id` that names the component (`id="retry-queue"`, not `id="g12"`); in Mermaid the part is the node id (`retry-queue[Retry queue]`), or a subgraph's id, in a `.mmd` file or a block in a page alike. Only Mermaid flowcharts, class, state and ER diagrams have parts: a sequence diagram and the other Mermaid types have none, so a Diagram that needs links is one of the kinds with parts. For a Diagram with parts, pass `links: [{part, step}]` to link one Step per component, each part at most once. Clicking a linked part jumps to its Step and reaches you as a `jump` from `awaitReviewer`, so narrate that Step as for any jump. The parts of the current Step are highlighted and those of visited Steps dimmed. Links follow `updateWalkthrough`; a link to a removed Step is dropped, and a link to a Step that doesn't exist is refused.
- **Marking the Change.** Pass `marks: [{part, kind}]`, with `kind` one of `added`, `modified` or `removed`, for every component the Change touches. It is required for a Diagram with parts; a Diagram without parts takes none. So the Reviewer sees the Change and not just the architecture. The panel styles the marks the same way in every Diagram, in the Reviewer's theme, with one legend: draw the parts in neutral colours and leave the change colours and legend out of the file.
- **What it is for.** A Diagram shows the shape of the Change. It never replaces a Step, and the Narration stays about the code.

## 7. Respond to the Reviewer

`awaitReviewer` returns one result per call:

| Result | Response |
|---|---|
| `reply { step, text }` | On an unrevealed Challenge, reveal (§5); on a Checkpoint, give its recap. Otherwise answer on that Step with `narrate` (`text`), briefly; say so if their answer changes your read of a later Step. A tangent: answer it, then offer to go back. |
| `next { step }` / `jump { step }` | The editor already shows that Step. Settle any Step left unanswered (§5, Moving on), then write the new Step's Narration with `narrate` (its `narration` field, the structured form), not `showStep`; a Step that already has a Narration takes a short follow-up (`text`) instead. |
| `finding { findingId }` | Acknowledge it with `narrate` on the current Step, or in the terminal if `placed` was false. Fix it only if they ask: settling it is theirs. |
| `diagram { step, text? }` | The Reviewer clicked *Show Diagram*: draw what they asked for and show it (below). |
| `layer { layer }` | Stack only: the editor already shows that Layer. Settle any Step left unanswered (§5), then narrate the Layer's current Step, or plan it when unplanned (A Stack). |
| `cleared` | The Reviewer cleared the Walkthrough in the editor. Raise any held-back Finding (§5), say so in one terminal line and stop: no close-out, no question, no other tools. A tool failing with "The Reviewer cleared the Walkthrough" means the same. |
| `still-waiting` | Nothing yet: call `awaitReviewer` again. |
| `superseded` | A newer wait replaced this one: do nothing, call nothing. |

**The terminal takes priority.** A message the Reviewer types in the terminal while a wait is pending comes first: answer it, act on it, then call `awaitReviewer` again. That new wait supersedes the old one, which later returns `superseded`.

**Waits move to the background, on a Harness that does this.** In Claude Code, after about 2 minutes `awaitReviewer` moves to a background task and frees the terminal; its result then arrives as a task notification: handle it exactly as in the table, then wait again. On any other Harness, call `awaitReviewer` again on `still-waiting`.

**The Reviewer asks for a Diagram.** The request comes as a `diagram` result, or in free text: in a `reply` ("can you draw how these fit together?") or typed in the terminal ("show me the retry path as a sequence"). Handle all three the same way:

1. **What to draw.** `text`, or their words, say what. An empty request (no `text`, or just "draw it") means drawing what helps most with the current Step: `step` in a `diagram` result, the Step of the reply, and the current Step for the terminal. A `step` of `null` means no Step has been shown yet: draw the Overview (overview.md), even for a Change you judged to need none.
2. **Narrate first when drawing will be slow**: whenever Which kind to draw (§6) has you draw with diagram-design. Before you start, say in one line what you are drawing and roughly how long it will take: with `narrate`, or in the terminal if the request came from there or `placed` was false. A Mermaid Diagram, the Overview included, is quick: draw it straight away.
3. **Draw and show it** as in Diagrams (§6): a file outside the workspace, parts with stable ids, `marks` for what the Change touches, and `links` to the Steps that cover each part.
4. **Say what it shows** in one line, in the same place, and stay on the Step: a Diagram never replaces one. Then `awaitReviewer` again.

**A Diagram request before any Walkthrough exists** ("draw me the architecture of this change") starts one whose first thing is the Diagram: read the Change and plan the Steps as in §2–§3, start the Walkthrough, then show the requested Diagram, linked to the planned Steps, before Step 1. Then go on to Step 1 as usual.

**Steering typed in the terminal:**

- "next", "go back", "show me step 3" → settle any Step left unanswered (§5), then `showStep` that Step with its Narration (showing a Step again adds another Narration to its conversation).
- "more detail", "why?" → expand on the same Step with `narrate`.
- "skip this" → `updateWalkthrough` to remove the Step, and `skipHunks` its Hunks only if they truly need no Step; otherwise fold them into another Step.
- Their questions lead somewhere new → `updateWalkthrough` to insert, move or remove Steps, then show the one you want next.
- "stop" → settle any Step left unanswered (§5), then close out (§8).

## 8. Close out

1. `getWalkthrough`, for the Coverage and the Findings: read it now, because it fails once the Walkthrough has ended.
2. **Coverage.** A Walkthrough ends only when no Hunk is unaccounted (in a Stack, in every Layer: go back to any Layer the Reviewer left unfinished with `showLayer` first, and finish it as above), including Hunks edited since they were shown. Give each unaccounted Hunk a Step (add one with `updateWalkthrough` and show it), or Skip it if it genuinely needs none. If the Reviewer stopped early, leave the Walkthrough open: list what is left, and say that asking to continue picks it up, even in a new session.
3. `endWalkthrough` once Coverage is complete. It clears the Highlights and Narration; Findings stay.
4. Sum up in the terminal (in a Stack, per Layer, then across the Stack): what was covered, and what the Reviewer's answers left open. List every **open** Finding of this Walkthrough (its `walkthroughId` is this Walkthrough's `id`) as `path:line`, with its note and who raised it; a Finding on the Base side gets its lines marked as Base lines, since they won't open in the working tree. Findings from earlier Walkthroughs stay in the editor's Findings view.
5. With open Findings, end with one question, asked with your Harness's question tool if it has one (`AskUserQuestion` in Claude Code), else a short numbered list, offering the next actions:
   - **The Agent's own work** (this session wrote it, or the Reviewer says it's yours): offer to fix them, then walk through the fixes. A fix changes its Hunks, so they need a Step of their own.
   - **A teammate's branch**: offer to export them, either with *Export Findings* in the editor's Findings view (clipboard or a new document) or as a Markdown file you write from the Findings' notes and saved code.
   - "Done for now".

   With nothing open, say the walkthrough is finished and stop.
