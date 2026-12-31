import { writeFileSync } from 'node:fs';
import { run } from './engine.mjs';
import { gemini } from './gemini.mjs';
import { samples } from './samples.mjs';
const s = samples[0], used = [];
const spy = async (url, o) => { const r = await fetch(url, o); used.push(`${url.match(/models\/([^:]+)/)[1]} HTTP ${r.status}`); return r; };
const r = await run(s.messages, gemini(process.env.GEMINI_API_KEY, spy, 800, 120000));
const out = [...r.trace, ...r.events.flatMap((e) => e.rows.map((x) => `${e.event} | ${x.field} | ${x.current.value}${x.check ? ' (check)' : ''}`)), ...used].join('\n');
console.log(out); writeFileSync('live.txt', out);
