// Rules of the slide game, kept apart from the page so they can be tested.
// 19 cells in a hexagon. Cell owner: 0 nobody, 1 player, 2 infection.
{
const cells = [];
for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) if (Math.abs(q + r) <= 2) cells.push([q, r]);
const near = cells.map(([q, r]) => cells.flatMap(([a, b], i) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]].some(([x, y]) => a === q + x && b === r + y) ? [i] : []));
const center = 9;
const edge = [0, 1, 2, 6, 11, 15, 18, 17, 16, 12, 7, 3]; // the outer cells, clockwise
// start: infected cells at the beginning. every: it also spreads after this many questions, even without a miss.
const LIMIT = 10; // infected cells that lose the game
const LEVELS = {easy: {name: 'Easy', start: 3, every: 0}, medium: {name: 'Medium', start: 3, every: 4}, hard: {name: 'Hard', start: 4, every: 3}};

// subjects: 18 names, for every cell except the center.
function create(level, subjects, rnd = Math.random) {
  const n = LEVELS[level].start, shift = Math.floor(rnd() * 12), sick = Array.from({length: n}, (_, i) => edge[(shift + i * 12 / n) % 12]), left = [...subjects];
  return {level, cells: cells.map((_, i) => ({s: i === center ? '' : left.shift(), o: i === center ? 1 : sick.includes(i) ? 2 : 0})), turn: 0, streak: 0, doses: 0, log: [], q: null, over: ''};
}
const open = (g, i) => g.cells[i].o !== 1 && near[i].some(n => g.cells[n].o === 1);
const count = (g, o) => g.cells.filter(c => c.o === o).length;

// The infection takes a free cell if it touches one, otherwise one of the player's.
function spread(g, rnd) {
  const reach = cells.map((_, i) => i).filter(i => g.cells[i].o !== 2 && near[i].some(n => g.cells[n].o === 2));
  const pick = [reach.filter(i => !g.cells[i].o), reach].find(l => l.length);
  if (!pick) return -1;
  const i = pick[Math.floor(rnd() * pick.length)];
  g.cells[i].o = 2;
  return i;
}
// Applies an answer about cell i. Returns the cells that the infection took.
function answer(g, i, right, rnd = Math.random) {
  const {every} = LEVELS[g.level], took = [];
  g.turn++;
  if (right) { g.cells[i].o = 1; if (++g.streak % 3 === 0) g.doses++; } else { g.streak = 0; took.push(spread(g, rnd)); }
  if (count(g, 2) && every && g.turn % every === 0) took.push(spread(g, rnd));
  g.over = count(g, 2) >= LIMIT || !count(g, 1) ? 'lost' : count(g, 2) ? '' : 'won';
  return took.filter(n => n >= 0);
}
window.GAME = {cells, near, center, edge, LIMIT, LEVELS, create, open, count, answer};
}
