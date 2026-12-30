# Training Calendar

Personal lifting / core / cardio / body / meals tracker, shipped as an installable PWA.
Source of the app is a single page: [`docs/index.html`](docs/index.html).

## What's here

| Path | Purpose |
| --- | --- |
| `docs/index.html` | The app (HTML, CSS and JS in one file) |
| `docs/manifest.webmanifest` | PWA manifest (standalone, dark theme, icons) |
| `docs/drive-sync.js` | Syncs your data to a private file in your own Google Drive |
| `docs/program.js` | The built-in lifting program, its validation, and conversion to the rows the app renders |
| `docs/machines.js` | Machine registry, units (lb, kg, plate numbers) and the calibration that converts loads between machines |
| `docs/energy.js` | Estimates the calories burned in a day and the deficit |
| `docs/sheets-sync.js` | Publishes to a Google Sheet and reads the training agent's plan |
| `docs/plan-proposal.js` | Validates, diffs and applies the agent's `next-week-plan.json` |
| `PROGRAM_SCHEMA.md`, `PLAN_SCHEMA.md` | The `config/program` and `next-week-plan.json` formats, with full examples |
| `training-agent-spec.md` | The rules the training agent follows (v0.2) |
| `scripts/` | Node tests (`npm test`) and their fixtures |
| `docs/sw.js` | Service worker: precaches the app shell, works offline |
| `docs/vendor/chart.umd.js` | Chart.js 4.4.1, bundled so charts work offline |
| `docs/vendor/zxing-library.min.js` | ZXing 0.21.3 (Apache 2.0), the barcode reader used when the browser has no built-in one; loaded only when you scan |
| `docs/food-lookup.js` | Barcode validation and Open Food Facts lookup and search for the Meals tab's scanner |
| `docs/icons/` | App icons (SVG source plus PNGs) |
| `.github/workflows/pages.yml` | Deploys `docs/` to GitHub Pages on push to `main` |

## Deploy

1. Merge to `main`.
2. In the repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions** (one-time).
3. The workflow publishes to `https://<user>.github.io/Workout-Plan/`.

## Install

Open the site on your phone, then **Share → Add to Home Screen** (iOS Safari) or **Install app** (Chrome/Android).

## Program

A 28-week plan of six sessions: PUSH A, PULL A, LEGS A (hypertrophy), PUSH B, PULL B, LEGS B (strength). Day 1 (PUSH A) is Tue 2026-12-01 (`START` in `docs/index.html`), so program weeks (phases, deloads) run Tuesday to Monday and the program ends Mon 2027-06-14. Earlier logs stay in History and still feed your targets, but they count as before Day 1.

**Training days.** The sessions rotate over your training days: **Mon, Tue, Thu, Fri and Sat, with Wed and Sun as rest days** (`TRAINING_DAYS`; chosen for five sessions a week while the running base builds: it keeps two real rest days, Sunday after the hard Saturday and Wednesday splitting Thu-Fri-Sat from Mon-Tue, and keeps the IT band and low back from taking six days of lifting plus runs; on rest days do 20 to 30 minutes of easy walking plus hip and hamstring mobility, no running; change them under History > Training days, synced as `config/schedule`). Other days are rest days. The schedule is fixed by the calendar: the six sessions are assigned to the training days in order from Day 1, so a session you miss or skip stays missed and nothing else moves. To train a different session on a day, change it with that day's Session picker (it affects only that day). The Calendar and the Program tab always show the plan as written. Without a training-days setting the app falls back to the original fixed 7-day cycle (six sessions, then REST).

