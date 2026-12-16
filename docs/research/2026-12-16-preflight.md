# Where does the next purchase matter?

December 16, 2026 · Step 2 · gameplay build `bf601ec.6592a1f79f`, combat 21, chart 4

**Check the long holds on Kelp with a different roster.** Six of twelve starts needed no purchase or seed health from wave seven through ten. On Crown even the better of two new placements could lose the run. Leave both observations in context. These are isolated, scripted boards with hindsight.

## Paired decisions

Every row starts 12 times, four per opener. Health means shared seed health before any recovery. Wait compares saving everything against the better of two affordable purchase plans. Sites compares identical orders with different coordinates. The two counts in the last columns favor compact and spread respectively.

| Reef · opening pearls | Clears Coral / Drum / Urchin | Clean waits | Buying saved health | Buying averted defeat | Sites changed health | Sites averted defeat |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Temple · 60 | 4 / 4 / 4 | 62/108 | 46/108 | 5/108 | 0+0/110 | 0+0/110 |
| Kelp · 135 | 4 / 4 / 4 | 90/108 | 18/108 | 5/108 | 0+0/117 | 0+0/117 |
| Ember · 165 | 4 / 4 / 4 | 77/108 | 31/108 | 5/108 | 5+0/105 | 0+0/105 |
| Mirror · 196 | 4 / 4 / 4 | 72/108 | 36/108 | 7/108 | 2+2/107 | 0+0/107 |
| Crown · 223 | 0 / 4 / 2 | 34/74 | 31/74 | 10/74 | 11+10/81 | 0+1/81 |

No wait beat both purchases on health. Nine Crown waits tied despite damage. Crown entrants by wave were 12, 12, 10, 10, 10, 7, 7, 6, 6, 6. Every other wave had 12. On draw 2147483754, Urchin with compact tie preference reached Crown wave nine. The same 96 pearls left one health spread and zero compact. On draw 106 both Urchin paths lost, on waves seven and five. A placement advantage here gives no estimate of recruit access or the wallet a real expedition brings.

## Time and saving

All 566 selected waves fired. Seconds run at 1× from wave start to the first simulation fire event, excluding decisions, animation and transition holds. Median uses the upper middle observation. A quiet stretch here means at least two consecutive clean waits with a purchase available. The last column counts stretches where the next selected purchase exceeded all income since the stretch began. This demonstrates use of existing savings, without establishing player intent. A final stretch can still fund the next reef.

| Reef | Median / longest first fire (s) | Waited ≥10 s for fire | Longest clean stretch · waves / seconds | Used prior savings / stretches |
| --- | ---: | ---: | ---: | ---: |
| Temple | 10.55 / 25.38 | 60/120 | 4–6 / 157 | 9/14 |
| Kelp | 19.92 / 33.90 | 73/120 | 6–10 / 335 | 18/26 |
| Ember | 11.80 / 40.62 | 64/120 | 5–10 / 408 | 11/20 |
| Mirror | 23.28 / 32.95 | 80/120 | 6–10 / 395 | 11/18 |
| Crown | 6.78 / 35.07 | 29/86 | 8–10 / 214 | 5/7 |

On Temple 106, spread Drum banked 68 before wave four, held three waves and paid 228 on seven. Temple 106 Coral wave one kept ten health either way, yet fired at 14.72 s compact and 1.23 s spread. On Kelp 106 compact Urchin fired after 19.83–28.08 s on each of the last five waves and held all five cleanly. Yet spending protected health on Kelp wave nine in 4/12 starts. A long swim can reflect a chosen site, and a clean hold can be a reward for a previous investment.

## Reproduce

Run from the root on Node 24. The JSONL form includes each selected action tape, wave, encounter, purchases, leak counts by route and enemy, times and alternatives. The same Trial observer receives the fire and leak events used by the local journal. No journal files or player data are read.

```sh
node tools/agent/studies/preflight.ts --jsonl > /tmp/reef-pace-21.jsonl
node tools/agent/studies/preflight.ts
node --test tests/pace.test.ts
node_modules/.bin/tsc --noEmit
```

The first command took 55 s in one process. The second prints aggregate and per-wave tables instead. Four pace tests and type checking passed. No gameplay or reference change.

- Cross seeds 106 and 2147483754 with all three openers and both tie preferences. Temple schools are fixed. Later reefs cover the complementary early draws and the same fixed back half. These are repeated policies on two seeds. They can share entire histories.
- Start with ten health and no Catalysts, mutations or support. Use only the opener at Temple. Force Tide Anemone and Spore Pod alongside it thereafter. These [pace budgets](reef-pacing.md) omit shops and carried damage. The older study also checked alternate blessings. Here every branch takes the same offered pick in haste, power, reach order. No pick experiments.
- Branch from the same preparation using arena mixed investment, default targeting and no mid-wave actions. Compare saving only with an existing plant. Carry the best health forward, preferring saving then the assigned tie policy. This overstates foresight and misses retargeting, selling, alternate spending and placements. [Previous timing work](ten-wave-balance.md) and [choice studies](choice-study.md) used different rules and populations. No human response was measured.

