# Three layouts per reef

**December 23, 2026 · Local build `dc866e1.9d8150cb5a` · Combat 24.** Can a familiar reef call for different tower placements without changing its role in the climb? See the [decision and route descriptions](../geography.md#replay--2124) and [authored bends](../../src/alternateCharts.ts).

## Try each layout

Use `/?practice=temple&seed=1&roster=coral&pearls=60&check` on a local build. Substitute the reef ID and seed from this table. The three examples show different paths. Changing the seed may also change the school and blessings. For a controlled comparison use the study below.

| Reef ID | Original · chart 4 | Second · chart 7 | Third · chart 8 except Mirror (6) |
| --- | --- | --- | --- |
| temple | 0 | 1 | 2 |
| kelp | 1 | 3 | 0 |
| ember | 1 | 2 | 0 |
| mirror | 4 | 0 | 1 |
| crown | 0 | 4 | 1 |

Use the practice wallet and a mixed roster on later reefs. A full expedition starts with one opener. Check whether returning players change their first two placements, which bend they noticed, and whether the gate forecast still makes sense. No player has assessed the new layouts in this study.

## Isolated starts

Run `node tools/agent/balance/charts.ts` for the [matched starts](../../tools/agent/balance/charts.ts). A row contains the original, second and third layouts in order. All start at ten health without Catalysts. For each reef use three openers and eight draws, with the same budget, roster, school, blessing priority and purchase policy on each chart. The pilot chooses legal banks for compact or spread formations. Each draw uses one policy and one partner list, so these results cannot separate the effect of a partner from a particular draw.

| Reef | Pearls | Original clears | Second clears | Third clears | Second gained / lost | Third gained / lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Temple | 60 | 24/24 | 24/24 | 24/24 | 0 / 0 | 0 / 0 |
| Kelp | 180 | 16/24 | 16/24 | 17/24 | 0 / 0 | 2 / 1 |
| Ember | 255 | 20/24 | 20/24 | 19/24 | 4 / 4 | 4 / 5 |
| Mirror | 300 | 18/24 | 19/24 | 18/24 | 2 / 1 | 1 / 1 |
| Crown | 345 | 14/24 | 14/24 | 16/24 | 2 / 2 | 2 / 0 |

**Kelp.** In the original, the southern and northern branches measure 81.8 and 24.2 units. The second layout reverses the long side with 34 and 88.3 units. On the third layout both measure 45 units. The first equal split cleared 12/24. Curling the outlet back toward the southern arc gave short-range towers a second pass. Both full swims are now about 165 units. All versions use the same wave assignments and species speeds.

**Ember.** The high western saddle traded four wins for four losses. The twin saddles lost four of eight Drum starts while winning all eight Urchin starts. The original won eight and four respectively. Seven twin-saddle defenses leaked in wave one against two on the original.

To check whether a different placement could save those four Drum losses, repeat seeds 584, 823, 1540 and 1779 on chart 8 with Drum, Clam and Reed. Before the first investment, plant one Drum at (14, −5), keeping the same total budget and buying policy. The pilot originally chose (25, 9) near the southern loop. At the northeastern saddle the new Drum reaches both rims. Later placements follow the same policy and can move with that first tower. All four now cleared with 10, 5, 10 and 4 health. Starting at the southwestern saddle (−10, 7) saved three. These targeted retries are excluded from the table.

**Crown.** Both alternatives have at least two legal Arc Coral positions covering separate pairs of approaches outside gate and seed range. See the [placement and route tests](../../tests/layout.test.ts). The compact pilot now follows both coordinates of the seed. Fixed-coordinate comparisons stay on combat 22. No reference results were replaced.

## Whole expeditions

Use [jobs](../../tools/agent/climb/run.ts) with count 12, group `second-survey`, and each of `experiment` and `adaptive`. Call [play](../../tools/agent/climb/play.ts) with the same plan, seed and style once on combat 22 and once on 24. Use no Catalysts, overrides or alternate branches. Both policies use the same 36 seeds. We reran affected expeditions after tuning the Kelp outlet, so these are development results.

| Pilot | Original wins | Mixed layout wins | Gained | Lost |
| --- | ---: | ---: | ---: | ---: |
| Experimental | 20/36 | 21/36 | 7 | 6 |
| Adaptive | 21/36 | 22/36 | 5 | 4 |

Across the two policies, Coral moved from 15 to 17 wins out of 24, Drum from 17 to 12 and Urchin from 9 to 14. Both policies lost on twin-saddle Ember with Drum on seeds 3412770462, 1918959816 and 2939245460 after winning on the original courses. Watch whether players spot a bank that covers both rims. Also check Temple with a tight budget. The adaptive pilot cleared all 36 mixed openings against 29 on the originals. These small samples leave uncertainty about player difficulty and how much money carries forward.

## First layout pass

Combat 23 kept all alternate swims within 2% of the corresponding original distance. The experimental and adaptive pilots won 19 and 21 of 36 mixed expeditions in the separate `charts-validation` group, against 20 and 23 on combat 22. After reviewing the shapes, Josh kept the originals and the third Mirror layout. The other nine drafts remain available to saved combat 23 expeditions.
