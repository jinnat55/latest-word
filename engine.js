// Latest Word: Reader -> Extractor -> Resolver -> Guard. No dependencies, runs in the browser and in Node.
(function (root) {
const TRAIN = {
 set: `quiz on monday at 10am room 204|assignment is due sunday|the midterm will be held on 12 jan|lab class at 2pm in room 5|presentation on wednesday|we have a class test tuesday 9am|submit the report by thursday|final exam is on 20 jan in hall b|there will be a viva on friday|our physics quiz is monday|project demo scheduled for saturday|extra class on sunday 11am`,
 change: `quiz moved to wednesday|the class is shifted to room 301|deadline extended to friday|new time is 3pm|exam postponed to 25 jan|we will meet in room 7 instead|it is now on thursday not monday|rescheduled to sunday 4pm|room changed to 110|submission date changed to tuesday|the lab is preponed to 9am|correction the test is on wednesday`,
 cancel: `class is cancelled today|no quiz this week|the extra class is called off|tomorrow's lab is cancelled|presentation has been dropped|there is no test on monday|assignment is withdrawn|viva is suspended|we will not have class on sunday|exam has been cancelled`,
 unsure: `i heard the quiz might be moved|is the deadline friday?|maybe class is cancelled|someone said the exam is postponed|does anyone know the room?|i think it is on tuesday|probably no class tomorrow|rumor is that the test is next week|can sir extend the deadline?|not sure but room may change|when is the viva?|apparently it got shifted`,
 chatter: `thanks everyone|good morning|who has the notes?|i am so tired|happy birthday|ok got it|see you there|please share the slides|lol that was hard|can someone lend me a calculator|nice work team|noted sir`
};
const tok = s => (s.toLowerCase().match(/[a-z']+|\?/g) || []);
function train(data) {
  const m = { labels: Object.keys(data), count: {}, total: {}, vocab: new Set() };
  for (const l of m.labels) {
    m.count[l] = {}; m.total[l] = 0;
    for (const w of data[l].split('|').flatMap(tok)) { m.count[l][w] = (m.count[l][w] || 0) + 1; m.total[l]++; m.vocab.add(w); }
  }
  return m;
}
const MODEL = train(TRAIN);
function classify(text) {
  const words = tok(text).filter(w => MODEL.vocab.has(w));
  const scores = MODEL.labels.map(l => [l, words.reduce((a, w) => a + Math.log(((MODEL.count[l][w] || 0) + 0.3) / (MODEL.total[l] + 0.3 * MODEL.vocab.size)), 0)]);
  scores.sort((a, b) => b[1] - a[1]);
  return words.length ? scores[0][0] : 'chatter';
}
// Plain rules override the model where a wrong guess would be costly.
function intent(text) {
  const t = text.toLowerCase();
  if (/\?|\b(i heard|i think|maybe|might|may be|probably|apparently|rumou?r|not sure|someone said)\b/.test(t)) return 'unsure';
  if (/\b(cancell?ed|called off|no (class|quiz|test|exam|lab))\b/.test(t)) return 'cancel';
  if (/\b(moved|shifted|postponed|preponed|rescheduled|extended|changed|instead|correction)\b/.test(t)) return 'change';
  const guess = classify(text);
  // A cancellation needs a cancelling word; the model alone may not cancel anything.
  return guess === 'cancel' && !/\b(no|not|drop\w*|withdrawn|suspended|off)\b/.test(t) ? 'chatter' : guess;
}
const KINDS = ['quiz', 'test', 'midterm', 'final', 'exam', 'assignment', 'report', 'lab', 'presentation', 'viva', 'project', 'class'];
const SUBJECTS = ['physics', 'chemistry', 'math', 'biology', 'english', 'statistics', 'programming', 'economics', 'pharmacology', 'accounting'];
const DAY = 'monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow';
const MON = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
function extract(text) {
  const t = text.toLowerCase();
  const clean = t.replace(new RegExp(`\\b(not|from|instead of)\\s+(on\\s+)?(${DAY}|\\d{1,2}\\s*(${MON})|\\d{1,2}(:\\d\\d)?\\s*[ap]m|room\\s*\\w+)`, 'g'), ' ');
  const last = re => { const all = clean.match(re); return all ? all[all.length - 1].trim() : null; };
  const out = {};
  const day = last(new RegExp(`\\b(${DAY}|\\d{1,2}\\s*(${MON})[a-z]*)\\b`, 'g'));
  const time = last(/\b\d{1,2}(:\d\d)?\s*[ap]m\b/g);
  const room = last(/\b(room|hall)\s+[a-z]?\d*[a-z]?\b/g);
  if (day) out.day = day; if (time) out.time = time.replace(/\s/g, ''); if (room) out.room = room;
  const kind = KINDS.find(k => new RegExp(`\\b${k}\\b`).test(t));
  const subject = SUBJECTS.find(s => new RegExp(`\\b${s}\\b`).test(t));
  return { fields: out, kind, subject };
}
const TRUSTED = /\b(sir|ma'?am|madam|teacher|prof|dr|cr|lecturer)\b/i;
function parse(chat) {
  return chat.split('\n').map(l => l.trim()).filter(Boolean).map((line, i) => {
    const m = line.match(/^(?:\[[^\]]*\]\s*)?([^:]{1,40}):\s+(.*)$/);
    return { n: i + 1, who: m ? m[1].trim() : 'Unknown', text: m ? m[2] : line };
  });
}
function resolve(chat) {
  const topics = [], log = []; let lastTopic = null;
  for (const msg of parse(chat)) {
    const kind = intent(msg.text), x = extract(msg.text), trusted = TRUSTED.test(msg.who);
    const entry = { ...msg, intent: kind, trusted, fields: x.fields, action: 'ignored' };
    log.push(entry);
    if (kind === 'chatter') continue;
    // A question about something else ("who has the notes?") must not attach to the last item.
    if (kind === 'unsure' && !x.kind && !x.subject && !Object.keys(x.fields).length && !/\b(mov|shift|cancel|postpon|deadline|room|time)/i.test(msg.text)) continue;
    let topic = null, matches = [];
    if (x.kind || x.subject) matches = topics.filter(t => (!x.kind || t.kind === x.kind) && (!x.subject || !t.subject || t.subject === x.subject));
    if (matches.length > 1) { entry.action = 'ambiguous: which one?'; continue; }
    topic = matches[0] || null;
    if (!topic && !x.kind && !x.subject) topic = lastTopic;
    if (!topic) {
      if (!x.kind || kind === 'unsure' || (!Object.keys(x.fields).length && kind !== 'cancel')) continue;
      topic = { kind: x.kind, subject: x.subject || null, fields: {}, history: [], pending: [], cancelled: false };
      topics.push(topic);
    }
    lastTopic = topic;
    entry.topic = name(topic);
    const official = topic.history.some(h => h.trusted);
    if (kind === 'unsure' || (official && !trusted)) { topic.pending.push(entry); entry.action = 'held: needs confirmation'; continue; }
    if (kind === 'cancel') { topic.cancelled = true; entry.action = 'cancelled'; }
    else if (Object.keys(x.fields).length) {
      entry.replaced = Object.keys(x.fields).filter(k => topic.fields[k] && topic.fields[k] !== x.fields[k]).map(k => topic.fields[k]);
      Object.assign(topic.fields, x.fields); topic.cancelled = false; entry.action = entry.replaced.length ? 'replaced' : 'set';
    } else continue;
    topic.history.push(entry); topic.pending = [];
  }
  return { topics, log };
}
function name(t) { return (t.subject ? t.subject + ' ' : '') + t.kind; }
function question(t) {
  const p = t.pending[t.pending.length - 1];
  return p ? `Could you please confirm the ${name(t)}? ${p.who} wrote: "${p.text}". As I understand it, it is ${t.cancelled ? 'cancelled' : Object.values(t.fields).join(', ') || 'not fixed yet'}.` : null;
}
const api = { resolve, intent, classify, extract, name, question };
if (typeof module !== 'undefined') module.exports = api; else root.LatestWord = api;
})(this);
