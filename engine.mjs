// Latest Word core: plain code decides what is current. Models only read and compare.
export const FIELDS = ['date', 'time', 'place', 'bring', 'fee', 'status'];
const flat = (s) => String(s).toLowerCase().replace(/\s+/g, ' ').trim();

// Auditor: a claim survives only if its quote is really in the message and contains its value.
export function audit(claims, messages) {
  const byId = new Map(messages.map((m) => [m.id, m]));
  const kept = [], rejected = [];
  for (const c of claims) {
    const m = byId.get(c.msg);
    const why = !m ? 'no such message' : !FIELDS.includes(c.field) ? 'unknown field'
      : !c.quote || !flat(m.text).includes(flat(c.quote)) ? 'quote is not in the message'
      : c.field !== 'status' && !flat(c.quote).includes(flat(c.value)) ? 'value is not in the quote' : null;
    why ? rejected.push({ ...c, why }) : kept.push({ ...c, at: m.at, from: m.from });
  }
  return { kept, rejected };
}

// Resolver: newest message wins per event and field. Ties or unsure merges are shown, not hidden.
export function resolve(claims, separate = new Set()) {
  const events = new Map();
  for (const c of claims) {
    if (!events.has(c.event)) events.set(c.event, new Map());
    const fields = events.get(c.event);
    if (!fields.has(c.field)) fields.set(c.field, []);
    fields.get(c.field).push(c);
  }
  return [...events].map(([event, fields]) => {
    const rows = [...fields].map(([field, list]) => {
      const sorted = [...list].sort((a, b) => a.at.localeCompare(b.at));
      const current = sorted.at(-1);
      const older = sorted.slice(0, -1).filter((c) => flat(c.value) !== flat(current.value));
      const unsure = older.length > 0 && separate.has(`${event}|${field}`);
      const tie = older.some((c) => c.at === current.at);
      return { field, current, older, check: unsure || tie };
    });
    const status = rows.find((r) => r.field === 'status');
    return { event, rows, cancelled: flat(status?.current.value ?? '') === 'cancelled' };
  });
}

export async function run(messages, model) {
  const trace = [];
  const claims = await model.read(messages);
  trace.push(`reader: ${claims.length} claims from ${messages.length} messages`);
  const { kept, rejected } = audit(claims, messages);
  trace.push(`auditor: ${rejected.length} claim(s) rejected for lack of proof`);
  const conflicts = resolve(kept).flatMap((e) => e.rows.filter((r) => r.older.length).map((r) => (
    { key: `${e.event}|${r.field}`, event: e.event, field: r.field, newer: r.current.quote, older: r.older.map((c) => c.quote) })));
  let separate = new Set(), degraded = false;
  if (conflicts.length) {
    try {
      separate = await model.challenge(conflicts, messages); // keys the challenger does not accept as a real update
      trace.push(`challenger: ${conflicts.length} replacement(s) checked, ${separate.size} disputed`);
    } catch (e) {
      degraded = true; separate = new Set(conflicts.map((c) => c.key));
      trace.push(`challenger: unavailable (${e.message}); every replacement needs your eye`);
    }
  }
  return { events: resolve(kept, separate), rejected, degraded, trace };
}

// Calendar export: only events with an ISO date that are not cancelled and need no checking.
export function toICS(events, days) {
  const esc = (s) => String(s).replace(/[\\;,]/g, '\\$&').replace(/\n/g, ' ');
  const items = events.filter((e) => !e.cancelled).flatMap((e) => {
    const row = e.rows.find((r) => r.field === 'date');
    const day = row && !row.check && days[flat(row.current.value)];
    if (!day) return [];
    const detail = e.rows.filter((r) => r.field !== 'date').map((r) => `${r.field}: ${r.current.value}`).join('. ');
    const next = new Date(Date.parse(day) + 864e5).toISOString().slice(0, 10);
    return ['BEGIN:VEVENT', `UID:${day}-${encodeURIComponent(e.event)}@latestword`, `DTSTAMP:${day.replaceAll('-', '')}T000000Z`,
      `DTSTART;VALUE=DATE:${day.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${next.replaceAll('-', '')}`,
      `SUMMARY:${esc(e.event)}`, `DESCRIPTION:${esc(detail)}`, 'END:VEVENT'];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//latestword//EN', ...items, 'END:VCALENDAR'].join('\r\n');
}
