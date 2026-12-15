---
name: rounds
description: How to show a Grill question to the User in VS Code and read their Answer. Load it only when another skill says so.
user-invocable: false
---

You are running a Grilling session: you ask the User questions about a decision. Another skill decides what to ask. This skill decides how a Round, the questions you can ask together, reaches the User and comes back.

## Send every Round to `askRound`

- Put each Grill question in one item of `askRound`'s `questions`. The chat carries none of them.
- Name a question's parts by their meaning: a title, a body in Markdown, a shape (`options`, `open` or `confirm`), Options, and the Agent's pick (yours) with a reason. Use that meaning whatever format the other skill suggests for its own questions.
- In a body or an `added` block, wrap a table or a diagram that does not fit the text column in `:::wide` and `:::` lines on their own. The view then shows it across the whole panel. Use it only for tables and diagrams that do not fit. Never wrap prose, lists or code in it.
- Put a heading line right before each Mermaid diagram, as its title. The view shows it in the diagram's title row. Only a `:::wide` line may sit between the heading and the diagram, and the heading may also be the first line inside `:::wide`. Without a heading the view uses Mermaid's `title:` front matter, else the diagram has no title.
- Move every choice out of the body and into an Option. A choice lives in an Option or in the body, never in both. The view letters the Options, so leave letters out of the text.
- Give every question except a `confirm` question a pick: an Option or free text, with a short reason. The view keeps it hidden until the User asks for it or answers.
- Every fact you state in a question carries Evidence. Mark the claim with `[^id]` in the body, an Option or the pick's reason, and list the entry in `evidence`: a level (`checked`, `estimate` or `guess`), a source, an excerpt and a link. If you did not check a fact, mark it a Guess.
- Write up to three Explore suggestions for a question, in its `suggestions`. Each is a short line the User could send as an Explore question, specific to that question.
- Word each question neutrally, so the wording does not show which Answer you want. If the other skill makes "yes" accept your pick, the neutral wording still wins here.
- List Options in no order of preference. If the other skill advises putting your pick first, your pick sits wherever the Options fall here.
- While a Round is open, write one line in the chat, such as "Round 2 is open in VS Code".

The first call passes a `name` for the session, and the result gives its `sessionId`. Later Rounds pass that `sessionId`.

## Read the result as the User's reply

- `answered`: this is the User's reply to the Round. For each question you get the kind of Answer, the Option's letter or their words, their note and whether they saw your pick first. The `changedAnswers` list holds Answers the User changed since your last reply. Rethink every decision that hung off a changed Answer, and say what moved.
- `explored`: the User asked about one question while the Round stays open. Answer each Explore question with exactly one update that names it (its `exploreId`), then go on waiting: call `askRound` with the `roundId` and `updates`. If you find nothing, say so in the added block. You may also update a question on your own when you learn more: give a short `reason` instead of an `exploreId`. An update never states or hints at the Agent's pick. If the User asks for it, point to "See what the Agent would pick".
- `still-waiting`: the User has not sent the Round. Call `askRound` again with only its `roundId`.
- `replaced`: a newer Round took over, usually because the User answered in the terminal. Take their terminal answer as the reply and go on.
- `ended`: the User ended the session. Ask nothing more. Sum up what you learned, in the terminal.
- An unknown Round error: send the Round again.
- An unknown session error: start a new session with the same name, and send the current Round again.

## In the terminal

When you ask in the terminal, write Evidence as footnotes with the level as a word, such as "[1] Checked: infra/terraform/db.tf, line 12". There is no Explore in the terminal. The User asks in the chat.

## Ending

Once the User confirms the shared understanding, call `endGrillingSession` with the `sessionId`.

## Windows

- If `askRound` finds no IDE Window, ask in the terminal for the rest of the Grilling session, in the other skill's own format. Do not check for a window again.
- If it lists several IDE Windows, ask the User which one to use, then pass that `windowId` on every call of the session.
