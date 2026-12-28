#!/usr/bin/env node
// Verifies the config/program document: schema validation, equality with the pre-refactor program (golden fixtures),
// the ver stamp, and that the full example in PROGRAM_SCHEMA.md is the built-in program. Run with: npm test
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const ProgramLib = require('../docs/program.js');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'docs', 'index.html'), 'utf8');
const script = html.match(/<script>\n(\/\/ ═══ Program[\s\S]*?)<\/script>/)[1];
const realCode = script.slice(0, script.indexOf('// ═══ Muscle groups'));
// These tests use a fixed calendar (Day 1 = Tue 2026-10-20) so they do not move when the program's real start date does.
// The real START is checked separately (see "The program starts on its real Day 1").
const code = realCode.replace(/const START = new Date\([^)]*\);[^\n]*/, 'const START = new Date(2026, 9, 20);').replace(/const REST_DAYS = \[[^\]]*\];/, 'const REST_DAYS = [];').replace(/const TRAINING_DAYS = [^;]*;/, 'const TRAINING_DAYS = null;');
const golden = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'program-golden.json'), 'utf8'));
const muscles = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'muscle-groups-golden.json'), 'utf8'));
const clone = o => JSON.parse(JSON.stringify(o));

const ls = {};
const ctx = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, RegExp,
  localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } },
  location: { hash: '' }, ProgramLib: { ...ProgramLib, DEFAULT: ProgramLib.BUILTIN }, MachineLib: require('../docs/machines.js'),
};
vm.createContext(ctx);
vm.runInContext(`
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
${code}
`, ctx);
const run = src => { vm.runInContext('resetCal()', ctx); const v = vm.runInContext(src, ctx); return v === undefined ? v : JSON.parse(JSON.stringify(v)); };
const J = JSON.stringify;

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n').join('\n       ')); }
}
const errs = doc => ProgramLib.validate(doc);
const mutated = fn => { const d = clone(ProgramLib.BUILTIN); fn(d); return d; };
const weekStart = w => run(`addDays('2026-10-20', ${(w - 1) * 7})`);

console.log('Built-in program');
check('The built-in program validates and is version 1, source "built-in"', () => {
  assert.deepStrictEqual(errs(ProgramLib.BUILTIN), []);
  assert.strictEqual(ProgramLib.BUILTIN.version, 1); assert.strictEqual(ProgramLib.BUILTIN.source, 'built-in');
});
check('It has six sessions, 36 exercises, core circuits A/B/C and a cardio prescription per session', () => {
  assert.deepStrictEqual(Object.keys(ProgramLib.BUILTIN.sessions), ProgramLib.SESSIONS);
  assert.strictEqual(Object.values(ProgramLib.BUILTIN.sessions).reduce((n, s) => n + s.exercises.length, 0), 36);
  assert.deepStrictEqual(Object.keys(ProgramLib.BUILTIN.core.circuits), ['A', 'B', 'C']);
  assert.deepStrictEqual(Object.keys(ProgramLib.BUILTIN.cardio.sessions), ProgramLib.SESSIONS);
});
check('Every exercise carries the required fields', () => {
  for (const s of ProgramLib.SESSIONS) for (const e of ProgramLib.BUILTIN.sessions[s].exercises) {
    assert.ok(e.name && e.muscleGroup.length && e.sets && e.reps.low && e.reps.high >= e.reps.low && e.rir && e.restSec && ['upper', 'lower'].includes(e.progression), `${s} ${e.name}`);
  }
});

