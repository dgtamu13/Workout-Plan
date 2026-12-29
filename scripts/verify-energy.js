#!/usr/bin/env node
// Checks the daily burn and deficit estimates in docs/energy.js. Run with: npm test
const assert = require('assert');
const E = require('../docs/energy.js');
let passed = 0, failed = 0;
function check(name, fn) { try { fn(); passed++; console.log('  ok   ' + name); } catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + e.message); } }
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const part = (d, key) => d.parts.find(p => p.key === key);
const W = 176.37; // 80 kg
const walk = { planned: 'Zone 2', machine: 'Treadmill', duration: 30, level: '3 mph, 10% incline' };
const cardioDay = (e, o = {}) => E.day({ weight: W, bf: 20, eaten: 2000, target: 2300, steps: 3150, workouts: [{ type: 'cardio', exercises: [e] }], ...o });

console.log('Energy estimates');
check('Resting burn: Katch-McArdle with body fat, 22 kcal/kg without', () => { near(E.resting(W, 20), 1752, 2); near(E.resting(W, null), 1760, 2); });
check('Speed and incline are read from free text', () => {
  assert.deepStrictEqual(E.parseLevel('3.6 mph, 10% incline'), { mph: 3.6, grade: 10 });
  assert.deepStrictEqual(E.parseLevel('3 mph incline 8'), { mph: 3, grade: 8 });
  assert.deepStrictEqual(E.parseLevel('3 mph 8 incline'), { mph: 3, grade: 8 });
  assert.deepStrictEqual(E.parseLevel('level 7'), { mph: null, grade: null });
});
check('30 min at 3 mph and 10% is about 270 kcal net; flat is far less', () => {
  const c = E.cardio(walk, W); near(c.kcal, 271, 5); assert.strictEqual(c.src, 'speed'); near(c.steps, 3150, 1);
  near(E.cardio({ ...walk, level: '3 mph' }, W).kcal, 97, 3);
});
check('Watch calories win over every estimate', () => assert.strictEqual(E.cardio({ ...walk, kcal: 312 }, W).kcal, 312));
check('A run uses its distance; without one, its time', () => {
  const r = { planned: 'Zone 2', machine: 'Outdoor Run', duration: 29, distance: 2 };
  near(E.cardio(r, W).kcal, 232, 3); assert.strictEqual(E.cardio({ ...r, distance: null }, W).src, 'time');
});
check('Skipped or empty cardio burns nothing', () => { assert.strictEqual(E.cardio({ ...walk, skipped: true }, W).kcal, 0); assert.strictEqual(E.cardio({ ...walk, duration: null }, W).kcal, 0); });
check('HIIT without a duration uses its rounds', () => near(E.cardio({ planned: 'HIIT', machine: 'Rower', rounds: 10, workSec: 30, restSec: 30 }, W).min, 15, 0));
check('Steps taken on the treadmill are not counted again', () => {
  const s = part(cardioDay(walk), 'steps'); assert.strictEqual(s.outside, 0); assert.strictEqual(s.kcal, 0);
  assert.strictEqual(part(cardioDay(walk, { steps: 8150 }), 'steps').outside, 5000);
  assert.strictEqual(part(cardioDay({ planned: 'HIIT', machine: 'Rower', duration: 15 }), 'steps').outside, 3150);
});
check('Whole-day watch calories replace steps, other movement and workouts', () => {
  const d = cardioDay(walk, { active: 800 });
  assert.deepStrictEqual(d.parts.map(p => p.key), ['rest', 'digestion', 'watch']); near(d.burn, 1752 + 200 + 800, 3);
});
check('A step count typed as whole-day Move calories is flagged and not used', () => {
  const d = cardioDay(walk, { active: 7341 }); assert.strictEqual(d.watch, false); assert.strictEqual(d.ignoredActive, 7341); assert.strictEqual(d.burn, cardioDay(walk).burn);
  assert.strictEqual(cardioDay(walk, { active: 3000 }).watch, true); assert.strictEqual(cardioDay(walk, { active: 800 }).ignoredActive, null);
});
check('An impossible cardio watch number falls back to the estimate', () => {
  const c = E.cardio({ ...walk, kcal: 3100 }, W); assert.strictEqual(c.src, 'speed'); assert.strictEqual(c.ignored, 3100); near(c.kcal, 271, 5);
  assert.strictEqual(E.cardio({ machine: 'Treadmill', kcal: 7341 }, W).kcal, 0); assert.strictEqual(E.cardio({ machine: 'Treadmill', kcal: 221 }, W).kcal, 221);
});
check('Lifting time comes from set stamps when plausible, else from the set count', () => {
  const at = i => new Date(Date.UTC(2026, 11, 1, 12, i * 4)).toISOString(), mk = f => ({ type: 'lift', exercises: [{ sets: Array.from({ length: 20 }, (_, i) => ({ w: 100, r: 8, t: f(i) })) }] });
  near(E.strength(mk(at), W).min, 79, 0.1); near(E.strength(mk(() => at(0)), W).min, 60, 0); near(E.strength(mk(() => undefined), W).kcal, 240, 1);
  assert.strictEqual(E.strength({ type: 'lift', exercises: [{ skipped: true, sets: [{ w: 0, r: 5 }] }] }, W).kcal, 0);
});
check('Lifting uses watch calories when given and believable; a long session is capped, not cut to the guess', () => {
  const mk = (gap, kcal) => ({ type: 'lift', kcal, exercises: [{ sets: Array.from({ length: 20 }, (_, i) => ({ w: 100, r: 8, t: new Date(Date.UTC(2026, 11, 1, 12, i * gap)).toISOString() })) }] });
  assert.strictEqual(E.strength(mk(4, 384), W).kcal, 384); assert.strictEqual(E.strength(mk(4, 384), W).src, 'watch');
  const bad = E.strength(mk(4, 7341), W); assert.strictEqual(bad.ignored, 7341); assert.strictEqual(bad.src, 'time'); near(bad.kcal, 316, 1);
  near(E.strength(mk(8), W).min, 105, 0);
});
check('Total equals the parts, and the deficit is burn minus food', () => { const d = cardioDay(walk); near(d.parts.reduce((a, p) => a + p.kcal, 0), d.burn, 3); near(d.deficit, d.burn - d.eaten, 1); });
check('No weight gives no estimate; no food gives no deficit status', () => { assert.strictEqual(E.day({ weight: null }), null); assert.strictEqual(cardioDay(walk, { eaten: 0 }).status, 'no-food'); });
check('A half-logged day is partial unless marked complete', () => {
  assert.strictEqual(cardioDay(walk, { eaten: 900 }).status, 'partial'); assert.strictEqual(cardioDay(walk, { eaten: 900, full: true }).status, 'ok'); assert.strictEqual(cardioDay(walk).status, 'ok');
});
check('Missing steps use the usual count and say so', () => {
  const d = cardioDay(walk, { steps: null, usualSteps: 7150 }); assert.ok(d.stepsGuessed); assert.strictEqual(part(d, 'steps').outside, 4000);
  assert.strictEqual(part(cardioDay(walk, { steps: null }), 'steps').total, E.DEFAULT_STEPS); assert.ok(!cardioDay(walk).stepsGuessed);
});
check('Losing 1 lb a week is 500 kcal a day', () => { assert.strictEqual(E.fromTrend(-1), 500); assert.strictEqual(E.fromTrend(0.5), -250); });
check('Averages skip missing days and need enough of them', () => { assert.strictEqual(E.average([400, null, 600, undefined]), 500); assert.strictEqual(E.average([400, null], 3), null); });
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
