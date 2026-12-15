"use strict";

// packages/plugin/src/bridge.ts
var import_node_readline2 = require("node:readline");

// packages/protocol/src/messages.ts
var import_node_os = require("node:os");
var import_node_path = require("node:path");
var PROTOCOL_VERSION = 6;
function summarizeWindow({ windowId: windowId2, workspaceFolders }) {
  return { windowId: windowId2, workspaceFolders };
}
var WINDOW_ID_ENV = "WALKIES_WINDOW";
var WSL_DISTRO_ENV = "WSL_DISTRO_NAME";
function registryDir(home = (0, import_node_os.homedir)()) {
  return (0, import_node_path.join)(home, ".walkies", "run");
}
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
function describeVersionMismatch(versions) {
  const outdated = versions.bridge < versions.window ? "the plugin" : "the VS Code extension";
  return `Walkies protocol mismatch: the plugin (Bridge) speaks protocol ${versions.bridge}, the VS Code extension (IDE Window) speaks protocol ${versions.window}. Update ${outdated}.`;
}

// packages/protocol/src/routing.ts
function selectWindow(live, {
  windowId: windowId2,
  terminalWindowId,
  inWsl
}) {
  if (windowId2 !== void 0) {
    const entry = live.find((e) => e.windowId === windowId2);
    return entry ? { ok: true, entry } : { ok: false, message: `No live VS Code window with id "${windowId2}".` };
  }
  const terminalEntry = live.find((e) => e.windowId === terminalWindowId);
  if (terminalEntry) return { ok: true, entry: terminalEntry };
  const [only] = live;
  if (only && live.length === 1) return { ok: true, entry: only };
  if (live.length === 0) {
    const message = "No VS Code window with Walkies is running.";
    const wslHint = " Your agent is running in WSL; open the folder in a VS Code window connected to WSL (Remote-WSL).";
    return { ok: false, message: inWsl ? message + wslHint : message };
  }
  const candidates = live.map(summarizeWindow);
  return {
    ok: false,
    message: `Several VS Code windows are running Walkies. Ask the Reviewer which one, then pass its windowId. Candidates: ${JSON.stringify(candidates)}`
  };
}

// packages/protocol/src/options.ts
var highlightModes = ["decoration", "selection", "both", "none"];
var openBehaviors = ["pinned", "preview"];
var revealTypes = ["center", "top", "centerIfOutsideViewport"];
var diagramTools = ["auto", "mermaid", "diagram-design"];
var walkthroughDepths = ["simple", "deep"];
var narrationViews = ["comments", "article"];
var challengeLevels = ["auto", "off", "light", "full"];
var allowed = {
  enabled: isBoolean,
  highlightMode: oneOf(highlightModes),
  openBehavior: oneOf(openBehaviors),
  preserveFocus: isBoolean,
  revealType: oneOf(revealTypes),
  showOverviewRuler: isBoolean,
  diagramTool: oneOf(diagramTools),
  walkthroughDepth: oneOf(walkthroughDepths),
  challengeLevel: oneOf(challengeLevels),
  narrationView: oneOf(narrationViews),
  trackRecord: isBoolean,
  registerMcpServer: isBoolean,
  articleWheelStops: isBoolean,
  showGrillingSessions: isBoolean
};
function isBoolean(value) {
  return typeof value === "boolean";
}
function oneOf(values) {
  return (value) => values.includes(value);
}

// packages/protocol/src/walkthrough.ts
var topics = ["domain", "technical", "architecture", "risk"];
var gradeValues = ["got-it", "partly", "missed"];
var diagramFormats = { ".html": "html", ".svg": "svg", ".mmd": "mermaid" };
var DIAGRAM_MAX_BYTES = 2 * 1024 * 1024;

