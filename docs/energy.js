// Energy: a rough daily calorie burn and the deficit that follows from it. Everything is an estimate; the scale trend is the check on it.
//
// Burn for a day = resting + digestion + movement, in one of two ways:
//   watch:    resting + 10% of food + the watch's active calories for the whole day (it already contains steps and workouts)
//   estimate: resting + 10% of food + other movement (10% of resting) + steps outside workouts + lifting + core + cardio
// Workout numbers are net of resting, so resting time is never counted twice. Walking, running and stair sessions already include their
// steps, so those steps are taken off the day's total before the remaining steps are counted.
(function (root, factory) {
  const lib = factory();
  if (typeof module === 'object' && module.exports) module.exports = lib; else root.EnergyLib = lib;
})(typeof self !== 'undefined' ? self : this, function () {
  const LB_KG = 0.45359237, MI_KM = 1.609344, KCAL_PER_LB = 3500;
  const STEP_KCAL_KG = 0.0005;     // about 40 kcal per 1,000 steps at 80 kg
  const DEFAULT_STEPS = 5000;      // used only when no steps were ever logged
  const PARTIAL = 0.6;             // a day under 60% of its calorie target is taken as not fully logged
  const MAX_ACTIVE = 3000;         // whole-day active calories above this are taken as a typo, usually the step count in the wrong box
  const MAX_PER_MIN = 25;          // the same check for one cardio session, per minute (2,500 in all when its time is not logged)
  const num = v => (v === null || v === undefined || v === '' || isNaN(+v)) ? null : +v;
  const pos = v => { const n = num(v); return n > 0 ? n : null; };

  // Katch-McArdle from lean mass; without a body-fat reading, 22 kcal per kg.
  function resting(weightLb, bf) {
    const kg = weightLb * LB_KG;
    return bf > 0 && bf < 70 ? 370 + 21.6 * kg * (1 - bf / 100) : 22 * kg;
  }

  // "3.6 mph, 10% incline" -> { mph, grade (percent, null when not given) }
  function parseLevel(s) {
    const t = String(s || ''), sp = /(\d+(?:\.\d+)?)\s*mph/i.exec(t);
    const gr = /(\d+(?:\.\d+)?)\s*%/.exec(t) || /(\d+(?:\.\d+)?)\s*(?:incline|grade)/i.exec(t) || /(?:incline|grade)\D{0,4}(\d+(?:\.\d+)?)/i.exec(t);
    return { mph: sp ? +sp[1] : null, grade: gr ? +gr[1] : null };
  }

  // Net METs (above resting) when speed, distance or watch calories are not logged: [Zone 2, HIIT including its rests and warm-up].
  const METS = [[/row/i, [5.5, 6]], [/bike|cycl/i, [5.5, 6]], [/stair/i, [6.5, 7]], [/run|track/i, [6.5, 7.5]], [/walk/i, [3.5, 4]], [/treadmill/i, [5, 6.5]]];
  const activeOk = v => pos(v) !== null && +v <= MAX_ACTIVE;
  const minutes = e => pos(e.duration) || (pos(e.rounds) ? e.rounds * ((num(e.workSec) || 30) + (num(e.restSec) || 30)) / 60 + 5 : 0);

  // One cardio exercise -> { kcal (net of resting), steps (taken inside it), min, src: 'watch' | 'speed' | 'distance' | 'time' }
  function cardio(e, weightLb) {
    const none = { kcal: 0, steps: 0, min: 0, src: null };
    if (!e || e.skipped) return none;
    const min = minutes(e), kg = weightLb * LB_KG, mach = e.machine || '', hiit = (e.planned || e.name) === 'HIIT';
    const given = pos(e.kcal), kcalOk = given !== null && given <= (min ? min * MAX_PER_MIN : 2500);
    if (!min && !kcalOk) return none;
    if (given && !kcalOk) return { ...cardio({ ...e, kcal: null }, weightLb), ignored: given };
    const run = /\brun|track/i.test(mach) || !!e.runResult, foot = run || /treadmill|walk|stair/i.test(mach);
    const steps = foot ? Math.round(min * (run ? 140 : /stair/i.test(mach) ? 90 : 105)) : 0;
    if (given) return { kcal: given, steps, min, src: 'watch' };
    const km = (pos(e.distance) || 0) * MI_KM;
    if (run && km) return { kcal: 0.9 * kg * km, steps, min, src: 'distance' };
    if (foot && !run && !hiit && !/stair/i.test(mach)) { // steady walking or treadmill: the ACSM equations, without their resting term
      const lv = parseLevel(e.level), mph = lv.mph || (km ? km / MI_KM / (min / 60) : null);
      if (mph && mph <= 12) {
        const v = mph * 26.8224, g = Math.min(lv.grade || 0, 40) / 100, jog = mph >= 5;
        return { kcal: (jog ? 0.2 * v + 0.9 * v * g : 0.1 * v + 1.8 * v * g) * kg / 200 * min, steps: jog ? Math.round(min * 155) : steps, min, src: 'speed' };
      }
    }
    const m = (METS.find(x => x[0].test(mach)) || [0, [5, 6]])[1][hiit ? 1 : 0];
    return { kcal: m * kg / 60 * min, steps, min, src: 'time' };
  }

  // Lifting or core: the watch's active calories when typed in (w.kcal), otherwise 3 net METs over the session's time. That time comes from
  // the set timestamps (long gaps are capped); sets typed in all at once afterwards count about 3 (lift) or 1.5 (core) minutes each.
  function strength(w, weightLb) {
    const sets = (w.exercises || []).filter(e => !e.skipped).flatMap(e => (e.sets || []).filter(s => num(s.r) > 0 || num(s.v) > 0));
    if (!sets.length) return { kcal: 0, min: 0, sets: 0 };
    const per = w.type === 'core' ? 1.5 : 3, guess = sets.length * per;
    const ts = sets.map(s => Date.parse(s.t)).filter(t => !isNaN(t)), span = ts.length === sets.length ? (Math.max(...ts) - Math.min(...ts)) / 60000 + per : 0;
    const min = span >= guess * 0.5 ? Math.min(span, guess * 1.75) : guess, given = pos(w.kcal), ok = given !== null && given <= min * MAX_PER_MIN;
    return { kcal: ok ? given : 3 * weightLb * LB_KG / 60 * min, min, sets: sets.length, src: ok ? 'watch' : 'time', ...(given && !ok ? { ignored: given } : {}) };
  }

  // The whole day. steps null = not logged, usualSteps stands in. Returns null without a weight.
  function day({ weight, bf, eaten, target, full, steps, usualSteps, active, workouts = [] }) {
    if (!pos(weight)) return null;
    const rest = resting(weight, num(bf)), food = pos(eaten) || 0, digestion = food * 0.1, parts = [{ key: 'rest', kcal: rest }, { key: 'digestion', kcal: digestion }];
    let stepsGuessed = false;
    const watch = activeOk(active);
    if (watch) parts.push({ key: 'watch', kcal: +active });
    else {
      const cards = [];
      let inside = 0;
      for (const w of workouts) {
        if (w.skipped) continue;
        if (w.type === 'cardio') for (const e of w.exercises || []) { const c = cardio(e, weight); if (c.kcal) { inside += c.steps; cards.push({ key: 'cardio', id: w.id, name: `${e.planned || e.name} · ${e.machine || 'cardio'}`, ...c }); } }
        else { const s = strength(w, weight); if (s.kcal) cards.push({ key: w.type, id: w.id, ...s }); }
      }
      const logged = num(steps); stepsGuessed = !(logged > 0);
      const total = stepsGuessed ? pos(usualSteps) || DEFAULT_STEPS : logged, outside = Math.max(0, total - inside);
      parts.push({ key: 'other', kcal: rest * 0.1 }, { key: 'steps', kcal: outside * STEP_KCAL_KG * weight * LB_KG, total, inside: Math.min(inside, total), outside }, ...cards);
    }
    const burn = parts.reduce((a, p) => a + p.kcal, 0);
    const status = !food ? 'no-food' : !full && pos(target) && food < target * PARTIAL ? 'partial' : 'ok';
    return { burn: Math.round(burn), eaten: Math.round(food), deficit: Math.round(burn - food), status, stepsGuessed, watch, ignoredActive: watch ? null : pos(active), parts: parts.map(p => ({ ...p, kcal: Math.round(p.kcal) })) };
  }

  // Average daily deficit that a weight trend (lb per week, negative = losing) implies.
  const fromTrend = perWeek => -perWeek * KCAL_PER_LB / 7;
  // Mean of the deficits that count; null when fewer than minN.
  function average(list, minN = 1) { const xs = list.filter(x => x !== null && x !== undefined); return xs.length >= minN ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null; }

  return { MAX_ACTIVE, activeOk, resting, parseLevel, cardio, strength, day, fromTrend, average, PARTIAL, DEFAULT_STEPS, KCAL_PER_LB };
});
