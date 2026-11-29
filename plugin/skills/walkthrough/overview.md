# The Overview

The Overview is the Diagram shown before Step 1: a picture of what the Change does, with a short description above it. It is one self-contained `.html` page. [SKILL.md](SKILL.md) §3 says when a Change gets one; this file says how to draw it.

## The description

Three to five sentences, at most about 120 words, in one `<p>` above the picture. Tone (SKILL.md §4) covers it, this guide included: plain, what you read stated flatly, the problem and not the fix.

1. What the Change does, in one sentence.
2. What it touches and how that changes: the components and the flow between them, the exchange over time, or the states and transitions, whichever the picture shows.
3. Last, by Challenge level (SKILL.md §5; `auto` starts at `light`):
   - `off`: where the risk or the main decision is, so the Reviewer knows what to watch for.
   - `light` and `full`: the same place, named but not judged, so the Steps can ask the Reviewer to work it out: "the main decision is how the cache store handles two writers", not "the risk is a race between them".

Name components, not files. The Steps and the code belong to the Walkthrough: the side panel lists the Steps.

## The picture

You choose the kind of picture that shows this Change best:

- **A sequence diagram** for a new or changed endpoint or any exchange over time: who calls whom, in what order.
- **A flowchart** for a Change that reshapes the architecture: components and what flows between them.
- **A state diagram** for a lifecycle the Change adds or alters.

Only a kind with parts (a flowchart, a state, class or ER diagram) can carry `links` and `marks`. A sequence diagram has none, so its Overview carries neither: that is the trade for the better picture. For a Diagram with parts, `marks` and `links` are required: `marks` for every part the Change touches, `links` from each part to the Step that covers it.

For any kind:

- **Under `deep`**, place the Change in the whole application: its main components, with the changed region in the middle. Under `simple`, draw from what you read around the Change.

For a flowchart only:

- **Parts are components**: services, modules, layers, stores, queues. One part per component, with a stable id that names it (`retry-queue`).
- **The changed parts, and the neighbours that explain them.** Draw every part the Change touches, plus only the untouched parts needed to understand them: the caller, the store it writes to, the consumer of its output. Untouched parts stay neutral; the panel colours the changed ones from `marks`.
- **A small, risky Change** gets a picture about impact: the changed part, plus every part that depends on it, so the Reviewer sees how far it reaches.
- **Arrows carry labels** saying what flows (`calls`, `enqueues`, `reads`). Draw the arrows the Change creates, removes or depends on.
- **At most about 12 parts.** More means the parts are too fine: group them into larger components.

## The page

Pick how the picture is drawn from `diagramTool` (SKILL.md §6, Which kind to draw): one Mermaid diagram in a `<pre class="mermaid">` block, or diagram-design SVG inline in the page. The panel draws a Mermaid block in place, and its node ids are parts, as in a `.mmd` file. The example below is a flowchart; a sequence diagram goes in the same block.

```html
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>body { margin: 16px; max-width: 48em; font: 14px/1.5 system-ui, sans-serif; } p { margin: 0 0 16px; }</style>
</head>
<body>
<p>The webhook handler now writes to the cache directly, instead of asking the API to. … The main decision is how the cache store handles two writers.</p>
<pre class="mermaid">
flowchart LR
  webhook[Webhook handler] -->|writes| cache[(Cache store)]
  api[API] -->|reads| cache
</pre>
</body>
</html>
```

The example ends as it does at `light` and `full`. At `off` its last sentence is instead: "The risk is two writers: the cache store now takes a lock on every write."

- Leave the page's colours and background unset: the panel gives its text the theme's colour, and Mermaid follows the theme.
- Inside the `<pre>`, write `&lt;` and `&amp;` for `<` and `&` in labels, as anywhere in HTML.
- Write it as `overview.html` in the Walkthrough's scratch directory (SKILL.md §6, Where the file goes), and show it with `showDiagram`, passing `marks` and `links` when the picture has parts.
- **An older extension** draws no Mermaid inside a page, and gives a page no text colour, so the description can vanish in a dark theme. When `getChange` reported no `walkthroughDepth`, show the picture alone, as `overview.mmd` for Mermaid or a bare `overview.svg` for diagram-design, and give the description in the terminal, in one short paragraph before the plan.

## On the terminal path

A browser draws no Mermaid inside a page, so the picture's tool decides the form:

- **diagram-design**: write the same page, with its SVG inline. Print the description, then the page's absolute path for the Reviewer to open in a browser.
- **Mermaid**: print the description, then the diagram in a fenced `mermaid` block. It reads as text, and the Reviewer can paste it into any Mermaid viewer.

Then the plan and the ledger.