## Step 3 · Escapes in the static game

Combat 21 stays unchanged. The movement step records the last wave with actual escapes. Each entry retains form, size, route, remaining HP, nominal damage and seed health removed. Clean waves and recovery leave the record intact. The terminal save retains it alongside the result. A legacy in-progress wave can identify only escapes since resume. Invalid details are discarded on restoration. The chart selects the most recent route first, including forks with a single gate. The stranded ending still explains the missing defense and cost.

- Ran `node --test --test-concurrency=1 tests/{escapes,expedition,checkpoint,save,combatEvents,playtest}.test.ts` (103 passed) and `npm run build -- --outDir "$out/step3"` (passed, main chunk size warning). Tests include simultaneous escapes, lethal two-point harm with only one health left, a clean hold, healing, repeat resume, stranded and terminal storage.
- Served the bundle from a disposable loopback origin with synthetic IndexedDB records, without a journal endpoint. Reproduce with Trial seed 106 on Kelp, Coral at (−23, −20), advancing in 0.1 s steps to seven escapes. Resume paused. Check the North cut Needlefin at 27 HP and six Basin Sun Nettles individually, switch routes, return via the report, mute and run at 2×. Defeat stored ten escapes and cleared the active slot. On Temple 106 one Coral at (−4, −1) left a large Dart at 5 HP on wave one. Its details opened and closed over the pending choices. The first capture showed a collision with Main menu. Moving the control below it cleared the overlap.
- The live notice summarizes the latest frame. The detail button sums the wave. The ending can show the last loss until leaving the recap. Existing title behavior provides no archive of past defeats. These are browser and simulation checks only.
- Repeated on Chromium at 1280 × 800 with reduced motion. The longer software-rendered trial exceeded a 42 s timeout. From the same run at 73.52 simulated seconds, the muted 2× notice correctly read “Basin · Tiger Burr · −1 seed health” and the recap showed ten total.

## Step 4 · Voluntary feedback

Ran `node --test tests/feedback.test.ts` (2 passed) and `npm run build -- --outDir "$out/step4"`. Chromium, reduced motion, 1280 × 800, synthetic Kelp 106 at 73.52 s. Served the files directly on a fresh 127.0.0.1 port. The build stamp was `2516fdc.87078a03bd`. No journal endpoint, external requests or backend. A separate GET against Vite preview returned its journal marker.

- From Pause → Turret report → Feedback, the exact preview including two lines, literal markup and an emoji matched the intercepted clipboard argument and downloaded UTF-8 file. Clipboard acceptance and rejection were stubbed to leave the system clipboard untouched. A denial retained a selectable preview and working download. Cancel and Escape discarded the note, reopening started blank and the complete IndexedDB record matched before and after.
- Resuming to defeat changed the preview to Seed lost and zero health. No note, prior attempt, generated identifier, URL or profile entered the new export. The device’s clipboard permission prompt and another person’s ability to provide useful feedback remain untested.

## Step 7 · Large Ember Crown

