{
const COURSES = window.COURSES, QUESTIONS = window.QUESTIONS;
const app = document.getElementById('app');
const KEY = 'usmle-companion-v1';
// claude.ai artifacts block embedded sites and stored PDFs; everything else works the same there.
const inArtifact = !!window.claude || /claudeusercontent\.com$/.test(location.hostname);
const embeds = !inArtifact && location.protocol.startsWith('http');

// ---------- Data ----------
const lectures = COURSES.flatMap(c => c.lectures.map((l, i) => ({...l, course: c, n: i + 1, slug: `${c.id}-${i + 1}`})));
const bySlug = Object.fromEntries(lectures.map(l => [l.slug, l]));
const questions = {};
for (const l of lectures) (QUESTIONS[l.id] || []).forEach(([stem, right, wrong, why], i) => {
  const id = `${l.id}#${i}`;
  questions[id] = {id, set: 'lectures', subject: l.course.name, stem, right, why, lecture: l, options: shuffle([right, ...wrong], id)};
});
// The other sets are large, so they load the first time practice needs them.
const SETS = {lectures: 'MedicoBoy lectures', cohort: 'Cohort Step 1', oet: 'OET project'};
const add = (set, q) => {
  const id = `${set}:${q.id}`;
  questions[id] = {...q, id, set, right: q.options[q.right][0], reasons: Object.fromEntries(q.options), options: shuffle(q.options.map(o => o[0]), id)};
};
const loads = {};
const load = (file, then) => loads[file] ||= new Promise((ok, no) => {
  const tag = document.createElement('script');
  tag.src = file; tag.onload = ok; tag.onerror = () => { delete loads[file]; tag.remove(); no(); };
  document.body.append(tag);
}).then(then);
const loadSets = async () => {
  const done = await Promise.allSettled([load('cohort.js', () => window.COHORT.questions.forEach(q => add('cohort', q))), load('oet.js', () => window.OET.forEach(q => add('oet', q)))]);
  if (done.some(d => d.status === 'rejected')) throw 0;
};
const qids = l => Object.keys(questions).filter(id => questions[id].lecture === l);

// ---------- Saved state ----------
const blank = () => ({watched: {}, notes: {}, answers: {}, session: null});
let state = blank();
try { state = {...state, ...JSON.parse(localStorage.getItem(KEY) || '{}')}; } catch {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } }

// ---------- Helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
// With a seed the order is always the same, so a question looks the same each time it is drawn.
function shuffle(list, seed) {
  let h = 2166136261;
  if (seed) for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = seed ? () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 1 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; } : Math.random;
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const missed = () => Object.keys(questions).filter(id => state.answers[id] === false);
const unseen = () => Object.keys(questions).filter(id => !(id in state.answers));
const nextLecture = () => {
  const last = lectures.findLastIndex(l => state.watched[l.id]);
  return lectures.slice(last + 1).find(l => !state.watched[l.id]) || lectures.find(l => !state.watched[l.id]);
};
const scoreOf = l => {
  const ids = qids(l), seen = ids.filter(id => id in state.answers);
  return seen.length ? `${ids.filter(id => state.answers[id]).length}/${ids.length} correct` : '';
};

// ---------- Lectures ----------
function home() {
  const next = nextLecture(), done = lectures.filter(l => state.watched[l.id]).length;
  app.innerHTML = `
  <section class="hero wrap"><div class="in">
    <div>
      <h1>${next ? esc(next.title) : 'You have watched every lecture'}</h1>
      <p class="lead">${next
        ? `${done ? 'Your next lecture' : 'Start here'}: ${esc(next.course.name)}, lecture ${next.n} of ${next.course.lectures.length}. ${esc(next.len)} in Arabic.`
        : 'Keep the material fresh with practice questions.'}</p>
      <div class="row">${next ? `<a class="btn main" href="#${next.slug}">${done ? 'Continue' : 'Start watching'}</a>` : ''}
        <a class="btn${next ? '' : ' main'}" href="#practice">Practice questions</a></div>
      <p style="margin-top:18px">${done} of ${lectures.length} lectures watched</p>
    </div>
    <svg class="path" id="path" role="group" aria-label="All lectures in order"></svg>
  </div></section>
  <div class="wrap">
    <label for="find" class="soft">Find a lecture</label>
    <input id="find" type="search" placeholder="Glycogen, Gaucher, vitamin K…" autocomplete="off" style="margin:6px 0 28px">
    <div id="list"></div>
  </div>`;
  drawPath();
  const find = document.getElementById('find');
  find.oninput = () => list(find.value);
  list('');
}

