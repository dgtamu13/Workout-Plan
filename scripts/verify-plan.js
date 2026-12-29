#!/usr/bin/env node
// Verifies the 28-week plan logic in docs/index.html without a browser.
// Loads the program/plan section of the app's script into a VM with a stubbed environment, then checks dates,
// phases, deloads, plan tables and progression. Run with: npm test
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'docs', 'index.html'), 'utf8');
const script = html.match(/<script>\n(\/\/ ═══ Program[\s\S]*?)<\/script>/)[1];
const realCode = script.slice(0, script.indexOf('// ═══ Muscle groups'));
// These tests use a fixed calendar (Day 1 = Tue 2026-10-20) so they do not move when the program's real start date does.
// The real START is checked separately (see "The program starts on its real Day 1").
const code = realCode.replace(/const START = new Date\([^)]*\);[^\n]*/, 'const START = new Date(2026, 9, 20);').replace(/const REST_DAYS = \[[^\]]*\];/, 'const REST_DAYS = [];').replace(/const TRAINING_DAYS = [^;]*;/, 'const TRAINING_DAYS = null;');

const ls = {};
const ctx = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, RegExp,
  localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } },
  location: { hash: '' },
  ProgramLib: { ...require('../docs/program.js'), DEFAULT: require('../docs/program.js').BUILTIN }, // tests pin the v1 program
  MachineLib: require('../docs/machines.js'),
};
vm.createContext(ctx);
vm.runInContext(`
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
${code}
`, ctx);
// Round-trip through JSON so arrays from the VM compare equal to local ones.
const run = src => { vm.runInContext('resetCal()', ctx); const v = vm.runInContext(src, ctx); return v === undefined ? v : JSON.parse(JSON.stringify(v)); };
const J = v => JSON.stringify(v);

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n').join('\n       ')); }
}
const info = k => run(`programInfo(${J(k)})`);
const addDays = (k, n) => run(`addDays(${J(k)}, ${n})`);
const rows = (s, k) => run(`liftRows(${J(s)}, ${J(k)})`);
const D = n => addDays(weekStart(1), n);
const weekStart = w => addDays('2026-10-20', (w - 1) * 7);
const logLift = (date, name, sets, session = 'PULL B') => run(`workouts[${J(date + '_lift')}] = { date:${J(date)}, type:'lift', session:${J(session)}, exercises:[{ name:${J(name)}, planned:${J(name)}, skipped:false, sets:${J(sets)} }] };`);
const clearLogs = () => run('workouts = {}');
const sets = (w, reps) => reps.map(r => ({ w, r }));

console.log('Dates, rotation, phases');
check('2026-10-20 is Week 1, Day 1, PUSH A, Phase 1', () => {
  const i = info('2026-10-20');
  assert.deepStrictEqual([i.status, i.week, i.day, i.session, i.phase.n, i.deload], ['active', 1, 1, 'PUSH A', 1, false]);
});
check('2026-10-26 is REST; 2026-10-27 is PUSH A in Week 2', () => {
  assert.strictEqual(info('2026-10-26').session, 'REST');
  const i = info('2026-10-27'); assert.strictEqual(i.session, 'PUSH A'); assert.strictEqual(i.week, 2);
});
check('Week 1 rotation matches the table', () => {
  const want = ['PUSH A', 'PULL A', 'LEGS A', 'PUSH B', 'PULL B', 'LEGS B', 'REST'];
  want.forEach((s, d) => assert.strictEqual(info(addDays('2026-10-20', d)).session, s));
});
check('Before Day 1 is not-started; after Week 28 is complete', () => {
  assert.strictEqual(info('2026-10-19').status, 'not-started');
  assert.strictEqual(info('2027-05-03').status, 'active');
  assert.strictEqual(info('2027-05-04').status, 'complete');
  assert.strictEqual(run('plannedSession(new Date(2027, 4, 4))'), null);
  assert.strictEqual(run('plannedSession(new Date(2026, 9, 19))'), null);
});
check('Program ends 2027-05-03 (196 days)', () => {
  assert.strictEqual(run('programEnd()'), '2027-05-03');
  assert.strictEqual(run('PROGRAM_WEEKS * 7'), 196);
});
const PH = [[1, 'Reclaim', '2026-10-20', '2026-11-30'], [2, 'Build', '2026-12-01', '2027-01-25'], [3, 'Lean', '2027-01-26', '2027-03-22'], [4, 'Peak', '2027-03-23', '2027-05-03']];
check('Phase boundaries fall on the table dates', () => {
  PH.forEach(([n, name, from, to]) => {
    assert.strictEqual(info(from).phase.n, n); assert.strictEqual(info(from).phase.name, name);
    assert.strictEqual(info(to).phase.n, n);
    assert.strictEqual(info(addDays(to, 1)).phase.n, n === 4 ? 4 : n + 1);
    assert.strictEqual(info(addDays(from, -1)).phase.n, n === 1 ? 1 : n - 1);
  });
});
const DL = { 8: ['2026-12-08', '2026-12-14'], 13: ['2027-01-12', '2027-01-18'], 18: ['2027-02-16', '2027-02-22'], 23: ['2027-03-23', '2027-03-29'], 28: ['2027-04-27', '2027-05-03'] };
check('Week 8, then every 5th week (13 / 18 / 23 / 28), is a deload with the exact date ranges', () => {
  const seen = {};
  for (let d = 0; d < 196; d++) { const k = addDays('2026-10-20', d), i = info(k); if (i.deload) (seen[i.week] ||= []).push(k); }
  assert.deepStrictEqual(Object.keys(seen).map(Number), [8, 13, 18, 23, 28]);
  for (const [w, [a, b]] of Object.entries(DL)) { assert.strictEqual(seen[w][0], a); assert.strictEqual(seen[w][seen[w].length - 1], b); assert.strictEqual(seen[w].length, 7); }
});

check('The program starts on its real Day 1 (Tue 2026-12-01, PUSH A) on Mon/Tue/Thu/Fri/Sat training days', () => {
  assert.ok(/const START = new Date\(2026, 11, 1\)/.test(html), 'START in index.html');
  assert.ok(/const REST_DAYS = \[\];/.test(html) && /const TRAINING_DAYS = \[1, 2, 4, 5, 6\];/.test(html));
  const c2 = { console, Math, Date, JSON, Object, Array, Set, Map, Number, String, RegExp, localStorage: ctx.localStorage, location: { hash: '' }, ProgramLib: ctx.ProgramLib, MachineLib: ctx.MachineLib };
  vm.createContext(c2);
  vm.runInContext(`const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return keyOf(d); }; const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);\n${realCode}\nNOW = '2026-12-01'; this.out = { first: programInfo('2026-12-01'), before: programInfo('2026-11-30'), days: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08'].map(k => programInfo(k).session), week2: programInfo('2026-12-08'), end: programEnd(), sched: [...deloadWeeks()], wk5: dateOfDay(28) };`, c2);
  const o = JSON.parse(JSON.stringify(c2.out));
  assert.deepStrictEqual([o.first.status, o.first.week, o.first.day, o.first.session, o.first.phase.n, o.first.deload], ['active', 1, 1, 'PUSH A', 1, false]);
  assert.strictEqual(o.before.status, 'not-started');
  assert.deepStrictEqual(o.days, ['PUSH A', 'REST', 'PULL A', 'LEGS A', 'PUSH B', 'REST', 'PULL B', 'LEGS B']);
  assert.deepStrictEqual([o.week2.session, o.week2.week], ['LEGS B', 2]);
  assert.strictEqual(o.end, '2027-06-14'); assert.deepStrictEqual(o.sched, [8, 13, 18, 23, 28]); assert.strictEqual(o.wk5, '2026-12-29');
});

