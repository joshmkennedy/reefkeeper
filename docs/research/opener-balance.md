# Opening species on five reefs

Internal playtest · December 15, 2026 · [Design study](core-starters.md) · [Regression matrix](balance-matrix.md)

**Current rule.** New expeditions use the [4.8-unit Solitude rule](#solitude-placement-experiment) tested below. The opening comparisons and full expeditions in this report used combat version 9, before Solitude. In the experiment tables, “Current” refers to that earlier control and “Partial” to version 10.

In the original Crown test, Glass Urchin cleared eight of eight attempts alone on a generous budget. All three openers lost alone on the leaner budget. Their strongest placements also differed.

## Living Battery

December 16, 2026 · [Combat 21 rules](../expedition-rules.md#current-browser-build) · no Catalysts

**Decision.** Give Coral a reason to cluster. Nearby Corals charge each other. A recruit contributes 10% more per second of sustained base fire. A two-second recovery after a discharge limits the return on large groups. Keep solo damage and the third consecutive hit unchanged. A flat 2% cut to Coral damage dropped Temple clears from 40 to 26 in 64 paired scripted attempts before recruits were available.

### How fast should the battery fill?

Each configuration used the same 24 experimental Coral starts, split between the two buyers in the climb harness. Seconds measure the total unbuffed attack time contributed by neighboring Corals for one extra charged strike. A single Coral supplies 0.56 seconds per ordinary attack. The first sweep used Clam’s attack interval. The final version uses its four-second regrowth time, which limits sustained fire without nearby kills.

| Charge needed | Recruit advantage | Wins | Battery share of primary shots |
| --- | ---: | ---: | ---: |
| Disabled | — | 15/24 | 0% |
| 16 seconds | 10% | 16/24 | 3.2% |
| 10 seconds | 0% | 16/24 | 4.2% |
| 10 seconds | 10% | 16/24 | 4.3% |
| 6 seconds | 10% | 19/24 | 5.7% |

Ten seconds made the mechanic fire more often than sixteen without the jump in victories at six. The recruit advantage expresses a design preference. The first sample does not establish a win-rate benefit for that extra 10%.

### Does another turret beat an upgrade?

With 60 pearls, compare a level-two Coral costing 54 with a pair costing 60. At each sampled bank site, put the second plant at the nearest other legal bank site within 4.8 units. Play each of the first three encounters separately from full health with no blessings, seed 104. Compare health remaining. Count ties, including cases where both defenses die. No value is assigned to unspent pearls in this short test.

| First purchase vs alternative | Better | Worse | Tied |
| --- | ---: | ---: | ---: |
| Two Corals vs upgraded Coral, Temple | 14 | 10 | 90 |
| Two Corals vs upgraded Coral, Kelp | 47 | 17 | 275 |
| Coral and Maw vs two Corals, Kelp | 71 | 39 | 229 |

Temple’s second school at (12, 5) and (12, 3) is a useful example. The pair previously tied the upgrade at 3 health. Three battery strikes left the pair at 4. On Kelp, Coral with Anemone or Sponge never beat two Corals in this two-plant test. Check support roles again once the player can afford additional damage.

### Fresh comparisons

Use the climb harness’s Coral jobs with split buyers. Compare versions 20 and 21 at each seed and plan. Group `batteryCheck` used 48 seeds with both the experimental pilot and the adaptive pilot with `role-draft`. Group `batteryCrown` used 32 separate seeds for a controlled Crown start. These scripted comparisons are a tuning check. The larger [population validation](climb.md#verify-fresh-draws) and human assessment remain open.

| Pilot | Previous | Living Battery |
| --- | ---: | ---: |
| Experimental, full expedition | 25/48 | 27/48 |
| Adaptive, full expedition | 29/48 | 31/48 |

Each pilot turned three losses into wins and one win into a loss. Temple clears were 47 → 47 and 36 → 38 respectively. Check adaptive seed 353207217, plan 10, formation buyer, for a former winner that now loses on Temple. This is a reason to watch the opening despite the higher total.

At Crown with 380 pearls and 10 health, mixed teams with both planned partners and two planned mutations won 24/32 in both versions. Coral alone won 0/32 in both, even with Patient Hunter, Overcharge, Forked Discharge, Long Arc, Reach and Power. Both groups used adaptive buyers. Compare each loadout to its own previous result since they receive different benefits.

**Regression review.** Of the 100 named cases, 78 had some change, including attack counts and ability timing. Three previous losses became clears and no clear became a loss. Kelp Coral and Kelp Hold finished with 4 health. Crown Partners Compact stopped two additional crabs before wave four and finished with 2 health. Mirror Bend still lost, now on wave three instead of five. The third school leaked a manta where the old version leaked a jelly. The attack sequence and Clam feeds changed before the loss. Across 1,071 short controls, all 122 changed fields belonged to the Coral and Sponge pair. All 70 recorded school definitions stayed identical.

## Starter tradeoffs and attack speed

December 16, 2026 · combat version 20 · game commit `ff0df4b` · simulation only

**Proposed tuning rule.** When strengthening a starter, first test a version that pays for the improvement somewhere else. Keep a version with the benefit alone as a control. A good trade gives the player a reason to choose a different position or recruit. Equal sustained damage by itself says little about how often an enemy slips through.

### Which weaknesses show up?

In 32 no-Catalyst expeditions per starter, Arc Coral won 19, Drum Kelp 29 and Glass Urchin 13. Each starter used its own plans. These results describe one adaptive pilot and its drafting preferences. The percentages below count shots, so longer runs carry more weight.

- **Arc Coral needs both a crowd and a durable primary.** 86.6% of main strikes chained at least once. Only 17.3% charged, against a ceiling of one in three when the target stays the same. Switching targets wastes progress even in a crowd.
- **Drum Kelp needs time in reach.** 90.6% of attacks fired at top rhythm. Changing targets keeps the beat. On the straight test lane, a single level-one Drum killed all 10 swimmers in Temple’s opening wave at 4.5 units from the path, five at 4.8 and zero at 5.2. All three positions were inside its 5.3 reach. The practical cost is landing enough hits before the target leaves.
- **Glass Urchin needs time between arrivals.** The pilot kept 99.6% of shots isolated and fired 69.4% from at least seven units. Even with good spacing, it can spend an entire firing cycle on an almost dead swimmer.

On the actual Temple map, a single level-one turret kept all 10 seed health at 26 of 44 sampled bank sites for Coral, 44 for Drum and 36 for Urchin. A 5% slower, harder-hitting Urchin kept all 10 at only 26 sites. All placements survived. This test used seed 104, the same `banks(game)` sites, no other purchases and just wave one. The straight test used `courses.straight` and the same encounter at the lane midpoint.

### Urchin with Solitude active

Only isolated shots changed. Crowded shots, charge thresholds, enemy speeds, waves and prices stayed fixed. Divide the original cooldown by the rate multiplier. For the equal nominal damage per second trials, also divide damage per hit by that multiplier. Firing ticks, overkill and the time to the next critical can all change.

| Level-one isolated attack | Damage | Interval | Wins A | Wins B | Wins overall | Losses turned into wins | Wins turned into losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Live | 27 | 1.580 s | 13/32 | 18/32 | 31/64 | — | — |
| 5% faster | 27 | 1.505 s | 20/32 | 25/32 | 45/64 | 14 | 0 |
| 5% faster, lighter | 25.71 | 1.505 s | 14/32 | 20/32 | 34/64 | 4 | 1 |
| 5% slower, heavier | 28.42 | 1.663 s | 15/32 | 19/32 | 34/64 | 7 | 4 |

Both equal-output trades gained three wins overall. The slower option reversed more individual outcomes. The faster trade gained four wins with the coverage buyer and lost one with the standard buyer. Keep the live cadence for now. The strongest evidence here is that a small unconditional increase to isolated fire rate changes many outcomes. Neither equal-output direction clearly won.

**Reproduction.** Use `tools/agent/climb/run.ts` with `jobs(32, group, {style: 'adaptive', control: 'role-draft', split: true})`. For each job at zero-based index `j`, pass `Math.floor(keyedRandom('tempo|' + group + '|' + Math.floor(j / 3))() * 2 ** 32)` as the seed to `play`. Group `tempoA` used all three starters, group `tempoB` repeated Urchin only. For each Urchin job, replay all four settings using the same plan, seed and buyer, applying the multipliers to the returned `Game.stats` only for isolated Urchins with a position. The pilot can change later purchases in response to play. For shot counts, inspect the first new trace per `fireOpener` call, excluding calls with no shot. Drum’s charged flag records a shot taken at full rhythm.

## What made a starter appealing?

December 15, 2026 · combat version 10 · game commit `061823c`

Two OpenAI players, GPT-6.3 Astra and GPT-6.1 Terra at low effort, chose a starter in fresh sessions. Each saw all six card orders once per condition. They knew they would protect the seed for five reefs, could recruit later and could never take a second starter. They received no suggested strategy, images, map, enemy forecast or prior results.

| Information shown | Arc Coral | Drum Kelp | Glass Urchin |
| --- | ---: | ---: | ---: |
| Current picker text | 12 | 0 | 0 |
| Level-one range, damage, interval and special attack rules | 6 | 3 | 3 |

Both players described chain hits as reliable against groups. Both still chose Coral with detailed stats in the game's usual order. The second condition replaced the text with numbers and explained more mechanics, so it cannot isolate which detail helped. These are repeated choices by two models. They do not estimate player preferences or starter power.

Only the two normal-order, current-text choices continued into play. Both used fresh expedition draws without Catalysts, through the first wave of Kelp. Terra (284706565) took Patient Hunter over Maw and Clam, then bought haste and reach. Astra (681698467) recruited Spore Pod over Snapreed and Long Arc, then bought Giant Bloom and reach. Their offers differed.

Both cleared Kelp wave one with ten health using only Coral. Astra spent two shop choices on a plan that included Pod, yet opened Kelp with two upgraded Corals. Track recruitment, first planting and first effective attack separately. The test ended before we could see when Astra would plant Pod.

### A useful decision on Temple wave nine

Both players had 77 pearls before the same school. Terra spent 60 to upgrade the Coral at (12, 3) and cleared cleanly. Replaying that board without the upgrade cost two health. Astra saved all 77 after clearing wave eight cleanly, lost four health to two crabs, then chose healing over power or haste. Replaying Astra's board with two additional Corals at (−15, −3) and (−7, 5) cost 60 and prevented both leaks. These are examples found with hindsight.

A separate Temple practice run began with 500 pearls and Urchin, Tide and Pod. Its three Urchins stayed isolated. The first level-one Pod alone dealt 29.8% of all damage. Replaying the same choices reproduced all ten wave times and kill counts. Moving the first Urchin's level-two upgrade from wave ten to before wave nine prevented the only leak, a large crab. In a second control, the same roster with 60 starting pearls could field both Urchins first and complete the original five placements by wave three. That test still grants two recruits unavailable at the start of a normal expedition.

**Next experiment.** Give each opener a short placement example showing what makes it useful. Test the actual card order and record the first two placements. Check whether the player used the advantage they expected. Keep the existing wave-nine pressure as a test of saving versus spending.

### Watch Spore Pod placement and damage

In that Temple practice run, the front Pod at (−8.71, −1.92) sat near a Tide Anemone. It dealt 46.8% of team damage in waves 1–5 and 27.1% in waves 6–10. The later waves supplied 79% of its damage. On wave ten it hit about four swimmers per blast. Both opening Urchins reached level three during the run, on waves eight and ten respectively.

Replaying the first two Pods at each other's sites, with purchases at the original times, lost on wave seven. Giving both level-one Pods all ten waves yielded 20,032 damage at the front and 2,499 farther along the route. Yet skipping the second Pod at (16.09, 0.66) in the original run lost on wave nine. The rear position had fewer opportunities and still mattered.

**Open balance question.** Does a level-one Pod routinely match upgraded damage dealers away from a well-covered entrance? Compare matched budgets and placements with and without Tide on several reefs. Track leaks, targets per blast and damage per pearl. This run alone supports keeping the current values.

## Change only the opening species

Each cell counts ten-wave clears in 16 attempts. The script pairs four draws with four placement policies. Every isolated reef starts with ten health and the listed pearl budget, without Catalysts, mutations or shop supports. Rotations after Temple use the opener alone, the opener with Tide Anemone and Spore Pod, or the opener with Cradle Clam and Snapreed. Later reefs start fresh even when the same plan lost earlier.

| Reef | Pearls | Rotation | Coral | Drum | Urchin |
| --- | ---: | --- | ---: | ---: | ---: |
| Temple | 60 | Solo | 15 | 16 | 15 |
| Kelp | 135 | Solo | 9 | 12 | 8 |
| Kelp | 135 | Tide and Pod | 16 | 16 | 16 |
| Kelp | 135 | Clam and Reed | 13 | 13 | 10 |
| Ember | 165 | Solo | 2 | 14 | 0 |
| Ember | 165 | Tide and Pod | 15 | 16 | 14 |
| Ember | 165 | Clam and Reed | 6 | 15 | 1 |
| Mirror | 196 | Solo | 0 | 0 | 0 |
| Mirror | 196 | Tide and Pod | 12 | 12 | 12 |
| Mirror | 196 | Clam and Reed | 4 | 4 | 3 |
| Crown | 294 | Solo | 0 | 0 | 0 |
| Crown | 294 | Tide and Pod | 4 | 0 | 2 |
| Crown | 294 | Clam and Reed | 0 | 0 | 0 |

- On Temple, compact, spread and paired placements all held full health on every draw. Concentrating at the entrance produced both losses. The opening map still gives every species room to learn.
- On Ember, compact Drum started at (30, −2) near the end of the route and won all four solo attempts. Compact Coral and Urchin both started at (−5, 1) and lost all four. The buyer maximizes route coverage within each species’ actual range. A change in range can move the entire defense.
- On Crown with Tide and Pod, all four Coral wins used compact placement. Both Urchin wins used spread placement. A single compact benchmark would have missed that alternative.

## Does saving make a single species sufficient?

Each cell counts clears in eight isolated Crown attempts. Keep the same four draws and the compact and spread policies. Give every team Long Fronds and Deep Current at arrival. The two mixed teams have no mutations. The single-species mutation rows grant just Patient Hunter, Echo Beat or Prism Strike to the corresponding opener. The large budget is a stress test. No team had to earn the money or obtain the cards.

| Pearls | Rotation | Coral | Drum | Urchin |
| ---: | --- | ---: | ---: | ---: |
| 380 | Solo | 0 | 3 | 8 |
| 380 | Tide and Pod | 5 | 8 | 8 |
| 380 | Clam and Reed | 1 | 7 | 3 |
| 380 | Solo with one mutation | 0 | 3 | 8 |
| 750 | Solo with one mutation | 0 | 7 | 8 |

To isolate the shop interaction, I repeated the solo Urchin comparison at 380 pearls without mutations. It won **1/8** without support, **4/8** with Long Fronds alone, **5/8** with Deep Current alone and **8/8** with both. Long Fronds changes which sites the buyer prefers as well as how many targets can earn critical hits. A fixed-site replay could separate these two effects. The two-card combination and its availability in a real shop matter more to the next test than a blanket damage cut.

## Glass Urchin follow-up

**Offline experiments only.** The control used 27 damage, a 1.58-second base interval, a 7-unit critical threshold, 2× critical and 2.5× Prism Strike.

For each of 20 draws, try compact and spread placements on Crown with 380 pearls, 10 health, no mutations and no Catalysts. Start with the four draws above, then use 16 successive 32-bit draws from `seeded32(35294861)`. Use the mixed spending rule from [pace](../../tools/agent/pace.ts) and prefer haste, power, then reach for blessings. The two-support defense chooses sites and upgrades using the lowest wallet among surviving alternatives. Replay its decisions in each alternative, checking the boards match at each wave. These sites favor the range-boosted plan.

| Support granted | Compact Urchin alone | Spread Urchin alone |
| --- | ---: | ---: |
| Neither | 0/20 | 0/20 |
| Long Fronds | 20/20 | 0/20 |
| Deep Current | 20/20 | 16/20 |
| Both | 20/20 | 20/20 |

With both supports, a 20% penalty on hits inside 7 units left 17 spread wins. Lengthening the base interval to 1.68 or 1.74 seconds left 16 or 14 respectively. All three alternatives still won 20/20 clustered. On Temple, both layouts won all 20 draws at 60 pearls under every one of those rules.

### Let the shop deal the cards

Repeat the 16 additional draws at 380 pearls with Urchin, Tide Anemone, Spore Pod and Cradle Clam on the roster and Prism Strike owned. Spend the two shells from Mirror on available Deep Current, Long Fronds and Spring Tide in that order without refreshing. Only one draw supplied both damage and range. Plant Urchin alone or rotate Urchin, Tide and Pod. Let each defense spend independently. Each row changes one rule. The final row removes the mutation in combat only, preserving the offers.

| Combat rule | Solo compact | Solo spread | Mixed compact | Mixed spread |
| --- | ---: | ---: | ---: | ---: |
| Current | 15/16 | 12/16 | 5/16 | 16/16 |
| Base damage 27 → 26.5 | 15/16 | 10/16 | 5/16 | 16/16 |
| Prism Strike 2.5× → 2.4× | 15/16 | 10/16 | 5/16 | 16/16 |
| No Prism Strike | 11/16 | 4/16 | 6/16 | 16/16 |

Both small cuts punished spread solo play while leaving clustered wins intact. The mutation mattered most for spread play. These are conditional Crown clears with a supplied wallet and roster. To measure how often this advantage occurs in play, fork actual Crown arrivals across different savings, health and drafts. Compare solo and mixed placements with the same offers, first with the player's purchases and then with alternative spending. Track leaks and remaining health alongside wins.

## Solitude placement experiment

**Implemented in combat version 10.** The partial rule is live for new expeditions. Replaying all 336 partial-rule defenses with the game implementation matched the experiment's outcome, final health, last wave and plant count in every case. The control uses version 9.

Keep an isolated Glass Urchin at 27 damage every 1.58 seconds. While crowded, apply 24 damage every 1.75 seconds, about 20% less sustained damage. Keep the 7-unit charge threshold, every third distant critical, Prism Strike, level scaling and bonuses. A shot checks its neighbors at release. The radius stays fixed through upgrades and blessings.

- **Partial** counts any other turret at most 4.8 units away.
- **Strict** counts any other turret at most 9.6 units away.
- **Species** counts only another Urchin at most 9.6 units away. With only Urchins planted this gives exactly the strict rule.

### Crown Trench

Use the same 16 draws and two-shell shop policy as the Prism Strike study above. Each defense starts with 380 pearls, 10 health, Prism Strike and no Catalysts. The control reproduced all 64 prior final health values across compact and spread placements. Mixed teams rotate Urchin, Tide Anemone and Spore Pod. The shop also sees Cradle Clam on the bench.

Each cell gives wins out of 16. The second number, where present, is a separate attempt that first filters for sites preserving Solitude and then applies the same placement strategy. The buyer falls back to legal sites if it runs out of isolated banks. Compact favors the first plant's neighborhood. Spread favors uncovered routes. Pairs spaces out groups of two.

| Defense | Current | Partial | Strict | Species |
| --- | ---: | ---: | ---: | ---: |
| Solo compact | 15 | 6 → 3 | 5 → 1 | 5 → 1 |
| Solo spread | 12 | 11 → 12 | 10 → 12 | 10 → 12 |
| Mixed compact | 5 | 4 → 0 | 4 → 0 | 4 → 0 |
| Mixed spread | 16 | 16 → 16 | 16 → 16 | 16 → 16 |
| Mixed pairs | 5 | 5 → 11 | 5 → 8 | 5 → 5 |

The gain for mixed pairs came from the new positions. Those Urchins fired every shot at the same strength they would have in the current game. The rule makes this placement worth seeking out without adding damage above today's ceiling.

**Why try 4.8 first?** It penalized 94% of shots in the solo cluster and only 5% in ordinary solo spread. Strict penalized 100% and 34% respectively. In mixed spread the affected shares were 6% for partial, 42% for strict and 14% for species. The difference between six and five clustered wins is small. The larger distinction is how often a player who already spread out would still see weakened shots.

A compact group of solo Urchins at full strength fired 87% of its shots from critical distance. Ordinary spread reached 65%. Spacing the compact group just enough for partial Solitude pushed distant hits down to 68% and produced three wins. The spread plan that prioritized partial Solitude also had no crowded shots and won twelve times. Covering the routes matters even when every Urchin has the bonus.

### Savings and shop checks

- Grant Long Fronds and Deep Current at 380 pearls without Prism Strike on the four original draws. All four compact defenses still won with partial Solitude. Mean health fell from 9.75 to 4.25. Spread went from four wins to three and deliberate spacing recovered the fourth.
- On eight additional draws at 460 pearls with Prism Strike and the normal two-shell policy, compact went from eight wins to five with partial Solitude. Spread kept eight. Strict kept six spread wins, recovering both losses with deliberate spacing. Savings can still support a dense defense. The extra draws differ from the 380-pearl sample, so compare rules within each budget.

### Earlier reefs

Eight draws per reef, each played with compact and spread placement. Each cell counts clears out of 16. The number after each arrow again uses the same policy with a preference for isolated sites. Temple starts with Urchin alone. The other reefs rotate Urchin, Tide and Pod. No shop supports or mutations.

| Reef | Pearls | Current | Partial | Strict | Species |
| --- | ---: | ---: | ---: | ---: | ---: |
| Temple | 60 | 16 | 16 → 16 | 16 → 16 | 16 → 16 |
| Kelp | 135 | 16 | 16 → 16 | 16 → 16 | 16 → 16 |
| Ember | 165 | 15 | 15 → 15 | 15 → 7 | 15 → 15 |
| Mirror | 196 | 16 | 16 → 16 | 16 → 15 | 16 → 16 |

The 4.8-unit rule preserved every earlier win. Prioritizing the strict radius on Ember lost eight additional attempts. Even the shorter radius affected 70% of ordinary spread shots on Temple. Show the radius during placement so the player can tell when a nearby planting would weaken an existing Urchin.

### Reproduce

Run the [offline study](../../tools/agent/studies/solitude.ts) with Node 24. Each output line is a reef attempt. The 16 comparison draws come from `seeded32(35294861)`. The higher savings check uses the next eight. Keep first-shelf purchases and blessing priorities fixed across rules. The buyer spends its own earned pearls, so leaks can change subsequent purchases. The tests use chosen entry budgets and rosters on isolated reefs. They do not estimate human win rates or the probability of obtaining the build.

```sh
node tools/agent/studies/solitude.ts > /tmp/solitude.jsonl
node tools/agent/studies/solitude.ts --pairs > /tmp/solitude-pairs.jsonl
node tools/agent/studies/solitude.ts --stress > /tmp/solitude-stress.jsonl
```

## Follow real offers through the expedition

The same four draws, two placement policies and two preferred recruit pairs give 16 voyages per opener per Catalyst setting. This time a loss ends the run. Actual recruitment, shop availability, kills and unspent pearls determine later choices. The buyer takes an available preferred recruit first, then a mutation, then the first other choice. It spends at every shop. Crown always uses spread placement. Every expedition pays for fresh plants on each reef.

| Catalysts | Coral reached Crown | Drum reached Crown | Urchin reached Crown | Victories |
| --- | ---: | ---: | ---: | ---: |
| None | 11/16 | 13/16 | 12/16 | 0/48 |
| All five | 10/16 | 12/16 | 8/16 | 0/48 |

The spread buyer lost every campaign in this sample. Turning on all Catalysts changes the starting wallet, health and the free draft, so the resulting actions can diverge early. The player script uses every available recruit in order. It cannot decide to leave the fourth species on the bench or save for a difficult reef.

### What changed the result?

Take the 12 no-Catalyst attempts that favored Tide and Pod with compact placement through Mirror. Keep the draws and compare three decisions in sequence.

| Plan | Arrival at Crown | Coral wins | Drum wins | Urchin wins |
| --- | --- | ---: | ---: | ---: |
| Spread at Crown | 244–256 pearls | 0/4 | 0/4 | 0/4 |
| Stay compact at Crown | 244–256 pearls | 2/4 | 0/4 | 0/4 |
| Stay compact and stop buying on Mirror waves 9–10 | 451–473 pearls | 3/4 | 0/4 | 1/4 |

The savings comparison forks the same game before Mirror wave nine. Both branches earned their actual wallet. Every one of these branches reached Crown. The result suggests a reason to save and a reason to adjust the final placement policy.

Finally, draw 106 supplied both preferred recruits to all three openers. I repeated the savings plan and used the [known Crown cluster](crown-cluster.md) instead of letting the buyer choose its first five sites. On Crown, plant one opener at (1, 16) and upgrade to level three. Next plant and upgrade Tide at (3, 20), Pod at (−1, 17), the opener at (−2, 13) and Tide at (3, 15), each to level two. Spend the rest with compact placement, rotating only the opener, Tide and Pod from that point. Keep the same shop decisions even when a fourth species goes unused.

**All three openers completed all 50 waves with 10 health remaining.** Each arrived with 460 pearls. This deliberately chosen example tests whether a win exists. Changing the first sites, levels and planting rotation together means we cannot credit one of those decisions in isolation. A useful next test would hold the earned wallet and draft fixed while varying each part separately.

## Reproduce the comparisons

Use Node 24 at the project root. These commands use the latest combat rules and run without model calls. Urchin results can differ from the original version 9 comparisons.

```sh
npm run arena -- board --opener=drum --seeds=106
npm run arena -- board --reef=crown --seeds=106 --roster=urchin,clam,reed --pearls=380 --supports=reach,power
npm run balance -- --case=temple-urchin
npm run balance -- --lanes --team=drum
```

Use `--opener=coral|drum|urchin` with `arena board` or `arena codex`. For isolated reefs, put the opener first in `--roster`. The two options must agree if supplied together. The [balance runner](../../tools/agent/balance/simulate.ts) uses [mixed spending](../../tools/agent/pace.ts) throughout, with First targeting and blessings in haste, power, reach order. The base study uses compact, spread, pairs and gate. Draws are 106, 2147483754, 963 and 2147484611 in every comparison. Temple has one school schedule, though blessings vary. Several policies can make identical purchases. These counts describe scripted decisions and cannot estimate player win rates.

To rerun one row, pass the corresponding scenario to `runCases`. This example measures solo Crown with both supports. For an expedition replace `setup` with `{ reef: 'expedition', shop: 'early' }`, set the partners to `['anemone', 'spore']` or `['clam', 'reed']` and optionally set `catalysts` on the setup to `catalystIds` from `src/lineage.ts`.

```sh
node --experimental-strip-types --input-type=module <<'JS'
import { runCases } from './tools/agent/balance/simulate.ts'
import { openers } from './src/species.ts'

const setup = { reef: 'crown', pearls: 380, supports: ['reach', 'power'] }
const partners = []
for (const opener of openers) {
  const scenarios = [106, 2147483754, 963, 2147484611].flatMap(seed =>
    ['compact', 'spread'].map(layout => ({
      ...setup, opener, seed, layout, plants: [opener, ...partners],
      id: seed + '-' + layout, question: 'How often does this plan clear?',
    })))
  const rows = Object.values(runCases(scenarios, 'local').results)
  console.log(opener, rows.filter(r => r.status === 'won').length, '/', rows.length)
}
JS
```