**Built-in program v3 (recomposition first, the default).** The primary goal is building lean mass while losing fat; the Ranger test is optional. v3 keeps v2's lifts (strict and weighted chin-ups, shrugs twice a week, single-leg RDL, walking lunges) and rebalances volume one slot for one slot so sessions do not get longer: Incline DB Press replaces the second overhead press on PUSH B, Cable Lateral Raise replaces the third row on PULL A (and is on PUSH B too), Standing Calf Raise replaces Front Squat on LEGS B (next to Seated Calf Raise), a Chest-Supported Row replaces the barbell row after deadlifts, and Cable Rear Delt Fly is on PULL B. For more direct arm work, biceps are trained on push days (Bayesian Cable Curl on PUSH A, Preacher Curl on PUSH B) and triceps on pull days (Straight-Bar Pushdown on PULL A, Single-Arm Cable Pushdown on PULL B), 3 sets each, so each arm muscle is trained four times per rotation at about 15 direct sets a week. That is about 15 weekly sets for chest, 8 for side delts, 8 for calves and 12 for quads, with heavy 3-8 rep work on the B days and 10-20 reps at 0-2 reps in reserve on the A days. Core circuits are built for thicker lower abs and obliques, with loaded sets of 8-12 reps to one rep from failure and weight added whenever the top of the range is hit: cable crunch, dumbbell side bend, serratus punch (push days); weighted hanging leg raise (dumbbell between the feet or ankle weights, with a pelvic curl at the top), cable woodchop, hanging oblique knee raise (pull days); decline reverse crunch, landmine rotation, ab wheel plus hip and hamstring prehab (leg days). That is about 17 lower-abs and 22 oblique sets a week, each trained hard on at least two separate days (no Pallof press or farmer's hold). Cardio is balanced: HIIT on the bike or rower after PUSH A, PUSH B and PULL B, and Zone 2 incline treadmill walks or rides after PULL A, LEGS A and LEGS B (no intervals after leg days, no running volume). A stored built-in program upgrades to v3 automatically; agent or manual programs are left alone. The body coach aims for about 1 lb a week of loss (0.75 to 1.25) with protein at 230 g on training days and 225 g on rest days.

**Built-in program v2 (RCFA prep, kept for reference).** v2 adapted v1 for the Ranger Combat Fitness Assessment: strict chin-ups (palms toward you, the test grip) open PULL A and PULL B uses weighted chin-ups; push and pull days end with a run (easy runs, run intervals on PULL A, a longer run on PULL B) while leg days use the bike to spare the IT band; the core circuits train the test's carry, lift and grip tasks without walking space or sandbags (farmer's hold with two dumbbells, dumbbell hang clean and press, sprawl and pop-up in place of the rush and prone drill, explosive pull-ups for the wall), plus grip (dead hang), hip and hamstring prehab on leg days, and the look you want: weighted cable crunches and hanging leg raises for abs, cable woodchops, Pallof presses, landmine rotations and side planks for obliques, cable serratus punches for serratus, and DB and barbell shrugs on the pull days for traps (Traps is its own muscle group in Progress); Deficit RDL became Single-Leg RDL and duplicate face pulls, rear delt flies and seated calf raises were dropped so a session fits about 75 minutes. A device or Drive store that still holds the untouched v1 built-in program upgrades to v2 automatically (keeping any pull-forward deloads); a program the agent or you changed is left alone. v1 stays in `program.js` as `BUILTIN`.