console.log('Extra rest days');
check('A rest day pushes the rest of the schedule a day later: sessions, weeks, deloads, end date and the date inverse', () => {
  run("REST_DAYS.push('2026-10-22'); _dlFor = null");
  try {
    const seq = ['2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24'].map(k => info(k).session);
    assert.deepStrictEqual(seq, ['PUSH A', 'PULL A', 'REST', 'LEGS A', 'PUSH B']);
    assert.strictEqual(info('2026-10-23').day, 3);
    assert.strictEqual(info('2026-10-22').week, 1); assert.strictEqual(info('2026-10-27').session, 'REST'); assert.deepStrictEqual([info('2026-10-28').session, info('2026-10-28').week], ['PUSH A', 2]);
    assert.strictEqual(run('programEnd()'), '2027-05-04');
    assert.strictEqual(run('dateOfDay(0)'), '2026-10-20'); assert.strictEqual(run('dateOfDay(2)'), '2026-10-23'); assert.strictEqual(run('dateOfDay(7)'), '2026-10-28');
    for (const i of [0, 1, 2, 6, 7, 40, 195]) assert.strictEqual(run(`dayIndex(dateOfDay(${i}))`), i);
    assert.deepStrictEqual(run('[...deloadWeeks()]'), [8, 13, 18, 23, 28]);
    assert.strictEqual(info('2026-11-23').week, 5);
  } finally { run("REST_DAYS.length = 0; _dlFor = null"); }
});

console.log('Training-days schedule (fixed by the calendar)');
check('Sessions rotate over the training days only; other days are REST', () => {
  clearLogs(); run("trainDays = [2, 3, 5, 6]; NOW = '2026-10-20'");
  try {
    const seq = ['2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25', '2026-10-26', '2026-10-27', '2026-10-28', '2026-10-30'].map(k => info(k).session);
    assert.deepStrictEqual(seq, ['PUSH A', 'PULL A', 'REST', 'LEGS A', 'PUSH B', 'REST', 'REST', 'PULL B', 'LEGS B', 'PUSH A']);
    assert.strictEqual(info('2026-12-08').week, 8); assert.ok(info('2026-12-08').deload, 'deload weeks stay calendar weeks');
  } finally { run('trainDays = null; NOW = null'); }
});
check('A missed or skipped session stays on its date: the schedule never shifts', () => {
  clearLogs(); run("trainDays = [2, 3, 5, 6]; NOW = '2026-10-23'");
  try {
    const plan = () => ['2026-10-20', '2026-10-21', '2026-10-23', '2026-10-24', '2026-10-27', '2026-10-28', '2026-10-30'].map(k => info(k).session);
    const base = plan();
    assert.deepStrictEqual(base, ['PUSH A', 'PULL A', 'LEGS A', 'PUSH B', 'PULL B', 'LEGS B', 'PUSH A']);
    logLift('2026-10-20', 'Incline DB Press', sets(45, [12, 12]), 'PUSH A');
    run(`workouts['2026-10-21_lift'] = { date:'2026-10-21', type:'lift', session:'PULL A', skipped:true, skipReason:'No time', exercises:[] }`);
    assert.deepStrictEqual(plan(), base, 'a skipped Wednesday does not move PULL A to Friday');
    run(`workouts['2026-10-23_lift'] = { date:'2026-10-23', type:'lift', session:'LEGS A', skipped:true, skipReason:'Sick or injured', exercises:[] }`);
    assert.deepStrictEqual(plan(), base, 'skipping today changes nothing ahead');
    run(`workouts['2026-10-26_lift'] = { date:'2026-10-26', type:'lift', session:'LEGS B', exercises:[{ name:'Back Squat', planned:'Back Squat', skipped:false, sets:[{ w:135, r:5 }] }] }`);
    run("NOW = '2026-10-27'"); assert.deepStrictEqual(plan(), base, 'a session done by hand on an off day does not move the plan');
    run("NOW = '2026-10-20'"); logLift('2026-10-13', 'Incline DB Press', sets(45, [12]), 'LEGS B');
    assert.strictEqual(info('2026-10-20').session, 'PUSH A', 'sessions before Day 1 do not count');
  } finally { clearLogs(); run('trainDays = null; NOW = null'); }
});
check('Without a training-days setting the original 7-day cycle applies', () => {
  clearLogs(); assert.deepStrictEqual(['2026-10-20', '2026-10-26', '2026-10-27'].map(k => info(k).session), ['PUSH A', 'REST', 'PUSH A']);
});

