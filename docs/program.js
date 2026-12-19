// The lifting program as data: the built-in default, validation, and conversion to the rows the app renders.
// The app prefers the `config/program` document in the sync store whenever one exists and validates; BUILTIN is the
// fallback and the seed. The format is documented in PROGRAM_SCHEMA.md.
(function (root, factory) {
  const lib = factory();
  if (typeof module === 'object' && module.exports) module.exports = lib; else root.ProgramLib = lib;
})(typeof self !== 'undefined' ? self : this, function () {
  const BUILTIN = {
    version: 1,
    source: "built-in",
    sessions: {
      "PUSH A": { exercises: [
        {"name":"Incline DB Press","muscleGroup":["Chest"],"pattern":"incline-press","role":"compound","sets":4,"reps":{"low":10,"high":15},"rir":{"low":1,"high":2},"restSec":{"low":60,"high":90},"progression":"upper","cue":"30–45° bench, 3 sec eccentric, 1 sec squeeze"},
        {"name":"Cable Lateral Raise","muscleGroup":["Shoulders"],"pattern":"lateral-raise","role":"isolation","sets":4,"reps":{"low":12,"high":15},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"upper","methods":["Drop Set"],"cue":"Lead with the elbow; drop set (−30%) on the last set"},
        {"name":"Pec Deck / Cable Fly","muscleGroup":["Chest"],"pattern":"fly","role":"isolation","sets":3,"reps":{"low":12,"high":15},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Full stretch, 1 sec peak squeeze"},
        {"name":"Machine Shoulder Press","muscleGroup":["Shoulders"],"pattern":"vertical-press","role":"compound","sets":3,"reps":{"low":12,"high":15},"rir":{"low":1,"high":2},"restSec":{"low":60,"high":90},"progression":"upper","cue":"3 sec eccentric, no shrug"},
        {"name":"Overhead Cable Extension","muscleGroup":["Triceps"],"pattern":"elbow-extension","role":"isolation","sets":3,"reps":{"low":12,"high":15},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Cable overhead extension: full stretch, elbows in"},
        {"name":"Tricep Pushdown","muscleGroup":["Triceps"],"pattern":"elbow-extension","role":"isolation","sets":3,"reps":{"low":15,"high":20},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Rope; flare the handles at the bottom"},
        {"name":"Face Pulls","muscleGroup":["Shoulders"],"pattern":"rear-delt","role":"isolation","sets":2,"reps":{"low":15,"high":20},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Rope to forehead, external rotation"}
      ] },
      "PULL A": { exercises: [
        {"name":"Lat Pulldown","muscleGroup":["Back"],"pattern":"vertical-pull","role":"compound","sets":4,"reps":{"low":10,"high":15},"rir":{"low":1,"high":2},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Wide overhand grip; full stretch at the top, pull to upper chest"},
        {"name":"Seated Cable Row","muscleGroup":["Back"],"pattern":"horizontal-pull","role":"compound","sets":4,"reps":{"low":12,"high":15},"rir":{"low":1,"high":2},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Wide grip, elbows flared, squeeze the scapulae"},
        {"name":"Single-Arm DB Row","muscleGroup":["Back"],"pattern":"horizontal-pull","role":"compound","sets":3,"reps":{"low":12,"high":15},"perSide":"arm","rir":{"low":1,"high":2},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Full reach at the bottom, row to the hip"},
        {"name":"Cable Rear Delt Fly","muscleGroup":["Shoulders"],"pattern":"rear-delt","role":"isolation","sets":3,"reps":{"low":15,"high":20},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Single arm at head height, wide arc"},
        {"name":"Face Pulls","muscleGroup":["Shoulders"],"pattern":"rear-delt","role":"isolation","sets":3,"reps":{"low":15,"high":20},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Two days a week minimum"},
        {"name":"Incline DB Curl","muscleGroup":["Biceps"],"pattern":"elbow-flexion","role":"isolation","sets":3,"reps":{"low":12,"high":15},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Full stretch, supinate at the top"},
        {"name":"Cable Curl","muscleGroup":["Biceps"],"pattern":"elbow-flexion","role":"isolation","sets":3,"reps":{"low":12,"high":15},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"upper","cue":"Supinated grip, full ROM, 3 sec eccentric"}
      ] },
      "LEGS A": { exercises: [
        {"name":"Leg Press","muscleGroup":["Quads","Glutes"],"pattern":"squat","role":"compound","sets":4,"reps":{"low":12,"high":15},"rir":{"low":1,"high":2},"restSec":{"low":60,"high":90},"progression":"lower","cue":"Mid-platform, full ROM, controlled descent"},
        {"name":"Romanian Deadlift","muscleGroup":["Back","Hamstrings"],"pattern":"hip-hinge","role":"compound","sets":3,"reps":{"low":10,"high":12},"rir":{"low":1,"high":2},"restSec":{"low":60,"high":90},"progression":"lower","cue":"Hips back, 3 sec eccentric"},
        {"name":"Walking Lunges","muscleGroup":["Quads","Glutes"],"pattern":"lunge","role":"compound","sets":3,"reps":{"low":15,"high":15},"perSide":"leg","rir":{"low":1,"high":2},"restSec":{"low":60,"high":90},"progression":"lower","cue":"Hold dumbbells; long stride, stay upright"},
        {"name":"Leg Curl","muscleGroup":["Hamstrings"],"pattern":"knee-flexion","role":"isolation","sets":4,"reps":{"low":12,"high":15},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"lower","cue":"Seated; 1 sec peak, 3 sec eccentric"},
        {"name":"Bulgarian Split Squat","muscleGroup":["Quads","Glutes"],"pattern":"lunge","role":"compound","sets":3,"reps":{"low":10,"high":12},"perSide":"leg","rir":{"low":1,"high":2},"restSec":{"low":60,"high":90},"progression":"lower","cue":"Hold dumbbells; shin vertical, full depth"},
        {"name":"Standing Calf Raise","muscleGroup":["Calves"],"pattern":"calf-raise","role":"isolation","sets":4,"reps":{"low":15,"high":20},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"lower","cue":"Pause 1 sec at the top and bottom"},
        {"name":"Seated Calf Raise","muscleGroup":["Calves"],"pattern":"calf-raise","role":"isolation","sets":3,"reps":{"low":15,"high":20},"rir":{"low":0,"high":1},"restSec":{"low":60,"high":90},"progression":"lower","cue":"Full stretch, soleus emphasis"}
      ] },
      "PUSH B": { exercises: [
        {"name":"Barbell Bench Press","muscleGroup":["Chest","Triceps"],"pattern":"horizontal-press","role":"primary","sets":5,"reps":{"low":3,"high":5},"rir":{"low":1,"high":1},"restSec":{"low":120,"high":180},"progression":"upper","cue":"Full ROM, bar to chest"},
        {"name":"Standing OHP","muscleGroup":["Shoulders"],"pattern":"vertical-press","role":"primary","sets":4,"reps":{"low":4,"high":6},"rir":{"low":1,"high":1},"restSec":{"low":120,"high":180},"progression":"upper","cue":"Strict, no leg drive"},
        {"name":"Weighted Dips","muscleGroup":["Chest","Triceps"],"pattern":"dip","role":"secondary","sets":3,"reps":{"low":5,"high":6},"rir":{"low":2,"high":2},"restSec":{"low":120,"high":180},"progression":"upper","cue":"Forward lean"},
        {"name":"Skull Crushers","muscleGroup":["Triceps"],"pattern":"elbow-extension","role":"secondary","sets":3,"reps":{"low":6,"high":8},"rir":{"low":2,"high":2},"restSec":{"low":120,"high":180},"progression":"upper","cue":"EZ bar to the forehead, elbows in"},
        {"name":"DB Shoulder Press","muscleGroup":["Shoulders"],"pattern":"vertical-press","role":"secondary","sets":3,"reps":{"low":6,"high":8},"rir":{"low":2,"high":2},"restSec":{"low":120,"high":180},"progression":"upper","cue":"Neutral grip is fine"}
      ] },
      "PULL B": { exercises: [
        {"name":"Conventional Deadlift","muscleGroup":["Back","Hamstrings"],"pattern":"hip-hinge","role":"primary","sets":4,"reps":{"low":3,"high":5},"rir":{"low":1,"high":1},"restSec":{"low":120,"high":180},"progression":"lower","cue":"Brace hard, bar stays on the legs"},
        {"name":"Barbell Bent-Over Row","muscleGroup":["Back"],"pattern":"horizontal-pull","role":"primary","sets":4,"reps":{"low":4,"high":6},"rir":{"low":1,"high":1},"restSec":{"low":120,"high":180},"progression":"upper","cue":"Overhand grip, 45° torso, 2 sec eccentric"},
        {"name":"Weighted Pull-Ups","muscleGroup":["Back"],"pattern":"vertical-pull","role":"primary","sets":4,"reps":{"low":4,"high":6},"rir":{"low":1,"high":1},"restSec":{"low":120,"high":180},"progression":"upper","cue":"Dead hang, full extension"},
        {"name":"Barbell Curl","muscleGroup":["Biceps"],"pattern":"elbow-flexion","role":"secondary","sets":3,"reps":{"low":6,"high":8},"rir":{"low":2,"high":2},"restSec":{"low":120,"high":180},"progression":"upper","cue":"Strict, 2 sec eccentric"},
        {"name":"Alternating Hammer Curl","muscleGroup":["Biceps"],"pattern":"elbow-flexion","role":"secondary","sets":3,"reps":{"low":8,"high":10},"rir":{"low":2,"high":2},"restSec":{"low":120,"high":180},"progression":"upper","cue":"Neutral grip, full ROM"}
      ] },
      "LEGS B": { exercises: [
        {"name":"Back Squat","muscleGroup":["Quads","Glutes"],"pattern":"squat","role":"primary","sets":5,"reps":{"low":3,"high":5},"rir":{"low":1,"high":1},"restSec":{"low":120,"high":180},"progression":"lower","cue":"High bar, break parallel"},
        {"name":"Front Squat","muscleGroup":["Quads"],"pattern":"squat","role":"primary","sets":3,"reps":{"low":4,"high":5},"rir":{"low":1,"high":1},"restSec":{"low":120,"high":180},"progression":"lower","cue":"Elbows high, stay upright (goblet squat if needed)"},
        {"name":"Hip Thrust","muscleGroup":["Glutes"],"pattern":"hip-extension","role":"secondary","sets":4,"reps":{"low":6,"high":8},"rir":{"low":2,"high":2},"restSec":{"low":120,"high":180},"progression":"lower","cue":"Barbell; 1 sec squeeze at the top"},
        {"name":"Lying Leg Curl","muscleGroup":["Hamstrings"],"pattern":"knee-flexion","role":"secondary","sets":3,"reps":{"low":6,"high":8},"rir":{"low":2,"high":2},"restSec":{"low":120,"high":180},"progression":"lower","cue":"3–4 sec eccentric"},
        {"name":"Deficit RDL","muscleGroup":["Hamstrings","Glutes"],"pattern":"hip-hinge","role":"secondary","sets":3,"reps":{"low":5,"high":6},"rir":{"low":2,"high":2},"restSec":{"low":120,"high":180},"progression":"lower","cue":"2 in. deficit, deep hinge"}
      ] }
    },
    core: { circuits: {
      A: { sessions: ["PUSH A","PUSH B"], exercises: [
        {"name":"Cable Crunch","sets":3,"target":"15 reps"},
        {"name":"Hanging Leg Raise","sets":3,"target":"15 reps"},
        {"name":"Serratus Punch (cable)","sets":3,"target":"15/side"},
        {"name":"Plank w/ Shoulder Tap","sets":3,"target":"12/side"}
      ] },
      B: { sessions: ["PULL A","PULL B"], exercises: [
        {"name":"Landmine Rotation","sets":3,"target":"12/side"},
        {"name":"Cable Woodchop","sets":3,"target":"12/side"},
        {"name":"Side Plank w/ Hip Dip","sets":3,"target":"10/side"},
        {"name":"Pallof Press","sets":3,"target":"12 reps"}
      ] },
      C: { sessions: ["LEGS A","LEGS B"], exercises: [
        {"name":"Hanging Tuck-to-Straight Leg Raise","sets":3,"target":"12 reps"},
        {"name":"Ab Wheel","sets":3,"target":"12 reps"},
        {"name":"Dead Bug","sets":3,"target":"10/side"},
        {"name":"Dragon Flag Negative","sets":3,"target":"5 reps"}
      ] }
    } },
    cardio: { sessions: {
      "PUSH A": {"type":"HIIT","machine":"Rower","alternatives":["Treadmill","Stationary Bike","Stair Master"],"rounds":10,"workSec":30,"restSec":30,"targetAvgWatts":null},
      "PULL A": {"type":"HIIT","machine":"Treadmill","alternatives":["Rower","Stationary Bike","Stair Master"],"rounds":10,"workSec":40,"restSec":20,"targetAvgWatts":null},
      "LEGS A": {"type":"Zone 2","machine":"Stationary Bike","alternatives":["Treadmill","Rower","Stair Master"],"durationMin":30,"hrLow":136,"hrHigh":148},
      "PUSH B": {"type":"Zone 2","machine":"Treadmill","alternatives":["Stationary Bike","Rower","Stair Master"],"durationMin":25,"hrLow":136,"hrHigh":148},
      "PULL B": {"type":"Zone 2","machine":"Treadmill","alternatives":["Stationary Bike","Rower","Stair Master"],"durationMin":25,"hrLow":136,"hrHigh":148},
      "LEGS B": {"type":"Zone 2","machine":"Stationary Bike","alternatives":["Treadmill","Rower","Stair Master"],"durationMin":25,"hrLow":136,"hrHigh":148}
    } },
  };

  // Built-in v2 (kept for reference and tests): v1 adapted for Ranger Combat Fitness Assessment (RCFA) prep on about four training days a week.
  // Strict chin-ups on both pull days, runs on push and pull days (bike on leg days, easier on the IT band), short core circuits
  // that train the test's carry, sandbag, rush and grip tasks without walking space or sandbags (dumbbell holds and cleans, sprawls in place, pull-ups in place of the wall) plus hip and hamstring prehab, and a few duplicate accessories dropped
  // so a session (lift, short circuit, run) fits about 75 minutes. v1 stays as BUILTIN for reference and tests.
  const RCFA = (() => {
    const p = JSON.parse(JSON.stringify(BUILTIN)), L = p.sessions, find = (s, n) => L[s].exercises.findIndex(e => e.name === n);
    p.version = 2;
    L['PUSH A'].exercises.splice(find('PUSH A', 'Face Pulls'), 1); // face pulls stay on PULL A
    L['PULL A'].exercises.splice(find('PULL A', 'Cable Rear Delt Fly'), 1);
    L['PULL A'].exercises.push({ name: 'DB Shrug', muscleGroup: ['Traps'], pattern: 'shrug', role: 'isolation', sets: 3, reps: { low: 12, high: 15 }, rir: { low: 0, high: 1 }, restSec: { low: 60, high: 90 }, progression: 'upper', cue: 'Straight up, no rolling; 2 sec squeeze at the top, 3 sec down. Hold the dumbbells with straps if your grip gives out first' });
    L['PULL B'].exercises.push({ name: 'Barbell Shrug', muscleGroup: ['Traps'], pattern: 'shrug', role: 'secondary', sets: 3, reps: { low: 8, high: 12 }, rir: { low: 1, high: 2 }, restSec: { low: 90, high: 120 }, progression: 'lower', cue: 'Heavy and slow: straight up, pause at the top, no rolling. Heavier than your DB shrugs' });
    L['PULL A'].exercises.unshift({ name: 'Strict Chin-Up', muscleGroup: ['Back', 'Biceps'], pattern: 'vertical-pull', role: 'compound', sets: 3, reps: { low: 3, high: 8 }, rir: { low: 2, high: 3 }, restSec: 120, progression: 'upper', cue: 'Test standard: palms toward you, dead hang to chin over the bar, no kip. Log 0 lb (bodyweight); stop 2 reps short of failure' });
    Object.assign(L['PULL B'].exercises[find('PULL B', 'Weighted Pull-Ups')], { name: 'Weighted Chin-Ups', cue: 'Palms toward you (the test grip), full dead hang every rep; add weight once 3 × 6 bodyweight reps are clean' });
    L['LEGS A'].exercises.splice(find('LEGS A', 'Seated Calf Raise'), 1);
    L['LEGS A'].exercises[find('LEGS A', 'Romanian Deadlift')].cue = 'Neutral spine, push the hips back, stop where the hamstrings stop you (do not round the low back)';
    L['LEGS B'].exercises[find('LEGS B', 'Deficit RDL')] = { name: 'Single-Leg RDL', muscleGroup: ['Hamstrings', 'Glutes'], pattern: 'hip-hinge', role: 'secondary', sets: 3, reps: { low: 8, high: 10 }, perSide: 'leg', rir: { low: 2, high: 2 }, restSec: { low: 90, high: 120 }, progression: 'lower', cue: 'DB in the opposite hand; hips square, slow lowering. Builds hip stability for running (IT band) without loading the low back' };
    p.core.circuits = {
      A: { sessions: ['PUSH A', 'PUSH B'], exercises: [
        { name: "Farmer's Hold (2 DBs)", sets: 3, target: '40 sec' },
        { name: 'DB Hang Clean and Press', sets: 2, target: '8 reps' },
        { name: 'Cable Crunch', sets: 3, target: '15 reps' },
        { name: 'Serratus Punch (cable)', sets: 3, target: '15/side' },
      ] },
      B: { sessions: ['PULL A', 'PULL B'], exercises: [
        { name: 'Sprawl and Pop-Up', sets: 3, target: '8 reps' },
        { name: 'Dead Hang', sets: 2, target: '30 sec' },
        { name: 'Explosive Pull-Up', sets: 2, target: '3 reps' },
        { name: 'Cable Woodchop', sets: 3, target: '12/side' },
        { name: 'Pallof Press', sets: 2, target: '12 reps' },
      ] },
      C: { sessions: ['LEGS A', 'LEGS B'], exercises: [
        { name: 'Banded Lateral Walk', sets: 2, target: '15/side' },
        { name: 'Hamstring and 90/90 Hip Stretch', sets: 2, target: '45 sec' },
        { name: 'Landmine Rotation', sets: 3, target: '12/side' },
        { name: 'Hanging Leg Raise', sets: 3, target: '12 reps' },
        { name: 'Side Plank w/ Hip Dip', sets: 2, target: '10/side' },
      ] },
    };
    const z2 = (machine, alternatives, durationMin) => ({ type: 'Zone 2', machine, alternatives, durationMin, hrLow: 136, hrHigh: 148 });
    p.cardio.sessions = {
      'PUSH A': z2('Treadmill', ['Outdoor Run'], 20),
      'PULL A': { type: 'HIIT', machine: 'Treadmill', alternatives: ['Outdoor Run', 'Track'], rounds: 6, workSec: 60, restSec: 90, targetAvgWatts: null },
      'LEGS A': z2('Stationary Bike', ['Rower', 'Stair Master'], 15),
      'PUSH B': z2('Treadmill', ['Outdoor Run'], 20),
      'PULL B': z2('Outdoor Run', ['Treadmill', 'Track'], 25),
      'LEGS B': z2('Stationary Bike', ['Rower', 'Stair Master'], 15),
    };
    return p;
  })();


  // Built-in v3, the default: recomposition first (build lean mass while losing fat); the RCFA is optional. Same lifts as v2, but the
  // RCFA drills (holds, cleans, sprawls, explosive pull-ups, dead hangs) leave the core circuits for ab, oblique and serratus work,
  // shoulder width, upper chest and calves get more volume, and cardio is balanced: three short HIIT sessions on the bike or rower and three
  // Zone 2 incline walks or rides per six-session rotation, kept away from running volume that would eat into leg recovery.
  const RECOMP = (() => {
    const p = JSON.parse(JSON.stringify(RCFA)), L = p.sessions, find = (s, n) => L[s].exercises.findIndex(e => e.name === n);
    p.version = 3;
    L['PULL A'].exercises[find('PULL A', 'Strict Chin-Up')].cue = 'Palms toward you, dead hang to chin over the bar, no kip. Log 0 lb (bodyweight); stop 2 reps short of failure';
    L['LEGS B'].exercises[find('LEGS B', 'Single-Leg RDL')].cue = 'DB in the opposite hand; hips square, slow lowering. Hamstrings and glutes without loading the low back';
    L['PUSH B'].exercises.push({ name: 'Cable Lateral Raise', muscleGroup: ['Shoulders'], pattern: 'lateral-raise', role: 'isolation', sets: 3, reps: { low: 12, high: 15 }, rir: { low: 0, high: 1 }, restSec: { low: 60, high: 90 }, progression: 'upper', cue: 'Lead with the elbow, stop at shoulder height; side delts are most of looking wider' });
    L['PULL B'].exercises.push({ name: 'Cable Rear Delt Fly', muscleGroup: ['Shoulders'], pattern: 'rear-delt', role: 'isolation', sets: 3, reps: { low: 15, high: 20 }, rir: { low: 0, high: 1 }, restSec: { low: 60, high: 90 }, progression: 'upper', cue: 'Single arm at head height, wide arc, no swinging' });
    L['LEGS B'].exercises.push({ name: 'Seated Calf Raise', muscleGroup: ['Calves'], pattern: 'calf-raise', role: 'isolation', sets: 3, reps: { low: 15, high: 20 }, rir: { low: 0, high: 1 }, restSec: { low: 60, high: 90 }, progression: 'lower', cue: 'Full stretch at the bottom, 1 sec pause at the top' });
    // Volume balance (each swap trades one slot for one slot, so session length does not change): a second overhead press becomes upper-chest
    // work, a third row becomes side-delt work, a second heavy squat becomes standing calf work, and the barbell row (low back, the day
    // after deadlifts and before squats) becomes a chest-supported row. Walking lunges stay.
    const drop = (s, n) => L[s].exercises.splice(find(s, n), 1);
    drop('PUSH B', 'DB Shoulder Press');
    L['PUSH B'].exercises.splice(1, 0, { name: 'Incline DB Press', muscleGroup: ['Chest'], pattern: 'incline-press', role: 'secondary', sets: 3, reps: { low: 8, high: 10 }, rir: { low: 1, high: 2 }, restSec: { low: 90, high: 120 }, progression: 'upper', cue: '30-45 degree bench, 3 sec lowering, full stretch; upper chest' });
    drop('PULL A', 'Single-Arm DB Row');
    L['PULL A'].exercises.splice(find('PULL A', 'Face Pulls'), 0, { name: 'Cable Lateral Raise', muscleGroup: ['Shoulders'], pattern: 'lateral-raise', role: 'isolation', sets: 3, reps: { low: 15, high: 20 }, rir: { low: 0, high: 1 }, restSec: { low: 60, high: 90 }, progression: 'upper', cue: 'Lead with the elbow, stop at shoulder height; lighter and higher reps than PUSH A' });
    drop('LEGS B', 'Front Squat');
    L['LEGS B'].exercises.push({ name: 'Standing Calf Raise', muscleGroup: ['Calves'], pattern: 'calf-raise', role: 'isolation', sets: 3, reps: { low: 12, high: 15 }, rir: { low: 0, high: 1 }, restSec: { low: 60, high: 90 }, progression: 'lower', cue: 'Pause 1 sec at the top and bottom' });
    Object.assign(L['PULL B'].exercises[find('PULL B', 'Barbell Bent-Over Row')], { name: 'Chest-Supported Row', pattern: 'horizontal-pull', reps: { low: 6, high: 8 }, cue: 'Chest on the pad: no low-back load right after deadlifts. Pull the elbows back, squeeze, 2 sec lowering' });
    // More direct arm work (the user's request, Dec 18): biceps on push days and triceps on pull days, when they are fresh, so each is
    // trained four times per rotation and gets about 15 direct sets a week.
    const arm = (name, muscle, pattern, low, high, cue) => ({ name, muscleGroup: [muscle], pattern, role: 'isolation', sets: 3, reps: { low, high }, rir: { low: 0, high: 1 }, restSec: { low: 60, high: 90 }, progression: 'upper', cue });
    L['PUSH A'].exercises.push(arm('Bayesian Cable Curl', 'Biceps', 'elbow-flexion', 10, 12, 'Face away from a low cable, arm behind the body; full stretch at the bottom (long head)'));
    L['PUSH B'].exercises.push(arm('Preacher Curl', 'Biceps', 'elbow-flexion', 10, 12, 'EZ bar or dumbbell on the pad; 3 sec lowering, no bounce at the bottom'));
    L['PULL A'].exercises.push(arm('Straight-Bar Pushdown', 'Triceps', 'elbow-extension', 10, 12, 'Elbows pinned at your sides, full lockout, 2 sec up'));
    L['PULL B'].exercises.push(arm('Single-Arm Cable Pushdown', 'Triceps', 'elbow-extension', 12, 15, 'One arm at a time, palm down or neutral; squeeze at lockout'));
    // Thicker lower abs and obliques: loaded, progressive work (8-12 reps, 1 rep from failure, add weight at the top of the range) on every
    // session, with the weighted work spread so each area is trained hard on at least two separate days.
    p.core.circuits = {
      A: { sessions: ['PUSH A', 'PUSH B'], exercises: [
        { name: 'Cable Crunch', sets: 3, target: '10-12 reps' },
        { name: 'DB Side Bend', sets: 3, target: '8-12/side' },
        { name: 'Serratus Punch (cable)', sets: 3, target: '15/side' },
      ] },
      B: { sessions: ['PULL A', 'PULL B'], exercises: [
        { name: 'Weighted Hanging Leg Raise', sets: 4, target: '8-12 reps' },
        { name: 'Cable Woodchop', sets: 3, target: '10/side' },
        { name: 'Hanging Oblique Knee Raise', sets: 3, target: '10/side' },
      ] },
      C: { sessions: ['LEGS A', 'LEGS B'], exercises: [
        { name: 'Decline Reverse Crunch', sets: 3, target: '12 reps' },
        { name: 'Landmine Rotation', sets: 4, target: '8/side' },
        { name: 'Ab Wheel', sets: 3, target: '10 reps' },
        { name: 'Banded Lateral Walk', sets: 2, target: '15/side' },
        { name: 'Hamstring and 90/90 Hip Stretch', sets: 2, target: '45 sec' },
      ] },
    };
    const z2 = (machine, alternatives, durationMin) => ({ type: 'Zone 2', machine, alternatives, durationMin, hrLow: 136, hrHigh: 148 });
    const hiit = (machine, alternatives, rounds, workSec, restSec) => ({ type: 'HIIT', machine, alternatives, rounds, workSec, restSec, targetAvgWatts: null });
    p.cardio.sessions = {
      'PUSH A': hiit('Stationary Bike', ['Rower', 'Stair Master', 'Treadmill'], 10, 30, 30),
      'PULL A': z2('Treadmill', ['Stationary Bike', 'Stair Master', 'Rower'], 30),
      'LEGS A': z2('Stationary Bike', ['Treadmill', 'Rower'], 20),
      'PUSH B': hiit('Rower', ['Stationary Bike', 'Stair Master', 'Treadmill'], 8, 40, 20),
      'PULL B': hiit('Stationary Bike', ['Stair Master', 'Treadmill'], 8, 20, 40),
      'LEGS B': z2('Treadmill', ['Stationary Bike', 'Stair Master'], 25),
    };
    return p;
  })();
  // ── Validation ─────────────────────────────────────────────────────
  const SESSIONS = ['PUSH A', 'PULL A', 'LEGS A', 'PUSH B', 'PULL B', 'LEGS B'];
  const SOURCES = ['built-in', 'agent', 'manual'];
  const ROLES = { compound: 'C', primary: 'P', secondary: 'S', isolation: 'I' };
  const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const range = (v, lo, hi) => isObj(v) && isInt(v.low, lo, hi) && isInt(v.high, lo, hi) && v.low <= v.high;
  const str = v => typeof v === 'string' && v.trim().length > 0;
  const MACHINE_RE = /^[A-Za-z0-9][A-Za-z0-9 ./&()-]{0,39}$/;
  const NO_MACHINE_RE = /ellipt\w*|ski\s?erg|air bike|assault(?: bike)?|fan bike/i; // the elliptical (disliked) and the SkiErg and fan-wheel bike (not at the user's gym) are never used

  // Returns a list of problems (empty when the document is usable).
  function validate(doc) {
    const errs = [], bad = (path, msg) => errs.push(`${path}: ${msg}`);
    if (!isObj(doc)) return ['program: must be an object'];
    if (!isInt(doc.version, 1, 1e9)) bad('version', 'must be a whole number, 1 or more');
    if (!SOURCES.includes(doc.source)) bad('source', 'must be "built-in", "agent" or "manual"');
    if (doc.deloadWeeks !== undefined && !(Array.isArray(doc.deloadWeeks) && doc.deloadWeeks.every(d => /^\d{4}-\d{2}-\d{2}$/.test(d)))) bad('deloadWeeks', 'must be a list of YYYY-MM-DD dates (the first day of each pull-forward deload week)');
    if (!isObj(doc.sessions)) bad('sessions', 'must be an object');
    else {
      for (const s of SESSIONS) {
        const sec = doc.sessions[s], p = `sessions["${s}"]`;
        if (!isObj(sec) || !Array.isArray(sec.exercises) || !sec.exercises.length) { bad(p, 'needs a non-empty "exercises" list'); continue; }
        sec.exercises.forEach((e, i) => {
          const q = `${p}.exercises[${i}]`;
          if (!isObj(e)) return bad(q, 'must be an object');
          if (!str(e.name)) bad(q + '.name', 'required');
          if (!(Array.isArray(e.muscleGroup) ? e.muscleGroup.length >= 1 && e.muscleGroup.length <= 2 && e.muscleGroup.every(str) : str(e.muscleGroup))) bad(q + '.muscleGroup', 'one or two group names');
          if (!isInt(e.sets, 1, 20)) bad(q + '.sets', 'whole number 1–20');
          if (!range(e.reps, 1, 100)) bad(q + '.reps', '{ "low", "high" } with low <= high');
          if (!range(e.rir, 0, 10)) bad(q + '.rir', '{ "low", "high" } with low <= high');
          if (!(isInt(e.restSec, 0, 1800) || range(e.restSec, 0, 1800))) bad(q + '.restSec', 'seconds, or { "low", "high" }');
          if (e.progression !== 'upper' && e.progression !== 'lower') bad(q + '.progression', 'must be "upper" or "lower"');
          if (e.methods !== undefined && !(Array.isArray(e.methods) && e.methods.every(str))) bad(q + '.methods', 'must be a list of text tags');
          if (e.role !== undefined && !(e.role in ROLES)) bad(q + '.role', 'must be compound, primary, secondary or isolation');
          if (e.perSide !== undefined && e.perSide !== 'arm' && e.perSide !== 'leg') bad(q + '.perSide', 'must be "arm" or "leg"');
          if (e.cue !== undefined && typeof e.cue !== 'string') bad(q + '.cue', 'must be text');
          if (e.pattern !== undefined && !(typeof e.pattern === 'string' && /^[a-z][a-z-]{1,29}$/.test(e.pattern))) bad(q + '.pattern', 'must be a lowercase movement pattern such as "horizontal-press" or "hip-hinge"');
          if (e.targetLb !== undefined && !(typeof e.targetLb === 'number' && e.targetLb > 0 && e.targetLb <= 2000)) bad(q + '.targetLb', 'must be a weight in lb, 1–2000');
        });
      }
      for (const s of Object.keys(doc.sessions)) if (!SESSIONS.includes(s)) bad(`sessions["${s}"]`, 'unknown session');
    }
    const circ = doc.core && doc.core.circuits;
    if (!isObj(circ)) bad('core.circuits', 'must be an object with circuits A, B and C');
    else {
      const seen = new Set();
      for (const c of ['A', 'B', 'C']) {
        const x = circ[c], p = `core.circuits.${c}`;
        if (!isObj(x)) { bad(p, 'required'); continue; }
        if (!Array.isArray(x.sessions) || !x.sessions.length || !x.sessions.every(s => SESSIONS.includes(s))) bad(p + '.sessions', 'list of session names');
        else x.sessions.forEach(s => { if (seen.has(s)) bad(p + '.sessions', `${s} is in more than one circuit`); seen.add(s); });
        if (!Array.isArray(x.exercises) || !x.exercises.length) bad(p + '.exercises', 'non-empty list');
        else x.exercises.forEach((e, i) => {
          if (!isObj(e) || !str(e.name) || !isInt(e.sets, 1, 20) || !str(e.target)) bad(`${p}.exercises[${i}]`, 'needs name, sets (whole number) and target (text such as "15 reps" or "12/side")');
        });
      }
      for (const s of SESSIONS) if (!seen.has(s)) bad('core.circuits', `${s} is not assigned to a circuit`);
    }
    const cs = doc.cardio && doc.cardio.sessions;
    if (!isObj(cs)) bad('cardio.sessions', 'must be an object');
    else for (const s of SESSIONS) {
      const c = cs[s], p = `cardio.sessions["${s}"]`;
      if (!isObj(c)) { bad(p, 'required'); continue; }
      if (!(str(c.machine) && MACHINE_RE.test(c.machine))) bad(p + '.machine', 'required machine name (letters, numbers, spaces and . / & ( ) - only, up to 40 characters)');
      else if (NO_MACHINE_RE.test(c.machine)) bad(p + '.machine', `the ${c.machine.match(NO_MACHINE_RE)[0].toLowerCase()} is not used in this program`);
      if (c.alternatives !== undefined && !(Array.isArray(c.alternatives) && c.alternatives.every(m => str(m) && MACHINE_RE.test(m)))) bad(p + '.alternatives', 'list of machine names');
      else if ((c.alternatives || []).some(m => NO_MACHINE_RE.test(m))) bad(p + '.alternatives', `the ${(c.alternatives.find(m => NO_MACHINE_RE.test(m))).match(NO_MACHINE_RE)[0].toLowerCase()} is not used in this program`);
      if (c.type === 'HIIT') {
        if (!isInt(c.rounds, 1, 40)) bad(p + '.rounds', 'whole number 1–40');
        if (!isInt(c.workSec, 5, 600)) bad(p + '.workSec', 'seconds, 5–600');
        if (!isInt(c.restSec, 0, 600)) bad(p + '.restSec', 'seconds, 0–600');
        if (c.targetAvgWatts != null && !(typeof c.targetAvgWatts === 'number' && c.targetAvgWatts > 0 && c.targetAvgWatts < 2000)) bad(p + '.targetAvgWatts', 'watts, or null');
      } else if (c.type === 'Zone 2') {
        if (!isInt(c.durationMin, 5, 240)) bad(p + '.durationMin', 'minutes, 5–240');
        if (!isInt(c.hrLow, 60, 220) || !isInt(c.hrHigh, 60, 220) || c.hrLow > c.hrHigh) bad(p + '.hrLow/hrHigh', 'heart rates in bpm with hrLow <= hrHigh');
      } else bad(p + '.type', 'must be "HIIT" or "Zone 2"');
    }
    return errs;
  }

  // ── Conversion to the row structures the app renders from ──────────
  const fmtRest = r => {
    const lo = isObj(r) ? r.low : r, hi = isObj(r) ? r.high : r;
    const min = n => n >= 120 && n % 60 === 0;
    if (min(lo) && min(hi)) return lo === hi ? `${lo / 60} min` : `${lo / 60}–${hi / 60} min`;
    return lo === hi ? `${lo} sec` : `${lo}–${hi} sec`;
  };
  const fmtRange = (r, suffix) => (r.low === r.high ? `${r.low}` : `${r.low}–${r.high}`) + (suffix ? '/' + suffix : '');
  const groups = e => (Array.isArray(e.muscleGroup) ? e.muscleGroup : [e.muscleGroup]).slice(0, 2);

  // [name, method, sets, reps, rest, cue, kind] per session, as the app has always used them.
  function liftTables(doc) {
    const out = {};
    for (const s of SESSIONS) out[s] = doc.sessions[s].exercises.map(e => [
      e.name,
      e.methods && e.methods.length ? e.methods.join(' + ') : `RIR ${fmtRange(e.rir)}`,
      String(e.sets), fmtRange(e.reps, e.perSide), fmtRest(e.restSec), (e.cue || '') + (e.targetLb ? `${e.cue ? '. ' : ''}Target load: ${e.targetLb} lb` : ''), ROLES[e.role || 'compound'],
    ]);
    return out;
  }
  // [name, sets, target] per session.
  function coreTables(doc) {
    const out = {};
    for (const c of Object.values(doc.core.circuits)) for (const s of c.sessions) out[s] = c.exercises.map(e => [e.name, String(e.sets), e.target]);
    return out;
  }
  const HIIT_NOTE = 'Work intervals in Zone 4–5 (160–185 bpm); rest intervals back to Zone 2–3 (136–155 bpm).';
  const MACHINES = ['Treadmill', 'Stationary Bike', 'Rower', 'Stair Master'];
  function cardioTables(doc) {
    const out = {};
    for (const s of SESSIONS) {
      const c = doc.cardio.sessions[s], alts = c.alternatives || MACHINES.filter(m => m !== c.machine);
      if (c.type === 'HIIT') {
        out[s] = { type: 'HIIT', duration: c.rounds + 5, rounds: c.rounds, maxRounds: c.rounds, recommended: c.machine, alts, workSec: c.workSec, restSec: c.restSec, targetAvgWatts: c.targetAvgWatts ?? null, protocol: `${c.workSec} sec on / ${c.restSec} sec off`, note: HIIT_NOTE };
      } else {
        out[s] = { type: 'Zone 2', duration: c.durationMin, recommended: c.machine, alts, note: `Full-sentence pace: incline treadmill 3.5–4 mph at 8–10%, or bike. Hold ${c.hrLow}–${c.hrHigh} bpm.` };
      }
    }
    return out;
  }
  function zone2(doc) {
    const z = Object.values(doc.cardio.sessions).find(c => c.type === 'Zone 2');
    return z ? [z.hrLow, z.hrHigh] : [136, 148];
  }
  // name -> { progression, muscleGroup } across every session (first entry wins).
  function exerciseIndex(doc) {
    const idx = {};
    for (const s of SESSIONS) for (const e of doc.sessions[s].exercises) (idx[e.name] ||= { progression: e.progression, muscleGroup: groups(e) });
    return idx;
  }
  const bySession = (doc, s, name) => (doc.sessions[s] || { exercises: [] }).exercises.find(e => e.name === name);

  // A sample document is safe to import: accept it only when it validates, with `built` giving the derived tables.
  function build(doc) {
    const errors = validate(doc);
    if (errors.length) return { ok: false, errors };
    return { ok: true, doc, lifting: liftTables(doc), core: coreTables(doc), cardio: cardioTables(doc), z2: zone2(doc), index: exerciseIndex(doc) };
  }
  // Label stored on workouts and drafts so records say which program built them: "b1" built-in v1, "a3" agent v3, "m2" manual v2.
  const tag = doc => `${doc.source[0]}${doc.version}`;

  return { BUILTIN, RCFA, RECOMP, DEFAULT: RECOMP, SESSIONS, validate, build, tag, liftTables, bySession, fmtRest };
});