function list(term) {
  const t = term.trim().toLowerCase();
  // Search the questions too, so "Gaucher" finds the lysosomal storage lecture.
  const hit = l => !t || (l.title + ' ' + l.course.name + ' ' + qids(l).map(id => questions[id].stem + questions[id].right + questions[id].why).join(' ')).toLowerCase().includes(t);
  const html = COURSES.map(c => {
    const ls = lectures.filter(l => l.course === c && hit(l));
    if (!ls.length) return '';
    const done = lectures.filter(l => l.course === c && state.watched[l.id]).length;
    return `<section class="course"><div class="top"><h2>${esc(c.name)}</h2><span class="soft">${done} of ${c.lectures.length} watched</span></div>
    <ol>${ls.map(l => `<li><a href="#${l.slug}"><span class="num${state.watched[l.id] ? ' done' : ''}">${l.n}</span>
      <span class="t">${esc(l.title)}${state.watched[l.id] ? '<span class="soft"> (watched)</span>' : ''}</span>
      <span class="meta">${esc(l.len)}${scoreOf(l) ? `<br>${scoreOf(l)}` : ''}</span></a></li>`).join('')}</ol></section>`;
  }).join('');
  document.getElementById('list').innerHTML = html || '<p>No lecture matches that. Try a disease, enzyme or drug name.</p>';
}

// One winding track per course, like a metabolic pathway: left to right, then back.
function drawPath() {
  const svg = document.getElementById('path');
  if (!svg) return;
  const w = svg.clientWidth, step = 54, r = 20, cols = Math.max(4, Math.floor((w - 2 * r - 4) / step) + 1), gap = (w - 2 * r - 6) / (cols - 1);
  const next = nextLecture();
  let y = 0, out = '';
  for (const c of COURSES) {
    y += 16; out += `<text class="label" x="0" y="${y}">${esc(c.name)}</text>`; y += 34;
    const ls = lectures.filter(l => l.course === c);
    const at = i => { const row = Math.floor(i / cols), k = i % cols; return [r + 3 + gap * (row % 2 ? cols - 1 - k : k), y + row * step]; };
    out += `<polyline class="track" points="${ls.map((_, i) => at(i).join()).join(' ')}"/>`;
    ls.forEach((l, i) => { if (i && state.watched[l.id] && state.watched[ls[i - 1].id]) out += `<polyline class="done-track" points="${at(i - 1).join()} ${at(i).join()}"/>`; });
    ls.forEach((l, i) => {
      const [x, cy] = at(i), cls = l === next ? 'next' : state.watched[l.id] ? 'done' : '';
      out += `<a href="#${l.slug}" class="${cls}" aria-label="${esc(`${c.name} ${l.n}: ${l.title}${cls === 'done' ? ', watched' : cls ? ', next' : ''}`)}"><title>${esc(l.title)}</title><circle cx="${x}" cy="${cy}" r="${r}"/><text x="${x}" y="${cy + 5}">${l.n}</text></a>`;
    });
    y += Math.floor((ls.length - 1) / cols) * step + 40;
  }
  svg.setAttribute('height', y); svg.innerHTML = out;
}