console.log('Plan tables');
const SESS = ['PUSH A', 'PULL A', 'LEGS A', 'PUSH B', 'PULL B', 'LEGS B'];
check('Every exercise has sets, rep range, rest and a cue in every week', () => {
  for (let w = 1; w <= 28; w++) for (const s of SESS) {
    rows(s, weekStart(w)).forEach(r => { assert.ok(+r[2] >= 1, `${s} w${w} ${r[0]} sets`); assert.ok(/\d/.test(r[3]), `${r[0]} reps`); assert.ok(r[4], `${r[0]} rest`); assert.ok(r[5], `${r[0]} cue`); });
    run(`coreRows(${J(s)}, ${J(weekStart(w))})`).forEach(r => assert.ok(+r[1] >= 1 && r[2]));
    const c = run(`cardioPlan(${J(s)}, ${J(weekStart(w))})`); assert.ok(c.duration > 0 && c.note);
  }
});
check('Phase 1 tables match the plan (set counts)', () => {
  const want = { 'PUSH A': [4, 4, 3, 3, 3, 3, 2], 'PULL A': [4, 4, 3, 3, 3, 3, 3], 'LEGS A': [4, 3, 3, 4, 3, 4, 3], 'PUSH B': [5, 4, 3, 3, 3], 'PULL B': [4, 4, 4, 3, 3], 'LEGS B': [5, 3, 4, 3, 3] };
  for (const s of SESS) assert.deepStrictEqual(rows(s, '2026-10-20').map(r => +r[2]), want[s], s);
});
check('Phase 1 strength primaries run at RIR 2 (clean 5, no grinding)', () => {
  assert.strictEqual(rows('PUSH B', '2026-10-24')[0][1], 'RIR 2');
});
check('Phase 2: +1 set on the first two compounds per hypertrophy day, supersets begin', () => {
  const k = weekStart(9);
  assert.deepStrictEqual(rows('PUSH A', k).map(r => +r[2]), [5, 4, 3, 4, 3, 3, 2]);
  assert.deepStrictEqual(rows('PULL A', k).map(r => +r[2]), [5, 5, 3, 3, 3, 3, 3]);
  assert.deepStrictEqual(rows('LEGS A', k).map(r => +r[2]), [5, 4, 3, 4, 3, 4, 3]);
  assert.deepStrictEqual(rows('PULL A', k).filter(r => r[1] === 'Superset').map(r => r[0]), ['Single-Arm DB Row', 'Cable Rear Delt Fly']);
  assert.deepStrictEqual(rows('PUSH B', k).map(r => +r[2]), [5, 4, 3, 3, 3], 'strength days unchanged');
});
check('Phase 3: rest-pause on isolations, wave loading (6 sets) on primary compounds, Phase 2 volume kept', () => {
  const k = weekStart(16);
  rows('PUSH A', k).forEach(r => assert.strictEqual(r[1] === 'Rest-Pause', r[6] === 'I', r[0]));
  assert.deepStrictEqual(rows('PUSH A', k).map(r => +r[2]), [5, 4, 3, 4, 3, 3, 2]);
  assert.deepStrictEqual(rows('PUSH B', k).map(r => [r[1], +r[2]]), [['Wave 5/4/3', 6], ['Wave 5/4/3', 6], ['RIR 2', 3], ['RIR 2', 3], ['RIR 2', 3]]);
  assert.ok(rows('PULL B', k).slice(0, 3).every(r => r[1] === 'Wave 5/4/3' && r[2] === '6'));
});
check('Phase 4: three working sets per hypertrophy exercise, no techniques, standard strength sets', () => {
  const k = weekStart(24);
  for (const s of ['PUSH A', 'PULL A', 'LEGS A']) rows(s, k).forEach(r => { assert.ok(+r[2] <= 3, r[0]); assert.ok(!['Rest-Pause', 'Superset', 'Wave 5/4/3'].includes(r[1]), r[0]); });
  assert.deepStrictEqual(rows('PUSH B', k).map(r => +r[2]), [5, 4, 3, 3, 3]);
});
check('Phase techniques never leak outside their weeks', () => {
  for (let w = 1; w <= 28; w++) {
    const ph = info(weekStart(w)).phase.n, dl = info(weekStart(w)).deload;
    const all = SESS.flatMap(s => rows(s, weekStart(w)));
    assert.strictEqual(all.some(r => r[1] === 'Rest-Pause'), ph === 3 && !dl, `rest-pause w${w}`);
    assert.strictEqual(all.some(r => r[1] === 'Wave 5/4/3'), ph === 3 && !dl, `wave w${w}`);
    assert.strictEqual(all.some(r => r[1] === 'Superset'), (ph === 2 || ph === 3) && !dl, `superset w${w}`);
    assert.strictEqual(all.every(r => r[1] === 'Deload'), dl, `deload flag w${w}`);
  }
});
check('Deload weeks cut sets about 40% (5→3, 4→2, 3→2, 2→1) in every phase', () => {
  const cut = { 6: 4, 5: 3, 4: 2, 3: 2, 2: 1 };
  const base = run('LIFTING');
  for (const w of [8, 13, 18, 23, 28]) {
    const ph = info(weekStart(w)).phase.n;
    for (const s of SESS) {
      let compounds = 0;
      rows(s, weekStart(w)).forEach((r, i) => {
        const [, , sets, , , , kind] = base[s][i];
        let n = +sets;
        if (!/B$/.test(s)) { if ((ph === 2 || ph === 3) && kind === 'C' && compounds++ < 2) n += 1; if (ph === 4) n = Math.min(n, 3); }
        assert.strictEqual(+r[2], cut[n], `${s} week ${w} ${r[0]}: ${n} sets should become ${cut[n]}`);
        assert.strictEqual(r[1], 'Deload');
      });
    }
  }
});
check('Deload weeks cut HIIT rounds, Zone 2 minutes and core sets about 40%', () => {
  const dl = weekStart(8), n = weekStart(7);
  assert.strictEqual(run(`cardioPlan('PUSH A', ${J(dl)})`).rounds, 6);
  assert.strictEqual(run(`cardioPlan('LEGS A', ${J(dl)})`).duration, 18);
  assert.strictEqual(run(`cardioPlan('PUSH B', ${J(dl)})`).duration, 15);
  run(`coreRows('PUSH A', ${J(dl)})`).forEach(r => assert.strictEqual(r[1], '2'));
  run(`coreRows('PUSH A', ${J(n)})`).forEach(r => assert.strictEqual(r[1], '3'));
});
check('Cardio by phase: HIIT rounds, Zone 2 minutes', () => {
  const c = (s, w) => run(`cardioPlan(${J(s)}, ${J(weekStart(w))})`);
  assert.deepStrictEqual([c('PUSH A', 2).type, c('PUSH A', 2).rounds, c('PUSH A', 2).maxRounds, c('PUSH A', 2).protocol], ['HIIT', 10, 10, '30 sec on / 30 sec off']);
  assert.strictEqual(c('PULL A', 2).protocol, '40 sec on / 20 sec off');
  assert.strictEqual(c('PUSH A', 9).maxRounds, 12); assert.strictEqual(c('PUSH A', 16).maxRounds, 12);
  assert.strictEqual(c('PULL A', 9).maxRounds, 10); assert.strictEqual(c('PUSH A', 24).maxRounds, 10);
  assert.deepStrictEqual([c('LEGS A', 2).duration, c('LEGS A', 9).duration, c('LEGS A', 16).duration, c('LEGS A', 24).duration], [30, 30, 35, 30]);
  assert.deepStrictEqual([c('PUSH B', 2).duration, c('PUSH B', 16).duration, c('PUSH B', 24).duration], [25, 25, 30]);
});
check('Core circuits match the plan', () => {
  const names = s => run(`coreRows(${J(s)}, '2026-10-20')`).map(r => r[0]);
  assert.deepStrictEqual(names('PUSH A'), ['Cable Crunch', 'Hanging Leg Raise', 'Serratus Punch (cable)', 'Plank w/ Shoulder Tap']);
  assert.deepStrictEqual(names('PULL B'), ['Landmine Rotation', 'Cable Woodchop', 'Side Plank w/ Hip Dip', 'Pallof Press']);
  assert.deepStrictEqual(names('LEGS B'), ['Hanging Tuck-to-Straight Leg Raise', 'Ab Wheel', 'Dead Bug', 'Dragon Flag Negative']);
});

