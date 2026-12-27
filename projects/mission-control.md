---
title: Shared notes
line: Pick any project back up in under a minute, whether you're a person or an AI agent.
made: TypeScript, Markdown, Model Context Protocol
when: December 2026
draft: true
---

Come back to a project after a week and it's easy to have no idea where you were. AI agents have it worse: every session starts from nothing.

Mission Control, as I call it for now, gives people and agents the same fix. Each project keeps a small folder of notes, and whoever stops working writes them before they go.

## Parking

Stopping is called parking. You leave one next action, what you had in your head, what's still open, and what will bite the next person. The file has a limit of 40 lines and is rewritten each time, so it never turns into a diary.

Coming back, you or an agent read that one file and start.

```
.context/
  STATE.md       where things stand, and the next step
  PROJECT.md     how it works
  DECISIONS.md   why it's built this way, and what was rejected
  tasks/         one file each
  log/           one file per session
```

## Why plain files

- Any agent can read Markdown, with nothing to integrate.
- The notes are versioned with the code they describe.
- If I abandon the tool, the notes still work.

A database would have been invisible to the agents.

Decisions record what was **rejected** as well as what was chosen, so nobody has to argue the same point twice.

## Where it is

There's a written format, a checker for it, and a server that lets agents read the notes and take on tasks. I use it on itself and on the two projects it was made for: [the glasses](/projects/glass) and [the face](/projects/face). You can ask the face where I left off, and it reads me the notes.

It's early. The format is in daily use, the server is still being tested, and there's no app yet.

I built this with Claude Code, using the notes it describes. The decisions are mine, and most commits are co-authored.

## Next

A small menu bar app, so parking takes one keystroke.
