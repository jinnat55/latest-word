import { run } from './engine.mjs';
import { gemini } from './gemini.mjs';
let recent = [];
export async function handle(body, key, make = gemini) {
  const list = body?.messages;
  const ok = Array.isArray(list) && list.length >= 2 && list.length <= 12 && list.every((m, i) => m && m.id === i + 1 &&
    typeof m.text === 'string' && m.text.length <= 400 && typeof m.from === 'string' && m.from.length <= 40 && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(m.at));
  if (!ok) return [400, { error: 'send 2 to 12 short messages' }];
  if (!key) return [503, { error: 'live mode is not configured' }];
  recent = recent.filter((t) => Date.now() - t < 60000);
  if (recent.length >= 6) return [429, { error: 'busy, try again in a minute' }];
  recent.push(Date.now());
  try {
    const r = await run(list.map(({ id, at, from, text }) => ({ id, at, from, text })), make(key));
    return [200, r];
  } catch (e) { return [502, { error: e.message }]; }
}