console.log('Progression');
const rec = (name, p, session, k) => run(`liftRec(${J(name)}, ${J(p)}, ${J(session)}, ${J(k)})`);
const ROW = ['Barbell Bent-Over Row', 'RIR 1', '4', '6–8', '2–3 min'];
check('Example: Row 135×8 ×4 (range 6–8) predicts 140 × 4 sets at 8, 8, 7, 6', () => {
  clearLogs(); logLift('2026-10-28', ROW[0], sets(135, [8, 8, 8, 8]));
  const r = rec(ROW[0], ROW, 'PULL B', '2026-11-04');
  assert.deepStrictEqual(r.targets, [{ w: 140, r: 8 }, { w: 140, r: 8 }, { w: 140, r: 7 }, { w: 140, r: 6 }]);
  assert.strictEqual(r.status.cls, 'up');
});
check('A lift on two days progresses from the last time you did THAT day (falls back to any day when that day has no history)', () => {
  const LAT_A = ['Cable Lateral Raise', 'RIR 0–1', '4', '12–15', '60–90 sec'], LAT_P = ['Cable Lateral Raise', 'RIR 0–1', '3', '15–20', '60–90 sec'];
  clearLogs();
  logLift('2026-10-27', LAT_A[0], sets(25, [15, 15, 15, 15]), 'PUSH A');   // heavier, 12-15 day: all at the top
  logLift('2026-10-29', LAT_P[0], sets(12.5, [18, 17, 16]), 'PULL A');       // lighter, 15-20 day, done more recently
  const a = rec(LAT_A[0], LAT_A, 'PUSH A', '2026-11-03'), p = rec(LAT_P[0], LAT_P, 'PULL A', '2026-11-05');
  assert.deepStrictEqual([...new Set(a.targets.map(t => t.w))], [30], 'PUSH A adds 5 lb to its own 25 lb, not the 12.5 lb from PULL A');
  assert.strictEqual(a.last.date, '2026-10-27');
  assert.deepStrictEqual(p.targets.map(t => [t.w, t.r]), [[12.5, 19], [12.5, 18], [12.5, 17]], 'PULL A builds reps from its own 12.5 lb');
  assert.strictEqual(rec(LAT_P[0], LAT_P, 'PUSH B', '2026-11-05').last.date, '2026-10-29', 'a day with no history uses the latest of any day');
  run(`workouts['2026-10-29_lift'].session = 'PUSH B'`); assert.strictEqual(rec(LAT_P[0], LAT_P, 'PULL A', '2026-11-05').last.date, '2026-10-29', 'still found when the only history is another day');
});
check('Dumbbells move to the next pair on the rack, and the card says the real step', () => {
  const DB = ['Incline DB Press', 'RIR 1–2', '4', '10–15', '60–90 sec'], at = (w, reps) => { clearLogs(); logLift('2026-10-28', DB[0], sets(w, reps), 'PUSH A'); return rec(DB[0], DB, 'PUSH A', '2026-11-04'); };
  for (const [w, to] of [[20, 22.5], [27.5, 30], [30, 35], [45, 50]]) { const r = at(w, [15, 15, 15, 15]); assert.deepStrictEqual([r.targets[0].w, r.status.text, r.inc], [to, `Add ${to - w} lb`, to - w]); }
  const d = at(35, [8, 8, 8, 8]); assert.deepStrictEqual([d.targets[0].w, d.status.text], [30, 'Drop 5 lb']);
  assert.ok(/then add 2\.5 lb/.test(at(25, [12, 12, 11, 10]).why));
  const m = at(100, [15, 15, 15, 15]); assert.strictEqual(m.targets[0].w, 100, 'no heavier pair: hold');
  run(`workouts = { '2026-10-28_core':{ date:'2026-10-28', type:'core', session:'PUSH A', exercises:[{ name:'DB Side Bend', planned:'DB Side Bend', skipped:false, unit:'reps', sets:[{ v:12, w:27.5 }, { v:12, w:27.5 }, { v:12, w:27.5 }] }] } }`);
  assert.deepStrictEqual(run(`coreRec('DB Side Bend', ['DB Side Bend', '3', '8-12/side'], '2026-11-04')`).targets[0], { v:8, w:30 });
});
check('Loaded core work adds weight at the top of the range; bodyweight-only moves keep adding reps', () => {
  clearLogs();
  const core = (date, name, sets) => run(`workouts[${J(date + '_core')}] = { date:${J(date)}, type:'core', session:'PULL A', exercises:[{ name:${J(name)}, planned:${J(name)}, skipped:false, unit:'reps', sets:${J(sets)} }] }`);
  core('2026-10-28', 'Weighted Hanging Leg Raise', [{ v:12, w:10 }, { v:12, w:10 }, { v:12, w:10 }, { v:12, w:10 }]);
  const r = run(`coreRec('Weighted Hanging Leg Raise', ['Weighted Hanging Leg Raise', '4', '8-12 reps'], '2026-11-04')`);
  assert.deepStrictEqual(r.targets, [{ v:8, w:15 }, { v:8, w:15 }, { v:8, w:15 }, { v:8, w:15 }]);
  core('2026-10-28', 'Weighted Hanging Leg Raise', [{ v:12, w:null }, { v:12, w:null }, { v:12, w:null }, { v:12, w:null }]);
  assert.deepStrictEqual(run(`coreRec('Weighted Hanging Leg Raise', ['Weighted Hanging Leg Raise', '4', '8-12 reps'], '2026-11-04')`).targets[0], { v:8, w:5 }, 'bodyweight at the top of a loaded move: start with 5 lb');
  core('2026-10-28', 'Weighted Hanging Leg Raise', [{ v:10, w:10 }, { v:9, w:10 }, { v:9, w:10 }, { v:8, w:10 }]);
  assert.deepStrictEqual(run(`coreRec('Weighted Hanging Leg Raise', ['Weighted Hanging Leg Raise', '4', '8-12 reps'], '2026-11-04')`).targets.map(t => [t.w, t.v]), [[10, 11], [10, 10], [10, 10], [10, 9]], 'below the top: same weight, one more rep');
  core('2026-10-28', 'Ab Wheel', [{ v:10, w:null }, { v:10, w:null }, { v:10, w:null }]);
  assert.deepStrictEqual(run(`coreRec('Ab Wheel', ['Ab Wheel', '3', '10 reps'], '2026-11-04')`).targets[0], { v:12, w:null }, 'a bodyweight move adds reps');
});
check('Not all sets at the top: hold the weight, +1 rep per set capped at the top', () => {
  clearLogs(); logLift('2026-10-28', ROW[0], sets(135, [8, 7, 7, 6]));
  assert.deepStrictEqual(rec(ROW[0], ROW, 'PULL B', '2026-11-04').targets.map(t => [t.w, t.r]), [[135, 8], [135, 8], [135, 8], [135, 7]]);
});
check('Increments: +5 lb upper body, +10 lb lower body', () => {
  assert.strictEqual(run("liftInc('PUSH A', 'Cable Lateral Raise')"), 5);
  assert.strictEqual(run("liftInc('PULL B', 'Barbell Curl')"), 5);
  assert.strictEqual(run("liftInc('PULL B', 'Conventional Deadlift')"), 10);
  assert.strictEqual(run("liftInc('LEGS A', 'Leg Curl')"), 10);
  assert.strictEqual(run("liftInc('LEGS B', 'Deficit RDL')"), 10);
});
check('Stalled for two sessions: free weights get no 0.5 lb micro-load (not loadable); other lifts still do', () => {
  clearLogs(); logLift('2026-10-21', ROW[0], sets(135, [7, 7, 6, 6])); logLift('2026-10-28', ROW[0], sets(135, [7, 7, 6, 6]));
  const r = rec(ROW[0], ROW, 'PULL B', '2026-11-04');
  if (run(`MachineLib.loadKind(${JSON.stringify(ROW[0])})`)) { assert.strictEqual(r.micro, false); assert.ok(r.targets.every(t => t.w === 135)); }
  else { assert.strictEqual(r.micro, true); assert.deepStrictEqual(r.targets.map(t => t.w), [135.5, 135.5, 135.5, 135.5]); }
  clearLogs(); logLift('2026-10-21', 'Cable Curl', sets(40, [13, 13, 12]), 'PULL A'); logLift('2026-10-28', 'Cable Curl', sets(40, [13, 13, 12]), 'PULL A');
  const c = rec('Cable Curl', ['Cable Curl', 'RIR 0–1', '3', '12–15', '60–90 sec'], 'PULL A', '2026-11-04');
  assert.strictEqual(c.micro, true); assert.deepStrictEqual(c.targets.map(t => t.w), [40.5, 40.5, 40.5]);
});
check('All targets stay on 0.5 lb steps', () => {
  clearLogs(); logLift('2026-10-28', ROW[0], sets(135.5, [8, 8, 8, 8]));
  rec(ROW[0], ROW, 'PULL B', '2026-11-04').targets.forEach(t => assert.strictEqual((t.w * 2) % 1, 0));
});
check('Weight inputs accept 0.5 steps (whole plates on plate-number stacks)', () => {
  assert.ok(!/id="lw-[^>]*step="2\.5"/.test(html) && html.includes(`id="lw-\${i}-\${j}" data-act="set" data-i="\${i}" data-j="\${j}" data-f="w" type="number" inputmode="decimal" step="\${U === 'pl' ? 1 : 0.5}"`));
  assert.ok(!/id="cw-[^>]*step="2\.5"/.test(html) && /id="cw-[^>]*step="0\.5"/.test(html));
});
check('First session: hypertrophy aims for ~3–4 RIR; strength a clean 5 at ~2 RIR; old bests are rebuild targets', () => {
  clearLogs();
  const h = rec('Incline DB Press', ['Incline DB Press', 'RIR 1–2', '4', '10–15', '60–90 sec'], 'PUSH A', '2026-10-20');
  assert.ok(/3–4 reps in the tank/.test(h.why)); assert.strictEqual(h.last, null); assert.ok(h.targets.every(t => t.w === null && t.r === 10));
  const s = rec('Barbell Bench Press', rows('PUSH B', '2026-10-23')[0], 'PUSH B', '2026-10-23');
  assert.ok(/clean 5 reps/.test(s.why) && /200 lb/.test(s.why) && /rebuild target/.test(s.why) && /155 lb/.test(s.why));
  assert.ok(s.targets.every(t => t.r === 5));
});
check('Deload week: same weight as the prior normal week, fewer sets', () => {
  clearLogs(); logLift(weekStart(7), 'Barbell Bench Press', sets(150, [5, 5, 5, 5, 5]), 'PUSH B');
  const k = addDays(weekStart(8), 3), p = rows('PUSH B', k)[0], r = rec('Barbell Bench Press', p, 'PUSH B', k);
  assert.strictEqual(+p[2], 3); assert.deepStrictEqual(r.targets.map(t => t.w), [150, 150, 150]);
});
check('Week after a deload resumes from the last normal week (deload logs are skipped)', () => {
  clearLogs();
  const bench = ['Barbell Bench Press', 'RIR 1', '5', '3–5', '2–3 min'];
  logLift(addDays(weekStart(7), 3), bench[0], sets(150, [5, 5, 5, 5, 5]), 'PUSH B');
  logLift(addDays(weekStart(8), 3), bench[0], sets(150, [3, 3, 3]), 'PUSH B');
  const r = rec(bench[0], bench, 'PUSH B', addDays(weekStart(9), 3));
  assert.strictEqual(r.targets[0].w, 155, 'all 5 sets hit the top at 150 before the deload, so +5 lb upper body');
});
check('Wave loading (Phase 3): peak sets 5/4/3 ×2 at ascending weights', () => {
  clearLogs();
  const k = addDays(weekStart(16), 3), p = rows('PUSH B', k)[0];
  logLift(addDays(weekStart(14), 3), p[0], sets(190, [5, 5, 5, 5, 5]), 'PUSH B');
  const r = rec(p[0], p, 'PUSH B', k); // all 5 sets hit the top at 190, so the peak goes to 195 (+5 lb upper body)
  assert.deepStrictEqual(r.targets.map(t => [t.w, t.r]), [[175, 5], [185, 4], [195, 3], [175, 5], [185, 4], [195, 3]]);
});
check('Strength-day weights are not dropped in Phase 3', () => {
  clearLogs();
  const k = addDays(weekStart(19), 3), p = ['Weighted Dips', 'RIR 2', '3', '5–6', '2–3 min'];
  logLift(addDays(weekStart(17), 3), p[0], sets(45, [3, 3, 3]), 'PUSH B');
  const r = rec(p[0], p, 'PUSH B', k);
  assert.ok(r.targets.every(t => t.w === 45)); assert.strictEqual(r.status.cls, 'build');
});
check('Weights drop when stuck below the bracket outside the Lean/Peak strength days', () => {
  clearLogs();
  const k = addDays(weekStart(3), 0), p = ['Incline DB Press', 'RIR 1–2', '4', '10–15', '60–90 sec'];
  logLift(addDays(weekStart(2), 0), p[0], sets(60, [8, 8, 8, 8]), 'PUSH A');
  assert.ok(rec(p[0], p, 'PUSH A', k).targets.every(t => t.w === 55));
});
check('HIIT progression: +1 round per session up to the phase cap', () => {
  clearLogs();
  const w = (date, rounds) => run(`workouts[${J(date + '_cardio')}] = { date:${J(date)}, type:'cardio', session:'PUSH A', exercises:[{ planned:'HIIT', name:'HIIT', skipped:false, duration:15, rounds:${rounds} }] };`);
  w(weekStart(8), 10); assert.strictEqual(run(`cardioRec('PUSH A', ${J(weekStart(9))})`).rounds, 11);
  w(weekStart(9), 12); assert.strictEqual(run(`cardioRec('PUSH A', ${J(weekStart(11))})`).rounds, 12);
  assert.strictEqual(run(`cardioRec('PUSH A', ${J(weekStart(24))})`).rounds, 10);
});

console.log('Readiness check-in');
const checkin = (k, sleep, soreness, energy) => run(`fatigueLog[${J(k)}] = { sleep:${sleep}, soreness:${soreness}, energy:${energy}, done:true }`);
check('Low readiness (avg 2 or below): today\'s weights drop 10%, rounded to 2.5 lb', () => {
  clearLogs(); run('fatigueLog = {}'); logLift('2026-10-28', ROW[0], sets(135, [7, 7, 6, 6]));
  checkin('2026-11-04', 2, 4, 2); // soreness 4 counts as 2, so the average is 2
  const r = rec(ROW[0], ROW, 'PULL B', '2026-11-04');
  assert.strictEqual(r.fatigue, 'low'); assert.ok(r.targets.every(t => t.w === 122.5), J(r.targets));
});
check('High readiness (avg 4+): weights unchanged, push note added', () => {
  clearLogs(); run('fatigueLog = {}'); logLift('2026-10-28', ROW[0], sets(135, [7, 7, 6, 6]));
  checkin('2026-11-04', 5, 1, 4);
  const r = rec(ROW[0], ROW, 'PULL B', '2026-11-04');
  assert.strictEqual(r.fatigue, 'high'); assert.ok(r.targets.every(t => t.w === 135)); assert.ok(/push for the top/.test(r.why));
});
check('Soreness counts against readiness (5 = very sore)', () => {
  run('fatigueLog = {}'); checkin('2026-11-04', 3, 5, 2); // (3 + 1 + 2) / 3 = 2
  assert.strictEqual(run("readiness('2026-11-04').low"), true);
  checkin('2026-11-04', 3, 1, 2); // (3 + 5 + 2) / 3 = 3.3
  assert.strictEqual(run("readiness('2026-11-04').low"), false);
});
check('No check-in: targets unchanged', () => {
  clearLogs(); run('fatigueLog = {}'); logLift('2026-10-28', ROW[0], sets(135, [7, 7, 6, 6]));
  const r = rec(ROW[0], ROW, 'PULL B', '2026-11-04');
  assert.strictEqual(r.fatigue, undefined); assert.ok(r.targets.every(t => t.w === 135));
});
check('A low-readiness session is ignored when setting the next targets', () => {
  clearLogs(); run('fatigueLog = {}');
  logLift('2026-10-28', ROW[0], sets(135, [8, 8, 8, 8]));
  checkin('2026-11-04', 1, 5, 1); logLift('2026-11-04', ROW[0], sets(122.5, [8, 8, 8, 8]));
  const r = rec(ROW[0], ROW, 'PULL B', '2026-11-11');
  assert.deepStrictEqual(r.targets.map(t => t.w), [140, 140, 140, 140]);
  run('fatigueLog = {}');
});

console.log('Lifting banner');
const banner = k => run(`phaseBanner(${J(k)})`);
check('Banner shows week, phase and name, with the next deload', () => {
  const b = banner(weekStart(1));
  assert.ok(/Week 1 of 28 · Phase 1 Reclaim/.test(b) && /Next deload: week 8/.test(b) && /Dec 8 to Dec 14/.test(b) && /65–70% 1RM/.test(b), b);
  assert.ok(/Week 9 of 28 · Phase 2 Build/.test(banner(weekStart(9))) && /Next deload: week 13 \(Jan 12 to Jan 18\)/.test(banner(weekStart(9))));
  assert.ok(/Phase 3 Lean/.test(banner(weekStart(16))) && /Rest-pause/.test(banner(weekStart(16))) && /wave loading/.test(banner(weekStart(16))));
  assert.ok(/Week 24 of 28 · Phase 4 Peak/.test(banner(weekStart(24))) && /Next deload: week 28 \(Apr 27 to May 3\)/.test(banner(weekStart(24))));
});
check('Deload weeks are flagged in the banner and styled as deloads', () => {
  for (const w of [8, 13, 18, 23, 28]) { const b = banner(weekStart(w)); assert.ok(/class="phase deload"/.test(b) && /Deload week/.test(b) && !/Next deload/.test(b), 'week ' + w); }
  assert.ok(!/class="phase deload"/.test(banner(weekStart(5))) && !/class="phase deload"/.test(banner(weekStart(9))));
});
check('Core and Cardio banners show the same week/phase title and next deload', () => {
  for (const type of ['core', 'cardio']) {
    const b = run(`phaseBanner(${J(weekStart(9))}, ${J(type)})`);
    assert.ok(/Week 9 of 28 · Phase 2 Build/.test(b) && /Next deload: week 13 \(Jan 12 to Jan 18\)/.test(b), type + ': ' + b);
    assert.ok(!/Intensity:/.test(b) && !/1RM/.test(b), type + ' should not show lifting intensity');
  }
});
check('Cardio banner numbers match the cardio plan in every phase', () => {
  const cb = w => run(`phaseBanner(${J(weekStart(w))}, 'cardio')`), cp = (s, w) => run(`cardioPlan(${J(s)}, ${J(weekStart(w))})`);
  assert.ok(/10 rounds/.test(cb(2)) && cp('PUSH A', 2).maxRounds === 10 && cp('LEGS A', 2).duration === 30 && cp('PUSH B', 2).duration === 25 && /25–30 minutes/.test(cb(2)));
  assert.ok(/12 rounds on Push A/.test(cb(9)) && cp('PUSH A', 9).maxRounds === 12 && cp('PULL A', 9).maxRounds === 10);
  assert.ok(/35 minutes/.test(cb(16)) && cp('LEGS A', 16).duration === 35 && cp('PUSH A', 16).maxRounds === 12);
  assert.ok(/10 rounds/.test(cb(24)) && /30 minutes/.test(cb(24)) && cp('LEGS A', 24).duration === 30 && cp('PUSH B', 24).duration === 30 && cp('PUSH A', 24).maxRounds === 10);
});
check('Deload banners on Core and Cardio match the deload numbers', () => {
  const dl = weekStart(8);
  assert.ok(/class="phase deload"/.test(run(`phaseBanner(${J(dl)}, 'core')`)) && /2 per exercise/.test(run(`phaseBanner(${J(dl)}, 'core')`)));
  assert.ok(run(`coreRows('PUSH A', ${J(dl)})`).every(r => r[1] === '2'));
  const c = run(`phaseBanner(${J(dl)}, 'cardio')`);
  assert.ok(/class="phase deload"/.test(c) && /6 rounds/.test(c) && /18 minutes/.test(c));
  assert.strictEqual(run(`cardioPlan('PUSH A', ${J(dl)})`).rounds, 6); assert.strictEqual(run(`cardioPlan('LEGS A', ${J(dl)})`).duration, 18);
});
check('A pull-forward deload is a deload week and restarts the 5-week count', () => {
  const sched = () => run('[...deloadWeeks()].sort((a, b) => a - b)');
  assert.deepStrictEqual(sched(), [8, 13, 18, 23, 28]);
  run(`applyProgram(Object.assign(JSON.parse(JSON.stringify(ProgramLib.BUILTIN)), { deloadWeeks: [${J(weekStart(5))}] }))`);
  assert.deepStrictEqual(sched(), [5, 10, 15, 20, 25]);
  assert.strictEqual(info(weekStart(5)).deload, true); assert.strictEqual(info(weekStart(8)).deload, false);
  assert.ok(/Next deload: week 10/.test(banner(weekStart(9))));
  run(`applyProgram(Object.assign(JSON.parse(JSON.stringify(ProgramLib.BUILTIN)), { deloadWeeks: [${J(weekStart(8))}] }))`);
  assert.deepStrictEqual(sched(), [8, 13, 18, 23, 28], 'a pull-forward onto a scheduled deload changes nothing');
  run('applyProgram(ProgramLib.BUILTIN)');
});
check('After the last deload there is no "next deload" line', () => assert.ok(!/Next deload/.test(banner(weekStart(28)))));
check('No banner outside the program (before Day 1 or after week 28)', () => {
  assert.strictEqual(banner(D(-1)), ''); assert.strictEqual(banner(D(196)), '');
});
check('Obsolete code is gone (calibration, MACHINES, unused tab key, newfile.js)', () => {
  assert.ok(!/CAL_WEEKS|isDeloadWeek|const MACHINES|derek-tc-tab/.test(html));
  assert.ok(!fs.existsSync(path.join(__dirname, '..', 'newfile.js')));
  assert.ok(!('main' in JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'))));
});

console.log('HIIT detail fields');
check('Protocol seconds come from the plan text, for both HIIT sessions', () => {
  assert.deepStrictEqual(run(`protocolSecs(CARDIO['PUSH A'].protocol)`), { work: 30, rest: 30 });
  assert.deepStrictEqual(run(`protocolSecs(CARDIO['PULL A'].protocol)`), { work: 40, rest: 20 });
  assert.strictEqual(run(`protocolSecs('Zone 2')`), null); assert.strictEqual(run('protocolSecs(undefined)'), null);
});
check('Warning when HIIT rounds exceed 16 or Zone 2 passes 60 minutes (and only then)', () => {
  const w = ex => run(`cardioWarnings(${J(ex)})`).map(x => x.code);
  assert.deepStrictEqual(w({ planned: 'HIIT', rounds: 16 }), []); assert.deepStrictEqual(w({ planned: 'HIIT', rounds: 17 }), ['hiit-rounds']);
  assert.deepStrictEqual(w({ planned: 'Zone 2', duration: 60 }), []); assert.deepStrictEqual(w({ planned: 'Zone 2', duration: 61 }), ['z2-duration']);
  assert.deepStrictEqual(w({ planned: 'Zone 2', rounds: 40, duration: 30 }), [], 'rounds only matter for HIIT');
  assert.deepStrictEqual(w({ planned: 'HIIT', duration: 90, rounds: 10 }), [], 'duration only matters for Zone 2');
  assert.deepStrictEqual(w({ planned: 'HIIT', rounds: 20, skipped: true }), [], 'skipped sessions are not flagged');
  assert.deepStrictEqual(w({ planned: 'HIIT' }), []); assert.deepStrictEqual(w(undefined), []);
  assert.ok(/17 HIIT rounds is more than 16/.test(run(`cardioWarnings({ planned: 'HIIT', rounds: 17 })[0].msg`)));
});
const hx = (date, machine, work, rest, watts, extra = {}) => ({ date, ex: { planned: 'HIIT', machine, workSec: work, restSec: rest, avgWatts: watts, ...extra } });
check('Watts series: only sessions with watts, oldest first, one setup per machine and work:rest protocol', () => {
  const s = run(`hiitSeries(${J([hx('2026-10-27', 'Rower', 30, 30, 190), hx('2026-10-21', 'Rower', 30, 30, 180), { date: '2026-10-22', ex: { planned: 'HIIT', machine: 'Rower', rounds: 10 } }, { date: '2026-10-23', ex: { planned: 'Zone 2', avgWatts: 99 } }, hx('2026-10-24', 'Rower', 30, 30, 0), hx('2026-10-25', 'Rower', 30, 30, 200, { skipped: true })])})`);
  assert.deepStrictEqual(s.points.map(p => [p.date, p.watts]), [['2026-10-21', 180], ['2026-10-27', 190]]);
  assert.deepStrictEqual(s.combos.map(c => [c.label, c.count]), [['Rower · 30:30', 2]]); assert.deepStrictEqual(s.resets, []);
});
check('A change of machine or protocol is a baseline reset; changing back is another', () => {
  const s = run(`hiitSeries(${J([hx('2026-10-21', 'Rower', 30, 30, 180), hx('2026-10-28', 'Rower', 30, 30, 185), hx('2026-11-04', 'Treadmill', 30, 30, 150), hx('2026-11-11', 'Treadmill', 40, 20, 155), hx('2026-11-18', 'Rower', 30, 30, 190)])})`);
  assert.deepStrictEqual(s.resets.map(r => [r.date, r.from, r.to]), [['2026-11-04', 'Rower · 30:30', 'Treadmill · 30:30'], ['2026-11-11', 'Treadmill · 30:30', 'Treadmill · 40:20'], ['2026-11-18', 'Treadmill · 40:20', 'Rower · 30:30']]);
  assert.deepStrictEqual(s.combos.map(c => [c.label, c.count]), [['Rower · 30:30', 3], ['Treadmill · 30:30', 1], ['Treadmill · 40:20', 1]]);
  assert.strictEqual(s.latestKey, 'Rower|30:30');
});
check('Old or incomplete records still group (unknown machine or protocol shows as ?)', () => {
  const s = run(`hiitSeries(${J([{ date: '2026-10-21', ex: { planned: 'HIIT', avgWatts: 170 } }, hx('2026-10-28', 'Rower', 30, 30, 180)])})`);
  assert.deepStrictEqual(s.points.map(p => p.label), ['Unknown machine · ?:?', 'Rower · 30:30']); assert.strictEqual(s.resets.length, 1);
});
check('CSV: the four new columns are appended after the existing ones with the exact names', () => {
  assert.ok(/'PR','Work \(s\)','Rest \(s\)','Avg Watts','HR Recovery 60s','Workout Skipped','Skip Reason','Ref Weight \(lb\)','Ref Machine','Started At','Set Logged At','Rest Before Set \(s\)','Submitted At','Run Step','Run Result','Active Calories'\];/.test(html), 'CSV_HEAD ends with the newer columns, in order');
  assert.ok(/'Muscle Group','e1RM \(lb\)','PR'/.test(html), 'existing columns unchanged');
});

console.log('Run/walk build-up');
const withRuns = fn => {
  run(`{ const p = JSON.parse(JSON.stringify(ProgramLib.DEFAULT)); p.cardio.sessions['PULL A'] = { type:'Zone 2', machine:'Outdoor Run', alternatives:['Treadmill'], durationMin:30, hrLow:136, hrHigh:148 }; applyProgram(p); workouts = {}; }`);
  try { fn(); } finally { run('applyProgram(ProgramLib.DEFAULT); workouts = {};'); }
};
const logRun = (d, r, extra = {}) => run(`workouts[${J(d + '_cardio')}] = ${J({ date: d, type: 'cardio', session: 'PULL A', exercises: [{ planned: 'Zone 2', name: 'Zone 2', machine: 'Treadmill', skipped: false, duration: 29, runResult: r, ...extra }] })}`);
const RP = k => run(`runProgress(${J(k)})`), CP = k => run(`cardioPlan('PULL A', ${J(k)})`);
check('A run session starts at step 1; two finished runs move up; other cardio does not count', () => withRuns(() => {
  const c = CP('2026-10-21'); assert.strictEqual(c.runPlan.text, '6 × (2 min run, 2 min walk)'); assert.strictEqual(c.duration, 29);
  logRun('2026-10-21', 'done'); logRun('2026-10-22', undefined); logRun('2026-10-23', 'done', { skipped: true }); logRun('2026-10-24', 'done', { machine: 'Stationary Bike' });
  assert.deepStrictEqual([RP('2026-10-25').step, RP('2026-10-25').clean], [1, 1]);
  logRun('2026-10-25', 'done'); assert.deepStrictEqual([RP('2026-10-28').step, RP('2026-10-28').clean], [2, 0]);
  assert.strictEqual(RP('2026-10-25').step, 1, 'only earlier runs count');
}));
check('A short run repeats the step, pain drops back, two weeks off drops back', () => withRuns(() => {
  ['2026-10-21', '2026-10-25', '2026-10-29', '2026-11-02'].forEach(d => logRun(d, 'done')); assert.strictEqual(RP('2026-11-03').step, 3);
  logRun('2026-11-04', 'done'); logRun('2026-11-06', 'short'); assert.deepStrictEqual([RP('2026-11-07').step, RP('2026-11-07').clean], [3, 0]);
  assert.strictEqual(RP('2026-11-19').step, 3); assert.deepStrictEqual([RP('2026-11-20').step, RP('2026-11-20').eased], [2, true]);
  assert.strictEqual(RP('2027-03-01').step, 1, 'never below step 1');
  logRun('2026-11-08', 'pain'); assert.strictEqual(RP('2026-11-09').step, 2); assert.ok(/pain/.test(run(`cardioRec('PULL A', '2026-11-09')`).why));
}));
check('The last step is 30 minutes without walking; after it the plan sets the minutes; other sessions keep their cardio', () => withRuns(() => {
  for (let i = 0; i < 16; i++) logRun(addDays('2026-10-21', i), 'done');
  const k = '2026-11-06'; assert.strictEqual(CP(k).runPlan.text, '30 min run, no walking'); assert.ok(!RP(k).base);
  logRun('2026-11-06', 'done'); logRun('2026-11-07', 'done'); assert.ok(RP('2026-11-08').base);
  run(`{ const p = JSON.parse(JSON.stringify(PROGRAM)); p.cardio.sessions['PULL A'].durationMin = 40; applyProgram(p); }`);
  assert.strictEqual(CP('2026-11-08').runPlan.text, '40 min run, no walking');
  assert.ok(!run(`cardioPlan('LEGS A', '2026-11-08')`).runPlan);
}));
check('Deload weeks shorten the run and do not move the step', () => withRuns(() => {
  const dl = weekStart([...run('[...deloadWeeks()]')][0]); const c = CP(dl); assert.strictEqual(c.runPlan.text, '4 × (2 min run, 2 min walk)');
  logRun(dl, 'done'); logRun(addDays(dl, 1), 'done'); assert.strictEqual(RP(addDays(dl, 2)).step, 1);
}));

console.log('Progress ranges');
const RB = (r, t) => run(`rangeBounds(${J(r)}, ${J(t)})`);
const RO = (d, t) => run(`rangeOptions(${J(d)}, ${J(t)})`);
check('Month to date and year to date run from the 1st to today', () => {
  assert.deepStrictEqual(RB('mtd', '2026-10-09'), { lo: '2026-10-01', hi: '2026-10-09' });
  assert.deepStrictEqual(RB('ytd', '2027-03-15'), { lo: '2027-01-01', hi: '2027-03-15' });
});
check('A chosen month runs from its 1st to today ("since then")', () => {
  assert.deepStrictEqual(RB('m:2026-09', '2026-10-09'), { lo: '2026-09-01', hi: '2026-10-09' });
  assert.deepStrictEqual(RB('m:2026-10', '2026-10-09'), { lo: '2026-10-01', hi: '2026-10-09' });
});
check('A previous year is that whole calendar year', () => {
  assert.deepStrictEqual(RB('y:2026', '2027-03-15'), { lo: '2026-01-01', hi: '2026-12-31' });
  assert.deepStrictEqual(RB('y:2027', '2027-03-15'), { lo: '2027-01-01', hi: '2027-03-15' });
});
check('Bad or future ranges fall back to month to date', () => {
  for (const r of ['', undefined, 'junk', '4w', 'm:2099-01', 'y:2099']) assert.deepStrictEqual(RB(r, '2026-10-09'), { lo: '2026-10-01', hi: '2026-10-09' }, String(r));
});
check('Month list: every month from the first data through now, newest first', () => {
  const o = RO(['2026-09-26', '2026-10-03'], '2026-10-09');
  assert.deepStrictEqual(o.months.map(m => m.label), ['October 2026', 'September 2026']);
  assert.deepStrictEqual(o.months.map(m => m.value), ['m:2026-10', 'm:2026-09']);
  assert.deepStrictEqual(o.years, []);
  const p = RO(['2026-11-20'], '2027-02-03');
  assert.deepStrictEqual(p.months.map(m => m.label), ['February 2027', 'January 2027', 'December 2026', 'November 2026']);
});
check('Year list: only earlier years that have data', () => {
  const o = RO(['2025-02-01', '2026-10-03', '2027-01-04'], '2027-03-01');
  assert.deepStrictEqual(o.years, [{ value: 'y:2026', label: '2026' }, { value: 'y:2025', label: '2025' }]);
  assert.deepStrictEqual(RO([], '2026-10-09').months.map(m => m.label), ['October 2026']);
});
check('Progress is the first tab and the default on open', () => {
  assert.ok(html.indexOf('data-tab="progress"') < html.indexOf('data-tab="lift"'));
  assert.ok(/\nlet tab = 'progress';/.test(html));
});

console.log('Custom workouts');
vm.runInContext(html.match(/^const restSecs = .*$/m)[0], ctx); // lives with the rest timer, below the part loaded here
const custom = (k, src) => run(`customs[${J(k)}] = { ...cleanCustom({ date:${J(k)}, from:'', lift:[], core:[], cardio:null, ...${src} }), at:'t1' }; customs[${J(k)}]`);
const clearCustom = () => run('customs = {}; drafts = {}; workouts = {}; sessOverride = {}');
check('A copy of every session carries its lifts, core and cardio; the day becomes CUSTOM', () => {
  const k = D(6); assert.strictEqual(run(`sessionFor(${J(k)})`), 'REST');
  for (const s of run('SESSIONS')) {
    const c = custom(k, `copyCustom(${J(s)}, ${J(k)})`);
    assert.deepStrictEqual(rows('CUSTOM', k).map(r => [r[0], r[3]]), run(`LIFTING[${J(s)}]`).map(r => [r[0], r[3]]), s);
    assert.deepStrictEqual(run(`coreRows('CUSTOM', ${J(k)})`).map(r => [r[0], r[1]]), run(`CORE[${J(s)}]`).map(r => [r[0], r[1]]), s);
    assert.deepStrictEqual(run(`coreRows('CUSTOM', ${J(k)}).map(r => coreSpec(r[2]))`), run(`CORE[${J(s)}].map(r => coreSpec(r[2]))`), s);
    assert.strictEqual(run(`cardioPlan('CUSTOM', ${J(k)})`).type, run(`CARDIO[${J(s)}]`).type, s);
    assert.ok(c.lift.every(e => e.src === s));
  }
  assert.strictEqual(run(`sessionFor(${J(k)})`), 'CUSTOM');
  assert.strictEqual(run(`sessionFor(${J(D(5))})`), 'LEGS B');
  clearCustom();
});
check('Copied lifts take targets from the session they came from, and logging them does not move that session', () => {
  const k = D(6), name = run("LIFTING['PULL B'][0][0]");
  logLift(D(4), name, sets(200, [3, 3, 3, 3]));
  custom(k, `copyCustom('PULL B', ${J(k)})`);
  const own = run(`liftRec(${J(name)}, liftRows('CUSTOM', ${J(k)})[0], 'CUSTOM', ${J(k)})`), plan = run(`liftRec(${J(name)}, liftRows('PULL B', ${J(k)})[0], 'PULL B', ${J(k)})`);
  assert.deepStrictEqual(own.targets, plan.targets); assert.strictEqual(own.targets[0].w, 200);
  const next = D(11), before = run(`liftRec(${J(name)}, liftRows('PULL B', ${J(next)})[0], 'PULL B', ${J(next)})`).targets;
  logLift(k, name, sets(100, [12, 12]), 'CUSTOM');
  assert.deepStrictEqual(run(`liftRec(${J(name)}, liftRows('PULL B', ${J(next)})[0], 'PULL B', ${J(next)})`).targets, before);
  clearCustom();
});
check('From scratch: typed numbers are used as they are, also in a deload week, and out-of-range ones are fixed', () => {
  const k = addDays(weekStart(8), 6); assert.strictEqual(info(k).deload, true);
  custom(k, `{ lift:[{ ...newLift('My Odd Lift', ${J(k)}), sets:5, lo:12, hi:6 }], core:[newCore('Plank Test', ${J(k)})], cardio:{ type:'HIIT', machine:'Rower', duration:null, rounds:12, workSec:20, restSec:40 } }`);
  assert.deepStrictEqual(rows('CUSTOM', k)[0].slice(0, 5), ['My Odd Lift', 'RIR 1–2', '5', '6–12', '90 sec']);
  assert.strictEqual(run(`coreRows('CUSTOM', ${J(k)})`)[0][2], '30–45 sec');
  const c = run(`cardioPlan('CUSTOM', ${J(k)})`), r = run(`cardioRec('CUSTOM', ${J(k)})`);
  assert.deepStrictEqual([c.rounds, c.recommended, r.rounds, r.duration], [12, 'Rower', 12, 17]);
  assert.deepStrictEqual(run(`protocolSecs(cardioPlan('CUSTOM', ${J(k)}).protocol)`), { work: 20, rest: 40 });
  clearCustom();
});
check('A custom outdoor run follows the run/walk steps', () => {
  const k = D(6); custom(k, `{ cardio:{ type:'Zone 2', machine:'Outdoor Run', duration:30, rounds:8, workSec:30, restSec:30 } }`);
  assert.strictEqual(run(`cardioPlan('CUSTOM', ${J(k)})`).runPlan.step, 1);
  assert.strictEqual(run(`cardioPlan('CUSTOM', ${J(k)})`).recommended, 'Outdoor Run');
  clearCustom();
});
check('Editing keeps typed sets, adds blank ones and drops only blank ones', () => {
  const k = D(6); custom(k, `{ lift:[newLift('A', ${J(k)}), newLift('B', ${J(k)})] }`);
  run(`globalThis.old = buildDraft('lift', ${J(k)}, 'CUSTOM'); old.notes = 'n'; old.exercises[0].sets[0] = { w:50, r:10 };`);
  custom(k, `{ lift:[{ ...newLift('C', ${J(k)}) }, { ...newLift('A', ${J(k)}), sets:4 }] }`);
  let d = run(`mergeDraft(old, buildDraft('lift', ${J(k)}, 'CUSTOM'))`);
  assert.deepStrictEqual(d.exercises.map(e => [e.name, e.sets.length]), [['C', 3], ['A', 4]]);
  assert.deepStrictEqual([d.exercises[1].sets[0], d.notes], [{ w: 50, r: 10 }, 'n']);
  custom(k, `{ lift:[{ ...newLift('A', ${J(k)}), sets:1 }] }`);
  d = run(`mergeDraft(old, buildDraft('lift', ${J(k)}, 'CUSTOM'))`);
  assert.deepStrictEqual(d.exercises[0].sets, [{ w: 50, r: 10 }]);
  clearCustom();
});
check('A logged custom workout still opens when its plan has not synced', () => {
  const k = D(6); logLift(k, 'My Odd Lift', sets(50, [10, 10]), 'CUSTOM');
  assert.strictEqual(run(`sessionFor(${J(k)})`), 'CUSTOM');
  assert.strictEqual(rows('CUSTOM', k)[0][0], 'My Odd Lift');
  assert.strictEqual(run(`cardioPlan('CUSTOM', ${J(k)})`), undefined);
  clearCustom();
});

console.log('Milestones');
check('Milestone table matches the plan', () => {
  assert.deepStrictEqual(run('MILESTONES').map(m => [m['Barbell Bench Press'], m['Back Squat'], m['Conventional Deadlift'], m['Standing OHP']]),
    [[155, 200, 290, 85], [200, 250, 365, 110], [215, 275, 390, 120], [220, 285, 405, 125]]);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