function lecture(l) {
  const i = lectures.indexOf(l), prev = lectures[i - 1], next = lectures[i + 1], ids = qids(l), url = `https://www.youtube.com/watch?v=${l.id}`;
  app.innerHTML = `<div class="wrap stack">
  <div><p class="soft">${esc(l.course.name)}, lecture ${l.n} of ${l.course.lectures.length}</p><h1 style="font-size:clamp(26px,4.5vw,38px)">${esc(l.title)}</h1></div>
  <div class="lecture"><div class="stack">
    ${embeds
      ? `<iframe class="video" src="https://www.youtube-nocookie.com/embed/${l.id}?rel=0&playsinline=1" title="${esc(l.title)}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
      : `<a class="video" href="${url}" target="_blank" rel="noopener"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="36" fill="#ffd02e"/><path d="M29 22v28l22-14z" fill="#2c1852"/></svg><span>Watch on YouTube (${esc(l.len)})</span></a>${inArtifact ? '<p class="soft">This preview cannot play YouTube videos in the page. They do play here once the app has its own web address.</p>' : ''}`}
    <div class="row"><button id="watched" class="${state.watched[l.id] ? '' : 'main'}">${state.watched[l.id] ? 'Mark as not watched' : 'Mark as watched'}</button>
      ${embeds ? `<a class="btn" href="${url}" target="_blank" rel="noopener">Open in YouTube</a>` : ''}
      ${l.course.pdf ? `<a class="btn" href="#files">Course PDF</a>` : ''}</div>
  </div>
  <div class="stack">
    ${ids.length ? `<div class="panel"><h2>Check yourself</h2><p style="margin:8px 0 16px">${plural(ids.length, 'question')} on this lecture. ${scoreOf(l) ? `Last time: ${scoreOf(l)}.` : ''}</p><button id="quiz" class="main">${scoreOf(l) ? 'Try again' : 'Start questions'}</button></div>` : ''}
    <div><label for="notes"><h3>Your notes</h3></label><textarea id="notes" dir="auto" placeholder="Mnemonics, facts to review…">${esc(state.notes[l.id] || '')}</textarea><p class="soft" id="saved" role="status">Notes save on this device as you type.</p></div>
  </div></div>
  <div class="split">${prev ? `<a class="btn" href="#${prev.slug}">Previous lecture</a>` : '<span></span>'}${next ? `<a class="btn" href="#${next.slug}">Next lecture</a>` : ''}</div></div>`;
  const b = document.getElementById('watched');
  // Change only the button: redrawing the page would restart the video.
  b.onclick = () => {
    if (state.watched[l.id]) delete state.watched[l.id]; else state.watched[l.id] = 1;
    save(); b.className = state.watched[l.id] ? '' : 'main'; b.textContent = state.watched[l.id] ? 'Mark as not watched' : 'Mark as watched';
  };
  if (ids.length) document.getElementById('quiz').onclick = () => start(shuffle(ids), false, l.slug);
  document.getElementById('notes').oninput = e => {
    if (e.target.value) state.notes[l.id] = e.target.value; else delete state.notes[l.id];
    document.getElementById('saved').textContent = save() ? 'Saved on this device.' : 'This browser is blocking storage, so notes will be lost when you close the page.';
  };
}

// ---------- Practice ----------
function start(ids, exam, back) {
  state.session = {ids, exam, back: back || 'practice', i: 0, picks: {}, end: exam ? Date.now() + ids.length * 90000 : 0, done: false};
  save(); go('practice');
}

async function practice() {
  const known = () => state.session?.ids.every(id => questions[id]);
  let failed = false;
  if (!(window.COHORT && window.OET) && !known()) {
    app.innerHTML = '<div class="wrap"><p role="status">Loading questions…</p></div>';
    try { await loadSets(); } catch { failed = true; }
    if (location.hash !== '#practice') return;
  }
  if (state.session && !known()) {
    if (!failed) state.session = null; // a later version dropped one of its questions
    else {
      app.innerHTML = '<div class="wrap quiz stack"><h1>Your set could not load</h1><p>Connect to the internet, then try again. Your answers so far are saved.</p><button id="reload" class="main">Try again</button></div>';
      document.getElementById('reload').onclick = practice; return;
    }
  }
  if (state.session) return state.session.done ? results() : question();
  const m = missed().length, u = unseen().length, all = Object.keys(questions).length, count = set => Object.values(questions).filter(q => q.set === set).length;
  app.innerHTML = `<div class="wrap quiz stack"><h1>Practice questions</h1>
  <p>${all - u} of ${all} questions tried${all - u ? `, ${all - u - m} correct at the last attempt` : ''}.</p>
  ${m ? `<div class="panel split" style="align-items:center"><div><h2>${plural(m, 'question')} to review</h2><p>You got ${m === 1 ? 'this one' : 'these'} wrong last time.</p></div><button id="review" class="main">Review missed</button></div>` : ''}
  <form id="set" class="stack">
    <h2>New set</h2>
    <div><label for="bank">Questions from</label><select id="bank">${Object.entries(SETS).filter(([k]) => count(k)).map(([k, name]) => `<option value="${k}">${name} (${count(k)})</option>`).join('')}</select>
      <p class="soft" id="about"></p></div>
    <div><label for="course">Subject</label><select id="course"></select></div>
    <div><label for="count">Number of questions</label><select id="count"><option>10</option><option>20</option><option>40</option></select></div>
    <label class="check" for="fresh"><input type="checkbox" id="fresh" checked>Put questions I have not tried first</label>
    <label class="check" for="exam"><input type="checkbox" id="exam">Exam mode: 90 seconds per question, answers at the end</label>
    <button class="main">Start set</button>
  </form>
  <div><h2>Official samples</h2><p style="margin:8px 0 14px">The exam's own makers offer more than 100 free questions each for Step 1 and Step 2 CK, as a PDF and in the test software. They open on usmle.org.</p>
    <div class="row"><a class="btn" href="https://www.usmle.org/exam-resources/step-1-materials/step-1-sample-test-questions" target="_blank" rel="noopener">Step 1 samples</a><a class="btn" href="https://www.usmle.org/exam-resources/step-2-ck-materials/step-2-ck-sample-test-questions" target="_blank" rel="noopener">Step 2 CK samples</a></div></div></div>`;
  if (m) document.getElementById('review').onclick = () => start(shuffle(missed()), false);
  const v = id => document.getElementById(id);
  const inBank = () => Object.values(questions).filter(q => q.set === v('bank').value);
  (v('bank').onchange = () => {
    const n = {}; inBank().forEach(q => n[q.subject] = (n[q.subject] || 0) + 1);
    const names = Object.keys(n); if (v('bank').value === 'cohort') names.sort();
    v('course').innerHTML = `<option value="">All subjects</option>${names.map(s => `<option value="${esc(s)}">${esc(s)} (${n[s]})</option>`).join('')}`;
    v('about').innerHTML = v('bank').value === 'oet' ? 'Clinical cases for Step 1, Step 2 CK and Step 3 from the OET project, corrected for this app.'
      : v('bank').value === 'cohort' ? `Open Step 1 practice across all systems. Questions by <a href="${window.COHORT.url}">MD3 contributors</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.`
      : `Three questions on each lecture, written by AI for this app.${window.COHORT && window.OET ? '' : ' The other sets need a connection the first time.'}`;
  })();
  document.getElementById('set').onsubmit = e => {
    e.preventDefault();
    let pool = shuffle(inBank().filter(q => !v('course').value || q.subject === v('course').value).map(q => q.id));
    if (v('fresh').checked) pool = [...pool.filter(id => !(id in state.answers)), ...pool.filter(id => id in state.answers)];
    start(shuffle(pool.slice(0, +v('count').value)), v('exam').checked);
  };
}

function options(q, pick, reveal, cut = []) {
  return `<div class="opts" role="group" aria-label="Answers">${q.options.map((o, i) => {
    const right = reveal && o === q.right, wrong = reveal && o === pick && !right;
    return `<button data-i="${i}" ${reveal || cut.includes(o) ? 'disabled' : `aria-pressed="${o === pick}"`} class="${right ? 'right' : wrong ? 'wrong' : cut.includes(o) ? 'out' : o === pick ? 'sel' : ''}"><b>${'ABCDEF'[i]}</b><span>${esc(o)}</span>${right ? '<span class="state">Correct</span>' : wrong ? '<span class="state">Your answer</span>' : ''}</button>`;
  }).join('')}</div>`;
}
const why = q => q.reasons
  ? `<div class="panel stack"><p>${esc(q.reasons[q.right])}</p>${q.why ? `<p>${esc(q.why)}</p>` : ''}${q.note ? `<p><b>Note from this app:</b> ${esc(q.note)}</p>` : ''}
    <div><h3>Why not the others</h3><dl>${q.options.filter(o => o !== q.right).map(o => `<dt>${esc(o)}</dt><dd>${esc(q.reasons[o])}</dd>`).join('')}</dl></div>
    ${q.set === 'cohort' ? `<p class="soft">Reference: <a href="${esc(q.source[1])}">${esc(q.source[0])}</a><br>Question: <a href="${window.COHORT.url}">MD3 contributors</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>` : '<p class="soft">Question: OET project, corrected for this app.</p>'}</div>`
  : `<div class="panel"><p>${esc(q.why)}</p><p style="margin-top:12px"><a href="#${q.lecture.slug}">Lecture: ${esc(q.lecture.title)}</a></p></div>`;
// A stem is paragraphs, and now and then a table of results written with | between cells.
const stemHTML = q => q.stem.split(/\n{2,}/).map(part => {
  if (!part.startsWith('|')) return `<p>${esc(part)}</p>`;
  const [head, , ...rows] = part.split('\n').map(line => line.replace(/^\||\|$/g, '').split('|').map(c => esc(c.trim())));
  return `<table><thead><tr>${head.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}).join('') + (q.image ? `<figure><img src="${esc(q.image.src)}" alt="${esc(q.image.alt)}" width="960" height="360"><figcaption class="soft"><a href="${esc(q.image.url)}">${esc(q.image.credit)}</a>. <a href="${esc(q.image.licence)}">Image license</a></figcaption></figure>` : '');

