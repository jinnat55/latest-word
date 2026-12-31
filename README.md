# Latest Word
The class group changed the date three times. Latest Word shows what is true now, and which message says so.

**Live:** https://jinnat55.github.io/latest-word/

## Architecture
`chat -> Reader -> Extractor -> Resolver -> Guard -> cards, question, calendar file`

| Step | What it does |
|---|---|
| Reader | Naive Bayes intent model (set, change, cancel, unsure, chatter) trained in the page, plus safety rules |
| Extractor | day, time, room, subject, kind; ignores the old value in "not Monday" |
| Resolver | keeps state per item; newer official messages replace only the fields they name |
| Guard | rumours, questions and unofficial overrides are held and turned into a question to ask |

Tool output: an `.ics` calendar file. Memory: the chat stays in your browser's local storage. No server, no API key. The logic is in `engine.js`, the screen in `index.html`.

## Run
Open the live link, press "Load example", or paste your own chat as `Name: message` lines.

## Measured
29 of 30 held-out messages were classed correctly on the first run. One rule was then added for the miss ("a cancellation needs a cancelling word"). The messages were written by the same author as the model, so this is a sanity check, not a benchmark.

## Limits
English only. A rule-and-small-model system, not a large language model. "Official" is judged from the sender's name, which anyone can fake.

## Disclosure
Code and text were written with Claude (Anthropic).