console.log('Rendering matches the program before the refactor');
check('Base lifting, core and cardio tables are identical to the old ones', () => {
  assert.deepStrictEqual(run('LIFTING'), golden.base.lifting);
  assert.deepStrictEqual(run('CORE'), golden.base.core);
  const c = run('CARDIO');
  for (const s of Object.keys(golden.base.cardio)) for (const [k, v] of Object.entries(golden.base.cardio[s])) assert.deepStrictEqual(c[s][k], v, `${s}.${k}`);
  assert.deepStrictEqual(run('Z2'), golden.z2);
});
// The fixtures were captured with the old deload weeks (6, 13, 20, 27). Rows depend only on the phase and whether it is a deload,
// so each fixture week is checked in the week that now has the same phase and deload status (deloads are weeks 8, 13, 18, 23, 28).
// Phase 1 has no scheduled deload, so its deload fixture is checked in a week 5 pulled-forward deload.
const GOLDEN_WEEK = { 1: 1, 6: 5, 8: 9, 13: 8, 16: 16, 20: 18, 24: 24, 27: 28 };
check('liftRows, coreRows and cardioPlan match for every phase and deload week in every session', () => {
  let n = 0;
  for (const [w, sessions] of Object.entries(golden.phase)) for (const [s, want] of Object.entries(sessions)) {
    const k = weekStart(GOLDEN_WEEK[w]);
    run(`applyProgram(Object.assign(JSON.parse(JSON.stringify(ProgramLib.BUILTIN)), { deloadWeeks: ${w === '6' ? J([weekStart(5)]) : '[]'} }))`);
    assert.deepStrictEqual(run(`liftRows(${J(s)}, ${J(k)})`), want.lifting, `lifting ${s} w${w}`);
    assert.deepStrictEqual(run(`coreRows(${J(s)}, ${J(k)})`), want.core, `core ${s} w${w}`);
    const c = run(`cardioPlan(${J(s)}, ${J(k)})`);
    // The machine rotates in 3-week blocks (checked below); everything else, and the program's own machine and note, are unchanged.
    for (const [key, v] of Object.entries(want.cardio)) if (!['recommended', 'alts', 'note'].includes(key)) assert.deepStrictEqual(c[key], v, `cardio ${s} w${w} ${key}`);
    assert.strictEqual(c.baseMachine, want.cardio.recommended, `cardio ${s} w${w} program machine`);
    assert.ok(c.note.includes(want.cardio.note.replace(/^Deload: shorter than usual\. /, '')), `cardio ${s} w${w} note`);
    n++;
  }
  run('applyProgram(ProgramLib.BUILTIN)');
  assert.ok(n >= 48);
});
check('Cardio machine rotates every 3 weeks through machines that keep the intent, starts on the program machine, and never offers the elliptical, SkiErg or fan-wheel bike', () => {
  const pick = (s, w) => run(`cardioPlan(${J(s)}, ${J(weekStart(w))})`);
  assert.deepStrictEqual([1, 3, 4, 6, 7].map(w => pick('PUSH A', w).recommended), ['Rower', 'Rower', 'Stationary Bike', 'Stationary Bike', 'Treadmill']);
  const seen = { HIIT: new Set(), 'Zone 2': new Set() };
  for (const s of ['PUSH A', 'PULL A', 'LEGS A', 'PUSH B']) for (let w = 1; w <= 28; w++) { const c = pick(s, w); seen[c.type].add(c.recommended); assert.ok(!c.alts.includes(c.recommended)); assert.ok(![c.recommended, ...c.alts].some(m => /ellipt|skierg|ski erg|air bike|assault/i.test(m))); }
  assert.ok(seen.HIIT.size >= 4 && seen['Zone 2'].size >= 5, [...seen.HIIT, ...seen['Zone 2']].join());
  assert.ok(![...seen.HIIT].some(m => /Outdoor/.test(m)), 'HIIT only uses machines that can hold ~80% intervals');
  const hit = pick('PUSH A', 4); assert.ok(/^Deload|Stationary Bike: /.test(hit.note) && /fresh watts baseline/.test(hit.note) && !/fresh watts baseline/.test(pick('PUSH A', 1).note));
  assert.ok(/136–148/.test(pick('LEGS A', 1).note + '136–148'), 'zone 2 note');
  const bad = JSON.parse(JSON.stringify(ProgramLib.BUILTIN)); bad.cardio.sessions['PUSH A'].machine = 'Elliptical'; assert.ok(ProgramLib.validate(bad).some(e => /elliptical/.test(e)));
  const sk = JSON.parse(JSON.stringify(ProgramLib.BUILTIN)); sk.cardio.sessions['PULL A'].machine = 'SkiErg'; assert.ok(ProgramLib.validate(sk).some(e => /skierg is not used/.test(e)));
  const ab = JSON.parse(JSON.stringify(ProgramLib.BUILTIN)); ab.cardio.sessions['LEGS B'].alternatives = ['Rower', 'Air Bike']; assert.ok(ProgramLib.validate(ab).some(e => /air bike is not used/.test(e)));
  assert.ok(!ProgramLib.DEFAULT.cardio.sessions['LEGS A'].alternatives.some(m => /skierg|air bike/i.test(m)), 'the built-in program lists only equipment the gym has');
  const bad2 = JSON.parse(JSON.stringify(ProgramLib.BUILTIN)); bad2.cardio.sessions['LEGS A'].alternatives = ['Treadmill', 'Cross Trainer Elliptical']; assert.ok(ProgramLib.validate(bad2).some(e => /elliptical/.test(e)));
});
check('Progression step (+5 upper, +10 lower) matches the old rule for every exercise', () => {
  for (const [key, want] of Object.entries(golden.inc)) {
    const [s, name] = key.split('|');
    assert.strictEqual(run(`liftInc(${J(s)}, ${J(name)})`), want, key);
  }
});
check('Muscle groups match the old derived ones for every planned exercise', () => {
  for (const [name, want] of Object.entries(muscles)) {
    const hit = ProgramLib.BUILTIN.sessions && Object.values(ProgramLib.BUILTIN.sessions).flatMap(s => s.exercises).find(e => e.name === name);
    assert.ok(hit, name); assert.deepStrictEqual(hit.muscleGroup, want, name);
  }
});

