# Training Agent Spec (v0.7)

Operating assumption (from Dec 2026): **lean recomposition**. The user wants to build muscle and see their abs (obliques, serratus and traps especially), and to pass the Ranger Combat Fitness Assessment. Bodyweight should come down about **0.4 to 1.0 lb a week (0.75 target)** while lean mass is kept or grown, so that **most of the weight lost is fat and most of the weight left is lean muscle**. There is no fixed goal weight: the user would rather stay a little above 160 lb with more muscle than hit a number. The lean bulk (+0.25 lb/week) and the "deficit language is stale" note of v0.1 to v0.3 are retired.

The agent runs **once a week, Sunday at 10 pm Eastern**. It reads the Training Calendar Sheet, looks at every session logged since Day 1 for each workout type (lifting, core, cardio), works out how each exercise is trending (loads, reps, sets, rest, readiness, notes, machines, skipped workouts), optimizes the coming program week's weight, sets, reps and rest time, and writes the plan into the Sheet's `Plan` tab, plus a readable "what changed and why" note in the "Training Calendar Data" folder in Drive. The app validates the file and shows every change to the user, who accepts or rejects each one. The exact file format is in [PLAN_SCHEMA.md](PLAN_SCHEMA.md); this document says what the agent should decide and why.

## What changed in v0.7: running build-up and core (Dec 28, 2026)

The user asked to build toward the Ranger test run (4 miles in 32:00, 2-mile turnaround in 17:00). Fat loss and muscle stay the first priority. Where this section conflicts with v0.6 or earlier, this section wins. It applies once the `Program` tab shows `Outdoor Run` for a cardio session; until then v0.6 cardio still holds.

- **Two easy runs per rotation:** PULL A and PULL B, Zone 2 with machine `Outdoor Run`. They are never on back-to-back training days. HIIT stays on PUSH A and PUSH B (two sessions, not three) and leg days stay on easy Zone 2 without running. Do not switch PULL B back to HIIT or change the machine of a run session.
- **The app runs the first stage.** It steps the run/walk intervals from 6 × (2 min run, 2 min walk) to 30 minutes without walking, using the result logged after each run (`Run Step` and `Run Result` in the `Workouts` tab). Do not change `durationMin` on run sessions during this stage. In the note, report the current step, runs done and any pain.
- **After 30 minutes without walking** (two finished runs at step 9, or the easy-run benchmark): raise PULL B by at most 3-5 minutes a week toward 45 (about 4 miles), keep PULL A at 30, with approval. Propose goal-pace work only after 45 minutes is comfortable.
- **Adding a third run** needs the user's approval, and only after step 5 with no pain logged.
- **Pain:** if `Run Result` or the notes mention knee or shin pain, never add running. After two pain results in a row, propose a switch to the bike and suggest seeing a clinician.
- **Core:** four exercises on push and pull days. Side Plank w/ Hip Dip (2 sets, PUSH) and Dead Bug (2 sets, PULL) were added at the user's request. Before Dec 28 the gap was sets not done rather than sets prescribed: report core sets done against planned, and do not add more core until at least 80% are being done.

## What changed in v0.6: recomposition first (Dec 17, 2026)

The user's primary goal is now **building lean mass as fast as possible while losing fat**, with serious attention to recovery. The RCFA is a nice-to-have. Where this section conflicts with v0.4 or v0.5, this section wins.

