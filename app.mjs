import { run, toICS } from './engine.mjs';
import { samples } from './samples.mjs';
import { practice } from './practice.mjs';
const $ = (id) => document.getElementById(id);
const el = (tag, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
const sample = samples[0];
let result, shown = sample.messages;

function inbox(list) {
  $('inbox').replaceChildren(...list.map((m, i) => {
    const li = el('li'); li.id = `m${m.id}`; li.style.setProperty('--i', i);
    li.append(el('b', `${m.from} · ${m.at.slice(5, 10)}`), el('span', m.text)); return li;
  }));
}
const point = (id) => { const n = $(`m${id}`); if (!n) return; n.classList.add('lit'); n.scrollIntoView({ block: 'nearest' }); setTimeout(() => n.classList.remove('lit'), 1600); };
const source = (c) => { const b = el('button', `from ${c.from}`, 'src'); b.onclick = () => point(c.msg); return b; };

function render(r) {
  $('board').replaceChildren(...r.events.map((e, i) => {
    const card = el('article', '', e.cancelled ? 'cancelled' : ''); card.style.setProperty('--i', i);
    card.append(el('h3', e.cancelled ? `${e.event} — cancelled` : e.event));
    for (const row of e.rows) {
      const line = el('div', '', row.check ? 'row check' : 'row');
      line.append(el('span', row.field, 'key'), ...row.older.map((o) => el('s', o.value, 'old')), el('strong', row.current.value), source(row.current));
      if (row.check) line.append(el('em', 'Please check: these may both hold.'));
      card.append(line);
    }
    return card;
  }));
  if (r.rejected.length) $('board').append(el('p', `${r.rejected.length} unproven claim(s) were thrown out.`, 'warn'));
  $('trace').replaceChildren(...r.trace.map((t) => el('li', t)));
  $('ics').hidden = !toICS(r.events, sample.days).includes('VEVENT') || shown !== sample.messages;
}

function ownMessages() {
  const today = new Date().toISOString().slice(0, 10);
  return $('own').value.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 12)
    .map((text, i) => ({ id: i + 1, at: `${today}T00:${String(i).padStart(2, '0')}`, from: `Line ${i + 1}`, text: text.slice(0, 400) }));
}

$('go').onclick = async () => {
  const own = ownMessages(), messages = own.length >= 2 ? own : sample.messages;
  shown = messages; inbox(messages); $('go').disabled = true; $('mode').textContent = 'Reading…';
  try {
    const res = await fetch('api/agent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages }), signal: AbortSignal.timeout(60000) });
    if (!res.ok) throw new Error();
    result = await res.json(); $('mode').textContent = 'Live Gemini agents'; render(result);
  } catch {
    if (messages !== sample.messages) { $('mode').textContent = 'Your own messages need live mode, which is not available now.'; $('board').replaceChildren(); $('ics').hidden = true; }
    else { result = await run(messages, practice(sample.id)); $('mode').textContent = 'Practice mode: hand-written labels, not AI'; render(result); }
  }
  $('go').disabled = false;
};
$('ics').onclick = () => {
  const url = URL.createObjectURL(new Blob([toICS(result.events, sample.days)], { type: 'text/calendar' }));
  Object.assign(document.createElement('a'), { href: url, download: 'latest-word.ics' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
inbox(sample.messages);
