// Run with: node --test tests/cf-core.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// load the browser file exactly as a <script> tag would, then read what it put on window.FA
const win = {};
new Function('window', readFileSync(new URL('../site/fa/cf-core.js', import.meta.url), 'utf8'))(win);
const CF = win.FA.CF;

function sub(id, t, verdict, lang, cid, idx, name, tags, passed, ptype) {
  return { id, contestId: cid, creationTimeSeconds: t, verdict, programmingLanguage: lang,
    passedTestCount: passed == null ? 0 : passed, author: { participantType: ptype || 'PRACTICE' },
    problem: { contestId: cid, index: idx, name, tags: tags || [] } };
}
const raw = [
  sub(5, 500, 'OK', 'C++20 (GCC 13-64)', 1503, 'A', 'Balance the Bits', ['greedy', 'constructive algorithms']),
  sub(4, 400, 'WRONG_ANSWER', 'C++20 (GCC 13-64)', 1503, 'A', 'Balance the Bits', ['greedy', 'constructive algorithms']),
  sub(3, 300, 'OK', 'GNU C11', 4, 'A', 'Watermelon', ['math', 'brute force']),
  sub(2, 200, 'OK', 'C++23 (GCC 14-64, msys2)', 4, 'A', 'Watermelon', ['math', 'brute force']),
  sub(1, 100, 'TIME_LIMIT_EXCEEDED', 'Python 3', 104000, 'B', 'Gym thing', ['greedy']),
  sub(6, 600, 'TESTING', 'C++20 (GCC 13-64)', 1, 'A', 'Theatre Square', ['math'])
];

