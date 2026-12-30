// Run with: node --test
const test = require('node:test'), assert = require('node:assert');
global.window = {};
require('../lectures.js'); require('../questions.js');
const {COURSES, QUESTIONS} = window, ids = COURSES.flatMap(c => c.lectures.map(l => l.id));

test('every lecture is unique and has a title and length', () => {
  assert.equal(new Set(ids).size, ids.length);
  for (const l of COURSES.flatMap(c => c.lectures)) { assert.match(l.id, /^[\w-]{11}$/); assert.ok(l.title); assert.match(l.len, /^(\d+:)?\d+:\d\d$/); }
});
test('every question belongs to a lecture and is well formed', () => {
  for (const [id, qs] of Object.entries(QUESTIONS)) {
    assert.ok(ids.includes(id), id);
    for (const [stem, right, wrong, why] of qs) {
      assert.ok(stem && right && why, stem);
      assert.ok(wrong.length >= 3 && wrong.length <= 5, stem);
      assert.equal(new Set([right, ...wrong]).size, wrong.length + 1, stem);
      assert.doesNotMatch(why, /\b(option|choice|answer) [A-F]\b/i);
    }
  }
});