function question() {
  const s = state.session, q = questions[s.ids[s.i]], pick = s.picks[q.id], reveal = !s.exam && pick !== undefined, last = s.i === s.ids.length - 1;
  app.innerHTML = `<div class="wrap quiz stack">
  <div class="split"><h1 class="count" id="stem" tabindex="-1">Question ${s.i + 1} of ${s.ids.length}</h1>${s.exam ? '<span class="clock" id="clock" role="timer"></span>' : ''}</div>
  <div class="bar"><i style="width:${(s.i + (pick !== undefined)) / s.ids.length * 100}%"></i></div>
  <div class="stem">${stemHTML(q)}</div>
  ${options(q, pick, reveal)}
  <div role="status">${reveal ? `<h2 style="margin-bottom:12px">${pick === q.right ? 'Correct' : 'Not quite'}</h2>${why(q)}` : ''}</div>
  <div class="split"><div class="row">${s.i ? '<button id="back">Back</button>' : ''}<button id="next" class="main" ${!s.exam && !reveal ? 'disabled' : ''}>${last ? 'Finish set' : 'Next question'}</button></div>
  <button id="quit" style="border-color:transparent">End set</button></div></div>`;
  app.querySelectorAll('.opts button').forEach(b => b.onclick = () => {
    const o = q.options[b.dataset.i];
    s.picks[q.id] = o;
    if (!s.exam) state.answers[q.id] = o === q.right;
    save(); question();
    (s.exam ? app.querySelector(`[data-i="${b.dataset.i}"]`) : document.getElementById('next')).focus({preventScroll: true});
  });
  const move = d => { s.i += d; save(); question(); scrollTo(0, 0); document.getElementById('stem').focus({preventScroll: true}); };
  document.getElementById('next').onclick = () => last ? finish() : move(1);
  if (s.i) document.getElementById('back').onclick = () => move(-1);
  document.getElementById('quit').onclick = finish;
  tick();
}