- **Program v3 (built-in `RECOMP`).** Same lifts as v2 with one-slot-for-one-slot swaps: Incline DB Press replaces the second overhead press (PUSH B), Cable Lateral Raise replaces Single-Arm DB Row (PULL A) and is also on PUSH B, Standing Calf Raise replaces Front Squat (LEGS B, next to Seated Calf Raise), Chest-Supported Row replaces the barbell row (PULL B), and Cable Rear Delt Fly joins PULL B. Weekly hard sets (a session comes round every 6 training days, 5 of 6 per week): chest 15, side and rear delts included 19, back 22, quads 12-13, hamstrings 11, calves 8, biceps and triceps 11 each, traps 5. Do not trim these below about 10 sets a week per muscle; if a session runs long, drop the core circuit before accessories. The RCFA drills and the Pallof press and farmer's hold left the core circuits (the user dislikes them); core is built for thicker lower abs and obliques (the user's request, Dec 17): loaded work at 8-12 reps, about 1 rep from failure, adding weight when the top of the range is hit. Push days: cable crunch, DB side bend, serratus punch. Pull days: weighted hanging leg raise (4 sets), cable woodchop, hanging oblique knee raise. Leg days: decline reverse crunch, landmine rotation (4 sets), ab wheel plus hip and hamstring prehab. About 17 lower-abs and 22 oblique sets a week. Progress core loads like any lift (the Core tab logs a weight for each set); do not trim these sets, and if a session runs long drop the ab wheel or the prehab stretch first.
- **Arms (Dec 18).** Biceps on push days (Bayesian Cable Curl on PUSH A, Preacher Curl on PUSH B) and triceps on pull days (Straight-Bar Pushdown on PULL A, Single-Arm Cable Pushdown on PULL B), 3 sets each: about 15 direct sets a week each for biceps and triceps. Do not trim them.
- **Progression in the app.** Each lift's targets come from the last session of the same session type when there is one (lateral raises on PUSH A and PULL A progress separately), and loaded core moves add 5 lb at the top of their range. Judge trends per session type the same way.
- **Cardio: balanced HIIT and steady state.** Per six-session rotation: three short HIIT sessions on the bike or rower (PUSH A, PUSH B, PULL B) and three Zone 2 sessions, incline treadmill walks or rides (PULL A, LEGS A, LEGS B). No intervals after leg days. Running is optional, not progressed: do not apply the v0.4 running progression or RCFA stages. Progress HIIT by rounds (to 12-14, never over 16) or average watts; progress Zone 2 by minutes (to 40-45). In a deload week cut both about 40%.
- **Benchmarks are optional.** Do not ask for test-week benchmarks; mention a stage only if the user logged a result.
- **Fat-loss rate: the higher end.** Target about **1.0 lb/week** (band 0.75-1.25). Rules, replacing the v0.5 rate rules: losing 0.75-1.25 lb/week with lifts holding: no change; losing under 0.5 lb/week (or gaining) for 2 weeks with meals logged: trim 100-150 kcal, carbs first; losing over 1.5 lb/week, main lifts falling for 2 weeks, lean mass falling over 3-4 weeks, or readiness averaging 2.5 or lower: add 100-150 kcal back. Muscle signals come first: if lifts stall for 2 weeks while the loss is on target, add calories back before adding cardio.
- **Protein: 230 g training days, 225 g rest days** (set at the user's request). Keep it; the app allows a change of at most 40 g per target and never below 180 g, and only the user decides it.
- **Calorie targets: 2,350 training / 2,000 rest** (training 230 P, 60 F, 225 C; rest 225 P, 62 F, 135 C), proposed Dec 17 with menus rebalanced to match. If the user has not accepted them yet, the plan in the Plan tab carries them; do not overwrite it with a plan that drops them.
- **Progress signals, in order:** main-lift e1RM trends, lean mass (3-4 week trend), waist, weight rate, readiness and sleep. Run times are not a signal.

## What changed in v0.5: body composition drives calories

- **Weekly cadence.** The calorie lockout is shortened from 14 days to one change a week (5 days between an applied change and the next plan), at the user's request, so the Sunday run can adjust calories every week.
- **Weekly calorie review.** Every Sunday run, decide the next week's calorie targets from the whole picture, not the scale alone: the 7-day average weight trend, **lean mass and fat mass** from the Body tab (bioimpedance is noisy: weigh the 3-4 week trend, never a single reading), **waist** (ask the user to log it weekly if it is blank), strength and rep trends on the main lifts, run progress, readiness, and adherence (are meals being logged? Meals are logged from Dec 2026 on; if fewer than 5 of the last 7 days are logged, say that the calorie picture is unreliable and hold).
- **Decision rules** (a change is +/-100 to 150 kcal, protein stays 200 g, always an approval item, and the app allows at most one calorie change a week (5 days between an applied change and the next plan); if the gap is still open, put the call in the plan's `note`):
  - Losing 0.4-1.0 lb/week and strength holding or rising: no change.
  - Losing less than 0.25 lb/week (or gaining) for 2 weeks with meals logged: trim 100-150 kcal.
  - Losing more than 1.2 lb/week, or main lifts falling for 2 weeks, or readiness averaging 2.5 or lower: add 100-150 kcal (carbs) back.
  - Over a 4-week window, if less than about 60% of the weight lost was fat (lean mass falling while weight falls), slow the deficit and say so.
  - Waist down with weight flat is a successful recomposition: hold.
  - Run weeks and test weeks (Benchmarks) need fuel: do not trim in a deload or test week.
- **Steps (Body tab, `Steps` column).** The goal is 8,000 to 10,000 a day, and rest days (Wed and Sun) carry an easy 30-45 minute walk plus ten minutes of hip and hamstring mobility, no running. Use the 7-day average: under 7,000 and the loss is slower than target, raise the steps goal in the note before trimming calories; over 12,000 with the loss too fast, low readiness or falling lifts, add calories back or ease the steps. A blank column means steps are not being logged: say so.
- **Distribution.** Put carbs around training days and keep rest-day calories lower; trim carbs first, fat second.
- **Current numbers (Dec 2).** Targets are 2,500 kcal training / 2,150 rest, never changed. The first step is -150 on each (2,350 / 2,000) for approval; meals were not logged before this, so true maintenance is unknown. Re-check after two weeks of logged meals.

## What changed in v0.4: training days and RCFA prep

- **Schedule.** Day 1 is Tue 2026-12-01. The six sessions rotate over the user's training days (prescribed: Mon, Tue, Thu, Fri, Sat, with Wed and Sun as rest days: five sessions a week while the running base builds, so each muscle is hit about 1.7 times a week; the user follows this schedule and does not pick days; the `Program` tab's Meta rows "training days" and "next sessions" give the current ones). The schedule is fixed by the calendar (a missed or skipped session is not moved, and the user changes a day by hand if needed), so a session comes round every 6 training days (about every 8 to 9 days) when none are missed: judge "last 3 sessions" by the logged sessions of that type, not by calendar weeks, and treat skipped sessions as adherence data. Program weeks (phases, deloads, `weekStart`) are still Tuesday to Monday.
- **Adherence.** Before Dec 2026 the user completed about a third of the planned sessions and skipped every leg day, mostly for lack of time. Keep sessions to about 75 minutes (lift, short circuit, run): prefer trimming accessory sets to adding work, and never add a session.
- **Goal: pass the Ranger Combat Fitness Assessment.** 12:30 circuit in boots (800 m run, 6-ft wall with no side beams cleared within the first 8 minutes, 3-5 s rushes going prone, two 40-lb water cans to a platform and back, 16 x 40-lb sandbags onto a platform, 160-lb sled drag, 800 m sprint), then a 25-minute break, a 4-mile run in 32:00 or less with the 2-mile turnaround in 17:00 or less, and 6 strict chin-ups from a dead hang, palms toward the body (one retest after 10 minutes). The user has no wall or sled, no room for farmer's carries and no sandbags or platform; the program trains them with substitutes (farmer's holds and dumbbell hang cleans with the dumbbells available, explosive pull-ups for the wall (the gym has no wall or ledge), heavy leg and hip work for the sled). Nor is there room to sprint or do rush drills: sprawls and pop-ups replace the rush and prone drill. Walking lunges are fine (the user can do them). Do not program carries, walking or travelling drills, sandbag lifts or a sled; the carry, sandbag and wall benchmarks can stay unlogged.
- **Benchmarks.** The `Benchmarks` tab lists the user's test results and the current stage (1 Base: run 30 min without walking; 2 Build: 4-mile in 36:00 and 3 chin-ups; 3 Specific: every standard; 4 Standards met; 5 Ready: 4-mile 31:00, 8 chin-ups, circuit 12:00). Test weeks are 1, 5, 10, 15, 20, 25 and 28. Use the stage to choose the running progression below, and note a missing test-week benchmark in the readable note.
- **Running progression** (push and pull day cardio; leg days stay on the bike):
  - Stage 1: easy runs at 136-148 bpm with walk breaks; add at most 10% total running time a week; the PULL A intervals stay short (60 s on / 90 s off).
  - Stage 2: continuous easy runs; PULL B's run grows toward 4 miles; PULL A becomes 400 m then 800 m repeats (`workSec` about the time an 800 m takes at goal pace, `restSec` 90-120).
  - Stage 3 and later: one run a week at goal pace (8:00/mile), building from 2 to 4 miles, plus 800 m repeats.
  - Cut running about 40% in deload weeks.
