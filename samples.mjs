// Invented messages. `labels` are written by hand for practice mode: they are not AI output.
const m = (id, at, from, text) => ({ id, at, from, text });
const c = (msg, event, field, value, quote) => ({ msg, event, field, value, quote });
export const samples = [
  { id: 'school', title: 'School week', days: { '14 january': '2027-01-14', '21 january': '2027-01-21', '18 january': '2027-01-18' },
    messages: [
      m(1, '2027-01-04T09:00', 'Class teacher', 'The science fair is on 14 January in the main hall. Please bring a poster.'),
      m(2, '2027-01-05T17:20', 'School office', 'Swimming starts 18 January at 8:00. The fee is $12.'),
      m(3, '2027-01-07T12:05', 'Parent group', 'Heard the science fair might be noisy this year!'),
      m(4, '2027-01-09T08:30', 'School office', 'Science fair moved to 21 January because of exams.'),
      m(5, '2027-01-11T19:00', 'Class teacher', 'For the fair, bring a model instead of a poster. It will be in the library.'),
      m(6, '2027-01-12T07:45', 'School office', 'Swimming on 18 January is cancelled. The pool is closed.') ],
    labels: [
      c(1, 'Science fair', 'date', '14 January', 'science fair is on 14 January'), c(1, 'Science fair', 'place', 'main hall', 'in the main hall'),
      c(1, 'Science fair', 'bring', 'poster', 'Please bring a poster'), c(2, 'Swimming', 'date', '18 January', 'Swimming starts 18 January'),
      c(2, 'Swimming', 'time', '8:00', 'at 8:00'), c(2, 'Swimming', 'fee', '$12', 'The fee is $12'),
      c(4, 'Science fair', 'date', '21 January', 'moved to 21 January'), c(5, 'Science fair', 'bring', 'model', 'bring a model instead of a poster'),
      c(5, 'Science fair', 'place', 'library', 'in the library'), c(6, 'Swimming', 'status', 'cancelled', 'is cancelled') ] },
];