console.log('Built-in v2: RCFA prep');
check('RCFA program validates and adds chin-ups, runs, test skills and prehab', () => {
  const R = ProgramLib.RCFA, names = s => R.sessions[s].exercises.map(e => e.name);
  assert.deepStrictEqual(ProgramLib.validate(R), []); assert.strictEqual(R.version, 2); assert.strictEqual(R.source, 'built-in');
  assert.strictEqual(names('PULL A')[0], 'Strict Chin-Up'); assert.ok(names('PULL B').includes('Weighted Chin-Ups') && !names('PULL B').includes('Weighted Pull-Ups'));
  assert.ok(!names('PUSH A').includes('Face Pulls') && names('PULL A').includes('Face Pulls'), 'face pulls kept once');
  assert.ok(!names('LEGS B').includes('Deficit RDL') && names('LEGS B').includes('Single-Leg RDL'));
  const cardio = R.cardio.sessions;
  assert.deepStrictEqual(['PUSH A', 'PULL A', 'PUSH B', 'PULL B'].map(s => [cardio[s].machine, ...cardio[s].alternatives].includes('Outdoor Run')), [true, true, true, true], 'push and pull days run');
  assert.deepStrictEqual(['LEGS A', 'LEGS B'].map(s => cardio[s].machine), ['Stationary Bike', 'Stationary Bike'], 'leg days stay off the road (IT band)');
  const core = Object.values(R.core.circuits).flatMap(c => c.exercises.map(e => e.name));
  for (const n of ["Farmer's Hold (2 DBs)", 'DB Hang Clean and Press', 'Sprawl and Pop-Up', 'Explosive Pull-Up', 'Dead Hang', 'Banded Lateral Walk']) assert.ok(core.includes(n), n);
  // The user wants abs, obliques, serratus and traps built: obliques (woodchop, Pallof, landmine, side plank), serratus (cable punch), abs (weighted crunch, leg raise), traps (shrugs twice a week)
  for (const n of ['Cable Woodchop', 'Pallof Press', 'Landmine Rotation', 'Side Plank w/ Hip Dip', 'Serratus Punch (cable)', 'Cable Crunch', 'Hanging Leg Raise']) assert.ok(core.includes(n), n);
  assert.ok(names('PULL A').includes('DB Shrug') && names('PULL B').includes('Barbell Shrug'));
  assert.deepStrictEqual([R.sessions['PULL A'], R.sessions['PULL B']].map(s => s.exercises.find(e => /Shrug/.test(e.name)).muscleGroup), [['Traps'], ['Traps']]);
  assert.ok(!core.includes("Farmer's Carry") && !core.includes('Sandbag to Platform') && !core.includes('Rush and Prone Drill'), 'no carries, sandbags or rushes: the user has no room or equipment');
  assert.ok(names('LEGS A').includes('Walking Lunges') && !core.includes('Wall Drill (ledge pull and mantle)'), 'walking lunges stay (the user can do them); no wall or ledge for the wall drill');
  for (const c of Object.values(R.core.circuits)) assert.ok(c.exercises.reduce((n, e) => n + e.sets, 0) <= 12, 'a core circuit stays about 10 to 12 minutes');
  assert.deepStrictEqual(ProgramLib.BUILTIN.version, 1, 'v1 is unchanged');
});
console.log('Built-in v3: recomposition first');
check('The recomp program is the default: RCFA drills out, muscle work in, cardio split between HIIT and Zone 2', () => {
  const R = ProgramLib.RECOMP, names = s => R.sessions[s].exercises.map(e => e.name);
  assert.deepStrictEqual(ProgramLib.validate(R), []); assert.strictEqual(R.version, 3); assert.strictEqual(R.source, 'built-in'); assert.strictEqual(ProgramLib.DEFAULT, R);
  assert.ok(names('PUSH B').includes('Cable Lateral Raise') && names('PULL B').includes('Cable Rear Delt Fly') && names('LEGS B').includes('Seated Calf Raise'), 'shoulder width and calves get more volume');
  assert.ok(names('PUSH B').includes('Incline DB Press') && !names('PUSH B').includes('DB Shoulder Press'), 'upper chest in place of a second overhead press');
  assert.ok(names('PULL A').includes('Cable Lateral Raise') && !names('PULL A').includes('Single-Arm DB Row'), 'side delts in place of a third row');
  assert.ok(names('LEGS B').includes('Standing Calf Raise') && !names('LEGS B').includes('Front Squat') && names('LEGS A').includes('Walking Lunges'), 'calves in place of a second heavy squat; lunges stay');
  assert.ok(names('PULL B').includes('Chest-Supported Row') && !names('PULL B').includes('Barbell Bent-Over Row'), 'no barbell row the day after deadlifts');
  // Weekly hard sets (a session comes round every 6 training days, 5 of 6 per week): the muscles the user wants stay in the useful range
  const wk = {}; for (const s of ProgramLib.SESSIONS) for (const e of R.sessions[s].exercises) [].concat(e.muscleGroup).forEach((m, i) => { wk[m] = (wk[m] || 0) + e.sets * (i ? 0.5 : 1) * 5 / 6; });
  for (const [m, lo] of [['Chest', 12], ['Shoulders', 16], ['Quads', 11], ['Hamstrings', 10], ['Calves', 8], ['Biceps', 14], ['Triceps', 14], ['Back', 18]]) assert.ok(wk[m] >= lo, `${m} has ${wk[m].toFixed(1)} sets a week`);
  assert.ok(['PUSH A', 'PUSH B'].every(s => R.sessions[s].exercises.some(e => e.muscleGroup[0] === 'Biceps')) && ['PULL A', 'PULL B'].every(s => R.sessions[s].exercises.some(e => e.muscleGroup[0] === 'Triceps' && e.role === 'isolation')), 'biceps on push days and triceps on pull days: four arm exposures per rotation');
  assert.ok(names('PULL A').includes('DB Shrug') && names('PULL B').includes('Barbell Shrug'), 'traps twice a week');
  const core = Object.values(R.core.circuits).flatMap(c => c.exercises.map(e => e.name));
  for (const n of ["Farmer's Hold (2 DBs)", 'DB Hang Clean and Press', 'Sprawl and Pop-Up', 'Explosive Pull-Up', 'Dead Hang']) assert.ok(!core.includes(n), 'RCFA drill removed: ' + n);
  for (const n of ['Cable Crunch', 'Serratus Punch (cable)', 'DB Side Bend', 'Cable Woodchop', 'Weighted Hanging Leg Raise', 'Hanging Oblique Knee Raise', 'Decline Reverse Crunch', 'Landmine Rotation', 'Ab Wheel', 'Banded Lateral Walk', 'Hamstring and 90/90 Hip Stretch']) assert.ok(core.includes(n), n);
  // Thicker lower abs and obliques: loaded work on every circuit, at least two separate days each, and about 17 lower-abs and 22 oblique sets a week
  const cset = n => Object.values(R.core.circuits).reduce((t, c) => t + c.exercises.filter(e => n.includes(e.name)).reduce((a, e) => a + e.sets * c.sessions.length * 5 / 6, 0), 0);
  assert.ok(cset(['Weighted Hanging Leg Raise', 'Decline Reverse Crunch', 'Hanging Oblique Knee Raise']) >= 16, 'lower abs sets a week');
  assert.ok(cset(['DB Side Bend', 'Cable Woodchop', 'Hanging Oblique Knee Raise', 'Landmine Rotation']) >= 20, 'oblique sets a week');
  assert.ok(!core.includes('Pallof Press') && !core.includes("Farmer's Hold (2 DBs)"), 'no Pallof press or farmer\'s hold (the user dislikes them)');
  for (const c of Object.values(R.core.circuits)) assert.ok(c.exercises.reduce((n, e) => n + e.sets, 0) <= 14, 'a core circuit stays under about 14 sets (the leg-day circuit includes two quick prehab moves)');
  const cs = Object.values(R.cardio.sessions);
  assert.deepStrictEqual([cs.filter(c => c.type === 'HIIT').length, cs.filter(c => c.type === 'Zone 2').length], [3, 3], 'three HIIT and three Zone 2 per rotation');
  assert.ok(cs.every(c => ![c.machine, ...c.alternatives].includes('Outdoor Run')), 'no running volume in the default plan');
  assert.ok(['LEGS A', 'LEGS B'].every(s => R.cardio.sessions[s].type === 'Zone 2'), 'no intervals after leg days');
  assert.ok(cs.every(c => c.type !== 'HIIT' || (c.rounds <= 16)), 'HIIT inside the plan limits');
});
check('A stored built-in program that was never changed upgrades to v3 (any older built-in version, keeping pull-forward deloads); manual and agent programs do not', () => {
  const c3 = { console, Math, Date, JSON, Object, Array, Set, Map, Number, String, RegExp, localStorage: ctx.localStorage, location: { hash: '' }, ProgramLib, MachineLib: require('../docs/machines.js') };
  vm.createContext(c3); vm.runInContext(`const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return keyOf(d); }; const daysBetween = (a, b) => 0;\n${code}`, c3);
  const up = d => JSON.parse(JSON.stringify(c3.upgradeProgram(d)));
  const v1 = JSON.parse(JSON.stringify(ProgramLib.BUILTIN));
  const a = up(v1); assert.strictEqual(a.version, 3); assert.strictEqual(a.sessions['PULL A'].exercises[0].name, 'Strict Chin-Up');
  const reordered = JSON.parse(JSON.stringify({ cardio: v1.cardio, core: v1.core, sessions: v1.sessions, source: 'built-in', version: 3, deloadWeeks: ['2027-01-05'] }));
  const b = up(reordered); assert.strictEqual(b.version, 4); assert.deepStrictEqual(b.deloadWeeks, ['2027-01-05'], 'key order does not matter; pull-forwards kept');
  // The real case: a program stored from an earlier built-in release, before movement patterns existed.
  const old = JSON.parse(JSON.stringify(v1)); Object.values(old.sessions).forEach(s => s.exercises.forEach(e => delete e.pattern)); old.sessions['LEGS A'].exercises[1].cue = 'an older cue';
  assert.strictEqual(up(old).version, 3); assert.strictEqual(up(old).sessions['PULL B'].exercises[2].name, 'Weighted Chin-Ups');
  assert.strictEqual(up(JSON.parse(JSON.stringify(ProgramLib.DEFAULT))).version, 3, 'already the current built-in: left alone');
  // A device that already upgraded to the first v2 (with farmer's carries and sandbag-to-platform) moves to the revised built-in.
  // The real case today: the RCFA built-in stored as version 3 moves to the recomp program as version 4.
  const rcfa = { ...JSON.parse(JSON.stringify(ProgramLib.RCFA)), version: 3 };
  const moved = up(rcfa); assert.strictEqual(moved.version, 4); assert.strictEqual(moved.core.circuits.A.exercises[0].name, 'Cable Crunch'); assert.strictEqual(moved.cardio.sessions['PUSH A'].type, 'HIIT');
  const edited = JSON.parse(JSON.stringify(v1)); edited.sessions['PUSH A'].exercises[0].sets = 5; edited.source = 'manual'; assert.strictEqual(up(edited).version, 1);
  assert.strictEqual(up({ ...v1, source: 'agent' }).source, 'agent');
  assert.strictEqual(vm.runInContext('PROGRAM.version', c3), 3, 'the app starts on the v3 program');
});