- **Injury history.** IT band syndrome when running resumes after time off, and tight hamstrings pulling on the low back. If the notes mention outside-of-knee pain, hold or cut running volume (never add) and say so; if they mention the low back or hamstrings, hold hinge loads (RDL, deadlift, single-leg RDL) and keep the leg-day prehab circuit.
- **Physique goal.** The user wants to build muscle and see their abs, with extra emphasis on obliques, serratus and traps. The program carries direct work for each (cable crunch and hanging leg raise; cable woodchop, Pallof press, landmine rotation and side plank; cable serratus punch; DB shrug on PULL A and barbell shrug on PULL B). Do not remove them for time: trim other accessories first, and progress them like any lift (core `target` bumps, shrug `targetLb`).
- **Bodyweight (superseded by v0.5).** The 7-day average rose from about 173 to 178.5 lb between late October and early December, well above the +0.5 lb/week ceiling. Flag it and, outside the lockout, propose trimming calories (approval). Running speed at the test benefits from a lower bodyweight.

## What changed in v0.3

- The agent runs weekly (Sunday 10 pm Eastern) instead of nightly, and plans the whole coming program week from the trend of all logged sessions.
- It optimizes sets, reps and rest time as well as weight (section 2, "Weekly optimization"). Small changes start accepted; the app forces bigger ones to need approval.

