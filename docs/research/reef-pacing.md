# Which waves change a decision?

Internal balance study, December 14, 2026. Combat version 4 at `02a8e61`. The [earlier comparison](ten-wave-balance.md) found that continuing to spend after wave five helped. This time we asked which waves paid off a purchase, a different site or a different blessing.

**Watch Kelp waves five and six first.** In 15 of 20 attempts the existing defense cleared both cleanly, averaging 2 minutes 21 seconds of combat at 1×. Ask what the player was saving for and when they last changed their plan. A long stretch can feel good if it pays off an earlier choice. If it feels slow, test a shorter gap between groups before adding more swimmers.

## What changed the outcome?

Each attempt starts at one reef with ten seed health and the indicated pearls. A *quiet* wave means no damage while saving all pearls, even if we switch the most recent blessing to either alternative. We change one blessing at a time. Earlier choices still matter. The first wave requires a planting and is excluded from the saving comparisons.

| Reef | Pearls | Cleared / attempts | Quiet / could wait | Buying saved health / could wait | Site changed health / different sites | Site decided survival |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Temple | 60 | 2/2 | 8/18 | 6/18 | 0/20 | 0 |
| Kelp | 135 | 20/20 | 89/180 | 38/180 | 0/191 | 0 |
| Ember | 165 | 14/20 | 21/155 | 94/155 | 34/140 | 7 |
| Mirror | 196 | 15/20 | 23/158 | 84/158 | 26/162 | 2 |
| Crown | 223 | 1/20 | 1/65 | 36/65 | 40/71 | 10 |
| Crown, larger purse | 294 | 6/20 | 11/115 | 51/115 | 40/113 | 9 |

- **Temple.** After investing for wave six, both defenses could save through waves seven to nine. Combat lasted 2m43s and 3m04s across those waves. Waves two and five also cleared cleanly without purchases, but a different blessing could cost health. Counting purchases alone misses those decisions.
- **Kelp.** The preferred blessing let the player wait without damage 142 times. In 53 of those cases another blessing allowed a leak. Across 191 pairs of different sites, seed health always matched. In 43 pairs the clear times differed by at least five seconds. Players may still care where they plant.
- **Ember.** Of 34 pairs with different health, compact placement came out ahead 30 times. In one Coral-only attempt (seed 106, spread preference on ties), wave ten offered 204 pearls of identical purchases. Reinforcing the center saved the seed with two health. Covering more ground let one Crab through the southern approach and ended the attempt.
- **Mirror.** Purchases helped in 38 of 82 late waves here. The earlier full expeditions often arrived better funded and already had strong defenses by wave six. Check the player's actual board and budget before changing this reef.
- **Crown.** Only three attempts reached wave six on 223 pearls. Raising the opening budget to 294 took that to nine with the same teams and draws. At both budgets the two placement styles each won some comparisons. Early losses leave little evidence about late waves.

## Repeat the comparison

Run with Node 24 from the repository root. Add `--json` to capture individual purchases, leaks and selected actions. See the [arena guide](../agent-playtesting.md#test-the-pacing-of-an-authored-reef) for the columns and how to check a new reef.

```sh
npm run arena -- pace --reef=temple --seeds=106
for reef in kelp ember mirror crown; do
  npm run arena -- pace --reef="$reef" --seeds=106,2147483754
done
npm run arena -- pace --reef=crown --pearls=294 --seeds=106,2147483754
```

Temple starts with Coral. The other reefs test Coral alone and four fixed additions to Coral, in roster order — Anemone and Pod, Maw and Clam, Sponge and Snapreed, Orchid and Veil. Every team runs twice with different placement preferences on a tie. There are no Catalysts, mutations, shop decisions or mid-wave corrections. These are isolated teams, including combinations a player may have to wait to recruit.

At each wave, compare waiting against spending on the same species and upgrade IDs at the same cost. Compact favors legal sites near the first turret. Spread favors stretches with less coverage. Both sample the banks and keep all existing plants. When waiting clears cleanly, retry the other blessings without buying. Carry forward the best immediate seed health among the original three plans, saving pearls on a tie. The alternative blessings are diagnostic only.

The 102 attempts simulated 2,921 wave outcomes including alternatives. Replaying the selected 793 waves from the starting conditions and commands reproduced encounters, spending balances, health, leaks, status and time. The two draws cover a small sample, attempts share earlier decisions, and choosing after seeing the outcome gives the runner hindsight. These counts cannot predict human win rates or measure enjoyment.

## Design decision

Keep specialist builds free to fail. The [Veil and Anemone results](ten-wave-balance.md#venom-veil-and-tide-anemone) show that a team can reward thoughtful placement on Kelp and run into trouble on Ember. Check whether the player can tell what got through and why. Leave the pairing and Mirror unchanged for this pass. Use the same comparisons on future fixed layouts, then confirm the interesting stretches in human play.

## Version 5 playtest update

Fresh expeditions now use revised schools on Temple waves 7–9 and Kelp waves 5–10. Existing expeditions keep their original queues and shop rolls. The earlier tables describe version 4. Repeat the commands above for version 5.

Temple's faster groups catch up with two escorts near the last turns. In the [balance matrix](balance-matrix.md), waiting from wave seven through nine now lets two crabs through on wave nine. The seed finishes at six health before recovery. The four other Temple policies still finish at ten. Both pacing attempts could protect the seed by investing, one on wave eight and the other on wave nine.

Kelp's north cut now carries 14 or 19 of the 28 swimmers on wave five, up from eight. On later waves the cut and basin send overlapping groups to the eastern hook. The last two waves bring the slow swimmers forward in the release order. The number of enemies, large variants and available kill pearls on each wave stay the same. Timing, routes, composition and health scaling changed.

| Kelp, 135 pearls and no Catalysts | Version 4 | Version 5 |
| --- | ---: | ---: |
| Attempts that could wait through both waves 5 and 6 without damage across blessing checks | 15/20 | 3/20 |
| Waves where spending protected health | 38/180 | 61/180 |
| Placement comparisons that changed seed health | 0 | 2 |
| Mean simulated combat time at 1× | 11m52s | 10m26s |
| Clears with the best immediate choice | 20/20 | 20/20 |

The runner can see each outcome before choosing. Both placement differences came on wave seven, and neither decided survival. A player who reinforced early could still wait on some boards. In human play, watch whether the route forecast changes where the next plant goes and whether wave five feels fair with a single recruit.

Across the 77 scripted cases the same attempts won and lost. The nine full expeditions reached the same waves and carried the same budgets to the next reef. The changes shortened those attempts by 125–145 simulated seconds. All 945 short controls matched.