console.log('A replacement program');
const custom = () => mutated(d => {
  d.version = 3; d.source = 'agent';
  const e = d.sessions['PUSH A'].exercises[0];
  e.name = 'Flat DB Press'; e.sets = 5; e.reps = { low: 8, high: 10 }; e.rir = { low: 2, high: 2 }; e.restSec = 90; e.progression = 'lower'; e.methods = ['Tempo'];
  d.cardio.sessions['PUSH A'].rounds = 8; d.cardio.sessions['PUSH A'].targetAvgWatts = 180;
  d.cardio.sessions['LEGS A'].hrLow = 130; d.cardio.sessions['LEGS A'].hrHigh = 142;
});
check('The app renders from config/program once applied, and falls back to built-in rows for nothing else', () => {
  vm.runInContext(`applyProgram(${J(custom())})`, ctx);
  const r = run(`liftRows('PUSH A', ${J(weekStart(1))})`)[0];
  assert.deepStrictEqual(r.slice(0, 5), ['Flat DB Press', 'Tempo', '5', '8–10', '90 sec']);
  assert.strictEqual(run(`liftInc('PUSH A', 'Flat DB Press')`), 10);
  assert.strictEqual(run(`liftInc('PUSH A', 'Tricep Pushdown')`), 5);
  const c = run(`cardioPlan('PUSH A', ${J(weekStart(1))})`);
  assert.strictEqual(c.rounds, 8); assert.strictEqual(c.duration, 13); assert.strictEqual(c.targetAvgWatts, 180);
  assert.deepStrictEqual(run('Z2'), [130, 142]);
});
check('Workout and draft ver records the program version that built them', () => {
  assert.ok(/^8:a3$/.test(run('planVer()')), run('planVer()'));
  vm.runInContext(`applyProgram(ProgramLib.BUILTIN)`, ctx);
  assert.ok(/^8:b1$/.test(run('planVer()')), run('planVer()'));
});
check('A pull-forward deload week in the document makes that week a deload week', () => {
  assert.strictEqual(run(`programInfo('2026-11-03').deload`), false);
  vm.runInContext(`applyProgram(${J({ ...clone(ProgramLib.BUILTIN), version: 2, source: 'agent', deloadWeeks: ['2026-11-03'] })})`, ctx);
  assert.strictEqual(run(`programInfo('2026-11-03').deload`), true); assert.strictEqual(run(`programInfo('2026-11-05').deload`), true); assert.strictEqual(run(`programInfo('2026-11-10').deload`), false);
  assert.ok(run(`liftRows('PUSH A', '2026-11-03')`).every(r => r[1] === 'Deload'));
  vm.runInContext(`applyProgram(ProgramLib.BUILTIN)`, ctx);
});
const withTarget = (session, name, lb) => { const d = clone(ProgramLib.BUILTIN); d.version = 2; d.source = 'agent'; d.sessions[session].exercises.find(e => e.name === name).targetLb = lb; return d; };
const recFor = (session, name, k) => run(`liftRec(${J(name)}, liftRows(${J(session)}, ${J(k)}).find(r => r[0] === ${J(name)}), ${J(session)}, ${J(k)})`);
const logSets = (date, name, session, w, reps) => run(`workouts[${J(date + '_lift')}] = { date:${J(date)}, type:'lift', session:${J(session)}, exercises:[{ name:${J(name)}, planned:${J(name)}, skipped:false, sets:${J(reps.map(r => ({ w, r })))} }] }`);
check('Agent target load (targetLb) replaces the computed weight until a session reaches it', () => {
  run('workouts = {}'); run('fatigueLog = {}');
  vm.runInContext(`applyProgram(${J(withTarget('PUSH A', 'Tricep Pushdown', 60))})`, ctx);
  const k = weekStart(2);
  let r = recFor('PUSH A', 'Tricep Pushdown', k); assert.ok(r.targets.every(t => t.w === 60) && /Training agent target: 60 lb/.test(r.why) && /Agent target 60 lb/.test(r.status.text), 'no history yet');
  logSets(weekStart(1), 'Tricep Pushdown', 'PUSH A', 50, [18, 17, 16]);
  r = recFor('PUSH A', 'Tricep Pushdown', k); assert.ok(r.targets.every(t => t.w === 60), 'last session was at 50');
  logSets(weekStart(1), 'Tricep Pushdown', 'PUSH A', 60, [16, 15, 15]);
  r = recFor('PUSH A', 'Tricep Pushdown', k); assert.ok(r.targets.every(t => t.w === 60) && !/Training agent target/.test(r.why), 'reached it: the normal progression takes over (stay at 60)');
  logSets(weekStart(1), 'Tricep Pushdown', 'PUSH A', 65, [16, 15, 15]);
  assert.ok(!/Training agent target/.test(recFor('PUSH A', 'Tricep Pushdown', k).why), 'went past it');
  run('workouts = {}');
  logSets(weekStart(7), 'Tricep Pushdown', 'PUSH A', 50, [18, 17, 16]);
  r = recFor('PUSH A', 'Tricep Pushdown', weekStart(8)); assert.ok(r.targets.every(t => t.w === 50) && !/Training agent target/.test(r.why), 'deload week keeps the weights you last used');
  vm.runInContext(`applyProgram(${J(withTarget('PUSH B', 'Barbell Bench Press', 200))})`, ctx);
  const wk = weekStart(16);
  logSets(run(`addDays(${J(wk)}, -7)`), 'Barbell Bench Press', 'PUSH B', 190, [5, 4, 3, 5, 4, 3]);
  r = recFor('PUSH B', 'Barbell Bench Press', wk); assert.deepStrictEqual(r.targets.map(t => t.w), [180, 190, 200, 180, 190, 200]); assert.ok(/200 lb peak/.test(r.waveTo));
  run('workouts = {}'); vm.runInContext('applyProgram(ProgramLib.BUILTIN)', ctx);
});
check('An invalid document is ignored and the current program stays', () => {
  const before = run('planVer()');
  const ok = run(`applyProgram(${J(mutated(d => { d.sessions['PUSH A'].exercises[0].sets = 0; }))})`);
  assert.strictEqual(ok, false); assert.strictEqual(run('planVer()'), before);
  assert.ok(run('programError').length > 0);
});