// packages/protocol/src/tools.ts
var base = {
  type: "string",
  description: "Override the Base with any git revision (branch, tag or commit). Only pass it when the Reviewer asks for a different comparison."
};
var head = {
  type: "string",
  description: "Review a commit instead of the working tree: any revision that is a commit (a branch that is not checked out, say). The Change is then the diff from Base to that commit, without uncommitted or untracked work, and its Steps open a read-only diff. Leave it out to review the working tree."
};
var layer = {
  type: "integer",
  description: "During a Stack Walkthrough, the number of the Layer this is about, from 1 (the bottom Layer). Its Base and Head are the Layer's own, so do not pass base or head with it."
};
var windowId = {
  type: "string",
  description: "Target IDE Window, as returned by listWindows. Needed only when several IDE Windows are running Walkies."
};
var plannedStep = {
  type: "object",
  properties: {
    title: { type: "string", description: "A few words naming the Step." },
    purpose: { type: "string", description: "Why this Step is in the plan, in one sentence." },
    kind: {
      type: "string",
      enum: ["change", "context"],
      description: "change: about the Change. context: about code outside the Change that helps explain it."
    },
    ranges: {
      type: "array",
      description: "The places this Step is about, possibly in several files. The first one is opened. May be empty.",
      items: {
        type: "object",
        properties: {
          path: { type: "string", description: "A file, never a folder." },
          startLine: {
            type: "integer",
            description: "1-based. Leave out startLine and endLine to open the file without highlighting lines."
          },
          endLine: { type: "integer", description: "1-based, inclusive. Defaults to startLine." },
          side: {
            type: "string",
            enum: ["head", "base"],
            description: "Which side the line numbers count on. Defaults to head (the working tree). Use base for code the Change deleted, numbered as in the Base side of the Hunk; change Steps only."
          }
        },
        required: ["path"],
        additionalProperties: false
      }
    }
  },
  required: ["title", "purpose", "kind", "ranges"],
  additionalProperties: false
};
var narrationSchema = {
  type: "object",
  description: "Your explanation of this Step for the Reviewer, written now so it can build on what they said earlier. Keep the lead-in to 2 sentences or fewer and the lead-in and the Segments together to 1 to 5 sentences; the question is not counted. Put the one closing question in `question` (a Checkpoint's may hold one to three questions, a Checkpoint has every Segment silent, and its lead-in is one sentence or fewer). Every range of the Step must be in some Segment, and a Segment's ranges must be in one file. A Segment may be silent (empty `text`): the range is shown with no words, for a range whose lines explain themselves and that belongs to the Step's one claim. A Step without ranges has no Segments.",
  properties: {
    intro: { type: "string", description: "Markdown lead-in, about no range in particular. Optional." },
    segments: {
      type: "array",
      description: "In reading order. Each is about one or more of the Step's ranges.",
      items: {
        type: "object",
        properties: {
          ranges: {
            type: "array",
            items: { type: "integer" },
            description: "Indices into the Step's ranges (0-based), no repeats, all in one file."
          },
          text: { type: "string", description: "Markdown about these ranges. Empty for a silent Segment." }
        },
        required: ["ranges", "text"],
        additionalProperties: false
      }
    },
    question: { type: "string", description: "The closing question, in Markdown." }
  },
  required: ["segments", "question"],
  additionalProperties: false
};
var tools = [
  {
    name: "listWindows",
    description: "List the IDE Windows (VS Code windows) running Walkies, with their window ids and workspace folders.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }
  },
  {
    name: "getChange",
    description: "Get the Change under review: the Base and Head, and the changed files with their Hunks. Base defaults to where HEAD forked from the default branch; Head is the working tree, including staged, unstaged and untracked work, unless you pass `head`, a commit. Lines are 1-based and inclusive; a null range means that side of the Hunk is empty. Hunk ids stay the same while the Hunk's content is unchanged. It also returns the two settings you follow: `walkthroughDepth`, how much of the application to read before planning (simple: the Change and the code around it; deep: the workspace's structure too), `challengeLevel` and `diagramTool` (both: see startWalkthrough). The Reviewer asking otherwise in the conversation wins.",
    inputSchema: {
      type: "object",
      properties: {
        base,
        head,
        layer,
        windowId
      },
      additionalProperties: false
    }
  },
  {
    name: "startStackWalkthrough",
    description: "Start a Stack Walkthrough: a group of per-Layer Walkthroughs over a Stack, a chain of branches each built on the one below. Replaces any current Walkthrough or Stack Walkthrough in this IDE Window. Pass the branches bottom first, each with a title. Layer 1's Base is the default branch's merge-base; every other Layer's is the tip of the branch below. Each Layer's Head is its branch's tip, except the checked-out Layer's, which is the working tree (so uncommitted work belongs to that Layer only). Returns each Layer's number, ref, title, Base, Head and Hunks. Layer 1 is current. Plan a Layer with startWalkthrough and its `layer` when it begins, and move on with showLayer.",
    inputSchema: {
      type: "object",
      properties: {
        layers: {
          type: "array",
          description: "The Layers, bottom first.",
          items: {
            type: "object",
            properties: {
              ref: { type: "string", description: "The Layer's branch." },
              title: { type: "string", description: "A few words saying what the Layer does." }
            },
            required: ["ref", "title"],
            additionalProperties: false
          }
        },
        windowId
      },
      required: ["layers"],
      additionalProperties: false
    }
  },
  {
    name: "showLayer",
    description: "Make a Layer of the Stack Walkthrough current. Fails, naming the Hunks, while the current Layer is planned and has unaccounted Hunks: show a Step over them or skip them first. The Layer left takes its Highlights and Narration down; the Layer entered puts its own back and shows its current Step again, or nothing if it is not planned (plan it with startWalkthrough and `layer`). showStep, narrate, updateWalkthrough and skipHunks act on the current Layer.",
    inputSchema: {
      type: "object",
      properties: { layer: { type: "integer", description: "The Layer's number, from 1." }, windowId },
      required: ["layer"],
      additionalProperties: false
    }
  },
  {
    name: "updateStack",
    description: "Follow a Stack that changed under the walk (for example after `gh stack modify`): insert, move and remove Layers. The operations run in order, each on the Stack as the one before left it, and either all apply or none does. Layers are numbered from 1 and renumbered to their new places; a Layer keeps its Walkthrough (plan, Coverage, Narration, Highlights, Diagrams) wherever it moves. Every Layer's Base is worked out again from the new order, so Hunks whose content changed become unaccounted. Layer links in Diagrams and the Reviewer's queued `layer` actions are renumbered the same way; those to a removed Layer are dropped. An inserted Layer is unplanned: plan it with startWalkthrough and `layer`. Removing a Layer drops its Walkthrough, but its Findings keep its ref. Removing the current Layer makes the Layer below it current (the one above, for Layer 1). A Layer whose branch no longer exists is shown as `missing` in getWalkthrough, and showLayer, startWalkthrough and endWalkthrough fail until you remove it here. Returns the Stack Walkthrough as getWalkthrough does.",
    inputSchema: {
      type: "object",
      properties: {
        operations: {
          type: "array",
          items: {
            oneOf: [
              {
                type: "object",
                description: "Add a new, unplanned Layer.",
                properties: {
                  op: { const: "insert" },
                  at: { type: "integer", description: "The number the new Layer gets, from 1; the number of Layers plus one adds it on top." },
                  ref: { type: "string", description: "The name of the Layer's branch." },
                  title: { type: "string" }
                },
                required: ["op", "at", "ref", "title"],
                additionalProperties: false
              },
              {
                type: "object",
                description: "Move a Layer to another place in the Stack.",
                properties: {
                  op: { const: "move" },
                  from: { type: "integer", description: "The number of the Layer to move." },
                  to: { type: "integer", description: "The number the Layer ends up with." }
                },
                required: ["op", "from", "to"],
                additionalProperties: false
              },
              {
                type: "object",
                description: "Take a Layer out of the Stack.",
                properties: {
                  op: { const: "remove" },
                  layer: { type: "integer", description: "The number of the Layer to remove." }
                },
                required: ["op", "layer"],
                additionalProperties: false
              }
            ]
          }
        },
        windowId
      },
      required: ["operations"],
      additionalProperties: false
    }
  },
  {
    name: "startWalkthrough",
    description: "Start a Walkthrough of the Change: the ordered plan of Steps you will show the Reviewer, one at a time. Replaces any current Walkthrough in this IDE Window. Write each Step's Narration later, in showStep. Paths are relative to the repo root; a path that matches files in several workspace folders is an error, so pass an absolute path to pick one. Returns the Walkthrough with its Coverage: every Hunk of the Change as visited, skipped or unaccounted. The Walkthrough can only end once none is unaccounted. It also returns `diagramTool`, the Reviewer's preferred tool for drawing Diagrams (auto, mermaid or diagram-design): follow it unless the Reviewer asks otherwise for one Diagram. showDiagram accepts every format whatever it says. And `walkthroughDepth`, as getChange reports it, and `challengeLevel`, how much to ask the Reviewer to work things out before you say what you see (auto: you choose; off, light or full: the Reviewer's choice). Follow it unless the Reviewer asks otherwise in the conversation. And `trackRecord`, the Reviewer's Track record: the Grades of the last 30 days across all their Walkthroughs, as { average, count } for each Topic (domain, technical, architecture, risk). `average` is 0 to 1 (got it 1, partly 0.5, missed 0) and null for a Topic with no Grades; read it with `count`, since 0.4 from 2 Grades says little. It is how this Reviewer has answered before: use it to pick the starting Challenge level under auto and to weight Challenges toward weaker Topics. `trackRecord` is null when the Reviewer has recording off: then choose as you would without it, and your Grades are not kept.",
    inputSchema: {
      type: "object",
      properties: {
        steps: {
          type: "array",
          items: plannedStep
        },
        base,
        head,
        layer,
        windowId
      },
      required: ["steps"],
      additionalProperties: false
    }
  },
  {
    name: "showStep",
    description: "Show one Step of the current Walkthrough in the editor. It opens files only, never folders: the file of the Step's first range, in the diff editor (Base \u2194 working tree, or Base \u2194 the Head commit, read-only, when the Walkthrough has a `head`) for a change Step on a modified file, otherwise as a plain file. It scrolls to the first range and Highlights all of the Step's ranges; earlier Steps stay highlighted as visited. Out-of-range lines are clamped to the file. How it Highlights, which tab it opens and whether it takes focus follow the Reviewer's settings; by default it does not take focus from the terminal. The Narration is structured: a lead-in, Segments (a Segment may be silent) and a closing question, 1 to 5 sentences in all. Showing a Step again adds another Narration to the Step's conversation. Returns the Step and `placed`: if `placed` is false, the Narration is not in the editor (a Step without ranges), so write it in the terminal. Every Hunk the highlighted lines overlap counts as visited in Coverage; a range without lines visits none.",
    inputSchema: {
      type: "object",
      properties: {
        step: { type: "integer", description: "0-based index of the Step in the Walkthrough." },
        narration: narrationSchema,
        highlightMode: {
          type: "string",
          enum: highlightModes,
          description: "Overrides the Reviewer's highlightMode setting for this call only. Leave it out unless the Reviewer asks: their setting decides. decoration: coloured Highlights. selection: selects the first range. both, or none."
        },
        preview: {
          type: "boolean",
          description: "Overrides the Reviewer's openBehavior setting for this call only. Leave it out unless the Reviewer asks: their setting decides. true opens a preview tab, which the next file replaces; false a pinned tab."
        },
        preserveFocus: {
          type: "boolean",
          description: "Overrides the Reviewer's preserveFocus setting for this call only. Leave it out unless the Reviewer asks: their setting decides. true keeps focus in the terminal; false moves it to the opened file."
        },
        windowId
      },
      required: ["step", "narration"],
      additionalProperties: false
    }
  },
  {
    name: "narrate",
    description: "Add to a shown Step's Narration, without opening or moving anything in the editor. Give `text` (Markdown) to answer the Reviewer's reply, reveal something or acknowledge a Finding. Give `narration` (the structured form of showStep) to write the Narration of a Step the Reviewer moved to themselves with Next or the Walkthrough panel: required when the Step has no Narration yet, refused when it has one. Send `grades` with `text` to grade the Reviewer's first reply to a Challenge or Checkpoint question: one item per question answered (1 to 3), each with the Topic the question was about and how the answer went. Use it only when the Step's conversation ends with a Reviewer reply that has no Grades yet; otherwise it is refused. Don't grade replies after you revealed your read, skipped questions, or questions only the Reviewer can answer. The Grades show as neutral marks on the reply; keep your words plain, no praise. Returns the Step's conversation and `placed`: if `placed` is false, write it in the terminal.",
    inputSchema: {
      type: "object",
      properties: {
        step: { type: "integer", description: "0-based index of the Step whose Narration to add to." },
        text: { type: "string", description: "A follow-up, in Markdown." },
        grades: {
          type: "array",
          minItems: 1,
          maxItems: 3,
          description: "Grades for the Reviewer's last reply, sent with `text`. One per question answered.",
          items: {
            type: "object",
            properties: {
              topic: { type: "string", enum: topics, description: "What the question was about." },
              grade: { type: "string", enum: gradeValues, description: "got-it: right and specific. partly: right but vague, or half right. missed: wrong or off the point." }
            },
            required: ["topic", "grade"],
            additionalProperties: false
          }
        },
        narration: narrationSchema,
        windowId
      },
      required: ["step"],
      additionalProperties: false
    }
  },
  {
    name: "awaitReviewer",
    description: `Wait for the Reviewer's next action in the editor and return it. Call it whenever it is the Reviewer's turn: after showing a Step or answering them. It returns one of:
- {type: "reply", step, text}: the Reviewer replied in that Step's Narration. Answer with narrate.
- {type: "next", step} or {type: "jump", step}: the Reviewer clicked Next or picked a Step in the panel, and the editor already shows that Step. Write its Narration with narrate; don't call showStep for it.
- {type: "layer", layer}: during a Stack Walkthrough the Reviewer went to that Layer (from 1), and the editor already shows it, even if the Layer they left was incomplete. Narrate its current Step, or plan it with startWalkthrough if it has no Walkthrough yet.
- {type: "layer-missing", layer}: the Reviewer tried to go to that Layer, whose branch no longer exists, and is still where they were. Tell them in narrate; fix the Stack with updateStack if they ask.
- {type: "finding", findingId}: the Reviewer raised a Finding in the editor. Acknowledge it with narrate on the current Step, and fix it only if they ask; settling it is theirs.
- {type: "diagram", step, text?}: the Reviewer clicked Show Diagram and asks for a Diagram about that Step (null before any Step is shown). \`text\` says what to draw; without it, draw what helps most with that Step. Answer with showDiagram, and narrate first if drawing will take a while.
- {type: "cleared"}: the Reviewer cleared the Walkthrough in the editor, so it is gone. Say so in one line and stop: no summary, no questions, no more tools.
- {type: "superseded"}: a newer awaitReviewer call replaced this one. Do nothing.
- {type: "still-waiting"}: nothing yet. Call awaitReviewer again.
Actions the Reviewer took while nobody was waiting are returned one per call, oldest first. A message the Reviewer types in the terminal takes priority: answer it, then call awaitReviewer again.`,
    inputSchema: { type: "object", properties: { windowId }, additionalProperties: false }
  },
  {
    name: "updateWalkthrough",
    description: "Revise the plan of the current Walkthrough, for example when the Reviewer's questions lead somewhere new. The operations run in order, each on the plan as the one before left it, and either all apply or none does. Steps are renumbered to their new places; a Step keeps what it already has (shown, the Hunks it visited, its Narration and Highlights) wherever it moves. The current Step stays current wherever it moves. Removing the current Step makes the Step before it current (none, if it was the first), even if that Step was never shown, so Next continues with the Step that followed it; nothing is opened, so show the Step you want next. Removing a shown Step removes its Narration and Highlights, and the Hunks only it visited become unaccounted. Returns the Walkthrough with its Coverage.",
    inputSchema: {
      type: "object",
      properties: {
        operations: {
          type: "array",
          items: {
            oneOf: [
              {
                type: "object",
                description: "Add a new Step.",
                properties: {
                  op: { const: "insert" },
                  at: { type: "integer", description: "0-based index the new Step gets; the number of Steps adds it at the end." },
                  step: plannedStep
                },
                required: ["op", "at", "step"],
                additionalProperties: false
              },
              {
                type: "object",
                description: "Move a Step to another place in the plan.",
                properties: {
                  op: { const: "move" },
                  from: { type: "integer", description: "0-based index of the Step to move." },
                  to: { type: "integer", description: "0-based index the Step ends up at." }
                },
                required: ["op", "from", "to"],
                additionalProperties: false
              },
              {
                type: "object",
                description: "Take a Step out of the plan.",
                properties: {
                  op: { const: "remove" },
                  step: { type: "integer", description: "0-based index of the Step to remove." }
                },
                required: ["op", "step"],
                additionalProperties: false
              }
            ]
          }
        },
        windowId
      },
      required: ["operations"],
      additionalProperties: false
    }
  },
  {
    name: "skipHunks",
    description: "Skip Hunks of the Change that need no Step, with a reason the Reviewer sees in the Coverage view and can challenge. Skips last while the Hunk's content is unchanged; if it changes, the Hunk is unaccounted again. Returns the Coverage: every Hunk as visited, skipped or unaccounted.",
    inputSchema: {
      type: "object",
      properties: {
        hunkIds: {
          type: "array",
          items: { type: "string" },
          description: "Ids of Hunks in the current Change, as getChange or the Coverage lists them."
        },
        reason: { type: "string", description: "Why these Hunks need no Step, in one sentence." },
        windowId
      },
      required: ["hunkIds", "reason"],
      additionalProperties: false
    }
  },
  {
    name: "raiseFinding",
    description: "Record a Finding: a problem or concern about a range of code, which outlives the Walkthrough and works without one. It saves the anchored lines as they are now, so the Finding still shows that code after it is edited. You raise it as a suggestion: it is open until the Reviewer resolves or dismisses it in the editor, and no tool can settle it. It records the branch checked out now (`branch`; absent on a detached HEAD), which decides the Pull request it can later be Submitted to. Out-of-range lines are clamped to the file. Returns the Finding.",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "The file, relative to the repo root, as in startWalkthrough." },
        range: {
          type: "object",
          properties: {
            startLine: { type: "integer", description: "1-based." },
            endLine: { type: "integer", description: "1-based, inclusive. Defaults to startLine." },
            side: {
              type: "string",
              enum: ["head", "base"],
              description: "Which side the line numbers count on. Defaults to head (the working tree). Use base for code the Change deleted, numbered as in the Base side of the Hunk."
            }
          },
          required: ["startLine"],
          additionalProperties: false
        },
        note: { type: "string", description: "What the problem is, in Markdown, for the Reviewer and the teammate they may send it to." },
        windowId
      },
      required: ["path", "range", "note"],
      additionalProperties: false
    }
  },
  {
    name: "getWalkthrough",
    description: "Read back the current Walkthrough of this IDE Window, to continue it in a new session or after the IDE Window reloaded: the plan of Steps (which are shown, and the Hunks each visited), the current Step, the Skips, the Coverage recomputed against the Change as it is now, the Narration of the shown Steps (what you and the Reviewer wrote so far), its Diagrams (id, title, format, links and marks, without their content) and which one is shown, every Finding kept in this workspace, each naming the Walkthrough it was raised in and the `branch` it was raised on (absent on a detached HEAD or for an older Finding), and, once the Reviewer Submitted it to its Pull request on GitHub, `submitted` ({ pullRequest, url }); only the Reviewer Submits, there is no tool for it, and `diagramTool` and `walkthroughDepth` and `challengeLevel`, the settings as they are now, and `trackRecord`, the Reviewer's Track record now: the Grades of the last 30 days across all their Walkthroughs, as { average, count } for each Topic (domain, technical, architecture, risk), `average` null for a Topic with no Grades, or null altogether when recording is off. Each Reviewer reply in the narrations shows the `grades` already given to it: don't grade it again. Continue from the current Step: narrate or show the Step you want next.",
    inputSchema: { type: "object", properties: { windowId }, additionalProperties: false }
  },
  {
    name: "showDiagram",
    description: "Show a Diagram of the Change in a panel beside the code, during a Walkthrough. Pass the path of a file you wrote, not its content: an .html page, a bare .svg, or Mermaid source in a .mmd file, at most 2 MB, relative to your working directory or absolute. Mermaid is quick to write for a request mid-Walkthrough; the panel renders it. An .html page can hold Mermaid too, in a <pre class=\"mermaid\"> block: the panel draws each block in place, so a page can put a short description beside a Mermaid picture. Write it outside the workspace (a scratch directory under the OS temp dir), so it doesn't become part of the Change. The panel runs none of the file's scripts and loads nothing over the network: images and fonts must be inline (data: URIs), and web fonts fall back to system fonts. The panel opens without taking focus. Link parts of the Diagram to Steps with `links`: a part is named by its element id, or by its node id in Mermaid, a block in a page included (a flowchart, class, state or ER diagram: other Mermaid types, sequence diagrams among them, have no parts), clicking it jumps to its Step, and the parts of the current Step are highlighted while those of visited Steps are dimmed. Give each part a stable id and link one Step per component. Links follow updateWalkthrough: they are renumbered, and links to removed Steps are dropped. Mark the parts the Change adds, modifies or removes with `marks`, so the Reviewer sees the Change and not just the architecture: the panel styles marked parts the same way in every Diagram, in the theme's colours, with one legend, so don't colour the changed parts in the file yourself. The Walkthrough keeps every Diagram it has shown until it ends or a new one starts, and lists them in the side panel. In a Stack Walkthrough a Diagram with `layer` belongs to that Layer and is listed only while it is current; one without belongs to the Stack, and stays listed on every Layer. Without `diagramId`, `path` adds a Diagram. With `diagramId` and `path`, it replaces that Diagram (its title, content, links and marks) in place. With `diagramId` alone, it brings that Diagram forward without redrawing it: before drawing, check getWalkthrough for a Diagram that already answers. Every call opens the panel, even one the Reviewer closed. Returns {diagramId}.",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "The .html, .svg or .mmd file to show. Omit it to bring back the Diagram `diagramId` names." },
        diagramId: {
          type: "string",
          description: "A Diagram of this Walkthrough, as showDiagram returned it: with `path` it is replaced, without it brought forward."
        },
        title: {
          type: "string",
          description: "A few words naming the Diagram, shown as the panel's title and in the side panel. Required with `path`."
        },
        links: {
          type: "array",
          description: "Parts of the Diagram linked to Steps, each part at most once.",
          items: {
            type: "object",
            properties: {
              part: { type: "string", description: "The element id of the part in the Diagram's page, or its Mermaid node id." },
              step: { type: "integer", description: "The index of the Step the part jumps to." }
            },
            required: ["part", "step"],
            additionalProperties: false
          }
        },
        layer: {
          type: "integer",
          description: "Stack Walkthrough only: the Layer (from 1) the Diagram belongs to. It is listed only while that Layer is current. Without it the Diagram belongs to the Stack and is listed on every Layer."
        },
        layerLinks: {
          type: "array",
          description: 'Stack Walkthrough only: parts of the Diagram linked to Layers, each part at most once across `links` and `layerLinks`. Clicking one goes to the Layer, and awaitReviewer returns {type: "layer", layer}.',
          items: {
            type: "object",
            properties: {
              part: { type: "string", description: "The element id of the part in the Diagram's page, or its Mermaid node id." },
              layer: { type: "integer", description: "The number of the Layer (from 1) the part goes to." }
            },
            required: ["part", "layer"],
            additionalProperties: false
          }
        },
        marks: {
          type: "array",
          description: "Required when the Diagram has parts: the parts the Change adds, modifies or removes, each part at most once.",
          items: {
            type: "object",
            properties: {
              part: { type: "string", description: "The element id of the part in the Diagram's page, or its Mermaid node id." },
              kind: { type: "string", enum: ["added", "modified", "removed"], description: "What the Change does to the part." }
            },
            required: ["part", "kind"],
            additionalProperties: false
          }
        },
        windowId
      },
      additionalProperties: false
    }
  },
  {
    name: "endWalkthrough",
    description: "End the Walkthrough once every Hunk of the Change is visited or skipped. While any Hunk is unaccounted for (including Hunks edited since they were shown or skipped), it fails and lists them: show a Step over them or skip them. Otherwise it clears the Highlights, Narration and Diagrams, and closes the Walkthrough. Returns the final Coverage.",
    inputSchema: { type: "object", properties: { windowId }, additionalProperties: false }
  },
  {
    name: "askRound",
    description: 'Show the User a Round of Grill questions in a Grill view tab of the IDE Window, and wait for their Answers. Never write a Grill question in the chat: send each Round here, one item per question, and write at most one line in the chat, such as "Round 2 is open in VS Code". Word questions neutrally, so the wording does not show which Answer you want.\nTo start a Grilling session, pass a name for it with the questions; the result has the session\'s id. To add a Round to a session, pass its sessionId with the questions. To go on waiting for a Round you already sent, pass only its roundId: the Round is not shown twice.\nEach question has an id (unique in the Round), a title and a body in Markdown, and one of three shapes: "options" (give the Options in `options`, each a label with an optional description; the view letters them A, B, C), "open" (a text box) or "confirm" (Confirm, or "No, because ..."). Every question except a confirm question has a `pick`: the Agent\'s pick, an Option\'s letter or free text, with a short reason. The view hides it while the User answers. A confirm question shows no pick. Every fact you state in a question carries Evidence: list it in the question\'s `evidence` and mark the claim with `[^id]`. A fact you did not check is a Guess. Write up to three Explore suggestions in a question\'s `suggestions`, each a short line specific to that question. Skip them when none fits. List the Options in no order of preference, so their order does not steer the User. The User may answer in their own words on every shape, accept the Agent\'s pick, and add a note. It returns one of:\n- {type: "answered", sessionId, roundId, answers, text}: the User sent the Round. `answers` has, for each question, its questionId, the kind of Answer ("pick": the Agent\'s pick accepted, "option", "confirmed" or "words"), the Option\'s letter (`option`) or the User\'s words (`text`), their note if any, and `seenPick`: whether the User saw the Agent\'s pick before answering. `text` is the same as plain text. Treat it as the User\'s reply to the Round. `changedAnswers` lists Answers the User changed since your last reply, each with its old and new text: rethink every decision that hung off a changed Answer, and say what moved.\n- {type: "still-waiting", sessionId, roundId}: the User has not sent the Round yet. Call askRound again with only that roundId.\n- {type: "explored", sessionId, roundId, questionId, exploreId, explores, text}: the User asked about a question while the Round stays open, and `text` has their words. `explores` lists every Explore question asked since your last call, the first also in the top-level fields, each with its `origin`: the User\'s own words, one of your suggestions, or "Ask to check" on an Evidence entry (with its id). A question may be in an earlier, sent Round (see its roundId). The User may keep asking, and may send the Round with Explore questions pending: then `answered` carries them in `explores` too. Answer each Explore question with exactly one update that names it (`exploreId`), then go on waiting: call askRound with the roundId and `updates`. If you find nothing, say so in the added block. An update never states or hints at the Agent\'s pick: if the User asks for it, point to "See what the Agent would pick". An update sends the whole question again, with its `questionId`, the `exploreId`, and `question` (title, body, shape, options, pick). It may add a Markdown block in `added`, such as a Mermaid diagram; a fact in it carries Evidence like any other. You may also update a question on your own, when you learn more: give a short `reason` instead of an `exploreId`, and the card shows it with the added block. An update only grows a question: the shape stays, and the Options stay exactly as they are, in the same order (none added, changed or removed). The call applies the updates and goes on waiting, as a re-attach does. The User\'s Answer is not changed by an update.\n- {type: "replaced", sessionId, roundId}: a newer Round took over, usually because the User answered in the terminal. Treat what they wrote there as the reply to the Round, and go on.\n- {type: "ended", sessionId, by, text}: the session ended while the Round was open ("user": the User ended it in the list, "agent": you did). Stop asking, and sum up what you learned in the terminal.\nAn error says what to do next: for an unknown Round, send the Round again; for an unknown session, start a new session with the same name and send the current Round again.\nIf the call finds no IDE Window, ask in the terminal for the rest of the Grilling session, in the format of the skill that sets the questions, and do not call askRound again. If it lists several IDE Windows, ask the User which one to use, then pass that windowId on every call of the session.',
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "The name of a new Grilling session, shown on its tab. Pass it with questions to start a session." },
        sessionId: { type: "string", description: "The id askRound returned for a session. Pass it with questions to add a Round to that session." },
        roundId: { type: "string", description: "The id of a Round already sent. Pass it alone (or with `updates`) to go on waiting for that Round's Answers." },
        updates: {
          type: "array",
          description: "One update for each Explore question you answer, with roundId or with sessionId and questions. It may name a question in any Round of the session. Each is applied, then the call goes on waiting or starts the new Round.",
          items: {
            type: "object",
            properties: {
              questionId: { type: "string", description: "The question the User asked about." },
              exploreId: { type: "string", description: "The exploreId from the explored result. Give this or `reason`, not both." },
              reason: { type: "string", description: "A short line that says why you updated the question on your own, when no Explore question asked for it. Give this or `exploreId`, not both." },
              question: {
                type: "object",
                description: "The whole question again, in the same shape as in a Round, without the id. The Options are exactly the same, in the same order.",
                properties: {
                  title: { type: "string" },
                  body: { type: "string" },
                  shape: { type: "string", enum: ["options", "open", "confirm"] },
                  options: { type: "array", items: { type: "object", properties: { label: { type: "string" }, description: { type: "string" } }, required: ["label"], additionalProperties: false } },
                  pick: { type: "object", properties: { option: { type: "string" }, text: { type: "string" }, reason: { type: "string" } }, required: ["reason"], additionalProperties: false },
                  suggestions: { type: "array", items: { type: "string" } },
                  evidence: { type: "array", items: { type: "object", properties: { id: { type: "string" }, level: { type: "string", enum: ["checked", "estimate", "guess"] }, source: { type: "string" }, excerpt: { type: "string" }, link: { type: "string" } }, required: ["id", "level"], additionalProperties: false } }
                },
                required: ["title"],
                additionalProperties: false
              },
              added: { type: "string", description: "A Markdown block shown at the end of the body, marked with what the User asked or with your reason. A diagram is a ```mermaid block. A table or diagram too big for the text column goes between `:::wide` and `:::` lines; use it for nothing else. A fact in it may carry Evidence with [^id]. Optional." }
            },
            required: ["questionId", "question"],
            additionalProperties: false
          }
        },
        questions: {
          type: "array",
          description: "The Round: at least one question.",
          items: {
            type: "object",
            properties: {
              id: { type: "string", description: "Unique in the Round." },
              title: { type: "string", description: "A short title for the question." },
              body: { type: "string", description: "The question's detail, in Markdown." },
              shape: { type: "string", enum: ["options", "open", "confirm"], description: 'Default: "options" when `options` is given, else "open".' },
              options: {
                type: "array",
                description: "The Options, for shape options, in no order of preference. The view letters them A, B, C.",
                items: {
                  type: "object",
                  properties: {
                    label: { type: "string", description: "The Option's text." },
                    description: { type: "string", description: "A line that says more about the Option. Optional." }
                  },
                  required: ["label"],
                  additionalProperties: false
                }
              },
              pick: {
                type: "object",
                description: "The Agent's pick. Required unless the shape is confirm. Give `option` (a letter) or `text`, and a short `reason`.",
                properties: { option: { type: "string" }, text: { type: "string" }, reason: { type: "string" } },
                required: ["reason"],
                additionalProperties: false
              },
              suggestions: {
                type: "array",
                description: "Up to 3 short lines the User can send as Explore questions about this question. Optional; none is fine.",
                maxItems: 3,
                items: { type: "string" }
              },
              evidence: {
                type: "array",
                description: "The Evidence for the claims in this question. Mark each claim with `[^id]` in the body, an Option's label or description, or the pick's reason. Every reference needs an entry and every entry a reference. Optional.",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string", description: "Unique in the question: letters, digits, - or _." },
                    level: { type: "string", enum: ["checked", "estimate", "guess"], description: "checked: you measured it or read it in code or docs. estimate: a person or a vendor says so. guess: you worked it out, with no source." },
                    source: { type: "string", description: "Where it came from, or who says so. Required for checked and estimate." },
                    excerpt: { type: "string", description: "The words or numbers the claim rests on." },
                    link: { type: "string", description: "A workspace path with an optional line range (src/a.ts#L10-L14), or an https URL. Optional for an estimate; a guess has none." }
                  },
                  required: ["id", "level"],
                  additionalProperties: false
                }
              }
            },
            required: ["id", "title"],
            additionalProperties: false
          }
        },
        windowId
      },
      additionalProperties: false
    }
  },
  {
    name: "endGrillingSession",
    description: 'End a Grilling session when the grilling is done. Its tab stays in the IDE Window, read-only, until the window closes, and a Round still open in it returns {type: "ended"}. Calls on an ended session, such as askRound, return an error. The User can end a session too, from the Grilling sessions list. Call it once the User confirms the shared understanding.',
    inputSchema: {
      type: "object",
      properties: { sessionId: { type: "string", description: "The id askRound returned for the session." }, windowId },
      required: ["sessionId"],
      additionalProperties: false
    }
  }
];