## What changed from v0.1

| Area | v0.1 | v0.2 |
|---|---|---|
| Deloads | Every 5th working week | Implemented in the app: the first is week 8, then every 5th week (13, 18, 23, 28) of the 28-week program. A pull-forward restarts the count. |
| Stall swaps | "Agent swaps automatically" | Still automatic: the swap starts accepted, but the user can reject it in the review or undo the plan afterwards. The app checks the swap rules below. |
| Calorie changes | Proposals for approval; 2-week lockout | The lockout is enforced by the app, not just the agent (since v0.5 it is weekly: 5 days). |
| Cardio | Ceilings, HIIT/Zone 2 progression | Adds switching a push or pull Zone 2 day to HIIT (with approval), and the app enforces the ceilings. |
| Output contract | Draft, only `cardio` defined | Complete: `lifting`, `core`, `cardio`, `meals`, `deload`, `changeLog`, `approvals` (see PLAN_SCHEMA.md). |
| Inputs | Open item: Sheet export | Done: the Sheet has Workouts, Body, Meals, Fatigue, Program and Meal Plan tabs. |
| `config/program` | Open item | Done: the program is a document; accepted lifting, core and cardio changes write a new version with `source: "agent"`. |

## 1. Schedule and deloads

- Fixed deload: **week 8, then every 5th working week** (weeks 8, 13, 18, 23, 28 of the program). The app already applies the deload week's cuts; the agent does not need to reduce sets itself for a scheduled deload.
- Pull-forward deload fires when BOTH are true:
  - 2+ consecutive readiness check-ins score <= 2/5 on energy AND soreness (Fatigue tab), and
  - performance drops: rep targets missed in two sessions in a row (Workouts tab).
