# Architecture and setup

    messages -> Reader (model) -> Auditor (code) -> Resolver (code) -> Challenger (model) -> board and .ics

| Part | Job | File | Uses AI |
|---|---|---|---|
| Reader | pulls claims, each with an exact quote | gemini.mjs | yes |
| Auditor | drops claims whose quote is not in the message | engine.mjs | no |
| Resolver | newest message wins; the old value stays visible | engine.mjs | no |
| Challenger | disputes doubtful replacements; disputed ones go back to you | gemini.mjs | yes |

If the Challenger is unavailable, every replacement is marked for you to check. Events that need checking are left out of the calendar file.

## Setup
    node --test
    node server.mjs                      # http://localhost:3000, practice mode
    GEMINI_API_KEY=... node server.mjs   # live agents

The public demo is a static site, so it runs in practice mode: hand-written labels for the sample, not AI. `api/agent.mjs` serves live mode on a host with server functions.
