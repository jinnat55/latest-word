# Latest Word

**Many messages, several changes. What still stands?**

Plans change in the fifth message and the old date stays in your head. Latest Word shows the current date, time, place and to-bring for each event, what it replaced, and which message says so.

**Live demo:** https://jinnat55.github.io/latest-word/ (practice mode: hand-written labels, not AI)

## Agents
1. **Reader** (model) pulls claims with an exact quote.
2. **Auditor** (plain code) throws out any claim whose quote is not really in the message.
3. **Resolver** (plain code) lets the newest message win and keeps the old value visible.
4. **Challenger** (model) checks each replacement. If it disagrees or is unavailable, you are asked to check, and the item stays out of the calendar.

## Run
    node --test
    node server.mjs                    # practice mode: hand-written labels for the sample, not AI
    GEMINI_API_KEY=... node server.mjs # live agents, also reads your own messages

## Limits
- A verified quote proves the words exist, not that they were understood correctly.
- Pasted messages are taken as oldest first and have no real dates.
- Calendar export works for the sample only.
- Pasted text is sent to Google Gemini. Do not paste private information.

## Prior work
Many apps turn school email into calendar events. This project focuses on showing what replaced what, with proof. No claim of being first.

## Disclosure
Built in the December 2026 hackathon window with Claude (Anthropic). Uses the Google Gemini API. Fonts: Bricolage Grotesque, Atkinson Hyperlegible (OFL). MIT license.

`engine.js` is an earlier rule-based draft kept for reference; the app does not load it.
