import test from 'node:test';
import assert from 'node:assert/strict';
import { audit, run, toICS } from './engine.mjs';
import { samples } from './samples.mjs';
import { practice } from './practice.mjs';
import { gemini } from './gemini.mjs';

const s = samples[0];
const get = (r, e) => r.events.find((x) => x.event === e);
const field = (e, f) => e.rows.find((x) => x.field === f);

test('newest message wins and the old value is kept as history', async () => {
  const r = await run(s.messages, practice(s.id)), fair = get(r, 'Science fair');
  assert.equal(field(fair, 'date').current.value, '21 January');
  assert.equal(field(fair, 'date').older[0].value, '14 January');
  assert.equal(r.rejected.length, 0);
  assert.equal(get(r, 'Swimming').cancelled, true);
});
test('invented quotes and values are rejected', () => {
  const { kept, rejected } = audit([
    { msg: 1, event: 'x', field: 'date', value: '30 May', quote: 'on 30 May' },
    { msg: 1, event: 'x', field: 'date', value: '30 May', quote: 'science fair is on 14 January' },
    { msg: 99, event: 'x', field: 'date', value: 'a', quote: 'a' }], s.messages);
  assert.equal(kept.length, 0);
  assert.equal(rejected.length, 3);
});
test('if the Challenger is down, replacements are flagged and left out of the calendar', async () => {
  const r = await run(s.messages, { ...practice(s.id), challenge: async () => { throw new Error('busy'); } });
  assert.equal(r.degraded, true);
  assert.equal(field(get(r, 'Science fair'), 'date').check, true);
  assert.doesNotMatch(toICS(r.events, s.days), /Science fair/);
});
test('calendar has the new date and no cancelled event', async () => {
  const ics = toICS((await run(s.messages, practice(s.id))).events, s.days);
  assert.match(ics, /DTSTART;VALUE=DATE:20270121/);
  assert.doesNotMatch(ics, /Swimming|20270114/);
});
test('challenger answers that are missing count as disputed', async () => {
  const fake = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '[]' }] } }] }) });
  const set = await gemini('k', fake, 0).challenge([{ key: 'a|date' }], []);
  assert.deepEqual([...set], ['a|date']);
});