test('normalize sorts oldest first and keeps only what the page uses', () => {
  const s = CF.normalize(raw);
  assert.deepEqual(s.map(x => x.id), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(Object.keys(s[0]).sort(), ['cid', 'id', 'idx', 'lang', 'live', 'name', 'passed', 'tags', 't', 'url', 'v'].sort());
});

test('problem links point at contest problems, and at the gym for gym contests', () => {
  const s = CF.normalize(raw);
  assert.equal(s.find(x => x.id === 5).url, 'https://codeforces.com/contest/1503/problem/A');
  assert.equal(s.find(x => x.id === 1).url, 'https://codeforces.com/gym/104000/problem/B');
});

test('language names collapse to their family', () => {
  assert.equal(CF.langFamily('C++20 (GCC 13-64)'), 'C++');
  assert.equal(CF.langFamily('C++23 (GCC 14-64, msys2)'), 'C++');
  assert.equal(CF.langFamily('GNU C11'), 'C');
  assert.equal(CF.langFamily('Python 3'), 'Python');
  assert.equal(CF.langFamily('PyPy 3-64'), 'Python');
  assert.equal(CF.langFamily('Java 21 64bit'), 'Java');
  assert.equal(CF.langFamily('Kotlin 1.9'), 'Kotlin');
});

test('solved counts a problem once, however many times it was accepted', () => {
  const sum = CF.summarize(CF.normalize(raw), { requested: 1000 });
  assert.equal(sum.total, 6);
  assert.equal(sum.accepted, 3);
  assert.equal(sum.solved, 2);
});

test('verdicts are grouped, and a submission still being judged is not a failure', () => {
  const sum = CF.summarize(CF.normalize(raw), { requested: 1000 });
  assert.deepEqual(sum.verdicts, { ok: 3, wrong: 1, time: 1, other: 0, pending: 1 });
});

test('tags count solved problems, not submissions', () => {
  const sum = CF.summarize(CF.normalize(raw), { requested: 1000 });
  const by = Object.fromEntries(sum.tags.map(t => [t.tag, t.n]));
  assert.equal(by.greedy, 1);
  assert.equal(by.math, 1);
  assert.equal(by['brute force'], 1);
  assert.equal(by['constructive algorithms'], 1);
  assert.equal(sum.tags[0].n >= sum.tags[sum.tags.length - 1].n, true);
});

test('languages count submissions per family', () => {
  const sum = CF.summarize(CF.normalize(raw), { requested: 1000 });
  assert.deepEqual(sum.langs, [{ name: 'C++', n: 4 }, { name: 'C', n: 1 }, { name: 'Python', n: 1 }]);
});

test('complete only when Codeforces returned fewer submissions than were asked for', () => {
  assert.equal(CF.summarize(CF.normalize(raw), { requested: 1000 }).complete, true);
  assert.equal(CF.summarize(CF.normalize(raw), { requested: 6 }).complete, false);
});

test('first, last and the latest accepted problem', () => {
  const sum = CF.summarize(CF.normalize(raw), { requested: 1000 });
  assert.equal(sum.first, 100);
  assert.equal(sum.last, 600);
  assert.equal(sum.lastAccepted.name, 'Balance the Bits');
});

test('an empty history summarizes without throwing', () => {
  const sum = CF.summarize([], { requested: 1000 });
  assert.equal(sum.total, 0);
  assert.equal(sum.solved, 0);
  assert.equal(sum.lastAccepted, null);
  assert.equal(sum.complete, true);
});

test('normalize also accepts its own output', () => {
  const once = CF.normalize(raw);
  assert.deepEqual(CF.normalize(once), once);
});

// ---------- the attempt trail, first tries, active days and live contests ----------
const DAY = 86400;
const raw2 = [
  sub(10, 1 * DAY + 100, 'WRONG_ANSWER', 'C++20', 734, 'A', 'Anton and Danik', ['implementation'], 0),
  sub(11, 1 * DAY + 200, 'WRONG_ANSWER', 'C++20', 734, 'A', 'Anton and Danik', ['implementation'], 2),
  sub(12, 1 * DAY + 300, 'OK', 'C++20', 734, 'A', 'Anton and Danik', ['implementation'], 25),
  sub(13, 2 * DAY + 100, 'OK', 'C++20', 4, 'A', 'Watermelon', ['math'], 20),
  sub(14, 3 * DAY + 100, 'OK', 'C++20', 2259, 'B', 'Contest B', ['greedy'], 7, 'CONTESTANT'),
  sub(15, 3 * DAY + 50, 'OK', 'C++20', 2259, 'A', 'Contest A', ['math'], 2, 'CONTESTANT'),
  sub(16, 4 * DAY + 100, 'TIME_LIMIT_EXCEEDED', 'C++20', 2259, 'B', 'Contest B', ['greedy'], 2),
  sub(17, 5 * DAY + 100, 'WRONG_ANSWER', 'C++20', 99, 'C', 'Still open', ['dp'], 3)
];

test('normalize keeps the tests passed and whether the run was inside a live contest', () => {
  const s = CF.normalize(raw2);
  assert.equal(s.find(x => x.id === 11).passed, 2);
  assert.equal(s.find(x => x.id === 14).live, true);
  assert.equal(s.find(x => x.id === 13).live, false);
});

test('a problem counts as a first try only when its first submission was accepted', () => {
  const sum = CF.summarize(CF.normalize(raw2), { requested: 1000 });
  // Watermelon, Contest A and Contest B were accepted first time; Anton took three goes
  assert.equal(sum.firstTry, 3);
  assert.equal(sum.solved, 4);
});

test('active days are counted on the clock in Chittagong (UTC+6), once per day', () => {
  const sum = CF.summarize(CF.normalize(raw2), { requested: 1000 });
  assert.equal(sum.activeDays, 5);
  // 23:00 UTC is the next morning in Chittagong
  const late = CF.summarize(CF.normalize([sub(1, DAY - 3600, 'OK', 'C', 1, 'A', 'x', [], 1), sub(2, DAY + 3600, 'OK', 'C', 1, 'B', 'y', [], 1)]), {});
  assert.equal(late.activeDays, 1);
});

test('live contests list the problems solved during the contest only', () => {
  const sum = CF.summarize(CF.normalize(raw2), { requested: 1000 });
  assert.equal(sum.contests.length, 1);
  assert.equal(sum.contests[0].cid, 2259);
  assert.deepEqual(sum.contests[0].solved, ['A', 'B']);
});

test('trails keep every problem that took more than one run, newest first, in order of the runs', () => {
  const tr = CF.trails(CF.normalize(raw2));
  assert.deepEqual(tr.map(t => t.cid + t.idx), ['2259B', '734A']);
  const anton = tr.find(t => t.idx === 'A');
  assert.deepEqual(anton.runs.map(r => [r.g, r.passed]), [['wrong', 0], ['wrong', 2], ['ok', 25]]);
  assert.equal(anton.solved, true);
  // a problem tried once and never accepted is not a trail yet, it is just open
  assert.equal(tr.some(t => t.idx === 'C'), false);
});