function tick() {
  const s = state.session, el = document.getElementById('clock');
  if (!s?.exam || s.done || !el) return;
  const left = Math.max(0, Math.round((s.end - Date.now()) / 1000));
  if (!left) return finish();
  el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`;
}
setInterval(tick, 1000);

function finish() {
  const s = state.session;
  if (!Object.keys(s.picks).length) { state.session = null; save(); return go(s.back); }
  // Skipped exam questions stay untried instead of counting as wrong for good.
  if (s.exam) for (const [id, o] of Object.entries(s.picks)) state.answers[id] = o === questions[id].right;
  s.done = true; save(); results(); scrollTo(0, 0);
}

function results() {
  const s = state.session, right = s.ids.filter(id => s.picks[id] === questions[id].right).length;
  const shown = s.exam ? s.ids : s.ids.filter(id => id in s.picks), wrong = shown.filter(id => s.picks[id] !== questions[id].right);
  app.innerHTML = `<div class="wrap quiz stack"><h1>${wrong.length ? 'Set finished' : 'All correct'}</h1>
  <p><span class="score">${Math.round(right / shown.length * 100)}%</span><br>${right} of ${plural(shown.length, 'question')} correct</p>
  <div class="row">${wrong.length ? '<button id="again" class="main">Retry missed</button>' : ''}<button id="close" class="${wrong.length ? '' : 'main'}">${s.back === 'practice' ? 'New set' : s.back === 'game' ? 'Back to game' : 'Back to lecture'}</button></div>
  <div>${shown.map(id => { const q = questions[id]; return `<details><summary>${s.picks[id] === q.right ? 'Correct' : s.picks[id] === undefined ? 'Skipped' : 'Missed'}: ${esc(q.stem.slice(0, 90))}…</summary><div><div class="stem">${stemHTML(q)}</div>${options(q, s.picks[id], true)}${why(q)}</div></details>`; }).join('')}</div></div>`;
  if (wrong.length) document.getElementById('again').onclick = () => start(shuffle(wrong), false, s.back);
  document.getElementById('close').onclick = () => { state.session = null; save(); go(s.back); };
}

// ---------- Game ----------
const G = window.GAME;
const SHORT = {Biochemistry: 'Biochem', 'Biostatistics and epidemiology': 'Stats', Cardiovascular: 'Cardio', Endocrine: 'Endo', Gastrointestinal: 'GI', Hematology: 'Heme', Immunology: 'Immune',
  Musculoskeletal: 'Muscle', Neurology: 'Neuro', 'Psychiatry and behavior': 'Psych', Reproductive: 'Repro', Respiratory: 'Lungs', 'General physiology': 'Physio', Microbiology: 'Micro', 'Clinical cases': 'Cases'};
const area = q => q.set === 'oet' ? 'Clinical cases' : q.subject.startsWith('Microbiology') ? 'Microbiology' : q.subject;
const cellName = (g, i) => g.cells[i].s || 'Your first cell';
let flash = []; // cells that just changed, animated at the next drawing

function newGame(level) {
  const pool = {};
  for (const q of Object.values(questions)) (pool[area(q)] ||= []).push(q.id);
  // Every subject gets a cell. Spare cells go to the subjects missed most, then to the largest.
  const names = Object.keys(pool), bad = s => pool[s].filter(id => state.answers[id] === false).length;
  const extra = [...names].sort((a, b) => bad(b) - bad(a) || pool[b].length - pool[a].length), list = [...names];
  for (let i = 0; list.length < 18; i++) list.push(extra[i % extra.length]);
  state.game = G.create(level, shuffle(list).slice(0, 18)); flash = [];
  save(); game(); scrollTo(0, 0); focusOn('told');
}
// Untried questions come first, then missed ones. None repeats in a game until its subject runs out.
function draw(g, subject) {
  const all = Object.keys(questions).filter(id => area(questions[id]) === subject), used = new Set(g.log.map(l => l.id)), rest = all.filter(id => !used.has(id));
  const rank = id => !(id in state.answers) ? 0 : state.answers[id] ? 2 : 1;
  return shuffle(rest.length ? rest : all).sort((a, b) => rank(a) - rank(b))[0];
}
const focusOn = id => document.getElementById(id)?.focus({preventScroll: true});

async function game() {
  if (!(window.COHORT && window.OET)) {
    app.innerHTML = '<div class="wrap"><p role="status">Loading questions…</p></div>';
    try { await loadSets(); } catch {}
    if (location.hash !== '#game') return;
  }
  const g = state.game;
  if (!g) return intro();
  if (g.q && !questions[g.q.id]) g.q = null; // its set did not load, so the cell can be picked again
  const q = g.q && questions[g.q.id], done = q && g.q.pick !== undefined;
  app.innerHTML = `<div class="wrap game${q ? ' asking' : ''}">
    <div class="slide"><svg id="slide" role="group" aria-label="Tissue slide with 19 cells"></svg>
      <ul class="key"><li><i class="k1"></i>Yours ${G.count(g, 1)}</li><li><i class="k2"></i>Infected ${G.count(g, 2)} of ${G.LIMIT}</li></ul></div>
    <div class="stack side">${q ? asked(g, q, done) : g.over ? ended(g) : told(g)}</div></div>`;
  slide(g); flash = q && !done ? [] : flash;
  if (q) wireQuestion(g, q, done); else flash = [];
  const on = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
  on('stop', () => { state.game = null; save(); game(); scrollTo(0, 0); });
  on('more', () => newGame(g.level));
  on('levels', () => { state.game = null; save(); game(); scrollTo(0, 0); });
  on('missed', () => start(shuffle([...new Set(g.log.filter(l => questions[l.id] && l.pick !== questions[l.id].right).map(l => l.id))]), false, 'game'));
}

function intro() {
  const best = l => state.wins?.[l] ? `Won ${plural(state.wins[l].n, 'time')}. Best: ${plural(state.wins[l].best, 'question')}.` : '';
  const text = {easy: 'Spreads only when you miss.', medium: 'Also spreads every 4 questions.', hard: 'One more infected cell. Also spreads every 3 questions.'};
  app.innerHTML = `<div class="wrap game"><div class="slide"><svg id="slide" role="img" aria-label="Example slide: violet cells are yours, yellow cells are infected"></svg></div>
  <div class="stack side"><h1 id="told" tabindex="-1">Clear the infection</h1>
    <p class="lead">Every cell on this slide is a USMLE subject. Answer its question and the cell is yours.</p>
    <ul class="rules"><li>Pick any cell that touches yours.</li><li>Miss a question and the infection spreads to another cell.</li><li>Three right in a row earns an antibody. It removes two wrong answers.</li><li>Clear every infected cell to win. You lose if ${G.LIMIT} are infected at once.</li></ul>
    <form id="play" class="stack"><fieldset><legend>Level</legend>${Object.entries(G.LEVELS).map(([k, l]) => `<label class="check" for="l-${k}"><input type="radio" name="level" id="l-${k}" value="${k}"${k === (state.level || 'easy') ? ' checked' : ''}><span><b>${l.name}</b><br><span class="soft">${text[k]} ${best(k)}</span></span></label>`).join('')}</fieldset>
    <button class="main">Start game</button></form></div></div>`;
  const names = Object.keys(SHORT), demo = G.create('easy', Array.from({length: 18}, (_, i) => names[i % names.length]), () => .3);
  [4, 5, 8].forEach(i => demo.cells[i].o = 1);
  slide(demo, true);
  document.getElementById('play').onsubmit = e => { e.preventDefault(); state.level = e.target.elements.level.value; newGame(state.level); };
}

function told(g) {
  const {every, name} = G.LEVELS[g.level], last = g.log.at(-1), left = every - g.turn % every;
  const news = last ? `${last.pick === questions[last.id]?.right ? `${last.s} is yours.` : `You missed ${last.s}.`}${last.took.length ? ` The infection took ${last.took.join(' and ')}.` : ''}` : 'Your first cell is in the middle.';
  return `<h1 id="told" tabindex="-1">${g.log.length ? 'Pick your next cell' : 'Pick a cell'}</h1><p role="status">${esc(news)}</p>
    <p>Choose an outlined cell on the slide.${every ? ` The infection spreads by itself ${left === 1 ? 'after the next question' : `in ${left} questions`}.` : ''}</p>
    <p>${g.doses ? `<b>${g.doses} ${g.doses === 1 ? 'antibody' : 'antibodies'} ready.</b> ` : ''}${g.streak ? `${g.streak} right in a row.` : ''}</p>
    <div class="split" style="align-items:center"><span class="soft">${name}, ${plural(g.turn, 'question')} so far</span><button id="stop" style="border-color:transparent">End game</button></div>`;
}

function asked(g, q, done) {
  const right = g.q.pick === q.right;
  return `<h1 class="count" id="stem" tabindex="-1">${esc(area(q))}${g.q.was === 2 ? ', infected cell' : ''}</h1><div class="stem">${stemHTML(q)}</div>${options(q, g.q.pick, done, g.q.cut)}
    <div role="status">${done ? `<h2 style="margin-bottom:12px">${right ? 'Correct' : 'Not quite'}</h2>${why(q)}` : ''}</div>
    ${done ? `<button id="on" class="main">${g.over ? 'See the result' : 'Back to the slide'}</button>` : g.doses && !g.q.cut ? `<button id="dose">Use an antibody (${g.doses} left)</button>` : ''}`;
}

function wireQuestion(g, q, done) {
  if (done) return document.getElementById('on').onclick = () => { g.q = null; save(); game(); scrollTo(0, 0); focusOn('told'); };
  const dose = document.getElementById('dose');
  if (dose) dose.onclick = () => { g.doses--; g.q.cut = shuffle(q.options.filter(o => o !== q.right)).slice(0, 2); save(); game(); focusOn('stem'); };
  app.querySelectorAll('.opts button').forEach(b => b.onclick = () => {
    const pick = q.options[b.dataset.i], right = pick === q.right, i = g.q.i, took = G.answer(g, i, right);
    g.q.pick = pick; state.answers[q.id] = right;
    g.log.push({id: q.id, pick, s: cellName(g, i), took: took.map(n => cellName(g, n))});
    if (g.over === 'won') { const w = (state.wins ||= {})[g.level] ||= {n: 0, best: Infinity}; w.n++; w.best = Math.min(w.best ?? Infinity, g.turn); }
    flash = right ? [i, ...took] : took;
    const keep = flash; save(); game(); flash = keep; // shown again when a phone returns to the slide
    focusOn('on');
  });
}

function ended(g) {
  const log = g.log.filter(l => questions[l.id]), wrong = log.filter(l => l.pick !== questions[l.id].right);
  return `<h1 id="told" tabindex="-1">${g.over === 'won' ? 'Infection cleared' : 'The infection won'}</h1>
    <p>${G.LEVELS[g.level].name}: ${log.length - wrong.length} of ${plural(log.length, 'question')} correct.${g.over === 'won' && state.wins?.[g.level]?.best === g.turn ? ' That is your quickest win at this level.' : g.over === 'lost' ? ' Read the ones you missed, then try again.' : ''}</p>
    <div class="row"><button id="more" class="main">Play again</button><button id="levels">Change level</button>${wrong.length ? '<button id="missed">Practice missed</button>' : ''}</div>
    <div>${log.map(l => { const q = questions[l.id]; return `<details><summary>${l.pick === q.right ? 'Correct' : 'Missed'}: ${esc(q.stem.slice(0, 80))}…</summary><div><div class="stem">${stemHTML(q)}</div>${options(q, l.pick, true)}${why(q)}</div></details>`; }).join('')}</div>`;
}

// Draws the tissue: hexagons whose shared corners are nudged, so they fit together like real cells.
function slide(g, still) {
  const svg = document.getElementById('slide');
  if (!svg || !svg.clientWidth) return;
  const w = svg.clientWidth, size = w / 8.9, h = size * 8.2, noise = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k) * 43758.5453; return (v - Math.floor(v) - .5) * size * .26; };
  const free = i => !still && !g.q && !g.over && G.open(g, i);
  const out = G.cells.map(([q, r], i) => {
    const X = 1.732 * (q + r / 2), Y = 1.5 * r, c = g.cells[i], cx = w / 2 + X * size, cy = h / 2 + Y * size;
    const p = Array.from({length: 6}, (_, k) => {
      const a = Math.PI / 180 * (60 * k - 90), x = X + Math.cos(a), y = Y + Math.sin(a), kx = Math.round(x * 20), ky = Math.round(y * 20);
      const px = w / 2 + x * size + noise(kx, ky, 1), py = h / 2 + y * size + noise(kx, ky, 2), d = Math.hypot(cx - px, cy - py);
      return [px + (cx - px) / d * 3.5, py + (cy - py) / d * 3.5];
    });
    const on = (a, b, t) => `${(a[0] + (b[0] - a[0]) * t).toFixed(1)} ${(a[1] + (b[1] - a[1]) * t).toFixed(1)}`;
    const path = p.map((v, k) => `${k ? 'L' : 'M'}${on(v, p[(k + 5) % 6], .32)}Q${v[0].toFixed(1)} ${v[1].toFixed(1)} ${on(v, p[(k + 1) % 6], .32)}`).join('') + 'Z';
    const rods = c.o === 2 ? [[-.42, -.42, 25], [.3, -.5, -40], [.02, .52, 10], [-.5, .38, -60]].map(([x, y, a]) => `<rect class="rod" x="${cx + x * size - 5}" y="${cy + y * size - 2}" width="10" height="4" rx="2" transform="rotate(${a} ${cx + x * size} ${cy + y * size})"/>`).join('') : '';
    const can = free(i), label = `${cellName(g, i)}, ${['free', 'yours', 'infected'][c.o]}`;
    return `<g class="o${c.o}${can ? ' can' : ''}${flash.includes(i) && !still ? ' new' : ''}" ${can ? `role="button" tabindex="0" data-i="${i}"` : still ? '' : 'role="img"'} aria-label="${esc(label)}"><path d="${path}"/>${rods}<text x="${(p[1][0] + p[2][0] + p[4][0] + p[5][0]) / 4}" y="${cy + 4.5}">${esc(c.s ? SHORT[c.s] || c.s : 'Start')}</text></g>`;
  });
  svg.setAttribute('height', h); svg.innerHTML = out.join('');
  for (const el of svg.children) { // a label wider than its cell shrinks to fit
    const t = el.lastChild, room = el.firstChild.getBBox().width - 8, n = t.getBBox().width;
    if (n > room) t.style.fontSize = `${parseFloat(getComputedStyle(t).fontSize) * room / n}px`;
  }
  svg.querySelectorAll('.can').forEach(el => {
    const pick = () => { const i = +el.dataset.i; flash = []; g.q = {i, id: draw(g, g.cells[i].s), was: g.cells[i].o}; save(); game(); scrollTo(0, 0); focusOn('stem'); };
    el.onclick = pick; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } };
  });
}

// ---------- Files ----------
// PDFs that the person downloaded themselves are kept in this browser only.
const db = () => new Promise((ok, no) => { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('pdf'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('pdf', mode), r = fn(t.objectStore('pdf')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); };

async function files() {
  let have = [];
  if (!inArtifact) try { have = await store('readonly', s => s.getAllKeys()); } catch {}
  if (location.hash !== '#files') return;
  app.innerHTML = `<div class="wrap stack"><h1>Files</h1>
  <p style="max-width:62ch">MedicoBoy shares the course PDFs free on Telegram. ${inArtifact ? 'Open the post to download one.' : 'Download one there, then add it here to open it beside your lectures. It stays in this browser and is not uploaded.'}</p>
  <div class="two stack">${COURSES.filter(c => c.pdf).map(c => `<section class="panel stack"><div><h2>${esc(c.name)}</h2><p class="soft">${esc(c.pdf.name)}, ${esc(c.pdf.size)}</p></div>
    <div class="row"><a class="btn ${have.includes(c.id) ? '' : 'main'}" href="${c.pdf.url}" target="_blank" rel="noopener">Get it on Telegram</a>
    ${inArtifact ? '' : have.includes(c.id) ? `<button class="main" data-open="${c.id}">Open PDF</button><button data-drop="${c.id}">Remove</button>` : `<button data-add="${c.id}">Add downloaded PDF</button>`}</div></section>`).join('')}</div>
  ${inArtifact ? '' : `<section class="panel stack"><div><h2>Your own PDFs</h2><p class="soft">Add a book or notes you have. They stay in this browser on this device and are not uploaded.</p></div>
    ${have.filter(k => k.startsWith('own:')).map(k => `<div class="split own"><span>${esc(k.slice(4))}</span><div class="row"><button class="main" data-open="${esc(k)}">Open PDF</button><button data-drop="${esc(k)}">Remove</button></div></div>`).join('')}
    <div class="row"><button data-add="own:">Add a PDF</button></div></section>`}
  <p id="msg" role="status"></p><input type="file" id="pick" accept="application/pdf,.pdf" hidden aria-label="PDF file">
  <h2>MedicoBoy elsewhere</h2>
  <div class="row"><a class="btn" href="https://www.youtube.com/@medicoboy00">YouTube</a><a class="btn" href="https://t.me/MedicoBoy00">Telegram</a><a class="btn" href="https://www.youtube.com/shorts/uR0EY5hoaS8">Short: how to study microbiology</a></div>
  ${inArtifact ? '' : `<h2>Move your progress</h2><p style="max-width:62ch">Watched lectures, notes and answers are kept in this browser. Save a backup to move them to another device. PDFs are not included.</p>
  <div class="row"><button id="backup">Save backup</button><button id="restore">Restore backup</button><input type="file" id="json" accept="application/json,.json" hidden aria-label="Backup file"></div>`}</div>`;
  if (inArtifact) return;
  const $ = id => document.getElementById(id), msg = t => $('msg').textContent = t;
  let target;
  app.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { target = b.dataset.add; $('pick').click(); });
  $('pick').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (await f.slice(0, 5).text() !== '%PDF-') return msg('That file is not a PDF. Choose a file that ends in .pdf.');
    $('msg').textContent = 'Adding the PDF…';
    try {
      await navigator.storage?.persist?.(); // asks the browser not to clear the PDFs when space runs low
      await store('readwrite', s => s.put(f, target === 'own:' ? target + f.name : target)); await files(); $('msg').textContent = 'PDF added.';
    }
    catch { msg('This browser could not store the PDF. Free some space, or leave private browsing, and try again.'); }
  };
  app.querySelectorAll('[data-drop]').forEach(b => b.onclick = async () => { await store('readwrite', s => s.delete(b.dataset.drop)); files(); });
  app.querySelectorAll('[data-open]').forEach(b => b.onclick = async () => {
    const tab = open('', '_blank'); // opened before the wait, or the pop-up is blocked
    const url = URL.createObjectURL(await store('readonly', s => s.get(b.dataset.open)));
    if (tab) tab.location = url; else location.href = url;
  });
  $('backup').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({...state, session: null, game: null})], {type: 'application/json'}));
    a.download = 'usmle-companion-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  $('restore').onclick = () => $('json').click();
  $('json').onchange = async e => {
    try {
      const d = JSON.parse(await e.target.files[0].text()), obj = x => x && typeof x === 'object' && !Array.isArray(x);
      if (!obj(d.watched) || !obj(d.notes) || !obj(d.answers)) throw 0;
      // Merge: the backup adds to what is here and never deletes it.
      for (const k of ['watched', 'answers']) Object.assign(state[k], d[k]);
      for (const [id, t] of Object.entries(d.notes)) if (!(state.notes[id] || '').includes(t)) state.notes[id] = state.notes[id] ? `${state.notes[id]}\n\n${t}` : String(t);
      save(); msg('Backup restored and merged with what was already here.');
    } catch { msg('That file is not a backup from this app.'); }
  };
}

// ---------- Navigation ----------
function go(slug) { if (location.hash === '#' + slug) route(); else location.hash = slug; }
function route() {
  const h = location.hash.slice(1), l = bySlug[h];
  if (l) lecture(l); else if (h === 'practice') practice(); else if (h === 'game') game(); else if (h === 'files') files(); else home();
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === (['practice', 'game', 'files'].includes(h) ? '#' + h : '#home')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  scrollTo(0, 0);
}
addEventListener('hashchange', () => { route(); app.focus({preventScroll: true}); });
addEventListener('resize', () => { drawPath(); if (location.hash === '#game' && document.getElementById('slide')) state.game ? slide(state.game) : game(); });
if (!Array.isArray(state.session?.ids)) state.session = null;
if (state.game?.cells?.length !== 19) state.game = null;
route();
if (!inArtifact && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