**Ranger test readiness** (Progress tab, optional). Log benchmarks (strict chin-ups, 4-mile run with its 2-mile split, 1-mile, 800 m in boots, longest easy run, farmer's carry, 16 sandbags, wall clears, full circuit) against the RCFA standard. The card shows your stage (Base, Build, Specific, Standards met, Ready), the next gate, and the test weeks (1, 5, 10, 15, 20, 25, 28). Results sync as `benchmarks` and publish to a Benchmarks tab in the Sheet.

When you take an unplanned rest day, add its date to the `REST_DAYS` constant next to `START`: that day shows as REST and the whole schedule after it moves a day later (weeks, deloads and the end date included).

| Phase | Weeks |
| --- | --- |
| 1 Reclaim | 1–6 |
| 2 Build | 7–14 |
| 3 Lean | 15–22 |
| 4 Peak | 23–28 |

Deloads follow the training agent spec: the first is week 8, then every 5th working week (13, 18, 23 and 28). A deload week cuts lifting sets, HIIT rounds and Zone 2 time by 40% at the same weights. A pull-forward deload (`deloadWeeks` in `config/program`) is also a deload week and restarts the 5-week count.

`scripts/verify-plan.js` (`npm test`) checks dates, phases, deloads, the plan tables and the progression rules.

### Program document

The exercises, core circuits and cardio prescriptions are data, not code. The app renders from the `config/program` document in the sync store when it exists and is valid, and falls back to the built-in program in `docs/program.js` (which also seeds the document). The phase and deload rules apply on top of it. The backup export includes `config/program` and import restores it. See [PROGRAM_SCHEMA.md](PROGRAM_SCHEMA.md) for the schema and a full example. `scripts/verify-program.js` checks validation and that the built-in program renders exactly as before.


### Google Sheet and weekly plan proposals

**Data & sync → Google Sheet** (History tab) publishes workouts, body, meals and check-ins, plus the current program and meal plan (Program and Meal Plan tabs), to a Sheet in a Drive folder called "Training Calendar Data" after every submit. Submit and Update renew an expired Google sign-in as part of the tap; if a publish still fails, a banner on every tab offers Reconnect or Try again, and unpublished changes are retried when the app next opens. It needs the Google Sheets API turned on for the Cloud project and the `drive.file` and `spreadsheets` scopes on the consent screen, then tap Connect.

The training agent writes the plan JSON into the Sheet's `Plan` tab (or `next-week-plan.json` in the folder). The app checks for it on open and when you return to the tab; a **New** badge appears on History when its `generatedAt` is newer than the last plan you applied. The review screen shows each change by lifting, core, cardio and meals with the old value, new value and the agent's reason, and you accept or reject each one. Changes tagged `auto` start accepted, `approval` ones start unaccepted. Applying writes `config/program` and `config/plan` and records what was accepted and rejected in `applied-plans`. The file is validated first: unknown fields, HIIT rounds over 16 or more than 4 HIIT sessions, Zone 2 over 60 minutes, protein changes, calorie changes over 150 kcal or inside the 14-day lockout, and stall swaps that are not backed by 3 logged stalled sessions or that change muscle group or movement pattern are all rejected. Stall swaps start accepted; the newest applied plan can be undone. The format is in [PLAN_SCHEMA.md](PLAN_SCHEMA.md); `scripts/verify-proposal.js` tests it.

## Workout days

On Lifting, Core and Cardio, every section collapses: the phase banner, the overload plan, and each exercise (its header keeps the name, plan and sets logged, for example "Incline DB Press · 4 × 10–15 · 2/4 sets"). Tap a header to fold it, or use **Collapse all / Expand all**. Exercises always start collapsed when you open the app (open the ones you need as you go; they stay open until you close the app); the phase banner and overload plan remember how you left them.

The **Skip today's lifting / core / cardio** switch at the top of the day logs the whole workout as skipped, with an optional reason (rest, sick or injured, travel, no time, no equipment, other). It shows in History with a Skipped badge and in the Sheet and CSV as `Workout Skipped` = Yes plus the reason; it does not count toward the streak, consistency or progression. Turning the switch off removes the skip so you can do the workout after all.

Core sets use the same layout as lifting (Set, Weight, then reps, seconds or yards). The auto rest timer starts only once you have entered both the weight (0 for bodyweight) and the reps, seconds or yards for the set, and finishes with a loud alarm (device volume and, on iPhone, the ringer switch still apply).

Cardio rotates the recommended machine every 3 weeks through machines that keep the session's intent (hard 80%-effort intervals for HIIT, steady 136-148 bpm for Zone 2); the dropdown offers the rest. The rotation is treadmill, stationary (upright or Peloton) bike, rower and Stair Master, plus an outdoor walk for Zone 2. The elliptical, SkiErg and fan-wheel (air) bike are never offered.

Everything is timestamped. Each set records when its weight and reps were both entered, each workout records when it started and when it was submitted, each eaten food records when you ticked it, and each check-in, weigh-in and meal log records when it was saved. History shows start, submit time and duration for each workout. The list draws the newest 60 workouts with a Show more button, and a workout's table is built when you open it; export always covers every workout that matches the filters. The CSV and Sheet carry the times (local time with the UTC offset): `Started At`, `Set Logged At`, `Rest Before Set (s)` (the rest you actually took) and `Submitted At` on workouts, `Logged At` on Body, `Eaten At` and `Day Logged At` on Meals and `Checked In At` on Fatigue; the Program tab says when the Sheet was last published.

**Scan / find food (Meals tab).** Each meal has a **Scan / find food** button next to + Add food:
- **Scan:** the camera reads a barcode (UPC or EAN) using the browser's built-in detector, or the bundled ZXing library on iPhone (loaded only when you first scan), then looks the product up in Open Food Facts. You review the per-100 g calories and macros (edit anything that looks wrong), choose a serving or type grams, and it lands in the meal as eaten. You can also type the barcode.
- **Search:** find packaged foods by name.
- **Quick add:** enter calories and macros for a restaurant meal; it becomes a hidden one-off portion that does not clutter your food library or the Sheet's food list.
- **Library:** every scanned or searched food is saved to your library keyed by its barcode, so a second scan is instant and works offline. A product the database does not know can be entered once by hand and the next scan finds it. Open Food Facts is crowdsourced, so check the numbers against the label.

**Rest days** (Wed and Sun) show a Rest-day card on the Lifting, Core and Cardio tabs instead of an empty page: an easy 30 to 45 minute walk, a ten-minute mobility routine for the IT band and tight hamstrings (foam roll, glute bridges, clamshells, hamstring and hip flexor stretches, thoracic rotation), sleep, and no running or extra lifting. Your **steps** (goal 8,000 to 10,000 a day) go on the Body tab, saved with the day's entry, shown as a 7-day average, and exported to a Steps column in the Sheet so the weekly agent can use them.

**Custom workouts.** On a rest day tap **Build my own workout** (on any other day pick **Custom…** in the Session picker). Start from scratch, copy a whole program session or one of your earlier custom workouts, or copy each part (lifting, core, cardio) from a different one. Then add, remove and reorder exercises and set the sets, reps, rest, rounds or minutes. **Edit workout** changes it later and keeps the sets already typed. The day's session becomes `CUSTOM`, synced in the `customs` collection as `customs/<date>`, and it is logged, timed, counted for PRs and muscle volume, and exported like any other session.
- Copied lifts take their targets from the session they came from. That session keeps progressing from its own log, so a light custom day does not change it.
- Typed numbers are used as they are: the app adds no phase, deload or machine-rotation changes. An `Outdoor Run` follows the run/walk build-up and counts toward it.
- A custom workout on a rest day is a bonus: doing it counts toward the streak and consistency, leaving it undone does not hurt them. Meals switch to training-day targets only when it includes lifting.

**Progressive overload.** Each lift's targets come from the last time you did that exercise on the same session (PUSH A from your last PUSH A, and so on), so a lift that appears on two days with different rep ranges, like lateral raises or incline press, progresses separately on each. A session with no history yet uses the latest from any day. When every set reaches the top of the rep range the weight goes up (5 lb upper body, 10 lb lower body) and reps restart lower; otherwise the weight stays and each set aims for one more rep. Free weights only get targets the gym can load: a dumbbell lift moves to the next pair on the rack (2.5 lb steps to 30 lb, then 5 lb steps to 100), including dumbbell core work, and barbell totals move in 5 lb steps. Loaded core moves (weighted leg raises, cable and dumbbell work, landmine, decline reverse crunch) work the same way: 5 lb more once every set hits the top of the range.

**Calorie deficit.** The Meals tab shows eaten, estimated burn and the difference for the day, with a breakdown; Progress charts it with a 7-day average next to what the scale trend implies (1 lb a week = 500 kcal a day). It is an estimate, give or take about 250 kcal.
- Burn is resting (Katch-McArdle from your 7-day weight and 14-day body fat) + 10% of food + 10% of resting for other movement + steps + submitted workouts. Workout calories are net of resting, and the steps inside walking, running and stair sessions are taken off the day's steps, so nothing counts twice.
- Cardio uses, in order, **Active calories** from your watch, treadmill speed and incline, run distance, or time on the machine. If the day's **Move calories, whole day** is on the Body tab, it replaces steps, workouts and other movement. A Move number over 3,000, or a cardio number over 25 kcal a minute, is taken as a typo (often the step count): it is flagged and not used.
- Lifting uses the **Watch active calories** typed above the lifting notes, otherwise about 3 METs above resting over the time between your first and last set.
- Without logged steps your 28-day average is used. A saved day under 60% of its calorie target counts as partly logged and stays out of the averages unless you tap **That was everything I ate**. Today is never in the averages.
- A workout started 1 to 7 days after its planned date counts on the day it was started; a button on the card moves it (`burnDate`).

**Editing a meal entry.** Tap a food's name (it has a small pencil) in the Meals tab to open the editor: change the amount and its unit (servings, g, oz, ml, ... for your own foods; g or oz for the raw menu foods), tap 0.5, 1, 1.5, 2 or 3 servings, see the macros for that amount update live, then Save. Cancel leaves it alone, and Remove entry deletes an added food. If the day was already saved it is saved again, so the log and the Sheet show the new macros. You can also still edit the amount straight in the row.

Each lift has a **Machine** picker under its plan. Machines are shared across exercises (add one with **+ Add a machine…**: name, whether the stack shows pounds, kilograms or plate numbers, optionally the weight of one plate and the smallest jump). The weight you type is the number on that machine. The first machine an exercise is logged on (or its earlier unlabeled sessions) is its reference; the first session on a different machine is a calibration session (targets show "? lb", you pick a working weight at the planned RIR), and from then on targets, last-session numbers, e1RM and PRs are converted between machines, so a switch never looks like a PR or a stall. The factor is worked out from the sessions either side of each switch (median of the last five), and **Adjust** lets you type your own ("1 lb here ≈ 0.8 lb on Precor"), go back to auto, make a machine the reference, or say which machine earlier unlabeled sessions were on. The registry syncs as `config/machines`, and the Sheet gets a `Machines` tab plus `Machine`, `Unit`, `Ref Weight (lb)` and `Ref Machine` on every lift row. Folds do not re-render the page, so typing and scroll position are left alone, and the closed ones are remembered on the device.

## Data

Everything is saved on the device first (browser `localStorage`), so the app works offline.
To use it on more than one device, open **History → Data & sync → Connect Google Drive**.
Data then syncs to one JSON file in this app's hidden Drive folder (`appDataFolder`), which only this app can see.
Merging is per record, newest edit wins. Use **Export backup / Import backup** to move data by hand
(for example to load your meal plan on a new device).

Google sign-in uses an OAuth client ID with the `drive.appdata` scope, authorized for `https://dgtamu13.github.io`.
The client ID in `docs/drive-sync.js` is public by design. While the Google app is in Testing mode, only listed test users can sign in.

## Run/walk build-up

A Zone 2 session whose machine or alternatives include `Outdoor Run` is a run session. The app sets its run and walk intervals from `RUN_STEPS` in `docs/index.html`: nine steps from 6 × (2 min run, 2 min walk) to 30 minutes without walking, each after a 5 minute warm-up walk. The step comes from logged results, not the calendar. After a run, pick how it went: two finished runs move up a step, a run cut short repeats it, pain drops back a step, and every 14 days without a run drops back a step. Runs in deload weeks are shorter and do not count toward moving up. After the last step the program's `durationMin` sets the length. The record keeps `runStep` and `runResult`, exported as `Run Step` and `Run Result`.

## Cardio records

A cardio record is one exercise: `planned` (HIIT or Zone 2), `machine`, `duration`, `hr`, `maxhr`, `distance`, `rounds`, `level`.
HIIT records can also carry four optional numbers: `workSec`, `restSec`, `avgWatts` and `hrRec60` (heart-rate drop in the first 60 seconds after the last round).
Older records without them stay valid. They appear in the workout CSV as **Work (s)**, **Rest (s)**, **Avg Watts** and **HR Recovery 60s** (the last four columns).
The Progress tab charts average watts per session, compared only within the same machine and work:rest protocol, with a baseline reset wherever either changes.
The app warns when HIIT rounds exceed 16 or a Zone 2 session passes 60 minutes.

## Updating the service worker

Bump `CACHE` in `docs/sw.js` whenever you change cached files so installed copies refresh.

Pages and the app's own scripts load network-first (revalidated each time), so a phone never runs new HTML against scripts from an older release; the cached copies are only the offline fallback. Icons and the bundled chart library are cache-first. When a new version takes over while the app is open, a bar offers **Reload**. If the app's own code throws, a red bar at the bottom shows the error with **Reload** and **Reset app files** (clears the cached files and service worker, keeps your data); **History → Data & sync** shows which build is running.
