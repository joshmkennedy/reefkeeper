# Which mutations change a placement decision?

Internal playtest notes · combat 18 · December 15, 2026

The [catalog](mutation-table.html) and [expedition rules](../expedition-rules.md#colony-bonuses-and-chance) describe the playable version. Every mutation still needs a roster match. A primary effect can stand on its own. Where a secondary effect creates an interesting choice, the species and colony benefits share a power budget. This pass leaves the existing primary effects intact except for Deep Saturation. The numbers below are initial tuning.

## Same budget, different number of chances

Spent 105 pearls on either one level-three Spore Pod or three level-one Pods. Used the same 32 seeds (0–31), 10 health and no Catalysts for each combination, with and without Burning Spore. Tested only wave one with a controlled roster of Coral and Spore. No Coral planted. The single Pod uses the first of the three sites in each row.

| Reef and sites | Pods | Clean waves without card | Clean waves with card | Burns / attacks with card |
| --- | --- | ---: | ---: | ---: |
| Kelp (18,8), (20,6), (16,10) | One | 32/32 | 32/32 | 126/381 |
| Kelp | Three | 32/32 | 32/32 | 310/929 |
| Ember (−3,0), (−5,1), (0,2) | One | 0/32 | 15/32 | 144/441 |
| Ember | Three | 0/32 | 24/32 | 359/1,063 |

On Ember both unmutated defenses leaked one health every time. Extra rolls from three Pods improved reliability. One upgraded Pod still made stronger patches. Three independent blasts give a 69.9% chance of at least one patch. The actual value depends on coverage, overlap and whether a swimmer remains in the patch. Kelp already had a perfect defense.

**Design implication.** Choose the event that gets a roll before choosing the percentage. Burning Spore rolls per impact. Fever Tide rolls per fresh dose, so two Veils covering the same school often refresh instead of spreading. A rare major effect is still a proposal. Measure eligible opportunities, successful applications and prevented leaks separately.

## Cards and geography on Crown

Used the 18 [plans](../../tools/agent/climb/plans.ts) and their [same-count comparison cards](../../tools/agent/climb/match.ts). For each plan call scenario with seed 187098, Crown, 380 pearls, each set of cards, compact and spread, and combat versions 17 and 18. No Catalysts. Each version has 72 defenses on one schedule.

| Version | Wins | Card swaps changing win or loss | Formation swaps changing win or loss |
| --- | ---: | ---: | ---: |
| 17 | 25/72 | 3/36 | 9/36 |
| 18 | 26/72 | 4/36 | 12/36 |

The placement policy still matters more in this sample. The policy can spend differently after a leak or discount. For a stricter check we took the winning version 18 orders on plans 2, 13, 16 and 18, replaying upgrades and targets by plant ID. Stop a comparison when either side cannot afford the order.

- **Drum and Veil, plan 16.** The spread defense with Afterbeat, Deep Saturation and Counterpoint lost on wave eight under version 17 and won with three health under version 18 using the same orders through the loss. Compact still lost. Testing the poison damage bonus at 0%, 0.05%, 5% and 10% across plans 8 and 16 with compact, pairs and spread changed one outcome, at 10%. The 10% value is provisional.
- **Coral and Tide, plan 13.** Under version 18 the same orders finished with eight health for both sets of cards. Extra pearls changed what the automatic buyer did. Its outcome difference alone is weak evidence for a damage advantage.
- **Plans 2 and 18.** Purchases diverged before the loss. No clean claim about direct damage.

The [balance matrix](balance-matrix.md) also keeps nine new cases on seed 2868241835. In both formations fully mutated Coral alone lost. With Tide it won both at full health. Burning Spore triggered 228 times in 680 attacks. On the compact poison test Fever Tide spread three times, Reef Perfume never transferred a dose and all three defenses lost on wave four.

## Natural draws

Used the [climb jobs](../../tools/agent/climb/run.ts) with count 8, group colonyPilotA, style experiment, split enabled, no refresh and no Catalysts. Played each job on versions 17 and 18. The expanded pool can change offers on identical seeds.

| Version | Coral | Drum | Urchin | Total |
| --- | ---: | ---: | ---: | ---: |
| 17 | 4/8 | 5/8 | 3/8 | 12/24 |
| 18 | 4/8 | 5/8 | 4/8 | 13/24 |

Only one outcome flipped. The Urchin run on seed 2448475732 kept the same four mutations including Patient Aim. This is a smoke test. It cannot establish opener parity or a population win rate.

Across the prior 91 named cases, 16 traces changed. Two expeditions changed from loss to win, both on seed 2147483754 with Overcharge from the last shop and a mixed defense. The 1,071 short geography controls stayed unchanged. No enemy, map, blessing or base turret changes were needed.

**Next check.** Compare a forward poison fan and a downstream damage line against a shared bend on several schedules. Count fresh doses with a neighbor in reach. Watch Coral plus Tide on the same schedules before making Overcharge stronger.
