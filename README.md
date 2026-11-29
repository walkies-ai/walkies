# Walkies

> **This repository publishes releases only.** The source is private. Issues are welcome; pull requests are closed. See [CONTRIBUTING.md](CONTRIBUTING.md).

Walkies: like taking the dog out, your coding agent takes you through a code change, one stop at a time.

Your coding agent walks you through a code change inside VS Code. For each Step it opens the right file, highlights the lines, and explains them in a Narration next to the code, in a comment thread or in an Article in the secondary side bar. You reply there, click *Next*, or raise a Finding (hover a line and click "+", or select lines and run *Raise Finding on Selection*), and your agent carries on from there. Every changed Hunk is either shown to you or skipped with a reason you can see.

It comes in two parts:

- a **VS Code extension**, which does everything in the editor;
- a **plugin**, with the `/walkthrough` skill (and a `/walkies` shortcut for it) and the `walkies` MCP server that connects your agent to the editor.

Without the extension running, the skill still works: it walks you through the change in the terminal, with `file:line` links.

Requires VS Code 1.101 or later, a coding agent, Node.js 20 or later, and macOS, Linux or Windows (the OS). On Windows (the OS), Remote-WSL works too (see [WSL](#wsl)).

## Install

### The VS Code extension

Install it from the VS Code Marketplace: in VS Code, open the Extensions view, search for "Walkies" and install it (ID `walkies.walkies`), or run:

```bash
code --install-extension walkies.walkies
```

Or download the `.vsix` from the [latest release](https://github.com/walkies-ai/walkies/releases/latest) and install it:

```bash
code --install-extension walkies-<version>.vsix
```

Or, in VS Code, run *Extensions: Install from VSIX…* and pick that file. The extension starts with each window; there is nothing to configure. VS Code forks that can install the `.vsix` may work, but they are not supported.

### Copilot agent mode

With the extension installed, Copilot's agent mode in VS Code can run a Walkthrough with no setup: the extension offers its Bridge to Copilot as an MCP server (*Walkies*, which you can see under *MCP Servers* in the Extensions view), bound to the window it runs in, and contributes the walkthrough skill to chat. Start the server if VS Code asks, then ask Copilot in agent mode to walk you through your changes. Needs VS Code 1.101 or later. To keep it out of Copilot, turn off `walkies.registerMcpServer`.

### The Claude Code plugin

```bash
claude plugin marketplace add walkies-ai/walkies
claude plugin install walkies@walkies
```

Or, inside Claude Code, `/plugin marketplace add walkies-ai/walkies`, then install `walkies` from `/plugin`. Restart Claude Code afterwards. That is the only setup on the Claude Code side: the plugin brings both the skill and the MCP server. It installs the latest release.

### The Copilot CLI plugin

Copilot CLI installs the same plugin:

```bash
copilot plugin marketplace add walkies-ai/walkies
copilot plugin install walkies@walkies
```

Copilot CLI passes only a few environment variables to an MCP server, so the window variable of the terminal you started it from may not reach the Bridge. The plugin does not declare it in `env`: Claude Code, for an unset `${VAR}` with no default, warns and passes the text on unexpanded, and Copilot CLI's docs don't say how it expands variables from the launching environment. So Copilot CLI falls back to the only live IDE Window, and asks you which one when several are open. Its tool timeout isn't documented either, so the Bridge waits for you in short 50-second turns there: Copilot CLI isn't in the Bridge's cap table yet, so its waits cap at the 50 s default, or at the `WALKIES_AWAIT_CAP_MS` override if you set one.

### Codex CLI

With the VS Code extension installed, run *Walkies: Set Up an Agent Harness…* from the Command Palette and pick Codex CLI. It shows your `~/.codex/config.toml` before and after, and changes nothing until you confirm. An existing `walkies` entry is replaced, and so is an old `ecr` entry from Extreme Code Review (with its `ecr-walkthrough` skill folder); the rest of the file is kept. It writes only to your Codex config and to `~/.agents/skills/walkies-walkthrough/` and `~/.agents/skills/walkies/` (the `/walkies` shortcut), never to a workspace. Then ask Codex for a Walkthrough from a terminal in the VS Code window. The extension keeps the skill copy current when it updates.

To remove the setup by hand, delete the `[mcp_servers.walkies]` and `[mcp_servers.walkies.env]` tables from `~/.codex/config.toml` and the folders `~/.agents/skills/walkies-walkthrough/` and `~/.agents/skills/walkies/`.

### OpenCode

Run *Walkies: Set Up an Agent Harness…* and pick OpenCode. It shows your `~/.config/opencode/opencode.json` (or an existing `opencode.jsonc`) before and after, and changes nothing until you confirm. It adds a `local` `walkies` entry under `mcp.servers` that runs the Bridge under Node. The file is JSONC, so your comments, formatting and other entries are kept, and an existing `walkies` entry is replaced. The skill goes to `~/.config/opencode/skills/walkies-walkthrough/`, and the `/walkies` shortcut to `~/.config/opencode/skills/walkies/`. OpenCode lets a tool call run for 12 hours, so no timeout is set.

OpenCode's MCP servers run under its shared background service, not in the terminal you typed `opencode` in, so the Bridge does not get the integrated terminal's window variable. It then drives the only live IDE Window, and asks the Reviewer when several are open. (Checked in OpenCode's source and docs; `opencode --standalone` runs a private server that inherits your terminal's environment, but the setup does not rely on it.)

To remove the setup by hand, delete the `mcp.servers.walkies` entry from the config and the folders `~/.config/opencode/skills/walkies-walkthrough/` and `~/.config/opencode/skills/walkies/`.

### Untested Harnesses

The same command offers these after Codex CLI and OpenCode, labelled *untested*: they are set up from each Harness's documentation, not from a real install. Each shows the config before and after and changes nothing until you confirm, keeps the rest of the file and replaces an existing `walkies` entry. None gets the integrated terminal's window variable, so with several IDE Windows open the Bridge asks the Reviewer which one.

- **Gemini CLI:** `mcpServers.walkies` in `~/.gemini/settings.json`, with `timeout` raised to 30 minutes (in ms) and the Bridge's wait capped just under it. The skill goes to `~/.agents/skills/walkies-walkthrough/`, and the `/walkies` shortcut to `~/.agents/skills/walkies/`.
- **Antigravity CLI:** `mcpServers.walkies` in `~/.gemini/config/mcp_config.json`, with `timeoutSeconds` raised to 1800 and the cap to match. The skill goes to `~/.gemini/config/skills/walkies-walkthrough/`, and the `/walkies` shortcut to `~/.gemini/config/skills/walkies/`.
- **cursor-agent:** `mcpServers.walkies` in `~/.cursor/mcp.json`. Its 60 s timeout can't be raised, so the Bridge's 50 s default applies. The skill goes to `~/.agents/skills/walkies-walkthrough/`, and the `/walkies` shortcut to `~/.agents/skills/walkies/`.
- **Cline:** nothing is written. The command opens a snippet to merge into Cline's MCP settings (`~/.cline/data/settings/cline_mcp_settings.json`, or the MCP Servers panel), with `timeout` (seconds) raised to 1800 and the cap to match, and says to copy the skill into `~/.cline/skills/walkies-walkthrough/` and the `/walkies` shortcut into `~/.cline/skills/walkies/`.

## Use

In a repository open in VS Code, ask your agent to walk you through the change, for example *"walk me through the changes on this branch"*, or run `/walkies:walkthrough`. By default the Change is everything since your branch forked from the default branch, including uncommitted and untracked work.

- An agent started from VS Code's integrated terminal drives that IDE Window. Started elsewhere, it uses the only IDE Window running the extension, or asks you which one.
- Reply in a Step's thread, click *Next*, or pick a Step in the *Walkthrough* view of the Walkies side bar. Typing in the terminal always works too.
- When it helps, your agent shows a Diagram of the Change in a panel beside the code: a quick Mermaid diagram, which the panel draws with the Mermaid bundled in the extension, or a more polished picture. Zoom with the buttons or Ctrl/Cmd+wheel, drag to pan, or fit it to the panel's width. Click a part of the Diagram to jump to the Step that covers it; the parts of the current Step are highlighted, and those you have seen are dimmed. Parts the Change adds, modifies or removes are marked the same way in every Diagram, with a legend in the panel's toolbar. The panel runs none of the Diagram's scripts and makes no network requests. Every Diagram of the Walkthrough is listed in the side panel's *Diagrams* view: click one to bring it back, which reopens the panel if you closed it. The Diagrams go away when the Walkthrough ends.
- Ask for a Diagram at any time: click *Show Diagram* on a Step's thread, with what you want to see in the reply box (or nothing, to leave it to your agent), or in the Diagram panel's toolbar or the *Walkthrough* view's title bar, which ask you what to draw. Asking in your own words, in a reply or the terminal, works too.
- Raise a Finding: hover a line and click "+", or select lines and run *Raise Finding on Selection*. Settle Findings with *Resolve* or *Dismiss*, and use *Export Findings* in the Findings view to hand them to a teammate as Markdown.

How Steps open and highlight, and which tool draws Diagrams, is up to you: see *Walkies* in VS Code's settings. Changes apply without a reload.

- `walkies.enabled`: let your agent drive this window (default on).
- `walkies.narrationView`: where you read the Narration: `article` (default), a document in the secondary side bar with a section for each Step that follows what you read (on VS Code before 1.106 it opens in the Explorer instead), or `comments`, a comment thread beside the code for each Step.
- `walkies.articleWheelStops` (experimental, off by default): in the Article, a mouse wheel notch that would carry the reading line past a whole Segment, title, question or reply stops there instead, so none is skipped. The touchpad is not affected.
- `walkies.highlightMode`: how a Step marks its lines: `decoration` (default), `selection`, `both` or `none`.
- `walkies.openBehavior`: open each Step's file in a `pinned` tab (default) or a `preview` tab.
- `walkies.preserveFocus`: keep the keyboard focus in the terminal when a Step opens a file (default on).
- `walkies.revealType`: where a Step scrolls its lines to: `center` (default), `top` or `centerIfOutsideViewport`.
- `walkies.showOverviewRuler`: mark highlighted lines next to the scroll bar (default on).
- `walkies.walkthroughDepth`: how much of your application your agent reads before planning a walkthrough. `simple` (default) reads the change and the code around it; `deep` also reads the structure of the whole workspace, so the Overview (the Diagram before Step 1, for a complex or risky change) shows the change in the whole application. Slower, and costs more tokens. Asking in the conversation ("walk me through this in depth") wins for that walkthrough.
- `walkies.challengeLevel`: how much a walkthrough asks you to work things out before your agent says what it sees. `auto` (default) starts light and adjusts as your answers show how you review; `off` gives no Challenges or Checkpoints; `light` challenges you on the main risks and at the end of each Chapter; `full` challenges you on every step with something to judge. Asking in the conversation ("just explain it") wins for that walkthrough.
- `walkies.registerMcpServer`: offer the Bridge to Copilot agent mode as an MCP server that drives this window (default on). Off, or with `walkies.enabled` off, withdraws it.
- `walkies.trackRecord`: keep a Track record of how your answers to Challenges and Checkpoint questions were graded: per Topic (domain, technical, architecture, risk), over the last 30 days, synced with VS Code Settings Sync. Your agent reads it to pick its starting Challenge level and to ask more about your weaker Topics. On by default. When off, nothing new is recorded and your agent no longer sees it; what is already recorded stays until you run *Walkies: Clear Track Record* from the Command Palette (which asks first) or it ages out.
- `walkies.diagramTool`: which tool your agent draws Diagrams with. `auto` (default) uses Mermaid for quick Diagrams and the diagram-design skill, when installed, for a polished Overview; `mermaid` uses Mermaid for every Diagram; `diagram-design` uses the diagram-design skill for every Diagram, falling back to Mermaid when it isn't installed. Asking for a kind of Diagram in the conversation wins for that one Diagram. The Overview is always a page with a short description above the picture; this setting picks how the picture is drawn.

## WSL

If you work in WSL, open the folder in a VS Code window connected to WSL (Remote-WSL: run `code .` in the WSL shell, or *WSL: Connect to WSL* in VS Code), and run your agent inside WSL, in that window's integrated terminal or any WSL shell. Install the extension in WSL: in the connected window, pick *Install in WSL* on the extension, or run `code --install-extension walkies-<version>.vsix` from the WSL shell. Install the plugin in the agent inside WSL as usual. The extension is a workspace extension, so in a window connected to WSL it runs inside WSL, next to your agent, and everything works as on Linux.

An agent in WSL with only a plain local VS Code window open on Windows (the OS) is not supported: the two can't reach each other. The agent then says so and tells you to open the folder in a window connected to WSL.

## Moving from Extreme Code Review

Walkies was called Extreme Code Review before its rename. Nothing carries over by itself, and no old name is kept as an alias. To move over:

1. Uninstall the old VS Code extension (`ksprdev.extreme-code-review`) and the old plugin (`claude plugin uninstall extreme-code-review@extreme-code-review`, and the same with `copilot`).
2. Install Walkies, as described above.
3. Rename any `extremeCodeReview.*` settings to `walkies.*` and any `EXTREME_CODE_REVIEW_*` environment variables to `WALKIES_*` (for example `EXTREME_CODE_REVIEW_AWAIT_CAP_MS` to `WALKIES_AWAIT_CAP_MS`). The old ones are ignored.
4. Re-run *Walkies: Set Up an Agent Harness…* for each Harness you set up before. It shows that it replaces the old `ecr` entry with a `walkies` entry and removes the old `ecr-walkthrough` skill folder.
5. Delete `~/.extreme-code-review`.

Your Track record and the list of Harnesses recorded as set up belong to the old extension and do not carry over: the Track record starts empty.

To clean up by hand what the old setup left behind, delete the `ecr` entry from your Harness's MCP config (`[mcp_servers.ecr]` and `[mcp_servers.ecr.env]` in `~/.codex/config.toml`, `mcp.servers.ecr` in OpenCode's config, `mcpServers.ecr` for Gemini CLI, Antigravity CLI and cursor-agent, the `ecr` entry in Cline's MCP settings) and the `ecr-walkthrough` folders under the skills folders named above.

## Troubleshooting

- **"No VS Code window with Walkies is running." while Walkies is running.** The Bridge and the IDE Window must both come from Walkies. A Bridge from the old Extreme Code Review plugin looks in `~/.extreme-code-review/run` and never finds a Walkies IDE Window in `~/.walkies/run`, and the reverse. Move over as described above, so that the plugin, the setup entries and the extension are all Walkies.

## License

The plugin and the protocol are licensed under the [Apache License 2.0](LICENSE). The name Walkies is not licensed. [`TRADEMARKS.md`](TRADEMARKS.md) says what forks may and may not do with it.