// packages/protocol/src/paths.ts
var import_node_path2 = require("node:path");
var host = process.platform === "win32" ? import_node_path2.win32 : import_node_path2.posix;
var isWindows = (platform) => platform.sep === "\\";
var gitBashDrive = /^\/([a-zA-Z])(?=\/|$)/;
function absolutePath(path, root, platform = host) {
  if (!isWindows(platform)) return platform.resolve(root, path);
  return normalised(platform.resolve(root, path.replace(gitBashDrive, (_, drive) => `${drive}:/`)), platform);
}
function normalised(path, platform) {
  return isWindows(platform) ? path.replace(/^[a-z](?=:)/, (drive) => drive.toUpperCase()) : path;
}

// packages/protocol/src/await-cap.ts
var AWAIT_CAP_ENV = "WALKIES_AWAIT_CAP_MS";
var MINUTE_MS = 6e4;
var UNKNOWN_HARNESS_CAP_MS = 5e4;
var CAP_BY_HARNESS = {
  "claude-code": 25 * MINUTE_MS,
  opencode: 25 * MINUTE_MS
};
function awaitCapMs(harnessName2, env) {
  const override = Number(env[AWAIT_CAP_ENV]);
  if (Number.isFinite(override) && override > 0) return override;
  if (harnessName2 !== void 0 && Object.hasOwn(CAP_BY_HARNESS, harnessName2)) return CAP_BY_HARNESS[harnessName2];
  return UNKNOWN_HARNESS_CAP_MS;
}