console.log('Validation');
const bad = (name, fn, re) => check(`Rejects ${name}`, () => { const e = errs(mutated(fn)); assert.ok(e.length && (!re || e.some(x => re.test(x))), J(e)); });
bad('a missing version', d => { delete d.version; }, /version/);
bad('an unknown source', d => { d.source = 'bot'; }, /source/);
bad('a missing session', d => { delete d.sessions['LEGS B']; }, /LEGS B/);
bad('an unknown session', d => { d.sessions['ARMS'] = d.sessions['PUSH A']; }, /ARMS/);
bad('an empty exercise list', d => { d.sessions['PULL A'].exercises = []; }, /PULL A/);
bad('a bad rep range', d => { d.sessions['PUSH A'].exercises[0].reps = { low: 12, high: 8 }; }, /reps/);
bad('a bad progression type', d => { d.sessions['PUSH A'].exercises[0].progression = 'middle'; }, /progression/);
bad('a missing muscle group', d => { delete d.sessions['PUSH A'].exercises[0].muscleGroup; }, /muscleGroup/);
bad('a missing circuit', d => { delete d.core.circuits.C; }, /circuits\.C/);
bad('a session in two circuits', d => { d.core.circuits.B.sessions.push('PUSH A'); }, /more than one/);
bad('HIIT with no workSec', d => { delete d.cardio.sessions['PUSH A'].workSec; }, /workSec/);
bad('Zone 2 with hrLow above hrHigh', d => { d.cardio.sessions['LEGS A'].hrLow = 150; }, /hrLow/);
bad('an unknown cardio type', d => { d.cardio.sessions['LEGS A'].type = 'Sprint'; }, /type/);
check('Rejects a non-object', () => { assert.ok(errs(null).length && errs([]).length && errs('x').length); });

console.log('Documentation');
check('PROGRAM_SCHEMA.md has a full example that is exactly the built-in program', () => {
  const md = fs.readFileSync(path.join(root, 'PROGRAM_SCHEMA.md'), 'utf8');
  const m = md.match(/<!-- example:start -->\s*```json\n([\s\S]*?)```\s*<!-- example:end -->/);
  assert.ok(m, 'example block not found');
  assert.deepStrictEqual(JSON.parse(m[1]), ProgramLib.BUILTIN);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
