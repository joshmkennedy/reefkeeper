# Do the opening and final reef reward different plants?

Internal balance notes · December 15, 2026

## Version 9 · Every Stormcoil

The shield now follows the electric eel form. It applies to four large visitors in Mirror’s last wave and to every Stormcoil from the first wave on Crown. Earlier eel forms keep their original behavior. The timings, routes, health and rewards are unchanged.

- Across 62 paired Mirror arrivals, clears went from 61 to 60. The new loss was Coral-only. Across 60 paired Crown arrivals, clears went from 30 to 29. One Coral, Snapreed and Clam defense lost on the final wave after previously clearing with 6 health. Each comparison holds that reef’s arrival state fixed. These counts cannot be multiplied into an expedition win rate.
- Six full replays used recorded recruit and purchase decisions with spending recalculated from actual earnings. Four mixed teams won. The two all-Coral teams lost on Mirror wave 10 and Crown wave 2.
- All 608 established Crown cluster comparisons kept their win or loss. Forty-six health histories changed. Replacing Spore with Snapreed still cleared 32 of 32, though clean clears fell from 25 to 13.
- The nine original expedition cases now all lose. Retain those losses and compare `voyage-stormcoil-compact` with `voyage-stormcoil-spread`. With the same draw and decisions through Mirror, Arc Coral, Tide Anemone and Spore Pod clear Crown with 5 health when compact and lose on wave 2 when spread. This pair tests how well the team covers the same water. It cannot establish the best placement for every roster.

The experiments below used version 8. For the archived matchup in practice, append `&combat=8` to a Crown link.

## Try it in the browser

Use the preview with these query strings. Practice leaves the expedition save and Lineage alone. Changing the opening restarts Temple on the same draw. The campaign starts with Arc Coral as before.

- `/?practice=temple&opening=reed&seed=2868241835` offers Coral, Spore Pod or Snapreed alone, or Coral with one of those recruits or Reef Maw. Use the Opening menu to switch. Each plant still costs pearls.
- `/?practice=temple&opening=coral,reed&seed=2868241835&pearls=65` gives enough to buy both immediately. Remove the extra pearls to test which one you buy first.
- `/?practice=crown&roster=coral,clam,reed&seed=2868241835&pearls=380&supports=reach,power&mutations=pearlFeast,risingCrest` sets up the piercing comparison. Swap the mutation IDs for `patientHunter,stormRelay` or omit them. The player chooses the sites and purchases.

## Opening purchase

The ordinary 60 pearls can buy two Corals or a Coral and a Maw. With Snapreed or Spore Pod, the player must decide which species to start with. On 12 paired draws at 65 pearls the compact buyer could afford both immediately and cleared Temple with 10 health in either order for both pairs. Keep the 60-pearl constraint for the first human comparison.

Temple has a fixed school sequence. Varying the draws here mostly tests blessing availability. To test geography, we also tried each of the 44 legal opening sites nominated by the placement helper on draw 2868241835. Only the first site was forced. Later purchases used compact placement and mixed spending.

| Only species | Clears across 44 sites | Full health | Clears across 12 draws at the helper's preferred site |
| --- | ---: | ---: | ---: |
| Arc Coral | 44 | 37 | 12 |
| Spore Pod | 43 | 3 | 12 |
| Snapreed | 33 | 21 | 0 |
| Reef Maw | 5 | 0 | 2 |
| Venom Veil | 0 | 0 | 0 |

Snapreed's preferred spot at (12, 3) leaked six Darts on wave one. At (−13, −3) it cleared all ten waves at full health on the site test. A site that covers lots of water can line up very few piercing hits. Try showing that line before asking a new player to rely on Snapreed alone. For repeat players, test the pair first.

## Giving Coral a reason to work with another species

Version 8 gave each Stormcoil a breakable shield from Crown wave 6. See the [expedition rules](../expedition-rules.md). Earlier waves, grants, geography, shop prices and plant damage stay the same. There is no check on roster diversity at victory.

- The 60 recorded Crown strategies reproduced their earlier final health with the previous rules, including their actual shop supports. The original 58 mixed rotations won 34 times. An experimental permanent 90% resistance from wave 6 cut that to 10. Allowing other species to break it restored 30 wins across 18 distinct sets of plants. Both previously successful all-Coral plans lost on wave 7.
- On 12 additional draws with all four Coral mutations and all three general shop boosts, Coral alone previously cleared 36 of 36 across arrival budgets of 363, 750 and 1,000. It now lost on wave 7 in all 36. These are deliberately strong isolated loadouts. The experiment cannot rule out a different placement winning.
- The 19 existing cluster cases each ran on all 32 Crown school schedules. Twelve of the 608 health histories changed from wave 6 onward. All win and loss outcomes held.

## How much does a mutation choice matter?

Of those 58 mixed Crown arrivals, 30 won with the original mutations. Replaying the same teams without mutations gave 21 wins. Ten winners lost, and one loss became a win.

For 37 teams we could substitute a different mutation that had been offered at the same decision and was absent from the final build. Across 59 such substitutions there were **zero win or loss flips**. Five left less final health and six changed the wave reached. This is a comparison at Crown with the rest of the build fixed. Actually taking another card earlier could change later offers and spending.

The next comparison guarantees two mutations at a time. Each row below also uses Arc Coral. The Coral pair was Patient Hunter and Storm Relay. The last row uses a second Coral slot in the purchase rotation. All teams started with 380 pearls, Long Fronds and Deep Current. Each cell counts clears out of 12.

| Recruits | Mutations tested | None | Coral pair | Listed pair |
| --- | --- | ---: | ---: | ---: |
| Clam and Snapreed | Pearl Feast and Rising Crest | 3 | 3 | 11 |
| Anemone and Spore | Deep Hold and Pressure Bloom | 12 | 12 | 12 |
| Anemone and Snapreed | Deep Hold and Rising Crest | 12 | 12 | 12 |
| Sponge and Maw | Twin Suns and Giant Bite | 12 | 12 | 12 |
| Orchid and Veil | Solo Bloom and Mirror Fan | 0 | 0 | 0 |
| Anemone | Patient Hunter and Conductive Tide | 12 | 12 | 12 |

At 350 pearls with Long Fronds alone, the Clam and Snapreed team lost all 36 comparisons. The Anemone and Spore team still cleared all 36. Those two budgets also differ in shop support, so this does not isolate the value of 30 pearls.

**Next question.** For each team, look for the arrival budget where a matched mutation buys a wave, saves health or replaces an upgrade. Compare the cards the player could actually obtain at that point. The Clam example shows a meaningful payoff. The Anemone and Spore team has so much margin in these tests that its mutation choice barely registers. No blanket penalty was added for picking a less effective card.

## Repeating the comparison

Run `npm run balance -- --reef=crown`. The eight new cases use the first draw below and include the Coral stress test at 363 pearls, the piercing team and the blast team. The [matrix](balance-matrix.md) lists exact purchases by strategy, loadouts and outcomes. The buyer uses compact placement and mixed spending, prioritizing haste, power and reach in that order. Purchases respond to actual kill income. The Temple buyer saves on wave ten if still at full health. All comparisons exclude Catalysts.

The 12 paired draws were 2868241835, 3290996187, 3792634774, 915956858, 3555984690, 4232719697, 58611036, 2753251808, 3379377922, 3680243404, 2524106068 and 3780771201. These measurements describe scripted decisions. They cannot establish what a person will enjoy or a population win rate.