// packages/plugin/src/window-client.ts
var import_node_net = require("node:net");
var import_node_readline = require("node:readline");
var CALL_ID = 1;
function callWindow(entry, tool, args, signal) {
  return new Promise((resolve, reject) => {
    const socket = (0, import_node_net.connect)(entry.socketPath);
    const send2 = (message) => socket.write(JSON.stringify(message) + "\n");
    let called = false;
    let settled = false;
    const settle = (fn) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", cancel);
      socket.destroy();
      fn();
    };
    const cancel = () => {
      if (called) send2({ type: "cancel", id: CALL_ID });
      else settle(() => reject(new Error(`The call to ${tool} was cancelled.`)));
    };
    if (signal?.aborted) return cancel();
    signal?.addEventListener("abort", cancel, { once: true });
    socket.once("connect", () => send2({ type: "hello", token: entry.token, protocolVersion: PROTOCOL_VERSION }));
    socket.once(
      "error",
      (error) => settle(() => reject(new Error(`Could not reach VS Code window ${entry.windowId}: ${error.message}`)))
    );
    socket.once(
      "close",
      () => settle(
        () => reject(new Error(`VS Code window ${entry.windowId} closed the connection; it rejected the handshake or has stopped.`))
      )
    );
    (0, import_node_readline.createInterface)({ input: socket }).on("line", (line) => {
      const message = JSON.parse(line);
      switch (message.type) {
        case "welcome":
          send2({ type: "call", id: CALL_ID, tool, args });
          called = true;
          break;
        case "rejected":
          settle(() => reject(new Error(message.message)));
          break;
        case "result":
          settle(() => resolve(message.result));
          break;
        case "error":
          settle(() => reject(new Error(message.message)));
          break;
      }
    });
  });
}