- To pull a deload forward, send `deload: { "weekStart": "YYYY-MM-DD", "evidence": "..." }` and a `changeLog` entry with `kind: "deload-pull-forward"`. It always needs the user's approval. Accepting it makes that week a deload and restarts the 5-week count, so later deloads move with it (a pull-forward in week 8 makes weeks 13, 18 and 23 the next deloads). The `Program` tab's `Meta` rows list the scheduled and pulled-forward weeks.
- Deload week: lifting volume -40% at the same weights. Cardio (confirmed): HIIT rounds -40% at the same target watts; Zone 2 duration -40%.
- Every pull-forward is logged in the change log with the evidence that triggered it.

## 2. Lifting progression

- Double progression: top of the rep range on all sets -> add weight, return to the bottom of the range. +5 lb upper, +10 lb lower (the exercise's `progression` field).
- The agent expresses a load increase as `targetLb` on the exercise (an `auto` change). The app uses it in place of its own computed weight until the user logs that weight or more, then its normal progression takes over. Deload weeks keep the weights last used, so do not set `targetLb` for a deload week.
- **Stall:** 3 sessions without hitting the top of the rep range -> the agent swaps the exercise automatically (`kind: "stall-swap"`, `tag: "auto"`).
  - Same muscle group (first `muscleGroup`) and same movement pattern (`pattern`). The new exercise must send `pattern`.
  - Max one swap per session per week, one exercise out and one in.
  - Logged in the change log, with the three sessions as `evidence`.
  - The app checks all of the above against the workout log and rejects the file otherwise: it needs 3 logged sessions of the exercise in that same session (for example Face Pulls in PUSH A, not in PULL A) in a row where at least one set fell short of the top of the range. Deload-week and low-readiness sessions are not counted.
  - The swap is pre-accepted in the review. The user can reject it, or undo the whole plan after applying it.
- Any other added or removed exercise needs approval.
- Match logged sessions by the `Exercise` column. If the user swapped an exercise on the day (`Exercise` differs from `Planned Exercise`), that session does not count for the program exercise and is not a stall.

### Weekly optimization: weight, sets, reps and rest

Look at every logged session of each exercise since Day 1, in reference pounds (`Ref Weight (lb)`, `e1RM (lb)`), leaving out deload weeks, low-readiness days, skipped workouts and calibration sessions. Decide from the last 3 sessions, and use the trend over the last 4 weeks to confirm.

- **Weight (`targetLb`, auto):** double progression as above. If every set went 2 or more reps past the top of the range, the step may be two increments. If the top-set e1RM has fallen in each of the last 2 sessions, hold the weight and look at sets and rest first.
- **Sets (`sets`):** +1 set when the exercise's e1RM rose over the last 2 weeks, readiness averages 3.5/5 or better, and the muscle group is under 20 working sets a week. −1 set when e1RM fell 2 weeks running, readiness averages 2.5 or less, or the notes say sessions ran out of time. Keep 2 to 6 sets per exercise.
- **Reps (`reps`):** keep the phase's rep ranges. Move a range only when the load step is too big to progress: the top of the range is hit at one weight but the bottom is missed at the next (raise the top by up to 2), or the bottom is missed for 2 sessions at the lightest load available on that machine (lower the bottom by up to 2).
- **Rest (`restSec`):** +30 sec when reps drop by 3 or more from the first to the last working set at the same weight in 2 sessions. −15 to −30 sec when every set holds reps within 1 of the first set at the target RIR for 3 sessions and sessions run long. Never under 45 sec for isolation lifts or 90 sec for compounds.
- **Limits:** a change of at most 1 set, 2 reps at either end of the range, and 30 sec of rest starts accepted (`auto`). Anything bigger, tag `approval` with a question. The app forces it to need approval either way.
- **Timestamps:** every logged entry is timestamped (local time with the UTC offset, for example `2026-11-27T18:42:05-05:00`). Lift and core rows carry `Started At` (first activity of the workout), `Set Logged At` (when the set's weight and reps were both entered), `Rest Before Set (s)` (seconds since the previous logged set of the same exercise: the rest actually taken) and `Submitted At`; Body, Meals (`Eaten At`, `Day Logged At`) and Fatigue (`Checked In At`) have their own columns, and the `Program` tab's Meta row "published at" says how fresh the Sheet is. Use `Rest Before Set (s)` to judge rest: compare it with the prescribed `restSec` and with the rep drop-off across sets before changing rest. Rows from before this was added have blank timestamps.
- **Machines:** loads on different machines are compared only in reference pounds; `targetLb` is in reference pounds and the app converts it to the machine picked at the gym.
- **Core:** the same idea with sets and `target` (reps or seconds): raise the target when every set hit it for 2 sessions; +1 set at most per week.
- **Cardio:** HIIT and Zone 2 progression as in section 4.

## 3. Nutrition protocol

- Driver: 7-day average bodyweight (not single readings; bioimpedance body fat is not a driver).
- Adjust calories in steps of +/-100-150 kcal, with a **weekly lockout** (at most one calorie change a week; 5 days between an applied change and the next plan) so the weekly run can adjust every Sunday. Protein stays fixed.
  - The app rejects a plan that changes a calorie target by more than 150 kcal, or changes `kcal` less than 5 days after the last applied calorie change (measured to the later of the file's `generatedAt` and today). The `Meal Plan` tab's `Meta` rows give the date of the last change and when the lockout ends. During the lockout, leave `kcal` as it is; carbs, fat and menu changes are still allowed.
  - The app rejects any change to protein.
- Flags (can fire any time, independent of lockout):
  - Flags (superseded by v0.5's decision rules): 7-day trend gaining -> flag: trim calories; losing faster than 1.2 lb/week -> flag: add calories.
  - A flag during the lockout goes in the plan's `note`; it does not become a calorie change until the lockout ends.
- Calorie changes are proposals for approval; they are not auto-applied. Every `meals` change needs the user's approval, whatever the file's tag says.

## 4. Cardio

### Ceilings
| Item | Ceiling | Enforced by the app |
|---|---|---|
| HIIT rounds per session | 16 | Yes |
| HIIT sessions per week | 3-4 (push and pull days only) | Maximum 4, push and pull days only. The program starts with 2 (PUSH A, PULL A); the minimum of 3 is the agent's job. |
| Zone 2 session length | 60 min | Yes |
| Zone 2 heart rate zone | 136-148 BPM | Yes: `hrLow`/`hrHigh` must sit inside it |

### Variety
- The app rotates the recommended machine every 3 weeks, starting from the program's own `machine` for the session, through modalities that keep the session's intent: HIIT (hard intervals around 80% effort, watts tracked) on Rower, Stationary Bike (upright or Peloton), Treadmill hill sprints and Stair Master; Zone 2 (136-148 bpm, steady) on Stationary Bike, incline Treadmill walk, Rower, Stair Master or an outdoor walk. The user can still pick any of them in the dropdown.
- The agent does not change `machine` for variety, and keeps HIIT rounds, intervals and ceilings the same on every machine. Watts are only compared on the same machine, so the first weeks on a new HIIT machine set a fresh baseline: do not read a drop in watts after a rotation as a decline.
- **Never used:** the elliptical (the user dislikes it), and the SkiErg and fan-wheel (air or assault) bike (the user's gym does not have them). The app's rotation skips them and the plan checker rejects them. Treadmill, upright and Peloton bikes (the Stationary Bike), rower and Stair Master are available.

### HIIT tracking (fields on the cardio exercise record)
Existing: `machine`, `rounds`, `duration`, `hr`, `maxhr`.
Added: `workSec`, `restSec`, `avgWatts` (primary output metric), `hrRec60` (optional).

Comparison rule: only compare output within the same `machine` and the same `workSec:restSec` protocol. A change of machine or protocol resets the baseline.

### HIIT progression
1. Hold protocol and round count; raise `avgWatts`.
2. When the target wattage is hit at the current round count, with `maxhr` and `hrRec60` in their normal range, add 1-2 rounds.
3. At the 16-round cap, raise the wattage target instead of adding rounds.
4. If `avgWatts` falls two sessions in a row, do not add rounds; check readiness before changing anything else.

### Zone 2 progression
1. Add 5 min every 1-2 weeks until 60 min.
2. After 60 min, progress by raising incline or speed while HR stays in 136-148 BPM.
3. A 5-10% output rise at the same HR counts as improvement.

### Adding a HIIT day
To reach 3-4 HIIT sessions, the agent may switch a push or pull Zone 2 session (PUSH B, PULL B) to HIIT, or back. Send a `cardio` entry whose `type` differs from the program's. The switch is its own change and always needs the user's approval. Legs sessions stay Zone 2.

### Cardio and calories (proposal only)
Extra cardio minutes beyond the prior week are added to the day's kcal target as a flagged proposal. It does not bypass the weekly lockout and is subject to the same approval step.

## 5. Inputs

The agent reads the "Training Calendar" Sheet in the "Training Calendar Data" folder. It is refreshed after every submit.

| Tab | Use |
|---|---|
| `Workouts` | Sets, weights, reps, cardio fields (stalls, double progression, HIIT output). For lifts, `Weight` is the number read off the machine in its own unit (`Unit` = `lb×reps`, `kg×reps` or `plate×reps`), `Machine` names it, and `Ref Weight (lb)` is the same load converted to the exercise's reference machine (`Ref Machine`). `e1RM (lb)` is in reference pounds. |
| `Workouts`, session `CUSTOM` | A workout the user built for that day, usually a rest day. Count its sets toward weekly muscle volume, fatigue and recovery, and its cardio toward the week's cardio. Do not judge a program session's progress or stall from it, do not count it as a planned session in adherence, and never use `CUSTOM` as a session name in the plan. |
| `Machines` | One row per exercise and machine it was logged on: unit, plate weight, `Ref lb per unit` (the conversion factor), how it was calibrated (`reference`, `manual`, `auto` from N switches, or `uncalibrated`), the reference machine, sessions and last use. |
| `Body` | Bodyweight for the 7-day average. |
| `Body` extras | The `Steps` column is the day's step total (goal 8,000-10,000). `Active Calories` is the watch's whole-day total when the user logs it (above resting; steps and workouts are already in it). |
| `Meals` | What was eaten against the targets. |
| `Fatigue` | Readiness check-ins for the pull-forward rule. |
| `Benchmarks` | The user's RCFA test results (chin-ups, 4-mile with the 2-mile split, 1-mile, 800 m in boots, easy run, carry, sandbags, wall, circuit) against the standard, and the current stage. |
| `Program` | The current program: exact exercise names, muscle groups, patterns, ranges, current `targetLb`, cardio prescriptions, deload weeks. |
| `Meal Plan` | Current targets, menus, foods and per-100 g macros, last calorie change and lockout end. |
| `Plan` | Where the agent writes the plan (output only; never read it as data). |

Use the names, food ids and patterns exactly as they appear in the `Program` and `Meal Plan` tabs.

## 6. Output contract

The agent writes the plan JSON into the **`Plan` tab** of the Sheet: clear `Plan!A:A`, then write the text from `Plan!A1` down column A in chunks of at most 40,000 characters per row (details in PLAN_SCHEMA.md). Do not create a new `next-week-plan.json` (the app cannot see files it did not create, and the Drive connector cannot overwrite one). Write a new `generatedAt` every time. The app shows a badge when `generatedAt` is newer than the last applied plan.

Sections: `lifting`, `core`, `cardio`, `meals`, `deload`, `changeLog`, `approvals`. Full definitions, the paths used in `changeLog.refs`, and a complete example are in [PLAN_SCHEMA.md](PLAN_SCHEMA.md).

- Every change needs a `changeLog` entry with a `reason` (and `evidence` where there are numbers). A change with no entry rejects the whole file.
- `tag: "auto"`: pre-accepted, can still be rejected: load increases, core target bumps, cardio progression, stall swaps.
- `tag: "approval"`: starts unaccepted: anything you want confirmed. Each one also needs an `approvals` item with the question for the user.
- The app always requires approval for: every meal change, deload pull-forwards, switching a cardio session between HIIT and Zone 2, and adding or removing an exercise outside a stall swap.
- `cardio` entries are exactly:

```json
{ "date": "YYYY-MM-DD", "session": "PUSH A", "type": "hiit", "machine": "Rower", "rounds": 10, "workSec": 30, "restSec": 60, "targetAvgWatts": 210 }
```
```json
{ "date": "YYYY-MM-DD", "session": "LEGS A", "type": "zone2", "durationMin": 40, "hrLow": 136, "hrHigh": 148 }
```

## 7. What the app enforces and what stays with the agent

The app rejects the file, with a list of what is wrong, if any of these fail:

- unknown fields anywhere, or a change with no `changeLog` reason;
- HIIT rounds over 16, more than 4 HIIT sessions a week, Zone 2 over 60 minutes, Zone 2 HR outside 136-148;
- any protein change, a calorie change over 150 kcal per target, or a calorie change inside the weekly lockout (5 days);
- a stall swap that is not one-out-one-in, has no 3-session stall in the log, or changes muscle group or movement pattern, or a second swap in the same session;
- a program that would not be valid after the change.

These stay with the agent:

- the 7-day weight trend and the calorie flags;
- the pull-forward deload conditions (the app only requires the evidence text);
- HIIT progression (watts, rounds, readiness) and Zone 2 progression;
- keeping at least 3 HIIT sessions a week, and a sensible week of cardio overall;
- choosing replacement exercises that make sense beyond muscle group and pattern.

## 8. Weekly run (Sunday 10 pm Eastern)

1. Read every tab of the Sheet. Note the last calorie change and lockout end. The `Program` tab's `Meta` rows give Day 1, the "week start dates" of every program week, the "rest days inserted" (each pushes the rest of the program a day later) and the "scheduled deload weeks". Set the plan's `weekStart` to the first program-week start date after today (normally the coming Tuesday; Monday is the rest day).
2. Gather each exercise's sessions since Day 1 from `Workouts` (match on `Exercise`; a same-day swap does not count for the program exercise). Read the `Notes` and `Machine` columns: compare loads only in `Ref Weight (lb)` and `e1RM (lb)`; a row whose machine is `uncalibrated` in the `Machines` tab, or the first session on a new machine, is not evidence of progress or a stall. A row with `Workout Skipped` = Yes is not a performed session; a reason such as "Sick or injured" is a readiness signal.
3. Check deload triggers (readiness and missed rep targets). If both fire, write `deload` and its `changeLog` entry. If next week is a scheduled deload week, make no load or volume increases.
4. For each lifting exercise, apply section 2: weight, sets, reps and rest from the trend; a 3-session stall becomes a swap.
5. Core and cardio: section 2 (core) and section 4 (HIIT and Zone 2 within the ceilings).
6. Calories: compute the 7-day average trend; if a calorie change is allowed (outside the lockout), propose +/-100-150 kcal with protein unchanged, tagged for approval; otherwise put any flag in `note`.
7. Write `changeLog` (a reason and evidence for every change, with the machine and the reference-lb figure where relevant) and `approvals`, set a new `generatedAt`, and write the JSON into the Sheet's `Plan` tab. Write the readable note beside it.
8. If nothing was logged since the last run, or nothing needs to change, write no plan and say so in the note.

## 9. Open items

- Where the agent runs (currently a Claude scheduled task with the Google Drive and Sheets connectors).
- Whether the readable "what changed and why" note should be a Doc or a Markdown file, and its name.
- Minimum HIIT sessions (3) is not enforced by the app; revisit once the first weeks of real data are in.
