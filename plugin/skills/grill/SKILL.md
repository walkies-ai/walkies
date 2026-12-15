---
name: grill
description: Starts a Grilling session when the user types /walkies:grill, with the project's grill skill and Rounds in VS Code.
disable-model-invocation: true
---

Start a Grilling session on the topic you were given. Do these steps in order.

1. Find the grill skill's name. Read `docs/agents/grill.md` in the project. Its one line looks like ``Grill skill: `name` ``. Take the name from the backticks. If the file is missing, the name is `grilling`.
2. Check that a skill with that name is installed. If it is not, say so, show how to install it (for `grilling`: `npx skills@latest add mattpocock/skills`, then pick `grilling`), and stop. Start nothing else.
3. Load the grill skill by name. On a Harness without a Skill tool, load it the way that Harness loads skills.
4. Load the `rounds` skill the same way. Load it last. Where the two disagree on how a question is shown, the `rounds` skill decides.
5. Run the grill skill on the topic, with the `rounds` skill's rules for every question.