// packages/plugin/src/waiting-tool.ts
var PROGRESS_INTERVAL_ENV = "WALKIES_PROGRESS_MS";
var DEFAULT_PROGRESS_INTERVAL_MS = 3e4;
var waitingTools = {
  awaitReviewer: { waitingFor: "the Reviewer" },
  askRound: { waitingFor: "the User" }
};
function isWaitingTool(name) {
  return Object.hasOwn(waitingTools, name);
}
async function waitInWindow(entry, tool, args, opts) {
  const message = `Waiting for ${waitingTools[tool].waitingFor}`;
  const cap = new AbortController();
  const capTimer = setTimeout(() => cap.abort(), opts.capMs);
  let count = 0;
  const progressTimer = opts.progress && setInterval(() => opts.progress?.(++count, message), envMs(PROGRESS_INTERVAL_ENV, DEFAULT_PROGRESS_INTERVAL_MS));
  try {
    return await callWindow(entry, tool, args, AbortSignal.any([opts.signal, cap.signal]));
  } finally {
    clearTimeout(capTimer);
    clearInterval(progressTimer);
  }
}
function envMs(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

// packages/plugin/src/diagram-file.ts
var import_promises = require("node:fs/promises");
var import_node_path3 = require("node:path");
async function withDiagramContent(args) {
  const { path, content: _content, format: _format, ...rest } = args;
  if (path === void 0) return rest;
  if (typeof path !== "string") throw new Error('"path" must be a string: the .html, .svg or .mmd file to show.');
  const file = absolutePath(path, process.cwd());
  const format = diagramFormats[(0, import_node_path3.extname)(file).toLowerCase()];
  if (!format) throw new Error(`A Diagram file must end in .html, .svg or .mmd: ${file}.`);
  const info = await (0, import_promises.stat)(file).catch(() => void 0);
  if (!info?.isFile()) throw new Error(`There is no Diagram file at ${file}.`);
  if (info.size > DIAGRAM_MAX_BYTES) {
    throw new Error(`The Diagram file ${file} is larger than 2 MB. Draw a smaller Diagram, or split it into several.`);
  }
  const text = await (0, import_promises.readFile)(file, "utf8");
  return { ...rest, format, content: format === "svg" ? svgPage(text) : text };
}
function svgPage(svg) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0}body>svg{display:block;max-width:none}</style></head><body>${svg}</body></html>`;
}

// packages/plugin/src/registry.ts
var import_promises2 = require("node:fs/promises");
var import_node_net2 = require("node:net");
var import_node_path4 = require("node:path");
async function liveWindows(dir = registryDir()) {
  let names;
  try {
    names = await (0, import_promises2.readdir)(dir);
  } catch {
    return [];
  }
  const entries = await Promise.all(
    names.filter((name) => name.endsWith(".json")).map((name) => readEntry((0, import_node_path4.join)(dir, name)))
  );
  const live = await Promise.all(
    entries.map(async (entry) => entry && pidAlive(entry.pid) && await socketAccepts(entry.socketPath) ? entry : void 0)
  );
  return live.filter((entry) => entry !== void 0);
}
async function readEntry(path) {
  try {
    return JSON.parse(await (0, import_promises2.readFile)(path, "utf8"));
  } catch {
    return void 0;
  }
}
function pidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}
function socketAccepts(socketPath) {
  return new Promise((resolve) => {
    const socket = (0, import_node_net2.connect)(socketPath);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

// packages/plugin/src/bridge.ts
var harnessName;
var SUPPORTED_MCP_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
var JsonRpcError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
  code;
};
function send(message) {
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");
}
async function handle(request, signal) {
  switch (request.method) {
    case "initialize": {
      const requested = request.params?.protocolVersion;
      const name = request.params?.clientInfo?.name;
      harnessName = typeof name === "string" ? name : void 0;
      return {
        protocolVersion: SUPPORTED_MCP_VERSIONS.includes(requested) ? requested : SUPPORTED_MCP_VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: "walkies", version: "0.0.1" }
      };
    }
    case "ping":
      return {};
    case "tools/list":
      return { tools };
    case "tools/call":
      return callTool(request.params?.name, request.params?.arguments ?? {}, {
        signal,
        progressToken: request.params?._meta?.progressToken
      });
    default:
      throw new JsonRpcError(-32601, `Method not found: ${request.method}`);
  }
}
async function callTool(name, args, call) {
  if (!tools.some((tool) => tool.name === name)) throw new JsonRpcError(-32602, `Unknown tool: ${name}`);
  try {
    return toolResult(await runTool(name, args, call));
  } catch (error) {
    return { content: [{ type: "text", text: errorMessage(error) }], isError: true };
  }
}
async function runTool(name, args, { signal, progressToken }) {
  const live = await liveWindows();
  if (name === "listWindows") {
    return live.map(summarizeWindow);
  }
  const { windowId: windowId2, ...toolArgs } = args;
  const route = selectWindow(live, {
    windowId: typeof windowId2 === "string" ? windowId2 : void 0,
    terminalWindowId: process.env[WINDOW_ID_ENV],
    inWsl: Boolean(process.env[WSL_DISTRO_ENV])
  });
  if (!route.ok) throw new Error(route.message);
  if (isWaitingTool(name)) {
    const progress = progressToken === void 0 ? void 0 : (count, message) => send({ method: "notifications/progress", params: { progressToken, progress: count, message } });
    return waitInWindow(route.entry, name, toolArgs, { signal, progress, capMs: awaitCapMs(harnessName, process.env) });
  }
  if (name === "showDiagram") {
    const { protocolVersion } = route.entry;
    if (protocolVersion !== PROTOCOL_VERSION) throw new Error(describeVersionMismatch({ bridge: PROTOCOL_VERSION, window: protocolVersion }));
    return callWindow(route.entry, name, await withDiagramContent(toolArgs), signal);
  }
  return callWindow(route.entry, name, toolArgs, signal);
}
function toolResult(value) {
  return { content: [{ type: "text", text: JSON.stringify(value) }] };
}
var inFlight = /* @__PURE__ */ new Map();
(0, import_node_readline2.createInterface)({ input: process.stdin }).on("line", (line) => {
  let request;
  try {
    request = JSON.parse(line);
  } catch {
    send({ id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }
  if (request.id === void 0) {
    if (request.method === "notifications/cancelled") inFlight.get(request.params?.requestId)?.abort();
    return;
  }
  const { id } = request;
  const controller = new AbortController();
  inFlight.set(id, controller);
  const answer = (message) => controller.signal.aborted || send({ id, ...message });
  handle(request, controller.signal).then(
    (result) => answer({ result }),
    (error) => {
      const code = error instanceof JsonRpcError ? error.code : -32603;
      answer({ error: { code, message: errorMessage(error) } });
    }
  ).finally(() => inFlight.delete(id));
});
