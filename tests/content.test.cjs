// Run with: node --test
const test = require('node:test'), assert = require('node:assert');
global.window = {};
require('../lectures.js'); require('../questions.js'); require('../cohort.js'); require('../oet.js'); require('../game.js');
const {COURSES, QUESTIONS, COHORT, OET, GAME} = window, ids = COURSES.flatMap(c => c.lectures.map(l => l.id));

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
test('every Cohort question is well formed, credited and has its image', () => {
  const fs = require('node:fs'), path = require('node:path'), sw = fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8');
  assert.equal(new Set(COHORT.questions.map(q => q.id)).size, COHORT.questions.length);
  for (const q of COHORT.questions) {
    assert.ok(q.stem && q.subject, q.id);
    assert.equal(q.options.length, 5, q.id);
    assert.equal(new Set(q.options.map(o => o[0])).size, 5, q.id);
    assert.ok(q.options.every(o => o[0] && o[1]), q.id);
    assert.ok(q.options[q.right], q.id);
    assert.ok(q.source[0] && q.source[1].startsWith('https://'), q.id);
    if (q.image) { assert.ok(fs.existsSync(path.join(__dirname, '..', q.image.src)), q.id); assert.ok(q.image.credit && sw.includes(q.image.src), q.id); }
  }
});
test('every OET project question is well formed and explained', () => {
  assert.equal(OET.length, 45);
  assert.equal(new Set(OET.map(q => q.id)).size, 45);
  for (const q of OET) {
    assert.ok(q.stem && q.why && ['Step 1', 'Step 2 CK', 'Step 3'].includes(q.subject), q.id);
    assert.equal(new Set(q.options.map(o => o[0])).size, 5, q.id);
    assert.ok(q.options.every(o => o[0] && o[1]) && q.options[q.right], q.id);
    assert.doesNotMatch(JSON.stringify(q), /Wait\b|let me|\b(option|choice|answer) [A-F]\b/, q.id);
  }
});
test('the game can always be finished and never gets stuck', () => {
  const fill = Array(18).fill('x');
  for (const level of Object.keys(GAME.LEVELS)) {
    let g = GAME.create(level, fill), won = 0;
    assert.equal(g.cells.length, 19); assert.equal(GAME.count(g, 1), 1); assert.equal(GAME.count(g, 2), GAME.LEVELS[level].start);
    for (let n = 0; n < 500; n++) {
      g = GAME.create(level, fill);
      while (!g.over) {
        const cells = g.cells.map((_, i) => i).filter(i => GAME.open(g, i));
        assert.ok(cells.length, 'a move is always possible');
        GAME.answer(g, cells.find(i => g.cells[i].o === 2) ?? cells[Math.floor(Math.random() * cells.length)], Math.random() < .8);
        assert.ok(g.turn < 2000);
      }
      won += g.over === 'won';
    }
    assert.ok(won > 250, `${level}: ${won} of 500 won`);
    g = GAME.create(level, fill);
    while (!g.over) GAME.answer(g, g.cells.findIndex((_, i) => GAME.open(g, i)), false);
    assert.equal(g.over, 'lost');
  }
});
