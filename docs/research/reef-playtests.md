# Reef layout and school comparisons

Internal tuning notes. The [geography workbook](geography-workbook.md) records the design goals. These are deterministic simulation results for selected placements. They measure feasibility and sensitivity to a change. They cannot tell us how many players will discover a strategy or enjoy a particular difficulty.

> This comparison used the short route. For the new 25-wave run, see the [five-reef balance notes](five-reef-balance.md).

## What changed

| Reef | Choice to watch | Wave sizes |
| --- | --- | --- |
| Sunken Temple | Spend on the first bend or trust two separate courtyards and shop with the savings. | 10 / 17 |
| Kelp Chasm | Fight beside the narrow return or plant a second defense at the eastern hook. | 17 / 17 / 27 |
| Ember Atoll | Commit to a rim, cover both at the central saddle, or accept the short recovery time after the merge. | 21 / 31 / 37 |

The two alternatives for each Kelp and Ember wave have equal total headcounts. Repeated runs can encounter different species, timing and rim assignments. The forecast comes from the same plan as the swimmers. The player sees what is coming before starting each wave.

## What counts alone missed

**Temple.** Starting from the original second wave of 17, adding one jelly to each jelly group raised the total to 19. Two unupgraded Corals in separate courtyards went from 10 health to 8. At 21 they ended at 6. Ending the 17-swimmer wave with five darts kept the courtyards at 10 while an unupgraded entrance pair fell. Upgrading the first entrance Coral let that pair finish at 6.

**Kelp.** We compared final schools of 22, 27 and 32. At a close entrance formation the 32-swimmer version left Pod at 1 and Tide at 0. At 27, using a pack of nine jellies, Pod ended at 5 and Tide at 2. Replacing those nine with puffers at the same spacing changed the scores to 1 and 4. Both rosters could clear at full health by defending a second bend. Keep the two contrasting schools of 27.

**Ember geometry.** The original 30-unit inlet let the reference defense finish without a single swimmer reaching the split. Shortening it to 19.9 kept the same 7 health. With a 2-unit inlet and a 2.4-unit exit, the old entrance group lost. The same roster with one Coral on the south rim and three plants by the outlet finished at 4 health using the original encounters. We then varied the schools separately.

**Ember arrivals.** On a sample of 24 entrance defenses, 24 finished the first wave at full health with the original 17 swimmers. Adding four alone kept all 24 perfect. A different mix at 17 gave 20 perfect. A different mix at 21 gave 10 perfect. Four extra swimmers on each of the first two waves also put up to eight more pearls in the budget.

**Ember finale.** At the experimental 7× health scale, the south-heavy wave at 33, 37 and 41 swimmers left a correctly positioned guard at 10, 8 and 0 health. Replacing only the eight crabs in the 37-swimmer school with puffers made all five sampled formations survive. Keep the crabs and use 6.5× to leave more room for recovery.

## Current regression cases

[Reef progression tests](../../tests/reefProgression.test.ts) reproduce opposite rim preferences, a two-species alternative, schedule variety and swimmer counts after a reload. [Expedition tests](../../tests/expedition.test.ts) cover the full route with purchases. [Save tests](../../tests/save.test.ts) include the transition from the original chart.

For the no-shop guard comparison, start with separate Temple Corals, recruit Pod, take Tide after Kelp, and keep the second Coral south until the last preparation. Sell and replant it at the same level if the crabs approach from the north. Compare with placing only that Coral on the opposite rim. The two versions spent the same pearls with nine left.

| Controlled run | Victories | End health |
| --- | ---: | --- |
| Guard on the crab route | 8 of 8 | 6–8 |
| Same guard on the opposite route | 0 of 8 | 0 |
| Tide first, then Pod with a different layout | 8 of 8 | 6–8 |
| Pod and Stowaway, two Pods, no Tide | 3 of 3 eligible seeds tested | 6–8 |

Seeds sampled were 80, 0, 1013904242, 3668340011, 3041712726, 147926629, 1161830871 and 3816266640. These cover all eight Ember schedules. The roster, targeting and timing matter. The table describes specific strategies, without estimating overall win rates.

For a blind playtest, watch whether someone changes their mind after reading the rim forecast. If they lose, can they point to the stretch where the plan broke down? If they win, what would they try on the same reef with a different recruitment?