**Opt-in practice only.** Ember favored compact sites in all five placement differences above. The [discharge proposal](../enemies-and-waves.md#enemy-growth) lets spacing protect a second turret. Test just the large Ember Crown on every Ember wave in combat 21. Standard jellies, other stages, expeditions, saved battles and replay rules stay unchanged. Experimental practice skips the local replay journal. Its feedback identifies the experiment.

Open `/?practice=ember&experiment=discharge&seed=106&pearls=165&roster=coral,anemone,spore` on a static build. Plant Coral (−5, 1), Tide (−3, 0), Spore (−9, −1), upgrade the first two once and add Coral (0, 2). Start wave one. Remove `&experiment=discharge` for the control.

- Two deaths at 25.93 s warn in amber. The inner bands reach the 3.2-unit boundary at 27.53 s. The rings turn pink and the two affected plants show pause bars for 0.65 s. A pulse skips already disabled plants, and after a pulse each plant resists further pulses for four seconds after recovery. Pending rings expire with the wave. Position a second attacker beyond the ring to keep firing.
- Run `node tools/agent/studies/discharge.ts` and repeat with `--lean`. Each run compares 12 pairs on Ember wave one, seeds and rosters as above, compact or isolated (all distances over 6.4). Within each pair all actions and sites match. The two layouts can differ in coverage. At 165 pearls, seven pauses affected 4/6 compact boards and two affected 2/6 isolated. At 120 pearls, three affected 2/6 compact and one affected 1/6 isolated.
- Only 3/24 pairs changed shot counts. Compact Coral at 165 went from 151 to 150 shots and 165 to 161. **0/24 changed health or survival.** Lean Urchin lost both layouts on 2147483754 under both rules. Isolated Urchin on 106 already lost five health at 165 without any pause. Keep the mechanic experimental. The sample covers one opening and gives no evidence that players can read the warning at speed.
- Ran `node --test --test-concurrency=1 tests/{actorUpdates,discharge,feedback,playtest,swimSpeed}.test.ts` (25 passed) and built to a temporary directory. In a disposable instrumented Vite build on Chromium SwiftShader at 1280 × 800, reset renderer counters per frame and sample after composite. Advance to 25.8 s then render eleven 80 ms simulation steps. On all ten matching warning frames with six swimmers, two rings added one draw and 768 triangles total. Nine wall intervals during the warning had median / worst 522 / 1985 ms vs 512 / 736 ms control. Software rendering was slow and variable. This establishes draw cost only. At 27.58 s the browser reported two paused plants versus zero, with both indicators visible.

## Step 8 · Keep Kelp’s Basin crabs

**Hold combat 21 and school 99.** The strongest repeated signal was Kelp’s long clean holds and lack of placement differences. [Earlier Kelp work](reef-pacing.md) found a similar site result under different rules. The [composition change](climb-results.md) already split heavy swimmers across both routes. All 12 preflight boards could save on wave ten. Would bringing the last Basin crabs onto the shorter North cut force a different purchase or placement?

Change only the lane of the nine crabs released from 3 s on wave ten. This puts all 17 crabs on the cut. The [study](../../tools/agent/studies/kelpFinale.ts) checks every spawn, identical outcomes through nine, and matching purchase tapes per final option. It restores the school after each pair. Run each command in order on Node 24, one process at a time.

```sh
node tools/agent/studies/kelpFinale.ts
node tools/agent/studies/kelpFinale.ts --fresh
node tools/agent/studies/kelpFinale.ts --controls
```

Each pace group uses 135 pearls, ten health, no Catalysts, three openers, both tie preferences and two seeds. The fresh draws 18491 and 1234567 start on different early schools from the first pair and share the same finale. Roster columns list recruits. Times are means for the selected plan, in simulated seconds. Each arrow runs from authored to candidate.

| Draws and recruits | Clean saves | Saving lost the run | Mean clear time | Different plans selected |
| --- | ---: | ---: | ---: | ---: |
| Original · Tide and Spore | 12 → 12 | 0 → 0 | 71.0 → 63.5 | 0/12 |
| Fresh · Tide and Spore | 11 → 11 | 0 → 1 | 71.0 → 62.4 | 0/12 |
| Fresh · Tide and Veil | 9 → 9 | 2 → 3 | 77.6 → 68.7 | 0/12 |

All 36 chosen plans finished faster. No first shot came earlier on those plans. Both purchase layouts finished with full health on every board. Buying already protected health in all four vulnerable positions. Compact Urchin with Spore on 18491 could save 466 pearls with two health left. Compact Coral with Veil on 1234567 could save 407 with four left. The lane change killed both saving branches. Compact Drum with Veil died when saving on either fresh draw under both rules.

The ten fixed Kelp controls use their own planting and buying policies. Three still lost before wave ten (wait on six, gather and spread on eight). Only five of the remaining seven cleared the candidate. Coral alone and Coral with Maw and Clam on 106 both went from four health to defeat. The opposite draw with Maw and Clam dropped from ten to eight. The Veil and Tide specialists with and without Mirror Fan retained ten health. So did the original and pierce teams.

Shortening the end of combat is a real benefit. It leaves the wait before first contact intact, takes away two narrow wins and adds no new purchase decision in the paired sample. Keep the split lanes. Consider another test only if players report that the final swimmers take too long after their defense is settled. These scripts neither model those reports nor price the risk of arriving at Ember with fewer pearls.

### Final checks

Node 24.14.0, build `8ab33d3.39ed80d623`. The final study changes only research files and tools.

- `npm run balance -- --check --json` matched reference `ff0df4b.6592a1f79f` with zero case or course differences across 100 cases, 1,278 waves and 1,071 course tests. No reference replacement.
- `npm test` passed 502/502 in 72.4 s. A temporary npm script shell placed `--test-concurrency=1` before the file glob. Equivalent direct command `node --experimental-strip-types --test --test-concurrency=1 tests/*.test.ts`.
- `npm run build -- --outDir "$out/final"` passed type checking and bundling. Vite warned about the 1,100 kB minified main chunk. All static builds were disposable. No deployment, participant sessions or blessing experiments.
